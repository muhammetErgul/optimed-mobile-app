import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createCampaignSchema, discountRuleConditionsSchema } from './index';

test('createCampaignSchema rejects percent discounts above 100', () => {
  const bad = createCampaignSchema.safeParse({
    slug: 'test-kampanya',
    title: 'Test Kampanya',
    rules: [{ effectType: 'percent', effectValue: 120 }],
  });
  assert.equal(bad.success, false);
});

test('discountRuleConditionsSchema accepts multi-dimensional targeting fields', () => {
  const ok = discountRuleConditionsSchema.safeParse({
    departmentSlugs: ['kardiyoloji'],
    patientGroups: ['senior_65_plus'],
    requiresMobileApp: true,
    minCompletedAppointments: 1,
    perUserLimit: 2,
  });
  assert.equal(ok.success, true);
});
