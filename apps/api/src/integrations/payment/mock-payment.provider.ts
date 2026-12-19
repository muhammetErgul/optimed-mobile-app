import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ERROR_CODES } from '@optimed/shared';
import { createHmac, randomUUID } from 'node:crypto';
import { safeEqualHex } from '../../common/crypto.util';
import type { Env } from '../../config/env';
import type {
  PaymentInitiateInput,
  PaymentInitiateResult,
  PaymentProvider,
  PaymentRefundInput,
  PaymentRefundResult,
  PaymentThreeDSecureInput,
  PaymentVerificationResult,
} from './payment.provider';

interface MockPaymentSession {
  providerReference: string;
  orderId: string;
  amount: number;
  currency: 'TRY';
  threeDSecureToken: string;
  status: 'requires_action' | 'succeeded' | 'failed' | 'refunded';
  paidAt: string | null;
  refundedAt: string | null;
}

/**
 * Deterministic in-memory mock payment gateway simulating hosted 3D Secure checkout,
 * status verification, refund, and HMAC-SHA256 webhook signature checks.
 * Stores ZERO card data — only opaque provider references and 3DS session tokens.
 */
@Injectable()
export class MockPaymentProvider implements PaymentProvider {
  readonly name = 'mock';

  private readonly sessionsByRef = new Map<string, MockPaymentSession>();
  private readonly sessionsByIdempotency = new Map<string, MockPaymentSession>();

  constructor(private readonly config: ConfigService<Env, true>) {}

  initiate(input: PaymentInitiateInput): Promise<PaymentInitiateResult> {
    const existing = this.sessionsByIdempotency.get(input.idempotencyKey);
    if (existing) {
      return Promise.resolve({
        provider: this.name,
        providerReference: existing.providerReference,
        status: existing.status === 'succeeded' ? 'succeeded' : 'requires_action',
        threeDSecureUrl: this.buildThreeDSecureUrl(existing),
        threeDSecureToken: existing.threeDSecureToken,
      });
    }

    const providerReference = `mock_pay_${randomUUID().replace(/-/g, '').slice(0, 20)}`;
    const threeDSecureToken = `mock_3ds_${randomUUID().replace(/-/g, '').slice(0, 24)}`;

    const session: MockPaymentSession = {
      providerReference,
      orderId: input.orderId,
      amount: input.amount,
      currency: input.currency,
      threeDSecureToken,
      status: 'requires_action',
      paidAt: null,
      refundedAt: null,
    };

    this.sessionsByRef.set(providerReference, session);
    this.sessionsByIdempotency.set(input.idempotencyKey, session);

    return Promise.resolve({
      provider: this.name,
      providerReference,
      status: 'requires_action',
      threeDSecureUrl: this.buildThreeDSecureUrl(session, input.returnUrl),
      threeDSecureToken,
    });
  }

  completeThreeDSecure(input: PaymentThreeDSecureInput): Promise<PaymentVerificationResult> {
    const session = this.sessionsByRef.get(input.providerReference);
    if (!session) {
      throw new NotFoundException({
        code: ERROR_CODES.PAYMENT_NOT_FOUND,
        message: 'Ödeme oturumu sağlayıcı tarafında bulunamadı.',
      });
    }

    if (input.threeDSecureToken && input.threeDSecureToken !== session.threeDSecureToken) {
      throw new BadRequestException({
        code: ERROR_CODES.PAYMENT_INVALID_STATE,
        message: '3D Secure doğrulama anahtarı geçersiz.',
      });
    }

    if (session.status === 'refunded') {
      throw new ConflictException({
        code: ERROR_CODES.PAYMENT_INVALID_STATE,
        message: 'İade edilmiş bir ödeme oturumu tekrar doğrulanamaz.',
      });
    }

    if (session.status === 'requires_action') {
      if (input.outcome === 'authenticated') {
        session.status = 'succeeded';
        session.paidAt = new Date().toISOString();
      } else {
        session.status = 'failed';
      }
    }

    return Promise.resolve(this.toVerification(session));
  }

  verify(providerReference: string): Promise<PaymentVerificationResult> {
    const session = this.sessionsByRef.get(providerReference);
    if (!session) {
      throw new NotFoundException({
        code: ERROR_CODES.PAYMENT_NOT_FOUND,
        message: 'Ödeme referansı sağlayıcı tarafında bulunamadı.',
      });
    }
    return Promise.resolve(this.toVerification(session));
  }

  refund(input: PaymentRefundInput): Promise<PaymentRefundResult> {
    const session = this.sessionsByRef.get(input.providerReference);
    if (!session) {
      throw new NotFoundException({
        code: ERROR_CODES.PAYMENT_NOT_FOUND,
        message: 'İade edilecek ödeme referansı sağlayıcı tarafında bulunamadı.',
      });
    }

    if (session.status === 'refunded' && session.refundedAt) {
      return Promise.resolve({
        providerReference: session.providerReference,
        status: 'refunded',
        refundedAt: session.refundedAt,
      });
    }

    if (session.status !== 'succeeded') {
      throw new ConflictException({
        code: ERROR_CODES.PAYMENT_INVALID_STATE,
        message: 'Yalnızca başarıyla tamamlanmış ödemeler iade edilebilir.',
      });
    }

    const refundedAt = new Date().toISOString();
    session.status = 'refunded';
    session.refundedAt = refundedAt;

    return Promise.resolve({
      providerReference: session.providerReference,
      status: 'refunded',
      refundedAt,
    });
  }

  verifyWebhookSignature(rawPayload: string, signatureHeader: string | undefined): boolean {
    if (!signatureHeader || !/^[0-9a-f]{64}$/i.test(signatureHeader.trim())) {
      return false;
    }
    const expected = this.signWebhookPayload(rawPayload);
    return safeEqualHex(signatureHeader.trim().toLowerCase(), expected);
  }

  signWebhookPayload(rawPayload: string): string {
    const secret =
      this.config.get('PAYMENT_WEBHOOK_SECRET', { infer: true }) ??
      this.config.get('JWT_SECRET', { infer: true });
    return createHmac('sha256', `payment-webhook:${secret}`).update(rawPayload).digest('hex');
  }

  private buildThreeDSecureUrl(session: MockPaymentSession, returnUrl?: string): string {
    const url = new URL('https://mock-3ds.optimed.local/challenge');
    url.searchParams.set('ref', session.providerReference);
    url.searchParams.set('token', session.threeDSecureToken);
    if (returnUrl) {
      url.searchParams.set('returnUrl', returnUrl);
    }
    return url.toString();
  }

  private toVerification(session: MockPaymentSession): PaymentVerificationResult {
    return {
      providerReference: session.providerReference,
      status: session.status,
      paidAt: session.paidAt,
      refundedAt: session.refundedAt,
    };
  }
}
