import {
  WHATSAPP_UNITS,
  buildWaMeUrl,
  type WhatsappUnitLink,
  type WhatsappUnitName,
} from '@optimed/shared';

export const DEFAULT_OPTIMED_WHATSAPP_DIGITS = '908500000899';

const FALLBACK_BRANCH_NAMES: Record<string, string> = {
  cerkezkoy: 'Optimed Çerkezköy Hastanesi',
  corlu: 'Optimed Çorlu Tıp Merkezi',
  kapakli: 'Optimed Kapaklı Hastanesi',
};

const FALLBACK_UNIT_TEMPLATES: Record<WhatsappUnitName, string> = {
  appointment: 'Merhaba, {{branch}} poliklinik randevu birimi hakkında bilgi almak istiyorum.',
  results: 'Merhaba, {{branch}} tetkik ve rapor sonuç süreci hakkında bilgi almak istiyorum.',
  checkup: 'Merhaba, {{branch}} Check-Up paketleri ve kampanyalar hakkında bilgi almak istiyorum.',
  corporate:
    'Merhaba, {{branch}} anlaşmalı kurumlar ve özel sağlık sigortası işlemleri hakkında danışmak istiyorum.',
  international: 'Merhaba, {{branch}} uluslararası hasta birimi ile iletişime geçmek istiyorum.',
  patient_rights:
    'Merhaba, {{branch}} hasta iletişimi ve görüş/öneri birimi ile görüşmek istiyorum.',
};

/**
 * Offline-safe fallback so patients can still open WhatsApp (`wa.me`) when API is unreachable.
 */
export function buildFallbackWhatsappUnits(hospitalCode?: string | null): WhatsappUnitLink[] {
  const code = hospitalCode?.trim().toLowerCase() ?? null;
  const branch = (code && FALLBACK_BRANCH_NAMES[code]) ?? 'Optimed Sağlık Grubu';

  return WHATSAPP_UNITS.map((unit) => {
    const defaultMessage = FALLBACK_UNIT_TEMPLATES[unit].replace('{{branch}}', branch);
    return {
      unit,
      phoneDigits: DEFAULT_OPTIMED_WHATSAPP_DIGITS,
      defaultMessage,
      waMeUrl: buildWaMeUrl(DEFAULT_OPTIMED_WHATSAPP_DIGITS, defaultMessage),
    };
  });
}
