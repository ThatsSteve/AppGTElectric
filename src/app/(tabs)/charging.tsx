/* Battery, with its charging (owner, 9 December 2026). First, in the foreground, the lock of the charging plug,
   Locked, Unlocked or Error, beside the car's charging socket drawn in the same state (empty, plugged, charging,
   error), with the one piece of advice that applies now: the pin's error, neutral before charging, Stop on the
   charger before removing the plug. Under it, quietly, the reminder of the yearly balancing. Then each reading on
   a tile with its own sign: the two chargers and the 400 V stop button with a lamp, temperature, voltage and the
   spread of the cells. Then the cells and modules, open; the session while the car charges; the stations in
   Electromaps. The battery stays at the foot, where it is in Drive. Nothing changes size when a state changes
   (round 15): the lock's panel and the tiles keep their height, so the page never jumps. Read only: charging is
   started and stopped at the car and the charger.
   Test only: in the demonstration (the simulated car) touching the lock or a tile shows its other states, through
   the simulated car's demo methods; on the real car nothing here is pressable (app/README.md, Test). */
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { PowerChart } from '../../ui/Chart';
import { BatteryBar, Disclosure, Notice } from '../../ui/controls';
import { deg, dur, fix } from '../../ui/format';
import { HOT } from '../../ui/gauges';
import { Bolt, Cells, ChargeLock, ChargePort, Lamp, StopButton, Thermo } from '../../ui/glyphs';
import { Enter } from '../../ui/parts';
import { tick } from '../../ui/haptics';
import { Chevron, DataRow, Group, Row, Section, T } from '../../ui/kit';
import type React from 'react';
import { usePrefs } from '../../ui/prefs';
import { Screws, useLook } from '../../ui/dash';
import { Screen } from '../../ui/Screen';
import { font, radius, space } from '../../ui/theme';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

const ELECTROMAPS = 'https://www.electromaps.com';

/** One reading on its own tile: the sign at the top, the value, the name under it; a wide tile carries the notice
   that belongs to the reading. */
function Tile({ label, value, sign, wide, notice, i, onPress, din }: { label: string; value: string; sign: React.ReactNode; wide?: boolean; notice?: React.ReactNode; i: number; onPress?: () => void; din?: boolean }) {
  const { c } = usePrefs();
  const look = useLook();
  return (
    <Enter index={i} style={{ flexGrow: 1, flexBasis: wide ? '100%' : '40%' }}>
      <Pressable disabled={!onPress} onPress={() => { tick(); onPress?.(); }} accessibilityRole={onPress ? 'button' : undefined} accessibilityHint={onPress ? 'Test: shows another state' : undefined}
        style={({ pressed }) => ({ flex: 1, minHeight: 132, backgroundColor: pressed ? c.groupHi : c.group, borderRadius: radius.group, paddingTop: space.s4, paddingBottom: notice ? 0 : space.s4, ...look.plate(), ...(look.dash && pressed ? { backgroundColor: c.groupHi } : null) })} accessible={!notice} accessibilityLabel={`${label}, ${value}`}>
        <View style={wide ? { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.margin, gap: space.s3 }
          : { paddingHorizontal: space.margin, gap: space.s3 }}>
          {wide ? null : <View style={{ height: 30, justifyContent: 'center' }}>{sign}</View>}
          <View style={{ flexShrink: 1 }}>
            <T v="value" lines={1} style={din ? { fontFamily: font.din, fontSize: 26, lineHeight: 30 } : { lineHeight: 30 }}>{value}</T>
            <T v="sub" style={{ marginTop: 2 }}>{label}</T>
          </View>
          {wide ? sign : null}
        </View>
        {notice ? <View style={{ marginTop: space.s2 }}>{notice}</View> : null}
      </Pressable>
    </Enter>
  );
}
const LETTERS = 'ABCDEFGHIJKL';

