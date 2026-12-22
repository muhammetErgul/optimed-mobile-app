import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { OptimedIntroVideoCard } from '@/components/OptimedIntroVideoCard';
import { PageTopBar } from '@/components/PageTopBar';
import { Button, Screen } from '@/components/ui';
import { OptimedStatsSection } from '@/features/home/OptimedStatsSection';
import { WhatsappContactBanner } from '@/features/whatsapp/WhatsappContactBanner';

export default function AboutOptimedScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar
        title={t('profile.menuAbout')}
        subtitle={t('home.slogan')}
        onBack={() => router.back()}
      />

      <OptimedIntroVideoCard />
      <OptimedStatsSection />
      <WhatsappContactBanner />

      <Button
        label={t('hospitals.title')}
        variant="outline"
        icon="location-outline"
        onPress={() => router.push('/hospitals')}
      />
    </Screen>
  );
}
