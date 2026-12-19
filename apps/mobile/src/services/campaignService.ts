import {
  campaignItemSchema,
  paginatedSchema,
  quoteResponseSchema,
  type CalculateQuoteInput,
  type CampaignItem,
  type Paginated,
  type QuoteResponse,
} from '@optimed/shared';
import { api } from './api';

const campaignsPageSchema = paginatedSchema(campaignItemSchema);

export function fetchActiveCampaigns(hospitalId?: string | null): Promise<Paginated<CampaignItem>> {
  const search = new URLSearchParams({ page: '1', pageSize: '30' });
  if (hospitalId) search.set('hospitalId', hospitalId);
  return api.get(`/v1/campaigns?${search.toString()}`, { schema: campaignsPageSchema });
}

export function calculateOrderQuote(input: CalculateQuoteInput): Promise<QuoteResponse> {
  return api.post('/v1/campaigns/quote', { body: input, schema: quoteResponseSchema });
}
