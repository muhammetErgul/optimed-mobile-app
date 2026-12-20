import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatBirthDateMask,
  isValidPassportNumber,
  isValidTurkishNationalId,
  normalizeTrPhoneInput,
  parseBirthDateToIso,
} from './identityValidation';

test('isValidTurkishNationalId validates official checksum digits', () => {
  assert.equal(isValidTurkishNationalId('10000000146'), true);
  assert.equal(isValidTurkishNationalId('11111111111'), false);
  assert.equal(isValidTurkishNationalId('01234567890'), false);
  assert.equal(isValidTurkishNationalId('10000000145'), false);
  assert.equal(isValidTurkishNationalId('12345'), false);
});

test('isValidPassportNumber accepts 5-20 alphanumeric passport numbers', () => {
  assert.equal(isValidPassportNumber('U12345678'), true);
  assert.equal(isValidPassportNumber('ab12345'), true);
  assert.equal(isValidPassportNumber('12'), false);
  assert.equal(isValidPassportNumber('AB-123!'), false);
});

test('parseBirthDateToIso parses Turkish and ISO dates and rejects invalid ones', () => {
  assert.equal(parseBirthDateToIso('15.06.1996'), '1996-06-15');
  assert.equal(parseBirthDateToIso('1996-06-15'), '1996-06-15');
  assert.equal(parseBirthDateToIso('31.02.1996'), null);
  assert.equal(parseBirthDateToIso('15.06.2099'), null);
  assert.equal(parseBirthDateToIso('15.06'), null);
  assert.equal(formatBirthDateMask('15061996'), '15.06.1996');
});

test('normalizeTrPhoneInput formats Turkish mobile numbers to E.164', () => {
  assert.equal(normalizeTrPhoneInput('5321234567'), '+905321234567');
  assert.equal(normalizeTrPhoneInput('0532 123 45 67'), '+905321234567');
  assert.equal(normalizeTrPhoneInput('+905321234567'), '+905321234567');
});
