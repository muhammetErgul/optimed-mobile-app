import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, type DimensionValue } from 'react-native';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { radius, useTheme } from '@/theme';

interface Props {
  width?: DimensionValue;
  height?: number;
}

const DEFAULT_HEIGHT = 16;

/** Soft pulsing placeholder while content loads. Static when reduced motion is enabled. */
export function Skeleton({ width = '100%', height = DEFAULT_HEIGHT }: Props) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduced) {
      opacity.setValue(1);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      opacity.stopAnimation();
    };
  }, [opacity, reduced]);

  return (
    <Animated.View
      accessible
      accessibilityLabel="Yükleniyor"
      accessibilityState={{ busy: true }}
      style={[styles.block, { width, height, backgroundColor: colors.skeleton, opacity }]}
    />
  );
}

const styles = StyleSheet.create({ block: { borderRadius: radius.sm } });
