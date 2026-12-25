import { useId } from 'react';
import type { ContentCategoryName } from '@optimed/shared';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { useTheme, type ColorTokens } from '@/theme';

export interface MedicalIllustrationProps {
  category: ContentCategoryName;
  width?: number | `${number}%`;
  height?: number;
  variant?: 'editorial' | 'card' | 'badge';
}

interface Palette {
  bgStart: string;
  bgEnd: string;
  glow: string;
  primary: string;
  secondary: string;
  accent: string;
  line: string;
  highlight: string;
}

function resolvePalette(
  category: ContentCategoryName,
  colors: ColorTokens,
  isDark: boolean,
): Palette {
  switch (category) {
    case 'kardiyoloji':
      return isDark
        ? {
            bgStart: '#1D1330',
            bgEnd: '#0E173A',
            glow: '#FE5100',
            primary: '#FF6B4A',
            secondary: '#3B63FF',
            accent: '#FF9E80',
            line: '#38BDF8',
            highlight: '#FFE4DC',
          }
        : {
            bgStart: '#FFF1EC',
            bgEnd: '#E9EEFA',
            glow: '#FE5100',
            primary: '#E04819',
            secondary: '#00158A',
            accent: '#FE7B4D',
            line: '#0284C7',
            highlight: '#FFFFFF',
          };
    case 'beslenme':
      return isDark
        ? {
            bgStart: '#0D2624',
            bgEnd: '#0E1838',
            glow: '#22C55E',
            primary: '#34D399',
            secondary: '#0EA5E9',
            accent: '#FF8A4C',
            line: '#6EE7B7',
            highlight: '#DCFCE7',
          }
        : {
            bgStart: '#E8F7F0',
            bgEnd: '#EBF2FA',
            glow: '#15803D',
            primary: '#15803D',
            secondary: '#00158A',
            accent: '#FE5100',
            line: '#0D9488',
            highlight: '#FFFFFF',
          };
    case 'cocuk_sagligi':
      return isDark
        ? {
            bgStart: '#0F2242',
            bgEnd: '#10183A',
            glow: '#38BDF8',
            primary: '#38BDF8',
            secondary: '#60A5FA',
            accent: '#FF8A4C',
            line: '#93C5FD',
            highlight: '#E0F2FE',
          }
        : {
            bgStart: '#E5F4FD',
            bgEnd: '#EEF2FB',
            glow: '#0284C7',
            primary: '#0284C7',
            secondary: '#00158A',
            accent: '#FE5100',
            line: '#38BDF8',
            highlight: '#FFFFFF',
          };
    case 'kadin_sagligi':
      return isDark
        ? {
            bgStart: '#2A1838',
            bgEnd: '#10183A',
            glow: '#FF6B26',
            primary: '#FF8360',
            secondary: '#818CF8',
            accent: '#FBBF24',
            line: '#F9A8D4',
            highlight: '#FFE4E6',
          }
        : {
            bgStart: '#FFF1EB',
            bgEnd: '#F0EEFC',
            glow: '#FE5100',
            primary: '#E55A2B',
            secondary: '#283593',
            accent: '#F59E0B',
            line: '#EC4899',
            highlight: '#FFFFFF',
          };
    case 'ortopedi':
      return isDark
        ? {
            bgStart: '#231D30',
            bgEnd: '#0D173A',
            glow: '#F59E0B',
            primary: '#93C5FD',
            secondary: '#3B63FF',
            accent: '#FF8A4C',
            line: '#FBBF24',
            highlight: '#E0E7FF',
          }
        : {
            bgStart: '#FFF4E8',
            bgEnd: '#EAEFF8',
            glow: '#C2410C',
            primary: '#00158A',
            secondary: '#475569',
            accent: '#FE5100',
            line: '#0284C7',
            highlight: '#FFFFFF',
          };
    case 'duyuru':
      return isDark
        ? {
            bgStart: '#13245C',
            bgEnd: '#091130',
            glow: '#3B63FF',
            primary: '#60A5FA',
            secondary: '#3B63FF',
            accent: '#FF6B26',
            line: '#93C5FD',
            highlight: '#FFFFFF',
          }
        : {
            bgStart: '#E8EEFA',
            bgEnd: '#F3F6FC',
            glow: '#00158A',
            primary: '#00158A',
            secondary: '#1D4ED8',
            accent: '#FE5100',
            line: '#0284C7',
            highlight: '#FFFFFF',
          };
    case 'genel_saglik':
    default:
      return isDark
        ? {
            bgStart: '#10214D',
            bgEnd: '#0B1330',
            glow: '#38BDF8',
            primary: '#60A5FA',
            secondary: colors.primary,
            accent: '#FF6B26',
            line: '#38BDF8',
            highlight: '#E0F2FE',
          }
        : {
            bgStart: '#E9F2FB',
            bgEnd: '#EEF0F8',
            glow: '#0284C7',
            primary: '#00158A',
            secondary: '#0284C7',
            accent: '#FE5100',
            line: '#0EA5E9',
            highlight: '#FFFFFF',
          };
  }
}

