/* The car's controls, all drawn by the app with one light and the metal of the car (owner, 9 December 2026, round
   15: no rendered part, the outline of the real ones). The start button: white ring, the button and its flame red
   when the car is on. The gear: D N R on the axis, the one engaged large, and beside them the selector's bar and
   its T handle. The drive mode selector and the A/C: the knobs of the car, traced on the parts. The letters and
   figures of the instruments are in DIN (font.din); the names of the states stay in Fraunces. Then the battery
   line, a panel that opens smoothly, and the notice. Movements are slow and even, without a bounce; everything
   that can runs on the native thread. */
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { DriveMode, Gear } from '../vehicle/types';
import { useSkin } from './actions';
import { COLD, HOT } from './gauges';
import { NATIVE, tick } from './haptics';
import { T } from './kit';
import { usePrefs } from './prefs';
import { font, radius, size, space } from './theme';

/** The two curves of the app's movement: arriving (fast, then settling) and moving from one place to another. */
export const ARRIVE = Easing.bezier(0.22, 1, 0.36, 1);
export const MOVE = Easing.bezier(0.65, 0, 0.35, 1);

/** A ring of short marks around a control. `lit` (0 to 1) lights them one after the other, clockwise from the top. */
function Marks({ S, n = 36, skip, lit, color, len = 0.07 }: { S: number; n?: number; skip?: (deg: number) => boolean; lit?: Animated.Value; color?: string; len?: number }) {
  const { c } = usePrefs();
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = (i * 360) / n, from = (i / n) * 0.7;
        if (skip?.(a > 180 ? a - 360 : a)) return null;
        return (
          <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: S, height: S, transform: [{ rotate: `${a}deg` }],
            opacity: lit ? lit.interpolate({ inputRange: [from, from + 0.3], outputRange: [0, 1], extrapolate: 'clamp' }) : 0.5 }}>
            <View style={{ position: 'absolute', left: S / 2 - 1, top: 0, width: 2, height: S * len, borderRadius: 1, backgroundColor: color ?? c.fg }} />
          </Animated.View>
        );
      })}
    </>
  );
}

/** The name of a control's state, under it; with a chevron when the control opens something. */
function Caption({ value, opens }: { value: string; opens?: boolean }) {
  const { c } = usePrefs();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: space.s2, gap: space.s1 }}>
      <T v="sub" tone="fg" lines={1}>{value}</T>
      {opens ? <Svg width={7} height={12} viewBox="0 0 8 14"><Path d="M1 1l6 6-6 6" stroke={c.fg2} strokeWidth={1.6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg> : null}
    </View>
  );
}

const FLAME = 'M12 3c1 3.2 4.6 5 4.6 9.3A4.6 4.6 0 0 1 12 17a4.6 4.6 0 0 1-4.6-4.7c0-1.8.9-3 1.8-4 .3 1.4 1 2.2 1.7 2.4C10.6 8.3 11 5.3 12 3z';

/** A value that glides to its target on the native thread (MOVE), or jumps there with reduced motion. */
function useGlideTo(target: number, duration = 560, easing = MOVE) {
  const { reduceMotion } = usePrefs();
  const a = useRef(new Animated.Value(target)).current;
  useEffect(() => {
    if (reduceMotion) { a.stopAnimation(); a.setValue(target); return; }
    Animated.timing(a, { toValue: target, duration, easing, useNativeDriver: NATIVE }).start();
  }, [target, reduceMotion]);
  return a;
}

/** The start button (owner, 9 December 2026): the ring and its marks stay white; with the car on only the button
   in the middle and its flame turn red. Switching on, the flame lights from within (it grows into place as it
   reddens) while a soft red light opens behind the whole control and settles into a slow breath; switching off,
   all of it fades out together. */
