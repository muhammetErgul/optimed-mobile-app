import { sanitizeUntrustedText } from './input-sanitizer';

describe('sanitizeUntrustedText', () => {
  it('removes zero-width, bidi and control characters', () => {
    expect(sanitizeUntrustedText('a\u200Bb\u202Ec\u0000d')).toBe('abcd');
  });

  it('collapses repeated whitespace and trims', () => {
    expect(sanitizeUntrustedText('  merhaba   \t dünya \n\n\n\n son ')).toBe('merhaba dünya \n\n son');
  });
});
