import { create } from 'zustand';
import { THEME_MODE_KEY } from '@/constants/storage';
import { secureKv } from '@/services/secureKv';

export type ThemeMode = 'system' | 'light' | 'dark';

interface ThemePreferenceState {
  mode: ThemeMode;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setMode: (mode: ThemeMode) => Promise<void>;
  toggleScheme: (currentResolved: 'light' | 'dark') => Promise<void>;
}

function isValidMode(val: string | null): val is ThemeMode {
  return val === 'system' || val === 'light' || val === 'dark';
}

export const useThemeStore = create<ThemePreferenceState>((set) => ({
  mode: 'light',
  hydrated: false,

  async hydrate() {
    const saved = await secureKv.getItem(THEME_MODE_KEY);
    set({
      mode: isValidMode(saved) ? saved : 'light',
      hydrated: true,
    });
  },

  async setMode(mode) {
    await secureKv.setItem(THEME_MODE_KEY, mode);
    set({ mode });
  },

  async toggleScheme(currentResolved) {
    const next: ThemeMode = currentResolved === 'dark' ? 'light' : 'dark';
    await secureKv.setItem(THEME_MODE_KEY, next);
    set({ mode: next });
  },
}));
