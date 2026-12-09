/* Small drawn signs for the readings of the Battery screen (owner, 9 December 2026: the list of readings read as
   monotonous). Each sign shows its own state, so the eye finds the answer before reading the word: the plug in
   or out of its socket, with the energy running along the cable while the car charges; the padlock closed or
   open; a lamp lit or dark; the gear in its gate; the thermometer filled by the temperature. Same hand as the
   tab icons: 1.3 line, round ends. Motion only where the state changes, calm (ARRIVE, MOVE), none with reduced
   motion. */
import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { ARRIVE, MOVE } from './controls';
import { motion } from './theme';
import { useBreath, WEB } from './loop';
import { HOT } from './gauges';
import { NATIVE } from './haptics';
import { T } from './kit';
import { usePrefs } from './prefs';

function useTo(target: number, duration = motion.quick, easing = ARRIVE) {
  const { reduceMotion } = usePrefs();
  const a = useRef(new Animated.Value(target)).current;
  useEffect(() => {
    if (reduceMotion) { a.stopAnimation(); a.setValue(target); return; }
    Animated.timing(a, { toValue: target, duration, easing, useNativeDriver: NATIVE }).start();
  }, [target, reduceMotion]);
  return a;
}

/** The plug and its socket. Out: the plug stands away from the socket. In: it sits in it. Charging: three beads of
   light run along the cable, one after the other. */
export function PlugArt({ state, w = 120 }: { state: 'unplugged' | 'plugged' | 'charging'; w?: number }) {
  const { c, reduceMotion } = usePrefs();
  const H = 56, s = w / 120;
  const x = useTo(state === 'unplugged' ? -16 * s : 0, 720, ARRIVE);
  const run = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (state !== 'charging' || reduceMotion) { run.stopAnimation(); run.setValue(0); return; }
    const loop = Animated.loop(Animated.timing(run, { toValue: 1, duration: 1600, easing: Easing.linear, useNativeDriver: NATIVE }));
    loop.start(); return () => loop.stop();
  }, [state, reduceMotion]);
  const beads = [0, 1, 2];
  return (
    <View style={{ width: w, height: H }} accessible={false}>
      {/* the socket, fixed at the right */}
      <Svg width={w} height={H} style={{ position: 'absolute' }}>
        <Rect x={w - 30 * s} y={H / 2 - 16} width={26 * s} height={32} rx={8} stroke={c.fg} strokeWidth={1.3} fill="none" />
        <Circle cx={w - 17 * s} cy={H / 2 - 6} r={2.2} fill={c.fg2} />
        <Circle cx={w - 17 * s} cy={H / 2 + 6} r={2.2} fill={c.fg2} />
      </Svg>
      {/* the plug and its cable, sliding in */}
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: w, height: H, transform: [{ translateX: x }] }}>
        <Svg width={w} height={H}>
          <Path d={`M0 ${H / 2}H${w - 64 * s}`} stroke={c.fg} strokeWidth={2} strokeLinecap="round" />
          <Rect x={w - 64 * s} y={H / 2 - 11} width={26 * s} height={22} rx={6} stroke={c.fg} strokeWidth={1.3} fill={c.group} />
          <Path d={`M${w - 38 * s} ${H / 2 - 6}h${8 * s}M${w - 38 * s} ${H / 2 + 6}h${8 * s}`} stroke={c.fg} strokeWidth={1.6} strokeLinecap="round" />
        </Svg>
        {state === 'charging' && !reduceMotion ? beads.map(i => {
          const len = w - 70 * s, ph = Animated.modulo(Animated.add(run, i / 3), 1);
          return (
            <Animated.View key={i} style={{ position: 'absolute', top: H / 2 - 3, left: 0, width: 6, height: 6, borderRadius: 3, backgroundColor: c.fg,
              opacity: ph.interpolate({ inputRange: [0, 0.15, 0.85, 1], outputRange: [0, 1, 1, 0] }),
              transform: [{ translateX: ph.interpolate({ inputRange: [0, 1], outputRange: [0, len] }) }] }} />
          );
        }) : null}
      </Animated.View>
    </View>
  );
}

