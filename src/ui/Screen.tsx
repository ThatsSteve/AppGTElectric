/* A screen: one scrolling area under a fixed top bar. The bar carries the TOTEM wordmark in the middle and the
   settings on the right (owner, 9 December 2026), and takes its glass background only once content scrolls under it.
   Nothing on a screen moves at a speed other than the scroll: no parallax, no stretching when pulled. */
import { BlurView } from 'expo-blur';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { router, useIsFocused } from 'expo-router';
import { ReactNode, useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NATIVE, tick } from './haptics';
import { T } from './kit';
import { usePrefs } from './prefs';
import { Carbon } from './dash';
import { arrive, motion, size, space } from './theme';

type Props = {
  title: string; lead?: ReactNode; children: ReactNode; scrollRef?: React.RefObject<ScrollView | null>;
  /** A heading of the screen's own in place of the title and its line (the Home screen). */
  head?: ReactNode; barTitle?: string;
  /** Space under the content: the dashboard of Drive ends right above the tab bar. */
  tight?: boolean;
  /** What stays in view above the tab bar, in the same place on every screen that has it: the battery. */
  dock?: ReactNode;
  /** A line above the battery, in the same band (Battery: whether the cable is plugged in). The battery itself stays
     where it is on every screen; the line stands over it. */
  dockNote?: ReactNode;
  /** A light behind the whole screen (Drive): with it the screen has no band behind the battery, the light shows through. */
  backdrop?: ReactNode;
};

const NOTE = 36; // height of the line above the battery
export function Screen({ title, lead, children, scrollRef, head, tight, dock, dockNote, backdrop }: Props) {
  const { c, reduceMotion } = usePrefs();
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(0)).current;
  const focus = useRef(new Animated.Value(0)).current;
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    if (reduceMotion) { focus.setValue(1); return; }
    focus.setValue(0);
    Animated.timing(focus, { toValue: 1, duration: motion.quick, easing: arrive, useNativeDriver: NATIVE }).start();
  }, [focused]);
  const barH = insets.top + size.topBar;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Carbon />
      {backdrop}
      <Animated.ScrollView ref={scrollRef as any} scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: NATIVE })}
        contentContainerStyle={{ paddingTop: barH, paddingBottom: insets.bottom + size.tabBar + (dock ? size.dock + space.s2 + (dockNote ? NOTE : 0) : 0) + (tight ? space.s6 : space.s9) }}>
        <Animated.View style={{ width: '100%', maxWidth: size.maxContent + 2 * space.margin, alignSelf: 'center', paddingHorizontal: space.margin, opacity: focus,
          transform: [{ translateY: focus.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }}>
          {head ?? (
            <View style={{ marginBottom: space.s4 }}>
              <T v="title" accessibilityRole="header">{title}</T>
              {lead ? (typeof lead === 'string' ? <T v="lead" style={{ marginTop: 2 }}>{lead}</T> : lead) : null}
            </View>
          )}
          {children}
        </Animated.View>
      </Animated.ScrollView>

      {dock ? (
        /* the battery: a band across the whole screen, on the ground of the screen down to the bottom edge, so the
           tab bar floats on it; what scrolls under it fades out above */
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: Math.max(10, insets.bottom - 6) + size.tabBar + space.s2 + size.dock + (dockNote ? NOTE : 0) }}>
          {backdrop ? null : (
            <>
              <Svg width="100%" height={space.s6} style={{ position: 'absolute', left: 0, right: 0, top: -space.s6 }} pointerEvents="none">
                <Defs><LinearGradient id="dockFade" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c.bg} stopOpacity={0} /><Stop offset="1" stopColor={c.bg} stopOpacity={1} /></LinearGradient></Defs>
                <Rect x={0} y={0} width="100%" height={space.s6} fill="url(#dockFade)" />
              </Svg>
              <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.bg }} />
            </>
          )}
          {dockNote ? <View style={{ height: NOTE, justifyContent: 'flex-end', width: '100%', maxWidth: size.maxContent + 2 * space.margin, alignSelf: 'center', paddingHorizontal: space.margin }}>{dockNote}</View> : null}
          <View style={{ height: size.dock, justifyContent: 'center', width: '100%', maxWidth: size.maxContent + 2 * space.margin, alignSelf: 'center', paddingHorizontal: space.margin }}>{dock}</View>
        </View>
      ) : null}

      <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: barH }}>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: y.interpolate({ inputRange: [0, 24], outputRange: [0, 1], extrapolate: 'clamp' }) }}>
          <BlurView intensity={50} tint={c.glassTint} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.glass, borderBottomWidth: 1, borderBottomColor: c.sep }} />
        </Animated.View>
        <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top, left: 0, right: 0, height: size.topBar, alignItems: 'center', justifyContent: 'center' }}>
          <Wordmark />
          <SettingsButton />
        </View>
      </View>
    </View>
  );
}

