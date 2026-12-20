import { z } from 'zod';
import { departmentSchema, doctorSchema, hospitalSchema } from './catalog';
import { paginationQuerySchema } from './pagination';

export const APPOINTMENT_STATUSES = [
  'pending',
  'confirmed',
  'cancelled',
  'completed',
  'no_show',
] as const;

export const appointmentStatusSchema = z.enum(APPOINTMENT_STATUSES);
export type AppointmentStatusName = z.infer<typeof appointmentStatusSchema>;

const ISO_DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export const slotsQuerySchema = z.object({
  doctorId: z.string().uuid('Geçerli bir doktor seçin.'),
  date: z
    .string()
    .regex(ISO_DATE_ONLY, 'Tarih YYYY-AA-GG biçiminde olmalıdır.')
    .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), 'Geçersiz tarih.'),
});
export type SlotsQuery = z.infer<typeof slotsQuerySchema>;

export const appointmentSlotSchema = z.object({
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  available: z.boolean(),
});
export type AppointmentSlot = z.infer<typeof appointmentSlotSchema>;

export const slotsResponseSchema = z.object({
  doctorId: z.string().uuid(),
  date: z.string().regex(ISO_DATE_ONLY),
  slots: z.array(appointmentSlotSchema),
});
export type SlotsResponse = z.infer<typeof slotsResponseSchema>;

export const createAppointmentSchema = z.object({
  hospitalId: z.string().uuid('Hastane seçimi zorunludur.'),
  departmentId: z.string().uuid('Bölüm seçimi zorunludur.'),
  doctorId: z.string().uuid('Doktor seçimi zorunludur.'),
  startsAt: z.string().datetime('Geçerli bir randevu saati seçin.'),
  idempotencyKey: z.string().min(8).max(128).optional(),
});
export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;

export const updateAppointmentSchema = z.object({
  startsAt: z.string().datetime('Geçerli bir randevu saati seçin.'),
});
export type UpdateAppointmentInput = z.infer<typeof updateAppointmentSchema>;

export const listAppointmentsQuerySchema = paginationQuerySchema.extend({
  status: appointmentStatusSchema.optional(),
  patientId: z.string().uuid().optional(),
});
export type ListAppointmentsQuery = z.infer<typeof listAppointmentsQuerySchema>;

export const appointmentSchema = z.object({
  id: z.string().uuid(),
  patientId: z.string().uuid(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime().nullable(),
  status: appointmentStatusSchema,
  cancelledAt: z.string().datetime().nullable(),
  hospital: hospitalSchema.pick({ id: true, code: true, name: true }),
  department: departmentSchema.pick({ id: true, slug: true, name: true }),
  doctor: doctorSchema.pick({ id: true, fullName: true, title: true, photoUrl: true }).nullable(),
});
export type AppointmentItem = z.infer<typeof appointmentSchema>;
