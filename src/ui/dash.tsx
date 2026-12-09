/* The second graphic of the app, "Dashboard" (owner, 9 December 2026, round 17). The first, "Modern", is the app
   as it was at round 16 and stays the default. This one keeps every screen, every control and every position of
   the first, and changes only how things are made: the phone becomes a piece of the car's dashboard.

   Its language comes from the centre console of the car (photograph assets/img/car/amelie/dsc1506.jpg):
   - dark faces framed in the metal of the car (the plate of the gear selector, the rims of the round buttons):
     every card is a plate with a bevelled metal edge, light from above;
   - the keys are buttons of the dashboard: a dark face in a metal rim; the key that is on is the metal itself;
   - the instruments sit in a binnacle: an arch of metal round each dial, a dark face behind the lines;
   - hex screws at the corners of the two main plates, as on the plate of the car;
   - the ground of the screen is the carbon of the console, a fine herringbone, barely visible;
   - on the plate of the Drive controls the car's number is engraved, as on the plate of the car ("vettura 16").
   Everything is drawn (no rendered part, no photograph), with one light and the metal of the car on show
   (skin.ts, `trim`), as the controls of round 15. Text never stands on mid-tone metal except on the keys that are
   on, where it is near-black on the metal: contrast 4.8 to 1 on the darkest of the four metals (copper bronze).

   WHICH GRAPHIC IS IN USE: `prefs.look` ('modern' | 'dashboard', default 'modern'), chosen in My car, Development,
   "Interface". Everything here is appearance only: nothing in this file reads or commands the car.
   TO REMOVE THIS GRAPHIC: delete this file's use sites (search `useLook`, `Carbon`, `Screws`, `Binnacle`) and the
   `look` preference; the Modern graphic does not depend on it. */
import { useMemo } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Pattern, Rect, Stop } from 'react-native-svg';
import { useSkin } from './actions';
import { usePrefs } from './prefs';
import { T } from './kit';
import { font } from './theme';

/** A colour between two others: k = 0 is `a`, k = 1 is `b`. */
export function mix(a: string, b: string, k: number) {
  const p = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('');
}

/** Text on the metal itself (a key that is on): near-black, whatever the theme. */
export const ON_METAL = '#0b0907';

export type Look = {
  /** true when the Dashboard graphic is in use */
  dash: boolean;
  trim: string; hi: string; lo: string;
  /** the dark face of plates, keys and instruments */
  face: string;
  /** a plate: a face with a bevelled metal edge. Empty in the Modern graphic, so it can always be spread. */
  plate: (w?: number) => ViewStyle;
  /** a slot cut into a plate (the track of a selector): the bevel reversed */
  slot: () => ViewStyle;
  /** the metal itself, raised (the key that is on) */
  metal: () => ViewStyle;
};

export function useLook(): Look {
  const { prefs, c, scheme } = usePrefs();
  const trim = useSkin().trim;
  return useMemo(() => {
    const dash = prefs.look === 'dashboard';
    const hi = mix(trim, '#ffffff', 0.4), lo = mix(trim, '#000000', 0.5);
    const face = scheme === 'dark' ? '#0d0d0e' : c.group;
    const none = {} as ViewStyle;
    return {
      dash, trim, hi, lo, face,
      plate: (w = 1.5) => dash ? { backgroundColor: face, borderWidth: w, borderTopColor: hi, borderLeftColor: trim, borderRightColor: trim, borderBottomColor: lo } : none,
      slot: () => dash ? { backgroundColor: scheme === 'dark' ? '#050505' : c.fill2, borderWidth: 1.5, borderTopColor: lo, borderLeftColor: lo, borderRightColor: trim, borderBottomColor: hi } : none,
      metal: () => dash ? { backgroundColor: trim, borderWidth: 1.5, borderTopColor: hi, borderLeftColor: mix(trim, '#ffffff', 0.15), borderRightColor: mix(trim, '#000000', 0.2), borderBottomColor: lo } : none
    };
  }, [prefs.look, trim, scheme, c]);
}