const WORDMARK = { light: require('../../assets/img/totem-wordmark-black.png'), dark: require('../../assets/img/totem-wordmark-white.png'), ratio: 2812 / 232 };

/** In the middle of the bar, on every screen: the TOTEM wordmark alone, in the theme's ink. */
function Wordmark() {
  const { scheme } = usePrefs();
  const w = size.wordmark, h = w / WORDMARK.ratio;
  return (
    <View pointerEvents="none" style={{ width: w, height: h }} accessible accessibilityRole="header" accessibilityLabel="Totem">
      <Animated.Image source={WORDMARK[scheme]} style={{ position: 'absolute', width: w, height: h }} />
    </View>
  );
}

/* Top right, on every screen: the settings mark alone, two fine sliders on hairlines, with nothing round it (owner,
   9 December 2026, round 15); its touch area stays 44 pt. Touched, the mark gives under the finger and the two
   sliders run to the other end of their lines, as a setting being changed; then Settings open. Coming back, they
   return to their place. */
const MARK = 26, LINE = 1.5, DOT = 7;
function SettingsButton() {
  const { c, reduceMotion } = usePrefs();
  const focused = useIsFocused();
  const press = useRef(new Animated.Value(1)).current;
  const slide = useRef(new Animated.Value(0)).current;
  const going = useRef(false);
  useEffect(() => { if (focused) { going.current = false; reduceMotion ? slide.setValue(0) : Animated.timing(slide, { toValue: 0, duration: motion.quick, easing: arrive, useNativeDriver: NATIVE }).start(); } }, [focused]);
  const to = (v: number) => Animated.timing(press, { toValue: v, duration: v < 1 ? motion.tap : motion.quick, easing: arrive, useNativeDriver: NATIVE }).start();
  const open = () => {
    if (going.current) return; going.current = true; tick();
    if (reduceMotion) { router.push('/settings'); return; }
    Animated.timing(slide, { toValue: 1, duration: motion.quick, easing: arrive, useNativeDriver: NATIVE }).start();
    router.push('/settings'); // at once: the sliders move while the sheet opens (round 18; it waited 110 ms)
  };
  const run = 10; // how far each slider runs along its line
  const line = (top: number) => <View style={{ position: 'absolute', left: 1, right: 1, top: top - LINE / 2, height: LINE, borderRadius: LINE, backgroundColor: c.fg2 }} />;
  const dot = (top: number, left: number, dir: 1 | -1) => (
    <Animated.View style={{ position: 'absolute', top: top - DOT / 2, left: left - DOT / 2, width: DOT, height: DOT, borderRadius: DOT, backgroundColor: c.fg,
      transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, dir * run] }) }] }} />
  );
  return (
    <Animated.View style={{ position: 'absolute', right: space.s3, transform: [{ scale: press }] }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Settings" hitSlop={6} onPressIn={() => to(0.88)} onPressOut={() => to(1)} onPress={open}
        style={{ width: size.hit, height: size.hit, alignItems: 'center', justifyContent: 'center' }}>
        <View pointerEvents="none" style={{ width: MARK, height: MARK }}>
          {line(8)}{line(18)}
          {dot(8, 18, -1)}{dot(18, 8, 1)}
        </View>
      </Pressable>
    </Animated.View>
  );
}
