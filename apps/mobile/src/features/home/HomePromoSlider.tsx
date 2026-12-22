import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { HorizontalCarousel } from '@/components/HorizontalCarousel';
import { SmartImage } from '@/components/SmartImage';
import { PressableScale, Text } from '@/components/ui';
import { OPTIMED_HERO_SLIDES } from '@/constants/optimedBrand';
import { radius, spacing, useTheme } from '@/theme';

const SLIDE_WIDTH = 296;
const SLIDE_HEIGHT = 152;

export function HomePromoSlider() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
        {t('home.promoHeading')}
      </Text>
      <HorizontalCarousel
        snapInterval={SLIDE_WIDTH + spacing.sm + 2}
        gap={spacing.sm + 2}
        showIndicator
        itemCount={OPTIMED_HERO_SLIDES.length}
      >
        {OPTIMED_HERO_SLIDES.map((slide) => (
          <PressableScale
            key={slide.id}
            accessibilityRole="button"
            accessibilityLabel={t(slide.titleKey)}
            onPress={() => router.push(slide.targetRoute)}
            containerStyle={styles.cardContainer}
            style={[
              styles.card,
              {
                backgroundColor: colors.headerBackground,
                borderColor: colors.border,
              },
            ]}
          >
            <SmartImage
              source={{ uri: slide.imageUrl }}
              accessibilityLabel={t(slide.titleKey)}
              fallbackIcon="ribbon-outline"
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.scrim}>
              <View style={[styles.eyebrowPill, { backgroundColor: colors.accent }]}>
                <Text
                  variant="caption"
                  bold
                  numberOfLines={1}
                  style={{ color: colors.textOnAccent, fontSize: 10, lineHeight: 12 }}
                >
                  {t(slide.eyebrowKey)}
                </Text>
              </View>
              <View style={styles.titleRow}>
                <Text
                  variant="subtitle"
                  bold
                  numberOfLines={2}
                  style={{ color: '#FFFFFF', flex: 1, fontSize: 15, lineHeight: 20 }}
                >
                  {t(slide.titleKey)}
                </Text>
                <View style={styles.arrowCircle}>
                  <Ionicons name="arrow-forward" size={14} color={colors.primary} />
                </View>
              </View>
            </View>
          </PressableScale>
        ))}
      </HorizontalCarousel>
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    width: SLIDE_WIDTH,
  },
  card: {
    width: '100%',
    height: SLIDE_HEIGHT,
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    padding: spacing.md,
    gap: 6,
    backgroundColor: 'rgba(0, 21, 138, 0.72)',
  },
  eyebrowPill: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  arrowCircle: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
