const ANDROID_EMULATOR_HOST = '10.0.2.2';
const LOCALHOST = 'localhost';
const DEFAULT_API_PORT = 3000;

const IPV4_REGEX = /^(\d{1,3}\.){3}\d{1,3}$/;
const LOOPBACK_HOSTS = new Set(['127.0.0.1', '0.0.0.0', 'localhost']);

export interface ResolveApiBaseUrlInput {
  envUrl?: string | null;
  extraApiUrl?: string | null;
  appEnv?: string | null;
  platformOs: string;
  expoHostUri?: string | null;
  apiPort?: number;
}

/**
 * Extracts a routable LAN IPv4 address from Expo dev-server URIs such as:
 * - "192.168.1.199:8081" (`Constants.expoConfig.hostUri` / `expoGoConfig.debuggerHost`)
 * - "exp://192.168.1.199:8081/--/" (`Constants.experienceUrl`)
 * Returns null for loopback (`localhost`, `127.0.0.1`) or tunnel domains (`*.exp.direct`).
 */
export function extractLanHostFromExpoUri(rawUri?: string | null): string | null {
  const trimmed = rawUri?.trim();
  if (!trimmed) return null;

  const withoutScheme = trimmed.replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, '');
  const authority = withoutScheme.split('/')[0] ?? '';
  const host = (authority.split(':')[0] ?? '').trim().toLowerCase();

  if (!host || LOOPBACK_HOSTS.has(host)) return null;
  if (!IPV4_REGEX.test(host)) return null;

  const octets = host.split('.').map((part) => Number(part));
  if (octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return null;

  return host;
}

/**
 * API base URL resolution order:
 * 1. Explicit `EXPO_PUBLIC_API_URL` override (always wins).
 * 2. Native Expo Go / Dev Client LAN IP auto-detected from Metro `hostUri` (fixes physical phone QR).
 * 3. Android emulator (`10.0.2.2`) or iOS simulator / Web (`localhost`).
 */
export function resolveApiBaseUrl(input: ResolveApiBaseUrlInput): string {
  const port = input.apiPort ?? DEFAULT_API_PORT;
  const rawEnvUrl = typeof input.envUrl === 'string' ? input.envUrl.trim() : '';
  const rawExtraUrl = typeof input.extraApiUrl === 'string' ? input.extraApiUrl.trim() : '';
  const fromEnv = rawEnvUrl || rawExtraUrl;
  if (fromEnv) {
    const normalized = fromEnv.replace(/\/$/, '');
    if (input.appEnv === 'production' && !normalized.startsWith('https://')) {
      throw new Error('Production API URL must use https://');
    }
    return normalized;
  }

  if (input.appEnv === 'production') {
    throw new Error('Production builds require an explicit HTTPS API URL.');
  }

  if (input.platformOs !== 'web') {
    const lanHost = extractLanHostFromExpoUri(input.expoHostUri);
    if (lanHost) {
      return `http://${lanHost}:${port}`;
    }
  }

  const fallbackHost = input.platformOs === 'android' ? ANDROID_EMULATOR_HOST : LOCALHOST;
  return `http://${fallbackHost}:${port}`;
}
