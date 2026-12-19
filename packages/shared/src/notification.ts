import { z } from 'zod';
import { paginationQuerySchema } from './pagination';

export const NOTIFICATION_CHANNELS = ['push', 'sms', 'whatsapp', 'in_app'] as const;
export const notificationChannelSchema = z.enum(NOTIFICATION_CHANNELS);
export type NotificationChannelName = z.infer<typeof notificationChannelSchema>;

export const PUSH_PLATFORMS = ['ios', 'android', 'web'] as const;
export const pushPlatformSchema = z.enum(PUSH_PLATFORMS);
export type PushPlatformName = z.infer<typeof pushPlatformSchema>;

export const NOTIFICATION_PURPOSES = ['marketing', 'transactional'] as const;
export const notificationPurposeSchema = z.enum(NOTIFICATION_PURPOSES);
export type NotificationPurposeName = z.infer<typeof notificationPurposeSchema>;

export const notificationItemSchema = z.object({
  id: z.string().uuid(),
  channel: notificationChannelSchema,
  type: z.string().min(1),
  title: z.string().min(1),
  body: z.string().min(1),
  resultId: z.string().uuid().nullable(),
  createdAt: z.string().datetime(),
  readAt: z.string().datetime().nullable(),
});
export type NotificationItem = z.infer<typeof notificationItemSchema>;

export const listNotificationsQuerySchema = paginationQuerySchema.extend({
  unreadOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
});
export type ListNotificationsQuery = z.infer<typeof listNotificationsQuerySchema>;

export const unreadCountResponseSchema = z.object({
  unreadCount: z.number().int().nonnegative(),
});
export type UnreadCountResponse = z.infer<typeof unreadCountResponseSchema>;

export const registerPushTokenSchema = z.object({
  token: z.string().trim().min(12).max(512),
  platform: pushPlatformSchema,
});
export type RegisterPushTokenInput = z.infer<typeof registerPushTokenSchema>;

export const unregisterPushTokenSchema = z.object({
  token: z.string().trim().min(12).max(512),
});
export type UnregisterPushTokenInput = z.infer<typeof unregisterPushTokenSchema>;

export const pushTokenRecordSchema = z.object({
  id: z.string().uuid(),
  platform: pushPlatformSchema,
  isActive: z.boolean(),
  lastSeenAt: z.string().datetime(),
});
export type PushTokenRecord = z.infer<typeof pushTokenRecordSchema>;

export const notificationSegmentFilterSchema = z
  .object({
    hospitalId: z.string().uuid().optional(),
    organizationId: z.string().uuid().optional(),
    locale: z.enum(['tr', 'en', 'ar', 'bg', 'ro']).optional(),
    onlyWithPushToken: z.boolean().default(false),
    onlyWithCompletedAppointments: z.boolean().default(false),
  })
  .prefault({});
export type NotificationSegmentFilter = z.infer<typeof notificationSegmentFilterSchema>;

export const sendSegmentedNotificationSchema = z.object({
  channel: notificationChannelSchema.default('push'),
  purpose: notificationPurposeSchema.default('marketing'),
  type: z.string().trim().min(2).max(64).default('segment_broadcast'),
  title: z.string().trim().min(2).max(140),
  body: z.string().trim().min(2).max(600),
  segment: notificationSegmentFilterSchema,
  scheduledAt: z.string().datetime().optional(),
});
export type SendSegmentedNotificationInput = z.infer<typeof sendSegmentedNotificationSchema>;

export const sendSegmentedNotificationResponseSchema = z.object({
  enqueuedCount: z.number().int().nonnegative(),
  pushDeliveredCount: z.number().int().nonnegative(),
  whatsappDeliveredCount: z.number().int().nonnegative(),
});
export type SendSegmentedNotificationResponse = z.infer<
  typeof sendSegmentedNotificationResponseSchema
>;
