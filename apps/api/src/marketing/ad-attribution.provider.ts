import { Injectable } from '@nestjs/common';
import type { AttributionChannel, AttributionEvent } from '@optimed/shared';

export const AD_ATTRIBUTION_PROVIDER = Symbol('AD_ATTRIBUTION_PROVIDER');

export interface AdAttributionPayload {
  eventName: AttributionEvent;
  channel: AttributionChannel;
  source: string;
  campaign?: string;
  campaignId?: string;
  occurredAt: string;
}

export interface AdAttributionProvider {
  readonly name: string;
  forward(payload: AdAttributionPayload): Promise<{ forwarded: boolean }>;
}

@Injectable()
export class MockAdAttributionProvider implements AdAttributionProvider {
  readonly name = 'mock';
  private readonly recorded: AdAttributionPayload[] = [];

  forward(payload: AdAttributionPayload): Promise<{ forwarded: boolean }> {
    this.recorded.push(payload);
    return Promise.resolve({ forwarded: true });
  }
}

/**
 * Placeholder skeleton for Meta Conversions API (CAPI) and Google Ads Offline Conversions.
 * Implement only once advertiser account IDs, tokens, and KVKK/ATT consent policy are finalized.
 */
@Injectable()
export class CapiPlaceholderAttributionProvider implements AdAttributionProvider {
  readonly name = 'capi';

  forward(_payload: AdAttributionPayload): Promise<{ forwarded: boolean }> {
    // TODO(ads): Map Meta CAPI & Google Ads server-side conversion requests with hashed identifiers.
    return Promise.resolve({ forwarded: false });
  }
}
