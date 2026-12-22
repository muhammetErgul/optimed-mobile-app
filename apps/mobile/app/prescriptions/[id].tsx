import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { PageTopBar } from '@/components/PageTopBar';
import { QueryState } from '@/components/QueryState';
import { Card, Screen, Text } from '@/components/ui';
import { formatAppointmentDateTimeTr } from '@/features/appointments/dateSlots';
import { MedicationReminderRow } from '@/features/results/MedicationReminderRow';
import { usePrescriptionDetail } from '@/features/results/useClinicalData';

export default function PrescriptionDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; patientId?: string }>();
  const prescriptionId = typeof params.id === 'string' ? params.id : '';
  const patientId = typeof params.patientId === 'string' ? params.patientId : null;

  const detailQuery = usePrescriptionDetail(prescriptionId, patientId);
  const detail = detailQuery.data;

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar title={t('results.prescriptionDetailTitle')} onBack={() => router.back()} />

      <QueryState
        isLoading={detailQuery.isLoading}
        isError={detailQuery.isError}
        error={detailQuery.error}
        isEmpty={!detail}
        onRetry={() => void detailQuery.refetch()}
        emptyTitle={t('errors.prescription_not_found')}
      >
        {detail ? (
          <>
            <Card variant="featured">
              {detail.departmentName ? (
                <Text variant="subtitle" bold tone="brand">
                  {detail.departmentName}
                </Text>
              ) : null}
              {detail.doctorName ? <Text bold>{detail.doctorName}</Text> : null}
              <Text variant="caption" tone="secondary">
                {formatAppointmentDateTimeTr(detail.issuedAt)}
              </Text>
              {detail.notes ? <Text tone="secondary">{detail.notes}</Text> : null}
            </Card>

            {detail.medications.map((medication) => (
              <MedicationReminderRow
                key={medication.code}
                prescriptionId={detail.id}
                medication={medication}
              />
            ))}
          </>
        ) : null}
      </QueryState>
    </Screen>
  );
}
