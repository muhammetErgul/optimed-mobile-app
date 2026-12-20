import type { TFunction } from 'i18next';
import { ApiRequestError, NetworkError } from '@/services/apiClient';

const KNOWN_API_CODES = [
  'otp_invalid',
  'otp_expired',
  'otp_attempts_exceeded',
  'too_many_requests',
  'validation_failed',
  'sms_unavailable',
  'account_disabled',
  'profile_not_found',
  'slot_unavailable',
  'slot_in_past',
  'appointment_not_found',
  'appointment_already_cancelled',
  'result_not_found',
  'result_document_not_found',
  'prescription_not_found',
  'relative_access_denied',
  'campaign_not_found',
  'campaign_slug_taken',
  'organization_not_found',
  'organization_code_taken',
  'org_verification_invalid',
  'org_member_already_verified',
  'csv_empty_or_invalid',
  'order_not_found',
  'order_already_paid',
  'payment_not_found',
  'payment_invalid_state',
  'payment_provider_error',
  'webhook_signature_invalid',
  'hbys_unavailable',
  'hbys_not_implemented',
  'content_post_not_found',
  'whatsapp_unavailable',
  'consent_required',
  'telehealth_unavailable',
  'telehealth_not_implemented',
] as const;
type KnownApiCode = (typeof KNOWN_API_CODES)[number];

function isKnownCode(code: string): code is KnownApiCode {
  return (KNOWN_API_CODES as readonly string[]).includes(code);
}

/** Maps any thrown error to a user-facing Turkish message. Never shows raw server/technical text. */
export function getErrorMessage(error: unknown, t: TFunction): string {
  if (error instanceof NetworkError) return t('errors.network');
  if (error instanceof ApiRequestError && isKnownCode(error.code)) return t(`errors.${error.code}`);
  return t('errors.generic');
}

export function isNetworkError(error: unknown): boolean {
  return error instanceof NetworkError;
}
