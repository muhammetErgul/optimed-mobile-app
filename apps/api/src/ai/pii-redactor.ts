const REDACTED = '[REDACTED]';
const TURKISH_MOBILE_PHONE = /(?<!\d)(?:\+?90[\s().-]*)?(?:0[\s().-]*)?5(?:[\s().-]*\d){9}(?!\d)/g;
const TURKISH_NATIONAL_ID = /(^|[^\d])(\d{11})(?!\d)/g;
const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,}/gu;
// Birth dates only (years 1900-2019); future appointment dates stay readable.
const BIRTH_DATE_DMY = /(?<!\d)(?:0?[1-9]|[12]\d|3[01])[./-](?:0?[1-9]|1[0-2])[./-](?:19\d{2}|20[01]\d)(?!\d)/g;
const BIRTH_DATE_ISO = /(?<!\d)(?:19\d{2}|20[01]\d)-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])(?!\d)/g;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function redactPii(input: string, knownIdentifiers: readonly string[]): string {
  let redacted = input.replace(
    TURKISH_NATIONAL_ID,
    (_match, prefix: string) => `${prefix}${REDACTED}`,
  );
  redacted = redacted.replace(TURKISH_MOBILE_PHONE, REDACTED);
  redacted = redacted.replace(EMAIL, REDACTED);
  redacted = redacted.replace(BIRTH_DATE_DMY, REDACTED).replace(BIRTH_DATE_ISO, REDACTED);

  const identifiers = [
    ...new Set(knownIdentifiers.map((value) => value.trim()).filter((value) => value.length > 1)),
  ].sort((left, right) => right.length - left.length);

  for (const identifier of identifiers) {
    const pattern = new RegExp(
      `(^|[^\\p{L}\\p{N}])(${escapeRegExp(identifier)})(?=$|[^\\p{L}\\p{N}])`,
      'giu',
    );
    redacted = redacted.replace(pattern, (_match, prefix: string) => `${prefix}${REDACTED}`);
  }

  return redacted;
}
