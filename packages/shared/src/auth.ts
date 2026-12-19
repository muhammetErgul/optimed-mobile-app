import { z } from 'zod';
import { phoneSchema } from './phone';

export const OTP_CODE_LENGTH = 6;

export const otpRequestSchema = z.object({ phone: phoneSchema });
export type OtpRequestInput = z.input<typeof otpRequestSchema>;

export const otpRequestResponseSchema = z.object({ expiresInSeconds: z.number().int().positive() });
export type OtpRequestResponse = z.infer<typeof otpRequestResponseSchema>;

export const otpVerifySchema = z.object({
  phone: phoneSchema,
  code: z
    .string()
    .regex(new RegExp(`^\\d{${OTP_CODE_LENGTH}}$`), 'Doğrulama kodu 6 haneli olmalıdır.'),
});
export type OtpVerifyInput = z.input<typeof otpVerifySchema>;

export const refreshTokenSchema = z.object({ refreshToken: z.string().min(20).max(512) });
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;

export const tokenResponseSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  tokenType: z.literal('Bearer'),
  expiresInSeconds: z.number().int().positive(),
  user: z.object({ id: z.string().uuid(), isNewUser: z.boolean() }),
});
export type TokenResponse = z.infer<typeof tokenResponseSchema>;

export const deleteAccountSchema = z
  .object({
    reason: z.string().trim().max(300).optional(),
  })
  .strict();
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;

export const deleteAccountResponseSchema = z.object({
  deletedAt: z.string().datetime(),
  retainedForLegalAudit: z.boolean(),
});
export type DeleteAccountResponse = z.infer<typeof deleteAccountResponseSchema>;
