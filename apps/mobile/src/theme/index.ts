import { useColorScheme } from 'react-native';
import { useThemeStore, type ThemeMode } from '@/store/themeStore';
import { darkColors, lightColors, type ColorTokens } from './colors';

export * from './colors';
export * from './typography';
export * from './spacing';
export * from './radius';
export * from './motion';

export interface Theme {
  scheme: 'light' | 'dark';
  mode: ThemeMode;
  colors: ColorTokens;
  setMode: (mode: ThemeMode) => Promise<void>;
  toggleScheme: () => Promise<void>;
}

export function useTheme(): Theme {
  const osScheme = useColorScheme();
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);
  const toggleRaw = useThemeStore((state) => state.toggleScheme);

  const resolved: 'light' | 'dark' =
    mode === 'system' ? (osScheme === 'dark' ? 'dark' : 'light') : mode;

  return {
    scheme: resolved,
    mode,
    colors: resolved === 'dark' ? darkColors : lightColors,
    setMode,
    toggleScheme: () => toggleRaw(resolved),
  };
}
