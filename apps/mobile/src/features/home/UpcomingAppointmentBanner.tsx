import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AvatarCircle } from '@/components/AvatarCircle';
import { Badge, Card, PressableScale, Skeleton, Text } from '@/components/ui';
import {
  formatAppointmentDateTimeTr,
  formatDoctorDisplayName,
} from '@/features/appointments/dateSlots';
import { useMyAppointments } from '@/features/appointments/useAppointments';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

export function UpcomingAppointmentBanner() {
  const { t } = useTranslation();
  const { colors, scheme } = useTheme();
  const router = useRouter();
  const appointmentsQuery = useMyAppointments();

  const stackBackColor =
    scheme === 'dark' ? 'rgba(59, 99, 255, 0.16)' : 'rgba(0, 21, 138, 0.06)';

  if (appointmentsQuery.isLoading) {
    return (
      <View style={styles.overlapWrap}>
        <Card variant="layered">
          <Skeleton height={18} width="45%" />
          <Skeleton height={48} />
        </Card>
      </View>
    );
  }

  const now = Date.now();
  const upcoming = (appointmentsQuery.data?.items ?? [])
    .filter(
      (item) =>
        (item.status === 'confirmed' || item.status === 'pending') &&
        new Date(item.startsAt).getTime() >= now,
    )
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())[0];

  if (!upcoming) {
    return (
      <View style={styles.overlapWrap}>
        <View style={styles.stackContainer}>
          <View style={[styles.stackLayer, { backgroundColor: stackBackColor }]} />
          <Card variant="layered" style={styles.passCard}>
            <View
              style={[
                styles.passHeader,
                { backgroundColor: colors.surfaceSelected, borderBottomColor: colors.hairline },
              ]}
            >
              <View style={styles.passHeaderLeft}>
                <View style={[styles.liveDot, { backgroundColor: colors.info }]} />
                <Text variant="caption" bold tone="brand" style={styles.eyebrow}>
                  {t('home.upcomingHeading')}
                </Text>
              </View>
              <Badge label={t('home.quickAppointment')} tone="info" />
            </View>
            <View style={styles.passBody}>
              <Text semibold tone="brand" variant="bodyLarge">
                {t('home.noUpcomingTitle')}
              </Text>
              <Text variant="caption" tone="secondary">
                {t('home.noUpcomingSubtitle')}
              </Text>
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={t('appointments.newButton')}
                haptic
                onPress={() => router.push('/appointments/new')}
                style={[styles.ctaButton, { backgroundColor: colors.primary }]}
              >
                <Ionicons name="calendar-outline" size={16} color={colors.textOnPrimary} />
                <Text variant="caption" bold style={{ color: colors.textOnPrimary }}>
                  {t('appointments.newButton')}
                </Text>
              </PressableScale>
            </View>
          </Card>
        </View>
      </View>
    );
  }

  const doctorName = upcoming.doctor
    ? formatDoctorDisplayName(upcoming.doctor.title, upcoming.doctor.fullName)
    : upcoming.department.name;

  return (
    <View style={styles.overlapWrap}>
      <View style={styles.stackContainer}>
        <View style={[styles.stackLayer, { backgroundColor: stackBackColor }]} />
        <Card variant="layered" style={styles.passCard}>
          <View
            style={[
              styles.passHeader,
              { backgroundColor: colors.surfaceSelected, borderBottomColor: colors.hairline },
            ]}
          >
            <View style={styles.passHeaderLeft}>
              <View style={[styles.liveDot, { backgroundColor: colors.success }]} />
              <Text variant="caption" bold tone="brand" style={styles.eyebrow}>
                {t('home.upcomingHeading')}
              </Text>
            </View>
            <Badge label={t('home.reminderBadge')} tone="info" />
          </View>

          <View style={styles.passBody}>
            <View style={styles.doctorRow}>
              <AvatarCircle
                name={doctorName}
                photoUrl={upcoming.doctor?.photoUrl}
                size={50}
                variant="primary"
              />
              <View style={{ flex: 1, gap: 2 }}>
                <Text bold tone="brand" numberOfLines={2}>
                  {doctorName}
                </Text>
                <Text variant="caption" medium style={{ color: colors.info }} numberOfLines={1}>
                  {upcoming.department.name}
                </Text>
              </View>

              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={t('home.detailButton')}
                haptic
                onPress={() => router.navigate('/appointments')}
                style={[styles.detailPill, { backgroundColor: colors.primary }]}
              >
                <Text variant="caption" bold style={{ color: colors.textOnPrimary }}>
                  {t('home.detailButton')}
                </Text>
              </PressableScale>
            </View>

            <View style={[styles.metaStrip, { borderTopColor: colors.hairline }]}>
              <View style={[styles.datePill, { backgroundColor: colors.infoLight }]}>
                <Ionicons name="calendar-outline" size={14} color={colors.info} />
                <Text
                  variant="caption"
                  bold
                  style={{ color: colors.info, fontSize: 12, lineHeight: 15 }}
                >
                  {formatAppointmentDateTimeTr(upcoming.startsAt)}
                </Text>
              </View>

              <View style={styles.locationInline}>
                <Ionicons name="location-sharp" size={14} color={colors.textSecondary} />
                <Text variant="caption" tone="secondary" numberOfLines={1} style={{ flex: 1 }}>
                  {upcoming.hospital.name}
                </Text>
              </View>
            </View>
          </View>
        </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlapWrap: {
    marginTop: -34,
  },
  stackContainer: {
    position: 'relative',
    paddingBottom: 10,
  },
  stackLayer: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 2,
    height: 28,
    borderRadius: radius.xl,
  },
  passCard: {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
  },
  passHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 5,
    borderBottomWidth: 1,
  },
  passHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  eyebrow: {
    letterSpacing: 0.45,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  passBody: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  doctorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  detailPill: {
    flexShrink: 0,
    minHeight: MIN_TOUCH_TARGET - 4,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    borderTopWidth: 1,
    paddingTop: spacing.sm,
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm + 3,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  locationInline: {
    flex: 1,
    minWidth: 150,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ctaButton: {
    minHeight: MIN_TOUCH_TARGET,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md + 2,
    borderRadius: radius.pill,
    marginTop: 2,
  },
});
