import { z } from 'zod';
import { paginationQuerySchema } from './pagination';

export const hospitalSchema = z.object({
  id: z.string().uuid(),
  code: z.string().min(1),
  name: z.string().min(1),
  city: z.string().nullable(),
  district: z.string().nullable(),
});
export type HospitalItem = z.infer<typeof hospitalSchema>;

export const departmentSchema = z.object({
  id: z.string().uuid(),
  hospitalId: z.string().uuid(),
  slug: z.string().min(1),
  name: z.string().min(1),
});
export type DepartmentItem = z.infer<typeof departmentSchema>;

export const doctorSchema = z.object({
  id: z.string().uuid(),
  hospitalId: z.string().uuid(),
  departmentId: z.string().uuid(),
  fullName: z.string().min(1),
  title: z.string().nullable(),
  bio: z.string().nullable(),
  photoUrl: z.string().nullable().default(null),
  profileUrl: z.string().nullable().default(null),
});
export type DoctorItem = z.infer<typeof doctorSchema>;

export const departmentsQuerySchema = paginationQuerySchema.extend({
  hospitalId: z.string().uuid('Geçerli bir hastane seçin.'),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});
export type DepartmentsQuery = z.infer<typeof departmentsQuerySchema>;

export const doctorsQuerySchema = paginationQuerySchema.extend({
  hospitalId: z.string().uuid('Geçerli bir hastane seçin.').optional(),
  departmentId: z.string().uuid('Geçerli bir bölüm seçin.').optional(),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});
export type DoctorsQuery = z.infer<typeof doctorsQuerySchema>;
