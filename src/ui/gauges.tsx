/* The portholes: the round instruments of the app, drawn after the owner's sketches of 9 December 2026.
   A porthole is a set of fine concentric white lines, open at the bottom. The lines light up in colour from the
   zero of the scale to the reading, a needle marks the reading and the figure stands in the middle.
   Speed: zero on the left, red up to the speed, the end of the scale red. Current: zero at the top, red to the right
   for power, blue to the left for regeneration. Climate: red to the left for the heater, blue to the right for the A/C.
   Readings arrive twice a second; lines and needle glide between them on the UI thread (Reanimated). */
import { ReactNode, useEffect } from 'react';
import { View } from 'react-native';
import Reanimated, { Easing, SharedValue, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Line, Path } from 'react-native-svg';
import { AC_COLD_C, POWER_MAX_A, REGEN_MAX_A, SPEED_MAX_KMH, VehicleState } from '../vehicle/types';
import { deg, speedN, speedU } from './format';
import { T } from './kit';
import { usePrefs } from './prefs';
import { space } from './theme';

const APath = Reanimated.createAnimatedComponent(Path);

/** Colours of the instruments: the red and the blue printed on the car's own heating scale. An exception to the
   monochrome frame asked by the owner, kept to the instruments (app/METODO.md, A34). */
export const HOT = '#e0283c';
export const COLD = '#4c7df0';

const HALF = 110, START = -HALF, SWEEP = 2 * HALF; // degrees; 0 is straight up, angles grow clockwise
const RINGS = 5;
const polar = (R: number, r: number, a: number) => [R + Math.sin((a * Math.PI) / 180) * r, R - Math.cos((a * Math.PI) / 180) * r];
function arc(R: number, r: number, a0: number, a1: number) {
  const [x0, y0] = polar(R, r, a0), [x1, y1] = polar(R, r, a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}
const ringR = (D: number, i: number) => D * (0.475 - i * 0.034);

/** One line lit from the zero of the scale to the angle of the reading, on its side of the zero. */
function Lit({ D, i, v, zero, side, color }: { D: number; i: number; v: SharedValue<number>; zero: number; side: 1 | -1; color: string }) {
  const R = D / 2, r = ringR(D, i), per = (2 * Math.PI * r) / 360, total = SWEEP * per;
  const props = useAnimatedProps(() => {
    const a = Math.min(START + SWEEP, Math.max(START, v.value));
    const len = Math.max(0, side > 0 ? a - zero : zero - a) * per;
    const from = (side > 0 ? zero : a) - START;
    return { strokeDasharray: `${len} ${2 * total}`, strokeDashoffset: -from * per };
  });
  return <APath d={arc(R, r, START, START + SWEEP)} stroke={color} strokeWidth={Math.max(2, D * 0.011)} fill="none" animatedProps={props} />;
}

function useGlide(to: number) {
  const { reduceMotion } = usePrefs();
  const v = useSharedValue(to);
  useEffect(() => { v.value = reduceMotion ? to : withTiming(to, { duration: 480, easing: Easing.linear }); }, [to, reduceMotion]);
  return v;
}

type PortholeProps = {
  size: number;
  /** Angle of the zero of the scale. */
  zero?: number;
  /** Angle the lines are lit to on the right of the zero (hi) and on its left (lo). */
  hi?: number; lo?: number; hiColor?: string; loColor?: string;
  /** Angle of the needle; none if null. */
  needle?: number | null; needleColor?: string;
  /** The outer line in the hi colour from this angle to the end of the scale. */
  redFrom?: number;
  /** Fine marks outside the lines, at these angles: what the drive mode allows. */
  marks?: number[];
  ends?: [string, string];
  label: string;
  children: ReactNode;
};

export function Porthole({ size: D, zero = START, hi = zero, lo = zero, hiColor = HOT, loColor = COLD, needle = null, needleColor = HOT, redFrom, marks = [], ends, label, children }: PortholeProps) {
  const { c } = usePrefs();
  const R = D / 2, H = Math.round(D * 0.69);
  const vh = useGlide(Math.max(zero, hi)), vl = useGlide(Math.min(zero, lo)), vn = useGlide(needle ?? zero);
  const hand = useAnimatedStyle(() => ({ transform: [{ rotate: `${vn.value}deg` }] }));
  const rings = Array.from({ length: RINGS }, (_, i) => i);
  const r0 = ringR(D, 0), r4 = ringR(D, RINGS - 1);
  return (
    <View style={{ width: D, height: H, alignSelf: 'center' }} accessible accessibilityRole="image" accessibilityLabel={label}>
      <Svg width={D} height={D} style={{ position: 'absolute', top: 0, left: 0 }}>
        {rings.map(i => <Path key={i} d={arc(R, ringR(D, i), START, START + SWEEP)} stroke={c.fg} strokeOpacity={0.5 - i * 0.07} strokeWidth={Math.max(1, D * 0.005)} fill="none" />)}
        {redFrom !== undefined ? <Path d={arc(R, r0, redFrom, START + SWEEP)} stroke={hiColor} strokeWidth={Math.max(2, D * 0.011)} fill="none" /> : null}
        {rings.map(i => <Lit key={`h${i}`} D={D} i={i} v={vh} zero={zero} side={1} color={hiColor} />)}
        {zero > START ? rings.map(i => <Lit key={`l${i}`} D={D} i={i} v={vl} zero={zero} side={-1} color={loColor} />) : null}
        {zero > START ? (() => { const [x0, y0] = polar(R, r4 - D * 0.012, zero), [x1, y1] = polar(R, r0 + D * 0.012, zero); return <Line x1={x0} y1={y0} x2={x1} y2={y1} stroke={c.fg} strokeWidth={1.5} />; })() : null}
        {marks.map((a, k) => { const [x0, y0] = polar(R, r0 + D * 0.008, a), [x1, y1] = polar(R, r0 + D * 0.03, a); return <Line key={k} x1={x0} y1={y0} x2={x1} y2={y1} stroke={c.fg} strokeWidth={2} strokeLinecap="round" />; })}
      </Svg>
      {needle !== null ? (
        <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, width: D, height: D }, hand]}>
          <View style={{ position: 'absolute', left: R - 1.5, top: R - r0 - D * 0.012, width: 3, height: r0 - r4 + D * 0.024, borderRadius: 2, backgroundColor: needleColor }} />
        </Reanimated.View>
      ) : null}
      <View style={{ position: 'absolute', left: 0, right: 0, top: D * 0.2, height: D * 0.42, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
      {ends ? (
        <View style={{ position: 'absolute', left: D * 0.02, right: D * 0.02, bottom: 0, flexDirection: 'row', justifyContent: 'space-between' }} importantForAccessibility="no-hide-descendants">
          <T v="caption">{ends[0]}</T><T v="caption">{ends[1]}</T>
        </View>
      ) : null}
    </View>
  );
}

