import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { Alert, Animated, Easing, Modal, Platform, Pressable, StyleProp, useWindowDimensions, View, ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { NATIVE, tick } from './haptics';
import { Button, Roll, T } from './kit';
import { usePrefs } from './prefs';
import { arrive, font, motion, radius, size, space, type } from './theme';
import { cssLoop, LAYER, useBreath, WEB } from './loop';

/** The one large figure of a screen, with its companion on the right: a figure with its label, or any element (aside). */
export function Figure({ value, unit, side, sideLabel, aside, countUp }: { value: string; unit: string; side?: string; sideLabel?: string; aside?: ReactNode; countUp?: boolean }) {
  const { reduceMotion } = usePrefs();
  const [shown, setShown] = useState(countUp && !reduceMotion ? '0' : value);
  const counting = useRef(countUp && !reduceMotion);
  useEffect(() => {
    if (!counting.current) return;
    const a = new Animated.Value(0), to = parseFloat(value);
    const id = a.addListener(({ value: v }) => setShown(String(Math.round(v))));
    Animated.timing(a, { toValue: to, duration: motion.show, easing: Easing.out(Easing.cubic), useNativeDriver: false })
      .start(() => { counting.current = false; a.removeListener(id); setShown(value); });
  }, []);
  useEffect(() => { if (!counting.current) setShown(value); }, [value]);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.s3, marginTop: space.s5 }}
      accessible={!aside} accessibilityLabel={side ? `${value} ${unit}, ${side} ${sideLabel}` : `${value} ${unit}`}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        <T v="hero" style={{ marginLeft: -2 }}>{shown}</T>
        <T v="unit" style={{ fontSize: type.t1, fontFamily: font.figure, marginLeft: 2 }}>{unit}</T>
      </View>
      {aside ? <View style={{ marginLeft: 'auto', paddingBottom: 6 }}>{aside}</View> : side ? (
        <View style={{ alignItems: 'flex-end', marginLeft: 'auto', paddingBottom: 6 }}>
          <Roll value={side} v="fig" />
          <T v="sub">{sideLabel}</T>
        </View>
      ) : null}
    </View>
  );
}

/** A tint of the stage for the drive mode (owner, 9 December 2026): a warm red light from below in Dynamic, a cool
   blue one in Advanced Efficiency, none in Normal. The two lights cross-fade, slowly. */
function Tint({ color, on }: { color: string; on: boolean }) {
  const { reduceMotion } = usePrefs();
  const a = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) { a.setValue(on ? 1 : 0); return; }
    Animated.timing(a, { toValue: on ? 1 : 0, duration: motion.show, easing: arrive, useNativeDriver: NATIVE }).start();
  }, [on, reduceMotion]);
  const id = `tint${color.slice(1)}`;
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: a }}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id={id} cx="50%" cy="100%" r="95%">
            <Stop offset="0" stopColor={color} stopOpacity={0.42} />
            <Stop offset="0.6" stopColor={color} stopOpacity={0.12} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/** The light behind the dashboard (owner, 9 December 2026, rounds 15 and 16). Nothing contains the instruments: the
   screen itself is the dashboard, and this is its light. It says four things, all of them data of the car:
   - the car is switched on: a red light rises from the foot of the screen as a fire taking, fills it for a moment
     and falls back (2 s, once);
   - the drive mode: the ember that stays is of the colour of the mode, red in Dynamic, white in Normal, blue in
     Advanced Efficiency, and each mode has its own life: sparks that rise fast and many in Dynamic, few and slow in
     Normal, slow and drifting in Advanced Efficiency; turning to another mode, a wave of its colour crosses the screen;
   - the current: the light rises with the amperes drawn (red) and with those recovered (blue), so the ground of
     the screen follows the right foot.
   Everything runs on the native thread; none of it with reduced motion, where only the still ember of the mode
   remains (app/METODO.md, A53 and A63). */
type Mode = 'dynamic' | 'normal' | 'efficiency';
const INK: Record<Mode, string> = { dynamic: '#e0283c', normal: '#ffffff', efficiency: '#4c7df0' };
const LIFE: Record<Mode, { n: number; ms: number; rise: number; peak: number; long: number; sway: number }> = {
  dynamic: { n: 14, ms: 1900, rise: 0.27, peak: 0.9, long: 2.4, sway: 0 },
  normal: { n: 6, ms: 5200, rise: 0.22, peak: 0.4, long: 1, sway: 0 },
  efficiency: { n: 9, ms: 6400, rise: 0.25, peak: 0.65, long: 1, sway: 14 }
};
/* where each spark starts and how it differs from the others: fixed, so the screen is the same at every visit.
   They live in the lower part of the screen, among the controls and the battery, and die before the dials: the
   highest rises 0.1 + 0.27 x 1.29 = 45% of the height, and the dials end above that on every format. */
