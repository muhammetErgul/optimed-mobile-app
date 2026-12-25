import { useEffect, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Image, PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { OptimedWordmark } from '@/components/OptimedWordmark';
import { PressableScale, Text } from '@/components/ui';
import {
  SlideVisualAppointment,
  SlideVisualResults,
  SlideVisualTracking,
} from '@/features/onboarding/OnboardingHeroArt';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import {
  isSupportedLanguage,
  setAppLanguage,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from '@/i18n';
import { triggerSelectionHaptic } from '@/lib/haptics';
import { useSessionStore } from '@/store/sessionStore';
import { MIN_TOUCH_TARGET, easings, radius, spacing, springs, useTheme } from '@/theme';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const OPTIMED_LOGO_LIGHT = require('../../assets/images/logo-light.png') as number;
const TOTAL_SLIDES = 3;
const AUTO_ADVANCE_MS = 4400;
const SLIDE_ANIM_MS = 320;
const SLIDE_OFFSET_X = 32;
const SWIPE_THRESHOLD = 40;

export default function WelcomeScreen() {
  const { t, i18n } = useTranslation();
  const { colors, scheme, toggleScheme } = useTheme();
  const isDark = scheme === 'dark';
  const completeOnboarding = useSessionStore((state) => state.completeOnboarding);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragging, setDragging] = useState(false);
  const reducedMotion = useReducedMotion();

  const directionRef = useRef<1 | -1>(1);
  const fade = useSharedValue(1);
  const slideX = useSharedValue(0);
  const progress = useSharedValue(0);

  const goToSlide = (nextIdx: number, direction: 1 | -1, withHaptic: boolean): void => {
    directionRef.current = direction;
    if (withHaptic) triggerSelectionHaptic();
    setActiveIndex(nextIdx);
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 12 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderGrant: () => setDragging(true),
      onPanResponderRelease: (_, gesture) => {
        setDragging(false);
        if (Math.abs(gesture.dx) > SWIPE_THRESHOLD && Math.abs(gesture.dx) > Math.abs(gesture.dy)) {
          if (gesture.dx < 0) {
            directionRef.current = 1;
            triggerSelectionHaptic();
            setActiveIndex((prev) => (prev + 1) % TOTAL_SLIDES);
          } else {
            directionRef.current = -1;
            triggerSelectionHaptic();
            setActiveIndex((prev) => (prev - 1 + TOTAL_SLIDES) % TOTAL_SLIDES);
          }
        }
      },
      onPanResponderTerminate: () => setDragging(false),
    }),
  ).current;

  useEffect(() => {
    if (reducedMotion || dragging) {
      cancelAnimation(progress);
      progress.value = reducedMotion ? 1 : 0;
      return undefined;
    }
    progress.value = 0;
    progress.value = withTiming(1, {
      duration: AUTO_ADVANCE_MS,
      easing: Easing.linear,
    });
    const timer = setTimeout(() => {
      directionRef.current = 1;
      setActiveIndex((prev) => (prev + 1) % TOTAL_SLIDES);
    }, AUTO_ADVANCE_MS);
    return () => {
      clearTimeout(timer);
      cancelAnimation(progress);
    };
  }, [activeIndex, dragging, progress, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      fade.value = 1;
      slideX.value = 0;
      return;
    }
    fade.value = 0;
    slideX.value = directionRef.current * SLIDE_OFFSET_X;

    fade.value = withTiming(1, { duration: SLIDE_ANIM_MS, easing: easings.standard });
    slideX.value = withSpring(0, springs.gentle);
  }, [activeIndex, fade, reducedMotion, slideX]);

  const visualAnimatedStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ translateX: slideX.value }],
  }));

  const copyAnimatedStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ translateX: slideX.value * 0.5 }],
  }));

  const progressFillStyle = useAnimatedStyle(() => ({
    width: `${Math.round(Math.max(0, Math.min(1, progress.value)) * 100)}%`,
  }));

  const currentLang: SupportedLanguage = isSupportedLanguage(i18n.language) ? i18n.language : 'tr';

  const cycleLanguage = (): void => {
    const idx = SUPPORTED_LANGUAGES.indexOf(currentLang);
    const next = SUPPORTED_LANGUAGES[(idx + 1) % SUPPORTED_LANGUAGES.length] ?? 'tr';
    triggerSelectionHaptic();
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

  const rootBg = isDark ? colors.background : colors.surface;
  const stageBg = isDark ? '#0E1630' : '#F7F5F0';
  const controlBg = isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(0, 21, 138, 0.08)';
  const controlFg = isDark ? colors.textOnPrimary : colors.primary;

  const handlePrimaryPress = (): void => {
    if (isLast) {
      void completeOnboarding();
    } else {
      goToSlide(Math.min(activeIndex + 1, TOTAL_SLIDES - 1), 1, false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: rootBg }]}>
      <ScrollView
        style={{ flex: 1, backgroundColor: rootBg }}
        bounces={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { backgroundColor: rootBg }]}
      >
        <View
          style={[
            styles.heroStage,
            {
              backgroundColor: stageBg,
              borderBottomColor: colors.hairline,
            },
          ]}
        >
          <SafeAreaView edges={['top', 'left', 'right']} style={styles.heroInner}>
            <View style={styles.topBar}>
              {isDark ? (
                <Image
                  source={OPTIMED_LOGO_LIGHT}
                  resizeMode="contain"
                  accessibilityRole="image"
                  accessibilityLabel={t('common.appName')}
                  style={styles.logo}
                />
              ) : (
                <OptimedWordmark size="md" />
              )}

              <View style={styles.topRight}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('theme.toggleLabel')}
                  onPress={() => {
                    triggerSelectionHaptic();
                    void toggleScheme();
                  }}
                  style={({ pressed }) => [
                    styles.iconPill,
                    {
                      backgroundColor: controlBg,
                      opacity: pressed ? 0.72 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name={isDark ? 'sunny-outline' : 'moon-outline'}
                    size={17}
                    color={controlFg}
                  />
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t('profile.language')}: ${currentLang.toUpperCase()}`}
                  onPress={cycleLanguage}
                  style={({ pressed }) => [
                    styles.textPill,
                    {
                      backgroundColor: controlBg,
                      opacity: pressed ? 0.72 : 1,
                    },
                  ]}
                >
                  <Text variant="caption" semibold style={{ color: controlFg }}>
                    {currentLang.toUpperCase()}
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('onboarding.skipToLogin')}
                  onPress={() => void completeOnboarding()}
                  style={({ pressed }) => [
                    styles.textPill,
                    {
                      backgroundColor: controlBg,
                      opacity: pressed ? 0.72 : 1,
                    },
                  ]}
                >
                  <Text variant="caption" semibold style={{ color: controlFg }}>
                    {t('onboarding.skipToLogin')}
                  </Text>
                </Pressable>
              </View>
            </View>

            <Animated.View
              {...panResponder.panHandlers}
              style={[styles.visualWrap, visualAnimatedStyle]}
            >
              {current.visual}
            </Animated.View>
          </SafeAreaView>
        </View>

        <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.lowerPanel}>
          <Animated.View style={[styles.copyBlock, copyAnimatedStyle]}>
            <View style={[styles.eyebrowPill, { backgroundColor: colors.accentLight }]}>
              <Text
                variant="caption"
                bold
                style={{ color: colors.accent, letterSpacing: 1 }}
              >
                {current.eyebrow}
              </Text>
            </View>
            <Text variant="headline" semibold tone="brand" accessibilityRole="header">
              {current.title}
            </Text>
            <Text tone="secondary" style={styles.description}>
              {current.text}
            </Text>
          </Animated.View>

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
                    onPress={() => {
                      if (idx === activeIndex) return;
                      goToSlide(idx, idx > activeIndex ? 1 : -1, true);
                    }}
                    style={[
                      styles.dot,
                      active
                        ? [styles.dotActive, { backgroundColor: colors.hairline }]
                        : { backgroundColor: colors.border },
                    ]}
                  >
                    {active ? (
                      <Animated.View
                        style={[
                          styles.dotFill,
                          { backgroundColor: colors.accent },
                          progressFillStyle,
                        ]}
                      />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.ctaRow}>
              {activeIndex > 0 ? (
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={t('common.back')}
                  haptic="selection"
                  onPress={() => goToSlide(Math.max(activeIndex - 1, 0), -1, false)}
                  style={[styles.backBtn, { backgroundColor: colors.surfaceSubtle }]}
                >
                  <Ionicons name="arrow-back" size={20} color={colors.textBrand} />
                </PressableScale>
              ) : null}

              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={isLast ? t('onboarding.startButton') : t('onboarding.nextButton')}
                haptic
                onPress={handlePrimaryPress}
                containerStyle={{ flex: 1 }}
                style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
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
              </PressableScale>
            </View>
          </View>
        </SafeAreaView>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  heroStage: {
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    borderBottomWidth: 1,
    overflow: 'hidden',
  },
  heroInner: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: MIN_TOUCH_TARGET,
    gap: spacing.sm,
  },
  logo: {
    width: 118,
    height: 22,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconPill: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textPill: {
    minHeight: 38,
    paddingHorizontal: spacing.sm + 4,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  visualWrap: {
    paddingVertical: spacing.xs,
  },
  lowerPanel: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  copyBlock: {
    gap: spacing.sm + 2,
  },
  eyebrowPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  description: {
    fontSize: 15,
    lineHeight: 24,
  },
  footer: {
    gap: spacing.md,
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
    overflow: 'hidden',
  },
  dotActive: {
    width: 36,
  },
  dotFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  backBtn: {
    width: 56,
    height: 56,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    minHeight: 56,
    borderRadius: radius.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
  },
});
