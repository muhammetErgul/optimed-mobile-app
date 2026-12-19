import {
  derivePatientGroups,
  evaluateDiscounts,
  type EvaluatableCart,
  type EvaluatableRule,
  type PatientDiscountContext,
} from './discount-engine';

const NOW = new Date('2026-12-12T12:00:00.000Z');
const HOSP_CERKEZKOY = '11111111-1111-4111-8111-111111111111';
const ORG_1 = '22222222-2222-4222-8222-222222222222';

function makeContext(overrides: Partial<PatientDiscountContext> = {}): PatientDiscountContext {
  return {
    now: NOW,
    patientGroups: ['general'],
    organizationIds: [],
    organizationCodes: [],
    completedAppointmentsCount: 1,
    previousOrdersCount: 1,
    ruleUsageByUser: {},
    ...overrides,
  };
}

function makeCart(overrides: Partial<EvaluatableCart> = {}): EvaluatableCart {
  return {
    hospitalId: HOSP_CERKEZKOY,
    hospitalCode: 'cerkezkoy',
    channel: 'mobile_app',
    items: [
      {
        serviceCode: 'CHK-FULL',
        title: 'Kapsamlı Check-Up',
        departmentSlug: 'dahiliye',
        unitPrice: 2000,
        quantity: 1,
      },
    ],
    ...overrides,
  };
}

let ruleSeq = 1;
function makeRule(overrides: Partial<EvaluatableRule> = {}): EvaluatableRule {
  const n = String(ruleSeq++).padStart(12, '0');
  return {
    id: `00000000-0000-4000-8000-${n}`,
    campaignId: `aaaaaaaa-0000-4000-8000-${n}`,
    campaignTitle: `Kampanya ${ruleSeq}`,
    campaignIsActive: true,
    campaignHospitalId: null,
    campaignOrganizationId: null,
    campaignStartsAt: null,
    campaignEndsAt: null,
    effectType: 'percent',
    effectValue: 10,
    priority: 0,
    combinable: false,
    usageLimit: null,
    usedCount: 0,
    conditions: {},
    ...overrides,
  };
}

