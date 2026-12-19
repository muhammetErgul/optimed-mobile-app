import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  foodCalorieResponseSchema,
  type FoodCalorieRequest,
  type FoodCalorieResponse,
  type FoodMealType,
} from '@optimed/shared';
import { createHash } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AI_PROVIDER, type AiProvider } from './ai.provider';
import { collectIdentifiers, persistAiSession, sanitizeAndGuardOutput } from './ai-session.helper';
import { aiDisclaimer } from './disclaimers';
import { detectEmergency, emergencyGuidance } from './emergency-detector';
import { sanitizeUntrustedText } from './input-sanitizer';
import { redactPii } from './pii-redactor';
import { FOOD_CALORIE_PROMPT_VERSION, FOOD_CALORIE_SYSTEM_PROMPT } from './prompts/food-calorie';

const MEAL_BASE_RANGES: Record<FoodMealType, readonly [number, number]> = {
  breakfast: [320, 480],
  lunch: [480, 680],
  dinner: [450, 650],
  snack: [160, 280],
};

function computeEstimate(mealType: FoodMealType, hashByte: number) {
  const [baseMin, baseMax] = MEAL_BASE_RANGES[mealType];
  const variance = Math.round((hashByte / 255) * 80);
  const estimatedKcalMin = baseMin + variance;
  const estimatedKcalMax = baseMax + variance;
  const midpoint = (estimatedKcalMin + estimatedKcalMax) / 2;

  return {
    estimatedKcalMin,
    estimatedKcalMax,
    macros: {
      proteinGrams: Math.round((midpoint * 0.22) / 4),
      carbsGrams: Math.round((midpoint * 0.48) / 4),
      fatGrams: Math.round((midpoint * 0.3) / 9),
    },
  };
}

@Injectable()
export class FoodCalorieService {
  private readonly logger = new Logger(FoodCalorieService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(AI_PROVIDER) private readonly provider: AiProvider,
  ) {}

  async estimate(
    userId: string,
    request: FoodCalorieRequest,
  ): Promise<{ response: FoodCalorieResponse; patientId: string | null }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        phone: true,
        patient: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });
    const knownIdentifiers = collectIdentifiers([
      user?.phone,
      user?.patient?.firstName,
      user?.patient?.lastName,
      user?.patient?.email,
    ]);

    const mealType: FoodMealType = request.mealType ?? 'lunch';
    const description = request.description
      ? sanitizeUntrustedText(request.description)
      : undefined;
    const emergencyFlag = description ? detectEmergency(description, request.locale) : false;

    const imageBytes = Buffer.from(request.imageBase64, 'base64');
    const digest = createHash('sha256').update(imageBytes).digest();
    const imageSha256Prefix = digest.toString('hex').slice(0, 12);

    // Never persist raw image bytes/base64 inside ai_sessions.
    const inputRedacted = JSON.stringify({
      mealType,
      mimeType: request.mimeType,
      imageSizeBytes: imageBytes.length,
      imageSha256Prefix,
      description: description ? redactPii(description, knownIdentifiers) : null,
    });

    const estimate = computeEstimate(mealType, digest[0] ?? 0);
    const rawReply = emergencyFlag
      ? emergencyGuidance(request.locale)
      : await this.provider.respond({
          module: 'food_calorie',
          locale: request.locale,
          promptVersion: FOOD_CALORIE_PROMPT_VERSION,
          systemPrompt: FOOD_CALORIE_SYSTEM_PROMPT,
          inputRedacted,
          context: {
            mealType,
            imageMimeType: request.mimeType,
            imageSizeBytes: imageBytes.length,
            estimatedKcalMin: estimate.estimatedKcalMin,
            estimatedKcalMax: estimate.estimatedKcalMax,
          },
        });

    const summary = sanitizeAndGuardOutput(
      rawReply,
      request.locale,
      emergencyFlag,
      knownIdentifiers,
      this.provider.name,
      this.logger,
    );

    const sessionId = await persistAiSession(this.prisma, {
      userId,
      patientId: user?.patient?.id ?? null,
      module: 'food_calorie',
      provider: this.provider.name,
      promptVersion: FOOD_CALORIE_PROMPT_VERSION,
      inputRedacted,
      output: summary,
      emergencyFlag,
    });

    return {
      response: foodCalorieResponseSchema.parse({
        sessionId,
        summary,
        estimatedKcalMin: emergencyFlag ? 0 : estimate.estimatedKcalMin,
        estimatedKcalMax: emergencyFlag ? 0 : estimate.estimatedKcalMax,
        macros: emergencyFlag
          ? { proteinGrams: 0, carbsGrams: 0, fatGrams: 0 }
          : estimate.macros,
        confidence: 'low',
        emergencyFlag,
        disclaimer: aiDisclaimer(request.locale),
      }),
      patientId: user?.patient?.id ?? null,
    };
  }
}
