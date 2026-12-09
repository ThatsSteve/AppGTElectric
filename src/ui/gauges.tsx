/* The instruments: half dials, after the real dials of the GT Electric (photograph of the printed faces, owner,
   9 December 2026). White numerals around the scale, long and short marks at the rim, and inside them the disc of
   fine concentric lines of the real faces, large: it is the cursor of the instrument (owner, 9 December 2026, round
   15). The lines light up in colour from the zero to the reading, as a sector, with a needle at its edge. The
   figure stands at the foot of the dial in a window cut in the lines, as the display of the real speedometer; its
   unit under it. Where the scale ends the lines are red and red blocks stand between the white marks at the rim,
   never over them.
   Speed: zero on the left. Current: zero at the top, red to the right for power, blue to the left for regeneration.
   Climate: red to the left for the heater, blue to the right for the A/C.
   Every numeral is set so that its outer corner stays inside the circle of the marks; tools/overlap.js checks on
   the rendered page that no numeral touches another, a mark or the lines.
   Numerals, figure and unit are in D-DIN, as printed on the car's dials. The figure of a dial keeps one size
   whatever it reads; a set value (climate) rolls like a counter.
   Readings arrive twice a second; sector and needle glide between them on the UI thread (Reanimated): three
   animated paths a dial. When the car is switched on the lines sweep to the end of the scale and back. */
import { useEffect, useId, useRef } from 'react';
import { View } from 'react-native';
import Reanimated, { Easing, SharedValue, useAnimatedProps, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Line, Path } from 'react-native-svg';
import { AC_COLD_C, AC_WARM_C, POWER_MAX_A, REGEN_MAX_A, VehicleState } from '../vehicle/types';
import { deg, deg1, speedN, speedU } from './format';
import { Odo, T } from './kit';
import { usePrefs } from './prefs';
import { font } from './theme';

const APath = Reanimated.createAnimatedComponent(Path);

/** Colours of the instruments: the red of the real dials and the blue of the car's heating scale. An exception to
   the monochrome frame asked by the owner, kept to the instruments (app/METODO.md, A35). */
export const HOT = '#e0283c';
export const COLD = '#4c7df0';

export const HALF = 90; // degrees each side of straight up; 0 is straight up, angles grow clockwise
const START = -HALF, SWEEP = 2 * HALF;
/* The face, as fractions of the diameter: marks at the rim, numerals inside them, then the disc of fine lines, which
   reaches in as far as the window of the figure. */
const RIM = 0.5, MAJOR = 0.036, MINOR = 0.02, NUM = 0.452, BAND_OUT = 0.305;
const numFs = (D: number) => Math.max(12, Math.round(D * 0.058));
/** Height of a dial of diameter D: half the circle, then the line under it, where the two end numerals and the unit stand. */
export const dialH = (D: number) => Math.round(D * 0.5 + numFs(D) * 1.3 + 8);

