/* The car's own instruments, read only: the dial with speed and pack current, the two rotary selectors (gear R N D,
   drive mode D N A) and the start button lamp. Everything that moves runs on the native thread: the dial's arc with
   Reanimated (useAnimatedProps), the selectors with the native driver of Animated. Readings arrive twice a second;
   the arc glides between them in the same half second, so it moves continuously instead of jumping. */
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Reanimated, { Easing as REasing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Line, Path, Polyline, Text as SvgText } from 'react-native-svg';
import { DriveMode, Gear, POWER_MAX_A, REGEN_MAX_A, VehicleState } from '../vehicle/types';
import { NATIVE } from './haptics';
import { T } from './kit';
import { usePrefs } from './prefs';
import { font, space } from './theme';

const APath = Reanimated.createAnimatedComponent(Path);

/* ---------- the dial ---------- */
const SWEEP = 240; //                       degrees of the scale, open at the bottom like the car's gauges
const START = -SWEEP / 2; //                0 degrees is straight up, angles grow clockwise
const SPAN_A = POWER_MAX_A + REGEN_MAX_A;
const ZERO = START + (SWEEP * REGEN_MAX_A) / SPAN_A; // zero current: regeneration to its left, power to its right
const angleOfA = (out: number) => ZERO + (out / SPAN_A) * SWEEP;
const polar = (R: number, r: number, a: number) => [R + Math.sin((a * Math.PI) / 180) * r, R - Math.cos((a * Math.PI) / 180) * r];
function arc(R: number, r: number, a0: number, a1: number) {
  const [x0, y0] = polar(R, r, a0), [x1, y1] = polar(R, r, a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

/** Speed in the middle; around it the pack current on one scale from 200 A of regeneration to 1100 A of power,
   zero where the two meet; two fine ticks mark what the drive mode allows. */
export function Dial({ s, size: D, speed, speedUnit }: { s: VehicleState; size: number; speed: string; speedUnit: string }) {
  const { c, reduceMotion } = usePrefs();
  const R = D / 2, r = D * 0.43, sw = Math.max(6, D * 0.045);
  const L = (SWEEP / 360) * 2 * Math.PI * r, perA = L / SPAN_A, z = REGEN_MAX_A * perA; // length of the scale, of 1 A, to zero
  const out = -s.packA; //                              drawing is positive on the dial
  const v = useSharedValue(out);
  useEffect(() => {
    v.value = reduceMotion ? out : withTiming(out, { duration: 480, easing: REasing.linear });
  }, [out, reduceMotion]);
  const fill = useAnimatedProps(() => {
    const a = Math.max(-REGEN_MAX_A, Math.min(POWER_MAX_A, v.value)), len = Math.abs(a) * perA;
    return { strokeDasharray: `${len} ${2 * L}`, strokeDashoffset: a < 0 ? len - z : -z };
  });
  const tick = (a: number, r0: number, r1: number, color: string, w: number, k: string) => {
    const [x0, y0] = polar(R, r0, a), [x1, y1] = polar(R, r1, a);
    return <Line key={k} x1={x0} y1={y0} x2={x1} y2={y1} stroke={color} strokeWidth={w} strokeLinecap="round" />;
  };
  const marks = [];
  for (let A = 250; A < POWER_MAX_A; A += 250) marks.push(tick(angleOfA(A), r + sw * 0.9, r + sw * 1.5, c.fg3, 1, `p${A}`));
  marks.push(tick(angleOfA(-100), r + sw * 0.9, r + sw * 1.5, c.fg3, 1, 'r100'));
  marks.push(tick(ZERO, r - sw * 0.9, r + sw * 1.7, c.fg, 2, 'zero'));
  marks.push(tick(angleOfA((POWER_MAX_A * s.drive.powerPct) / 100), r - sw * 0.6, r + sw * 0.6, c.bg, 2, 'pmode'));
  marks.push(tick(angleOfA((-REGEN_MAX_A * s.drive.regenPct) / 100), r - sw * 0.6, r + sw * 0.6, c.bg, 2, 'rmode'));
  const amps = Math.abs(s.packA);
  const word = s.packA > 0.5 ? (s.charger.status === 'charging' ? 'charging' : 'regeneration') : s.packA < -0.5 ? 'power' : 'at rest';
  const big = Math.round(D * 0.25);
  return (
    <View style={{ width: D, height: D * 0.86, alignSelf: 'center' }}
      accessible accessibilityLabel={`${speed} ${speedUnit}. ${word}, ${amps.toFixed(0)} amperes`}>
      <Svg width={D} height={D} style={{ position: 'absolute', top: 0, left: 0 }}>
        <Path d={arc(R, r, START, START + SWEEP)} stroke={c.fill2} strokeWidth={sw} fill="none" strokeLinecap="round" />
        <APath d={arc(R, r, START, START + SWEEP)} stroke={c.fg} strokeWidth={sw} fill="none" animatedProps={fill} />
        {marks}
      </Svg>
      <View style={{ position: 'absolute', left: 0, right: 0, top: D * 0.24, alignItems: 'center' }}>
        <T v="hero" style={{ fontSize: big, lineHeight: Math.round(big * 0.95) }}>{speed}</T>
        <T v="sub">{speedUnit}</T>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: space.s2 }}>
          <T v="value">{amps.toFixed(0)}</T><T v="unit" style={{ marginLeft: 3 }}>{`A ${word}`}</T>
        </View>
      </View>
      <View style={{ position: 'absolute', left: D * 0.06, right: D * 0.06, bottom: 0, flexDirection: 'row', justifyContent: 'space-between' }}
        importantForAccessibility="no-hide-descendants">
        <T v="caption">{`${REGEN_MAX_A} A`}</T><T v="caption">{`${POWER_MAX_A} A`}</T>
      </View>
    </View>
  );
}

/* The rotary selectors and the start button are pictures of the real parts: see cad.tsx. */
export { Selector, StartLamp } from './cad';

export const GEAR_STOPS = [['R', 'R'], ['N', 'N'], ['D', 'D']] as const satisfies readonly (readonly [Gear, string])[];
export const GEAR_NAME: Record<Gear, string> = { R: 'Reverse', N: 'Neutral', D: 'Drive' };
export const MODE_STOPS = [['dynamic', 'D'], ['normal', 'N'], ['efficiency', 'A']] as const satisfies readonly (readonly [DriveMode, string])[];

/* ---------- the last half minute of current ---------- */
/** Power drawn above the line, regeneration below it. The scale follows the readings in steps of 100 A and is
   written under the chart, so a gentle drive still shows its shape. */
export function CurrentChart({ history }: { history: number[] }) {
  const { c } = usePrefs();
  const [w, setW] = useState(300);
  const h = 96, step = (v: number) => Math.max(100, Math.ceil(v / 100) * 100);
  const top = step(Math.max(0, ...history.map(a => -a))), bottom = step(Math.max(0, ...history));
  const y0 = (top / (top + bottom)) * h;
  const y = (amps: number) => Math.max(0, Math.min(h, y0 + (amps / (top + bottom)) * h));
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

