import { Easing } from 'react-native';

/* Totem GT Electric, owner app. Design tokens.
   Same values as app/kit/tokens.json. Reasons and measured criteria: app/METODO.md. */

export const space = { s1: 4, s2: 8, s3: 12, s4: 16, s5: 20, s6: 24, s7: 32, s8: 40, s9: 56, margin: 16 } as const;

/** Concentric radii: a shape inside another takes the outer radius minus the gap between them. */
export const radius = { tabBar: 28, lens: 24, group: 24, inner: 12, capsule: 999 } as const;

export const size = { row: 56, button: 52, key: 46, hit: 44, tabBar: 56, dock: 56, topBar: 52, toggleH: 68, lever: 96, control: 112, dot: 8, wordmark: 140, wordmarkBar: 104, gteLogo: 132, maxContent: 600 } as const;

/** Type scale in points at the standard text size (Apple's scale from 11 to 28, plus two figure sizes). */
export const type = { tab: 11, caption: 12, foot: 13, sub: 15, body: 17, lead: 18, t3: 20, t2: 22, t1: 28, title: 32, fig: 44 } as const;
export const hero = (width: number) => Math.round(Math.min(104, Math.max(68, width * 0.24)));

/** Static cuts of Fraunces, one per voice (React Native does not read variable axes). */
export const font = {
  text: 'Fraunces-Text', //    roman, weight 400, optical size 16
  small: 'Fraunces-Small', //  roman, weight 420, optical size 11: sizes 13 and under
  display: 'Fraunces-Display', // roman, weight 400, optical size 144: titles in capitals
  title: 'Fraunces-Title', //    roman, weight 600, optical size 144: the title of a screen, so the section reads at once (round 16)
  figure: 'Fraunces-Figure', //  weight 300, optical size 144: large figures
  italic: 'Fraunces-Italic', //   italic, weight 400, optical size 36, SOFT 50
  /** D-DIN (Datto, SIL OFL 1.1, assets/fonts/D-DIN-OFL.txt): only the figures and letters of the instruments, at
     the owner's request (9 December 2026), as on the car's own dials. Every other text stays in Fraunces. */
  din: 'D-DIN',
  dinBold: 'D-DIN-Bold'
} as const;

export type Palette = {
  bg: string; group: string; groupHi: string; fg: string; fg2: string; fg3: string; sep: string;
  fill: string; fill2: string; on: string; onFg: string; glassTint: 'dark' | 'light'; glass: string; glassEdge: string; scrim: string;
  scaleCold: string; scaleHot: string;
};

export const palettes: Record<'dark' | 'light', Palette> = {
  dark: {
    bg: '#000000', group: '#151515', groupHi: '#232323', fg: '#ffffff', fg2: '#c9c9c9', fg3: '#9a9a9a',
    sep: 'rgba(255,255,255,0.14)', fill: 'rgba(255,255,255,0.17)', fill2: 'rgba(255,255,255,0.08)',
    on: '#ffffff', onFg: '#000000', glassTint: 'dark', glass: 'rgba(26,26,26,0.62)', glassEdge: 'rgba(255,255,255,0.14)', scrim: 'rgba(0,0,0,0.55)',
    // the two colours printed on the real heating scale of the car
    scaleCold: '#2f5bd6', scaleHot: '#d2283a'
  },
  light: {
    bg: '#f2f2f0', group: '#ffffff', groupHi: '#e9e9e6', fg: '#000000', fg2: '#3a3a3a', fg3: '#5f5f5f',
    sep: 'rgba(0,0,0,0.14)', fill: 'rgba(0,0,0,0.11)', fill2: 'rgba(0,0,0,0.055)',
    on: '#000000', onFg: '#ffffff', glassTint: 'light', glass: 'rgba(250,250,249,0.72)', glassEdge: 'rgba(0,0,0,0.10)', scrim: 'rgba(0,0,0,0.32)',
    scaleCold: '#2f5bd6', scaleHot: '#d2283a'
  }
};

/* Motion (round 18; owner: the animations were cumbersome and slow to answer). Every duration is one of these.
   A response to a touch starts at full speed and slows into place (arrive), never slowly at first, and nothing
   waits before it starts.
   tap: the press of a control, under 0.1 s, the limit within which an answer feels instantaneous (Nielsen, 1993).
   quick: a small part changing state (switch, segmented control, lever, tab marker): Material 3 short band.
   move: a panel opening, a screen's content arriving, a dialog: Material 3 medium band (250 to 400 ms).
   show: what the car announces rather than the hand (the car waking, a level filling): it may take longer. */
export const motion = { tap: 90, quick: 220, move: 300, show: 600 };
export const arrive = Easing.bezier(0.22, 1, 0.36, 1);

/** Six text sizes for platforms without a system setting; on iOS and Android the system size also applies. */
export const textSizes = [
  { key: 'xs', label: 'Smallest', scale: 0.875 },
  { key: 's', label: 'Small', scale: 0.9375 },
  { key: 'm', label: 'Standard', scale: 1 },
  { key: 'l', label: 'Large', scale: 1.0625 },
  { key: 'xl', label: 'Larger', scale: 1.15 },
  { key: 'xxl', label: 'Largest', scale: 1.275 }
] as const;
export type TextSizeKey = (typeof textSizes)[number]['key'];
