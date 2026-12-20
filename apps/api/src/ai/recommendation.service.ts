import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  recommendationResponseSchema,
  type AiLocale,
  type RecommendationFocusArea,
  type RecommendationItem,
  type RecommendationRequest,
  type RecommendationResponse,
  type SuggestedService,
} from '@optimed/shared';
import { PrismaService } from '../prisma/prisma.service';
import { storedResultValuesSchema } from '../results/results.service';
import { AI_PROVIDER, type AiProvider, type RecommendationAgeGroup } from './ai.provider';
import { collectIdentifiers, persistAiSession, sanitizeAndGuardOutput } from './ai-session.helper';
import { aiDisclaimer } from './disclaimers';
import { detectEmergency, emergencyGuidance } from './emergency-detector';
import { sanitizeUntrustedText } from './input-sanitizer';
import { redactPii } from './pii-redactor';
import {
  RECOMMENDATION_PROMPT_VERSION,
  RECOMMENDATION_SYSTEM_PROMPT,
} from './prompts/recommendation';

function resolveAgeGroup(birthDate: Date | null | undefined): RecommendationAgeGroup {
  if (!birthDate) return 'unknown';
  const now = new Date();
  let age = now.getUTCFullYear() - birthDate.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - birthDate.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < birthDate.getUTCDate())) {
    age -= 1;
  }
  if (age < 18) return 'child';
  if (age >= 65) return 'senior';
  return 'adult';
}

function attachSuggestedServices(
  items: RecommendationItem[],
  ageGroup: RecommendationAgeGroup,
  activeCampaign: { id: string; title: string } | null,
): RecommendationItem[] {
  const catalogByCategory: Record<
    RecommendationItem['category'],
    Omit<SuggestedService, 'campaignId' | 'campaignTitle'> | null
  > = {
    checkup:
      ageGroup === 'child'
        ? {
            serviceCode: 'PED-CHECKUP',
            title: 'Çocuk Gelişim Check-Up Paketi',
            departmentSlug: 'cocuk-sagligi',
            unitPrice: 2200,
          }
        : {
            serviceCode: 'CHK-FULL',
            title: 'Kapsamlı Check-Up Paketi',
            departmentSlug: 'dahiliye',
            unitPrice: 4000,
          },
    followup: {
      serviceCode: 'LAB-FOLLOWUP',
      title: 'Kontrol Laboratuvar Paneli',
      departmentSlug: 'dahiliye',
      unitPrice: 1250,
    },
    preventive: {
      serviceCode: 'CHK-CARDIO',
      title: 'Kalp ve Genel Tarama Paketi',
      departmentSlug: 'kardiyoloji',
      unitPrice: 2800,
    },
    preparation: null,
  };

  return items.map((item) => {
    const base = catalogByCategory[item.category];
    return {
      ...item,
      suggestedService: base
        ? {
            ...base,
            campaignId: activeCampaign?.id ?? null,
            campaignTitle: activeCampaign?.title ?? null,
          }
        : null,
    };
  });
}

