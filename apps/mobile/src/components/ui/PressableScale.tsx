import { useEffect, useRef, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { triggerLightHaptic } from '@/lib/haptics';
import { motion } from '@/theme/motion';

interface Props extends Omit<PressableProps, 'style' | 'children'> {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Layout style for the outer Pressable (e.g. flex sizing inside a row). */
  containerStyle?: StyleProp<ViewStyle>;
  /** Plays a light native haptic pulse on press-in when enabled. */
  haptic?: boolean;
}

/** Pressable with a subtle scale + opacity press feedback. Respects reduced-motion settings. */
export function PressableScale({
  children,
  style,
  containerStyle,
  haptic = false,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: Props) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => () => progress.stopAnimation(), [progress]);

  const animateTo = (value: number): void => {
    Animated.timing(progress, {
      toValue: value,
      duration: reduced ? 0 : motion.press,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  };

  const scale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, reduced ? 1 : motion.pressScale],
  });
  const pressOpacity = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.9] });
  const opacity = disabled ? 0.5 : pressOpacity;

  return (
    <Pressable
      disabled={disabled}
      style={containerStyle}
      onPressIn={(event) => {
        if (haptic && !disabled) triggerLightHaptic();
        animateTo(1);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        animateTo(0);
        onPressOut?.(event);
      }}
      {...rest}
    >
      <Animated.View style={[style, { transform: [{ scale }], opacity }]}>{children}</Animated.View>
    </Pressable>
  );
}
