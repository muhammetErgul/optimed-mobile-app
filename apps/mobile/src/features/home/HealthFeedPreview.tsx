import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { QueryState } from '@/components/QueryState';
import { Badge, Card, Text } from '@/components/ui';
import { CONTENT_CATEGORY_VISUALS } from '@/features/content/contentMeta';
import { useContentPosts } from '@/features/content/useContentFeed';
import { useHospitalStore } from '@/store/hospitalStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

const PREVIEW_CARD_WIDTH = 248;

export function HealthFeedPreview() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const hospitalId = useHospitalStore((state) => state.selectedId);
  const query = useContentPosts({ pageSize: 4, hospitalId });
  const items = query.data?.items ?? [];

  return (
    <View style={[styles.editorialBand, { backgroundColor: colors.headerBackground }]}>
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
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
        >
          {items.map((post) => {
            const visual = CONTENT_CATEGORY_VISUALS[post.category];
            const palette = visual.resolveCoverColors(colors);
            return (
              <Pressable
                key={post.id}
                accessibilityRole="button"
                accessibilityLabel={post.title}
                onPress={() => router.push('/feed')}
              >
                <Card style={styles.card}>
                  <View style={[styles.banner, { backgroundColor: palette.bg }]}>
                    {post.imageUrl ? (
                      <Image
                        source={{ uri: post.imageUrl }}
                        resizeMode="cover"
                        accessibilityRole="image"
                        accessibilityLabel={post.title}
                        style={StyleSheet.absoluteFill}
                      />
                    ) : (
                      <Ionicons name={visual.icon} size={28} color={palette.fg} />
                    )}
                    <View style={styles.badgeCorner}>
                      <Badge label={t(`feed.category_${post.category}`)} tone={visual.badgeTone} />
                    </View>
                  </View>
                  <View style={styles.body}>
                    <Text bold tone="brand" numberOfLines={2}>
                      {post.title}
                    </Text>
                    <View style={styles.metaRow}>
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
                    </View>
                  </View>
                </Card>
              </Pressable>
            );
          })}
        </ScrollView>
      </QueryState>
    </View>
  );
}

const styles = StyleSheet.create({
  editorialBand: {
    borderRadius: radius.xl + 4,
    padding: spacing.md,
    gap: spacing.xs,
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
  row: {
    gap: spacing.md,
  },
  card: {
    width: PREVIEW_CARD_WIDTH,
    padding: 0,
    overflow: 'hidden',
    gap: 0,
  },
  banner: {
    height: 112,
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
  body: {
    padding: spacing.md,
    gap: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
