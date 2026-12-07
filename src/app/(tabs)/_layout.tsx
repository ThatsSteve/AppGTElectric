import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '../../ui/TabBar';
import { usePrefs } from '../../ui/prefs';

/* Five sections, the vital ones first: Overview, Charge, Climate, Battery; then Your car (photographs, the making of, care). */
export default function TabsLayout() {
  const { c } = usePrefs();
  return (
    <Tabs tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg } } as any}>
      <Tabs.Screen name="index" options={{ title: 'Overview' }} />
      <Tabs.Screen name="charge" options={{ title: 'Charge' }} />
      <Tabs.Screen name="climate" options={{ title: 'Climate' }} />
      <Tabs.Screen name="battery" options={{ title: 'Battery' }} />
      <Tabs.Screen name="car" options={{ title: 'Your car' }} />
    </Tabs>
  );
}
