/* The instruments, drawn after the real dials of the GT Electric (photograph of the printed faces, owner,
   9 December 2026): white numerals around the scale, long and short marks, a band of fine concentric lines in the
   middle that lights up in colour from the zero to the reading, a red band where the scale ends, the legend printed
   on the face. In the app the hub of the needle leaves its place to the figure, large, in the centre.
   Speed: zero on the left. Current: zero at the top, red to the right for power, blue to the left for regeneration.
   Climate: red to the left for the heater, blue to the right for the A/C.
   Readings arrive twice a second; band and needle glide between them on the UI thread (Reanimated). */
import { ReactNode, useEffect } from 'react';
import { View } from 'react-native';
import Reanimated, { Easing, SharedValue, useAnimatedProps, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { AC_COLD_C, AC_WARM_C, POWER_MAX_A, REGEN_MAX_A, VehicleState } from '../vehicle/types';
import { deg, speedN, speedU } from './format';
import { T } from './kit';
import { usePrefs } from './prefs';
import { font } from './theme';

const APath = Reanimated.createAnimatedComponent(Path);

/** Colours of the instruments: the red of the real dials and the blue of the car's heating scale. An exception to
   the monochrome frame asked by the owner, kept to the instruments (app/METODO.md, A35). */
export const HOT = '#e0283c';
export const COLD = '#4c7df0';

export const HALF = 120; // degrees each side of straight up; 0 is straight up, angles grow clockwise
const START = -HALF, SWEEP = 2 * HALF;
/** Height of a dial of diameter D: the scale is open at the bottom, where the legend is printed. */
export const dialH = (D: number) => Math.round(D * 0.82);
const polar = (R: number, r: number, a: number) => [R + Math.sin((a * Math.PI) / 180) * r, R - Math.cos((a * Math.PI) / 180) * r];
function arc(R: number, r: number, a0: number, a1: number) {
  const [x0, y0] = polar(R, r, a0), [x1, y1] = polar(R, r, a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}
/* The face, as fractions of the diameter: marks at the rim, numerals inside them, then the band of fine lines. */
const RIM = 0.5, MAJOR = 0.042, MINOR = 0.024, NUM = 0.44, BAND_OUT = 0.305, BAND_IN = 0.21, LINES = 8;

/** One line of the band, lit from the zero of the scale to the angle of the reading, on one side of the zero. */
function Lit({ D, r, v, zero, side, color }: { D: number; r: number; v: SharedValue<number>; zero: number; side: 1 | -1; color: string }) {
  const R = D / 2, per = (2 * Math.PI * r) / 360, total = SWEEP * per;
  const props = useAnimatedProps(() => {
    const a = Math.min(START + SWEEP, Math.max(START, v.value));
    const len = Math.max(0, side > 0 ? a - zero : zero - a) * per;
    return { strokeDasharray: `${len} ${2 * total}`, strokeDashoffset: -((side > 0 ? zero : a) - START) * per };
  });
  return <APath d={arc(R, r, START, START + SWEEP)} stroke={color} strokeWidth={Math.max(1.6, D * 0.007)} fill="none" animatedProps={props} />;
}

/** A value that glides to each new reading; a set value (climate) arrives with a small spring instead. */
function useGlide(to: number, spring?: boolean) {
  const { reduceMotion } = usePrefs();
  const v = useSharedValue(to);
  useEffect(() => {
    v.value = reduceMotion ? to : spring ? withSpring(to, { damping: 16, stiffness: 120 }) : withTiming(to, { duration: 480, easing: Easing.linear });
  }, [to, reduceMotion]);
  return v;
}

export type Mark = { a: number; t?: string };
type DialProps = {
  size: number;
  /** Marks of the scale: with a text they are long and numbered, without they are short. */
  scale: Mark[];
  zero?: number;
  /** Angle the band is lit to on the right of the zero (hi) and on its left (lo). */
  hi?: number; lo?: number; hiColor?: string; loColor?: string;
  needle: number; needleColor?: string;
  /** The red band at the rim, between these two angles. */
  red?: [number, number]; redColor?: string;
  /** Small marks at the rim, at these angles: what the drive mode allows. */
  limits?: number[];
  legend: string;
  spring?: boolean;
  label: string;
  children: ReactNode;
};

export function Dial({ size: D, scale, zero = START, hi = zero, lo = zero, hiColor = HOT, loColor = COLD, needle, needleColor = HOT, red, redColor = HOT, limits = [], legend, spring, label, children }: DialProps) {
  const { c } = usePrefs();
  const R = D / 2, H = dialH(D);
  const vh = useGlide(Math.max(zero, hi), spring), vl = useGlide(Math.min(zero, lo), spring), vn = useGlide(needle, spring);
  const hand = useAnimatedStyle(() => ({ transform: [{ rotate: `${vn.value}deg` }] }));
  const step = (BAND_OUT - BAND_IN) / LINES, lines = Array.from({ length: LINES }, (_, i) => D * (BAND_IN + step * (i + 0.5)));
  const fs = Math.max(13, Math.round(D * 0.062)), box = fs * 3.4;
  return (
    <View style={{ width: D, height: H, alignSelf: 'center' }} accessible accessibilityRole="image" accessibilityLabel={label}>
      <Svg width={D} height={D} style={{ position: 'absolute', top: 0, left: 0 }}>
        {/* the band: fine grey lines all round, as on the printed face, each lit in colour up to the reading */}
        {lines.map(r => <Circle key={r} cx={R} cy={R} r={r} stroke={c.fg} strokeOpacity={0.3} strokeWidth={1} fill="none" />)}
        {lines.map(r => <Lit key={r} D={D} r={r} v={vh} zero={zero} side={1} color={hiColor} />)}
        {zero > START ? lines.map(r => <Lit key={r} D={D} r={r} v={vl} zero={zero} side={-1} color={loColor} />) : null}
        {scale.map((m, k) => { const len = m.t ? MAJOR : MINOR, [x0, y0] = polar(R, D * (RIM - len) - 1, m.a), [x1, y1] = polar(R, D * RIM - 1, m.a); return <Line key={k} x1={x0} y1={y0} x2={x1} y2={y1} stroke={c.fg} strokeOpacity={m.t ? 1 : 0.7} strokeWidth={m.t ? 2 : 1.2} strokeLinecap="round" />; })}
        {red ? <Path d={arc(R, D * RIM - 1 - D * 0.012, red[0], red[1])} stroke={redColor} strokeWidth={D * 0.024} fill="none" /> : null}
        {limits.map((a, k) => { const [x0, y0] = polar(R, D * (BAND_OUT + 0.014), a), [x1, y1] = polar(R, D * (BAND_OUT - 0.03), a); return <Line key={k} x1={x0} y1={y0} x2={x1} y2={y1} stroke={c.fg} strokeWidth={3} strokeLinecap="round" />; })}
      </Svg>
      {scale.filter(m => m.t).map((m, k) => {
        const reach = Math.abs(Math.sin((m.a * Math.PI) / 180)) * m.t!.length * fs * 0.3 + Math.abs(Math.cos((m.a * Math.PI) / 180)) * fs * 0.52;
        const [x, y] = polar(R, D * NUM - reach, m.a);
        return (
          <View key={k} pointerEvents="none" style={{ position: 'absolute', left: x - box / 2, top: y - fs * 0.7, width: box, height: fs * 1.4, alignItems: 'center', justifyContent: 'center' }} importantForAccessibility="no-hide-descendants">
            <T v="value" style={{ fontFamily: font.text, fontSize: fs, lineHeight: fs * 1.4 }}>{m.t}</T>
          </View>
        );
      })}
      <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, width: D, height: D }, hand]}>
        <View style={{ position: 'absolute', left: R - 1.5, top: R - D * (BAND_OUT + 0.008), width: 3, height: D * (BAND_OUT - BAND_IN + 0.016), borderRadius: 2, backgroundColor: needleColor }} />
      </Reanimated.View>
      <View style={{ position: 'absolute', left: R - D * BAND_IN, top: R - D * BAND_IN, width: 2 * D * BAND_IN, height: 2 * D * BAND_IN, alignItems: 'center', justifyContent: 'center' }}>
        {children}
        <T v="caption" tone="fg2" lines={1} style={{ fontSize: Math.max(11, D * 0.044), lineHeight: Math.max(14, D * 0.056), letterSpacing: D * 0.004, textTransform: 'uppercase', marginTop: -D * 0.012, marginBottom: -D * 0.03 }}>{legend}</T>
      </View>
    </View>
  );
}

