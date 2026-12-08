/* Climate, as it is set on the car's own dashboard, read only. The stage is the climate plate of the car, a
   render of the real part: the temperature knob on its arc, the fan knob on its marks, the A/C lever in the
   position the car reports. Under the stage, the power of the A/C and the same facts in words. The climate is set
   in the car: the app shows it, it sends nothing. */
import { useWindowDimensions, View } from 'react-native';
import { climateLine, deg } from '../../ui/format';
import { DataRow, Group, Roll, Section, Share, T } from '../../ui/kit';
import { ClimatePlate } from '../../ui/cad';
import { Stage } from '../../ui/parts';
import { usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { size, space } from '../../ui/theme';
import { TARGET_MAX, TARGET_MIN } from '../../vehicle/types';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

export default liveWhileInView(function Climate() {
  const { state: s } = useVehicle();
  const { prefs } = usePrefs();
  const { width } = useWindowDimensions();
  const k = s.climate;
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;
  const W = Math.min(col - 2 * space.s2, 520);

  return (
    <Screen title="Climate" lead={climateLine(s, prefs)}>
      <Stage style={{ marginTop: space.s5 }}>
        <View style={{ alignItems: 'center', paddingTop: space.s3 }} accessible accessibilityRole="image"
          accessibilityLabel={`The climate plate of the car. Temperature knob at ${deg(k.targetC, prefs)}, A/C ${k.ac ? 'on' : 'off'}${k.ac ? ` at ${k.acPowerPct} percent` : ''}`}>
          <ClimatePlate width={W} temp={k.targetC} tempMin={TARGET_MIN} tempMax={TARGET_MAX} ac={k.ac} fanPct={k.ac ? k.acPowerPct : 0} />
        </View>
        <View style={{ alignItems: 'center', marginTop: space.s4, marginBottom: space.s5 }}>
          <Roll value={deg(k.targetC, prefs)} v="fig" />
          <T v="sub">Set on the dashboard</T>
        </View>
      </Stage>

      <Section title="As set in the car"
        note="The heater warms the cabin to the temperature on the knob. The A/C cools and dries the air at the power shown, also while the heater works, so the glass stays clear. The climate is set from the dashboard, and the car runs it while it is on.">
        <Group>
          <DataRow label="Heater" value={k.heater ? 'On' : 'Off'} />
          <DataRow label="A/C" value={k.ac ? 'On' : 'Off'} />
          <DataRow label="Temperature" value={deg(k.targetC, prefs)} />
          <Share label="A/C power" pct={k.acPowerPct} />
        </Group>
      </Section>
    </Screen>
  );
})
