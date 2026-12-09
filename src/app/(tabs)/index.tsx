/* Drive: the screen the app opens on, a dashboard to keep beside the wheel (owner, 9 December 2026). It fills the
   screen of the phone, without scrolling, and nothing contains it: the speed dial, the current dial (power to the
   right, regeneration to the left), the start button, the gear and the drive mode selector as the car reports
   them, on the ground of the screen. Under them two keys: the live readings and the drive modes, each a page of
   its own (the drive mode selector opens the modes too). The battery stays at the foot, where it is in Battery.
   Behind it all the light of the car: it rises when the car is switched on, while the dials wake and sweep their
   scales, and takes the colour of the mode, red in Dynamic, blue in Advanced Efficiency.
   Test only: in the demonstration Start, the gear and the drive mode answer the touch (app/README.md, Prove). */
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Easing, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BatteryBar, GearSlot, ModeDial, StartDial } from '../../ui/controls';
import { modeName } from '../../ui/format';
import { AmpGauge, dialH, SpeedGauge } from '../../ui/gauges';
import { NATIVE, tick } from '../../ui/haptics';
import { Button } from '../../ui/kit';
import { DriveLight, Enter } from '../../ui/parts';
import { usePrefs } from '../../ui/prefs';
import { BINNACLE, Engraving, Screws, useLook } from '../../ui/dash';
import { Screen } from '../../ui/Screen';
import { arrive, motion, size, space } from '../../ui/theme';
import { POWER_MAX_A, REGEN_MAX_A } from '../../vehicle/types';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

export default liveWhileInView(function Drive() {
  const { state: s, client } = useVehicle();
  const demo = 'demoSetGear' in client; // the simulated car: the controls answer the touch (test only)
  const sim = client as any;
  const { reduceMotion } = usePrefs();
  const look = useLook();
  /* Dashboard graphic: the binnacles stand 8 px out of the dials, and the controls sit on a plate with its screws
     and the car's number engraved; that room is taken from the dials, so the screen still needs no scrolling. */
  const plateTop = look.dash ? 22 : 0, plateFoot = look.dash ? space.s2 : 0;
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;
  /* What the screen leaves between the top bar and the battery goes to the dashboard and the two keys; the two dials
     take what the controls leave, so the whole dashboard is in view on any phone. */
  const below = Math.max(10, insets.bottom - 6) + size.tabBar + space.s2 + size.dock + space.s3;
  const room = height - insets.top - size.topBar - below - size.hit - space.s3;
  const short = room < 470;
  const gap = short ? space.s2 : space.s4;
  const K = Math.round(Math.min(124, (col - 2 * space.s3) * (short ? 0.23 : 0.3))); // three controls across, as large as the column allows
  /* between the two dials: the box of each already holds air above its top numeral and under its unit, so a small
     step is enough; what it saves goes to the size of the dials (round 17) */
  const between = space.s2;
  const fixed = gap + between + gap + K + 36 + (look.dash ? BINNACLE + plateTop + plateFoot + 2 * 2 : 0);
  /* the dials take the whole width of the phone, a few pixels from its edges (round 17), beyond the margin of the
     text; in the Dashboard graphic their binnacle stands 8 px out of them, so they leave room for it */
  const edge = look.dash ? BINNACLE + space.s1 : space.s2;
  let D = Math.round(Math.min(width - 2 * edge, 440));
  while (D > 150 && 2 * dialH(D) + fixed > room) D -= 2;
  /* what is left over on a tall phone opens the dashboard up evenly, so it reaches the keys */
  const air = Math.max(0, Math.min(28, (room - 2 * dialH(D) - fixed) / 4));
  /* the dials wake with the car: dim while it is off, full when it is on */
  const wake = useRef(new Animated.Value(s.on ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) { wake.setValue(s.on ? 1 : 0); return; }
    Animated.timing(wake, { toValue: s.on ? 1 : 0, duration: s.on ? motion.show : motion.move, easing: arrive, useNativeDriver: NATIVE }).start();
  }, [s.on, reduceMotion]);

  return (
    <Screen title="Drive" head={<View />} tight backdrop={<DriveLight on={s.on} mode={s.drive.mode} level={-s.packA >= 0 ? -s.packA / POWER_MAX_A : -s.packA / REGEN_MAX_A} />} dock={<BatteryBar soc={s.soc} charging={s.charger.status === 'charging'} />}>
      <View style={{ paddingTop: air + (look.dash ? BINNACLE : 0) }}>
        <Animated.View style={{ opacity: wake.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }}>
          <Enter index={0}><SpeedGauge s={s} size={D} wake={s.on} /></Enter>
          <View style={{ height: between + air }} />
          <Enter index={1}><AmpGauge s={s} size={D} wake={s.on} /></Enter>
        </Animated.View>
        <Enter index={2} style={[{ marginTop: gap + air, marginBottom: gap + air }, look.dash ? { borderRadius: 18, paddingTop: plateTop, paddingBottom: plateFoot, paddingHorizontal: 3, ...look.plate(2) } : null]}>
          {look.dash ? <View style={{ position: 'absolute', top: 5, left: 0, right: 0 }}><Engraving chassis={s.car.chassis} /></View> : null}
          <Screws inset={6} size={9} />
          <View style={{ flexDirection: 'row', justifyContent: look.dash ? 'space-around' : 'space-between' }}>
          <StartDial on={s.on} size={K} onPress={demo ? () => sim.demoSetUse(s.on ? 'parked' : 'driving') : undefined} />
          <GearSlot gear={s.gear} size={K} onPress={demo && s.on ? () => sim.demoSetGear(({ D: 'N', N: 'R', R: 'D' } as const)[s.gear]) : undefined} />
          <ModeDial mode={s.drive.mode} name={s.drive.mode === 'efficiency' ? 'Efficiency' : modeName(s)} size={K} demo={demo}
            onPress={() => demo ? sim.demoSetMode(({ dynamic: 'normal', normal: 'efficiency', efficiency: 'dynamic' } as const)[s.drive.mode]) : router.push('/modes')} />
          </View>
        </Enter>
      </View>

      <View style={{ flexDirection: 'row', gap: space.s3 }}>
        <Button slim din label="Live readings" onPress={() => { tick(); router.push('/readings'); }} />
        <Button slim din label="Drive modes" onPress={() => { tick(); router.push('/modes'); }} />
      </View>
    </Screen>
  );
});
