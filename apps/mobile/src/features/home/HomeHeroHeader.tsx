import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { PressableScale, Text } from '@/components/ui';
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
import { fetchOwnProfile } from '@/services/patientService';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const OPTIMED_LOGO_LIGHT = require('../../../assets/images/logo-light.png') as number;

export function HomeHeroHeader() {
  const { t, i18n } = useTranslation();
  const { colors, scheme, toggleScheme } = useTheme();
  const router = useRouter();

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
    void setAppLanguage(next);
  };

  const firstName = profileQuery.data?.firstName?.trim();
  const greeting = firstName
    ? t('home.greetingNamed', { name: firstName })
    : t('home.greetingGuest');

  const gradientColors: readonly [string, string, string] =
    scheme === 'dark'
      ? ['#070E36', '#0A1652', '#132470']
      : ['#00106B', '#00158A', '#0D26A8'];

  return (
    <LinearGradient
      colors={gradientColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.hero}
    >
      <View pointerEvents="none" style={styles.decorLayer}>
        <View style={[styles.decorCircleLarge, { backgroundColor: colors.headerDecor }]} />
        <View style={[styles.decorCircleSmall, { backgroundColor: colors.headerDecor }]} />
      </View>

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
                onPress={() => void toggleScheme()}
                style={({ pressed }) => [
                  styles.roundControl,
                  { backgroundColor: colors.headerControlBg, opacity: pressed ? 0.8 : 1 },
                ]}
              >
                <Ionicons
                  name={scheme === 'dark' ? 'sunny-outline' : 'moon-outline'}
                  size={19}
                  color={colors.textOnPrimary}
                />
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('profile.language')}: ${currentLang.toUpperCase()}`}
                onPress={cycleLanguage}
                style={({ pressed }) => [
                  styles.roundControl,
                  { backgroundColor: colors.headerControlBg, opacity: pressed ? 0.8 : 1 },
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
                  { backgroundColor: colors.headerControlBg, opacity: pressed ? 0.8 : 1 },
                ]}
              >
                <Ionicons name="notifications-outline" size={20} color={colors.textOnPrimary} />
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
            <Text variant="caption" bold style={{ color: colors.textOnHeaderMuted }}>
              {`${t('home.welcomeSmall')} · ${t('home.slogan')}`}
            </Text>
            <Text variant="title" bold style={{ color: colors.textOnPrimary }}>
              {greeting}
            </Text>
          </View>

          {/* Opens the doctor directory, which provides name/branch search. */}
          <PressableScale
            accessibilityRole="search"
            accessibilityLabel={t('home.searchPlaceholder')}
            onPress={() => router.push('/doctors')}
            style={[styles.searchPill, { backgroundColor: colors.surface }]}
          >
            <Ionicons name="search" size={20} color={colors.textSecondary} />
            <Text tone="secondary" numberOfLines={1} style={{ flex: 1 }}>
              {t('home.searchPlaceholder')}
            </Text>
          </PressableScale>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderBottomLeftRadius: radius.xl + 6,
    borderBottomRightRadius: radius.xl + 6,
    paddingBottom: spacing.lg,
    overflow: 'hidden',
  },
  decorLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  decorCircleLarge: {
    position: 'absolute',
    top: -70,
    right: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
    opacity: 0.55,
  },
  decorCircleSmall: {
    position: 'absolute',
    bottom: -40,
    left: -30,
    width: 120,
    height: 120,
    borderRadius: 60,
    opacity: 0.45,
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
    width: 126,
    height: 24,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  roundControl: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgePill: {
    position: 'absolute',
    top: 4,
    right: 4,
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
    gap: 2,
  },
  searchPill: {
    minHeight: 48,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