const polar = (R: number, r: number, a: number) => [R + Math.sin((a * Math.PI) / 180) * r, R - Math.cos((a * Math.PI) / 180) * r];
function arc(R: number, r: number, a0: number, a1: number) {
  const [x0, y0] = polar(R, r, a0), [x1, y1] = polar(R, r, a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}
/** Half a ring, closed: the shape of one line of the disc, for the clip that turns a coloured sector into lit lines. */
function ring(R: number, r: number, t: number) {
  const o = r + t / 2, i = r - t / 2;
  return `M${R - o} ${R + 2}V${R}A${o} ${o} 0 0 1 ${R + o} ${R}V${R + 2}H${R + i}V${R}A${i} ${i} 0 0 0 ${R - i} ${R}V${R + 2}Z`;
}

/** The lit part of the disc on one side of the zero: one wide arc, cut into lines by the clip. During the sweep of
   the switching on it runs to the end of the scale and back. */
function Sector({ D, r, w, v, sweep, zero, side, color, clip }: { D: number; r: number; w: number; v: SharedValue<number>; sweep: SharedValue<number>; zero: number; side: 1 | -1; color: string; clip: string }) {
  const R = D / 2, per = (2 * Math.PI * r) / 360, total = SWEEP * per;
  const props = useAnimatedProps(() => {
    const far = side > 0 ? zero + sweep.value * (START + SWEEP - zero) : zero - sweep.value * (zero - START);
    const raw = Math.min(START + SWEEP, Math.max(START, v.value));
    const a = side > 0 ? Math.max(raw, far) : Math.min(raw, far);
    const len = Math.max(0, side > 0 ? a - zero : zero - a) * per;
    return { strokeDasharray: `${len} ${2 * total}`, strokeDashoffset: -((side > 0 ? zero : a) - START) * per };
  });
  return <APath d={arc(R, r, START, START + SWEEP)} stroke={color} strokeWidth={w} fill="none" clipPath={clip} animatedProps={props} />;
}

/** The needle: a line across the disc at the reading. */
function Needle({ D, r0, r1, v, sweep, lead, color }: { D: number; r0: number; r1: number; v: SharedValue<number>; sweep: SharedValue<number>; lead: boolean; color: string }) {
  const R = D / 2;
  const props = useAnimatedProps(() => {
    const raw = Math.min(START + SWEEP, Math.max(START, v.value));
    const a = ((lead ? Math.max(raw, START + sweep.value * SWEEP) : raw) * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a);
    return { d: `M${R + s * r0} ${R - c * r0}L${R + s * r1} ${R - c * r1}` };
  });
  return <APath stroke={color} strokeWidth={Math.max(2.5, D * 0.009)} strokeLinecap="round" fill="none" animatedProps={props} />;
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
  /** Angle the disc is lit to on the right of the zero (hi) and on its left (lo). */
  hi?: number; lo?: number; hiColor?: string; loColor?: string;
  needle: number; needleColor?: string;
  /** Where the scale ends, between these two angles: red lines in the disc, red blocks between the marks. */
  red?: [number, number]; redColor?: string;
  /** The part of the disc the drive mode allows, between these two angles: its lines are brighter, the rest fainter. */
  span?: [number, number];
  set?: boolean;
  /** The car is on: when it turns true the lines sweep the scale once. */
  wake?: boolean;
  label: string;
  /** The figure at the foot: its text, its unit, its size as a fraction of the diameter (one size for the dial). */
  text: string; unit: string; fig: number; sign?: string; signColor?: string;
  /** Half the width of the window of the figure, as a fraction of the diameter: as wide as its longest reading. */
  win: number;
};

export function Dial({ size: D, scale, zero = START, hi = zero, lo = zero, hiColor = HOT, loColor = COLD, needle, needleColor = HOT, red, redColor = HOT, span, set, wake, label, text, unit, fig, sign, signColor, win: WIN }: DialProps) {
  const { c, reduceMotion } = usePrefs();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const R = D / 2, H = dialH(D);
  const vh = useGlide(Math.max(zero, hi), set), vl = useGlide(Math.min(zero, lo), set), vn = useGlide(needle, set);
  const sweep = useSharedValue(0), was = useRef(wake);
  useEffect(() => {
    if (wake && was.current === false && !reduceMotion)
      sweep.value = withSequence(withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }), withTiming(0, { duration: 850, easing: Easing.inOut(Easing.cubic) }));
    was.current = wake;
  }, [wake]);
  const fs = numFs(D), lh = Math.round(fs * 1.3);
  /* the figure and its window: the figure keeps one size, the window is cut in the lines around it */
  const big = Math.round(D * fig), figLH = Math.round(big * 1.04), ufs = Math.max(13, Math.round(D * 0.055)), unitLH = Math.round(ufs * 1.3);
  const wy = H - unitLH - figLH - Math.round(D * 0.02), ww = D * WIN, rr = D * 0.03;
  const rIn = R - wy + 2, rOut = D * BAND_OUT, n = Math.max(8, Math.min(20, Math.round((rOut - rIn) / Math.max(3, D * 0.0105))));
  const step = (rOut - rIn) / n, lines = Array.from({ length: n }, (_, i) => rIn + step * (i + 0.5));
  const thick = Math.max(1.6, D * 0.0062), rm = (rIn + rOut) / 2, bw = rOut - rIn + 2;
  const cut = `M0 0H${D}V${R + 2}H${R + ww}V${wy + rr}Q${R + ww} ${wy} ${R + ww - rr} ${wy}H${R - ww + rr}Q${R - ww} ${wy} ${R - ww} ${wy + rr}V${R + 2}H0Z`;
  /* the red blocks at the rim stand between the marks, a little apart from each */
  const gapA = ((3.5 / (D * (RIM - MAJOR / 2))) * 180) / Math.PI;
  const cuts = red ? [red[0], ...scale.map(m => m.a).filter(a => a > red[0] + 0.5 && a < red[1] - 0.5).sort((x, y) => x - y), red[1]] : [];
  return (
    <View testID="dial" style={{ width: D, height: H, alignSelf: 'center' }} accessible accessibilityRole="image" accessibilityLabel={label}>
      <Svg width={D} height={R + 2} style={{ position: 'absolute', top: 0, left: 0 }}>
        <Defs>
          <ClipPath id={`w${id}`}><Path d={cut} /></ClipPath>
          <ClipPath id={`r${id}`}><Path d={lines.map(r => ring(R, r, thick)).join('')} /></ClipPath>
        </Defs>
        <G clipPath={`url(#w${id})`}>
          {/* the disc: fine lines, each lit in colour up to the reading */}
          {lines.map(r => <Path key={r} d={arc(R, r, START, START + SWEEP)} stroke={c.fg} strokeOpacity={span ? 0.14 : 0.3} strokeWidth={1} fill="none" />)}
          {span ? lines.map(r => <Path key={r} d={arc(R, r, span[0], span[1])} stroke={c.fg} strokeOpacity={0.34} strokeWidth={1} fill="none" />) : null}
          {red ? <Path d={arc(R, rm, red[0], red[1])} stroke={redColor} strokeOpacity={0.5} strokeWidth={bw} fill="none" clipPath={`url(#r${id})`} /> : null}
          <Sector D={D} r={rm} w={bw} v={vh} sweep={sweep} zero={zero} side={1} color={hiColor} clip={`url(#r${id})`} />
          {zero > START ? <Sector D={D} r={rm} w={bw} v={vl} sweep={sweep} zero={zero} side={-1} color={loColor} clip={`url(#r${id})`} /> : null}
          <Needle D={D} r0={rIn - 2} r1={rOut + D * 0.016} v={vn} sweep={sweep} lead={zero === START} color={needleColor} />
        </G>
        {cuts.slice(0, -1).map((a0, k) => {
          const a1 = cuts[k + 1], from = a0 + (k === 0 && !scale.some(m => Math.abs(m.a - a0) < 0.5) ? 0 : gapA), to = a1 - gapA;
          return to > from ? <Path key={k} d={arc(R, D * (RIM - MAJOR / 2) - 1, from, to)} stroke={redColor} strokeWidth={D * MAJOR} fill="none" /> : null;
        })}
        {scale.map((m, k) => { const len = m.t ? MAJOR : MINOR, [x0, y0] = polar(R, D * (RIM - len) - 1, m.a), [x1, y1] = polar(R, D * RIM - 1, m.a); return <Line key={k} x1={x0} y1={y0} x2={x1} y2={y1} stroke={c.fg} strokeOpacity={m.t ? 1 : 0.6} strokeWidth={m.t ? 2 : 1.2} strokeLinecap="round" />; })}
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
      {/* the figure, in its window, with its unit under the line of the dial; a sign stands beside it in its own space */}
      <View testID="dial-win" pointerEvents="none" style={{ position: 'absolute', left: R - ww, width: 2 * ww, bottom: 0, alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', height: figLH }}>
          {sign !== undefined ? <View style={{ width: Math.round(D * 0.05), alignItems: 'flex-end' }}>{sign ? <T v="value" style={{ fontFamily: font.din, fontSize: Math.round(D * 0.07), lineHeight: big, color: signColor }}>{sign}</T> : null}</View> : null}
          {set ? <Odo value={text} size={big} testID="dial-fig" />
            : <T v="hero" testID="dial-fig" lines={1} style={{ fontFamily: font.din, fontSize: big, lineHeight: figLH }}>{text}</T>}
          {sign !== undefined ? <View style={{ width: Math.round(D * 0.05) }} /> : null}
        </View>
        <T v="caption" tone="fg2" lines={1} style={{ fontFamily: font.din, fontSize: ufs, lineHeight: unitLH, letterSpacing: ufs * 0.08, textTransform: 'uppercase' }}>{unit}</T>
      </View>
    </View>
  );
}

const range = (from: number, to: number, by: number) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by);

