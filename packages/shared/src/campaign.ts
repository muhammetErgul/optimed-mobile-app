import { z } from 'zod';
import { translationsMapSchema } from './i18n';
import { paginationQuerySchema } from './pagination';

export const DISCOUNT_EFFECT_TYPES = ['percent', 'amount'] as const;
export const discountEffectTypeSchema = z.enum(DISCOUNT_EFFECT_TYPES);
export type DiscountEffectTypeName = z.infer<typeof discountEffectTypeSchema>;

export const PATIENT_GROUPS = [
  'general',
  'new_patient',
  'senior_65_plus',
  'child_under_18',
] as const;
export const patientGroupSchema = z.enum(PATIENT_GROUPS);
export type PatientGroupName = z.infer<typeof patientGroupSchema>;

export const APP_CHANNELS = ['mobile_app', 'web'] as const;
export const appChannelSchema = z.enum(APP_CHANNELS);
export type AppChannelName = z.infer<typeof appChannelSchema>;

/**
 * Validated JSON shape stored in `discount_rules.conditions`.
 * Every field is optional; an omitted field imposes no restriction on that dimension.
 */
export const discountRuleConditionsSchema = z.object({
  /** Service / department / branch targeting */
  serviceCodes: z.array(z.string().min(1)).optional(),
  departmentSlugs: z.array(z.string().min(1)).optional(),
  hospitalCodes: z.array(z.string().min(1)).optional(),
  minSubtotal: z.number().nonnegative().optional(),

  /** Patient demographic / lifecycle group */
  patientGroups: z.array(patientGroupSchema).optional(),

  /** Contracted organization targeting */
  organizationIds: z.array(z.string().uuid()).optional(),
  organizationCodes: z.array(z.string().min(1)).optional(),

  /** Rule-level date window (in addition to campaign startsAt/endsAt) */
  startsAt: z.string().datetime().optional(),
  endsAt: z.string().datetime().optional(),

  /** Per-user usage cap (global cap lives on `discount_rules.usage_limit`) */
  perUserLimit: z.number().int().positive().optional(),

  /** App channel & engagement conditions */
  channels: z.array(appChannelSchema).optional(),
  requiresMobileApp: z.boolean().optional(),

  /** Transaction / clinical history conditions */
  minCompletedAppointments: z.number().int().nonnegative().optional(),
  maxCompletedAppointments: z.number().int().nonnegative().optional(),
  minPreviousOrders: z.number().int().nonnegative().optional(),
  maxPreviousOrders: z.number().int().nonnegative().optional(),
});
export type DiscountRuleConditions = z.infer<typeof discountRuleConditionsSchema>;

export const discountRuleSummarySchema = z.object({
  id: z.string().uuid(),
  effectType: discountEffectTypeSchema,
  effectValue: z.number().positive(),
  priority: z.number().int(),
  combinable: z.boolean(),
  usageLimit: z.number().int().positive().nullable(),
  usedCount: z.number().int().nonnegative(),
  conditions: discountRuleConditionsSchema,
});
export type DiscountRuleSummary = z.infer<typeof discountRuleSummarySchema>;

export const campaignItemSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(1),
  title: z.string().min(1),
  description: z.string().nullable(),
  imageUrl: z.string().nullable(),
  hospitalId: z.string().uuid().nullable(),
  hospitalName: z.string().nullable(),
  organizationId: z.string().uuid().nullable(),
  startsAt: z.string().datetime().nullable(),
  endsAt: z.string().datetime().nullable(),
  isActive: z.boolean(),
  rules: z.array(discountRuleSummarySchema),
});
export type CampaignItem = z.infer<typeof campaignItemSchema>;

export const listCampaignsQuerySchema = paginationQuerySchema.extend({
  hospitalId: z.string().uuid().optional(),
});
export type ListCampaignsQuery = z.infer<typeof listCampaignsQuerySchema>;

