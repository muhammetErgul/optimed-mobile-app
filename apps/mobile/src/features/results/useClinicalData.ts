import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Linking } from 'react-native';
import { fetchAccessiblePatients } from '@/services/patientService';
import { openPdfDocument } from '@/services/pdfOpener';
import { fetchPrescriptionDetail, fetchPrescriptions } from '@/services/prescriptionService';
import { isMedicationReminderEnabled, setMedicationReminder } from '@/services/reminderService';
import {
  fetchMetricHistory,
  fetchPacsViewer,
  fetchResultDetail,
  fetchResultDocument,
  fetchResults,
} from '@/services/resultService';

export const CLINICAL_KEYS = {
  accessible: ['patients', 'accessible'] as const,
  results: (patientId: string | null) => ['results', 'list', patientId ?? 'self'] as const,
  resultDetail: (id: string, patientId: string | null) =>
    ['results', 'detail', id, patientId ?? 'self'] as const,
  history: (metricCode: string, patientId: string | null) =>
    ['results', 'history', metricCode, patientId ?? 'self'] as const,
  prescriptions: (patientId: string | null) =>
    ['prescriptions', 'list', patientId ?? 'self'] as const,
  prescriptionDetail: (id: string, patientId: string | null) =>
    ['prescriptions', 'detail', id, patientId ?? 'self'] as const,
  reminder: (reminderKey: string) => ['prescriptions', 'reminder', reminderKey] as const,
};

export function useAccessiblePatients() {
  return useQuery({
    queryKey: CLINICAL_KEYS.accessible,
    queryFn: fetchAccessiblePatients,
  });
}

export function useResultsList(patientId: string | null) {
  return useQuery({
    queryKey: CLINICAL_KEYS.results(patientId),
    queryFn: () => fetchResults({ patientId }),
  });
}

export function useResultDetail(resultId: string, patientId: string | null) {
  return useQuery({
    queryKey: CLINICAL_KEYS.resultDetail(resultId, patientId),
    queryFn: () => fetchResultDetail(resultId, patientId),
    enabled: Boolean(resultId),
  });
}

export function useMetricHistory(metricCode: string | null, patientId: string | null) {
  return useQuery({
    queryKey: CLINICAL_KEYS.history(metricCode ?? '', patientId),
    queryFn: () => fetchMetricHistory(metricCode!, patientId),
    enabled: Boolean(metricCode),
  });
}

export function useOpenResultPdf() {
  return useMutation({
    mutationFn: async (params: { resultId: string; patientId: string | null }) => {
      const doc = await fetchResultDocument(params.resultId, params.patientId);
      return openPdfDocument(doc);
    },
  });
}

export function useOpenPacsViewer() {
  return useMutation({
    mutationFn: async (params: { resultId: string; patientId: string | null }) => {
      const link = await fetchPacsViewer(params.resultId, params.patientId);
      await Linking.openURL(link.viewerUrl);
      return link;
    },
  });
}

export function usePrescriptionsList(patientId: string | null) {
  return useQuery({
    queryKey: CLINICAL_KEYS.prescriptions(patientId),
    queryFn: () => fetchPrescriptions(patientId),
  });
}

export function usePrescriptionDetail(prescriptionId: string, patientId: string | null) {
  return useQuery({
    queryKey: CLINICAL_KEYS.prescriptionDetail(prescriptionId, patientId),
    queryFn: () => fetchPrescriptionDetail(prescriptionId, patientId),
    enabled: Boolean(prescriptionId),
  });
}

export function useMedicationReminder(reminderKey: string, times: readonly string[]) {
  const queryClient = useQueryClient();
  const statusQuery = useQuery({
    queryKey: CLINICAL_KEYS.reminder(reminderKey),
    queryFn: () => isMedicationReminderEnabled(reminderKey),
  });

  const toggleMutation = useMutation({
    mutationFn: (enable: boolean) => setMedicationReminder({ reminderKey, times, enable }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CLINICAL_KEYS.reminder(reminderKey) });
    },
  });

  return {
    enabled: statusQuery.data ?? false,
    toggle: (enable: boolean) => toggleMutation.mutate(enable),
    isPending: toggleMutation.isPending,
    lastResult: toggleMutation.data,
  };
}
