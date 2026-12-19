import { parseSentryDsn, reportUnhandledException } from './sentry-reporter';
import { scrubSentryEvent, scrubSentryString } from './sentry-scrubber';

describe('API zero-PII Sentry reporting', () => {
  it('scrubs Turkish national IDs, mobile phones, emails, JWTs, and query secrets', () => {
    const raw =
      'GET /v1/auth?phone=05321234567&code=123456 user=ayse@example.com tc=12345678901 Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig';
    const cleaned = scrubSentryString(raw);

    expect(cleaned).not.toMatch(/05321234567|123456|ayse@example\.com|12345678901|eyJhbGci/);
    expect(cleaned).toContain('[REDACTED]');
  });

  it('scrubs forbidden user, header, request body, and health keys from events', () => {
    const scrubbed = scrubSentryEvent({
      message: 'Failed for 0500 111 22 33',
      user: {
        id: 'opaque-id',
        email: 'patient@example.com',
        username: 'ayse',
        ip_address: '203.0.113.1',
      },
      request: {
        method: 'POST',
        url: 'https://api.optimed.example/v1/ai/triage?token=secret123',
        headers: {
          Authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig',
          'x-api-key': 'super-secret',
        },
        cookies: { sid: 'abc' },
        data: { chiefComplaint: 'Göğüs ağrısı', nationalId: '12345678901' },
      },
      extra: {
        chiefComplaint: 'sensitive',
        reportText: 'lab report',
        imageBase64: 'AAAABBBB',
        safeMetric: 'ok',
      },
    });

    expect(scrubbed.user).toEqual({ id: 'opaque-id' });
    expect(scrubbed.request?.cookies).toBeUndefined();
    expect(scrubbed.request?.data).toBeUndefined();
    expect(scrubbed.request?.headers).toEqual({
      Authorization: '[REDACTED]',
      'x-api-key': '[REDACTED]',
    });
    expect(scrubbed.request?.url).not.toContain('secret123');
    expect(scrubbed.extra).toEqual({
      chiefComplaint: '[REDACTED]',
      reportText: '[REDACTED]',
      imageBase64: '[REDACTED]',
      safeMetric: 'ok',
    });
    expect(scrubbed.message).not.toContain('0500');
  });

  it('parses DSNs safely and no-ops when DSN is unset', async () => {
    expect(parseSentryDsn(undefined)).toBeNull();
    expect(parseSentryDsn('not-a-dsn')).toBeNull();
    expect(parseSentryDsn('https://abc123@o123.ingest.sentry.io/456')).toEqual({
      envelopeUrl: 'https://o123.ingest.sentry.io/api/456/envelope/',
      publicKey: 'abc123',
    });

    const fetchFn = jest.fn();
    await expect(
      reportUnhandledException(new Error('boom'), { environment: 'test', fetchFn }),
    ).resolves.toBe(false);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('posts a scrubbed Sentry envelope without PII', async () => {
    const fetchFn = jest.fn().mockResolvedValue({ ok: true });
    const sent = await reportUnhandledException(
      new Error('DB failure for 12345678901 ayse@example.com +90 532 123 45 67'),
      {
        dsn: 'https://abc123@o123.ingest.sentry.io/456',
        environment: 'production',
        release: 'optimed-api@0.1.0',
        fetchFn,
      },
    );

    expect(sent).toBe(true);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const body = String((fetchFn.mock.calls[0]?.[1] as { body: string }).body);
    expect(body).not.toMatch(/12345678901|ayse@example\.com|532 123 45 67/);
    expect(body).toContain('optimed-api@0.1.0');
  });
});
