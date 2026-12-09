/* A model of the Totem GT Electric that implements VehicleClient, so the app behaves like the real car
   before the gateway is connected. It gives only the signals of the contract (types.ts).
   Documented values: brand/06-product-lineup-and-heritage.md (81 kWh, 12 modules, 590 hp, AC Type 2 up to 6.6 kW,
   DC CCS up to 90 kW, up to 400 V). Values marked "assumed" are listed with their reasons in app/METODO.md and are
   replaced by the real signals once the gateway is connected. */
import { AC_COLD_C, AC_WARM_C, ChargeSource, DriveMode, Gear, Heat, Limits, POWER_MAX_A, POWER_MIN_A, PlugState, REGEN_MAX_A, VehicleClient, VehicleState } from './types';

/* The four GT Electric the app is for (owner, 9 December 2026). The owner's name is a placeholder until Totem's
   records are linked. Chassis numbers of Gaia (13) and Armonia (01) read from the owner's notes: to confirm. */
export const CARS = {
  gaia: { id: 'gaia', name: 'Gaia', chassis: 'No. 013', paint: 'Verde EVO', owner: 'Alessandro' },
  armonia: { id: 'armonia', name: 'Armonia', chassis: 'No. 001', paint: 'Triple-layer metallic blue', owner: 'Alessandro' },
  amelie: { id: 'amelie', name: 'Amelie', chassis: 'No. 016', paint: 'Lagoon Teal', owner: 'Alessandro' },
  zeal01: { id: 'zeal01', name: 'Zeal01', chassis: 'No. 018', paint: 'Azzurro Pervinca', owner: 'Alessandro' }
} as const;
export type CarId = keyof typeof CARS;

const CAPACITY = 81;
const SERIES = 96, PER_MODULE = 8; //                     assumed: 96 cells in Revive's screens, 8 per module
const OCV = [3.0, 3.42, 3.55, 3.62, 3.68, 3.75, 3.83, 3.93, 4.02, 4.1, 4.18]; // assumed: NMC curve, 382 V at 75%
const R_PACK = 0.05; //                                   ohm, assumed
const AC_KW = 6.6, AC_EFF = 0.92; //                      on-board charger: 6.6 kW documented, efficiency assumed
const DC_MAX = 90;
const CONSUMPTION = { calm: 145, everyday: 165, spirited: 210 }; // Wh/km, assumed; 81 kWh over 400 to 500 km gives 162 to 202

/* Driving: current limits in types.ts (up to 1200 A drawn, 200 A recovered); mass, air and tyres assumed for a light carbon coupé. */
const MASS = 1350, CDA = 0.6, CRR = 0.011, RHO = 1.2, G = 9.81, ETA = 0.9, REGEN_ETA = 0.8, AUX_W = 300;
/* Drive modes on the DNA selector: the current each allows, A. Dynamic starts at the full scale; Normal and
   Advanced Efficiency assumed. Dynamic and Normal are then set by the owner from the app. */
export const MODES: Record<DriveMode, Limits> = {
  dynamic: { powerA: 1200, regenA: 200 }, normal: { powerA: 800, regenA: 120 }, efficiency: { powerA: 500, regenA: 180 }
};
/* A country drive that repeats every 94 s, in real time: time (s), speed (km/h). */
const CYCLE: [number, number][] = [[0, 0], [3, 0], [11, 50], [28, 50], [40, 90], [62, 90], [72, 30], [82, 30], [90, 0], [94, 0]];
const CYCLE_S = 94;

/* Climate: heater up to 3 kW (Revive's app), taken as level 2, level 1 half of it (assumed); compressor of 3.5 kW
   of cooling at a COP of 2.5, so 1.4 kW of electricity at full A/C power (assumed). The car draws them only while on. */
const HEATER_W = [0, 1500, 3000], AC_W = 1400;
/* Temperatures (assumed): the pack and the motor warm with the current and settle back to the air around the car. */
const AMBIENT = 21;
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
  mode: DriveMode; limits: Record<DriveMode, Limits>; t: number; pinError: boolean;
  historyKw: number[]; historyA: number[];
  gear: Gear; heat: Heat; ac: boolean; acPower: number; batteryC: number; motorC: number;
};

export class SimulatedVehicle implements VehicleClient {
  private s: Inner = {
    car: 'amelie', soc: 75, use: 'driving', source: 'ac', added: 0,
    mode: 'normal', limits: { dynamic: { ...MODES.dynamic }, normal: { ...MODES.normal }, efficiency: { ...MODES.efficiency } }, t: 20, pinError: false,
    historyKw: [], historyA: [], gear: 'D', heat: 0, ac: true, acPower: 40, batteryC: 27, motorC: 48
  };
  private listeners = new Set<(s: VehicleState) => void>();
  private timer: ReturnType<typeof setInterval> | null = null;
  /** How many simulated seconds pass for each real second while the car stands (demonstration only). Driving is always in real time. */
  speed = 60;

