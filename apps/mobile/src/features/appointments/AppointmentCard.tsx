import { Ionicons } from '@expo/vector-icons';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { AppointmentItem, AppointmentStatusName } from '@optimed/shared';
import { AvatarCircle } from '@/components/AvatarCircle';
import { Badge, Card, Text, type BadgeTone } from '@/components/ui';
import { buildHospitalMapsUrl } from '@/constants/hospitals';
import { confirmAction } from '@/lib/confirmAction';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';
import {
  formatAppointmentDateTimeTr,
  formatDoctorDisplayName,
  formatShortDayMonthTr,
} from './dateSlots';

interface Props {
  appointment: AppointmentItem;
  onCancel: (id: string) => void;
  onTriage?: (appointment: AppointmentItem) => void;
  onTelehealth?: (appointment: AppointmentItem) => void;
  cancelling: boolean;
  readOnly?: boolean;
}

const STATUS_TONE: Record<AppointmentStatusName, BadgeTone> = {
  confirmed: 'success',
  pending: 'warning',
  cancelled: 'error',
  completed: 'info',
  no_show: 'neutral',
};

const STATUS_ICON: Record<AppointmentStatusName, keyof typeof Ionicons.glyphMap> = {
  confirmed: 'checkmark-circle',
  pending: 'time-outline',
  cancelled: 'close-circle',
  completed: 'checkmark-done-circle',
  no_show: 'remove-circle-outline',
};

export function AppointmentCard({
  appointment,
  onCancel,
  onTriage,
  onTelehealth,
  cancelling,
  readOnly = false,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const canCancel =
    !readOnly && (appointment.status === 'confirmed' || appointment.status === 'pending');

  const statusLabel = t(`appointments.status_${appointment.status}`);
  const doctorLabel = appointment.doctor
    ? formatDoctorDisplayName(appointment.doctor.title, appointment.doctor.fullName)
    : appointment.department.name;

  const askCancel = (): void => {
    confirmAction({
      title: t('appointments.cancelConfirmTitle'),
      message: t('appointments.cancelConfirmMessage'),
      cancelLabel: t('common.cancel'),
      confirmLabel: t('appointments.cancelConfirmYes'),
      destructive: true,
      onConfirm: () => onCancel(appointment.id),
    });
  };

  const openDirections = (): void => {
    const url = buildHospitalMapsUrl(appointment.hospital.code);
    void Linking.openURL(url);
  };

  return (
    <Card>
      <View style={styles.topRow}>
        <Badge
          label={statusLabel}
          tone={STATUS_TONE[appointment.status]}
          icon={STATUS_ICON[appointment.status]}
        />
        <Badge label={formatShortDayMonthTr(appointment.startsAt)} tone="neutral" />
      </View>

      <View style={styles.doctorRow}>
        <AvatarCircle
          name={doctorLabel}
          photoUrl={appointment.doctor?.photoUrl}
          size={50}
          variant="primary"
        />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodyLarge" bold tone="brand">
            {doctorLabel}
          </Text>
          <Text variant="caption" bold style={{ color: colors.info }}>
            {appointment.department.name}
          </Text>
        </View>
      </View>

      <View style={styles.metaList}>
        <View style={styles.metaItem}>
          <Ionicons name="location-sharp" size={16} color={colors.info} />
          <Text variant="caption" tone="secondary">
            {appointment.hospital.name}
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="time-outline" size={16} color={colors.info} />
          <Text variant="caption" bold tone="brand">
            {formatAppointmentDateTimeTr(appointment.startsAt)}
          </Text>
        </View>
      </View>

      <View style={[styles.actionsRow, { borderTopColor: colors.border }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('appointments.directionsButton')}
          onPress={openDirections}
          style={({ pressed }) => [
            styles.actionBtn,
            {
              borderColor: colors.info,
              backgroundColor: colors.surface,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Ionicons name="navigate-outline" size={16} color={colors.info} />
          <Text variant="caption" bold numberOfLines={1} style={{ color: colors.info }}>
            {t('appointments.directionsButton')}
          </Text>
        </Pressable>

        {canCancel && onTriage ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('appointments.triageButton')}
            onPress={() => onTriage(appointment)}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                borderColor: colors.primary,
                backgroundColor: colors.primaryLight,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Ionicons name="document-text-outline" size={16} color={colors.primary} />
            <Text variant="caption" bold numberOfLines={1} style={{ color: colors.primary }}>
              {t('appointments.triageButton')}
            </Text>
          </Pressable>
        ) : null}

        {canCancel && onTelehealth ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('appointments.telehealthButton')}
            onPress={() => onTelehealth(appointment)}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                borderColor: colors.info,
                backgroundColor: colors.infoLight,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Ionicons name="videocam-outline" size={16} color={colors.info} />
            <Text variant="caption" bold numberOfLines={1} style={{ color: colors.info }}>
              {t('appointments.telehealthButton')}
            </Text>
          </Pressable>
        ) : null}

        {canCancel ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('appointments.cancelButton')}
            disabled={cancelling}
            onPress={askCancel}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                borderColor: colors.error,
                backgroundColor: colors.surface,
                opacity: cancelling ? 0.5 : pressed ? 0.75 : 1,
              },
            ]}
          >
            <Ionicons name="close-circle-outline" size={16} color={colors.error} />
            <Text variant="caption" bold numberOfLines={1} tone="error">
              {t('appointments.cancelButton')}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  doctorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  metaList: {
    gap: 6,
    paddingTop: 2,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
    gap: spacing.sm,
    borderTopWidth: 1,
    paddingTop: spacing.sm,
    marginTop: spacing.xs,
  },
  actionBtn: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 124,
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
  },
});