function Centre({ figure, unit, size: D, tone }: { figure: string; unit: string; size: number; tone?: string }) {
  const big = Math.round(D * 0.21);
  return (
    <>
      <T v="hero" style={[{ fontSize: big, lineHeight: Math.round(big * 1.02) }, tone ? { color: tone } : null]}>{figure}</T>
      <T v="sub" style={{ marginTop: -space.s1 / 2 }}>{unit}</T>
    </>
  );
}

/** Speed: the lines turn red from zero up to the speed, the needle rides the edge of the red. */
export function SpeedGauge({ s, size }: { s: VehicleState; size: number }) {
  const { prefs } = usePrefs();
  const a = START + SWEEP * Math.min(1, s.speedKmh / SPEED_MAX_KMH), n = speedN(s.speedKmh, prefs), u = speedU(prefs);
  return (
    <Porthole size={size} hi={a} needle={a} redFrom={START + SWEEP * 0.88} ends={['0', speedN(SPEED_MAX_KMH, prefs)]} label={`Speed, ${n} ${u}`}>
      <Centre figure={n} unit={u} size={size} />
    </Porthole>
  );
}

/** Current of the pack: zero at the top; to the right, red, the amperes drawn; to the left, blue, the amperes
   recovered when slowing. Two marks show what the drive mode allows. */
export function AmpGauge({ s, size }: { s: VehicleState; size: number }) {
  const out = -s.packA; //                              drawing is positive on the instrument
  const a = out >= 0 ? HALF * Math.min(1, out / POWER_MAX_A) : -HALF * Math.min(1, -out / REGEN_MAX_A);
  const shown = Math.round(Math.abs(out)), sign = shown === 0 ? '' : out > 0 ? '+' : '−';
  const word = shown === 0 ? 'at rest' : out > 0 ? 'power' : s.charger.status === 'charging' ? 'charging' : 'regeneration';
  return (
    <Porthole size={size} zero={0} hi={Math.max(0, a)} lo={Math.min(0, a)} needle={a}
      marks={[(HALF * s.drive.powerA) / POWER_MAX_A, (-HALF * s.drive.regenA) / REGEN_MAX_A]}
      ends={[`−${REGEN_MAX_A}`, `+${POWER_MAX_A}`]} label={`Current, ${shown} amperes, ${word}`}>
      <Centre figure={`${sign}${shown}`} unit={`Amps, ${word}`} size={size} tone={shown === 0 ? undefined : out > 0 ? HOT : COLD} />
    </Porthole>
  );
}

/** Climate: to the left, red, the heater (level 1 at two thirds of the way down, level 2 to the bottom); to the
   right, blue, the power of the A/C, down to 16° at full power. In the middle the air the A/C gives, or the heater's level. */
export function ClimateGauge({ s, size }: { s: VehicleState; size: number }) {
  const { prefs } = usePrefs();
  const k = s.climate;
  const heat = k.heat === 2 ? -HALF : k.heat === 1 ? -HALF * 0.66 : 0, cool = k.ac ? (HALF * k.acPowerPct) / 100 : 0;
  const figure = k.airC !== null ? deg(k.airC, prefs) : k.heat ? `${k.heat}` : 'Off';
  const unit = k.airC !== null ? (k.heat ? `A/C air, heat ${k.heat}` : 'A/C air') : k.heat ? 'Heat level' : 'Climate';
  return (
    <Porthole size={size} zero={0} hi={cool} lo={heat} hiColor={COLD} loColor={HOT} needle={k.ac ? cool : k.heat ? heat : 0} needleColor={k.ac ? COLD : k.heat ? HOT : '#ffffff'}
      ends={['Heat 2', `A/C ${deg(AC_COLD_C, prefs)}`]} label={`Climate. ${k.heat ? `Heater level ${k.heat}` : 'Heater off'}, ${k.ac ? `A/C at ${k.acPowerPct} percent` : 'A/C off'}`}>
      <Centre figure={figure} unit={unit} size={size} />
    </Porthole>
  );
}
