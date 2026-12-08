/* The car's own controls, as pictures of the real parts: each is a render of Totem's CAD part seen straight on, in
   the metal of the car on show (skin.ts, CAD). They show what is set in the car and take no touch. Everything
   that moves is a transform or an opacity on the native thread: a knob is one picture that turns, the start button
   is two pictures that dissolve, the lever is a row of frames that slides. */
import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, View } from 'react-native';
import Svg, { Text as SvgText } from 'react-native-svg';
import M from './cad.json';
import { useSkin } from './actions';
import { NATIVE } from './haptics';
import { T, Toggle } from './kit';
import { usePrefs } from './prefs';
import { CAD } from './skin';
import { font, space } from './theme';

/** One picture that turns to an angle, in degrees clockwise from straight up, with a spring. */
function Turning({ source, size, angle }: { source: any; size: number; angle: number }) {
  const { reduceMotion } = usePrefs();
  const a = useRef(new Animated.Value(angle)).current;
  useEffect(() => {
    if (reduceMotion) { a.setValue(angle); return; }
    Animated.spring(a, { toValue: angle, useNativeDriver: NATIVE, damping: 15, stiffness: 170, mass: 0.9 }).start();
  }, [angle, reduceMotion]);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: '50%', top: '50%', width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2,
      transform: [{ rotate: a.interpolate({ inputRange: [-720, 720], outputRange: ['-720deg', '720deg'] }) }] }}>
      <Image source={source} style={{ width: size, height: size }} accessibilityIgnoresInvertColors />
    </Animated.View>
  );
}

/* ---------- the rotary selectors ---------- */
const GEAR_AT = [-50, 0, 50]; //   R N D printed around the selector
const DNA_AT = [-33, 0, 33]; //    D N A as engraved on the bezel (measured on the part)
/** A rotary selector. With bezel "dna" it is the drive mode selector on its own bezel, whose engraved D N A the
   pointer turns to; without, the same selector with its three letters printed around it (gear R N D). */
export function Selector<V extends string>({ value, stops, label, name, size: S, bezel }:
  { value: V; stops: readonly (readonly [V, string])[]; label: string; name: string; size: number; bezel?: 'dna' }) {
  const { c } = usePrefs();
  const finish = useSkin().finish;
  const i = Math.max(0, stops.findIndex(x => x[0] === value));
  const at = bezel ? DNA_AT : GEAR_AT;
  // on the bezel the selector sits in the recess at the centre; alone it fills the space inside its letters
  const knob = bezel ? S * 0.5 : S * 0.66, R = S / 2, rl = S * 0.44, fs = Math.round(S * 0.15);
  return (
    <View style={{ alignItems: 'center' }} accessible accessibilityRole="image" accessibilityLabel={`${label}, ${name}`}>
      <View style={{ width: S, height: bezel ? S : S * 0.84, overflow: 'hidden' }}>
        {bezel ? <Image source={CAD.dnaBezel[finish]} style={{ width: S, height: S }} accessibilityIgnoresInvertColors /> : (
          <Svg width={S} height={S}>
            {stops.map(([k, letter], j) => (
              <SvgText key={k} x={R + Math.sin((at[j] * Math.PI) / 180) * rl} y={R - Math.cos((at[j] * Math.PI) / 180) * rl + fs * 0.36}
                fontFamily={font.display} fontSize={fs} fill={j === i ? c.fg : c.fg3} textAnchor="middle">{letter}</SvgText>
            ))}
          </Svg>
        )}
        <View style={{ position: 'absolute', top: 0, left: 0, width: S, height: S }}><Turning source={CAD.manettino[finish]} size={knob} angle={at[i]} /></View>
      </View>
      <T v="caption">{label}</T>
      <T v="sub" tone="fg">{name}</T>
    </View>
  );
}

/* ---------- the start button ---------- */
/** The start button in its bezel: the flame unlit when the car is off, lit when it is on. It shows the state; the
   car is switched on and off at the car. */
export function StartLamp({ on, size: S = 72 }: { on: boolean; size?: number }) {
  const { reduceMotion } = usePrefs();
  const finish = useSkin().finish;
  const k = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    reduceMotion ? k.setValue(on ? 1 : 0) : Animated.timing(k, { toValue: on ? 1 : 0, duration: 320, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }).start();
  }, [on, reduceMotion]);
  const b = (S * M['start-button'].mm) / M['start-bezel'].mm, at = { position: 'absolute' as const, left: (S - b) / 2, top: (S - b) / 2, width: b, height: b };
  return (
    <View style={{ alignItems: 'flex-end' }} accessible accessibilityRole="image" accessibilityLabel={on ? 'Car is on' : 'Car is off'}>
      <View style={{ width: S, height: S }}>
        <Image source={CAD.startBezel[finish]} style={{ width: S, height: S }} accessibilityIgnoresInvertColors />
        <Image source={CAD.startButton.off} style={at} accessibilityIgnoresInvertColors />
        <Animated.Image source={CAD.startButton.on} style={[at, { opacity: k }]} accessibilityIgnoresInvertColors />
      </View>
      <T v="sub" tone="fg" style={{ marginTop: space.s1 }}>{on ? 'Car is on' : 'Car is off'}</T>
    </View>
  );
}

/* ---------- the climate plate ---------- */
const P = M.plate, [TEMP, DEMIST, AC, FAN] = P.seats;
const TEMP_FROM = 115, TEMP_TO = 370; // the arc engraved round the temperature knob, from its cold end to its warm end
const FAN_TO = 90; //                    the four marks engraved round the fan knob, from off (up) to full
/** The climate plate of the car with its controls on their seats, by the millimetres of the drawing: the temperature
   knob on its arc, the fan knob on its marks, the A/C lever up for on. The lever beside it is the rear demister,
   which the car does not report: it is shown at rest and faded. */
export function ClimatePlate({ width: W, temp, tempMin, tempMax, ac, fanPct }:
  { width: number; temp: number; tempMin: number; tempMax: number; ac: boolean; fanPct: number }) {
  const finish = useSkin().finish;
  const H = (W * P.mm[1]) / P.mm[0], mm = W / P.mm[0];
  const knob = M['knob-temp'].mm * mm, lever = M.lever.mm * mm;
  const seat = (s: { x: number; y: number }, size: number) => ({ position: 'absolute' as const, left: s.x * W - size / 2, top: s.y * H - size / 2, width: size, height: size });
  const t = Math.max(0, Math.min(1, (temp - tempMin) / (tempMax - tempMin)));
  return (
    <View style={{ width: W, height: H }} pointerEvents="none">
      <Image source={CAD.plate[finish]} style={{ width: W, height: H }} accessibilityIgnoresInvertColors />
      <View style={seat(TEMP, knob)}><Turning source={CAD.knobTemp[finish]} size={knob} angle={TEMP_FROM + t * (TEMP_TO - TEMP_FROM)} /></View>
      <View style={seat(FAN, knob)}><Turning source={CAD.knobFan[finish]} size={knob} angle={(Math.max(0, Math.min(100, fanPct)) / 100) * FAN_TO} /></View>
      <View style={seat(AC, lever)}><Toggle on={ac} size={lever} sheet={CAD.leverAc[finish]} /></View>
      <Image source={CAD.leverDemist[finish]} style={[seat(DEMIST, lever), { opacity: 0.45 }]} accessibilityIgnoresInvertColors />
    </View>
  );
}
