/* The instruments: half dials, after the real dials of the GT Electric (photograph of the printed faces, owner,
   9 December 2026). White numerals around the scale, long and short marks, a band of fine concentric lines that
   light up in colour from the zero to the reading, a red band where the scale ends. The figure stands large at the
   foot of the dial, in the middle, with its unit under it; a sign stands beside it in a space of its own.
   Speed: zero on the left. Current: zero at the top, red to the right for power, blue to the left for regeneration.
   Climate: red to the left for the heater, blue to the right for the A/C.
   Every numeral is set so that its outer corner stays inside the circle of the marks; tools/overlap.js checks on
   the rendered page that no numeral touches another or a mark.
   Numerals, figure and unit are in D-DIN, as printed on the car's dials (owner, 9 December 2026).
   Readings arrive twice a second; band and needle glide between them on the UI thread (Reanimated). */
import { ReactNode, useEffect } from 'react';
import { View } from 'react-native';
import Reanimated, { Easing, SharedValue, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Line, Path } from 'react-native-svg';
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

export const HALF = 90; // degrees each side of straight up; 0 is straight up, angles grow clockwise
const START = -HALF, SWEEP = 2 * HALF;
/* The face, as fractions of the diameter: marks at the rim, numerals inside them, then the band of fine lines. */
const RIM = 0.5, MAJOR = 0.036, MINOR = 0.02, NUM = 0.452, BAND_OUT = 0.305, BAND_IN = 0.235, LINES = 7;
const numFs = (D: number) => Math.max(12, Math.round(D * 0.058));
/** Height of a dial of diameter D: half the circle, then the line under it, where the two end numerals and the unit stand. */
export const dialH = (D: number) => Math.round(D * 0.5 + numFs(D) * 1.3 + 8);

