/* The drive modes and what each is set to. The mode itself is chosen in the car, on the D N A selector; here the
   owner sets, for Dynamic and for Normal, the current the motor may draw (300 to 1200 A) and the current the
   regenerative brake recovers (0 to 200 A). Advanced Efficiency is managed by the car. The mode in use opens
   first; each mode has its own panel. (Owner, 9 December 2026.) */
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tick } from '../ui/haptics';
import { Group, Stepper, T } from '../ui/kit';
import { Enter, ModalHead } from '../ui/parts';
import { usePrefs } from '../ui/prefs';
import { radius, size, space } from '../ui/theme';
import { DriveMode, MODE_NAME, POWER_MAX_A, POWER_MIN_A, REGEN_MAX_A } from '../vehicle/types';
import { useVehicle } from '../vehicle/VehicleProvider';

const LINE: Record<DriveMode, string> = {
  dynamic: 'The whole of the motor, for the open road',
  normal: 'A measured response for every day',
  efficiency: 'Power and regeneration managed by the car'
};
const POWER_STEP = 50, REGEN_STEP = 10;

export default function Modes() {
  const { c } = usePrefs();
  const { state: s, client } = useVehicle();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState<DriveMode>(s.drive.mode);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ModalHead title="Drive modes" />
      <ScrollView contentContainerStyle={{ padding: space.margin, paddingTop: space.s2, paddingBottom: insets.bottom + space.s9 }}>
        <View style={{ width: '100%', maxWidth: size.maxContent, alignSelf: 'center', gap: space.s3 }}>
          {(['dynamic', 'normal', 'efficiency'] as DriveMode[]).map((m, i) => {
            const on = open === m, inUse = s.drive.mode === m, l = s.drive.limits[m];
            return (
              <Enter key={m} index={i} style={{ borderRadius: radius.group, backgroundColor: c.group, borderWidth: 1.5, borderColor: inUse ? c.fg : 'transparent', overflow: 'hidden' }}>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: on }} accessibilityLabel={`${MODE_NAME[m]}${inUse ? ', in use' : ''}`}
                  onPress={() => { tick(); setOpen(m); }} style={({ pressed }) => ({ padding: space.margin, minHeight: size.row, backgroundColor: pressed ? c.groupHi : 'transparent' })}>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.s3 }}>
                    <T v="section">{MODE_NAME[m]}</T>
                    <T v="sub">{inUse ? 'In use' : m === 'efficiency' ? '' : `${l.powerA} A`}</T>
                  </View>
                  <T v="sub" style={{ marginTop: 2 }}>{LINE[m]}</T>
                </Pressable>
                {on && m !== 'efficiency' ? (
                  <Enter><Group style={{ borderRadius: 0, backgroundColor: 'transparent' }}>
                    <View>
                      <T v="sub" tone="fg" style={{ marginHorizontal: space.margin, marginTop: space.s3 }}>{`Power, ${POWER_MIN_A} to ${POWER_MAX_A} A`}</T>
                      <Stepper label={`${MODE_NAME[m]} power`} value={`${l.powerA}`} unit="A" canDown={l.powerA > POWER_MIN_A} canUp={l.powerA < POWER_MAX_A}
                        onStep={d => client.setLimits(m, { powerA: l.powerA + d * POWER_STEP })} />
                    </View>
                    <View>
                      <T v="sub" tone="fg" style={{ marginHorizontal: space.margin, marginTop: space.s3 }}>{`Regen brake, 0 to ${REGEN_MAX_A} A`}</T>
                      <Stepper label={`${MODE_NAME[m]} regen brake`} value={`${l.regenA}`} unit="A" canDown={l.regenA > 0} canUp={l.regenA < REGEN_MAX_A}
                        onStep={d => client.setLimits(m, { regenA: l.regenA + d * REGEN_STEP })} />
                    </View>
                  </Group></Enter>
                ) : null}
              </Enter>
            );
          })}
          <T v="foot" style={{ marginHorizontal: space.margin }}>The mode is chosen in the car, on the D N A selector. What is set here is sent to the car and marked on the Amps dial.</T>
        </View>
      </ScrollView>
    </View>
  );
}
