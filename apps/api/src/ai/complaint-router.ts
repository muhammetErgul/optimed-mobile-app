import type { AiLocale } from '@optimed/shared';

export interface ComplaintRoute {
  slug: string;
  reason: Record<AiLocale, string>;
}

interface RouteRule {
  slug: string;
  pattern: RegExp;
  reason: Record<AiLocale, string>;
}

const ROUTE_RULES: readonly RouteRule[] = [
  {
    slug: 'kardiyoloji',
    pattern: /kalp|carpinti|tansiyon|ritim|blood pressure|palpitation|heart/i,
    reason: {
      tr: 'Kalp ve tansiyon şikâyetleri için değerlendirme bölümü.',
      en: 'Recommended department for heart and blood pressure concerns.',
      bg: 'Подходящо отделение при сърдечни оплаквания и кръвно налягане.',
      ro: 'Departament recomandat pentru probleme cardiace și tensiune.',
      ar: 'القسم المناسب لمشكلات القلب وضغط الدم.',
    },
  },
  {
    slug: 'kbb',
    pattern: /kulak|bogaz|burun|sinus|bademcik|isitm|ear|throat|nose|sinus|hearing/i,
    reason: {
      tr: 'Kulak, burun ve boğaz şikâyetleri için ilgili poliklinik.',
      en: 'Relevant clinic for ear, nose, and throat complaints.',
      bg: 'Подходящо отделение за оплаквания на уши, нос и гърло.',
      ro: 'Secția potrivită pentru afecțiuni ORL.',
      ar: 'العيادة المناسبة لشكاوى الأنف والأذن والحنجرة.',
    },
  },
  {
    slug: 'goz',
    pattern: /goz|gorme|bulanik|miyop|eye|vision|blurry/i,
    reason: {
      tr: 'Göz ve görme şikâyetleri için ilgili poliklinik.',
      en: 'Relevant clinic for eye and vision concerns.',
      bg: 'Подходящо отделение за очни оплаквания.',
      ro: 'Secția potrivită pentru afecțiuni oftalmologice.',
      ar: 'العيادة المناسبة لشكاوى العين والرؤية.',
    },
  },
  {
    slug: 'ortopedi',
    pattern: /diz|eklem|bel|omuz|ayak|kirik|burkul|kas|knee|joint|shoulder|ankle|sprain|back pain/i,
    reason: {
      tr: 'Kas-iskelet ve eklem şikâyetleri için ilgili poliklinik.',
      en: 'Relevant clinic for joint, muscle, and musculoskeletal concerns.',
      bg: 'Подходящо отделение за стави и опорно-двигателен апарат.',
      ro: 'Secția potrivită pentru articulații și sistemul locomotor.',
      ar: 'العيادة المناسبة لآلام المفاصل والعظام.',
    },
  },
  {
    slug: 'dermatoloji',
    pattern: /cilt|deri|kasinti|dokuntu|egzama|akne|skin|rash|itch|acne|eczema/i,
    reason: {
      tr: 'Cilt ve deri şikâyetleri için ilgili poliklinik.',
      en: 'Relevant clinic for skin concerns.',
      bg: 'Подходящо отделение за кожни оплаквания.',
      ro: 'Secția potrivită pentru probleme dermatologice.',
      ar: 'العيادة المناسبة لشكاوى الجلد.',
    },
  },
  {
    slug: 'noroloji',
    pattern: /bas agri|migren|bas donme|uyusma|headache|migraine|dizz|numb/i,
    reason: {
      tr: 'Baş ağrısı ve sinir sistemi şikâyetleri için ilgili poliklinik.',
      en: 'Relevant clinic for headache, dizziness, and nerve concerns.',
      bg: 'Подходящо отделение при главоболие и световъртеж.',
      ro: 'Secția potrivită pentru cefalee și amețeli.',
      ar: 'العيادة المناسبة للصداع والدوخة.',
    },
  },
  {
    slug: 'cocuk-sagligi',
    pattern: /cocuk|bebek|pediatr|child|baby|kid|infant/i,
    reason: {
      tr: 'Çocuk ve bebek sağlığı takibi için ilgili poliklinik.',
      en: 'Relevant clinic for child and pediatric care.',
      bg: 'Подходящо отделение за детско здраве.',
      ro: 'Secția potrivită pentru copii.',
      ar: 'العيادة المناسبة لصحة الأطفال.',
    },
  },
  {
    slug: 'kadin-dogum',
    pattern: /gebelik|hamile|kadin|adet|jinek|pregnan|gynec|women/i,
    reason: {
      tr: 'Kadın sağlığı ve gebelik takibi için ilgili poliklinik.',
      en: 'Relevant clinic for women’s health and pregnancy care.',
      bg: 'Подходящо отделение за женско здраве.',
      ro: 'Secția potrivită pentru sănătatea femeii.',
      ar: 'العيادة المناسبة لصحة المرأة والحمل.',
    },
  },
  {
    slug: 'genel-cerrahi',
    pattern: /fitik|safra|apand|cerrahi|hernia|surgery|gallbladder/i,
    reason: {
      tr: 'Cerrahi değerlendirme gerektirebilen konular için poliklinik.',
      en: 'Relevant clinic for surgical evaluation.',
      bg: 'Подходящо отделение за хирургична преценка.',
      ro: 'Secția potrivită pentru evaluare chirurgicală.',
      ar: 'العيادة المناسبة للتقييم الجراحي.',
    },
  },
  {
    slug: 'dahiliye',
    pattern: /ates|halsizlik|yorgunluk|mide|karin|seker|kontrol|check|fever|fatigue|stomach|tired/i,
    reason: {
      tr: 'Genel şikâyetler ve ilk değerlendirme için dahiliye polikliniği.',
      en: 'Internal medicine is a good starting point for general symptoms or checkups.',
      bg: 'Вътрешни болести е подходяща начална точка за общи симптоми.',
      ro: 'Medicina internă este potrivită pentru simptome generale sau controale.',
      ar: 'الطب الباطني نقطة بداية مناسبة للأعراض العامة أو الفحوصات.',
    },
  },
];

