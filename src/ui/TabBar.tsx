/* Floating tab bar: a glass capsule low on the screen, with a lens that glides to the chosen section. */
import { BlurView } from 'expo-blur';
import { ReactElement, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { NATIVE, tick } from './haptics';
import { T } from './kit';
import { usePrefs } from './prefs';
import { radius, size } from './theme';

/* The app's own marks, one hand: a 24 grid, a 1.3 line, round ends.
   Drive is the Totem steering wheel, three spokes each cut by a slot; Charging is the plug; Climate is air moving;
   My car is the face of the GT, its four round lamps. */
const ICON: Record<string, (c: string) => ReactElement> = {
  index: c => (<Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.3} strokeLinecap="round">
    <Circle cx={12} cy={12} r={8.7} /><Circle cx={12} cy={12} r={2.5} />
    <Path d="M3.6 10.8h6.2M3.6 13.2h6.2M14.2 10.8h6.2M14.2 13.2h6.2M10.8 14.2v6.3M13.2 14.2v6.3" /></Svg>),
  charging: c => (<Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M9 3.2v4M15 3.2v4M6.4 7.2h11.2v3.4a5.6 5.6 0 0 1-11.2 0zM12 16.2v4.6" /></Svg>),
  climate: c => (<Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.3} strokeLinecap="round">
    <Path d="M3.5 8c2-1.7 4.2-1.7 6.2 0s4.2 1.7 6.2 0 3.2-1.5 4.6-.9M3.5 12.4c2-1.7 4.2-1.7 6.2 0s4.2 1.7 6.2 0 3.2-1.5 4.6-.9M3.5 16.8c2-1.7 4.2-1.7 6.2 0s4.2 1.7 6.2 0 3.2-1.5 4.6-.9" /></Svg>),
  car: c => (<Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M3.4 16.6v-3.2c0-1 .6-1.8 1.6-2.1l1.1-2.9c.3-.9 1.1-1.4 2-1.4h7.8c.9 0 1.7.5 2 1.4l1.1 2.9c1 .3 1.6 1.1 1.6 2.1v3.2z" />
    <Circle cx={6.3} cy={13.9} r={1.25} /><Circle cx={9.3} cy={13.9} r={0.95} /><Circle cx={14.7} cy={13.9} r={0.95} /><Circle cx={17.7} cy={13.9} r={1.25} />
    <Path d="M5.2 16.6v1.7M18.8 16.6v1.7" /></Svg>)
};
const LABEL: Record<string, string> = { index: 'Drive', charging: 'Charging', climate: 'Climate', car: 'My car' };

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
    Animated.timing(x, { toValue: state.index, duration: 480, easing: Easing.bezier(0.65, 0, 0.35, 1), useNativeDriver: NATIVE }).start();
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