  constructor() { this.refill(); }

  // ---------- physics ----------
  private get plug(): PlugState { return this.s.use === 'charging' ? 'charging' : this.s.use === 'plugged' ? 'plugged' : 'unplugged'; }
  private drive() { const m = this.s.limits[this.s.mode]; return { mode: this.s.mode, powerA: m.powerA, regenA: m.regenA, limits: this.s.limits }; }
  private climateW() {
    if (this.s.use !== 'driving') return 0; //   the climate runs while the car is on, with someone in it
    return HEATER_W[this.s.heat] + (this.s.ac ? (AC_W * this.s.acPower) / 100 : 0);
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
    const out = wheel >= 0 ? Math.min(wheel / ETA, d.powerA * V) : -Math.min(-wheel * REGEN_ETA, d.regenA * V);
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

  /** Pack and motor move towards the temperature their current would hold them at. */
  private warm(dt: number) {
    const s = this.s, kw = this.batteryKw(), amps = Math.abs((kw * 1000) / this.packV(kw));
    const toB = AMBIENT + 4 + 16 * Math.min(1, amps / 500), toM = s.use === 'driving' ? AMBIENT + 14 + 50 * Math.min(1, amps / 700) : AMBIENT;
    s.batteryC += (toB - s.batteryC) * Math.min(1, dt / 600); s.motorC += (toM - s.motorC) * Math.min(1, dt / 90);
  }
  private step(realS: number) {
    const s = this.s;
    this.warm(s.use === 'driving' ? realS : realS * this.speed);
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
    const s = this.s, kw = this.batteryKw(), v = this.packV(kw);
    const driving = s.use === 'driving';
    return {
      car: CARS[s.car],
      on: driving, gear: driving ? s.gear : 'N', speedKmh: driving && s.gear === 'D' ? cycleKmh(s.t) : 0, drive: this.drive(),
      hv: s.use !== 'parked', motorC: s.motorC, auxV: s.use === 'parked' ? 12.6 : 13.8, //   12 V: resting, or held by the converter while the high voltage is on (assumed)
      soc: s.soc, batteryC: s.batteryC, packV: v, packA: (kw * 1000) / v,
      isolationKohm: ISOLATION + Math.sin(s.t / 40) * 60, //   assumed: a dry car reads megohms; the alarm threshold is 500 ohm per volt (about 200 kilohm)
      cellsV: Array.from({ length: SERIES }, (_, i) => v / SERIES + spread(i)), cellsPerModule: PER_MODULE,
      capacityKwh: CAPACITY, energyKwh: (s.soc * CAPACITY) / 100,
      charger: {
        status: this.plug, pin: s.pinError && this.plug !== 'unplugged' ? 'error' : this.plug === 'unplugged' ? 'unlocked' : 'locked', source: this.plug === 'unplugged' ? null : s.source,
        single: s.use === 'charging' && s.source === 'ac', ccs: s.use === 'charging' && s.source === 'dc',
        kw: this.wallKw(), minutesToFull: this.minutesToFull(), addedKwh: s.added
      },
      climate: { heat: s.heat, ac: s.ac, acPowerPct: s.ac ? s.acPower : 0, airC: s.ac ? AC_WARM_C - ((AC_WARM_C - AC_COLD_C) * s.acPower) / 100 : null },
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
  demoSetGear(g: Gear) { if (this.s.use === 'driving') { this.s.gear = g; this.refill(); this.emit(); } }
  /** Test only (owner, 9 December 2026): touching a reading of the Battery screen in the demonstration shows its other
     states. On the real car these readings are read only; the app has no such command (see app/README.md, Test). */
  demoSetSoc(soc: number) { this.s.soc = clamp(soc, 0, 100); this.refill(); this.emit(); }
  demoSetBatteryC(c: number) { this.s.batteryC = c; this.emit(); }

  // ---------- the commands the app sends (VehicleClient) ----------
  setHeat(level: Heat) { this.s.heat = level; this.emit(); }
  setAc(on: boolean) { this.s.ac = on; if (on && this.s.acPower < 5) this.s.acPower = 40; this.emit(); }
  setAcPower(pct: number) { this.s.acPower = clamp(Math.round(pct), 0, 100); this.emit(); }
  setLimits(mode: 'dynamic' | 'normal', l: Partial<Limits>) {
    const m = this.s.limits[mode];
    if (l.powerA !== undefined) m.powerA = clamp(l.powerA, POWER_MIN_A, POWER_MAX_A);
    if (l.regenA !== undefined) m.regenA = clamp(l.regenA, 0, REGEN_MAX_A);
    this.s.limits = { ...this.s.limits, [mode]: { ...m } }; this.emit();
  }
}
