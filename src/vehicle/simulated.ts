/* A model of the Totem GT Electric that implements VehicleClient, so the app behaves like the real car
   before the gateway is connected. Documented values: brand/06-product-lineup-and-heritage.md
   (81 kWh, 12 modules, AC Type 2 up to 6.6 kW, DC CCS up to 90 kW, up to 400 V).
   Values marked "assumed" are listed with their reasons in app/METODO.md and must be replaced by real signals. */
import { AC_STEPS, ChargeSource, ClimateAction, PlugState, Refused, TARGET_MAX, TARGET_MIN, TyrePos, VehicleClient, VehicleState } from './types';

export const CARS = {
  amelie: { id: 'amelie', name: 'Amelie', chassis: 'No. 016', paint: 'Lagoon Teal' },
  zeal01: { id: 'zeal01', name: 'Zeal01', chassis: 'No. 018', paint: 'Azzurro Pervinca' } // chassis number to confirm
} as const;
export type CarId = keyof typeof CARS;

const CAPACITY = 81;
const SERIES = 96, PER_MODULE = 8; //                     assumed: 96 cells in Revive's screens, 8 per module
const OCV = [3.0, 3.42, 3.55, 3.62, 3.68, 3.75, 3.83, 3.93, 4.02, 4.1, 4.18]; // assumed: NMC curve, 382 V at 75%
const R_PACK = 0.05; //                                   ohm, assumed
const AC_EFF = 0.92; //                                   on-board charger, assumed
const DC_MAX = 90;
const CONSUMPTION = { calm: 145, everyday: 165, spirited: 210 }; // Wh/km, assumed; 81 kWh over 400 to 500 km gives 162 to 202

/* Climate, all assumed except the 3 kW heater (Revive's app): cabin heat capacity and losses of a small coupé,
   an electric compressor of 3.5 kW cooling at a COP of 2.5, fan, fresh-air exchange, a heated rear screen. */
const CABIN = { c: 140000, ua: 75 }; //                   J/K, W/K
const HEATER_MAX = 3000, COOL_MAX = 3500, COP = 2.5, DRY_W = 250, FAN_W = 120, VENT_UA = 60, REAR_W = 180, REAR_MIN = 15;
const GAIN = 900; //                                       W per kelvin of error: how hard the system works far from the target
export const WEATHER = { cold: { out: 3, sun: 0 }, cool: { out: 9, sun: 60 }, hot: { out: 33, sun: 450 } } as const;
export type Weather = keyof typeof WEATHER;

/* Tyres: assumed recommended pressures, to be replaced by the figures on the door pillar. */
const TYRE_FRONT = 2.3, TYRE_REAR = 2.5;
const RELOCK_S = 45; //                                    unlocked and no door opened: the car locks itself again
const HISTORY = 60;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ocv = (soc: number) => { const x = clamp(soc, 0, 99.999) / 10, i = Math.floor(x); return lerp(OCV[i], OCV[i + 1], x - i); };
const dcCurve = (soc: number) => (soc < 50 ? DC_MAX : soc < 80 ? lerp(DC_MAX, 38, (soc - 50) / 30) : lerp(38, 8, (soc - 80) / 20));
const spread = (i: number) => { const x = Math.sin((i + 1) * 12.9898) * 43758.5453; return (x - Math.floor(x) - 0.5) * 0.018; }; // fixed cell-to-cell spread
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

type Inner = {
  car: CarId; soc: number; limit: number; plug: PlugState; source: ChargeSource; ac: number; added: number;
  clim: boolean; target: number; acOn: boolean; rear: number; cabin: number; weather: Weather;
  departure: VehicleState['departure']; history: number[];
  locked: boolean; doors: { left: boolean; right: boolean }; bonnet: boolean; boot: boolean;
  sensors: boolean; tyreLow: boolean; share: boolean; parkedAt: number;
};

type Flow = { action: ClimateAction; heat: number; cool: number; vent: number; heaterW: number; compressorW: number; powerW: number };

