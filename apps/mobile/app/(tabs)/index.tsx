import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Screen, Text } from '@/components/ui';
import { OptimedIntroVideoCard } from '@/components/OptimedIntroVideoCard';
import { CampaignStrip } from '@/features/home/CampaignStrip';
import { DoctorsPreviewStrip } from '@/features/home/DoctorsPreviewStrip';
import { HealthFeedPreview } from '@/features/home/HealthFeedPreview';
import { HomeHeroHeader } from '@/features/home/HomeHeroHeader';
import { HomePromoSlider } from '@/features/home/HomePromoSlider';
import { HospitalSelector } from '@/features/home/HospitalSelector';
import { OptimedStatsSection } from '@/features/home/OptimedStatsSection';
import { QuickActions } from '@/features/home/QuickActions';
import { UpcomingAppointmentBanner } from '@/features/home/UpcomingAppointmentBanner';
import { WhatsappContactBanner } from '@/features/whatsapp/WhatsappContactBanner';
import { MIN_TOUCH_TARGET, spacing, useTheme } from '@/theme';

export default function HomeScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <Screen showBrandHeader={false} padded={false} safeTop={false}>
      <HomeHeroHeader />

      <View style={styles.body}>
        <HomePromoSlider />
        <UpcomingAppointmentBanner />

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
        <QuickActions />
        <WhatsappContactBanner />
        <HealthFeedPreview />
        <CampaignStrip />
        <OptimedIntroVideoCard />
        <OptimedStatsSection />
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
});