export function StartDial({ on, size: S, onPress }: { on: boolean; size: number; onPress?: () => void }) {
  const { c, reduceMotion } = usePrefs();
  const p = useRef(new Animated.Value(on ? 1 : 0)).current;
  const wave = useRef(new Animated.Value(on ? 1 : 0)).current;
  const breath = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduceMotion) { p.setValue(on ? 1 : 0); wave.setValue(on ? 1 : 0); return; }
    Animated.parallel([
      Animated.timing(p, { toValue: on ? 1 : 0, duration: on ? 900 : 520, easing: on ? ARRIVE : MOVE, useNativeDriver: NATIVE }),
      Animated.timing(wave, { toValue: on ? 1 : 0, duration: on ? 1600 : 520, easing: on ? Easing.out(Easing.cubic) : MOVE, useNativeDriver: NATIVE })
    ]).start();
  }, [on, reduceMotion]);
  useEffect(() => {
    if (!on || reduceMotion) { breath.stopAnimation(); breath.setValue(1); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(breath, { toValue: 0.6, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      Animated.timing(breath, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE })
    ]));
    const t = setTimeout(() => loop.start(), 1600);
    return () => { clearTimeout(t); loop.stop(); };
  }, [on, reduceMotion]);
  const R = S / 2, ring = S * 0.37, btn = S * 0.25, fl = S * 0.3, halo = S * 1.5;
  return (
    <Pressable disabled={!onPress} onPress={() => { tick(); onPress?.(); }} style={{ alignItems: 'center', width: S + space.s3 }} accessible
      accessibilityRole={onPress ? 'button' : 'image'} accessibilityLabel={`Start button. ${on ? 'Car ready' : 'Car off'}`}>
      <View style={{ width: S, height: S }}>
        {/* the soft light behind the control: it opens out from the button, then breathes */}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: R - halo / 2, top: R - halo / 2, width: halo, height: halo,
          opacity: Animated.multiply(wave.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 0.75, 0.5] }), breath),
          transform: [{ scale: wave.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) }] }}>
          <Svg width={halo} height={halo}>
            <Defs><RadialGradient id="sdHalo" cx="50%" cy="50%" r="50%"><Stop offset="0.2" stopColor={HOT} stopOpacity={0.5} /><Stop offset="0.55" stopColor={HOT} stopOpacity={0.14} /><Stop offset="1" stopColor={HOT} stopOpacity={0} /></RadialGradient></Defs>
            <Circle cx={halo / 2} cy={halo / 2} r={halo / 2} fill="url(#sdHalo)" />
          </Svg>
        </Animated.View>
        <Marks S={S} />
        <Svg width={S} height={S} style={{ position: 'absolute', top: 0, left: 0 }}>
          <Defs>
            <RadialGradient id="sdRing" cx="50%" cy="30%" r="75%"><Stop offset="0" stopColor="#fff" stopOpacity={0.16} /><Stop offset="1" stopColor="#000" stopOpacity={0.5} /></RadialGradient>
            <RadialGradient id="sdBtn" cx="50%" cy="25%" r="80%"><Stop offset="0" stopColor="#fff" stopOpacity={0.22} /><Stop offset="1" stopColor="#000" stopOpacity={0.65} /></RadialGradient>
          </Defs>
          <Circle cx={R} cy={R} r={ring} fill="url(#sdRing)" stroke={c.fg} strokeOpacity={0.8} strokeWidth={1.5} />
          <Circle cx={R} cy={R} r={btn} fill="url(#sdBtn)" stroke={c.fg} strokeOpacity={0.55} strokeWidth={1} />
        </Svg>
        <Svg width={fl} height={fl} viewBox="5 2 14 16" style={{ position: 'absolute', left: R - fl / 2, top: R - fl / 2 }}><Path d={FLAME} stroke={c.fg} strokeOpacity={0.8} strokeWidth={1.1} fill="none" strokeLinejoin="round" /></Svg>
        {/* on: the button and its flame in red */}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: S, height: S, opacity: p }}>
          <Svg width={S} height={S}>
            <Defs><RadialGradient id="sdRed" cx="50%" cy="30%" r="75%"><Stop offset="0" stopColor="#ff6a6a" stopOpacity={0.55} /><Stop offset="1" stopColor="#5a0610" stopOpacity={0.95} /></RadialGradient></Defs>
            <Circle cx={R} cy={R} r={btn} fill="url(#sdRed)" stroke={HOT} strokeWidth={1.4} />
          </Svg>
        </Animated.View>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: R - fl / 2, top: R - fl / 2, width: fl, height: fl, opacity: p,
          transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }}>
          <Svg width={fl} height={fl} viewBox="5 2 14 16"><Path d={FLAME} fill="#ffd9d9" stroke="#ffffff" strokeWidth={0.8} strokeLinejoin="round" /></Svg>
        </Animated.View>
      </View>
      <Caption value={on ? 'Car ready' : 'Car off'} />
    </Pressable>
  );
}

