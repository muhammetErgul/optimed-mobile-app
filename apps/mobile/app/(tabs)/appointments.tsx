import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { PageTopBar } from '@/components/PageTopBar';
import { QueryState } from '@/components/QueryState';
import { Button, Screen, Text } from '@/components/ui';
import { AppointmentCard } from '@/features/appointments/AppointmentCard';
import { useCancelAppointment, useMyAppointments } from '@/features/appointments/useAppointments';
import { PatientContextBar } from '@/features/results/PatientContextBar';
import { useAccessiblePatients } from '@/features/results/useClinicalData';
import { getErrorMessage } from '@/lib/errorMessages';
import { usePatientContextStore } from '@/store/patientContextStore';
import { MIN_TOUCH_TARGET, radius, useTheme } from '@/theme';

type AppointmentSegment = 'upcoming' | 'past';

export default function AppointmentsScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const [segment, setSegment] = useState<AppointmentSegment>('upcoming');
  const accessible = useAccessiblePatients();
  const selectedPatientId = usePatientContextStore((state) => state.selectedPatientId);
  const selectPatient = usePatientContextStore((state) => state.selectPatient);
  const isRelativeContext = selectedPatientId !== null;
  const appointments = useMyAppointments(selectedPatientId);
  const cancelMutation = useCancelAppointment();

  useEffect(() => {
    if (
      accessible.data &&
      selectedPatientId &&
      !accessible.data.relatives.some(
        (relative) =>
          relative.patientId === selectedPatientId && relative.scopes.includes('appointments'),
      )
    ) {
      selectPatient(null);
    }
  }, [accessible.data, selectedPatientId, selectPatient]);

  const { upcomingItems, pastItems } = useMemo(() => {
    const all = appointments.data?.items ?? [];
    const now = Date.now();
    const upcoming = all.filter(
      (item) =>
        (item.status === 'confirmed' || item.status === 'pending') &&
        new Date(item.startsAt).getTime() >= now,
    );
    const past = all.filter(
      (item) =>
        item.status === 'cancelled' ||
        item.status === 'completed' ||
        item.status === 'no_show' ||
        new Date(item.startsAt).getTime() < now,
    );
    return { upcomingItems: upcoming, pastItems: past };
  }, [appointments.data?.items]);

  const activeItems = segment === 'upcoming' ? upcomingItems : pastItems;

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar
        title={t('features.appointmentsTitle')}
        actionIcon={isRelativeContext ? undefined : 'calendar-outline'}
        actionLabel={isRelativeContext ? undefined : t('appointments.newButton')}
        onAction={isRelativeContext ? undefined : () => router.push('/appointments/new')}
      />

      <PatientContextBar accessible={accessible.data} requiredScope="appointments" />
      {isRelativeContext ? (
        <Text variant="caption" tone="secondary">
          {t('relatives.readOnlyAppointments')}
        </Text>
      ) : null}

      <View
        accessibilityRole="tablist"
        style={[
          styles.segmentTrack,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        {(['upcoming', 'past'] as const).map((key) => {
          const active = segment === key;
          const label =
            key === 'upcoming' ? t('appointments.tabUpcoming') : t('appointments.tabPast');
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: active }}
              onPress={() => setSegment(key)}
              style={[
                styles.segmentPill,
                { backgroundColor: active ? colors.primary : 'transparent' },
              ]}
            >
              <Text bold style={{ color: active ? colors.textOnPrimary : colors.textSecondary }}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {cancelMutation.isError ? (
        <Text tone="error" accessibilityLiveRegion="polite">
          {getErrorMessage(cancelMutation.error, t)}
        </Text>
      ) : null}

      <QueryState
        isLoading={appointments.isLoading}
        isError={appointments.isError}
        error={appointments.error}
        isEmpty={activeItems.length === 0}
        onRetry={() => void appointments.refetch()}
        emptyTitle={t('features.appointmentsEmptyTitle')}
        emptyDescription={t('features.appointmentsEmptyText')}
      >
        {activeItems.map((item) => (
          <AppointmentCard
            key={item.id}
            appointment={item}
            onCancel={(id) => cancelMutation.mutate(id)}
            onTriage={
              segment === 'upcoming' && !isRelativeContext
                ? (appt) =>
                    router.push({
                      pathname: '/appointments/triage',
                      params: {
                        appointmentId: appt.id,
                        departmentName: appt.department.name,
                      },
                    })
                : undefined
            }
            onTelehealth={
              segment === 'upcoming' && !isRelativeContext
                ? (appt) =>
                    router.push({
                      pathname: '/appointments/telehealth',
                      params: {
                        appointmentId: appt.id,
                        departmentName: appt.department.name,
                      },
                    })
                : undefined
            }
            cancelling={cancelMutation.isPending && cancelMutation.variables === item.id}
            readOnly={isRelativeContext}
          />
        ))}
      </QueryState>

      {isRelativeContext ? null : (
        <>
          <Button
            label={t('appointments.newButton')}
            icon="add-circle-outline"
            onPress={() => router.push('/appointments/new')}
          />
          <Button
            label={t('appointments.assistantButton')}
            icon="chatbubble-ellipses-outline"
            variant="outline"
            onPress={() => router.push('/appointments/assistant')}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  segmentTrack: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  segmentPill: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
