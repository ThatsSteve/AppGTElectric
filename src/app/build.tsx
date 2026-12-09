/* The making of the car (owner, 9 December 2026): the main photographs of its own shoot (nine, round 16), in a
   grid that opens full screen, then what was chosen for it, then what was made for it alone, where the repository
   documents it (sources in src/ui/build.ts). A page apart from the car's data, opened from its own section of
   My car. */
import { useState } from 'react';
import { Image, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BUILD, mainPhotos } from '../ui/build';
import { Viewer } from '../ui/Gallery';
import { tick } from '../ui/haptics';
import { Group, Row, Section, T } from '../ui/kit';
import { Enter, ModalHead } from '../ui/parts';
import { usePrefs } from '../ui/prefs';
import { Carbon } from '../ui/dash';
import { radius, size, space } from '../ui/theme';
import { useVehicle } from '../vehicle/VehicleProvider';

export default function Making() {
  const { c } = usePrefs();
  const { state: s } = useVehicle();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [at, setAt] = useState<number | null>(null);
  const b = BUILD[s.car.id] ?? BUILD.amelie, photos = mainPhotos(BUILD[s.car.id] ? s.car.id : 'amelie');
  const col = Math.min(width, size.maxContent + 2 * space.margin) - 2 * space.margin;
  const per = col > 480 ? 4 : 3, gap = space.s1, w = Math.floor((col - gap * (per - 1)) / per);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Carbon />
      <ModalHead title={`The making of ${s.car.name}`} />
      <ScrollView contentContainerStyle={{ padding: space.margin, paddingTop: space.s2, paddingBottom: insets.bottom + space.s9 }}>
        <View style={{ width: '100%', maxWidth: size.maxContent, alignSelf: 'center' }}>
          <Enter index={0} style={{ flexDirection: 'row', flexWrap: 'wrap', gap, borderRadius: radius.group, overflow: 'hidden' }}>
            {photos.map((p, i) => (
              <Pressable key={i} accessibilityRole="imagebutton" accessibilityLabel={p.alt} accessibilityHint="Opens the photograph full screen"
                onPress={() => { tick(); setAt(i); }} style={({ pressed }) => ({ width: w, height: Math.round(w * 1.5), opacity: pressed ? 0.7 : 1 })}>
                <Image source={p.src} resizeMode="cover" style={{ width: '100%', height: '100%', backgroundColor: c.fill2 }} />
              </Pressable>
            ))}
          </Enter>

          <Enter index={1}>
            <Section title="As built">
              <Group>
                <Row label="Chassis" detail={s.car.chassis} />
                {b.sheet.map(r => <Row key={r.label} label={r.label} detail={r.value} />)}
              </Group>
            </Section>
          </Enter>

          {b.bespoke.length ? (
            <Enter index={2}>
              <Section title={`Made for ${s.car.name} alone`}>
                <Group>
                  {b.bespoke.map(x => <View key={x} style={{ paddingHorizontal: space.margin, paddingVertical: space.s4 }}><T v="body">{x}</T></View>)}
                </Group>
              </Section>
            </Enter>
          ) : null}
        </View>
      </ScrollView>
      <Viewer photos={photos} index={at} onClose={() => setAt(null)} />
    </View>
  );
}