/** The figure in the centre of a dial. It stays centred: a sign stands beside it, in its own space. */
function Figure({ text, sign, signColor, size: D }: { text: string; sign?: string; signColor?: string; size: number }) {
  const big = Math.round(D * (text.length > 3 ? 0.165 : 0.2)), side = Math.round(big * 0.34);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ width: side, alignItems: 'flex-end' }}>{sign ? <T v="value" style={{ fontFamily: font.text, fontSize: Math.round(big * 0.5), lineHeight: big, color: signColor }}>{sign}</T> : null}</View>
      <T v="hero" lines={1} style={{ fontSize: big, lineHeight: Math.round(big * 1.04) }}>{text}</T>
      <View style={{ width: side }} />
    </View>
  );
}

const range = (from: number, to: number, by: number) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by);

/** Speed: the band turns red from zero to the speed. The scale ends at 200 km/h or 120 mph (assumed). */
export function SpeedGauge({ s, size }: { s: VehicleState; size: number }) {
  const { prefs } = usePrefs();
  const mi = prefs.units === 'mi', max = mi ? 120 : 200, v = mi ? s.speedKmh * 0.621371 : s.speedKmh;
  const at = (x: number) => START + SWEEP * Math.min(1, x / max);
  const scale: Mark[] = range(0, max, 10).map(x => ({ a: at(x), t: x % 20 === 0 ? `${x}` : undefined }));
  return (
    <Dial size={size} scale={scale} hi={at(v)} needle={at(v)} red={[at(max * 0.9), at(max)]} legend={speedU(prefs)} label={`Speed, ${speedN(s.speedKmh, prefs)} ${speedU(prefs)}`}>
      <Figure text={speedN(s.speedKmh, prefs)} size={size} />
    </Dial>
  );
}

