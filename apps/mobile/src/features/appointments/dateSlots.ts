import { i18n } from '@/i18n/core';

const SUNDAY_UTC_DAY = 0;
const DEFAULT_UPCOMING_COUNT = 7;
const ISTANBUL_OFFSET_MS = 3 * 60 * 60 * 1000;
const CLINIC_CLOSE_LOCAL_HOUR = 17;

type CalendarLocaleKey = 'tr' | 'en' | 'ar' | 'bg' | 'ro';

interface CalendarNames {
  readonly monthsShort: readonly string[];
  readonly monthsFullUpper: readonly string[];
  readonly daysShort: readonly string[];
}

const CALENDAR_BY_LOCALE: Record<CalendarLocaleKey, CalendarNames> = {
  tr: {
    monthsShort: [
      'Oca',
      'Şub',
      'Mar',
      'Nis',
      'May',
      'Haz',
      'Tem',
      'Ağu',
      'Eyl',
      'Eki',
      'Kas',
      'Ara',
    ],
    monthsFullUpper: [
      'OCAK',
      'ŞUBAT',
      'MART',
      'NİSAN',
      'MAYIS',
      'HAZİRAN',
      'TEMMUZ',
      'AĞUSTOS',
      'EYLÜL',
      'EKİM',
      'KASIM',
      'ARALIK',
    ],
    daysShort: ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'],
  },
  en: {
    monthsShort: [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ],
    monthsFullUpper: [
      'JANUARY',
      'FEBRUARY',
      'MARCH',
      'APRIL',
      'MAY',
      'JUNE',
      'JULY',
      'AUGUST',
      'SEPTEMBER',
      'OCTOBER',
      'NOVEMBER',
      'DECEMBER',
    ],
    daysShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  },
  ar: {
    monthsShort: [
      'يناير',
      'فبراير',
      'مارس',
      'أبريل',
      'مايو',
      'يونيو',
      'يوليو',
      'أغسطس',
      'سبتمبر',
      'أكتوبر',
      'نوفمبر',
      'ديسمبر',
    ],
    monthsFullUpper: [
      'يناير',
      'فبراير',
      'مارس',
      'أبريل',
      'مايو',
      'يونيو',
      'يوليو',
      'أغسطس',
      'سبتمبر',
      'أكتوبر',
      'نوفمبر',
      'ديسمبر',
    ],
    daysShort: ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'],
  },
  bg: {
    monthsShort: [
      'Яну',
      'Фев',
      'Мар',
      'Апр',
      'Май',
      'Юни',
      'Юли',
      'Авг',
      'Сеп',
      'Окт',
      'Ное',
      'Дек',
    ],
    monthsFullUpper: [
      'ЯНУАРИ',
      'ФЕВРУАРИ',
      'МАРТ',
      'АПРИЛ',
      'МАЙ',
      'ЮНИ',
      'ЮЛИ',
      'АВГУСТ',
      'СЕПТЕМВРИ',
      'ОКТОМВРИ',
      'НОЕМВРИ',
      'ДЕКЕМВРИ',
    ],
    daysShort: ['Нед', 'Пон', 'Вто', 'Сря', 'Чет', 'Пет', 'Съб'],
  },
  ro: {
    monthsShort: [
      'Ian',
      'Feb',
      'Mar',
      'Apr',
      'Mai',
      'Iun',
      'Iul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ],
    monthsFullUpper: [
      'IANUARIE',
      'FEBRUARIE',
      'MARTIE',
      'APRILIE',
      'MAI',
      'IUNIE',
      'IULIE',
      'AUGUST',
      'SEPTEMBRIE',
      'OCTOMBRIE',
      'NOIEMBRIE',
      'DECEMBRIE',
    ],
    daysShort: ['Dum', 'Lun', 'Mar', 'Mie', 'Joi', 'Vin', 'Sâm'],
  },
};

function getCalendar(locale?: string): CalendarNames {
  const code = (locale ?? i18n.language ?? 'tr').slice(0, 2) as CalendarLocaleKey;
  return CALENDAR_BY_LOCALE[code] ?? CALENDAR_BY_LOCALE.tr;
}

export interface ClinicDayOption {
  /** YYYY-MM-DD */
  isoDate: string;
  label: string;
  dayNumber: number;
  weekdayUpper: string;
  monthYearUpper: string;
}

/**
 * Generates the next `count` non-Sunday clinic days starting from `from` (in Turkey UTC+3).
 */
export function buildUpcomingClinicDays(
  from: Date = new Date(),
  count: number = DEFAULT_UPCOMING_COUNT,
  locale?: string,
): ClinicDayOption[] {
  const cal = getCalendar(locale);
  const result: ClinicDayOption[] = [];
  const cursor = new Date(from.getTime() + ISTANBUL_OFFSET_MS);
  if (cursor.getUTCHours() >= CLINIC_CLOSE_LOCAL_HOUR) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  cursor.setUTCHours(0, 0, 0, 0);

  while (result.length < count) {
    if (cursor.getUTCDay() !== SUNDAY_UTC_DAY) {
      const isoDate = cursor.toISOString().slice(0, 10);
      const dayNum = cursor.getUTCDate();
      const month = cal.monthsShort[cursor.getUTCMonth()] ?? '';
      const monthFull = cal.monthsFullUpper[cursor.getUTCMonth()] ?? '';
      const weekday = cal.daysShort[cursor.getUTCDay()] ?? '';
      result.push({
        isoDate,
        label: `${dayNum} ${month} ${weekday}`,
        dayNumber: dayNum,
        weekdayUpper: weekday.toUpperCase(),
        monthYearUpper: `${monthFull} ${cursor.getUTCFullYear()}`,
      });
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return result;
}

/** Formats an ISO datetime in Turkey local clinic time (UTC+3) as `HH:mm`. */
export function formatSlotTimeTr(isoDateTime: string): string {
  const shifted = new Date(new Date(isoDateTime).getTime() + ISTANBUL_OFFSET_MS);
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/** Formats an ISO datetime in Turkey local clinic time (UTC+3) localized to active language. */
export function formatAppointmentDateTimeTr(isoDateTime: string, locale?: string): string {
  const cal = getCalendar(locale);
  const shifted = new Date(new Date(isoDateTime).getTime() + ISTANBUL_OFFSET_MS);
  const day = shifted.getUTCDate();
  const month = cal.monthsShort[shifted.getUTCMonth()] ?? '';
  const year = shifted.getUTCFullYear();
  return `${day} ${month} ${year} • ${formatSlotTimeTr(isoDateTime)}`;
}

/** Formats short badge date e.g. `15 Ara` / `15 Dec`. */
export function formatShortDayMonthTr(isoDateTime: string, locale?: string): string {
  const cal = getCalendar(locale);
  const shifted = new Date(new Date(isoDateTime).getTime() + ISTANBUL_OFFSET_MS);
  const day = shifted.getUTCDate();
  const month = cal.monthsShort[shifted.getUTCMonth()] ?? '';
  return `${day} ${month}`;
}

export function createIdempotencyKey(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `apt-${Date.now().toString(36)}-${rand}`;
}

export function formatDoctorDisplayName(
  title: string | null | undefined,
  fullName: string,
): string {
  const cleanName = fullName.replace(/^Dr\.\s+/i, '');
  return [title, cleanName].filter(Boolean).join(' ');
}
