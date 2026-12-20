import { useMutation } from '@tanstack/react-query';
import { CONSENT_DRAFT_VERSION } from '@optimed/shared';
import { queryClient } from '@/lib/queryClient';
import { deleteAccountRemote, logoutRemote, requestOtp, verifyOtp } from '@/services/authService';
import { recordConsent } from '@/services/consentService';
import { unregisterStoredPushToken } from '@/services/notificationService';
import { saveOwnProfile } from '@/services/patientService';
import { tokenStorage } from '@/services/tokenStorage';
import { useSessionStore } from '@/store/sessionStore';

export function useRequestOtp() {
  return useMutation({ mutationFn: (phone: string) => requestOtp(phone) });
}

export function useVerifyOtp() {
  const signIn = useSessionStore((state) => state.signIn);
  return useMutation({
    mutationFn: ({ phone, code }: { phone: string; code: string }) => verifyOtp(phone, code),
    onSuccess: async (tokens) => {
      const draft = useSessionStore.getState().pendingRegistration;
      await signIn({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });

      if (draft) {
        useSessionStore.getState().setPendingRegistration(null);
        try {
          await saveOwnProfile({
            firstName: draft.firstName,
            lastName: draft.lastName,
            ...(draft.birthDate ? { birthDate: draft.birthDate } : {}),
            ...(draft.email ? { email: draft.email } : {}),
            gender: 'unspecified',
          });
          await Promise.all([
            recordConsent({
              type: 'privacy_notice',
              version: CONSENT_DRAFT_VERSION,
              granted: true,
            }),
            recordConsent({
              type: 'explicit_consent',
              version: CONSENT_DRAFT_VERSION,
              granted: true,
            }),
            ...(draft.marketingConsent
              ? [
                  recordConsent({
                    type: 'marketing',
                    version: CONSENT_DRAFT_VERSION,
                    granted: true,
                  }),
                ]
              : []),
          ]);
        } catch {
          // If saving draft profile/consents fails, AppGate safely falls back to the consent/profile screens.
        } finally {
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: ['patient'] }),
            queryClient.invalidateQueries({ queryKey: ['consents'] }),
          ]);
        }
      }
    },
  });
}

/** Best-effort server-side revoke, then always wipe local state (even when offline). */
export function useLogout() {
  const signOut = useSessionStore((state) => state.signOut);
  return useMutation({
    mutationFn: async () => {
      await unregisterStoredPushToken();
      const refreshToken = await tokenStorage.getRefreshToken();
      try {
        if (refreshToken) await logoutRemote(refreshToken);
      } catch {
        // offline or already expired: local sign-out below still happens
      }
      await signOut();
    },
  });
}

export function useDeleteAccount() {
  const signOut = useSessionStore((state) => state.signOut);
  return useMutation({
    mutationFn: async (reason?: string) => {
      await unregisterStoredPushToken();
      const result = await deleteAccountRemote(reason ? { reason } : {});
      await signOut();
      return result;
    },
  });
}
