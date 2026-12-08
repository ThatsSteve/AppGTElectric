/* A model of the Totem GT Electric that implements VehicleClient, so the app behaves like the real car
   before the gateway is connected. It gives only the signals of the contract (types.ts).
   Documented values: brand/06-product-lineup-and-heritage.md (81 kWh, 12 modules, 590 hp, AC Type 2 up to 6.6 kW,
   DC CCS up to 90 kW, up to 400 V). Values marked "assumed" are listed with their reasons in app/METODO.md and are
   replaced by the real signals once the gateway is connected. */
import { ChargeSource, DriveMode, Gear, POWER_MAX_A, PlugState, REGEN_MAX_A, TARGET_MAX, TARGET_MIN, VehicleClient, VehicleState } from './types';

export const CARS = {
  amelie: { id: 'amelie', name: 'Amelie', chassis: 'No. 016', paint: 'Lagoon Teal' },
  zeal01: { id: 'zeal01', name: 'Zeal01', chassis: 'No. 018', paint: 'Azzurro Pervinca' } // chassis number to confirm
} as const;
export type CarId = keyof typeof CARS;

const CAPACITY = 81;
const SERIES = 96, PER_MODULE = 8; //                     assumed: 96 cells in Revive's screens, 8 per module
const OCV = [3.0, 3.42, 3.55, 3.62, 3.68, 3.75, 3.83, 3.93, 4.02, 4.1, 4.18]; // assumed: NMC curve, 382 V at 75%
const R_PACK = 0.05; //                                   ohm, assumed
const AC_KW = 6.6, AC_EFF = 0.92; //                      on-board charger: 6.6 kW documented, efficiency assumed
const DC_MAX = 90;
const CONSUMPTION = { calm: 145, everyday: 165, spirited: 210 }; // Wh/km, assumed; 81 kWh over 400 to 500 km gives 162 to 202

/* Driving: current limits in types.ts (1100 A drawn, 200 A recovered); mass, air and tyres assumed for a light carbon coupé. */
const MASS = 1350, CDA = 0.6, CRR = 0.011, RHO = 1.2, G = 9.81, ETA = 0.9, REGEN_ETA = 0.8, AUX_W = 300;
/* Drive modes on the DNA selector: share of the 1100 A and of the 200 A each allows. Dynamic reaches both in full
   (owner, 8 December 2026); Normal assumed; Advanced Efficiency starts here and is set by the driver. */
export const MODES: Record<DriveMode, { power: number; regen: number }> = {
  dynamic: { power: 100, regen: 100 }, normal: { power: 70, regen: 60 }, efficiency: { power: 45, regen: 90 }
};
/* A country drive that repeats every 94 s, in real time: time (s), speed (km/h). */
const CYCLE: [number, number][] = [[0, 0], [3, 0], [11, 50], [28, 50], [40, 90], [62, 90], [72, 30], [82, 30], [90, 0], [94, 0]];
const CYCLE_S = 94;

/* Climate: heater up to 3 kW (Revive's app); compressor of 3.5 kW of cooling at a COP of 2.5, so 1.4 kW of
   electricity at full A/C power (assumed). The car draws them only while it is on. */
const HEATER_W = 2000, AC_W = 1400; //                  heater: average draw while it holds a cabin warm, assumed
export const WEATHER = {
  cold: { heater: true, ac: false, target: 23, acPower: 0 },
  cool: { heater: true, ac: true, target: 21, acPower: 20 },
  hot: { heater: false, ac: true, target: 20, acPower: 70 }
} as const;
export type Weather = keyof typeof WEATHER;
export type Use = 'driving' | 'charging' | 'plugged' | 'parked';

