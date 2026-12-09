/* Drive: the screen the app opens on, a dashboard to keep beside the wheel (owner, 9 December 2026). It fills the
   screen of the phone, without scrolling: the speed dial, the current dial (power to the right, regeneration to the
   left), the start button, the gear selector and the drive mode selector as the car reports them. Under the panel
   two keys: the readings of second rank, which open on request, and the drive modes (the drive mode selector opens
   them too). The battery stays at the foot, where it is in Battery. The stage takes a red light in Dynamic and a
   blue one in Advanced Efficiency. In the demonstration Start, the gear and the drive mode answer the touch. */
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BatteryBar, GEAR_NAME, GearSlot, ModeDial, Reveal, StartDial } from '../../ui/controls';
import { current, deg, fix, isolation, modeName, speedN, speedU } from '../../ui/format';
import { AmpGauge, COLD, dialH, HOT, SpeedGauge } from '../../ui/gauges';
import { tick } from '../../ui/haptics';
import { Button, DataRow, Group } from '../../ui/kit';
import { Enter, Stage } from '../../ui/parts';
import { OnPhoto, usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { size, space } from '../../ui/theme';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

export default liveWhileInView(function Drive() {
  const { state: s, client } = useVehicle();
  const demo = 'demoSetGear' in client; // the simulated car: the controls answer the touch
  const sim = client as any;
  const { prefs } = usePrefs();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scroll = useRef<any>(null);
  const [more, setMore] = useState(false);
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;
  /* What the screen leaves between the top bar and the battery goes to the panel and the two keys; inside the panel
     the two dials take what the controls leave, so the whole dashboard is in view on any phone. */
  const below = Math.max(10, insets.bottom - 6) + size.tabBar + space.s2 + size.dock + space.s4;
  const room = height - insets.top - size.topBar - below - size.hit - space.s3;
  const short = room < 470;
  const gap = short ? space.s2 : space.s4;
  const K = Math.round(Math.min(104, (col - 2 * space.s3) * (short ? 0.2 : 0.26)));
  const fixed = 2 * gap + space.s6 + gap + K + 30;
  let D = Math.round(Math.min(col - space.s4, 400));
  while (D > 150 && 2 * dialH(D) + fixed > room) D -= 2;
  /* what is left over on a tall phone opens the panel up evenly, so the dashboard reaches the keys */
  const air = Math.max(0, Math.min(26, (room - 2 * dialH(D) - fixed) / 5));
  useEffect(() => { if (more) setTimeout(() => scroll.current?.scrollTo({ y: room * 0.75, animated: true }), 120); }, [more]);
  const iso = isolation(s);

  return (
    <Screen title="Drive" head={<View />} tight scrollRef={scroll} dock={<BatteryBar soc={s.soc} charging={s.charger.status === 'charging'} />}>
      <OnPhoto>
        <Stage tint={s.drive.mode === 'dynamic' ? HOT : s.drive.mode === 'efficiency' ? COLD : null}>
          <View style={{ paddingTop: gap + air, paddingBottom: gap + air }}>
            <Enter index={0}><SpeedGauge s={s} size={D} /></Enter>
            <View style={{ height: space.s6 + 2 * air }} />
            <Enter index={1}><AmpGauge s={s} size={D} /></Enter>
            <Enter index={2} style={{ flexDirection: 'row', justifyContent: 'space-evenly', marginTop: gap + air }}>
              <StartDial on={s.on} size={K} onPress={demo ? () => sim.demoSetUse(s.on ? 'parked' : 'driving') : undefined} />
              <GearSlot gear={s.gear} size={K} onPress={demo && s.on ? () => sim.demoSetGear(({ D: 'N', N: 'R', R: 'D' } as const)[s.gear]) : undefined} />
              <ModeDial mode={s.drive.mode} name={s.drive.mode === 'efficiency' ? 'Efficiency' : modeName(s)} size={K} demo={demo}
                onPress={() => demo ? sim.demoSetMode(({ dynamic: 'normal', normal: 'efficiency', efficiency: 'dynamic' } as const)[s.drive.mode]) : router.push('/modes')} />
            </Enter>
          </View>
        </Stage>
      </OnPhoto>

      <View style={{ flexDirection: 'row', gap: space.s3, marginTop: space.s3 }}>
        <Button slim label={more ? 'Hide readings' : 'Live readings'} onPress={() => { tick(); setMore(m => !m); }} />
        <Button slim label="Drive modes" onPress={() => { tick(); router.push('/modes'); }} />
      </View>
      <Reveal open={more}>
        <View style={{ paddingTop: space.s3 }}>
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
        </View>
      </Reveal>
    </Screen>
  );
});
