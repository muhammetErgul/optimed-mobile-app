import { randomInt } from 'node:crypto';
import { hmacHex } from '../common/crypto.util';

const HEADER_CANDIDATES = new Set([
  'employee_ref',
  'employeeref',
  'employee_id',
  'sicil',
  'sicil_no',
  'sicilno',
  'referans',
  'email',
]);

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const EMP_REF_PURPOSE = 'org-employee-ref';
const VERIFY_CODE_PURPOSE = 'org-verify-code';

/**
 * Extracts unique, trimmed employee reference tokens from the first column of a CSV document.
 * Supports `,` or `;` delimiters, quoted cells, UTF-8 BOM, `#` comments, and optional header row.
 */
export function parseEmployeeRefCsv(csvText: string): string[] {
  const cleaned = csvText.replace(/^\uFEFF/, '');
  const lines = cleaned.split(/\r?\n/);
  const refs: string[] = [];
  const seenNormalized = new Set<string>();
  let firstDataLineSeen = false;

  for (const rawLine of lines) {
    const trimmedLine = rawLine.trim();
    if (!trimmedLine || trimmedLine.startsWith('#')) continue;

    const firstCell = (trimmedLine.split(/[;,]/)[0] ?? '')
      .trim()
      .replace(/^"(.*)"$/, '$1')
      .replace(/^'(.*)'$/, '$1')
      .trim();
    if (!firstCell) continue;

    const lower = firstCell.toLowerCase();
    if (!firstDataLineSeen) {
      firstDataLineSeen = true;
      if (HEADER_CANDIDATES.has(lower)) continue;
    }

    if (seenNormalized.has(lower)) continue;
    seenNormalized.add(lower);
    refs.push(firstCell);
  }

  return refs;
}

export function generateOneTimeVerificationCode(): string {
  let chars = '';
  for (let i = 0; i < 8; i += 1) {
    chars += CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)] ?? 'A';
  }
  return `${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

export function normalizeVerificationCode(code: string): string {
  return code.trim().toUpperCase().replace(/[\s-]/g, '');
}

export function hashEmployeeRef(
  secret: string,
  organizationId: string,
  employeeRef: string,
): string {
  const normalized = employeeRef.trim().toLowerCase();
  return hmacHex(secret, EMP_REF_PURPOSE, `${organizationId}:${normalized}`);
}

export function hashVerificationCode(
  secret: string,
  organizationId: string,
  rawCode: string,
): string {
  const normalized = normalizeVerificationCode(rawCode);
  return hmacHex(secret, VERIFY_CODE_PURPOSE, `${organizationId}:${normalized}`);
}
