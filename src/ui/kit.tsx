/* The building blocks of every screen. Every size, space, radius and colour comes from theme.ts. */
import { Children, Fragment, ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AccessibilityRole, Animated, Easing, Image, LayoutChangeEvent, Pressable, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useVehicle } from '../vehicle/VehicleProvider';
import { NATIVE, thud, tick } from './haptics';
import { usePrefs } from './prefs';
import { ON_METAL, useLook } from './dash';
import { CONTROL, skinOf } from './skin';
import { arrive, font, motion, radius, size, space, type } from './theme';
import { cssLoop, WEB } from './loop';

/* ---------- text: three voices with fixed roles ---------- */
type Voice = 'title' | 'lead' | 'name' | 'section' | 'body' | 'sub' | 'foot' | 'caption' | 'value' | 'button' | 'fig' | 'hero' | 'tab' | 'unit';
type Tone = 'fg' | 'fg2' | 'fg3' | 'onFg';
const VOICE: Record<Voice, { f: string; s: number | 'hero'; lh: number; caps?: boolean; max: number; tone: Tone }> = {
  title: { f: font.title, s: type.title, lh: 1.08, caps: true, max: 1.4, tone: 'fg' },
  lead: { f: font.italic, s: type.lead, lh: 1.3, max: 2, tone: 'fg2' },
  name: { f: font.italic, s: type.t1, lh: 1.1, max: 1.5, tone: 'fg' }, // the name of the car

  section: { f: font.text, s: type.t3, lh: 1.25, max: 2, tone: 'fg' },
  body: { f: font.text, s: type.body, lh: 1.4, max: 2, tone: 'fg' },
  sub: { f: font.text, s: type.sub, lh: 1.35, max: 2, tone: 'fg2' },
  foot: { f: font.small, s: type.foot, lh: 1.4, max: 2, tone: 'fg3' },
  caption: { f: font.small, s: type.caption, lh: 1.3, max: 1.6, tone: 'fg3' },
  value: { f: font.text, s: type.t3, lh: 1.2, max: 1.8, tone: 'fg' },
  button: { f: font.text, s: type.body, lh: 1.2, max: 1.8, tone: 'fg' },
  fig: { f: font.figure, s: type.fig, lh: 1, max: 1.3, tone: 'fg' },
  hero: { f: font.figure, s: 'hero', lh: 0.86, max: 1.15, tone: 'fg' },
  tab: { f: font.small, s: type.tab, lh: 1.2, max: 1.3, tone: 'fg2' },
  unit: { f: font.text, s: type.sub, lh: 1.2, max: 1.8, tone: 'fg2' }
};

export function T({ v = 'body', tone, style, children, lines, ...rest }:
  { v?: Voice; tone?: Tone; style?: StyleProp<TextStyle>; children: ReactNode; lines?: number; accessibilityRole?: AccessibilityRole; accessibilityLabel?: string; testID?: string }) {
  const { c, scale, heroSize } = usePrefs();
  const d = VOICE[v];
  const fs = (d.s === 'hero' ? heroSize : d.s) * (d.s === 'hero' ? 1 : scale);
  return (
    <Text
      allowFontScaling maxFontSizeMultiplier={d.max} numberOfLines={lines}
      style={[{
        fontFamily: d.f, fontSize: fs, lineHeight: Math.round(fs * d.lh), color: c[tone ?? d.tone],
        fontVariant: ['lining-nums', 'tabular-nums'], textTransform: d.caps ? 'uppercase' : 'none', letterSpacing: d.caps ? fs * 0.04 : 0
      }, style]}
      {...rest}>{children}</Text>
  );
}

/** A number that rolls a fraction of its height in the direction of the change. A reading that changes all the
   time (speed, current while driving) is simply written: rolling it twice a second would keep the screen in motion. */
