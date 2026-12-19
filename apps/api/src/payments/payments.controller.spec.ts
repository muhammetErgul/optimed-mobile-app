import { ForbiddenException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env';
import { PaymentsController } from './payments.controller';
import type { PaymentsService } from './payments.service';

const USER = { id: 'user-1', role: 'patient' };
const PAYMENT_ID = '2b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';

function build(enabled: boolean): { controller: PaymentsController; refundPayment: jest.Mock } {
  const refundPayment = jest.fn().mockResolvedValue({
    patientId: 'patient-1',
    order: { id: 'order-1' },
    payment: { id: PAYMENT_ID },
  });
  const config = { get: jest.fn().mockReturnValue(enabled) } as unknown as ConfigService<Env, true>;
  const controller = new PaymentsController({ refundPayment } as unknown as PaymentsService, config);
  return { controller, refundPayment };
}

describe('PaymentsController refund policy', () => {
  it('rejects patient self-service refunds by default without calling the service', async () => {
    const { controller, refundPayment } = build(false);

    await expect(controller.refund(USER, PAYMENT_ID, {}, {} as never)).rejects.toThrow(
      ForbiddenException,
    );
    expect(refundPayment).not.toHaveBeenCalled();
  });

  it('allows the refund when the policy flag is explicitly enabled', async () => {
    const { controller, refundPayment } = build(true);

    await controller.refund(USER, PAYMENT_ID, {}, {} as never);

    expect(refundPayment).toHaveBeenCalledWith(USER.id, PAYMENT_ID, {});
  });
});
