import { QueryClient } from '@tanstack/react-query';
import { ApiRequestError } from '@/services/apiClient';

const STALE_TIME_MS = 30_000;
const MAX_RETRIES = 2;
const HTTP_SERVER_ERROR_MIN = 500;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: STALE_TIME_MS,
      refetchOnWindowFocus: false,
      // Retry only transient failures (network errors, 5xx); a 4xx will not fix itself.
      retry: (failureCount, error) => {
        if (failureCount >= MAX_RETRIES) return false;
        if (error instanceof ApiRequestError) return error.status >= HTTP_SERVER_ERROR_MIN;
        return true;
      },
    },
  },
});
