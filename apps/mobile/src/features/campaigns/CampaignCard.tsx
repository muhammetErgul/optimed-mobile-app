import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { CampaignItem } from '@optimed/shared';
import { Badge, Card, Text } from '@/components/ui';
import { radius, spacing, useTheme } from '@/theme';
import { primaryRuleBadgeLabel } from './useCampaigns';

interface Props {
  campaign: CampaignItem;
}

export function CampaignCard({ campaign }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const badgeText = primaryRuleBadgeLabel(campaign);
  const topRule = campaign.rules[0];

  return (
    <Card style={styles.card}>
      {campaign.imageUrl ? (
        <Image
          source={{ uri: campaign.imageUrl }}
          resizeMode="cover"
          accessibilityRole="image"
          accessibilityLabel={campaign.title}
          style={[styles.cover, { backgroundColor: colors.skeleton }]}
        />
      ) : null}
      <View style={styles.body}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
          {badgeText ? <Badge label={badgeText} tone="success" /> : null}
          {topRule?.combinable ? <Badge label={t('campaigns.combinableBadge')} tone="info" /> : null}
          {campaign.hospitalName ? <Badge label={campaign.hospitalName} /> : null}
        </View>
        <Text bold tone="brand">
          {campaign.title}
        </Text>
        {campaign.description ? <Text tone="secondary">{campaign.description}</Text> : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 0,
    overflow: 'hidden',
    gap: 0,
  },
  cover: {
    width: '100%',
    height: 156,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  body: {
    padding: spacing.md,
    gap: spacing.xs + 2,
  },
});
