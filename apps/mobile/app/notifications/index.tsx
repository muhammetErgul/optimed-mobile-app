import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PageTopBar } from '@/components/PageTopBar';
import { QueryState } from '@/components/QueryState';
import { Badge, Button, Card, Screen, Text } from '@/components/ui';
import { formatAppointmentDateTimeTr } from '@/features/appointments/dateSlots';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useMyNotifications,
} from '@/features/notifications/useNotifications';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

export default function NotificationsScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();

  const notificationsQuery = useMyNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const items = notificationsQuery.data?.items ?? [];
  const hasUnread = items.some((n) => n.readAt === null);

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar
        title={t('notifications.title')}
        subtitle={t('notifications.subtitle')}
        onBack={() => router.back()}
      />

      {hasUnread ? (
        <Button
          label={t('notifications.markAllRead')}
          variant="outline"
          icon="checkmark-done-outline"
          onPress={() => markAllRead.mutate()}
          loading={markAllRead.isPending}
        />
      ) : null}

      <QueryState
        isLoading={notificationsQuery.isLoading}
        isError={notificationsQuery.isError}
        error={notificationsQuery.error}
        isEmpty={items.length === 0}
        onRetry={() => void notificationsQuery.refetch()}
        emptyTitle={t('notifications.emptyTitle')}
        emptyDescription={t('notifications.emptyText')}
      >
        {items.map((item) => {
          const unread = item.readAt === null;
          const isResultReady = item.type === 'result_ready';
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={item.title}
              onPress={() => {
                if (unread) {
                  markRead.mutate(item.id);
                }
                if (item.resultId) {
                  router.push({ pathname: '/results/[id]', params: { id: item.resultId } });
                } else if (isResultReady) {
                  router.navigate('/results');
                }
              }}
              style={styles.pressable}
            >
              <Card
                style={
                  unread ? { borderColor: colors.info, backgroundColor: colors.surface } : undefined
                }
              >
                <View style={styles.topRow}>
                  <View style={styles.iconAndTitle}>
                    <View
                      style={[
                        styles.iconCircle,
                        {
                          backgroundColor: isResultReady ? colors.successLight : colors.infoLight,
                        },
                      ]}
                    >
                      <Ionicons
                        name={isResultReady ? 'flask-outline' : 'notifications-outline'}
                        size={19}
                        color={isResultReady ? colors.success : colors.info}
                      />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text bold tone="brand">
                        {isResultReady ? t('notifications.localPushTitle') : item.title}
                      </Text>
                      <Text variant="caption" tone="secondary">
                        {formatAppointmentDateTimeTr(item.createdAt)}
                      </Text>
                    </View>
                  </View>

                  {unread ? <Badge label="•" tone="accent" /> : null}
                </View>

                <Text variant="caption" tone="secondary">
                  {isResultReady ? t('notifications.localPushBody') : item.body}
                </Text>

                {item.resultId ? (
                  <Text variant="caption" bold style={{ color: colors.info }}>
                    {t('notifications.openResultCta')}
                  </Text>
                ) : null}
              </Card>
            </Pressable>
          );
        })}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pressable: {
    minHeight: MIN_TOUCH_TARGET,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  iconAndTitle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
