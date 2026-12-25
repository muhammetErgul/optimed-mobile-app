import { useEffect, type ReactNode } from 'react';
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from '@expo-google-fonts/poppins';
import { ActivityIndicator, Platform, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { hydrateStoredLanguage } from '@/i18n';
import { ConfirmDialogHost } from '@/components/ConfirmDialogHost';
import { OfflineBanner } from '@/components/OfflineBanner';
import { Button, ErrorState, Screen } from '@/components/ui';
import { useConsentGate } from '@/features/consent/useConsents';
import { useLogout } from '@/features/auth/useAuth';
import { usePushTokenRegistration } from '@/features/notifications/useNotifications';
import { queryClient } from '@/lib/queryClient';
import { initSentry } from '@/lib/sentry';
import Constants from 'expo-constants';
import { useSessionStore } from '@/store/sessionStore';
import { useProfilePhotoStore } from '@/store/profilePhotoStore';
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
  const { colors, scheme } = useTheme();
  const bootstrapped = useSessionStore((state) => state.bootstrapped);
  const themeHydrated = useThemeStore((state) => state.hydrated);
  const isSignedIn = useSessionStore((state) => state.isSignedIn);
  const onboardingDone = useSessionStore((state) => state.onboardingDone);
  const consent = useConsentGate(isSignedIn);
  const logout = useLogout();
  const consentsOk = consent.status === 'complete';
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  usePushTokenRegistration(isSignedIn && consentsOk);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.style.backgroundColor = colors.background;
      document.body.style.backgroundColor = colors.background;
    }
  }, [colors.background]);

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
      useProfilePhotoStore.getState().hydrate(),
      hydrateStoredLanguage(),
    ]);
  }, []);

  if (!bootstrapped || !themeHydrated || (!fontsLoaded && !fontError)) return <Splash />;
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
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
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
          <Stack.Screen name="about/index" />
        </Stack.Protected>
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="dev/styleguide" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

function WebPhoneFrame({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const { colors, scheme } = useTheme();

  if (Platform.OS !== 'web') {
    return <View style={{ flex: 1, backgroundColor: colors.background }}>{children}</View>;
  }

  if (width < 520) {
    return <View style={{ flex: 1, backgroundColor: colors.background }}>{children}</View>;
  }

  const isDark = scheme === 'dark';
  const frameStyle: ViewStyle = {
    flex: 1,
    width: '100%',
    maxWidth: 430,
    backgroundColor: colors.background,
    overflow: 'hidden',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: isDark ? '#1E293B' : '#D5E0EC',
    ...({
      boxShadow: isDark ? '0 0 40px rgba(0,0,0,0.55)' : '0 0 40px rgba(0,21,138,0.10)',
    } as unknown as ViewStyle),
  };

  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        backgroundColor: isDark ? '#070B19' : '#EBF0F4',
      }}
    >
      <View style={frameStyle}>{children}</View>
    </View>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <WebPhoneFrame>
        <AppGate />
        <ConfirmDialogHost />
      </WebPhoneFrame>
    </QueryClientProvider>
  );
}
