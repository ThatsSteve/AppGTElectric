/* The live readings of the car on the road: the gear selector, the current of the pack on a meter with its zero
   where the car's own power gauge has it, and the last half minute of current. All read only. */
import { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Path, Polyline } from 'react-native-svg';
import { Gear, MOTOR_KW, REGEN_KW, VehicleState } from '../vehicle/types';
import { NATIVE } from './haptics';
import { T } from './kit';
import { usePrefs } from './prefs';
import { size, space, type } from './theme';

/** The scale of the current meter at the pack voltage of the moment, A: full motor and full regeneration, and what the mode allows. */
export function meterOf(s: VehicleState) {
  const a = (kw: number) => (kw * 1000) / s.packV;
  return { amps: s.packA, regenMaxA: a(REGEN_KW), powerMaxA: a(MOTOR_KW), regenModeA: a((REGEN_KW * s.drive.regenPct) / 100), powerModeA: a((MOTOR_KW * s.drive.powerPct) / 100) };
}

const GEARS: Gear[] = ['P', 'R', 'N', 'D'];
const GEAR_NAME: Record<Gear, string> = { P: 'park', R: 'reverse', N: 'neutral', D: 'drive' };

/** P R N D as printed by the selector; the engaged one in full ink with a bar under it, the bar sliding to the next. */
export function Gears({ gear, big }: { gear: Gear; big?: boolean }) {
  const { c, reduceMotion } = usePrefs();
  const i = GEARS.indexOf(gear);
  const x = useRef(new Animated.Value(i)).current;
  useEffect(() => { reduceMotion ? x.setValue(i) : Animated.spring(x, { toValue: i, useNativeDriver: NATIVE, damping: 18, stiffness: 220 }).start(); }, [i]);
  const cell = big ? size.hit : 30, fs = big ? type.t1 : type.t3;
  return (
    <View accessible accessibilityLabel={`Gear ${gear}, ${GEAR_NAME[gear]}`} style={{ flexDirection: 'row', alignSelf: big ? 'center' : 'flex-start' }}>
      {GEARS.map(g => (
        <View key={g} style={{ width: cell, alignItems: 'center' }}>
          <T v="title" tone={g === gear ? 'fg' : 'fg3'} style={{ fontSize: fs, lineHeight: Math.round(fs * 1.2), letterSpacing: 0 }}>{g}</T>
        </View>
      ))}
      <Animated.View style={{ position: 'absolute', bottom: -4, left: cell * 0.25, width: cell * 0.5, height: 2, borderRadius: 1, backgroundColor: c.fg,
        transform: [{ translateX: x.interpolate({ inputRange: [0, 3], outputRange: [0, cell * 3] }) }] }} />
    </View>
  );
}

/** The pack current as a meter, with its zero where the car's gauges have it: regeneration to the left, up to the
   most the car recovers; power to the right, up to the motor's full power. Ticks mark what the mode allows.
   Read at the pack voltage of the moment, so the scale is true in amperes. */
export function PowerMeter({ amps, regenMaxA, powerMaxA, regenModeA, powerModeA, charging }:
  { amps: number; regenMaxA: number; powerMaxA: number; regenModeA: number; powerModeA: number; charging?: boolean }) {
  const { c, reduceMotion } = usePrefs();
  const [w, setW] = useState(0);
  const out = -amps; //                                   drawing is positive on this meter
  const span = regenMaxA + powerMaxA, zero = regenMaxA / span;
  const a = useRef(new Animated.Value(out)).current;
  useEffect(() => { reduceMotion ? a.setValue(out) : Animated.timing(a, { toValue: out, duration: 420, useNativeDriver: false }).start(); }, [out]);
  const px = (v: number) => (Math.max(-regenMaxA, Math.min(powerMaxA, v)) / span) * w;
  const z = zero * w;
  const word = amps > 0.5 ? (charging ? 'Charging' : 'Regenerating') : amps < -0.5 ? 'Drawing power' : 'At rest';
  return (
    <View accessible accessibilityLabel={`${word}, ${Math.abs(amps).toFixed(0)} amperes`}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.s1 }}>
        <T v="fig">{Math.abs(amps).toFixed(0)}</T>
        <T v="unit">A</T>
        <T v="sub" tone="fg" style={{ marginLeft: 'auto' }}>{word}</T>
      </View>
      <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ height: 30, justifyContent: 'center', marginTop: space.s2 }}>
        <View style={{ height: 12, borderRadius: 6, backgroundColor: c.fill2, overflow: 'hidden' }}>
          {w > 0 ? (
            <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, backgroundColor: c.fg,
              left: a.interpolate({ inputRange: [-regenMaxA, 0, powerMaxA], outputRange: [0, z, z], extrapolate: 'clamp' }),
              width: a.interpolate({ inputRange: [-regenMaxA, 0, powerMaxA], outputRange: [z, 0, w - z], extrapolate: 'clamp' }) }} />
          ) : null}
        </View>
        {w > 0 ? (
          <>
            <View style={{ position: 'absolute', left: z - 1, top: 0, bottom: 0, width: 2, backgroundColor: c.fg }} />
            <View style={{ position: 'absolute', left: z + px(-regenModeA) - 0.5, top: 4, bottom: 4, width: 1, backgroundColor: c.fg2 }} />
            <View style={{ position: 'absolute', left: z + px(powerModeA) - 0.5, top: 4, bottom: 4, width: 1, backgroundColor: c.fg2 }} />
          </>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }} importantForAccessibility="no-hide-descendants">
        <T v="caption">Regeneration</T><T v="caption">Power</T>
      </View>
    </View>
  );
}

/** The last half minute of current: power drawn above the line, regeneration below it. The scale follows the
   readings in steps of 100 A and is written under the chart, so a gentle drive still shows its shape. */
export function CurrentChart({ history }: { history: number[] }) {
  const { c } = usePrefs();
  const [w, setW] = useState(300);
  const h = 96, step = (v: number) => Math.max(100, Math.ceil(v / 100) * 100);
  const top = step(Math.max(0, ...history.map(a => -a))), bottom = step(Math.max(0, ...history));
  const y0 = (top / (top + bottom)) * h;
  const y = (amps: number) => Math.max(0, Math.min(h, y0 + (amps / (top + bottom)) * h)); // amps positive into the battery go down
  const pts = history.map((a, i) => `${((i / (history.length - 1)) * w).toFixed(1)},${y(a).toFixed(1)}`);
  return (
    <View style={{ padding: space.margin, paddingBottom: space.s3 }} accessible accessibilityLabel="Pack current over the last 30 seconds">
      <View onLayout={e => setW(e.nativeEvent.layout.width)}>
        <Svg width={w} height={h}>
          <Path d={`M0 0.5H${w}M0 ${h - 0.5}H${w}`} stroke={c.sep} strokeWidth={1} />
          <Path d={`M0 ${y0}H${w}`} stroke={c.fg3} strokeWidth={1} />
          <Path d={`M0 ${y0}L${pts.join('L')}L${w} ${y0}Z`} fill={c.fill2} />
          <Polyline points={pts.join(' ')} stroke={c.fg} strokeWidth={1.8} fill="none" strokeLinejoin="round" />
        </Svg>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.s2 }}>
        <T v="caption">30 seconds ago</T><T v="caption">{`Scale ${top} A drawn, ${bottom} A recovered`}</T>
      </View>
    </View>
  );
}
