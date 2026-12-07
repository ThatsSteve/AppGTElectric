/* Overview. The car first, then only what is vital: its name, a line of welcome and the GT Electric script; the car
   itself from the front three-quarter, whole, as the ground of the screen, with the charge and range on it; the two things done most (charge, climate);
   the car seen from above with locks, doors and tyres; where it is. Photographs, the making of the car and its
   care live in Your car; technical readings in Battery. */
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Linking, Platform, Pressable, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useChargeAction, useSkin } from '../../ui/actions';
import { ago, climateVerb, deg, distN, distU, fix, range, status, welcome } from '../../ui/format';
import { NATIVE, thud } from '../../ui/haptics';
import { Button, Group, Level, Row, Section, T } from '../../ui/kit';
import { Figure } from '../../ui/parts';
import { usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { LOGO_GTE, LOGO_GTE_RATIO } from '../../ui/skin';
import { radius, size, space } from '../../ui/theme';
import { showFlash, TopView } from '../../ui/TopView';
import { VehicleState } from '../../vehicle/types';
import { useVehicle } from '../../vehicle/VehicleProvider';

export default function Overview() {
  const { state: s, client } = useVehicle();
  const { prefs } = usePrefs();
  const { width } = useWindowDimensions();
  const charge = useChargeAction();
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;
  const k = s.climate;

  return (
    <Screen title="Overview" barTitle={s.car.name} head={<Head name={s.car.name} line={welcome(s)} />}>
      <Opening width={col + 2 * space.margin}>
        <Figure value={fix(s.soc)} unit="%" side={distN(range(s), prefs)} sideLabel={`${distU(prefs)} of range`} countUp />
      </Opening>
      <View style={{ marginTop: space.s3 }}>
        <Level soc={s.soc} limit={s.limit} charging={s.plug === 'charging'} onLimit={v => client.setChargeLimit(v)} fromZero />
        <T v="sub" tone="fg" style={{ marginTop: space.s2 }}>{status(s)}</T>
      </View>

      <View style={{ flexDirection: 'row', gap: space.s3, marginTop: space.s5 }}>
        <Control index={0} icon="charge" active={s.plug === 'charging'} disabled={charge.disabled}
          state={s.plug === 'charging' ? `Charging, ${fix(s.wallKw, 1)} kW` : s.plug === 'plugged' ? 'Cable connected' : 'Cable unplugged'}
          label={charge.label} onPress={charge.run} />
        <Control index={1} icon="climate" active={k.on}
          state={k.on ? `${climateVerb(s)}, ${deg(k.targetC, prefs)}` : `${deg(s.cabinC, prefs)} inside`}
          label={k.on ? 'Stop climate' : 'Start climate'} onPress={() => { thud(); client.setClimate(!k.on); }} />
      </View>

      <Section title="Doors, locks and tyres" note="Touch a part of the car to read it. The cabin opens Climate, the charge socket opens Charge.">
        <TopView width={col} />
      </Section>

      <Where s={s} />

      <Updated s={s} />
    </Screen>
  );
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

/** Where the car is parked: directions on foot, and the lights to find it among others. */
function Where({ s }: { s: VehicleState }) {
  const { client } = useVehicle();
  const [busy, setBusy] = useState(false);
  const loc = s.location;
  const flash = async () => { setBusy(true); thud(); try { await client.flashLights(); showFlash(2); } finally { setBusy(false); } };
  const go = () => {
    if (!loc) return;
    Linking.openURL(Platform.OS === 'ios' ? `maps://?daddr=${loc.lat},${loc.lng}&dirflg=w` : `https://www.google.com/maps/dir/?api=1&destination=${loc.lat},${loc.lng}&travelmode=walking`);
  };
  return (
    <Section title="Where it is" note={loc ? undefined : 'Position sharing is off. It can be turned on in Settings, under Privacy.'}>
      <Group>
        <Row label={loc ? loc.place : 'Position not shared'} detail={loc ? `Parked ${ago(loc.since)}` : undefined} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s2, padding: space.s3 }}>
          <Button label="Directions" onPress={go} disabled={!loc} />
          <Button label={busy ? 'Flashing' : 'Flash lights'} onPress={flash} disabled={busy} />
        </View>
      </Group>
    </Section>
  );
}

const ICON: Record<'charge' | 'climate', (c: string) => ReactNode> = {
  charge: c => <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.4} strokeLinejoin="round"><Path d="M13 2.8 6 13.2h5.2l-.8 8L18 10.4h-5.4z" /></Svg>,
  climate: c => <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.4} strokeLinecap="round"><Circle cx={12} cy={12} r={7.5} /><Path d="M12 12 14.8 6.6" /></Svg>
};

/** One of the two controls under the charge bar: what the car is doing now, and the one thing to do about it. */
function Control({ icon, state, label, active, disabled, onPress, index }:
  { icon: 'charge' | 'climate'; state: string; label: string; active: boolean; disabled?: boolean; onPress: () => void; index: number }) {
  const { c, reduceMotion } = usePrefs();
  const press = useRef(new Animated.Value(1)).current;
  const enter = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!reduceMotion) Animated.timing(enter, { toValue: 1, duration: 700, delay: 500 + index * 90, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: NATIVE }).start();
  }, []);
  useEffect(() => {
    if (!active || reduceMotion) { pulse.stopAnimation(); pulse.setValue(0); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }),
      Animated.timing(pulse, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE })
    ]));
    loop.start(); return () => loop.stop();
  }, [active, reduceMotion]);
  const to = (v: number) => (reduceMotion ? null : Animated.spring(press, { toValue: v, useNativeDriver: NATIVE, speed: 40, bounciness: v === 1 ? 8 : 0 }).start());
  return (
    <Animated.View style={{ flex: 1, opacity: enter, transform: [{ scale: press }, { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}. ${state}`} accessibilityState={{ disabled }} disabled={disabled}
        onPress={onPress} onPressIn={() => to(0.96)} onPressOut={() => to(1)}
        style={({ pressed }) => ({ minHeight: size.control, borderRadius: radius.group, padding: space.s4, justifyContent: 'space-between',
          backgroundColor: pressed ? c.groupHi : c.group, opacity: disabled ? 0.5 : 1 })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          {ICON[icon](c.fg)}
          {active ? (
            <Animated.View style={{ width: size.dot, height: size.dot, borderRadius: radius.capsule, backgroundColor: c.fg,
              opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] }) }} />
          ) : null}
        </View>
        <View style={{ marginTop: space.s3 }}>
          <T v="sub">{state}</T>
          <T v="body" style={{ marginTop: space.s1 / 2 }}>{label}</T>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export function Updated({ s }: { s: VehicleState }) {
  return <T v="foot" style={{ marginTop: space.s6, textAlign: 'center' }}>{s.online ? 'Connected to the car, readings live' : `Last reading at ${new Date(s.updatedAt).toLocaleTimeString()}`}</T>;
}
