const TITLE_PATTERN = /\b(Uzm\.|Op\.|Prof\.|Doç\.|Dr\.|Yrd\.|Dt\.|Psk\.|Dyt\.)\s*/giu;

export function extractInitials(rawName: string): string {
  const withoutParens = rawName.replace(/\([^)]*\)/g, ' ');
  const withoutTitles = withoutParens.replace(TITLE_PATTERN, ' ');
  const parts = withoutTitles
    .split(/\s+/)
    .map((part) => part.replace(/[^\p{L}]/gu, ''))
    .filter(Boolean);

  if (parts.length === 0) return 'OP';
  if (parts.length === 1) {
    return (parts[0]?.slice(0, 2) ?? 'OP').toLocaleUpperCase('tr-TR');
  }
  const first = parts[0]?.[0] ?? 'O';
  const last = parts[parts.length - 1]?.[0] ?? 'P';
  return `${first}${last}`.toLocaleUpperCase('tr-TR');
}
