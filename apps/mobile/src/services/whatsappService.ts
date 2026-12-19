import { whatsappDirectoryResponseSchema, type WhatsappDirectoryResponse } from '@optimed/shared';
import { api } from './api';
import { DEFAULT_OPTIMED_WHATSAPP_DIGITS, buildFallbackWhatsappUnits } from './whatsappLinks';

export { DEFAULT_OPTIMED_WHATSAPP_DIGITS, buildFallbackWhatsappUnits };

export function fetchWhatsappDirectory(
  hospitalCode?: string | null,
): Promise<WhatsappDirectoryResponse> {
  const query = hospitalCode ? `?hospitalCode=${encodeURIComponent(hospitalCode)}` : '';
  return api.get(`/v1/whatsapp/units${query}`, {
    auth: false,
    schema: whatsappDirectoryResponseSchema,
  });
}
