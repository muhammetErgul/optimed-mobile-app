import { Ionicons } from '@expo/vector-icons';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { AppointmentItem, AppointmentStatusName } from '@optimed/shared';
import { AvatarCircle } from '@/components/AvatarCircle';
import { Badge, Card, PressableScale, Text, type BadgeTone } from '@/components/ui';
import { buildHospitalMapsUrl } from '@/constants/hospitals';
import { confirmAction } from '@/lib/confirmAction';
import { triggerSelectionHaptic } from '@/lib/haptics';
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

  const statusStripeColor: Record<AppointmentStatusName, string> = {
    confirmed: colors.success,
    pending: colors.warning,
    cancelled: colors.error,
    completed: colors.info,
    no_show: colors.border,
  };

  const askCancel = (): void => {
    triggerSelectionHaptic();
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
    <Card
      variant="layered"
      style={[
        styles.card,
        {
          borderLeftWidth: 4,
          borderLeftColor: statusStripeColor[appointment.status],
        },
      ]}
    >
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
          <Text variant="caption" semibold style={{ color: colors.info }}>
            {appointment.department.name}
          </Text>
        </View>
      </View>

      {/* Instant-scan clinical time & branch strip */}
      <View style={[styles.metaStrip, { backgroundColor: colors.surfaceSubtle }]}>
        <View style={styles.metaItem}>
          <Ionicons name="time-outline" size={16} color={colors.primary} />
          <Text variant="caption" bold tone="brand">
            {formatAppointmentDateTimeTr(appointment.startsAt)}
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="location-sharp" size={15} color={colors.info} />
          <Text variant="caption" tone="secondary" numberOfLines={1} style={{ flex: 1 }}>
            {appointment.hospital.name}
          </Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('appointments.directionsButton')}
          haptic="light"
          onPress={openDirections}
          containerStyle={styles.primaryActionWrap}
          style={[styles.primaryAction, { backgroundColor: colors.primary }]}
        >
          <Ionicons name="navigate-outline" size={16} color={colors.textOnPrimary} />
          <Text
            variant="caption"
            bold
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
            style={{ color: colors.textOnPrimary }}
          >
            {t('appointments.directionsButton')}
          </Text>
        </PressableScale>

        {canCancel && onTelehealth ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t('appointments.telehealthButton')}
            haptic="light"
            onPress={() => onTelehealth(appointment)}
            containerStyle={styles.primaryActionWrap}
            style={[
              styles.primaryAction,
              {
                borderWidth: 1,
                borderColor: colors.info,
                backgroundColor: colors.infoLight,
              },
            ]}
          >
            <Ionicons name="videocam-outline" size={16} color={colors.info} />
            <Text
              variant="caption"
              bold
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              style={{ color: colors.info }}
            >
              {t('appointments.telehealthButton')}
            </Text>
          </PressableScale>
        ) : null}
      </View>

      {canCancel ? (
        <View style={[styles.secondaryRow, { borderTopColor: colors.hairline }]}>
          {onTriage ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('appointments.triageButton')}
              onPress={() => {
                triggerSelectionHaptic();
                onTriage(appointment);
              }}
              style={({ pressed }) => [styles.ghostAction, { opacity: pressed ? 0.7 : 1 }]}
            >
              <Ionicons name="document-text-outline" size={16} color={colors.primary} />
              <Text
                variant="caption"
                bold
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                tone="brand"
              >
                {t('appointments.triageButton')}
              </Text>
            </Pressable>
          ) : (
            <View />
          )}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('appointments.cancelButton')}
            disabled={cancelling}
            onPress={askCancel}
            style={({ pressed }) => [
              styles.ghostAction,
              { opacity: cancelling ? 0.5 : pressed ? 0.7 : 1 },
            ]}
          >
            <Ionicons name="close-circle-outline" size={16} color={colors.error} />
            <Text
              variant="caption"
              bold
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              tone="error"
            >
              {t('appointments.cancelButton')}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm + 2,
  },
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
  metaStrip: {
    borderRadius: radius.lg,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.sm + 2,
    gap: 6,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
    gap: spacing.sm,
  },
  primaryActionWrap: {
    flexGrow: 1,
    flexBasis: '46%',
  },
  primaryAction: {
    width: '100%',
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.sm,
  },
  secondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: spacing.xs,
  },
  ghostAction: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.xs,
  },
});
