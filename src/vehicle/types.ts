/* The contract between the app and the car. The app reads the car and commands two things only (owner, 9 December
   2026): the climate, and the power and regeneration of the three drive modes (Advanced Efficiency too since round
   15, with a lower ceiling of power: to confirm with Revive). Everything else is read only.
   The screens read only VehicleState. To connect the real car, write a gateway client that implements
   VehicleClient; nothing else in the app changes.
   Every field is a signal the car's gateway gives (list agreed with the owner on 7 December 2026, from Revive's
   screens and the owner's notes), or a value worked out from those signals, marked "derived". A signal that is
   not on the list stays out of the contract until Revive confirms it (app/METODO.md, "Segnali da chiedere"). */

/** Gear selector of the car: reverse, neutral, drive. The car has no P: standing still and switched off it is in N. */
export type Gear = 'R' | 'N' | 'D';
/** State of the pin that holds the charging connector in the socket. */
export type Pin = 'locked' | 'unlocked' | 'error';
/** Drive modes, chosen in the car. For each the owner sets power and regeneration from the app. */
export type DriveMode = 'dynamic' | 'normal' | 'efficiency';
export type PlugState = 'unplugged' | 'plugged' | 'charging';
export type ChargeSource = 'ac' | 'dc';

export interface VehicleState {
  /** Identity of the car, chosen by chassis number. An owner's account is linked to one car only. */
  car: { id: string; name: string; chassis: string; paint: string; /** The owner's name, from Totem's records. */ owner: string };

  /* ---------- driving ---------- */
  /** The car is switched on with its start button (high voltage on). */
  on: boolean;
  gear: Gear;
  speedKmh: number;
  drive: {
    mode: DriveMode;
    /** Current the mode in use lets the motor draw, A, and recover when slowing, A. */
    powerA: number;
    regenA: number;
    /** What each mode is set to, from the app. */
    limits: Record<DriveMode, Limits>;
  };
  /** The 400 V stop button of the car: on while the high voltage is on. Read only. */
  hv: boolean;
  /** Temperature of the motor, °C. */
  motorC: number;
  /** Voltage of the 12 V service battery, V. */
  auxV: number;

  /* ---------- battery ---------- */
  /** State of charge, 0 to 100. */
  soc: number;
  /** Temperature of the pack, °C. */
  batteryC: number;
  /** Pack voltage, V. */
  packV: number;
  /** Insulation resistance of the high-voltage system measured by the motor's controller, kilohm. */
  isolationKohm: number;
  /** Pack current, A: positive into the battery (charging, regeneration), negative while the battery drives the car. */
  packA: number;
  /** Voltage of every cell in series, V, in pack order (module A cells first). */
  cellsV: number[];
  /** Cells per module, so cell i belongs to module floor(i / cellsPerModule). */
  cellsPerModule: number;
  /** Nominal capacity, kWh, and energy stored (derived: soc × capacity). */
  capacityKwh: number;
  energyKwh: number;

  /* ---------- charger ---------- */
  charger: {
    status: PlugState;
    /** The pin that holds the connector: locked, unlocked or in error. */
    pin: Pin;
    /** The single phase on-board charger and the CCS fast charger: each is on while it charges. */
    single: boolean;
    ccs: boolean;
    /** Alternating current (Type 2) or direct current (CCS); null when unplugged. */
    source: ChargeSource | null;
    /** Charging power, kW. */
    kw: number;
    /** Minutes to a full battery at the present rate; null when not charging. */
    minutesToFull: number | null;
    /** Energy added in this session, kWh (derived: charging power over time). */
    addedKwh: number;
  };

  /* ---------- climate: set in the car or from the app ---------- */
  climate: {
    /** Heater: off, level 1 or level 2. */
    heat: Heat;
    ac: boolean;
    /** Power of the air conditioning, 0 to 100. */
    acPowerPct: number;
    /** Temperature of the air the A/C gives at that power, °C (derived: 25° at 0%, 16° at 100%); null with the A/C off. */
    airC: number | null;
  };

  /** Next service with the atelier, from Totem's own records (not from the car), or null if not known. */
  service: { due: string; kmLeft: number; last: string } | null;
  /** Average consumption per driving style, Wh/km, used for range estimates (derived). */
  consumption: { calm: number; everyday: number; spirited: number };
  /** Battery power, kW (derived: V × A, positive into the battery), one sample every half minute, oldest first. */
  historyKw: number[];
  /** Pack current, A, one sample every half second while driving, oldest first. */
  historyA: number[];
  /** Time of the reading, ms since epoch. When the car is asleep this is the last reading. */
  updatedAt: number;
  online: boolean;
}

export interface VehicleClient {
  getState(): VehicleState;
  subscribe(listener: (state: VehicleState) => void): () => void;
  /* ---------- the commands the app sends ---------- */
  setHeat(level: Heat): void;
  setAc(on: boolean): void;
  setAcPower(pct: number): void;
  /** Power (POWER_MIN_A to POWER_CAP_A of the mode) and regeneration (0 to REGEN_MAX_A) of a drive mode. */
  setLimits(mode: DriveMode, limits: Partial<Limits>): void;
}

export type Heat = 0 | 1 | 2;
export type Limits = { powerA: number; regenA: number };
export const MODE_NAME: Record<DriveMode, string> = { dynamic: 'Dynamic', normal: 'Normal', efficiency: 'Advanced Efficiency' };
/** Scale of the pack current (owner, 9 December 2026): power from 300 to 1200 A, regeneration from 0 to 200 A. */
export const POWER_MIN_A = 300;
export const POWER_MAX_A = 1200;
export const REGEN_MAX_A = 200;
/** The most each mode may be set to draw, A. Advanced Efficiency stops lower (owner, 9 December 2026, round 15:
   "a little lower"); 800 A is assumed, to confirm with Totem and Revive. */
export const POWER_CAP_A: Record<DriveMode, number> = { dynamic: POWER_MAX_A, normal: POWER_MAX_A, efficiency: 800 };
/** Air of the A/C (owner, 9 December 2026): 16° at full power; 25° at no power, from the owner's sketch. */
export const AC_WARM_C = 25;
export const AC_COLD_C = 16;
/** End of the speedometer's scale, km/h: assumed, to confirm with Totem. */
export const SPEED_MAX_KMH = 240;
