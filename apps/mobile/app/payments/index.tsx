import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { OrderStatusName } from '@optimed/shared';
import { QueryState } from '@/components/QueryState';
import { Badge, Button, Card, Screen, Text, type BadgeTone } from '@/components/ui';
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
    <Screen>
      <Button label={t('common.back')} variant="outline" onPress={() => router.back()} />

      <Text variant="title" bold accessibilityRole="header">
        {t('payments.historyTitle')}
      </Text>
      <Text variant="caption" tone="secondary">
        {t('payments.historySubtitle')}
      </Text>

      <Button
        label={t('payments.newCheckoutCta')}
        variant="accent"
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
              <Pressable
                key={order.id}
                accessibilityRole="button"
                accessibilityLabel={`${firstItemTitle} ${formatTry(order.total)}`}
                onPress={() =>
                  router.push({
                    pathname: '/payments/receipt/[id]',
                    params: { id: order.id },
                  })
                }
                style={({ pressed }) => [styles.pressable, { opacity: pressed ? 0.85 : 1 }]}
              >
                <Card>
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
                    <Text variant="bodyLarge" bold tone="brand">
                      {formatTry(order.total)}
                    </Text>
                  </View>
                </Card>
              </Pressable>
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
