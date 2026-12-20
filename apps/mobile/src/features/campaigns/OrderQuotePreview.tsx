import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { QuoteCartItem } from '@optimed/shared';
import { Button, Card, ErrorState, Skeleton, Text } from '@/components/ui';
import { useCheckoutDraftStore } from '@/store/checkoutDraftStore';
import { useHospitalStore } from '@/store/hospitalStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';
import { formatTry, useOrderQuote } from './useCampaigns';

const SAMPLE_SERVICES_BASE = [
  {
    serviceCode: 'CHK-FULL',
    titleKey: 'campaigns.sampleServiceCheckup',
    departmentSlug: 'dahiliye',
    unitPrice: 4000,
    quantity: 1,
  },
  {
    serviceCode: 'MUAYENE-KARD',
    titleKey: 'campaigns.sampleServiceCardiology',
    departmentSlug: 'kardiyoloji',
    unitPrice: 1250,
    quantity: 1,
  },
  {
    serviceCode: 'LAB-BIO',
    titleKey: 'campaigns.sampleServiceBiochem',
    departmentSlug: 'dahiliye',
    unitPrice: 900,
    quantity: 1,
  },
] as const;

export function OrderQuotePreview() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const hospitalId = useHospitalStore((state) => state.selectedId);
  const hospitalCode = useHospitalStore((state) => state.selectedCode);
  const setCheckoutDraft = useCheckoutDraftStore((state) => state.setDraft);

  const sampleServices = useMemo<readonly QuoteCartItem[]>(
    () =>
      SAMPLE_SERVICES_BASE.map((svc) => ({
        serviceCode: svc.serviceCode,
        title: t(svc.titleKey),
        departmentSlug: svc.departmentSlug,
        unitPrice: svc.unitPrice,
        quantity: svc.quantity,
      })),
    [t],
  );

  const [selectedCodes, setSelectedCodes] = useState<string[]>([SAMPLE_SERVICES_BASE[0].serviceCode]);

  const toggleService = (code: string): void => {
    setSelectedCodes((current) => {
      if (current.includes(code)) {
        return current.length > 1 ? current.filter((c) => c !== code) : current;
      }
      return [...current, code];
    });
  };

  const selectedItems = useMemo(
    () => sampleServices.filter((svc) => selectedCodes.includes(svc.serviceCode)),
    [sampleServices, selectedCodes],
  );

  const quoteQuery = useOrderQuote({
    hospitalId,
    hospitalCode,
    items: selectedItems,
  });

  return (
    <Card>
      <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
        {t('campaigns.orderSummaryTitle')}
      </Text>
      <Text variant="caption" tone="secondary">
        {t('campaigns.orderSummarySubtitle')}
      </Text>

      <View style={{ gap: spacing.xs }}>
        {sampleServices.map((svc) => {
          const active = selectedCodes.includes(svc.serviceCode);
          return (
            <Pressable
              key={svc.serviceCode}
              accessibilityRole="checkbox"
              accessibilityLabel={`${svc.title} ${formatTry(svc.unitPrice)}`}
              accessibilityState={{ checked: active }}
              onPress={() => toggleService(svc.serviceCode)}
              style={[
                styles.serviceRow,
                {
                  backgroundColor: active ? colors.primaryLight : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text bold={active} style={{ flex: 1 }}>
                {svc.title}
              </Text>
              <Text bold tone="brand">
                {formatTry(svc.unitPrice)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {quoteQuery.isLoading ? (
        <View style={{ gap: spacing.xs }}>
          <Skeleton height={20} />
          <Skeleton height={24} width="60%" />
        </View>
      ) : quoteQuery.isError ? (
        <ErrorState onRetry={() => void quoteQuery.refetch()} />
      ) : quoteQuery.data ? (
        <View style={[styles.totalsBox, { borderTopColor: colors.border }]}>
          <View style={styles.summaryLine}>
            <Text tone="secondary">{t('campaigns.subtotal')}</Text>
            <Text bold>{formatTry(quoteQuery.data.subtotal)}</Text>
          </View>

          {quoteQuery.data.appliedDiscounts.map((discount) => (
            <View key={discount.ruleId} style={styles.summaryLine}>
              <Text variant="caption" tone="success" style={{ flex: 1 }}>
                {discount.campaignTitle}
              </Text>
              <Text variant="caption" bold tone="success">
                {`-${formatTry(discount.amount)}`}
              </Text>
            </View>
          ))}

          {quoteQuery.data.appliedDiscounts.length === 0 ? (
            <Text variant="caption" tone="secondary">
              {t('campaigns.noApplicableDiscount')}
            </Text>
          ) : null}

          <View style={styles.summaryLine}>
            <Text variant="bodyLarge" bold tone="brand">
              {t('campaigns.payableTotal')}
            </Text>
            <Text variant="bodyLarge" bold tone="brand">
              {formatTry(quoteQuery.data.total)}
            </Text>
          </View>

          <Button
            label={t('campaigns.proceedToCheckout')}
            variant="accent"
            onPress={() => {
              setCheckoutDraft({ hospitalId, hospitalCode, items: selectedItems });
              router.push('/payments/checkout');
            }}
          />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  serviceRow: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  totalsBox: {
    borderTopWidth: 1,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  summaryLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
