import { randomUUID } from 'node:crypto';
import { scrubSentryEvent, type SentryEventLike } from './sentry-scrubber';

const SENTRY_TIMEOUT_MS = 2500;

export interface ParsedSentryDsn {
  envelopeUrl: string;
  publicKey: string;
}

export function parseSentryDsn(rawDsn: string | undefined): ParsedSentryDsn | null {
  const trimmed = rawDsn?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const publicKey = parsed.username;
    const projectId = parsed.pathname.replace(/^\/+/, '');
    if (!publicKey || !projectId || !parsed.host) return null;
    return {
      envelopeUrl: `${parsed.protocol}//${parsed.host}/api/${projectId}/envelope/`,
      publicKey,
    };
  } catch {
    return null;
  }
}

export interface ReportExceptionOptions {
  dsn?: string;
  environment: string;
  release?: string;
  fetchFn?: typeof fetch;
}

/**
 * Posts a minimal, zero-PII Sentry Envelope for unhandled 5xx exceptions.
 * No-ops when `dsn` is unset or invalid, and never throws.
 */
export async function reportUnhandledException(
  exception: unknown,
  options: ReportExceptionOptions,
): Promise<boolean> {
  const dsn = parseSentryDsn(options.dsn);
  if (!dsn) return false;

  const eventId = randomUUID().replace(/-/g, '');
  const timestamp = new Date().toISOString();
  const errorName = exception instanceof Error ? exception.name : typeof exception;
  const rawMessage = exception instanceof Error ? exception.message : 'Non-Error exception';

  const event: SentryEventLike = scrubSentryEvent({
    event_id: eventId,
    timestamp,
    level: 'error',
    platform: 'node',
    environment: options.environment,
    ...(options.release ? { release: options.release } : {}),
    exception: {
      values: [{ type: errorName, value: rawMessage }],
    },
  });

  const envelopeHeader = JSON.stringify({ event_id: eventId, sent_at: timestamp });
  const itemHeader = JSON.stringify({ type: 'event' });
  const envelopeBody = `${envelopeHeader}\n${itemHeader}\n${JSON.stringify(event)}`;

  const fetchImpl = options.fetchFn ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SENTRY_TIMEOUT_MS);

  try {
    const response = await fetchImpl(dsn.envelopeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-sentry-envelope',
        'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${dsn.publicKey}`,
      },
      body: envelopeBody,
      signal: controller.signal,
    });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
