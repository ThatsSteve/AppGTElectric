/* Battery. First what the owner wants to know, in words: how far it goes, whether it is healthy, whether the
   temperature is right. Below, on a ground of carbon twill, the technical readings for those who want them:
   the twelve modules and their cells, voltage, current, power, the 12 volt battery. */
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { deg, dist, fix, flow } from '../../ui/format';
import { tick } from '../../ui/haptics';
import { Carbon, DataRow, Group, Row, Section, T } from '../../ui/kit';
import { Figure } from '../../ui/parts';
import { usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { radius, space } from '../../ui/theme';
import { range } from '../../ui/format';
import { useVehicle } from '../../vehicle/VehicleProvider';

const LETTERS = 'ABCDEFGHIJKL';

export default function Battery() {
  const { state: s } = useVehicle();
  const { c, prefs } = usePrefs();
  const [mod, setMod] = useState(0);
  const cells = s.cellsV, per = s.cellsPerModule, n = cells.length / per;
  const lo = cells.indexOf(Math.min(...cells)), hi = cells.indexOf(Math.max(...cells));
  const min = Math.min(...cells) - 0.004, span = Math.max(...cells) + 0.004 - min;
  const spreadMv = (Math.max(...cells) - Math.min(...cells)) * 1000;
  const avg = (m: number) => cells.slice(m * per, m * per + per).reduce((a, b) => a + b, 0) / per;
  const balanced = spreadMv < 30;
  const tempWord = s.packTempC < 10 ? 'Cold: charging and power are gentler until it warms' : s.packTempC > 40 ? 'Warm: the car is cooling it' : 'At a comfortable temperature';

  return (
    <Screen title="Battery" lead={`Enough for about ${dist(range(s), prefs)} of everyday driving.`}>
      <Figure value={fix(s.soc)} unit="%" side={fix(s.energyKwh, 1)} sideLabel={`of ${s.capacityKwh} kWh stored`} />
      <Pack soc={s.soc} limit={s.limit} n={n} />

      <Section title="In short">
        <Group>
          <Row label={balanced ? 'Healthy and balanced' : 'Balancing the cells'} detail={balanced ? 'Every cell holds the same charge' : 'The car is evening out the cells; nothing to do'} />
          <Row label={tempWord} detail={`${deg(s.packTempC, prefs)} inside the pack`} />
          <Row label={s.limit <= 90 ? `Kept at ${s.limit}% for a long life` : `Set to ${s.limit}% for a long journey`} detail="Change the limit in Charge" />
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
            <DataRow label="Current" value={fix(Math.abs(s.packA), 1)} unit="A" extra={flow(s)} />
            <DataRow label="Power" value={fix(Math.abs(s.batteryKw), 1)} unit="kW" extra={flow(s)} />
            <DataRow label="Pack temperature" value={deg(s.packTempC, prefs)} />
            <DataRow label="12 volt battery" value={fix(s.v12, 1)} unit="V" extra={s.v12 > 13 ? 'charging' : 'resting'} />
          </Group>
        </Carbon>
      </Section>
    </Screen>
  );
}

/** The pack drawn as its twelve modules side by side, filling from the left to the charge, with the limit marked. */
function Pack({ soc, limit, n }: { soc: number; limit: number; n: number }) {
  const { c, reduceMotion } = usePrefs();
  const a = useRef(new Animated.Value(reduceMotion ? soc : 0)).current;
  const [w, setW] = useState(0);
  useEffect(() => { reduceMotion ? a.setValue(soc) : Animated.timing(a, { toValue: soc, duration: 1200, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: false }).start(); }, [soc]);
  const gap = 3, cw = (w - gap * (n - 1)) / n;
  return (
    <View style={{ marginTop: space.s4 }} importantForAccessibility="no-hide-descendants">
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
        {w > 0 ? <View style={{ position: 'absolute', left: (limit / 100) * w - 1, top: -6, bottom: -6, width: 2, backgroundColor: c.fg }} /> : null}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.s2 }}>
        <T v="caption">A</T><T v="caption">{`Limit ${limit}%`}</T><T v="caption">L</T>
      </View>
    </View>
  );
}
