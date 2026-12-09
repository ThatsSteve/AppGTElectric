/* Climate, commanded from the app (owner, 9 December 2026). One half dial: red to the left for the heater (Heat 1
   at half the way, Heat 2 at the end), blue to the right for the A/C, at the foot the air the A/C gives (25° at no
   power, 16° at full power) or the level of the heater. Under it the controls, each saying what it does: the
   heater, off or on one of its two levels; the A/C, on or off; with the A/C on, its power opens under it. The
   heater and the A/C are one choice, as the single needle of the dial says: switching one on switches the other
   off. No line under the title: the dial says what is set.
   The dial can be set with a finger too (owner, 9 December 2026): sliding along it to the left chooses the
   heater's level, to the right the A/C's power, at the top everything off; each step clicks. The A/C is Totem's
   own round switch, drawn larger; its power reads in degrees of air, the share of power under it. */
import { useRef } from 'react';
import { PanResponder, useWindowDimensions, View } from 'react-native';
import { AcSwitch, Reveal } from '../../ui/controls';
import { deg } from '../../ui/format';
import { tick } from '../../ui/haptics';
import { usePrefs } from '../../ui/prefs';
import { ClimateGauge, dialH } from '../../ui/gauges';
import { Group, Segmented, Stepper, T } from '../../ui/kit';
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
      <OnPhoto>
        <Stage>
          <Enter style={{ paddingVertical: space.s4 }}>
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
        </Stage>
      </OnPhoto>

      <Enter index={1}>
        <Group style={{ marginTop: space.s3 }}>
          <View style={{ padding: space.s3, gap: space.s3 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginHorizontal: space.s1 }}>
              <T>Heater</T><T v="sub">{HEAT_WORD[k.heat]}</T>
            </View>
            <Segmented big label="Heater" value={k.heat} onChange={v => setHeat(v as Heat)} options={[[0, 'Off'], [1, 'Heat 1'], [2, 'Heat 2']] as const} />
          </View>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingHorizontal: space.margin, paddingVertical: space.s3 }}>
              <View style={{ flex: 1 }}>
                <T>A/C</T>
                <T v="sub">{k.ac ? 'Cooling, set its power below' : k.heat ? 'Switching on turns the heater off' : 'Switch on to cool the cabin'}</T>
              </View>
              <T v="sub" style={{ minWidth: 26, textAlign: 'right' }}>{k.ac ? 'On' : 'Off'}</T>
              <AcSwitch on={k.ac} onChange={setAc} />
            </View>
            <Reveal open={k.ac}>
              <T style={{ marginHorizontal: space.margin, marginTop: space.s2 }}>A/C power</T>
              <Stepper din label="A/C power" value={k.airC !== null ? deg(k.airC, prefs) : '–'} under={`${k.acPowerPct}% power`} canDown={k.ac && k.acPowerPct > AC_STEP} canUp={k.ac && k.acPowerPct < 100}
                onStep={d => client.setAcPower(k.acPowerPct + d * AC_STEP)} />
            </Reveal>
          </View>
        </Group>
      </Enter>
    </Screen>
  );
});
