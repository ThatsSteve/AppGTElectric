/* The car's controls on the dashboard of the app: the real parts, rendered from Totem's CAD in the metal of the car
   on show (skin.ts, CAD), set in the fine white graphics of the instruments (owner, 9 December 2026: real selectors
   and stylised graphics together). The start button in its bezel, inside a ring of marks that light up when the car
   is switched on; the gear selector, turning to D, N or R printed around it; the drive mode selector on its D N A
   bezel, which opens the drive modes. They show what the car reports. Then the battery as a strip of fine bars, the
   panel that opens on request and the notice. Everything that moves runs on the native thread. */
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { DriveMode, Gear } from '../vehicle/types';
import { useSkin } from './actions';
import M from './cad.json';
import { HOT } from './gauges';
import { NATIVE, tick } from './haptics';
import { T } from './kit';
import { usePrefs } from './prefs';
import { CAD } from './skin';
import { radius, size, space } from './theme';

const OUT = Easing.bezier(0.16, 1, 0.3, 1);

/** A ring of short marks around a control. `lit` (0 to 1) lights them one after the other, clockwise from the top. */
function Marks({ S, n = 36, skip, lit, color }: { S: number; n?: number; skip?: (deg: number) => boolean; lit?: Animated.Value; color?: string }) {
  const { c } = usePrefs();
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = (i * 360) / n, from = (i / n) * 0.7;
        if (skip?.(a > 180 ? a - 360 : a)) return null;
        return (
          <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: S, height: S, transform: [{ rotate: `${a}deg` }],
            opacity: lit ? lit.interpolate({ inputRange: [from, from + 0.3], outputRange: [0, 1], extrapolate: 'clamp' }) : 0.55 }}>
            <View style={{ position: 'absolute', left: S / 2 - 1, top: 0, width: 2, height: S * 0.06, borderRadius: 1, backgroundColor: color ?? c.fg }} />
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

/** One picture that turns to an angle, in degrees clockwise from straight up, with a spring. */
function Turning({ source, size: S, box, angle }: { source: any; size: number; box: number; angle: number }) {
  const { reduceMotion } = usePrefs();
  const a = useRef(new Animated.Value(angle)).current;
  useEffect(() => {
    if (reduceMotion) { a.setValue(angle); return; }
    Animated.spring(a, { toValue: angle, useNativeDriver: NATIVE, damping: 12, stiffness: 160, mass: 0.9 }).start();
  }, [angle, reduceMotion]);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: (box - S) / 2, top: (box - S) / 2, width: S, height: S,
      transform: [{ rotate: a.interpolate({ inputRange: [-720, 720], outputRange: ['-720deg', '720deg'] }) }] }}>
      <Image source={source} style={{ width: S, height: S }} accessibilityIgnoresInvertColors />
    </Animated.View>
  );
}

/** The start button in its bezel. Switching on, the flame lights in the button's red and the marks around the
   bezel light up one after the other, in red; switching off, they go out together and the white marks return. */
export function StartDial({ on, size: S }: { on: boolean; size: number }) {
  const { reduceMotion } = usePrefs();
  const finish = useSkin().finish;
  const p = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) { p.setValue(on ? 1 : 0); return; }
    Animated.timing(p, { toValue: on ? 1 : 0, duration: on ? 1200 : 450, easing: on ? Easing.out(Easing.quad) : OUT, useNativeDriver: NATIVE }).start();
  }, [on]);
  const bezel = S * 0.8, b = (bezel * M['start-button'].mm) / M['start-bezel'].mm;
  const mid = (d: number) => ({ position: 'absolute' as const, left: (S - d) / 2, top: (S - d) / 2, width: d, height: d });
  return (
    <View style={{ alignItems: 'center', width: S + space.s3 }} accessible accessibilityRole="image" accessibilityLabel={`Start button. ${on ? 'Car ready' : 'Car off'}`}>
      <View style={{ width: S, height: S }}>
        <Marks S={S} />
        <Marks S={S} lit={p} color={HOT} />
        <Image source={CAD.startBezel[finish]} style={mid(bezel)} accessibilityIgnoresInvertColors />
        <Image source={CAD.startButton.off} style={mid(b)} accessibilityIgnoresInvertColors />
        <Animated.Image source={CAD.startButton.on} style={[mid(b), { opacity: p.interpolate({ inputRange: [0, 0.35], outputRange: [0, 1], extrapolate: 'clamp' }) }]} accessibilityIgnoresInvertColors />
      </View>
      <Caption value={on ? 'Car ready' : 'Car off'} />
    </View>
  );
}

