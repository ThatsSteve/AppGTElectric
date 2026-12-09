import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { Alert, Animated, Easing, Modal, Platform, Pressable, StyleProp, useWindowDimensions, View, ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { NATIVE, tick } from './haptics';
import { Button, Roll, T } from './kit';
import { usePrefs } from './prefs';
import { font, radius, size, space, type } from './theme';

/** The one large figure of a screen, with its companion on the right: a figure with its label, or any element (aside). */
export function Figure({ value, unit, side, sideLabel, aside, countUp }: { value: string; unit: string; side?: string; sideLabel?: string; aside?: ReactNode; countUp?: boolean }) {
  const { reduceMotion } = usePrefs();
  const [shown, setShown] = useState(countUp && !reduceMotion ? '0' : value);
  const counting = useRef(countUp && !reduceMotion);
  useEffect(() => {
    if (!counting.current) return;
    const a = new Animated.Value(0), to = parseFloat(value);
    const id = a.addListener(({ value: v }) => setShown(String(Math.round(v))));
    Animated.timing(a, { toValue: to, duration: 900, delay: 250, easing: Easing.out(Easing.cubic), useNativeDriver: false })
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
    Animated.timing(a, { toValue: on ? 1 : 0, duration: 900, easing: Easing.bezier(0.65, 0, 0.35, 1), useNativeDriver: NATIVE }).start();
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

/** The light behind the dashboard (owner, 9 December 2026, round 15). Nothing contains the instruments: the screen
   itself is the dashboard, and this is its light. Switching the car on, a red light rises from the foot of the
   screen as a fire taking, fills it for a moment and settles into an ember that breathes slowly for as long as
   the car is on; switching off, it dies down. The drive mode tints the same ground: red in Dynamic, blue in
   Advanced Efficiency. One movement, short (it is over in two seconds, before the car moves), none with reduced
   motion (app/METODO.md, A53). */
export function DriveLight({ on, mode }: { on: boolean; mode: 'dynamic' | 'normal' | 'efficiency' }) {
  const { reduceMotion } = usePrefs();
  const { height } = useWindowDimensions();
  const ember = useRef(new Animated.Value(on ? 1 : 0)).current;
  const flare = useRef(new Animated.Value(0)).current;
  const breath = useRef(new Animated.Value(1)).current;
  const was = useRef(on);
  useEffect(() => {
    const rising = on && !was.current; was.current = on;
    if (reduceMotion) { ember.setValue(on ? 1 : 0); flare.setValue(0); return; }
    if (rising) {
      flare.setValue(0);
      Animated.parallel([
        Animated.timing(ember, { toValue: 1, duration: 1100, easing: Easing.bezier(0.22, 1, 0.36, 1), useNativeDriver: NATIVE }),
        Animated.sequence([
          Animated.timing(flare, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }),
          Animated.timing(flare, { toValue: 0, duration: 1350, easing: Easing.inOut(Easing.cubic), useNativeDriver: NATIVE })
        ])
      ]).start();
    } else Animated.timing(ember, { toValue: on ? 1 : 0, duration: 650, easing: Easing.bezier(0.65, 0, 0.35, 1), useNativeDriver: NATIVE }).start();
  }, [on, reduceMotion]);
  useEffect(() => {
    if (!on || reduceMotion) { breath.stopAnimation(); breath.setValue(1); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(breath, { toValue: 0.55, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      Animated.timing(breath, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE })
    ]));
    const t = setTimeout(() => loop.start(), 2100);
    return () => { clearTimeout(t); loop.stop(); };
  }, [on, reduceMotion]);
  const fill = { position: 'absolute' as const, top: 0, left: 0, right: 0, bottom: 0 };
  const glow = (id: string, cy: string, r: string, stops: [number, number][]) => (
    <Svg width="100%" height="100%">
      <Defs><RadialGradient id={id} cx="50%" cy={cy} r={r}>{stops.map(([o, a]) => <Stop key={o} offset={o} stopColor="#e0283c" stopOpacity={a} />)}</RadialGradient></Defs>
      <Rect x={0} y={0} width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
  return (
    <View pointerEvents="none" style={fill}>
      <Tint color="#e0283c" on={mode === 'dynamic'} /><Tint color="#4c7df0" on={mode === 'efficiency'} />
      {/* the ember of the car switched on */}
      <Animated.View style={[fill, { opacity: Animated.multiply(ember, breath) }]}>{glow('dlEmber', '100%', '70%', [[0, 0.3], [0.5, 0.09], [1, 0]])}</Animated.View>
      {/* the fire taking: it rises from the foot of the screen, then falls back */}
      <Animated.View style={[fill, { opacity: flare, transform: [{ translateY: flare.interpolate({ inputRange: [0, 1], outputRange: [height * 0.45, 0] }) }] }]}>
        {glow('dlFlare', '104%', '105%', [[0, 0.62], [0.35, 0.3], [0.7, 0.1], [1, 0]])}
      </Animated.View>
    </View>
  );
}

/* ---------- confirmation: the system alert on iOS and Android, an equivalent dialog on the web ---------- */
type Ask = { title: string; text: string; ok: string; no: string; then: () => void };
const AskCtx = createContext<(a: Ask) => void>(() => {});
export const useAsk = () => useContext(AskCtx);

export function AskProvider({ children }: { children: ReactNode }) {
  const [a, setA] = useState<Ask | null>(null);
  const { c, reduceMotion } = usePrefs();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (a) { v.setValue(reduceMotion ? 1 : 0); Animated.timing(v, { toValue: 1, duration: 380, easing: Easing.bezier(0.22, 1, 0.36, 1), useNativeDriver: NATIVE }).start(); } }, [a]);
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
    Animated.timing(a, { toValue: 1, duration: 720, delay: 60 + index * 90, easing: Easing.bezier(0.22, 1, 0.36, 1), useNativeDriver: NATIVE }).start();
  }, [reduceMotion]);
  return <Animated.View style={[style, { opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}>{children}</Animated.View>;
}
