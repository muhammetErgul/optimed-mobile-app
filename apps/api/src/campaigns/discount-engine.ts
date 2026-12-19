import type {
  AppChannelName,
  AppliedDiscount,
  DiscountEffectTypeName,
  DiscountRuleConditions,
  PatientGroupName,
  QuoteResponse,
} from '@optimed/shared';

export interface EvaluatableCartItem {
  serviceCode: string;
  title: string;
  departmentSlug?: string;
  unitPrice: number;
  quantity: number;
}

export interface EvaluatableCart {
  hospitalId?: string | null;
  hospitalCode?: string | null;
  channel: AppChannelName;
  items: readonly EvaluatableCartItem[];
}

export interface PatientDiscountContext {
  now: Date;
  patientGroups: readonly PatientGroupName[];
  organizationIds: readonly string[];
  organizationCodes: readonly string[];
  completedAppointmentsCount: number;
  previousOrdersCount: number;
  ruleUsageByUser: Readonly<Record<string, number>>;
}

export interface EvaluatableRule {
  id: string;
  campaignId: string;
  campaignTitle: string;
  campaignIsActive: boolean;
  campaignHospitalId: string | null;
  campaignOrganizationId: string | null;
  campaignStartsAt: Date | null;
  campaignEndsAt: Date | null;
  effectType: DiscountEffectTypeName;
  effectValue: number;
  priority: number;
  combinable: boolean;
  usageLimit: number | null;
  usedCount: number;
  conditions: DiscountRuleConditions;
}

function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function itemMatchesRule(item: EvaluatableCartItem, cond: DiscountRuleConditions): boolean {
  if (cond.serviceCodes?.length && !cond.serviceCodes.includes(item.serviceCode)) {
    return false;
  }
  if (cond.departmentSlugs?.length) {
    if (!item.departmentSlug || !cond.departmentSlugs.includes(item.departmentSlug)) {
      return false;
    }
  }
  return true;
}

function isWithinDates(now: Date, startsAt: Date | null, endsAt: Date | null): boolean {
  const ts = now.getTime();
  if (startsAt && ts < startsAt.getTime()) return false;
  if (endsAt && ts > endsAt.getTime()) return false;
  return true;
}

function ruleMatchesContext(
  rule: EvaluatableRule,
  cart: EvaluatableCart,
  cartSubtotal: number,
  ctx: PatientDiscountContext,
): boolean {
  if (!rule.campaignIsActive) return false;
  if (!isWithinDates(ctx.now, rule.campaignStartsAt, rule.campaignEndsAt)) return false;

  if (rule.campaignHospitalId && rule.campaignHospitalId !== cart.hospitalId) {
    return false;
  }
  if (rule.campaignOrganizationId && !ctx.organizationIds.includes(rule.campaignOrganizationId)) {
    return false;
  }

  if (rule.usageLimit !== null && rule.usedCount >= rule.usageLimit) {
    return false;
  }

  const c = rule.conditions;
  if (
    !isWithinDates(
      ctx.now,
      c.startsAt ? new Date(c.startsAt) : null,
      c.endsAt ? new Date(c.endsAt) : null,
    )
  ) {
    return false;
  }

  if (c.perUserLimit !== undefined) {
    const usedByUser = ctx.ruleUsageByUser[rule.id] ?? 0;
    if (usedByUser >= c.perUserLimit) return false;
  }

  if (c.hospitalCodes?.length) {
    if (!cart.hospitalCode || !c.hospitalCodes.includes(cart.hospitalCode)) return false;
  }

  if (c.channels?.length && !c.channels.includes(cart.channel)) {
    return false;
  }
  if (c.requiresMobileApp && cart.channel !== 'mobile_app') {
    return false;
  }

  if (
    c.patientGroups?.length &&
    !c.patientGroups.some((group) => ctx.patientGroups.includes(group))
  ) {
    return false;
  }

  if (
    c.organizationIds?.length &&
    !c.organizationIds.some((orgId) => ctx.organizationIds.includes(orgId))
  ) {
    return false;
  }
  if (
    c.organizationCodes?.length &&
    !c.organizationCodes.some((code) => ctx.organizationCodes.includes(code))
  ) {
    return false;
  }

  if (
    c.minCompletedAppointments !== undefined &&
    ctx.completedAppointmentsCount < c.minCompletedAppointments
  ) {
    return false;
  }
  if (
    c.maxCompletedAppointments !== undefined &&
    ctx.completedAppointmentsCount > c.maxCompletedAppointments
  ) {
    return false;
  }

  if (c.minPreviousOrders !== undefined && ctx.previousOrdersCount < c.minPreviousOrders) {
    return false;
  }
  if (c.maxPreviousOrders !== undefined && ctx.previousOrdersCount > c.maxPreviousOrders) {
    return false;
  }

  if (c.minSubtotal !== undefined && cartSubtotal < c.minSubtotal) {
    return false;
  }

  return true;
}

