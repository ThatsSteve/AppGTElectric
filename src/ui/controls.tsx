/* The car's controls (owner, 9 December 2026). The start button, drawn: white ring, the button and its flame red
   when the car is on. The gear selector, drawn in the car's metal: a plate, its gate and a T handle that slides.
   The drive mode selector, Totem's own part rendered from the CAD, its engraved letters filled so they read. The
   letters and figures of the instruments are in DIN (font.din); the names of the states stay in Fraunces. Then the
   battery line, a panel that opens smoothly, and the notice. Movements are slow and even, without a bounce;
   everything that can runs on the native thread. */
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { DriveMode, Gear } from '../vehicle/types';
import { useSkin } from './actions';
import { COLD, HOT } from './gauges';
import { NATIVE, tick } from './haptics';
import { T } from './kit';
import { usePrefs } from './prefs';
import { CAD } from './skin';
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

/** One letter of a selector, in DIN: the one engaged larger and bright, the others small and quiet. It grows and
   shrinks with the same movement as the lever, so the eye follows the change. */
function GateLetter({ on, text, fs, color, rest = 0.62, grow = 1.5 }: { on: boolean; text: string; fs: number; color?: string; rest?: number; grow?: number }) {
  const k = useGlideTo(on ? 1 : 0, 480);
  return (
    <Animated.View style={{ transform: [{ scale: k.interpolate({ inputRange: [0, 1], outputRange: [1, grow] }) }], opacity: k.interpolate({ inputRange: [0, 1], outputRange: [rest, 1] }) }}>
      <T v="value" style={{ fontFamily: font.din, fontSize: fs, lineHeight: fs * 1.15, color }}>{text}</T>
    </Animated.View>
  );
}

/** The gear selector (owner, 9 December 2026): a plate in the car's metal with its gate cut in it and a T-shaped
   handle that slides along it, as in the car, drawn: the plate dark satin edged in the car's metal, the handle in
   the metal. D N R beside the gate in DIN, the engaged one larger. */
export function GearSlot({ gear, size: S, onPress }: { gear: Gear; size: number; onPress?: () => void }) {
  const { c } = usePrefs();
  const trim = useSkin().trim;
  const at = (g: Gear) => S * (0.2 + GEARS.indexOf(g) * 0.3);
  const y = useGlideTo(at(gear), 560);
  const px = S * 0.34, pw = S * 0.5, gx = px + pw / 2, gw = S * 0.1, bar = S * 0.44, barH = S * 0.13, stem = S * 0.08;
  return (
    <Pressable disabled={!onPress} onPress={() => { tick(); onPress?.(); }} style={{ alignItems: 'center', width: S + space.s3 }} accessible
      accessibilityRole={onPress ? 'button' : 'image'} accessibilityLabel={`Gear, ${GEAR_NAME[gear]}`}>
      <View style={{ width: S, height: S }}>
        <Svg width={S} height={S} style={{ position: 'absolute', top: 0, left: 0 }}>
          <Defs>
            <LinearGradient id="gsPlate" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#fff" stopOpacity={0.35} /><Stop offset="0.5" stopColor="#fff" stopOpacity={0} /><Stop offset="1" stopColor="#000" stopOpacity={0.45} /></LinearGradient>
            <LinearGradient id="gsGate" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#000" stopOpacity={0.95} /><Stop offset="1" stopColor="#000" stopOpacity={0.6} /></LinearGradient>
          </Defs>
          {/* the plate in the car's metal, then its brushed light */}
          <Rect x={px} y={S * 0.02} width={pw} height={S * 0.96} rx={S * 0.12} fill="#26211d" stroke={trim} strokeWidth={2} />
          <Rect x={px} y={S * 0.02} width={pw} height={S * 0.96} rx={S * 0.12} fill="url(#gsPlate)" opacity={0.5} />
          {Array.from({ length: 9 }, (_, i) => <Path key={i} d={`M${px + S * 0.05} ${S * (0.1 + i * 0.1)}h${pw - S * 0.1}`} stroke="#fff" strokeOpacity={0.06} strokeWidth={1} />)}
          {/* the gate */}
          <Rect x={gx - gw / 2} y={S * 0.1} width={gw} height={S * 0.8} rx={gw / 2} fill="url(#gsGate)" stroke="#000" strokeOpacity={0.4} strokeWidth={1} />
          {GEARS.map(g => <Circle key={g} cx={px + S * 0.07} cy={at(g)} r={S * 0.016} fill="#000" fillOpacity={0.45} />)}
        </Svg>
        {GEARS.map(g => (
          <View key={g} style={{ position: 'absolute', left: 0, top: at(g) - S * 0.12, width: px - S * 0.03, height: S * 0.24, alignItems: 'flex-end', justifyContent: 'center' }}>
            <GateLetter on={g === gear} text={g} fs={S * 0.16} color={c.fg} rest={0.5} grow={1.4} />
          </View>
        ))}
        {/* the T handle: its stem in the gate, its bar across */}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: S, height: 0, transform: [{ translateY: y }] }}>
          <Svg width={S} height={barH * 3} style={{ position: 'absolute', left: 0, top: -barH * 1.5 }}>
            <Defs><LinearGradient id="gsT" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#fff" stopOpacity={0.6} /><Stop offset="0.45" stopColor="#fff" stopOpacity={0.05} /><Stop offset="1" stopColor="#000" stopOpacity={0.5} /></LinearGradient></Defs>
            <Rect x={gx - stem / 2} y={barH * 1.2} width={stem} height={barH * 1.3} rx={stem / 2} fill={trim} />
            <Rect x={gx - stem / 2} y={barH * 1.2} width={stem} height={barH * 1.3} rx={stem / 2} fill="#000" fillOpacity={0.35} />
            <Rect x={gx - bar / 2} y={barH * 0.5} width={bar} height={barH} rx={barH / 2} fill={trim} stroke="#000" strokeOpacity={0.35} strokeWidth={1} />
            <Rect x={gx - bar / 2} y={barH * 0.5} width={bar} height={barH} rx={barH / 2} fill="url(#gsT)" />
          </Svg>
        </Animated.View>
      </View>
      <Caption value={GEAR_NAME[gear]} />
    </Pressable>
  );
}

