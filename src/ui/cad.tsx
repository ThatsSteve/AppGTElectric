/* The car's own controls, as pictures of the real parts: each is a render of Totem's CAD part seen straight on, in
   the metal of the car on show, as in its cabin (skin.ts, CAD). They stand on the plancia (plancia.tsx), the dark
   dashboard the app carries on from the car. Each one is touched as in the car: the start button is pressed, a selector or a knob turns one
   step, the lever is flipped. In this demonstration they act on the simulated car (simulated.ts); the readings
   then move the picture, so what is shown is always what the car reports. Everything that moves is a transform or
   an opacity on the native thread. */
import { ReactNode, useEffect, useRef } from 'react';
import { Animated, Easing, Image, Pressable, StyleProp, View, ViewStyle } from 'react-native';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import M from './cad.json';
import { NATIVE, thud, tick } from './haptics';
import { T, Toggle } from './kit';
import { usePrefs } from './prefs';
import { CAD } from './skin';
import { font, size, space } from './theme';
import { useVehicle } from '../vehicle/VehicleProvider';
import { useSkin } from './actions';

/** A control under the finger: it gives a little when pressed and springs back; a light tap when the car takes
   the touch, a duller one when it does not (the start button with a cable in, the gear with the car off). */
function Touch({ label, hint, act, style, children }: { label: string; hint: string; act: () => boolean; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const { reduceMotion } = usePrefs();
  const k = useRef(new Animated.Value(1)).current;
  const to = (v: number) => (reduceMotion ? null : Animated.spring(k, { toValue: v, useNativeDriver: NATIVE, speed: 40, bounciness: v === 1 ? 8 : 0 }).start());
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} style={style} hitSlop={6}
      onPressIn={() => to(0.95)} onPressOut={() => to(1)} onPress={() => (act() ? tick() : thud())}>
      <Animated.View style={{ transform: [{ scale: k }] }}>{children}</Animated.View>
    </Pressable>
  );
}

/** One picture that turns to an angle, in degrees clockwise from straight up, with a spring. */
function Turning({ source, size: S, angle }: { source: any; size: number; angle: number }) {
  const { reduceMotion } = usePrefs();
  const a = useRef(new Animated.Value(angle)).current;
  useEffect(() => {
    if (reduceMotion) { a.setValue(angle); return; }
    Animated.spring(a, { toValue: angle, useNativeDriver: NATIVE, damping: 15, stiffness: 170, mass: 0.9 }).start();
  }, [angle, reduceMotion]);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: '50%', top: '50%', width: S, height: S, marginLeft: -S / 2, marginTop: -S / 2,
      transform: [{ rotate: a.interpolate({ inputRange: [-720, 720], outputRange: ['-720deg', '720deg'] }) }] }}>
      <Image source={source} style={{ width: S, height: S }} accessibilityIgnoresInvertColors />
    </Animated.View>
  );
}

/* ---------- the rotary selectors ---------- */
const GEAR_AT = [-50, 0, 50]; //   R N D printed around the selector
const DNA_AT = [-33, 0, 33]; //    D N A as engraved on the bezel (measured on the part)
/** A rotary selector, turned one step by a touch. "mode" is the drive mode selector on its own bezel, whose
   engraved D N A the pointer turns to; "gear" is the same selector with R N D printed around it. */
export function Selector<V extends string>({ control, value, stops, label, name, size: S }:
  { control: 'gear' | 'mode'; value: V; stops: readonly (readonly [V, string])[]; label: string; name: string; size: number }) {
  const { c } = usePrefs(); const scheme = useSkin().finish;
  const { client } = useVehicle();
  const bezel = control === 'mode';
  const i = Math.max(0, stops.findIndex(x => x[0] === value));
  const at = bezel ? DNA_AT : GEAR_AT;
  // on the bezel the selector sits in the recess at the centre; alone it fills the space inside its letters
  const knob = bezel ? S * 0.5 : S * 0.56, R = S / 2, rl = S * 0.37, fs = Math.round(S * 0.14);
  return (
    <Touch label={`${label}, ${name}`} hint="Turns to the next position" act={() => (bezel ? client.turnMode() : client.turnGear())} style={{ alignItems: 'center', minWidth: size.hit }}>
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: S, height: S }}>
          {bezel ? <Image source={CAD.dnaBezel[scheme]} style={{ width: S, height: S }} accessibilityIgnoresInvertColors /> : (
            <Svg width={S} height={S}>
              {/* a ring of the same diameter as the two bezels, so the three controls read as one set */}
              <Circle cx={R} cy={R} r={R - 1} fill={c.fill2} stroke={c.sep} strokeWidth={1} />
              {stops.map(([k, letter], j) => (
                <SvgText key={k} x={R + Math.sin((at[j] * Math.PI) / 180) * rl} y={R - Math.cos((at[j] * Math.PI) / 180) * rl + fs * 0.36}
                  fontFamily={font.display} fontSize={fs} fill={j === i ? c.fg : c.fg3} textAnchor="middle">{letter}</SvgText>
              ))}
            </Svg>
          )}
          <View style={{ position: 'absolute', top: 0, left: 0, width: S, height: S }}><Turning source={CAD.manettino[scheme]} size={knob} angle={at[i]} /></View>
        </View>
        <T v="caption">{label}</T>
        <T v="sub" tone="fg">{name}</T>
      </View>
    </Touch>
  );
}

