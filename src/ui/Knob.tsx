/* The climate knob of the GT Electric, seen straight on, turning over its scale.
   The knob is Totem's own CAD part (comando-hvac-indicatore: disc with an inner ring, tapered lever with an
   engraved triangle), modelled and rendered in Blender at each of its 25 detents under one fixed light, so the
   reflections stay where the light is while it turns, as on the real metal. Between two detents the frame
   turns by the remainder. The scale repeats the one printed on the car: cold arc on the left, warm on the right. */
import { ReactElement, useEffect, useRef } from 'react';
import { Animated, Easing, Image, PanResponder, View } from 'react-native';
import Svg, { G, Path, Text as SvgText } from 'react-native-svg';
import { TARGET_MAX, TARGET_MIN } from '../vehicle/types';
import { useVehicle } from '../vehicle/VehicleProvider';
import { NATIVE, thud, tick } from './haptics';
import { usePrefs } from './prefs';
import { CONTROL, skinOf } from './skin';
import { font } from './theme';

const DEG_PER_C = 22.5; //   16 to 28 °C over 270 degrees
const MID = 22;
const STEP = DEG_PER_C / 2; // one detent every half degree
const FRAMES = 25, COLS = 5;
const angleOf = (t: number) => (t - MID) * DEG_PER_C;
const IMG = 0.7; //          the frame is 0.70 of the control: disc 0.47, lever tip 0.62 of the control's width; the soft
//                            shadow fades out before the scale, so the arcs and marks are never covered

/** Stepped ranges: at angle a the sprite shows the nearest detent and turns by what is left over. */
function sprite(S: number) {
  const inR: number[] = [], tx: number[] = [], ty: number[] = [], rest: string[] = [];
  for (let i = 0; i < FRAMES; i++) {
    const a = -135 + i * STEP, lo = i === 0 ? a - 40 : a - STEP / 2, hi = i === FRAMES - 1 ? a + 40 : a + STEP / 2 - 0.001;
    inR.push(lo, hi);
    tx.push(-(i % COLS) * S, -(i % COLS) * S);
    ty.push(-Math.floor(i / COLS) * S, -Math.floor(i / COLS) * S);
    rest.push(`${lo - a}deg`, `${hi - a}deg`);
  }
  return { inR, tx, ty, rest };
}

