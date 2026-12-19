import type { ReactNode } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Card, Screen, Text } from '@/components/ui';
import {
  isSupportedLanguage,
  setAppLanguage,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from '@/i18n';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const OPTIMED_LOGO_LIGHT = require('../../../assets/images/logo-light.png') as number;

interface Props {
  title: string;
  subtitle: string;
  onBack?: () => void;
  backLabel?: string;
  children: ReactNode;
}

export function AuthHeroShell({ title, subtitle, onBack, backLabel, children }: Props) {
  const { t, i18n } = useTranslation();
  const { colors, scheme, toggleScheme } = useTheme();

  const currentLang: SupportedLanguage = isSupportedLanguage(i18n.language) ? i18n.language : 'tr';

  const cycleLanguage = (): void => {
    const idx = SUPPORTED_LANGUAGES.indexOf(currentLang);
    const next = SUPPORTED_LANGUAGES[(idx + 1) % SUPPORTED_LANGUAGES.length] ?? 'tr';
    void setAppLanguage(next);
  };

  return (
    <Screen showBrandHeader={false} padded={false} safeTop={false}>
      <View style={[styles.hero, { backgroundColor: colors.headerBackground }]}>
        <SafeAreaView edges={['top']}>
          <View style={styles.topControlsRow}>
            {onBack ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={backLabel ?? t('common.back')}
                onPress={onBack}
                style={[styles.circleBtn, { backgroundColor: colors.headerControlBg }]}
              >
                <Ionicons name="chevron-back" size={20} color={colors.textOnPrimary} />
              </Pressable>
            ) : (
              <View style={styles.circleSpacer} />
            )}

            <View style={styles.rightControls}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('profile.language')}: ${currentLang.toUpperCase()}`}
                onPress={cycleLanguage}
                style={[styles.circleBtn, { backgroundColor: colors.headerControlBg }]}
              >
                <Text variant="caption" bold style={{ color: colors.textOnPrimary }}>
                  {currentLang.toUpperCase()}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('theme.toggleLabel')}
                onPress={() => void toggleScheme()}
                style={[styles.circleBtn, { backgroundColor: colors.headerControlBg }]}
              >
                <Ionicons
                  name={scheme === 'dark' ? 'sunny-outline' : 'moon-outline'}
                  size={19}
                  color={colors.textOnPrimary}
                />
              </Pressable>
            </View>
          </View>

          <View style={styles.heroInner}>
            <View style={[styles.logoTile, { backgroundColor: colors.headerControlBg }]}>
              <Image
                source={OPTIMED_LOGO_LIGHT}
                resizeMode="contain"
                accessibilityRole="image"
                accessibilityLabel={t('common.appName')}
                style={styles.logo}
              />
            </View>
            <Text variant="caption" style={{ color: colors.primaryLight }}>
              {t('auth.heroSubtitle')}
            </Text>
          </View>
        </SafeAreaView>
      </View>

      <View style={styles.cardContainer}>
        <Card style={styles.authCard}>
          <Text variant="title" bold tone="brand" accessibilityRole="header">
            {title}
          </Text>
          <Text tone="secondary">{subtitle}</Text>
          <View style={styles.formGap}>{children}</View>
        </Card>

        <View style={styles.kvkkRow}>
          <Ionicons name="shield-checkmark-outline" size={16} color={colors.textSecondary} />
          <Text variant="caption" tone="secondary">
            {t('auth.kvkkShieldNote')}
          </Text>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingBottom: spacing.xxl + spacing.md,
    borderBottomLeftRadius: radius.xl + 8,
    borderBottomRightRadius: radius.xl + 8,
  },
  topControlsRow: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rightControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  circleBtn: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleSpacer: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
  },
  heroInner: {
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  logoTile: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 196,
    height: 36,
  },
  cardContainer: {
    marginTop: -spacing.xl,
    paddingHorizontal: spacing.md,
    gap: spacing.lg,
  },
  authCard: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  formGap: {
    marginTop: spacing.xs,
    gap: spacing.md,
  },
  kvkkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
  },
});