function buildRecommendationItems(params: {
  locale: AiLocale;
  ageGroup: RecommendationAgeGroup;
  focusArea: RecommendationFocusArea;
  abnormalMetricCount: number;
  upcomingAppointmentCount: number;
}): RecommendationItem[] {
  const { locale, ageGroup, focusArea, abnormalMetricCount, upcomingAppointmentCount } = params;
  const items: RecommendationItem[] = [];

  if (upcomingAppointmentCount > 0) {
    items.push({
      category: 'preparation',
      title:
        locale === 'tr'
          ? 'Yaklaşan randevu hazırlığı'
          : locale === 'bg'
            ? 'Подготовка за предстоящ преглед'
            : locale === 'ro'
              ? 'Pregătire pentru programarea viitoare'
              : locale === 'ar'
                ? 'الاستعداد للموعد القادم'
                : 'Upcoming appointment preparation',
      description:
        locale === 'tr'
          ? 'Randevu öncesi dijital ön görüşme özetini doldurup varsa güncel tetkik raporlarınızı hazır bulundurabilirsiniz.'
          : locale === 'bg'
            ? 'Можете да попълните краткото обобщение преди прегледа и да носите актуални изследвания.'
            : locale === 'ro'
              ? 'Puteți completa rezumatul înainte de vizită și să aveți la îndemână rapoartele recente.'
              : locale === 'ar'
                ? 'يمكنك إكمال الملخص قبل الزيارة وإحضار تقاريرك الحديثة إن وجدت.'
                : 'Consider completing the pre-visit summary and keeping recent reports handy.',
      suggestedDepartmentSlug: null,
      suggestedService: null,
    });
  }

  if (abnormalMetricCount > 0 || focusArea === 'followup') {
    items.push({
      category: 'followup',
      title:
        locale === 'tr'
          ? 'Laboratuvar sonuçları için hekim görüşmesi'
          : locale === 'bg'
            ? 'Консултация за лабораторни резултати'
            : locale === 'ro'
              ? 'Discuție cu medicul pentru analize'
              : locale === 'ar'
                ? 'مراجعة نتائج التحاليل مع الطبيب'
                : 'Follow-up review for lab values',
      description:
        locale === 'tr'
          ? 'Referans aralığı dışında görünen ölçümlerin resmi raporla birlikte hekiminiz tarafından değerlendirilmesi önerilir.'
          : locale === 'bg'
            ? 'Препоръчва се стойностите извън граници да бъдат разгледани от лекар.'
            : locale === 'ro'
              ? 'Se recomandă discutarea valorilor din afara intervalului cu un medic.'
              : locale === 'ar'
                ? 'يُوصى بمناقشة القيم خارج النطاق المرجعي مع طبيبك.'
                : 'Values outside the listed reference range are best reviewed with your clinician.',
      suggestedDepartmentSlug: 'dahiliye',
      suggestedService: null,
    });
  }

  items.push({
    category: 'checkup',
    title:
      ageGroup === 'child'
        ? locale === 'tr'
          ? 'Rutin çocuk gelişim kontrolü'
          : locale === 'bg'
            ? 'Рутинен детски преглед'
            : locale === 'ro'
              ? 'Control pediatric de rutină'
              : locale === 'ar'
                ? 'متابعة روتينية لنمو الطفل'
                : 'Routine pediatric checkup'
        : locale === 'tr'
          ? 'Yıllık genel kontrol planı'
          : locale === 'bg'
            ? 'Годишен профилактичен преглед'
            : locale === 'ro'
              ? 'Plan anual de control general'
              : locale === 'ar'
                ? 'خطة الفحص العام السنوي'
                : 'Annual general checkup planning',
    description:
      ageGroup === 'senior'
        ? locale === 'tr'
          ? 'Düzenli takip randevuları için dahiliye veya kardiyoloji birimleriyle yıllık plan oluşturabilirsiniz.'
          : locale === 'bg'
            ? 'Можете да планирате годишен преглед в отделение по вътрешни болести или кардиология.'
            : locale === 'ro'
              ? 'Puteți planifica un control anual la medicină internă sau cardiologie.'
              : locale === 'ar'
                ? 'يمكنك التخطيط لمتابعة سنوية مع قسم الباطنية أو القلب.'
                : 'Consider scheduling a routine yearly review with internal medicine or cardiology.'
        : locale === 'tr'
          ? 'Koruyucu sağlık için düzenli aralıklarla genel muayene planlayabilirsiniz.'
          : locale === 'bg'
            ? 'За профилактика може да планирате редовни общи прегледи.'
            : locale === 'ro'
              ? 'Pentru prevenție puteți programa controale generale periodice.'
              : locale === 'ar'
                ? 'يمكنك جدولة فحوصات عامة دورية للوقاية.'
                : 'Routine general visits help keep preventive screenings on track.',
    suggestedDepartmentSlug: ageGroup === 'child' ? 'cocuk-sagligi' : 'dahiliye',
    suggestedService: null,
  });

  if (focusArea === 'preventive' || focusArea === 'general' || focusArea === 'checkup') {
    items.push({
      category: 'preventive',
      title:
        locale === 'tr'
          ? 'Günlük yaşam ve kayıt takibi'
          : locale === 'bg'
            ? 'Проследяване на ежедневни навици'
            : locale === 'ro'
              ? 'Monitorizarea obiceiurilor zilnice'
              : locale === 'ar'
                ? 'متابعة العادات اليومية والسجلات'
                : 'Healthy routine & record tracking',
      description:
        locale === 'tr'
          ? 'Uyku, hareket ve dengeli öğün notlarınızı düzenli tutarak muayenede hekiminize aktarabilirsiniz.'
          : locale === 'bg'
            ? 'Поддържайте кратки бележки за сън, движение и хранене за срещата с лекаря.'
            : locale === 'ro'
              ? 'Păstrați note scurte despre somn, mișcare și alimentație pentru consultație.'
              : locale === 'ar'
                ? 'احتفظ بملاحظات مختصرة عن النوم والنشاط والوجبات لمشاركتها مع الطبيب.'
                : 'Keeping brief notes on sleep, activity, and meals can make checkups more productive.',
      suggestedDepartmentSlug: null,
      suggestedService: null,
    });
  }

  return items.slice(0, 6);
}

