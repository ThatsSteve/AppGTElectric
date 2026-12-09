/* The car's controls, drawn: fine white lines after the owner's sketches (9 December 2026), given depth by light
   and by the metal of the car on show. The start button in its ring of marks, which light up in red one after the
   other when the car is switched on; the gear selector, a T-shaped lever in its slot (D N R); the drive mode
   selector (D N A), whose pointer is in the car's metal and which opens the drive modes. They show what the car
   reports. Then the battery strip, a panel that opens smoothly, and the notice. Movements are slow and even,
   without a bounce; everything that can runs on the native thread. */
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { DriveMode, Gear } from '../vehicle/types';
import { useSkin } from './actions';
import { COLD, HOT } from './gauges';
import { NATIVE, tick } from './haptics';
import { T } from './kit';
import { usePrefs } from './prefs';
import { radius, size, space } from './theme';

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

/** The start button: a button lit from above inside its ring. Switching on, the marks light up in red one after
   the other, then the ring and the flame turn red and the button glows, breathing slowly; switching off, all goes
   out together. */
export function StartDial({ on, size: S, onPress }: { on: boolean; size: number; onPress?: () => void }) {
  const { c, reduceMotion } = usePrefs();
  const p = useRef(new Animated.Value(on ? 1 : 0)).current;
  const breath = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduceMotion) { p.setValue(on ? 1 : 0); return; }
    Animated.timing(p, { toValue: on ? 1 : 0, duration: on ? 1400 : 600, easing: on ? Easing.out(Easing.quad) : ARRIVE, useNativeDriver: NATIVE }).start();
  }, [on]);
  useEffect(() => {
    if (!on || reduceMotion) { breath.stopAnimation(); breath.setValue(1); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(breath, { toValue: 0.55, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      Animated.timing(breath, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE })
    ]));
    loop.start(); return () => loop.stop();
  }, [on, reduceMotion]);
  const red = p.interpolate({ inputRange: [0.55, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  const R = S / 2, ring = S * 0.37, btn = S * 0.25, fl = S * 0.3;
  const flame = (color: string) => <Svg width={fl} height={fl} viewBox="5 2 14 16" style={{ position: 'absolute', left: R - fl / 2, top: R - fl / 2 }}><Path d={FLAME} stroke={color} strokeWidth={1.1} fill="none" strokeLinejoin="round" /></Svg>;
  return (
    <Pressable disabled={!onPress} onPress={() => { tick(); onPress?.(); }} style={{ alignItems: 'center', width: S + space.s3 }} accessible accessibilityRole={onPress ? 'button' : 'image'} accessibilityLabel={`Start button. ${on ? 'Car ready' : 'Car off'}`}>
      <View style={{ width: S, height: S }}>
        <Marks S={S} />
        <Marks S={S} lit={p} color={HOT} />
        <Svg width={S} height={S} style={{ position: 'absolute', top: 0, left: 0 }}>
          <Defs>
            <RadialGradient id="sdRing" cx="50%" cy="30%" r="75%"><Stop offset="0" stopColor="#fff" stopOpacity={0.16} /><Stop offset="1" stopColor="#000" stopOpacity={0.5} /></RadialGradient>
            <RadialGradient id="sdBtn" cx="50%" cy="25%" r="80%"><Stop offset="0" stopColor="#fff" stopOpacity={0.22} /><Stop offset="1" stopColor="#000" stopOpacity={0.65} /></RadialGradient>
            <RadialGradient id="sdGlow" cx="50%" cy="50%" r="50%"><Stop offset="0.35" stopColor={HOT} stopOpacity={0.55} /><Stop offset="1" stopColor={HOT} stopOpacity={0} /></RadialGradient>
          </Defs>
          <Circle cx={R} cy={R} r={ring} fill="url(#sdRing)" stroke={c.fg} strokeOpacity={0.75} strokeWidth={1.5} />
          <Circle cx={R} cy={R} r={btn} fill="url(#sdBtn)" stroke={c.fg} strokeOpacity={0.55} strokeWidth={1} />
        </Svg>
        {flame(c.fg2)}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: S, height: S, opacity: red }}>
          <Animated.View style={{ position: 'absolute', top: 0, left: 0, width: S, height: S, opacity: breath }}>
            <Svg width={S} height={S}><Circle cx={R} cy={R} r={ring} fill="url(#sdGlow)" /></Svg>
          </Animated.View>
          <Svg width={S} height={S} style={{ position: 'absolute', top: 0, left: 0 }}>
            <Circle cx={R} cy={R} r={ring} fill="none" stroke={HOT} strokeWidth={2} />
            <Circle cx={R} cy={R} r={btn} fill="none" stroke={HOT} strokeWidth={1.2} />
          </Svg>
          {flame('#ffffff')}
        </Animated.View>
      </View>
      <Caption value={on ? 'Car ready' : 'Car off'} />
    </Pressable>
  );
}

