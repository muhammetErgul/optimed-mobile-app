import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { HorizontalCarousel } from '@/components/HorizontalCarousel';
import { MedicalIllustration } from '@/components/illustrations/MedicalIllustrations';
import { QueryState } from '@/components/QueryState';
import { SmartImage } from '@/components/SmartImage';
import { Badge, Card, PressableScale, Text } from '@/components/ui';
import { CONTENT_CATEGORY_VISUALS } from '@/features/content/contentMeta';
import { useContentPosts } from '@/features/content/useContentFeed';
import { useHospitalStore } from '@/store/hospitalStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

const PREVIEW_CARD_WIDTH = 252;

export function HealthFeedPreview() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const hospitalId = useHospitalStore((state) => state.selectedId);
  const query = useContentPosts({ pageSize: 4, hospitalId });
  const items = query.data?.items ?? [];

  return (
    <LinearGradient
      colors={[colors.heroGradientStart, colors.heroGradientMid, colors.heroGradientEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.editorialBand, { borderColor: colors.surfaceGlassBorder }]}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" viewBox="0 0 360 280" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <RadialGradient id="feedGlow" cx="85%" cy="15%" r="55%">
              <Stop offset="0%" stopColor={colors.accent} stopOpacity="0.22" />
              <Stop offset="100%" stopColor={colors.accent} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="305" cy="42" r="140" fill="url(#feedGlow)" />
        </Svg>
      </View>

      <View style={styles.sectionHeader}>
        <Text
          variant="subtitle"
          bold
          accessibilityRole="header"
          style={{ color: '#FFFFFF' }}
        >
          {t('feed.homeSectionTitle')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('feed.viewAllFeed')}
          onPress={() => router.push('/feed')}
          style={styles.linkHit}
        >
          <Text variant="caption" bold style={{ color: colors.accent }}>
            {t('feed.viewAllFeed')}
          </Text>
        </Pressable>
      </View>

      <QueryState
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error}
        isEmpty={items.length === 0}
        onRetry={() => void query.refetch()}
        emptyTitle={t('feed.emptyTitle')}
        emptyDescription={t('feed.emptyText')}
      >
        <HorizontalCarousel
          snapInterval={PREVIEW_CARD_WIDTH + spacing.md}
          gap={spacing.md}
        >
          {items.map((post) => {
            const visual = CONTENT_CATEGORY_VISUALS[post.category];
            return (
              <PressableScale
                key={post.id}
                accessibilityRole="button"
                accessibilityLabel={post.title}
                haptic="selection"
                onPress={() => router.push('/feed')}
              >
                <Card variant="layered" style={styles.card}>
                  <View style={styles.banner}>
                    {post.imageUrl ? (
                      <SmartImage
                        source={{ uri: post.imageUrl }}
                        accessibilityLabel={post.title}
                        fallbackIcon={visual.icon}
                        style={StyleSheet.absoluteFill}
                      />
                    ) : (
                      <MedicalIllustration
                        category={post.category}
                        width="100%"
                        height={128}
                        variant="card"
                      />
                    )}
                    <View style={styles.badgeCorner}>
                      <Badge label={t(`feed.category_${post.category}`)} tone={visual.badgeTone} />
                    </View>
                  </View>
                  <View style={styles.body}>
                    <Text semibold tone="brand" numberOfLines={2} style={{ fontSize: 14.5, lineHeight: 20 }}>
                      {post.title}
                    </Text>
                    <View style={[styles.metaRow, { borderTopColor: colors.hairline }]}>
                      <Ionicons name="heart-outline" size={14} color={colors.textSecondary} />
                      <Text variant="caption" tone="secondary">
                        {post.likesCount}
                      </Text>
                      <Ionicons
                        name="bookmark-outline"
                        size={14}
                        color={colors.textSecondary}
                        style={{ marginLeft: spacing.xs }}
                      />
                      <Text variant="caption" tone="secondary">
                        {post.bookmarksCount}
                      </Text>
                      <View style={{ flex: 1 }} />
                      <Ionicons name="arrow-forward" size={14} color={colors.info} />
                    </View>
                  </View>
                </Card>
              </PressableScale>
            );
          })}
        </HorizontalCarousel>
      </QueryState>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  editorialBand: {
    borderRadius: radius.xl + 6,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.xs,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  linkHit: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  card: {
    width: PREVIEW_CARD_WIDTH,
    padding: 0,
    overflow: 'hidden',
    gap: 0,
    borderWidth: 0,
  },
  banner: {
    height: 128,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  badgeCorner: {
    position: 'absolute',
    top: spacing.xs + 2,
    right: spacing.xs + 2,
  },
  body: {
    padding: spacing.md,
    gap: spacing.xs + 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
  },
});
