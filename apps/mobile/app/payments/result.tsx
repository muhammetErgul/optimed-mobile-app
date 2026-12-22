import { useEffect, useRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { PageTopBar } from '@/components/PageTopBar';
import { Badge, Button, Card, Screen, Text } from '@/components/ui';
import { formatTry } from '@/features/campaigns/useCampaigns';
import { useCompleteThreeDSecure } from '@/features/payments/usePayments';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { getErrorMessage } from '@/lib/errorMessages';
import { triggerSuccessHaptic } from '@/lib/haptics';
import { motion, radius, spacing, useTheme } from '@/theme';

export default function PaymentResultScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const params = useLocalSearchParams<{
    orderId?: string;
    paymentId?: string;
    providerReference?: string;
    threeDSecureToken?: string;
    amount?: string;
  }>();

  const complete3ds = useCompleteThreeDSecure();
  const numericAmount = Number(params.amount ?? 0);

  const resolvedPayment = complete3ds.data?.payment;
  const resolvedOrder = complete3ds.data?.order;
  const statusKey = resolvedPayment?.status ?? 'challenge';

  const fadeAnim = useRef(new Animated.Value(1)).current;
  const liftAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (statusKey === 'succeeded') {
      triggerSuccessHaptic();
    }
    if (reducedMotion) {
      fadeAnim.setValue(1);
      liftAnim.setValue(0);
      return undefined;
    }
    fadeAnim.setValue(0);
    liftAnim.setValue(6);
    const anim = Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: motion.step,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(liftAnim, {
        toValue: 0,
        duration: motion.step,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [fadeAnim, liftAnim, reducedMotion, statusKey]);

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

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar
        title={t('payments.resultTitle')}
        onBack={() => router.replace('/payments')}
      />

      <Animated.View
        style={{ opacity: fadeAnim, transform: [{ translateY: liftAnim }] }}
      >
        {!resolvedPayment ? (
          <Card>
            <View style={styles.iconHeader}>
              <View style={[styles.statusCircle, { backgroundColor: colors.infoLight }]}>
                <Ionicons name="shield-checkmark-outline" size={32} color={colors.info} />
              </View>
              <Badge label={t('payments.challengeTitle')} tone="info" />
            </View>
            <Text variant="caption" tone="secondary" style={styles.centeredText}>
              {t('payments.challengeSubtitle')}
            </Text>

            <View
              style={[
                styles.amountHighlight,
                { backgroundColor: colors.surfaceSelected, borderColor: colors.border },
              ]}
            >
              <Text tone="secondary">{t('campaigns.payableTotal')}</Text>
              <Text variant="subtitle" bold tone="brand">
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
                icon="checkmark-circle-outline"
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
            <View style={styles.iconHeader}>
              <View style={[styles.statusCircle, { backgroundColor: colors.successLight }]}>
                <Ionicons name="checkmark-circle" size={38} color={colors.success} />
              </View>
              <Badge label={t('payments.paymentStatus_succeeded')} tone="success" />
            </View>
            <Text variant="subtitle" bold tone="brand" style={styles.centeredText}>
              {t('payments.successHeading')}
            </Text>
            <Text tone="secondary" style={styles.centeredText}>
              {t('payments.successDescription')}
            </Text>

            <View
              style={[
                styles.amountHighlight,
                { backgroundColor: colors.surfaceSelected, borderColor: colors.border },
              ]}
            >
              <Text tone="secondary">{t('campaigns.payableTotal')}</Text>
              <Text variant="subtitle" bold tone="brand">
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
              icon="receipt-outline"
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
            <View style={styles.iconHeader}>
              <View style={[styles.statusCircle, { backgroundColor: colors.errorLight }]}>
                <Ionicons name="close-circle" size={38} color={colors.error} />
              </View>
              <Badge label={t('payments.paymentStatus_failed')} tone="error" />
            </View>
            <Text variant="subtitle" bold style={styles.centeredText}>
              {t('payments.failedHeading')}
            </Text>
            <Text tone="secondary" style={styles.centeredText}>
              {t('payments.failedDescription')}
            </Text>

            <Button
              label={t('payments.retryCheckoutButton')}
              icon="refresh-outline"
              onPress={() => router.replace('/payments/checkout')}
            />
            <Button
              label={t('payments.openHistoryButton')}
              variant="outline"
              onPress={() => router.replace('/payments')}
            />
          </Card>
        )}
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconHeader: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  statusCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centeredText: {
    textAlign: 'center',
  },
  amountHighlight: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
