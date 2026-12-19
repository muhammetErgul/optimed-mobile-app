import type { TokenStore } from './apiClient';
import { secureKv } from './secureKv';

const REFRESH_TOKEN_KEY = 'optimed.refresh_token';

let accessToken: string | null = null;

/**
 * Refresh token -> expo-secure-store on native (ephemeral memory on web).
 * Access token -> memory only, so nothing short-lived-but-sensitive is written to disk.
 */
export const tokenStorage: TokenStore = {
  getAccessToken: () => accessToken,
  getRefreshToken: () => secureKv.getItem(REFRESH_TOKEN_KEY),
  async setTokens(tokens) {
    accessToken = tokens.accessToken;
    await secureKv.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
  },
  async clear() {
    accessToken = null;
    await secureKv.deleteItem(REFRESH_TOKEN_KEY);
  },
};
