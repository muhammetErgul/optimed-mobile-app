import { z } from 'zod';
import type { WhatsappUnitName } from './whatsapp';

export const SUPPORTED_LOCALES = ['tr', 'en', 'ar', 'bg', 'ro'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export interface LocalizedTextEntry {
  title?: string;
  description?: string;
  body?: string;
}

export const localizedTextEntrySchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().min(1).max(1500).optional(),
  body: z.string().trim().min(1).max(6000).optional(),
});

/**
 * Zod 4 partial record so CMS/admin payloads may omit any subset of locales.
 * Turkish remains the base column value on DB rows.
 */
export const translationsMapSchema = z.partialRecord(
  z.enum(SUPPORTED_LOCALES),
  localizedTextEntrySchema,
);
export type TranslationsMap = z.infer<typeof translationsMapSchema>;

const SUPPORTED_SET: ReadonlySet<string> = new Set(SUPPORTED_LOCALES);

/**
 * Parses an HTTP `Accept-Language` header or locale tag (`en-US`, `bg`, `ro-RO`, etc.)
 * and returns the first supported locale, falling back to `'tr'`.
 */
export function resolveLocale(headerOrCode?: string | null): SupportedLocale {
  if (!headerOrCode) return 'tr';
  const candidates = headerOrCode
    .split(',')
    .map((part) => part.split(';')[0]?.trim().toLowerCase() ?? '')
    .filter(Boolean);

  for (const tag of candidates) {
    const base = tag.split('-')[0] ?? '';
    if (SUPPORTED_SET.has(base)) {
      return base as SupportedLocale;
    }
  }
  return 'tr';
}

export function resolveLocalizedField(
  translations: unknown,
  locale: SupportedLocale,
  field: keyof LocalizedTextEntry,
  fallback: string,
): string {
  if (locale === 'tr' || !translations || typeof translations !== 'object') {
    return fallback;
  }
  const byLocale = (translations as Record<string, unknown>)[locale];
  if (!byLocale || typeof byLocale !== 'object') {
    return fallback;
  }
  const candidate = (byLocale as Record<string, unknown>)[field];
  if (typeof candidate === 'string' && candidate.trim().length > 0) {
    return candidate;
  }
  return fallback;
}