function computeDiscountAgainstBalances(
  rule: EvaluatableRule,
  items: readonly EvaluatableCartItem[],
  remainingBalances: number[],
): { saving: number; nextBalances: number[] } {
  const matchingIndices: number[] = [];
  let eligibleRemaining = 0;

  for (let i = 0; i < items.length; i += 1) {
    if (itemMatchesRule(items[i]!, rule.conditions)) {
      matchingIndices.push(i);
      eligibleRemaining += remainingBalances[i] ?? 0;
    }
  }
  eligibleRemaining = roundMoney(eligibleRemaining);
  if (matchingIndices.length === 0 || eligibleRemaining <= 0) {
    return { saving: 0, nextBalances: [...remainingBalances] };
  }

  const rawSaving =
    rule.effectType === 'percent'
      ? roundMoney(eligibleRemaining * (rule.effectValue / 100))
      : roundMoney(rule.effectValue);
  const saving = Math.min(eligibleRemaining, rawSaving);
  if (saving <= 0) {
    return { saving: 0, nextBalances: [...remainingBalances] };
  }

  // Distribute saving proportionally across matching line items so subsequent combinable rules
  // never discount an item below zero.
  const nextBalances = [...remainingBalances];
  let distributed = 0;
  for (let pos = 0; pos < matchingIndices.length; pos += 1) {
    const idx = matchingIndices[pos]!;
    const current = nextBalances[idx] ?? 0;
    const isLast = pos === matchingIndices.length - 1;
    const share = isLast
      ? roundMoney(saving - distributed)
      : Math.min(current, roundMoney((saving * current) / eligibleRemaining));
    const deducted = Math.min(current, Math.max(0, share));
    nextBalances[idx] = roundMoney(current - deducted);
    distributed = roundMoney(distributed + deducted);
  }

  return { saving: distributed, nextBalances };
}

/**
 * Pure, side-effect-free discount evaluation engine.
 * Precedence:
 *  1. Eligible rules are sorted by `(priority DESC, standaloneSaving DESC, id ASC)`.
 *  2. If the highest-priority eligible rule is `combinable: false`, it wins exclusively.
 *  3. If the highest-priority eligible rule is `combinable: true`, all eligible `combinable: true`
 *     rules stack in priority order against remaining line balances (`total >= 0`).
 */
export function evaluateDiscounts(
  cart: EvaluatableCart,
  ctx: PatientDiscountContext,
  rules: readonly EvaluatableRule[],
): QuoteResponse {
  const lineItems = cart.items.map((item) => ({
    ...item,
    lineTotal: roundMoney(item.unitPrice * item.quantity),
  }));
  const initialBalances = lineItems.map((item) => item.lineTotal);
  const subtotal = roundMoney(initialBalances.reduce((acc, val) => acc + val, 0));

  if (subtotal <= 0 || lineItems.length === 0) {
    return {
      currency: 'TRY',
      subtotal: 0,
      discountTotal: 0,
      total: 0,
      items: lineItems,
      appliedDiscounts: [],
    };
  }

  const candidates: { rule: EvaluatableRule; standaloneSaving: number }[] = [];
  for (const rule of rules) {
    if (!ruleMatchesContext(rule, cart, subtotal, ctx)) continue;
    const { saving } = computeDiscountAgainstBalances(rule, lineItems, initialBalances);
    if (saving > 0) {
      candidates.push({ rule, standaloneSaving: saving });
    }
  }

  candidates.sort((a, b) => {
    if (b.rule.priority !== a.rule.priority) return b.rule.priority - a.rule.priority;
    if (b.standaloneSaving !== a.standaloneSaving) return b.standaloneSaving - a.standaloneSaving;
    return a.rule.id.localeCompare(b.rule.id);
  });

  const top = candidates[0];
  if (!top) {
    return {
      currency: 'TRY',
      subtotal,
      discountTotal: 0,
      total: subtotal,
      items: lineItems,
      appliedDiscounts: [],
    };
  }

  const chosenRules = top.rule.combinable
    ? candidates.filter((c) => c.rule.combinable).map((c) => c.rule)
    : [top.rule];

  let balances = [...initialBalances];
  const appliedDiscounts: AppliedDiscount[] = [];
  for (const rule of chosenRules) {
    const { saving, nextBalances } = computeDiscountAgainstBalances(rule, lineItems, balances);
    if (saving <= 0) continue;
    balances = nextBalances;
    appliedDiscounts.push({
      ruleId: rule.id,
      campaignId: rule.campaignId,
      campaignTitle: rule.campaignTitle,
      effectType: rule.effectType,
      effectValue: rule.effectValue,
      amount: saving,
    });
  }

  const discountTotal = roundMoney(appliedDiscounts.reduce((acc, d) => acc + d.amount, 0));
  const total = roundMoney(Math.max(0, subtotal - discountTotal));

  return {
    currency: 'TRY',
    subtotal,
    discountTotal,
    total,
    items: lineItems,
    appliedDiscounts,
  };
}

/** Computes demographic & lifecycle patient groups from birthDate and clinical history. */
export function derivePatientGroups(params: {
  birthDate: Date | null;
  completedAppointmentsCount: number;
  previousOrdersCount: number;
  now: Date;
}): PatientGroupName[] {
  const groups: PatientGroupName[] = ['general'];
  if (params.completedAppointmentsCount === 0 && params.previousOrdersCount === 0) {
    groups.push('new_patient');
  }
  if (params.birthDate) {
    let age = params.now.getUTCFullYear() - params.birthDate.getUTCFullYear();
    const monthDiff = params.now.getUTCMonth() - params.birthDate.getUTCMonth();
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && params.now.getUTCDate() < params.birthDate.getUTCDate())
    ) {
      age -= 1;
    }
    if (age >= 65) groups.push('senior_65_plus');
    if (age < 18) groups.push('child_under_18');
  }
  return groups;
}
