import { useEffect, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Animated, Easing, Image, PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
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
import { useSessionStore } from '@/store/sessionStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const OPTIMED_LOGO_LIGHT = require('../../assets/images/logo-light.png') as number;
const TOTAL_SLIDES = 3;
const AUTO_ADVANCE_MS = 3800;
const SLIDE_ANIM_MS = 320;
const SLIDE_OFFSET_X = 44;
const SWIPE_THRESHOLD = 40;

export default function WelcomeScreen() {
  const { t, i18n } = useTranslation();
  const { colors, scheme } = useTheme();
  const completeOnboarding = useSessionStore((state) => state.completeOnboarding);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragging, setDragging] = useState(false);
  const reducedMotion = useReducedMotion();

  const directionRef = useRef<1 | -1>(1);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideXAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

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
            setActiveIndex((prev) => (prev + 1) % TOTAL_SLIDES);
          } else {
            directionRef.current = -1;
            setActiveIndex((prev) => (prev - 1 + TOTAL_SLIDES) % TOTAL_SLIDES);
          }
        }
      },
      onPanResponderTerminate: () => setDragging(false),
    }),
  ).current;

  useEffect(() => {
    if (reducedMotion || dragging) {
      progressAnim.stopAnimation();
      return undefined;
    }
    progressAnim.setValue(0);
    const anim = Animated.timing(progressAnim, {
      toValue: 1,
      duration: AUTO_ADVANCE_MS,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    anim.start(({ finished }) => {
      if (finished) {
        directionRef.current = 1;
        setActiveIndex((prev) => (prev + 1) % TOTAL_SLIDES);
      }
    });
    return () => anim.stop();
  }, [activeIndex, dragging, progressAnim, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      fadeAnim.setValue(1);
      slideXAnim.setValue(0);
      scaleAnim.setValue(1);
      return undefined;
    }
    fadeAnim.setValue(0);
    slideXAnim.setValue(directionRef.current * SLIDE_OFFSET_X);
    scaleAnim.setValue(0.97);
    const anim = Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: SLIDE_ANIM_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideXAnim, {
        toValue: 0,
        duration: SLIDE_ANIM_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: SLIDE_ANIM_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [activeIndex, fadeAnim, reducedMotion, scaleAnim, slideXAnim]);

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

  const gradientColors: readonly [string, string, string] =
    scheme === 'dark'
      ? ['#070E36', '#0E1C61', '#15277C']
      : ['#00106B', '#00158A', '#0F2BB5'];

  const handlePrimaryPress = (): void => {
    if (isLast) {
      void completeOnboarding();
    } else {
      directionRef.current = 1;
      setActiveIndex((prev) => Math.min(prev + 1, TOTAL_SLIDES - 1));
    }
  };

  const progressWidth = reducedMotion
    ? '100%'
    : progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0%', '100%'],
      });

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroStage}
        >
          <View pointerEvents="none" style={styles.decorLayer}>
            <View style={[styles.decorOrbLarge, { backgroundColor: colors.headerDecor }]} />
            <View style={[styles.decorOrbSmall, { backgroundColor: colors.headerDecor }]} />
          </View>

          <SafeAreaView edges={['top', 'left', 'right']} style={styles.heroInner}>
            <View style={styles.topBar}>
              <Image
                source={OPTIMED_LOGO_LIGHT}
                resizeMode="contain"
                accessibilityRole="image"
                accessibilityLabel={t('common.appName')}
                style={styles.logo}
              />

              <View style={styles.topRight}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t('profile.language')}: ${currentLang.toUpperCase()}`}
                  onPress={cycleLanguage}
                  style={({ pressed }) => [styles.glassPill, { opacity: pressed ? 0.78 : 1 }]}
                >
                  <Text variant="caption" bold style={{ color: colors.textOnPrimary }}>
                    {currentLang.toUpperCase()}
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('onboarding.skipToLogin')}
                  onPress={() => void completeOnboarding()}
                  style={({ pressed }) => [styles.glassPill, { opacity: pressed ? 0.75 : 1 }]}
                >
                  <Text variant="caption" bold style={{ color: colors.textOnHeaderMuted }}>
                    {t('onboarding.skipToLogin')}
                  </Text>
                </Pressable>
              </View>
            </View>

            <Animated.View
              {...panResponder.panHandlers}
              style={[
                styles.visualWrap,
                {
                  opacity: fadeAnim,
                  transform: [{ translateX: slideXAnim }, { scale: scaleAnim }],
                },
              ]}
            >
              {current.visual}
            </Animated.View>
          </SafeAreaView>
        </LinearGradient>

        <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.lowerPanel}>
          <Animated.View
            style={[
              styles.copyBlock,
              { opacity: fadeAnim, transform: [{ translateX: slideXAnim }] },
            ]}
          >
            <View style={[styles.eyebrowPill, { backgroundColor: colors.accentLight }]}>
              <Text
                variant="caption"
                bold
                style={{ color: colors.accent, letterSpacing: 1 }}
              >
                {current.eyebrow}
              </Text>
            </View>
            <Text variant="headline" bold tone="brand" accessibilityRole="header">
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
                      directionRef.current = idx > activeIndex ? 1 : -1;
                      setActiveIndex(idx);
                    }}
                    style={[
                      styles.dot,
                      active
                        ? [styles.dotActive, { backgroundColor: colors.border }]
                        : { backgroundColor: colors.border },
                    ]}
                  >
                    {active ? (
                      <Animated.View
                        style={[
                          styles.dotFill,
                          { backgroundColor: colors.accent, width: progressWidth },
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
                  onPress={() => {
                    directionRef.current = -1;
                    setActiveIndex((prev) => Math.max(prev - 1, 0));
                  }}
                  style={[
                    styles.backBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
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
    overflow: 'hidden',
    position: 'relative',
  },
  decorLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  decorOrbLarge: {
    position: 'absolute',
    top: -80,
    right: -70,
    width: 240,
    height: 240,
    borderRadius: 120,
    opacity: 0.45,
  },
  decorOrbSmall: {
    position: 'absolute',
    bottom: -50,
    left: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    opacity: 0.35,
  },
  heroInner: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: MIN_TOUCH_TARGET,
    gap: spacing.sm,
  },
  logo: {
    width: 128,
    height: 24,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  glassPill: {
    minHeight: 36,
    paddingHorizontal: spacing.sm + 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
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
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  copyBlock: {
    gap: spacing.sm,
  },
  eyebrowPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  description: {
    fontSize: 15,
    lineHeight: 23,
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
    width: 34,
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
    width: 54,
    height: 54,
    borderRadius: radius.xl,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
