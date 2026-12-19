import { z } from 'zod';

export const GENDERS = ['female', 'male', 'other', 'unspecified'] as const;

const NAME_MAX_LENGTH = 80;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isCalendarDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export const upsertPatientProfileSchema = z.object({
  firstName: z.string().trim().min(1, 'Ad zorunludur.').max(NAME_MAX_LENGTH),
  lastName: z.string().trim().min(1, 'Soyad zorunludur.').max(NAME_MAX_LENGTH),
  birthDate: z
    .string()
    .regex(ISO_DATE_PATTERN, 'Doğum tarihi YYYY-AA-GG biçiminde olmalıdır.')
    .refine((value) => !Number.isNaN(Date.parse(value)), 'Geçersiz tarih.')
    .optional(),
  gender: z.enum(GENDERS).default('unspecified'),
  email: z.string().email('Geçerli bir e-posta girin.').max(254).optional(),
});
export type UpsertPatientProfileInput = z.input<typeof upsertPatientProfileSchema>;

export const patientProfileSchema = z.object({
  id: z.string().uuid(),
  firstName: z.string(),
  lastName: z.string(),
  birthDate: z.string().nullable(),
  gender: z.enum(GENDERS),
  email: z.string().nullable(),
});
export type PatientProfile = z.infer<typeof patientProfileSchema>;

export const RELATION_SCOPES = ['appointments', 'results', 'prescriptions'] as const;
export const relationScopeSchema = z.enum(RELATION_SCOPES);
export type RelationScopeName = z.infer<typeof relationScopeSchema>;

export const RELATION_TYPES = [
  'parent',
  'child',
  'spouse',
  'sibling',
  'guardian',
  'other',
] as const;

export const RELATIVE_INVITATION_TYPES = ['parent', 'child', 'spouse', 'sibling', 'other'] as const;
export const relativeInvitationTypeSchema = z.enum(RELATIVE_INVITATION_TYPES);

export const createRelativeInvitationSchema = z.object({
  relationType: relativeInvitationTypeSchema,
  scopes: z.array(relationScopeSchema).min(1).max(RELATION_SCOPES.length),
  expiresInDays: z.union([z.literal(30), z.literal(90), z.literal(365)]),
});
export type CreateRelativeInvitationInput = z.infer<typeof createRelativeInvitationSchema>;

export const claimRelativeInvitationSchema = z.object({
  code: z.string().trim().min(32).max(128),
});
export type ClaimRelativeInvitationInput = z.infer<typeof claimRelativeInvitationSchema>;

export const createDependentPatientSchema = upsertPatientProfileSchema.extend({
  birthDate: z
    .string()
    .regex(ISO_DATE_PATTERN, 'Doğum tarihi YYYY-AA-GG biçiminde olmalıdır.')
    .refine(isCalendarDate, 'Geçersiz tarih.'),
  scopes: z.array(relationScopeSchema).min(1).max(RELATION_SCOPES.length),
});
export type CreateDependentPatientInput = z.input<typeof createDependentPatientSchema>;

export const claimRelativeInvitationResponseSchema = z.object({
  status: z.literal('pending'),
});
export type ClaimRelativeInvitationResponse = z.infer<
  typeof claimRelativeInvitationResponseSchema
>;

export const relationActionResponseSchema = z.object({
  status: z.enum(['pending', 'active', 'revoked']),
});
export type RelationActionResponse = z.infer<typeof relationActionResponseSchema>;

export const patientRelativeSchema = z.object({
  id: z.string().uuid(),
  relationType: z.enum(RELATION_TYPES),
  scopes: z.array(relationScopeSchema),
  status: z.enum(['pending', 'active', 'revoked', 'expired']),
  expiresAt: z.string().datetime().nullable(),
  relativeName: z.string().nullable(),
});
export type PatientRelative = z.infer<typeof patientRelativeSchema>;

export const patientRelativesResponseSchema = z.object({
  items: z.array(patientRelativeSchema),
});
export type PatientRelativesResponse = z.infer<typeof patientRelativesResponseSchema>;

export const relativeInvitationResponseSchema = z.object({
  relationId: z.string().uuid(),
  code: z.string().min(32),
  codeExpiresAt: z.string().datetime(),
  accessExpiresAt: z.string().datetime(),
});
export type RelativeInvitationResponse = z.infer<typeof relativeInvitationResponseSchema>;

export const accessibleRelativePatientSchema = z.object({
  patientId: z.string().uuid(),
  fullName: z.string(),
  relationType: z.enum(RELATION_TYPES),
  scopes: z.array(relationScopeSchema),
});
export type AccessibleRelativePatient = z.infer<typeof accessibleRelativePatientSchema>;

export const accessiblePatientsResponseSchema = z.object({
  self: patientProfileSchema.nullable(),
  relatives: z.array(accessibleRelativePatientSchema),
});
export type AccessiblePatientsResponse = z.infer<typeof accessiblePatientsResponseSchema>;