export function Roll({ value, v = 'value', style, tone }: { value: string; v?: Voice; style?: StyleProp<TextStyle>; tone?: Tone }) {
  const { reduceMotion } = usePrefs();
  const a = useRef(new Animated.Value(0)).current;
  const prev = useRef(value);
  const lastAt = useRef(0);
  useEffect(() => {
    const o = parseFloat(prev.current), n = parseFloat(value), now = Date.now();
    prev.current = value;
    const steady = now - lastAt.current > 1500; lastAt.current = now;
    if (reduceMotion || !steady || isNaN(o) || isNaN(n) || o === n) return;
    a.setValue(n > o ? 1 : -1);
    Animated.timing(a, { toValue: 0, duration: motion.quick, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: NATIVE }).start();
  }, [value]);
  return (
    <Animated.View style={{ opacity: a.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.35, 1, 0.35] }), transform: [{ translateY: a.interpolate({ inputRange: [-1, 1], outputRange: [-5, 5] }) }] }}>
      <T v={v} style={style} tone={tone}>{value}</T>
    </Animated.View>
  );
}

/* ---------- grouped rows ---------- */
export function Group({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = usePrefs();
  const look = useLook();
  const items = Children.toArray(children).filter(Boolean);
  return (
    <View style={[{ backgroundColor: c.group, borderRadius: radius.group, overflow: 'hidden' }, look.plate(), style]}>
      {items.map((child, i) => (
        <Fragment key={i}>
          {i > 0 && <View style={{ height: StyleSheet.hairlineWidth * 2, backgroundColor: c.sep, marginLeft: space.margin }} />}
          {child}
        </Fragment>
      ))}
    </View>
  );
}

export function Section({ title, note, children, style }: { title?: string; note?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ marginTop: space.s8 }, style]}>
      {title ? <T v="section" accessibilityRole="header" style={{ marginBottom: space.s3, marginLeft: space.margin }}>{title}</T> : null}
      {children}
      {note ? <T v="foot" style={{ marginTop: space.s2, marginHorizontal: space.margin }}>{note}</T> : null}
    </View>
  );
}

function usePress(reduce: boolean) {
  const s = useRef(new Animated.Value(1)).current;
  const to = (v: number) => (reduce ? s.setValue(1) : Animated.timing(s, { toValue: v, duration: v < 1 ? motion.tap : motion.quick, easing: arrive, useNativeDriver: NATIVE }).start());
  return { s, onPressIn: () => to(0.97), onPressOut: () => to(1) };
}

export function Row({ label, detail, children, onPress, role, a11y, minH = size.row }:
  { label: string; detail?: string; children?: ReactNode; onPress?: () => void; role?: AccessibilityRole; a11y?: object; minH?: number }) {
  const { c } = usePrefs();
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={role ?? (onPress ? 'button' : undefined)} {...a11y}
      style={({ pressed }) => [st.row, { minHeight: minH, backgroundColor: pressed && onPress ? c.groupHi : 'transparent' }]}>
      <View style={{ flex: 1, minWidth: 120 }}>
        <T>{label}</T>
        {detail ? <T v="sub" style={{ marginTop: 2 }}>{detail}</T> : null}
      </View>
      {children}
    </Pressable>
  );
}

export function Chevron() {
  const { c } = usePrefs();
  return <Svg width={9} height={15} viewBox="0 0 8 14"><Path d="M1 1l6 6-6 6" stroke={c.fg3} strokeWidth={1.6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;
}

export function DataRow({ label, value, unit, extra }: { label: string; value: string; unit?: string; extra?: string }) {
  return (
    <View style={st.row} accessible accessibilityLabel={`${label}, ${value} ${unit ?? ''} ${extra ?? ''}`}>
      <T style={{ flex: 1, minWidth: 110 }}>{label}</T>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', justifyContent: 'flex-end', flexShrink: 1 }}>
        <Roll value={value} />
        {unit ? <T v="unit" style={{ marginLeft: 4 }}>{unit}</T> : null}
        {extra ? <T v="unit" style={{ marginLeft: 4 }}>{extra}</T> : null}
      </View>
    </View>
  );
}

/* ---------- buttons ---------- */
/** `din`: the key belongs to the instruments (Drive), so its name is set as they are, in DIN capitals. */
export function Button({ label, onPress, primary, disabled, style, slim, din }: { label: string; onPress: () => void; primary?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; slim?: boolean; din?: boolean }) {
  const { c, reduceMotion } = usePrefs();
  const look = useLook();
  const p = usePress(reduceMotion);
  return (
    <Animated.View style={[{ transform: [{ scale: p.s }], flexGrow: 1, flexBasis: 140 }, style]}>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} onPressIn={p.onPressIn} onPressOut={p.onPressOut}
        style={{ minHeight: slim ? size.hit : size.button, borderRadius: radius.capsule, paddingHorizontal: din ? space.s3 : space.s5, paddingVertical: slim ? space.s2 : space.s3, alignItems: 'center', justifyContent: 'center',
          backgroundColor: primary ? c.on : c.fill2, opacity: disabled ? 0.45 : 1, ...(primary ? look.metal() : look.plate()) }}>
        <T v="button" tone={primary ? 'onFg' : 'fg'} lines={din ? 1 : undefined} style={[look.dash && primary ? { color: ON_METAL } : null, din ? { textAlign: 'center', fontFamily: font.dinBold, fontSize: 16, letterSpacing: 1, textTransform: 'uppercase' } : { textAlign: 'center' }]}>{label}</T>
      </Pressable>
    </Animated.View>
  );
}

