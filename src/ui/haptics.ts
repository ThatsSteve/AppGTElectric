import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** A light tap for every step of a control (switch, knob, stepper). */
export function tick() {
  if (Platform.OS === 'web') { (globalThis as any).navigator?.vibrate?.(8); return; }
  Haptics.selectionAsync().catch(() => {});
}
/** A firmer tap for an action that changes the car (start or stop charging, heating). */
export function thud() {
  if (Platform.OS === 'web') { (globalThis as any).navigator?.vibrate?.(14); return; }
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}
export const NATIVE = Platform.OS !== 'web';
