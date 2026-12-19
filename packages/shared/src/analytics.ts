import { z } from 'zod';
import type { ConsentRecord, ConsentTypeName } from './consent';

export const ANALYTICS_CONSENT_CATEGORIES = ['analytics', 'marketing'] as const;
export const analyticsConsentCategorySchema = z.enum(ANALYTICS_CONSENT_CATEGORIES);
export type AnalyticsConsentCategory = z.infer<typeof analyticsConsentCategorySchema>;

export const ANALYTICS_EVENT_NAMES = [
  'content_view',
  'content_like',
  'content_bookmark',
  'whatsapp_unit_open',
  'campaign_view',
  'campaign_cta_click',
] as const;
export const analyticsEventNameSchema = z.enum(ANALYTICS_EVENT_NAMES);
export type AnalyticsEventName = z.infer<typeof analyticsEventNameSchema>;

export const EVENT_REQUIRED_CONSENT: Record<AnalyticsEventName, AnalyticsConsentCategory> = {
  content_view: 'analytics',
  content_like: 'analytics',
  content_bookmark: 'analytics',
  whatsapp_unit_open: 'analytics',
  campaign_view: 'marketing',
  campaign_cta_click: 'marketing',
};

export function requiredConsentForEvent(name: AnalyticsEventName): AnalyticsConsentCategory {
  return EVENT_REQUIRED_CONSENT[name];
}

export function hasActiveOptionalConsent(
  records: readonly Pick<ConsentRecord, 'type' | 'granted' | 'revokedAt'>[],
  requiredType: Extract<ConsentTypeName, 'analytics' | 'marketing'>,
): boolean {
  return records.some(
    (record) => record.type === requiredType && record.granted && record.revokedAt === null,
  );
}

const FORBIDDEN_PII_KEY_PATTERN =
  /(phone|telefon|national_?id|tc_?no|kimlik|email|eposta|first_?name|last_?name|full_?name|soyad|card_?number|password|secret|token|^tc$|^ad$|^name$)/i;
const POSSIBLE_PII_DIGITS_PATTERN = /\b\d{10,16}\b/;

const primitivePropertyValueSchema = z.union([
  z
    .string()
    .max(120)
    .refine((val) => !POSSIBLE_PII_DIGITS_PATTERN.test(val), {
      message: 'Analitik özelliklerinde telefon veya kimlik numarası gönderilemez.',
    }),
  z.number().finite(),
  z.boolean(),
  z.null(),
]);

export const trackAnalyticsEventSchema = z.object({
  name: analyticsEventNameSchema,
  properties: z
    .record(
      z
        .string()
        .min(1)
        .max(48)
        .refine((key) => !FORBIDDEN_PII_KEY_PATTERN.test(key), {
          message: 'Kişisel veri (PII) anahtarları analitik olaylarında kullanılamaz.',
        }),
      primitivePropertyValueSchema,
    )
    .refine((obj) => Object.keys(obj).length <= 12, {
      message: 'En fazla 12 özellik gönderilebilir.',
    })
    .default({}),
});
export type TrackAnalyticsEventInput = z.infer<typeof trackAnalyticsEventSchema>;

export const trackAnalyticsEventResponseSchema = z.object({
  accepted: z.boolean(),
  requiredConsent: analyticsConsentCategorySchema,
  reason: z.enum(['recorded', 'consent_missing']),
});
export type TrackAnalyticsEventResponse = z.infer<typeof trackAnalyticsEventResponseSchema>;
