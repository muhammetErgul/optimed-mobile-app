import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { buildExpoConfig } from '../../app.config';

test('buildExpoConfig builds isolated development, preview, and production configs', () => {
  const dev = buildExpoConfig({ APP_ENV: 'development' });
  assert.equal(dev.scheme, 'optimed-dev');
  assert.equal(dev.ios?.bundleIdentifier, 'tr.com.optimed.mobile.dev');
  assert.equal(dev.android?.package, 'tr.com.optimed.mobile.dev');
  assert.equal(dev.icon, './assets/images/icon.png');
  assert.equal(dev.web?.splash?.backgroundColor, '#00158A');

  const preview = buildExpoConfig({
    APP_ENV: 'preview',
    EXPO_PUBLIC_API_URL: 'https://api-staging.optimed.example',
  });
  assert.equal(preview.scheme, 'optimed-preview');
  assert.equal(preview.ios?.bundleIdentifier, 'tr.com.optimed.mobile.preview');
  assert.equal((preview.extra as { apiUrl: string }).apiUrl, 'https://api-staging.optimed.example');

  const prod = buildExpoConfig({
    APP_ENV: 'production',
    EXPO_PUBLIC_API_URL: 'https://api.optimed.example/',
    EXPO_PUBLIC_SENTRY_DSN: 'https://pub@o1.ingest.sentry.io/1',
  });
  assert.equal(prod.scheme, 'optimed');
  assert.equal(prod.ios?.bundleIdentifier, 'tr.com.optimed.mobile');
  assert.equal((prod.extra as { apiUrl: string }).apiUrl, 'https://api.optimed.example');
  assert.equal(
    (prod.extra as { sentryDsn: string }).sentryDsn,
    'https://pub@o1.ingest.sentry.io/1',
  );
});

test('buildExpoConfig rejects missing, HTTP, or localhost URLs in production', () => {
  assert.throws(() => buildExpoConfig({ APP_ENV: 'production' }));
  assert.throws(() =>
    buildExpoConfig({ APP_ENV: 'production', EXPO_PUBLIC_API_URL: 'http://api.optimed.example' }),
  );
  assert.throws(() =>
    buildExpoConfig({ APP_ENV: 'production', EXPO_PUBLIC_API_URL: 'https://localhost:3000' }),
  );
  assert.throws(() => buildExpoConfig({ APP_ENV: 'staging' }));
});
