/* Settings, from what concerns the car to what concerns the app:
   your car; notifications; privacy; display; then the demonstration controls and the facts about the app. */
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { NATIVE, thud, tick } from '../ui/haptics';
import { DataRow, Group, Section, Segmented, SwitchRow, T } from '../ui/kit';
import { OnPhoto, Prefs, usePrefs } from '../ui/prefs';
import { skinOf } from '../ui/skin';
import { font, radius, size, space, textSizes } from '../ui/theme';
import { CARS, CarId, Weather } from '../vehicle/simulated';
import { ACCESS, useVehicle } from '../vehicle/VehicleProvider';

export default function Settings() {
  const { c, prefs, set } = usePrefs();
  const { state: s, client } = useVehicle();
  const insets = useSafeAreaInsets();
  const [speed, setSpeed] = useState(client.speed);
  const [weather, setWeather] = useState<Weather>(client.demoWeather);
  const close = () => { tick(); router.canGoBack() ? router.back() : router.replace('/'); };
  const notify = (p: Partial<Prefs['notify']>) => set({ notify: { ...prefs.notify, ...p } });

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {/* The close button sits where the settings button was pressed: top right. */}
      <View style={{ paddingTop: Math.max(insets.top, space.s3), height: Math.max(insets.top, space.s3) + size.topBar, justifyContent: 'center', alignItems: 'center' }}>
        <T v="body" accessibilityRole="header">Settings</T>
        <CloseButton onPress={close} />
      </View>

      <ScrollView contentContainerStyle={{ padding: space.margin, paddingTop: 0, paddingBottom: insets.bottom + space.s9 }}>
        <View style={{ width: '100%', maxWidth: size.maxContent, alignSelf: 'center' }}>
          {ACCESS.kind === 'test' ? (
            <Section style={{ marginTop: space.s4 }} title="Your car" note="Test access: every car. An owner's app is linked to the chassis number of their car and opens that car only.">
              <View accessibilityRole="radiogroup" accessibilityLabel="Car" style={{ flexDirection: 'row', gap: space.s3 }}>
                {ACCESS.cars.map(id => <CarCard key={id} id={id} on={s.car.id === id} onPress={() => { thud(); client.demoSetCar(id); }} />)}
              </View>
            </Section>
          ) : (
            <Section style={{ marginTop: space.s4 }} title="Your car">
              <Group><DataRow label={s.car.name} value={s.car.chassis} /></Group>
            </Section>
          )}

          <Section title="Notifications" note="Each message carries its action: a car left unlocked can be locked from the message itself.">
            <Group>
              <SwitchRow label="Left unlocked" detail="Ten minutes after the last door closed" on={prefs.notify.unlocked} onChange={v => notify({ unlocked: v })} />
              <SwitchRow label="Charging complete" detail="When the battery reaches its limit" on={prefs.notify.charged} onChange={v => notify({ charged: v })} />
              <SwitchRow label="Tyre pressure" detail="When a tyre is 0.3 bar under the recommended pressure" on={prefs.notify.tyres} onChange={v => notify({ tyres: v })} />
              <SwitchRow label="Alarm" detail="When the alarm sounds or the car is moved while locked" on={prefs.notify.alarm} onChange={v => notify({ alarm: v })} />
            </Group>
          </Section>

          <Section title="Privacy" note="When off, the car stops sending its position, to this app and to Totem. Locks, charge and climate keep working.">
            <Group>
              <SwitchRow label="Share the car's position" detail={s.shareLocation ? 'Shown in Where it is' : 'Not sent by the car'} on={s.shareLocation} onChange={v => client.setLocationSharing(v)} />
            </Group>
          </Section>

          <Section title="Display" note="Auto follows the phone. On iOS and Android the text size chosen in the phone's settings applies as well.">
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
                <T>Charging stops at {s.limit}% and the cabin is ready for {s.departure.time}.</T>
              </View>
              <SwitchRow label="Reduce movement" detail="Screens and readings change without animation" on={prefs.still} onChange={v => set({ still: v })} />
            </Group>
          </Section>

          <Section title="Demonstration" note="The readings come from a model of the car: charging curve, cell voltage, cabin heat balance, locks and tyres. They are not live data.">
            <Group>
              <View style={{ padding: space.s3, gap: space.s3 }}>
                <Segmented label="State of the car" value={s.plug} onChange={v => client.demoSetPlug(v)} options={[['charging', 'Charging'], ['plugged', 'Plugged'], ['unplugged', 'Parked']] as const} />
                <Segmented label="Charger" value={s.source ?? 'ac'} onChange={v => client.demoSetSource(v)} options={[['ac', 'Home'], ['dc', 'Fast']] as const} />
                <Segmented label="Weather" value={weather} onChange={v => { client.demoSetWeather(v); setWeather(v); }} options={[['cold', 'Cold, 3°'], ['cool', 'Cool, 9°'], ['hot', 'Hot, 33°']] as const} />
                <Segmented label="Time" value={speed} onChange={v => { client.speed = v; setSpeed(v); }} options={[[1, 'Real'], [60, '60 times'], [600, '600 times']] as const} />
              </View>
              <SwitchRow label="Right door open" on={s.body.doors.right} onChange={v => client.demoSetOpen('right', v)} />
              <SwitchRow label="Boot open" on={s.body.boot} onChange={v => client.demoSetOpen('boot', v)} />
              <SwitchRow label="Rear right tyre losing air" on={!!s.tyres && s.tyres.rr.bar < 2.2} onChange={v => client.demoSetTyreLow(v)} />
              <SwitchRow label="Tyre pressure sensors" detail="Off shows the app on a car without them" on={!!s.tyres} onChange={v => client.demoSetSensors(v)} />
            </Group>
          </Section>

          <Section title="About" note="Totem Automobili Srl is not sponsored, associated, approved, endorsed nor, in any way, affiliated with Alfa Romeo & Stellantis SPA.">
            <Group>
              <DataRow label="Model" value="GT Electric" />
              <DataRow label="Battery" value={`${s.capacityKwh}`} unit="kWh" />
              <DataRow label="Version" value="1.1" />
            </Group>
          </Section>
        </View>
      </ScrollView>
    </View>
  );
}