const GEAR_AT: Record<Gear, number> = { D: -48, N: 0, R: 48 };
export const GEAR_NAME: Record<Gear, string> = { R: 'Reverse', N: 'Neutral', D: 'Drive' };

/** The gear selector: the car's own selector turning to D, N or R, printed around it inside a fine white ring. */
export function GearSlot({ gear, size: S }: { gear: Gear; size: number }) {
  const { c } = usePrefs();
  const finish = useSkin().finish;
  const ring = S * 0.98, rl = S * 0.385, w = S * 0.24;
  return (
    <View style={{ alignItems: 'center', width: S + space.s3 }} accessible accessibilityRole="image" accessibilityLabel={`Gear, ${GEAR_NAME[gear]}`}>
      <View style={{ width: S, height: S }}>
        <View style={{ position: 'absolute', left: (S - ring) / 2, top: (S - ring) / 2, width: ring, height: ring, borderRadius: ring, borderWidth: 1.5, borderColor: c.fg, opacity: 0.55 }} />
        {(Object.keys(GEAR_AT) as Gear[]).map(g => {
          const r = (GEAR_AT[g] * Math.PI) / 180;
          return (
            <View key={g} style={{ position: 'absolute', left: S / 2 + Math.sin(r) * rl - w / 2, top: S / 2 - Math.cos(r) * rl - w / 2, width: w, height: w, alignItems: 'center', justifyContent: 'center' }}>
              <T v="value" tone={g === gear ? 'fg' : 'fg3'} style={{ fontSize: S * 0.17, lineHeight: S * 0.22 }}>{g}</T>
            </View>
          );
        })}
        <Turning source={CAD.manettino[finish]} size={S * 0.52} box={S} angle={GEAR_AT[gear]} />
      </View>
      <Caption value={GEAR_NAME[gear]} />
    </View>
  );
}

const DNA_AT: Record<DriveMode, number> = { dynamic: -33, normal: 0, efficiency: 33 }; // D N A as engraved on the bezel (measured on the part)

