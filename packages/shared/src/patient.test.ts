import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  claimRelativeInvitationSchema,
  createDependentPatientSchema,
  createRelativeInvitationSchema,
} from './patient';

test('createRelativeInvitationSchema accepts supported scopes and permission durations', () => {
  for (const expiresInDays of [30, 90, 365]) {
    const result = createRelativeInvitationSchema.safeParse({
      relationType: 'spouse',
      scopes: ['appointments', 'results'],
      expiresInDays,
    });
    assert.equal(result.success, true);
  }
});

test('createRelativeInvitationSchema rejects empty scopes and unsupported durations', () => {
  assert.equal(
    createRelativeInvitationSchema.safeParse({
      relationType: 'spouse',
      scopes: [],
      expiresInDays: 90,
    }).success,
    false,
  );
  assert.equal(
    createRelativeInvitationSchema.safeParse({
      relationType: 'spouse',
      scopes: ['results'],
      expiresInDays: 60,
    }).success,
    false,
  );
});

test('claimRelativeInvitationSchema requires a bounded non-empty code', () => {
  assert.equal(claimRelativeInvitationSchema.safeParse({ code: 'not-a-valid-code' }).success, false);
  assert.equal(
    claimRelativeInvitationSchema.safeParse({ code: 'a'.repeat(43) }).success,
    true,
  );
});

test('createDependentPatientSchema requires a birth date and at least one scope', () => {
  const valid = {
    firstName: 'Ada',
    lastName: 'Örnek',
    birthDate: '2015-03-10',
    gender: 'female',
    scopes: ['appointments', 'results', 'prescriptions'],
  };
  assert.equal(createDependentPatientSchema.safeParse(valid).success, true);
  assert.equal(createDependentPatientSchema.safeParse({ ...valid, birthDate: undefined }).success, false);
  assert.equal(createDependentPatientSchema.safeParse({ ...valid, scopes: [] }).success, false);
  assert.equal(createDependentPatientSchema.safeParse({ ...valid, birthDate: '2015-02-31' }).success, false);
});
