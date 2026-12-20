import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { z } from 'zod';
import {
  ApiRequestError,
  NetworkError,
  ResponseValidationError,
  createApiClient,
  type FetchFn,
  type TokenStore,
} from './apiClient';

const BASE = 'http://api.test';

function jsonResponse(status: number, body?: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function memoryTokens(initial?: { accessToken: string; refreshToken: string }): TokenStore & {
  snapshot(): { access: string | null; refresh: string | null };
} {
  let access = initial?.accessToken ?? null;
  let refresh = initial?.refreshToken ?? null;
  return {
    getAccessToken: () => access,
    getRefreshToken: () => Promise.resolve(refresh),
    setTokens: (t) => {
      access = t.accessToken;
      refresh = t.refreshToken;
      return Promise.resolve();
    },
    clear: () => {
      access = null;
      refresh = null;
      return Promise.resolve();
    },
    snapshot: () => ({ access, refresh }),
  };
}

const tokenBody = (n: number): unknown => ({
  accessToken: `access-${n}`,
  refreshToken: `refresh-token-value-${n}-0123456789`,
  tokenType: 'Bearer',
  expiresInSeconds: 900,
  user: { id: '2b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10', isNewUser: false },
});

const okSchema = z.object({ ok: z.literal(true) });

test('sends the bearer token and validates the response with the schema', async () => {
  const seen: string[] = [];
  const fetchFn: FetchFn = (_url, init) => {
    seen.push((init.headers as Record<string, string>).Authorization ?? '');
    return Promise.resolve(jsonResponse(200, { ok: true }));
  };
  const tokens = memoryTokens({ accessToken: 'a1', refreshToken: 'r1' });
  const api = createApiClient({
    baseUrl: BASE,
    tokens,
    onSessionExpired: () => undefined,
    fetchFn,
  });
  assert.deepEqual(await api.get('/v1/x', { schema: okSchema }), { ok: true });
  assert.deepEqual(seen, ['Bearer a1']);
});

test('rejects responses that do not match the schema', async () => {
  const fetchFn: FetchFn = () => Promise.resolve(jsonResponse(200, { ok: false }));
  const api = createApiClient({
    baseUrl: BASE,
    tokens: memoryTokens(),
    onSessionExpired: () => undefined,
    fetchFn,
  });
  await assert.rejects(api.get('/v1/x', { schema: okSchema }), ResponseValidationError);
});

test('maps API error bodies to ApiRequestError with the server error code', async () => {
  const fetchFn: FetchFn = () =>
    Promise.resolve(
      jsonResponse(401, {
        statusCode: 401,
        error: { code: 'otp_invalid', message: 'Doğrulama kodu hatalı.' },
      }),
    );
  const api = createApiClient({
    baseUrl: BASE,
    tokens: memoryTokens(),
    onSessionExpired: () => undefined,
    fetchFn,
  });
  await assert.rejects(
    api.post('/v1/auth/otp/verify', { auth: false, body: {} }),
    (error: unknown) => {
      assert.ok(error instanceof ApiRequestError);
      assert.equal(error.code, 'otp_invalid');
      assert.equal(error.status, 401);
      return true;
    },
  );
});

test('maps fetch failures to NetworkError', async () => {
  const fetchFn: FetchFn = () => Promise.reject(new TypeError('Network request failed'));
  const api = createApiClient({
    baseUrl: BASE,
    tokens: memoryTokens(),
    onSessionExpired: () => undefined,
    fetchFn,
  });
  await assert.rejects(api.get('/v1/x'), NetworkError);
});

test('on 401 refreshes the session once and retries with the new token', async () => {
  const calls: string[] = [];
  const fetchFn: FetchFn = (url, init) => {
    const auth = (init.headers as Record<string, string>).Authorization;
    calls.push(`${init.method} ${url.replace(BASE, '')} ${auth ?? '-'}`);
    if (url.endsWith('/v1/auth/refresh')) return Promise.resolve(jsonResponse(200, tokenBody(2)));
    return Promise.resolve(
      auth === 'Bearer access-2'
        ? jsonResponse(200, { ok: true })
        : jsonResponse(401, { statusCode: 401, error: { code: 'unauthorized', message: 'x' } }),
    );
  };
  const tokens = memoryTokens({
    accessToken: 'expired',
    refreshToken: 'refresh-token-value-1-0123456789',
  });
  const api = createApiClient({
    baseUrl: BASE,
    tokens,
    onSessionExpired: () => assert.fail('must stay signed in'),
    fetchFn,
  });

  assert.deepEqual(await api.get('/v1/x', { schema: okSchema }), { ok: true });
  assert.deepEqual(calls, [
    'GET /v1/x Bearer expired',
    'POST /v1/auth/refresh -',
    'GET /v1/x Bearer access-2',
  ]);
  assert.equal(tokens.snapshot().refresh, 'refresh-token-value-2-0123456789');
});

test('concurrent 401s share a single refresh call', async () => {
  let refreshCalls = 0;
  const fetchFn: FetchFn = async (url, init) => {
    if (url.endsWith('/v1/auth/refresh')) {
      refreshCalls += 1;
      await new Promise((resolve) => setTimeout(resolve, 20));
      return jsonResponse(200, tokenBody(2));
    }
    const auth = (init.headers as Record<string, string>).Authorization;
    return auth === 'Bearer access-2'
      ? jsonResponse(200, { ok: true })
      : jsonResponse(401, { statusCode: 401, error: { code: 'unauthorized', message: 'x' } });
  };
  const tokens = memoryTokens({
    accessToken: 'expired',
    refreshToken: 'refresh-token-value-1-0123456789',
  });
  const api = createApiClient({
    baseUrl: BASE,
    tokens,
    onSessionExpired: () => undefined,
    fetchFn,
  });

  await Promise.all([1, 2, 3].map(() => api.get('/v1/x', { schema: okSchema })));
  assert.equal(refreshCalls, 1);
});

test('signs the user out when the refresh token is rejected', async () => {
  let expired = 0;
  const fetchFn: FetchFn = (url) =>
    Promise.resolve(
      url.endsWith('/v1/auth/refresh')
        ? jsonResponse(401, {
            statusCode: 401,
            error: { code: 'refresh_token_reused', message: 'x' },
          })
        : jsonResponse(401, { statusCode: 401, error: { code: 'unauthorized', message: 'x' } }),
    );
  const tokens = memoryTokens({
    accessToken: 'expired',
    refreshToken: 'refresh-token-value-1-0123456789',
  });
  const api = createApiClient({
    baseUrl: BASE,
    tokens,
    onSessionExpired: () => (expired += 1),
    fetchFn,
  });

  await assert.rejects(api.get('/v1/x'), ApiRequestError);
  assert.equal(expired, 1);
  assert.deepEqual(tokens.snapshot(), { access: null, refresh: null });
});

test('stays signed in when the refresh call fails because of the network', async () => {
  const fetchFn: FetchFn = (url) =>
    url.endsWith('/v1/auth/refresh')
      ? Promise.reject(new TypeError('offline'))
      : Promise.resolve(
          jsonResponse(401, { statusCode: 401, error: { code: 'unauthorized', message: 'x' } }),
        );
  const tokens = memoryTokens({
    accessToken: 'expired',
    refreshToken: 'refresh-token-value-1-0123456789',
  });
  const api = createApiClient({
    baseUrl: BASE,
    tokens,
    onSessionExpired: () => assert.fail('must stay signed in'),
    fetchFn,
  });

  await assert.rejects(api.get('/v1/x'), NetworkError);
  assert.equal(tokens.snapshot().refresh, 'refresh-token-value-1-0123456789');
});

test('forwards the active locale in the Accept-Language header', async () => {
  const seenLocales: string[] = [];
  const fetchFn: FetchFn = (_url, init) => {
    seenLocales.push((init.headers as Record<string, string>)['Accept-Language'] ?? '');
    return Promise.resolve(jsonResponse(200, { ok: true }));
  };
  const api = createApiClient({
    baseUrl: BASE,
    tokens: memoryTokens(),
    getLocale: () => 'en',
    onSessionExpired: () => undefined,
    fetchFn,
  });
  await api.get('/v1/x', { auth: false, schema: okSchema });
  assert.deepEqual(seenLocales, ['en']);
});
