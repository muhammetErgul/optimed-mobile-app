import type { ReactNode } from 'react';
import {
  Platform,
  StyleSheet,
  Text as RNText,
  type StyleProp,
  type TextProps,
  type TextStyle,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { isRtlLanguage } from '@/i18n';
import {
  fontFamilies,
  fontSizes,
  fontWeights,
  lineHeights,
  useTheme,
  type ColorTokens,
  type TextVariant,
} from '@/theme';

export type TextTone = 'primary' | 'secondary' | 'brand' | 'onPrimary' | 'error' | 'success';

interface Props extends Omit<TextProps, 'style'> {
  variant?: TextVariant;
  tone?: TextTone;
  bold?: boolean;
  semibold?: boolean;
  medium?: boolean;
  children: ReactNode;
  style?: StyleProp<TextStyle>;
}

const TONE_KEYS: Record<TextTone, keyof ColorTokens> = {
  primary: 'textPrimary',
  secondary: 'textSecondary',
  brand: 'textBrand',
  onPrimary: 'textOnPrimary',
  error: 'error',
  success: 'success',
};

const VARIANT_TRACKING: Partial<Record<TextVariant, number>> = {
  headline: -0.6,
  title: -0.35,
  subtitle: -0.2,
};

export function Text({
  variant = 'body',
  tone,
  bold = false,
  semibold = false,
  medium = false,
  style,
  ...rest
}: Props) {
  const { colors } = useTheme();
  const { i18n } = useTranslation();
  const rtl = isRtlLanguage(i18n.language);
  const resolvedTone: TextTone =
    tone ?? (variant === 'headline' || variant === 'title' ? 'brand' : 'primary');

  const fontFamily = bold
    ? fontFamilies.bold
    : semibold
      ? fontFamilies.semibold
      : medium
        ? fontFamilies.medium
        : fontFamilies.regular;

  const fontWeight =
    Platform.OS === 'android'
      ? undefined
      : bold
        ? fontWeights.bold
        : semibold
          ? '600'
          : medium
            ? fontWeights.medium
            : fontWeights.regular;

  const letterSpacing = rtl ? undefined : VARIANT_TRACKING[variant];

  return (
    <RNText
      allowFontScaling
      {...rest}
      style={[
        styles.base,
        {
          fontSize: fontSizes[variant],
          lineHeight: lineHeights[variant],
          fontFamily,
          ...(fontWeight ? { fontWeight } : null),
          ...(letterSpacing !== undefined ? { letterSpacing } : null),
          color: colors[TONE_KEYS[resolvedTone]],
          writingDirection: rtl ? 'rtl' : 'ltr',
        },
        rtl ? styles.rtlText : null,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  base: { includeFontPadding: false },
  rtlText: { textAlign: 'right' },
});
