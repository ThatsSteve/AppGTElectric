/* The car seen from above, in its own paint, as a control surface.
   Every part that the car reports is a point on the picture: doors, bonnet, boot, charge socket, cabin.
   Touching one says its state in words under the car; the cabin opens Climate, the socket opens Charge.
   The lock sits on the roof: locking answers at once, unlocking asks first; while the car confirms, the
   button says so, and the lights of the car flash as the real ones do (once to lock, twice to unlock).
   The four tyre pressures stand beside their wheels, each with its state in words. */
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, View } from 'react-native';
import Reanimated, { FadeIn, FadeOut } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';
import { TYRE_ORDER } from '../vehicle/simulated';
import { Refused, TyrePos, VehicleState } from '../vehicle/types';
import { useVehicle } from '../vehicle/VehicleProvider';
import { bodyLine, deg, fix, tyreLow, tyreWord } from './format';
import { NATIVE, thud, tick } from './haptics';
import { T } from './kit';
import { useAsk } from './parts';
import { usePrefs } from './prefs';
import { TOP } from './skin';
import { radius, size, space } from './theme';

type Part = 'left' | 'right' | 'bonnet' | 'boot' | 'flap' | 'cabin' | TyrePos;

/* Other screens can make the drawn lights flash when the car confirms a flash of its own. */
const flashers = new Set<(times: number) => void>();
export const showFlash = (times: number) => flashers.forEach(f => f(times));
const NAME: Record<TyrePos, string> = { fl: 'Front left', fr: 'Front right', rl: 'Rear left', rr: 'Rear right' };

