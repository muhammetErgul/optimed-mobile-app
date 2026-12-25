import type { ReactNode } from 'react';
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/lib/haptics';
import { motion, springs } from '@/theme/motion';

interface Props extends Omit<PressableProps, 'style' | 'children'> {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Layout style for the outer Pressable (e.g. flex sizing inside a row). */
  containerStyle?: StyleProp<ViewStyle>;
  /** Plays native haptic feedback on press-in when enabled. */
  haptic?: boolean | 'light' | 'selection';
  /** Custom pressed scale target. Defaults to motion.pressScale. */
  scaleTo?: number;
}

/** Pressable with UI-thread Reanimated scale + opacity press feedback. Respects reduced-motion settings. */
export function PressableScale({
  children,
  style,
  containerStyle,
  haptic = false,
  scaleTo = motion.pressScale,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: Props) {
  const reduced = useReducedMotion();
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => {
    const targetScale = reduced ? 1 : 1 - (1 - scaleTo) * pressed.value;
    const pressOpacity = 1 - 0.1 * pressed.value;
    return {
      transform: [{ scale: targetScale }],
      opacity: disabled ? 0.5 : pressOpacity,
    };
  }, [disabled, reduced, scaleTo]);

  const animateTo = (value: number): void => {
    if (reduced) {
      pressed.value = withTiming(value, { duration: 0 });
      return;
    }
    if (value === 1) {
      pressed.value = withTiming(1, {
        duration: motion.press,
        easing: Easing.out(Easing.quad),
      });
    } else {
      pressed.value = withSpring(0, springs.snappy);
    }
  };

  return (
    <Pressable
      disabled={disabled}
      style={containerStyle}
      onPressIn={(event) => {
        if (haptic && !disabled) {
          if (haptic === 'selection') triggerSelectionHaptic();
          else triggerLightHaptic();
        }
        animateTo(1);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        animateTo(0);
        onPressOut?.(event);
      }}
      {...rest}
    >
      <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>
    </Pressable>
  );
}
