import { z } from 'zod';
import { aiLocaleSchema } from './ai';

export const TELEHEALTH_SESSION_STATUSES = [
  'scheduled',
  'waiting_room',
  'in_progress',
  'completed',
  'cancelled',
] as const;
export const telehealthSessionStatusSchema = z.enum(TELEHEALTH_SESSION_STATUSES);
export type TelehealthSessionStatus = z.infer<typeof telehealthSessionStatusSchema>;

export const createTelehealthSessionSchema = z
  .object({
    appointmentId: z.string().uuid(),
    locale: aiLocaleSchema.optional(),
  })
  .strict();
export type CreateTelehealthSessionInput = z.infer<typeof createTelehealthSessionSchema>;

export const telehealthSessionSchema = z.object({
  sessionId: z.string().min(1),
  appointmentId: z.string().uuid(),
  status: telehealthSessionStatusSchema,
  roomUrl: z.string().url(),
  joinToken: z.string().min(8),
  provider: z.string().min(1),
  expiresAt: z.string().datetime(),
  canJoinNow: z.boolean(),
  disclaimer: z.string().min(1),
  isMock: z.boolean(),
});
export type TelehealthSession = z.infer<typeof telehealthSessionSchema>;

export const sendTelehealthMessageSchema = z
  .object({
    message: z.string().trim().min(1).max(1000),
  })
  .strict();
export type SendTelehealthMessageInput = z.infer<typeof sendTelehealthMessageSchema>;

export const telehealthMessageSchema = z.object({
  id: z.string().uuid(),
  senderRole: z.enum(['patient', 'clinician', 'system']),
  message: z.string().min(1).max(1000),
  emergencyFlag: z.boolean(),
  createdAt: z.string().datetime(),
});
export type TelehealthMessage = z.infer<typeof telehealthMessageSchema>;

export const telehealthMessagesResponseSchema = z.object({
  appointmentId: z.string().uuid(),
  items: z.array(telehealthMessageSchema),
});
export type TelehealthMessagesResponse = z.infer<typeof telehealthMessagesResponseSchema>;
