import { i18n } from '@/i18n/core';
import { createApiClient } from './apiClient';
import { tokenStorage } from './tokenStorage';
import { getApiBaseUrl } from '@/constants/config';
import { useSessionStore } from '@/store/sessionStore';

/** The one API client of the app. Screens never call fetch directly; they use the service functions. */
export const api = createApiClient({
  baseUrl: getApiBaseUrl,
  tokens: tokenStorage,
  getLocale: () => i18n.language,
  onSessionExpired: () => {
    void useSessionStore.getState().signOut();
  },
});
