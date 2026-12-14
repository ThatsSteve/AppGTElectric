/* The instruments: half dials, after the owner's sketch (app/appunti/20261209_122111.jpg) and the real dials of the
   GT Electric (app/appunti/quadranti-originali-20261209.webp). The gauge is the disc of fine concentric lines, whole
   (owner, 9 December 2026, round 16): the figure stands at the centre of the foot, the lines start right round it
   and fill the half circle; they light up in colour from the zero to the reading, as a sector, with a thick needle
   at its edge. The scale stands outside the lines: marks, long and short, then the numerals in DIN. No red end of
   scale (owner, round 17: the redline at the bottom right taken away), and no sign on the current: its colour says
   whether the motor draws (red) or recovers (blue). The unit is under the figure.
   The scale fills its box (round 17: the dials take all the width the phone gives): the widest numerals reach
   within a few pixels of its sides.
   Speed: zero on the left. Current: zero at the top, red to the right for power, blue to the left for regeneration.
   Climate: red to the left for the heater, blue to the right for the A/C.
   tools/overlap.js checks on the rendered page that no numeral touches another, a mark or the lines, and that the
   figure stays inside the hub. The figure of a dial keeps one size whatever it reads; a set value (climate) rolls
   like a counter.
   Readings arrive twice a second; sector and needle glide between them on the UI thread (Reanimated): three
   animated paths a dial. When the car is switched on the lines sweep to the end of the scale and back. */
import React, { useEffect, useId, useRef, useState } from 'react';
import { View } from 'react-native';
import Reanimated, { Easing, SharedValue, useAnimatedProps, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, Line, Path } from 'react-native-svg';
import { AC_COLD_C, AC_WARM_C, POWER_MAX_A, REGEN_MAX_A, VehicleState } from '../vehicle/types';
import { deg, deg1, speedN, speedU } from './format';
import { Odo, T } from './kit';
import { usePrefs } from './prefs';
import { Binnacle } from './dash';
import { font, motion } from './theme';
import { WEB } from './loop';

const APath = Reanimated.createAnimatedComponent(Path);

/** Colours of the instruments: the red of the real dials and the blue of the car's heating scale. An exception to
   the monochrome frame asked by the owner, kept to the instruments (app/METODO.md, A35). */
export const HOT = '#e0283c';
export const COLD = '#4c7df0';

export const HALF = 90; // degrees each side of straight up; 0 is straight up, angles grow clockwise
const START = -HALF, SWEEP = 2 * HALF;
/* The face, as fractions of the diameter, from the centre out: the hub where the figure stands, the disc of fine
   lines, the marks right outside it, the numerals outside the marks. tools/overlap.js uses the same numbers. */
/** Lines of the disc, the same on every dial (round 19). */
const LINES = 14;
export const HUB = 0.222, LINE_OUT = 0.358, TICK_IN = 0.369, MAJOR = 0.036, MINOR = 0.019, NUM_IN = 0.416;
const numFs = (D: number) => Math.max(11, Math.round(D * 0.054));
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
  return `M${R - o} ${R}A${o} ${o} 0 0 1 ${R + o} ${R}H${R + i}A${i} ${i} 0 0 0 ${R - i} ${R}Z`;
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

/* On the web (round 18) the lit sector and the needle are not redrawn by JavaScript at every frame: each reading
   sets their final place once and a CSS transition of the same duration draws the frames in between. */
