import { useMutation } from '@tanstack/react-query';
import { deleteAccountRemote, logoutRemote, requestOtp, verifyOtp } from '@/services/authService';
import { unregisterStoredPushToken } from '@/services/notificationService';
import { tokenStorage } from '@/services/tokenStorage';
import { useSessionStore } from '@/store/sessionStore';

export function useRequestOtp() {
  return useMutation({ mutationFn: (phone: string) => requestOtp(phone) });
}

export function useVerifyOtp() {
  const signIn = useSessionStore((state) => state.signIn);
  return useMutation({
    mutationFn: ({ phone, code }: { phone: string; code: string }) => verifyOtp(phone, code),
    onSuccess: (tokens) =>
      signIn({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }),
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
