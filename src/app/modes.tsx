/* The drive modes and what each is set to (owner, 9 December 2026, round 15). The mode itself is chosen in the
   car, on the D N A selector; here the owner sets, for each of the three, the current the motor may draw (Power)
   and the current the regenerative brake recovers (Regen brake). Advanced Efficiency is set in the same way, with
   a lower ceiling of power. The page stands in the middle of the screen; the mode in use opens first; each mode is
   a panel that opens on its two values, large, in DIN, with keys that keep stepping while held. */
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Reveal } from '../ui/controls';
import { COLD, HOT } from '../ui/gauges';
import { tick } from '../ui/haptics';
import { Stepper, T } from '../ui/kit';
import { Enter, ModalHead } from '../ui/parts';
import { usePrefs } from '../ui/prefs';
import { font, radius, size, space } from '../ui/theme';
import { DriveMode, MODE_NAME, POWER_CAP_A, POWER_MIN_A, REGEN_MAX_A } from '../vehicle/types';
import { useVehicle } from '../vehicle/VehicleProvider';

const LINE: Record<DriveMode, string> = {
  dynamic: 'The whole of the motor, for the open road',
  normal: 'A measured response for every day',
  efficiency: 'The longest road from every charge'
};
const LETTER: Record<DriveMode, string> = { dynamic: 'D', normal: 'N', efficiency: 'A' };
const POWER_STEP = 50, REGEN_STEP = 10;

export default function Modes() {
  const { c } = usePrefs();
  const { state: s, client } = useVehicle();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState<DriveMode>(s.drive.mode);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ModalHead title="Drive modes" />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: space.margin, paddingBottom: insets.bottom + space.s7 }}>
        <View style={{ width: '100%', maxWidth: size.maxContent, alignSelf: 'center', gap: space.s3 }}>
          {(['dynamic', 'normal', 'efficiency'] as DriveMode[]).map((m, i) => {
            const on = open === m, inUse = s.drive.mode === m, l = s.drive.limits[m];
            const ink = m === 'dynamic' ? HOT : m === 'efficiency' ? COLD : c.fg;
            return (
              <Enter key={m} index={i} style={{ borderRadius: radius.group, backgroundColor: c.group, borderWidth: 1.5, borderColor: inUse ? c.fg : 'transparent', overflow: 'hidden' }}>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: on }} accessibilityLabel={`${MODE_NAME[m]}${inUse ? ', in use' : ''}, power ${l.powerA} amperes, regen brake ${l.regenA} amperes`}
                  onPress={() => { tick(); setOpen(m); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.s4, padding: space.margin, minHeight: 76, backgroundColor: pressed ? c.groupHi : 'transparent' })}>
                  <T v="value" style={{ fontFamily: font.din, fontSize: 44, lineHeight: 46, width: 34, textAlign: 'center', color: ink }}>{LETTER[m]}</T>
                  <View style={{ flex: 1 }}>
                    <T v="section">{MODE_NAME[m]}</T>
                    <T v="sub" style={{ marginTop: 2 }}>{inUse ? 'In use now' : LINE[m]}</T>
                  </View>
                </Pressable>
                <Reveal open={on}>
                  <View style={{ paddingBottom: space.s3 }}>
                    <Stepper big title="Power" label={`${MODE_NAME[m]} power`} value={`${l.powerA}`} unit="A" canDown={l.powerA > POWER_MIN_A} canUp={l.powerA < POWER_CAP_A[m]}
                      onStep={d => client.setLimits(m, { powerA: l.powerA + d * POWER_STEP })} />
                    <Stepper big title="Regen brake" label={`${MODE_NAME[m]} regen brake`} value={`${l.regenA}`} unit="A" canDown={l.regenA > 0} canUp={l.regenA < REGEN_MAX_A}
                      onStep={d => client.setLimits(m, { regenA: l.regenA + d * REGEN_STEP })} />
                  </View>
                </Reveal>
              </Enter>
            );
          })}
          <T v="foot" style={{ marginHorizontal: space.margin, textAlign: 'center' }}>The mode is chosen in the car, on the D N A selector. What is set here is sent to the car and marked on the Amps dial.</T>
        </View>
      </ScrollView>
    </View>
  );
}
