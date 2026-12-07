import { View } from 'react-native';
import { PowerChart } from '../../ui/Chart';
import { distN, distU, fix, range, status } from '../../ui/format';
import { Button, DataRow, Group, Level, Row, Section, Stepper, T } from '../../ui/kit';
import { Departure, Figure } from '../../ui/parts';
import { usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { space } from '../../ui/theme';
import { AC_STEPS } from '../../vehicle/types';
import { useVehicle } from '../../vehicle/VehicleProvider';
import { useChargeAction } from '../../ui/actions';

const SESSIONS = [
  ['2 October, Garage Marcon', '24.8 kWh added, from 51 to 80%', '3 h 55 min on alternating current at 6.6 kW'],
  ['30 September, Ionity Padova Est', '38.1 kWh added, from 18 to 65%', '36 min on direct current at 88 kW'],
  ['28 September, Garage Marcon', '31.2 kWh added, from 42 to 80%', '5 h 10 min on alternating current at 6.6 kW']
];

export default function Charge() {
  const { state: s, client } = useVehicle();
  const { prefs } = usePrefs();
  const charge = useChargeAction();
  const into = Math.max(0, s.batteryKw);
  const ac = AC_STEPS.indexOf(s.acLimitKw as any);
  return (
    <Screen title="Charge" lead={status(s)}>
      <Figure value={fix(s.soc)} unit="%" side={distN(range(s), prefs)} sideLabel={`${distU(prefs)} of range`} />
      <View style={{ marginTop: space.s4 }}>
        <Level soc={s.soc} limit={s.limit} charging={s.plug === 'charging'} onLimit={v => client.setChargeLimit(v)} />
      </View>
      <View style={{ flexDirection: 'row', marginTop: space.s5 }}>
        <Button primary label={charge.label} onPress={charge.run} disabled={charge.disabled} />
      </View>

      <Section title="This session">
        <Group>
          <PowerChart history={s.history} max={s.source === 'dc' ? 100 : 7} />
          <DataRow label="From the charger" value={fix(s.wallKw, 1)} unit="kW" />
          <DataRow label="Into the battery" value={fix(into, 1)} unit="kW" />
          <DataRow label="Charging speed" value={distN((into * 1000) / s.consumption.everyday, prefs)} unit={`${distU(prefs)} per hour`} />
          <DataRow label="Added" value={fix(s.addedKwh, 1)} unit="kWh" />
          <DataRow label="Voltage" value={fix(s.packV, 1)} unit="V" />
          <DataRow label="Current" value={fix(Math.abs(s.packA), 1)} unit="A" />
        </Group>
      </Section>

      <Section title="Charge limit" note="Charging stops here. Between 80 and 90% suits everyday driving and keeps the battery healthy for years; 100% is for long journeys. The limit can also be dragged on the bar above.">
        <Group>
          <Stepper label="the charge limit" value={String(s.limit)} unit="%" canDown={s.limit > 50} canUp={s.limit < 100} onStep={d => client.setChargeLimit(s.limit + 5 * d)} />
        </Group>
      </Section>

      <Section title="Range by driving style" note="Estimated from the energy in the battery and the average consumption of each style.">
        <Group>
          <DataRow label="Calm" value={distN(range(s, 'calm'), prefs)} unit={distU(prefs)} />
          <DataRow label="Everyday" value={distN(range(s, 'everyday'), prefs)} unit={distU(prefs)} />
          <DataRow label="Spirited" value={distN(range(s, 'spirited'), prefs)} unit={distU(prefs)} />
        </Group>
      </Section>

      <Section title="Power at home" note="For alternating current through the Type 2 socket. Lower it when the circuit is shared with other appliances.">
        <Group>
          <Stepper label="the charging power" value={fix(s.acLimitKw, 1)} unit="kW" canDown={ac > 0} canUp={ac < AC_STEPS.length - 1}
            onStep={d => client.setAcLimit(AC_STEPS[Math.min(AC_STEPS.length - 1, Math.max(0, ac + d))])} />
        </Group>
      </Section>

      <Section title="Departure"><Departure /></Section>

      <Section title="Past sessions">
        <Group>
          {SESSIONS.map(([k, a, b]) => (
            <Row key={k} label={k}>
              <View style={{ width: '100%' }}><T v="sub">{a}</T><T v="sub">{b}</T></View>
            </Row>
          ))}
        </Group>
      </Section>
    </Screen>
  );
}
