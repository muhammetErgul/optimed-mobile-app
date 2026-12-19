// The website uses the "Poppins" font (verified in style.css). Bundling it needs a font-loading
// dependency (expo-font + @expo-google-fonts/poppins) which is not approved yet, so the platform
// system font is used for now. TODO: verify — decide on Poppins before release.
export const fontSizes = {
  caption: 12,
  body: 16,
  bodyLarge: 18,
  subtitle: 20,
  title: 24,
  headline: 30,
} as const;

export const lineHeights = {
  caption: 16,
  body: 24,
  bodyLarge: 26,
  subtitle: 28,
  title: 32,
  headline: 38,
} as const;

export const fontWeights = {
  regular: '400',
  medium: '500',
  bold: '700',
} as const;

export type TextVariant = keyof typeof fontSizes;
