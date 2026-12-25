import type { ExpoConfig } from 'expo/config';

export const APP_ENVS = ['development', 'preview', 'production'] as const;
export type AppEnv = (typeof APP_ENVS)[number];

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '10.0.2.2', '0.0.0.0']);
const BRAND_NAVY = '#00158A';

interface EnvMeta {
  name: string;
  bundleId: string;
  scheme: string;
}

const ENV_META: Record<AppEnv, EnvMeta> = {
  development: {
    name: 'Optimed Sağlık (Dev)',
    bundleId: 'tr.com.optimed.mobile.dev',
    scheme: 'optimed-dev',
  },
  preview: {
    name: 'Optimed Sağlık (Önizleme)',
    bundleId: 'tr.com.optimed.mobile.preview',
    scheme: 'optimed-preview',
  },
  production: {
    name: 'Optimed Sağlık',
    bundleId: 'tr.com.optimed.mobile',
    scheme: 'optimed',
  },
};

function parseAppEnv(raw: string | undefined): AppEnv {
  const normalized = (raw?.trim() || 'development').toLowerCase();
  const matched = APP_ENVS.find((candidate) => candidate === normalized);
  if (!matched) {
    throw new Error(`Invalid APP_ENV="${raw}". Expected one of: ${APP_ENVS.join(', ')}.`);
  }
  return matched;
}

function validateApiUrl(appEnv: AppEnv, apiUrl: string | null): void {
  if (appEnv === 'production') {
    if (!apiUrl) {
      throw new Error('EXPO_PUBLIC_API_URL is required for production builds.');
    }
    let parsed: URL;
    try {
      parsed = new URL(apiUrl);
    } catch {
      throw new Error(`Invalid EXPO_PUBLIC_API_URL="${apiUrl}" for production build.`);
    }
    if (parsed.protocol !== 'https:') {
      throw new Error('EXPO_PUBLIC_API_URL must use https:// in production builds.');
    }
    if (LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase())) {
      throw new Error('EXPO_PUBLIC_API_URL cannot target localhost/loopback in production builds.');
    }
    return;
  }

  if (appEnv === 'preview' && apiUrl) {
    let parsed: URL;
    try {
      parsed = new URL(apiUrl);
    } catch {
      throw new Error(`Invalid EXPO_PUBLIC_API_URL="${apiUrl}" for preview build.`);
    }
    if (parsed.protocol !== 'https:') {
      throw new Error('EXPO_PUBLIC_API_URL must use https:// in preview builds.');
    }
  }
}

export function buildExpoConfig(env: Record<string, string | undefined>): ExpoConfig {
  const appEnv = parseAppEnv(env.APP_ENV);
  const apiUrl = env.EXPO_PUBLIC_API_URL?.trim().replace(/\/$/, '') || null;
  validateApiUrl(appEnv, apiUrl);

  const meta = ENV_META[appEnv];
  const allowCleartext = appEnv === 'development';

  return {
    name: meta.name,
    slug: 'optimed-mobile',
    version: '0.1.0',
    orientation: 'portrait',
    scheme: meta.scheme,
    userInterfaceStyle: 'automatic',
    icon: './assets/images/icon.png',
    plugins: [
      'expo-router',
      'expo-secure-store',
      'expo-sharing',
      'expo-font',
      [
        'expo-image-picker',
        {
          photosPermission: 'Profil fotoğrafınızı seçmek için galeri erişimi gerekir.',
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
    },
    ios: {
      bundleIdentifier: meta.bundleId,
      supportsTablet: false,
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
        NSAppTransportSecurity: {
          NSAllowsArbitraryLoads: allowCleartext,
        },
      },
    },
    android: {
      package: meta.bundleId,
      adaptiveIcon: {
        foregroundImage: './assets/images/adaptive-icon.png',
        backgroundColor: BRAND_NAVY,
      },
      allowBackup: false,
      usesCleartextTraffic: allowCleartext,
    } as ExpoConfig['android'],
    web: {
      favicon: './assets/images/favicon.png',
      splash: {
        image: './assets/images/splash-icon.png',
        resizeMode: 'contain',
        backgroundColor: BRAND_NAVY,
      },
    },
    extra: {
      appEnv,
      ...(apiUrl ? { apiUrl } : {}),
      ...(env.EXPO_PUBLIC_SENTRY_DSN?.trim()
        ? { sentryDsn: env.EXPO_PUBLIC_SENTRY_DSN.trim() }
        : {}),
      privacyPolicyUrl: 'https://optimed.com.tr/kvkk',
      supportEmail: 'kvkk@optimed.com.tr',
    },
  };
}

export default (): ExpoConfig => buildExpoConfig(process.env);