const HISTORY = 60;
const ISOLATION = 2800; //                                 kilohm, assumed

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (x: number) => x * x * (3 - 2 * x);
const ocv = (soc: number) => { const x = clamp(soc, 0, 99.999) / 10, i = Math.floor(x); return lerp(OCV[i], OCV[i + 1], x - i); };
const dcCurve = (soc: number) => (soc < 50 ? DC_MAX : soc < 80 ? lerp(DC_MAX, 38, (soc - 50) / 30) : lerp(38, 8, (soc - 80) / 20));
const spread = (i: number) => { const x = Math.sin((i + 1) * 12.9898) * 43758.5453; return (x - Math.floor(x) - 0.5) * 0.018; }; // fixed cell-to-cell spread

/** Speed of the drive cycle at time t, km/h: eased between the points, so acceleration has no jumps. */
function cycleKmh(t: number) {
  t = ((t % CYCLE_S) + CYCLE_S) % CYCLE_S;
  for (let i = 1; i < CYCLE.length; i++) {
    const [t0, v0] = CYCLE[i - 1], [t1, v1] = CYCLE[i];
    if (t <= t1) return lerp(v0, v1, ease((t - t0) / (t1 - t0)));
  }
  return 0;
}

type Inner = {
  car: CarId; soc: number; use: Use; source: ChargeSource; added: number;
  mode: DriveMode; effPower: number; effRegen: number; weather: Weather; t: number; pinError: boolean;
  historyKw: number[]; historyA: number[];
  /** Set from the app's own controls in the demonstration: the gear, and the climate where it differs from the preset. */
  gear: Gear; ac: boolean | null; target: number | null; fan: number | null;
};

export class SimulatedVehicle implements VehicleClient {
  private s: Inner = {
    car: 'amelie', soc: 75, use: 'driving', source: 'ac', added: 0,
    mode: 'normal', effPower: MODES.efficiency.power, effRegen: MODES.efficiency.regen, weather: 'cool', t: 20, pinError: false,
    historyKw: [], historyA: [], gear: 'D', ac: null, target: null, fan: null
  };
  private listeners = new Set<(s: VehicleState) => void>();
  private timer: ReturnType<typeof setInterval> | null = null;
  /** How many simulated seconds pass for each real second while the car stands (demonstration only). Driving is always in real time. */
  speed = 60;

  constructor() { this.refill(); }

  // ---------- physics ----------
  private get plug(): PlugState { return this.s.use === 'charging' ? 'charging' : this.s.use === 'plugged' ? 'plugged' : 'unplugged'; }
  private drive() {
    const m = this.s.mode === 'efficiency' ? { power: this.s.effPower, regen: this.s.effRegen } : MODES[this.s.mode];
    return { mode: this.s.mode, powerPct: m.power, regenPct: m.regen };
  }
  /** The climate as set: the preset of the demonstration, with what was set from the app's controls over it. */
  private climate() {
    const w = WEATHER[this.s.weather], ac = this.s.ac ?? w.ac;
    return { heater: w.heater, ac, acPower: ac ? (this.s.fan ?? (w.ac ? w.acPower : 50)) : 0, target: this.s.target ?? w.target };
  }
  private climateW() {
    if (this.s.use !== 'driving') return 0; //   the climate runs while the car is on, with someone in it
    const w = this.climate();
    return (w.heater ? HEATER_W : 0) + (w.ac ? (AC_W * w.acPower) / 100 : 0);
  }
  private wallKw(soc = this.s.soc) {
    if (this.s.use !== 'charging') return 0;
    if (this.s.source === 'dc') return dcCurve(soc);
    return AC_KW * (soc > 96 ? Math.max(0.15, (100 - soc) / 4) : 1);
  }
  /** Power into the battery while charging, kW: what the charger gives, less the car's own systems. */
  private chargeKw(soc = this.s.soc) { return this.wallKw(soc) * (this.s.source === 'dc' ? 1 : AC_EFF) - (this.climateW() + AUX_W) / 1000; }

