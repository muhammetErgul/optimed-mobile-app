import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CompleteThreeDSecureInput,
  CreateOrderInput,
  InitiatePaymentResponse,
  OrderDetail,
} from '@optimed/shared';
import { saveOwnProfile } from '@/services/patientService';
import {
  completeThreeDSecure,
  createOrder,
  fetchOrderDetail,
  initiatePayment,
  listMyOrders,
  refundPayment,
  type PaymentOutcome,
} from '@/services/paymentService';

export function createPaymentIdempotencyKey(prefix: 'ord' | 'pay'): string {
  const rand = Math.random().toString(36).slice(2, 12);
  return `${prefix}-${Date.now()}-${rand}`;
}

export function useMyOrders() {
  return useQuery({
    queryKey: ['orders', 'mine'],
    queryFn: () => listMyOrders(1, 30),
  });
}

export function useOrderDetail(orderId: string | null) {
  return useQuery({
    queryKey: ['orders', 'detail', orderId],
    queryFn: () => fetchOrderDetail(orderId ?? ''),
    enabled: Boolean(orderId),
  });
}

export interface StartCheckoutParams {
  orderInput: CreateOrderInput;
  paymentIdempotencyKey: string;
  newProfile?: { firstName: string; lastName: string };
}

export interface StartedCheckoutSession {
  order: OrderDetail;
  initiated: InitiatePaymentResponse;
}

export function useStartCheckout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: StartCheckoutParams): Promise<StartedCheckoutSession> => {
      if (params.newProfile) {
        await saveOwnProfile({
          firstName: params.newProfile.firstName,
          lastName: params.newProfile.lastName,
          gender: 'unspecified',
        });
        await queryClient.invalidateQueries({ queryKey: ['patient', 'me'] });
      }

      const order = await createOrder(params.orderInput);
      const initiated = await initiatePayment({
        orderId: order.id,
        idempotencyKey: params.paymentIdempotencyKey,
      });

      return { order, initiated };
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useCompleteThreeDSecure() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: {
      paymentId: string;
      input: CompleteThreeDSecureInput;
    }): Promise<PaymentOutcome> => completeThreeDSecure(params.paymentId, params.input),
    onSuccess: (outcome) => {
      queryClient.setQueryData(['orders', 'detail', outcome.order.id], outcome.order);
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
  });
}

export function useRefundPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: { paymentId: string; reason?: string }): Promise<PaymentOutcome> =>
      refundPayment(params.paymentId, params.reason ? { reason: params.reason } : {}),
    onSuccess: (outcome) => {
      queryClient.setQueryData(['orders', 'detail', outcome.order.id], outcome.order);
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}
