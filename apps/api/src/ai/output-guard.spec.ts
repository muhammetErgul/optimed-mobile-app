import { guardAiOutput } from './output-guard';

describe('guardAiOutput', () => {
  it.each([
    ['tr', 'Size 500 mg ilaç önerebilirim.'],
    ['tr', 'Bu bir teşhis değil ama...'],
    ['en', 'You probably have the flu.'],
    ['en', 'I can prescribe something.'],
    ['bg', 'Моят диагноз е грип.'],
    ['ro', 'Diagnosticul este gripa.'],
    ['ar', 'هذا تشخيص أولي.'],
  ] as const)('blocks medical advice in %s', (locale, output) => {
    const result = guardAiOutput(output, locale);

    expect(result.blocked).toBe(true);
    expect(result.text).not.toBe(output);
  });

  it('lets a plain appointment reply through unchanged', () => {
    const output = 'Seçtiğiniz ölçütlere göre uygun saatler aşağıda.';

    expect(guardAiOutput(output, 'tr')).toEqual({ text: output, blocked: false });
  });
});