export const quoteCartItemSchema = z.object({
  serviceCode: z.string().min(1).max(64),
  title: z.string().min(1).max(160),
  departmentSlug: z.string().min(1).max(64).optional(),
  unitPrice: z.number().positive().max(1_000_000),
  quantity: z.number().int().min(1).max(20).default(1),
});
export type QuoteCartItem = z.infer<typeof quoteCartItemSchema>;

export const calculateQuoteSchema = z.object({
  hospitalId: z.string().uuid().optional(),
  hospitalCode: z.string().min(1).max(40).optional(),
  channel: appChannelSchema.default('mobile_app'),
  items: z.array(quoteCartItemSchema).min(1, 'En az bir hizmet seçilmelidir.').max(25),
});
export type CalculateQuoteInput = z.infer<typeof calculateQuoteSchema>;

export const appliedDiscountSchema = z.object({
  ruleId: z.string().uuid(),
  campaignId: z.string().uuid(),
  campaignTitle: z.string(),
  effectType: discountEffectTypeSchema,
  effectValue: z.number().positive(),
  amount: z.number().nonnegative(),
});
export type AppliedDiscount = z.infer<typeof appliedDiscountSchema>;

export const quoteResponseSchema = z.object({
  currency: z.literal('TRY'),
  subtotal: z.number().nonnegative(),
  discountTotal: z.number().nonnegative(),
  total: z.number().nonnegative(),
  items: z.array(
    quoteCartItemSchema.extend({
      lineTotal: z.number().nonnegative(),
    }),
  ),
  appliedDiscounts: z.array(appliedDiscountSchema),
});
export type QuoteResponse = z.infer<typeof quoteResponseSchema>;

// ---------- Admin DTO Schemas ----------

export const createDiscountRuleInputSchema = z
  .object({
    effectType: discountEffectTypeSchema,
    effectValue: z.number().positive(),
    priority: z.number().int().min(-100).max(1000).default(0),
    combinable: z.boolean().default(false),
    usageLimit: z.number().int().positive().nullable().optional(),
    conditions: discountRuleConditionsSchema.default({}),
  })
  .superRefine((rule, ctx) => {
    if (rule.effectType === 'percent' && rule.effectValue > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['effectValue'],
        message: 'Yüzde indirim 100 değerini aşamaz.',
      });
    }
  });
export type CreateDiscountRuleInput = z.infer<typeof createDiscountRuleInputSchema>;

export const createCampaignSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug yalnızca küçük harf, rakam ve tire içerebilir.'),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).nullable().optional(),
  translations: translationsMapSchema.nullable().optional(),
  imageUrl: z.string().url().nullable().optional(),
  hospitalId: z.string().uuid().nullable().optional(),
  organizationId: z.string().uuid().nullable().optional(),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  isActive: z.boolean().default(true),
  rules: z.array(createDiscountRuleInputSchema).min(1, 'En az bir indirim kuralı tanımlanmalıdır.'),
});
export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;

export const updateCampaignSchema = createCampaignSchema.partial().omit({ slug: true });
export type UpdateCampaignInput = z.infer<typeof updateCampaignSchema>;

export const queueCampaignNotificationSchema = z.object({
  channel: z.enum(['push', 'in_app', 'sms']).default('push'),
  title: z.string().trim().min(2).max(140).optional(),
  body: z.string().trim().min(2).max(500).optional(),
  organizationId: z.string().uuid().optional(),
  hospitalId: z.string().uuid().optional(),
  onlyWithCompletedAppointments: z.boolean().default(false),
  scheduledAt: z.string().datetime().optional(),
});
export type QueueCampaignNotificationInput = z.infer<typeof queueCampaignNotificationSchema>;

export const queueCampaignNotificationResponseSchema = z.object({
  campaignId: z.string().uuid(),
  enqueuedCount: z.number().int().nonnegative(),
});
export type QueueCampaignNotificationResponse = z.infer<
  typeof queueCampaignNotificationResponseSchema
>;
