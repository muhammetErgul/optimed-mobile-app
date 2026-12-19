import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { isNetworkError } from '@/lib/errorMessages';
import { spacing } from '@/theme';
import { EmptyState, ErrorState, Skeleton } from './ui';

interface Props {
  isLoading: boolean;
  isError: boolean;
  error?: unknown;
  isEmpty: boolean;
  onRetry: () => void;
  emptyTitle: string;
  emptyDescription?: string;
  /** Rendered instead of the default skeleton while loading. */
  loading?: ReactNode;
  children: ReactNode;
}

/** One place that guarantees every data view handles loading, error, offline and empty states. */
export function QueryState({
  isLoading,
  isError,
  error,
  isEmpty,
  onRetry,
  emptyTitle,
  emptyDescription,
  loading,
  children,
}: Props) {
  const { t } = useTranslation();

  if (isLoading) {
    return (
      loading ?? (
        <View style={{ gap: spacing.sm }}>
          <Skeleton height={24} />
          <Skeleton height={24} width="70%" />
        </View>
      )
    );
  }
  if (isError) {
    return isNetworkError(error) ? (
      <ErrorState
        title={t('state.offlineTitle')}
        message={t('state.offlineMessage')}
        onRetry={onRetry}
      />
    ) : (
      <ErrorState
        title={t('state.errorTitle')}
        message={t('state.errorMessage')}
        onRetry={onRetry}
      />
    );
  }
  if (isEmpty) return <EmptyState title={emptyTitle} description={emptyDescription} />;
  return <>{children}</>;
}
