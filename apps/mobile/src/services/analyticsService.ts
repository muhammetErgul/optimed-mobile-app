import type { AnalyticsEventName, TrackAnalyticsEventResponse } from '@optimed/shared';
import {
  canDispatchAnalyticsEvent,
  dispatchAnalyticsEventWithClient,
  type ConsentSnapshot,
} from './analyticsGate';
import { api } from './api';

export { canDispatchAnalyticsEvent, type ConsentSnapshot };

export function trackEventIfConsented(
  consents: ConsentSnapshot | undefined | null,
  eventName: AnalyticsEventName,
  properties: Record<string, string | number | boolean | null> = {},
): Promise<TrackAnalyticsEventResponse> {
  return dispatchAnalyticsEventWithClient(api, consents, eventName, properties);
}
