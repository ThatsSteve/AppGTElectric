/* The car's controls drawn in fine white lines, after the owner's sketches of 9 December 2026: the start button
   in its ring of marks, the gear selector in its slot (D N R) and the drive mode selector (D N A). They show what
   the car reports; the moving part of each selector is in the metal of the car on show. Then the battery bar, the
   panel that opens on request and the notice. Everything that moves runs on the native thread. */
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { DriveMode, Gear } from '../vehicle/types';
import { useSkin } from './actions';
import { HOT } from './gauges';
import { NATIVE, tick } from './haptics';
import { Level, T } from './kit';
import { usePrefs } from './prefs';
import { radius, size, space } from './theme';

const OUT = Easing.bezier(0.16, 1, 0.3, 1);

/** A ring of short marks around a control. `lit` (0 to 1) lights them one after the other, clockwise from the top. */
function Marks({ S, n = 24, skip, lit }: { S: number; n?: number; skip?: (deg: number) => boolean; lit?: Animated.Value }) {
  const { c } = usePrefs();
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = (i * 360) / n, from = (i / n) * 0.7;
        if (skip?.(a > 180 ? a - 360 : a)) return null;
        return (
          <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: S, height: S, transform: [{ rotate: `${a}deg` }],
            opacity: lit ? lit.interpolate({ inputRange: [from, from + 0.3], outputRange: [0.35, 1], extrapolate: 'clamp' }) : 0.6 }}>
            <View style={{ position: 'absolute', left: S / 2 - 1, top: 0, width: 2, height: S * 0.085, borderRadius: 1, backgroundColor: c.fg }} />
          </Animated.View>
        );
      })}
    </>
  );
}

function Caption({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ alignItems: 'center', marginTop: space.s2 }}>
      <T v="caption">{label}</T>
      <T v="sub" tone="fg" lines={1}>{value}</T>
    </View>
  );
}

const FLAME = 'M12 3c1 3.2 4.6 5 4.6 9.3A4.6 4.6 0 0 1 12 17a4.6 4.6 0 0 1-4.6-4.7c0-1.8.9-3 1.8-4 .3 1.4 1 2.2 1.7 2.4C10.6 8.3 11 5.3 12 3z';

/** The start button. Switching on, the marks light up one after the other and the ring and the flame turn red;
   switching off, they go out together. */
export function StartDial({ on, size: S }: { on: boolean; size: number }) {
  const { c, reduceMotion } = usePrefs();
  const p = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) { p.setValue(on ? 1 : 0); return; }
    Animated.timing(p, { toValue: on ? 1 : 0, duration: on ? 1100 : 450, easing: on ? Easing.out(Easing.quad) : OUT, useNativeDriver: NATIVE }).start();
  }, [on]);
  const ring = S * 0.76, inner = S * 0.5, red = p.interpolate({ inputRange: [0.6, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  const disc = (d: number, w: number, color: string, opacity?: any) => (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: (S - d) / 2, top: (S - d) / 2, width: d, height: d, borderRadius: d, borderWidth: w, borderColor: color, opacity }} />
  );
  const flame = (color: string, opacity?: any) => (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: (S - inner * 0.62) / 2, top: (S - inner * 0.62) / 2, opacity }}>
      <Svg width={inner * 0.62} height={inner * 0.62} viewBox="5 2 14 16"><Path d={FLAME} stroke={color} strokeWidth={1.1} fill="none" strokeLinejoin="round" /></Svg>
    </Animated.View>
  );
  return (
    <View style={{ alignItems: 'center', width: S + space.s4 }} accessible accessibilityRole="image" accessibilityLabel={`Start button. ${on ? 'Car ready' : 'Car off'}`}>
      <View style={{ width: S, height: S }}>
        <Marks S={S} lit={p} />
        {disc(ring, 1.5, c.fg, 0.7)}{disc(ring, 2, HOT, red)}
        {disc(inner, 1, c.fg, 0.7)}
        {flame(c.fg2)}{flame(HOT, red)}
      </View>
      <Caption label="Start" value={on ? 'Car ready' : 'Car off'} />
    </View>
  );
}

const GEARS: Gear[] = ['D', 'N', 'R'];
export const GEAR_NAME: Record<Gear, string> = { R: 'Reverse', N: 'Neutral', D: 'Drive' };

