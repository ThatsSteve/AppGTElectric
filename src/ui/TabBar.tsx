/* Floating tab bar: a glass capsule low on the screen, with a lens that slides to the chosen section. */
import { BlurView } from 'expo-blur';
import { ReactElement, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { NATIVE, tick } from './haptics';
import { T } from './kit';
import { usePrefs } from './prefs';
import { radius, size } from './theme';

const ICON: Record<string, (c: string) => ReactElement> = {
  index: c => (<Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.4} strokeLinecap="round">
    <Path d="M4.2 16.5a8 8 0 1 1 15.6 0" /><Path d="M12 15.2 15.6 9.8" /><Circle cx={12} cy={15.6} r={1.3} /><Path d="M7 9.6l.9.8M12 6.8v1.2M17 9.6l-.9.8" /></Svg>),
  drive: c => (<Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.4} strokeLinecap="round">
    <Circle cx={12} cy={12} r={8.5} /><Circle cx={12} cy={12} r={2.2} /><Path d="M3.8 10.6c2.6-.9 5.5-1.3 8.2-1.3s5.6.4 8.2 1.3M10.2 13.6 7 19.6M13.8 13.6l3.2 6" /></Svg>),
  charging: c => (<Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.4} strokeLinejoin="round">
    <Path d="M13 2.8 6 13.2h5.2l-.8 8L18 10.4h-5.4z" /></Svg>),
  climate: c => (<Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.4} strokeLinecap="round">
    <Circle cx={12} cy={12} r={7.5} /><Path d="M12 12 14.8 6.6" /></Svg>),
  battery: c => (<Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.4} strokeLinecap="round">
    <Rect x={3} y={7.5} width={16.5} height={9} rx={1.5} /><Path d="M21.2 10.5v3M6.5 10.3v3.4M9.8 10.3v3.4M13.1 10.3v3.4" /></Svg>),
  car: c => (<Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M3 15.5v-2.2c0-.8.5-1.5 1.3-1.7l2.2-.6 2.3-3.2c.4-.5 1-.8 1.6-.8h4.4c.7 0 1.3.3 1.7.9l1.9 3.1 1.7.5c.8.2 1.4 1 1.4 1.8v2.2" />
    <Circle cx={7.5} cy={15.8} r={1.9} /><Circle cx={16.5} cy={15.8} r={1.9} /><Path d="M9.4 15.8h5.2" /></Svg>)
};
const LABEL: Record<string, string> = { index: 'Overview', drive: 'Drive', charging: 'Charging', battery: 'Battery', climate: 'Climate', car: 'Your car' };

export function TabBar({ state, navigateToTab }: { state: any; navigateToTab: (key: string) => void }) {
  const { c, reduceMotion } = usePrefs();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const W = Math.min(width - 32, 460), n = state.routes.length, cell = (W - 8) / n;
  const x = useRef(new Animated.Value(state.index)).current;
  const sx = useRef(new Animated.Value(1)).current;
  const [first, setFirst] = useState(true);
  useEffect(() => {
    if (first) { setFirst(false); x.setValue(state.index); return; }
    if (reduceMotion) { x.setValue(state.index); return; }
    Animated.parallel([
      Animated.spring(x, { toValue: state.index, useNativeDriver: NATIVE, damping: 17, stiffness: 190 }),
      Animated.sequence([
        Animated.timing(sx, { toValue: 1.16, duration: 140, useNativeDriver: NATIVE }),
        Animated.spring(sx, { toValue: 1, useNativeDriver: NATIVE, damping: 9, stiffness: 220 })
      ])
    ]).start();
  }, [state.index]);

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(10, insets.bottom - 6), alignItems: 'center' }}>
      <View accessibilityRole="tablist" style={{ width: W, height: size.tabBar, borderRadius: radius.tabBar, overflow: 'hidden', borderWidth: 1, borderColor: c.glassEdge }}>
        <BlurView intensity={60} tint={c.glassTint} style={{ position: 'absolute', inset: 0 } as any} />
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.glass }} />
        <Animated.View style={{ position: 'absolute', top: 3, bottom: 3, left: 3, width: cell, borderRadius: radius.lens, backgroundColor: c.fill,
          transform: [{ translateX: x.interpolate({ inputRange: [0, n - 1], outputRange: [0, cell * (n - 1)] }) }, { scaleX: sx }] }} />
        <View style={{ flex: 1, flexDirection: 'row', paddingHorizontal: 3 }}>
          {state.routes.map((r: any, i: number) => {
            const on = state.index === i;
            return (
              <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={LABEL[r.name]}
                onPress={() => { if (!on) { tick(); navigateToTab(r.key); } }}
                style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                {ICON[r.name]?.(on ? c.fg : c.fg2)}
                <T v="tab" tone={on ? 'fg' : 'fg2'}>{LABEL[r.name]}</T>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