/** The padlock of the charging plug: the shackle drops into the body when locked; red when the pin reports an error. */
export function Lock({ state }: { state: 'locked' | 'unlocked' | 'error' }) {
  const { c } = usePrefs();
  const col = state === 'error' ? HOT : c.fg;
  const up = useTo(state === 'unlocked' ? -5 : 0);
  return (
    <View style={{ width: 28, height: 30 }}>
      <Animated.View style={{ position: 'absolute', top: 0, left: 0, transform: [{ translateY: up }] }}>
        <Svg width={28} height={20}><Path d="M8 17v-6.5a6 6 0 0 1 12 0V17" stroke={col} strokeWidth={1.6} strokeLinecap="round" fill="none" /></Svg>
      </Animated.View>
      <Svg width={28} height={30} style={{ position: 'absolute' }}>
        <Rect x={4} y={14} width={20} height={15} rx={4} stroke={col} strokeWidth={1.4} fill={c.group} />
        <Path d="M14 19.5v4" stroke={col} strokeWidth={1.6} strokeLinecap="round" />
      </Svg>
    </View>
  );
}

/** A lamp: lit (filled, with a soft ring) or dark (an outline). */
export function Lamp({ on, color }: { on: boolean; color?: string }) {
  const { c } = usePrefs();
  const k = useTo(on ? 1 : 0, 420);
  const col = color ?? c.fg;
  return (
    <View style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ position: 'absolute', width: 22, height: 22, borderRadius: 11, backgroundColor: col, opacity: k.interpolate({ inputRange: [0, 1], outputRange: [0, 0.18] }) }} />
      <View style={{ width: 10, height: 10, borderRadius: 5, borderWidth: 1.4, borderColor: on ? col : c.fg3 }} />
      <Animated.View style={{ position: 'absolute', width: 10, height: 10, borderRadius: 5, backgroundColor: col, opacity: k }} />
    </View>
  );
}

/** The gear in its gate: D, N, R, the engaged one bright and marked. */
export function Gate({ gear }: { gear: string }) {
  const { c } = usePrefs();
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }} accessible={false}>
      {['D', 'N', 'R'].map(g => (
        <View key={g} style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 1.3, borderColor: g === gear ? c.fg : 'transparent' }}>
          <T v="sub" tone={g === gear ? 'fg' : 'fg3'}>{g}</T>
        </View>
      ))}
    </View>
  );
}

/** A thermometer filled by the temperature, 0 to 60 °C; red above 45 °C, where the battery is warm. */
export function Thermo({ celsius }: { celsius: number }) {
  const { c } = usePrefs();
  const k = Math.max(0.08, Math.min(1, celsius / 60)), warm = celsius > 45;
  const col = warm ? HOT : c.fg;
  return (
    <Svg width={18} height={30} viewBox="0 0 18 30">
      <Path d="M6 19V5a3 3 0 0 1 6 0v14a5.5 5.5 0 1 1-6 0z" stroke={c.fg} strokeWidth={1.3} fill="none" />
      <Rect x={7.8} y={4 + 16 * (1 - k)} width={2.4} height={16 * k + 2} rx={1.2} fill={col} />
      <Circle cx={9} cy={23.6} r={3.4} fill={col} />
    </Svg>
  );
}

/** The 400 V stop button: a round mushroom button, red when the high voltage is on and ready. */
export function StopButton({ on }: { on: boolean }) {
  const { c } = usePrefs();
  return (
    <Svg width={28} height={28} viewBox="0 0 28 28">
      <Circle cx={14} cy={14} r={12.4} stroke={c.fg} strokeWidth={1.3} fill="none" />
      <Circle cx={14} cy={14} r={7.6} fill={on ? HOT : 'none'} stroke={on ? HOT : c.fg3} strokeWidth={1.3} />
    </Svg>
  );
}

/** Voltage: a bolt. */
export function Bolt() {
  const { c } = usePrefs();
  return (<Svg width={22} height={28} viewBox="0 0 22 28"><Path d="M13 2 4 16h6.5L8.5 26 18 11.5h-6.6z" stroke={c.fg} strokeWidth={1.3} strokeLinejoin="round" fill="none" /></Svg>);
}

