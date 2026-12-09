/* Development: what is needed while the app is being built, kept apart from the owner's app and marked as such
   (owner, 9 December 2026). It chooses which of the two graphics the app wears (Modern or Dashboard, round 17: the
   owner compares them here; the one not chosen is to be removed, see src/ui/dash.tsx), the car on show, and it
   drives the simulated car. It closes My car, folded, and leaves the app when the app is linked to the real cars. */
import { useState } from 'react';
import { View } from 'react-native';
import { Disclosure } from './controls';
import { thud } from './haptics';
import { Segmented, T } from './kit';
import { usePrefs } from './prefs';
import { radius, space } from './theme';
import { CARS, CarId, Use } from '../vehicle/simulated';
import { ACCESS, useVehicle } from '../vehicle/VehicleProvider';

export function Development() {
  const { c, prefs, set } = usePrefs();
  const { state: s, client } = useVehicle();
  const [speed, setSpeed] = useState(client.speed);
  const [use, setUse] = useState<Use>(client.demoUse);
  const cars = (ACCESS.kind === 'test' ? ACCESS.cars : [s.car.id]) as CarId[];
  const Item = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <View style={{ gap: space.s1 }}><T v="sub">{label}</T>{children}</View>
  );
  return (
    <View style={{ marginTop: space.s9, borderRadius: radius.group, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.fg3, padding: space.s2 }}>
      <Disclosure title="Development">
        <View style={{ padding: space.s2, gap: space.s4 }}>
          <T v="sub">For the development phase: it chooses the interface and the car on show, and drives the simulated car. It leaves the app when the app is linked to the cars.</T>
          <Item label="Interface"><Segmented label="Interface" value={prefs.look} onChange={v => { thud(); set({ look: v }); }} options={[['modern', 'Modern'], ['dashboard', 'Dashboard']] as const} /></Item>
          <Item label="Car"><Segmented label="Car" value={s.car.id as CarId} onChange={v => { thud(); client.demoSetCar(v); }} options={cars.map(id => [id, CARS[id].name] as const)} /></Item>
          <Item label="State of the car"><Segmented label="State of the car" value={use} onChange={v => { client.demoSetUse(v); setUse(v); }} options={[['driving', 'Driving'], ['charging', 'Charging'], ['plugged', 'Plugged'], ['parked', 'Parked']] as const} /></Item>
          <Item label="Gear"><Segmented label="Gear" value={s.gear} onChange={v => client.demoSetGear(v)} options={[['D', 'Drive'], ['N', 'Neutral'], ['R', 'Reverse']] as const} /></Item>
          <Item label="Drive mode"><Segmented label="Drive mode" value={s.drive.mode} onChange={v => client.demoSetMode(v)} options={[['dynamic', 'Dynamic'], ['normal', 'Normal'], ['efficiency', 'Efficiency']] as const} /></Item>
          <Item label="Charger"><Segmented label="Charger" value={s.charger.source ?? 'ac'} onChange={v => client.demoSetSource(v)} options={[['ac', 'Home, AC'], ['dc', 'Fast, DC']] as const} /></Item>
          <Item label="Charger lock"><Segmented label="Charger lock" value={client.demoPinError ? 'error' : 'car'} onChange={v => client.demoSetPinError(v === 'error')} options={[['car', 'As the car reports'], ['error', 'Error']] as const} /></Item>
          <Item label="Time while standing"><Segmented label="Time while standing" value={speed} onChange={v => { client.speed = v; setSpeed(v); }} options={[[1, 'Real'], [60, '60 times'], [600, '600 times']] as const} /></Item>
        </View>
      </Disclosure>
    </View>
  );
}
