import type { Ionicons } from '@expo/vector-icons';
import type { ContentCategoryName } from '@optimed/shared';
import type { ColorTokens } from '@/theme/colors';

type IconName = keyof typeof Ionicons.glyphMap;

export interface CategoryVisualConfig {
  icon: IconName;
  badgeTone: 'accent' | 'info' | 'success' | 'warning' | 'neutral';
  resolveCoverColors: (colors: ColorTokens) => { bg: string; fg: string };
}

export const CONTENT_CATEGORY_VISUALS: Record<ContentCategoryName, CategoryVisualConfig> = {
  kardiyoloji: {
    icon: 'heart-outline',
    badgeTone: 'accent',
    resolveCoverColors: (colors) => ({ bg: colors.errorLight, fg: colors.error }),
  },
  beslenme: {
    icon: 'nutrition-outline',
    badgeTone: 'success',
    resolveCoverColors: (colors) => ({ bg: colors.successLight, fg: colors.success }),
  },
  cocuk_sagligi: {
    icon: 'happy-outline',
    badgeTone: 'info',
    resolveCoverColors: (colors) => ({ bg: colors.infoLight, fg: colors.info }),
  },
  kadin_sagligi: {
    icon: 'flower-outline',
    badgeTone: 'accent',
    resolveCoverColors: (colors) => ({ bg: colors.accentLight, fg: colors.accent }),
  },
  ortopedi: {
    icon: 'body-outline',
    badgeTone: 'warning',
    resolveCoverColors: (colors) => ({ bg: colors.warningLight, fg: colors.warning }),
  },
  duyuru: {
    icon: 'megaphone-outline',
    badgeTone: 'info',
    resolveCoverColors: (colors) => ({ bg: colors.primaryLight, fg: colors.primary }),
  },
  genel_saglik: {
    icon: 'medkit-outline',
    badgeTone: 'neutral',
    resolveCoverColors: (colors) => ({ bg: colors.infoLight, fg: colors.primary }),
  },
};
