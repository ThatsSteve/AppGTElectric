/* The plancia: the dashboard of the car carried on into the app. A dark slab in either theme, as the car's own
   dashboard, lit from above; on it the dial with speed and pack current, and under it the three controls the
   driver touches, as real parts in the metal of the car: the start button in its bezel, the gear selector and the
   drive mode selector on its D N A bezel. The dial opens Drive where it is given somewhere to go. */
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Selector, StartLamp } from './cad';
import { Dial, GEAR_NAME, GEAR_STOPS, MODE_STOPS } from './drive';
import { modeName, speedN, speedU } from './format';
import { tick } from './haptics';
import { Stage } from './parts';
import { OnPhoto, usePrefs } from './prefs';
import { space } from './theme';
import { VehicleState } from '../vehicle/types';

export function Plancia({ s, width: W, dial: D, control: K, openDrive }: { s: VehicleState; width: number; dial: number; control: number; openDrive?: boolean }) {
  const { prefs } = usePrefs();
  const dial = <Dial s={s} size={D} speed={speedN(s.speedKmh, prefs)} speedUnit={speedU(prefs)} />;
  return (
    <OnPhoto>
      <Stage style={{ width: W, alignSelf: 'center' }}>
        <View style={{ paddingTop: space.s4, paddingBottom: space.s4 }}>
          {openDrive ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Drive" accessibilityHint="Opens Drive" onPress={() => { tick(); router.navigate('/drive'); }}
              style={({ pressed }) => ({ alignSelf: 'center', opacity: pressed ? 0.7 : 1 })}>{dial}</Pressable>
          ) : dial}
          <View style={{ flexDirection: 'row', justifyContent: 'space-evenly', marginTop: space.s3 }}>
            <StartLamp on={s.on} size={K} />
            <Selector control="gear" value={s.gear} stops={GEAR_STOPS} label="Gear" name={GEAR_NAME[s.gear]} size={K} />
            <Selector control="mode" value={s.drive.mode} stops={MODE_STOPS} label="Mode" name={s.drive.mode === 'efficiency' ? 'Efficiency' : modeName(s)} size={K} />
          </View>
        </View>
      </Stage>
    </OnPhoto>
  );
}
