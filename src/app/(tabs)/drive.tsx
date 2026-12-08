/* Drive: the car on the road, live and read only. At the top the car's own instruments, large: the dial with the
   speed and the pack current (power up to 1100 A, regeneration up to 200 A), the gear selector (R N D) and the drive
   mode selector (D N A). Then the readings the owner asked for in this order: gear, current, isolation of the high
   voltage, then speed, battery power and pack voltage. Below, the drive mode with the power and regeneration it
   allows and the last half minute of current. */
import { useWindowDimensions, View } from 'react-native';
import { CurrentChart, Dial, GEAR_NAME, GEAR_STOPS, MODE_STOPS, Selector } from '../../ui/drive';
import { current, driving, fix, isolation, modeName, speedN, speedU } from '../../ui/format';
import { DataRow, Group, Section, Share } from '../../ui/kit';
import { Stage } from '../../ui/parts';
import { usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { size, space } from '../../ui/theme';
import { POWER_MAX_A, REGEN_MAX_A } from '../../vehicle/types';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

export default liveWhileInView(function Drive() {
  const { state: s } = useVehicle();
  const { prefs } = usePrefs();
  const { width } = useWindowDimensions();
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;
  const dial = Math.min(320, col - 2 * space.s3), sel = Math.min(120, Math.round(col * 0.32));
  const lead = !s.on ? 'Switched off, in neutral' : s.gear === 'N' ? 'Switched on, in neutral' : s.gear === 'R' ? 'Switched on, in reverse' : `On the road in ${modeName(s)} mode`;
  const iso = isolation(s);
  const efficiency = s.drive.mode === 'efficiency';

  return (
    <Screen title="Drive" lead={lead}>
      <Stage style={{ marginTop: space.s5 }}>
        <View style={{ paddingTop: space.s5, paddingHorizontal: space.s3, paddingBottom: space.s5 }}>
          <Dial s={s} size={dial} speed={speedN(s.speedKmh, prefs)} speedUnit={speedU(prefs)} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-evenly', marginTop: space.s4 }}>
            <Selector control="gear" value={s.gear} stops={GEAR_STOPS} label="Gear" name={GEAR_NAME[s.gear]} size={sel} />
            <Selector control="mode" value={s.drive.mode} stops={MODE_STOPS} label="Mode" name={efficiency ? 'Efficiency' : modeName(s)} size={sel} />
          </View>
        </View>
      </Stage>

      <Section title="Live readings">
        <Group>
          <DataRow label="Gear" value={GEAR_NAME[s.gear]} />
          <DataRow label="Current" value={fix(Math.abs(s.packA))} unit="A" extra={current(s)} />
          <DataRow label="Isolation" value={iso.value} unit={iso.unit} extra={iso.word} />
          <DataRow label="Speed" value={speedN(s.speedKmh, prefs)} unit={speedU(prefs)} />
          <DataRow label="Battery power" value={fix(Math.abs((s.packV * s.packA) / 1000), 1)} unit="kW" extra={current(s)} />
          <DataRow label="Pack voltage" value={fix(s.packV, 1)} unit="V" />
        </Group>
      </Section>

      <Section title={`${modeName(s)} mode`}
        note={efficiency
          ? 'The mode is chosen in the car. In Advanced Efficiency the driver sets power and regeneration from the car; the app shows what is set.'
          : 'The mode is chosen in the car. Dynamic and Normal use the power and regeneration set by Totem; Advanced Efficiency lets the driver set both.'}>
        <Group>
          <Share label="Power" pct={s.drive.powerPct} detail={`Up to ${fix((POWER_MAX_A * s.drive.powerPct) / 100)} of ${POWER_MAX_A} A from the battery`} />
          <Share label="Regeneration" pct={s.drive.regenPct} detail={`Up to ${fix((REGEN_MAX_A * s.drive.regenPct) / 100)} of ${REGEN_MAX_A} A back into the battery when the pedal is released`} />
        </Group>
      </Section>

      {driving(s) ? (
        <Section title="The last half minute">
          <Group><CurrentChart history={s.historyA} /></Group>
        </Section>
      ) : null}
    </Screen>
  );
});
