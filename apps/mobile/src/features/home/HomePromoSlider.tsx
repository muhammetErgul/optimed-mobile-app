import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text } from '@/components/ui';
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
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {OPTIMED_HERO_SLIDES.map((slide) => (
          <Pressable
            key={slide.id}
            accessibilityRole="button"
            accessibilityLabel={t(slide.titleKey)}
            onPress={() => router.push(slide.targetRoute)}
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: colors.headerBackground,
                borderColor: colors.border,
                opacity: pressed ? 0.9 : 1,
              },
            ]}
          >
            <Image
              source={{ uri: slide.imageUrl }}
              resizeMode="cover"
              accessibilityRole="image"
              accessibilityLabel={t(slide.titleKey)}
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
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: spacing.sm + 2,
  },
  card: {
    width: SLIDE_WIDTH,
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