  /** Battery power while driving at time t, kW (positive into the battery): road load from mass, air and tyres,
     through the motor's efficiency, capped by the power the mode allows; when slowing, regeneration recovers what
     the mode allows and the brakes take the rest. */
  private drivingKw(t: number) {
    if (this.s.gear !== 'D') return -(AUX_W + this.climateW()) / 1000; //   on, standing in N or R: only the car's own systems draw
    const d = this.drive(), v = cycleKmh(t) / 3.6, a = (cycleKmh(t + 0.25) - cycleKmh(t - 0.25)) / 3.6 / 0.5;
    const wheel = (MASS * a + 0.5 * RHO * CDA * v * v + (v > 0.1 ? CRR * MASS * G : 0)) * v; // W
    const V = SERIES * ocv(this.s.soc); //   the current limits act at the pack voltage of the moment
    const out = wheel >= 0 ? Math.min(wheel / ETA, (POWER_MAX_A * V * d.powerPct) / 100) : -Math.min(-wheel * REGEN_ETA, (REGEN_MAX_A * V * d.regenPct) / 100);
    return -(out + AUX_W + this.climateW()) / 1000;
  }
  private batteryKw() {
    if (this.s.use === 'driving') return this.drivingKw(this.s.t);
    if (this.s.use === 'charging') return this.chargeKw();
    return 0;
  }
  private packV(kw = this.batteryKw()) { const v = SERIES * ocv(this.s.soc); return v + ((kw * 1000) / v) * R_PACK; }
  private minutesToFull() {
    if (this.s.use !== 'charging') return null;
    let soc = this.s.soc, t = 0;
    while (soc < 99.95 && t < 3000) { soc += (Math.max(0.05, this.chargeKw(soc)) / 60 / CAPACITY) * 100; t++; }
    return t;
  }
  /** Fill the charts with what the last half minute would have read. */
  private refill() {
    const s = this.s;
    s.historyKw = Array.from({ length: HISTORY }, () => this.batteryKw());
    s.historyA = Array.from({ length: HISTORY }, (_, i) => {
      if (s.use !== 'driving') return 0;
      const kw = this.drivingKw(s.t - (HISTORY - 1 - i) * 0.5);
      return (kw * 1000) / this.packV(kw);
    });
  }

  private step(realS: number) {
    const s = this.s;
    if (s.use === 'driving') {
      if (s.gear === 'D') s.t += realS;
      const kw = this.drivingKw(s.t);
      s.soc = clamp(s.soc + (kw * realS) / 3600 / CAPACITY * 100, 0, 100);
      s.historyA = [...s.historyA.slice(1), (kw * 1000) / this.packV(kw)];
      return;
    }
    const dt = realS * this.speed;
    if (s.use === 'charging') {
      const kwh = (Math.max(0, this.chargeKw()) * dt) / 3600;
      s.soc = Math.min(100, s.soc + (kwh / CAPACITY) * 100); s.added += kwh;
      if (s.soc >= 99.95) { s.soc = 100; s.use = 'plugged'; }
    }
    s.historyKw = [...s.historyKw.slice(1), this.batteryKw()];
  }

  // ---------- VehicleClient ----------
  getState(): VehicleState {
    const s = this.s, kw = this.batteryKw(), v = this.packV(kw), w = this.climate();
    const driving = s.use === 'driving';
    return {
      car: CARS[s.car],
      on: driving, gear: driving ? s.gear : 'N', speedKmh: driving && s.gear === 'D' ? cycleKmh(s.t) : 0, drive: this.drive(),
      soc: s.soc, packV: v, packA: (kw * 1000) / v,
      isolationKohm: ISOLATION + Math.sin(s.t / 40) * 60, //   assumed: a dry car reads megohms; the alarm threshold is 500 ohm per volt (about 200 kilohm)
      cellsV: Array.from({ length: SERIES }, (_, i) => v / SERIES + spread(i)), cellsPerModule: PER_MODULE,
      capacityKwh: CAPACITY, energyKwh: (s.soc * CAPACITY) / 100,
      charger: {
        status: this.plug, pin: s.pinError && this.plug !== 'unplugged' ? 'error' : this.plug === 'unplugged' ? 'unlocked' : 'locked', source: this.plug === 'unplugged' ? null : s.source,
        kw: this.wallKw(), minutesToFull: this.minutesToFull(), addedKwh: s.added
      },
      climate: { heater: w.heater, ac: w.ac, targetC: w.target, acPowerPct: w.acPower },
      service: { due: 'March 2027', kmLeft: 4200, last: 'March 2026, at the atelier in Treviso' },
      consumption: CONSUMPTION, historyKw: s.historyKw, historyA: s.historyA, updatedAt: Date.now(), online: true
    };
  }
  subscribe(listener: (s: VehicleState) => void) {
    this.listeners.add(listener);
    if (!this.timer) this.timer = setInterval(() => { this.step(0.5); this.emit(); }, 500);
    return () => { this.listeners.delete(listener); if (!this.listeners.size && this.timer) { clearInterval(this.timer); this.timer = null; } };
  }
  private emit() { const st = this.getState(); this.listeners.forEach(l => l(st)); }

