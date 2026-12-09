/* Settings, from what concerns the car to what concerns the app: your car; notifications; display; the facts
   about the app. What serves the development (choice of the car, simulated car) is at the foot of My car. */
import { router } from 'expo-router';
import { useRef } from 'react';
import { Easing, Animated, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { NATIVE, tick } from '../ui/haptics';
import { DataRow, Group, Row, Section, Segmented, SwitchRow, T } from '../ui/kit';
import { Enter } from '../ui/parts';
import { OnPhoto, Prefs, usePrefs } from '../ui/prefs';
import { Carbon } from '../ui/dash';
import { skinOf } from '../ui/skin';
import { arrive, font, motion, radius, size, space, textSizes } from '../ui/theme';
import { CARS, CarId, Use } from '../vehicle/simulated';
import { modeName } from '../ui/format';
import { useVehicle } from '../vehicle/VehicleProvider';

export default function Settings() {
  const { c, prefs, set } = usePrefs();
  const { state: s } = useVehicle();
  const insets = useSafeAreaInsets();
  const close = () => { tick(); router.canGoBack() ? router.back() : router.replace('/'); };
  const notify = (p: Partial<Prefs['notify']>) => set({ notify: { ...prefs.notify, ...p } });

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Carbon />
      {/* The close button sits where the settings button was pressed: top right. */}
      <View style={{ paddingTop: Math.max(insets.top, space.s3), height: Math.max(insets.top, space.s3) + size.topBar, justifyContent: 'center', alignItems: 'center' }}>
        <T v="body" accessibilityRole="header">Settings</T>
        <CloseButton onPress={close} />
      </View>

      <ScrollView contentContainerStyle={{ padding: space.margin, paddingTop: 0, paddingBottom: insets.bottom + space.s9 }}>
        <View style={{ width: '100%', maxWidth: size.maxContent, alignSelf: 'center' }}>
          <Enter index={0}><Section style={{ marginTop: space.s4 }} title="Your car">
            <Group>
              <View style={{ padding: space.margin, paddingBottom: space.s4 }}>
                <T v="name" style={{ fontSize: 34, lineHeight: 40 }}>{`Totem ${s.car.name}`}</T>
                <T v="lead" style={{ marginTop: 2 }}>{`The GT Electric of ${s.car.owner}`}</T>
              </View>
              <DataRow label="Chassis" value={s.car.chassis} />
              <Row label="Paint" detail={s.car.paint} />
            </Group>
          </Section></Enter>

          <Enter index={1}><Section title="Notifications" note="Sent when the car reports a change in its charging.">
            <Group>
              <SwitchRow label="Charging complete" detail="When the battery is full" on={prefs.notify.charged} onChange={v => notify({ charged: v })} />
              <SwitchRow label="Charging stopped" detail="When charging ends before the battery is full" on={prefs.notify.interrupted} onChange={v => notify({ interrupted: v })} />
            </Group>
          </Section></Enter>
          <Enter index={2}><Section title="Display" note="Auto follows the phone. On iOS and Android the text size chosen in the phone's settings applies as well.">
            <Group>
              <View style={{ padding: space.s3, gap: space.s3 }}>
                <Segmented label="Theme" value={prefs.theme} onChange={v => set({ theme: v })} options={[['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']] as const} />
                <Segmented label="Distance" value={prefs.units} onChange={v => set({ units: v })} options={[['km', 'Kilometres'], ['mi', 'Miles']] as const} />
                <Segmented label="Temperature" value={prefs.deg} onChange={v => set({ deg: v })} options={[['C', 'Celsius'], ['F', 'Fahrenheit']] as const} />
              </View>
              <View accessibilityRole="radiogroup" accessibilityLabel="Text size" style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', padding: space.s3 }}>
                {textSizes.map((t, i) => {
                  const on = t.key === prefs.text;
                  return (
                    <Pressable key={t.key} accessibilityRole="radio" accessibilityLabel={`Text size ${t.label}`} accessibilityState={{ checked: on }}
                      onPress={() => { tick(); set({ text: t.key }); }}
                      style={{ minWidth: size.hit, minHeight: size.hit + 8, borderRadius: radius.inner, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 6,
                        backgroundColor: on ? c.fill : 'transparent' }}>
                      <T v="body" style={{ fontFamily: font.text, fontSize: 13 + i * 3, lineHeight: 16 + i * 4 }}>A</T>
                    </Pressable>
                  );
                })}
              </View>
              <View style={{ paddingHorizontal: space.margin, paddingBottom: space.s4 }}>
                <T v="sub">{textSizes.find(t => t.key === prefs.text)?.label}</T>
                <T>The battery is at {Math.round(s.soc)}%, in {modeName(s)} mode.</T>
              </View>
              <SwitchRow label="Reduce movement" detail="Screens and readings change without animation" on={prefs.still} onChange={v => set({ still: v })} />
            </Group>
          </Section></Enter>

          <Enter index={3}><Section title="About" note="Totem Automobili Srl is not sponsored, associated, approved, endorsed nor, in any way, affiliated with Alfa Romeo & Stellantis SPA.">
            <Group>
              <DataRow label="Model" value="GT Electric" />
              <DataRow label="Battery" value={`${s.capacityKwh}`} unit="kWh" />
              <DataRow label="Version" value="1.3" />
            </Group>
          </Section></Enter>
        </View>
      </ScrollView>
    </View>
  );
}

function CloseButton({ onPress }: { onPress: () => void }) {
  const { c } = usePrefs();
  const press = useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.timing(press, { toValue: v, duration: v < 1 ? motion.tap : motion.quick, easing: arrive, useNativeDriver: NATIVE }).start();
  return (
    <Animated.View style={{ position: 'absolute', right: space.s3, bottom: (size.topBar - size.hit) / 2, transform: [{ scale: press }] }}>
      <Pressable onPress={onPress} onPressIn={() => to(0.9)} onPressOut={() => to(1)} accessibilityRole="button" accessibilityLabel="Close settings" hitSlop={6}
        style={({ pressed }) => ({ width: size.hit, height: size.hit, borderRadius: radius.capsule, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fill : c.fill2 })}>
        <Svg width={20} height={20} viewBox="0 0 24 24"><Path d="M6 6l12 12M18 6L6 18" stroke={c.fg} strokeWidth={1.4} strokeLinecap="round" /></Svg>
      </Pressable>
    </Animated.View>
  );
}
