/* My car: the owner's page (owner, 9 December 2026). It opens on the car, whole, with the greeting for the hour,
   "Your Totem" and the name of the car written over the photograph; touched, the photograph opens the photographs
   of the car's own shoot, full screen. Right under it the state of the car in three lines, each opening its
   section; then how the car was made, its specification and its care with the atelier. The development panel
   closes the page. */
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Linking, Pressable, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSkin } from '../../ui/actions';
import { Development } from '../../ui/Development';
import { climateLine, distN, distU, driveLine, fix, full, greeting } from '../../ui/format';
import { Viewer } from '../../ui/Gallery';
import { NATIVE, tick } from '../../ui/haptics';
import { Chevron, DataRow, Group, Row, Section, T } from '../../ui/kit';
import { usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { Enter } from '../../ui/parts';
import { radius, size, space } from '../../ui/theme';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

export default liveWhileInView(function MyCar() {
  const { state: s } = useVehicle();
  const { prefs } = usePrefs();
  const { width } = useWindowDimensions();
  const skin = useSkin();
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;
  const ch = s.charger, charging = ch.status === 'charging';
  const go = (to: '/' | '/charging' | '/climate') => () => { tick(); router.navigate(to); };

  return (
    <Screen title="My car" head={<View />}>
      <Opening width={col + 2 * space.margin} greeting={greeting(s)} name={s.car.name} />

      <Group style={{ marginTop: space.s2 }}>
        <Row label="Drive" detail={driveLine(s)} onPress={go('/')}><Chevron /></Row>
        <Row label="Charging" detail={charging ? `${fix(ch.kw, 1)} kW, ${ch.source === 'dc' ? 'CCS' : 'single phase'}` : ch.status === 'plugged' ? (full(s) ? 'Full, cable connected' : 'Cable connected') : 'Cable unplugged'} onPress={go('/charging')}><Chevron /></Row>
        <Row label="Climate" detail={climateLine(s, prefs)} onPress={go('/climate')}><Chevron /></Row>
      </Group>

      <Section title={`The making of ${s.car.name}`}>
        <Group>
          {skin.interior ? (
            <View style={{ width: '100%', aspectRatio: 4 / 3, overflow: 'hidden' }}>
              <Image source={skin.interior} resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
                accessibilityLabel={`The interior of ${s.car.name}: ${skin.interiorText.toLowerCase()}`} />
            </View>
          ) : null}
          <Row label="Paint" detail={s.car.paint} />
          <Row label="Interior" detail={skin.interiorText} />
          <Row label="Controls" detail={`${skin.finishText}, satin finish, drawn by Totem`} />
        </Group>
      </Section>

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

      {s.service ? (
        <Section title="Care" note="Service is done by the atelier that built the car.">
          <Group>
            <Row label="Next service" detail={`${s.service.due}, or in ${distN(s.service.kmLeft, prefs)} ${distU(prefs)}`} />
            <Row label="Last service" detail={s.service.last} />
            <Row label="Book with the atelier" detail="Service, assistance and questions about your car" onPress={() => Linking.openURL('https://totemautomobili.com')}><Chevron /></Row>
          </Group>
        </Section>
      ) : null}

      <Development />
    </Screen>
  );
});

const TOP = 108; // the band above the photograph where the heading begins

/** The car, whole, full bleed, from the front three-quarter where the car's shoot has that view. The heading
   stands over the top of the photograph, which rises out of the ground of the screen behind it. Touched, it opens
   the photographs. It settles once on arrival and dissolves into the next car when the car changes. */
function Opening({ width: P, greeting: hello, name }: { width: number; greeting: string; name: string }) {
  const skin = useSkin();
  const { c, reduceMotion } = usePrefs();
  const { width: W } = useWindowDimensions();
  const [at, setAt] = useState<number | null>(null);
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
  const side = Math.round(P * 0.12), fade = TOP + ph * 0.34, n = skin.gallery.length;
  return (
    <View style={{ width: P, height: h, marginHorizontal: -space.margin }}>
      <Pressable accessibilityRole="imagebutton" accessibilityLabel={skin.openAlt} accessibilityHint="Opens the photographs of the car" onPress={() => { tick(); setAt(0); }}
        style={{ position: 'absolute', top: TOP, left: 0, width: P, height: ph }}>
        <Animated.View style={{ width: P, height: ph, opacity: open, transform: [{ scale: open.interpolate({ inputRange: [0, 1], outputRange: [1.04, 1] }) }] }}>
          {prev ? img(prev, 1) : null}
          {img(photo, swap)}
        </Animated.View>
      </Pressable>
      <Svg width={P} height={h + 2} style={{ position: 'absolute', top: -1, left: 0 }} pointerEvents="none">
        <Defs>
          <LinearGradient id="openT" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c.bg} stopOpacity={1} /><Stop offset={(TOP * 0.9) / fade} stopColor={c.bg} stopOpacity={0.9} /><Stop offset="1" stopColor={c.bg} stopOpacity={0} /></LinearGradient>
          <LinearGradient id="openB" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c.bg} stopOpacity={0} /><Stop offset="1" stopColor={c.bg} stopOpacity={1} /></LinearGradient>
          <LinearGradient id="openL" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={c.bg} stopOpacity={1} /><Stop offset="1" stopColor={c.bg} stopOpacity={0} /></LinearGradient>
          <LinearGradient id="openR" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={c.bg} stopOpacity={0} /><Stop offset="1" stopColor={c.bg} stopOpacity={1} /></LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={P} height={fade} fill="url(#openT)" />
        <Rect x={0} y={h - ph * 0.12} width={P} height={ph * 0.12 + 2} fill="url(#openB)" />
        {wide ? <Rect x={0} y={0} width={side} height={h + 2} fill="url(#openL)" /> : null}
        {wide ? <Rect x={P - side} y={0} width={side} height={h + 2} fill="url(#openR)" /> : null}
      </Svg>
      <Enter style={{ position: 'absolute', top: space.s2, left: space.margin, right: space.margin }}>
        <View pointerEvents="none">
          <T v="lead">{hello}</T>
          <T v="title" accessibilityRole="header" style={{ marginTop: space.s2 }}>Your Totem</T>
          <T v="name" lines={1} style={{ fontSize: 56, lineHeight: 62, marginTop: -space.s1 }}>{name}</T>
        </View>
      </Enter>
      {n > 1 ? (
        <View pointerEvents="none" style={{ position: 'absolute', right: space.margin, bottom: space.s4, borderRadius: radius.capsule, paddingHorizontal: space.s3, paddingVertical: space.s1, backgroundColor: 'rgba(0,0,0,0.55)' }}>
          <T v="caption" style={{ color: '#fff' }}>{`${n} photographs`}</T>
        </View>
      ) : null}
      <Viewer photos={skin.gallery} index={at} onClose={() => setAt(null)} />
    </View>
  );
}
