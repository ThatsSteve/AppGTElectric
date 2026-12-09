/* Live readings: a page of its own over Drive (owner, 9 December 2026, round 15), to open while driving or standing.
   At the top, always in view, what drives the car: speed and current, large, then the gear and the drive mode.
   Under them the readings of second rank. A large key at the foot closes the page at once, under the thumb; the
   cross at the top right does the same. Read only. */
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GEAR_NAME } from '../ui/controls';
import { deg, fix, isolation, modeName, speedN, speedU } from '../ui/format';
import { COLD, HOT } from '../ui/gauges';
import { tick } from '../ui/haptics';
import { Button, DataRow, Group, T } from '../ui/kit';
import { ModalHead } from '../ui/parts';
import { usePrefs } from '../ui/prefs';
import { Carbon } from '../ui/dash';
import { font, size, space } from '../ui/theme';
import { useVehicle } from '../vehicle/VehicleProvider';

const MODE_LETTER = { dynamic: 'D', normal: 'N', efficiency: 'A' } as const;

/** One of the driving figures at the top: the figure in DIN, its unit or its name under it. */
function Lead({ text, under, fs, sign, color, grow }: { text: string; under: string; fs: number; sign?: string; color?: string; grow?: boolean }) {
  return (
    <View style={{ flex: grow ? 1 : undefined, alignItems: 'center' }} accessible accessibilityLabel={`${sign === '−' ? 'minus ' : ''}${text} ${under}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {sign ? <T v="value" style={{ fontFamily: font.din, fontSize: fs * 0.45, lineHeight: fs, color, marginRight: 2 }}>{sign}</T> : null}
        <T v="hero" lines={1} style={{ fontFamily: font.din, fontSize: fs, lineHeight: Math.round(fs * 1.04), color }}>{text}</T>
      </View>
      <T v="caption" tone="fg2" lines={1} style={{ fontFamily: font.din, fontSize: 15, lineHeight: 20, letterSpacing: 1.2, textTransform: 'uppercase' }}>{under}</T>
    </View>
  );
}

export default function Readings() {
  const { c, prefs } = usePrefs();
  const { state: s } = useVehicle();
  const insets = useSafeAreaInsets();
  const out = -s.packA, shown = Math.round(Math.abs(out));
  const iso = isolation(s);
  const close = () => { tick(); router.canGoBack() ? router.back() : router.replace('/'); };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Carbon />
      <ModalHead title="Live readings" />
      <View style={{ width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingHorizontal: space.margin, paddingTop: space.s2, paddingBottom: space.s5, gap: space.s5 }}>
        <View style={{ flexDirection: 'row' }}>
          <Lead grow text={speedN(s.speedKmh, prefs)} under={speedU(prefs)} fs={84} />
          <Lead grow text={`${shown}`} under="Amps" fs={84} sign={shown === 0 ? undefined : out > 0 ? '+' : '−'} color={shown === 0 ? undefined : out > 0 ? HOT : COLD} />
        </View>
        <View style={{ flexDirection: 'row' }}>
          <Lead grow text={s.gear} under={GEAR_NAME[s.gear]} fs={48} />
          <Lead grow text={MODE_LETTER[s.drive.mode]} under={modeName(s)} fs={48} color={s.drive.mode === 'dynamic' ? HOT : s.drive.mode === 'efficiency' ? COLD : undefined} />
        </View>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.margin, paddingBottom: space.s4 }}>
        <View style={{ width: '100%', maxWidth: size.maxContent, alignSelf: 'center' }}>
          <Group>
            <DataRow label="400 V stop button" value={s.hv ? 'On' : 'Off'} />
            <DataRow label="Motor temperature" value={deg(s.motorC, prefs)} />
            <DataRow label="Battery temperature" value={deg(s.batteryC, prefs)} />
            <DataRow label="Isolation" value={iso.value} unit={iso.unit} extra={iso.word} />
            <DataRow label="Battery voltage" value={fix(s.packV)} unit="V" />
            <DataRow label="12 V battery voltage" value={fix(s.auxV, 1)} unit="V" />
          </Group>
        </View>
      </ScrollView>
      <View style={{ width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingHorizontal: space.margin, paddingTop: space.s2, paddingBottom: Math.max(insets.bottom, space.s4), flexDirection: 'row' }}>
        <Button primary label="Close" onPress={close} style={{ flexBasis: 'auto' }} />
      </View>
    </View>
  );
}
