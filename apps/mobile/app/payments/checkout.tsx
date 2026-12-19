import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { upsertPatientProfileSchema } from '@optimed/shared';
import { Badge, Button, Card, ErrorState, Input, Screen, Skeleton, Text } from '@/components/ui';
import { useOwnProfile } from '@/features/appointments/useAppointments';
import { formatTry, useOrderQuote } from '@/features/campaigns/useCampaigns';
import { createPaymentIdempotencyKey, useStartCheckout } from '@/features/payments/usePayments';
import { getErrorMessage } from '@/lib/errorMessages';
import { ApiRequestError } from '@/services/apiClient';
import { useCheckoutDraftStore } from '@/store/checkoutDraftStore';
import { spacing, useTheme } from '@/theme';

interface ProfileFormValues {
  firstName: string;
  lastName: string;
}

const HTTP_NOT_FOUND = 404;

export default function PaymentCheckoutScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();

  const hospitalId = useCheckoutDraftStore((state) => state.hospitalId);
  const hospitalCode = useCheckoutDraftStore((state) => state.hospitalCode);
  const items = useCheckoutDraftStore((state) => state.items);

  const [orderIdempotencyKey] = useState(() => createPaymentIdempotencyKey('ord'));
  const [paymentIdempotencyKey] = useState(() => createPaymentIdempotencyKey('pay'));

  const profileQuery = useOwnProfile();
  const quoteQuery = useOrderQuote({
    hospitalId,
    hospitalCode: hospitalCode ?? 'cerkezkoy',
    items: [...items],
  });
  const startCheckout = useStartCheckout();

  const needsProfile =
    profileQuery.error instanceof ApiRequestError && profileQuery.error.status === HTTP_NOT_FOUND;

  const { control, handleSubmit } = useForm<ProfileFormValues>({
    defaultValues: { firstName: '', lastName: '' },
  });

  const launchPayment = (newProfile?: ProfileFormValues): void => {
    startCheckout.mutate(
      {
        orderInput: {
          ...(hospitalId ? { hospitalId } : {}),
          ...(hospitalCode ? { hospitalCode } : {}),
          channel: 'mobile_app',
          items: [...items],
          idempotencyKey: orderIdempotencyKey,
        },
        paymentIdempotencyKey,
        newProfile: newProfile
          ? { firstName: newProfile.firstName.trim(), lastName: newProfile.lastName.trim() }
          : undefined,
      },
      {
        onSuccess: ({ order, initiated }) => {
          router.replace({
            pathname: '/payments/result',
            params: {
              orderId: order.id,
              paymentId: initiated.payment.id,
              providerReference: initiated.payment.providerReference ?? '',
              threeDSecureToken: initiated.threeDSecureToken ?? '',
              amount: String(initiated.payment.amount),
            },
          });
        },
      },
    );
  };

  const onPressStart = needsProfile
    ? handleSubmit((values) => launchPayment(values))
    : () => launchPayment();

  return (
    <Screen>
      <Button label={t('common.back')} variant="outline" onPress={() => router.back()} />

      <Text variant="title" bold accessibilityRole="header">
        {t('payments.checkoutTitle')}
      </Text>
      <Text variant="caption" tone="secondary">
        {t('payments.checkoutSubtitle')}
      </Text>

      <Card>
        <Text variant="subtitle" bold tone="brand">
          {t('payments.itemsHeading')}
        </Text>
        {items.map((item) => (
          <View key={item.serviceCode} style={styles.line}>
            <Text style={{ flex: 1 }}>{`${item.title} × ${item.quantity}`}</Text>
            <Text bold>{formatTry(item.unitPrice * item.quantity)}</Text>
          </View>
        ))}

        {quoteQuery.isLoading ? (
          <View style={{ gap: spacing.xs }}>
            <Skeleton height={20} />
            <Skeleton height={26} width="55%" />
          </View>
        ) : quoteQuery.isError ? (
          <ErrorState onRetry={() => void quoteQuery.refetch()} />
        ) : quoteQuery.data ? (
          <View style={[styles.totalsBox, { borderTopColor: colors.border }]}>
            <View style={styles.line}>
              <Text tone="secondary">{t('campaigns.subtotal')}</Text>
              <Text bold>{formatTry(quoteQuery.data.subtotal)}</Text>
            </View>
            {quoteQuery.data.appliedDiscounts.map((discount) => (
              <View key={discount.ruleId} style={styles.line}>
                <Text variant="caption" tone="success" style={{ flex: 1 }}>
                  {discount.campaignTitle}
                </Text>
                <Text variant="caption" bold tone="success">
                  {`-${formatTry(discount.amount)}`}
                </Text>
              </View>
            ))}
            <View style={styles.line}>
              <Text variant="bodyLarge" bold tone="brand">
                {t('campaigns.payableTotal')}
              </Text>
              <Text variant="bodyLarge" bold tone="brand">
                {formatTry(quoteQuery.data.total)}
              </Text>
            </View>
          </View>
        ) : null}
      </Card>

      {profileQuery.isLoading ? (
        <Skeleton height={64} />
      ) : profileQuery.isError && !needsProfile ? (
        <ErrorState onRetry={() => void profileQuery.refetch()} />
      ) : needsProfile ? (
        <Card>
          <Text tone="secondary">{t('payments.profileRequiredNotice')}</Text>
          <Controller
            control={control}
            name="firstName"
            rules={{
              validate: (v) =>
                upsertPatientProfileSchema.shape.firstName.safeParse(v).success ||
                t('appointments.firstNameRequired'),
            }}
            render={({ field, fieldState }) => (
              <Input
                label={t('appointments.firstNameLabel')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="lastName"
            rules={{
              validate: (v) =>
                upsertPatientProfileSchema.shape.lastName.safeParse(v).success ||
                t('appointments.lastNameRequired'),
            }}
            render={({ field, fieldState }) => (
              <Input
                label={t('appointments.lastNameLabel')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
              />
            )}
          />
        </Card>
      ) : null}

      <Card>
        <Badge label={t('payments.pciSecurityTitle')} tone="info" />
        <Text variant="caption" tone="secondary">
          {t('payments.pciSecurityNotice')}
        </Text>
      </Card>

      {startCheckout.isError ? (
        <Text tone="error" accessibilityLiveRegion="polite">
          {getErrorMessage(startCheckout.error, t)}
        </Text>
      ) : null}

      <Button
        label={t('payments.start3dsButton')}
        variant="accent"
        onPress={() => void onPressStart()}
        loading={startCheckout.isPending}
        disabled={quoteQuery.isLoading || profileQuery.isLoading}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  line: {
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
});
