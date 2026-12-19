import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { resolveApiBaseUrl } from './apiBaseUrl';

/**
 * API base URL resolution:
 * 1. EXPO_PUBLIC_API_URL (explicit override).
 * 2. Physical device in Expo Go / Dev Client -> auto-detects host machine LAN IP from Metro hostUri.
 * 3. Android emulator -> 10.0.2.2; iOS simulator / web -> localhost.
 */
export function getApiBaseUrl(): string {
  const extra = Constants.expoConfig?.extra as
    | { apiUrl?: string | null; appEnv?: string | null }
    | undefined;
  const expoHostUri =
    Constants.expoConfig?.hostUri ??
    Constants.expoGoConfig?.debuggerHost ??
    Constants.experienceUrl;

  return resolveApiBaseUrl({
    envUrl: process.env.EXPO_PUBLIC_API_URL,
    extraApiUrl: extra?.apiUrl,
    appEnv: extra?.appEnv,
    platformOs: Platform.OS,
    expoHostUri,
  });
}

export const APP_VERSION = Constants.expoConfig?.version ?? '0.0.0';
