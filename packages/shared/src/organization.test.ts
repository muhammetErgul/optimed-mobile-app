import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createOrganizationSchema, verifyOrganizationMemberSchema } from './index';

test('verifyOrganizationMemberSchema uppercases organizationCode and strips hyphens from code', () => {
  const parsed = verifyOrganizationMemberSchema.parse({
    organizationCode: 'ornek-kurum-1',
    employeeRef: ' SICIL-1001 ',
    verificationCode: 'ab12-cd34',
  });
  assert.equal(parsed.organizationCode, 'ORNEK-KURUM-1');
  assert.equal(parsed.employeeRef, 'SICIL-1001');
  assert.equal(parsed.verificationCode, 'AB12CD34');
});

test('createOrganizationSchema normalizes code and rejects invalid characters', () => {
  const ok = createOrganizationSchema.safeParse({
    code: 'kurum-a',
    name: 'Örnek Kurum A',
    defaultDiscountPercent: 20,
  });
  assert.equal(ok.success, true);
  assert.equal(
    createOrganizationSchema.safeParse({ code: 'bad code!', name: 'Kurum' }).success,
    false,
  );
});
