import type { PaymentStatusName } from '@optimed/shared';

export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');

export interface PaymentInitiateInput {
  orderId: string;
  amount: number;
  currency: 'TRY';
  idempotencyKey: string;
  returnUrl?: string;
}

export interface PaymentInitiateResult {
  provider: string;
  providerReference: string;
  status: 'requires_action' | 'succeeded';
  threeDSecureUrl: string | null;
  threeDSecureToken: string | null;
}

export interface PaymentThreeDSecureInput {
  providerReference: string;
  outcome: 'authenticated' | 'failed';
  threeDSecureToken?: string;
}

export interface PaymentVerificationResult {
  providerReference: string;
  status: Extract<PaymentStatusName, 'requires_action' | 'succeeded' | 'failed' | 'refunded'>;
  paidAt: string | null;
  refundedAt: string | null;
}

export interface PaymentRefundInput {
  providerReference: string;
  amount: number;
  reason?: string;
}

export interface PaymentRefundResult {
  providerReference: string;
  status: 'refunded';
  refundedAt: string;
}

/**
 * Payment gateway abstraction (hosted checkout / 3D Secure).
 * PCI rule: raw card numbers (PAN), CVV, or expiry dates MUST NEVER pass through this interface.
 */
export interface PaymentProvider {
  readonly name: string;
  initiate(input: PaymentInitiateInput): Promise<PaymentInitiateResult>;
  completeThreeDSecure(input: PaymentThreeDSecureInput): Promise<PaymentVerificationResult>;
  verify(providerReference: string): Promise<PaymentVerificationResult>;
  refund(input: PaymentRefundInput): Promise<PaymentRefundResult>;
  verifyWebhookSignature(rawPayload: string, signatureHeader: string | undefined): boolean;
}
