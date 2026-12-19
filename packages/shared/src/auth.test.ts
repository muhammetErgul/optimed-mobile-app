import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
  deleteAccountResponseSchema,
  deleteAccountSchema,
  normalizePhone,
  otpVerifySchema,
} from './index';

test('normalizePhone accepts common Turkish mobile formats', () => {
  for (const input of [
    '05001234567',
    '5001234567',
    '905001234567',
    '+90 500 123 45 67',
    '0(500) 123-4567',
  ]) {
    assert.equal(normalizePhone(input), '+905001234567');
  }
});

test('normalizePhone rejects landlines and garbage', () => {
  for (const input of ['02121234567', '12345', 'abc', '']) {
    assert.equal(normalizePhone(input), null);
  }
});

test('otpVerifySchema normalizes phone and requires a 6 digit code', () => {
  const ok = otpVerifySchema.safeParse({ phone: '0500 123 45 67', code: '123456' });
  assert.equal(ok.success, true);
  if (ok.success) assert.equal(ok.data.phone, '+905001234567');
  assert.equal(otpVerifySchema.safeParse({ phone: '05001234567', code: '12345' }).success, false);
});

test('deleteAccount schemas validate optional reason and strict response shape', () => {
  assert.equal(deleteAccountSchema.safeParse({}).success, true);
  assert.equal(deleteAccountSchema.safeParse({ reason: 'Uygulamayı artık kullanmıyorum.' }).success, true);
  assert.equal(deleteAccountSchema.safeParse({ reason: 'x'.repeat(301) }).success, false);
  assert.equal(deleteAccountSchema.safeParse({ unexpected: true }).success, false);

  assert.equal(
    deleteAccountResponseSchema.safeParse({
      deletedAt: '2026-12-19T18:00:00.000Z',
      retainedForLegalAudit: true,
    }).success,
    true,
  );
  assert.equal(
    deleteAccountResponseSchema.safeParse({
      deletedAt: 'not-a-date',
      retainedForLegalAudit: true,
    }).success,
    false,
  );
});