export default liveWhileInView(function Charging() {
  const { state: s, client } = useVehicle();
  const sim: any = 'demoSetUse' in client ? client : null; // the simulated car: its readings answer the touch (test only)
  const { c, prefs } = usePrefs();
  const look = useLook();
  const [mod, setMod] = useState(0);
  const ch = s.charger, charging = ch.status === 'charging', plugged = ch.status !== 'unplugged';
  const cells = s.cellsV, per = s.cellsPerModule, n = cells.length / per;
  const lo = cells.indexOf(Math.min(...cells)), hi = cells.indexOf(Math.max(...cells));
  const min = Math.min(...cells) - 0.004, span = Math.max(...cells) + 0.004 - min;
  const avg = (m: number) => cells.slice(m * per, m * per + per).reduce((a, b) => a + b, 0) / per;
  const lock = plugged ? s.charger.pin : 'unlocked';
  const lockWord = ({ locked: 'Locked', unlocked: 'Unlocked', error: 'Error' } as const)[lock];
  const plugWord = charging ? `Charging at ${fix(ch.kw, 1)} kW` : plugged ? 'Plugged in' : 'Unplugged';
  /* the one piece of advice that applies now; with nothing to do, the standing one, quietly */
  const advice: [string, boolean] = lock === 'error' ? ['The pin holding the plug reports an error. Unplug and plug in again to charge.', true]
    : s.on && s.gear !== 'N' ? ['Before charging, put the car in neutral.', true]
    : plugged ? ['Press Stop on the charger before removing the plug: a motor holds it until it unlocks.', lock === 'unlocked' || charging]
    : ['Before charging, put the car in neutral.', false];
  /* test only: unplugged, plugged in, charging, pin error, then unplugged again */
  const cyclePlug = () => {
    if (!sim) return;
    if (lock === 'error') { sim.demoSetPinError(false); sim.demoSetUse('parked'); }
    else if (charging) { sim.demoSetPinError(true); sim.demoSetUse('plugged'); }
    else if (plugged) sim.demoSetUse('charging');
    else sim.demoSetUse('plugged');
  };

  return (
    <Screen title="Battery" dock={<BatteryBar soc={s.soc} charging={charging} />}
      dockNote={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s2 }} accessible accessibilityLabel={`Charging cable, ${plugWord}`}>
          <ChargePort size={30} state={charging ? 'charging' : plugged ? 'plugged' : 'unplugged'} />
          <T v="body" lines={1}>{plugWord}</T>
        </View>
      }>
      <Enter index={0}>
        <Pressable disabled={!sim} onPress={() => { tick(); cyclePlug(); }} accessibilityRole={sim ? 'button' : undefined}
          accessibilityLabel={`Charger lock, ${lockWord}. ${advice[0]}`} accessibilityHint={sim ? 'Test: shows the next state' : undefined}
          style={[{ backgroundColor: c.group, borderRadius: radius.group, paddingTop: space.s5, paddingHorizontal: space.s2, borderWidth: 1.5, borderColor: lock === 'error' ? HOT : 'transparent' }, lock === 'error' ? (look.dash ? { backgroundColor: look.face } : null) : look.plate()]}>
          <Screws />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s5, paddingHorizontal: space.s3 }}>
            <ChargeLock state={lock} charging={charging} size={96} />
            <View style={{ flex: 1 }}>
              <T v="sub">Charger lock</T>
              <T v="name" lines={1} style={{ fontSize: 40, lineHeight: 46, color: lock === 'error' ? HOT : undefined }}>{lockWord}</T>
            </View>
          </View>
          <View style={{ height: 76, justifyContent: 'center', marginTop: space.s2 }}><Notice now={advice[1]} text={advice[0]} /></View>
        </Pressable>
      </Enter>

      <T v="foot" style={{ marginHorizontal: space.margin, marginTop: space.s3, marginBottom: space.s1 }}>Once or twice a year, balance the battery: charge it to full, then discharge it to 5%. It takes a couple of weeks, with the car and the 400 V button on.</T>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s2, marginTop: space.s2 }}>
        <Tile i={1} label="Single phase charger" value={ch.single ? 'On' : 'Off'} sign={<Lamp on={ch.single} />}
          onPress={sim ? () => { sim.demoSetSource('ac'); sim.demoSetUse(ch.single ? 'plugged' : 'charging'); } : undefined} />
        <Tile i={1} label="CCS charger" value={ch.ccs ? 'On' : 'Off'} sign={<Lamp on={ch.ccs} />}
          onPress={sim ? () => { sim.demoSetSource('dc'); sim.demoSetUse(ch.ccs ? 'plugged' : 'charging'); } : undefined} />
        <Tile i={2} label="400 V stop button" value={s.hv ? 'On' : 'Off'} sign={<StopButton on={s.hv} />}
          onPress={sim ? () => sim.demoSetUse(s.hv ? 'parked' : 'plugged') : undefined} />
        <Tile i={2} label="Battery temperature" value={deg(s.batteryC, prefs)} din sign={<Thermo celsius={s.batteryC} />}
          onPress={sim ? () => sim.demoSetBatteryC(s.batteryC < 40 ? 48 : s.batteryC > 45 ? 12 : 27) : undefined} />
        <Tile i={3} label="Battery voltage" value={`${fix(s.packV)} V`} din sign={<Bolt />}
          onPress={sim ? () => sim.demoSetSoc(s.soc > 50 ? 22 : s.soc > 12 ? 8 : 75) : undefined} />
        <Tile i={3} label="Cell spread" value={`${fix((Math.max(...cells) - Math.min(...cells)) * 1000)} mV`} din sign={<Cells />} />
      </View>

      <Section title="Cells and modules">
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
      </Section>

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

      <Section title="Find a charger">
        <Group>
          <Row role="link" label="Charging stations near you" detail="Opens Electromaps, with the stations, their connectors and whether they are free"
            onPress={() => { tick(); Linking.openURL(ELECTROMAPS); }}><Chevron /></Row>
        </Group>
      </Section>
    </Screen>
  );
});
