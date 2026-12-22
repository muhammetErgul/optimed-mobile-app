import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { HorizontalCarousel } from '@/components/HorizontalCarousel';
import { QueryState } from '@/components/QueryState';
import { SmartImage } from '@/components/SmartImage';
import { Badge, Card, PressableScale, Text } from '@/components/ui';
import { primaryRuleBadgeLabel, useActiveCampaigns } from '@/features/campaigns/useCampaigns';
import { useHospitalStore } from '@/store/hospitalStore';
import { radius, spacing, useTheme } from '@/theme';

const CARD_WIDTH = 248;

export function CampaignStrip() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const hospitalId = useHospitalStore((state) => state.selectedId);
  const query = useActiveCampaigns(hospitalId);
  const items = query.data?.items ?? [];

  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
        {t('home.campaigns')}
      </Text>
      <QueryState
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error}
        isEmpty={items.length === 0}
        onRetry={() => void query.refetch()}
        emptyTitle={t('home.campaignsEmptyTitle')}
        emptyDescription={t('home.campaignsEmptyText')}
      >
        <HorizontalCarousel
          snapInterval={CARD_WIDTH + spacing.md}
          gap={spacing.md}
        >
          {items.map((campaign, idx) => {
            const badge = primaryRuleBadgeLabel(campaign);
            const bannerBg = idx % 2 === 0 ? colors.infoLight : colors.primaryLight;
            const bannerIcon = idx % 2 === 0 ? 'clipboard-outline' : 'heart-outline';
            return (
              <PressableScale
                key={campaign.id}
                accessibilityRole="button"
                accessibilityLabel={campaign.title}
                onPress={() => router.navigate('/campaigns')}
              >
                <Card style={styles.card}>
                  <View style={[styles.bannerArea, { backgroundColor: bannerBg }]}>
                    {campaign.imageUrl ? (
                      <SmartImage
                        source={{ uri: campaign.imageUrl }}
                        accessibilityLabel={campaign.title}
                        fallbackIcon={bannerIcon}
                        style={StyleSheet.absoluteFill}
                      />
                    ) : (
                      <Ionicons name={bannerIcon} size={30} color={colors.info} />
                    )}
                    {badge ? (
                      <View style={styles.badgeCorner}>
                        <Badge label={badge} tone="success" />
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.cardBody}>
                    <Text bold tone="brand" numberOfLines={1}>
                      {campaign.title}
                    </Text>
                    {campaign.description ? (
                      <Text variant="caption" tone="secondary" numberOfLines={2}>
                        {campaign.description}
                      </Text>
                    ) : null}
                    <Text variant="caption" bold style={{ color: colors.info }}>
                      {t('home.campaignDetailLink')}
                    </Text>
                  </View>
                </Card>
              </PressableScale>
            );
          })}
        </HorizontalCarousel>
      </QueryState>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    padding: 0,
    overflow: 'hidden',
    gap: 0,
  },
  bannerArea: {
    height: 108,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    overflow: 'hidden',
  },
  badgeCorner: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
  },
  cardBody: {
    padding: spacing.md,
    gap: 4,
  },
});
