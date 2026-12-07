/* Battery, with its charging. First what the owner wants to know, in words and figures: how much is in it, how
   far it goes, whether it is charging and when it will be full. Then the charger as the car reports it (status,
   connector, current type, power), the range by driving style and the health of the pack. Below, on a ground of
   carbon twill, the technical readings: the twelve modules and their cells, voltage, current, power.
   Everything is read only: charging is started and stopped at the car and the charger. */
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { PowerChart } from '../../ui/Chart';
import { current, dist, distN, distU, dur, fix, flow, full, range, status } from '../../ui/format';
import { tick } from '../../ui/haptics';
import { Carbon, DataRow, Group, Row, Section, T } from '../../ui/kit';
import { Figure } from '../../ui/parts';
import { usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { radius, space } from '../../ui/theme';
import { useVehicle } from '../../vehicle/VehicleProvider';

const LETTERS = 'ABCDEFGHIJKL';

export default function Battery() {
  const { state: s } = useVehicle();
  const { c, prefs } = usePrefs();
  const [mod, setMod] = useState(0);
  const ch = s.charger, charging = ch.status === 'charging';
  const cells = s.cellsV, per = s.cellsPerModule, n = cells.length / per;
  const lo = cells.indexOf(Math.min(...cells)), hi = cells.indexOf(Math.max(...cells));
  const min = Math.min(...cells) - 0.004, span = Math.max(...cells) + 0.004 - min;
  const spreadMv = (Math.max(...cells) - Math.min(...cells)) * 1000;
  const avg = (m: number) => cells.slice(m * per, m * per + per).reduce((a, b) => a + b, 0) / per;
  const balanced = spreadMv < 30;
  const into = Math.max(0, (s.packV * s.packA) / 1000);

  return (
    <Screen title="Battery" lead={status(s)}>
      <Figure value={fix(s.soc)} unit="%" side={distN(range(s), prefs)} sideLabel={`${distU(prefs)} of range`} />
      <Pack soc={s.soc} n={n} charging={charging} />

      <Section title="Charging">
        <Group>
          <DataRow label="Status" value={charging ? 'Charging' : ch.status === 'plugged' ? (full(s) ? 'Complete' : 'Paused') : 'Unplugged'} />
          {ch.status !== 'unplugged' ? <DataRow label="Connector" value={ch.locked ? 'Locked' : 'Released'} /> : null}
          {ch.source ? <DataRow label="Type" value={ch.source === 'dc' ? 'DC' : 'AC'} unit={ch.source === 'dc' ? 'CCS' : 'Type 2'} /> : null}
          {charging ? <DataRow label="Power" value={fix(ch.kw, 1)} unit="kW" /> : null}
          {charging && ch.minutesToFull !== null ? <DataRow label="Full in" value={dur(ch.minutesToFull)} /> : null}
          {ch.status !== 'unplugged' ? <DataRow label="Added this session" value={fix(ch.addedKwh, 1)} unit="kWh" /> : null}
        </Group>
      </Section>

      {charging ? (
        <Section title="This session" note={`The car keeps ${fix(Math.max(0, ch.kw - into), 1)} kW in the on-board charger and its own systems; the rest goes into the battery.`}>
          <Group>
            <PowerChart history={s.historyKw} max={ch.source === 'dc' ? 100 : 7} />
            <DataRow label="Into the battery" value={fix(into, 1)} unit="kW" />
            <DataRow label="Charging speed" value={distN((into * 1000) / s.consumption.everyday, prefs)} unit={`${distU(prefs)} per hour`} />
          </Group>
        </Section>
      ) : null}

      <Section title="Range by driving style" note="Estimated from the energy in the battery and the average consumption of each style.">
        <Group>
          <DataRow label="Calm" value={distN(range(s, 'calm'), prefs)} unit={distU(prefs)} />
          <DataRow label="Everyday" value={distN(range(s, 'everyday'), prefs)} unit={distU(prefs)} />
          <DataRow label="Spirited" value={distN(range(s, 'spirited'), prefs)} unit={distU(prefs)} />
        </Group>
      </Section>

      <Section title="In short">
        <Group>
          <Row label={balanced ? 'Healthy and balanced' : 'Balancing the cells'} detail={balanced ? 'Every cell holds the same charge' : 'The car is evening out the cells on its own'} />
          <Row label={`${fix(s.energyKwh, 1)} of ${s.capacityKwh} kWh stored`} detail={`Enough for about ${dist(range(s), prefs)} of everyday driving`} />
        </Group>
      </Section>

      <Section title="Technical readings">
        <Carbon style={{ paddingVertical: space.s2 }}>
          <T v="sub" tone="fg" style={{ marginHorizontal: space.margin, marginTop: space.s3 }}>{`Twelve modules, A to L, ${per} cells each. ${fix(spreadMv)} mV between the highest and the lowest cell. Choose a module to read its cells.`}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s2, padding: space.s3 }} accessibilityRole="radiogroup" accessibilityLabel="Battery modules">
            {Array.from({ length: n }, (_, m) => {
              const on = m === mod;
              return (
                <Pressable key={m} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`Module ${LETTERS[m]}, ${fix(avg(m), 3)} volts average`}
                  onPress={() => { tick(); setMod(m); }}
                  style={{ flexGrow: 1, flexBasis: 72, minHeight: 64, borderRadius: radius.inner, padding: space.s2, justifyContent: 'space-between', overflow: 'hidden',
                    backgroundColor: c.group, borderWidth: 2, borderColor: on ? c.fg : 'transparent' }}>
                  <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${s.soc}%`, backgroundColor: c.fill2 }} />
                  <T v="body">{LETTERS[m]}</T>
                  <T v="caption">{fix(avg(m), 3)} V</T>
                </Pressable>
              );
            })}
          </View>
          <View style={{ marginHorizontal: space.s3, borderRadius: radius.inner, backgroundColor: c.group, paddingVertical: space.s2 }}>
            {cells.slice(mod * per, mod * per + per).map((v, k) => {
              const i = mod * per + k;
              return (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingHorizontal: space.s3, minHeight: 44 }}
                  accessible accessibilityLabel={`Cell ${i + 1}, ${fix(v, 3)} volts${i === lo ? ', lowest' : i === hi ? ', highest' : ''}`}>
                  <T v="sub" tone="fg" style={{ width: 64 }}>Cell {i + 1}</T>
                  <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: c.fill2 }}>
                    <View style={{ width: `${((v - min) / span) * 100}%`, height: 6, borderRadius: 3, backgroundColor: c.fg }} />
                  </View>
                  <T v="sub" tone="fg" style={{ minWidth: 70, textAlign: 'right' }}>{fix(v, 3)} V</T>
                  {i === lo || i === hi ? <T v="caption">{i === lo ? 'lowest' : 'highest'}</T> : null}
                </View>
              );
            })}
          </View>
          <Group style={{ margin: space.s3, marginBottom: space.s2 }}>
            <DataRow label="Voltage" value={fix(s.packV, 1)} unit="V" />
            <DataRow label="Current" value={fix(Math.abs(s.packA), 1)} unit="A" extra={current(s)} />
            <DataRow label="Power" value={fix(Math.abs((s.packV * s.packA) / 1000), 1)} unit="kW" extra={flow(s)} />
          </Group>
        </Carbon>
      </Section>

    </Screen>
  );
}

/** The pack drawn as its twelve modules side by side, filling from the left to the charge. */
function Pack({ soc, n, charging }: { soc: number; n: number; charging: boolean }) {
  const { c, reduceMotion } = usePrefs();
  const a = useRef(new Animated.Value(reduceMotion ? soc : 0)).current;
  const [w, setW] = useState(0);
  useEffect(() => { reduceMotion ? a.setValue(soc) : Animated.timing(a, { toValue: soc, duration: 1200, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: false }).start(); }, [soc]);
  const gap = 3, cw = (w - gap * (n - 1)) / n;
  return (
    <View style={{ marginTop: space.s4 }} accessible accessibilityRole="progressbar" accessibilityLabel={charging ? 'Battery level, charging' : 'Battery level'} accessibilityValue={{ min: 0, max: 100, now: Math.round(soc) }}>
      <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ height: 56, flexDirection: 'row', gap }}>
        {w > 0 && Array.from({ length: n }, (_, m) => {
          const from = (m / n) * 100, to = ((m + 1) / n) * 100;
          return (
            <View key={m} style={{ width: cw, borderRadius: 6, backgroundColor: c.fill2, overflow: 'hidden', justifyContent: 'flex-end' }}>
              <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, backgroundColor: c.fg,
                width: a.interpolate({ inputRange: [from, to], outputRange: [0, cw], extrapolate: 'clamp' }) }} />
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.s2 }} importantForAccessibility="no-hide-descendants">
        <T v="caption">A</T><T v="caption">{`${Math.round(soc)}%`}</T><T v="caption">L</T>
      </View>
    </View>
  );
}
