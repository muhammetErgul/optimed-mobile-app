import { createElement, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Image, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Badge, Card, Text } from '@/components/ui';
import { buildIntroVideoEmbedUrl, OPTIMED_INTRO_VIDEO } from '@/constants/optimedBrand';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

interface Props {
  compact?: boolean;
}

export function OptimedIntroVideoCard({ compact = false }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);

  const openYoutube = (): void => {
    void Linking.openURL(OPTIMED_INTRO_VIDEO.watchUrl);
  };

  return (
    <Card style={styles.card}>
      <View style={[styles.mediaWrap, { backgroundColor: colors.headerBackground }]}>
        {Platform.OS === 'web' && playing ? (
          createElement('iframe', {
            key: muted ? 'muted' : 'unmuted',
            src: buildIntroVideoEmbedUrl(muted),
            title: t('home.introVideoTitle'),
            allow:
              'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
            allowFullScreen: true,
            referrerPolicy: 'strict-origin-when-cross-origin',
            style: {
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              border: 0,
              display: 'block',
            },
          })
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              Platform.OS === 'web' ? t('appointments.playVideo') : t('home.introVideoWatchYoutube')
            }
            onPress={Platform.OS === 'web' ? () => setPlaying(true) : openYoutube}
            style={styles.nativePreview}
          >
            <Image
              source={{ uri: OPTIMED_INTRO_VIDEO.thumbnailUrl }}
              resizeMode="cover"
              accessibilityRole="image"
              accessibilityLabel={t('home.introVideoTitle')}
              style={styles.nativeThumbnail}
            />
            <View style={styles.nativeScrim}>
              <View style={[styles.playButton, { backgroundColor: colors.accent }]}>
                <Ionicons name="play" size={26} color={colors.textOnAccent} />
              </View>
            </View>
          </Pressable>
        )}
      </View>

      <View style={compact ? styles.bodyCompact : styles.body}>
        <View style={styles.metaTop}>
          <Badge label={t('home.introVideoBadge')} tone="accent" icon="videocam-outline" />
          <Text variant="caption" tone="secondary">
            {t('home.slogan')}
          </Text>
        </View>

        <Text variant={compact ? 'body' : 'subtitle'} bold tone="brand" numberOfLines={2}>
          {t('home.introVideoTitle')}
        </Text>

        <View style={styles.actionsRow}>
          {Platform.OS === 'web' && playing ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={muted ? t('home.introVideoUnmute') : t('home.introVideoMute')}
              onPress={() => setMuted((prev) => !prev)}
              style={({ pressed }) => [
                styles.controlBtn,
                {
                  backgroundColor: muted ? colors.primaryLight : colors.accentLight,
                  borderColor: muted ? colors.primary : colors.accent,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Ionicons
                name={muted ? 'volume-mute-outline' : 'volume-high-outline'}
                size={16}
                color={muted ? colors.primary : colors.accent}
              />
              <Text
                variant="caption"
                bold
                style={{ color: muted ? colors.primary : colors.accent }}
              >
                {muted ? t('home.introVideoUnmute') : t('home.introVideoMute')}
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            accessibilityRole="link"
            accessibilityLabel={t('home.introVideoWatchYoutube')}
            onPress={openYoutube}
            style={({ pressed }) => [
              styles.controlBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons name="logo-youtube" size={16} color={colors.error} />
            <Text variant="caption" bold tone="brand">
              {t('home.introVideoWatchYoutube')}
            </Text>
          </Pressable>
        </View>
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
  mediaWrap: {
    position: 'relative',
    width: '100%',
    aspectRatio: 16 / 9,
    overflow: 'hidden',
  },
  nativePreview: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  nativeThumbnail: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  nativeScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 21, 138, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 60,
    height: 60,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 3,
  },
  body: {
    padding: spacing.md,
    gap: spacing.xs + 2,
  },
  bodyCompact: {
    padding: spacing.sm + 4,
    gap: spacing.xs,
  },
  metaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: 2,
  },
  controlBtn: {
    minHeight: MIN_TOUCH_TARGET - 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
