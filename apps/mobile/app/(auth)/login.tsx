import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { OptimedIntroVideoCard } from '@/components/OptimedIntroVideoCard';
import { OptimedWordmark } from '@/components/OptimedWordmark';
import { Button, Card, Screen, Text } from '@/components/ui';
import { HOSPITAL_IMAGES } from '@/constants/hospitalImages';
import { LoginSheetModal } from '@/features/auth/LoginSheetModal';
import { ServicesDrawerModal } from '@/features/onboarding/ServicesDrawerModal';
import { WhatsappContactModal } from '@/features/whatsapp/WhatsappContactModal';
import {
  isSupportedLanguage,
  setAppLanguage,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from '@/i18n';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

export default function LoginScreen() {
  const { t, i18n } = useTranslation();
  const { colors, scheme, toggleScheme } = useTheme();
  const router = useRouter();
  const [loginOpen, setLoginOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [whatsappOpen, setWhatsappOpen] = useState(false);

  const currentLang: SupportedLanguage = isSupportedLanguage(i18n.language) ? i18n.language : 'tr';

  const cycleLanguage = (): void => {
    const idx = SUPPORTED_LANGUAGES.indexOf(currentLang);
    const next = SUPPORTED_LANGUAGES[(idx + 1) % SUPPORTED_LANGUAGES.length] ?? 'tr';
    void setAppLanguage(next);
  };

  const todayLabel = new Date()
    .toLocaleDateString(currentLang === 'tr' ? 'tr-TR' : currentLang, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    })
    .toLocaleUpperCase(currentLang === 'tr' ? 'tr-TR' : currentLang);

  const bullets: readonly { icon: keyof typeof Ionicons.glyphMap; text: string }[] = [
    { icon: 'calendar-outline', text: t('onboarding.guestBullet1') },
    { icon: 'flask-outline', text: t('onboarding.guestBullet2') },
    { icon: 'heart-outline', text: t('onboarding.guestBullet3') },
  ];

  const servicePills: readonly {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    onPress: () => void;
  }[] = [
    {
      icon: 'people-outline',
      label: t('onboarding.guestServiceDoctors'),
      onPress: () => setLoginOpen(true),
    },
    {
      icon: 'medkit-outline',
      label: t('onboarding.guestServiceDepartments'),
      onPress: () => setLoginOpen(true),
    },
    {
      icon: 'business-outline',
      label: t('onboarding.guestServiceBranches'),
      onPress: () => setDrawerOpen(true),
    },
    {
      icon: 'shield-checkmark-outline',
      label: t('onboarding.guestServiceCheckup'),
      onPress: () => setLoginOpen(true),
    },
    {
      icon: 'newspaper-outline',
      label: t('onboarding.guestServiceFeed'),
      onPress: () => setLoginOpen(true),
    },
    {
      icon: 'logo-whatsapp',
      label: t('onboarding.guestServiceWhatsapp'),
      onPress: () => setWhatsappOpen(true),
    },
  ];

  return (
    <Screen showBrandHeader={false} padded={false}>
      <View style={styles.container}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('onboarding.drawerTitle')}
            onPress={() => setDrawerOpen(true)}
            style={styles.iconHit}
          >
            <Ionicons name="menu" size={24} color={colors.textPrimary} />
          </Pressable>

          <OptimedWordmark size="md" />

          <View style={styles.rightControls}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t('profile.language')}: ${currentLang.toUpperCase()}`}
              onPress={cycleLanguage}
              style={[
                styles.langBadge,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text variant="caption" bold tone="brand">
                {currentLang.toUpperCase()}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('theme.toggleLabel')}
              onPress={() => void toggleScheme()}
              style={styles.iconHit}
            >
              <Ionicons
                name={scheme === 'dark' ? 'sunny-outline' : 'moon-outline'}
                size={21}
                color={colors.textPrimary}
              />
            </Pressable>
          </View>
        </View>

        <View style={styles.greetingBlock}>
          <Text variant="caption" bold tone="secondary" style={{ letterSpacing: 0.8 }}>
            {todayLabel}
          </Text>
          <Text variant="headline" bold tone="brand" accessibilityRole="header">
            {t('onboarding.guestGreeting')}
          </Text>
        </View>

        <Card style={styles.heroCard}>
          <Image
            source={HOSPITAL_IMAGES.corlu}
            resizeMode="cover"
            accessibilityRole="image"
            accessibilityLabel="Optimed International Çorlu Hastanesi"
            style={styles.heroImage}
          />

          <View style={styles.heroBody}>
            <OptimedWordmark size="sm" subtitle="SAĞLIK GRUBU" />

            <Text variant="title" bold tone="brand">
              {t('onboarding.title')}
            </Text>

            <View style={styles.bulletList}>
              {bullets.map((item) => (
                <View key={item.text} style={styles.bulletRow}>
                  <View style={[styles.bulletIcon, { backgroundColor: colors.primaryLight }]}>
                    <Ionicons name={item.icon} size={16} color={colors.primary} />
                  </View>
                  <Text variant="caption" tone="secondary" style={{ flex: 1, fontSize: 13 }}>
                    {item.text}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.ctaStack}>
              <Button
                label={t('auth.loginCta')}
                icon="log-in-outline"
                onPress={() => setLoginOpen(true)}
              />
              <Button
                label={t('auth.registerCta')}
                variant="outline"
                onPress={() => router.push('/register')}
              />
            </View>
          </View>
        </Card>

        <View style={{ gap: spacing.sm }}>
          <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
            {t('onboarding.guestServicesTitle')}
          </Text>
          <View style={styles.servicesGrid}>
            {servicePills.map((svc) => (
              <Pressable
                key={svc.label}
                accessibilityRole="button"
                accessibilityLabel={svc.label}
                onPress={svc.onPress}
                style={({ pressed }) => [
                  styles.servicePill,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: pressed ? 0.82 : 1,
                  },
                ]}
              >
                <Ionicons name={svc.icon} size={18} color={colors.primary} />
                <Text
                  variant="caption"
                  bold
                  tone="brand"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                  style={{ flex: 1, fontSize: 12, lineHeight: 16, letterSpacing: -0.15 }}
                >
                  {svc.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <OptimedIntroVideoCard compact />

        <View style={styles.kvkkFooter}>
          <Ionicons name="shield-checkmark-outline" size={15} color={colors.textSecondary} />
          <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
            {t('auth.kvkkShieldNote')}
          </Text>
        </View>
      </View>

      <LoginSheetModal visible={loginOpen} onClose={() => setLoginOpen(false)} />
      <WhatsappContactModal visible={whatsappOpen} onClose={() => setWhatsappOpen(false)} />
      <ServicesDrawerModal
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onProceedSignIn={() => {
          setDrawerOpen(false);
          setLoginOpen(true);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
    gap: spacing.md,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: MIN_TOUCH_TARGET,
  },
  rightControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  iconHit: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langBadge: {
    minWidth: 38,
    height: 32,
    paddingHorizontal: spacing.xs + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greetingBlock: {
    gap: 2,
  },
  heroCard: {
    padding: 0,
    overflow: 'hidden',
    gap: 0,
  },
  heroImage: {
    width: '100%',
    height: 176,
  },
  heroBody: {
    padding: spacing.lg,
    gap: spacing.sm + 2,
  },
  bulletList: {
    gap: spacing.xs + 2,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  bulletIcon: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaStack: {
    gap: spacing.xs + 2,
    marginTop: spacing.xs,
  },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  servicePill: {
    flexGrow: 1,
    flexBasis: '46%',
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.sm + 4,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  kvkkFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
});
