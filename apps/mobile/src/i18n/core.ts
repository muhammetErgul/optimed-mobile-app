import i18n from 'i18next';
import { ar } from './locales/ar';
import { bg } from './locales/bg';
import { en } from './locales/en';
import { ro } from './locales/ro';
import { tr, type Resources } from './locales/tr';

export const DEFAULT_LANGUAGE = 'tr';
export const SUPPORTED_LANGUAGES = ['tr', 'en', 'ar', 'bg', 'ro'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  tr: 'Türkçe',
  en: 'English',
  ar: 'العربية',
  bg: 'Български',
  ro: 'Română',
};

export const I18N_RESOURCES = {
  tr: { translation: tr },
  en: { translation: en },
  ar: { translation: ar },
  bg: { translation: bg },
  ro: { translation: ro },
} as const;

export function isSupportedLanguage(code: string | null | undefined): code is SupportedLanguage {
  return Boolean(code && (SUPPORTED_LANGUAGES as readonly string[]).includes(code));
}

export function isRtlLanguage(code: string | null | undefined): boolean {
  return code === 'ar';
}

export { i18n, type Resources };
