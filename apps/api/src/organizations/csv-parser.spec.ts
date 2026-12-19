import {
  generateOneTimeVerificationCode,
  hashEmployeeRef,
  hashVerificationCode,
  parseEmployeeRefCsv,
} from './csv-parser';

describe('Organization CSV parser & keyed hashing', () => {
  it('parses headers, BOM, quotes, comments, semicolons and deduplicates case-insensitively', () => {
    const csv =
      '\uFEFFemployee_ref;department\n# comment\n"SICIL-101";IT\nsicil-101;IT\nSICIL-102,HR\n\n';
    expect(parseEmployeeRefCsv(csv)).toEqual(['SICIL-101', 'SICIL-102']);
  });

  it('keeps first line when it is not a header name', () => {
    expect(parseEmployeeRefCsv('EMP-001\nEMP-002')).toEqual(['EMP-001', 'EMP-002']);
  });

  it('generates formatted XXXX-XXXX verification codes and hashes consistently with or without dash', () => {
    const code = generateOneTimeVerificationCode();
    expect(code).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    const h1 = hashVerificationCode('s'.repeat(32), 'org-1', code);
    const h2 = hashVerificationCode('s'.repeat(32), 'org-1', code.replace('-', '').toLowerCase());
    expect(h1).toBe(h2);

    const e1 = hashEmployeeRef('s'.repeat(32), 'org-1', ' SICIL-10 ');
    const e2 = hashEmployeeRef('s'.repeat(32), 'org-1', 'sicil-10');
    expect(e1).toBe(e2);
  });
});
