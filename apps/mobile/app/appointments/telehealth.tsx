import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { PageTopBar } from '@/components/PageTopBar';
import { QueryState } from '@/components/QueryState';
import { Badge, Button, Card, Input, Screen, Text } from '@/components/ui';
import { AiSafetyBanner } from '@/features/ai/AiSafetyBanner';
import {
  useSendTelehealthMessage,
  useTelehealthMessages,
  useTelehealthSession,
} from '@/features/telehealth/useTelehealth';
import { getErrorMessage } from '@/lib/errorMessages';
import { radius, spacing, useTheme } from '@/theme';

export default function TelehealthScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ appointmentId?: string; departmentName?: string }>();
  const appointmentId = typeof params.appointmentId === 'string' ? params.appointmentId : '';
  const departmentName =
    typeof params.departmentName === 'string' ? params.departmentName : undefined;

  const sessionQuery = useTelehealthSession(appointmentId);
  const messagesQuery = useTelehealthMessages(appointmentId);
  const sendMutation = useSendTelehealthMessage(appointmentId);
  const [draft, setDraft] = useState('');

  const handleSend = (): void => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    sendMutation.mutate(trimmed, {
      onSuccess: () => setDraft(''),
    });
  };

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar title={t('telehealth.title')} onBack={() => router.back()} />

      <AiSafetyBanner disclaimer={sessionQuery.data?.disclaimer} />

      <QueryState
        isLoading={sessionQuery.isLoading}
        isError={sessionQuery.isError}
        error={sessionQuery.error}
        isEmpty={!sessionQuery.data}
        onRetry={() => void sessionQuery.refetch()}
        emptyTitle={t('errors.telehealth_unavailable')}
      >
        {sessionQuery.data ? (
          <Card>
            <View style={styles.row}>
              <Badge
                label={t(`telehealth.status_${sessionQuery.data.status}`)}
                tone={sessionQuery.data.canJoinNow ? 'success' : 'info'}
              />
              {sessionQuery.data.isMock ? (
                <Badge label={t('telehealth.mockBadge')} tone="warning" />
              ) : null}
            </View>
            {departmentName ? (
              <Text bold tone="brand">
                {departmentName}
              </Text>
            ) : null}
            <Text variant="caption" tone="secondary">
              {t('telehealth.waitingRoomNote')}
            </Text>
            <Button
              label={t('telehealth.joinButton')}
              icon="videocam-outline"
              disabled={!sessionQuery.data.canJoinNow}
              onPress={() => void Linking.openURL(sessionQuery.data!.roomUrl)}
            />
          </Card>
        ) : null}
      </QueryState>

      <Card>
        <Text variant="subtitle" bold tone="brand">
          {t('telehealth.chatHeading')}
        </Text>
        {(messagesQuery.data?.items ?? []).map((item) => {
          const isPatient = item.senderRole === 'patient';
          const bubbleStyle = item.emergencyFlag
            ? { backgroundColor: colors.errorLight, borderColor: colors.error }
            : isPatient
              ? { backgroundColor: colors.surfaceSelected, borderColor: colors.primary }
              : { backgroundColor: colors.background, borderColor: colors.border };

          return (
            <View
              key={item.id}
              style={[
                styles.messageItem,
                bubbleStyle,
                isPatient ? styles.messagePatient : styles.messageOther,
              ]}
            >
              <Badge
                label={t(`telehealth.sender_${item.senderRole}`)}
                tone={
                  item.emergencyFlag
                    ? 'error'
                    : item.senderRole === 'system'
                      ? 'warning'
                      : 'info'
                }
              />
              <Text tone={item.emergencyFlag ? 'error' : 'primary'}>{item.message}</Text>
            </View>
          );
        })}

        <Input
          label={t('telehealth.messageLabel')}
          placeholder={t('telehealth.messagePlaceholder')}
          value={draft}
          onChangeText={setDraft}
          maxLength={1000}
        />
        {sendMutation.isError ? (
          <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
            {getErrorMessage(sendMutation.error, t)}
          </Text>
        ) : null}
        <Button
          label={sendMutation.isPending ? t('common.loading') : t('telehealth.sendButton')}
          icon="send-outline"
          loading={sendMutation.isPending}
          onPress={handleSend}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  messageItem: {
    gap: 6,
    padding: spacing.sm + 4,
    borderRadius: radius.lg,
    borderWidth: 1,
    maxWidth: '90%',
  },
  messagePatient: {
    alignSelf: 'flex-end',
  },
  messageOther: {
    alignSelf: 'flex-start',
  },
});
