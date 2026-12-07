/* The contract between the app and the car. The app only reads: it sends no command to the car.
   The screens read only VehicleState. To connect the real car, write a gateway client that implements
   VehicleClient; nothing else in the app changes.
   Every field is a signal the car's gateway gives (list agreed with the owner on 7 December 2026, from Revive's
   screens and the owner's notes), or a value worked out from those signals, marked "derived". A signal that is
   not on the list stays out of the contract until Revive confirms it (app/METODO.md, "Segnali da chiedere"). */

/** Gear selector of the car. */
export type Gear = 'P' | 'R' | 'N' | 'D';
/** Drive modes. In Dynamic and Normal power and regeneration are fixed by the car; in Advanced Efficiency the
   driver sets both from the car. */
export type DriveMode = 'dynamic' | 'normal' | 'efficiency';
export type PlugState = 'unplugged' | 'plugged' | 'charging';
export type ChargeSource = 'ac' | 'dc';

export interface VehicleState {
  /** Identity of the car, chosen by chassis number. An owner's account is linked to one car only. */
  car: { id: string; name: string; chassis: string; paint: string };

  /* ---------- driving ---------- */
  gear: Gear;
  speedKmh: number;
  drive: {
    mode: DriveMode;
    /** Share of the motor's power the mode allows, 0 to 100. */
    powerPct: number;
    /** Strength of regeneration when the pedal is released, 0 to 100. */
    regenPct: number;
  };

  /* ---------- battery ---------- */
  /** State of charge, 0 to 100. */
  soc: number;
  /** Pack voltage, V. */
  packV: number;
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
    /** The car holds the connector in the socket. */
    locked: boolean;
    /** Alternating current (Type 2) or direct current (CCS); null when unplugged. */
    source: ChargeSource | null;
    /** Charging power, kW. */
    kw: number;
    /** Minutes to a full battery at the present rate; null when not charging. */
    minutesToFull: number | null;
    /** Energy added in this session, kWh (derived: charging power over time). */
    addedKwh: number;
  };

  /* ---------- climate: the switches of the dashboard ---------- */
  climate: {
    heater: boolean;
    ac: boolean;
    /** Temperature set on the knob, °C. */
    targetC: number;
    /** Power of the air conditioning, 0 to 100. */
    acPowerPct: number;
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
}

export const TARGET_MIN = 16;
export const TARGET_MAX = 28;
export const MODE_NAME: Record<DriveMode, string> = { dynamic: 'Dynamic', normal: 'Normal', efficiency: 'Advanced Efficiency' };
/** The motor's full power, kW (590 hp, brand/06-product-lineup-and-heritage.md), and the most regeneration recovers, kW (assumed, app/METODO.md). */
export const MOTOR_KW = 434;
export const REGEN_KW = 120;
