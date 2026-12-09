/* My car: the owner's page (owner, 9 December 2026). The greeting for the hour with the owner's name, "Your Totem"
   and the name of the car; the car itself, whole, as large as the phone allows; its state in three lines, each
   opening its section; then what is true of this car beyond its state: the photographs of its own shoot, how it
   was made, its specification and its care with the atelier. The development panel closes the page. */
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Linking, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSkin } from '../../ui/actions';
import { Development } from '../../ui/Development';
import { climateLine, distN, distU, driveLine, fix, full, greeting } from '../../ui/format';
import { Gallery } from '../../ui/Gallery';
import { NATIVE, tick } from '../../ui/haptics';
import { Chevron, DataRow, Group, Row, Section, T } from '../../ui/kit';
import { usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { size, space } from '../../ui/theme';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

export default liveWhileInView(function MyCar() {
  const { state: s } = useVehicle();
  const { prefs } = usePrefs();
  const { width } = useWindowDimensions();
  const skin = useSkin();
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;
  const ch = s.charger, charging = ch.status === 'charging';
  const go = (to: '/' | '/charging' | '/climate') => () => { tick(); router.navigate(to); };

  const head = (
    <View style={{ marginBottom: space.s3 }}>
      <T v="lead">{greeting(s)}</T>
      <T v="title" accessibilityRole="header" style={{ marginTop: space.s1 }}>Your Totem</T>
      <T v="name" style={{ fontSize: 40, lineHeight: 46 }}>{s.car.name}</T>
    </View>
  );

  return (
    <Screen title="My car" head={head}>
      <Opening width={col + 2 * space.margin} />

      <Group style={{ marginTop: space.s5 }}>
        <Row label="Drive" detail={driveLine(s)} onPress={go('/')}><Chevron /></Row>
        <Row label="Charging" detail={charging ? `${fix(ch.kw, 1)} kW, ${ch.source === 'dc' ? 'CCS' : 'single phase'}` : ch.status === 'plugged' ? (full(s) ? 'Full, cable connected' : 'Cable connected') : 'Cable unplugged'} onPress={go('/charging')}><Chevron /></Row>
        <Row label="Climate" detail={climateLine(s, prefs)} onPress={go('/climate')}><Chevron /></Row>
      </Group>

      <Section title="Photographs">
        <Gallery photos={skin.gallery} width={col} />
      </Section>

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

/** The car, whole, full bleed. On a phone it is the upright photograph of the car at its own proportions, so it
   takes the screen and nothing of it is cut; on a wide screen the landscape one. It dissolves into the ground of
   the screen below, settles once on arrival and dissolves into the next car when the car changes. */
function Opening({ width: P }: { width: number }) {
  const skin = useSkin();
  const { c, reduceMotion } = usePrefs();
  const { width: W } = useWindowDimensions();
  const wide = W > P + 1;
  const photo = wide ? skin.open : skin.hero;
  const h = Math.round(wide ? P * 0.625 : (P * skin.heroH) / skin.heroW);
  const open = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const [prev, setPrev] = useState<any>(null);
  const shown = useRef(photo);
  const swap = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!reduceMotion) Animated.timing(open, { toValue: 1, duration: 900, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: NATIVE }).start();
  }, []);
  useEffect(() => {
    if (shown.current === photo) return;
    const old = shown.current; shown.current = photo;
    if (reduceMotion) return;
    setPrev(old); swap.setValue(0);
    Animated.timing(swap, { toValue: 1, duration: 700, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: NATIVE }).start(() => setPrev(null));
  }, [photo]);
  const img = (src: any, opacity: any) => (
    <Animated.Image source={src} resizeMode="cover" accessibilityIgnoresInvertColors
      style={{ position: 'absolute', top: 0, left: 0, width: P, height: h, opacity }} />
  );
  const side = Math.round(P * 0.12);
  return (
    <View style={{ width: P, height: h, marginHorizontal: -space.margin }}>
      <Animated.View style={{ position: 'absolute', top: 0, left: 0, width: P, height: h, opacity: open,
        transform: [{ scale: open.interpolate({ inputRange: [0, 1], outputRange: [1.03, 1] }) }] }}
        accessible accessibilityRole="image" accessibilityLabel={skin.openAlt}>
        {prev ? img(prev, 1) : null}
        {img(photo, swap)}
      </Animated.View>
      <Svg width={P} height={h + 2} style={{ position: 'absolute', top: -1, left: 0 }} pointerEvents="none">
        <Defs>
          <LinearGradient id="openT" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c.bg} stopOpacity={1} /><Stop offset="1" stopColor={c.bg} stopOpacity={0} /></LinearGradient>
          <LinearGradient id="openB" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c.bg} stopOpacity={0} /><Stop offset="0.6" stopColor={c.bg} stopOpacity={0.72} /><Stop offset="1" stopColor={c.bg} stopOpacity={1} /></LinearGradient>
          <LinearGradient id="openL" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={c.bg} stopOpacity={1} /><Stop offset="1" stopColor={c.bg} stopOpacity={0} /></LinearGradient>
          <LinearGradient id="openR" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={c.bg} stopOpacity={0} /><Stop offset="1" stopColor={c.bg} stopOpacity={1} /></LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={P} height={h * 0.1 + 1} fill="url(#openT)" />
        <Rect x={0} y={h * 0.86 + 1} width={P} height={h * 0.14 + 1} fill="url(#openB)" />
        {wide ? <Rect x={0} y={0} width={side} height={h + 2} fill="url(#openL)" /> : null}
        {wide ? <Rect x={P - side} y={0} width={side} height={h + 2} fill="url(#openR)" /> : null}
      </Svg>
    </View>
  );
}