type Glide = { ms: number; ease: string };
/* react-native-svg passes style to the element on the web; its types do not list it */
const WPath = Path as unknown as React.ComponentType<React.ComponentProps<typeof Path> & { style?: object }>;
const ease = (g: Glide, props: string) => ({ transitionProperty: props, transitionDuration: `${g.ms}ms`, transitionTimingFunction: g.ease });
function WebSector({ D, r, w, v, s, zero, side, color, clip, g }: { D: number; r: number; w: number; v: number; s: number; zero: number; side: 1 | -1; color: string; clip: string; g: Glide }) {
  const R = D / 2, per = (2 * Math.PI * r) / 360, total = SWEEP * per;
  const far = side > 0 ? zero + s * (START + SWEEP - zero) : zero - s * (zero - START);
  const raw = Math.min(START + SWEEP, Math.max(START, v)), a = side > 0 ? Math.max(raw, far) : Math.min(raw, far);
  const len = Math.max(0, side > 0 ? a - zero : zero - a) * per;
  return <WPath d={arc(R, r, START, START + SWEEP)} stroke={color} strokeWidth={w} fill="none" clipPath={clip}
    strokeDasharray={`${len} ${2 * total}`} strokeDashoffset={-((side > 0 ? zero : a) - START) * per} style={ease(g, 'stroke-dasharray, stroke-dashoffset') as object} />;
}
function WebNeedle({ D, r0, r1, v, s, lead, color, g }: { D: number; r0: number; r1: number; v: number; s: number; lead: boolean; color: string; g: Glide }) {
  const R = D / 2, raw = Math.min(START + SWEEP, Math.max(START, v)), a = lead ? Math.max(raw, START + s * SWEEP) : raw;
  return <WPath d={`M${R} ${R - r0}L${R} ${R - r1}`} stroke={color} strokeWidth={Math.max(3, D * 0.011)} strokeLinecap="round" fill="none"
    style={{ transform: `rotate(${a}deg)`, transformOrigin: `${R}px ${R}px`, ...ease(g, 'transform') } as object} />;
}
/** On the web: the sweep of the switching on, as two steps of a transition (out to the end of the scale, then back). */
function useWebSweep(wake: boolean | undefined, reduce: boolean, set?: boolean): [number, Glide] {
  const [phase, setPhase] = useState(0), was = useRef(wake);
  useEffect(() => {
    if (WEB && wake && was.current === false && !reduce) {
      setPhase(1);
      const t = setTimeout(() => setPhase(2), motion.show * 0.75), u = setTimeout(() => setPhase(0), motion.show * 1.75);
      was.current = wake; return () => { clearTimeout(t); clearTimeout(u); };
    }
    was.current = wake;
  }, [wake]);
  if (reduce) return [0, { ms: 0, ease: 'linear' }];
  if (phase === 1) return [1, { ms: motion.show * 0.75, ease: 'cubic-bezier(0.33, 1, 0.68, 1)' }];
  if (phase === 2) return [0, { ms: motion.show, ease: 'cubic-bezier(0.65, 0, 0.35, 1)' }];
  return [0, set ? { ms: motion.move, ease: 'cubic-bezier(0.33, 1, 0.68, 1)' } : { ms: 500, ease: 'linear' }];
}

/** The needle: a thick line across the whole disc at the reading. */
function Needle({ D, r0, r1, v, sweep, lead, color }: { D: number; r0: number; r1: number; v: SharedValue<number>; sweep: SharedValue<number>; lead: boolean; color: string }) {
  const R = D / 2;
  const props = useAnimatedProps(() => {
    const raw = Math.min(START + SWEEP, Math.max(START, v.value));
    const a = ((lead ? Math.max(raw, START + sweep.value * SWEEP) : raw) * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a);
    return { d: `M${R + s * r0} ${R - c * r0}L${R + s * r1} ${R - c * r1}` };
  });
  return <APath stroke={color} strokeWidth={Math.max(3, D * 0.011)} strokeLinecap="round" fill="none" animatedProps={props} />;
}

