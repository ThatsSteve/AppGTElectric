import { useVehicle } from '../vehicle/VehicleProvider';
import { skinOf } from './skin';

/** The skin of the car on show: its photographs and the metal of its controls (skin.ts). */
export const useSkin = () => skinOf(useVehicle().state.car.id);