/** Current of the pack: zero at the top; to the right, red, the amperes drawn (to 1200); to the left, blue, the
   amperes recovered (to 200). Two marks at the rim show what the drive mode allows. */
export function AmpGauge({ s, size }: { s: VehicleState; size: number }) {
  const out = -s.packA; //                              drawing is positive on the instrument
  const pos = (x: number) => HALF * Math.min(1, x / POWER_MAX_A), neg = (x: number) => -HALF * Math.min(1, x / REGEN_MAX_A);
  const a = out >= 0 ? pos(out) : neg(-out), shown = Math.round(Math.abs(out));
  const scale: Mark[] = [
    ...range(100, POWER_MAX_A, 100).map(x => ({ a: pos(x), t: x % 200 === 0 ? `${x}` : undefined })),
    { a: 0, t: '0' }, { a: neg(50) }, { a: neg(100), t: '−100' }, { a: neg(150) }, { a: neg(200), t: '−200' }
  ];
  const word = shown === 0 ? 'at rest' : out > 0 ? 'power' : s.charger.status === 'charging' ? 'charging' : 'regeneration';
  return (
    <Dial size={size} scale={scale} zero={0} hi={Math.max(0, a)} lo={Math.min(0, a)} needle={a} needleColor={out < 0 ? COLD : HOT}
      red={[pos(1000), pos(POWER_MAX_A)]} limits={[pos(s.drive.powerA), neg(s.drive.regenA)]} legend="Amps" label={`Current, ${shown} amperes, ${word}`}>
      <Figure text={`${shown}`} sign={shown === 0 ? undefined : out > 0 ? '+' : '−'} signColor={out > 0 ? HOT : COLD} size={size} />
    </Dial>
  );
}

/** Climate: to the left, red, the heater (level 1 at half the way, level 2 at the end); to the right, blue, the
   A/C, with the air it gives printed on the scale, down to 16° at full power. In the centre the air of the A/C,
   or the level of the heater. */
export function ClimateGauge({ s, size }: { s: VehicleState; size: number }) {
  const { prefs } = usePrefs();
  const k = s.climate;
  const heat = (-HALF * k.heat) / 2, cool = k.ac ? (HALF * k.acPowerPct) / 100 : 0;
  const air = (pct: number) => deg(AC_WARM_C - ((AC_WARM_C - AC_COLD_C) * pct) / 100, prefs);
  const scale: Mark[] = [
    { a: 0, t: 'Off' }, { a: -HALF / 4 }, { a: -HALF / 2, t: '1' }, { a: (-HALF * 3) / 4 }, { a: -HALF, t: '2' },
    ...range(1, 12, 1).map(i => ({ a: (HALF * i) / 12, t: i % 4 === 0 ? air((i / 12) * 100) : undefined }))
  ];
  const figure = k.airC !== null ? deg(k.airC, prefs) : k.heat ? `${k.heat}` : 'Off';
  return (
    <Dial size={size} scale={scale} zero={0} hi={cool} lo={heat} hiColor={COLD} loColor={HOT} needle={k.ac ? cool : heat} needleColor={k.ac ? COLD : k.heat ? HOT : '#ffffff'}
      red={[-HALF, -HALF + 12]} legend={k.airC !== null ? (k.heat ? `A/C air, heat ${k.heat}` : 'A/C air') : k.heat ? 'Heat' : 'Climate'} spring
      label={`Climate. ${k.heat ? `Heater level ${k.heat}` : 'Heater off'}, ${k.ac ? `A/C at ${k.acPowerPct} percent` : 'A/C off'}`}>
      <Figure text={figure} size={size} />
    </Dial>
  );
}
