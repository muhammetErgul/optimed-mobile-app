import {
  initiatePaymentResponseSchema,
  orderDetailSchema,
  paginatedSchema,
  paymentRecordSchema,
  type CompleteThreeDSecureInput,
  type CreateOrderInput,
  type InitiatePaymentInput,
  type InitiatePaymentResponse,
  type OrderDetail,
  type Paginated,
  type PaymentRecord,
  type RefundPaymentInput,
} from '@optimed/shared';
import { z } from 'zod';
import { api } from './api';

const paginatedOrdersSchema = paginatedSchema(orderDetailSchema);

export const paymentOutcomeSchema = z.object({
  order: orderDetailSchema,
  payment: paymentRecordSchema,
});

export interface PaymentOutcome {
  order: OrderDetail;
  payment: PaymentRecord;
}

export function createOrder(input: CreateOrderInput): Promise<OrderDetail> {
  return api.post('/v1/orders', {
    body: input,
    schema: orderDetailSchema,
  });
}

export function listMyOrders(page = 1, pageSize = 20): Promise<Paginated<OrderDetail>> {
  return api.get(`/v1/orders?page=${page}&pageSize=${pageSize}`, {
    schema: paginatedOrdersSchema,
  });
}

export function fetchOrderDetail(orderId: string): Promise<OrderDetail> {
  return api.get(`/v1/orders/${encodeURIComponent(orderId)}`, {
    schema: orderDetailSchema,
  });
}

export function initiatePayment(input: InitiatePaymentInput): Promise<InitiatePaymentResponse> {
  return api.post('/v1/payments/initiate', {
    body: input,
    schema: initiatePaymentResponseSchema,
  });
}

export function completeThreeDSecure(
  paymentId: string,
  input: CompleteThreeDSecureInput,
): Promise<PaymentOutcome> {
  return api.post(`/v1/payments/${encodeURIComponent(paymentId)}/3ds-callback`, {
    body: input,
    schema: paymentOutcomeSchema,
  });
}

export function verifyPayment(paymentId: string): Promise<PaymentOutcome> {
  return api.post(`/v1/payments/${encodeURIComponent(paymentId)}/verify`, {
    schema: paymentOutcomeSchema,
  });
}

export function refundPayment(
  paymentId: string,
  input: RefundPaymentInput = {},
): Promise<PaymentOutcome> {
  return api.post(`/v1/payments/${encodeURIComponent(paymentId)}/refund`, {
    body: input,
    schema: paymentOutcomeSchema,
  });
}
