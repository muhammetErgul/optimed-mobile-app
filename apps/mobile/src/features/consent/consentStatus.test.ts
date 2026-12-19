import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { CONSENT_DOCUMENTS, type ConsentRecord } from '@optimed/shared';
import { hasRequiredConsents } from './consentStatus';

const documents = Object.values(CONSENT_DOCUMENTS);
const record = (
  type: ConsentRecord['type'],
  overrides: Partial<ConsentRecord> = {},
): ConsentRecord => ({
  type,
  version: CONSENT_DOCUMENTS[type].version,
  granted: true,
  grantedAt: new Date().toISOString(),
  revokedAt: null,
  ...overrides,
});

test('is incomplete when nothing was accepted', () => {
  assert.equal(hasRequiredConsents(documents, []), false);
});

test('is complete when all required consents are granted (optional ones are not needed)', () => {
  assert.equal(
    hasRequiredConsents(documents, [record('privacy_notice'), record('explicit_consent')]),
    true,
  );
});

test('is incomplete when only one required consent is granted', () => {
  assert.equal(hasRequiredConsents(documents, [record('privacy_notice')]), false);
});

test('a withdrawn or outdated consent does not count', () => {
  const withdrawn = [record('privacy_notice', { granted: false }), record('explicit_consent')];
  assert.equal(hasRequiredConsents(documents, withdrawn), false);
  const outdated = [record('privacy_notice', { version: 'old' }), record('explicit_consent')];
  assert.equal(hasRequiredConsents(documents, outdated), false);
});