const DNA_AT: Record<DriveMode, number> = { dynamic: -33, normal: 0, efficiency: 33 }; // as engraved on the bezel (measured on the part)
const DNA_LETTER: [DriveMode, string][] = [['dynamic', 'D'], ['normal', 'N'], ['efficiency', 'A']];

/** The drive mode selector from Totem's own part (owner, 9 December 2026: the one from the original file): the D N A
   bezel and its selector rendered from the CAD, in the car's metal. The letters engraved in the bezel are filled,
   as a paint-filled engraving: dark ink for the modes at rest, the mode in use in white, red in Dynamic and blue in
   Advanced Efficiency, and larger, so they read clearly on the metal. Touched, it opens the drive modes; in the
   demonstration it turns to the next mode. */
export function ModeDial({ mode, name, size: S, onPress, demo }: { mode: DriveMode; name: string; size: number; onPress: () => void; demo?: boolean }) {
  const { reduceMotion } = usePrefs();
  const finish = useSkin().finish;
  const a = useGlideTo(DNA_AT[mode], 620);
  const press = useRef(new Animated.Value(1)).current;
  const to = (v: number) => (reduceMotion ? null : Animated.timing(press, { toValue: v, duration: v === 1 ? 320 : 120, easing: ARRIVE, useNativeDriver: NATIVE }).start());
  const rl = S * 0.352, m = S * 0.5;
  return (
    <Animated.View style={{ transform: [{ scale: press }] }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Drive mode, ${name}`} accessibilityHint={demo ? 'Turns to the next drive mode' : 'Opens the drive modes'}
        onPress={() => { tick(); onPress(); }} onPressIn={() => to(0.96)} onPressOut={() => to(1)} style={{ alignItems: 'center', width: S + space.s3 }}>
        <View style={{ width: S, height: S }}>
          <Image source={CAD.dnaBezel[finish]} style={{ width: S, height: S }} accessibilityIgnoresInvertColors />
          {DNA_LETTER.map(([k, l]) => {
            const r = (DNA_AT[k] * Math.PI) / 180, w = S * 0.2, on = k === mode;
            return (
              <View key={k} pointerEvents="none" style={{ position: 'absolute', left: S / 2 + Math.sin(r) * rl - w / 2, top: S / 2 - Math.cos(r) * rl - w / 2, width: w, height: w, alignItems: 'center', justifyContent: 'center',
                transform: [{ rotate: `${DNA_AT[k]}deg` }] }}>
                <GateLetter on={on} text={l} fs={S * 0.135} rest={1} grow={1.25} color={on ? (k === 'dynamic' ? HOT : k === 'efficiency' ? COLD : '#ffffff') : '#0b0604'} />
              </View>
            );
          })}
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: (S - m) / 2, top: (S - m) / 2, width: m, height: m,
            transform: [{ rotate: a.interpolate({ inputRange: [-90, 90], outputRange: ['-90deg', '90deg'] }) }] }}>
            <Image source={CAD.manettino[finish]} style={{ width: m, height: m }} accessibilityIgnoresInvertColors />
          </Animated.View>
        </View>
        <Caption value={name} opens={!demo} />
      </Pressable>
    </Animated.View>
  );
}

/** The lightning bolt of the instruments, at the head of the battery line. */
function BoltMark({ color }: { color: string }) {
  return (<Svg width={14} height={20} viewBox="0 0 14 20"><Path d="M8.6 1 2 11.4h4.6L5.2 19 12 8.4H7.3z" fill={color} /></Svg>);
}

/** The battery (owner, 9 December 2026): a line, slightly thick, the length of the screen; the part still charged
   is the same line, thicker; the reserve, the last tenth, is drawn in red. The figure stands at the end in DIN,
   red when the car is running on its reserve. A bolt heads the line, as on the instruments. The charged part
   grows on arrival; while the car charges a light runs along it. */
const RESERVE = 10;
export function BatteryBar({ soc, charging, height: H = 18 }: { soc: number; charging: boolean; height?: number }) {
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
  const low = soc <= RESERVE && !charging, thin = 3, thick = 9;
  const fw = (w * Math.max(0, Math.min(100, soc))) / 100, rw = (w * RESERVE) / 100;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s3 }} accessible accessibilityRole="progressbar"
      accessibilityLabel={charging ? 'Battery level, charging' : low ? 'Battery level, on reserve' : 'Battery level'} accessibilityValue={{ min: 0, max: 100, now: Math.round(soc) }}>
      <BoltMark color={low ? HOT : c.fg} />
      <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ flex: 1, height: H, justifyContent: 'center' }}>
        {w > 0 ? (
          <>
            {/* the whole line, thin; the reserve at its start in red */}
            <View style={{ position: 'absolute', left: 0, right: 0, height: thin, borderRadius: thin, backgroundColor: c.fg3 }} />
            <View style={{ position: 'absolute', left: 0, width: rw, height: thin, borderRadius: thin, backgroundColor: HOT, opacity: 0.85 }} />
            {/* the charge still in the battery: the same line, thicker, growing from the left */}
            <Animated.View style={{ position: 'absolute', left: 0, width: w, height: thick, overflow: 'hidden', borderRadius: thick,
              transform: [{ translateX: grow.interpolate({ inputRange: [0, 1], outputRange: [-fw, 0] }) }] }}>
              <View style={{ position: 'absolute', left: 0, width: fw, height: thick, borderRadius: thick, backgroundColor: c.fg }} />
              <View style={{ position: 'absolute', left: 0, width: Math.min(fw, rw), height: thick, borderTopLeftRadius: thick, borderBottomLeftRadius: thick, backgroundColor: HOT }} />
              {charging && !reduceMotion ? (
                <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: 36, height: thick, backgroundColor: c.bg, opacity: 0.45,
                  transform: [{ translateX: run.interpolate({ inputRange: [0, 1], outputRange: [-36, Math.max(36, fw)] }) }] }} />
              ) : null}
            </Animated.View>
          </>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', minWidth: 52, justifyContent: 'flex-end' }} importantForAccessibility="no-hide-descendants">
        <T v="value" style={{ fontFamily: font.din, fontSize: 26, lineHeight: 30, color: low ? HOT : c.fg }}>{`${Math.round(soc)}`}</T>
        <T v="unit" style={{ fontFamily: font.din, marginLeft: 2, color: low ? HOT : c.fg2 }}>%</T>
      </View>
    </View>
  );
}

/** The A/C switch (owner, 9 December 2026: the real control, its shape, larger): Totem's round switch, drawn from
   the part (app/cad/comandi, "Tasto switch tondo AC"): a knurled ring in the car's metal, a round cap with A/C
   engraved in it. Switched on, the cap rocks up, its engraving lights blue and a thin blue ring shows round it;
   switched off it rocks back and goes dark. */
export function AcSwitch({ on, onChange, size: S = 76 }: { on: boolean; onChange: (v: boolean) => void; size?: number }) {
  const trim = useSkin().trim;
  const k = useGlideTo(on ? 1 : 0, 420);
  const R = S / 2, knurl = S * 0.47, cap = S * 0.33;
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel="A/C" hitSlop={8}
      onPress={() => { tick(); onChange(!on); }} style={{ width: S, height: S }}>
      <Svg width={S} height={S} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="acRing" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#fff" stopOpacity={0.45} /><Stop offset="0.5" stopColor="#fff" stopOpacity={0} /><Stop offset="1" stopColor="#000" stopOpacity={0.5} /></LinearGradient>
          <RadialGradient id="acWell" cx="50%" cy="50%" r="50%"><Stop offset="0.6" stopColor="#000" stopOpacity={0.9} /><Stop offset="1" stopColor="#000" stopOpacity={0.5} /></RadialGradient>
        </Defs>
        <Circle cx={R} cy={R} r={knurl} fill={trim} />
        <Circle cx={R} cy={R} r={knurl} fill="url(#acRing)" />
        {Array.from({ length: 40 }, (_, i) => {
          const a = (i / 40) * Math.PI * 2, r1 = knurl - 0.5, r2 = knurl - S * 0.07;
          return <Path key={i} d={`M${R + Math.sin(a) * r1} ${R - Math.cos(a) * r1}L${R + Math.sin(a) * r2} ${R - Math.cos(a) * r2}`} stroke="#000" strokeOpacity={0.4} strokeWidth={1.2} />;
        })}
        <Circle cx={R} cy={R} r={cap + S * 0.05} fill="url(#acWell)" />
      </Svg>
      {/* the blue ring of the switch on */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: R - cap - S * 0.04, top: R - cap - S * 0.04, width: (cap + S * 0.04) * 2, height: (cap + S * 0.04) * 2,
        borderRadius: S, borderWidth: 1.5, borderColor: COLD, opacity: k }} />
      {/* the cap, rocking up when on */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: R - cap, top: R - cap, width: cap * 2, height: cap * 2,
        transform: [{ translateY: k.interpolate({ inputRange: [0, 1], outputRange: [S * 0.03, -S * 0.03] }) }, { scaleY: k.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.94, 1, 0.94] }) }] }}>
        <Svg width={cap * 2} height={cap * 2} style={{ position: 'absolute' }}>
          <Defs><LinearGradient id="acCap" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#fff" stopOpacity={0.4} /><Stop offset="0.5" stopColor="#fff" stopOpacity={0} /><Stop offset="1" stopColor="#000" stopOpacity={0.55} /></LinearGradient></Defs>
          <Circle cx={cap} cy={cap} r={cap - 0.5} fill={trim} />
          <Circle cx={cap} cy={cap} r={cap - 0.5} fill="url(#acCap)" stroke="#000" strokeOpacity={0.35} strokeWidth={1} />
        </Svg>
        <View style={{ ...{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, alignItems: 'center', justifyContent: 'center' }}>
          <T v="value" style={{ fontFamily: font.dinBold, fontSize: S * 0.17, lineHeight: S * 0.2, color: '#1b120c', letterSpacing: 0.5 }}>A/C</T>
          <Animated.View style={{ position: 'absolute', opacity: k }}>
            <T v="value" style={{ fontFamily: font.dinBold, fontSize: S * 0.17, lineHeight: S * 0.2, color: '#dfe9ff', letterSpacing: 0.5 }}>A/C</T>
          </Animated.View>
        </View>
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