/** The cells: three small cells side by side, their tops at slightly different heights. */
export function Cells() {
  const { c } = usePrefs();
  return (
    <Svg width={30} height={28} viewBox="0 0 30 28">
      {[0, 1, 2].map(i => <Rect key={i} x={2 + i * 9.5} y={6 + (i === 1 ? 2 : 0)} width={7} height={20 - (i === 1 ? 2 : 0)} rx={2} stroke={c.fg} strokeWidth={1.3} fill="none" />)}
      {[0, 1, 2].map(i => <Path key={`t${i}`} d={`M${4.5 + i * 9.5} ${4 + (i === 1 ? 2 : 0)}h2`} stroke={c.fg} strokeWidth={1.4} strokeLinecap="round" />)}
    </Svg>
  );
}

/* The car's charging socket, as it is on the car (Type 2 above, the two DC pins of CCS below): the sign the owner
   recognises as the charger of a car, not a household plug (owner, 9 December 2026). Its state:
   unplugged, the socket empty, its pins hollow, the outline breathing slowly; plugged, the connector's collar closes
   round it (it slides in) and the pins fill; charging, the pins light one after the other; error, all of it red,
   pulsing slowly. The collar stands clear of the socket all round (10 units of the 100 grid at least: round 15). */
const TYPE2 = 'M33.4 18L66.6 18A26 26 0 1 1 33.4 18Z';
const DCPART = 'M30 70h40a10 10 0 0 1 0 20H30a10 10 0 0 1 0-20z';
const PINS: [number, number, number][] = [[43, 26, 2.6], [57, 26, 2.6], [37.5, 38, 3.6], [50, 38, 3.6], [62.5, 38, 3.6], [43, 51, 3.6], [57, 51, 3.6], [40, 80, 5.2], [60, 80, 5.2]];
/** The charger lock (round 16): a padlock whose face is the car's charging socket, so it reads as the lock of the
   plug and as nothing else. Locked: the shackle is down and the body is full. Unlocked: the shackle is lifted, its
   short leg out of the body, and the body is an outline. Error: all of it red, pulsing slowly. While the car
   charges the pins light one after the other. */
const LOCK_PINS = PINS.slice(0, 7).map(([x, y, r]) => [50 + (x - 50) * 0.8, 71 + (y - 38) * 0.8, r * 0.8] as [number, number, number]);
export function ChargeLock({ state, charging, size: S = 104 }: { state: 'locked' | 'unlocked' | 'error'; charging?: boolean; size?: number }) {
  const { c, reduceMotion } = usePrefs();
  const red = state === 'error', locked = state === 'locked';
  const col = red ? HOT : c.fg, k = S / 100;
  const lift = useTo(state === 'unlocked' ? 1 : 0, 520, ARRIVE);
  const full = useTo(locked ? 1 : 0, 420, ARRIVE);
  const loop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion || !(red || charging)) { loop.stopAnimation(); loop.setValue(0); return; }
    const l = Animated.loop(Animated.timing(loop, { toValue: 1, duration: red ? 2600 : 1800, easing: Easing.linear, useNativeDriver: NATIVE }));
    l.start(); return () => l.stop();
  }, [red, charging, reduceMotion]);
  const body = 'M30 46H70A12 12 0 0 1 82 58V84A12 12 0 0 1 70 96H30A12 12 0 0 1 18 84V58A12 12 0 0 1 30 46Z';
  return (
    <Animated.View style={{ width: S, height: S, opacity: red ? loop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.45, 1] }) : 1 }} accessible={false}>
      {/* the shackle: its left leg stays in the body, its right leg comes out when it lifts */}
      <Animated.View style={{ position: 'absolute', width: S, height: S, transform: [{ translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -13 * k] }) }] }}>
        <Svg width={S} height={S} viewBox="0 0 100 100"><Path d="M32 66V36A18 18 0 0 1 68 36V50" stroke={col} strokeWidth={6} strokeLinecap="round" fill="none" /></Svg>
      </Animated.View>
      {/* the body: an outline over the ground of the panel, full when locked */}
      <Svg width={S} height={S} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        <Path d={body} fill={c.group} stroke={col} strokeWidth={3} />
      </Svg>
      <Animated.View style={{ position: 'absolute', width: S, height: S, opacity: full }}>
        <Svg width={S} height={S} viewBox="0 0 100 100"><Path d={body} fill={col} stroke={col} strokeWidth={3} /></Svg>
      </Animated.View>
      {/* the face of the socket: the seven pins, dark on the full body, hollow on the outline */}
      <Svg width={S} height={S} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        {LOCK_PINS.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} stroke={locked ? c.group : col} strokeWidth={1.8} fill={locked ? c.group : 'none'} />)}
      </Svg>
      {charging && !red ? LOCK_PINS.map(([x, y, r], i) => (
        <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', left: (x - r) * k, top: (y - r) * k, width: 2 * r * k, height: 2 * r * k, borderRadius: S, backgroundColor: locked ? col : c.fg,
          opacity: loop.interpolate({ inputRange: [0, 0.02 + (i / 7) * 0.78, 0.1 + (i / 7) * 0.78, 0.22 + (i / 7) * 0.78, 1], outputRange: [0, 0, 0.9, 0, 0] }) }} />
      )) : null}
    </Animated.View>
  );
}

