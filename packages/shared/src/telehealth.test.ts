import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
  createTelehealthSessionSchema,
  sendTelehealthMessageSchema,
  telehealthSessionSchema,
} from './telehealth';

const APPT_ID = '2b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';

test('telehealth schemas validate session creation, response, and message payloads', () => {
  assert.equal(
    createTelehealthSessionSchema.safeParse({ appointmentId: APPT_ID, locale: 'tr' }).success,
    true,
  );
  assert.equal(
    createTelehealthSessionSchema.safeParse({ appointmentId: 'bad', locale: 'tr' }).success,
    false,
  );
  assert.equal(
    sendTelehealthMessageSchema.safeParse({ message: 'Hazırım, bekliyorum.' }).success,
    true,
  );
  assert.equal(sendTelehealthMessageSchema.safeParse({ message: '   ' }).success, false);
  assert.equal(
    telehealthSessionSchema.safeParse({
      sessionId: 'th-123',
      appointmentId: APPT_ID,
      status: 'waiting_room',
      roomUrl: 'https://telehealth-mock.optimed.example.invalid/room/th-123',
      joinToken: 'mock_tok_123456',
      provider: 'mock',
      expiresAt: '2026-12-19T23:00:00.000Z',
      canJoinNow: true,
      disclaimer: 'Bilgilendirme amaçlıdır.',
      isMock: true,
    }).success,
    true,
  );
});
