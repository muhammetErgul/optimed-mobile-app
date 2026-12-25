import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { easings, motion, useTheme } from '@/theme';

interface EditorialPalette {
  navy: string;
  deep: string;
  paper: string;
  coral: string;
  sky: string;
  sage: string;
  groundLine: string;
}

function useEditorialPalette(): EditorialPalette {
  const { scheme } = useTheme();
  if (scheme === 'dark') {
    return {
      navy: '#93B4FF',
      deep: '#1A2B66',
      paper: '#131C38',
      coral: '#FF6B26',
      sky: '#38BDF8',
      sage: '#34D399',
      groundLine: 'rgba(147, 180, 255, 0.28)',
    };
  }
  return {
    navy: '#00158A',
    deep: '#E3E9F7',
    paper: '#FFFFFF',
    coral: '#FE5100',
    sky: '#0284C7',
    sage: '#15803D',
    groundLine: 'rgba(0, 21, 138, 0.25)',
  };
}

function EditorialFloatStage({
  accessibilityLabel,
  children,
}: {
  accessibilityLabel: string;
  children: ReactNode;
}) {
  const reducedMotion = useReducedMotion();
  const phase = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      cancelAnimation(phase);
      phase.value = 0;
      return;
    }
    phase.value = withRepeat(
      withTiming(1, {
        duration: motion.floatCycleMs / 2,
        easing: easings.float,
      }),
      -1,
      true,
    );
    return () => cancelAnimation(phase);
  }, [phase, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => {
    if (reducedMotion) return { transform: [{ translateY: 0 }] };
    return { transform: [{ translateY: -4 + phase.value * 8 }] };
  }, [reducedMotion]);

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel} style={styles.stage}>
      <Animated.View style={[styles.svgFrame, animatedStyle]}>{children}</Animated.View>
    </View>
  );
}

/** Slide 1: Architectural clinic arch, tactile matte calendar block, and warm confirmation seal. */
export function SlideVisualAppointment() {
  const p = useEditorialPalette();

  return (
    <EditorialFloatStage accessibilityLabel="Optimed online randevu ve klinik takvim illüstrasyonu">
      <Svg width="100%" height="100%" viewBox="0 0 300 220" fill="none">
        {/* Soft architectural clinic arch */}
        <Path
          d="M62 188V106C62 56 101 20 150 20C199 20 238 56 238 106V188H62Z"
          fill={p.deep}
        />
        <Path
          d="M80 188V110C80 68 111 38 150 38C189 38 220 68 220 110V188H80Z"
          fill={p.paper}
          stroke={p.navy}
          strokeWidth={1.6}
          strokeOpacity={0.18}
        />

        {/* Delicate floating dots */}
        <Circle cx="46" cy="86" r="6" fill={p.coral} fillOpacity={0.2} />
        <Circle cx="256" cy="64" r="9" fill={p.sky} fillOpacity={0.18} />

        {/* Matte calendar card */}
        <G>
          <Rect
            x="104"
            y="72"
            width="92"
            height="86"
            rx="16"
            fill={p.paper}
            stroke={p.navy}
            strokeWidth={2}
          />
          <Line x1="104" y1="96" x2="196" y2="96" stroke={p.navy} strokeWidth={1.8} />
          {/* Calendar rings */}
          <Circle cx="126" cy="68" r="4.5" fill={p.navy} />
          <Circle cx="174" cy="68" r="4.5" fill={p.navy} />

          {/* Calm date grid tiles */}
          <Rect x="118" y="109" width="17" height="13" rx="4" fill={p.deep} />
          <Rect x="141" y="109" width="17" height="13" rx="4" fill={p.coral} fillOpacity={0.28} />
          <Rect x="164" y="109" width="17" height="13" rx="4" fill={p.deep} />

          <Rect x="118" y="129" width="17" height="13" rx="4" fill={p.deep} />
          <Rect x="141" y="129" width="17" height="13" rx="4" fill={p.deep} />
          <Rect x="164" y="129" width="17" height="13" rx="4" fill={p.sage} fillOpacity={0.32} />
        </G>

        {/* Warm confirmation badge */}
        <Circle cx="204" cy="156" r="22" fill={p.coral} />
        <Path
          d="M195 156L201.5 162.5L214 149"
          stroke="#FFFFFF"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Quiet baseline */}
        <Line
          x1="36"
          y1="188"
          x2="264"
          y2="188"
          stroke={p.groundLine}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      </Svg>
    </EditorialFloatStage>
  );
}