/**
 * Custom layered anatomical and editorial medical SVG illustrations
 * covering all 7 Optimed health content categories. Zero external dependencies.
 */
export function MedicalIllustration({
  category,
  width = '100%',
  height = 176,
  variant = 'editorial',
}: MedicalIllustrationProps) {
  const { colors, scheme } = useTheme();
  const isDark = scheme === 'dark';
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const p = resolvePalette(category, colors, isDark);

  const bgId = `bg_${uid}`;
  const glowId = `gl_${uid}`;
  const formId = `fm_${uid}`;
  const secId = `sc_${uid}`;

  const isBadge = variant === 'badge';
  const preserveAspectRatio = isBadge ? 'xMidYMid meet' : 'xMidYMid slice';

  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 320 180"
      preserveAspectRatio={preserveAspectRatio}
      accessible={false}
    >
      <Defs>
        <LinearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor={p.bgStart} />
          <Stop offset="100%" stopColor={p.bgEnd} />
        </LinearGradient>
        <RadialGradient id={glowId} cx="52%" cy="48%" r="48%">
          <Stop offset="0%" stopColor={p.glow} stopOpacity={isDark ? 0.34 : 0.16} />
          <Stop offset="70%" stopColor={p.glow} stopOpacity={isDark ? 0.08 : 0.04} />
          <Stop offset="100%" stopColor={p.glow} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={formId} x1="0" y1="0" x2="0.85" y2="1">
          <Stop offset="0%" stopColor={p.accent} />
          <Stop offset="100%" stopColor={p.primary} />
        </LinearGradient>
        <LinearGradient id={secId} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor={p.secondary} stopOpacity={0.95} />
          <Stop offset="100%" stopColor={p.line} stopOpacity={0.85} />
        </LinearGradient>
      </Defs>

      {!isBadge ? <Rect x="0" y="0" width="320" height="180" fill={`url(#${bgId})`} /> : null}
      <Circle cx="164" cy="88" r="108" fill={`url(#${glowId})`} />

      {/* Subtle clinical grid accents */}
      {!isBadge ? (
        <G opacity={isDark ? 0.12 : 0.18}>
          <Circle cx="160" cy="90" r="66" fill="none" stroke={p.secondary} strokeWidth="0.8" strokeDasharray="3 6" />
          <Circle cx="160" cy="90" r="92" fill="none" stroke={p.secondary} strokeWidth="0.6" strokeDasharray="2 8" />
          <Line x1="28" y1="152" x2="292" y2="152" stroke={p.secondary} strokeWidth="0.7" opacity={0.4} />
        </G>
      ) : null}

      {category === 'kardiyoloji' ? (
        <G>
          {/* Aortic arch & superior vena cava */}
          <Path
            d="M150 64 C149 42, 162 28, 174 30 C183 32, 184 44, 180 58"
            fill="none"
            stroke={`url(#${secId})`}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <Path
            d="M136 66 L133 43"
            fill="none"
            stroke={p.secondary}
            strokeWidth="8"
            strokeLinecap="round"
            opacity={0.75}
          />
          <Path
            d="M167 30 L169 20 M176 32 L182 22"
            fill="none"
            stroke={p.accent}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          {/* Anatomical stylized heart chamber */}
          <Path
            d="M160 64 C148 48, 120 52, 118 82 C116 112, 148 134, 164 146 C180 132, 206 108, 202 80 C199 54, 174 48, 160 64 Z"
            fill={`url(#${formId})`}
          />
          {/* Subtle chamber depth reflection */}
          <Path
            d="M132 76 C130 92, 138 106, 150 116"
            fill="none"
            stroke={p.highlight}
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity={0.45}
          />
          {/* Coronary branch lines */}
          <Path
            d="M160 72 C164 90, 172 104, 178 118 M166 96 C158 102, 152 110, 148 122"
            fill="none"
            stroke={p.highlight}
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity={0.5}
          />
          {/* Luminous ECG pulse trace */}
          <Path
            d="M28 104 L98 104 L112 88 L126 122 L144 64 L162 128 L176 92 L190 104 L292 104"
            fill="none"
            stroke={p.line}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx="144" cy="64" r="4.5" fill={p.highlight} stroke={p.line} strokeWidth="2.5" />
          <Circle cx="228" cy="104" r="4" fill={p.accent} />
        </G>
      ) : null}

      {category === 'beslenme' ? (
        <G>
          {/* Metabolic balance rings */}
          <Circle cx="160" cy="90" r="52" fill={p.highlight} opacity={isDark ? 0.08 : 0.72} />
          <Circle cx="160" cy="90" r="44" fill="none" stroke={`url(#${secId})`} strokeWidth="2.2" />
          {/* Botanical layered leaf */}
          <Path
            d="M160 128 C126 116, 118 76, 160 40 C202 76, 194 116, 160 128 Z"
            fill={`url(#${formId})`}
            opacity={0.92}
          />
          <Path
            d="M160 126 C140 106, 138 78, 160 46"
            fill="none"
            stroke={p.highlight}
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity={0.55}
          />
          <Path
            d="M160 128 L160 54 M160 102 L142 90 M160 88 L178 76 M160 74 L146 64"
            fill="none"
            stroke={p.highlight}
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity={0.75}
          />
          {/* Secondary balancing seed/leaf */}
          <Path
            d="M188 120 C204 118, 222 104, 222 86 C204 86, 190 100, 188 120 Z"
            fill={`url(#${secId})`}
          />
          {/* Molecular energy nodes */}
          <Circle cx="94" cy="64" r="8" fill={p.accent} opacity={0.85} />
          <Circle cx="232" cy="54" r="5.5" fill={p.primary} opacity={0.85} />
          <Circle cx="106" cy="122" r="4.5" fill={p.line} />
          <Path
            d="M94 64 Q124 44, 152 46 M192 56 Q216 44, 232 54"
            fill="none"
            stroke={p.line}
            strokeWidth="1.4"
            strokeDasharray="4 4"
            opacity={0.7}
          />
        </G>
      ) : null}

      {category === 'cocuk_sagligi' ? (
        <G>
          {/* Protective embracing arcs */}
          <Path
            d="M84 114 C96 58, 224 58, 236 114"
            fill="none"
            stroke={`url(#${secId})`}
            strokeWidth="10"
            strokeLinecap="round"
            opacity={0.28}
          />
          <Path
            d="M104 118 C114 74, 206 74, 216 118"
            fill="none"
            stroke={`url(#${secId})`}
            strokeWidth="6"
            strokeLinecap="round"
            opacity={0.55}
          />
          {/* Growth milestone pillars */}
          <Rect x="116" y="102" width="16" height="30" rx="8" fill={p.line} opacity={0.65} />
          <Rect x="142" y="84" width="16" height="48" rx="8" fill={p.primary} opacity={0.82} />
          <Rect x="168" y="64" width="16" height="68" rx="8" fill={p.secondary} opacity={0.92} />
          <Rect x="194" y="48" width="16" height="84" rx="8" fill={`url(#${formId})`} />
          {/* Rising care trajectory curve */}
          <Path
            d="M92 126 Q134 100, 162 74 T232 42"
            fill="none"
            stroke={p.highlight}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <Circle cx="232" cy="42" r="7" fill={p.accent} stroke={p.highlight} strokeWidth="2.5" />
          {/* Playful gentle star dots */}
          <Circle cx="98" cy="54" r="5" fill={p.accent} opacity={0.85} />
          <Circle cx="122" cy="40" r="3" fill={p.line} opacity={0.9} />
          <Circle cx="246" cy="82" r="4" fill={p.primary} opacity={0.7} />
        </G>
      ) : null}

      {category === 'kadin_sagligi' ? (
        <G>
          {/* Delicate cycle orbit */}
          <Ellipse
            cx="160"
            cy="92"
            rx="70"
            ry="44"
            fill="none"
            stroke={p.line}
            strokeWidth="1.6"
            strokeDasharray="4 5"
            opacity={0.6}
            transform="rotate(-12 160 92)"
          />
          {/* Layered lotus / vitality petals */}
          <Path
            d="M160 128 C126 116, 102 90, 118 66 C138 72, 152 94, 160 128 Z"
            fill={p.secondary}
            opacity={0.42}
          />
          <Path
            d="M160 128 C194 116, 218 90, 202 66 C182 72, 168 94, 160 128 Z"
            fill={p.secondary}
            opacity={0.42}
          />
          <Path
            d="M160 128 C134 102, 128 68, 160 40 C192 68, 186 102, 160 128 Z"
            fill={`url(#${formId})`}
          />
          <Path
            d="M160 126 C142 108, 144 82, 160 56 C176 82, 178 108, 160 126 Z"
            fill={p.highlight}
            opacity={0.35}
          />
          {/* Soft balance nodes */}
          <Circle cx="160" cy="40" r="5" fill={p.highlight} stroke={p.accent} strokeWidth="2.5" />
          <Circle cx="102" cy="100" r="4.5" fill={p.accent} opacity={0.85} />
          <Circle cx="220" cy="78" r="5.5" fill={p.line} opacity={0.85} />
          <Circle cx="160" cy="134" r="3.5" fill={p.secondary} />
        </G>
      ) : null}

      {category === 'ortopedi' ? (
        <G>
          {/* Kinematic range-of-motion arcs */}
          <Path
            d="M108 56 C86 84, 86 116, 112 140"
            fill="none"
            stroke={p.accent}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeDasharray="5 5"
          />
          <Path
            d="M212 46 C234 74, 234 106, 208 134"
            fill="none"
            stroke={p.line}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeDasharray="5 5"
          />
          {/* Anatomical stylized spine axis */}
          <Path
            d="M166 26 C148 54, 174 86, 158 118 C153 130, 156 142, 162 152"
            fill="none"
            stroke={p.line}
            strokeWidth="3"
            strokeLinecap="round"
            opacity={0.45}
          />
          {/* 5 layered vertebrae blocks with intervertebral discs */}
          <G>
            <Rect x="142" y="34" width="44" height="14" rx="7" fill={`url(#${secId})`} transform="rotate(-6 164 41)" />
            <Ellipse cx="162" cy="54" rx="14" ry="3.2" fill={p.accent} opacity={0.9} />
            <Rect x="136" y="60" width="50" height="15" rx="7.5" fill={p.primary} transform="rotate(2 161 67)" />
            <Ellipse cx="162" cy="80" rx="15" ry="3.4" fill={p.accent} opacity={0.9} />
            <Rect x="134" y="86" width="54" height="16" rx="8" fill={`url(#${secId})`} transform="rotate(3 161 94)" />
            <Ellipse cx="161" cy="107" rx="15.5" ry="3.4" fill={p.accent} opacity={0.9} />
            <Rect x="136" y="113" width="48" height="15" rx="7.5" fill={p.primary} transform="rotate(-3 160 120)" />
            <Ellipse cx="160" cy="133" rx="14" ry="3.2" fill={p.accent} opacity={0.9} />
            <Rect x="141" y="139" width="40" height="13" rx="6.5" fill={`url(#${formId})`} transform="rotate(-5 161 145)" />
          </G>
          {/* Joint highlight nodes */}
          <Circle cx="102" cy="96" r="5" fill={p.accent} />
          <Circle cx="222" cy="86" r="5" fill={p.line} />
        </G>
      ) : null}

      {category === 'duyuru' ? (
        <G>
          {/* Broadcast / announcement concentric waves */}
          <Path
            d="M204 62 C220 76, 220 104, 204 118"
            fill="none"
            stroke={p.accent}
            strokeWidth="3"
            strokeLinecap="round"
            opacity={0.9}
          />
          <Path
            d="M222 48 C246 70, 246 110, 222 132"
            fill="none"
            stroke={p.line}
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity={0.65}
          />
          <Path
            d="M116 62 C100 76, 100 104, 116 118"
            fill="none"
            stroke={p.primary}
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity={0.45}
          />
          {/* Layered medical shield / Optimed emblem */}
          <Path
            d="M160 36 L202 52 V88 C202 116, 182 136, 160 146 C138 136, 118 116, 118 88 V52 L160 36 Z"
            fill={`url(#${secId})`}
          />
          <Path
            d="M160 47 L191 59 V87 C191 108, 176 125, 160 133 C144 125, 129 108, 129 87 V59 L160 47 Z"
            fill={p.highlight}
            opacity={isDark ? 0.14 : 0.92}
          />
          {/* Precision medical cross */}
          <Rect x="153" y="68" width="14" height="44" rx="5" fill={`url(#${formId})`} />
          <Rect x="138" y="83" width="44" height="14" rx="5" fill={`url(#${formId})`} />
          <Circle cx="234" cy="50" r="4.5" fill={p.accent} />
        </G>
      ) : null}

      {category === 'genel_saglik' ? (
        <G>
          {/* Soft double-helix / preventive rhythm wave */}
          <Path
            d="M44 64 C84 64, 96 118, 136 118 C176 118, 188 64, 228 64 C252 64, 266 80, 278 90"
            fill="none"
            stroke={p.line}
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity={0.65}
          />
          <Path
            d="M44 118 C84 118, 96 64, 136 64 C176 64, 188 118, 228 118 C252 118, 266 102, 278 90"
            fill="none"
            stroke={p.accent}
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity={0.55}
          />
          {/* Translucent rounded medical emblem */}
          <Circle cx="160" cy="90" r="44" fill={p.highlight} opacity={isDark ? 0.12 : 0.9} />
          <Circle cx="160" cy="90" r="44" fill="none" stroke={`url(#${secId})`} strokeWidth="2.5" />
          <Rect x="151" y="64" width="18" height="52" rx="7" fill={`url(#${secId})`} />
          <Rect x="134" y="81" width="52" height="18" rx="7" fill={`url(#${secId})`} />
          <Circle cx="160" cy="90" r="6" fill={p.accent} />
          {/* Orbiting clinical nodes */}
          <Circle cx="94" cy="90" r="5" fill={p.primary} opacity={0.85} />
          <Circle cx="226" cy="90" r="5" fill={p.accent} opacity={0.85} />
        </G>
      ) : null}
    </Svg>
  );
}
