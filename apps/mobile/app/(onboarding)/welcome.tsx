import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { OptimedWordmark } from '@/components/OptimedWordmark';
import { Text } from '@/components/ui';
import { HOSPITAL_IMAGES } from '@/constants/hospitalImages';
import {
  isSupportedLanguage,
  setAppLanguage,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from '@/i18n';
import { useSessionStore } from '@/store/sessionStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

const TOTAL_SLIDES = 3;

function SlideVisualAppointment() {
  const { colors } = useTheme();
  return (
    <View style={styles.photoStage}>
      <View
        style={[
          styles.photoFrame,
          { backgroundColor: colors.primaryLight, borderColor: colors.border },
        ]}
      >
        <Image
          source={HOSPITAL_IMAGES.cerkezkoy}
          resizeMode="cover"
          accessibilityRole="image"
          accessibilityLabel="Optimed Çerkezköy Hastanesi"
          style={styles.heroPhoto}
        />
      </View>

      <View
        style={[
          styles.floatingBadgeTopRight,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Ionicons name="briefcase-outline" size={20} color={colors.textPrimary} />
      </View>

      <View
        style={[
          styles.floatingBadgeBottomLeft,
          { backgroundColor: colors.primary, borderColor: colors.surface },
        ]}
      >
        <Ionicons name="calendar" size={24} color={colors.textOnPrimary} />
      </View>

      <View
        style={[
          styles.floatingBadgeBottomRight,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Ionicons name="time-outline" size={22} color={colors.accent} />
      </View>
    </View>
  );
}

function SlideVisualResults() {
  const { colors } = useTheme();
  return (
    <View style={styles.orbitStage}>
      <View style={[styles.orbitRingOuter, { borderColor: colors.border }]}>
        <View style={[styles.orbitRingInner, { borderColor: colors.border }]}>
          <View
            style={[
              styles.centerEmblem,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="flask" size={44} color={colors.primary} />
          </View>
        </View>

        <View
          style={[
            styles.orbitDot,
            styles.orbitDotTopLeft,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="sparkles" size={18} color={colors.accent} />
        </View>
        <View
          style={[
            styles.orbitDot,
            styles.orbitDotRight,
            { backgroundColor: colors.infoLight, borderColor: colors.border },
          ]}
        >
          <Ionicons name="trending-up" size={18} color={colors.primary} />
        </View>
        <View
          style={[
            styles.orbitDot,
            styles.orbitDotBottom,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="document-text-outline" size={18} color={colors.textPrimary} />
        </View>
      </View>
    </View>
  );
}

function SlideVisualTracking() {
  const { colors } = useTheme();
  return (
    <View style={styles.orbitStage}>
      <View style={[styles.orbitRingOuter, { borderColor: colors.border }]}>
        <View style={[styles.orbitRingInner, { borderColor: colors.border }]}>
          <View
            style={[
              styles.centerEmblem,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="heart" size={46} color={colors.accent} />
          </View>
        </View>

        <View
          style={[
            styles.orbitDot,
            styles.orbitDotTopLeft,
            { backgroundColor: colors.infoLight, borderColor: colors.border },
          ]}
        >
          <Ionicons name="water-outline" size={18} color={colors.info} />
        </View>
        <View
          style={[
            styles.orbitDot,
            styles.orbitDotTopRight,
            { backgroundColor: colors.primaryLight, borderColor: colors.border },
          ]}
        >
          <Ionicons name="medkit-outline" size={18} color={colors.primary} />
        </View>
        <View
          style={[
            styles.orbitDot,
            styles.orbitDotBottomLeft,
            { backgroundColor: colors.accentLight, borderColor: colors.border },
          ]}
        >
          <Ionicons name="calendar-outline" size={18} color={colors.accent} />
        </View>
        <View
          style={[
            styles.orbitDot,
            styles.orbitDotBottomRight,
            { backgroundColor: colors.successLight, borderColor: colors.border },
          ]}
        >
          <Ionicons name="videocam-outline" size={18} color={colors.success} />
        </View>
      </View>
    </View>
  );
}

export default function WelcomeScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const completeOnboarding = useSessionStore((state) => state.completeOnboarding);
  const [activeIndex, setActiveIndex] = useState(0);

  const currentLang: SupportedLanguage = isSupportedLanguage(i18n.language) ? i18n.language : 'tr';

  const cycleLanguage = (): void => {
    const idx = SUPPORTED_LANGUAGES.indexOf(currentLang);
    const next = SUPPORTED_LANGUAGES[(idx + 1) % SUPPORTED_LANGUAGES.length] ?? 'tr';
    void setAppLanguage(next);
  };

  const slides = [
    {
      eyebrow: t('onboarding.slide1Eyebrow'),
      title: t('onboarding.slide1Title'),
      text: t('onboarding.slide1Text'),
      visual: <SlideVisualAppointment />,
    },
    {
      eyebrow: t('onboarding.slide2Eyebrow'),
      title: t('onboarding.slide2Title'),
      text: t('onboarding.slide2Text'),
      visual: <SlideVisualResults />,
    },
    {
      eyebrow: t('onboarding.slide3Eyebrow'),
      title: t('onboarding.slide3Title'),
      text: t('onboarding.slide3Text'),
      visual: <SlideVisualTracking />,
    },
  ] as const;

  const current = slides[activeIndex] ?? slides[0];
  const isLast = activeIndex === TOTAL_SLIDES - 1;

  const handlePrimaryPress = (): void => {
    if (isLast) {
      void completeOnboarding();
    } else {
      setActiveIndex((prev) => Math.min(prev + 1, TOTAL_SLIDES - 1));
    }
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      style={[styles.root, { backgroundColor: colors.background }]}
    >
      <View style={styles.topBar}>
        <OptimedWordmark size="md" />
        <View style={styles.topRight}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('profile.language')}: ${currentLang.toUpperCase()}`}
            onPress={cycleLanguage}
            style={({ pressed }) => [
              styles.langBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <Text variant="caption" bold tone="brand">
              {currentLang.toUpperCase()}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('onboarding.skipToLogin')}
            onPress={() => void completeOnboarding()}
            style={({ pressed }) => [styles.skipHit, { opacity: pressed ? 0.68 : 1 }]}
          >
            <Text bold style={{ color: colors.accent }}>
              {t('onboarding.skipToLogin')}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.centerBlock}>
        {current.visual}

        <View style={styles.copyBlock}>
          <Text
            variant="caption"
            bold
            style={{ color: colors.accent, letterSpacing: 1.2 }}
          >
            {current.eyebrow}
          </Text>
          <Text variant="headline" bold tone="brand" accessibilityRole="header">
            {current.title}
          </Text>
          <Text tone="secondary" style={styles.description}>
            {current.text}
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.dotsRow}>
          {slides.map((_, idx) => {
            const active = idx === activeIndex;
            return (
              <Pressable
                key={idx}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${idx + 1} / ${TOTAL_SLIDES}`}
                onPress={() => setActiveIndex(idx)}
                style={[
                  styles.dot,
                  active
                    ? [styles.dotActive, { backgroundColor: colors.primary }]
                    : { backgroundColor: colors.border },
                ]}
              />
            );
          })}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isLast ? t('onboarding.startButton') : t('onboarding.nextButton')}
          onPress={handlePrimaryPress}
          style={({ pressed }) => [
            styles.primaryBtn,
            { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 },
          ]}
        >
          {isLast ? (
            <Ionicons name="checkmark" size={20} color={colors.textOnPrimary} />
          ) : null}
          <Text bold style={{ color: colors.textOnPrimary, fontSize: 16 }}>
            {isLast ? t('onboarding.startButton') : t('onboarding.nextButton')}
          </Text>
          {!isLast ? (
            <Ionicons name="arrow-forward" size={18} color={colors.textOnPrimary} />
          ) : null}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    minHeight: MIN_TOUCH_TARGET,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  langBtn: {
    minWidth: 40,
    height: 36,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipHit: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing.xs,
    justifyContent: 'center',
  },
  centerBlock: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.xl,
  },
  photoStage: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    position: 'relative',
  },
  photoFrame: {
    width: '100%',
    height: 248,
    borderRadius: radius.xl + 8,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroPhoto: {
    width: '100%',
    height: '100%',
  },
  floatingBadgeTopRight: {
    position: 'absolute',
    top: 4,
    right: 0,
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingBadgeBottomLeft: {
    position: 'absolute',
    bottom: 0,
    left: 2,
    width: 60,
    height: 60,
    borderRadius: radius.pill,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingBadgeBottomRight: {
    position: 'absolute',
    bottom: 2,
    right: 26,
    width: 50,
    height: 50,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbitStage: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 268,
  },
  orbitRingOuter: {
    width: 244,
    height: 244,
    borderRadius: 122,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  orbitRingInner: {
    width: 176,
    height: 176,
    borderRadius: 88,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerEmblem: {
    width: 108,
    height: 108,
    borderRadius: 54,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbitDot: {
    position: 'absolute',
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbitDotTopLeft: {
    top: 22,
    left: 24,
  },
  orbitDotTopRight: {
    top: 28,
    right: 22,
  },
  orbitDotRight: {
    top: 98,
    right: -12,
  },
  orbitDotBottom: {
    bottom: 10,
    left: 42,
  },
  orbitDotBottomLeft: {
    bottom: 32,
    left: 16,
  },
  orbitDotBottomRight: {
    bottom: 20,
    right: 28,
  },
  copyBlock: {
    gap: spacing.xs + 2,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
  },
  footer: {
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
  },
  dotActive: {
    width: 24,
  },
  primaryBtn: {
    minHeight: 54,
    borderRadius: radius.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
  },
});