export function TopView({ width }: { width: number }) {
  const { state: s, client } = useVehicle();
  const { c, prefs, reduceMotion } = usePrefs();
  const ask = useAsk();
  const [sel, setSel] = useState<Part | null>(null);
  const [busy, setBusy] = useState<'lock' | 'unlock' | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const flash = useRef(new Animated.Value(0)).current;

  const ch = Math.min(400, Math.max(300, width * 1.02)), cw = ch * TOP.ratio;
  const left = (width - cw) / 2, top = space.s5, H = ch + 2 * space.s5;
  const at = (p: { x: number; y: number }) => ({ x: left + p.x * cw, y: top + p.y * ch });
  const sideW = left - space.s3 - space.s3;

  const blink = (times: number) => {
    if (reduceMotion) return;
    const one = [Animated.timing(flash, { toValue: 1, duration: 120, useNativeDriver: NATIVE }), Animated.timing(flash, { toValue: 0, duration: 380, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE })];
    Animated.sequence(times === 2 ? [...one, Animated.delay(90), ...one] : one).start();
  };
  useEffect(() => { flashers.add(blink); return () => { flashers.delete(blink); }; }, [reduceMotion]);

  const doLock = async () => {
    setBusy('lock'); setNote(null); setSel(null);
    try { await client.lock(); thud(); blink(1); }
    catch (e) { setNote(e instanceof Refused ? e.message : 'The car did not answer. Try again in a moment.'); }
    setBusy(null);
  };
  const doUnlock = async () => {
    setBusy('unlock'); setNote(null); setSel(null);
    try { await client.unlock(); thud(); blink(2); }
    catch { setNote('The car did not answer. Try again in a moment.'); }
    setBusy(null);
  };
  const onLock = () => {
    if (busy) return;
    tick();
    if (!s.body.locked) { doLock(); return; }
    ask({ title: `Unlock ${s.car.name}?`, text: 'The doors open to anyone near the car. If no door is opened, it locks itself again after 45 seconds.', ok: 'Unlock', no: 'Keep locked', then: doUnlock });
  };
  const choose = (p: Part) => {
    tick(); setNote(null);
    if (p === 'cabin') { router.navigate('/climate'); return; }
    if (p === 'flap' && s.body.chargeFlap) { router.navigate('/charge'); return; }
    setSel(cur => (cur === p ? null : p));
  };

  const line = note ?? (sel ? describe(sel, s, prefs) : bodyLine(s));
  const open = (p: Part) => (p === 'left' || p === 'right' ? s.body.doors[p] : p === 'bonnet' ? s.body.bonnet : p === 'boot' ? s.body.boot : p === 'flap' ? s.body.chargeFlap : false);

  return (
    <View style={{ borderRadius: radius.group, backgroundColor: c.group, overflow: 'hidden' }}>
      <View style={{ width, height: H }}>
        {/* the ground: a soft light under the car and its shadow */}
        <Svg width={width} height={H} style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none">
          <Defs>
            <RadialGradient id="floor" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={c.fg} stopOpacity={0.06} /><Stop offset="1" stopColor={c.fg} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id="shadow" cx="50%" cy="50%" r="50%">
              <Stop offset="0.6" stopColor="#000" stopOpacity={0.35} /><Stop offset="1" stopColor="#000" stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id="lamp" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#fff4dc" stopOpacity={1} /><Stop offset="0.35" stopColor="#ffcf7a" stopOpacity={0.55} /><Stop offset="1" stopColor="#ffb347" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={width / 2} cy={H / 2} rx={width * 0.48} ry={H * 0.5} fill="url(#floor)" />
          <Ellipse cx={width / 2} cy={top + ch / 2 + 4} rx={cw * 0.56} ry={ch * 0.52} fill="url(#shadow)" />
        </Svg>

        <Image source={TOP[s.car.id as 'amelie' | 'zeal01'] ?? TOP.amelie} style={{ position: 'absolute', left, top, width: cw, height: ch }}
          accessibilityIgnoresInvertColors accessible accessibilityLabel={`${s.car.name} seen from above. ${bodyLine(s)}`} />

        {/* the lights, flashing when the car confirms */}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width, height: H, opacity: flash }}>
          <Svg width={width} height={H}>
            {TOP.at.lights.map((p, i) => { const q = at(p); return <Circle key={i} cx={q.x} cy={q.y} r={cw * 0.26} fill="url(#lamp)" />; })}
          </Svg>
        </Animated.View>

        {/* tyres beside their wheels */}
        {s.tyres ? TYRE_ORDER.map(p => {
          const q = at(TOP.at[p]), t = s.tyres![p], rec = p[0] === 'f' ? s.tyres!.frontBar : s.tyres!.rearBar, low = tyreLow(t, rec), right = p[1] === 'r';
          return (
            <Pressable key={p} onPress={() => choose(p)} accessibilityRole="button"
              accessibilityLabel={`${NAME[p]} tyre, ${fix(t.bar, 1)} bar, ${tyreWord(t, rec)}`}
              style={{ position: 'absolute', top: q.y - 30, height: 60, width: sideW, justifyContent: 'center',
                ...(right ? { left: left + cw + space.s3, alignItems: 'flex-start' } : { left: space.s3, alignItems: 'flex-end' }) }}>
              <View style={{ alignItems: right ? 'flex-start' : 'flex-end', paddingHorizontal: space.s2, paddingVertical: space.s1, borderRadius: radius.inner,
                backgroundColor: sel === p ? c.fill : 'transparent', borderWidth: low ? 1.5 : 0, borderColor: c.scaleHot }}>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
                  <T v="value">{fix(t.bar, 1)}</T><T v="caption">bar</T>
                </View>
                <T v="caption" tone={low ? 'fg' : 'fg3'}>{low ? 'Low' : `${deg(t.tempC, prefs)}`}</T>
              </View>
            </Pressable>
          );
        }) : null}

        {/* the parts of the car */}
        {(['bonnet', 'left', 'right', 'boot', 'flap'] as Part[]).map(p => {
          const q = at(TOP.at[p as 'bonnet']), o = open(p), on = sel === p;
          return (
            <Pressable key={p} onPress={() => choose(p)} hitSlop={4} accessibilityRole="button" accessibilityLabel={describe(p, s, prefs)}
              style={{ position: 'absolute', left: q.x - size.hit / 2, top: q.y - size.hit / 2, width: size.hit, height: size.hit, alignItems: 'center', justifyContent: 'center' }}>
              <Spot open={o} on={on} flap={p === 'flap'} />
            </Pressable>
          );
        })}

        {/* the cabin: its temperature, a way into Climate */}
        {(() => { const q = at({ x: 0.5, y: 0.355 }); return (
          <Pressable onPress={() => choose('cabin')} accessibilityRole="button" accessibilityLabel={`Cabin ${deg(s.cabinC, prefs)}. Open Climate`}
            style={{ position: 'absolute', left: q.x - 40, top: q.y - 22, width: 80, height: size.hit, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ paddingHorizontal: space.s3, paddingVertical: 3, borderRadius: radius.capsule, backgroundColor: 'rgba(0,0,0,0.55)' }}>
              <T v="sub" style={{ color: '#fff' }}>{deg(s.cabinC, prefs)}</T>
            </View>
          </Pressable>
        ); })()}

        {/* the lock, on the roof */}
        {(() => { const q = at({ x: 0.5, y: 0.6 }); return (
          <View style={{ position: 'absolute', left: q.x - 32, top: q.y - 32 }}>
            <LockButton locked={s.body.locked} busy={busy} onPress={onLock} />
          </View>
        ); })()}
      </View>

      <View style={{ paddingHorizontal: space.margin, paddingBottom: space.s4, minHeight: 64, alignItems: 'center' }} accessibilityLiveRegion="polite">
        <Reanimated.View key={line} entering={reduceMotion ? undefined : FadeIn.duration(320)}>
          <T v="body" style={{ textAlign: 'center' }}>{busy === 'lock' ? 'Locking, waiting for the car' : busy === 'unlock' ? 'Unlocking, waiting for the car' : line}</T>
        </Reanimated.View>
        {!s.tyres ? <T v="foot" style={{ textAlign: 'center', marginTop: space.s1 }}>This car has no tyre pressure sensors.</T> : null}
      </View>
    </View>
  );
}

