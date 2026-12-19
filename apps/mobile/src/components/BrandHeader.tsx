import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, setAppLanguage, type SupportedLanguage } from '@/i18n';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';
import { Text } from './ui/Text';

// High-resolution transparent white + orange logo from optimed.com.tr (`1280x237`, aspect ~5.4:1).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const OPTIMED_LOGO_LIGHT = require('../../assets/images/logo-light.png') as number;

const LOGO_WIDTH = 152;
const LOGO_HEIGHT = 28;

export function BrandHeader() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();

  const currentLang = (
    SUPPORTED_LANGUAGES.includes(i18n.language as SupportedLanguage) ? i18n.language : 'tr'
  ) as SupportedLanguage;

  const cycleLanguage = (): void => {
    const idx = SUPPORTED_LANGUAGES.indexOf(currentLang);
    const next = SUPPORTED_LANGUAGES[(idx + 1) % SUPPORTED_LANGUAGES.length] ?? 'tr';
    void setAppLanguage(next);
  };

  return (
    <View style={[styles.bar, { backgroundColor: colors.headerBackground }]}>
      <Image
        source={OPTIMED_LOGO_LIGHT}
        resizeMode="contain"
        accessibilityRole="image"
        accessibilityLabel={t('common.appName')}
        style={styles.logo}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('profile.language')}: ${currentLang.toUpperCase()}`}
        hitSlop={6}
        onPress={cycleLanguage}
        style={({ pressed }) => [
          styles.langPill,
          {
            borderColor: colors.textOnPrimary,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <Text variant="caption" bold style={{ color: colors.textOnPrimary }}>
          {currentLang.toUpperCase()}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 56,
  },
  logo: {
    width: LOGO_WIDTH,
    height: LOGO_HEIGHT,
  },
  langPill: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: 36,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
