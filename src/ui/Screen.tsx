/* A screen: one scrolling area under a fixed top bar. The bar takes its glass background only once
   content scrolls under it, and shows the screen name small, as iOS does with large titles.
   Nothing on a screen moves at a speed other than the scroll: no parallax, no stretching when pulled. */
import { BlurView } from 'expo-blur';
import { router, useIsFocused } from 'expo-router';
import { ReactNode, useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NATIVE, tick } from './haptics';
import { T } from './kit';
import { usePrefs } from './prefs';
import { radius, size, space } from './theme';

type Props = {
  title: string; lead?: ReactNode; children: ReactNode; scrollRef?: React.RefObject<ScrollView | null>;
  /** A heading of the screen's own in place of the title and its line (the Home screen). */
  head?: ReactNode; barTitle?: string;
};

export function Screen({ title, lead, children, scrollRef, head, barTitle }: Props) {
  const { c, reduceMotion } = usePrefs();
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(0)).current;
  const focus = useRef(new Animated.Value(0)).current;
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    if (reduceMotion) { focus.setValue(1); return; }
    focus.setValue(0);
    Animated.timing(focus, { toValue: 1, duration: 360, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: NATIVE }).start();
  }, [focused]);
  const barH = insets.top + size.topBar;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Animated.ScrollView ref={scrollRef as any} scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: NATIVE })}
        contentContainerStyle={{ paddingTop: barH, paddingBottom: insets.bottom + size.tabBar + space.s9 }}>
        <Animated.View style={{ width: '100%', maxWidth: size.maxContent + 2 * space.margin, alignSelf: 'center', paddingHorizontal: space.margin, opacity: focus,
          transform: [{ translateY: focus.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>
          {head ?? (
            <View style={{ marginBottom: space.s4 }}>
              <T v="title" accessibilityRole="header">{title}</T>
              {lead ? (typeof lead === 'string' ? <T v="lead" style={{ marginTop: 2 }}>{lead}</T> : lead) : null}
            </View>
          )}
          {children}
        </Animated.View>
      </Animated.ScrollView>

      <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: barH }}>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: y.interpolate({ inputRange: [0, 24], outputRange: [0, 1], extrapolate: 'clamp' }) }}>
          <BlurView intensity={50} tint={c.glassTint} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.glass, borderBottomWidth: 1, borderBottomColor: c.sep }} />
        </Animated.View>
        <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top, left: 0, right: 0, height: size.topBar, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View pointerEvents="none" style={{ opacity: y.interpolate({ inputRange: [head ? 60 : 30, head ? 90 : 60], outputRange: [0, 1], extrapolate: 'clamp' }) }}>
            <T v="body">{barTitle ?? title.charAt(0) + title.slice(1).toLowerCase()}</T>
          </Animated.View>
          <Wordmark />
          <SettingsButton />
        </View>
      </View>
    </View>
  );
}

const WORDMARK = { light: require('../../assets/img/totem-wordmark-black.png'), dark: require('../../assets/img/totem-wordmark-white.png'), ratio: 2812 / 232 };

/** Top left, on every screen: the TOTEM wordmark alone, in the theme's ink. */
function Wordmark() {
  const { scheme } = usePrefs();
  const w = size.wordmarkBar, h = w / WORDMARK.ratio;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: space.margin, width: w, height: h }} accessible accessibilityRole="header" accessibilityLabel="Totem">
      <Animated.Image source={WORDMARK[scheme]} style={{ position: 'absolute', width: w, height: h }} />
    </View>
  );
}

/* Top right, on every screen: the settings mark, two fine sliders on hairlines. Touched, the disc gives under the
   finger and the two sliders run to the other end of their lines, with a spring, as a setting being changed;
   then Settings open. Coming back, they return to their place. */
const MARK = 22, LINE = 1.25, DOT = 6;
function SettingsButton() {
  const { c, reduceMotion } = usePrefs();
  const focused = useIsFocused();
  const press = useRef(new Animated.Value(1)).current;
  const slide = useRef(new Animated.Value(0)).current;
  const going = useRef(false);
  useEffect(() => { if (focused) { going.current = false; reduceMotion ? slide.setValue(0) : Animated.spring(slide, { toValue: 0, useNativeDriver: NATIVE, damping: 15, stiffness: 170 }).start(); } }, [focused]);
  const to = (v: number) => Animated.spring(press, { toValue: v, useNativeDriver: NATIVE, speed: 40, bounciness: v === 1 ? 10 : 0 }).start();
  const open = () => {
    if (going.current) return; going.current = true; tick();
    if (reduceMotion) { router.push('/settings'); return; }
    Animated.spring(slide, { toValue: 1, useNativeDriver: NATIVE, damping: 11, stiffness: 260 }).start();
    setTimeout(() => router.push('/settings'), 230);
  };
  const run = 8; // how far each slider runs along its line
  const line = (top: number) => <View style={{ position: 'absolute', left: 1, right: 1, top: top - LINE / 2, height: LINE, borderRadius: LINE, backgroundColor: c.fg2 }} />;
  const dot = (top: number, left: number, dir: 1 | -1) => (
    <Animated.View style={{ position: 'absolute', top: top - DOT / 2, left: left - DOT / 2, width: DOT, height: DOT, borderRadius: DOT, backgroundColor: c.fg,
      transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, dir * run] }) }] }} />
  );
  return (
    <Animated.View style={{ position: 'absolute', right: space.s3, transform: [{ scale: press }] }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Settings" hitSlop={6} onPressIn={() => to(0.88)} onPressOut={() => to(1)} onPress={open}
        style={{ width: size.hit, height: size.hit, borderRadius: radius.capsule, alignItems: 'center', justifyContent: 'center', backgroundColor: c.fill2 }}>
        <View pointerEvents="none" style={{ width: MARK, height: MARK }}>
          {line(7)}{line(15)}
          {dot(7, 15, -1)}{dot(15, 7, 1)}
        </View>
      </Pressable>
    </Animated.View>
  );
}
