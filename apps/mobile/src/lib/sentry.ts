const REDACTED = '[REDACTED]';

const TURKISH_NATIONAL_ID = /(^|[^\d])(\d{11})(?!\d)/g;
const TURKISH_MOBILE_PHONE = /(?<!\d)(?:\+?90[\s().-]*)?(?:0[\s().-]*)?5(?:[\s().-]*\d){9}(?!\d)/g;
const EMAIL_PATTERN = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,}/gu;
const BEARER_OR_JWT = /Bearer\s+[A-Za-z0-9\-_.]+|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]*/gi;
const SENSITIVE_QUERY_PARAM = /([?&](?:token|access_token|refresh_token|code|otp|phone)=)[^&#\s]*/gi;

const FORBIDDEN_KEYS = new Set([
  'authorization',
  'cookie',
  'set-cookie',
  'x-api-key',
  'x-payment-signature',
  'phone',
  'email',
  'firstname',
  'lastname',
  'fullname',
  'birthdate',
  'nationalid',
  'password',
  'token',
  'refreshtoken',
  'accesstoken',
  'otp',
  'code',
  'chiefcomplaint',
  'symptoms',
  'additionalnotes',
  'reporttext',
  'medications',
  'imagebase64',
  'ip_address',
  'username',
  'name',
]);

const MAX_DEPTH = 6;
const SENTRY_TIMEOUT_MS = 2500;

export interface MobileSentryBreadcrumb {
  category?: string;
  message?: string;
  data?: Record<string, unknown>;
}

export interface MobileSentryEvent {
  event_id?: string;
  timestamp?: string;
  level?: string;
  platform?: string;
  environment?: string;
  release?: string;
  message?: string;
  user?: Record<string, unknown>;
  request?: {
    url?: string;
    method?: string;
    headers?: Record<string, unknown>;
    data?: unknown;
    cookies?: unknown;
  };
  exception?: {
    values?: Array<{ type?: string; value?: string }>;
  };
  tags?: Record<string, unknown>;
  extra?: Record<string, unknown>;
  breadcrumbs?: MobileSentryBreadcrumb[];
}

export function scrubMobileSentryString(input: string): string {
  return input
    .replace(BEARER_OR_JWT, REDACTED)
    .replace(EMAIL_PATTERN, REDACTED)
    .replace(TURKISH_MOBILE_PHONE, REDACTED)
    .replace(TURKISH_NATIONAL_ID, (_match, prefix: string) => `${prefix}${REDACTED}`)
    .replace(SENSITIVE_QUERY_PARAM, (_match, prefix: string) => `${prefix}${REDACTED}`);
}

export function scrubMobileSentryObject(value: unknown, depth = 0): unknown {
  if (depth >= MAX_DEPTH) return REDACTED;
  if (typeof value === 'string') return scrubMobileSentryString(value);
  if (Array.isArray(value)) return value.map((item) => scrubMobileSentryObject(item, depth + 1));
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      out[key] = FORBIDDEN_KEYS.has(key.toLowerCase())
        ? REDACTED
        : scrubMobileSentryObject(entry, depth + 1);
    }
    return out;
  }
  return value;
}

export function scrubMobileBreadcrumb(crumb: MobileSentryBreadcrumb): MobileSentryBreadcrumb {
  return {
    ...crumb,
    ...(typeof crumb.message === 'string'
      ? { message: scrubMobileSentryString(crumb.message) }
      : {}),
    ...(crumb.data ? { data: scrubMobileSentryObject(crumb.data) as Record<string, unknown> } : {}),
  };
}

export function scrubMobileSentryEvent(event: MobileSentryEvent): MobileSentryEvent {
  const scrubbed: MobileSentryEvent = { ...event };
  // Never attach any user identifiers from the mobile app.
  delete scrubbed.user;

  if (typeof scrubbed.message === 'string') {
    scrubbed.message = scrubMobileSentryString(scrubbed.message);
  }
  if (scrubbed.request) {
    const nextRequest: NonNullable<MobileSentryEvent['request']> = {};
    if (typeof scrubbed.request.method === 'string') nextRequest.method = scrubbed.request.method;
    if (typeof scrubbed.request.url === 'string') {
      nextRequest.url = scrubMobileSentryString(scrubbed.request.url);
    }
    if (scrubbed.request.headers) {
      nextRequest.headers = scrubMobileSentryObject(scrubbed.request.headers) as Record<string, unknown>;
    }
    scrubbed.request = nextRequest;
  }
  if (scrubbed.exception?.values) {
    scrubbed.exception = {
      values: scrubbed.exception.values.map((item) => ({
        ...(typeof item.type === 'string' ? { type: scrubMobileSentryString(item.type) } : {}),
        ...(typeof item.value === 'string' ? { value: scrubMobileSentryString(item.value) } : {}),
      })),
    };
  }
  if (scrubbed.tags) scrubbed.tags = scrubMobileSentryObject(scrubbed.tags) as Record<string, unknown>;
  if (scrubbed.extra) scrubbed.extra = scrubMobileSentryObject(scrubbed.extra) as Record<string, unknown>;
  if (scrubbed.breadcrumbs) scrubbed.breadcrumbs = scrubbed.breadcrumbs.map(scrubMobileBreadcrumb);
  return scrubbed;
}

interface SentryConfig {
  envelopeUrl: string;
  publicKey: string;
  environment: string;
  release: string;
}

let activeConfig: SentryConfig | null = null;

function parseDsn(rawDsn: string | null | undefined): { envelopeUrl: string; publicKey: string } | null {
  const trimmed = rawDsn?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    const publicKey = parsed.username;
    const projectId = parsed.pathname.replace(/^\/+/, '');
    if (!publicKey || !projectId || !parsed.host) return null;
    return {
      envelopeUrl: `https://${parsed.host}/api/${projectId}/envelope/`,
      publicKey,
    };
  } catch {
    return null;
  }
}

export function initSentry(options: {
  dsn?: string | null;
  environment?: string;
  release?: string;
}): boolean {
  const parsed = parseDsn(options.dsn);
  if (!parsed) {
    activeConfig = null;
    return false;
  }
  activeConfig = {
    envelopeUrl: parsed.envelopeUrl,
    publicKey: parsed.publicKey,
    environment: options.environment ?? 'development',
    release: options.release ?? 'optimed-mobile@0.1.0',
  };
  return true;
}

function makeEventId(): string {
  let id = '';
  for (let i = 0; i < 32; i += 1) {
    id += Math.floor(Math.random() * 16).toString(16);
  }
  return id;
}

export async function captureMobileException(
  error: unknown,
  extra?: Record<string, unknown>,
  fetchFn: typeof fetch = fetch,
): Promise<boolean> {
  if (!activeConfig) return false;
  const eventId = makeEventId();
  const timestamp = new Date().toISOString();
  const errorName = error instanceof Error ? error.name : typeof error;
  const errorMessage = error instanceof Error ? error.message : 'Non-Error exception';

  const event = scrubMobileSentryEvent({
    event_id: eventId,
    timestamp,
    level: 'error',
    platform: 'javascript',
    environment: activeConfig.environment,
    release: activeConfig.release,
    exception: { values: [{ type: errorName, value: errorMessage }] },
    ...(extra ? { extra } : {}),
  });

  const body = [
    JSON.stringify({ event_id: eventId, sent_at: timestamp }),
    JSON.stringify({ type: 'event' }),
    JSON.stringify(event),
  ].join('\n');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SENTRY_TIMEOUT_MS);
  try {
    const res = await fetchFn(activeConfig.envelopeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-sentry-envelope',
        'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${activeConfig.publicKey}`,
      },
      body,
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