const SPARK = Array.from({ length: 14 }, (_, i) => ({ x: ((i * 37 + 9) % 100) / 100, k: 0.7 + ((i * 53) % 60) / 100, s: 2 + (i % 3), late: ((i * 29) % 100) / 100, side: (i % 2 ? 1 : -1) }));

function Spark({ i, mode, h, w }: { i: number; mode: Mode; h: number; w: number }) {
  const t = useRef(new Animated.Value(0)).current;
  const L = LIFE[mode], p = SPARK[i], ms = L.ms * p.k;
  useEffect(() => {
    if (WEB) return;
    t.setValue(0);
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: NATIVE }));
    const wait = setTimeout(() => loop.start(), p.late * ms);
    return () => { clearTimeout(wait); loop.stop(); };
  }, [mode]);
  const box = { position: 'absolute' as const, left: Math.round(p.x * (w - 8)) + 4, bottom: h * 0.1, width: p.s, height: p.s * L.long, borderRadius: p.s, backgroundColor: INK[mode] };
  if (WEB) {
    /* the same path as below, as a CSS animation: the browser runs it, JavaScript does nothing (round 18) */
    const up = -h * L.rise * p.k, sw = L.sway * p.side;
    const at = (o: number, y: number, x: number) => ({ opacity: o, transform: [{ translateY: up * y }, { translateX: sw * x }] });
    return <View style={[box, cssLoop({ '0%': at(0, 0, 0), '12%': at(L.peak, 0.12, 0.24), '50%': at(L.peak * (1 - 0.5 * 0.38 / 0.48), 0.5, 1),
      '60%': at(L.peak * 0.5, 0.6, 0.8), '100%': at(0, 1, 0) }, ms, p.late * ms)]} />;
  }
  return (
    <Animated.View style={{ ...box,
      opacity: t.interpolate({ inputRange: [0, 0.12, 0.6, 1], outputRange: [0, L.peak, L.peak * 0.5, 0] }),
      transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -h * L.rise * p.k] }) },
        { translateX: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, L.sway * p.side, 0] }) }] }} />
  );
}