const GEARS: Gear[] = ['D', 'N', 'R'];
export const GEAR_NAME: Record<Gear, string> = { R: 'Reverse', N: 'Neutral', D: 'Drive' };

/** The gear selector: a T-shaped lever in the car's metal, in a recessed slot, at D, N or R. */
export function GearSlot({ gear, size: S, onPress }: { gear: Gear; size: number; onPress?: () => void }) {
  const { c, reduceMotion } = usePrefs();
  const trim = useSkin().trim;
  const at = (g: Gear) => S * (0.2 + GEARS.indexOf(g) * 0.3);
  const y = useRef(new Animated.Value(at(gear))).current;
  useEffect(() => { reduceMotion ? y.setValue(at(gear)) : Animated.timing(y, { toValue: at(gear), duration: 520, easing: MOVE, useNativeDriver: NATIVE }).start(); }, [gear, S]);
  const slotW = S * 0.2, slotX = S * 0.6, bar = S * 0.1, knob = S * 0.2, x0 = S * 0.36, cx = slotX + slotW / 2;
  return (
    <Pressable disabled={!onPress} onPress={() => { tick(); onPress?.(); }} style={{ alignItems: 'center', width: S + space.s3 }} accessible accessibilityRole={onPress ? 'button' : 'image'} accessibilityLabel={`Gear, ${GEAR_NAME[gear]}`}>
      <View style={{ width: S, height: S }}>
        <Svg width={S} height={S} style={{ position: 'absolute', top: 0, left: 0 }}>
          <Defs><LinearGradient id="gsSlot" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#000" stopOpacity={0.75} /><Stop offset="1" stopColor="#fff" stopOpacity={0.1} /></LinearGradient></Defs>
          <Rect x={slotX} y={S * 0.03} width={slotW} height={S * 0.94} rx={slotW / 2} fill="url(#gsSlot)" stroke={c.fg} strokeOpacity={0.7} strokeWidth={1.5} />
          {GEARS.map(g => <Path key={g} d={`M${slotX - S * 0.05} ${at(g)}h${S * 0.03}`} stroke={c.fg} strokeOpacity={0.5} strokeWidth={1.5} strokeLinecap="round" />)}
        </Svg>
        {GEARS.map(g => (
          <View key={g} style={{ position: 'absolute', left: S * 0.08, top: at(g) - S * 0.12, width: S * 0.24, height: S * 0.24, alignItems: 'center', justifyContent: 'center' }}>
            <T v="value" tone={g === gear ? 'fg' : 'fg3'} style={{ fontSize: S * 0.19, lineHeight: S * 0.24 }}>{g}</T>
          </View>
        ))}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: S, height: 0, transform: [{ translateY: y }] }}>
          <Svg width={S} height={knob * 2} style={{ position: 'absolute', left: 0, top: -knob }}>
            <Defs><LinearGradient id="gsMetal" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#fff" stopOpacity={0.5} /><Stop offset="0.45" stopColor="#fff" stopOpacity={0} /><Stop offset="1" stopColor="#000" stopOpacity={0.45} /></LinearGradient></Defs>
            <Rect x={x0} y={knob - bar / 2} width={cx - x0} height={bar} rx={bar / 2} fill={trim} />
            <Rect x={x0} y={knob - bar / 2} width={cx - x0} height={bar} rx={bar / 2} fill="url(#gsMetal)" />
            <Rect x={cx - knob * 0.45} y={knob * 0.25} width={knob * 0.9} height={knob * 1.5} rx={knob * 0.45} fill={trim} />
            <Rect x={cx - knob * 0.45} y={knob * 0.25} width={knob * 0.9} height={knob * 1.5} rx={knob * 0.45} fill="url(#gsMetal)" />
          </Svg>
        </Animated.View>
      </View>
      <Caption value={GEAR_NAME[gear]} />
    </Pressable>
  );
}

const MODE_AT: Record<DriveMode, number> = { dynamic: -42, normal: 0, efficiency: 42 };
const MODE_LETTER: [DriveMode, string][] = [['dynamic', 'D'], ['normal', 'N'], ['efficiency', 'A']];

