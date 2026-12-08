/* Climate, as it is set on the car's own dashboard, read only. The stage repeats the climate panel of the
   GT Electric: the temperature knob over its cold and warm scale, and under it the heater and A/C toggles in the
   position the car reports. Under the stage, the power of the A/C and the same facts in words. The climate is set
   in the car: the app shows it, it sends nothing. */
import { useWindowDimensions, View } from 'react-native';
import { climateLine, deg } from '../../ui/format';
import { DataRow, Group, Roll, Section, Share, T, Toggle } from '../../ui/kit';
import { Knob } from '../../ui/Knob';
import { Stage } from '../../ui/parts';
import { usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { size, space } from '../../ui/theme';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

export default liveWhileInView(function Climate() {
  const { state: s } = useVehicle();
  const { prefs } = usePrefs();
  const { width } = useWindowDimensions();
  const k = s.climate;
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;
  const D = Math.min(col - 2 * space.s4, 320);

  return (
    <Screen title="Climate" lead={climateLine(s, prefs)}>
      <Stage style={{ marginTop: space.s5 }}>
        <View style={{ paddingTop: space.s4 }}>
          <Knob diameter={D} value={k.targetC} />
        </View>
        <View style={{ alignItems: 'center', marginTop: -space.s4 }}>
          <Roll value={deg(k.targetC, prefs)} v="fig" />
          <T v="sub">Set on the dashboard</T>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space.s9, marginTop: space.s5, marginBottom: space.s6 }}>
          <Lever label="HEATER" on={k.heater} a11y="Heater" />
          <Lever label="A/C" on={k.ac} a11y="Air conditioning" />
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

/** A toggle of the panel with its printed legend: the name above the lever, OFF below, as on the car. It shows the
   position of the switch in the car. */
function Lever({ label, on, a11y }: { label: string; on: boolean; a11y: string }) {
  return (
    <View accessible accessibilityLabel={`${a11y} ${on ? 'on' : 'off'}`} style={{ alignItems: 'center', minWidth: size.hit }}>
      <T v="caption" tone={on ? 'fg' : 'fg3'}>{label}</T>
      <Toggle on={on} size={size.lever} />
      <T v="caption" tone={on ? 'fg3' : 'fg'}>OFF</T>
    </View>
  );
}
