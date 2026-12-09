/* My car: the owner's page (owner, 9 December 2026, round 16). It opens on the greeting, with the owner's name, and
   on the name of the car in one plain colour (white on the dark ground), over the photograph of the car, whole,
   edge to edge. Touched, the photograph opens the main photographs of the car's own
   shoot. Under it what the car is (model, chassis, paint), then its state in three lines with the figure of each,
   each opening its section; its specification. Then, apart from the data, the making of the car: a section of
   its own with three photographs, opening its page. The development panel closes the page. */
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSkin } from '../../ui/actions';
import { Development } from '../../ui/Development';
import { mainPhotos } from '../../ui/build';
import { climateLine, deg1, driveLine, fix, full, greeting, speedN, speedU } from '../../ui/format';
import { Viewer } from '../../ui/Gallery';
import { NATIVE, tick } from '../../ui/haptics';
import { Chevron, DataRow, Group, Row, Section, T } from '../../ui/kit';
import { usePrefs } from '../../ui/prefs';
import { useLook } from '../../ui/dash';
import { Screen } from '../../ui/Screen';
import { Enter } from '../../ui/parts';
import { font, radius, size, space } from '../../ui/theme';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

export default liveWhileInView(function MyCar() {
  const { state: s } = useVehicle();
  const { prefs, c } = usePrefs();
  const { width } = useWindowDimensions();
  const album = mainPhotos(s.car.id);
  const look = useLook();
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;
  const ch = s.charger, charging = ch.status === 'charging';
  const go = (to: '/' | '/charging' | '/climate') => () => { tick(); router.navigate(to); };

  return (
    <Screen title="My car" head={<View />}>
      <Opening width={col + 2 * space.margin} greeting={greeting(s)} name={s.car.name} />

      <View style={{ alignItems: 'center', marginTop: space.s3, marginBottom: space.s5 }}>
        <T v="title" accessibilityRole="header" style={{ textAlign: 'center' }}>GT Electric</T>
        <T v="lead" style={{ textAlign: 'center', marginTop: 2 }}>{`${s.car.chassis}, in ${s.car.paint}`}</T>
      </View>

      <Group>
        <Row label="Drive" detail={driveLine(s)} onPress={go('/')}><Fig text={s.on ? speedN(s.speedKmh, prefs) : s.gear} unit={s.on ? speedU(prefs) : undefined} /><Chevron /></Row>
        <Row label="Battery" detail={charging ? `${fix(ch.kw, 1)} kW, ${ch.source === 'dc' ? 'CCS' : 'single phase'}` : ch.status === 'plugged' ? (full(s) ? 'Full, cable connected' : 'Cable connected') : 'Cable unplugged'} onPress={go('/charging')}><Fig text={`${Math.round(s.soc)}`} unit="%" /><Chevron /></Row>
        <Row label="Climate" detail={climateLine(s, prefs)} onPress={go('/climate')}>{s.climate.ac && s.climate.airC !== null ? <Fig text={deg1(s.climate.airC, prefs)} /> : s.climate.heat ? <Fig text={`${s.climate.heat}`} unit="heat" /> : null}<Chevron /></Row>
      </Group>

      {/* Source: brand/06-product-lineup-and-heritage.md, quick comparison table (GT Electric). */}
      <Section title="Specification" note="Figures for the GT Electric as built by Totem.">
        <Group>
          <DataRow label="Battery" value="81" unit="kWh" />
          <DataRow label="Power" value="590" unit="hp" />
          <DataRow label="Torque" value="900" unit="Nm" />
          <DataRow label="0 to 100 km/h" value="2.9" unit="s" />
          <Row label="Drive" detail="Rear wheels" />
          <Row label="Structure" detail="Carbon fibre monocoque with aluminium subframes" />
        </Group>
      </Section>

      {/* apart from the data: how this car was made */}
      <Section title={`The making of ${s.car.name}`}>
        <Pressable accessibilityRole="button" accessibilityLabel={`The making of ${s.car.name}: ${album.length} photographs, what was chosen for it and what was made for it alone`}
          onPress={() => { tick(); router.push('/build'); }} style={({ pressed }) => ({ borderRadius: radius.group, overflow: 'hidden', backgroundColor: c.group, opacity: pressed ? 0.8 : 1, ...look.plate() })}>
          <View style={{ flexDirection: 'row', gap: 2 }}>
            {[album[0], album[5] ?? album[1], album[7] ?? album[2]].filter(Boolean).map((p, i) => (
              <Image key={i} source={p.src} resizeMode="cover" accessibilityIgnoresInvertColors style={{ flex: 1, height: Math.round(col * 0.4), backgroundColor: c.fill2 }} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingHorizontal: space.margin, paddingVertical: space.s4 }}>
            <T v="lead" style={{ flex: 1 }}>{`${album.length} photographs, what was chosen for it and what was made for it alone`}</T>
            <Chevron />
          </View>
        </Pressable>
      </Section>

      <Development />
    </Screen>
  );
});

/** A figure of the car beside its line: in DIN, as on the instruments. */
function Fig({ text, unit }: { text: string; unit?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', marginRight: space.s1 }} importantForAccessibility="no-hide-descendants">
      <T v="value" style={{ fontFamily: font.din, fontSize: 26, lineHeight: 30 }}>{text}</T>
      {unit ? <T v="unit" style={{ fontFamily: font.din, marginLeft: 3 }}>{unit}</T> : null}
    </View>
  );
}

/** The opening: the greeting, the name of the car in the italic of the cars' names, in one plain colour (white on
   the dark ground; owner, round 16) and a sixth of the width at most, then the photograph of the car, whole, edge
   to edge, its top and foot dissolving into the ground. The name stands over the photograph, never on it: no
   writing on the bodywork (brand rule), whatever the photograph. Touched, the photograph opens the main
   photographs. It settles once on arrival and dissolves into the next car when the car changes. */
function Opening({ width: P, greeting: hi, name }: { width: number; greeting: string; name: string }) {
  const skin = useSkin();
  const { c, reduceMotion } = usePrefs();
  const { width: W } = useWindowDimensions();
  const [at, setAt] = useState<number | null>(null);
  /* the name: a sixth of the width at most, and never wider than the screen (the italic sets about 0.5 em a letter) */
  const fs = Math.round(Math.min(P * 0.17, (P * 0.84) / (name.length * 0.5))), nameH = Math.round(fs * 1.16);
  const GREET = 34, TOP = GREET + nameH + space.s1;
  const ph = Math.round(P * skin.openR), h = TOP + ph;
  const wide = W > P + 1;
  const photo = skin.open;
  const open = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const [prev, setPrev] = useState<any>(null);
  const shown = useRef(photo);
  const swap = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduceMotion) { open.stopAnimation(); open.setValue(1); return; }
    Animated.timing(open, { toValue: 1, duration: 1400, easing: Easing.bezier(0.22, 1, 0.36, 1), useNativeDriver: NATIVE }).start();
  }, [reduceMotion]);
  useEffect(() => {
    if (shown.current === photo) return;
    const old = shown.current; shown.current = photo;
    if (reduceMotion) return;
    setPrev(old); swap.setValue(0);
    Animated.timing(swap, { toValue: 1, duration: 900, easing: Easing.bezier(0.22, 1, 0.36, 1), useNativeDriver: NATIVE }).start(() => setPrev(null));
  }, [photo]);
  const img = (src: any, opacity: any) => (
    <Animated.Image source={src} resizeMode="cover" accessibilityIgnoresInvertColors style={{ position: 'absolute', top: 0, left: 0, width: P, height: ph, opacity }} />
  );
  const { state: s } = useVehicle();
  const album = mainPhotos(s.car.id), photos = album.length ? album : skin.gallery;
  const side = Math.round(P * 0.12), n = photos.length;
  return (
    <View style={{ width: P, height: h, marginHorizontal: -space.margin }}>
      <T v="lead" lines={1} style={{ textAlign: 'center', height: GREET, lineHeight: GREET }}>{hi}</T>
      <Pressable accessibilityRole="imagebutton" accessibilityLabel={skin.openAlt} accessibilityHint="Opens the photographs of the car" onPress={() => { tick(); setAt(0); }}
        style={{ position: 'absolute', top: TOP, left: 0, width: P, height: ph }}>
        <Animated.View style={{ width: P, height: ph, opacity: open, transform: [{ scale: open.interpolate({ inputRange: [0, 1], outputRange: [1.04, 1] }) }] }}>
          {prev ? img(prev, 1) : null}
          {img(photo, swap)}
        </Animated.View>
      </Pressable>
      <Svg width={P} height={ph + 2} style={{ position: 'absolute', top: TOP - 1, left: 0 }} pointerEvents="none">
        <Defs>
          <LinearGradient id="openT" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c.bg} stopOpacity={1} /><Stop offset="1" stopColor={c.bg} stopOpacity={0} /></LinearGradient>
          <LinearGradient id="openB" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c.bg} stopOpacity={0} /><Stop offset="1" stopColor={c.bg} stopOpacity={1} /></LinearGradient>
          <LinearGradient id="openL" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={c.bg} stopOpacity={1} /><Stop offset="1" stopColor={c.bg} stopOpacity={0} /></LinearGradient>
          <LinearGradient id="openR" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={c.bg} stopOpacity={0} /><Stop offset="1" stopColor={c.bg} stopOpacity={1} /></LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={P} height={ph * 0.12} fill="url(#openT)" />
        <Rect x={0} y={ph - ph * 0.14} width={P} height={ph * 0.14 + 2} fill="url(#openB)" />
        {wide ? <Rect x={0} y={0} width={side} height={ph + 2} fill="url(#openL)" /> : null}
        {wide ? <Rect x={P - side} y={0} width={side} height={ph + 2} fill="url(#openR)" /> : null}
      </Svg>
      {/* the name, over the photograph: one plain colour */}
      <Enter style={{ position: 'absolute', top: GREET, left: 0, width: P }}>
        <View pointerEvents="none" style={{ alignItems: 'center' }}>
          <T v="name" testID="car-name" accessibilityRole="header" lines={1} style={{ fontSize: fs, lineHeight: nameH, color: c.fg, textAlign: 'center' }}>{name}</T>
        </View>
      </Enter>
      {n > 1 ? (
        <View pointerEvents="none" style={{ position: 'absolute', right: space.margin, bottom: space.s4, borderRadius: radius.capsule, paddingHorizontal: space.s3, paddingVertical: space.s1, backgroundColor: 'rgba(0,0,0,0.55)' }}>
          <T v="caption" style={{ color: '#fff' }}>{`${n} photographs`}</T>
        </View>
      ) : null}
      <Viewer photos={photos} index={at} onClose={() => setAt(null)} />
    </View>
  );
}