export function DriveLight({ on, mode, level = 0 }: { on: boolean; mode: Mode; /** current as a share of the scale: 0 to 1 drawn, 0 to -1 recovered */ level?: number }) {
  const { reduceMotion, scheme } = usePrefs();
  const { width, height } = useWindowDimensions();
  const ember = useRef(new Animated.Value(on ? 1 : 0)).current;
  const flare = useRef(new Animated.Value(0)).current;
  const draw = useRef(new Animated.Value(0)).current, back = useRef(new Animated.Value(0)).current;
  const [flareInk, setFlareInk] = useState(INK.dynamic);
  const was = useRef({ on, mode });
  const wave = (up: number, down: number) => Animated.sequence([
    Animated.timing(flare, { toValue: 1, duration: up, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }),
    Animated.timing(flare, { toValue: 0, duration: down, easing: Easing.inOut(Easing.cubic), useNativeDriver: NATIVE })
  ]);
  useEffect(() => {
    const rising = on && !was.current.on, turned = on && was.current.on && was.current.mode !== mode;
    was.current = { on, mode };
    if (reduceMotion) { ember.setValue(on ? 1 : 0); flare.setValue(0); return; }
    if (rising) {
      setFlareInk(INK.dynamic); flare.setValue(0);
      Animated.parallel([Animated.timing(ember, { toValue: 1, duration: motion.show, easing: arrive, useNativeDriver: NATIVE }), wave(motion.move, 1.5 * motion.show)]).start();
    } else if (turned) { setFlareInk(INK[mode]); flare.setValue(0); wave(motion.quick, motion.show).start(); }
    else Animated.timing(ember, { toValue: on ? 1 : 0, duration: motion.move, easing: arrive, useNativeDriver: NATIVE }).start();
  }, [on, mode, reduceMotion]);
  const breath = useBreath(on && !reduceMotion, 2 * (mode === 'dynamic' ? 1500 : mode === 'normal' ? 2600 : 3600), 0.55, motion.show);
  /* the light follows the current, reading by reading */
  const d = on ? Math.max(0, Math.min(1, level)) : 0, b = on ? Math.max(0, Math.min(1, -level)) : 0;
  useEffect(() => {
    if (WEB) return;
    if (reduceMotion) { draw.setValue(0); back.setValue(0); return; }
    Animated.parallel([
      Animated.timing(draw, { toValue: d, duration: 500, easing: Easing.linear, useNativeDriver: NATIVE }),
      Animated.timing(back, { toValue: b, duration: 500, easing: Easing.linear, useNativeDriver: NATIVE })
    ]).start();
  }, [level, on, reduceMotion]);
  const fill = { position: 'absolute' as const, top: 0, left: 0, right: 0, bottom: 0 };
  /* on the web the light reaches each reading by a CSS transition of the same 500 ms: the browser draws the frames
     in between, JavaScript writes one value per reading (round 18) */
  const follow = (x: number) => ({ opacity: x < 0.08 ? (x / 0.08) * 0.3 : 0.3 + ((x - 0.08) / 0.92) * 0.7, transform: [{ translateY: height * 0.3 * (1 - x) }],
    transitionProperty: 'opacity, transform', transitionDuration: reduceMotion ? '0ms' : '500ms', transitionTimingFunction: 'linear' } as object);
  const glow = (id: string, ink: string, cy: string, r: string, stops: [number, number][]) => (
    <Svg width="100%" height="100%">
      <Defs><RadialGradient id={id} cx="50%" cy={cy} r={r}>{stops.map(([o, a]) => <Stop key={o} offset={o} stopColor={ink} stopOpacity={a} />)}</RadialGradient></Defs>
      <Rect x={0} y={0} width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
  const light = scheme === 'light';
  const modes: Mode[] = light ? ['dynamic', 'efficiency'] : ['dynamic', 'normal', 'efficiency']; // a white light says nothing on a light ground
  return (
    <View pointerEvents="none" style={[fill, { overflow: 'hidden' }]}>
      {/* the ember of the car switched on, in the colour of the mode */}
      <Animated.View style={[fill, breath]}>{modes.map(m => <Ember key={m} show={on && mode === m} base={ember}>{glow(`dlE${m}`, INK[m], '100%', '72%', m === 'normal' ? [[0, 0.2], [0.5, 0.06], [1, 0]] : [[0, 0.46], [0.5, 0.15], [1, 0]])}</Ember>)}</Animated.View>
      {/* the current: the light rises with the amperes drawn, and with those recovered */}
      <Animated.View style={[fill, LAYER, WEB ? follow(d) : { opacity: draw.interpolate({ inputRange: [0, 0.08, 1], outputRange: [0, 0.3, 1] }), transform: [{ translateY: draw.interpolate({ inputRange: [0, 1], outputRange: [height * 0.3, 0] }) }] }]}>
        {glow('dlDraw', INK.dynamic, '104%', '95%', [[0, 0.5], [0.4, 0.2], [0.75, 0.06], [1, 0]])}
      </Animated.View>
      <Animated.View style={[fill, LAYER, WEB ? follow(b) : { opacity: back.interpolate({ inputRange: [0, 0.08, 1], outputRange: [0, 0.3, 1] }), transform: [{ translateY: back.interpolate({ inputRange: [0, 1], outputRange: [height * 0.3, 0] }) }] }]}>
        {glow('dlBack', INK.efficiency, '104%', '95%', [[0, 0.5], [0.4, 0.2], [0.75, 0.06], [1, 0]])}
      </Animated.View>
      {/* the life of the mode: sparks rising from the foot of the screen */}
      {on && !reduceMotion && !(light && mode === 'normal') ? SPARK.slice(0, LIFE[mode].n).map((_, i) => <Spark key={`${mode}${i}`} i={i} mode={mode} h={height} w={width} />) : null}
      {/* the fire taking, and the wave of a new mode: it rises from the foot of the screen, then falls back */}
      <Animated.View style={[fill, LAYER, { opacity: flare, transform: [{ translateY: flare.interpolate({ inputRange: [0, 1], outputRange: [height * 0.45, 0] }) }] }]}>
        {glow(`dlFlare${flareInk.slice(1)}`, flareInk, '104%', '105%', flareInk === INK.normal ? [[0, 0.3], [0.35, 0.14], [0.7, 0.05], [1, 0]] : [[0, 0.62], [0.35, 0.3], [0.7, 0.1], [1, 0]])}
      </Animated.View>
    </View>
  );
}
function Ember({ show, base, children }: { show: boolean; base: Animated.Value; children: ReactNode }) {
  const { reduceMotion } = usePrefs();
  const a = useRef(new Animated.Value(show ? 1 : 0)).current;
  useEffect(() => { reduceMotion ? a.setValue(show ? 1 : 0) : Animated.timing(a, { toValue: show ? 1 : 0, duration: motion.move, easing: arrive, useNativeDriver: NATIVE }).start(); }, [show, reduceMotion]);
  return <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: Animated.multiply(a, base), ...LAYER }}>{children}</Animated.View>;
}

