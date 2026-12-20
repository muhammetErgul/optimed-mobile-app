import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { hydrateStoredLanguage } from '@/i18n';
import { OfflineBanner } from '@/components/OfflineBanner';
import { Button, ErrorState, Screen } from '@/components/ui';
import { useConsentGate } from '@/features/consent/useConsents';
import { useLogout } from '@/features/auth/useAuth';
import { usePushTokenRegistration } from '@/features/notifications/useNotifications';
import { queryClient } from '@/lib/queryClient';
import { initSentry } from '@/lib/sentry';
import Constants from 'expo-constants';
import { useSessionStore } from '@/store/sessionStore';
import { useThemeStore } from '@/store/themeStore';
import { useTheme } from '@/theme';

function Splash() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  return (
    <View
      accessible
      accessibilityLabel={t('common.loading')}
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.background,
      }}
    >
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );
}

function AppGate() {
  const { t } = useTranslation();
  const { scheme } = useTheme();
  const bootstrapped = useSessionStore((state) => state.bootstrapped);
  const themeHydrated = useThemeStore((state) => state.hydrated);
  const isSignedIn = useSessionStore((state) => state.isSignedIn);
  const onboardingDone = useSessionStore((state) => state.onboardingDone);
  const consent = useConsentGate(isSignedIn);
  const logout = useLogout();
  const consentsOk = consent.status === 'complete';

  usePushTokenRegistration(isSignedIn && consentsOk);

  useEffect(() => {
    const extra = Constants.expoConfig?.extra as
      | { sentryDsn?: string | null; appEnv?: string }
      | undefined;
    initSentry({
      dsn: extra?.sentryDsn ?? process.env.EXPO_PUBLIC_SENTRY_DSN,
      environment: extra?.appEnv ?? (__DEV__ ? 'development' : 'production'),
      release: `optimed-mobile@${Constants.expoConfig?.version ?? '0.1.0'}`,
    });
    void Promise.all([
      useSessionStore.getState().bootstrap(),
      useThemeStore.getState().hydrate(),
      hydrateStoredLanguage(),
    ]);
  }, []);

  if (!bootstrapped || !themeHydrated) return <Splash />;
  if (isSignedIn && consent.status === 'loading') return <Splash />;
  if (isSignedIn && consent.status === 'error') {
    return (
      <Screen>
        <ErrorState onRetry={consent.refetch} />
        <Button label={t('profile.logout')} variant="outline" onPress={() => logout.mutate()} />
      </Screen>
    );
  }

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <OfflineBanner />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!onboardingDone && !isSignedIn}>
          <Stack.Screen name="(onboarding)" />
        </Stack.Protected>
        <Stack.Protected guard={onboardingDone && !isSignedIn}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={isSignedIn && !consentsOk}>
          <Stack.Screen name="consent" />
        </Stack.Protected>
        <Stack.Protected guard={isSignedIn && consentsOk}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="appointments/new" />
          <Stack.Screen name="appointments/assistant" />
          <Stack.Screen name="appointments/triage" />
          <Stack.Screen name="appointments/telehealth" />
          <Stack.Screen name="ai/calorie" />
          <Stack.Screen name="ai/recommendations" />
          <Stack.Screen name="results/[id]" />
          <Stack.Screen name="prescriptions/[id]" />
          <Stack.Screen name="organization/index" />
          <Stack.Screen name="hospitals/index" />
          <Stack.Screen name="hospitals/[code]" />
          <Stack.Screen name="doctors/index" />
          <Stack.Screen name="notifications/index" />
          <Stack.Screen name="feed/index" />
          <Stack.Screen name="privacy/index" />
          <Stack.Screen name="payments/index" />
          <Stack.Screen name="payments/checkout" />
          <Stack.Screen name="payments/result" />
          <Stack.Screen name="payments/receipt/[id]" />
          <Stack.Screen name="relatives/index" />
        </Stack.Protected>
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="dev/styleguide" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppGate />
    </QueryClientProvider>
  );
}
