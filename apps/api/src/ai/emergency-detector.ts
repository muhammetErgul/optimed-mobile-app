import type { AppointmentAssistantLocale } from '@optimed/shared';

interface SymptomRule {
  match: RegExp;
  denied: RegExp;
}

const EMERGENCY_PATTERNS: Record<AppointmentAssistantLocale, readonly SymptomRule[]> = {
  tr: [
    {
      match: /gog(?:u|s).{0,20}agri/,
      denied: /gog(?:u|s).{0,20}agri.{0,10}(yok|degil|miyor)/,
    },
    {
      match: /nefes.{0,25}(alam|darl|zor)/,
      denied: /nefes.{0,20}(sorun yok|darlik yok)|nefes alabiliyorum/,
    },
    {
      match: /(bilinc|bilincimi).{0,20}(kaybet|yitir)|bayil/,
      denied: /bilinc.{0,20}(kaybetmedim|yitirmedim)/,
    },
    {
      match: /intihar|kendime zarar|kendimi (?:oldur|as)|yasamak istemiyorum|olmek istiyorum/,
      denied: /intihar.{0,20}(?:dusunmuyorum|etmeyecegim|etmem)|intihar.{0,10}degil/,
    },
    {
      match:
        /(?:durmayan|dinmeyen|siddetli|asiri|yogun).{0,15}kanama|kanama.{0,20}durmuyor|kan kusuyorum|kan tukuruyorum/,
      denied: /kanama.{0,15}(?:yok|degil)|kanamam yok/,
    },
    {
      match:
        /\bfelc\b|yuzum.{0,15}(?:kaydi|sarkti)|konusamiyorum|konusmam.{0,15}bozul|bogazim.{0,15}(?:sisti|kapaniyor)|dilim.{0,10}sisti|zehirlen|doz asimi|fazla ilac (?:aldim|ictim)/,
      denied: /felc.{0,15}(?:degil|yok|gecirmedim)|zehirlenme.{0,10}yok|zehirlenmedim/,
    },
  ],
  en: [
    { match: /chest.{0,20}pain/, denied: /\b(?:no|not)\b.{0,15}chest.{0,15}pain/ },
    {
      match:
        /difficulty breathing|shortness of breath|short of breath|cannot breathe|can.t breathe/,
      denied:
        /\b(?:no|not)\b.{0,20}(?:difficulty breathing|shortness of breath|short of breath)|not short of breath/,
    },
    {
      match: /lost consciousness|unconscious|passed out/,
      denied: /(?:did not|haven.t|have not).{0,15}lost consciousness|not unconscious/,
    },
    {
      match: /suicid|kill myself|end my life|want to die|harm myself|hurt myself/,
      denied: /\b(?:no|not|never)\b.{0,20}(?:suicid|kill myself|want to die|harm myself|hurt myself)/,
    },
    {
      match:
        /(?:severe|heavy|uncontrolled|massive).{0,15}bleeding|bleeding.{0,20}(?:won.t stop|not stopping)|coughing (?:up )?blood|vomiting blood/,
      denied: /\b(?:no|not|without)\b.{0,15}bleeding/,
    },
    {
      match:
        /\bstroke\b|face.{0,10}droop|slurred speech|cannot speak|can.t speak|throat.{0,15}(?:closing|swelling|swollen)|tongue.{0,10}swell|anaphyla|overdose|poison/,
      denied: /\b(?:no|not|never)\b.{0,20}(?:stroke|slurred|overdose|poison|anaphyla)/,
    },
  ],
  bg: [
    { match: /болка.{0,20}в гърдите/, denied: /нямам.{0,10}болка.{0,20}в гърдите/ },
    {
      match: /затруднено дишане|задух/,
      denied: /нямам.{0,20}(затруднено дишане|задух)/,
    },
    {
      match: /загубих съзнание|в безсъзнание/,
      denied: /не съм.{0,10}(загубил|загубила) съзнание/,
    },
    {
      match: /самоуби|искам да умра|да се убия/,
      denied: /(?:^|\s)не\s.{0,20}(?:самоуби|искам да умра)|нямам.{0,15}самоуби/,
    },
    {
      match: /силно кървене|кървене.{0,20}не спира|кашлям кръв|повръщам кръв/,
      denied: /нямам.{0,10}кървене/,
    },
    {
      match: /инсулт|не мога да говоря|увиснало лице/,
      denied: /нямам.{0,10}инсулт|не съм.{0,15}(?:получил|получила).{0,10}инсулт/,
    },
  ],
  ro: [
    { match: /durere.{0,20}in piept/, denied: /nu am.{0,10}durere.{0,20}in piept/ },
    {
      match: /dificultati de respiratie|respir greu|lipsa de aer/,
      denied: /nu am.{0,20}(dificultati de respiratie|lipsa de aer)/,
    },
    {
      match: /mi.am pierdut cunostinta|inconstient/,
      denied: /nu mi.am.{0,10}pierdut cunostinta/,
    },
    {
      match: /sinucid|vreau sa mor|sa ma omor|sa-mi fac rau/,
      denied: /\bnu\b.{0,20}(?:sinucid|vreau sa mor)/,
    },
    {
      match: /sangerare.{0,15}(?:severa|abundenta|nu se opreste)|hemoragie|tusesc sange|vars sange/,
      denied: /\bnu\b.{0,15}(?:sangerare|hemoragie)/,
    },
    {
      match: /\bavc\b|accident vascular|nu pot vorbi|vorbire.{0,10}(?:neclara|incetosata)/,
      denied: /\bnu\b.{0,15}(?:avc|accident vascular)/,
    },
  ],
  ar: [
    { match: /الم.{0,20}في الصدر/, denied: /لا.{0,20}الم.{0,20}في الصدر/ },
    {
      match: /ضيق.{0,20}في التنفس|صعوب[هة] في التنفس/,
      denied: /لا.{0,20}(ضيق.{0,20}في التنفس|صعوب[هة] في التنفس)/,
    },
    {
      match: /فقدت الوعي|فاقد الوعي/,
      denied: /لم.{0,15}افقد الوعي/,
    },
    {
      match: /انتحار|اريد ان اموت|ايذاء نفسي|اقتل نفسي/,
      denied: /(?:^|\s)لا\s.{0,15}(?:انتحار|اريد ان اموت)/,
    },
    {
      match: /نزيف.{0,15}(?:شديد|لا يتوقف)|سعال.{0,10}دم|قيء.{0,10}دم/,
      denied: /(?:^|\s)لا\s+(?:يوجد\s+)?نزيف/,
    },
    {
      match: /سكت[هة] دماغي[هة]|جلط[هة] دماغي[هة]|لا استطيع الكلام/,
      denied: /(?:^|\s)لا\s.{0,10}(?:سكت[هة]|جلط[هة])/,
    },
  ],
};