const GEARS: Gear[] = ['D', 'N', 'R'];
export const GEAR_NAME: Record<Gear, string> = { R: 'Reverse', N: 'Neutral', D: 'Drive' };

/** One letter of a selector, in DIN: the one engaged large and bright, the others small and quiet. It is set at
   its large size and scaled down at rest, so it stays sharp; it grows and shrinks with the same movement as the
   lever, so the eye follows the change. */
function GateLetter({ on, text, fs, color, rest = 0.5, small = 0.4 }: { on: boolean; text: string; fs: number; color?: string; rest?: number; small?: number }) {
  const k = useGlideTo(on ? 1 : 0, 480);
  return (
    <Animated.View style={{ transform: [{ scale: k.interpolate({ inputRange: [0, 1], outputRange: [small, 1] }) }], opacity: k.interpolate({ inputRange: [0, 1], outputRange: [rest, 1] }) }}>
      <T v="value" style={{ fontFamily: font.din, fontSize: fs, lineHeight: fs * 1.1, color }}>{text}</T>
    </Animated.View>
  );
}

/** The gear (owner, 9 December 2026, round 15). On the axis of the control, D N R in DIN, the gear engaged large:
   it is what is read at a glance while driving. Beside them, to the right, the selector as a sign: its bar and the
   T handle that slides along it, both in the metal of the car, nothing around them. */
export function GearSlot({ gear, size: S, onPress }: { gear: Gear; size: number; onPress?: () => void }) {
  const { c } = usePrefs();
  const trim = useSkin().trim;
  const W = S + space.s3;
  const at = (g: Gear) => S * (0.19 + GEARS.indexOf(g) * 0.31);
  const y = useGlideTo(at(gear), 560);
  const lx = W / 2 + S * 0.37, bw = Math.max(3, S * 0.04), tw = S * 0.22, th = Math.max(5, S * 0.07), stem = S * 0.13;
  return (
    <Pressable disabled={!onPress} onPress={() => { tick(); onPress?.(); }} style={{ alignItems: 'center', width: W }} accessible
      accessibilityRole={onPress ? 'button' : 'image'} accessibilityLabel={`Gear, ${GEAR_NAME[gear]}`}>
      <View style={{ width: W, height: S }}>
        {GEARS.map(g => (
          <View key={g} pointerEvents="none" style={{ position: 'absolute', left: 0, width: W, top: at(g) - S * 0.25, height: S * 0.5, alignItems: 'center', justifyContent: 'center' }}>
            <GateLetter on={g === gear} text={g} fs={S * 0.44} color={c.fg} rest={0.45} small={0.38} />
          </View>
        ))}
        {/* the bar of the selector */}
        <View pointerEvents="none" style={{ position: 'absolute', left: lx - bw / 2, top: S * 0.05, width: bw, height: S * 0.9, borderRadius: bw, backgroundColor: trim, opacity: 0.5 }} />
        {/* the T handle: its bar across, its stem on the selector's bar */}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: lx - tw / 2, top: -th / 2, width: tw, height: th + stem, transform: [{ translateY: y }] }}>
          <View style={{ position: 'absolute', left: tw / 2 - bw * 0.9, top: th - 1, width: bw * 1.8, height: stem, borderBottomLeftRadius: bw, borderBottomRightRadius: bw, backgroundColor: trim }} />
          <View style={{ width: tw, height: th, borderRadius: th / 2, backgroundColor: trim, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: th * 0.45, backgroundColor: '#ffffff', opacity: 0.28 }} />
          </View>
        </Animated.View>
      </View>
      <Caption value={GEAR_NAME[gear]} />
    </Pressable>
  );
}

const DNA_AT: Record<DriveMode, number> = { dynamic: -33, normal: 0, efficiency: 33 }; // as engraved on the car's bezel (measured on the part)
const DNA_LETTER: [DriveMode, string][] = [['dynamic', 'D'], ['normal', 'N'], ['efficiency', 'A']];

/** A knob of the car, drawn (owner, 9 December 2026, round 15: every control is drawn by the app, with one light
   and one metal, keeping the outline of the real part): a round body and the lever that rises from it, in the
   metal of the car. `slender` is the knob of the climate (parallel lever with its arrow); otherwise the drive
   mode selector, its lever a point. Outlines traced on the renders of the parts (app/cad/comandi). */
