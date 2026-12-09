/* Battery, with its charging (owner, 9 December 2026: the tab is Battery, so it is plain that charging lives in it;
   no line under the title; the readings were monotonous). First the charge, drawn: the plug in or out of its
   socket, the energy running along the cable while it charges, the state in a word and its figure. Then each
   reading on a tile with its own sign, so the state reads before the word: the gear in its gate and the
   charger lock, each with its notice on the same tile; the two chargers and the 400 V stop button with a lamp;
   temperature, voltage and the spread of the cells. The battery stays at the foot, where it is in Drive. Then
   the session and the cells on request, the yearly balancing, the stations in Electromaps. Read only: charging
   is started and stopped at the car and the charger. */
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { PowerChart } from '../../ui/Chart';
import { BatteryBar, Disclosure, GEAR_NAME, Notice } from '../../ui/controls';
import { deg, dur, fix, pinWord, status } from '../../ui/format';
import { Bolt, Cells, Gate, Lamp, Lock, PlugArt, StopButton, Thermo } from '../../ui/glyphs';
import { Enter } from '../../ui/parts';
import { tick } from '../../ui/haptics';
import { Chevron, DataRow, Group, Row, Section, T } from '../../ui/kit';
import type React from 'react';
import { usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { radius, space } from '../../ui/theme';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

const ELECTROMAPS = 'https://www.electromaps.com';

/** One reading on its own tile: the sign at the top, the value, the name under it; a wide tile carries the notice
   that belongs to the reading. */
function Tile({ label, value, sign, wide, notice, i }: { label: string; value: string; sign: React.ReactNode; wide?: boolean; notice?: React.ReactNode; i: number }) {
  const { c } = usePrefs();
  return (
    <Enter index={i} style={{ flexGrow: 1, flexBasis: wide ? '100%' : '40%' }}>
      <View style={{ flex: 1, backgroundColor: c.group, borderRadius: radius.group, paddingTop: space.s4, paddingBottom: notice ? 0 : space.s4 }} accessible={!notice} accessibilityLabel={`${label}, ${value}`}>
        <View style={wide ? { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.margin, gap: space.s3 }
          : { paddingHorizontal: space.margin, gap: space.s3 }}>
          {wide ? null : <View style={{ height: 30, justifyContent: 'center' }}>{sign}</View>}
          <View style={{ flexShrink: 1 }}>
            <T v="value">{value}</T>
            <T v="sub" style={{ marginTop: 2 }}>{label}</T>
          </View>
          {wide ? sign : null}
        </View>
        {notice ? <View style={{ marginTop: space.s2 }}>{notice}</View> : null}
      </View>
    </Enter>
  );
}
const LETTERS = 'ABCDEFGHIJKL';

export default liveWhileInView(function Charging() {
  const { state: s } = useVehicle();
  const { c, prefs } = usePrefs();
  const [mod, setMod] = useState(0);
  const ch = s.charger, charging = ch.status === 'charging', plugged = ch.status !== 'unplugged';
  const cells = s.cellsV, per = s.cellsPerModule, n = cells.length / per;
  const lo = cells.indexOf(Math.min(...cells)), hi = cells.indexOf(Math.max(...cells));
  const min = Math.min(...cells) - 0.004, span = Math.max(...cells) + 0.004 - min;
  const avg = (m: number) => cells.slice(m * per, m * per + per).reduce((a, b) => a + b, 0) / per;

  return (
    <Screen title="Battery" dock={<BatteryBar soc={s.soc} charging={charging} />}>
      <Enter index={0}>
        <View style={{ backgroundColor: c.group, borderRadius: radius.group, padding: space.s5, gap: space.s4 }} accessible
          accessibilityLabel={`${charging ? 'Charging' : plugged ? 'Plugged in' : 'Unplugged'}. ${status(s)}`}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.s4 }}>
            <View style={{ flexShrink: 1 }}>
              <T v="section">{charging ? 'Charging' : plugged ? 'Plugged in' : 'Unplugged'}</T>
              {charging ? <T v="fig" style={{ marginTop: space.s2 }}>{fix(ch.kw, 1)}<T v="unit"> kW</T></T> : null}
            </View>
            <PlugArt state={ch.status === 'charging' ? 'charging' : plugged ? 'plugged' : 'unplugged'} />
          </View>
          <T v="sub">{status(s)}</T>
        </View>
      </Enter>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s2, marginTop: space.s2 }}>
        <Tile i={1} wide label="Gear" value={GEAR_NAME[s.gear]} sign={<Gate gear={s.gear} />}
          notice={<Notice text="Before charging, put the car in neutral." now={!charging && s.gear !== 'N'} />} />
        <Tile i={2} wide label="Charger lock" value={plugged ? pinWord(s) : 'Unlocked'} sign={<Lock state={plugged ? s.charger.pin : 'unlocked'} />}
          notice={<Notice text="Press Stop on the charger before removing the plug. A motor holds the plug in place and releases it once unlocked." now={plugged} />} />
        <Tile i={3} label="Single phase charger" value={ch.single ? 'On' : 'Off'} sign={<Lamp on={ch.single} />} />
        <Tile i={3} label="CCS charger" value={ch.ccs ? 'On' : 'Off'} sign={<Lamp on={ch.ccs} />} />
        <Tile i={4} label="400 V stop button" value={s.hv ? 'On' : 'Off'} sign={<StopButton on={s.hv} />} />
        <Tile i={4} label="Battery temperature" value={deg(s.batteryC, prefs)} sign={<Thermo celsius={s.batteryC} />} />
        <Tile i={5} label="Battery voltage" value={`${fix(s.packV)} V`} sign={<Bolt />} />
        <Tile i={5} label="Cell spread" value={`${fix((Math.max(...cells) - Math.min(...cells)) * 1000)} mV`} sign={<Cells />} />
      </View>

      {charging ? (
        <Disclosure title="This session" style={{ marginTop: space.s3 }}>
          <Group>
            <PowerChart history={s.historyKw} max={ch.source === 'dc' ? 100 : 7} />
            <DataRow label="Power" value={fix(ch.kw, 1)} unit="kW" />
            <DataRow label="Current" value={fix(Math.max(0, s.packA), 1)} unit="A" />
            {ch.minutesToFull !== null ? <DataRow label="Full in" value={dur(ch.minutesToFull)} /> : null}
            <DataRow label="Added this session" value={fix(ch.addedKwh, 1)} unit="kWh" />
          </Group>
        </Disclosure>
      ) : null}

      <Disclosure title="Cells and modules" style={{ marginTop: space.s3 }}>
        <Group>
          <T v="sub" style={{ marginHorizontal: space.margin, marginTop: space.s3 }}>{`Twelve modules, A to L, ${per} cells each. ${fix((Math.max(...cells) - Math.min(...cells)) * 1000)} mV between the highest and the lowest cell.`}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s2, padding: space.s3 }} accessibilityRole="radiogroup" accessibilityLabel="Battery modules">
            {Array.from({ length: n }, (_, m) => {
              const on = m === mod;
              return (
                <Pressable key={m} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`Module ${LETTERS[m]}, ${fix(avg(m), 3)} volts average`}
                  onPress={() => { tick(); setMod(m); }}
                  style={{ flexGrow: 1, flexBasis: 72, minHeight: 56, borderRadius: radius.inner, padding: space.s2, justifyContent: 'space-between', backgroundColor: c.fill2, borderWidth: 1.5, borderColor: on ? c.fg : 'transparent' }}>
                  <T v="body">{LETTERS[m]}</T>
                  <T v="caption">{fix(avg(m), 3)} V</T>
                </Pressable>
              );
            })}
          </View>
          <View style={{ paddingBottom: space.s2 }}>
            {cells.slice(mod * per, mod * per + per).map((v, k) => {
              const i = mod * per + k;
              return (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingHorizontal: space.margin, minHeight: 44 }}
                  accessible accessibilityLabel={`Cell ${i + 1}, ${fix(v, 3)} volts${i === lo ? ', lowest' : i === hi ? ', highest' : ''}`}>
                  <T v="sub" tone="fg" style={{ width: 64 }}>Cell {i + 1}</T>
                  <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: c.fill2 }}>
                    <View style={{ width: `${((v - min) / span) * 100}%`, height: 6, borderRadius: 3, backgroundColor: c.fg }} />
                  </View>
                  <T v="sub" tone="fg" style={{ minWidth: 70, textAlign: 'right' }}>{fix(v, 3)} V</T>
                </View>
              );
            })}
          </View>
        </Group>
      </Disclosure>

      <Section title="Once or twice a year">
        <Group>
          <Notice text="Balance the battery: charge it to full, then discharge it to 5%. It normally takes a couple of weeks, with the car on and the 400 V button on." />
        </Group>
      </Section>

      <Section title="Find a charger">
        <Group>
          <Row role="link" label="Charging stations near you" detail="Opens Electromaps, with the stations, their connectors and whether they are free"
            onPress={() => { tick(); Linking.openURL(ELECTROMAPS); }}><Chevron /></Row>
        </Group>
      </Section>
    </Screen>
  );
});
