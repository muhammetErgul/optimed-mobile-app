import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PressableScale, Screen, Text } from '@/components/ui';
import { CampaignStrip } from '@/features/home/CampaignStrip';
import { DoctorsPreviewStrip } from '@/features/home/DoctorsPreviewStrip';
import { HealthFeedPreview } from '@/features/home/HealthFeedPreview';
import { HomeHeroHeader } from '@/features/home/HomeHeroHeader';
import { HomePromoSlider } from '@/features/home/HomePromoSlider';
import { HospitalSelector } from '@/features/home/HospitalSelector';
import { NewResultBanner } from '@/features/home/NewResultBanner';
import { QuickActions } from '@/features/home/QuickActions';
import { UpcomingAppointmentBanner } from '@/features/home/UpcomingAppointmentBanner';
import { WhatsappContactBanner } from '@/features/whatsapp/WhatsappContactBanner';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';

export default function HomeScreen() {
  const { t } = useTranslation();
  const { colors, scheme } = useTheme();
  const router = useRouter();

  const aboutGradient: readonly [string, string, string] =
    scheme === 'dark'
      ? ['#070E36', '#0E1C61', '#15277C']
      : ['#00106B', '#00158A', '#0D26A8'];

  return (
    <Screen showBrandHeader={false} padded={false} safeTop={false}>
      <HomeHeroHeader />

      <View style={styles.body}>
        <UpcomingAppointmentBanner />
        <NewResultBanner />
        <QuickActions />
        <HomePromoSlider />

        <View style={{ gap: spacing.xs }}>
          <View style={styles.sectionHeader}>
            <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
              {t('home.hospitalsHeading')}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.viewAllHospitals')}
              onPress={() => router.push('/hospitals')}
              style={styles.linkHit}
            >
              <Text variant="caption" bold style={{ color: colors.info }}>
                {t('home.viewAllHospitals')}
              </Text>
            </Pressable>
          </View>
          <HospitalSelector />
        </View>

        <DoctorsPreviewStrip />
        <HealthFeedPreview />
        <CampaignStrip />
        <WhatsappContactBanner />

        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('home.aboutCardTitle')}
          haptic
          onPress={() => router.push('/about')}
        >
          <LinearGradient
            colors={aboutGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.aboutCard}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <Text variant="caption" bold style={{ color: colors.accent, letterSpacing: 0.8 }}>
                {t('home.aboutCardEyebrow')}
              </Text>
              <Text variant="subtitle" bold style={{ color: '#FFFFFF' }}>
                {t('home.aboutCardTitle')}
              </Text>
              <Text variant="caption" style={{ color: colors.textOnHeaderMuted }}>
                {t('home.aboutCardSub')}
              </Text>
            </View>
            <View style={[styles.aboutArrow, { backgroundColor: colors.surface }]}>
              <Ionicons name="arrow-forward" size={18} color={colors.primary} />
            </View>
          </LinearGradient>
        </PressableScale>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    padding: spacing.md,
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  linkHit: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  aboutCard: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  aboutArrow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
