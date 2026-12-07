import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '../../ui/TabBar';
import { usePrefs } from '../../ui/prefs';

/* Five sections, in the order Overview shows their blocks: Overview, Battery (with charging), Drive (live readings),
   Climate; then Your car (photographs, the making of, specification, care). */
export default function TabsLayout() {
  const { c } = usePrefs();
  return (
    <Tabs tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg } } as any}>
      <Tabs.Screen name="index" options={{ title: 'Overview' }} />
      <Tabs.Screen name="battery" options={{ title: 'Battery' }} />
      <Tabs.Screen name="drive" options={{ title: 'Drive' }} />
      <Tabs.Screen name="climate" options={{ title: 'Climate' }} />
      <Tabs.Screen name="car" options={{ title: 'Your car' }} />
    </Tabs>
  );
}
