import { z } from 'zod';
import { paginationQuerySchema } from './pagination';

export const RESULT_TYPES = ['laboratory', 'radiology', 'report'] as const;
export const resultTypeSchema = z.enum(RESULT_TYPES);
export type ResultTypeName = z.infer<typeof resultTypeSchema>;

export const METRIC_FLAGS = ['low', 'normal', 'high'] as const;
export const metricFlagSchema = z.enum(METRIC_FLAGS);
export type MetricFlag = z.infer<typeof metricFlagSchema>;

export const labMetricSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  value: z.number(),
  unit: z.string(),
  refMin: z.number().nullable(),
  refMax: z.number().nullable(),
  flag: metricFlagSchema,
});
export type LabMetric = z.infer<typeof labMetricSchema>;

export const RESULT_STATUSES = ['pending', 'ready'] as const;
export const resultStatusSchema = z.enum(RESULT_STATUSES);
export type ResultStatusName = z.infer<typeof resultStatusSchema>;

export const resultSummarySchema = z.object({
  id: z.string().uuid(),
  patientId: z.string().uuid(),
  type: resultTypeSchema,
  status: resultStatusSchema.default('ready'),
  title: z.string().min(1),
  hospitalName: z.string().nullable(),
  performedAt: z.string().datetime().nullable(),
  publishedAt: z.string().datetime().nullable(),
  estimatedReadyAt: z.string().datetime().nullable().default(null),
  hasAbnormal: z.boolean(),
  hasDocument: z.boolean(),
});
export type ResultSummary = z.infer<typeof resultSummarySchema>;

export const resultDetailSchema = resultSummarySchema.extend({
  reportText: z.string().nullable(),
  metrics: z.array(labMetricSchema),
});
export type ResultDetail = z.infer<typeof resultDetailSchema>;

export const listResultsQuerySchema = paginationQuerySchema.extend({
  patientId: z.string().uuid().optional(),
  type: resultTypeSchema.optional(),
});
export type ListResultsQuery = z.infer<typeof listResultsQuerySchema>;

export const patientScopeQuerySchema = z.object({
  patientId: z.string().uuid().optional(),
});
export type PatientScopeQuery = z.infer<typeof patientScopeQuerySchema>;

export const metricHistoryQuerySchema = z.object({
  patientId: z.string().uuid().optional(),
  metricCode: z.string().min(1).max(40),
});
export type MetricHistoryQuery = z.infer<typeof metricHistoryQuerySchema>;

export const metricHistoryPointSchema = z.object({
  resultId: z.string().uuid(),
  performedAt: z.string().datetime(),
  value: z.number(),
  flag: metricFlagSchema,
});
export type MetricHistoryPoint = z.infer<typeof metricHistoryPointSchema>;

export const metricHistoryResponseSchema = z.object({
  metricCode: z.string(),
  metricName: z.string(),
  unit: z.string(),
  refMin: z.number().nullable(),
  refMax: z.number().nullable(),
  points: z.array(metricHistoryPointSchema),
});
export type MetricHistoryResponse = z.infer<typeof metricHistoryResponseSchema>;

export const resultDocumentResponseSchema = z.object({
  resultId: z.string().uuid(),
  filename: z.string().min(1),
  mimeType: z.literal('application/pdf'),
  contentBase64: z.string().min(1),
});
export type ResultDocumentResponse = z.infer<typeof resultDocumentResponseSchema>;

export const pacsViewerResponseSchema = z.object({
  resultId: z.string().uuid(),
  viewerUrl: z.string().url(),
  expiresAt: z.string().datetime(),
  studyInstanceUid: z.string().min(1),
  modality: z.string().min(1),
  isMock: z.boolean(),
});
export type PacsViewerResponse = z.infer<typeof pacsViewerResponseSchema>;
