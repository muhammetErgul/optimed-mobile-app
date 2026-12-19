import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createOrderSchema, initiatePaymentSchema } from './index';

const SAMPLE_UUID = '2b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';

test('initiatePaymentSchema strictly rejects raw card/PAN/CVV fields', () => {
  const ok = initiatePaymentSchema.safeParse({
    orderId: SAMPLE_UUID,
    idempotencyKey: 'pay-idem-123456',
  });
  assert.equal(ok.success, true);

  const withCard = initiatePaymentSchema.safeParse({
    orderId: SAMPLE_UUID,
    cardNumber: '4111111111111111',
  });
  assert.equal(withCard.success, false);
});

test('createOrderSchema validates cart items and rejects unknown fields', () => {
  const ok = createOrderSchema.safeParse({
    channel: 'mobile_app',
    items: [{ serviceCode: 'CHK-FULL', title: 'Check-Up', unitPrice: 4000, quantity: 1 }],
  });
  assert.equal(ok.success, true);
  assert.equal(
    createOrderSchema.safeParse({
      items: [{ serviceCode: 'CHK-FULL', title: 'Check-Up', unitPrice: 4000 }],
      cvv: '123',
    }).success,
    false,
  );
});