/** Speed: the band turns red from zero to the speed. The scale ends at 200 km/h or 120 mph (assumed). */
export function SpeedGauge({ s, size, wake }: { s: VehicleState; size: number; wake?: boolean }) {
  const { prefs } = usePrefs();
  const mi = prefs.units === 'mi', max = mi ? 120 : 200, v = mi ? s.speedKmh * 0.621371 : s.speedKmh;
  const at = (x: number) => START + SWEEP * Math.min(1, x / max);
  const scale: Mark[] = range(0, max, 10).map(x => ({ a: at(x), t: x % 20 === 0 ? `${x}` : undefined }));
  return (
    <Dial size={size} scale={scale} hi={at(v)} needle={at(v)} red={[at(max * 0.9), at(max)]} wake={wake} label={`Speed, ${speedN(s.speedKmh, prefs)} ${speedU(prefs)}`}
      text={speedN(s.speedKmh, prefs)} unit={speedU(prefs)} fig={0.165} win={0.165} />
  );
}

/** Current of the pack: zero at the top; to the right, red, the amperes drawn (to 1200); to the left, blue, the
   amperes recovered (to 200). The part of the band the drive mode allows is brighter. */
export function AmpGauge({ s, size, wake }: { s: VehicleState; size: number; wake?: boolean }) {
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
      red={[pos(1000), pos(POWER_MAX_A)]} span={[neg(s.drive.regenA), pos(s.drive.powerA)]} wake={wake} label={`Current, ${shown} amperes, ${word}`}
      text={`${shown}`} unit="Amps" fig={0.14} win={0.205} sign={shown === 0 ? '' : out > 0 ? '+' : '−'} signColor={out > 0 ? HOT : COLD} />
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
      label={`Climate. ${heating ? `Heater level ${k.heat}` : cooling ? `A/C at ${k.acPowerPct} percent` : 'Off'}`}
      text={acOn ? deg1(k.airC!, prefs) : heating ? `${k.heat}` : 'Off'} unit={acOn ? 'A/C air' : heating ? 'Heat' : 'Climate'} fig={0.135} win={0.185} />
  );
}
