import { ONBOARDING_DONE_KEY } from '@/constants/storage';
import { create } from 'zustand';
import { queryClient } from '@/lib/queryClient';
import { secureKv } from '@/services/secureKv';
import { tokenStorage } from '@/services/tokenStorage';

interface SessionState {
  /** True once the stored session has been read; the UI shows a splash until then. */
  bootstrapped: boolean;
  isSignedIn: boolean;
  onboardingDone: boolean;
  /** Phone typed on the login screen, kept in memory only (never in the URL or on disk). */
  pendingPhone: string | null;
  bootstrap: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  reopenOnboarding: () => Promise<void>;
  setPendingPhone: (phone: string | null) => void;
  signIn: (tokens: { accessToken: string; refreshToken: string }) => Promise<void>;
  /** Explicit logout or expired session: wipes tokens and cached server data. */
  signOut: () => Promise<void>;
}

export const useSessionStore = create<SessionState>((set) => ({
  bootstrapped: false,
  isSignedIn: false,
  onboardingDone: false,
  pendingPhone: null,

  async bootstrap() {
    const [refreshToken, onboarding] = await Promise.all([
      tokenStorage.getRefreshToken(),
      secureKv.getItem(ONBOARDING_DONE_KEY),
    ]);
    set({
      bootstrapped: true,
      isSignedIn: refreshToken !== null,
      onboardingDone: onboarding === 'true',
    });
  },

  async completeOnboarding() {
    await secureKv.setItem(ONBOARDING_DONE_KEY, 'true');
    set({ onboardingDone: true });
  },

  async reopenOnboarding() {
    await secureKv.setItem(ONBOARDING_DONE_KEY, 'false');
    set({ onboardingDone: false });
  },

  setPendingPhone: (phone) => set({ pendingPhone: phone }),

  async signIn(tokens) {
    await tokenStorage.setTokens(tokens);
    set({ isSignedIn: true, pendingPhone: null });
  },

  async signOut() {
    await Promise.all([tokenStorage.clear(), secureKv.setItem(ONBOARDING_DONE_KEY, 'false')]);
    queryClient.clear();
    set({ isSignedIn: false, onboardingDone: false, pendingPhone: null });
  },
}));