function Knob({ S, trim, slender, id }: { S: number; trim: string; slender?: boolean; id: string }) {
  const lever = slender
    ? 'M44.5 3H55.5C59 3 61.6 5.6 61.5 9L59 73C58.8 78 55 81.5 50 81.5C45 81.5 41.2 78 41 73L38.5 9C38.4 5.6 41 3 44.5 3Z'
    : 'M50 3C54 3 56.6 5.6 57.6 9.4L68.6 64C70.4 73 65 80 56.6 80H43.4C35 80 29.6 73 31.4 64L42.4 9.4C43.4 5.6 46 3 50 3Z';
  return (
    <Svg width={S} height={S} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#000" stopOpacity={0.18} /><Stop offset="1" stopColor="#000" stopOpacity={0.55} /></LinearGradient>
        <LinearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#fff" stopOpacity={0.34} /><Stop offset="0.45" stopColor="#fff" stopOpacity={0.04} /><Stop offset="1" stopColor="#000" stopOpacity={0.3} /></LinearGradient>
      </Defs>
      <Circle cx={50} cy={52} r={38} fill={trim} />
      <Circle cx={50} cy={52} r={38} fill={`url(#${id}b)`} />
      <Circle cx={50} cy={52} r={37.2} fill="none" stroke="#fff" strokeOpacity={0.22} strokeWidth={1.2} />
      <Path d={lever} fill={trim} />
      <Path d={lever} fill={`url(#${id}l)`} stroke="#000" strokeOpacity={0.4} strokeWidth={1} strokeLinejoin="round" />
      {slender ? <Path d="M45.5 11H54.5L50 18Z" fill="none" stroke="#000" strokeOpacity={0.45} strokeWidth={1.1} strokeLinejoin="round" /> : null}
    </Svg>
  );
}

/** The drive mode selector (owner, 9 December 2026, round 15): only the selector itself, drawn, in a ring of marks
   as the start button; D N A above it in DIN, the mode in use large, white in Normal, red in Dynamic, blue in
   Advanced Efficiency. Touched, it opens the drive modes; in the demonstration it turns to the next mode. */
