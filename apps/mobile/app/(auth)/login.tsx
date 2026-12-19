import { useTranslation } from 'react-i18next';
import { AuthHeroShell } from '@/features/auth/AuthHeroShell';
import { LoginForm } from '@/features/auth/LoginForm';
import { useSessionStore } from '@/store/sessionStore';

export default function LoginScreen() {
  const { t } = useTranslation();
  const reopenOnboarding = useSessionStore((state) => state.reopenOnboarding);

  return (
    <AuthHeroShell
      title={t('auth.loginTitle')}
      subtitle={t('auth.loginSubtitle')}
      backLabel={t('auth.backToShowcase')}
      onBack={() => void reopenOnboarding()}
    >
      <LoginForm />
    </AuthHeroShell>
  );
}