/** Slide 2: Layered matte diagnostic report, serene trend line, and reference balance bar. */
export function SlideVisualResults() {
  const p = useEditorialPalette();

  return (
    <EditorialFloatStage accessibilityLabel="Optimed tahlil sonuçları ve anlaşılır grafik illüstrasyonu">
      <Svg width="100%" height="100%" viewBox="0 0 300 220" fill="none">
        {/* Background paper folio */}
        <Rect x="54" y="38" width="192" height="142" rx="24" fill={p.deep} />

        {/* Accent soft circles */}
        <Circle cx="44" cy="64" r="11" fill={p.coral} fillOpacity={0.18} />
        <Circle cx="260" cy="152" r="14" fill={p.sky} fillOpacity={0.16} />

        {/* Primary report card */}
        <Rect
          x="72"
          y="54"
          width="156"
          height="110"
          rx="18"
          fill={p.paper}
          stroke={p.navy}
          strokeWidth={1.8}
        />

        {/* Header abstract lines */}
        <Circle cx="94" cy="76" r="5" fill={p.sage} />
        <Line
          x1="106"
          y1="76"
          x2="162"
          y2="76"
          stroke={p.navy}
          strokeWidth={3}
          strokeLinecap="round"
          strokeOpacity={0.28}
        />

        {/* Serene upward trend curve */}
        <Path
          d="M90 120 C112 118, 122 94, 144 96 C166 98, 174 78, 196 80 C206 81, 210 73, 214 69"
          stroke={p.sky}
          strokeWidth={3.4}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx="144" cy="96" r="4" fill={p.paper} stroke={p.navy} strokeWidth={2.2} />
        <Circle cx="214" cy="69" r="6.5" fill={p.coral} stroke={p.paper} strokeWidth={2.6} />

        {/* Reference balance track */}
        <Rect x="90" y="136" width="120" height="8" rx="4" fill={p.deep} />
        <Rect x="114" y="136" width="58" height="8" rx="4" fill={p.sage} fillOpacity={0.45} />
        <Circle cx="164" cy="140" r="5.5" fill={p.navy} stroke={p.paper} strokeWidth={2} />

        {/* Quiet baseline */}
        <Line
          x1="40"
          y1="190"
          x2="260"
          y2="190"
          stroke={p.groundLine}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      </Svg>
    </EditorialFloatStage>
  );
}

/** Slide 3: Warm supportive family care circle with gentle human figures and heart emblem. */
export function SlideVisualTracking() {
  const p = useEditorialPalette();

  return (
    <EditorialFloatStage accessibilityLabel="Optimed aile sağlığı, ilaç takibi ve e-Muayene illüstrasyonu">
      <Svg width="100%" height="100%" viewBox="0 0 300 220" fill="none">
        {/* Protective care halo */}
        <Circle cx="150" cy="112" r="78" fill={p.deep} />
        <Circle
          cx="150"
          cy="112"
          r="60"
          fill="none"
          stroke={p.navy}
          strokeWidth={1.5}
          strokeDasharray="4 6"
          strokeOpacity={0.38}
        />

        {/* Delicate floating care dots */}
        <Circle cx="62" cy="70" r="6" fill={p.sky} fillOpacity={0.28} />
        <Circle cx="242" cy="82" r="7" fill={p.coral} fillOpacity={0.2} />

        {/* Supportive human figures */}
        <G>
          {/* Left figure (navy) */}
          <Circle cx="125" cy="96" r="16" fill={p.navy} />
          <Path
            d="M96 154 C96 131, 108 118, 125 118 C142 118, 154 131, 154 154"
            fill={p.navy}
          />
          {/* Right figure (warm coral) */}
          <Circle cx="176" cy="102" r="14" fill={p.coral} />
          <Path
            d="M150 154 C150 134, 161 122, 176 122 C191 122, 202 134, 202 154"
            fill={p.coral}
          />
          {/* Subtle inner light overlap arc */}
          <Path
            d="M152 154 C152 140, 158 130, 166 125"
            stroke={p.paper}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeOpacity={0.45}
          />
        </G>

        {/* Warm heart emblem above */}
        <Path
          d="M138 62 C138 54, 147 52, 150 57 C153 52, 162 54, 162 62 C162 70, 150 78, 150 78 C150 78, 138 70, 138 62 Z"
          fill={p.coral}
          fillOpacity={0.92}
        />

        {/* Quiet baseline */}
        <Line
          x1="60"
          y1="154"
          x2="240"
          y2="154"
          stroke={p.navy}
          strokeWidth={1.8}
          strokeOpacity={0.32}
          strokeLinecap="round"
        />
        <Line
          x1="88"
          y1="192"
          x2="212"
          y2="192"
          stroke={p.groundLine}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      </Svg>
    </EditorialFloatStage>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: '100%',
    height: 248,
    alignItems: 'center',
    justifyContent: 'center',
  },
  svgFrame: {
    width: '100%',
    maxWidth: 320,
    height: 228,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
