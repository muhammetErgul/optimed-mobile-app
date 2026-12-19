import { z } from 'zod';

export const WHATSAPP_UNITS = [
  'appointment',
  'results',
  'checkup',
  'corporate',
  'international',
  'patient_rights',
] as const;
export const whatsappUnitSchema = z.enum(WHATSAPP_UNITS);
export type WhatsappUnitName = z.infer<typeof whatsappUnitSchema>;

const DIGITS_ONLY_REGEX = /^\d{10,15}$/;

/**
 * Normalizes a phone string into `wa.me`-compatible international digits (no `+`, spaces, or dashes).
 * Throws if the sanitized number is outside the ITU E.164 digit range (10..15 digits).
 */
export function sanitizeWhatsappPhoneDigits(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  const normalized =
    digits.length === 11 && digits.startsWith('0') ? `90${digits.slice(1)}` : digits;
  if (!DIGITS_ONLY_REGEX.test(normalized)) {
    throw new Error('Invalid WhatsApp contact number format');
  }
  return normalized;
}

/**
 * Builds an official `https://wa.me/<number>?text=...` deep link with URL-encoded prefilled text.
 * Never embeds personal health data or patient identifiers.
 */
export function buildWaMeUrl(rawPhone: string, prefilledMessage?: string): string {
  const digits = sanitizeWhatsappPhoneDigits(rawPhone);
  const base = `https://wa.me/${digits}`;
  const trimmed = prefilledMessage?.trim();
  if (!trimmed) return base;
  return `${base}?text=${encodeURIComponent(trimmed)}`;
}

export const whatsappDirectoryQuerySchema = z.object({
  hospitalCode: z.string().trim().min(1).max(40).optional(),
});
export type WhatsappDirectoryQuery = z.infer<typeof whatsappDirectoryQuerySchema>;

export const whatsappUnitLinkSchema = z.object({
  unit: whatsappUnitSchema,
  phoneDigits: z.string().regex(DIGITS_ONLY_REGEX),
  defaultMessage: z.string().min(1).max(500),
  waMeUrl: z.string().url(),
});
export type WhatsappUnitLink = z.infer<typeof whatsappUnitLinkSchema>;

export const whatsappDirectoryResponseSchema = z.object({
  hospitalCode: z.string().nullable(),
  units: z.array(whatsappUnitLinkSchema),
});
export type WhatsappDirectoryResponse = z.infer<typeof whatsappDirectoryResponseSchema>;
