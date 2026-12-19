import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { DEFAULT_OPTIMED_WHATSAPP_DIGITS, buildFallbackWhatsappUnits } from './whatsappLinks';

test('buildFallbackWhatsappUnits generates official wa.me links for all 6 units', () => {
  const units = buildFallbackWhatsappUnits('kapakli');
  assert.equal(units.length, 6);

  for (const item of units) {
    assert.equal(item.phoneDigits, DEFAULT_OPTIMED_WHATSAPP_DIGITS);
    assert.ok(item.waMeUrl.startsWith(`https://wa.me/${DEFAULT_OPTIMED_WHATSAPP_DIGITS}?text=`));
    assert.ok(item.defaultMessage.includes('Optimed Kapaklı Hastanesi'));
  }
});
