import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, useColorScheme, useWindowDimensions } from 'react-native';
import { hero, palettes, Palette, textSizes, TextSizeKey } from './theme';

export type Prefs = {
  theme: 'auto' | 'light' | 'dark';
  text: TextSizeKey;
  units: 'km' | 'mi';
  deg: 'C' | 'F';
  still: boolean; // reduce movement, in addition to the system setting
  /** Which of the two graphics the app wears (round 17): 'modern', the default, or 'dashboard' (src/ui/dash.tsx).
     Appearance only. Chosen in My car, Development, while the owner compares the two. */
  look: 'modern' | 'dashboard';
  /** Which messages the phone shows, from the changes the car reports. */
  notify: { charged: boolean; interrupted: boolean };
};
const DEFAULT: Prefs = { theme: 'auto', text: 'm', units: 'km', deg: 'C', still: false, look: 'modern', notify: { charged: true, interrupted: true } };
const KEY = 'totem-prefs-1';

type Ctx = {
  prefs: Prefs; set: (p: Partial<Prefs>) => void;
  c: Palette; scheme: 'light' | 'dark'; scale: number; heroSize: number; reduceMotion: boolean;
};
const PrefsCtx = createContext<Ctx | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT);
  const [systemStill, setSystemStill] = useState(false);
  const system = useColorScheme();
  const { width } = useWindowDimensions();

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(v => { if (!v) return; const o = JSON.parse(v); setPrefs(p => ({ ...p, ...o, notify: { ...DEFAULT.notify, ...o.notify } })); }).catch(() => {});
    AccessibilityInfo.isReduceMotionEnabled().then(setSystemStill).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemStill);
    return () => sub.remove();
  }, []);

  const value = useMemo<Ctx>(() => {
    const scheme = prefs.theme === 'auto' ? (system === 'light' ? 'light' : 'dark') : prefs.theme;
    const scale = textSizes.find(t => t.key === prefs.text)?.scale ?? 1;
    return {
      prefs, scheme, c: palettes[scheme], scale, reduceMotion: prefs.still || systemStill,
      heroSize: hero(Math.min(width, 600)),
      set: p => setPrefs(prev => { const next = { ...prev, ...p }; AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {}); return next; })
    };
  }, [prefs, system, systemStill, width]);

  return <PrefsCtx.Provider value={value}>{children}</PrefsCtx.Provider>;
}

/** Text and controls laid over a photograph: always the dark palette, whatever the theme. */
export function OnPhoto({ children }: { children: ReactNode }) {
  const v = usePrefs();
  const o = useMemo<Ctx>(() => ({ ...v, c: palettes.dark, scheme: 'dark' }), [v]);
  return <PrefsCtx.Provider value={o}>{children}</PrefsCtx.Provider>;
}

export function usePrefs() {
  const v = useContext(PrefsCtx);
  if (!v) throw new Error('usePrefs outside PrefsProvider');
  return v;
}