/* ---------- the start button ---------- */
/** The start button in its bezel: the flame dark when the car is off, lit in the button's own red when it is on.
   Pressed, it switches the car on or off. */
export function StartLamp({ on, size: S = 76 }: { on: boolean; size?: number }) {
  const { reduceMotion } = usePrefs(); const scheme = useSkin().finish;
  const { client } = useVehicle();
  const k = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    reduceMotion ? k.setValue(on ? 1 : 0) : Animated.timing(k, { toValue: on ? 1 : 0, duration: 320, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }).start();
  }, [on, reduceMotion]);
  const b = (S * M['start-button'].mm) / M['start-bezel'].mm, at = { position: 'absolute' as const, left: (S - b) / 2, top: (S - b) / 2, width: b, height: b };
  return (
    <Touch label={on ? 'Start button. Car is on' : 'Start button. Car is off'} hint={on ? 'Switches the car off' : 'Switches the car on'} act={() => client.pressStart()} style={{ alignItems: 'center', minWidth: size.hit }}>
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: S, height: S }}>
          <Image source={CAD.startBezel[scheme]} style={{ width: S, height: S }} accessibilityIgnoresInvertColors />
          <Image source={CAD.startButton.off} style={at} accessibilityIgnoresInvertColors />
          <Animated.Image source={CAD.startButton.on} style={[at, { opacity: k }]} accessibilityIgnoresInvertColors />
        </View>
        <T v="caption">Start</T>
        <T v="sub" tone="fg">{on ? 'Car is on' : 'Car is off'}</T>
      </View>
    </Touch>
  );
}

/* ---------- the climate plate ---------- */
const P = M.plate, [TEMP, DEMIST, AC, FAN] = P.seats;
const TEMP_FROM = 115, TEMP_TO = 370; // the arc engraved round the temperature knob, from its cold end to its warm end
const FAN_TO = 90; //                    the four marks engraved round the fan knob, from off (up) to full
/** The climate plate of the car with its controls on their seats, by the millimetres of the drawing. The left half
   of the temperature knob turns it half a degree cooler, the right half warmer; the fan knob turns one mark; the
   A/C lever flips. The lever beside it is the rear demister, which the car does not report: at rest and faded. */
export function ClimatePlate({ width: W, temp, tempMin, tempMax, ac, fanPct, tempWord }:
  { width: number; temp: number; tempMin: number; tempMax: number; ac: boolean; fanPct: number; tempWord: string }) {
  const scheme = useSkin().finish;
  const { client } = useVehicle();
  const H = (W * P.mm[1]) / P.mm[0], mm = W / P.mm[0];
  const knob = M['knob-temp'].mm * mm, lever = Math.max(M.lever.mm * mm, size.hit);
  const seat = (s: { x: number; y: number }, w: number, h = w) => ({ position: 'absolute' as const, left: s.x * W - w / 2, top: s.y * H - h / 2, width: w, height: h });
  const t = Math.max(0, Math.min(1, (temp - tempMin) / (tempMax - tempMin))), half = Math.max(knob / 2, size.hit);
  return (
    <View style={{ width: W, height: H }}>
      <Image source={CAD.plate[scheme]} style={{ width: W, height: H }} accessibilityIgnoresInvertColors />
      <View style={seat(TEMP, knob)} pointerEvents="none"><Turning source={CAD.knobTemp[scheme]} size={knob} angle={TEMP_FROM + t * (TEMP_TO - TEMP_FROM)} /></View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Temperature knob, ${tempWord}. Cooler`} onPress={() => { client.turnTemperature(-0.5); tick(); }}
        style={{ position: 'absolute', left: TEMP.x * W - half, top: 0, width: half, height: H }} />
      <Pressable accessibilityRole="button" accessibilityLabel={`Temperature knob, ${tempWord}. Warmer`} onPress={() => { client.turnTemperature(0.5); tick(); }}
        style={{ position: 'absolute', left: TEMP.x * W, top: 0, width: half, height: H }} />
      <Touch label={`Fan knob, ${ac ? `${Math.round(fanPct)} percent` : 'off'}`} hint="Turns to the next mark" act={() => client.turnFan()} style={seat(FAN, knob)}>
        <View style={{ width: knob, height: knob }}><Turning source={CAD.knobFan[scheme]} size={knob} angle={(Math.max(0, Math.min(100, fanPct)) / 100) * FAN_TO} /></View>
      </Touch>
      <Touch label={`A/C lever, ${ac ? 'on' : 'off'}`} hint={ac ? 'Switches the A/C off' : 'Switches the A/C on'} act={() => client.flipAc()} style={seat(AC, lever)}>
        <View style={{ width: lever, height: lever, alignItems: 'center', justifyContent: 'center' }}><Toggle on={ac} size={M.lever.mm * mm} sheet={CAD.leverAc[scheme]} /></View>
      </Touch>
      <Image source={CAD.leverDemist[scheme]} style={[seat(DEMIST, M.lever.mm * mm), { opacity: 0.45 }]} accessibilityIgnoresInvertColors />
    </View>
  );
}
