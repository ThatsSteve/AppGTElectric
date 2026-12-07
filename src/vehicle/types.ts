/* The contract between the app and the car.
   The screens read only VehicleState and call only VehicleClient. To connect the real car, write a
   gateway client that implements VehicleClient; nothing else in the app changes.
   A signal the car does not expose is null: the app then leaves it out, it never shows an invented value. */

export type PlugState = 'unplugged' | 'plugged' | 'charging';
export type ChargeSource = 'ac' | 'dc';

/** What the climate system is doing now, decided by the car from the set temperature, the cabin and the A/C switch. */
export type ClimateAction = 'off' | 'heating' | 'cooling' | 'venting' | 'holding';

export type Tyre = { bar: number; tempC: number };
export type TyrePos = 'fl' | 'fr' | 'rl' | 'rr';

export interface VehicleState {
  /** Identity of the car, chosen by chassis number. An owner's account is linked to one car only. */
  car: { id: string; name: string; chassis: string; paint: string };
  /** State of charge, 0 to 100. */
  soc: number;
  /** Charge limit set by the owner, 50 to 100 in steps of 5. */
  limit: number;
  plug: PlugState;
  source: ChargeSource | null;
  /** Power taken from the charger, kW (positive). */
  wallKw: number;
  /** Power into the battery, kW: positive while charging, negative while the battery supplies the car. */
  batteryKw: number;
  /** Pack voltage, V. */
  packV: number;
  /** Pack current, A: positive into the battery. */
  packA: number;
  /** Voltage of every cell in series, V, in pack order (module A cells first). */
  cellsV: number[];
  /** Cells per module, so cell i belongs to module floor(i / cellsPerModule). */
  cellsPerModule: number;
  packTempC: number;
  /** Energy stored and nominal capacity, kWh. */
  energyKwh: number;
  capacityKwh: number;
  /** Minutes until the charge limit at the present rate; null when not charging. */
  minutesToLimit: number | null;
  /** Energy added in this charging session, kWh. */
  addedKwh: number;
  /** Highest power the owner allows on alternating current, kW. */
  acLimitKw: number;
  cabinC: number;
  outsideC: number;
  /** The climate system, as on the dashboard: the temperature knob, the A/C switch (AIR) and the rear screen switch (REAR). */
  climate: {
    /** Running from the app (pre-conditioning) or from the dashboard. */
    on: boolean;
    targetC: number;
    /** A/C switch: lets the compressor cool and dry the air. */
    ac: boolean;
    /** Rear screen demister; it switches itself off after a while. */
    rear: boolean;
    rearMinutesLeft: number | null;
    action: ClimateAction;
    /** Electric power of the heater and of the compressor, W, and of the whole system with the fan. */
    heaterW: number;
    compressorW: number;
    powerW: number;
    minutesToTarget: number | null;
  };
  /** Doors, lids and locks. */
  body: {
    locked: boolean;
    /** Alarm armed: it follows the central locking. */
    alarm: boolean;
    doors: { left: boolean; right: boolean }; //  true = open
    bonnet: boolean;
    boot: boolean;
    chargeFlap: boolean;
  };
  /** Tyre pressures from the wheel sensors, or null if the car has none. */
  tyres: (Record<TyrePos, Tyre> & { frontBar: number; rearBar: number }) | null;
  /** Where the car is parked, or null while the owner has turned position sharing off. */
  location: { place: string; lat: number; lng: number; since: number } | null;
  shareLocation: boolean;
  /** Next service with the atelier, or null if not known. */
  service: { due: string; kmLeft: number; last: string } | null;
  /** 12 volt battery, V. */
  v12: number;
  departure: { enabled: boolean; time: string; offPeak: boolean };
  /** Average consumption per driving style, Wh/km, used for range estimates. */
  consumption: { calm: number; everyday: number; spirited: number };
  /** Power history into the battery, kW, one value per sample, oldest first. */
  history: number[];
  /** Time of the reading, ms since epoch. When the car is asleep this is the last reading. */
  updatedAt: number;
  online: boolean;
}

/** A command the car refused, with the reason in words (for example a door left open). */
export class Refused extends Error {}

export interface VehicleCommands {
  startCharging(): Promise<void>;
  stopCharging(): Promise<void>;
  setChargeLimit(percent: number): Promise<void>;
  setAcLimit(kw: number): Promise<void>;
  setClimate(on: boolean): Promise<void>;
  setTargetTemp(celsius: number): Promise<void>;
  setAc(on: boolean): Promise<void>;
  setRearDemister(on: boolean): Promise<void>;
  setDeparture(departure: Partial<VehicleState['departure']>): Promise<void>;
  /** Resolve once the car confirms; reject with Refused when the car will not do it. */
  lock(): Promise<void>;
  unlock(): Promise<void>;
  flashLights(): Promise<void>;
  setLocationSharing(on: boolean): Promise<void>;
}

export interface VehicleClient extends VehicleCommands {
  getState(): VehicleState;
  subscribe(listener: (state: VehicleState) => void): () => void;
}

/** Steps of charging power on alternating current offered to the owner, kW. */
export const AC_STEPS = [1.4, 2.3, 3.7, 4.6, 5.5, 6.6] as const;
export const TARGET_MIN = 16;
export const TARGET_MAX = 28;
