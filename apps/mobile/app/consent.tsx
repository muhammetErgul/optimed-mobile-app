import { useTranslation } from 'react-i18next';
import { Screen, Text } from '@/components/ui';
import { ConsentForm } from '@/features/consent/ConsentForm';

export default function ConsentScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <Text variant="title" bold accessibilityRole="header">
        {t('consent.title')}
      </Text>
      <Text tone="secondary">{t('consent.subtitle')}</Text>
      <ConsentForm />
    </Screen>
  );
}