/** The carbon of the console: a fine herringbone over the ground of the screen. Nothing in the Modern graphic. */
export function Carbon() {
  const { c } = usePrefs();
  const { dash } = useLook();
  if (!dash) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="carbonWeave" x={0} y={0} width={14} height={10} patternUnits="userSpaceOnUse">
            <Path d="M0 5L7 0M0 10L7 5M0 15L7 10M7 0L14 5M7 5L14 10M7 -5L14 0" stroke={c.fg} strokeOpacity={0.055} strokeWidth={1.6} />
          </Pattern>
        </Defs>
        <Rect x={0} y={0} width="100%" height="100%" fill="url(#carbonWeave)" />
      </Svg>
    </View>
  );
}

/** A hex socket screw, as those that hold the plate of the gear selector. */
export function Screw({ size: S = 10, style }: { size?: number; style?: ViewStyle }) {
  const { trim, hi, lo } = useLook();
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: S, height: S }, style]}>
      <Svg width={S} height={S} viewBox="0 0 20 20">
        <Circle cx={10} cy={10} r={9.2} fill={trim} stroke={lo} strokeWidth={1.2} />
        <Path d="M3.5 6.5A8 8 0 0 1 16.5 6.5" stroke={hi} strokeWidth={1.4} fill="none" strokeLinecap="round" />
        <Path d="M10 5.2L14.2 7.6V12.4L10 14.8L5.8 12.4V7.6Z" fill="#000" fillOpacity={0.55} />
      </Svg>
    </View>
  );
}

/** The four screws of a plate, at its corners. Nothing in the Modern graphic. */
export function Screws({ inset = 8, size = 10 }: { inset?: number; size?: number }) {
  const { dash } = useLook();
  if (!dash) return null;
  return (
    <>
      <Screw size={size} style={{ left: inset, top: inset }} />
      <Screw size={size} style={{ right: inset, top: inset }} />
      <Screw size={size} style={{ left: inset, bottom: inset }} />
      <Screw size={size} style={{ right: inset, bottom: inset }} />
    </>
  );
}

/** How far the binnacle stands out of the dial it frames, on each side and above. */
export const BINNACLE = 8;

/** The binnacle of an instrument: an arch of metal round the dial and a dark face behind its lines. It is drawn
   outside the box of the dial (`BINNACLE` px on each side and above), so nothing of the dial moves and its numerals
   stay clear of the metal. Nothing in the Modern graphic. */
export function Binnacle({ width: D, height: H }: { width: number; height: number }) {
  const { dash, hi, trim, lo, face } = useLook();
  const { scheme } = usePrefs();
  if (!dash) return null;
  const b = BINNACLE, sw = 3, W = D + 2 * b, Hh = H + b + 6, x0 = sw / 2, x1 = W - sw / 2, R = (W - sw) / 2, r = 16, yb = Hh - sw / 2;
  const d = `M${x0} ${yb - r}V${R + sw / 2}A${R} ${R} 0 0 1 ${x1} ${R + sw / 2}V${yb - r}A${r} ${r} 0 0 1 ${x1 - r} ${yb}H${x0 + r}A${r} ${r} 0 0 1 ${x0} ${yb - r}Z`;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: -b, top: -b, width: W, height: Hh }}>
      <Svg width={W} height={Hh}>
        <Defs>
          <LinearGradient id="binnacleRim" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={hi} /><Stop offset="0.35" stopColor={trim} /><Stop offset="1" stopColor={lo} /></LinearGradient>
        </Defs>
        <Path d={d} fill={face} fillOpacity={scheme === 'dark' ? 0.9 : 1} stroke="url(#binnacleRim)" strokeWidth={sw} />
      </Svg>
    </View>
  );
}

/** The engraving of the plate of the Drive controls: the car's number, as on the plate of the car. */
export function Engraving({ chassis }: { chassis: string }) {
  const { dash, hi, lo } = useLook();
  const { scheme } = usePrefs();
  const n = parseInt(chassis.replace(/\D/g, ''), 10);
  if (!dash || !n) return null;
  return <T v="caption" lines={1} style={{ fontFamily: font.din, fontSize: 12, lineHeight: 14, letterSpacing: 1.2, color: scheme === 'dark' ? hi : lo, textAlign: 'center' }}>{`vettura ${n}`}</T>;
}