export class SimulatedVehicle implements VehicleClient {
  private s: Inner = {
    car: 'amelie', soc: 75, limit: 80, plug: 'charging', source: 'ac', ac: 6.6, added: 12.3,
    clim: false, target: 21, acOn: true, rear: 0, cabin: 12, weather: 'cool',
    departure: { enabled: true, time: '08:00', offPeak: false }, history: [],
    locked: true, doors: { left: false, right: false }, bonnet: false, boot: false,
    sensors: true, tyreLow: false, share: true, parkedAt: Date.now() - 3 * 3600e3
  };
  private listeners = new Set<(s: VehicleState) => void>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private relock: ReturnType<typeof setTimeout> | null = null;
  /** How many simulated seconds pass for each real second (demonstration only). */
  speed = 60;

  constructor() {
    this.s.history = Array.from({ length: HISTORY }, () => this.batteryKw());
  }

  // ---------- physics ----------
  private get out() { return WEATHER[this.s.weather].out; }
  private get sun() { return WEATHER[this.s.weather].sun; }
  private wallKw(soc = this.s.soc) {
    if (this.s.plug !== 'charging') return 0;
    if (this.s.source === 'dc') return Math.min(DC_MAX, dcCurve(soc));
    return this.s.ac * (soc > 96 ? Math.max(0.2, (100 - soc) / 4) : 1);
  }
  private chargeKw(soc = this.s.soc) { return this.wallKw(soc) * (this.s.source === 'dc' ? 1 : AC_EFF); }

  /** The climate logic of the car: heat when the cabin is below the set temperature, cool with the compressor
     when above it and the A/C switch allows, otherwise bring in outside air; near the target, hold it. */
  private flow(cabin = this.s.cabin): Flow {
    const s = this.s, rearW = s.rear > 0 ? REAR_W : 0;
    if (!s.clim) return { action: 'off', heat: 0, cool: 0, vent: 0, heaterW: 0, compressorW: 0, powerW: rearW };
    const e = s.target - cabin;
    const load = CABIN.ua * (s.target - this.out) - this.sun; //   steady heat needed to hold the target (negative: cooling)
    let action: ClimateAction, heat = 0, cool = 0, vent = 0;
    if (e > 0.3) { action = 'heating'; heat = clamp(GAIN * e + Math.max(0, load), 0, HEATER_MAX); }
    else if (e < -0.3) {
      if (s.acOn) { action = 'cooling'; cool = clamp(GAIN * -e + Math.max(0, -load), 0, COOL_MAX); }
      else { action = 'venting'; vent = Math.max(0, VENT_UA * (cabin - this.out)); }
    } else {
      action = 'holding';
      if (load > 0) heat = Math.min(HEATER_MAX, load);
      else if (s.acOn) cool = Math.min(COOL_MAX, -load);
      else vent = Math.max(0, VENT_UA * (cabin - this.out));
    }
    // with A/C on while heating, the compressor dries the air so the glass stays clear
    const compressorW = cool / COP + (s.acOn && heat > 0 ? DRY_W : 0);
    return { action, heat, cool, vent, heaterW: heat, compressorW, powerW: heat + compressorW + FAN_W + rearW };
  }
  private cabinRate(cabin: number) {
    const f = this.flow(cabin);
    return (f.heat - f.cool - f.vent - CABIN.ua * (cabin - this.out) + this.sun) / CABIN.c; // K per second
  }
  /** While charging the climate runs from the wall; otherwise from the battery. */
  private batteryKw() { return this.chargeKw() - (this.s.plug === 'charging' ? 0 : this.flow().powerW / 1000); }
  private packV() { const v = SERIES * ocv(this.s.soc); return v + ((this.batteryKw() * 1000) / v) * R_PACK; }
  private minutesToLimit() {
    if (this.s.plug !== 'charging') return null;
    let soc = this.s.soc, t = 0;
    while (soc < this.s.limit && t < 3000) { soc += (this.chargeKw(soc) / 60 / CAPACITY) * 100; t++; }
    return t;
  }
  private minutesToTarget() {
    const f = this.flow();
    if (f.action === 'off' || f.action === 'holding') return null;
    let c = this.s.cabin, t = 0;
    while (Math.abs(c - this.s.target) > 0.3 && t < 240) { c += this.cabinRate(c) * 60; t++; }
    return t >= 240 ? null : t; //   null: the target cannot be reached this way (fresh air warmer than the target)
  }

