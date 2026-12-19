import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { Alert, Linking, Platform, StyleSheet, Switch, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PageTopBar } from '@/components/PageTopBar';
import { QueryState } from '@/components/QueryState';
import { Badge, Button, Card, Screen, Text } from '@/components/ui';
import { useDeleteAccount } from '@/features/auth/useAuth';
import {
  CONSENT_QUERY_KEYS,
  useMyConsents,
  useSetConsentDecision,
} from '@/features/consent/useConsents';
import { getErrorMessage } from '@/lib/errorMessages';
import { fetchConsentDocuments } from '@/services/consentService';
import { MIN_TOUCH_TARGET, spacing, useTheme } from '@/theme';

export default function PrivacyPreferencesScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const extra = Constants.expoConfig?.extra as
    | { privacyPolicyUrl?: string; supportEmail?: string }
    | undefined;
  const privacyPolicyUrl = extra?.privacyPolicyUrl ?? 'https://optimed.com.tr/kvkk';
  const supportEmail = extra?.supportEmail ?? 'kvkk@optimed.com.tr';

  const documents = useQuery({
    queryKey: CONSENT_QUERY_KEYS.documents,
    queryFn: fetchConsentDocuments,
  });
  const mine = useMyConsents();
  const setDecision = useSetConsentDecision();
  const deleteAccount = useDeleteAccount();

  const isLoading = documents.isLoading || mine.isLoading;
  const isError = documents.isError || mine.isError;
  const error = documents.error ?? mine.error;

  const isGranted = (type: string): boolean =>
    Boolean(
      mine.data?.some(
        (record) => record.type === type && record.granted && record.revokedAt === null,
      ),
    );

  const handleDeletePress = (): void => {
    if (Platform.OS === 'web') {
      setConfirmDeleteOpen(true);
      return;
    }
    Alert.alert(t('privacy.deleteAccountConfirmTitle'), t('privacy.deleteAccountConfirmBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('privacy.deleteAccountConfirmButton'),
        style: 'destructive',
        onPress: () => deleteAccount.mutate(undefined),
      },
    ]);
  };

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar
        title={t('privacy.title')}
        subtitle={t('privacy.subtitle')}
        onBack={() => router.back()}
      />

      <QueryState
        isLoading={isLoading}
        isError={isError}
        error={error}
        isEmpty={(documents.data?.length ?? 0) === 0}
        onRetry={() => {
          void documents.refetch();
          void mine.refetch();
        }}
        emptyTitle={t('state.errorTitle')}
      >
        {documents.data?.map((doc) => {
          const active = isGranted(doc.type);
          return (
            <Card key={doc.type} style={styles.card}>
              <View style={styles.topRow}>
                <Badge
                  label={doc.required ? t('common.required') : t('common.optional')}
                  tone={doc.required ? 'info' : active ? 'success' : 'neutral'}
                />
                <Text variant="caption" tone="secondary">
                  {`v:${doc.version}`}
                </Text>
              </View>

              <Text bold tone="brand">
                {doc.title}
              </Text>
              <Text variant="caption" tone="secondary">
                {doc.text}
              </Text>

              {doc.required ? (
                <Text variant="caption" bold style={{ color: colors.success }}>
                  {t('privacy.requiredActiveNote')}
                </Text>
              ) : (
                <View style={styles.switchRow}>
                  <Switch
                    accessibilityLabel={doc.title}
                    disabled={setDecision.isPending}
                    value={active}
                    onValueChange={(nextValue) =>
                      setDecision.mutate({
                        type: doc.type,
                        version: doc.version,
                        granted: nextValue,
                      })
                    }
                    thumbColor={colors.surface}
                    trackColor={{ true: colors.primary, false: colors.border }}
                  />
                  <Text variant="caption" bold tone={active ? 'brand' : 'secondary'}>
                    {active ? t('privacy.statusEnabled') : t('privacy.statusDisabled')}
                  </Text>
                </View>
              )}
            </Card>
          );
        })}

        {setDecision.isError ? (
          <Text variant="caption" tone="error">
            {getErrorMessage(setDecision.error, t)}
          </Text>
        ) : null}

        <Text variant="caption" tone="secondary">
          {t('privacy.kvkkTrackingGuarantee')}
        </Text>

        <Card style={styles.card}>
          <Text bold tone="brand">
            {t('privacy.disclosureTitle')}
          </Text>
          <Text variant="caption" tone="secondary">
            {t('privacy.disclosureBody')}
          </Text>
          <Text variant="caption" tone="secondary">
            {t('privacy.supportContact', { email: supportEmail })}
          </Text>
          <Button
            label={t('privacy.openPolicyButton')}
            variant="outline"
            icon="open-outline"
            onPress={() => void Linking.openURL(privacyPolicyUrl)}
          />
        </Card>

        <Card style={styles.card}>
          <Badge label={t('privacy.deleteAccountBadge')} tone="error" />
          <Text bold tone="error">
            {t('privacy.deleteAccountTitle')}
          </Text>
          <Text variant="caption" tone="secondary">
            {t('privacy.deleteAccountBody')}
          </Text>

          {confirmDeleteOpen ? (
            <View style={styles.confirmRow}>
              <Text variant="caption" tone="error">
                {t('privacy.deleteAccountConfirmBody')}
              </Text>
              <Button
                label={
                  deleteAccount.isPending
                    ? t('common.loading')
                    : t('privacy.deleteAccountConfirmButton')
                }
                icon="trash-outline"
                loading={deleteAccount.isPending}
                onPress={() => deleteAccount.mutate(undefined)}
              />
              <Button
                label={t('common.cancel')}
                variant="outline"
                onPress={() => setConfirmDeleteOpen(false)}
              />
            </View>
          ) : (
            <Button
              label={deleteAccount.isPending ? t('common.loading') : t('privacy.deleteAccountButton')}
              variant="outline"
              icon="trash-outline"
              loading={deleteAccount.isPending}
              onPress={handleDeletePress}
            />
          )}

          {deleteAccount.isError ? (
            <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
              {getErrorMessage(deleteAccount.error, t)}
            </Text>
          ) : null}
        </Card>
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xs,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchRow: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  confirmRow: {
    gap: spacing.xs,
    paddingTop: spacing.xs,
  },
});
