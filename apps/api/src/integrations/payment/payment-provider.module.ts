import { Module, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ERROR_CODES } from '@optimed/shared';
import type { Env } from '../../config/env';
import { MockPaymentProvider } from './mock-payment.provider';
import { PAYMENT_PROVIDER, type PaymentProvider } from './payment.provider';

function createUnimplementedGateway(driverName: string): PaymentProvider {
  const reject = (): Promise<never> =>
    Promise.reject(
      new ServiceUnavailableException({
        code: ERROR_CODES.PAYMENT_PROVIDER_ERROR,
        message: `${driverName} sanal POS entegrasyonu henüz yapılandırılmadı.`,
      }),
    );

  return {
    name: driverName,
    initiate: reject,
    completeThreeDSecure: reject,
    verify: reject,
    refund: reject,
    verifyWebhookSignature: () => false,
  };
}

@Module({
  providers: [
    MockPaymentProvider,
    {
      provide: PAYMENT_PROVIDER,
      inject: [ConfigService, MockPaymentProvider],
      useFactory: (
        config: ConfigService<Env, true>,
        mockProvider: MockPaymentProvider,
      ): PaymentProvider => {
        const driver = config.get('PAYMENT_DRIVER', { infer: true });
        switch (driver) {
          case 'mock':
            return mockProvider;
          case 'iyzico':
          case 'paytr':
            // TODO(payment): Implement real hosted 3D Secure gateway adapter once POS credentials arrive.
            return createUnimplementedGateway(driver);
        }
      },
    },
  ],
  exports: [PAYMENT_PROVIDER, MockPaymentProvider],
})
export class PaymentProviderModule {}
