import type { ConsentRecord, TrackAttributionInput, TrackAttributionResponse } from '@optimed/shared';
import { api } from './api';
import { dispatchAttributionWithClient, parseUtmFromUrl } from './marketingGate';

export { parseUtmFromUrl };

export function trackAttributionIfConsented(
  consents: readonly Pick<ConsentRecord, 'type' | 'granted' | 'revokedAt'>[],
  input: TrackAttributionInput,
): Promise<TrackAttributionResponse> {
  return dispatchAttributionWithClient(api, consents, input);
}
