import { initReactI18next } from 'react-i18next';
import { LANGUAGE_PREF_KEY } from '@/constants/storage';
import { queryClient } from '@/lib/queryClient';
import { secureKv } from '@/services/secureKv';
import {
  DEFAULT_LANGUAGE,
  i18n,
  I18N_RESOURCES,
  isRtlLanguage,
  isSupportedLanguage,
  LANGUAGE_NAMES,
  SUPPORTED_LANGUAGES,
  type Resources,
  type SupportedLanguage,
} from './core';

export {
  DEFAULT_LANGUAGE,
  I18N_RESOURCES,
  isRtlLanguage,
  isSupportedLanguage,
  LANGUAGE_NAMES,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
};

export async function setAppLanguage(language: SupportedLanguage): Promise<void> {
  await i18n.changeLanguage(language);
  await secureKv.setItem(LANGUAGE_PREF_KEY, language);
  void queryClient.invalidateQueries();
}

export async function hydrateStoredLanguage(): Promise<void> {
  const stored = await secureKv.getItem(LANGUAGE_PREF_KEY);
  if (isSupportedLanguage(stored) && stored !== i18n.language) {
    await i18n.changeLanguage(stored);
    void queryClient.invalidateQueries();
  }
}

void i18n.use(initReactI18next).init({
  resources: I18N_RESOURCES,
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  interpolation: { escapeValue: false },
  returnNull: false,
});

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: Resources };
  }
}

export default i18n;
