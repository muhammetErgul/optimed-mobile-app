import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Card, Screen, Text } from '@/components/ui';
import { formatTry } from '@/features/campaigns/useCampaigns';
import { useCompleteThreeDSecure } from '@/features/payments/usePayments';
import { getErrorMessage } from '@/lib/errorMessages';
import { spacing } from '@/theme';

export default function PaymentResultScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{
    orderId?: string;
    paymentId?: string;
    providerReference?: string;
    threeDSecureToken?: string;
    amount?: string;
  }>();

  const complete3ds = useCompleteThreeDSecure();
  const numericAmount = Number(params.amount ?? 0);

  const submitOutcome = (outcome: 'authenticated' | 'failed'): void => {
    if (!params.paymentId) return;
    complete3ds.mutate({
      paymentId: params.paymentId,
      input: {
        outcome,
        ...(params.threeDSecureToken ? { threeDSecureToken: params.threeDSecureToken } : {}),
      },
    });
  };

  const resolvedPayment = complete3ds.data?.payment;
  const resolvedOrder = complete3ds.data?.order;

  return (
    <Screen>
      <Text variant="title" bold accessibilityRole="header">
        {t('payments.resultTitle')}
      </Text>

      {!resolvedPayment ? (
        <Card>
          <Badge label={t('payments.challengeTitle')} tone="info" />
          <Text variant="caption" tone="secondary">
            {t('payments.challengeSubtitle')}
          </Text>

          <View style={styles.metaRow}>
            <Text tone="secondary">{t('campaigns.payableTotal')}</Text>
            <Text variant="bodyLarge" bold tone="brand">
              {formatTry(Number.isFinite(numericAmount) ? numericAmount : 0)}
            </Text>
          </View>

          {params.providerReference ? (
            <View style={styles.metaRow}>
              <Text variant="caption" tone="secondary">
                {t('payments.providerRefLabel')}
              </Text>
              <Text variant="caption" bold>
                {params.providerReference}
              </Text>
            </View>
          ) : null}

          {complete3ds.isError ? (
            <Text tone="error" accessibilityLiveRegion="polite">
              {getErrorMessage(complete3ds.error, t)}
            </Text>
          ) : null}

          <View style={{ gap: spacing.sm }}>
            <Button
              label={t('payments.approve3dsButton')}
              variant="accent"
              onPress={() => submitOutcome('authenticated')}
              loading={complete3ds.isPending}
              disabled={!params.paymentId}
            />
            <Button
              label={t('payments.fail3dsButton')}
              variant="outline"
              onPress={() => submitOutcome('failed')}
              disabled={complete3ds.isPending || !params.paymentId}
            />
          </View>
        </Card>
      ) : resolvedPayment.status === 'succeeded' && resolvedOrder ? (
        <Card>
          <Badge label={t('payments.paymentStatus_succeeded')} tone="success" />
          <Text variant="subtitle" bold tone="brand">
            {t('payments.successHeading')}
          </Text>
          <Text tone="secondary">{t('payments.successDescription')}</Text>

          <View style={styles.metaRow}>
            <Text tone="secondary">{t('campaigns.payableTotal')}</Text>
            <Text variant="bodyLarge" bold tone="brand">
              {formatTry(resolvedPayment.amount)}
            </Text>
          </View>

          {resolvedPayment.providerReference ? (
            <View style={styles.metaRow}>
              <Text variant="caption" tone="secondary">
                {t('payments.providerRefLabel')}
              </Text>
              <Text variant="caption" bold>
                {resolvedPayment.providerReference}
              </Text>
            </View>
          ) : null}

          <Button
            label={t('payments.viewReceiptButton')}
            onPress={() =>
              router.replace({
                pathname: '/payments/receipt/[id]',
                params: { id: resolvedOrder.id },
              })
            }
          />
          <Button
            label={t('payments.openHistoryButton')}
            variant="outline"
            onPress={() => router.replace('/payments')}
          />
        </Card>
      ) : (
        <Card>
          <Badge label={t('payments.paymentStatus_failed')} tone="error" />
          <Text variant="subtitle" bold>
            {t('payments.failedHeading')}
          </Text>
          <Text tone="secondary">{t('payments.failedDescription')}</Text>

          <Button
            label={t('payments.retryCheckoutButton')}
            onPress={() => router.replace('/payments/checkout')}
          />
          <Button
            label={t('payments.openHistoryButton')}
            variant="outline"
            onPress={() => router.replace('/payments')}
          />
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
