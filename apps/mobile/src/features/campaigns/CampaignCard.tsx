import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { CampaignItem } from '@optimed/shared';
import { Badge, Card, Text } from '@/components/ui';
import { spacing } from '@/theme';
import { primaryRuleBadgeLabel } from './useCampaigns';

interface Props {
  campaign: CampaignItem;
}

export function CampaignCard({ campaign }: Props) {
  const { t } = useTranslation();
  const badgeText = primaryRuleBadgeLabel(campaign);
  const topRule = campaign.rules[0];

  return (
    <Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
        {badgeText ? <Badge label={badgeText} tone="success" /> : null}
        {topRule?.combinable ? <Badge label={t('campaigns.combinableBadge')} tone="info" /> : null}
        {campaign.hospitalName ? <Badge label={campaign.hospitalName} /> : null}
      </View>
      <Text bold tone="brand">
        {campaign.title}
      </Text>
      {campaign.description ? <Text tone="secondary">{campaign.description}</Text> : null}
    </Card>
  );
}
