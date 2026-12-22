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

export function Text({
  variant = 'body',
  tone,
  bold = false,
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
    : medium
      ? fontFamilies.medium
      : fontFamilies.regular;

  const fontWeight =
    Platform.OS === 'android'
      ? undefined
      : bold
        ? fontWeights.bold
        : medium
          ? fontWeights.medium
          : fontWeights.regular;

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
