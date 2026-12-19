// Control characters (except tab/newline), zero-width characters and bidi overrides can hide
// text from emergency detection or smuggle instructions past reviewers.
const INVISIBLE_OR_CONTROL =
  // eslint-disable-next-line no-control-regex
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g;

export function sanitizeUntrustedText(input: string): string {
  return input
    .normalize('NFC')
    .replace(INVISIBLE_OR_CONTROL, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