export const DEPARTMENT_TRANSLATIONS: Record<string, Record<SupportedLocale, string>> = {
  'acil-servis': {
    tr: 'Acil Servis',
    en: 'Emergency Department',
    ar: 'قسم الطوارئ',
    bg: 'Спешно отделение',
    ro: 'Urgențe',
  },
  'agiz-dis-sagligi': {
    tr: 'Ağız ve Diş Sağlığı',
    en: 'Oral and Dental Health',
    ar: 'صحة الفم والأسنان',
    bg: 'Дентална медицина',
    ro: 'Stomatologie',
  },
  'anestezi-reanimasyon': {
    tr: 'Anestezi & Reanimasyon',
    en: 'Anesthesiology & Reanimation',
    ar: 'التخدير والإنعاش',
    bg: 'Анестезиология и реанимация',
    ro: 'Anestezie și Terapie Intensivă',
  },
  'beslenme-diyetetik': {
    tr: 'Beslenme ve Diyetetik',
    en: 'Nutrition and Dietetics',
    ar: 'التغذية والحميات',
    bg: 'Хранене и диететика',
    ro: 'Nutriție și Dietetică',
  },
  'beyin-omurilik-sinir-cerrahisi': {
    tr: 'Beyin, Omurilik ve Sinir Cerrahisi',
    en: 'Neurosurgery',
    ar: 'جراحة المخ والأعصاب',
    bg: 'Неврохирургия',
    ro: 'Neurochirurgie',
  },
  'check-up': {
    tr: 'Check – Up',
    en: 'Check-Up',
    ar: 'الفحص الطبي الشامل',
    bg: 'Профилактичен преглед (Check-Up)',
    ro: 'Check-Up',
  },
  'cildiye-dermatoloji': {
    tr: 'Cildiye (Dermatoloji)',
    en: 'Dermatology',
    ar: 'الأمراض الجلدية',
    bg: 'Дерматология',
    ro: 'Dermatologie',
  },
  'cocuk-cerrahisi': {
    tr: 'Çocuk Cerrahisi',
    en: 'Pediatric Surgery',
    ar: 'جراحة الأطفال',
    bg: 'Детска хирургия',
    ro: 'Chirurgie Pediatrică',
  },
  'cocuk-sagligi-hastaliklari': {
    tr: 'Çocuk Sağlığı ve Hastalıkları',
    en: 'Pediatrics',
    ar: 'طب الأطفال',
    bg: 'Педиатрия',
    ro: 'Pediatrie',
  },
  'cocuk-sagligi': {
    tr: 'Çocuk Sağlığı',
    en: 'Pediatrics',
    ar: 'طب الأطفال',
    bg: 'Педиатрия',
    ro: 'Pediatrie',
  },
  'eeg-emg': {
    tr: 'EEG – EMG',
    en: 'EEG – EMG',
    ar: 'تخطيط الدماغ والعضلات (EEG-EMG)',
    bg: 'ЕЕГ – ЕМГ',
    ro: 'EEG – EMG',
  },
  endoskopi: {
    tr: 'Endoskopi',
    en: 'Endoscopy',
    ar: 'التنظير الداخلي',
    bg: 'Ендоскопия',
    ro: 'Endoscopie',
  },
  'enfeksiyon-hastaliklari-klinik-mikrobiyoloji': {
    tr: 'Enfeksiyon Hastalıkları ve Klinik Mikrobiyoloji',
    en: 'Infectious Diseases & Clinical Microbiology',
    ar: 'الأمراض المعدية والأحياء الدقيقة السريرية',
    bg: 'Инфекциозни болести и клинична микробиология',
    ro: 'Boli Infecțioase și Microbiologie Clinică',
  },
  'estetik-plastik-rekonstruktif-cerrahi': {
    tr: 'Estetik, Plastik ve Rekonstrüktif Cerrahi',
    en: 'Aesthetic, Plastic & Reconstructive Surgery',
    ar: 'الجراحة التجميلية والترميمية',
    bg: 'Пластична, реконструктивна и естетична хирургия',
    ro: 'Chirurgie Plastică, Estetică și Reconstructivă',
  },
  'evde-saglik-hizmetleri': {
    tr: 'Evde Sağlık Hizmetleri',
    en: 'Home Healthcare Services',
    ar: 'خدمات الرعاية الصحية المنزلية',
    bg: 'Домашни здравни грижи',
    ro: 'Îngrijiri Medicale la Domiciliu',
  },
  'fizik-tedavi-rehabilitasyon': {
    tr: 'Fizik Tedavi ve Rehabilitasyon',
    en: 'Physical Therapy and Rehabilitation',
    ar: 'العلاج الطبيعي والتأهيل',
    bg: 'Физикална терапия и рехабилитация',
    ro: 'Fizioterapie și Recuperare Medicală',
  },
  'genel-cerrahi': {
    tr: 'Genel Cerrahi',
    en: 'General Surgery',
    ar: 'الجراحة العامة',
    bg: 'Обща хирургия',
    ro: 'Chirurgie Generală',
  },
  'genel-yogun-bakim': {
    tr: 'Genel Yoğun Bakım',
    en: 'General Intensive Care Unit',
    ar: 'العناية المركزة العامة',
    bg: 'Общо интензивно отделение',
    ro: 'Terapie Intensivă Generală',
  },
  'girisimsel-radyoloji': {
    tr: 'Girişimsel Radyoloji',
    en: 'Interventional Radiology',
    ar: 'الأشعة التداخلية',
    bg: 'Интервенционална рентгенология',
    ro: 'Radiologie Intervențională',
  },
  'gogus-hastaliklari': {
    tr: 'Göğüs Hastalıkları',
    en: 'Pulmonology',
    ar: 'أمراض الصدر والرئة',
    bg: 'Пулмология',
    ro: 'Pneumologie',
  },
  'goz-hastaliklari': {
    tr: 'Göz Hastalıkları',
    en: 'Ophthalmology',
    ar: 'طب العيون',
    bg: 'Офталмология',
    ro: 'Oftalmologie',
  },
  'ic-hastaliklari-dahiliye': {
    tr: 'İç Hastalıkları (Dahiliye)',
    en: 'Internal Medicine',
    ar: 'الطب الباطني',
    bg: 'Вътрешни болести',
    ro: 'Medicină Internă',
  },
  dahiliye: {
    tr: 'Dahiliye',
    en: 'Internal Medicine',
    ar: 'الطب الباطني',
    bg: 'Вътрешни болести',
    ro: 'Medicină Internă',
  },
  'kadin-hastaliklari-dogum': {
    tr: 'Kadın Hastalıkları & Doğum',
    en: 'Obstetrics & Gynecology',
    ar: 'أمراض النساء والتوليد',
    bg: 'Акушерство и гинекология',
    ro: 'Obstetrică și Ginecologie',
  },
  'kadin-dogum': {
    tr: 'Kadın Hastalıkları ve Doğum',
    en: 'Obstetrics & Gynecology',
    ar: 'أمراض النساء والتوليد',
    bg: 'Акушерство и гинекология',
    ro: 'Obstetrică și Ginecologie',
  },
  'kalp-damar-cerrahisi': {
    tr: 'Kalp & Damar Cerrahisi',
    en: 'Cardiovascular Surgery',
    ar: 'جراحة القلب والأوعية الدموية',
    bg: 'Сърдечно-съдова хирургия',
    ro: 'Chirurgie Cardiovasculară',
  },
  kardiyoloji: {
    tr: 'Kardiyoloji',
    en: 'Cardiology',
    ar: 'أمراض القلب',
    bg: 'Кардиология',
    ro: 'Cardiologie',
  },
  'koroner-yogun-bakim': {
    tr: 'Koroner Yoğun Bakım',
    en: 'Coronary Intensive Care Unit',
    ar: 'العناية المركزة القلبية',
    bg: 'Коронарно интензивно отделение',
    ro: 'Terapie Intensivă Coronariană',
  },
  'kulak-burun-bogaz': {
    tr: 'Kulak Burun Boğaz',
    en: 'Ear, Nose & Throat (ENT)',
    ar: 'الأنف والأذن والحنجرة',
    bg: 'Уши, нос, гърло (УНГ)',
    ro: 'ORL',
  },
  laboratuvar: {
    tr: 'Laboratuvar',
    en: 'Laboratory',
    ar: 'المختبر',
    bg: 'Лаборатория',
    ro: 'Laborator',
  },
  noroloji: {
    tr: 'Nöroloji',
    en: 'Neurology',
    ar: 'طب الأعصاب',
    bg: 'Неврология',
    ro: 'Neurologie',
  },
  'nukleer-tip': {
    tr: 'Nükleer Tıp',
    en: 'Nuclear Medicine',
    ar: 'الطب النووي',
    bg: 'Нуклеарна медицина',
    ro: 'Medicină Nucleară',
  },
  'obezite-metabolik-cerrahi': {
    tr: 'Obezite ve Metabolik Cerrahi',
    en: 'Obesity and Metabolic Surgery',
    ar: 'جراحة السمنة والأيض',
    bg: 'Бариатрична и метаболитна хирургия',
    ro: 'Chirurgie Bariatrică și Metabolică',
  },
  odyoloji: {
    tr: 'Odyoloji',
    en: 'Audiology',
    ar: 'السمعيات',
    bg: 'Аудиология',
    ro: 'Audiologie',
  },
  'ortopedi-travmatoloji': {
    tr: 'Ortopedi ve Travmatoloji',
    en: 'Orthopedics & Traumatology',
    ar: 'جراحة العظام والكسور',
    bg: 'Ортопедия и травматология',
    ro: 'Ortopedie și Traumatologie',
  },
  ortopedi: {
    tr: 'Ortopedi',
    en: 'Orthopedics',
    ar: 'جراحة العظام',
    bg: 'Ортопедия',
    ro: 'Ortopedie',
  },
  'ozon-tedavi': {
    tr: 'Ozon Tedavi',
    en: 'Ozone Therapy',
    ar: 'العلاج بالأوزون',
    bg: 'Озонотерапия',
    ro: 'Ozonoterapie',
  },
  perinatoloji: {
    tr: 'Perinatoloji',
    en: 'Perinatology',
    ar: 'طب الأمومة والجنين',
    bg: 'Перинатология',
    ro: 'Perinatologie',
  },
  podoloji: {
    tr: 'Podoloji',
    en: 'Podiatry',
    ar: 'طب القدم',
    bg: 'Подология',
    ro: 'Podologie',
  },
  psikiyatri: {
    tr: 'Psikiyatri',
    en: 'Psychiatry',
    ar: 'الطب النفسي',
    bg: 'Психиатрия',
    ro: 'Psihiatrie',
  },
  'psikolog-klinik': {
    tr: 'Psikolog (Klinik)',
    en: 'Clinical Psychology',
    ar: 'علم النفس السريري',
    bg: 'Клинична психология',
    ro: 'Psihologie Clinică',
  },
  'radyasyon-onkolojisi': {
    tr: 'Radyasyon Onkolojisi',
    en: 'Radiation Oncology',
    ar: 'علاج الأورام بالإشعاع',
    bg: 'Лъчетерапия',
    ro: 'Radioterapie',
  },
  radyoloji: {
    tr: 'Radyoloji',
    en: 'Radiology',
    ar: 'الأشعة',
    bg: 'Рентгенология',
    ro: 'Radiologie',
  },
  bashekim: {
    tr: 'Başhekim',
    en: 'Chief Physician',
    ar: 'كبير الأطباء',
    bg: 'Главен лекар',
    ro: 'Medic Șef',
  },
  'tibbi-onkoloji': {
    tr: 'Tıbbi Onkoloji',
    en: 'Medical Oncology',
    ar: 'طب الأورام',
    bg: 'Медицинска онкология',
    ro: 'Oncologie Medicală',
  },
  uroloji: {
    tr: 'Üroloji',
    en: 'Urology',
    ar: 'المسالك البولية',
    bg: 'Урология',
    ro: 'Urologie',
  },
  'uyku-bozuklugu-tedavisi': {
    tr: 'Uyku Bozukluğu Tedavisi',
    en: 'Sleep Disorders Clinic',
    ar: 'علاج اضطرابات النوم',
    bg: 'Лечение на нарушения на съня',
    ro: 'Tulburări de Somn',
  },
  'varis-merkezi': {
    tr: 'Varis Merkezi',
    en: 'Varicose Vein Center',
    ar: 'مركز الدوالي',
    bg: 'Център за разширени вени',
    ro: 'Centru de Varice',
  },
  'yenidogan-yogun-bakim-unitesi': {
    tr: 'Yenidoğan Yoğun Bakım Ünitesi',
    en: 'Neonatal Intensive Care Unit (NICU)',
    ar: 'العناية المركزة لحديثي الولادة',
    bg: 'Неонатологично интензивно отделение',
    ro: 'Terapie Intensivă Neonatală',
  },
};

