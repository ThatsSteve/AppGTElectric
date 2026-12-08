import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '../../ui/TabBar';
import { usePrefs } from '../../ui/prefs';

/* Six sections, as the owner asked on 8 December 2026: Overview, Drive (instruments and live readings), Charging
   (charger, connector, pin, stations), Battery (charge, voltage, cells), Climate; then Your car (photographs, the
   making of, specification, care). */
export default function TabsLayout() {
  const { c } = usePrefs();
  return (
    <Tabs tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg } } as any}>
      <Tabs.Screen name="index" options={{ title: 'Overview' }} />
      <Tabs.Screen name="drive" options={{ title: 'Drive' }} />
      <Tabs.Screen name="charging" options={{ title: 'Charging' }} />
      <Tabs.Screen name="battery" options={{ title: 'Battery' }} />
      <Tabs.Screen name="climate" options={{ title: 'Climate' }} />
      <Tabs.Screen name="car" options={{ title: 'Your car' }} />
    </Tabs>
  );
}