export function ModeDial({ mode, name, size: S, onPress, demo }: { mode: DriveMode; name: string; size: number; onPress: () => void; demo?: boolean }) {
  const { c, reduceMotion } = usePrefs();
  const trim = useSkin().trim;
  const a = useGlideTo(DNA_AT[mode], 620);
  const press = useRef(new Animated.Value(1)).current;
  const to = (v: number) => (reduceMotion ? null : Animated.timing(press, { toValue: v, duration: v === 1 ? 320 : 120, easing: ARRIVE, useNativeDriver: NATIVE }).start());
  const rl = S * 0.42, m = S * 0.6;
  return (
    <Animated.View style={{ transform: [{ scale: press }] }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Drive mode, ${name}`} accessibilityHint={demo ? 'Turns to the next drive mode' : 'Opens the drive modes'}
        onPress={() => { tick(); onPress(); }} onPressIn={() => to(0.96)} onPressOut={() => to(1)} style={{ alignItems: 'center', width: S + space.s3 }}>
        <View style={{ width: S, height: S }}>
          <Marks S={S} skip={d => Math.abs(d) < 58} />
          {DNA_LETTER.map(([k, l]) => {
            const r = (DNA_AT[k] * Math.PI) / 180, w = S * 0.3, on = k === mode;
            return (
              <View key={k} pointerEvents="none" style={{ position: 'absolute', left: S / 2 + Math.sin(r) * rl - w / 2, top: S / 2 - Math.cos(r) * rl - w / 2, width: w, height: w, alignItems: 'center', justifyContent: 'center' }}>
                <GateLetter on={on} text={l} fs={S * 0.21} rest={0.5} small={0.62} color={on ? (k === 'dynamic' ? HOT : k === 'efficiency' ? COLD : c.fg) : c.fg} />
              </View>
            );
          })}
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: (S - m) / 2, top: (S - m) / 2 + S * 0.05, width: m, height: m,
            transform: [{ rotate: a.interpolate({ inputRange: [-90, 90], outputRange: ['-90deg', '90deg'] }) }] }}>
            <Knob S={m} trim={trim} id="md" />
          </Animated.View>
        </View>
        <Caption value={name} opens={!demo} />
      </Pressable>
    </Animated.View>
  );
}

/** The lightning bolt of the instruments, at the head of the battery line. */
function BoltMark({ color, h = 24 }: { color: string; h?: number }) {
  return (<Svg width={h * 0.7} height={h} viewBox="0 0 14 20"><Path d="M8.6 1 2 11.4h4.6L5.2 19 12 8.4H7.3z" fill={color} /></Svg>);
}

/** The battery (owner, 9 December 2026, round 15): a fine line for the whole of it; on it, flat, the charge that is
   left: the reserve, the first tenth, a red piece; the rest white. The figure stands large at the end, in DIN, to
   be read at a glance while driving; it turns red when the car runs on its reserve. A bolt heads the line. The
   charge grows on arrival; while the car charges a light runs along it. */
const RESERVE = 10;
export function BatteryBar({ soc, charging, height: H = 44 }: { soc: number; charging: boolean; height?: number }) {
  const { c, reduceMotion } = usePrefs();
  const [w, setW] = useState(0);
  const grow = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const run = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (reduceMotion) { grow.stopAnimation(); grow.setValue(1); } else Animated.timing(grow, { toValue: 1, duration: 1200, delay: 200, easing: ARRIVE, useNativeDriver: NATIVE }).start(); }, [reduceMotion]);
  useEffect(() => {
    if (!charging || reduceMotion) { run.stopAnimation(); run.setValue(0); return; }
    const loop = Animated.loop(Animated.timing(run, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }));
    loop.start(); return () => loop.stop();
  }, [charging, reduceMotion]);
  const low = soc <= RESERVE && !charging, thin = 2, thick = 10, gap = 3;
  const fw = (w * Math.max(0, Math.min(100, soc))) / 100, rw = (w * RESERVE) / 100;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s3, height: H }} accessible accessibilityRole="progressbar"
      accessibilityLabel={charging ? 'Battery level, charging' : low ? 'Battery level, on reserve' : 'Battery level'} accessibilityValue={{ min: 0, max: 100, now: Math.round(soc) }}>
      <BoltMark color={low ? HOT : c.fg} />
      <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ flex: 1, height: H, justifyContent: 'center' }}>
        {w > 0 ? (
          <>
            {/* the whole line, fine; the reserve at its start in red */}
            <View style={{ position: 'absolute', left: 0, right: 0, height: thin, backgroundColor: c.fg3, opacity: 0.7 }} />
            <View style={{ position: 'absolute', left: 0, width: rw - gap, height: thin, backgroundColor: HOT }} />
            {/* the charge left: flat pieces on the line, the reserve red, the rest white */}
            <Animated.View style={{ position: 'absolute', left: 0, width: w, height: thick, overflow: 'hidden',
              transform: [{ translateX: grow.interpolate({ inputRange: [0, 1], outputRange: [-fw, 0] }) }] }}>
              <View style={{ position: 'absolute', left: 0, width: Math.min(fw, rw - gap), height: thick, borderRadius: 1.5, backgroundColor: HOT }} />
              {fw > rw ? <View style={{ position: 'absolute', left: rw, width: fw - rw, height: thick, borderRadius: 1.5, backgroundColor: c.fg }} /> : null}
              {charging && !reduceMotion ? (
                <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: 36, height: thick, backgroundColor: c.bg, opacity: 0.45,
                  transform: [{ translateX: run.interpolate({ inputRange: [0, 1], outputRange: [-36, Math.max(36, fw)] }) }] }} />
              ) : null}
            </Animated.View>
          </>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', minWidth: 82, justifyContent: 'flex-end' }} importantForAccessibility="no-hide-descendants">
        <T v="value" style={{ fontFamily: font.din, fontSize: 42, lineHeight: 44, color: low ? HOT : c.fg }}>{`${Math.round(soc)}`}</T>
        <T v="unit" style={{ fontFamily: font.din, fontSize: 20, marginLeft: 2, color: low ? HOT : c.fg2 }}>%</T>
      </View>
    </View>
  );
}

/** The A/C (owner, 9 December 2026, round 15): the knob of the car's climate, drawn as the drive mode selector is,
   with its slender lever. It points to OFF on the left or to A/C on the right; turned on, A/C lights blue. */
export function AcKnob({ on, onChange, size: S = 84 }: { on: boolean; onChange: (v: boolean) => void; size?: number }) {
  const { c } = usePrefs();
  const trim = useSkin().trim;
  const a = useGlideTo(on ? 36 : -36, 520);
  const W = S * 1.7, H = S * 1.24, cx = W / 2, cy = H - S / 2, rl = S * 0.74;
  const word = (text: string, deg: number, lit: boolean, color: string) => {
    const r = (deg * Math.PI) / 180, w = S * 0.7;
    return (
      <View pointerEvents="none" style={{ position: 'absolute', left: cx + Math.sin(r) * rl - w / 2, top: cy - Math.cos(r) * rl - S * 0.16, width: w, height: S * 0.32, alignItems: 'center', justifyContent: 'center' }}>
        <GateLetter on={lit} text={text} fs={S * 0.24} rest={0.45} small={0.7} color={lit ? color : c.fg} />
      </View>
    );
  };
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel="A/C" hitSlop={6}
      onPress={() => { tick(); onChange(!on); }} style={{ width: W, height: H }}>
      {word('OFF', -40, !on, c.fg)}
      {word('A/C', 40, on, COLD)}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: cx - S / 2, top: cy - S / 2, width: S, height: S,
        transform: [{ rotate: a.interpolate({ inputRange: [-90, 90], outputRange: ['-90deg', '90deg'] }) }] }}>
        <Knob S={S} trim={trim} slender id="ak" />
      </Animated.View>
    </Pressable>
  );
}

/** Content that opens and closes smoothly: its height and its opacity move together, slowly, without a bounce. */
export function Reveal({ open, children, style }: { open: boolean; children: ReactNode; style?: object }) {
  const { reduceMotion } = usePrefs();
  const [h, setH] = useState(0);
  const a = useRef(new Animated.Value(open ? 1 : 0)).current;
  useEffect(() => { reduceMotion ? a.setValue(open ? 1 : 0) : Animated.timing(a, { toValue: open ? 1 : 0, duration: 460, easing: MOVE, useNativeDriver: false }).start(); }, [open, reduceMotion]);
  return (
    <Animated.View style={[{ height: a.interpolate({ inputRange: [0, 1], outputRange: [0, h] }), opacity: a, overflow: 'hidden' }, style]} pointerEvents={open ? 'auto' : 'none'}
      accessibilityElementsHidden={!open} importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0 }} onLayout={e => setH(e.nativeEvent.layout.height)}>{children}</View>
    </Animated.View>
  );
}

/** Readings of second rank: a line that opens them on request. */
export function Disclosure({ title, children, style }: { title: string; children: ReactNode; style?: object }) {
  const { c, reduceMotion } = usePrefs();
  const [open, setOpen] = useState(false);
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { reduceMotion ? a.setValue(open ? 1 : 0) : Animated.timing(a, { toValue: open ? 1 : 0, duration: 420, easing: MOVE, useNativeDriver: NATIVE }).start(); }, [open]);
  return (
    <View style={style}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={title} onPress={() => { tick(); setOpen(o => !o); }}
        style={({ pressed }) => ({ minHeight: size.row, borderRadius: radius.group, paddingHorizontal: space.margin, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: pressed ? c.groupHi : c.group })}>
        <T>{title}</T>
        <Animated.View style={{ transform: [{ rotate: a.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] }) }] }}>
          <Svg width={20} height={20} viewBox="0 0 24 24"><Path d="M5 12h14M12 5v14" stroke={c.fg} strokeWidth={1.5} strokeLinecap="round" /></Svg>
        </Animated.View>
      </Pressable>
      <Reveal open={open}><View style={{ paddingTop: space.s2 }}>{children}</View></Reveal>
    </View>
  );
}

/** A notice: something to do at the car. The one that applies now carries a dot that breathes. */
export function Notice({ text, now }: { text: string; now?: boolean }) {
  const { c, reduceMotion } = usePrefs();
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!now || reduceMotion) { pulse.stopAnimation(); pulse.setValue(0); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }),
      Animated.timing(pulse, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE })
    ]));
    loop.start(); return () => loop.stop();
  }, [now, reduceMotion]);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.s3, paddingHorizontal: space.margin, paddingTop: space.s1, paddingBottom: space.s3, borderTopWidth: 0 }} accessible accessibilityLabel={text}>
      <View style={{ width: size.dot + 8, height: 24, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={{ width: size.dot, height: size.dot, borderRadius: size.dot, backgroundColor: now ? c.fg : 'transparent', borderWidth: now ? 0 : 1.5, borderColor: c.fg3,
          opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] }) }} />
      </View>
      <T v="sub" tone={now ? 'fg' : 'fg2'} style={{ flex: 1 }}>{text}</T>
    </View>
  );
}
