/* Charging, read only. First the power going in and the charge, then the charger as the car reports it: status,
   connector (Type 2 for alternating current, CCS for direct current), the pin that holds the connector (locked,
   unlocked or in error), power, current, battery voltage, time to full, energy added. While a cable is in, how to
   release it: the red button on the car. Below, the session in a chart and the way to the charging stations near
   the owner, in Electromaps. Charging is started and stopped at the car and the charger. */
import { Linking, View } from 'react-native';
import { PowerChart } from '../../ui/Chart';
import { dur, fix, full, pinWord, status } from '../../ui/format';
import { tick } from '../../ui/haptics';
import { DataRow, Group, Row, Section, T } from '../../ui/kit';
import { Figure } from '../../ui/parts';
import { Screen } from '../../ui/Screen';
import { space } from '../../ui/theme';
import { liveWhileInView, useVehicle } from '../../vehicle/VehicleProvider';

const ELECTROMAPS = 'https://www.electromaps.com';

export default liveWhileInView(function Charging() {
  const { state: s } = useVehicle();
  const ch = s.charger, charging = ch.status === 'charging', plugged = ch.status !== 'unplugged';
  const into = Math.max(0, (s.packV * s.packA) / 1000);
  const state = charging ? 'Charging' : plugged ? (full(s) ? 'Complete' : 'Paused') : 'Cable unplugged';

  return (
    <Screen title="Charging" lead={status(s)}>
      <Figure value={charging ? fix(ch.kw, 1) : fix(s.soc)} unit={charging ? 'kW' : '%'}
        side={charging ? fix(s.soc) : undefined} sideLabel={charging ? '% charged' : undefined} />

      <Section title="Charger">
        <Group>
          <DataRow label="Status" value={state} />
          {ch.source ? <DataRow label="Connector" value={ch.source === 'dc' ? 'CCS' : 'Type 2'} extra={ch.source === 'dc' ? 'direct current' : 'alternating current'} /> : null}
          {plugged ? <DataRow label="Pin" value={pinWord(s)} /> : null}
          {charging ? <DataRow label="Power" value={fix(ch.kw, 1)} unit="kW" /> : null}
          {charging ? <DataRow label="Current" value={fix(Math.max(0, s.packA), 1)} unit="A" /> : null}
          <DataRow label="Battery voltage" value={fix(s.packV, 1)} unit="V" />
          {charging && ch.minutesToFull !== null ? <DataRow label="Full in" value={dur(ch.minutesToFull)} /> : null}
          {plugged ? <DataRow label="Added this session" value={fix(ch.addedKwh, 1)} unit="kWh" /> : null}
        </Group>
        {plugged ? <T v="sub" style={{ marginTop: space.s3, marginHorizontal: space.s4 }}>To release the cable, press the red button on the car.</T> : null}
      </Section>

      {charging ? (
        <Section title="This session" note={`The car keeps ${fix(Math.max(0, ch.kw - into), 1)} kW in the on-board charger and its own systems; the rest goes into the battery.`}>
          <Group>
            <PowerChart history={s.historyKw} max={ch.source === 'dc' ? 100 : 7} />
            <DataRow label="Into the battery" value={fix(into, 1)} unit="kW" />
          </Group>
        </Section>
      ) : null}

      <Section title="Find a charger">
        <Group>
          <Row role="link" label="Charging stations near you" detail="Opens Electromaps, with the stations, their connectors and whether they are free"
            onPress={() => { tick(); Linking.openURL(ELECTROMAPS); }} />
        </Group>
      </Section>
      <View style={{ height: space.s4 }} />
    </Screen>
  );
});
