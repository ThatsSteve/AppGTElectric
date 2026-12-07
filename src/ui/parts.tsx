import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { Alert, Animated, Easing, Modal, Platform, Pressable, TextInput, View } from 'react-native';
import { useVehicle } from '../vehicle/VehicleProvider';
import { NATIVE } from './haptics';
import { Button, Group, Roll, Row, SwitchRow, T } from './kit';
import { usePrefs } from './prefs';
import { font, radius, size, space, type } from './theme';

/** The one large figure of a screen, with its companion on the right. */
export function Figure({ value, unit, side, sideLabel, countUp }: { value: string; unit: string; side: string; sideLabel: string; countUp?: boolean }) {
  const { reduceMotion } = usePrefs();
  const [shown, setShown] = useState(countUp && !reduceMotion ? '0' : value);
  const counting = useRef(countUp && !reduceMotion);
  useEffect(() => {
    if (!counting.current) return;
    const a = new Animated.Value(0), to = parseFloat(value);
    const id = a.addListener(({ value: v }) => setShown(String(Math.round(v))));
    Animated.timing(a, { toValue: to, duration: 1300, delay: 500, easing: Easing.out(Easing.cubic), useNativeDriver: false })
      .start(() => { counting.current = false; a.removeListener(id); setShown(value); });
  }, []);
  useEffect(() => { if (!counting.current) setShown(value); }, [value]);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.s3, marginTop: space.s5 }}
      accessible accessibilityLabel={`${value} ${unit}, ${side} ${sideLabel}`}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        <T v="hero" style={{ marginLeft: -2 }}>{shown}</T>
        <T v="unit" style={{ fontSize: type.t1, fontFamily: font.figure, marginLeft: 2 }}>{unit}</T>
      </View>
      <View style={{ alignItems: 'flex-end', marginLeft: 'auto', paddingBottom: 6 }}>
        <Roll value={side} v="fig" />
        <T v="sub">{sideLabel}</T>
      </View>
    </View>
  );
}

/** Departure: charge and cabin ready for a time. */
export function Departure({ compact }: { compact?: boolean }) {
  const { state, client } = useVehicle();
  const { c } = usePrefs();
  const d = state.departure;
  const [time, setTime] = useState(d.time);
  useEffect(() => setTime(d.time), [d.time]);
  const commit = () => { const ok = /^([01]\d|2[0-3]):[0-5]\d$/.test(time); ok ? client.setDeparture({ time }) : setTime(d.time); };
  return (
    <Group>
      <SwitchRow label="Ready for departure" detail={`Charged to ${state.limit}% and warm at ${d.time}`} on={d.enabled} onChange={v => client.setDeparture({ enabled: v })} />
      <Row label="Leaving at">
        <TextInput value={time} onChangeText={setTime} onBlur={commit} onSubmitEditing={commit} inputMode="numeric" maxLength={5}
          accessibilityLabel="Departure time, hours and minutes" selectTextOnFocus
          style={{ fontFamily: font.text, fontSize: type.t3, color: c.fg, backgroundColor: c.fill2, borderRadius: radius.inner, paddingHorizontal: space.s3,
            minHeight: size.hit, minWidth: 92, textAlign: 'center', fontVariant: ['tabular-nums'] }} />
      </Row>
      {!compact ? <SwitchRow label="Prefer night hours" detail="Charging waits for the night tariff when time allows" on={d.offPeak} onChange={v => client.setDeparture({ offPeak: v })} /> : null}
    </Group>
  );
}

/* ---------- confirmation: the system alert on iOS and Android, an equivalent dialog on the web ---------- */
type Ask = { title: string; text: string; ok: string; no: string; then: () => void };
const AskCtx = createContext<(a: Ask) => void>(() => {});
export const useAsk = () => useContext(AskCtx);

export function AskProvider({ children }: { children: ReactNode }) {
  const [a, setA] = useState<Ask | null>(null);
  const { c, reduceMotion } = usePrefs();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (a) { v.setValue(reduceMotion ? 1 : 0); Animated.spring(v, { toValue: 1, useNativeDriver: NATIVE, damping: 16, stiffness: 240 }).start(); } }, [a]);
  const ask = (x: Ask) => {
    if (Platform.OS !== 'web') { Alert.alert(x.title, x.text, [{ text: x.no, style: 'cancel' }, { text: x.ok, style: 'destructive', onPress: x.then }]); return; }
    setA(x);
  };
  return (
    <AskCtx.Provider value={ask}>
      {children}
      <Modal visible={!!a} transparent animationType="fade" onRequestClose={() => setA(null)}>
        <Pressable style={{ flex: 1, backgroundColor: c.scrim, alignItems: 'center', justifyContent: 'center', padding: space.s6 }} onPress={() => setA(null)} accessibilityLabel="Close">
          <Animated.View accessibilityRole="alert" style={{ width: '100%', maxWidth: 360, backgroundColor: c.group, borderRadius: 34, padding: space.s6, gap: space.s3,
            opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1.08, 1] }) }] }}>
            <T v="section">{a?.title ?? ''}</T>
            <T v="sub">{a?.text ?? ''}</T>
            <View style={{ gap: space.s2, marginTop: space.s3 }}>
              <Button primary label={a?.ok ?? ''} onPress={() => { const t = a?.then; setA(null); t?.(); }} style={{ flexBasis: 'auto' }} />
              <Button label={a?.no ?? ''} onPress={() => setA(null)} style={{ flexBasis: 'auto' }} />
            </View>
          </Animated.View>
        </Pressable>
      </Modal>
    </AskCtx.Provider>
  );
}