const polar = (R: number, r: number, a: number) => [R + Math.sin((a * Math.PI) / 180) * r, R - Math.cos((a * Math.PI) / 180) * r];
function arc(R: number, r: number, a0: number, a1: number) {
  const [x0, y0] = polar(R, r, a0), [x1, y1] = polar(R, r, a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

/** One line of the band, lit from the zero of the scale to the angle of the reading, on one side of the zero. */
function Lit({ D, r, v, zero, side, color }: { D: number; r: number; v: SharedValue<number>; zero: number; side: 1 | -1; color: string }) {
  const R = D / 2, per = (2 * Math.PI * r) / 360, total = SWEEP * per;
  const props = useAnimatedProps(() => {
    const a = Math.min(START + SWEEP, Math.max(START, v.value));
    const len = Math.max(0, side > 0 ? a - zero : zero - a) * per;
    return { strokeDasharray: `${len} ${2 * total}`, strokeDashoffset: -((side > 0 ? zero : a) - START) * per };
  });
  return <APath d={arc(R, r, START, START + SWEEP)} stroke={color} strokeWidth={Math.max(1.8, D * 0.0075)} fill="none" animatedProps={props} />;
}

/** A value that glides to each new reading; a set value (climate) takes its time, without a bounce. */
function useGlide(to: number, set?: boolean) {
  const { reduceMotion } = usePrefs();
  const v = useSharedValue(to);
  useEffect(() => {
    v.value = reduceMotion ? to : set ? withTiming(to, { duration: 420, easing: Easing.bezier(0.33, 1, 0.68, 1) }) : withTiming(to, { duration: 500, easing: Easing.linear });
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
  /** The part of the band the drive mode allows, between these two angles: its lines are brighter, the rest fainter. */
  span?: [number, number];
  set?: boolean;
  label: string;
  children: ReactNode;
};

export function Dial({ size: D, scale, zero = START, hi = zero, lo = zero, hiColor = HOT, loColor = COLD, needle, needleColor = HOT, red, redColor = HOT, span, set, label, children }: DialProps) {
  const { c } = usePrefs();
  const R = D / 2, H = dialH(D);
  const vh = useGlide(Math.max(zero, hi), set), vl = useGlide(Math.min(zero, lo), set), vn = useGlide(needle, set);
  const hand = useAnimatedStyle(() => ({ transform: [{ rotate: `${vn.value}deg` }] }));
  const step = (BAND_OUT - BAND_IN) / LINES, lines = Array.from({ length: LINES }, (_, i) => D * (BAND_IN + step * (i + 0.5)));
  const fs = numFs(D), lh = Math.round(fs * 1.3);
  return (
    <View testID="dial" style={{ width: D, height: H, alignSelf: 'center' }} accessible accessibilityRole="image" accessibilityLabel={label}>
      <Svg width={D} height={R + 2} style={{ position: 'absolute', top: 0, left: 0 }}>
        {/* the band: fine grey lines, each lit in colour up to the reading */}
        {lines.map(r => <Path key={r} d={arc(R, r, START, START + SWEEP)} stroke={c.fg} strokeOpacity={span ? 0.13 : 0.32} strokeWidth={1} fill="none" />)}
        {span ? lines.map(r => <Path key={r} d={arc(R, r, span[0], span[1])} stroke={c.fg} strokeOpacity={0.36} strokeWidth={1} fill="none" />) : null}
        {lines.map(r => <Lit key={r} D={D} r={r} v={vh} zero={zero} side={1} color={hiColor} />)}
        {zero > START ? lines.map(r => <Lit key={r} D={D} r={r} v={vl} zero={zero} side={-1} color={loColor} />) : null}
        {scale.map((m, k) => { const len = m.t ? MAJOR : MINOR, [x0, y0] = polar(R, D * (RIM - len) - 1, m.a), [x1, y1] = polar(R, D * RIM - 1, m.a); return <Line key={k} x1={x0} y1={y0} x2={x1} y2={y1} stroke={c.fg} strokeOpacity={m.t ? 1 : 0.6} strokeWidth={m.t ? 2 : 1.2} strokeLinecap="round" />; })}
        {red ? <Path d={arc(R, D * RIM - 1 - D * 0.009, red[0], red[1])} stroke={redColor} strokeWidth={D * 0.018} fill="none" /> : null}
      </Svg>
      {scale.filter(m => m.t).map((m, k) => {
        /* the numeral is pulled in by its own half size along the radius, so its outer corner stays inside the marks;
           at the two ends of the scale it stands at the rim, right under its mark */
        const w = m.t!.length * fs * 0.64 + 2, s = Math.abs(Math.sin((m.a * Math.PI) / 180)), co = Math.abs(Math.cos((m.a * Math.PI) / 180));
        const end = Math.abs(m.a) > HALF - 4;
        const [px, py] = polar(R, D * NUM - s * (w / 2) - co * (lh / 2), m.a);
        const x = end ? (m.a < 0 ? w / 2 : D - w / 2) : px, y = end ? R + 5 + lh / 2 : py;
        return (
          <View key={k} pointerEvents="none" style={{ position: 'absolute', left: x - w / 2 - 6, top: y - lh / 2, width: w + 12, height: lh, alignItems: end ? (m.a < 0 ? 'flex-start' : 'flex-end') : 'center', paddingHorizontal: 6, justifyContent: 'center' }} importantForAccessibility="no-hide-descendants">
            <T v="value" testID="dial-num" style={{ fontFamily: font.din, fontSize: fs, lineHeight: lh }}>{m.t}</T>
          </View>
        );
      })}
      <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, width: D, height: D }, hand]}>
        <View style={{ position: 'absolute', left: R - 1.5, top: R - D * (BAND_OUT + 0.014), width: 3, height: D * (BAND_OUT - BAND_IN + 0.028), borderRadius: 2, backgroundColor: needleColor }} />
      </Reanimated.View>
      <View style={{ position: 'absolute', left: R - D * BAND_IN, width: 2 * D * BAND_IN, bottom: 0, alignItems: 'center' }}>{children}</View>
    </View>
  );
}

/** The figure at the foot of a dial with its unit under it. The figure stays centred: a sign stands beside it, in
   its own space. */
function Figure({ text, unit, sign, signColor, size: D }: { text: string; unit: string; sign?: string; signColor?: string; size: number }) {
  const big = Math.round(D * (text.length > 3 ? 0.125 : text.length > 2 ? 0.15 : 0.185)), side = Math.round(D * 0.05), ufs = Math.max(11, Math.round(D * 0.04));
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: side, alignItems: 'flex-end' }}>{sign ? <T v="value" style={{ fontFamily: font.din, fontSize: Math.round(D * 0.07), lineHeight: big, color: signColor }}>{sign}</T> : null}</View>
        <T v="hero" testID="dial-fig" lines={1} style={{ fontFamily: font.din, fontSize: big, lineHeight: Math.round(big * 1.02) }}>{text}</T>
        <View style={{ width: side }} />
      </View>
      <T v="caption" tone="fg2" lines={1} style={{ fontFamily: font.din, fontSize: ufs, lineHeight: Math.round(ufs * 1.3), letterSpacing: ufs * 0.08, textTransform: 'uppercase' }}>{unit}</T>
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
    <Dial size={size} scale={scale} hi={at(v)} needle={at(v)} red={[at(max * 0.9), at(max)]} label={`Speed, ${speedN(s.speedKmh, prefs)} ${speedU(prefs)}`}>
      <Figure text={speedN(s.speedKmh, prefs)} unit={speedU(prefs)} size={size} />
    </Dial>
  );
}

