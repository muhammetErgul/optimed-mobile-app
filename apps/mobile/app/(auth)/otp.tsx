import { Redirect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AuthHeroShell } from '@/features/auth/AuthHeroShell';
import { OtpForm } from '@/features/auth/OtpForm';
import { useSessionStore } from '@/store/sessionStore';

const VISIBLE_TRAILING_DIGITS = 2;

function maskPhone(phone: string): string {
  return `${phone.slice(0, 3)} ${'•'.repeat(7)}${phone.slice(-VISIBLE_TRAILING_DIGITS)}`;
}

export default function OtpScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const phone = useSessionStore((state) => state.pendingPhone);
  if (!phone) return <Redirect href="/login" />;

  return (
    <AuthHeroShell
      title={t('auth.otpTitle')}
      subtitle={t('auth.otpSubtitle', { phone: maskPhone(phone) })}
      onBack={() => router.back()}
    >
      <OtpForm phone={phone} />
    </AuthHeroShell>
  );
}
