import { useFonts } from 'expo-font';
import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AskProvider } from '../ui/parts';
import { PrefsProvider, usePrefs } from '../ui/prefs';
import { VehicleProvider } from '../vehicle/VehicleProvider';

function Shell() {
  const { c, scheme } = usePrefs();
  useEffect(() => { SystemUI.setBackgroundColorAsync(c.bg).catch(() => {}); }, [c.bg]);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <AskProvider>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="settings" options={{ presentation: 'modal', animation: 'fade_from_bottom', animationDuration: 220, contentStyle: { backgroundColor: c.bg } }} />
          <Stack.Screen name="readings" options={{ presentation: 'modal', animation: 'fade_from_bottom', animationDuration: 220, contentStyle: { backgroundColor: c.bg } }} />
          <Stack.Screen name="modes" options={{ presentation: 'modal', animation: 'fade_from_bottom', animationDuration: 220, contentStyle: { backgroundColor: c.bg } }} />
          <Stack.Screen name="build" options={{ presentation: 'modal', animation: 'fade_from_bottom', animationDuration: 220, contentStyle: { backgroundColor: c.bg } }} />
        </Stack>
      </AskProvider>
    </View>
  );
}

export default function Root() {
  const [loaded] = useFonts({
    'Fraunces-Text': require('../../assets/fonts/Fraunces-Text.ttf'),
    'Fraunces-Small': require('../../assets/fonts/Fraunces-Small.ttf'),
    'Fraunces-Display': require('../../assets/fonts/Fraunces-Display.ttf'),
    'Fraunces-Title': require('../../assets/fonts/Fraunces-Title.ttf'),
    'Fraunces-Figure': require('../../assets/fonts/Fraunces-Figure.ttf'),
    'Fraunces-Italic': require('../../assets/fonts/Fraunces-Italic.ttf'),
    'D-DIN': require('../../assets/fonts/D-DIN.ttf'),
    'D-DIN-Bold': require('../../assets/fonts/D-DIN-Bold.ttf')
  });
  if (!loaded) return <View style={{ flex: 1, backgroundColor: '#000' }} />;
  return (
    <SafeAreaProvider>
      <PrefsProvider>
        <VehicleProvider>
          <Shell />
        </VehicleProvider>
      </PrefsProvider>
    </SafeAreaProvider>
  );
}
