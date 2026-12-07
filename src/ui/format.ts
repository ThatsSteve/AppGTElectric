import { Prefs } from './prefs';
import { Tyre, VehicleState } from '../vehicle/types';

export const fix = (v: number, d = 0) => v.toFixed(d);
export const distN = (km: number, p: Prefs) => fix(p.units === 'km' ? km : km * 0.621371);
export const distU = (p: Prefs) => (p.units === 'km' ? 'km' : 'miles');
export const dist = (km: number, p: Prefs) => `${distN(km, p)} ${distU(p)}`;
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
export function ago(t: number) {
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ago`;
}

export const range = (s: VehicleState, style: keyof VehicleState['consumption'] = 'everyday') => (s.energyKwh * 1000) / s.consumption[style];
const srcWord = (s: VehicleState) => (s.source === 'dc' ? 'direct current' : 'alternating current');

/** One sentence that says the state of the charge. */
export function status(s: VehicleState) {
  if (s.plug === 'charging') return `Charging on ${srcWord(s)}. ${s.limit}% at ${clock(s.minutesToLimit ?? 0)}.`;
  if (s.plug === 'plugged') return s.soc >= s.limit - 0.05 ? `Charged to ${fix(s.soc)}%. The cable can be removed.` : `Cable connected, charging paused at ${fix(s.soc)}%.`;
  return 'Parked, cable unplugged.';
}
export function chargeLine(s: VehicleState) {
  if (s.plug === 'charging') return `${fix(s.wallKw, 1)} kW, ${dur(s.minutesToLimit ?? 0)} to ${s.limit}%`;
  return s.plug === 'plugged' ? 'Cable connected, not charging' : 'Cable unplugged';
}

/** What the climate is doing, in words. */
export function climateLine(s: VehicleState, p: Prefs) {
  const k = s.climate, t = deg(k.targetC, p), ready = k.minutesToTarget !== null ? `, ready in ${dur(k.minutesToTarget)}` : '';
  switch (k.action) {
    case 'off': return `Off, ${deg(s.cabinC, p)} inside`;
    case 'heating': return `Warming to ${t}${ready}`;
    case 'cooling': return `Cooling to ${t}${ready}`;
    case 'venting': return k.minutesToTarget !== null ? `Fresh air to ${t}${ready}` : `Fresh air only: turn on A/C to reach ${t}`;
    default: return `Holding ${t}`;
  }
}
/** The line under the car's name on Overview: a greeting for the hour and what the car is doing for its owner,
   said warmly and briefly. The figures say the rest. */
export function welcome(s: VehicleState, now = new Date()) {
  const h = now.getHours();
  const g = h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 18 ? 'Good afternoon' : 'Good evening';
  const a = s.climate.on ? s.climate.action : 'off';
  const line =
    a === 'heating' ? 'Warming the cabin for you' :
    a === 'cooling' ? 'Cooling the cabin for you' :
    s.plug === 'charging' ? 'Charging for your next drive' :
    s.soc < 20 ? 'Time for a charge, whenever suits you' :
    'Ready when you are';
  return `${g}. ${line}`;
}

export const climateVerb = (s: VehicleState) =>
  ({ off: 'Off', heating: 'Heating', cooling: 'Cooling', venting: 'Fresh air', holding: 'Holding the temperature' })[s.climate.action];

export function flow(s: VehicleState) {
  return s.batteryKw > 0.05 ? 'into the battery' : s.batteryKw < -0.05 ? 'out of the battery' : '';
}

/** A tyre in words: colour is never the only sign of a low pressure. */
export function tyreWord(t: Tyre, rec: number) {
  const d = t.bar - rec;
  return d <= -0.3 ? `Low, ${fix(-d, 1)} bar under` : d >= 0.3 ? 'High' : 'Good';
}
export const tyreLow = (t: Tyre, rec: number) => t.bar - rec <= -0.3;

/** Doors, lids and locks in one sentence. */
export function bodyLine(s: VehicleState) {
  const b = s.body, open = [b.doors.left && 'left door', b.doors.right && 'right door', b.bonnet && 'bonnet', b.boot && 'boot'].filter(Boolean) as string[];
  const what = open.length ? `${open.join(' and ').replace(/^./, c => c.toUpperCase())} open` : 'Doors, bonnet and boot closed';
  return `${b.locked ? 'Locked' : 'Unlocked'}. ${what}.`;
}
