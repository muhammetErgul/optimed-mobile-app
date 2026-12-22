import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { OrderStatusName } from '@optimed/shared';
import { PageTopBar } from '@/components/PageTopBar';
import { QueryState } from '@/components/QueryState';
import { Badge, Button, Card, Screen, Text, type BadgeTone } from '@/components/ui';
import { formatAppointmentDateTimeTr } from '@/features/appointments/dateSlots';
import { formatTry } from '@/features/campaigns/useCampaigns';
import { useOrderDetail, useRefundPayment } from '@/features/payments/usePayments';
import { confirmAction } from '@/lib/confirmAction';
import { getErrorMessage } from '@/lib/errorMessages';
import { radius, spacing, useTheme } from '@/theme';

const STATUS_TONES: Record<OrderStatusName, BadgeTone> = {
  pending: 'warning',
  paid: 'success',
  cancelled: 'neutral',
  refunded: 'info',
};

export default function PaymentReceiptScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();

  const orderQuery = useOrderDetail(id ?? null);
  const refundMutation = useRefundPayment();

  const order = orderQuery.data;
  const succeededPayment = order?.payments.find((p) => p.status === 'succeeded');
  const latestPayment = order?.payments[0];

  const confirmRefund = (paymentId: string): void => {
    confirmAction({
      title: t('payments.refundConfirmTitle'),
      message: t('payments.refundConfirmMessage'),
      cancelLabel: t('common.cancel'),
      confirmLabel: t('payments.refundConfirmYes'),
      destructive: true,
      onConfirm: () => refundMutation.mutate({ paymentId }),
    });
  };

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar title={t('payments.receiptTitle')} onBack={() => router.back()} />

      <QueryState
        isLoading={orderQuery.isLoading}
        isError={orderQuery.isError}
        error={orderQuery.error}
        isEmpty={!order}
        onRetry={() => void orderQuery.refetch()}
        emptyTitle={t('payments.historyEmptyTitle')}
      >
        {order ? (
          <View style={{ gap: spacing.md }}>
            <Card>
              <View style={styles.row}>
                <Text variant="caption" tone="secondary">
                  {t('payments.receiptStatusLabel')}
                </Text>
                <Badge
                  label={t(`payments.orderStatus_${order.status}`)}
                  tone={STATUS_TONES[order.status]}
                />
              </View>

              <View style={styles.row}>
                <Text variant="caption" tone="secondary">
                  {t('payments.receiptNoLabel')}
                </Text>
                <Text variant="caption" bold>
                  {order.id.slice(0, 8).toUpperCase()}
                </Text>
              </View>

              <View style={styles.row}>
                <Text variant="caption" tone="secondary">
                  {t('payments.receiptDateLabel')}
                </Text>
                <Text variant="caption" bold>
                  {formatAppointmentDateTimeTr(latestPayment?.paidAt ?? order.createdAt)}
                </Text>
              </View>

              {latestPayment?.providerReference ? (
                <View style={styles.row}>
                  <Text variant="caption" tone="secondary">
                    {t('payments.providerRefLabel')}
                  </Text>
                  <Text variant="caption" bold>
                    {latestPayment.providerReference}
                  </Text>
                </View>
              ) : null}
            </Card>

            <Card>
              <Text variant="subtitle" bold tone="brand">
                {t('payments.itemsHeading')}
              </Text>
              {order.items.map((item) => (
                <View key={item.serviceCode} style={styles.row}>
                  <Text style={{ flex: 1 }}>{`${item.title} × ${item.quantity}`}</Text>
                  <Text bold>{formatTry(item.lineTotal)}</Text>
                </View>
              ))}

              <View style={[styles.totalsBox, { borderTopColor: colors.border }]}>
                <View style={styles.row}>
                  <Text tone="secondary">{t('campaigns.subtotal')}</Text>
                  <Text bold>{formatTry(order.subtotal)}</Text>
                </View>

                {order.appliedDiscounts.map((discount) => (
                  <View key={discount.ruleId} style={styles.row}>
                    <Text variant="caption" tone="success" style={{ flex: 1 }}>
                      {discount.campaignTitle}
                    </Text>
                    <Text variant="caption" bold tone="success">
                      {`-${formatTry(discount.amount)}`}
                    </Text>
                  </View>
                ))}

                <View
                  style={[
                    styles.totalHighlight,
                    { backgroundColor: colors.surfaceSelected, borderColor: colors.border },
                  ]}
                >
                  <Text variant="bodyLarge" bold tone="brand">
                    {t('campaigns.payableTotal')}
                  </Text>
                  <Text variant="subtitle" bold tone="brand">
                    {formatTry(order.total)}
                  </Text>
                </View>
              </View>
            </Card>

            {order.status === 'refunded' ? (
              <Card>
                <Text tone="secondary">{t('payments.refundedNotice')}</Text>
              </Card>
            ) : null}

            {refundMutation.isError ? (
              <Text tone="error" accessibilityLiveRegion="polite">
                {getErrorMessage(refundMutation.error, t)}
              </Text>
            ) : null}

            {order.status === 'paid' && succeededPayment ? (
              <Button
                label={t('payments.refundButton')}
                variant="outline"
                onPress={() => confirmRefund(succeededPayment.id)}
                loading={refundMutation.isPending}
              />
            ) : null}
          </View>
        ) : null}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  totalsBox: {
    borderTopWidth: 1,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  totalHighlight: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
