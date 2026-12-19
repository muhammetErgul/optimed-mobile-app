import {
  paginatedSchema,
  prescriptionDetailSchema,
  prescriptionSummarySchema,
  type Paginated,
  type PrescriptionDetail,
  type PrescriptionSummary,
} from '@optimed/shared';
import { api } from './api';

const prescriptionsPageSchema = paginatedSchema(prescriptionSummarySchema);

export function fetchPrescriptions(
  patientId?: string | null,
): Promise<Paginated<PrescriptionSummary>> {
  const search = new URLSearchParams({ page: '1', pageSize: '50' });
  if (patientId) search.set('patientId', patientId);
  return api.get(`/v1/prescriptions?${search.toString()}`, { schema: prescriptionsPageSchema });
}

export function fetchPrescriptionDetail(
  prescriptionId: string,
  patientId?: string | null,
): Promise<PrescriptionDetail> {
  const qs = patientId ? `?${new URLSearchParams({ patientId }).toString()}` : '';
  return api.get(`/v1/prescriptions/${encodeURIComponent(prescriptionId)}${qs}`, {
    schema: prescriptionDetailSchema,
  });
}