  private step(dt: number) {
    const s = this.s;
    if (s.plug === 'charging') {
      const kwh = (this.chargeKw() * dt) / 3600;
      s.soc = Math.min(s.limit, s.soc + (kwh / CAPACITY) * 100); s.added += kwh;
      if (s.soc >= s.limit) s.plug = 'plugged';
    } else {
      s.soc = Math.max(0, s.soc - ((this.flow().powerW / 1000) * dt) / 3600 / CAPACITY * 100);
    }
    // integrate the cabin in steps of at most 30 s so fast time stays stable
    for (let left = dt; left > 0; left -= 30) s.cabin += this.cabinRate(s.cabin) * Math.min(30, left);
    s.cabin = clamp(s.cabin, -10, 60);
    if (s.rear > 0) s.rear = Math.max(0, s.rear - dt / 60);
    s.history = [...s.history.slice(1), this.batteryKw()];
  }

  private tyres(): VehicleState['tyres'] {
    if (!this.s.sensors) return null;
    const t = this.out + (this.s.plug === 'unplugged' ? 3 : 1);
    const p = (bar: number, k: number) => ({ bar: Math.round((bar + spread(k) * 2) * 100) / 100, tempC: Math.round(t + spread(k + 7) * 80) });
    return {
      fl: p(TYRE_FRONT, 1), fr: p(TYRE_FRONT + 0.02, 2), rl: p(TYRE_REAR, 3), rr: p(this.s.tyreLow ? 1.92 : TYRE_REAR - 0.04, 4),
      frontBar: TYRE_FRONT, rearBar: TYRE_REAR
    };
  }

  // ---------- VehicleClient ----------
  getState(): VehicleState {
    const s = this.s, v = this.packV(), kw = this.batteryKw(), f = this.flow();
    return {
      car: CARS[s.car], soc: s.soc, limit: s.limit, plug: s.plug, source: s.plug === 'unplugged' ? null : s.source,
      wallKw: this.wallKw(), batteryKw: kw, packV: v, packA: (kw * 1000) / v,
      cellsV: Array.from({ length: SERIES }, (_, i) => v / SERIES + spread(i)), cellsPerModule: PER_MODULE,
      packTempC: 21 + Math.abs(kw) * 0.09, energyKwh: (s.soc * CAPACITY) / 100, capacityKwh: CAPACITY,
      minutesToLimit: this.minutesToLimit(), addedKwh: s.added, acLimitKw: s.ac,
      cabinC: s.cabin, outsideC: this.out,
      climate: {
        on: s.clim, targetC: s.target, ac: s.acOn, rear: s.rear > 0, rearMinutesLeft: s.rear > 0 ? Math.ceil(s.rear) : null,
        action: f.action, heaterW: f.heaterW, compressorW: f.compressorW, powerW: f.powerW, minutesToTarget: this.minutesToTarget()
      },
      body: { locked: s.locked, alarm: s.locked, doors: { ...s.doors }, bonnet: s.bonnet, boot: s.boot, chargeFlap: s.plug !== 'unplugged' },
      tyres: this.tyres(),
      location: s.share ? { place: 'Home, Treviso', lat: 45.6669, lng: 12.243, since: s.parkedAt } : null,
      shareLocation: s.share,
      service: { due: 'March 2027', kmLeft: 4200, last: 'March 2026, at the atelier in Treviso' },
      v12: s.plug === 'charging' || s.clim ? 13.9 : 12.7,
      departure: s.departure, consumption: CONSUMPTION, history: s.history, updatedAt: Date.now(), online: true
    };
  }
  subscribe(listener: (s: VehicleState) => void) {
    this.listeners.add(listener);
    if (!this.timer) this.timer = setInterval(() => { this.step(0.5 * this.speed); this.emit(); }, 500);
    return () => { this.listeners.delete(listener); if (!this.listeners.size && this.timer) { clearInterval(this.timer); this.timer = null; } };
  }
  private emit() { const st = this.getState(); this.listeners.forEach(l => l(st)); }
  private async done() { this.emit(); }

