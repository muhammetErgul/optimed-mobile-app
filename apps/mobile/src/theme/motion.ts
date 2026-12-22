/** Restrained motion language (milliseconds). Keep animations short and purposeful. */
export const motion = {
  press: 120,
  select: 180,
  tab: 180,
  expand: 220,
  modal: 260,
  step: 260,
  success: 500,
  /** Scale applied while a pressable is held down. */
  pressScale: 0.97,
} as const;
