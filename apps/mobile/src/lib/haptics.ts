import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Subtle tactile feedback for primary taps on native devices. Safe no-op on Web. */
export function triggerLightHaptic(): void {
  if (Platform.OS === 'web') return;
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
}

/** Crisp selection tick for pickers, dates, slots, and toggles on native devices. Safe no-op on Web. */
export function triggerSelectionHaptic(): void {
  if (Platform.OS === 'web') return;
  void Haptics.selectionAsync().catch(() => undefined);
}

/** Success tactile feedback after booking or payment confirmation. Safe no-op on Web. */
export function triggerSuccessHaptic(): void {
  if (Platform.OS === 'web') return;
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
}
