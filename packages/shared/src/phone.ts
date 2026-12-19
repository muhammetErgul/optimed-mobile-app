import { z } from 'zod';

/** Accepts 05XXXXXXXXX, 5XXXXXXXXX, 905XXXXXXXXX, +905XXXXXXXXX (spaces, dashes, parentheses ignored). */
const TR_MOBILE_PATTERN = /^(?:\+?90|0)?(5\d{9})$/;
const PHONE_SEPARATORS = /[\s()-]/g;

export const PHONE_INVALID_MESSAGE = 'Geçerli bir cep telefonu numarası girin.';

/** Returns the E.164 form (+905XXXXXXXXX) or null when the input is not a valid TR mobile number. */
export function normalizePhone(input: string): string | null {
  const match = TR_MOBILE_PATTERN.exec(input.replace(PHONE_SEPARATORS, ''));
  const national = match?.[1];
  return national ? `+90${national}` : null;
}

export const phoneSchema = z.string().transform((value, ctx) => {
  const normalized = normalizePhone(value);
  if (!normalized) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: PHONE_INVALID_MESSAGE });
    return z.NEVER;
  }
  return normalized;
});
