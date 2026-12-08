/* Your car: what is true of this car beyond its state. The photographs of its own shoot, how it was made
   (paint, interior, controls), its specification and its care with the atelier. Less urgent than Overview, Charge, Climate and Battery,
   so it comes last in the tab bar. */
import { Image, Linking, useWindowDimensions, View } from 'react-native';
import { useSkin } from '../../ui/actions';
import { distN, distU } from '../../ui/format';
import { Gallery } from '../../ui/Gallery';
import { Chevron, DataRow, Group, Row, Section } from '../../ui/kit';
import { usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { size, space } from '../../ui/theme';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

export default liveWhileInView(function YourCar() {
  const { state: s } = useVehicle();
  const { prefs } = usePrefs();
  const { width } = useWindowDimensions();
  const skin = useSkin();
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;

  return (
    <Screen title="Your car" lead={`${s.car.name}, ${s.car.chassis}, ${s.car.paint}`}>
      <Section title="Photographs" style={{ marginTop: space.s4 }}>
        <Gallery photos={skin.gallery} width={col} />
      </Section>

      <Section title={`The making of ${s.car.name}`}>
        <Group>
          <View style={{ width: '100%', aspectRatio: 4 / 3, overflow: 'hidden' }}>
            <Image source={skin.interior} resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
              accessibilityLabel={`The interior of ${s.car.name}: ${skin.interiorText.toLowerCase()}`} />
          </View>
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
            <Row label="Book with the atelier" detail="Service, assistance and questions about your car" onPress={() => Linking.openURL('https://totemautomobili.com')}>
              <Chevron />
            </Row>
          </Group>
        </Section>
      ) : null}
    </Screen>
  );
})
