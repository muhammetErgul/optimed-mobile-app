import type { AiLocale } from '@optimed/shared';

const AI_DISCLAIMERS: Record<AiLocale, string> = {
  tr: 'Bu içerik yalnızca bilgilendirme amaçlıdır; tıbbi değerlendirme veya tedavi yerine geçmez. Acil durumlarda 112’yi arayın.',
  en: 'This content is for informational purposes only and does not replace professional medical evaluation or care. Call 112 in an emergency.',
  bg: 'Това съдържание е само за информация и не замества лекарска преценка или грижа. При спешност позвънете на 112.',
  ro: 'Acest conținut are doar scop informativ și nu înlocuiește evaluarea sau îngrijirea medicală. În caz de urgență sunați la 112.',
  ar: 'هذا المحتوى لأغراض إعلامية فقط ولا يغني عن التقييم الطبي أو الرعاية المتخصصة. في حالات الطوارئ يُرجى الاتصال بالرقم 112.',
};

export function aiDisclaimer(locale: AiLocale): string {
  return AI_DISCLAIMERS[locale];
}
