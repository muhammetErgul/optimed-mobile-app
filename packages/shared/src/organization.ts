import { z } from 'zod';
import { campaignItemSchema } from './campaign';
import { paginationQuerySchema } from './pagination';

export const organizationItemSchema = z.object({
  id: z.string().uuid(),
  code: z.string().min(1),
  name: z.string().min(1),
  isActive: z.boolean(),
});
export type OrganizationItem = z.infer<typeof organizationItemSchema>;

export const createOrganizationSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .transform((val) => val.toUpperCase())
    .refine((val) => /^[A-Z0-9-]+$/.test(val), {
      message: 'Kurum kodu yalnızca harf, rakam ve tire içerebilir.',
    }),
  name: z.string().trim().min(2).max(160),
  isActive: z.boolean().default(true),
  defaultDiscountPercent: z.number().positive().max(100).optional(),
});
export type CreateOrganizationInput = z.input<typeof createOrganizationSchema>;

export const importOrganizationCsvSchema = z.object({
  /** Raw CSV content containing one `employee_ref` per line (optional header row `employee_ref`). */
  csvText: z.string().min(1, 'CSV içeriği boş olamaz.').max(500_000),
});
export type ImportOrganizationCsvInput = z.infer<typeof importOrganizationCsvSchema>;

export const issuedEmployeeCodeSchema = z.object({
  employeeRef: z.string(),
  verificationCode: z.string(),
});
export type IssuedEmployeeCode = z.infer<typeof issuedEmployeeCodeSchema>;

export const importOrganizationCsvResponseSchema = z.object({
  organizationId: z.string().uuid(),
  importedCount: z.number().int().nonnegative(),
  skippedVerifiedCount: z.number().int().nonnegative(),
  issuedCodes: z.array(issuedEmployeeCodeSchema),
});
export type ImportOrganizationCsvResponse = z.infer<typeof importOrganizationCsvResponseSchema>;

export const verifyOrganizationMemberSchema = z.object({
  organizationCode: z
    .string()
    .trim()
    .min(2, 'Kurum kodu zorunludur.')
    .max(40)
    .transform((val) => val.toUpperCase()),
  employeeRef: z
    .string()
    .trim()
    .min(2, 'Sicil veya çalışan referans numarası zorunludur.')
    .max(120),
  verificationCode: z
    .string()
    .trim()
    .min(4, 'Doğrulama kodu zorunludur.')
    .max(32)
    .transform((val) => val.toUpperCase().replace(/[\s-]/g, '')),
});
export type VerifyOrganizationMemberInput = z.input<typeof verifyOrganizationMemberSchema>;

export const verifiedOrganizationMembershipSchema = z.object({
  membershipId: z.string().uuid(),
  verifiedAt: z.string().datetime(),
  organization: organizationItemSchema.pick({ id: true, code: true, name: true }),
  campaigns: z.array(campaignItemSchema),
});
export type VerifiedOrganizationMembership = z.infer<typeof verifiedOrganizationMembershipSchema>;

export const organizationReportQuerySchema = z.object({
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});
export type OrganizationReportQuery = z.infer<typeof organizationReportQuerySchema>;

/**
 * KVKK data-minimized aggregate report: contains ONLY group totals and campaign totals,
 * NEVER individual employee identifiers, names, phones, or clinical diagnoses/departments.
 */
export const organizationAggregateReportSchema = z.object({
  organization: organizationItemSchema.pick({ id: true, code: true, name: true }),
  period: z.object({
    from: z.string().datetime().nullable(),
    to: z.string().datetime().nullable(),
  }),
  members: z.object({
    totalImported: z.number().int().nonnegative(),
    verifiedCount: z.number().int().nonnegative(),
    pendingCount: z.number().int().nonnegative(),
    revokedCount: z.number().int().nonnegative(),
  }),
  usage: z.object({
    currency: z.literal('TRY'),
    paidOrdersCount: z.number().int().nonnegative(),
    uniqueBeneficiariesCount: z.number().int().nonnegative(),
    grossSubtotal: z.number().nonnegative(),
    totalDiscountAmount: z.number().nonnegative(),
    netPaidTotal: z.number().nonnegative(),
  }),
  byCampaign: z.array(
    z.object({
      campaignId: z.string().uuid(),
      campaignTitle: z.string(),
      appliedCount: z.number().int().nonnegative(),
      totalDiscountAmount: z.number().nonnegative(),
    }),
  ),
});
export type OrganizationAggregateReport = z.infer<typeof organizationAggregateReportSchema>;

export const listAdminOrganizationsQuerySchema = paginationQuerySchema;
export type ListAdminOrganizationsQuery = z.infer<typeof listAdminOrganizationsQuerySchema>;
