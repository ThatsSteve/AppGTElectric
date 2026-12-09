/* Drive: the screen the app opens on, to keep beside the wheel (owner, 9 December 2026). On one dark panel, without
   scrolling: the speed porthole, the current porthole (power to the right, regeneration to the left), the three
   controls as the car reports them (start button, gear, drive mode) and the charge of the battery. Touching the
   drive mode opens the settings of the modes. The readings of second rank open on request below. */
import { router } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';
import { BatteryBar, Disclosure, GEAR_NAME, GearSlot, ModeDial, StartDial } from '../../ui/controls';
import { current, deg, driveLine, fix, greeting, isolation, modeName, speedN, speedU } from '../../ui/format';
import { AmpGauge, SpeedGauge } from '../../ui/gauges';
import { DataRow, Group, T } from '../../ui/kit';
import { Stage } from '../../ui/parts';
import { OnPhoto, usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { size, space } from '../../ui/theme';
import { VehicleState } from '../../vehicle/types';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

export default liveWhileInView(function Drive() {
  const { state: s } = useVehicle();
  const { prefs } = usePrefs();
  const { width, height } = useWindowDimensions();
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;
  /* the two portholes share what the height leaves, so the panel ends above the tab bar on a short phone too */
  const D = Math.round(Math.max(190, Math.min(300, col * 0.8, (height - 470) / 1.38)));
  const K = Math.round(Math.min(92, (col - 2 * space.s3) * 0.24));
  const iso = isolation(s);

  return (
    <Screen title="Drive" head={<Head s={s} />}>
      <OnPhoto>
        <Stage style={{ marginTop: space.s3 }}>
          <View style={{ paddingTop: space.s4, paddingBottom: space.s4 }}>
            <SpeedGauge s={s} size={D} />
            <View style={{ height: space.s2 }} />
            <AmpGauge s={s} size={D} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-evenly', marginTop: space.s4 }}>
              <StartDial on={s.on} size={K} />
              <GearSlot gear={s.gear} size={K} />
              <ModeDial mode={s.drive.mode} name={s.drive.mode === 'efficiency' ? 'Efficiency' : modeName(s)} size={K} onPress={() => router.push('/modes')} />
            </View>
            <View style={{ marginTop: space.s4, marginHorizontal: space.s5 }}>
              <BatteryBar soc={s.soc} charging={s.charger.status === 'charging'} />
            </View>
          </View>
        </Stage>
      </OnPhoto>

      <Disclosure title="Live readings" style={{ marginTop: space.s3 }}>
        <Group>
          <DataRow label="400 V stop button" value={s.hv ? 'On' : 'Off'} />
          <DataRow label="Motor temperature" value={deg(s.motorC, prefs)} />
          <DataRow label="Battery temperature" value={deg(s.batteryC, prefs)} />
          <DataRow label="Isolation" value={iso.value} unit={iso.unit} extra={iso.word} />
          <DataRow label="Battery voltage" value={fix(s.packV)} unit="V" />
          <DataRow label="12 V battery voltage" value={fix(s.auxV, 1)} unit="V" />
          <DataRow label="Gear" value={GEAR_NAME[s.gear]} />
          <DataRow label="Speed" value={speedN(s.speedKmh, prefs)} unit={speedU(prefs)} />
          <DataRow label="Current" value={fix(Math.abs(s.packA))} unit="A" extra={current(s)} />
        </Group>
      </Disclosure>
      <T v="foot" style={{ marginTop: space.s5, textAlign: 'center' }}>{s.online ? 'Connected to the car, readings live' : `Last reading at ${new Date(s.updatedAt).toLocaleTimeString()}`}</T>
    </Screen>
  );
});

/** One line above the instruments: the greeting to the owner, and the state of the car beside it. */
function Head({ s }: { s: VehicleState }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: space.s3 }}>
      <T v="lead" tone="fg" accessibilityRole="header">{greeting(s)}</T>
      <T v="sub">{driveLine(s)}</T>
    </View>
  );
}
