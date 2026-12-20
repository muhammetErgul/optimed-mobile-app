import { apiErrorSchema, tokenResponseSchema, type TokenResponse } from '@optimed/shared';

/** HTTP error returned by the API (4xx/5xx) in the standard error format. */
export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: { path: string; message: string }[],
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

/** The request never reached the API (offline, DNS, timeout). */
export class NetworkError extends Error {
  constructor() {
    super('Network request failed');
    this.name = 'NetworkError';
  }
}

/** The API answered, but not in the shape the app expects. */
export class ResponseValidationError extends Error {
  constructor() {
    super('Unexpected API response');
    this.name = 'ResponseValidationError';
  }
}

export interface TokenStore {
  /** Access token lives in memory only. */
  getAccessToken(): string | null;
  getRefreshToken(): Promise<string | null>;
  setTokens(tokens: { accessToken: string; refreshToken: string }): Promise<void>;
  clear(): Promise<void>;
}

export type FetchFn = (url: string, init: RequestInit) => Promise<Response>;

export interface ApiClientOptions {
  baseUrl: string | (() => string);
  tokens: TokenStore;
  /** Called when the refresh token is rejected: the user must sign in again. */
  onSessionExpired: () => void;
  /** Optional provider for the HTTP Accept-Language header. */
  getLocale?: () => string;
  fetchFn?: FetchFn;
  timeoutMs?: number;
}

export type SafeParseResult<T> = { success: true; data: T } | { success: false; error: unknown };

export interface ResponseSchema<T> {
  safeParse(data: unknown): SafeParseResult<T>;
}

export interface RequestOptions<T> {
  body?: unknown;
  /** Zod schema the response body must satisfy. Omit for empty (204) responses. */
  schema?: ResponseSchema<T>;
  /** Set false for endpoints that never need a bearer token. */
  auth?: boolean;
}

export interface ApiClient {
  get<T>(path: string, options?: RequestOptions<T>): Promise<T>;
  post<T>(path: string, options?: RequestOptions<T>): Promise<T>;
  put<T>(path: string, options?: RequestOptions<T>): Promise<T>;
  patch<T>(path: string, options?: RequestOptions<T>): Promise<T>;
  delete<T>(path: string, options?: RequestOptions<T>): Promise<T>;
}

const DEFAULT_TIMEOUT_MS = 15_000;
const HTTP_UNAUTHORIZED = 401;
const HTTP_NO_CONTENT = 204;
const REFRESH_PATH = '/v1/auth/refresh';

export function createApiClient(options: ApiClientOptions): ApiClient {
  const fetchFn: FetchFn = options.fetchFn ?? ((url, init) => fetch(url, init));
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  let refreshInFlight: Promise<boolean> | null = null;

  async function send(
    method: string,
    path: string,
    body: unknown,
    withAuth: boolean,
  ): Promise<Response> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    const locale = options.getLocale?.();
    if (locale) headers['Accept-Language'] = locale;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const accessToken = withAuth ? options.tokens.getAccessToken() : null;
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

    const resolvedBase =
      typeof options.baseUrl === 'function' ? options.baseUrl() : options.baseUrl;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetchFn(`${resolvedBase}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
      });
    } catch {
      throw new NetworkError();
    } finally {
      clearTimeout(timer);
    }
  }

  /** Single-flight: concurrent 401s share one refresh call (the server rotates tokens on every use). */
  function refreshSession(): Promise<boolean> {
    refreshInFlight ??= doRefresh().finally(() => {
      refreshInFlight = null;
    });
    return refreshInFlight;
  }

  async function doRefresh(): Promise<boolean> {
    const refreshToken = await options.tokens.getRefreshToken();
    if (!refreshToken) {
      options.onSessionExpired();
      return false;
    }
    const response = await send('POST', REFRESH_PATH, { refreshToken }, false); // NetworkError propagates: stay signed in
    if (!response.ok) {
      await options.tokens.clear();
      options.onSessionExpired();
      return false;
    }
    const parsed = tokenResponseSchema.safeParse(await response.json());
    if (!parsed.success) throw new ResponseValidationError();
    const tokens: TokenResponse = parsed.data;
    await options.tokens.setTokens({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
    return true;
  }

  async function toError(response: Response): Promise<ApiRequestError> {
    try {
      const parsed = apiErrorSchema.safeParse(await response.json());
      if (parsed.success) {
        return new ApiRequestError(
          response.status,
          parsed.data.error.code,
          parsed.data.error.message,
          parsed.data.error.details,
        );
      }
    } catch {
      // fall through to the generic error
    }
    return new ApiRequestError(response.status, 'unknown_error', 'Request failed');
  }

  async function request<T>(
    method: string,
    path: string,
    opts: RequestOptions<T> = {},
  ): Promise<T> {
    const withAuth = opts.auth ?? true;
    let response = await send(method, path, opts.body, withAuth);

    if (response.status === HTTP_UNAUTHORIZED && withAuth && (await refreshSession())) {
      response = await send(method, path, opts.body, withAuth);
    }
    if (!response.ok) throw await toError(response);
    if (response.status === HTTP_NO_CONTENT || !opts.schema) return undefined as T;

    const parsed = opts.schema.safeParse(await response.json());
    if (!parsed.success) throw new ResponseValidationError();
    return parsed.data;
  }

  return {
    get: (path, opts) => request('GET', path, opts),
    post: (path, opts) => request('POST', path, opts),
    put: (path, opts) => request('PUT', path, opts),
    patch: (path, opts) => request('PATCH', path, opts),
    delete: (path, opts) => request('DELETE', path, opts),
  };
}