export function localizeDepartmentName(
  slug: string,
  fallbackName: string,
  locale: SupportedLocale = 'tr',
): string {
  if (locale === 'tr') return fallbackName;
  const entry = DEPARTMENT_TRANSLATIONS[slug.trim().toLowerCase()];
  return entry?.[locale] ?? fallbackName;
}

const DOCTOR_TITLE_TRANSLATIONS: Record<string, Record<SupportedLocale, string>> = {
  'uzm. dr.': {
    tr: 'Uzm. Dr.',
    en: 'Spec. Dr.',
    ar: 'د. أخصائي',
    bg: 'Спец. д-р',
    ro: 'Dr. Spec.',
  },
  'op. dr.': {
    tr: 'Op. Dr.',
    en: 'Surg. Dr.',
    ar: 'د. جراح',
    bg: 'Хир. д-р',
    ro: 'Dr. Chir.',
  },
  'prof. dr.': {
    tr: 'Prof. Dr.',
    en: 'Prof. Dr.',
    ar: 'أ. د.',
    bg: 'Проф. д-р',
    ro: 'Prof. Dr.',
  },
  'doç. dr.': {
    tr: 'Doç. Dr.',
    en: 'Assoc. Prof. Dr.',
    ar: 'أ. م. د.',
    bg: 'Доц. д-р',
    ro: 'Conf. Dr.',
  },
  'yrd. doç. dr.': {
    tr: 'Yrd. Doç. Dr.',
    en: 'Asst. Prof. Dr.',
    ar: 'أ. مساعد د.',
    bg: 'Гл. ас. д-р',
    ro: 'Asist. Univ. Dr.',
  },
  'dr.': {
    tr: 'Dr.',
    en: 'Dr.',
    ar: 'د.',
    bg: 'Д-р',
    ro: 'Dr.',
  },
  'dyt.': {
    tr: 'Dyt.',
    en: 'Dietitian',
    ar: 'أخصائي تغذية',
    bg: 'Диетолог',
    ro: 'Dietetician',
  },
  'psk.': {
    tr: 'Psk.',
    en: 'Psychologist',
    ar: 'أخصائي نفسي',
    bg: 'Психолог',
    ro: 'Psiholog',
  },
  'dt.': {
    tr: 'Dt.',
    en: 'Dentist',
    ar: 'طبيب أسنان',
    bg: 'Д-р по дентална медицина',
    ro: 'Dr. Stomatolog',
  },
  podolog: {
    tr: 'Podolog',
    en: 'Podiatrist',
    ar: 'أخصائي قدم',
    bg: 'Подолог',
    ro: 'Podolog',
  },
};

