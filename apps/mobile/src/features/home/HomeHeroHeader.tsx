import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type ImageStyle,
  type LayoutChangeEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { PressableScale, Text } from '@/components/ui';
import { HOSPITAL_IMAGES } from '@/constants/hospitalImages';
import {
  useMyNotifications,
  useUnreadNotificationCount,
} from '@/features/notifications/useNotifications';
import {
  isSupportedLanguage,
  setAppLanguage,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from '@/i18n';
import { triggerSelectionHaptic } from '@/lib/haptics';
import { fetchOwnProfile } from '@/services/patientService';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const OPTIMED_LOGO_LIGHT = require('../../../assets/images/logo-light.png') as number;

const CORLU_ASPECT_RATIO = 1000 / 554;
// In hospital-corlu.png the building sits left-of-center (~38% horizontally).
const CORLU_BUILDING_CENTER_X = 0.378;

export function HomeHeroHeader() {
  const { t, i18n } = useTranslation();
  const { colors, scheme, toggleScheme } = useTheme();
  const router = useRouter();
  const [heroSize, setHeroSize] = useState({ width: 0, height: 0 });

  const profileQuery = useQuery({
    queryKey: ['patient', 'me'],
    queryFn: fetchOwnProfile,
    retry: false,
  });

  // Fetches notification list once on home mount so newly published results fire local push alerts.
  useMyNotifications();
  const unreadQuery = useUnreadNotificationCount();
  const unreadCount = unreadQuery.data?.unreadCount ?? 0;

  const currentLang: SupportedLanguage = isSupportedLanguage(i18n.language) ? i18n.language : 'tr';

  const cycleLanguage = (): void => {
    const idx = SUPPORTED_LANGUAGES.indexOf(currentLang);
    const next = SUPPORTED_LANGUAGES[(idx + 1) % SUPPORTED_LANGUAGES.length] ?? 'tr';
    triggerSelectionHaptic();
    void setAppLanguage(next);
  };

  const firstName = profileQuery.data?.firstName?.trim();
  const greeting = firstName
    ? t('home.greetingNamed', { name: firstName })
    : t('home.greetingGuest');

  // Concept B scrim: keeps Çorlu hospital architecture bright while ensuring crisp lower text contrast.
  const scrimColors: readonly [string, string, string, string] =
    scheme === 'dark'
      ? [
          'rgba(5, 11, 43, 0.58)',
          'rgba(5, 11, 43, 0.16)',
          'rgba(5, 11, 43, 0.82)',
          'rgba(5, 11, 43, 0.96)',
        ]
      : [
          'rgba(0, 14, 92, 0.50)',
          'rgba(0, 14, 92, 0.12)',
          'rgba(0, 14, 92, 0.76)',
          'rgba(0, 14, 92, 0.94)',
        ];

  const handleHeroLayout = (event: LayoutChangeEvent): void => {
    const { width, height } = event.nativeEvent.layout;
    if (width !== heroSize.width || height !== heroSize.height) {
      setHeroSize({ width, height });
    }
  };

  let heroImageStyle: ImageStyle = {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  };

  if (heroSize.width > 0 && heroSize.height > 0) {
    const scale = Math.max(heroSize.width / 1000, heroSize.height / 554);
    const imgWidth = Math.max(heroSize.width, heroSize.height * CORLU_ASPECT_RATIO);
    const imgHeight = Math.max(heroSize.height, heroSize.width / CORLU_ASPECT_RATIO);
    // Keep exact aspect ratio while shifting the building center to the hero midpoint.
    const rawLeft = heroSize.width * 0.5 - imgWidth * CORLU_BUILDING_CENTER_X;
    const left = Math.min(0, Math.max(heroSize.width - imgWidth, rawLeft));
    const top = Math.min(0, (heroSize.height - imgHeight) / 2);
    heroImageStyle = {
      position: 'absolute',
      width: 1000 * scale,
      height: 554 * scale,
      left,
      top,
    };
  }

  return (
    <View
      onLayout={handleHeroLayout}
      style={[styles.hero, { backgroundColor: colors.heroGradientStart }]}
    >
      <Image
        source={HOSPITAL_IMAGES.corlu}
        resizeMode="cover"
        accessibilityRole="image"
        accessibilityLabel="Optimed International Çorlu Hastanesi"
        style={heroImageStyle}
      />

      <LinearGradient
        pointerEvents="none"
        colors={scrimColors}
        locations={[0, 0.38, 0.72, 1]}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView edges={['top']}>
        <View style={styles.inner}>
          <View style={styles.topRow}>
            <Image
              source={OPTIMED_LOGO_LIGHT}
              resizeMode="contain"
              accessibilityRole="image"
              accessibilityLabel={t('common.appName')}
              style={styles.logo}
            />

            <View style={styles.actionsRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('theme.toggleLabel')}
                onPress={() => {
                  triggerSelectionHaptic();
                  void toggleScheme();
                }}
                style={({ pressed }) => [
                  styles.roundControl,
                  {
                    backgroundColor: colors.surfaceGlass,
                    borderColor: colors.surfaceGlassBorder,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Ionicons
                  name={scheme === 'dark' ? 'sunny-outline' : 'moon-outline'}
                  size={18}
                  color={colors.textOnPrimary}
                />
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('profile.language')}: ${currentLang.toUpperCase()}`}
                onPress={cycleLanguage}
                style={({ pressed }) => [
                  styles.roundControl,
                  {
                    backgroundColor: colors.surfaceGlass,
                    borderColor: colors.surfaceGlassBorder,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Text variant="caption" bold style={{ color: colors.textOnPrimary }}>
                  {currentLang.toUpperCase()}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('notifications.title')}
                onPress={() => router.push('/notifications')}
                style={({ pressed }) => [
                  styles.roundControl,
                  {
                    backgroundColor: colors.surfaceGlass,
                    borderColor: colors.surfaceGlassBorder,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Ionicons name="notifications-outline" size={19} color={colors.textOnPrimary} />
                {unreadCount > 0 ? (
                  <View style={[styles.badgePill, { backgroundColor: colors.accent }]}>
                    <Text variant="caption" bold style={styles.badgeText}>
                      {unreadCount > 9 ? '9+' : String(unreadCount)}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            </View>
          </View>

          <View style={styles.greetingBlock}>
            <Text
              variant="caption"
              semibold
              style={styles.sloganText}
            >
              {`${t('home.welcomeSmall')} · ${t('home.slogan')}`}
            </Text>
            <Text variant="headline" bold style={styles.greetingTitle}>
              {greeting}
            </Text>
          </View>

          {/* Concept B translucent glass search bar */}
          <PressableScale
            accessibilityRole="search"
            accessibilityLabel={t('home.searchPlaceholder')}
            haptic="light"
            onPress={() => router.push('/doctors')}
            style={styles.glassSearchBar}
          >
            <Ionicons name="search" size={19} color="rgba(255, 255, 255, 0.92)" />
            <Text numberOfLines={1} style={styles.glassSearchText}>
              {t('home.searchPlaceholder')}
            </Text>
            <Ionicons name="options-outline" size={18} color="rgba(255, 255, 255, 0.8)" />
          </PressableScale>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
    paddingBottom: spacing.xl + 26,
    overflow: 'hidden',
  },
  inner: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  logo: {
    width: 128,
    height: 24,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  roundControl: {
    minWidth: MIN_TOUCH_TARGET - 2,
    minHeight: MIN_TOUCH_TARGET - 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgePill: {
    position: 'absolute',
    top: 3,
    right: 3,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    lineHeight: 12,
  },
  greetingBlock: {
    marginTop: spacing.xl + 16,
    gap: 2,
  },
  sloganText: {
    color: 'rgba(255, 255, 255, 0.82)',
    letterSpacing: 0.3,
  },
  greetingTitle: {
    color: '#FFFFFF',
    ...Platform.select({
      ios: {
        textShadowColor: 'rgba(0, 14, 92, 0.45)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 6,
      },
      default: {},
    }),
  },
  glassSearchBar: {
    minHeight: 50,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.30)',
  },
  glassSearchText: {
    flex: 1,
    color: 'rgba(255, 255, 255, 0.88)',
    fontSize: 14.5,
  },
});
