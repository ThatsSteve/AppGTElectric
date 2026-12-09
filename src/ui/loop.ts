/* Totem GT Electric, owner app. Endless, ambient movements: the breath of a light, the sparks of a drive mode.
   On a phone they run on the native thread (Animated with the native driver), so the JavaScript thread, the one
   that answers a touch, never spends a frame on them. On the web there is no native thread: there they are written
   as CSS animations, which the browser runs on its compositor, again without JavaScript (round 18: measured on the
   published web app, the Drive screen at rest rewrote the style of 50 elements about 2,800 times a second). */
import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet } from 'react-native';
import { NATIVE } from './haptics';

export const WEB = Platform.OS === 'web';

/** A CSS animation for the web. react-native-web reads keyframes only from StyleSheet.create, so each distinct
    animation is compiled once and kept. */
const css = new Map<string, object>();
export function cssLoop(keyframes: object, duration: number, delay = 0, timing = 'linear', will = 'opacity, transform'): object {
  const key = JSON.stringify([keyframes, duration, delay, timing]);
  let s = css.get(key);
  if (!s) {
    s = StyleSheet.create({ a: { animationKeyframes: [keyframes], animationDuration: `${Math.round(duration)}ms`, animationDelay: `${Math.round(delay)}ms`,
      animationTimingFunction: timing, animationIterationCount: 'infinite', animationFillMode: 'both', willChange: will } as object }).a;
    css.set(key, s);
  }
  return s;
}

/** A layer that moves often: on the web the browser keeps it on its own surface, so moving it repaints nothing else. */
export const LAYER: object = WEB ? { willChange: 'opacity, transform' } : {};

/** A breath of light: the opacity sinks to `low` and comes back, `period` ms the whole way, after `delay` ms.
    Returns the style for the view that breathes; with `on` false it rests at full opacity. */
export function useBreath(on: boolean, period: number, low: number, delay = 0): object {
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (WEB) return;
    if (!on) { v.stopAnimation(); v.setValue(1); return; }
    const half = period / 2;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: low, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      Animated.timing(v, { toValue: 1, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE })
    ]));
    const t = setTimeout(() => loop.start(), delay);
    return () => { clearTimeout(t); loop.stop(); };
  }, [on, period, low, delay]);
  if (!WEB) return { opacity: v };
  return on ? cssLoop({ '0%': { opacity: 1 }, '50%': { opacity: low }, '100%': { opacity: 1 } }, period, delay, 'ease-in-out', 'opacity') : { opacity: 1 };
}
