import {
  hasActiveOptionalConsent,
  requiredConsentForEvent,
  trackAnalyticsEventResponseSchema,
  trackAnalyticsEventSchema,
  type AnalyticsEventName,
  type ConsentRecord,
  type TrackAnalyticsEventResponse,
} from '@optimed/shared';
import type { ApiClient } from './apiClient';

export type ConsentSnapshot = readonly Pick<ConsentRecord, 'type' | 'granted' | 'revokedAt'>[];

/**
 * Pure KVKK gate: returns true ONLY when the user has explicitly granted (and not revoked)
 * the optional consent (`analytics` or `marketing`) required for the given event.
 */
export function canDispatchAnalyticsEvent(
  consents: ConsentSnapshot | undefined | null,
  eventName: AnalyticsEventName,
): boolean {
  if (!consents || consents.length === 0) return false;
  const required = requiredConsentForEvent(eventName);
  return hasActiveOptionalConsent(consents, required);
}

/**
 * Sends a non-PII engagement/marketing event to `/v1/analytics/events` ONLY when
 * the user holds active consent. Blocks on-device with zero network traffic otherwise.
 */
export async function dispatchAnalyticsEventWithClient(
  client: Pick<ApiClient, 'post'>,
  consents: ConsentSnapshot | undefined | null,
  eventName: AnalyticsEventName,
  properties: Record<string, string | number | boolean | null> = {},
): Promise<TrackAnalyticsEventResponse> {
  const requiredConsent = requiredConsentForEvent(eventName);

  if (!canDispatchAnalyticsEvent(consents, eventName)) {
    return {
      accepted: false,
      requiredConsent,
      reason: 'consent_missing',
    };
  }

  const parsed = trackAnalyticsEventSchema.safeParse({ name: eventName, properties });
  if (!parsed.success) {
    return {
      accepted: false,
      requiredConsent,
      reason: 'consent_missing',
    };
  }

  try {
    return await client.post('/v1/analytics/events', {
      body: parsed.data,
      schema: trackAnalyticsEventResponseSchema,
    });
  } catch {
    return {
      accepted: false,
      requiredConsent,
      reason: 'consent_missing',
    };
  }
}
