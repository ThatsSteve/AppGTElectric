/* Drive: the screen the app opens on, a dashboard to keep beside the wheel (owner, 9 December 2026). It fills the
   screen of the phone, without scrolling: the speed dial, the current dial (power to the right, regeneration to the
   left), the car's own start button, gear selector and drive mode selector as the car reports them, and the charge
   of the battery. The drive mode selector opens the drive modes, and so does the key under the panel; the readings
   of second rank open on request beside it. */
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BatteryBar, GEAR_NAME, GearSlot, ModeDial, StartDial } from '../../ui/controls';
import { current, deg, fix, isolation, modeName, speedN, speedU } from '../../ui/format';
import { AmpGauge, dialH, SpeedGauge } from '../../ui/gauges';
import { NATIVE, tick } from '../../ui/haptics';
import { Button, DataRow, Group } from '../../ui/kit';
import { Enter, Stage } from '../../ui/parts';
import { OnPhoto, usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { size, space } from '../../ui/theme';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

export default liveWhileInView(function Drive() {
  const { state: s } = useVehicle();
  const { prefs, reduceMotion } = usePrefs();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scroll = useRef<any>(null);
  const [more, setMore] = useState(false);
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;
  /* What the screen leaves between the top bar and the tab bar goes to the panel; inside it the two dials take what
     the controls and the battery leave, so the whole dashboard is in view on any phone. */
  const room = height - insets.top - size.topBar - insets.bottom - size.tabBar - space.s6 - size.button - space.s3;
  const short = room < 520;
  const K = Math.round(Math.min(112, (col - 2 * space.s3) * (short ? 0.24 : 0.27)));
  const gap = short ? space.s3 : space.s4;
  const fixed = 2 * gap + space.s2 + (K + 30) + gap + 30 + gap;
  const D = Math.round(Math.max(160, Math.min(col - space.s4, 360, (room - fixed) / 1.58)));
  const iso = isolation(s);
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) { a.setValue(more ? 1 : 0); return; }
    Animated.timing(a, { toValue: more ? 1 : 0, duration: 300, useNativeDriver: NATIVE }).start();
    if (more) setTimeout(() => scroll.current?.scrollTo({ y: dialH(D) * 2 + K, animated: true }), 60);
  }, [more]);

  return (
    <Screen title="Drive" head={<View />} tight scrollRef={scroll}>
      <OnPhoto>
        <Stage>
          <View style={{ paddingTop: gap, paddingBottom: gap }}>
            <Enter index={0}><SpeedGauge s={s} size={D} /></Enter>
            <View style={{ height: space.s2 }} />
            <Enter index={1}><AmpGauge s={s} size={D} /></Enter>
            <Enter index={2} style={{ flexDirection: 'row', justifyContent: 'space-evenly', marginTop: gap }}>
              <StartDial on={s.on} size={K} />
              <GearSlot gear={s.gear} size={K} />
              <ModeDial mode={s.drive.mode} name={s.drive.mode === 'efficiency' ? 'Efficiency' : modeName(s)} size={K} onPress={() => router.push('/modes')} />
            </Enter>
            <Enter index={3} style={{ marginTop: gap, marginHorizontal: space.s5 }}>
              <BatteryBar soc={s.soc} charging={s.charger.status === 'charging'} />
            </Enter>
          </View>
        </Stage>
      </OnPhoto>

      <View style={{ flexDirection: 'row', gap: space.s3, marginTop: space.s3 }}>
        <Button label="Drive modes" onPress={() => { tick(); router.push('/modes'); }} />
        <Button label={more ? 'Hide readings' : 'Live readings'} onPress={() => { tick(); setMore(m => !m); }} />
      </View>
      {more ? (
        <Animated.View style={{ marginTop: space.s3, opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) }] }}>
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
        </Animated.View>
      ) : null}
    </Screen>
  );
});
