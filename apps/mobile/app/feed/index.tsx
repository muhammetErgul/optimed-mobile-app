import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import type { ContentCategoryName } from '@optimed/shared';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PageTopBar } from '@/components/PageTopBar';
import { QueryState } from '@/components/QueryState';
import { Screen, Skeleton, Text } from '@/components/ui';
import { HOSPITALS } from '@/constants/hospitals';
import { useMyConsents } from '@/features/consent/useConsents';
import { ContentCategoryFilter } from '@/features/content/ContentCategoryFilter';
import { ContentPostCard } from '@/features/content/ContentPostCard';
import {
  useContentPosts,
  useToggleContentBookmark,
  useToggleContentLike,
} from '@/features/content/useContentFeed';
import { trackEventIfConsented } from '@/services/analyticsService';
import { useHospitalStore } from '@/store/hospitalStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

export default function ContentFeedScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();

  const selectedHospitalId = useHospitalStore((state) => state.selectedId);
  const selectedHospitalCode = useHospitalStore((state) => state.selectedCode);
  const [selectedCategory, setSelectedCategory] = useState<ContentCategoryName | null>(null);
  const [savedOnly, setSavedOnly] = useState(false);
  const [scopeToSelectedBranch, setScopeToSelectedBranch] = useState(false);

  const effectiveHospitalId =
    scopeToSelectedBranch && selectedHospitalId ? selectedHospitalId : null;

  const feedQuery = useContentPosts({
    category: selectedCategory,
    hospitalId: effectiveHospitalId,
    savedOnly,
    pageSize: 30,
  });
  const toggleLike = useToggleContentLike();
  const toggleBookmark = useToggleContentBookmark();
  const consents = useMyConsents();

  useEffect(() => {
    if (!consents.data) return;
    void trackEventIfConsented(consents.data, 'content_view', {
      category: selectedCategory ?? 'all',
      savedOnly,
    });
  }, [consents.data, selectedCategory, savedOnly]);

  const items = feedQuery.data?.items ?? [];
  const selectedBranchName = HOSPITALS.find((h) => h.code === selectedHospitalCode)?.name ?? null;

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar
        title={t('feed.title')}
        subtitle={t('feed.subtitle')}
        onBack={() => router.back()}
        actionIcon={savedOnly ? 'bookmark' : 'bookmark-outline'}
        actionLabel={t('feed.filterSaved')}
        onAction={() => setSavedOnly((prev) => !prev)}
      />

      {selectedHospitalId && selectedBranchName ? (
        <View style={styles.scopeRow}>
          <Pressable
            accessibilityRole="radio"
            accessibilityLabel={t('feed.scopeAllBranches')}
            accessibilityState={{ selected: !scopeToSelectedBranch }}
            onPress={() => setScopeToSelectedBranch(false)}
            style={[
              styles.scopeChip,
              {
                backgroundColor: !scopeToSelectedBranch ? colors.primary : colors.surface,
                borderColor: !scopeToSelectedBranch ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              variant="caption"
              bold
              style={{
                color: !scopeToSelectedBranch ? colors.textOnPrimary : colors.textBrand,
              }}
            >
              {t('feed.scopeAllBranches')}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="radio"
            accessibilityLabel={selectedBranchName}
            accessibilityState={{ selected: scopeToSelectedBranch }}
            onPress={() => setScopeToSelectedBranch(true)}
            style={[
              styles.scopeChip,
              {
                backgroundColor: scopeToSelectedBranch ? colors.primary : colors.surface,
                borderColor: scopeToSelectedBranch ? colors.primary : colors.border,
              },
            ]}
          >
            <Ionicons
              name="location-outline"
              size={14}
              color={scopeToSelectedBranch ? colors.textOnPrimary : colors.info}
            />
            <Text
              variant="caption"
              bold
              style={{
                color: scopeToSelectedBranch ? colors.textOnPrimary : colors.textBrand,
              }}
            >
              {selectedBranchName}
            </Text>
          </Pressable>
        </View>
      ) : null}

      <ContentCategoryFilter
        selectedCategory={selectedCategory}
        savedOnly={savedOnly}
        onSelectCategory={setSelectedCategory}
        onToggleSavedOnly={() => setSavedOnly((prev) => !prev)}
      />

      <QueryState
        isLoading={feedQuery.isLoading}
        isError={feedQuery.isError}
        error={feedQuery.error}
        isEmpty={items.length === 0}
        onRetry={() => void feedQuery.refetch()}
        emptyTitle={savedOnly ? t('feed.savedEmptyTitle') : t('feed.emptyTitle')}
        emptyDescription={savedOnly ? t('feed.savedEmptyText') : t('feed.emptyText')}
        loading={
          <View style={{ gap: spacing.md }}>
            <Skeleton height={280} />
            <Skeleton height={280} />
          </View>
        }
      >
        <View style={{ gap: spacing.md }}>
          {items.map((post) => (
            <ContentPostCard
              key={post.id}
              post={post}
              onToggleLike={(item) =>
                toggleLike.mutate({
                  postId: item.id,
                  nextActive: !item.likedByMe,
                  category: item.category,
                })
              }
              onToggleBookmark={(item) =>
                toggleBookmark.mutate({
                  postId: item.id,
                  nextActive: !item.bookmarkedByMe,
                  category: item.category,
                })
              }
            />
          ))}
        </View>
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scopeRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  scopeChip: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