export function localizeDoctorTitle(
  title: string | null | undefined,
  locale: SupportedLocale = 'tr',
): string | null {
  if (!title) return null;
  if (locale === 'tr') return title;
  const key = title.trim().toLocaleLowerCase('tr-TR');
  return DOCTOR_TITLE_TRANSLATIONS[key]?.[locale] ?? title;
}

const HOSPITAL_TITLE_TRANSLATIONS: Record<string, Record<SupportedLocale, string>> = {
  cerkezkoy: {
    tr: 'Özel Optimed Çerkezköy Hastanesi',
    en: 'Optimed Çerkezköy Hospital',
    ar: 'مستشفى أوبتيميد تشيركيزكوي',
    bg: 'Болница Оптимед Черкезкьой',
    ro: 'Spitalul Optimed Çerkezköy',
  },
  corlu: {
    tr: 'Optimed International Çorlu Hastanesi',
    en: 'Optimed International Çorlu Hospital',
    ar: 'مستشفى أوبتيميد الدولي تشورلو',
    bg: 'Международна болница Оптимед Чорлу',
    ro: 'Spitalul Internațional Optimed Çorlu',
  },
  kapakli: {
    tr: 'Özel Optimed Kapaklı Hastanesi',
    en: 'Optimed Kapaklı Hospital',
    ar: 'مستشفى أوبتيميد كاباكلي',
    bg: 'Болница Оптимед Капаклъ',
    ro: 'Spitalul Optimed Kapaklı',
  },
};

