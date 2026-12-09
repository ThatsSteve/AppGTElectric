/* Climate, commanded from the app (owner, 9 December 2026). One half dial on the ground of the screen: red to the
   left for the heater (Heat 1 at half the way, Heat 2 at the end), blue to the right for the A/C, at the foot the
   air the A/C gives (25° at no power, 16° at full power) or the level of the heater; the figure keeps its size and
   rolls like a counter. Under it the controls: the heater, off or on one of its two levels (the chosen key says
   it, no words beside); the A/C, the knob of the car, drawn; its power, always in its place and live once the A/C
   is on, in degrees of air with the share of power under it, its keys stepping for as long as they are held. The
   heater and the A/C are one choice, as the single needle of the dial says: switching one on switches the other
   off. The dial can be set with a finger too: sliding along it to the left chooses the heater's level, to the
   right the A/C's power, at the top everything off; each step clicks. */
import { useRef } from 'react';
import { PanResponder, useWindowDimensions, View } from 'react-native';
import { AcKnob } from '../../ui/controls';
import { deg1 } from '../../ui/format';
import { tick } from '../../ui/haptics';
import { usePrefs } from '../../ui/prefs';
import { BINNACLE, useLook } from '../../ui/dash';
import { ClimateGauge, dialH } from '../../ui/gauges';
import { Group, Segmented, Stepper, T } from '../../ui/kit';
import { Enter } from '../../ui/parts';
import { Screen } from '../../ui/Screen';
import { size, space } from '../../ui/theme';
import { AC_COLD_C, AC_WARM_C, Heat } from '../../vehicle/types';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

const AC_STEP = 5;

export default liveWhileInView(function Climate() {
  const { state: s, client } = useVehicle();
  const { width, height } = useWindowDimensions();
  const k = s.climate;
  const look = useLook();
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;
  /* the dial takes the whole width of the phone, a few pixels from its edges (round 17), with room for the binnacle
     of the Dashboard graphic */
  let D = Math.round(Math.min(width - 2 * (look.dash ? BINNACLE + space.s1 : space.s2), 440));
  while (D > 240 && dialH(D) > height - 600) D -= 2;
  /* the air the A/C would give at the power it is set to, shown dimmed while it is off */
  const airSet = AC_WARM_C - ((AC_WARM_C - AC_COLD_C) * k.acPowerPct) / 100;
  const { prefs } = usePrefs();
  const setHeat = (h: Heat) => { if (h && k.ac) client.setAc(false); client.setHeat(h); };
  const setAc = (on: boolean) => { if (on && k.heat) client.setHeat(0); client.setAc(on); };

  /* the finger on the dial: its angle from the centre of the half circle, -90° (left) to 90° (right) */
  const box = useRef<any>(null), origin = useRef({ x: 0, y: 0 }), last = useRef('');
  const now = useRef(k); now.current = k;
  const dRef = useRef(D); dRef.current = D;
  const apply = (px: number, py: number) => {
    const dx = px - origin.current.x, dy = origin.current.y - py;
    const a = Math.max(-90, Math.min(90, (Math.atan2(dx, Math.max(dy, 0.001)) * 180) / Math.PI));
    const kk = now.current;
    const step = a <= -67.5 ? 'h2' : a <= -22.5 ? 'h1' : a < 4 ? 'off' : `ac${Math.max(5, Math.min(100, Math.round((a / 90) * 20) * 5))}`;
    if (step === last.current) return;
    last.current = step; tick();
    if (step === 'h2' || step === 'h1') { if (kk.ac) client.setAc(false); client.setHeat(step === 'h2' ? 2 : 1); }
    else if (step === 'off') { if (kk.heat) client.setHeat(0); if (kk.ac) client.setAc(false); }
    else { if (kk.heat) client.setHeat(0); if (!kk.ac) client.setAc(true); client.setAcPower(parseInt(step.slice(2), 10)); }
  };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 4,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: e => {
      const { pageX, pageY } = e.nativeEvent; last.current = '';
      box.current?.measure((_x: number, _y: number, w: number, _h: number, px: number, py: number) => { origin.current = { x: px + w / 2, y: py + dRef.current / 2 }; apply(pageX, pageY); });
    },
    onPanResponderMove: e => apply(e.nativeEvent.pageX, e.nativeEvent.pageY)
  })).current;

  return (
    <Screen title="Climate">
      <Enter style={{ paddingTop: space.s2, paddingBottom: space.s4 }}>
        <View ref={box} {...pan.panHandlers} accessible accessibilityRole="adjustable" accessibilityLabel="Climate dial. Slide left for the heater, right for the A/C"
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={e => {
            const up = e.nativeEvent.actionName === 'increment';
            if (k.heat) setHeat((up ? k.heat - 1 : Math.min(2, k.heat + 1)) as Heat);
            else if (k.ac) { if (up) client.setAcPower(Math.min(100, k.acPowerPct + AC_STEP)); else if (k.acPowerPct <= AC_STEP) setAc(false); else client.setAcPower(k.acPowerPct - AC_STEP); }
            else if (up) setAc(true); else setHeat(1);
          }}>
          <ClimateGauge s={s} size={D} />
        </View>
      </Enter>

      <Enter index={1}>
        <Group style={{ marginTop: space.s2 }}>
          <View style={{ padding: space.s3, gap: space.s3 }}>
            <T style={{ marginHorizontal: space.s1 }}>Heater</T>
            <Segmented big din label="Heater" value={k.heat} onChange={v => setHeat(v as Heat)} options={[[0, 'Off'], [1, 'Heat 1'], [2, 'Heat 2']] as const} />
          </View>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingLeft: space.margin, paddingRight: space.s2, paddingVertical: space.s2 }}>
              <View style={{ flex: 1 }}>
                <T>A/C</T>
                <T v="sub">{k.ac ? 'Cooling the cabin' : k.heat ? 'Turning it on turns the heater off' : 'Turn the knob to cool the cabin'}</T>
              </View>
              <AcKnob on={k.ac} onChange={setAc} />
            </View>
            <Stepper title="A/C power" label="A/C power" disabled={!k.ac} value={deg1(k.ac && k.airC !== null ? k.airC : airSet, prefs)} under={`${k.acPowerPct}% power`}
              canDown={k.acPowerPct > AC_STEP} canUp={k.acPowerPct < 100} onStep={d => client.setAcPower(k.acPowerPct + d * AC_STEP)} />
          </View>
        </Group>
      </Enter>
    </Screen>
  );
});
