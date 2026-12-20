import {
  hasActiveOptionalConsent,
  trackAttributionResponseSchema,
  type AttributionChannel,
  type ConsentRecord,
  type TrackAttributionInput,
  type TrackAttributionResponse,
  type UtmAttribution,
} from '@optimed/shared';
import type { ApiClient } from './apiClient';

export function parseUtmFromUrl(rawUrl: string): UtmAttribution | null {
  try {
    const parsed = new URL(rawUrl);
    const params = parsed.searchParams;
    const utmSource = params.get('utm_source')?.trim();
    const gclid = params.get('gclid')?.trim();
    const fbclid = params.get('fbclid')?.trim();
    if (!utmSource && !gclid && !fbclid) return null;

    let channel: AttributionChannel = 'referral';
    if (gclid || utmSource?.toLowerCase() === 'google') channel = 'google_ads';
    else if (fbclid || ['meta', 'facebook', 'instagram'].includes((utmSource ?? '').toLowerCase())) {
      channel = 'meta';
    } else if (utmSource?.toLowerCase() === 'organic') {
      channel = 'organic';
    }

    return {
      channel,
      source: utmSource || (gclid ? 'google' : 'meta'),
      ...(params.get('utm_medium') ? { medium: params.get('utm_medium')!.trim() } : {}),
      ...(params.get('utm_campaign') ? { campaign: params.get('utm_campaign')!.trim() } : {}),
      ...(params.get('utm_content') ? { content: params.get('utm_content')!.trim() } : {}),
      ...(params.get('utm_term') ? { term: params.get('utm_term')!.trim() } : {}),
      ...(gclid || fbclid ? { clickId: gclid || fbclid } : {}),
    };
  } catch {
    return null;
  }
}

export async function dispatchAttributionWithClient(
  client: Pick<ApiClient, 'post'>,
  consents: readonly Pick<ConsentRecord, 'type' | 'granted' | 'revokedAt'>[],
  input: TrackAttributionInput,
): Promise<TrackAttributionResponse> {
  if (!hasActiveOptionalConsent(consents, 'marketing')) {
    return {
      accepted: false,
      reason: 'consent_missing',
      forwardedToProvider: false,
      provider: 'client_gate',
    };
  }
  return client.post('/v1/marketing/attribution', {
    body: input,
    schema: trackAttributionResponseSchema,
  });
}
