import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  digitalTriageRequestSchema,
  foodCalorieRequestSchema,
  recommendationRequestSchema,
  resultExplanationRequestSchema,
  type AiLocale,
  type DigitalTriageRequest,
  type DigitalTriageResponse,
  type FoodCalorieRequest,
  type FoodCalorieResponse,
  type FoodImageMimeType,
  type FoodMealType,
  type RecommendationFocusArea,
  type RecommendationRequest,
  type RecommendationResponse,
  type ResultExplanationRequest,
  type ResultExplanationResponse,
  type TriageSeverity,
} from '@optimed/shared';
import { CurrentUser } from '../common/current-user.decorator';
import { Audited, type AuthedRequest, type AuthUser } from '../common/request.types';
import { HealthConsentGuard } from '../consents/health-consent.guard';
import { DigitalTriageService } from './digital-triage.service';
import { FoodCalorieService } from './food-calorie.service';
import { RecommendationService } from './recommendation.service';
import { ResultExplanationService } from './result-explanation.service';

const ONE_MINUTE_MS = 60_000;
const AI_MODULE_LIMIT_PER_MINUTE = 10;

class DigitalTriageRequestDto implements DigitalTriageRequest {
  static readonly schema = digitalTriageRequestSchema;
  appointmentId!: string;
  locale!: AiLocale;
  chiefComplaint!: string;
  durationDays?: number | null;
  severity!: TriageSeverity;
  symptoms?: string[];
  additionalNotes?: string;
}

class ResultExplanationRequestDto implements ResultExplanationRequest {
  static readonly schema = resultExplanationRequestSchema;
  resultId!: string;
  patientId?: string;
  locale!: AiLocale;
  question?: string;
}

class FoodCalorieRequestDto implements FoodCalorieRequest {
  static readonly schema = foodCalorieRequestSchema;
  locale!: AiLocale;
  mealType?: FoodMealType;
  mimeType!: FoodImageMimeType;
  imageBase64!: string;
  description?: string;
}

class RecommendationRequestDto implements RecommendationRequest {
  static readonly schema = recommendationRequestSchema;
  locale!: AiLocale;
  focusArea?: RecommendationFocusArea;
  note?: string;
}

@ApiTags('ai')
@ApiBearerAuth()
@Controller({ path: 'ai', version: '1' })
@UseGuards(HealthConsentGuard)
export class AiModulesController {
  constructor(
    private readonly triageService: DigitalTriageService,
    private readonly resultExplanationService: ResultExplanationService,
    private readonly foodCalorieService: FoodCalorieService,
    private readonly recommendationService: RecommendationService,
  ) {}

  @Post('triage')
  @Throttle({ default: { limit: AI_MODULE_LIMIT_PER_MINUTE, ttl: ONE_MINUTE_MS } })
  @Audited({ action: 'ai.digital_triage', resourceType: 'ai_session', strict: true })
  @ApiOperation({ summary: 'Randevu öncesi dijital triyaj özeti üretir ve HBYS doktor notuna iletir' })
  async triage(
    @CurrentUser() user: AuthUser,
    @Body() body: DigitalTriageRequestDto,
    @Req() req: AuthedRequest,
  ): Promise<DigitalTriageResponse> {
    const result = await this.triageService.submit(user.id, body);
    req.auditPatientId = result.patientId;
    return result.response;
  }

  @Post('results/explain')
  @Throttle({ default: { limit: AI_MODULE_LIMIT_PER_MINUTE, ttl: ONE_MINUTE_MS } })
  @Audited({ action: 'ai.result_explanation', resourceType: 'ai_session', strict: true })
  @ApiOperation({ summary: 'Laboratuvar/radyoloji sonucunu sade dille açıklar' })
  async explainResult(
    @CurrentUser() user: AuthUser,
    @Body() body: ResultExplanationRequestDto,
    @Req() req: AuthedRequest,
  ): Promise<ResultExplanationResponse> {
    const result = await this.resultExplanationService.explain(user.id, body);
    req.auditPatientId = result.patientId;
    return result.response;
  }

  @Post('nutrition/estimate')
  @Throttle({ default: { limit: AI_MODULE_LIMIT_PER_MINUTE, ttl: ONE_MINUTE_MS } })
  @Audited({ action: 'ai.food_calorie', resourceType: 'ai_session' })
  @ApiOperation({ summary: 'Yemek fotoğrafından tahmini kalori ve makro aralığı hesaplar' })
  async estimateNutrition(
    @CurrentUser() user: AuthUser,
    @Body() body: FoodCalorieRequestDto,
    @Req() req: AuthedRequest,
  ): Promise<FoodCalorieResponse> {
    const result = await this.foodCalorieService.estimate(user.id, body);
    if (result.patientId) req.auditPatientId = result.patientId;
    return result.response;
  }

  @Post('recommendations')
  @Throttle({ default: { limit: AI_MODULE_LIMIT_PER_MINUTE, ttl: ONE_MINUTE_MS } })
  @Audited({ action: 'ai.recommendation', resourceType: 'ai_session', strict: true })
  @ApiOperation({ summary: 'Anonim profil özetine göre kişiselleştirilmiş sağlık önerileri döner' })
  async recommendations(
    @CurrentUser() user: AuthUser,
    @Body() body: RecommendationRequestDto,
    @Req() req: AuthedRequest,
  ): Promise<RecommendationResponse> {
    const result = await this.recommendationService.generate(user.id, body);
    if (result.patientId) req.auditPatientId = result.patientId;
    return result.response;
  }
}