/** A figure that changes like a counter (owner, 9 December 2026, round 15): every character has its own fixed place,
   so the figure keeps its size and never shifts; a character that changes rolls out and the new one rolls in, up
   when the value rises and down when it falls, while the others stay still. In DIN, as the instruments. */
const ODO_W: Record<string, number> = { '.': 0.28, ',': 0.28, '°': 0.4, ' ': 0.3, '%': 0.8 };
export function Odo({ value, size: fs, color, testID }: { value: string; size: number; color?: string; testID?: string }) {
  const { c, reduceMotion } = usePrefs();
  const last = useRef(value), dir = useRef<1 | -1>(1);
  if (last.current !== value) {
    const o = parseFloat(last.current), n = parseFloat(value);
    if (!isNaN(o) && !isNaN(n)) dir.current = n < o ? -1 : 1;
    last.current = value;
  }
  const h = Math.round(fs * 1.04), chars = value.split('');
  return (
    <View testID={testID} style={{ flexDirection: 'row', height: h }} importantForAccessibility="no-hide-descendants">
      {chars.map((ch, i) => (
        <OdoSlot key={`${chars.length}:${i}`} ch={ch} h={h} fs={fs} dir={dir.current} still={reduceMotion} color={color ?? c.fg}
          w={/[0-9]/.test(ch) ? fs * 0.5 : ODO_W[ch] !== undefined ? fs * ODO_W[ch] : undefined} />
      ))}
    </View>
  );
}
function OdoSlot({ ch, w, h, fs, dir, still, color }: { ch: string; w?: number; h: number; fs: number; dir: 1 | -1; still: boolean; color: string }) {
  const a = useRef(new Animated.Value(1)).current;
  const last = useRef(ch), old = useRef<string | null>(null), first = useRef(true);
  if (last.current !== ch) { old.current = last.current; last.current = ch; }
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    if (still) { a.setValue(1); return; }
    a.setValue(0);
    Animated.timing(a, { toValue: 1, duration: motion.quick, easing: arrive, useNativeDriver: NATIVE }).start();
  }, [ch, still]);
  const txt = { fontFamily: font.din, fontSize: fs, lineHeight: h, color, textAlign: 'center' as const };
  const travel = h * 0.6 * dir;
  return (
    <View style={{ width: w, height: h, overflow: 'hidden', alignItems: 'center' }}>
      {old.current !== null ? (
        <Animated.Text allowFontScaling={false} style={[txt, { position: 'absolute', left: 0, right: 0, opacity: a.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: 'clamp' }),
          transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, -travel] }) }] }]}>{old.current}</Animated.Text>
      ) : null}
      <Animated.Text allowFontScaling={false} style={[txt, { opacity: a.interpolate({ inputRange: [0, 0.6], outputRange: [0, 1], extrapolate: 'clamp' }),
        transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [travel, 0] }) }] }]}>{ch}</Animated.Text>
    </View>
  );
}

/** A value set one step at a time. A touch on minus or plus is one step; held down, the key keeps stepping, evenly,
   until it is released or the value reaches its end (owner, 9 December 2026, round 15). The figure is a counter in
   DIN; `big` is for the page where the value is the subject (drive modes). */