function CloseButton({ onPress }: { onPress: () => void }) {
  const { c } = usePrefs();
  const press = useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.spring(press, { toValue: v, useNativeDriver: NATIVE, speed: 40, bounciness: v === 1 ? 10 : 0 }).start();
  return (
    <Animated.View style={{ position: 'absolute', right: space.s3, bottom: (size.topBar - size.hit) / 2, transform: [{ scale: press }] }}>
      <Pressable onPress={onPress} onPressIn={() => to(0.9)} onPressOut={() => to(1)} accessibilityRole="button" accessibilityLabel="Close settings" hitSlop={6}
        style={({ pressed }) => ({ width: size.hit, height: size.hit, borderRadius: radius.capsule, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fill : c.fill2 })}>
        <Svg width={20} height={20} viewBox="0 0 24 24"><Path d="M6 6l12 12M18 6L6 18" stroke={c.fg} strokeWidth={1.4} strokeLinecap="round" /></Svg>
      </Pressable>
    </Animated.View>
  );
}

/** A car to show: its own photograph, its name in italics; the chosen one carries a ring. */
function CarCard({ id, on, onPress }: { id: CarId; on: boolean; onPress: () => void }) {
  const { c, reduceMotion } = usePrefs();
  const car = CARS[id], sk = skinOf(id);
  const sel = useRef(new Animated.Value(on ? 1 : 0)).current;
  const press = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    reduceMotion ? sel.setValue(on ? 1 : 0) : Animated.timing(sel, { toValue: on ? 1 : 0, duration: 360, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: false }).start();
  }, [on]);
  const to = (v: number) => (reduceMotion ? null : Animated.spring(press, { toValue: v, useNativeDriver: NATIVE, speed: 40, bounciness: v === 1 ? 8 : 0 }).start());
  return (
    <Animated.View style={{ flex: 1, transform: [{ scale: press }] }}>
      <Pressable onPress={onPress} onPressIn={() => to(0.97)} onPressOut={() => to(1)}
        accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${car.name}, ${car.chassis}, ${car.paint}`}>
        <Animated.View style={{ borderRadius: radius.group, padding: 3, borderWidth: 2, borderColor: sel.interpolate({ inputRange: [0, 1], outputRange: ['rgba(0,0,0,0)', c.fg] }) }}>
          <View style={{ aspectRatio: 4 / 5, borderRadius: radius.group - 5, overflow: 'hidden', backgroundColor: '#000' }}>
            <Image source={sk.hero} resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} />
            <Svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} viewBox="0 0 10 10" preserveAspectRatio="none">
              <Defs><LinearGradient id={`cg-${id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0.45" stopColor="#000" stopOpacity={0} /><Stop offset="1" stopColor="#000" stopOpacity={0.8} /></LinearGradient></Defs>
              <Rect x={0} y={0} width={10} height={10} fill={`url(#cg-${id})`} />
            </Svg>
            <OnPhoto>
              <View style={{ position: 'absolute', left: space.s3, right: space.s3, bottom: space.s3 }}>
                <T v="name">{car.name}</T>
                <T v="foot" tone="fg2">{`${car.chassis}, ${car.paint}`}</T>
              </View>
            </OnPhoto>
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
