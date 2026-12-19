import { z } from 'zod';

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
