/* Climate, commanded from the app (owner, 9 December 2026). One dial: red to the left for the heater (level 1 at
   half the way, level 2 at the end), blue to the right for the A/C, in the middle the air the A/C gives (25° at no
   power, 16° at full power) or the level of the heater. Under it the three controls, large: heater off, 1 or 2;
   A/C on or off; power of the A/C. */
import { useWindowDimensions, View } from 'react-native';
import { climateLine } from '../../ui/format';
import { ClimateGauge } from '../../ui/gauges';
import { Group, Segmented, Stepper, SwitchRow, T } from '../../ui/kit';
import { Enter, Stage } from '../../ui/parts';
import { OnPhoto, usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { size, space } from '../../ui/theme';
import { Heat } from '../../vehicle/types';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

const AC_STEP = 5;

export default liveWhileInView(function Climate() {
  const { state: s, client } = useVehicle();
  const { prefs } = usePrefs();
  const { width, height } = useWindowDimensions();
  const k = s.climate;
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;
  const D = Math.round(Math.max(200, Math.min(col - space.s4, 360, (height - 520) / 0.79)));

  return (
    <Screen title="Climate" lead={climateLine(s, prefs)}>
      <OnPhoto>
        <Stage>
          <Enter style={{ paddingVertical: space.s4 }}><ClimateGauge s={s} size={D} /></Enter>
        </Stage>
      </OnPhoto>

      <Enter index={1}>
        <Group style={{ marginTop: space.s3 }}>
          <View style={{ padding: space.s3, gap: space.s2 }}>
            <T style={{ marginLeft: space.s1 }}>Heater</T>
            <Segmented big label="Heater" value={k.heat} onChange={v => client.setHeat(v as Heat)} options={[[0, 'Off'], [1, '1'], [2, '2']] as const} />
          </View>
          <SwitchRow label="A/C" on={k.ac} onChange={v => client.setAc(v)} />
          <View style={{ opacity: k.ac ? 1 : 0.45 }}>
            <T style={{ marginHorizontal: space.margin, marginTop: space.s3 }}>A/C power</T>
            <Stepper label="A/C power" value={`${k.acPowerPct}`} unit="%" canDown={k.ac && k.acPowerPct > 0} canUp={k.ac && k.acPowerPct < 100}
              onStep={d => client.setAcPower(k.acPowerPct + d * AC_STEP)} />
          </View>
        </Group>
      </Enter>
    </Screen>
  );
});
