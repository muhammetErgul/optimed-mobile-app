import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AvatarCircle } from '@/components/AvatarCircle';
import { Badge, Card, Skeleton, Text } from '@/components/ui';
import {
  formatAppointmentDateTimeTr,
  formatDoctorDisplayName,
} from '@/features/appointments/dateSlots';
import { useMyAppointments } from '@/features/appointments/useAppointments';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

export function UpcomingAppointmentBanner() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const appointmentsQuery = useMyAppointments();

  if (appointmentsQuery.isLoading) {
    return (
      <Card>
        <Skeleton height={18} width="45%" />
        <Skeleton height={46} />
      </Card>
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
      <Card>
        <View style={styles.headerRow}>
          <Text variant="caption" bold tone="secondary">
            {t('home.upcomingHeading')}
          </Text>
          <Badge label={t('home.quickAppointment')} tone="info" />
        </View>
        <Text bold tone="brand">
          {t('home.noUpcomingTitle')}
        </Text>
        <Text variant="caption" tone="secondary">
          {t('home.noUpcomingSubtitle')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('appointments.newButton')}
          onPress={() => router.push('/appointments/new')}
          style={({ pressed }) => [
            styles.ctaButton,
            { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 },
          ]}
        >
          <Ionicons name="calendar-outline" size={16} color={colors.textOnPrimary} />
          <Text variant="caption" bold style={{ color: colors.textOnPrimary }}>
            {t('appointments.newButton')}
          </Text>
        </Pressable>
      </Card>
    );
  }

  const doctorName = upcoming.doctor
    ? formatDoctorDisplayName(upcoming.doctor.title, upcoming.doctor.fullName)
    : upcoming.department.name;

  return (
    <Card>
      <View style={styles.headerRow}>
        <Text variant="caption" bold tone="secondary">
          {t('home.upcomingHeading')}
        </Text>
        <Badge label={t('home.reminderBadge')} tone="info" />
      </View>

      <View style={styles.doctorRow}>
        <AvatarCircle
          name={doctorName}
          photoUrl={upcoming.doctor?.photoUrl}
          size={48}
          variant="primary"
        />
        <View style={{ flex: 1, gap: 2 }}>
          <Text bold tone="brand" numberOfLines={2}>
            {doctorName}
          </Text>
          <Text variant="caption" tone="secondary" numberOfLines={1}>
            {upcoming.department.name}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home.detailButton')}
          onPress={() => router.navigate('/appointments')}
          style={({ pressed }) => [
            styles.detailPill,
            { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 },
          ]}
        >
          <Text variant="caption" bold style={{ color: colors.textOnPrimary }}>
            {t('home.detailButton')}
          </Text>
        </Pressable>
      </View>

      <View style={styles.metaRow}>
        <View style={[styles.datePill, { backgroundColor: colors.info }]}>
          <Ionicons name="calendar-outline" size={14} color={colors.textOnPrimary} />
          <Text variant="caption" bold style={{ color: colors.textOnPrimary }}>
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
    </Card>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  doctorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  detailPill: {
    flexShrink: 0,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  locationInline: {
    flex: 1,
    minWidth: 120,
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
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
});
