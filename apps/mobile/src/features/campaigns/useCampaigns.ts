import { useQuery } from '@tanstack/react-query';
import type { CampaignItem, DiscountEffectTypeName, QuoteCartItem } from '@optimed/shared';
import i18n from '@/i18n';
import { calculateOrderQuote, fetchActiveCampaigns } from '@/services/campaignService';

export const CAMPAIGN_KEYS = {
  active: (hospitalId: string | null) => ['campaigns', 'active', hospitalId ?? 'all'] as const,
  quote: (hospitalCode: string, codesKey: string) =>
    ['campaigns', 'quote', hospitalCode, codesKey] as const,
};

export function useActiveCampaigns(hospitalId?: string | null) {
  return useQuery({
    queryKey: CAMPAIGN_KEYS.active(hospitalId ?? null),
    queryFn: () => fetchActiveCampaigns(hospitalId),
  });
}

export function useOrderQuote(params: {
  hospitalId: string | null;
  hospitalCode: string;
  items: QuoteCartItem[];
}) {
  const codesKey = params.items.map((item) => `${item.serviceCode}:${item.quantity}`).join(',');
  return useQuery({
    queryKey: CAMPAIGN_KEYS.quote(params.hospitalCode, codesKey),
    queryFn: () =>
      calculateOrderQuote({
        ...(params.hospitalId ? { hospitalId: params.hospitalId } : {}),
        hospitalCode: params.hospitalCode,
        channel: 'mobile_app',
        items: params.items,
      }),
    enabled: params.items.length > 0,
  });
}

export function formatDiscountLabel(
  effectType: DiscountEffectTypeName,
  effectValue: number,
): string {
  return effectType === 'percent'
    ? i18n.t('campaigns.discountPercentBadge', { value: effectValue })
    : i18n.t('campaigns.discountFixedBadge', { amount: formatTry(effectValue) });
}

export function primaryRuleBadgeLabel(campaign: CampaignItem): string | null {
  const top = campaign.rules[0];
  if (!top) return null;
  return formatDiscountLabel(top.effectType, top.effectValue);
}

export function formatTry(amount: number): string {
  const formatted = amount.toFixed(2).replace('.', ',');
  return `${formatted} ₺`;
}
