import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ContentPostItem } from '@optimed/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AvatarCircle } from '@/components/AvatarCircle';
import { MedicalIllustration } from '@/components/illustrations/MedicalIllustrations';
import { SmartImage } from '@/components/SmartImage';
import { Badge, Card, PressableScale, Text } from '@/components/ui';
import { formatAppointmentDateTimeTr } from '@/features/appointments/dateSlots';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';
import { CONTENT_CATEGORY_VISUALS } from './contentMeta';

const BODY_COLLAPSE_THRESHOLD = 140;

interface Props {
  post: ContentPostItem;
  onToggleLike: (post: ContentPostItem) => void;
  onToggleBookmark: (post: ContentPostItem) => void;
}

export function ContentPostCard({ post, onToggleLike, onToggleBookmark }: Props) {
  const { t } = useTranslation();
  const { colors, scheme } = useTheme();
  const [expanded, setExpanded] = useState(false);

  const visual = CONTENT_CATEGORY_VISUALS[post.category];
  const authorLabel = post.hospitalName ?? t('common.appName');
  const categoryLabel = t(`feed.category_${post.category}`);
  const timestamp = formatAppointmentDateTimeTr(post.publishedAt ?? post.createdAt);

  const bodyText = post.body ?? '';
  const canExpand = bodyText.length > BODY_COLLAPSE_THRESHOLD;
  const scrimColors: readonly [string, string] =
    scheme === 'dark'
      ? ['rgba(11, 16, 36, 0.0)', 'rgba(11, 16, 36, 0.88)']
      : ['rgba(0, 14, 92, 0.0)', 'rgba(0, 14, 92, 0.78)'];

  return (
    <Card variant="layered" style={styles.card}>
      <View style={styles.header}>
        <AvatarCircle name={authorLabel} size={38} variant="primary" />
        <View style={{ flex: 1, gap: 2 }}>
          <Text semibold tone="brand" numberOfLines={1}>
            {authorLabel}
          </Text>
          <Text variant="caption" tone="secondary">
            {timestamp}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Badge label={categoryLabel} tone={visual.badgeTone} />
          {post.personalized ? <Badge label={t('feed.personalizedBadge')} tone="info" /> : null}
        </View>
      </View>

      {post.imageUrl ? (
        <SmartImage
          source={{ uri: post.imageUrl }}
          accessibilityLabel={post.title}
          fallbackIcon={visual.icon}
          style={styles.mediaFrame}
        />
      ) : (
        <View style={styles.coverArt}>
          <MedicalIllustration
            category={post.category}
            width="100%"
            height={210}
            variant="editorial"
          />
          <LinearGradient colors={scrimColors} style={styles.coverScrim}>
            <Text
              variant="subtitle"
              bold
              numberOfLines={2}
              style={styles.coverTitle}
            >
              {post.title}
            </Text>
          </LinearGradient>
        </View>
      )}

      <View style={[styles.actionBar, { borderBottomColor: colors.hairline }]}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={
            post.likedByMe
              ? t('feed.unlikeAction', { count: post.likesCount })
              : t('feed.likeAction', { count: post.likesCount })
          }
          accessibilityState={{ selected: post.likedByMe }}
          haptic="selection"
          onPress={() => onToggleLike(post)}
          style={[
            styles.actionHit,
            post.likedByMe ? { backgroundColor: colors.errorLight } : null,
          ]}
        >
          <Ionicons
            name={post.likedByMe ? 'heart' : 'heart-outline'}
            size={21}
            color={post.likedByMe ? colors.error : colors.textPrimary}
          />
          <Text variant="caption" bold>
            {t('feed.likesCount', { count: post.likesCount })}
          </Text>
        </PressableScale>

        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={post.bookmarkedByMe ? t('feed.unsaveAction') : t('feed.saveAction')}
          accessibilityState={{ selected: post.bookmarkedByMe }}
          haptic="selection"
          onPress={() => onToggleBookmark(post)}
          style={[
            styles.actionHit,
            post.bookmarkedByMe ? { backgroundColor: colors.accentLight } : null,
          ]}
        >
          <Ionicons
            name={post.bookmarkedByMe ? 'bookmark' : 'bookmark-outline'}
            size={20}
            color={post.bookmarkedByMe ? colors.accent : colors.textPrimary}
          />
          <Text variant="caption" bold tone={post.bookmarkedByMe ? 'brand' : 'secondary'}>
            {post.bookmarkedByMe ? t('feed.savedLabel') : t('feed.saveLabel')}
          </Text>
        </PressableScale>
      </View>

      <View style={styles.contentBody}>
        {post.imageUrl ? (
          <Text variant="subtitle" bold tone="brand">
            {post.title}
          </Text>
        ) : null}
        {bodyText ? (
          <Text tone="secondary" numberOfLines={expanded || !canExpand ? undefined : 3}>
            {bodyText}
          </Text>
        ) : null}
        {canExpand ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={expanded ? t('feed.readLess') : t('feed.readMore')}
            onPress={() => setExpanded((prev) => !prev)}
            style={styles.expandHit}
          >
            <Text variant="caption" bold style={{ color: colors.info }}>
              {expanded ? t('feed.readLess') : t('feed.readMore')}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 0,
    overflow: 'hidden',
    gap: 0,
    borderWidth: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  mediaFrame: {
    width: '100%',
    height: 220,
  },
  coverArt: {
    width: '100%',
    height: 210,
    position: 'relative',
    overflow: 'hidden',
  },
  coverScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  coverTitle: {
    color: '#FFFFFF',
  },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
  },
  actionHit: {
    minHeight: MIN_TOUCH_TARGET - 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  contentBody: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  expandHit: {
    minHeight: 36,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
});
