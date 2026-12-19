import { z } from 'zod';
import { appChannelSchema, appliedDiscountSchema, quoteCartItemSchema } from './campaign';
import { paginationQuerySchema } from './pagination';

export const ORDER_STATUSES = ['pending', 'paid', 'cancelled', 'refunded'] as const;
export const orderStatusSchema = z.enum(ORDER_STATUSES);
export type OrderStatusName = z.infer<typeof orderStatusSchema>;

export const PAYMENT_STATUSES = [
  'initiated',
  'requires_action',
  'succeeded',
  'failed',
  'refunded',
] as const;
export const paymentStatusSchema = z.enum(PAYMENT_STATUSES);
export type PaymentStatusName = z.infer<typeof paymentStatusSchema>;

/**
 * Creates a pending order. Prices are verified/calculated server-side with DiscountEngine.
 * `.strict()` guarantees unexpected fields (such as accidental card numbers) are rejected immediately.
 */
export const createOrderSchema = z
  .object({
    hospitalId: z.string().uuid().optional(),
    hospitalCode: z.string().min(1).max(40).optional(),
    appointmentId: z.string().uuid().optional(),
    channel: appChannelSchema.default('mobile_app'),
    items: z.array(quoteCartItemSchema).min(1, 'En az bir hizmet seçilmelidir.').max(25),
    idempotencyKey: z.string().min(8).max(128).optional(),
  })
  .strict();
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const orderLineItemSchema = quoteCartItemSchema.extend({
  lineTotal: z.number().nonnegative(),
});
export type OrderLineItem = z.infer<typeof orderLineItemSchema>;

export const paymentRecordSchema = z.object({
  id: z.string().uuid(),
  orderId: z.string().uuid(),
  provider: z.string(),
  providerReference: z.string().nullable(),
  status: paymentStatusSchema,
  amount: z.number().nonnegative(),
  currency: z.literal('TRY'),
  paidAt: z.string().datetime().nullable(),
  refundedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});
export type PaymentRecord = z.infer<typeof paymentRecordSchema>;

export const orderDetailSchema = z.object({
  id: z.string().uuid(),
  patientId: z.string().uuid(),
  organizationId: z.string().uuid().nullable(),
  appointmentId: z.string().uuid().nullable(),
  status: orderStatusSchema,
  currency: z.literal('TRY'),
  subtotal: z.number().nonnegative(),
  discountTotal: z.number().nonnegative(),
  total: z.number().nonnegative(),
  items: z.array(orderLineItemSchema),
  appliedDiscounts: z.array(appliedDiscountSchema),
  createdAt: z.string().datetime(),
  payments: z.array(paymentRecordSchema),
});
export type OrderDetail = z.infer<typeof orderDetailSchema>;

/**
 * Initiates a hosted 3D Secure payment session for an order.
 * `.strict()` ensures raw card/PAN/CVV fields can NEVER be submitted to our API.
 */
export const initiatePaymentSchema = z
  .object({
    orderId: z.string().uuid('Geçerli bir sipariş seçin.'),
    idempotencyKey: z.string().min(8).max(128).optional(),
    returnUrl: z.string().url().optional(),
  })
  .strict();
export type InitiatePaymentInput = z.infer<typeof initiatePaymentSchema>;

export const initiatePaymentResponseSchema = z.object({
  payment: paymentRecordSchema,
  threeDSecureUrl: z.string().nullable(),
  threeDSecureToken: z.string().nullable(),
});
export type InitiatePaymentResponse = z.infer<typeof initiatePaymentResponseSchema>;

export const completeThreeDSecureSchema = z
  .object({
    outcome: z.enum(['authenticated', 'failed']).default('authenticated'),
    threeDSecureToken: z.string().min(4).max(256).optional(),
  })
  .strict();
export type CompleteThreeDSecureInput = z.infer<typeof completeThreeDSecureSchema>;

export const refundPaymentSchema = z
  .object({
    reason: z.string().trim().max(240).optional(),
  })
  .strict();
export type RefundPaymentInput = z.infer<typeof refundPaymentSchema>;

export const paymentWebhookPayloadSchema = z.object({
  eventId: z.string().min(4).max(128),
  eventType: z.enum(['payment.succeeded', 'payment.failed', 'payment.refunded']),
  providerReference: z.string().min(4).max(128),
});
export type PaymentWebhookPayload = z.infer<typeof paymentWebhookPayloadSchema>;

export const listOrdersQuerySchema = paginationQuerySchema;
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
