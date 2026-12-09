/* The photographs of the car's own shoot. In the page, two columns of portraits, each kept whole;
   touched, a photograph opens full screen on black, where the others follow by swiping or with
   Previous and Next. The X sits top right, as everywhere in the app. */
import { useEffect, useRef, useState } from 'react';
import { Easing, Animated, Image, Modal, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { NATIVE, tick } from './haptics';
import { T } from './kit';
import { usePrefs } from './prefs';
import { Photo } from './skin';
import { arrive, motion, palettes, radius, size, space } from './theme';

const RATIO = 2 / 3; // the shoot's portraits, width over height

export function Gallery({ photos, width }: { photos: Photo[]; width: number }) {
  const [open, setOpen] = useState<number | null>(null);
  const gap = space.s2, n = width > 520 ? 3 : 2, w = (width - gap * (n - 1)) / n;
  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
        {photos.map((p, i) => <Thumb key={i} photo={p} w={w} onPress={() => { tick(); setOpen(i); }} />)}
      </View>
      <Viewer photos={photos} index={open} onClose={() => setOpen(null)} />
    </View>
  );
}

function Thumb({ photo, w, onPress }: { photo: Photo; w: number; onPress: () => void }) {
  const { c, reduceMotion } = usePrefs();
  const s = useRef(new Animated.Value(1)).current;
  const to = (v: number) => (reduceMotion ? null : Animated.timing(s, { toValue: v, duration: v < 1 ? motion.tap : motion.quick, easing: arrive, useNativeDriver: NATIVE }).start());
  return (
    <Animated.View style={{ transform: [{ scale: s }] }}>
      <Pressable onPress={onPress} onPressIn={() => to(0.97)} onPressOut={() => to(1)} accessibilityRole="imagebutton" accessibilityLabel={photo.alt}
        accessibilityHint="Opens the photograph full screen"
        style={{ width: w, height: w / RATIO, borderRadius: radius.inner, overflow: 'hidden', backgroundColor: c.group }}>
        <Image source={photo.src} resizeMode="cover" style={{ width: '100%', height: '100%' }} accessibilityIgnoresInvertColors />
      </Pressable>
    </Animated.View>
  );
}

export function Viewer({ photos, index, onClose }: { photos: Photo[]; index: number | null; onClose: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const ref = useRef<any>(null);
  const [at, setAt] = useState(index ?? 0);
  useEffect(() => { if (index !== null) { setAt(index); requestAnimationFrame(() => ref.current?.scrollTo({ x: index * W, animated: false })); } }, [index]);
  const go = (i: number) => { const n = Math.max(0, Math.min(photos.length - 1, i)); tick(); setAt(n); ref.current?.scrollTo({ x: n * W, animated: true }); };
  const ink = palettes.dark;
  const top = insets.top + size.topBar, bottom = insets.bottom + size.button + space.s6;
  return (
    <Modal visible={index !== null} animationType="fade" onRequestClose={onClose} transparent statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={16}
          onMomentumScrollEnd={e => setAt(Math.round(e.nativeEvent.contentOffset.x / W))}
          onScroll={e => { const i = Math.round(e.nativeEvent.contentOffset.x / W); if (i !== at) setAt(i); }}
          style={{ flex: 1 }}>
          {photos.map((p, i) => (
            <View key={i} style={{ width: W, height: H, paddingTop: top, paddingBottom: bottom, paddingHorizontal: space.s2 }}>
              <Image source={p.src} resizeMode="contain" style={{ width: W - 2 * space.s2, height: H - top - bottom }} accessible accessibilityLabel={p.alt} accessibilityIgnoresInvertColors />
            </View>
          ))}
        </ScrollView>

        <View style={{ position: 'absolute', top: insets.top, left: 0, right: 0, height: size.topBar, alignItems: 'center', justifyContent: 'center' }}>
          <T v="sub" style={{ color: ink.fg2, fontVariant: ['tabular-nums'] }}>{`${at + 1} of ${photos.length}`}</T>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close the photographs" hitSlop={6}
            style={({ pressed }) => ({ position: 'absolute', right: space.s3, width: size.hit, height: size.hit, borderRadius: radius.capsule,
              alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? ink.fill : ink.fill2 })}>
            <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M6 6l12 12M18 6L6 18" stroke={ink.fg} strokeWidth={1.4} strokeLinecap="round" /></Svg>
          </Pressable>
        </View>

        <View style={{ position: 'absolute', left: space.margin, right: space.margin, bottom: insets.bottom + space.s3, flexDirection: 'row', gap: space.s2,
          maxWidth: size.maxContent, alignSelf: 'center', width: W - 2 * space.margin }}>
          <DarkButton label="Previous" onPress={() => go(at - 1)} disabled={at === 0} />
          <DarkButton label="Next" onPress={() => go(at + 1)} disabled={at === photos.length - 1} />
        </View>
      </View>
    </Modal>
  );
}

/** The viewer is always on black, whatever the theme: its buttons take the dark palette. */
function DarkButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled: boolean }) {
  const ink = palettes.dark;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled }}
      style={({ pressed }) => ({ flex: 1, minHeight: size.button, borderRadius: radius.capsule, alignItems: 'center', justifyContent: 'center',
        backgroundColor: pressed ? ink.fill : ink.fill2, opacity: disabled ? 0.4 : 1 })}>
      <T v="button" style={{ color: ink.fg }}>{label}</T>
    </Pressable>
  );
}
