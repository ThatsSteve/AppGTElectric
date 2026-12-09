import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '../../ui/TabBar';
import { usePrefs } from '../../ui/prefs';

/* Four sections (owner, 9 December 2026). The app opens on Drive, the instruments to keep beside the wheel; then
   Battery (the battery and its charging: charger, readings, notices), Climate, and My car (the owner's greeting, the car, its photographs and care). */
export default function TabsLayout() {
  const { c } = usePrefs();
  return (
    <Tabs tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg } } as any}>
      <Tabs.Screen name="index" options={{ title: 'Drive' }} />
      <Tabs.Screen name="charging" options={{ title: 'Battery' }} />
      <Tabs.Screen name="climate" options={{ title: 'Climate' }} />
      <Tabs.Screen name="car" options={{ title: 'My car' }} />
    </Tabs>
  );
}
