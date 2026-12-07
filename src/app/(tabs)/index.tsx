/* Overview. The car first, then only what is vital, read live from the car: its name, a line of welcome and the
   GT Electric script; the car itself from the front three-quarter, whole, as the ground of the screen, with the
   charge and range on it; the level of the battery; the live readings of the driver's gauges (gear, speed, current
   of the pack, charging power) with the drive mode; the charger and the climate in words. Each block opens its own
   section. Photographs, the making of the car and its care live in Your car. */
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useSkin } from '../../ui/actions';
import { Gears } from '../../ui/drive';
import { climateLine, current, distN, driving, distU, fix, full, modeName, range, speedN, speedU, status, welcome } from '../../ui/format';
import { NATIVE, tick } from '../../ui/haptics';
import { Level, Roll, T } from '../../ui/kit';
import { Figure } from '../../ui/parts';
import { usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { LOGO_GTE, LOGO_GTE_RATIO } from '../../ui/skin';
import { radius, size, space } from '../../ui/theme';
import { VehicleState } from '../../vehicle/types';
import { useVehicle } from '../../vehicle/VehicleProvider';

export default function Overview() {
  const { state: s } = useVehicle();
  const { prefs } = usePrefs();
  const { width } = useWindowDimensions();
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;
  const ch = s.charger, charging = ch.status === 'charging';

  return (
    <Screen title="Overview" barTitle={s.car.name} head={<Head name={s.car.name} line={welcome(s)} />}>
      <Opening width={col + 2 * space.margin}>
        <Figure value={fix(s.soc)} unit="%" side={distN(range(s), prefs)} sideLabel={`${distU(prefs)} of range`} countUp />
      </Opening>
      <View style={{ marginTop: space.s3 }}>
        <Level soc={s.soc} charging={charging} fromZero />
        <T v="sub" tone="fg" style={{ marginTop: space.s2 }}>{status(s)}</T>
      </View>

      <Live s={s} />

      <View style={{ flexDirection: 'row', gap: space.s3, marginTop: space.s3 }}>
        <Tile index={1} icon="charge" active={charging} to="/battery" label="Charger"
          state={charging ? `Charging, ${fix(ch.kw, 1)} kW` : ch.status === 'plugged' ? (full(s) ? 'Full, cable connected' : 'Cable connected') : 'Cable unplugged'} />
        <Tile index={2} icon="climate" active={driving(s) && (s.climate.heater || s.climate.ac)} to="/climate" label="Climate" state={climateLine(s, prefs)} />
      </View>

      <Updated s={s} />
    </Screen>
  );
}

/** The driver's gauges in one block, as Revive's dashboard groups them: the gear and the mode, then speed, current of
   the pack and charging power. A figure that does not apply now (charging while driving) reads 0, so the three
   always stand in the same place. */
function Live({ s }: { s: VehicleState }) {
  const { c, prefs, reduceMotion } = usePrefs();
  const enter = useEnter(0, reduceMotion);
  const fig = (label: string, value: string, unit: string, word?: string) => (
    <View style={{ flex: 1 }} accessible accessibilityLabel={`${label}, ${value} ${unit}${word ? `, ${word}` : ''}`}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        <Roll value={value} v="fig" /><T v="unit" style={{ marginLeft: 3 }}>{unit}</T>
      </View>
      <T v="sub">{label}</T>
    </View>
  );
  return (
    <Animated.View style={{ marginTop: space.s5, opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Drive. Gear ${s.gear}, ${modeName(s)} mode`} accessibilityHint="Opens Drive"
        onPress={() => { tick(); router.navigate('/drive'); }}
        style={({ pressed }) => ({ borderRadius: radius.group, padding: space.s4, backgroundColor: pressed ? c.groupHi : c.group })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.s4 }}>
          <Gears gear={s.gear} />
          <T v="sub" tone="fg">{`${modeName(s)} mode`}</T>
        </View>
        <View style={{ flexDirection: 'row', gap: space.s3 }}>
          {fig('Speed', speedN(s.speedKmh, prefs), speedU(prefs))}
          {fig(s.charger.status === 'charging' ? 'Current' : s.packA > 0.5 ? 'Regeneration' : 'Power', fix(Math.abs(s.packA)), 'A', current(s))}
          {fig('Charging', fix(s.charger.kw, 1), 'kW')}
        </View>
      </Pressable>
    </Animated.View>
  );
}

function useEnter(index: number, reduceMotion: boolean) {
  const enter = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (!reduceMotion) Animated.timing(enter, { toValue: 1, duration: 700, delay: 500 + index * 90, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: NATIVE }).start();
  }, []);
  return enter;
}
/** The heading: the car's own name, a line of welcome for its owner, and the GT Electric script, in the theme's ink.
   The name dissolves into the next when the car changes. */
function Head({ name, line }: { name: string; line: string }) {
  const { c, reduceMotion } = usePrefs();
  const a = useRef(new Animated.Value(1)).current;
  const [shown, setShown] = useState(name);
  useEffect(() => {
    if (shown === name) return;
    if (reduceMotion) { setShown(name); return; }
    Animated.timing(a, { toValue: 0, duration: 200, useNativeDriver: NATIVE }).start(() => {
      setShown(name);
      Animated.timing(a, { toValue: 1, duration: 480, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: NATIVE }).start();
    });
  }, [name]);
  const logoW = size.gteLogo;
  return (
    <View>
      <Animated.View style={{ opacity: a }}>
        <T v="name" accessibilityRole="header">{shown}</T>
        <T v="lead" style={{ marginTop: 2 }}>{line}</T>
      </Animated.View>
      <Image source={LOGO_GTE} accessible accessibilityLabel="GT Electric" resizeMode="contain"
        style={{ width: logoW, height: logoW / LOGO_GTE_RATIO, marginTop: space.s3, tintColor: c.fg }} />
    </View>
  );
}

/** The car from the front three-quarter, whole, full bleed: the photograph is part of the ground of the screen,
   dissolving into it above and below (and at the sides on wide screens). The charge and the range stand on its
   lower edge, under the wheels. It settles once on arrival and dissolves into the next car when the car changes;
   it never moves with the scroll. */
function Opening({ width: P, children }: { width: number; children: ReactNode }) {
  const skin = useSkin();
  const { c, reduceMotion } = usePrefs();
  const { width: W } = useWindowDimensions();
  const h = Math.round((P * 3) / 4), under = space.s7; // the figures reach this far below the photograph
  const wide = W > P + 1;
  const open = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const [prev, setPrev] = useState<any>(null);
  const shown = useRef(skin.open);
  const swap = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!reduceMotion) Animated.timing(open, { toValue: 1, duration: 900, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: NATIVE }).start();
  }, []);
  useEffect(() => {
    if (shown.current === skin.open) return;
    const old = shown.current; shown.current = skin.open;
    if (reduceMotion) return;
    setPrev(old); swap.setValue(0);
    Animated.timing(swap, { toValue: 1, duration: 700, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: NATIVE }).start(() => setPrev(null));
  }, [skin.open]);
  const img = (src: any, opacity: any) => (
    <Animated.Image source={src} resizeMode="cover" accessibilityIgnoresInvertColors
      style={{ position: 'absolute', top: 0, left: 0, width: P, height: h, opacity }} />
  );
  const side = Math.round(P * 0.12);
  return (
    <View style={{ width: P, height: h + under, marginHorizontal: -space.margin, marginTop: space.s2 }}>
      <Animated.View style={{ position: 'absolute', top: 0, left: 0, width: P, height: h, opacity: open,
        transform: [{ scale: open.interpolate({ inputRange: [0, 1], outputRange: [1.03, 1] }) }] }}
        accessible accessibilityRole="image" accessibilityLabel={skin.openAlt}>
        {prev ? img(prev, 1) : null}
        {img(skin.open, swap)}
      </Animated.View>
      <Svg width={P} height={h + 2} style={{ position: 'absolute', top: -1, left: 0 }} pointerEvents="none">
        <Defs>
          <LinearGradient id="openT" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c.bg} stopOpacity={1} /><Stop offset="1" stopColor={c.bg} stopOpacity={0} /></LinearGradient>
          <LinearGradient id="openB" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c.bg} stopOpacity={0} /><Stop offset="0.6" stopColor={c.bg} stopOpacity={0.72} /><Stop offset="1" stopColor={c.bg} stopOpacity={1} /></LinearGradient>
          <LinearGradient id="openL" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={c.bg} stopOpacity={1} /><Stop offset="1" stopColor={c.bg} stopOpacity={0} /></LinearGradient>
          <LinearGradient id="openR" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={c.bg} stopOpacity={0} /><Stop offset="1" stopColor={c.bg} stopOpacity={1} /></LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={P} height={h * 0.2 + 1} fill="url(#openT)" />
        <Rect x={0} y={h * 0.7 + 1} width={P} height={h * 0.3 + 1} fill="url(#openB)" />
        {wide ? <Rect x={0} y={0} width={side} height={h + 2} fill="url(#openL)" /> : null}
        {wide ? <Rect x={P - side} y={0} width={side} height={h + 2} fill="url(#openR)" /> : null}
      </Svg>
      <View style={{ position: 'absolute', left: space.margin, right: space.margin, bottom: 0 }}>{children}</View>
    </View>
  );
}

const ICON: Record<'charge' | 'climate', (c: string) => ReactNode> = {
  charge: c => <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.4} strokeLinejoin="round"><Path d="M13 2.8 6 13.2h5.2l-.8 8L18 10.4h-5.4z" /></Svg>,
  climate: c => <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.4} strokeLinecap="round"><Circle cx={12} cy={12} r={7.5} /><Path d="M12 12 14.8 6.6" /></Svg>
};

/** The charger and the climate in words, each opening its own section. A dot breathes while the part is working. */
function Tile({ icon, state, label, active, to, index }:
  { icon: 'charge' | 'climate'; state: string; label: string; active: boolean; to: '/battery' | '/climate'; index: number }) {
  const { c, reduceMotion } = usePrefs();
  const press = useRef(new Animated.Value(1)).current;
  const enter = useEnter(index, reduceMotion);
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active || reduceMotion) { pulse.stopAnimation(); pulse.setValue(0); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }),
      Animated.timing(pulse, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE })
    ]));
    loop.start(); return () => loop.stop();
  }, [active, reduceMotion]);
  const tp = (v: number) => (reduceMotion ? null : Animated.spring(press, { toValue: v, useNativeDriver: NATIVE, speed: 40, bounciness: v === 1 ? 8 : 0 }).start());
  return (
    <Animated.View style={{ flex: 1, opacity: enter, transform: [{ scale: press }, { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}. ${state}`} accessibilityHint={`Opens ${to === '/battery' ? 'Battery' : 'Climate'}`}
        onPress={() => { tick(); router.navigate(to); }} onPressIn={() => tp(0.96)} onPressOut={() => tp(1)}
        style={({ pressed }) => ({ minHeight: size.control, borderRadius: radius.group, padding: space.s4, justifyContent: 'space-between',
          backgroundColor: pressed ? c.groupHi : c.group })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          {ICON[icon](c.fg)}
          {active ? (
            <Animated.View style={{ width: size.dot, height: size.dot, borderRadius: radius.capsule, backgroundColor: c.fg,
              opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] }) }} />
          ) : null}
        </View>
        <View style={{ marginTop: space.s3 }}>
          <T v="body">{label}</T>
          <T v="sub" style={{ marginTop: space.s1 / 2 }}>{state}</T>
        </View>
      </Pressable>
    </Animated.View>
  );
}
export function Updated({ s }: { s: VehicleState }) {
  return <T v="foot" style={{ marginTop: space.s6, textAlign: 'center' }}>{s.online ? 'Connected to the car, readings live' : `Last reading at ${new Date(s.updatedAt).toLocaleTimeString()}`}</T>;
}
