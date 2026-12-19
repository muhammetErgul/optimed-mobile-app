import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { QueryState } from '@/components/QueryState';
import { Button, Screen, Text } from '@/components/ui';
import { OrganizationVerifyForm } from '@/features/organizations/OrganizationVerifyForm';
import { OrganizationWelcomeView } from '@/features/organizations/OrganizationWelcomeView';
import { useMyOrganizations } from '@/features/organizations/useOrganizations';

export default function OrganizationPortalScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const memberships = useMyOrganizations();
  const items = memberships.data ?? [];

  return (
    <Screen>
      <Button label={t('common.back')} variant="outline" onPress={() => router.back()} />
      <Text variant="title" bold accessibilityRole="header">
        {t('organization.portalTitle')}
      </Text>

      <QueryState
        isLoading={memberships.isLoading}
        isError={memberships.isError}
        error={memberships.error}
        isEmpty={false}
        onRetry={() => void memberships.refetch()}
        emptyTitle=""
      >
        {items.length > 0 ? (
          <OrganizationWelcomeView memberships={items} />
        ) : (
          <OrganizationVerifyForm />
        )}
      </QueryState>
    </Screen>
  );
}