/** The drive mode selector: a dial lit from above in its marks, the pointer in the car's metal turned to D, N or
   A, the letter of the mode in use lit red in Dynamic and blue in Advanced Efficiency. Touched, it opens the drive
   modes; in the demonstration it turns to the next mode, as Start and the gear lever change too, so the motion can
   be seen. */
export function ModeDial({ mode, name, size: S, onPress, demo }: { mode: DriveMode; name: string; size: number; onPress: () => void; demo?: boolean }) {
  const { c, reduceMotion } = usePrefs();
  const trim = useSkin().trim;
  const a = useRef(new Animated.Value(MODE_AT[mode])).current;
  const press = useRef(new Animated.Value(1)).current;
  useEffect(() => { reduceMotion ? a.setValue(MODE_AT[mode]) : Animated.timing(a, { toValue: MODE_AT[mode], duration: 620, easing: MOVE, useNativeDriver: NATIVE }).start(); }, [mode]);
  const to = (v: number) => (reduceMotion ? null : Animated.timing(press, { toValue: v, duration: v === 1 ? 320 : 120, easing: ARRIVE, useNativeDriver: NATIVE }).start());
  const R = S / 2, ring = S * 0.33, rl = S * 0.44, p = S * 0.5;
  return (
    <Animated.View style={{ transform: [{ scale: press }] }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Drive mode, ${name}`} accessibilityHint={demo ? 'Turns to the next drive mode' : 'Opens the drive modes'}
        onPress={() => { tick(); onPress(); }} onPressIn={() => to(0.96)} onPressOut={() => to(1)} style={{ alignItems: 'center', width: S + space.s3 }}>
        <View style={{ width: S, height: S }}>
          <Marks S={S} skip={d => Math.abs(d) < 64} len={0.06} />
          {MODE_LETTER.map(([m, l]) => {
            const r = (MODE_AT[m] * Math.PI) / 180, w = S * 0.22;
            return (
              <View key={m} style={{ position: 'absolute', left: R + Math.sin(r) * rl - w / 2, top: R - Math.cos(r) * rl - w / 2, width: w, height: w, alignItems: 'center', justifyContent: 'center' }}>
                <T v="value" tone={m === mode ? 'fg' : 'fg3'} style={[{ fontSize: S * 0.15, lineHeight: S * 0.2 }, m === mode && m !== 'normal' ? { color: m === 'dynamic' ? HOT : COLD } : null]}>{l}</T>
              </View>
            );
          })}
          <Svg width={S} height={S} style={{ position: 'absolute', top: 0, left: 0 }}>
            <Defs><RadialGradient id="mdFace" cx="50%" cy="28%" r="78%"><Stop offset="0" stopColor="#fff" stopOpacity={0.18} /><Stop offset="1" stopColor="#000" stopOpacity={0.55} /></RadialGradient></Defs>
            <Circle cx={R} cy={R} r={ring} fill="url(#mdFace)" stroke={c.fg} strokeOpacity={0.75} strokeWidth={1.5} />
          </Svg>
          <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: S, height: S, alignItems: 'center', justifyContent: 'center',
            transform: [{ rotate: a.interpolate({ inputRange: [-90, 90], outputRange: ['-90deg', '90deg'] }) }] }}>
            <Svg width={p} height={p} viewBox="0 0 24 24">
              <Defs><LinearGradient id="mdMetal" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#fff" stopOpacity={0.45} /><Stop offset="0.5" stopColor="#fff" stopOpacity={0} /><Stop offset="1" stopColor="#000" stopOpacity={0.4} /></LinearGradient></Defs>
              <Path d="M12 2 17.4 14.6a5.9 5.9 0 1 1-10.8 0z" fill={trim} />
              <Path d="M12 2 17.4 14.6a5.9 5.9 0 1 1-10.8 0z" fill="url(#mdMetal)" />
              <Path d="M12 5v8.5" stroke="#000" strokeOpacity={0.5} strokeWidth={1} strokeLinecap="round" />
            </Svg>
          </Animated.View>
        </View>
        <Caption value={name} opens={!demo} />
      </Pressable>
    </Animated.View>
  );
}

/** The battery as a sign, alive: three cells inside the case, lit by the charge (a third each); under a tenth of
   charge the one left is red. While the car charges, the next cell to fill breathes. */
function BatteryIcon({ soc, charging }: { soc: number; charging: boolean }) {
  const { c, reduceMotion } = usePrefs();
  const lit = soc <= 0 ? 0 : Math.min(3, Math.ceil(soc / 33.34)), low = soc <= 10;
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!charging || reduceMotion || lit >= 3) { pulse.stopAnimation(); pulse.setValue(1); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 0.15, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE })
    ]));
    loop.start(); return () => loop.stop();
  }, [charging, reduceMotion, lit]);
  const W = 30, H = 15, cw = 6.4, gap = 1.6;
  return (
    <View style={{ width: W + 3, height: H }}>
      <Svg width={W + 3} height={H} style={{ position: 'absolute', top: 0, left: 0 }}>
        <Rect x={0.75} y={0.75} width={W - 1.5} height={H - 1.5} rx={3.5} stroke={c.fg} strokeWidth={1.3} fill="none" />
        <Path d={`M${W + 1.4} 5v5`} stroke={c.fg} strokeWidth={1.8} strokeLinecap="round" />
      </Svg>
      {[0, 1, 2].map(i => {
        const on = i < lit, next = charging && i === lit;
        return (
          <Animated.View key={i} style={{ position: 'absolute', top: 3.2, left: 3.4 + i * (cw + gap + 1.3), width: cw + 1.3, height: H - 6.4, borderRadius: 1.5,
            backgroundColor: on ? (low ? HOT : c.fg) : next ? c.fg : 'transparent', opacity: next ? pulse.interpolate({ inputRange: [0, 1], outputRange: [0, 0.6] }) : 1 }} />
        );
      })}
    </View>
  );
}

const BARS = 40;
/** The charge of the battery: a strip of fine bars lit up to the charge, the figure beside it. It stands in the
   same place in Drive and in Charging, above the tab bar (Screen, dock). The bars fill one after the other on
   arrival; while the car charges a light runs along them. Under a tenth of charge the lit bars are red. */
export function BatteryBar({ soc, charging, height: H = 18 }: { soc: number; charging: boolean; height?: number }) {
  const { c, reduceMotion } = usePrefs();
  const [w, setW] = useState(0);
  const fill = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const run = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (reduceMotion) { fill.stopAnimation(); fill.setValue(1); } else Animated.timing(fill, { toValue: 1, duration: 1400, delay: 250, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }).start(); }, [reduceMotion]);
  useEffect(() => {
    if (!charging || reduceMotion) { run.stopAnimation(); run.setValue(0); return; }
    const loop = Animated.loop(Animated.timing(run, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }));
    loop.start(); return () => loop.stop();
  }, [charging, reduceMotion]);
  const lit = Math.round((soc / 100) * BARS), low = soc <= 10, pitch = w / BARS, bw = Math.max(2, pitch * 0.42), litW = lit * pitch;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s3 }} accessible accessibilityRole="progressbar" accessibilityLabel={charging ? 'Battery level, charging' : 'Battery level'} accessibilityValue={{ min: 0, max: 100, now: Math.round(soc) }}>
      <BatteryIcon soc={soc} charging={charging} />
      <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ flex: 1, height: H, overflow: 'hidden' }}>
        {w > 0 && Array.from({ length: BARS }, (_, i) => {
          const on = i < lit, tenth = i % 10 === 0;
          return (
            <Animated.View key={i} style={{ position: 'absolute', left: i * pitch + (pitch - bw) / 2, top: on ? 0 : H * 0.3, width: bw, height: on ? H : H * 0.4, borderRadius: bw,
              backgroundColor: on ? (low ? HOT : c.fg) : c.fg3,
              opacity: on ? fill.interpolate({ inputRange: [(i / BARS) * 0.8, (i / BARS) * 0.8 + 0.2], outputRange: [0.2, tenth ? 1 : 0.86], extrapolate: 'clamp' }) : 0.5 }} />
          );
        })}
        {charging && !reduceMotion && w > 0 ? (
          <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: pitch * 6, height: H, backgroundColor: c.group, opacity: 0.6,
            transform: [{ translateX: run.interpolate({ inputRange: [0, 1], outputRange: [-pitch * 6, Math.max(pitch * 6, litW)] }) }] }} />
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', minWidth: 56, justifyContent: 'flex-end' }} importantForAccessibility="no-hide-descendants">
        <T v="value" style={{ fontSize: 24, lineHeight: 28 }}>{`${Math.round(soc)}`}</T><T v="unit" style={{ marginLeft: 2 }}>%</T>
      </View>
    </View>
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
