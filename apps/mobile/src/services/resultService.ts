import {
  metricHistoryResponseSchema,
  pacsViewerResponseSchema,
  paginatedSchema,
  resultDetailSchema,
  resultDocumentResponseSchema,
  resultSummarySchema,
  type MetricHistoryResponse,
  type PacsViewerResponse,
  type Paginated,
  type ResultDetail,
  type ResultDocumentResponse,
  type ResultSummary,
  type ResultTypeName,
} from '@optimed/shared';
import { api } from './api';

const resultsPageSchema = paginatedSchema(resultSummarySchema);

export function fetchResults(params: {
  patientId?: string | null;
  type?: ResultTypeName;
}): Promise<Paginated<ResultSummary>> {
  const search = new URLSearchParams({ page: '1', pageSize: '50' });
  if (params.patientId) search.set('patientId', params.patientId);
  if (params.type) search.set('type', params.type);
  return api.get(`/v1/results?${search.toString()}`, { schema: resultsPageSchema });
}

export function fetchResultDetail(
  resultId: string,
  patientId?: string | null,
): Promise<ResultDetail> {
  const qs = patientId ? `?${new URLSearchParams({ patientId }).toString()}` : '';
  return api.get(`/v1/results/${encodeURIComponent(resultId)}${qs}`, {
    schema: resultDetailSchema,
  });
}

export function fetchMetricHistory(
  metricCode: string,
  patientId?: string | null,
): Promise<MetricHistoryResponse> {
  const search = new URLSearchParams({ metricCode });
  if (patientId) search.set('patientId', patientId);
  return api.get(`/v1/results/history?${search.toString()}`, {
    schema: metricHistoryResponseSchema,
  });
}

export function fetchResultDocument(
  resultId: string,
  patientId?: string | null,
): Promise<ResultDocumentResponse> {
  const qs = patientId ? `?${new URLSearchParams({ patientId }).toString()}` : '';
  return api.get(`/v1/results/${encodeURIComponent(resultId)}/document${qs}`, {
    schema: resultDocumentResponseSchema,
  });
}

export function fetchPacsViewer(
  resultId: string,
  patientId?: string | null,
): Promise<PacsViewerResponse> {
  const qs = patientId ? `?${new URLSearchParams({ patientId }).toString()}` : '';
  return api.get(`/v1/results/${encodeURIComponent(resultId)}/pacs-viewer${qs}`, {
    schema: pacsViewerResponseSchema,
  });
}
