/**
 * Verified public brand visuals and social links from https://optimed.com.tr/
 * (pure module without react-native imports so Node tests can import safely).
 */
export interface OptimedHeroSlide {
  readonly id: string;
  readonly imageUrl: string;
  readonly eyebrowKey: 'home.promo1Eyebrow' | 'home.promo2Eyebrow' | 'home.promo3Eyebrow';
  readonly titleKey: 'home.promo1Title' | 'home.promo2Title' | 'home.promo3Title';
  readonly targetRoute: '/hospitals/corlu' | '/appointments/new' | '/hospitals/kapakli';
}

export const OPTIMED_HERO_SLIDES: readonly OptimedHeroSlide[] = [
  {
    id: 'golden-accreditation',
    imageUrl: 'https://optimed.com.tr/app/Images/slider2_1797424480.png',
    eyebrowKey: 'home.promo1Eyebrow',
    titleKey: 'home.promo1Title',
    targetRoute: '/hospitals/corlu',
  },
  {
    id: 'holep-thulep',
    imageUrl:
      'https://optimed.com.tr/app/Images/web-sitesi-slider-girisimsel-radyoloji-1920x814-33_1768553297.png',
    eyebrowKey: 'home.promo2Eyebrow',
    titleKey: 'home.promo2Title',
    targetRoute: '/appointments/new',
  },
  {
    id: 'kapakli-branch',
    imageUrl:
      'https://optimed.com.tr/app/Images/web-sitesi-slider-girisimsel-radyoloji-1920x814-10_1760341421.png',
    eyebrowKey: 'home.promo3Eyebrow',
    titleKey: 'home.promo3Title',
    targetRoute: '/hospitals/kapakli',
  },
] as const;

export const OPTIMED_GLOBE_IMAGE_URL =
  'https://optimed.com.tr/app/Images/dunya_1795169637.png';

export const OPTIMED_EDITORIAL_BACKDROP_URL =
  'https://optimed.com.tr/app/Images/saglikkosesiback_1750683121.jpg';

export const OPTIMED_INTRO_VIDEO = {
  videoId: 'i8xp_s7VS38',
  watchUrl: 'https://www.youtube.com/watch?v=i8xp_s7VS38',
  thumbnailUrl: 'https://i.ytimg.com/vi/i8xp_s7VS38/hqdefault.jpg',
} as const;

/**
 * Builds a privacy-enhanced (`youtube-nocookie.com`) embed URL configured for
 * muted autoplay and seamless looping by default.
 */
export function buildIntroVideoEmbedUrl(muted: boolean): string {
  const params = new URLSearchParams({
    autoplay: '1',
    mute: muted ? '1' : '0',
    loop: '1',
    playlist: OPTIMED_INTRO_VIDEO.videoId,
    controls: muted ? '0' : '1',
    modestbranding: '1',
    rel: '0',
    playsinline: '1',
  });
  return `https://www.youtube-nocookie.com/embed/${OPTIMED_INTRO_VIDEO.videoId}?${params.toString()}`;
}

export interface OptimedSocialLink {
  readonly id: 'instagram' | 'facebook' | 'youtube' | 'linkedin' | 'x';
  readonly label: string;
  readonly url: string;
  readonly icon: 'logo-instagram' | 'logo-facebook' | 'logo-youtube' | 'logo-linkedin' | 'logo-twitter';
}

export const OPTIMED_SOCIAL_LINKS: readonly OptimedSocialLink[] = [
  {
    id: 'instagram',
    label: 'Instagram',
    url: 'https://www.instagram.com/optimedsaglik/',
    icon: 'logo-instagram',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    url: 'https://www.facebook.com/optimed',
    icon: 'logo-facebook',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    url: 'https://www.youtube.com/user/OptimedSH',
    icon: 'logo-youtube',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    url: 'https://tr.linkedin.com/company/optimed-saglik-hizmetleri',
    icon: 'logo-linkedin',
  },
  {
    id: 'x',
    label: 'X',
    url: 'https://x.com/optimedsh',
    icon: 'logo-twitter',
  },
] as const;
