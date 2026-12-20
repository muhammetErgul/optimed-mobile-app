import { useEffect, useMemo, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { AppointmentSlot, DepartmentItem, DoctorItem, HospitalItem } from '@optimed/shared';
import { AvatarCircle } from '@/components/AvatarCircle';
import { PageTopBar } from '@/components/PageTopBar';
import { QueryState } from '@/components/QueryState';
import { Text } from '@/components/ui';
import { useHospitalStore } from '@/store/hospitalStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';
import { BookingStepper, type WizardStageIndex } from './BookingStepper';
import { ConfirmBookingStep } from './ConfirmBookingStep';
import { SlotPickerStep } from './SlotPickerStep';
import { buildUpcomingClinicDays, formatDoctorDisplayName } from './dateSlots';
import { useDepartments, useDoctors, useHospitals } from './useAppointments';

type Step = 'hospital' | 'department' | 'doctor' | 'slot' | 'confirm';

export interface AppointmentPrefill {
  hospitalId: string;
  departmentId: string;
  doctorId: string;
  date: string;
}

function OptionRow({
  title,
  subtitle,
  avatarName,
  avatarPhotoUrl,
  leadingIcon,
  onPress,
}: {
  title: string;
  subtitle?: string | null;
  avatarName?: string;
  avatarPhotoUrl?: string | null;
  leadingIcon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      {avatarName ? (
        <AvatarCircle name={avatarName} photoUrl={avatarPhotoUrl} size={46} variant="soft" />
      ) : leadingIcon ? (
        <View style={[styles.iconTile, { backgroundColor: colors.infoLight }]}>
          <Ionicons name={leadingIcon} size={20} color={colors.info} />
        </View>
      ) : null}

      <View style={{ flex: 1, gap: 2 }}>
        <Text bold tone="brand">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="secondary">
            {subtitle}
          </Text>
        ) : null}
      </View>

      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

export function BookingWizard({ prefill }: { prefill?: AppointmentPrefill }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const preferredCode = useHospitalStore((state) => state.selectedCode);
  const selectGlobalHospital = useHospitalStore((state) => state.select);

  const days = useMemo(
    () => buildUpcomingClinicDays(new Date(), 7, i18n.language),
    [i18n.language],
  );
  const [step, setStep] = useState<Step>('hospital');
  const [hospital, setHospital] = useState<HospitalItem | null>(null);
  const [department, setDepartment] = useState<DepartmentItem | null>(null);
  const [doctor, setDoctor] = useState<DoctorItem | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(days[0]?.isoDate ?? '');
  const [slot, setSlot] = useState<AppointmentSlot | null>(null);
  const [prefilled, setPrefilled] = useState(false);
  const [prefillStage, setPrefillStage] = useState<'hospital' | 'department' | 'doctor' | 'done'>(
    prefill ? 'hospital' : 'done',
  );

  const hospitalsQuery = useHospitals();
  const departmentsQuery = useDepartments(hospital?.id ?? null);
  const doctorsQuery = useDoctors(hospital?.id ?? null, department?.id ?? null);

  useEffect(() => {
    if (prefill || prefilled || !hospitalsQuery.data?.items.length) return;
    const matched = hospitalsQuery.data.items.find((item) => item.code === preferredCode);
    if (matched) {
      setHospital(matched);
      setStep('department');
    }
    setPrefilled(true);
  }, [hospitalsQuery.data, preferredCode, prefilled, prefill]);

  useEffect(() => {
    if (prefillStage !== 'hospital' || !prefill?.hospitalId || !hospitalsQuery.data) return;
    const matched = hospitalsQuery.data.items.find((item) => item.id === prefill.hospitalId);
    if (!matched) {
      setPrefillStage('done');
      return;
    }
    selectGlobalHospital(matched.code, matched.id);
    setHospital(matched);
    setSelectedDate(prefill.date || (days[0]?.isoDate ?? ''));
    setStep('department');
    setPrefillStage('department');
  }, [
    hospitalsQuery.data,
    prefill?.hospitalId,
    prefill?.date,
    prefillStage,
    selectGlobalHospital,
    days,
  ]);

  useEffect(() => {
    if (prefillStage !== 'department' || !prefill?.departmentId || !departmentsQuery.data) return;
    const matched = departmentsQuery.data.items.find((item) => item.id === prefill.departmentId);
    if (!matched) {
      setPrefillStage('done');
      return;
    }
    setDepartment(matched);
    setStep('doctor');
    setPrefillStage('doctor');
  }, [departmentsQuery.data, prefill?.departmentId, prefillStage]);

  useEffect(() => {
    if (prefillStage !== 'doctor' || !prefill?.doctorId || !doctorsQuery.data) return;
    const matched = doctorsQuery.data.items.find((item) => item.id === prefill.doctorId);
    if (!matched) {
      setPrefillStage('done');
      return;
    }
    setDoctor(matched);
    setStep('slot');
    setPrefillStage('done');
  }, [doctorsQuery.data, prefill?.doctorId, prefillStage]);

  const goBack = (): void => {
    if (step === 'confirm') setStep('slot');
    else if (step === 'slot') setStep('doctor');
    else if (step === 'doctor') setStep('department');
    else if (step === 'department') setStep('hospital');
    else router.back();
  };

  const activeStage: WizardStageIndex = step === 'hospital' ? 1 : step === 'department' ? 2 : 3;

  const stepHeading: Record<Step, string> = {
    hospital: t('appointments.stepHospital'),
    department: t('appointments.stepDepartment'),
    doctor: t('appointments.stepDoctor'),
    slot: t('appointments.stepSlot'),
    confirm: t('appointments.stepConfirm'),
  };

  return (
    <View style={{ gap: spacing.md }}>
      <PageTopBar title={t('appointments.wizardTitle')} onBack={goBack} />
      <BookingStepper activeStage={activeStage} />

      {step !== 'slot' ? (
        <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
          {stepHeading[step]}
        </Text>
      ) : null}

      {step === 'hospital' ? (
        <QueryState
          isLoading={hospitalsQuery.isLoading}
          isError={hospitalsQuery.isError}
          error={hospitalsQuery.error}
          isEmpty={(hospitalsQuery.data?.items.length ?? 0) === 0}
          onRetry={() => void hospitalsQuery.refetch()}
          emptyTitle={t('state.errorTitle')}
        >
          {hospitalsQuery.data?.items.map((item) => (
            <OptionRow
              key={item.id}
              title={item.name}
              subtitle={`${item.district ?? ''} / ${item.city}`.replace(/^ \/ /, '')}
              leadingIcon="business-outline"
              onPress={() => {
                selectGlobalHospital(item.code, item.id);
                setHospital(item);
                setDepartment(null);
                setDoctor(null);
                setSlot(null);
                setStep('department');
              }}
            />
          ))}
        </QueryState>
      ) : null}

      {step === 'department' && hospital ? (
        <QueryState
          isLoading={departmentsQuery.isLoading}
          isError={departmentsQuery.isError}
          error={departmentsQuery.error}
          isEmpty={(departmentsQuery.data?.items.length ?? 0) === 0}
          onRetry={() => void departmentsQuery.refetch()}
          emptyTitle={t('appointments.noDepartments')}
        >
          {departmentsQuery.data?.items.map((item) => (
            <OptionRow
              key={item.id}
              title={item.name}
              subtitle={hospital.name}
              leadingIcon="medkit-outline"
              onPress={() => {
                setDepartment(item);
                setDoctor(null);
                setSlot(null);
                setStep('doctor');
              }}
            />
          ))}
        </QueryState>
      ) : null}

      {step === 'doctor' && hospital && department ? (
        <QueryState
          isLoading={doctorsQuery.isLoading}
          isError={doctorsQuery.isError}
          error={doctorsQuery.error}
          isEmpty={(doctorsQuery.data?.items.length ?? 0) === 0}
          onRetry={() => void doctorsQuery.refetch()}
          emptyTitle={t('appointments.noDoctors')}
        >
          {doctorsQuery.data?.items.map((item) => {
            const display = formatDoctorDisplayName(item.title, item.fullName);
            return (
              <OptionRow
                key={item.id}
                title={display}
                subtitle={`${department.name} · ${hospital.name}`}
                avatarName={display}
                avatarPhotoUrl={item.photoUrl}
                onPress={() => {
                  setDoctor(item);
                  setSlot(null);
                  setStep('slot');
                }}
              />
            );
          })}
        </QueryState>
      ) : null}

      {step === 'slot' && hospital && department && doctor ? (
        <SlotPickerStep
          hospital={hospital}
          department={department}
          doctor={doctor}
          days={days}
          selectedDate={selectedDate}
          selectedSlot={slot}
          onSelectDate={(isoDate) => {
            setSelectedDate(isoDate);
            setSlot(null);
          }}
          onSelectSlot={(picked) => setSlot(picked)}
          onProceedConfirm={() => setStep('confirm')}
        />
      ) : null}

      {step === 'confirm' && hospital && department && doctor && slot ? (
        <ConfirmBookingStep
          hospital={hospital}
          department={department}
          doctor={doctor}
          slot={slot}
          onSuccess={() => router.replace('/appointments')}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MIN_TOUCH_TARGET + 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  iconTile: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
