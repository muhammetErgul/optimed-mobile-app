import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  APPOINTMENT_ASSISTANT_LOCALES,
  appointmentAssistantRequestSchema,
  type AppointmentAssistantLocale,
  type DepartmentItem,
  type DoctorItem,
  type HospitalItem,
} from '@optimed/shared';
import { StyleSheet, View } from 'react-native';
import { PageTopBar } from '@/components/PageTopBar';
import { QueryState } from '@/components/QueryState';
import { Button, Card, Input, PressableScale, Screen, Text } from '@/components/ui';
import { AiSafetyBanner } from '@/features/ai/AiSafetyBanner';
import { getErrorMessage } from '@/lib/errorMessages';
import { useAppointmentAssistant } from './useAppointmentAssistant';
import { useDepartments, useDoctors, useHospitals } from './useAppointments';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

const DATE_OFFSET_DAYS = 1;

function getDefaultDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + DATE_OFFSET_DAYS);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function OptionButton({
  title,
  subtitle,
  selected,
  onPress,
}: {
  title: string;
  subtitle?: string | null;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.option,
        {
          backgroundColor: selected ? colors.surfaceSelected : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
        },
      ]}
    >
      <View style={styles.optionText}>
        <Text bold tone="brand">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="secondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {selected ? <Ionicons name="checkmark-circle" size={20} color={colors.primary} /> : null}
    </PressableScale>
  );
}

