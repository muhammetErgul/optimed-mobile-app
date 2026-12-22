/** Bundled Poppins font family names loaded via expo-font in app/_layout.tsx. */
export const fontFamilies = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
} as const;

export const fontSizes = {
  caption: 12,
  body: 15,
  bodyLarge: 17,
  subtitle: 19,
  title: 23,
  headline: 28,
} as const;

export const lineHeights = {
  caption: 17,
  body: 23,
  bodyLarge: 25,
  subtitle: 27,
  title: 31,
  headline: 36,
} as const;

export const fontWeights = {
  regular: '400',
  medium: '500',
  bold: '700',
} as const;

export type TextVariant = keyof typeof fontSizes;