  // ---------- demonstration controls (not part of the contract: on the real car these happen in the car) ----------
  demoSetCar(id: CarId) { this.s.car = id; this.emit(); }
  get demoUse() { return this.s.use; }
  demoSetUse(use: Use) {
    const s = this.s;
    if (use === 'charging' && s.soc > 95) s.soc = 62;
    if (use === 'charging' && s.use !== 'charging') s.added = 0;
    s.use = use; if (use === 'driving') s.gear = 'D'; this.refill(); this.emit();
  }
  demoSetSource(src: ChargeSource) { this.s.source = src; this.refill(); this.emit(); }
  demoSetMode(mode: DriveMode) { this.s.mode = mode; this.emit(); }
  demoSetPinError(on: boolean) { this.s.pinError = on; this.emit(); }
  get demoPinError() { return this.s.pinError; }
  demoSetWeather(w: Weather) { const s = this.s; s.weather = w; s.ac = s.target = s.fan = null; this.emit(); }
  get demoWeather() { return this.s.weather; }

  // ---------- the car's controls, touched in the app ----------
  /* In this demonstration they act on the simulated car, as the real control would on the real one. The gateway
     sends no command today: when Revive adds them, these are the calls to forward (app/METODO.md, A32). */
  /** The start button: switches the car on (standing, in N) or off. With a cable in, the car stays off. */
  pressStart() {
    const s = this.s;
    if (s.use === 'charging' || s.use === 'plugged') return false;
    s.use = s.use === 'driving' ? 'parked' : 'driving'; s.gear = 'N'; this.refill(); this.emit(); return true;
  }
  /** The gear selector, one step: N, D, R and round again. Only with the car on. */
  turnGear() {
    const s = this.s; if (s.use !== 'driving') return false;
    s.gear = s.gear === 'N' ? 'D' : s.gear === 'D' ? 'R' : 'N'; this.refill(); this.emit(); return true;
  }
  /** The drive mode selector, one step: Dynamic, Normal, Advanced Efficiency and round again. */
  turnMode() { const s = this.s; s.mode = s.mode === 'dynamic' ? 'normal' : s.mode === 'normal' ? 'efficiency' : 'dynamic'; this.emit(); return true; }
  /** The temperature knob, half a degree warmer or cooler. */
  turnTemperature(by: number) { const c = this.climate(); this.s.target = clamp(c.target + by, TARGET_MIN, TARGET_MAX); this.emit(); return true; }
  /** The A/C lever. */
  flipAc() { this.s.ac = !this.climate().ac; this.emit(); return true; }
  /** The fan knob, one mark: a third, two thirds, full and round again. With the A/C off it switches it on. */
  turnFan() {
    const c = this.climate();
    if (!c.ac) { this.s.ac = true; this.s.fan = 33; } else this.s.fan = c.acPower >= 100 ? 33 : c.acPower >= 66 ? 100 : 66;
    this.emit(); return true;
  }
}
