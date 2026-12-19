import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
  captureMobileException,
  initSentry,
  scrubMobileBreadcrumb,
  scrubMobileSentryEvent,
} from './sentry';

test('scrubMobileSentryEvent drops user PII, auth headers, and health payload fields', () => {
  const scrubbed = scrubMobileSentryEvent({
    message: 'Error for +90 532 123 45 67 tc 12345678901 ayse@example.com',
    user: { id: 'u1', email: 'ayse@example.com', ip_address: '10.0.0.1' },
    request: {
      method: 'POST',
      url: 'https://api.optimed.example/v1/auth?phone=05321234567&code=123456',
      headers: { Authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig' },
      data: { chiefComplaint: 'Headache' },
    },
    extra: {
      chiefComplaint: 'sensitive',
      reportText: 'lab',
      screen: 'results',
    },
    breadcrumbs: [
      scrubMobileBreadcrumb({
        category: 'http',
        message: 'Called with 05001112233',
        data: { token: 'secret', ok: true },
      }),
    ],
  });

  assert.equal(scrubbed.user, undefined);
  assert.equal(scrubbed.request?.data, undefined);
  assert.equal(scrubbed.request?.headers?.Authorization, '[REDACTED]');
  assert.doesNotMatch(scrubbed.message ?? '', /532 123|12345678901|ayse@example\.com/);
  assert.deepEqual(scrubbed.extra, {
    chiefComplaint: '[REDACTED]',
    reportText: '[REDACTED]',
    screen: 'results',
  });
  assert.deepEqual(scrubbed.breadcrumbs?.[0]?.data, { token: '[REDACTED]', ok: true });
});

test('initSentry rejects non-HTTPS/missing DSNs and captureMobileException sends scrubbed payload', async () => {
  assert.equal(initSentry({ dsn: null }), false);
  assert.equal(initSentry({ dsn: 'http://pub@o1.ingest.sentry.io/1' }), false);
  assert.equal(
    initSentry({
      dsn: 'https://pub@o1.ingest.sentry.io/1',
      environment: 'production',
      release: 'optimed-mobile@0.1.0',
    }),
    true,
  );

  let sentBody = '';
  const ok = await captureMobileException(
    new Error('Crash for 12345678901 ayse@example.com'),
    { phone: '05001112233', route: 'appointments' },
    (_url, init) => {
      sentBody = String(init?.body ?? '');
      return Promise.resolve(new Response('{}', { status: 200 }));
    },
  );
  assert.equal(ok, true);
  assert.doesNotMatch(sentBody, /12345678901|ayse@example\.com|05001112233/);
  assert.match(sentBody, /optimed-mobile@0\.1\.0/);
  initSentry({ dsn: null });
});
