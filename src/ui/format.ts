import { Prefs } from './prefs';
import { MODE_NAME, VehicleState } from '../vehicle/types';

export const fix = (v: number, d = 0) => v.toFixed(d);
export const distN = (km: number, p: Prefs) => fix(p.units === 'km' ? km : km * 0.621371);
export const distU = (p: Prefs) => (p.units === 'km' ? 'km' : 'miles');
export const dist = (km: number, p: Prefs) => `${distN(km, p)} ${distU(p)}`;
export const speedN = (kmh: number, p: Prefs) => fix(p.units === 'km' ? kmh : kmh * 0.621371);
export const speedU = (p: Prefs) => (p.units === 'km' ? 'km/h' : 'mph');
export function deg(c: number, p: Prefs) {
  if (p.deg === 'F') return `${fix((c * 9) / 5 + 32)}°`;
  const h = Math.round(c * 2) / 2;
  return `${fix(h, h % 1 ? 1 : 0)}°`;
}
export function dur(m: number) {
  m = Math.round(m); const h = Math.floor(m / 60), r = m % 60;
  return h ? `${h} h ${r} min` : `${r} min`;
}
export function clock(minutesFromNow: number) {
  const d = new Date(Date.now() + minutesFromNow * 60000);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export const range = (s: VehicleState, style: keyof VehicleState['consumption'] = 'everyday') => (s.energyKwh * 1000) / s.consumption[style];
const srcWord = (s: VehicleState) => (s.charger.source === 'dc' ? 'direct current' : 'alternating current');
export const modeName = (s: VehicleState) => MODE_NAME[s.drive.mode];
/** The car is on with high voltage: it can be driven. */
export const driving = (s: VehicleState) => s.on;
export const full = (s: VehicleState) => s.soc >= 99.95;

/** The pin that holds the charging connector, in words. */
export const pinWord = (s: VehicleState) => ({ locked: 'Locked', unlocked: 'Unlocked', error: 'Error' })[s.charger.pin];

/** Insulation of the high voltage from the body, read by the motor's controller. The usual floor for an electric car
   is 500 ohm per volt of the pack (ISO 6469-1, UNECE R100): at 400 V that is 200 kilohm. */
export function isolation(s: VehicleState) {
  const floor = (500 * s.packV) / 1000, k = s.isolationKohm;
  return { value: k >= 1000 ? fix(k / 1000, 2) : fix(k), unit: k >= 1000 ? 'MΩ' : 'kΩ', word: k >= floor ? 'good' : 'low, see the atelier' };
}

/** One sentence that says the state of the charge. */
export function status(s: VehicleState) {
  const c = s.charger;
  if (c.pin === 'error' && c.status !== 'unplugged') return 'The connector pin reports an error. Charging waits until it is locked.';
  if (c.status === 'charging') return `Charging on ${srcWord(s)}, full at ${clock(c.minutesToFull ?? 0)}.`;
  if (c.status === 'plugged') return full(s) ? 'Fully charged. The cable can be removed.' : `Cable connected, charging paused at ${fix(s.soc)}%.`;
  if (!s.on) return 'Switched off, cable unplugged.';
  return s.gear === 'N' ? 'Switched on, in neutral.' : s.gear === 'R' ? 'Switched on, in reverse.' : `On the road, ${modeName(s)} mode.`;
}

/** The pack current in words: what it is doing, for the readings that show it without a sign. */
export function current(s: VehicleState) {
  if (s.packA > 0.5) return s.charger.status === 'charging' ? 'charging' : 'regenerating';
  if (s.packA < -0.5) return 'drawing';
  return 'resting';
}

/** What the climate switches are set to, in words. */
export function climateLine(s: VehicleState, p: Prefs) {
  const k = s.climate, t = deg(k.targetC, p);
  if (k.heater && k.ac) return `Heater and A/C on, set to ${t}`;
  if (k.heater) return `Heater on, set to ${t}`;
  if (k.ac) return `A/C on at ${k.acPowerPct}%, set to ${t}`;
  return 'Heater and A/C off';
}

/** The line under the car's name on Overview: a greeting for the hour and what the car is doing for its owner,
   said warmly and briefly. The figures say the rest. */
export function welcome(s: VehicleState, now = new Date()) {
  const h = now.getHours();
  const g = h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 18 ? 'Good afternoon' : 'Good evening';
  const line =
    driving(s) ? 'Enjoy the drive' :
    s.charger.status === 'charging' ? 'Charging for your next drive' :
    full(s) ? 'Full and ready when you are' :
    s.soc < 20 ? 'Time for a charge, whenever suits you' :
    'Ready when you are';
  return `${g}. ${line}`;
}

export function flow(s: VehicleState) {
  return s.packA > 0.5 ? 'into the battery' : s.packA < -0.5 ? 'out of the battery' : '';
}
