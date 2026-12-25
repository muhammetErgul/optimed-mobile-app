import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import {
  upsertPatientProfileSchema,
  type AppointmentSlot,
  type DepartmentItem,
  type DoctorItem,
  type HospitalItem,
} from '@optimed/shared';
import { Button, Card, ErrorState, Input, Skeleton, Text } from '@/components/ui';
import { getErrorMessage } from '@/lib/errorMessages';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { triggerSuccessHaptic } from '@/lib/haptics';
import { ApiRequestError } from '@/services/apiClient';
import { radius, spacing, springs, useTheme } from '@/theme';
import {
  createIdempotencyKey,
  formatAppointmentDateTimeTr,
  formatDoctorDisplayName,
} from './dateSlots';
import { useBookAppointment, useOwnProfile } from './useAppointments';

interface Props {
  hospital: HospitalItem;
  department: DepartmentItem;
  doctor: DoctorItem;
  slot: AppointmentSlot;
  onSuccess: () => void;
}

interface ProfileFormValues {
  firstName: string;
  lastName: string;
}

const HTTP_NOT_FOUND = 404;

function TicketRow({
  icon,
  label,
  value,
  showDivider,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  showDivider: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.ticketRow,
        showDivider ? { borderBottomWidth: 1, borderBottomColor: colors.hairline } : null,
      ]}
    >
      <View style={[styles.ticketIconTile, { backgroundColor: colors.surfaceSubtle }]}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="caption" tone="secondary">
          {label}
        </Text>
        <Text semibold tone="brand">
          {value}
        </Text>
      </View>
    </View>
  );
}

function BookedSuccess({ onContinue }: { onContinue: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const scale = useSharedValue(reduced ? 1 : 0.65);
  const haloScale = useSharedValue(reduced ? 1 : 0.8);

  useEffect(() => {
    triggerSuccessHaptic();
    if (reduced) {
      scale.value = 1;
      haloScale.value = 1;
      return;
    }
    scale.value = withSpring(1, springs.snappy);
    haloScale.value = withSpring(1, springs.gentle);
  }, [haloScale, reduced, scale]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: haloScale.value }],
  }));

  return (
    <View style={{ gap: spacing.md, alignItems: 'center', paddingTop: spacing.lg }}>
      <View style={styles.successWrap}>
        <Animated.View
          style={[
            styles.successHalo,
            { backgroundColor: colors.successLight },
            haloStyle,
          ]}
        />
        <Animated.View
          style={[
            styles.successCircle,
            { backgroundColor: colors.success },
            iconStyle,
          ]}
        >
          <Ionicons name="checkmark" size={44} color="#FFFFFF" />
        </Animated.View>
      </View>
      <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
        {t('appointments.bookedTitle')}
      </Text>
      <Text tone="secondary" style={{ textAlign: 'center' }}>
        {t('appointments.bookedText')}
      </Text>
      <View style={{ alignSelf: 'stretch' }}>
        <Button label={t('appointments.bookedAction')} onPress={onContinue} />
      </View>
    </View>
  );
}

export function ConfirmBookingStep({ hospital, department, doctor, slot, onSuccess }: Props) {
  const { t } = useTranslation();
  const profileQuery = useOwnProfile();
  const bookMutation = useBookAppointment();
  const [idempotencyKey] = useState(createIdempotencyKey);
  const [booked, setBooked] = useState(false);

  const needsProfile =
    profileQuery.error instanceof ApiRequestError && profileQuery.error.status === HTTP_NOT_FOUND;

  const { control, handleSubmit } = useForm<ProfileFormValues>({
    defaultValues: { firstName: '', lastName: '' },
  });

  if (booked) {
    return <BookedSuccess onContinue={onSuccess} />;
  }

  if (profileQuery.isLoading) {
    return (
      <View style={{ gap: spacing.sm }}>
        <Skeleton height={28} />
        <Skeleton height={28} width="70%" />
      </View>
    );
  }

  if (profileQuery.isError && !needsProfile) {
    return <ErrorState onRetry={() => void profileQuery.refetch()} />;
  }

  const submitBooking = (newProfile?: ProfileFormValues): void => {
    bookMutation.mutate(
      {
        appointment: {
          hospitalId: hospital.id,
          departmentId: department.id,
          doctorId: doctor.id,
          startsAt: slot.startsAt,
          idempotencyKey,
        },
        newProfile: newProfile
          ? { firstName: newProfile.firstName.trim(), lastName: newProfile.lastName.trim() }
          : undefined,
      },
      { onSuccess: () => setBooked(true) },
    );
  };

  const onPressConfirm = needsProfile
    ? handleSubmit((values) => submitBooking(values))
    : () => submitBooking();

  const doctorName = formatDoctorDisplayName(doctor.title, doctor.fullName);

  return (
    <View style={{ gap: spacing.md }}>
      <Card variant="layered" style={styles.ticketCard}>
        <TicketRow
          icon="business-outline"
          label={t('appointments.summaryHospital')}
          value={hospital.name}
          showDivider
        />
        <TicketRow
          icon="medkit-outline"
          label={t('appointments.summaryDepartment')}
          value={department.name}
          showDivider
        />
        <TicketRow
          icon="person-outline"
          label={t('appointments.summaryDoctor')}
          value={doctorName}
          showDivider
        />
        <TicketRow
          icon="calendar-outline"
          label={t('appointments.summaryDateTime')}
          value={formatAppointmentDateTimeTr(slot.startsAt)}
          showDivider={false}
        />
      </Card>

      {needsProfile ? (
        <Card variant="tonal">
          <Text tone="secondary">{t('appointments.profileRequiredNotice')}</Text>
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

      {bookMutation.isError ? (
        <Text tone="error" accessibilityLiveRegion="polite">
          {getErrorMessage(bookMutation.error, t)}
        </Text>
      ) : null}

      <Button
        label={t('appointments.confirmButton')}
        onPress={() => void onPressConfirm()}
        loading={bookMutation.isPending}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  ticketCard: {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
  },
  ticketRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 6,
  },
  ticketIconTile: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successWrap: {
    width: 104,
    height: 104,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successHalo: {
    position: 'absolute',
    width: 104,
    height: 104,
    borderRadius: 52,
  },
  successCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
