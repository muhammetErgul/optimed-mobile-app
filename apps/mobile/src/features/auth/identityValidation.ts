/**
 * Pure identity, birth date, and Turkish phone validation helpers
 * (no react-native imports so Node unit tests can run directly).
 */
export function isValidTurkishNationalId(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (!/^[1-9]\d{10}$/.test(digits)) return false;

  const nums = digits.split('').map((ch) => Number(ch));
  const oddSum = (nums[0] ?? 0) + (nums[2] ?? 0) + (nums[4] ?? 0) + (nums[6] ?? 0) + (nums[8] ?? 0);
  const evenSum = (nums[1] ?? 0) + (nums[3] ?? 0) + (nums[5] ?? 0) + (nums[7] ?? 0);

  const check10 = (((oddSum * 7 - evenSum) % 10) + 10) % 10;
  if (check10 !== nums[9]) return false;

  const first10Sum = nums.slice(0, 10).reduce((acc, value) => acc + value, 0);
  return first10Sum % 10 === nums[10];
}

export function isValidPassportNumber(raw: string): boolean {
  const normalized = raw.trim().toUpperCase();
  return /^[A-Z0-9]{5,20}$/.test(normalized);
}

export function parseBirthDateToIso(raw: string): string | null {
  const trimmed = raw.trim();
  let year: number;
  let month: number;
  let day: number;

  const trMatch = /^(\d{2})[./-](\d{2})[./-](\d{4})$/.exec(trimmed);
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);

  if (trMatch) {
    day = Number(trMatch[1]);
    month = Number(trMatch[2]);
    year = Number(trMatch[3]);
  } else if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else {
    return null;
  }

  const currentYear = new Date().getUTCFullYear();
  if (year < 1900 || year > currentYear || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  if (check.getTime() > Date.now()) {
    return null;
  }

  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function formatBirthDateMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  return `${digits.slice(0, 2)}.${digits.slice(2, 4)}.${digits.slice(4)}`;
}

export function normalizeTrPhoneInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('5')) return `+90${digits}`;
  if (digits.length === 11 && digits.startsWith('05')) return `+90${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith('905')) return `+${digits}`;
  return raw.trim();
}
