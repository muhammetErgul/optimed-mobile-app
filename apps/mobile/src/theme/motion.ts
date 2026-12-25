import { Easing } from 'react-native-reanimated';

/** Restrained motion language (milliseconds). Keep animations short and purposeful. */
export const motion = {
  press: 120,
  select: 180,
  tab: 180,
  expand: 220,
  modal: 260,
  step: 260,
  success: 500,
  floatCycleMs: 3600,
  /** Scale applied while a pressable is held down. */
  pressScale: 0.97,
} as const;

/** Shared Reanimated spring physics presets tuned for clinical, calm responsiveness. */
export const springs = {
  snappy: { damping: 18, stiffness: 260, mass: 0.8 },
  gentle: { damping: 20, stiffness: 150, mass: 0.9 },
  progress: { damping: 22, stiffness: 180, mass: 0.85 },
} as const;

/** Shared Reanimated easing curves. */
export const easings = {
  standard: Easing.bezier(0.22, 1, 0.36, 1),
  float: Easing.inOut(Easing.sin),
  exit: Easing.in(Easing.cubic),
} as const;
