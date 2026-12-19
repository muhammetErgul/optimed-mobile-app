import type { AppointmentAssistantLocale } from '@optimed/shared';

const DOSAGE = /\b\d+(?:[.,]\d+)?\s?(?:mg|mcg|µg|ml|iu)\b/i;

const MEDICAL_ADVICE: Record<AppointmentAssistantLocale, RegExp> = {
  tr: /te[sş]his|tan[ıi]\s+koy|ilaç(?:ı)?\s+(?:kullan|al)|reçete\s+(?:ed|yaz)/i,
  en: /diagnos|prescrib|you\s+(?:probably|likely)\s+have|take\s+.{0,20}(?:tablet|pill|medication)/i,
  bg: /диагноз|предписвам/i,
  ro: /diagnostic|prescriu/i,
  ar: /تشخيص|وصفة طبية/,
};

const SAFE_FALLBACK: Record<AppointmentAssistantLocale, string> = {
  tr: 'Bu konuda tıbbi bilgi veremem. Randevu için şube, bölüm, hekim ve tarih seçerek devam edebilirsiniz.',
  en: 'I cannot provide medical information. You can continue by choosing a branch, department, clinician, and date.',
  bg: 'Не мога да предоставям медицинска информация. Можете да продължите, като изберете филиал, отделение, лекар и дата.',
  ro: 'Nu pot oferi informații medicale. Puteți continua alegând o filială, un departament, un medic și o dată.',
  ar: 'لا يمكنني تقديم معلومات طبية. يمكنك المتابعة باختيار الفرع والقسم والطبيب والتاريخ.',
};

export interface GuardedOutput {
  text: string;
  blocked: boolean;
}

/**
 * Real LLM providers can ignore the system prompt. This last line of defence replaces any reply
 * that reads like a diagnosis, prescription or dosage with a fixed, safe message.
 */
export function guardAiOutput(output: string, locale: AppointmentAssistantLocale): GuardedOutput {
  const violates = DOSAGE.test(output) || MEDICAL_ADVICE[locale].test(output);
  return violates ? { text: SAFE_FALLBACK[locale], blocked: true } : { text: output, blocked: false };
}
