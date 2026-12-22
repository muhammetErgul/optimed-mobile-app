/**
 * Brand color tokens verified from https://optimed.com.tr/ (live DOM getComputedStyle + style.css).
 * See `docs/brand-colors.md` for exact CSS selectors.
 */
export interface ColorTokens {
  primary: string;
  primaryDark: string;
  primaryLight: string;
  accent: string;
  accentLight: string;
  headerBackground: string;
  headerControlBg: string;
  /** Secondary text on the navy header; stays readable in light and dark themes. */
  textOnHeaderMuted: string;
  /** Soft decorative shape tint used behind header content. */
  headerDecor: string;
  /** Selected-surface tint for cards and rows. */
  surfaceSelected: string;
  background: string;
  surface: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textBrand: string;
  textOnPrimary: string;
  textOnAccent: string;
  success: string;
  successLight: string;
  warning: string;
  warningLight: string;
  error: string;
  errorLight: string;
  info: string;
  infoLight: string;
  skeleton: string;
}

export const lightColors: ColorTokens = {
  primary: '#00158A', // verified: --anarenk, .btn-ana, header section
  primaryDark: '#00106B', // subtle deeper shade for pressed/hero depth
  primaryLight: '#E8EAF5', // verified: #acilanmenu .alan .wid1 a divider & light tint
  accent: '#FE5100', // verified: --turuncu, logo accent & .btn-turuncu
  accentLight: '#FFF1EB', // soft orange tint for high-value / accent badges
  headerBackground: '#00158A', // verified: mobile & desktop top header section containing logolight
  headerControlBg: '#1C309E', // translucent-look navy pill button on #00158A hero
  textOnHeaderMuted: '#C9D0F0', // AA-contrast secondary text on #00158A
  headerDecor: '#1A2FA0', // subtle geometric shape tint on the header
  surfaceSelected: '#F0F3FF', // selected card/row tint
  background: '#F4F7FA', // soft clinical canvas matching Figma v2 card contrast
  surface: '#FFFFFF', // verified: .wid1 & .hastaneitem card background
  border: '#E4E8F0', // clean subtle card & input border
  textPrimary: '#1F1F1F', // verified: --siyah
  textSecondary: '#61667F', // verified: .aciklama li & #footer .alt .copy
  textBrand: '#00158A', // verified: #hastaneler .baslik & #slider .duyurular .baslik
  textOnPrimary: '#FFFFFF', // verified: .btn-ana & header text
  textOnAccent: '#FFFFFF', // verified: .btn-turuncu text (large/bold text & icon badges only)
  success: '#15803D', // standard status color
  successLight: '#DCFCE7', // soft green pill background ("Onaylandı", "SONUÇ ÇIKTI", "7/24 ACİL SERVİS")
  warning: '#C2410C', // high-contrast amber/orange status text
  warningLight: '#FFEDD5', // soft amber pill background ("YÜKSEK", "Bekliyor")
  error: '#EA0005', // verified in :root (--kirmizi)
  errorLight: '#FEE2E2', // soft red pill background
  info: '#0284C7', // clinical sky-blue accent from Figma v2
  infoLight: '#E0F2FE', // soft sky-blue icon & pill background
  skeleton: '#DEE1EB', // verified neutral placeholder tone
};

// Optimed clinical dark palette paired with #00158A brand navy & #FE5100 orange accent.
export const darkColors: ColorTokens = {
  primary: '#3B63FF',
  primaryDark: '#1E3A8A',
  primaryLight: '#1A244D',
  accent: '#FF6B26',
  accentLight: '#3B1E12',
  headerBackground: '#081245',
  headerControlBg: '#16256E',
  textOnHeaderMuted: '#C3CCF2',
  headerDecor: '#0E1B5C',
  surfaceSelected: '#1A2552',
  background: '#0B1024',
  surface: '#131B38',
  border: '#232F5C',
  textPrimary: '#F4F6FC',
  textSecondary: '#A3AED0',
  textBrand: '#DCE4FF',
  textOnPrimary: '#FFFFFF',
  textOnAccent: '#FFFFFF',
  success: '#4ADE80',
  successLight: '#123524',
  warning: '#FBBF24',
  warningLight: '#3B2A10',
  error: '#FF6B6E',
  errorLight: '#3D1820',
  info: '#38BDF8',
  infoLight: '#122B4A',
  skeleton: '#1E2952',
};
