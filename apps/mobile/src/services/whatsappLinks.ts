import {
  WHATSAPP_UNITS,
  buildLocalizedWhatsappMessage,
  buildWaMeUrl,
  resolveLocale,
  type WhatsappUnitLink,
} from '@optimed/shared';

export const DEFAULT_OPTIMED_WHATSAPP_DIGITS = '908500000899';

/**
 * Offline-safe fallback so patients can still open WhatsApp (`wa.me`) when API is unreachable.
 */
export function buildFallbackWhatsappUnits(
  hospitalCode?: string | null,
  locale?: string,
): WhatsappUnitLink[] {
  const code = hospitalCode?.trim().toLowerCase() ?? null;
  const resolvedLocale = resolveLocale(locale);

  return WHATSAPP_UNITS.map((unit) => {
    const defaultMessage = buildLocalizedWhatsappMessage(unit, code, resolvedLocale);
    return {
      unit,
      phoneDigits: DEFAULT_OPTIMED_WHATSAPP_DIGITS,
      defaultMessage,
      waMeUrl: buildWaMeUrl(DEFAULT_OPTIMED_WHATSAPP_DIGITS, defaultMessage),
    };
  });
}