/** With onChange the knob turns under the finger; without it, it shows the temperature set in the car. */
export function Knob({ value, onChange, diameter }: { value: number; onChange?: (t: number) => void; diameter: number }) {
  const live = !!onChange;
  const { c, prefs, reduceMotion, scale } = usePrefs();
  const finish = skinOf(useVehicle().state.car.id).finish;
  const D = diameter, R = D / 2, S = Math.round(D * IMG);
  const rot = useRef(new Animated.Value(angleOf(TARGET_MIN))).current;
  const enter = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const dragging = useRef(false);
  const acc = useRef(angleOf(value));
  const last = useRef(value);
  const center = useRef({ x: 0, y: 0 });
  const prevA = useRef(0);
  const ref = useRef<any>(null);
  const first = useRef(true);
  const map = useRef(sprite(S)).current;

  useEffect(() => {
    last.current = value;
    if (dragging.current) return;
    acc.current = angleOf(value);
    if (reduceMotion) { rot.setValue(acc.current); enter.setValue(1); return; }
    if (first.current) {
      // on arrival the knob sweeps from the coldest mark to the set temperature, click by click, as a hand would turn it
      first.current = false;
      Animated.parallel([
        Animated.timing(enter, { toValue: 1, duration: 700, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: NATIVE }),
        Animated.timing(rot, { toValue: acc.current, duration: 1300, delay: 200, easing: Easing.bezier(0.33, 0, 0.15, 1), useNativeDriver: NATIVE })
      ]).start();
      return;
    }
    Animated.spring(rot, { toValue: acc.current, useNativeDriver: NATIVE, damping: 18, stiffness: 200 }).start();
  }, [value]);

  const pageAngle = (x: number, y: number) => (Math.atan2(x - center.current.x, -(y - center.current.y)) * 180) / Math.PI;
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: e => {
      dragging.current = true;
      const { pageX, pageY } = e.nativeEvent;
      ref.current?.measureInWindow((x: number, y: number, w: number, h: number) => { center.current = { x: x + w / 2, y: y + h / 2 }; prevA.current = pageAngle(pageX, pageY); });
    },
    onPanResponderMove: e => {
      const a = pageAngle(e.nativeEvent.pageX, e.nativeEvent.pageY);
      let d = a - prevA.current; if (d > 180) d -= 360; if (d < -180) d += 360; prevA.current = a;
      const lo = angleOf(TARGET_MIN), hi = angleOf(TARGET_MAX), was = acc.current;
      acc.current = Math.min(hi, Math.max(lo, acc.current + d));
      if ((acc.current === lo || acc.current === hi) && was !== acc.current) thud(); // the end stop is felt
      rot.setValue(acc.current);
      const t = Math.round((MID + acc.current / DEG_PER_C) * 2) / 2;
      if (t !== last.current) { last.current = t; tick(); onChange?.(t); }
    },
    onPanResponderRelease: () => {
      dragging.current = false; acc.current = angleOf(last.current);
      // released between two detents, the knob falls into the nearer one
      Animated.spring(rot, { toValue: acc.current, useNativeDriver: NATIVE, damping: 14, stiffness: 320 }).start();
    },
    onPanResponderTerminate: () => { dragging.current = false; }
  })).current;

  // the scale sits just outside the disc of the knob, where the lever points
  const rArc = D * 0.345, rT1 = D * 0.372, rT2 = D * 0.397, rN = D * 0.458;
  const ticks: ReactElement[] = [];
  for (let t = TARGET_MIN; t <= TARGET_MAX; t += 0.5) {
    const a = (angleOf(t) * Math.PI) / 180, big = t % 1 === 0, on = t === value;
    const r1 = on ? rT1 - D * 0.02 : big ? rT1 : rT1 + D * 0.008;
    ticks.push(<Path key={t} d={`M${R + Math.sin(a) * r1} ${R - Math.cos(a) * r1}L${R + Math.sin(a) * rT2} ${R - Math.cos(a) * rT2}`}
      stroke={on ? c.fg : big ? c.fg2 : c.fg3} strokeWidth={on ? 3 : big ? 1.4 : 0.8} strokeLinecap="round" />);
    if (t % 3 === 1) {
      ticks.push(<SvgText key={`n${t}`} x={R + Math.sin(a) * rN} y={R - Math.cos(a) * rN + 4.5} fontFamily={font.small} fontSize={12 * scale}
        fill={t === value ? c.fg : c.fg2} textAnchor="middle">{prefs.deg === 'C' ? t : Math.round((t * 9) / 5 + 32)}</SvgText>);
    }
  }

  return (
    <View ref={ref} {...(live ? pan.panHandlers : {})} style={{ width: D, height: D, alignSelf: 'center' }}
      accessible accessibilityRole={live ? 'adjustable' : 'image'} accessibilityLabel={live ? 'Cabin temperature' : `Temperature knob, set to ${value} degrees`}
      accessibilityValue={live ? { min: TARGET_MIN, max: TARGET_MAX, now: value, text: `${value} degrees` } : undefined}
      accessibilityActions={live ? [{ name: 'increment' }, { name: 'decrement' }] : undefined}
      onAccessibilityAction={e => onChange?.(Math.min(TARGET_MAX, Math.max(TARGET_MIN, value + (e.nativeEvent.actionName === 'increment' ? 0.5 : -0.5))))}>
      <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: enter }}>
        <Svg width={D} height={D}>
          <G>
            <Path d={arc(R, R, rArc, -135, -12)} stroke={c.scaleCold} strokeWidth={D * 0.014} fill="none" strokeLinecap="butt" />
            <Path d={arc(R, R, rArc, 12, 135)} stroke={c.scaleHot} strokeWidth={D * 0.014} fill="none" strokeLinecap="butt" />
          </G>
          {ticks}
        </Svg>
      </Animated.View>
      <Animated.View style={{ position: 'absolute', left: (D - S) / 2, top: (D - S) / 2, width: S, height: S, overflow: 'hidden', opacity: enter,
        transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) },
          { rotate: rot.interpolate({ inputRange: map.inR, outputRange: map.rest }) }] }}>
        <Animated.View style={{ width: S * COLS, height: S * COLS,
          transform: [{ translateX: rot.interpolate({ inputRange: map.inR, outputRange: map.tx }) }, { translateY: rot.interpolate({ inputRange: map.inR, outputRange: map.ty }) }] }}>
          <Image source={CONTROL.knob[finish]} style={{ width: S * COLS, height: S * COLS }} resizeMode="stretch" accessibilityIgnoresInvertColors />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

function arc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const p = (a: number) => [cx + Math.sin((a * Math.PI) / 180) * r, cy - Math.cos((a * Math.PI) / 180) * r];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}
