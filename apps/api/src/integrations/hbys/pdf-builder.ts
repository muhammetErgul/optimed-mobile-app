const TR_ASCII_MAP: Record<string, string> = {
  ç: 'c',
  Ç: 'C',
  ğ: 'g',
  Ğ: 'G',
  ı: 'i',
  İ: 'I',
  ö: 'o',
  Ö: 'O',
  ş: 's',
  Ş: 'S',
  ü: 'u',
  Ü: 'U',
  '•': '-',
};

function toPdfSafeAscii(input: string): string {
  return input
    .replace(/[çÇğĞıİöÖşŞüÜ•]/g, (ch) => TR_ASCII_MAP[ch] ?? ch)
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/([()\\])/g, '\\$1');
}

/**
 * Generates a spec-compliant single-page PDF 1.4 document with exact byte offsets
 * using built-in Type1 Helvetica (zero external dependencies).
 */
export function buildSimplePdfDocument(title: string, lines: readonly string[]): Buffer {
  const safeTitle = toPdfSafeAscii(title);
  const contentCommands: string[] = [
    'BT',
    '/F2 15 Tf',
    '48 785 Td',
    '(OPTIMED SAGLIK GRUBU - E-SONUC BELGESI) Tj',
    '/F2 12 Tf',
    '0 -24 Td',
    `(${safeTitle}) Tj`,
    '/F1 10 Tf',
    '0 -12 Td',
    '(--------------------------------------------------------------------------------) Tj',
  ];

  for (const line of lines.slice(0, 38)) {
    contentCommands.push('0 -16 Td');
    contentCommands.push(`(${toPdfSafeAscii(line)}) Tj`);
  }

  contentCommands.push('0 -24 Td');
  contentCommands.push(
    '(Not: Bu belge gelistirme ortami ornek ciktisidir, tibbi tani/tedavi belgesi degildir.) Tj',
  );
  contentCommands.push('ET');

  const streamBody = contentCommands.join('\n');
  const streamByteLength = Buffer.byteLength(streamBody, 'ascii');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamByteLength} >>\nstream\n${streamBody}\nendstream\nendobj\n`,
  ];

  const header = '%PDF-1.4\n';
  const offsets: number[] = [];
  let cursor = Buffer.byteLength(header, 'ascii');
  for (const obj of objects) {
    offsets.push(cursor);
    cursor += Buffer.byteLength(obj, 'ascii');
  }

  const xrefStart = cursor;
  const xrefRows = ['0000000000 65535 f '];
  for (const offset of offsets) {
    xrefRows.push(`${String(offset).padStart(10, '0')} 00000 n `);
  }
  const xref = `xref\n0 ${objects.length + 1}\n${xrefRows.join('\n')}\n`;
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return Buffer.from(header + objects.join('') + xref + trailer, 'ascii');
}
