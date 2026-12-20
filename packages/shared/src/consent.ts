import { z } from 'zod';
import type { SupportedLocale } from './i18n';

export const CONSENT_TYPES = [
  'privacy_notice',
  'explicit_consent',
  'marketing',
  'analytics',
] as const;
export const consentTypeSchema = z.enum(CONSENT_TYPES);
export type ConsentTypeName = z.infer<typeof consentTypeSchema>;

export interface ConsentDocument {
  type: ConsentTypeName;
  version: string;
  title: string;
  /** Required consents must be granted before using health features. */
  required: boolean;
  /**
   * The legal text itself is NOT written by engineering.
   * TODO: replace with the legal-approved KVKK text (see docs/integration-questions.md).
   */
  text: string;
}

const PENDING_LEGAL_TEXT = 'TODO: Hukuk birimi tarafından onaylanmış metin eklenecek.';
export const CONSENT_DRAFT_VERSION = 'draft-0';

export const CONSENT_DOCUMENTS: Record<ConsentTypeName, ConsentDocument> = {
  privacy_notice: {
    type: 'privacy_notice',
    version: CONSENT_DRAFT_VERSION,
    title: 'KVKK Aydınlatma Metni',
    required: true,
    text: PENDING_LEGAL_TEXT,
  },
  explicit_consent: {
    type: 'explicit_consent',
    version: CONSENT_DRAFT_VERSION,
    title: 'Sağlık Verisi İşleme Açık Rıza Metni',
    required: true,
    text: PENDING_LEGAL_TEXT,
  },
  marketing: {
    type: 'marketing',
    version: CONSENT_DRAFT_VERSION,
    title: 'Pazarlama ve Kampanya İletişimi İzni',
    required: false,
    text: PENDING_LEGAL_TEXT,
  },
  analytics: {
    type: 'analytics',
    version: CONSENT_DRAFT_VERSION,
    title: 'Kullanım Analitiği İzni',
    required: false,
    text: PENDING_LEGAL_TEXT,
  },
};

const LOCALIZED_CONSENT_COPY: Record<
  SupportedLocale,
  {
    pendingText: string;
    titles: Record<ConsentTypeName, string>;
  }
> = {
  tr: {
    pendingText: PENDING_LEGAL_TEXT,
    titles: {
      privacy_notice: 'KVKK Aydınlatma Metni',
      explicit_consent: 'Sağlık Verisi İşleme Açık Rıza Metni',
      marketing: 'Pazarlama ve Kampanya İletişimi İzni',
      analytics: 'Kullanım Analitiği İzni',
    },
  },
  en: {
    pendingText: 'TODO: Legal-approved text will be added here.',
    titles: {
      privacy_notice: 'KVKK Privacy Notice',
      explicit_consent: 'Explicit Consent for Health Data Processing',
      marketing: 'Marketing & Campaign Communications Permission',
      analytics: 'Usage Analytics Permission',
    },
  },
  ar: {
    pendingText: 'قيد الإعداد: سيُضاف النص القانوني المعتمد لاحقاً.',
    titles: {
      privacy_notice: 'إشعار خصوصية البيانات الشخصية (KVKK)',
      explicit_consent: 'الموافقة الصريحة على معالجة البيانات الصحية',
      marketing: 'إذن رسائل التسويق والحملات',
      analytics: 'إذن تحليلات الاستخدام',
    },
  },
  bg: {
    pendingText: 'TODO: Тук ще бъде добавен одобреният от правния отдел текст.',
    titles: {
      privacy_notice: 'Известие за поверителност (KVKK)',
      explicit_consent: 'Изрично съгласие за обработка на здравни данни',
      marketing: 'Съгласие за маркетинг и кампании',
      analytics: 'Съгласие за аналитични данни',
    },
  },
  ro: {
    pendingText: 'TODO: Textul aprobat juridic va fi adăugat aici.',
    titles: {
      privacy_notice: 'Notificare de confidențialitate (KVKK)',
      explicit_consent: 'Consimțământ explicit pentru prelucrarea datelor medicale',
      marketing: 'Permisiune pentru marketing și campanii',
      analytics: 'Permisiune pentru analiza utilizării',
    },
  },
};

export function getLocalizedConsentDocuments(locale: SupportedLocale = 'tr'): ConsentDocument[] {
  const copy = LOCALIZED_CONSENT_COPY[locale] ?? LOCALIZED_CONSENT_COPY.tr;
  return CONSENT_TYPES.map((type) => ({
    ...CONSENT_DOCUMENTS[type],
    title: copy.titles[type],
    text: copy.pendingText,
  }));
}

export const grantConsentSchema = z.object({
  type: consentTypeSchema,
  version: z.string().min(1).max(50),
  granted: z.boolean(),
});
export type GrantConsentInput = z.infer<typeof grantConsentSchema>;

export const consentRecordSchema = z.object({
  type: consentTypeSchema,
  version: z.string(),
  granted: z.boolean(),
  grantedAt: z.string().datetime(),
  revokedAt: z.string().datetime().nullable(),
});
export type ConsentRecord = z.infer<typeof consentRecordSchema>;