function describe(p: Part, s: VehicleState, prefs: any) {
  const b = s.body;
  switch (p) {
    case 'left': case 'right': return `${p === 'left' ? 'Left' : 'Right'} door ${b.doors[p] ? 'open' : 'closed'}, ${b.locked ? 'locked' : 'unlocked'}.`;
    case 'bonnet': return `Bonnet ${b.bonnet ? 'open' : 'closed'}.`;
    case 'boot': return `Boot ${b.boot ? 'open' : 'closed'}, ${b.locked ? 'locked' : 'unlocked'}.`;
    case 'flap': return b.chargeFlap ? 'Charge socket open, cable connected.' : 'Charge socket closed.';
    case 'cabin': return `Cabin ${deg(s.cabinC, prefs)}.`;
    default: {
      const t = s.tyres?.[p]; if (!t || !s.tyres) return '';
      const rec = p[0] === 'f' ? s.tyres.frontBar : s.tyres.rearBar;
      return `${NAME[p]} tyre ${fix(t.bar, 2)} bar, ${deg(t.tempC, prefs)}. ${tyreWord(t, rec)}; ${fix(rec, 1)} bar recommended.`;
    }
  }
}

/** A point on the car: a small ring when closed, filled when open, larger when chosen. */
function Spot({ open, on, flap }: { open: boolean; on: boolean; flap: boolean }) {
  const { reduceMotion } = usePrefs();
  const a = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => { reduceMotion ? a.setValue(on ? 1 : 0) : Animated.spring(a, { toValue: on ? 1 : 0, useNativeDriver: NATIVE, damping: 12, stiffness: 260 }).start(); }, [on]);
  return (
    <Animated.View style={{ width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center',
      backgroundColor: open ? '#fff' : 'rgba(0,0,0,0.35)', borderWidth: 2, borderColor: '#fff',
      transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [1, 1.4] }) }] }}>
      {flap && open ? <Svg width={9} height={9} viewBox="0 0 24 24"><Path d="M13 2 5 14h6l-1 8 9-13h-6z" fill="#000" /></Svg> : null}
    </Animated.View>
  );
}

/** The lock: a glass disc with a padlock; a ring turns while the car confirms. */
function LockButton({ locked, busy, onPress }: { locked: boolean; busy: 'lock' | 'unlock' | null; onPress: () => void }) {
  const { reduceMotion } = usePrefs();
  const press = useRef(new Animated.Value(1)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const shackle = useRef(new Animated.Value(locked ? 0 : 1)).current;
  useEffect(() => {
    if (!busy || reduceMotion) { spin.stopAnimation(); spin.setValue(0); return; }
    const l = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: NATIVE })); l.start(); return () => l.stop();
  }, [busy, reduceMotion]);
  useEffect(() => { reduceMotion ? shackle.setValue(locked ? 0 : 1) : Animated.spring(shackle, { toValue: locked ? 0 : 1, useNativeDriver: NATIVE, damping: 11, stiffness: 240 }).start(); }, [locked]);
  const to = (v: number) => (reduceMotion ? null : Animated.spring(press, { toValue: v, useNativeDriver: NATIVE, speed: 40, bounciness: v === 1 ? 10 : 0 }).start());
  return (
    <Animated.View style={{ transform: [{ scale: press }] }}>
      <Pressable onPress={onPress} onPressIn={() => to(0.9)} onPressOut={() => to(1)} disabled={!!busy}
        accessibilityRole="button" accessibilityLabel={busy ? 'Waiting for the car' : locked ? 'Locked. Unlock the car' : 'Unlocked. Lock the car'}
        style={{ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.58)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' }}>
        <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M5.5 11h13v9.5h-13z" /><Path d="M12 14.6v2.4" />
        </Svg>
        {/* the shackle lifts and swings open when unlocked */}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 17, left: 0, right: 0, alignItems: 'center',
          transform: [{ translateY: shackle.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }) }, { translateX: shackle.interpolate({ inputRange: [0, 1], outputRange: [0, 5] }) }] }}>
          <Svg width={28} height={14} viewBox="0 0 24 12" fill="none" stroke="#fff" strokeWidth={1.7} strokeLinecap="round">
            <Path d="M8 12V7.5a4 4 0 0 1 8 0V12" />
          </Svg>
        </Animated.View>
        {busy ? (
          <Animated.View pointerEvents="none" style={{ position: 'absolute', top: -3, left: -3, width: 70, height: 70,
            transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
            <Svg width={70} height={70}><Path d="M35 2 A33 33 0 0 1 68 35" stroke="#fff" strokeWidth={2} fill="none" strokeLinecap="round" /></Svg>
          </Animated.View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}
