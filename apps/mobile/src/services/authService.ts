import {
  deleteAccountResponseSchema,
  otpRequestResponseSchema,
  tokenResponseSchema,
  type DeleteAccountInput,
  type DeleteAccountResponse,
  type OtpRequestResponse,
  type TokenResponse,
} from '@optimed/shared';
import { api } from './api';

export function requestOtp(phone: string): Promise<OtpRequestResponse> {
  return api.post('/v1/auth/otp/request', {
    auth: false,
    body: { phone },
    schema: otpRequestResponseSchema,
  });
}

export function verifyOtp(phone: string, code: string): Promise<TokenResponse> {
  return api.post('/v1/auth/otp/verify', {
    auth: false,
    body: { phone, code },
    schema: tokenResponseSchema,
  });
}

export async function logoutRemote(refreshToken: string): Promise<void> {
  await api.post('/v1/auth/logout', { auth: false, body: { refreshToken } });
}

export function deleteAccountRemote(input: DeleteAccountInput = {}): Promise<DeleteAccountResponse> {
  return api.delete('/v1/auth/account', {
    body: input,
    schema: deleteAccountResponseSchema,
  });
}