const FOLLOW_UP_QUESTIONS: Record<AiLocale, readonly string[]> = {
  tr: [
    'Hangi şubeyi (Çerkezköy, Çorlu, Kapaklı) tercih edersiniz?',
    'Şikâyetiniz kaç gündür devam ediyor?',
    'Sabah mı yoksa öğleden sonra mı uygun olursunuz?',
  ],
  en: [
    'Which branch do you prefer (Çerkezköy, Çorlu, Kapaklı)?',
    'How many days have you noticed this concern?',
    'Do you prefer a morning or afternoon slot?',
  ],
  bg: [
    'Кой филиал предпочитате (Черкезкьой, Чорлу, Капаклъ)?',
    'От колко дни имате това оплакване?',
    'Сутрин или следобед ви е по-удобно?',
  ],
  ro: [
    'Ce filială preferați (Çerkezköy, Çorlu, Kapaklı)?',
    'De câte zile aveți acest disconfort?',
    'Preferiți dimineața sau după-amiaza?',
  ],
  ar: [
    'أي فرع تفضل (تشيركيزكوي، تشورلو، كاباكلي)؟',
    'منذ كم يوم بدأت هذه الشكوى؟',
    'هل تفضل موعدًا صباحيًا أم مسائيًا؟',
  ],
};

function normalizeForMatch(text: string): string {
  return text.toLocaleLowerCase('en').normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i');
}

export function routeComplaintToDepartments(text: string, maxResults = 3): ComplaintRoute[] {
  const normalized = normalizeForMatch(text);
  const matches: ComplaintRoute[] = [];
  for (const rule of ROUTE_RULES) {
    if (rule.pattern.test(normalized)) {
      matches.push({ slug: rule.slug, reason: rule.reason });
      if (matches.length >= maxResults) break;
    }
  }
  return matches;
}

export function defaultFollowUpQuestions(locale: AiLocale): string[] {
  return [...FOLLOW_UP_QUESTIONS[locale]];
}
