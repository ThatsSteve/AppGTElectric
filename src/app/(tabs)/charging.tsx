/* Charging, with the battery (owner, 9 December 2026). The state in one sentence; then what the car reports, each
   reading with the notice that belongs to it right under it: the gear (neutral before charging), the lock of the
   plug (locked, unlocked, error; Stop on the charger before removing the plug), the single phase charger and the
   CCS charger, the 400 V stop button, battery temperature and voltage. The battery stays above the tab bar, where
   it is in Drive. Then the yearly balancing and the stations in Electromaps; the session and the cells open on
   request. Read only: charging is started and stopped at the car and the charger. */
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { PowerChart } from '../../ui/Chart';
import { BatteryBar, Disclosure, GEAR_NAME, Notice } from '../../ui/controls';
import { deg, dur, fix, pinWord, status } from '../../ui/format';
import { tick } from '../../ui/haptics';
import { Chevron, DataRow, Group, Row, Section, T } from '../../ui/kit';
import { usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { radius, space } from '../../ui/theme';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

const ELECTROMAPS = 'https://www.electromaps.com';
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
    <Screen title="Charging" lead={status(s)} dock={<BatteryBar soc={s.soc} charging={charging} />}>
      <Group>
        <DataRow label="Gear" value={GEAR_NAME[s.gear]} />
        <Notice text="Before charging, put the car in neutral." now={!charging && s.gear !== 'N'} />
        <DataRow label="Charger lock" value={plugged ? pinWord(s) : 'Unlocked'} />
        <Notice text="Press Stop on the charger before removing the plug. A motor holds the plug in place and releases it once unlocked." now={plugged} />
        <DataRow label="Single phase charger" value={ch.single ? 'On' : 'Off'} />
        <DataRow label="CCS charger" value={ch.ccs ? 'On' : 'Off'} />
        <DataRow label="400 V stop button" value={s.hv ? 'On' : 'Off'} />
        <DataRow label="Battery temperature" value={deg(s.batteryC, prefs)} />
        <DataRow label="Battery voltage" value={fix(s.packV)} unit="V" />
      </Group>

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
