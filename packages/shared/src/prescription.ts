import { z } from 'zod';
import { paginationQuerySchema } from './pagination';

const HH_MM_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const medicationItemSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  dosage: z.string().min(1),
  frequency: z.string().min(1),
  durationDays: z.number().int().positive(),
  instructions: z.string(),
  suggestedTimes: z.array(z.string().regex(HH_MM_PATTERN)),
});
export type MedicationItem = z.infer<typeof medicationItemSchema>;

export const prescriptionSummarySchema = z.object({
  id: z.string().uuid(),
  patientId: z.string().uuid(),
  issuedAt: z.string().datetime(),
  doctorName: z.string().nullable(),
  departmentName: z.string().nullable(),
  medicationCount: z.number().int().nonnegative(),
});
export type PrescriptionSummary = z.infer<typeof prescriptionSummarySchema>;

export const prescriptionDetailSchema = prescriptionSummarySchema.extend({
  notes: z.string().nullable(),
  medications: z.array(medicationItemSchema),
});
export type PrescriptionDetail = z.infer<typeof prescriptionDetailSchema>;

export const listPrescriptionsQuerySchema = paginationQuerySchema.extend({
  patientId: z.string().uuid().optional(),
});
export type ListPrescriptionsQuery = z.infer<typeof listPrescriptionsQuerySchema>;