const EMERGENCY_GUIDANCE: Record<AppointmentAssistantLocale, string> = {
  tr: 'Acil belirtiler yaşıyor olabilirsiniz. Lütfen 112’yi arayın. Bu uygulama acil yardım sağlayamaz.',
  en: 'These may be emergency symptoms. Please call 112. This app cannot provide emergency care.',
  bg: 'Това може да са спешни симптоми. Моля, обадете се на 112. Приложението не предоставя спешна помощ.',
  ro: 'Acestea pot fi simptome de urgență. Vă rugăm să sunați la 112. Aplicația nu oferă asistență de urgență.',
  ar: 'قد تكون هذه أعراضًا طارئة. يُرجى الاتصال بالرقم 112. لا يقدم هذا التطبيق رعاية طارئة.',
};

function normalizeForDetection(input: string): string {
  return input.toLocaleLowerCase('en').normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i');
}

export function detectEmergency(input: string, locale: AppointmentAssistantLocale): boolean {
  const normalized = normalizeForDetection(input);
  return EMERGENCY_PATTERNS[locale].some(
    ({ match, denied }) => match.test(normalized) && !denied.test(normalized),
  );
}

export function emergencyGuidance(locale: AppointmentAssistantLocale): string {
  return EMERGENCY_GUIDANCE[locale];
}
