import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Image, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Card, Screen, Text } from '@/components/ui';
import { buildHospitalMapsUrl, HOSPITAL_BRANCH_DIRECTORY } from '@/constants/hospitals';
import { ServicesDrawerModal } from '@/features/onboarding/ServicesDrawerModal';
import {
  isSupportedLanguage,
  LANGUAGE_NAMES,
  setAppLanguage,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from '@/i18n';
import { useSessionStore } from '@/store/sessionStore';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const OPTIMED_LOGO_LIGHT = require('../../assets/images/logo-light.png') as number;

type IconName = keyof typeof Ionicons.glyphMap;

export default function WelcomeScreen() {
  const { t, i18n } = useTranslation();
  const { colors, scheme, toggleScheme } = useTheme();
  const completeOnboarding = useSessionStore((state) => state.completeOnboarding);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showBranches, setShowBranches] = useState(false);

  const currentLang: SupportedLanguage = isSupportedLanguage(i18n.language) ? i18n.language : 'tr';

  const goToLogin = (): void => {
    setDrawerOpen(false);
    void completeOnboarding();
  };

  const services: readonly {
    icon: IconName;
    iconBg: string;
    iconColor: string;
    title: string;
    text: string;
  }[] = [
    {
      icon: 'calendar-outline',
      iconBg: colors.accentLight,
      iconColor: colors.accent,
      title: t('onboarding.appointmentTitle'),
      text: t('onboarding.appointmentText'),
    },
    {
      icon: 'flask-outline',
      iconBg: colors.infoLight,
      iconColor: colors.info,
      title: t('onboarding.resultsTitle'),
      text: t('onboarding.resultsText'),
    },
    {
      icon: 'heart-outline',
      iconBg: colors.successLight,
      iconColor: colors.success,
      title: t('onboarding.medsAndCampaignsTitle'),
      text: t('onboarding.medsAndCampaignsText'),
    },
    {
      icon: 'shield-checkmark-outline',
      iconBg: colors.primaryLight,
      iconColor: colors.primary,
      title: t('onboarding.paymentsTitle'),
      text: t('onboarding.paymentsText'),
    },
  ];

  return (
    <Screen showBrandHeader={false} padded={false} safeTop={false}>
      <View style={[styles.topHeader, { backgroundColor: colors.headerBackground }]}>
        <SafeAreaView edges={['top']}>
          <View style={styles.topBarRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('onboarding.drawerTitle')}
              onPress={() => setDrawerOpen(true)}
              style={[styles.circleControl, { backgroundColor: colors.headerControlBg }]}
            >
              <Ionicons name="menu" size={22} color={colors.textOnPrimary} />
            </Pressable>

            <Image
              source={OPTIMED_LOGO_LIGHT}
              resizeMode="contain"
              accessibilityRole="image"
              accessibilityLabel={t('common.appName')}
              style={styles.topLogo}
            />

            <View style={styles.rightControls}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('theme.toggleLabel')}
                onPress={() => void toggleScheme()}
                style={[styles.circleControl, { backgroundColor: colors.headerControlBg }]}
              >
                <Ionicons
                  name={scheme === 'dark' ? 'sunny-outline' : 'moon-outline'}
                  size={19}
                  color={colors.textOnPrimary}
                />
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('onboarding.skipToLogin')}
                onPress={goToLogin}
                style={[styles.skipPill, { backgroundColor: colors.accent }]}
              >
                <Text variant="caption" bold style={{ color: colors.textOnAccent }}>
                  {t('onboarding.skipToLogin')}
                </Text>
              </Pressable>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.langStrip}
          >
            {SUPPORTED_LANGUAGES.map((lang) => {
              const active = lang === currentLang;
              return (
                <Pressable
                  key={lang}
                  accessibilityRole="radio"
                  accessibilityLabel={LANGUAGE_NAMES[lang]}
                  accessibilityState={{ selected: active }}
                  onPress={() => void setAppLanguage(lang)}
                  style={[
                    styles.langPill,
                    {
                      backgroundColor: active ? colors.surface : colors.headerControlBg,
                    },
                  ]}
                >
                  <Text
                    variant="caption"
                    bold
                    style={{ color: active ? colors.primary : colors.textOnPrimary }}
                  >
                    {`${lang.toUpperCase()} · ${LANGUAGE_NAMES[lang]}`}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </SafeAreaView>
      </View>

      <View style={styles.contentArea}>
        <Card style={styles.showcaseCard}>
          <View style={[styles.showcaseVisual, { backgroundColor: colors.headerBackground }]}>
            <View style={styles.visualTopBadges}>
              <Badge label="7/24" tone="success" icon="medical" />
              <Badge label="KVKK" tone="info" icon="shield-checkmark" />
            </View>

            <Image
              source={OPTIMED_LOGO_LIGHT}
              resizeMode="contain"
              accessibilityRole="image"
              accessibilityLabel={t('common.appName')}
              style={styles.heroLogo}
            />
            <Text variant="caption" bold style={{ color: colors.primaryLight, letterSpacing: 1 }}>
              {t('onboarding.branchesTag')}
            </Text>
          </View>

          <View style={styles.showcaseBody}>
            <Text variant="headline" bold tone="brand" accessibilityRole="header">
              {t('onboarding.title')}
            </Text>
            <Text tone="secondary">{t('onboarding.subtitle')}</Text>

            <View style={styles.serviceList}>
              {services.map((svc) => (
                <View key={svc.title} style={styles.serviceRow}>
                  <View style={[styles.serviceIconCircle, { backgroundColor: svc.iconBg }]}>
                    <Ionicons name={svc.icon} size={20} color={svc.iconColor} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text bold tone="brand">
                      {svc.title}
                    </Text>
                    <Text variant="caption" tone="secondary">
                      {svc.text}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            <View style={styles.ctaStack}>
              <Button
                label={t('onboarding.signInCta')}
                variant="accent"
                icon="log-in-outline"
                onPress={goToLogin}
              />
              <Button
                label={t('onboarding.exploreBranches')}
                variant="outline"
                icon="business-outline"
                onPress={() => setShowBranches((prev) => !prev)}
              />
            </View>
          </View>
        </Card>

        {showBranches ? (
          <View style={{ gap: spacing.sm }}>
            {HOSPITAL_BRANCH_DIRECTORY.map((branch) => (
              <Card key={branch.code}>
                <Text bold tone="brand">
                  {branch.title}
                </Text>
                <Text variant="caption" tone="secondary">
                  {branch.address}
                </Text>
                <View style={styles.branchBtns}>
                  <View style={{ flex: 1 }}>
                    <Button
                      label={`${t('hospitals.callButton')} (${branch.phoneDisplay})`}
                      variant="outline"
                      icon="call-outline"
                      onPress={() => void Linking.openURL(branch.phoneTel)}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button
                      label={t('hospitals.mapButton')}
                      variant="outline"
                      icon="map-outline"
                      onPress={() => void Linking.openURL(buildHospitalMapsUrl(branch.code))}
                    />
                  </View>
                </View>
              </Card>
            ))}
          </View>
        ) : null}
      </View>

      <ServicesDrawerModal
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onProceedSignIn={goToLogin}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topHeader: {
    paddingBottom: spacing.md,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
  },
  topBarRow: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  topLogo: {
    width: 138,
    height: 25,
  },
  rightControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  circleControl: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipPill: {
    minHeight: 38,
    minWidth: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langStrip: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  langPill: {
    minHeight: 34,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentArea: {
    padding: spacing.md,
    gap: spacing.md,
  },
  showcaseCard: {
    padding: 0,
    overflow: 'hidden',
    gap: 0,
  },
  showcaseVisual: {
    paddingVertical: spacing.lg + 4,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  visualTopBadges: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  heroLogo: {
    width: 190,
    height: 36,
  },
  showcaseBody: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  serviceList: {
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  serviceIconCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaStack: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  branchBtns: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