export function AppointmentAssistant() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const mutation = useAppointmentAssistant();
  const hospitalsQuery = useHospitals();
  const [hospital, setHospital] = useState<HospitalItem | null>(null);
  const departmentsQuery = useDepartments(hospital?.id ?? null);
  const [department, setDepartment] = useState<DepartmentItem | null>(null);
  const doctorsQuery = useDoctors(hospital?.id ?? null, department?.id ?? null);
  const [doctor, setDoctor] = useState<DoctorItem | null>(null);
  const [date, setDate] = useState(getDefaultDate);
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const language = i18n.language.split('-')[0];
  const locale: AppointmentAssistantLocale =
    APPOINTMENT_ASSISTANT_LOCALES.find((supported) => supported === language) ?? 'tr';

  const handleSearch = (): void => {
    const text = message.trim() || t('appointments.assistantSearchButton');
    const preferences =
      hospital && department && doctor
        ? { hospitalId: hospital.id, departmentId: department.id, doctorId: doctor.id, date }
        : undefined;
    const parsed = appointmentAssistantRequestSchema.safeParse({
      message: text,
      locale,
      ...(preferences ? { preferences } : {}),
    });

    if (!parsed.success) {
      setFormError(t('appointments.assistantInvalidInput'));
      return;
    }

    setFormError(null);
    mutation.mutate(parsed.data);
  };

  const resetResult = (): void => {
    mutation.reset();
    setFormError(null);
  };

  const chooseHospital = (item: HospitalItem): void => {
    setHospital(item);
    setDepartment(null);
    setDoctor(null);
    resetResult();
  };

  const chooseDepartment = (item: DepartmentItem): void => {
    setDepartment(item);
    setDoctor(null);
    resetResult();
  };

  const continueBooking = (slot: NonNullable<typeof mutation.data>['slots'][number]): void => {
    router.push({
      pathname: '/appointments/new',
      params: {
        hospitalId: slot.hospitalId,
        departmentId: slot.departmentId,
        doctorId: slot.doctorId,
        date,
      },
    });
  };

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar title={t('appointments.assistantTitle')} onBack={() => router.back()} />
      <AiSafetyBanner disclaimer={t('appointments.assistantDisclaimer')} />

      <Card>
        <Text variant="subtitle" bold tone="brand">
          {t('appointments.assistantBranchLabel')}
        </Text>
        <QueryState
          isLoading={hospitalsQuery.isLoading}
          isError={hospitalsQuery.isError}
          error={hospitalsQuery.error}
          isEmpty={(hospitalsQuery.data?.items.length ?? 0) === 0}
          onRetry={() => void hospitalsQuery.refetch()}
          emptyTitle={t('hospitals.branchNotFound')}
        >
          {hospitalsQuery.data?.items.map((item) => (
            <OptionButton
              key={item.id}
              title={item.name}
              subtitle={item.district ?? item.city ?? undefined}
              selected={hospital?.id === item.id}
              onPress={() => chooseHospital(item)}
            />
          ))}
        </QueryState>
      </Card>

      {hospital ? (
        <Card>
          <Text variant="subtitle" bold tone="brand">
            {t('appointments.assistantDepartmentLabel')}
          </Text>
          <QueryState
            isLoading={departmentsQuery.isLoading}
            isError={departmentsQuery.isError}
            error={departmentsQuery.error}
            isEmpty={(departmentsQuery.data?.items.length ?? 0) === 0}
            onRetry={() => void departmentsQuery.refetch()}
            emptyTitle={t('appointments.noDepartments')}
          >
            {departmentsQuery.data?.items.map((item) => (
              <OptionButton
                key={item.id}
                title={item.name}
                selected={department?.id === item.id}
                onPress={() => chooseDepartment(item)}
              />
            ))}
          </QueryState>
        </Card>
      ) : null}

      {department ? (
        <Card>
          <Text variant="subtitle" bold tone="brand">
            {t('appointments.assistantDoctorLabel')}
          </Text>
          <QueryState
            isLoading={doctorsQuery.isLoading}
            isError={doctorsQuery.isError}
            error={doctorsQuery.error}
            isEmpty={(doctorsQuery.data?.items.length ?? 0) === 0}
            onRetry={() => void doctorsQuery.refetch()}
            emptyTitle={t('appointments.noDoctors')}
          >
            {doctorsQuery.data?.items.map((item) => (
              <OptionButton
                key={item.id}
                title={[item.title, item.fullName].filter(Boolean).join(' ')}
                selected={doctor?.id === item.id}
                onPress={() => {
                  setDoctor(item);
                  resetResult();
                }}
              />
            ))}
          </QueryState>
        </Card>
      ) : null}

      <Card>
        <Input
          label={t('appointments.assistantDateLabel')}
          leadingIcon="calendar-outline"
          value={date}
          onChangeText={(value) => {
            setDate(value);
            resetResult();
          }}
          keyboardType="numbers-and-punctuation"
          maxLength={10}
          placeholder={t('appointments.assistantDateLabel')}
        />

        <Input
          label={t('appointments.assistantMessageLabel')}
          value={message}
          onChangeText={(value) => {
            setMessage(value);
            resetResult();
          }}
          maxLength={1000}
          multiline
          placeholder={t('appointments.assistantMessagePlaceholder')}
        />

        {formError ? <Text variant="caption" tone="error">{formError}</Text> : null}
        {mutation.isError ? (
          <Text variant="caption" tone="error">{getErrorMessage(mutation.error, t)}</Text>
        ) : null}
        <Button
          label={t('appointments.assistantSearchButton')}
          icon="search-outline"
          loading={mutation.isPending}
          onPress={handleSearch}
        />
      </Card>

      {mutation.data ? (
        <Card variant="featured">
          <Text>{mutation.data.reply}</Text>
        </Card>
      ) : null}

      {mutation.data && mutation.data.suggestedDepartments.length > 0 ? (
        <View style={{ gap: spacing.xs }}>
          <Text variant="caption" bold tone="brand">
            {t('ai.suggestedDepartments')}
          </Text>
          {mutation.data.suggestedDepartments.map((dept) => (
            <OptionButton
              key={dept.departmentId}
              title={`${dept.name} · ${dept.hospitalName}`}
              subtitle={dept.reason}
              selected={department?.id === dept.departmentId}
              onPress={() => {
                setHospital({
                  id: dept.hospitalId,
                  code: '',
                  name: dept.hospitalName,
                  city: '',
                  district: '',
                });
                setDepartment({
                  id: dept.departmentId,
                  hospitalId: dept.hospitalId,
                  slug: dept.slug,
                  name: dept.name,
                });
                setDoctor(null);
              }}
            />
          ))}
        </View>
      ) : null}

      {mutation.data && mutation.data.suggestedDoctors.length > 0 ? (
        <View style={{ gap: spacing.xs }}>
          <Text variant="caption" bold tone="brand">
            {t('ai.suggestedDoctors')}
          </Text>
          {mutation.data.suggestedDoctors.map((doc) => (
            <OptionButton
              key={doc.doctorId}
              title={[doc.title, doc.fullName].filter(Boolean).join(' ')}
              subtitle={`${doc.departmentName} · ${doc.hospitalName}`}
              selected={doctor?.id === doc.doctorId}
              onPress={() => {
                setDoctor({
                  id: doc.doctorId,
                  hospitalId: doc.hospitalId,
                  departmentId: doc.departmentId,
                  fullName: doc.fullName,
                  title: doc.title,
                  bio: null,
                  photoUrl: null,
                  profileUrl: null,
                });
              }}
            />
          ))}
        </View>
      ) : null}

      {mutation.data && mutation.data.followUpQuestions.length > 0 ? (
        <View style={{ gap: spacing.xs }}>
          <Text variant="caption" bold tone="secondary">
            {t('ai.followUpQuestions')}
          </Text>
          {mutation.data.followUpQuestions.map((question) => (
            <OptionButton
              key={question}
              title={question}
              selected={false}
              onPress={() => {
                setMessage((prev) => (prev.trim() ? `${prev.trim()} ${question}` : question));
                resetResult();
              }}
            />
          ))}
        </View>
      ) : null}

      {mutation.data?.slots.map((slot) => (
        <Card key={`${slot.doctorId}-${slot.startsAt}`} variant="interactive">
          <View style={styles.optionText}>
            <Text bold tone="brand">
              {slot.doctorName}
            </Text>
            <Text variant="caption" tone="secondary">
              {`${slot.hospitalName} · ${slot.departmentName} · ${new Date(slot.startsAt).toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' })}`}
            </Text>
          </View>
          <Button
            label={t('appointments.assistantContinue')}
            variant="outline"
            onPress={() => continueBooking(slot)}
          />
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  option: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  optionText: { flex: 1, gap: 2 },
});
