import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { CarId, CARS, SimulatedVehicle } from './simulated';
import { VehicleState } from './types';

/* One client for the whole app. Replace SimulatedVehicle with the gateway client here. */
const client = new SimulatedVehicle();

/* Access. An owner's account is linked to the chassis number of their car, and the app opens that car only:
   no list of cars, no way to reach another owner's car. This build is Totem's test access, which shows every car. */
export const ACCESS: { kind: 'owner' | 'test'; cars: CarId[] } = { kind: 'test', cars: Object.keys(CARS) as CarId[] };

const Ctx = createContext<{ state: VehicleState; client: SimulatedVehicle } | null>(null);

export function VehicleProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(() => client.getState());
  useEffect(() => client.subscribe(setState), []);
  const value = useMemo(() => ({ state, client }), [state]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useVehicle() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useVehicle outside VehicleProvider');
  return v;
}
