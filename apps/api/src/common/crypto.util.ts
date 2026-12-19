import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

/** Keyed hash scoped to a purpose, so a hash made for one use can never be replayed for another. */
export function hmacHex(secret: string, purpose: string, value: string): string {
  return createHmac('sha256', `${secret}:${purpose}`).update(value).digest('hex');
}

export function safeEqualHex(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

const REFRESH_TOKEN_BYTES = 48;
export function randomToken(): string {
  return randomBytes(REFRESH_TOKEN_BYTES).toString('base64url');
}

const OTP_UPPER_BOUND = 1_000_000;
const OTP_LENGTH = 6;
export function randomOtp(): string {
  return String(randomInt(0, OTP_UPPER_BOUND)).padStart(OTP_LENGTH, '0');
}

/** +905001234567 -> +90*******4567 (for logs only). */
export function maskPhone(phone: string): string {
  return phone.length <= 4
    ? '****'
    : `${phone.slice(0, 3)}${'*'.repeat(phone.length - 7)}${phone.slice(-4)}`;
}
