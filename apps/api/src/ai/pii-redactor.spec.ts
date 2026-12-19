import { redactPii } from './pii-redactor';

describe('redactPii', () => {
  it('removes profile names, Turkish phone numbers, and national IDs but keeps appointment context', () => {
    const message = 'Ayşe Yılmaz için 0532 123 45 67 ve 12345678901 ile randevu arıyorum.';

    const result = redactPii(message, ['Ayşe Yılmaz', 'Ayşe', 'Yılmaz']);

    expect(result).not.toContain('Ayşe');
    expect(result).not.toContain('Yılmaz');
    expect(result).not.toContain('0532 123 45 67');
    expect(result).not.toContain('12345678901');
    expect(result).toContain('randevu arıyorum');
  });

  it('redacts international and punctuated mobile phone formats', () => {
    const result = redactPii('Bana +90 (532) 123-45-67 numarasından ulaşın.', []);

    expect(result).not.toContain('+90 (532) 123-45-67');
    expect(result).toContain('numarasından ulaşın');
  });

  it('redacts e-mail addresses and birth dates but keeps future appointment dates', () => {
    const result = redactPii(
      'Mail: ayse.yilmaz@example.com, doğum 14.03.1985 (1985-03-14), randevu 17.12.2026.',
      [],
    );

    expect(result).not.toContain('example.com');
    expect(result).not.toContain('1985');
    expect(result).toContain('17.12.2026');
  });
});
