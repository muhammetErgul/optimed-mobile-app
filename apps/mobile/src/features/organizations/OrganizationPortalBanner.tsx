import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Card, Text } from '@/components/ui';
import { useMyOrganizations } from './useOrganizations';

export function OrganizationPortalBanner() {
  const { t } = useTranslation();
  const router = useRouter();
  const memberships = useMyOrganizations();
  const primary = memberships.data?.[0];

  if (primary) {
    return (
      <Card>
        <Badge label={t('organization.verifiedBadge')} tone="success" />
        <Text bold tone="brand">
          {primary.organization.name}
        </Text>
        <Text variant="caption" tone="secondary">
          {t('organization.autoAppliedNote')}
        </Text>
        <Button
          label={t('organization.openPortalButton')}
          variant="outline"
          onPress={() => router.push('/organization')}
        />
      </Card>
    );
  }

  return (
    <Card>
      <Text bold tone="brand">
        {t('organization.bannerTitle')}
      </Text>
      <Text variant="caption" tone="secondary">
        {t('organization.bannerSubtitle')}
      </Text>
      <Button
        label={t('organization.verifyCta')}
        variant="outline"
        onPress={() => router.push('/organization')}
      />
    </Card>
  );
}
