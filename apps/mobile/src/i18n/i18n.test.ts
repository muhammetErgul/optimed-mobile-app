import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { DEFAULT_LANGUAGE, i18n, I18N_RESOURCES, isRtlLanguage, SUPPORTED_LANGUAGES } from './core';
import { ar } from './locales/ar';
import { bg } from './locales/bg';
import { en } from './locales/en';
import { ro } from './locales/ro';
import { tr } from './locales/tr';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, next));
    } else {
      keys.push(next);
    }
  }
  return keys.sort();
}

test('all 5 supported locales (tr, en, ar, bg, ro) define 100% of translation keys', () => {
  assert.deepEqual([...SUPPORTED_LANGUAGES], ['tr', 'en', 'ar', 'bg', 'ro']);

  const trKeys = collectKeys(tr as unknown as Record<string, unknown>);
  assert.ok(trKeys.length > 150);

  for (const [code, dict] of Object.entries({ en, ar, bg, ro })) {
    const localeKeys = collectKeys(dict as unknown as Record<string, unknown>);
    assert.deepEqual(localeKeys, trKeys, `Key mismatch in locale ${code}`);
  }
});

test('switching i18n language translates screen content and marks Arabic as RTL', async () => {
  if (!i18n.isInitialized) {
    await i18n.init({
      resources: I18N_RESOURCES,
      lng: DEFAULT_LANGUAGE,
      fallbackLng: DEFAULT_LANGUAGE,
    });
  }

  await i18n.changeLanguage('en');
  assert.equal(i18n.t('home.quickAppointment'), 'Book Appointment');
  assert.equal(isRtlLanguage('en'), false);

  await i18n.changeLanguage('ar');
  assert.equal(i18n.t('home.quickAppointment'), 'حجز موعد');
  assert.equal(isRtlLanguage('ar'), true);

  await i18n.changeLanguage('tr');
  assert.equal(i18n.t('home.quickAppointment'), 'Randevu Al');
});