const VB = '-5 -5 110 110', VK = 110; // the frame of the drawing: the socket and, round it, the collar
export function ChargePort({ state, size: S = 104 }: { state: 'unplugged' | 'plugged' | 'charging' | 'error'; size?: number }) {
  const { c, reduceMotion } = usePrefs();
  const inPlace = state !== 'unplugged', red = state === 'error';
  const col = red ? HOT : c.fg;
  const plug = useTo(inPlace ? 1 : 0, 640, ARRIVE);
  const loop = useRef(new Animated.Value(0)).current;
  const pulsing = !reduceMotion && (state === 'unplugged' || red);
  /* the breath of the socket waiting for its plug (or in error) runs as CSS on the web (round 18) */
  const webBreath = useBreath(WEB && pulsing, 2600, 0.45);
  useEffect(() => {
    if (reduceMotion || state === 'plugged' || (WEB && state !== 'charging')) { loop.stopAnimation(); loop.setValue(0); return; }
    const d = state === 'charging' ? 1800 : 2600;
    const l = Animated.loop(Animated.timing(loop, { toValue: 1, duration: d, easing: Easing.linear, useNativeDriver: NATIVE }));
    l.start(); return () => l.stop();
  }, [state, reduceMotion]);
  const k = S / VK, ox = 5 * k, oy = 5 * k;
  const breath = loop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.45, 1] });
  return (
    <View style={{ width: S, height: S }} accessible={false}>
      {/* the socket */}
      <Animated.View style={[{ position: 'absolute', width: S, height: S }, WEB ? webBreath : { opacity: state === 'unplugged' || red ? breath : 1 }]}>
        <Svg width={S} height={S} viewBox={VB}>
          <Path d={TYPE2} stroke={col} strokeWidth={2.2} fill="none" />
          <Path d={DCPART} stroke={col} strokeWidth={2.2} fill="none" />
          {PINS.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} stroke={col} strokeWidth={1.6} fill={inPlace ? col : 'none'} fillOpacity={inPlace ? 0.9 : 0} />)}
        </Svg>
      </Animated.View>
      {/* charging: the pins light in turn */}
      {state === 'charging' ? PINS.map(([x, y, r], i) => (
        <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', left: ox + (x - r * 1.9) * k, top: oy + (y - r * 1.9) * k, width: r * 3.8 * k, height: r * 3.8 * k, borderRadius: S,
          backgroundColor: c.fg, opacity: loop.interpolate({ inputRange: [0, 0.02 + (i / PINS.length) * 0.78, 0.1 + (i / PINS.length) * 0.78, 0.22 + (i / PINS.length) * 0.78, 1], outputRange: [0, 0, 0.45, 0, 0] }) }} />
      )) : null}
      {/* the connector's collar, sliding in round the socket */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', width: S, height: S, opacity: plug, transform: [{ scale: plug.interpolate({ inputRange: [0, 1], outputRange: [1.25, 1] }) }] }}>
        <Svg width={S} height={S} viewBox={VB}>
          <Path d="M50 1C72 1 87 17 87 38c0 9-2.5 16-6 21q9 3 9 13v16c0 7-5 12-12 12H22c-7 0-12-5-12-12V72q0-10 9-13c-3.5-5-6-12-6-21C13 17 28 1 50 1z" stroke={col} strokeWidth={2.6} fill="none" strokeLinejoin="round" />
        </Svg>
      </Animated.View>
    </View>
  );
}
