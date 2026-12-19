import {
  deleteAccountSchema,
  otpRequestSchema,
  otpVerifySchema,
  refreshTokenSchema,
  type DeleteAccountInput,
  type OtpRequestInput,
  type OtpVerifyInput,
  type RefreshTokenInput,
} from '@optimed/shared';

// Request bodies are validated by the global ZodValidationPipe via the static `schema`.
// After validation `phone` is normalized to E.164.
export class OtpRequestDto implements OtpRequestInput {
  static readonly schema = otpRequestSchema;
  phone!: string;
}

export class OtpVerifyDto implements OtpVerifyInput {
  static readonly schema = otpVerifySchema;
  phone!: string;
  code!: string;
}

export class RefreshTokenDto implements RefreshTokenInput {
  static readonly schema = refreshTokenSchema;
  refreshToken!: string;
}

export class DeleteAccountDto implements DeleteAccountInput {
  static readonly schema = deleteAccountSchema;
  reason?: string;
}