/** The drive mode selector on its D N A bezel. Touched, it opens the drive modes. */
export function ModeDial({ mode, name, size: S, onPress }: { mode: DriveMode; name: string; size: number; onPress: () => void }) {
  const { reduceMotion } = usePrefs();
  const finish = useSkin().finish;
  const press = useRef(new Animated.Value(1)).current;
  const to = (v: number) => (reduceMotion ? null : Animated.spring(press, { toValue: v, useNativeDriver: NATIVE, speed: 40, bounciness: v === 1 ? 10 : 0 }).start());
  return (
    <Animated.View style={{ transform: [{ scale: press }] }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Drive mode, ${name}`} accessibilityHint="Opens the drive modes"
        onPress={() => { tick(); onPress(); }} onPressIn={() => to(0.93)} onPressOut={() => to(1)} style={{ alignItems: 'center', width: S + space.s3 }}>
        <View style={{ width: S, height: S }}>
          <Image source={CAD.dnaBezel[finish]} style={{ width: S, height: S }} accessibilityIgnoresInvertColors />
          <Turning source={CAD.manettino[finish]} size={S * 0.5} box={S} angle={DNA_AT[mode]} />
        </View>
        <Caption value={name} opens />
      </Pressable>
    </Animated.View>
  );
}

const BARS = 50;
/** The charge of the battery as a strip of fine bars, as the fine lines of the dials: lit up to the charge, the
   last tenth marked in red when the charge is that low. They fill one after the other on arrival; while the car
   charges a light runs along the lit bars. */
export function BatteryBar({ soc, charging, height: H = 22 }: { soc: number; charging: boolean; height?: number }) {
  const { c, reduceMotion } = usePrefs();
  const [w, setW] = useState(0);
  const fill = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const run = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (!reduceMotion) Animated.timing(fill, { toValue: 1, duration: 1100, delay: 200, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }).start(); }, []);
  useEffect(() => {
    if (!charging || reduceMotion) { run.stopAnimation(); run.setValue(0); return; }
    const loop = Animated.loop(Animated.timing(run, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }));
    loop.start(); return () => loop.stop();
  }, [charging, reduceMotion]);
  const lit = Math.round((soc / 100) * BARS), low = soc <= 10, pitch = w / BARS, bw = Math.max(2, pitch * 0.5), litW = lit * pitch;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s3 }} accessible accessibilityRole="progressbar" accessibilityLabel={charging ? 'Battery level, charging' : 'Battery level'} accessibilityValue={{ min: 0, max: 100, now: Math.round(soc) }}>
      <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ flex: 1, height: H, overflow: 'hidden' }}>
        {w > 0 && Array.from({ length: BARS }, (_, i) => {
          const on = i < lit;
          return (
            <Animated.View key={i} style={{ position: 'absolute', left: i * pitch + (pitch - bw) / 2, top: on ? 0 : H * 0.25, width: bw, height: on ? H : H * 0.5, borderRadius: bw,
              backgroundColor: on ? (low ? HOT : c.fg) : c.fg3,
              opacity: on ? fill.interpolate({ inputRange: [(i / BARS) * 0.8, (i / BARS) * 0.8 + 0.2], outputRange: [0.25, 1], extrapolate: 'clamp' }) : 0.45 }} />
          );
        })}
        {charging && !reduceMotion && w > 0 ? (
          <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: pitch * 5, height: H, backgroundColor: '#000', opacity: 0.55,
            transform: [{ translateX: run.interpolate({ inputRange: [0, 1], outputRange: [-pitch * 5, Math.max(pitch * 5, litW)] }) }] }} />
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', minWidth: 58, justifyContent: 'flex-end' }} importantForAccessibility="no-hide-descendants">
        <T v="value" style={{ fontSize: 26, lineHeight: 30 }}>{`${Math.round(soc)}`}</T><T v="unit" style={{ marginLeft: 2 }}>%</T>
      </View>
    </View>
  );
}

/** Readings of second rank: a line that opens them on request. */
export function Disclosure({ title, children, style }: { title: string; children: ReactNode; style?: object }) {
  const { c, reduceMotion } = usePrefs();
  const [open, setOpen] = useState(false);
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { reduceMotion ? a.setValue(open ? 1 : 0) : Animated.timing(a, { toValue: open ? 1 : 0, duration: 320, easing: OUT, useNativeDriver: NATIVE }).start(); }, [open]);
  return (
    <View style={style}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={title} onPress={() => { tick(); setOpen(o => !o); }}
        style={({ pressed }) => ({ minHeight: size.row, borderRadius: radius.group, paddingHorizontal: space.margin, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: pressed ? c.groupHi : c.group })}>
        <T>{title}</T>
        <Animated.View style={{ transform: [{ rotate: a.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] }) }] }}>
          <Svg width={20} height={20} viewBox="0 0 24 24"><Path d="M5 12h14M12 5v14" stroke={c.fg} strokeWidth={1.5} strokeLinecap="round" /></Svg>
        </Animated.View>
      </Pressable>
      {open ? (
        <Animated.View style={{ marginTop: space.s2, opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }] }}>{children}</Animated.View>
      ) : null}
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
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.s3, paddingHorizontal: space.margin, paddingVertical: space.s3, minHeight: size.row }} accessible accessibilityLabel={text}>
      <View style={{ width: size.dot + 8, height: 24, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={{ width: size.dot, height: size.dot, borderRadius: size.dot, backgroundColor: now ? c.fg : 'transparent', borderWidth: now ? 0 : 1.5, borderColor: c.fg3,
          opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] }) }} />
      </View>
      <T tone={now ? 'fg' : 'fg2'} style={{ flex: 1 }}>{text}</T>
    </View>
  );
}