export function Stepper({ value, unit, onStep, canDown, canUp, label, under, title, big, disabled }:
  { value: string; unit?: string; onStep: (d: -1 | 1) => void; canDown: boolean; canUp: boolean; label: string; under?: string; title?: string; big?: boolean; disabled?: boolean; din?: boolean }) {
  const { c } = usePrefs();
  const look = useLook();
  const live = useRef({ onStep, canDown, canUp }); live.current = { onStep, canDown, canUp };
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = () => { if (timer.current) { clearInterval(timer.current); timer.current = null; } };
  useEffect(() => stop, []);
  const hold = (d: -1 | 1) => {
    stop();
    timer.current = setInterval(() => { const l = live.current; if (d < 0 ? l.canDown : l.canUp) { tick(); l.onStep(d); } else stop(); }, 110);
  };
  /* without a title the value and the line under it carry the control alone, so both are larger (round 19) */
  const K = big ? 60 : size.button, fs = big ? 52 : title ? 36 : type.fig;
  const key = (d: -1 | 1, ok: boolean) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${d < 0 ? 'Lower' : 'Raise'} ${label}`} accessibilityHint="Hold to keep changing" disabled={!ok || disabled}
      onPress={() => { tick(); onStep(d); }} onLongPress={() => hold(d)} delayLongPress={300} onPressOut={stop}
      style={({ pressed }) => [st.key, { width: K, height: K, backgroundColor: pressed ? c.fill : c.fill2, opacity: ok && !disabled ? 1 : 0.4 }, look.plate(2), look.dash && pressed ? { backgroundColor: c.fill } : null]}>
      <Svg width={22} height={22} viewBox="0 0 24 24"><Path d={d < 0 ? 'M5 12h14' : 'M5 12h14M12 5v14'} stroke={c.fg} strokeWidth={1.8} strokeLinecap="round" /></Svg>
    </Pressable>
  );
  return (
    <View style={[st.row, { paddingVertical: space.s3, flexWrap: 'nowrap' }]} accessible={false}>
      {key(-1, canDown)}
      <View style={{ flex: 1, alignItems: 'center', opacity: disabled ? 0.4 : 1 }} accessible accessibilityLabel={`${label}, ${value} ${unit ?? ''}${under ? `, ${under}` : ''}`}>
        {title ? <T v="body" style={{ marginBottom: 2 }}>{title}</T> : null}
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'baseline' }}>
          <Odo value={value} size={fs} />
          {unit ? <T v="unit" style={{ marginLeft: 4, fontFamily: font.din, fontSize: big ? 22 : 17 }}>{unit}</T> : null}
        </View>
        {under ? <T v="sub" style={title ? { fontFamily: font.din } : { fontFamily: font.din, fontSize: type.t3, lineHeight: Math.round(type.t3 * 1.3), marginTop: space.s1 }}>{under}</T> : null}
      </View>
      {key(1, canUp)}
    </View>
  );
}

/** One choice among a few. `big` is for a control of the car (the heater's level): taller keys, the chosen one in
   full white, so it is found and pressed without aim. */
export function Segmented<V extends string | number>({ value, options, onChange, label, big, din }:
  { value: V; options: readonly (readonly [V, string])[]; onChange: (v: V) => void; label: string; big?: boolean; /** a control of the instruments: its names in DIN */ din?: boolean }) {
  const { c, reduceMotion } = usePrefs();
  const look = useLook();
  const [w, setW] = useState(0);
  const i = Math.max(0, options.findIndex(o => o[0] === value));
  const x = useRef(new Animated.Value(i)).current;
  useEffect(() => { reduceMotion ? x.setValue(i) : Animated.timing(x, { toValue: i, duration: motion.quick, easing: arrive, useNativeDriver: NATIVE }).start(); }, [i]);
  const seg = (w - 6) / options.length;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}
      style={[{ flexDirection: 'row', backgroundColor: c.fill2, borderRadius: radius.capsule, padding: 3, minWidth: 200, flexGrow: 1 }, look.slot(), look.dash ? { padding: 1.5 } : null]}>
      {w > 0 && <Animated.View style={{ position: 'absolute', top: 3, bottom: 3, left: 3, width: seg, borderRadius: radius.capsule, backgroundColor: big ? c.on : c.fill, ...look.metal(), ...(look.dash ? { top: 1.5, bottom: 1.5, left: 1.5 } : null),
        transform: [{ translateX: x.interpolate({ inputRange: [0, Math.max(1, options.length - 1)], outputRange: [0, seg * Math.max(1, options.length - 1)] }) }] }} />}
      {options.map(([v, l]) => (
        <Pressable key={String(v)} accessibilityRole="radio" accessibilityState={{ checked: v === value }} onPress={() => { tick(); onChange(v); }}
          style={{ flex: 1, minHeight: big ? 52 : size.hit, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.s2 }}>
          <T v={big ? 'value' : 'sub'} tone={v === value ? (big ? 'onFg' : 'fg') : 'fg2'} lines={din ? 1 : undefined} style={[look.dash && v === value ? { color: ON_METAL } : null, din ? { textAlign: 'center', fontFamily: font.dinBold, fontSize: big ? 19 : 15, letterSpacing: 1, textTransform: 'uppercase' } : { textAlign: 'center' }]}>{l}</T>
        </Pressable>
      ))}
    </View>
  );
}

/* ---------- the switch: the toggle of the GT Electric's dashboard seen straight on ----------
   Knurled nut and bat lever, modelled in Blender from Totem's CAD parts in the metal of the car on show and
   rendered in 17 positions of the lever, 5 degrees apart. As on the car (REAR / OFF, AIR / OFF), the lever points
   up for On and down for Off; it snaps over centre, so the middle frames pass in a blink, and bounces once on its
   stop. The nut never moves. */
const TOGGLE_FRAMES = 17;
const toggleRange = (() => {
  const inR: number[] = [], out: number[] = [];
  for (let f = TOGGLE_FRAMES - 1; f >= 0; f--) { //   p = 0 is Off (last frame), p = 1 is On (frame 0)
    const p = (TOGGLE_FRAMES - 1 - f) / (TOGGLE_FRAMES - 1), h = 0.5 / (TOGGLE_FRAMES - 1);
    inR.push(f === TOGGLE_FRAMES - 1 ? -1 : p - h, f === 0 ? 2 : p + h - 0.0001); out.push(-f, -f);
  }
  return { inR, out };
})();

export function Toggle({ on, size: H = size.toggleH, sheet }: { on: boolean; size?: number; sheet?: any }) {
  const { reduceMotion } = usePrefs();
  const finish = skinOf(useVehicle().state.car.id).finish;
  const p = useRef(new Animated.Value(on ? 1 : 0)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reduceMotion) { p.setValue(on ? 1 : 0); return; }
    // only the lever moves: it resists, snaps over centre, hits its stop, bounces back by two frames (10 degrees)
    // and settles; the knurled nut stays still, as it is screwed to the dashboard
    const end = on ? 1 : 0, back = on ? 1 - 2 / (TOGGLE_FRAMES - 1) : 2 / (TOGGLE_FRAMES - 1);
    Animated.sequence([
      Animated.timing(p, { toValue: end, duration: 190, easing: Easing.bezier(0.7, 0, 0.9, 0.6), useNativeDriver: NATIVE }),
      Animated.timing(p, { toValue: back, duration: 70, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }),
      Animated.timing(p, { toValue: end, duration: 120, easing: Easing.in(Easing.quad), useNativeDriver: NATIVE })
    ]).start();
  }, [on]);
  return (
    <Animated.View style={{ width: H, height: H, overflow: 'hidden' }} pointerEvents="none">
      <Animated.View style={{ width: H * TOGGLE_FRAMES, height: H,
        transform: [{ translateX: p.interpolate({ inputRange: toggleRange.inR, outputRange: toggleRange.out.map(f => f * H) }) }] }}>
        <Image source={sheet ?? CONTROL.toggle[finish]} style={{ width: H * TOGGLE_FRAMES, height: H }} resizeMode="stretch" accessibilityIgnoresInvertColors />
      </Animated.View>
    </Animated.View>
  );
}

export function SwitchRow({ label, detail, on, onChange }: { label: string; detail?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <Row label={label} detail={detail} role="switch" minH={76} onPress={() => { thud(); onChange(!on); }}
      a11y={{ accessibilityState: { checked: on }, accessibilityLabel: label, accessibilityHint: detail }}>
      <T v="sub" style={{ marginLeft: space.s3, marginRight: space.s1, minWidth: 26, textAlign: 'right' }}>{on ? 'On' : 'Off'}</T>
      <Toggle on={on} />
    </Row>
  );
}

/* ---------- the level of the battery: read only, as the car reports it ---------- */
export function Level({ soc, charging, fromZero, scale = true }: { soc: number; charging: boolean; fromZero?: boolean; scale?: boolean }) {
  const { c, reduceMotion } = usePrefs();
  const look = useLook();
  const [w, setW] = useState(0);
  const fill = useRef(new Animated.Value(fromZero && !reduceMotion ? 0 : soc)).current;
  const sheen = useRef(new Animated.Value(0)).current;
  const opening = useRef(!!fromZero && !reduceMotion);
  useEffect(() => {
    if (reduceMotion) { fill.setValue(soc); return; }
    const d = opening.current; opening.current = false;
    Animated.timing(fill, { toValue: soc, duration: d ? motion.show : motion.move, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: NATIVE }).start();
  }, [soc]);
  useEffect(() => {
    if (WEB) return;
    if (!charging || reduceMotion) { sheen.stopAnimation(); sheen.setValue(0); return; }
    const loop = Animated.loop(Animated.timing(sheen, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }));
    loop.start(); return () => loop.stop();
  }, [charging, reduceMotion]);
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Battery level" accessibilityValue={{ min: 0, max: 100, now: Math.round(soc) }}>
      <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ height: 12, borderRadius: 6, backgroundColor: c.fill2, overflow: 'hidden' }}>
        {/* the fill is the whole bar slid in from the left, so it moves on the native thread */}
        <Animated.View style={{ height: 12, borderRadius: 6, backgroundColor: c.fg, overflow: 'hidden', width: w || '100%', opacity: w ? 1 : 0,
          transform: [{ translateX: fill.interpolate({ inputRange: [0, 100], outputRange: [-(w || 1), 0] }) }] }}>
          {charging && !reduceMotion ? (
            <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, width: 60, backgroundColor: c.bg, opacity: 0.28 },
              WEB ? cssLoop({ '0%': { transform: [{ translateX: -80 }, { skewX: '-20deg' }] }, '100%': { transform: [{ translateX: Math.max(80, w) }, { skewX: '-20deg' }] } }, 2400, 0, 'ease-in-out', 'transform')
                : { transform: [{ translateX: sheen.interpolate({ inputRange: [0, 1], outputRange: [-80, Math.max(80, w)] }) }, { skewX: '-20deg' }] }]} />
          ) : null}
        </Animated.View>
      </View>
      {scale ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.s2 }} importantForAccessibility="no-hide-descendants">
          <T v="caption">0</T><T v="caption">50</T><T v="caption">100%</T>
        </View>
      ) : null}
    </View>
  );
}

/** A share from 0 to 100 as a thin bar with its figure: power and regeneration of the mode, power of the A/C. */
export function Share({ label, pct, detail }: { label: string; pct: number; detail?: string }) {
  const { c, reduceMotion } = usePrefs();
  const a = useRef(new Animated.Value(reduceMotion ? pct : 0)).current;
  const [w, setW] = useState(0);
  useEffect(() => { reduceMotion ? a.setValue(pct) : Animated.timing(a, { toValue: pct, duration: motion.move, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: NATIVE }).start(); }, [pct]);
  return (
    <View style={[st.row, { flexDirection: 'column', flexWrap: 'nowrap', alignItems: 'stretch', gap: space.s2 }]} accessible accessibilityLabel={`${label}, ${Math.round(pct)} percent${detail ? `, ${detail}` : ''}`}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        <T style={{ flex: 1 }}>{label}</T>
        <Roll value={fix0(pct)} /><T v="unit" style={{ marginLeft: 2 }}>%</T>
      </View>
      <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ height: 6, borderRadius: 3, backgroundColor: c.fill2, overflow: 'hidden' }}>
        <Animated.View style={{ height: 6, borderRadius: 3, backgroundColor: c.fg, width: w || '100%',
          transform: [{ translateX: a.interpolate({ inputRange: [0, 100], outputRange: [-(w || 1), 0] }) }] }} />
      </View>
      {detail ? <T v="sub">{detail}</T> : null}
    </View>
  );
}
const fix0 = (v: number) => v.toFixed(0);

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.s2, paddingHorizontal: space.margin, paddingVertical: space.s3, minHeight: size.row },
  key: { width: size.button, height: size.button, borderRadius: radius.capsule, alignItems: 'center', justifyContent: 'center' }
});
