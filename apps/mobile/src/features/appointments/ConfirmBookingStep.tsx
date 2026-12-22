import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Animated, View } from 'react-native';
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
import { spacing, useTheme } from '@/theme';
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

function BookedSuccess({ onContinue }: { onContinue: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(reduced ? 1 : 0.6)).current;

  useEffect(() => {
    triggerSuccessHaptic();
    if (reduced) {
      scale.setValue(1);
      return undefined;
    }
    const animation = Animated.spring(scale, {
      toValue: 1,
      friction: 6,
      tension: 120,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [reduced, scale]);

  return (
    <View style={{ gap: spacing.md, alignItems: 'center', paddingTop: spacing.lg }}>
      <Animated.View
        style={{
          width: 88,
          height: 88,
          borderRadius: 44,
          backgroundColor: colors.successLight,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ scale }],
        }}
      >
        <Ionicons name="checkmark-circle" size={56} color={colors.success} />
      </Animated.View>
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
      <Card>
        <Text variant="caption" tone="secondary">
          {t('appointments.summaryHospital')}
        </Text>
        <Text bold>{hospital.name}</Text>

        <Text variant="caption" tone="secondary">
          {t('appointments.summaryDepartment')}
        </Text>
        <Text bold>{department.name}</Text>

        <Text variant="caption" tone="secondary">
          {t('appointments.summaryDoctor')}
        </Text>
        <Text bold>{doctorName}</Text>

        <Text variant="caption" tone="secondary">
          {t('appointments.summaryDateTime')}
        </Text>
        <Text bold>{formatAppointmentDateTimeTr(slot.startsAt)}</Text>
      </Card>

      {needsProfile ? (
        <Card>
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