@Injectable()
export class RecommendationService {
  private readonly logger = new Logger(RecommendationService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(AI_PROVIDER) private readonly provider: AiProvider,
  ) {}

  async generate(
    userId: string,
    request: RecommendationRequest,
  ): Promise<{ response: RecommendationResponse; patientId: string | null }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        phone: true,
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            birthDate: true,
            gender: true,
          },
        },
      },
    });

    const knownIdentifiers = collectIdentifiers([
      user?.phone,
      user?.patient?.firstName,
      user?.patient?.lastName,
      user?.patient?.email,
    ]);

    const note = request.note ? sanitizeUntrustedText(request.note) : undefined;
    const emergencyFlag = note ? detectEmergency(note, request.locale) : false;
    const focusArea: RecommendationFocusArea = request.focusArea ?? 'general';
    const ageGroup = resolveAgeGroup(user?.patient?.birthDate);
    const gender = user?.patient?.gender ?? 'unspecified';

    let recentDepartments: string[] = [];
    let upcomingAppointmentCount = 0;
    let abnormalMetricCount = 0;

    if (user?.patient) {
      const [recentAppointments, recentResults] = await Promise.all([
        this.prisma.appointment.findMany({
          where: { patientId: user.patient.id, deletedAt: null },
          orderBy: { startsAt: 'desc' },
          take: 5,
          select: {
            startsAt: true,
            status: true,
            department: { select: { name: true } },
          },
        }),
        this.prisma.result.findMany({
          where: { patientId: user.patient.id, type: 'laboratory', deletedAt: null },
          orderBy: { performedAt: 'desc' },
          take: 5,
          select: { values: true },
        }),
      ]);

      const nowMs = Date.now();
      recentDepartments = [...new Set(recentAppointments.map((row) => row.department.name))];
      upcomingAppointmentCount = recentAppointments.filter(
        (row) =>
          (row.status === 'pending' || row.status === 'confirmed') &&
          row.startsAt.getTime() >= nowMs,
      ).length;

      for (const row of recentResults) {
        const parsed = storedResultValuesSchema.safeParse(row.values ?? {});
        if (parsed.success) {
          abnormalMetricCount += parsed.data.metrics.filter((m) => m.flag !== 'normal').length;
        }
      }
    }

    // Never include exact birthDate, name, email or phone in inputRedacted or provider context.
    const inputRedacted = JSON.stringify({
      ageGroup,
      gender,
      focusArea,
      recentDepartments,
      abnormalMetricCount,
      upcomingAppointmentCount,
      note: note ? redactPii(note, knownIdentifiers) : null,
    });

    const rawReply = emergencyFlag
      ? emergencyGuidance(request.locale)
      : await this.provider.respond({
          module: 'recommendation',
          locale: request.locale,
          promptVersion: RECOMMENDATION_PROMPT_VERSION,
          systemPrompt: RECOMMENDATION_SYSTEM_PROMPT,
          inputRedacted,
          context: {
            ageGroup,
            gender,
            recentDepartments,
            abnormalMetricCount,
            upcomingAppointmentCount,
            focusArea,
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

    const activeCampaign = emergencyFlag
      ? null
      : await this.prisma.campaign.findFirst({
          where: { isActive: true, deletedAt: null },
          orderBy: { createdAt: 'desc' },
          select: { id: true, title: true },
        });

    const items = emergencyFlag
      ? []
      : attachSuggestedServices(
          buildRecommendationItems({
            locale: request.locale,
            ageGroup,
            focusArea,
            abnormalMetricCount,
            upcomingAppointmentCount,
          }),
          ageGroup,
          activeCampaign,
        );

    const sessionId = await persistAiSession(this.prisma, {
      userId,
      patientId: user?.patient?.id ?? null,
      module: 'recommendation',
      provider: this.provider.name,
      promptVersion: RECOMMENDATION_PROMPT_VERSION,
      inputRedacted,
      output: summary,
      emergencyFlag,
    });

    return {
      response: recommendationResponseSchema.parse({
        sessionId,
        summary,
        items,
        emergencyFlag,
        disclaimer: aiDisclaimer(request.locale),
      }),
      patientId: user?.patient?.id ?? null,
    };
  }
}
