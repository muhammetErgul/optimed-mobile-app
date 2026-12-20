import { z } from 'zod';

export const ATTRIBUTION_CHANNELS = [
  'google_ads',
  'meta',
  'organic',
  'direct',
  'referral',
] as const;
export const attributionChannelSchema = z.enum(ATTRIBUTION_CHANNELS);
export type AttributionChannel = z.infer<typeof attributionChannelSchema>;

export const ATTRIBUTION_EVENTS = [
  'app_install',
  'campaign_click',
  'appointment_booked',
  'order_paid',
] as const;
export const attributionEventSchema = z.enum(ATTRIBUTION_EVENTS);
export type AttributionEvent = z.infer<typeof attributionEventSchema>;

export const utmAttributionSchema = z
  .object({
    channel: attributionChannelSchema,
    source: z.string().trim().min(1).max(80),
    medium: z.string().trim().max(80).optional(),
    campaign: z.string().trim().max(120).optional(),
    content: z.string().trim().max(120).optional(),
    term: z.string().trim().max(120).optional(),
    clickId: z.string().trim().max(160).optional(),
  })
  .strict();
export type UtmAttribution = z.infer<typeof utmAttributionSchema>;

export const trackAttributionSchema = z
  .object({
    eventName: attributionEventSchema,
    utm: utmAttributionSchema,
    campaignId: z.string().uuid().optional(),
  })
  .strict();
export type TrackAttributionInput = z.infer<typeof trackAttributionSchema>;

export const trackAttributionResponseSchema = z.object({
  accepted: z.boolean(),
  reason: z.enum(['recorded', 'consent_missing']),
  forwardedToProvider: z.boolean(),
  provider: z.string().min(1),
});
export type TrackAttributionResponse = z.infer<typeof trackAttributionResponseSchema>;

export const marketingSummaryResponseSchema = z.object({
  totalEvents: z.number().int().nonnegative(),
  byChannel: z.record(z.string(), z.number().int().nonnegative()),
  byCampaign: z.array(
    z.object({
      campaign: z.string(),
      count: z.number().int().nonnegative(),
    }),
  ),
});
export type MarketingSummaryResponse = z.infer<typeof marketingSummaryResponseSchema>;

export const cmsSyncResponseSchema = z.object({
  source: z.literal('optimed_cms'),
  driver: z.enum(['mock', 'wordpress_rest']),
  importedCount: z.number().int().nonnegative(),
  skippedCount: z.number().int().nonnegative(),
  syncedAt: z.string().datetime(),
  isMock: z.boolean(),
});
export type CmsSyncResponse = z.infer<typeof cmsSyncResponseSchema>;