/** The gear selector: a slot with its lever at D, N or R. */
export function GearSlot({ gear, size: S }: { gear: Gear; size: number }) {
  const { c, reduceMotion } = usePrefs();
  const trim = useSkin().trim;
  const at = (g: Gear) => S * (0.2 + GEARS.indexOf(g) * 0.3);
  const y = useRef(new Animated.Value(at(gear))).current;
  useEffect(() => { reduceMotion ? y.setValue(at(gear)) : Animated.spring(y, { toValue: at(gear), useNativeDriver: NATIVE, damping: 15, stiffness: 190 }).start(); }, [gear, S]);
  const slotW = S * 0.2, slotX = S * 0.62, lever = S * 0.1;
  return (
    <View style={{ alignItems: 'center', width: S + space.s4 }} accessible accessibilityRole="image" accessibilityLabel={`Gear, ${GEAR_NAME[gear]}`}>
      <View style={{ width: S, height: S }}>
        <View style={{ position: 'absolute', left: slotX, top: S * 0.04, width: slotW, height: S * 0.92, borderRadius: slotW, borderWidth: 1.5, borderColor: c.fg, opacity: 0.7, backgroundColor: c.fill2 }} />
        {GEARS.map(g => (
          <View key={g} style={{ position: 'absolute', left: S * 0.12, top: at(g) - S * 0.11, width: S * 0.22, height: S * 0.22, alignItems: 'center', justifyContent: 'center' }}>
            <T v="value" tone={g === gear ? 'fg' : 'fg3'} style={{ fontSize: S * 0.17, lineHeight: S * 0.22 }}>{g}</T>
          </View>
        ))}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: S * 0.38, top: -lever / 2, width: slotX + slotW / 2 - S * 0.38 + lever / 2, height: lever, borderRadius: lever, backgroundColor: trim, transform: [{ translateY: y }] }} />
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: slotX + slotW / 2 - lever * 0.8, top: -lever * 0.8, width: lever * 1.6, height: lever * 1.6, borderRadius: lever, backgroundColor: trim, transform: [{ translateY: y }] }} />
      </View>
      <Caption label="Gear" value={GEAR_NAME[gear]} />
    </View>
  );
}

const MODE_AT: Record<DriveMode, number> = { dynamic: -42, normal: 0, efficiency: 42 };
const MODE_LETTER: [DriveMode, string][] = [['dynamic', 'D'], ['normal', 'N'], ['efficiency', 'A']];

/** The drive mode selector: a white ring in its marks, the pointer in the metal of the car turned to D, N or A.
   Touched, it opens the settings of the modes. */
export function ModeDial({ mode, name, size: S, onPress }: { mode: DriveMode; name: string; size: number; onPress: () => void }) {
  const { c, reduceMotion } = usePrefs();
  const trim = useSkin().trim;
  const a = useRef(new Animated.Value(MODE_AT[mode])).current;
  const press = useRef(new Animated.Value(1)).current;
  useEffect(() => { reduceMotion ? a.setValue(MODE_AT[mode]) : Animated.spring(a, { toValue: MODE_AT[mode], useNativeDriver: NATIVE, damping: 13, stiffness: 170 }).start(); }, [mode]);
  const to = (v: number) => (reduceMotion ? null : Animated.spring(press, { toValue: v, useNativeDriver: NATIVE, speed: 40, bounciness: v === 1 ? 8 : 0 }).start());
  const ring = S * 0.7, rl = S * 0.455;
  return (
    <Animated.View style={{ transform: [{ scale: press }] }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Drive mode, ${name}`} accessibilityHint="Opens the settings of the drive modes"
        onPress={() => { tick(); onPress(); }} onPressIn={() => to(0.95)} onPressOut={() => to(1)} style={{ alignItems: 'center', width: S + space.s4 }}>
        <View style={{ width: S, height: S }}>
          <Marks S={S} skip={d => Math.abs(d) < 62} />
          {MODE_LETTER.map(([m, l]) => {
            const r = (MODE_AT[m] * Math.PI) / 180, w = S * 0.2;
            return (
              <View key={m} style={{ position: 'absolute', left: S / 2 + Math.sin(r) * rl - w / 2, top: S / 2 - Math.cos(r) * rl - w / 2, width: w, height: w, alignItems: 'center', justifyContent: 'center' }}>
                <T v="caption" tone={m === mode ? 'fg' : 'fg3'} style={{ fontSize: S * 0.13, lineHeight: S * 0.18 }}>{l}</T>
              </View>
            );
          })}
          <View style={{ position: 'absolute', left: (S - ring) / 2, top: (S - ring) / 2, width: ring, height: ring, borderRadius: ring, borderWidth: 1.5, borderColor: c.fg, opacity: 0.7 }} />
          <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: S, height: S, alignItems: 'center', justifyContent: 'center',
            transform: [{ rotate: a.interpolate({ inputRange: [-90, 90], outputRange: ['-90deg', '90deg'] }) }] }}>
            <Svg width={ring * 0.62} height={ring * 0.62} viewBox="0 0 24 24">
              <Path d="M12 2.5 17.6 15a5.9 5.9 0 1 1-11.2 0z" fill={trim} />
              <Path d="M12 5.5v8" stroke="#000" strokeOpacity={0.45} strokeWidth={1} strokeLinecap="round" />
            </Svg>
          </Animated.View>
        </View>
        <Caption label="Mode" value={name} />
      </Pressable>
    </Animated.View>
  );
}

/** The charge of the battery as a bar with its figure; a light runs along it while the car charges. */
export function BatteryBar({ soc, charging }: { soc: number; charging: boolean }) {
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: space.s2 }} importantForAccessibility="no-hide-descendants">
        <T v="sub">{charging ? 'Battery, charging' : 'Battery'}</T>
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}><T v="value">{`${Math.round(soc)}`}</T><T v="unit" style={{ marginLeft: 2 }}>%</T></View>
      </View>
      <Level soc={soc} charging={charging} fromZero scale={false} />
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
