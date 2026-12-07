/* Drive: the car on the road, live and read only. At the top the three things the driver's own gauges show:
   the gear, the speed and the current of the pack, which tells power drawn from regeneration recovered.
   Below, the drive mode with the power and regeneration it allows, then the last half minute of readings. */
import { View } from 'react-native';
import { CurrentChart, Gears, meterOf, PowerMeter } from '../../ui/drive';
import { current, driving, fix, modeName, speedN, speedU } from '../../ui/format';
import { DataRow, Group, Section, Share, T } from '../../ui/kit';
import { Stage } from '../../ui/parts';
import { usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { space } from '../../ui/theme';
import { useVehicle } from '../../vehicle/VehicleProvider';

export default function Drive() {
  const { state: s } = useVehicle();
  const { prefs } = usePrefs();
  const m = meterOf(s);
  const efficiency = s.drive.mode === 'efficiency';
  const lead = driving(s) ? `On the road in ${modeName(s)} mode` : s.charger.status === 'charging' ? 'In P while charging' : 'In P, parked';

  return (
    <Screen title="Drive" lead={lead}>
      <Stage style={{ marginTop: space.s5 }}>
        <View style={{ paddingTop: space.s5, paddingHorizontal: space.margin, paddingBottom: space.s5 }}>
          <Gears gear={s.gear} big />
          <View style={{ alignItems: 'center', marginTop: space.s5 }} accessible accessibilityLabel={`${speedN(s.speedKmh, prefs)} ${speedU(prefs)}`}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
              <T v="hero">{speedN(s.speedKmh, prefs)}</T>
              <T v="unit" style={{ marginLeft: space.s1 }}>{speedU(prefs)}</T>
            </View>
          </View>
          <View style={{ marginTop: space.s6 }}>
            <PowerMeter {...m} charging={s.charger.status === 'charging'} />
          </View>
        </View>
      </Stage>

      <Section title={`${modeName(s)} mode`}
        note={efficiency
          ? 'The mode is chosen in the car. In Advanced Efficiency the driver sets power and regeneration from the car; the app shows what is set.'
          : 'The mode is chosen in the car. Dynamic and Normal use the power and regeneration set by Totem; Advanced Efficiency lets the driver set both.'}>
        <Group>
          <Share label="Power" pct={s.drive.powerPct} detail={`Up to ${fix(m.powerModeA)} A from the battery`} />
          <Share label="Regeneration" pct={s.drive.regenPct} detail={`Up to ${fix(m.regenModeA)} A back into the battery when the pedal is released`} />
        </Group>
      </Section>

      <Section title="Live readings">
        <Group>
          {driving(s) ? <CurrentChart history={s.historyA} /> : null}
          <DataRow label="Speed" value={speedN(s.speedKmh, prefs)} unit={speedU(prefs)} />
          <DataRow label="Gear" value={s.gear} />
          <DataRow label="Current" value={fix(Math.abs(s.packA))} unit="A" extra={current(s)} />
          <DataRow label="Battery power" value={fix(Math.abs((s.packV * s.packA) / 1000), 1)} unit="kW" extra={current(s)} />
          <DataRow label="Pack voltage" value={fix(s.packV, 1)} unit="V" />
          <DataRow label="Battery" value={fix(s.soc)} unit="%" />
        </Group>
      </Section>
    </Screen>
  );
}
