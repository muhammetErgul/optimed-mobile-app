import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  resultExplanationResponseSchema,
  type AiLocale,
  type LabMetric,
  type ResultExplanationHighlight,
  type ResultExplanationRequest,
  type ResultExplanationResponse,
} from '@optimed/shared';
import { PrismaService } from '../prisma/prisma.service';
import { ResultsService } from '../results/results.service';
import { AI_PROVIDER, type AiProvider } from './ai.provider';
import { collectIdentifiers, persistAiSession, sanitizeAndGuardOutput } from './ai-session.helper';
import { aiDisclaimer } from './disclaimers';
import { detectEmergency, emergencyGuidance } from './emergency-detector';
import { sanitizeUntrustedText } from './input-sanitizer';
import { redactPii } from './pii-redactor';
import {
  RESULT_EXPLANATION_PROMPT_VERSION,
  RESULT_EXPLANATION_SYSTEM_PROMPT,
} from './prompts/result-explanation';

const MAX_HIGHLIGHTS = 30;

function formatHighlightNote(metric: LabMetric, locale: AiLocale): string {
  const valuePart = `${metric.value} ${metric.unit}`.trim();
  const rangePart =
    metric.refMin !== null && metric.refMax !== null ? `${metric.refMin}–${metric.refMax}` : null;

  switch (locale) {
    case 'tr':
      if (metric.flag === 'normal') {
        return rangePart
          ? `Değer (${valuePart}) referans aralığı (${rangePart}) içindedir.`
          : `Değer (${valuePart}) normal olarak işaretlendi.`;
      }
      return metric.flag === 'high'
        ? `Değer (${valuePart}) üst sınırın üzerindedir${rangePart ? ` (${rangePart})` : ''}. Hekiminizle değerlendirin.`
        : `Değer (${valuePart}) alt sınırın altındadır${rangePart ? ` (${rangePart})` : ''}. Hekiminizle değerlendirin.`;
    case 'en':
      if (metric.flag === 'normal') {
        return rangePart
          ? `Value (${valuePart}) is within the reference range (${rangePart}).`
          : `Value (${valuePart}) is marked within range.`;
      }
      return metric.flag === 'high'
        ? `Value (${valuePart}) is above the reference range${rangePart ? ` (${rangePart})` : ''}. Discuss with your clinician.`
        : `Value (${valuePart}) is below the reference range${rangePart ? ` (${rangePart})` : ''}. Discuss with your clinician.`;
    case 'bg':
      return metric.flag === 'normal'
        ? `Стойността (${valuePart}) е в референтните граници.`
        : `Стойността (${valuePart}) е извън референтните граници. Обсъдете я с лекар.`;
    case 'ro':
      return metric.flag === 'normal'
        ? `Valoarea (${valuePart}) se află în intervalul de referință.`
        : `Valoarea (${valuePart}) se află în afara intervalului de referință. Discutați cu medicul.`;
    case 'ar':
      return metric.flag === 'normal'
        ? `القيمة (${valuePart}) ضمن النطاق المرجعي.`
        : `القيمة (${valuePart}) خارج النطاق المرجعي. يُرجى مناقشتها مع طبيبك.`;
  }
}

@Injectable()
export class ResultExplanationService {
  private readonly logger = new Logger(ResultExplanationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly results: ResultsService,
    @Inject(AI_PROVIDER) private readonly provider: AiProvider,
  ) {}

  async explain(
    actorUserId: string,
    request: ResultExplanationRequest,
  ): Promise<{ response: ResultExplanationResponse; patientId: string }> {
    const { patientId, item } = await this.results.getOne(
      actorUserId,
      request.resultId,
      request.patientId,
    );

    const [actor, targetPatient] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: actorUserId },
        select: {
          phone: true,
          patient: { select: { firstName: true, lastName: true, email: true } },
        },
      }),
      this.prisma.patient.findUnique({
        where: { id: patientId },
        select: { firstName: true, lastName: true, email: true },
      }),
    ]);

    const knownIdentifiers = collectIdentifiers([
      actor?.phone,
      actor?.patient?.firstName,
      actor?.patient?.lastName,
      actor?.patient?.email,
      targetPatient?.firstName,
      targetPatient?.lastName,
      targetPatient?.email,
    ]);

    const question = request.question ? sanitizeUntrustedText(request.question) : undefined;
    const emergencyFlag = question ? detectEmergency(question, request.locale) : false;

    const abnormalCount = item.metrics.filter((metric) => metric.flag !== 'normal').length;
    const inputRedacted = JSON.stringify({
      resultType: item.type,
      title: redactPii(item.title, knownIdentifiers),
      metrics: item.metrics.map((metric) => ({
        code: metric.code,
        name: metric.name,
        value: metric.value,
        unit: metric.unit,
        flag: metric.flag,
        refMin: metric.refMin,
        refMax: metric.refMax,
      })),
      hasReportText: Boolean(item.reportText),
      question: question ? redactPii(question, knownIdentifiers) : null,
    });

    const rawReply = emergencyFlag
      ? emergencyGuidance(request.locale)
      : await this.provider.respond({
          module: 'result_explanation',
          locale: request.locale,
          promptVersion: RESULT_EXPLANATION_PROMPT_VERSION,
          systemPrompt: RESULT_EXPLANATION_SYSTEM_PROMPT,
          inputRedacted,
          context: {
            resultType: item.type,
            title: item.title,
            metricCount: item.metrics.length,
            abnormalCount,
            hasReportText: Boolean(item.reportText),
            hasQuestion: Boolean(question),
          },
        });

    const explanation = sanitizeAndGuardOutput(
      rawReply,
      request.locale,
      emergencyFlag,
      knownIdentifiers,
      this.provider.name,
      this.logger,
    );

    const highlights: ResultExplanationHighlight[] = emergencyFlag
      ? []
      : item.metrics.slice(0, MAX_HIGHLIGHTS).map((metric) => ({
          code: metric.code,
          name: metric.name,
          status: metric.flag,
          note: formatHighlightNote(metric, request.locale),
        }));

    const sessionId = await persistAiSession(this.prisma, {
      userId: actorUserId,
      patientId,
      module: 'result_explanation',
      provider: this.provider.name,
      promptVersion: RESULT_EXPLANATION_PROMPT_VERSION,
      inputRedacted,
      output: explanation,
      emergencyFlag,
    });

    return {
      response: resultExplanationResponseSchema.parse({
        sessionId,
        explanation,
        highlights,
        emergencyFlag,
        disclaimer: aiDisclaimer(request.locale),
      }),
      patientId,
    };
  }
}