/** A value that glides to each new reading; a set value (climate) takes its time, without a bounce. */
function useGlide(to: number, set?: boolean) {
  const { reduceMotion } = usePrefs();
  const v = useSharedValue(to);
  useEffect(() => {
    v.value = reduceMotion || WEB ? to : set ? withTiming(to, { duration: motion.move, easing: Easing.bezier(0.33, 1, 0.68, 1) }) : withTiming(to, { duration: 500, easing: Easing.linear });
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
  /** The figure in the hub: its text, its unit, its size as a fraction of the diameter (one size for the dial). */
  text: string; unit: string; fig: number; sign?: string; signColor?: string;
};

export function Dial({ size: D, scale, zero = START, hi = zero, lo = zero, hiColor = HOT, loColor = COLD, needle, needleColor = HOT, red, redColor = HOT, span, set, wake, label, text, unit, fig, sign, signColor }: DialProps) {
  const { c, reduceMotion } = usePrefs();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const R = D / 2, H = dialH(D);
  const vh = useGlide(Math.max(zero, hi), set), vl = useGlide(Math.min(zero, lo), set), vn = useGlide(needle, set);
  const sweep = useSharedValue(0), was = useRef(wake);
  const [ws, wg] = useWebSweep(wake, reduceMotion, set);
  const hiV = Math.max(zero, hi), loV = Math.min(zero, lo);
  useEffect(() => {
    if (wake && was.current === false && !reduceMotion && !WEB)
      sweep.value = withSequence(withTiming(1, { duration: motion.show * 0.75, easing: Easing.out(Easing.cubic) }), withTiming(0, { duration: motion.show, easing: Easing.inOut(Easing.cubic) }));
    was.current = wake;
  }, [wake]);
  const fs = numFs(D), lh = Math.round(fs * 1.3);
  const big = Math.round(D * fig), figLH = Math.round(big * 1.04), ufs = Math.max(13, Math.round(D * 0.055)), unitLH = Math.round(ufs * 1.3);
  /* the disc (round 19; owner: the lines were not evenly spaced, and the two dials of Drive should have as many):
     LINES lines on every dial, a whole number of pixels apart, each on the half pixel so that a line of 1 px lies
     on one row of pixels where it runs level or upright. They are counted from the outer edge, next to the marks;
     the hub keeps what is left, a little more than HUB */
  const step = Math.max(2, Math.floor((D * LINE_OUT - D * HUB - 1) / LINES)), n = LINES;
  const top = Math.floor(R + D * LINE_OUT - step / 2) + 0.5 - R;
  const lines = Array.from({ length: n }, (_, i) => top - step * (n - 1 - i));
  const rIn = lines[0] - step / 2, rOut = top + step / 2;
  const thick = Math.max(1.5, D * 0.0058), rm = (rIn + rOut) / 2, bw = rOut - rIn + 2;
  const tick = (len: number) => [D * TICK_IN, D * (TICK_IN + len)];
  /* the red blocks stand between the marks, a little apart from each */
  const rRed = D * (TICK_IN + MAJOR / 2), gapA = ((3.5 / rRed) * 180) / Math.PI;
  const cuts = red ? [red[0], ...scale.map(m => m.a).filter(a => a > red[0] + 0.5 && a < red[1] - 0.5).sort((x, y) => x - y), red[1]] : [];
  return (
    <View testID="dial" style={{ width: D, height: H, alignSelf: 'center' }} accessible accessibilityRole="image" accessibilityLabel={label}>
      <Binnacle width={D} height={H} />
      <Svg width={D} height={R + 2} style={{ position: 'absolute', top: 0, left: 0 }}>
        <Defs><ClipPath id={`r${id}`}><Path d={lines.map(r => ring(R, r, thick)).join('')} /></ClipPath></Defs>
        {/* the disc: fine lines, each lit in colour up to the reading */}
        {lines.map(r => <Path key={r} d={arc(R, r, START, START + SWEEP)} stroke={c.fg} strokeOpacity={span ? 0.15 : 0.32} strokeWidth={1} fill="none" />)}
        {span ? lines.map(r => <Path key={r} d={arc(R, r, span[0], span[1])} stroke={c.fg} strokeOpacity={0.36} strokeWidth={1} fill="none" />) : null}
        {red ? <Path d={arc(R, rm, red[0], red[1])} stroke={redColor} strokeOpacity={0.5} strokeWidth={bw} fill="none" clipPath={`url(#r${id})`} /> : null}
        {WEB ? <>
          <WebSector D={D} r={rm} w={bw} v={hiV} s={ws} zero={zero} side={1} color={hiColor} clip={`url(#r${id})`} g={wg} />
          {zero > START ? <WebSector D={D} r={rm} w={bw} v={loV} s={ws} zero={zero} side={-1} color={loColor} clip={`url(#r${id})`} g={wg} /> : null}
          <WebNeedle D={D} r0={rIn} r1={rOut + 1} v={needle} s={ws} lead={zero === START} color={needleColor} g={wg} />
        </> : <>
          <Sector D={D} r={rm} w={bw} v={vh} sweep={sweep} zero={zero} side={1} color={hiColor} clip={`url(#r${id})`} />
          {zero > START ? <Sector D={D} r={rm} w={bw} v={vl} sweep={sweep} zero={zero} side={-1} color={loColor} clip={`url(#r${id})`} /> : null}
          <Needle D={D} r0={rIn} r1={rOut + 1} v={vn} sweep={sweep} lead={zero === START} color={needleColor} />
        </>}
        {cuts.slice(0, -1).map((a0, k) => {
          const a1 = cuts[k + 1], from = a0 + (k === 0 && !scale.some(m => Math.abs(m.a - a0) < 0.5) ? 0 : gapA), to = a1 - gapA;
          return to > from ? <Path key={k} d={arc(R, rRed, from, to)} stroke={redColor} strokeWidth={D * MAJOR} fill="none" /> : null;
        })}
        {scale.map((m, k) => { const [r0, r1] = tick(m.t ? MAJOR : MINOR), [x0, y0] = polar(R, r0, m.a), [x1, y1] = polar(R, r1, m.a); return <Line key={k} x1={x0} y1={y0} x2={x1} y2={y1} stroke={c.fg} strokeOpacity={m.t ? 1 : 0.6} strokeWidth={m.t ? 2 : 1.2} strokeLinecap="round" />; })}
      </Svg>
      {scale.filter(m => m.t).map((m, k) => {
        /* the numeral is pushed out by its own half size along the radius, so its inner corner stays clear of the
           marks; at the two ends of the scale it stands right under its mark */
        const w = m.t!.length * fs * 0.58 + 2, s = Math.abs(Math.sin((m.a * Math.PI) / 180)), co = Math.abs(Math.cos((m.a * Math.PI) / 180));
        const end = Math.abs(m.a) > HALF - 4;
        const [px, py] = polar(R, D * NUM_IN + s * (w / 2) + co * (lh / 2), m.a);
        const ex = R + Math.sign(m.a) * D * (TICK_IN + MAJOR / 2);
        /* on a small dial the numerals keep their smallest size (11 px) and could pass the side of the box: they are held
           inside it, a pixel or two inward */
        const x = end ? Math.min(D - w / 2, Math.max(w / 2, ex)) : Math.min(D - w / 2, Math.max(w / 2, px)), y = end ? R + 5 + lh / 2 : py;
        return (
          <View key={k} pointerEvents="none" style={{ position: 'absolute', left: x - w / 2 - 6, top: y - lh / 2, width: w + 12, height: lh, alignItems: 'center', justifyContent: 'center' }} importantForAccessibility="no-hide-descendants">
            <T v="value" testID="dial-num" style={{ fontFamily: font.din, fontSize: fs, lineHeight: lh }}>{m.t}</T>
          </View>
        );
      })}
      {/* the figure, in the hub, with its unit under the line of the dial; a sign stands above it */}
      <View pointerEvents="none" style={{ position: 'absolute', left: R - D * HUB, width: 2 * D * HUB, bottom: 0, alignItems: 'center' }}>
        {sign ? <T v="value" style={{ position: 'absolute', bottom: unitLH + Math.round(big * 0.84), fontFamily: font.dinBold, fontSize: Math.round(D * 0.062), lineHeight: Math.round(D * 0.066), color: signColor }}>{sign}</T> : null}
        <View style={{ height: figLH, justifyContent: 'center' }}>
          {set ? <Odo value={text} size={big} testID="dial-fig" />
            : <T v="hero" testID="dial-fig" lines={1} style={{ fontFamily: font.din, fontSize: big, lineHeight: figLH }}>{text}</T>}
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
    <Dial size={size} scale={scale} hi={at(v)} needle={at(v)} wake={wake} label={`Speed, ${speedN(s.speedKmh, prefs)} ${speedU(prefs)}`}
      text={speedN(s.speedKmh, prefs)} unit={speedU(prefs)} fig={0.175} />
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
    <Dial size={size} scale={scale} zero={0} hi={Math.max(0, a)} lo={Math.min(0, a)} needle={a} needleColor={out < 0 ? COLD : HOT} span={[neg(s.drive.regenA), pos(s.drive.powerA)]} wake={wake} label={`Current, ${shown} amperes, ${word}`}
      text={`${shown}`} unit="Amps" fig={0.145} />
  );
}

/** Climate, one needle (owner, 9 December 2026): the heater and the A/C are one choice, so the needle says which
   is working. Heating, it turns red and goes left, to level 1 at half the way and level 2 at the end; cooling, it
   turns blue and goes right as far as the A/C's power, with the air it gives printed on the scale, down to 16°;
   with both off it stands white at the top. At the foot the air of the A/C, or the level of the heater. */
export function ClimateGauge({ s, size }: { s: VehicleState; size: number }) {
  const { prefs, c } = usePrefs();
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
    <Dial size={size} scale={scale} zero={0} hi={cool} lo={heat} hiColor={COLD} loColor={HOT} needle={heating ? heat : cool} needleColor={heating ? HOT : cooling ? COLD : c.fg} set
      label={`Climate. ${heating ? `Heater level ${k.heat}` : cooling ? `A/C at ${k.acPowerPct} percent` : 'Off'}`}
      text={acOn ? deg1(k.airC!, prefs) : heating ? `${k.heat}` : 'Off'} unit={acOn ? 'A/C air' : heating ? 'Heat' : 'Climate'} fig={0.135} />
  );
}
