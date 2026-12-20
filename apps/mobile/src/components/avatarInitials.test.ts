import assert from 'node:assert/strict';
import test from 'node:test';
import { extractInitials } from './avatarInitials';

test('extractInitials strips parenthesized branch names and titles', () => {
  assert.equal(extractInitials('Uzm. Dr. Örnek Altı (Kapaklı)'), 'ÖA');
  assert.equal(extractInitials('Op. Dr. Ayşe Kaya (Çorlu)'), 'AK');
  assert.equal(extractInitials('Yrd. Doç. Dr. Mehmet Demir'), 'MD');
  assert.equal(extractInitials('Prof. Dr. Zeynep Ak'), 'ZA');
  assert.equal(extractInitials('Dt. Selin Koç'), 'SK');
  assert.equal(extractInitials('Psk. Can Öz'), 'CÖ');
  assert.equal(extractInitials('Dyt. Elif Arslan'), 'EA');
});

test('extractInitials uses Turkish locale uppercase', () => {
  assert.equal(extractInitials('Dr. ibrahim aydın'), 'İA');
  assert.equal(extractInitials('ilker'), 'İL');
});

test('extractInitials handles single-word and empty/symbol-only inputs', () => {
  assert.equal(extractInitials('Kardiyoloji'), 'KA');
  assert.equal(extractInitials(''), 'OP');
  assert.equal(extractInitials('   (Kapaklı)  '), 'OP');
  assert.equal(extractInitials('--- 123 ()'), 'OP');
});
