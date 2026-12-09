/* My car: the owner's page (owner, 9 December 2026). The greeting with the owner's name, "Your Totem" and the name
   of the car, a line on how the car is; the car itself, whole; its state in three lines, each opening its section
   (the charge of the battery is in Drive and Charging); then what is true of this car beyond its state: the
   photographs of its own shoot, how it was made, its specification and its care with the atelier. */
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Linking, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSkin } from '../../ui/actions';
import { climateLine, distN, distU, driveLine, fix, full, greeting, welcome } from '../../ui/format';
import { Gallery } from '../../ui/Gallery';
import { NATIVE, tick } from '../../ui/haptics';
import { Chevron, DataRow, Group, Row, Section, T } from '../../ui/kit';
import { usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { LOGO_GTE, LOGO_GTE_RATIO } from '../../ui/skin';
import { size, space } from '../../ui/theme';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

export default liveWhileInView(function MyCar() {
  const { state: s } = useVehicle();
  const { c, prefs } = usePrefs();
  const { width } = useWindowDimensions();
  const skin = useSkin();
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;
  const ch = s.charger, charging = ch.status === 'charging';
  const logoW = Math.round(size.gteLogo * 0.85);
  const go = (to: '/' | '/charging' | '/climate') => () => { tick(); router.navigate(to); };

  const head = (
    <View>
      <T v="lead">{greeting(s)}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.s1 }}>
        <T v="name" accessibilityRole="header" style={{ flexShrink: 1 }}>{`Your Totem, ${s.car.name}`}</T>
        <Image source={LOGO_GTE} accessible accessibilityLabel="GT Electric" resizeMode="contain" style={{ width: logoW, height: logoW / LOGO_GTE_RATIO, tintColor: c.fg }} />
      </View>
      <T v="sub" style={{ marginTop: space.s1 }}>{`${s.car.chassis}, ${s.car.paint}. ${welcome(s)}`}</T>
    </View>
  );

  return (
    <Screen title="My car" barTitle={s.car.name} head={head}>
      <Opening width={col + 2 * space.margin} />

      <Group style={{ marginTop: space.s3 }}>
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
    </Screen>
  );
});

/** The car from the front three-quarter, whole, full bleed: the photograph is part of the ground of the screen,
   dissolving into it above and below (and at the sides on wide screens).  It settles once on arrival and dissolves into the next car when the car changes;
   it never moves with the scroll. */
function Opening({ width: P }: { width: number }) {
  const skin = useSkin();
  const { c, reduceMotion } = usePrefs();
  const { width: W } = useWindowDimensions();
  const h = Math.round(P * 0.625);
  const wide = W > P + 1;
  const open = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const [prev, setPrev] = useState<any>(null);
  const shown = useRef(skin.open);
  const swap = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!reduceMotion) Animated.timing(open, { toValue: 1, duration: 900, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: NATIVE }).start();
  }, []);
  useEffect(() => {
    if (shown.current === skin.open) return;
    const old = shown.current; shown.current = skin.open;
    if (reduceMotion) return;
    setPrev(old); swap.setValue(0);
    Animated.timing(swap, { toValue: 1, duration: 700, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: NATIVE }).start(() => setPrev(null));
  }, [skin.open]);
  const img = (src: any, opacity: any) => (
    <Animated.Image source={src} resizeMode="cover" accessibilityIgnoresInvertColors
      style={{ position: 'absolute', top: 0, left: 0, width: P, height: h, opacity }} />
  );
  const side = Math.round(P * 0.12);
  return (
    <View style={{ width: P, height: h, marginHorizontal: -space.margin, marginTop: space.s2 }}>
      <Animated.View style={{ position: 'absolute', top: 0, left: 0, width: P, height: h, opacity: open,
        transform: [{ scale: open.interpolate({ inputRange: [0, 1], outputRange: [1.03, 1] }) }] }}
        accessible accessibilityRole="image" accessibilityLabel={skin.openAlt}>
        {prev ? img(prev, 1) : null}
        {img(skin.open, swap)}
      </Animated.View>
      <Svg width={P} height={h + 2} style={{ position: 'absolute', top: -1, left: 0 }} pointerEvents="none">
        <Defs>
          <LinearGradient id="openT" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c.bg} stopOpacity={1} /><Stop offset="1" stopColor={c.bg} stopOpacity={0} /></LinearGradient>
          <LinearGradient id="openB" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c.bg} stopOpacity={0} /><Stop offset="0.6" stopColor={c.bg} stopOpacity={0.72} /><Stop offset="1" stopColor={c.bg} stopOpacity={1} /></LinearGradient>
          <LinearGradient id="openL" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={c.bg} stopOpacity={1} /><Stop offset="1" stopColor={c.bg} stopOpacity={0} /></LinearGradient>
          <LinearGradient id="openR" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={c.bg} stopOpacity={0} /><Stop offset="1" stopColor={c.bg} stopOpacity={1} /></LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={P} height={h * 0.2 + 1} fill="url(#openT)" />
        <Rect x={0} y={h * 0.7 + 1} width={P} height={h * 0.3 + 1} fill="url(#openB)" />
        {wide ? <Rect x={0} y={0} width={side} height={h + 2} fill="url(#openL)" /> : null}
        {wide ? <Rect x={P - side} y={0} width={side} height={h + 2} fill="url(#openR)" /> : null}
      </Svg>
    </View>
  );
}