/** Current of the pack: zero at the top; to the right, red, the amperes drawn (to 1200); to the left, blue, the
   amperes recovered (to 200). The part of the band the drive mode allows is brighter. */
export function AmpGauge({ s, size }: { s: VehicleState; size: number }) {
  const out = -s.packA; //                              drawing is positive on the instrument
  const pos = (x: number) => HALF * Math.min(1, x / POWER_MAX_A), neg = (x: number) => -HALF * Math.min(1, x / REGEN_MAX_A);
  const a = out >= 0 ? pos(out) : neg(-out), shown = Math.round(Math.abs(out));
  const scale: Mark[] = [
    ...range(100, POWER_MAX_A, 100).map(x => ({ a: pos(x), t: x % 300 === 0 ? `${x}` : undefined })),
    { a: 0, t: '0' }, { a: neg(50) }, { a: neg(100), t: '100' }, { a: neg(150) }, { a: neg(200), t: '200' }
  ];
  const word = shown === 0 ? 'at rest' : out > 0 ? 'power' : s.charger.status === 'charging' ? 'charging' : 'regeneration';
  return (
    <Dial size={size} scale={scale} zero={0} hi={Math.max(0, a)} lo={Math.min(0, a)} needle={a} needleColor={out < 0 ? COLD : HOT}
      red={[pos(1050), pos(POWER_MAX_A)]} span={[neg(s.drive.regenA), pos(s.drive.powerA)]} label={`Current, ${shown} amperes, ${word}`}>
      <Figure text={`${shown}`} unit="Amps" sign={shown === 0 ? undefined : out > 0 ? '+' : '−'} signColor={out > 0 ? HOT : COLD} size={size} />
    </Dial>
  );
}

/** Climate, one needle (owner, 9 December 2026): the heater and the A/C are one choice, so the needle says which
   is working. Heating, it turns red and goes left, to level 1 at half the way and level 2 at the end; cooling, it
   turns blue and goes right as far as the A/C's power, with the air it gives printed on the scale, down to 16°;
   with both off it stands white at the top. At the foot the air of the A/C, or the level of the heater. */
export function ClimateGauge({ s, size }: { s: VehicleState; size: number }) {
  const { prefs } = usePrefs();
  const k = s.climate;
  const heating = k.heat > 0, cooling = !heating && k.ac;
  const heat = heating ? (-HALF * k.heat) / 2 : 0, cool = cooling ? (HALF * k.acPowerPct) / 100 : 0;
  const air = (pct: number) => deg(AC_WARM_C - ((AC_WARM_C - AC_COLD_C) * pct) / 100, prefs);
  const scale: Mark[] = [
    { a: 0, t: 'Off' }, { a: -HALF / 4 }, { a: -HALF / 2, t: '1' }, { a: (-HALF * 3) / 4 }, { a: -HALF, t: '2' },
    ...range(1, 12, 1).map(i => ({ a: (HALF * i) / 12, t: i % 4 === 0 ? air((i / 12) * 100) : undefined }))
  ];
  const acOn = cooling && k.airC !== null;
  return (
    <Dial size={size} scale={scale} zero={0} hi={cool} lo={heat} hiColor={COLD} loColor={HOT} needle={heating ? heat : cool} needleColor={heating ? HOT : cooling ? COLD : '#ffffff'} set
      label={`Climate. ${heating ? `Heater level ${k.heat}` : cooling ? `A/C at ${k.acPowerPct} percent` : 'Off'}`}>
      <Figure text={acOn ? deg(k.airC!, prefs) : heating ? `${k.heat}` : 'Off'} unit={acOn ? 'A/C air' : heating ? 'Heat' : 'Climate'} size={size} />
    </Dial>
  );
}