  async startCharging() { if (this.s.plug !== 'unplugged' && this.s.soc < this.s.limit) this.s.plug = 'charging'; return this.done(); }
  async stopCharging() { if (this.s.plug === 'charging') this.s.plug = 'plugged'; return this.done(); }
  async setChargeLimit(p: number) {
    this.s.limit = clamp(Math.round(p / 5) * 5, 50, 100);
    if (this.s.plug === 'plugged' && this.s.soc < this.s.limit - 0.01) this.s.plug = 'charging';
    return this.done();
  }
  async setAcLimit(kw: number) { this.s.ac = AC_STEPS.reduce((a, b) => (Math.abs(b - kw) < Math.abs(a - kw) ? b : a)); return this.done(); }
  async setClimate(on: boolean) { this.s.clim = on; return this.done(); }
  async setTargetTemp(c: number) { this.s.target = clamp(Math.round(c * 2) / 2, TARGET_MIN, TARGET_MAX); return this.done(); }
  async setAc(on: boolean) { this.s.acOn = on; return this.done(); }
  async setRearDemister(on: boolean) { this.s.rear = on ? REAR_MIN : 0; return this.done(); }
  async setDeparture(d: Partial<VehicleState['departure']>) { this.s.departure = { ...this.s.departure, ...d }; return this.done(); }
  async setLocationSharing(on: boolean) { this.s.share = on; return this.done(); }

  /* Locks answer after the time the car takes to wake and confirm (assumed 1.2 to 1.6 s over the mobile network). */
  async lock() {
    await wait(1500);
    const s = this.s, open = s.doors.left ? 'The left door is open' : s.doors.right ? 'The right door is open' : s.bonnet ? 'The bonnet is open' : s.boot ? 'The boot is open' : null;
    if (open) throw new Refused(`${open}. Close it, then lock the car.`);
    s.locked = true; if (this.relock) clearTimeout(this.relock);
    return this.done();
  }
  async unlock() {
    await wait(1300);
    this.s.locked = false;
    if (this.relock) clearTimeout(this.relock);
    this.relock = setTimeout(() => { const s = this.s; if (!s.locked && !s.doors.left && !s.doors.right && !s.boot && !s.bonnet) { s.locked = true; this.emit(); } }, RELOCK_S * 1000);
    return this.done();
  }
  async flashLights() { await wait(900); return this.done(); }

  // ---------- demonstration controls (not part of the contract) ----------
  demoSetCar(id: CarId) { this.s.car = id; this.emit(); }
  demoSetPlug(plug: PlugState) {
    this.s.plug = plug;
    if (plug === 'charging' && this.s.soc >= this.s.limit) this.s.soc = this.s.limit - 6;
    this.s.history = this.s.history.map(() => this.batteryKw()); this.emit();
  }
  demoSetSource(src: ChargeSource) { this.s.source = src; this.s.history = this.s.history.map(() => this.batteryKw()); this.emit(); }
  demoSetWeather(w: Weather) {
    this.s.weather = w;
    this.s.cabin = this.out + this.sun / CABIN.ua; //   a car parked for hours sits at the temperature the sun and the air give it
    this.emit();
  }
  get demoWeather() { return this.s.weather; }
  demoSetOpen(part: 'right' | 'boot', open: boolean) {
    if (part === 'right') this.s.doors.right = open; else this.s.boot = open;
    if (open) this.s.locked = false;
    this.emit();
  }
  demoSetTyreLow(low: boolean) { this.s.tyreLow = low; this.emit(); }
  demoSetSensors(on: boolean) { this.s.sensors = on; this.emit(); }
}

export const TYRE_ORDER: TyrePos[] = ['fl', 'fr', 'rl', 'rr'];
