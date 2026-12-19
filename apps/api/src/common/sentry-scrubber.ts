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
  'nationalidencrypted',
  'nationalidhash',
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
  'ipaddress',
  'username',
  'name',
]);

const MAX_DEPTH = 6;

export interface SentryBreadcrumbLike {
  message?: string;
  data?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface SentryEventLike {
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
    cookies?: unknown;
    data?: unknown;
    query_string?: unknown;
  };
  exception?: {
    values?: Array<{
      type?: string;
      value?: string;
      [key: string]: unknown;
    }>;
  };
  tags?: Record<string, unknown>;
  extra?: Record<string, unknown>;
  breadcrumbs?: SentryBreadcrumbLike[];
}

export function scrubSentryString(input: string): string {
  return input
    .replace(BEARER_OR_JWT, REDACTED)
    .replace(EMAIL_PATTERN, REDACTED)
    .replace(TURKISH_MOBILE_PHONE, REDACTED)
    .replace(TURKISH_NATIONAL_ID, (_match, prefix: string) => `${prefix}${REDACTED}`)
    .replace(SENSITIVE_QUERY_PARAM, (_match, prefix: string) => `${prefix}${REDACTED}`);
}

export function scrubSentryObject(value: unknown, depth = 0): unknown {
  if (depth >= MAX_DEPTH) return REDACTED;
  if (typeof value === 'string') return scrubSentryString(value);
  if (Array.isArray(value)) {
    return value.map((item) => scrubSentryObject(item, depth + 1));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_KEYS.has(key.toLowerCase())) {
        out[key] = REDACTED;
      } else {
        out[key] = scrubSentryObject(entry, depth + 1);
      }
    }
    return out;
  }
  return value;
}

export function scrubSentryEvent(event: SentryEventLike): SentryEventLike {
  const scrubbed: SentryEventLike = { ...event };

  if (typeof scrubbed.message === 'string') {
    scrubbed.message = scrubSentryString(scrubbed.message);
  }

  if (scrubbed.user) {
    // Keep at most an opaque user id; drop email, username, name, ip_address.
    scrubbed.user = typeof scrubbed.user.id === 'string' ? { id: scrubbed.user.id } : undefined;
  }

  if (scrubbed.request) {
    const nextRequest: NonNullable<SentryEventLike['request']> = {};
    if (typeof scrubbed.request.method === 'string') {
      nextRequest.method = scrubbed.request.method;
    }
    if (typeof scrubbed.request.url === 'string') {
      nextRequest.url = scrubSentryString(scrubbed.request.url);
    }
    if (scrubbed.request.headers) {
      nextRequest.headers = scrubSentryObject(scrubbed.request.headers) as Record<string, unknown>;
    }
    scrubbed.request = nextRequest;
  }

  if (scrubbed.exception?.values) {
    scrubbed.exception = {
      values: scrubbed.exception.values.map((item) => ({
        ...item,
        ...(typeof item.type === 'string' ? { type: scrubSentryString(item.type) } : {}),
        ...(typeof item.value === 'string' ? { value: scrubSentryString(item.value) } : {}),
      })),
    };
  }

  if (scrubbed.tags) {
    scrubbed.tags = scrubSentryObject(scrubbed.tags) as Record<string, unknown>;
  }

  if (scrubbed.extra) {
    scrubbed.extra = scrubSentryObject(scrubbed.extra) as Record<string, unknown>;
  }

  if (scrubbed.breadcrumbs) {
    scrubbed.breadcrumbs = scrubbed.breadcrumbs.map((crumb) => ({
      ...crumb,
      ...(typeof crumb.message === 'string' ? { message: scrubSentryString(crumb.message) } : {}),
      ...(crumb.data ? { data: scrubSentryObject(crumb.data) as Record<string, unknown> } : {}),
    }));
  }

  return scrubbed;
}
