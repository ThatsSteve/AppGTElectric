/* Floating tab bar: a glass capsule low on the screen, with a lens that glides to the chosen section. */
import { BlurView } from 'expo-blur';
import { ReactElement, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { NATIVE, tick } from './haptics';
import { T } from './kit';
import { usePrefs } from './prefs';
import { ON_METAL, useLook } from './dash';
import { arrive, motion, radius, size } from './theme';

/* The app's own marks, one hand: a 24 grid, a 1.3 line, round ends.
   Drive is the Totem steering wheel, three spokes each cut by a slot. Battery is the battery with the bolt: what
   is inside is the battery and its charging. Climate is the fan, the mark car makers' apps use for the climate
   (Tesla, BMW, Porsche): it reads as air for the A/C and the heater alike. My car is the GT in profile, traced on
   the photographs of the car: the long bonnet, the cabin set back, the fastback and its cut tail (round 15). */
const BLADE = 'M12 10C11 7.6 11.2 3.3 14 2.8c2.7-.4 3.6 2.9 1.9 5-1 1.2-2.3 1.9-3.9 2.2z';
const ICON: Record<string, (c: string) => ReactElement> = {
  index: c => (<Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.3} strokeLinecap="round">
    <Circle cx={12} cy={12} r={8.7} /><Circle cx={12} cy={12} r={2.5} />
    <Path d="M3.6 10.8h6.2M3.6 13.2h6.2M14.2 10.8h6.2M14.2 13.2h6.2M10.8 14.2v6.3M13.2 14.2v6.3" /></Svg>),
  charging: c => (<Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round">
    <Rect x={2.6} y={7.2} width={16.6} height={9.6} rx={2.2} /><Path d="M21.4 10.6v2.8" />
    <Path d="M11.6 8.5 8.4 12.4h2.7l-1 3.1 3.3-3.9h-2.7z" fill={c} stroke="none" /></Svg>),
  climate: c => (<Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round">
    <Path d={BLADE} /><Path d={BLADE} transform="rotate(120 12 12)" /><Path d={BLADE} transform="rotate(240 12 12)" />
    <Circle cx={12} cy={12} r={2} /></Svg>),
  car: c => (<Svg width={30} height={26} viewBox="0.5 1 23 22" fill="none" stroke={c} strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M1.9 15.4V12.7C2.3 11.7 3.5 11.3 5 11.1C7 9.2 8.7 8.2 11 8.1H13.2C14.4 8.4 15.5 9.8 16.5 11.2L20.6 11.9C21.8 12.1 22.2 12.9 22.2 13.9V15.4H20.1A2.5 2.5 0 0 0 15.1 15.4H9.1A2.5 2.5 0 0 0 4.1 15.4Z" />
    <Path d="M7.9 11C9 9.7 10.1 9.2 11.3 9.2H13C13.8 9.4 14.5 10.2 15.1 11ZM11.6 9.2V11" strokeWidth={1} />
    <Circle cx={6.6} cy={15.6} r={1.7} /><Circle cx={17.6} cy={15.6} r={1.7} /></Svg>)
};
const LABEL: Record<string, string> = { index: 'Drive', charging: 'Battery', climate: 'Climate', car: 'My car' };

export function TabBar({ state, navigateToTab }: { state: any; navigateToTab: (key: string) => void }) {
  const { c, reduceMotion } = usePrefs();
  const look = useLook(); // Dashboard graphic: the bar is a plate, the tab in view its metal key
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const W = Math.min(width - 32, 460), n = state.routes.length, cell = (W - 8) / n;
  const x = useRef(new Animated.Value(state.index)).current;
  const sx = useRef(new Animated.Value(1)).current;
  const [first, setFirst] = useState(true);
  useEffect(() => {
    if (first) { setFirst(false); x.setValue(state.index); return; }
    if (reduceMotion) { x.setValue(state.index); return; }
    Animated.timing(x, { toValue: state.index, duration: motion.quick, easing: arrive, useNativeDriver: NATIVE }).start();
  }, [state.index]);

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(10, insets.bottom - 6), alignItems: 'center' }}>
      <View accessibilityRole="tablist" style={{ width: W, height: size.tabBar, borderRadius: radius.tabBar, overflow: 'hidden', borderWidth: 1, ...(look.dash ? look.plate(1.5) : { borderColor: c.glassEdge }) }}>
        {look.dash ? null : <BlurView intensity={60} tint={c.glassTint} style={{ position: 'absolute', inset: 0 } as any} />}
        {look.dash ? null : <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.glass }} />}
        <Animated.View style={{ position: 'absolute', top: 3, bottom: 3, left: 3, width: cell, borderRadius: radius.lens, backgroundColor: c.fill, ...look.metal(),
          transform: [{ translateX: x.interpolate({ inputRange: [0, n - 1], outputRange: [0, cell * (n - 1)] }) }, { scaleX: sx }] }} />
        <View style={{ flex: 1, flexDirection: 'row', paddingHorizontal: 3 }}>
          {state.routes.map((r: any, i: number) => {
            const on = state.index === i;
            return (
              <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={LABEL[r.name]}
                onPress={() => { if (!on) { tick(); navigateToTab(r.key); } }}
                style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                {ICON[r.name]?.(on ? (look.dash ? ON_METAL : c.fg) : c.fg2)}
                <T v="tab" tone={on ? 'fg' : 'fg2'} style={look.dash && on ? { color: ON_METAL } : undefined}>{LABEL[r.name]}</T>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
