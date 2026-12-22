import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { OrderStatusName } from '@optimed/shared';
import { PageTopBar } from '@/components/PageTopBar';
import { QueryState } from '@/components/QueryState';
import { Badge, Button, Card, PressableScale, Screen, Text, type BadgeTone } from '@/components/ui';
import { formatAppointmentDateTimeTr } from '@/features/appointments/dateSlots';
import { formatTry } from '@/features/campaigns/useCampaigns';
import { useMyOrders } from '@/features/payments/usePayments';
import { MIN_TOUCH_TARGET, spacing } from '@/theme';

const STATUS_TONES: Record<OrderStatusName, BadgeTone> = {
  pending: 'warning',
  paid: 'success',
  cancelled: 'neutral',
  refunded: 'info',
};

export default function PaymentsHistoryScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const ordersQuery = useMyOrders();

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar
        title={t('payments.historyTitle')}
        subtitle={t('payments.historySubtitle')}
        onBack={() => router.back()}
      />

      <Button
        label={t('payments.newCheckoutCta')}
        variant="accent"
        icon="card-outline"
        onPress={() => router.push('/payments/checkout')}
      />

      <QueryState
        isLoading={ordersQuery.isLoading}
        isError={ordersQuery.isError}
        error={ordersQuery.error}
        isEmpty={(ordersQuery.data?.items.length ?? 0) === 0}
        onRetry={() => void ordersQuery.refetch()}
        emptyTitle={t('payments.historyEmptyTitle')}
        emptyDescription={t('payments.historyEmptyText')}
      >
        <View style={{ gap: spacing.sm }}>
          {ordersQuery.data?.items.map((order) => {
            const firstItemTitle = order.items[0]?.title ?? t('payments.receiptTitle');
            return (
              <PressableScale
                key={order.id}
                accessibilityRole="button"
                accessibilityLabel={`${firstItemTitle} ${formatTry(order.total)}`}
                onPress={() =>
                  router.push({
                    pathname: '/payments/receipt/[id]',
                    params: { id: order.id },
                  })
                }
                style={styles.pressable}
              >
                <Card variant="interactive">
                  <View style={styles.headerRow}>
                    <Text bold style={{ flex: 1 }}>
                      {firstItemTitle}
                    </Text>
                    <Badge
                      label={t(`payments.orderStatus_${order.status}`)}
                      tone={STATUS_TONES[order.status]}
                    />
                  </View>

                  <View style={styles.headerRow}>
                    <Text variant="caption" tone="secondary">
                      {formatAppointmentDateTimeTr(order.createdAt)}
                    </Text>
                    <Text variant="subtitle" bold tone="brand">
                      {formatTry(order.total)}
                    </Text>
                  </View>
                </Card>
              </PressableScale>
            );
          })}
        </View>
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pressable: {
    minHeight: MIN_TOUCH_TARGET,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