export function localizeHospitalTitle(
  code: string,
  fallbackName: string,
  locale: SupportedLocale = 'tr',
): string {
  const entry = HOSPITAL_TITLE_TRANSLATIONS[code.trim().toLowerCase()];
  return entry?.[locale] ?? fallbackName;
}

const WHATSAPP_DEFAULT_BRANCH: Record<SupportedLocale, string> = {
  tr: 'Optimed Sağlık Grubu',
  en: 'Optimed Healthcare Group',
  ar: 'مجموعة أوبتيميد الصحية',
  bg: 'Здравна група Оптимед',
  ro: 'Grupul Medical Optimed',
};

const WHATSAPP_TEMPLATES: Record<SupportedLocale, Record<WhatsappUnitName, string>> = {
  tr: {
    appointment: 'Merhaba, {{branch}} poliklinik randevu birimi hakkında bilgi almak istiyorum.',
    results: 'Merhaba, {{branch}} tetkik ve rapor sonuç süreci hakkında bilgi almak istiyorum.',
    checkup: 'Merhaba, {{branch}} Check-Up paketleri ve kampanyalar hakkında bilgi almak istiyorum.',
    corporate:
      'Merhaba, {{branch}} anlaşmalı kurumlar ve özel sağlık sigortası işlemleri hakkında danışmak istiyorum.',
    international: 'Merhaba, {{branch}} uluslararası hasta birimi ile iletişime geçmek istiyorum.',
    patient_rights:
      'Merhaba, {{branch}} hasta iletişimi ve görüş/öneri birimi ile görüşmek istiyorum.',
  },
  en: {
    appointment: 'Hello, I would like information about outpatient appointments at {{branch}}.',
    results: 'Hello, I would like information about test and report results at {{branch}}.',
    checkup: 'Hello, I would like information about Check-Up packages and campaigns at {{branch}}.',
    corporate:
      'Hello, I would like to ask about contracted organizations and private health insurance at {{branch}}.',
    international: 'Hello, I would like to contact the international patient desk at {{branch}}.',
    patient_rights:
      'Hello, I would like to reach patient relations and feedback services at {{branch}}.',
  },
  ar: {
    appointment: 'مرحباً، أود الحصول على معلومات حول مواعيد العيادات الخارجية في {{branch}}.',
    results: 'مرحباً، أود الاستفسار عن نتائج الفحوصات والتقارير في {{branch}}.',
    checkup: 'مرحباً، أود الحصول على معلومات حول باقات الفحص الشامل والعروض في {{branch}}.',
    corporate: 'مرحباً، أود الاستفسار عن المؤسسات المتعاقدة والتأمين الصحي الخاص في {{branch}}.',
    international: 'مرحباً، أود التواصل مع وحدة المرضى الدوليين في {{branch}}.',
    patient_rights: 'مرحباً، أود التواصل مع وحدة علاقات المرضى والمقترحات في {{branch}}.',
  },
  bg: {
    appointment: 'Здравейте, бих искал информация за записване на преглед в {{branch}}.',
    results: 'Здравейте, бих искал информация за резултатите от изследвания в {{branch}}.',
    checkup: 'Здравейте, бих искал информация за Check-Up пакетите и кампаниите в {{branch}}.',
    corporate:
      'Здравейте, бих искал информация за договорните институции и частните здравни застраховки в {{branch}}.',
    international: 'Здравейте, бих искал да се свържа с международния отдел в {{branch}}.',
    patient_rights:
      'Здравейте, бих искал да се свържа с отдел „Връзки с пациенти и препоръки“ в {{branch}}.',
  },
  ro: {
    appointment: 'Bună ziua, doresc informații despre programările în ambulatoriu la {{branch}}.',
    results: 'Bună ziua, doresc informații despre rezultatele analizelor și rapoartelor la {{branch}}.',
    checkup: 'Bună ziua, doresc informații despre pachetele Check-Up și campanii la {{branch}}.',
    corporate:
      'Bună ziua, doresc informații despre companiile partenere și asigurările private la {{branch}}.',
    international: 'Bună ziua, doresc să contactez departamentul de pacienți internaționali la {{branch}}.',
    patient_rights:
      'Bună ziua, doresc să contactez departamentul de relații cu pacienții și sugestii la {{branch}}.',
  },
};

export function buildLocalizedWhatsappMessage(
  unit: WhatsappUnitName,
  hospitalCode?: string | null,
  locale: SupportedLocale = 'tr',
): string {
  const code = hospitalCode?.trim().toLowerCase() ?? '';
  const branch = code
    ? localizeHospitalTitle(code, WHATSAPP_DEFAULT_BRANCH[locale], locale)
    : WHATSAPP_DEFAULT_BRANCH[locale];
  return WHATSAPP_TEMPLATES[locale][unit].replace('{{branch}}', branch);
}