/* ---------- confirmation: the system alert on iOS and Android, an equivalent dialog on the web ---------- */
type Ask = { title: string; text: string; ok: string; no: string; then: () => void };
const AskCtx = createContext<(a: Ask) => void>(() => {});
export const useAsk = () => useContext(AskCtx);

export function AskProvider({ children }: { children: ReactNode }) {
  const [a, setA] = useState<Ask | null>(null);
  const { c, reduceMotion } = usePrefs();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (a) { v.setValue(reduceMotion ? 1 : 0); Animated.timing(v, { toValue: 1, duration: motion.move, easing: arrive, useNativeDriver: NATIVE }).start(); } }, [a]);
  const ask = (x: Ask) => {
    if (Platform.OS !== 'web') { Alert.alert(x.title, x.text, [{ text: x.no, style: 'cancel' }, { text: x.ok, style: 'destructive', onPress: x.then }]); return; }
    setA(x);
  };
  return (
    <AskCtx.Provider value={ask}>
      {children}
      <Modal visible={!!a} transparent animationType="fade" onRequestClose={() => setA(null)}>
        <Pressable style={{ flex: 1, backgroundColor: c.scrim, alignItems: 'center', justifyContent: 'center', padding: space.s6 }} onPress={() => setA(null)} accessibilityLabel="Close">
          <Animated.View accessibilityRole="alert" style={{ width: '100%', maxWidth: 360, backgroundColor: c.group, borderRadius: 34, padding: space.s6, gap: space.s3,
            opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1.08, 1] }) }] }}>
            <T v="section">{a?.title ?? ''}</T>
            <T v="sub">{a?.text ?? ''}</T>
            <View style={{ gap: space.s2, marginTop: space.s3 }}>
              <Button primary label={a?.ok ?? ''} onPress={() => { const t = a?.then; setA(null); t?.(); }} style={{ flexBasis: 'auto' }} />
              <Button label={a?.no ?? ''} onPress={() => setA(null)} style={{ flexBasis: 'auto' }} />
            </View>
          </Animated.View>
        </Pressable>
      </Modal>
    </AskCtx.Provider>
  );
}

/** The head of a screen that opens over the others: its name in the middle, the close button top right. */
export function ModalHead({ title }: { title: string }) {
  const { c } = usePrefs();
  const insets = useSafeAreaInsets();
  const top = Math.max(insets.top, space.s3);
  return (
    <View style={{ paddingTop: top, height: top + size.topBar, justifyContent: 'center', alignItems: 'center' }}>
      <T v="body" accessibilityRole="header">{title}</T>
      <Pressable accessibilityRole="button" accessibilityLabel={`Close ${title}`} hitSlop={6} onPress={() => { tick(); router.canGoBack() ? router.back() : router.replace('/'); }}
        style={({ pressed }) => ({ position: 'absolute', right: space.s3, bottom: (size.topBar - size.hit) / 2, width: size.hit, height: size.hit, borderRadius: radius.capsule, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fill : c.fill2 })}>
        <Svg width={20} height={20} viewBox="0 0 24 24"><Path d="M6 6l12 12M18 6L6 18" stroke={c.fg} strokeWidth={1.4} strokeLinecap="round" /></Svg>
      </Pressable>
    </View>
  );
}

/** Content that rises into place when its screen opens, each block a moment after the one before. */
export function Enter({ index = 0, children, style }: { index?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { reduceMotion } = usePrefs();
  const a = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) { a.stopAnimation(); a.setValue(1); return; }
    Animated.timing(a, { toValue: 1, duration: motion.move, delay: Math.min(index, 4) * 40, easing: arrive, useNativeDriver: NATIVE }).start();
  }, [reduceMotion]);
  return <Animated.View style={[style, { opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}>{children}</Animated.View>;
}
