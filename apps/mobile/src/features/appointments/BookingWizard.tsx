import { useEffect, useMemo, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { AppointmentSlot, DepartmentItem, DoctorItem, HospitalItem } from '@optimed/shared';
import { AvatarCircle } from '@/components/AvatarCircle';
import { PageTopBar } from '@/components/PageTopBar';
import { QueryState } from '@/components/QueryState';
import { Card, Input, PressableScale, Text } from '@/components/ui';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useHospitalStore } from '@/store/hospitalStore';
import { MIN_TOUCH_TARGET, motion, radius, spacing, useTheme } from '@/theme';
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
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={[
        styles.row,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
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
    </PressableScale>
  );
}

export function BookingWizard({ prefill }: { prefill?: AppointmentPrefill }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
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
  const [departmentQuery, setDepartmentQuery] = useState('');
  const [slot, setSlot] = useState<AppointmentSlot | null>(null);
  const [prefilled, setPrefilled] = useState(false);
  const [prefillStage, setPrefillStage] = useState<'hospital' | 'department' | 'doctor' | 'done'>(
    prefill ? 'hospital' : 'done',
  );

  const stepFade = useRef(new Animated.Value(1)).current;
  const stepLift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reducedMotion) {
      stepFade.setValue(1);
      stepLift.setValue(0);
      return undefined;
    }
    stepFade.setValue(0);
    stepLift.setValue(10);
    const anim = Animated.parallel([
      Animated.timing(stepFade, {
        toValue: 1,
        duration: motion.step,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(stepLift, {
        toValue: 0,
        duration: motion.step,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [reducedMotion, step, stepFade, stepLift]);

  const hospitalsQuery = useHospitals();
  const departmentsQuery = useDepartments(hospital?.id ?? null);
  const doctorsQuery = useDoctors(hospital?.id ?? null, department?.id ?? null);

  const departmentGroups = useMemo(() => {
    const locale = i18n.language;
    const needle = departmentQuery.trim().toLocaleLowerCase(locale);
    const items = (departmentsQuery.data?.items ?? [])
      .filter((item) => !needle || item.name.toLocaleLowerCase(locale).includes(needle))
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, locale));
    const groups: { letter: string; items: DepartmentItem[] }[] = [];
    for (const item of items) {
      const letter = item.name.trim().charAt(0).toLocaleUpperCase(locale);
      const last = groups[groups.length - 1];
      if (last && last.letter === letter) last.items.push(item);
      else groups.push({ letter, items: [item] });
    }
    return groups;
  }, [departmentsQuery.data, departmentQuery, i18n.language]);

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

      <Animated.View
        style={{ gap: spacing.md, opacity: stepFade, transform: [{ translateY: stepLift }] }}
      >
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
            <View
              style={[
                styles.hospitalChipBar,
                { backgroundColor: colors.surfaceSelected, borderColor: colors.border },
              ]}
            >
              <Ionicons name="business-outline" size={16} color={colors.primary} />
              <Text variant="caption" bold tone="brand" numberOfLines={1} style={{ flex: 1 }}>
                {`${t('appointments.selectedHospitalLabel')}: ${hospital.name}`}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('appointments.changeHospitalButton')}
                onPress={() => setStep('hospital')}
                style={styles.changeHit}
              >
                <Text variant="caption" bold style={{ color: colors.info }}>
                  {t('appointments.changeHospitalButton')}
                </Text>
              </Pressable>
            </View>

            {departmentsQuery.data && departmentsQuery.data.items.length > 8 ? (
              <Input
                leadingIcon="search"
                placeholder={t('appointments.departmentSearchPlaceholder')}
                value={departmentQuery}
                onChangeText={setDepartmentQuery}
                autoCorrect={false}
                returnKeyType="search"
              />
            ) : null}

            {departmentGroups.length === 0 ? (
              <Text tone="secondary">{t('appointments.departmentSearchEmpty')}</Text>
            ) : null}

            {departmentGroups.map((group) => (
              <View key={group.letter} style={{ gap: 6 }}>
                <Text
                  variant="caption"
                  bold
                  tone="secondary"
                  accessibilityRole="header"
                  style={styles.groupLetter}
                >
                  {group.letter}
                </Text>
                <Card variant="flat" style={styles.deptGroupCard}>
                  {group.items.map((item, idx) => (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      accessibilityLabel={item.name}
                      onPress={() => {
                        setDepartment(item);
                        setDoctor(null);
                        setSlot(null);
                        setStep('doctor');
                      }}
                      style={({ pressed }) => [
                        styles.deptRow,
                        idx < group.items.length - 1
                          ? { borderBottomWidth: 1, borderBottomColor: colors.border }
                          : null,
                        pressed ? { backgroundColor: colors.surfaceSelected } : null,
                      ]}
                    >
                      <Text medium tone="brand" style={{ flex: 1 }}>
                        {item.name}
                      </Text>
                      <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                    </Pressable>
                  ))}
                </Card>
              </View>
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
      </Animated.View>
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
  hospitalChipBar: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  changeHit: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  groupLetter: {
    paddingHorizontal: spacing.xs,
  },
  deptGroupCard: {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
  },
  deptRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
});
