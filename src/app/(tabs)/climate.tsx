/* Climate: heating and air conditioning, as on the car's own dashboard.
   The stage repeats the climate panel of the GT Electric: the temperature knob over its cold and warm scale,
   and under it the two toggles, A/C and rear screen. What the car decides to do with them (heat, cool, bring in
   fresh air, hold) is written in words under the stage. */
import { Pressable, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { climateLine, climateVerb, deg, distN, distU, dur, fix } from '../../ui/format';
import { thud } from '../../ui/haptics';
import { Button, DataRow, Group, Roll, Section, Stepper, SwitchRow, T, Toggle } from '../../ui/kit';
import { Knob } from '../../ui/Knob';
import { usePrefs } from '../../ui/prefs';
import { Screen } from '../../ui/Screen';
import { radius, size, space } from '../../ui/theme';
import { TARGET_MAX, TARGET_MIN } from '../../vehicle/types';
import { useVehicle } from '../../vehicle/VehicleProvider';

export default function Climate() {
  const { state: s, client } = useVehicle();
  const { prefs } = usePrefs();
  const { width } = useWindowDimensions();
  const k = s.climate;
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;
  const D = Math.min(col - 2 * space.s4, 320);
  const fromWall = s.plug === 'charging';

  return (
    <Screen title="Climate" lead={climateLine(s, prefs)}>
      <Stage width={col}>
        <View style={{ paddingTop: space.s4 }}>
          <Knob diameter={D} value={k.targetC} onChange={t => client.setTargetTemp(t)} />
        </View>
        <View style={{ alignItems: 'center', marginTop: -space.s4 }} accessible accessibilityLabel={`Set to ${deg(k.targetC, prefs)}, ${deg(s.cabinC, prefs)} inside`}>
          <Roll value={deg(k.targetC, prefs)} v="fig" />
          <T v="sub">{`${deg(s.cabinC, prefs)} inside, ${deg(s.outsideC, prefs)} outside`}</T>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space.s9, marginTop: space.s5, marginBottom: space.s6 }}>
          <Lever label="A/C" on={k.ac} onPress={() => client.setAc(!k.ac)} a11y="Air conditioning" />
          <Lever label="REAR" on={k.rear} onPress={() => client.setRearDemister(!k.rear)} a11y="Rear screen demister" />
        </View>
      </Stage>

      <View style={{ flexDirection: 'row', marginTop: space.s4 }}>
        <Button primary label={k.on ? 'Stop climate' : 'Start climate'} onPress={() => { thud(); client.setClimate(!k.on); }} />
      </View>
      <Group style={{ marginTop: space.s3 }}>
        <Stepper label="the temperature" value={deg(k.targetC, prefs)} canDown={k.targetC > TARGET_MIN} canUp={k.targetC < TARGET_MAX}
          onStep={d => client.setTargetTemp(k.targetC + 0.5 * d)} />
      </Group>

      <Section title="How it works"
        note={`The car heats or cools the cabin to the temperature on the knob. With A/C on, the compressor cools and dries the air, also while heating, so the glass stays clear. With A/C off, the car can only bring in outside air. The rear screen switches itself off after 15 minutes.${fromWall ? ' While the car is charging, the climate takes its energy from the wall.' : ''}`}>
        <Group>
          <DataRow label="Now" value={k.on ? climateVerb(s) : 'Off'} />
          {k.minutesToTarget !== null ? <DataRow label="Ready in" value={dur(k.minutesToTarget)} /> : null}
          <DataRow label="Heater" value={fix(k.heaterW / 1000, 1)} unit="kW" />
          <DataRow label="Compressor" value={fix(k.compressorW / 1000, 1)} unit="kW" />
          <DataRow label="Rear screen" value={k.rear ? `${k.rearMinutesLeft} min left` : 'Off'} />
          <DataRow label="Range used each hour" value={fromWall ? '0' : distN(k.powerW / s.consumption.everyday, prefs)} unit={distU(prefs)} />
        </Group>
      </Section>

      <Section title="Departure" note="The cabin reaches the temperature on the knob for the moment you leave, while the battery reaches its limit.">
        <Group>
          <SwitchRow label="Ready for departure" detail={`${deg(k.targetC, prefs)} and ${s.limit}% at ${s.departure.time}`} on={s.departure.enabled}
            onChange={v => client.setDeparture({ enabled: v })} />
        </Group>
      </Section>
    </Screen>
  );
}

/** The climate panel: a soft light from above on the theme's ground, like a spot on the dashboard. */
function Stage({ width, children }: { width: number; children: React.ReactNode }) {
  const { c, scheme } = usePrefs();
  return (
    <View style={{ borderRadius: radius.group, overflow: 'hidden', backgroundColor: c.group }}>
      <Svg width="100%" height="100%" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} pointerEvents="none">
        <Defs>
          <RadialGradient id="spot" cx="50%" cy="22%" r="75%">
            <Stop offset="0" stopColor={scheme === 'dark' ? '#ffffff' : '#ffffff'} stopOpacity={scheme === 'dark' ? 0.09 : 0.9} />
            <Stop offset="1" stopColor={scheme === 'dark' ? '#000000' : '#d8d8d4'} stopOpacity={scheme === 'dark' ? 0.5 : 0.55} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width="100%" height="100%" fill="url(#spot)" />
      </Svg>
      {children}
    </View>
  );
}

/** A toggle of the panel with its printed legend: the name above the lever, OFF below, as on the car. */
function Lever({ label, on, onPress, a11y }: { label: string; on: boolean; onPress: () => void; a11y: string }) {
  return (
    <Pressable onPress={() => { thud(); onPress(); }} accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={a11y}
      style={{ alignItems: 'center', minWidth: size.hit }}>
      <T v="caption" tone={on ? 'fg' : 'fg3'}>{label}</T>
      <Toggle on={on} size={size.lever} />
      <T v="caption" tone={on ? 'fg3' : 'fg'}>OFF</T>
    </Pressable>
  );
}
