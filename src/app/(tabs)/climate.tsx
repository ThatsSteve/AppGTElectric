/* Climate, commanded from the app (owner, 9 December 2026). One half dial: red to the left for the heater (Heat 1
   at half the way, Heat 2 at the end), blue to the right for the A/C, at the foot the air the A/C gives (25° at no
   power, 16° at full power) or the level of the heater. Under it the controls, each saying what it does: the
   heater, off or on one of its two levels; the A/C, on or off; with the A/C on, its power opens under it. The
   heater and the A/C are one choice, as the single needle of the dial says: switching one on switches the other
   off. No line under the title: the dial says what is set. */
import { useWindowDimensions, View } from 'react-native';
import { Reveal } from '../../ui/controls';
import { ClimateGauge, dialH } from '../../ui/gauges';
import { Group, Segmented, Stepper, SwitchRow, T } from '../../ui/kit';
import { Enter, Stage } from '../../ui/parts';
import { OnPhoto } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { size, space } from '../../ui/theme';
import { Heat } from '../../vehicle/types';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

const AC_STEP = 5;
const HEAT_WORD = ['Off', 'On, level 1', 'On, level 2'];

export default liveWhileInView(function Climate() {
  const { state: s, client } = useVehicle();
  const { width, height } = useWindowDimensions();
  const k = s.climate;
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;
  let D = Math.round(Math.min(col - space.s4, 400));
  while (D > 236 && dialH(D) > height - 590) D -= 2;

  return (
    <Screen title="Climate">
      <OnPhoto>
        <Stage>
          <Enter style={{ paddingVertical: space.s4 }}><ClimateGauge s={s} size={D} /></Enter>
        </Stage>
      </OnPhoto>

      <Enter index={1}>
        <Group style={{ marginTop: space.s3 }}>
          <View style={{ padding: space.s3, gap: space.s3 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginHorizontal: space.s1 }}>
              <T>Heater</T><T v="sub">{HEAT_WORD[k.heat]}</T>
            </View>
            <Segmented big label="Heater" value={k.heat} onChange={v => { if (v && k.ac) client.setAc(false); client.setHeat(v as Heat); }} options={[[0, 'Off'], [1, 'Heat 1'], [2, 'Heat 2']] as const} />
          </View>
          <View>
            <SwitchRow label="A/C" detail={k.ac ? 'Cooling, set its power below' : k.heat ? 'Switching on turns the heater off' : 'Switch on to cool the cabin'} on={k.ac} onChange={v => { if (v && k.heat) client.setHeat(0); client.setAc(v); }} />
            <Reveal open={k.ac}>
              <T style={{ marginHorizontal: space.margin, marginTop: space.s2 }}>A/C power</T>
              <Stepper label="A/C power" value={`${k.acPowerPct}`} unit="%" canDown={k.ac && k.acPowerPct > 0} canUp={k.ac && k.acPowerPct < 100}
                onStep={d => client.setAcPower(k.acPowerPct + d * AC_STEP)} />
            </Reveal>
          </View>
        </Group>
      </Enter>
    </Screen>
  );
});
