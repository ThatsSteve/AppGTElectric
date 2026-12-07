import { fix, dist, range } from './format';
import { thud } from './haptics';
import { useAsk } from './parts';
import { usePrefs } from './prefs';
import { useVehicle } from '../vehicle/VehicleProvider';
import { skinOf } from './skin';

/** The skin of the car on show: its photographs and the metal of its controls (skin.ts). */
export const useSkin = () => skinOf(useVehicle().state.car.id);

export function useChargeAction() {
  const { state: s, client } = useVehicle();
  const { prefs } = usePrefs();
  const ask = useAsk();
  const label = s.plug === 'charging' ? 'Stop charging' : s.plug === 'plugged' ? (s.soc < s.limit - 0.05 ? 'Resume charging' : 'Charge to 100%') : 'Cable unplugged';
  const run = () => {
    thud();
    if (s.plug === 'charging') ask({ title: 'Stop charging?', text: `The battery is at ${fix(s.soc)}%, with ${dist(range(s), prefs)} of range. Charging can be resumed at any time while the cable is connected.`, ok: 'Stop charging', no: 'Keep charging', then: () => client.stopCharging() });
    else if (s.plug === 'plugged' && s.soc < s.limit - 0.05) client.startCharging();
    else if (s.plug === 'plugged') ask({ title: 'Charge to 100%?', text: `The battery is at the limit of ${s.limit}%. A full charge suits a long journey; for everyday driving the limit keeps the battery healthy.`, ok: 'Charge to 100%', no: 'Leave as it is', then: () => client.setChargeLimit(100) });
  };
  return { label, run, disabled: s.plug === 'unplugged' };
}

