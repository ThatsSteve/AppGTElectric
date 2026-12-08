import { ComponentType, createContext, ReactNode, useCallback, useContext, useRef, useSyncExternalStore } from 'react';
import { useIsFocused } from 'expo-router';
import { CarId, CARS, SimulatedVehicle } from './simulated';
import { VehicleState } from './types';

/* One client for the whole app. Replace SimulatedVehicle with the gateway client here. */
const client = new SimulatedVehicle();

/* Access. An owner's account is linked to the chassis number of their car, and the app opens that car only:
   no list of cars, no way to reach another owner's car. This build is Totem's test access, which shows every car. */
export const ACCESS: { kind: 'owner' | 'test'; cars: CarId[] } = { kind: 'test', cars: Object.keys(CARS) as CarId[] };

/* The readings live in one store outside React. A component reads them with useVehicle and re-renders when a new
   reading arrives, but only while its screen is in view: a screen behind another (an unchosen tab, the screen under
   Settings) keeps its last picture and does no work, so the one in view has the phone to itself. This is what keeps
   the animations fluid with readings arriving twice a second. */
let current = client.getState();
const listeners = new Set<() => void>();
let started = false;
function subscribe(cb: () => void) {
  listeners.add(cb);
  if (!started) { started = true; client.subscribe(s => { current = s; listeners.forEach(l => l()); }); }
  return () => { listeners.delete(cb); };
}

/** Whether the screen around a component is in view. Outside a screen (tab bar, Settings) it is always true. */
const InView = createContext(true);

export function VehicleProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function useVehicle(): { state: VehicleState; client: SimulatedVehicle } {
  const inView = useContext(InView);
  const shown = useRef(current);
  const get = useCallback(() => { if (inView) shown.current = current; return shown.current; }, [inView]);
  const state = useSyncExternalStore(subscribe, get, get);
  return { state, client };
}

/** Wrap a screen so it reads the car only while it is in view. */
export function liveWhileInView<P extends object>(Screen: ComponentType<P>) {
  return function InViewScreen(props: P) {
    const focused = useIsFocused();
    return <InView.Provider value={focused}><Screen {...props} /></InView.Provider>;
  };
}