describe('Discount Engine (18 scenarios)', () => {
  beforeEach(() => {
    ruleSeq = 1;
  });

  it('1. applies a basic percentage discount across the cart', () => {
    const res = evaluateDiscounts(makeCart(), makeContext(), [
      makeRule({ effectType: 'percent', effectValue: 15 }),
    ]);
    expect(res.subtotal).toBe(2000);
    expect(res.discountTotal).toBe(300);
    expect(res.total).toBe(1700);
  });

  it('2. applies a fixed amount discount and caps total at zero (never negative)', () => {
    const res = evaluateDiscounts(makeCart(), makeContext(), [
      makeRule({ effectType: 'amount', effectValue: 5000 }),
    ]);
    expect(res.discountTotal).toBe(2000);
    expect(res.total).toBe(0);
  });

  it('3. restricts discount strictly to matching department items in a mixed cart', () => {
    const cart = makeCart({
      items: [
        {
          serviceCode: 'MUAYENE-KARD',
          title: 'Kardiyoloji Muayenesi',
          departmentSlug: 'kardiyoloji',
          unitPrice: 1000,
          quantity: 1,
        },
        {
          serviceCode: 'MUAYENE-GOZ',
          title: 'Göz Muayenesi',
          departmentSlug: 'goz',
          unitPrice: 800,
          quantity: 1,
        },
      ],
    });
    const res = evaluateDiscounts(cart, makeContext(), [
      makeRule({
        effectType: 'percent',
        effectValue: 20,
        conditions: { departmentSlugs: ['kardiyoloji'] },
      }),
    ]);
    expect(res.subtotal).toBe(1800);
    expect(res.discountTotal).toBe(200);
    expect(res.total).toBe(1600);
  });

  it('4. restricts discount by specific serviceCode', () => {
    const res = evaluateDiscounts(makeCart(), makeContext(), [
      makeRule({ effectValue: 25, conditions: { serviceCodes: ['OTHER-SVC'] } }),
    ]);
    expect(res.discountTotal).toBe(0);
  });

  it('5. enforces hospitalId and hospitalCode targeting', () => {
    const wrongHospital = makeRule({
      campaignHospitalId: '99999999-9999-4999-8999-999999999999',
      effectValue: 30,
    });
    const rightCode = makeRule({
      effectValue: 10,
      conditions: { hospitalCodes: ['cerkezkoy'] },
    });
    const res = evaluateDiscounts(makeCart(), makeContext(), [wrongHospital, rightCode]);
    expect(res.discountTotal).toBe(200);
  });

  it('6. enforces patient group targeting (senior 65+ vs general)', () => {
    const seniorRule = makeRule({
      effectValue: 25,
      conditions: { patientGroups: ['senior_65_plus'] },
    });
    expect(evaluateDiscounts(makeCart(), makeContext(), [seniorRule]).discountTotal).toBe(0);

    const seniorGroups = derivePatientGroups({
      birthDate: new Date('1955-04-10T00:00:00Z'),
      completedAppointmentsCount: 2,
      previousOrdersCount: 1,
      now: NOW,
    });
    expect(
      evaluateDiscounts(makeCart(), makeContext({ patientGroups: seniorGroups }), [seniorRule])
        .discountTotal,
    ).toBe(500);
  });

  it('7. derives new_patient and child_under_18 groups accurately', () => {
    const groups = derivePatientGroups({
      birthDate: new Date('2015-06-01T00:00:00Z'),
      completedAppointmentsCount: 0,
      previousOrdersCount: 0,
      now: NOW,
    });
    expect(groups).toEqual(expect.arrayContaining(['general', 'new_patient', 'child_under_18']));
  });

  it('8. enforces contracted organization membership (campaign & condition level)', () => {
    const orgRule = makeRule({ campaignOrganizationId: ORG_1, effectValue: 20 });
    expect(evaluateDiscounts(makeCart(), makeContext(), [orgRule]).discountTotal).toBe(0);
    expect(
      evaluateDiscounts(makeCart(), makeContext({ organizationIds: [ORG_1] }), [orgRule])
        .discountTotal,
    ).toBe(400);
  });

  it('9. skips inactive, future, or expired campaigns and rule date windows', () => {
    const inactive = makeRule({ campaignIsActive: false, effectValue: 50 });
    const future = makeRule({
      campaignStartsAt: new Date('2026-12-20T00:00:00Z'),
      effectValue: 50,
    });
    const expired = makeRule({
      campaignEndsAt: new Date('2026-12-01T00:00:00Z'),
      effectValue: 50,
    });
    const expiredRuleWindow = makeRule({
      effectValue: 50,
      conditions: { endsAt: '2026-12-10T00:00:00.000Z' },
    });
    const res = evaluateDiscounts(makeCart(), makeContext(), [
      inactive,
      future,
      expired,
      expiredRuleWindow,
    ]);
    expect(res.discountTotal).toBe(0);
  });

  it('10. enforces global usageLimit exhaustion', () => {
    const exhausted = makeRule({ usageLimit: 100, usedCount: 100, effectValue: 30 });
    const available = makeRule({ usageLimit: 100, usedCount: 99, effectValue: 10 });
    const res = evaluateDiscounts(makeCart(), makeContext(), [exhausted, available]);
    expect(res.discountTotal).toBe(200);
  });

  it('11. enforces perUserLimit against user usage history', () => {
    const rule = makeRule({ effectValue: 20, conditions: { perUserLimit: 1 } });
    expect(
      evaluateDiscounts(makeCart(), makeContext({ ruleUsageByUser: { [rule.id]: 1 } }), [rule])
        .discountTotal,
    ).toBe(0);
    expect(evaluateDiscounts(makeCart(), makeContext(), [rule]).discountTotal).toBe(400);
  });

  it('12. enforces mobile app channel requirement (requiresMobileApp & channels)', () => {
    const appOnly = makeRule({ effectValue: 15, conditions: { requiresMobileApp: true } });
    expect(
      evaluateDiscounts(makeCart({ channel: 'web' }), makeContext(), [appOnly]).discountTotal,
    ).toBe(0);
    expect(
      evaluateDiscounts(makeCart({ channel: 'mobile_app' }), makeContext(), [appOnly])
        .discountTotal,
    ).toBe(300);
  });

  it('13. enforces transaction history (first appointment vs loyalty threshold)', () => {
    const firstVisitOnly = makeRule({
      effectValue: 20,
      conditions: { maxCompletedAppointments: 0 },
    });
    const loyaltyRule = makeRule({
      effectValue: 15,
      conditions: { minCompletedAppointments: 5, minPreviousOrders: 2 },
    });
    expect(
      evaluateDiscounts(
        makeCart(),
        makeContext({ completedAppointmentsCount: 0, previousOrdersCount: 0 }),
        [firstVisitOnly, loyaltyRule],
      ).discountTotal,
    ).toBe(400);
    expect(
      evaluateDiscounts(
        makeCart(),
        makeContext({ completedAppointmentsCount: 6, previousOrdersCount: 3 }),
        [firstVisitOnly, loyaltyRule],
      ).discountTotal,
    ).toBe(300);
  });

  it('14. enforces minSubtotal threshold', () => {
    const rule = makeRule({ effectValue: 20, conditions: { minSubtotal: 2500 } });
    expect(evaluateDiscounts(makeCart(), makeContext(), [rule]).discountTotal).toBe(0);
  });

  it('15. conflict resolution: higher priority non-combinable rule wins even if smaller saving', () => {
    const lowPrioBig = makeRule({ priority: 1, combinable: false, effectValue: 30 });
    const highPrioExclusive = makeRule({ priority: 10, combinable: false, effectValue: 15 });
    const res = evaluateDiscounts(makeCart(), makeContext(), [lowPrioBig, highPrioExclusive]);
    expect(res.appliedDiscounts).toHaveLength(1);
    expect(res.appliedDiscounts[0]?.ruleId).toBe(highPrioExclusive.id);
    expect(res.discountTotal).toBe(300);
  });

  it('16. conflict resolution: equal-priority non-combinable tie picks largest monetary saving', () => {
    const tenPct = makeRule({ priority: 5, combinable: false, effectValue: 10 });
    const fixed350 = makeRule({
      priority: 5,
      combinable: false,
      effectType: 'amount',
      effectValue: 350,
    });
    const res = evaluateDiscounts(makeCart(), makeContext(), [tenPct, fixed350]);
    expect(res.appliedDiscounts).toHaveLength(1);
    expect(res.discountTotal).toBe(350);
  });

  it('17. combinable stacking: stacks multiple combinable rules sequentially on remaining balance', () => {
    // 2000 TRY: first 10% (-200 -> remaining 1800), then 100 TRY (-100 -> remaining 1700), skips non-combinable!
    const comb1 = makeRule({
      priority: 10,
      combinable: true,
      effectType: 'percent',
      effectValue: 10,
    });
    const nonComb = makeRule({
      priority: 8,
      combinable: false,
      effectType: 'percent',
      effectValue: 50,
    });
    const comb2 = makeRule({
      priority: 5,
      combinable: true,
      effectType: 'amount',
      effectValue: 100,
    });
    const res = evaluateDiscounts(makeCart(), makeContext(), [comb2, nonComb, comb1]);
    expect(res.appliedDiscounts).toHaveLength(2);
    expect(res.discountTotal).toBe(300);
    expect(res.total).toBe(1700);
  });

  it('18. combinable stacking never exceeds subtotal when multiple big rules stack', () => {
    const comb1 = makeRule({
      priority: 10,
      combinable: true,
      effectType: 'amount',
      effectValue: 1500,
    });
    const comb2 = makeRule({
      priority: 5,
      combinable: true,
      effectType: 'amount',
      effectValue: 1500,
    });
    const res = evaluateDiscounts(makeCart(), makeContext(), [comb1, comb2]);
    expect(res.discountTotal).toBe(2000);
    expect(res.total).toBe(0);
  });
});
