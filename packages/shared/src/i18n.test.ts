import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEPARTMENT_TRANSLATIONS,
  SUPPORTED_LOCALES,
  buildLocalizedWhatsappMessage,
  getLocalizedConsentDocuments,
  localizeDepartmentName,
  localizeDoctorTitle,
  localizeHospitalTitle,
  resolveLocale,
  resolveLocalizedField,
  translationsMapSchema,
} from './index';

test('resolveLocale parses Accept-Language headers and falls back to tr', () => {
  assert.equal(resolveLocale(undefined), 'tr');
  assert.equal(resolveLocale(''), 'tr');
  assert.equal(resolveLocale('en-US,en;q=0.9,tr;q=0.8'), 'en');
  assert.equal(resolveLocale('bg-BG,bg;q=0.9'), 'bg');
  assert.equal(resolveLocale('ro'), 'ro');
  assert.equal(resolveLocale('ar-SA'), 'ar');
  assert.equal(resolveLocale('fr-FR,de;q=0.8'), 'tr');
});

test('translationsMapSchema allows partial locale objects and resolveLocalizedField falls back', () => {
  const parsed = translationsMapSchema.parse({
    en: { title: 'Heart Health', body: 'Daily habits' },
  });
  assert.equal(resolveLocalizedField(parsed, 'en', 'title', 'Kalp Sağlığı'), 'Heart Health');
  assert.equal(resolveLocalizedField(parsed, 'tr', 'title', 'Kalp Sağlığı'), 'Kalp Sağlığı');
  assert.equal(resolveLocalizedField(parsed, 'bg', 'title', 'Kalp Sağlığı'), 'Kalp Sağlığı');
  assert.equal(resolveLocalizedField(null, 'en', 'title', 'Kalp Sağlığı'), 'Kalp Sağlığı');
});

test('every department slug defines non-empty translations for all 5 locales', () => {
  const slugs = Object.keys(DEPARTMENT_TRANSLATIONS);
  assert.ok(slugs.length >= 43);
  for (const slug of slugs) {
    for (const locale of SUPPORTED_LOCALES) {
      const value = DEPARTMENT_TRANSLATIONS[slug]?.[locale];
      assert.ok(typeof value === 'string' && value.trim().length > 0, `${slug}.${locale}`);
    }
  }
  assert.equal(localizeDepartmentName('kardiyoloji', 'Kardiyoloji', 'en'), 'Cardiology');
  assert.equal(
    localizeDepartmentName('bilinmeyen-bolum', 'Özel Bölüm', 'en'),
    'Özel Bölüm',
  );
});

test('doctor titles, hospital titles, WhatsApp messages and consents localize cleanly', () => {
  assert.equal(localizeDoctorTitle('Uzm. Dr.', 'en'), 'Spec. Dr.');
  assert.equal(localizeDoctorTitle('Uzm. Dr.', 'bg'), 'Спец. д-р');
  assert.equal(localizeDoctorTitle(null, 'en'), null);

  assert.equal(
    localizeHospitalTitle('cerkezkoy', 'Özel Optimed Çerkezköy Hastanesi', 'en'),
    'Optimed Çerkezköy Hospital',
  );

  const waEn = buildLocalizedWhatsappMessage('appointment', 'cerkezkoy', 'en');
  assert.match(waEn, /Optimed Çerkezköy Hospital/);
  const waBg = buildLocalizedWhatsappMessage('results', null, 'bg');
  assert.match(waBg, /Оптимед/);

  const docsEn = getLocalizedConsentDocuments('en');
  assert.equal(docsEn.length, 4);
  assert.equal(docsEn[0]?.title, 'KVKK Privacy Notice');
  assert.equal(docsEn[0]?.version, 'draft-0');
});
