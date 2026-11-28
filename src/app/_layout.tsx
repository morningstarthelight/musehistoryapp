import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { AppStateProvider, useAppState } from '@/lib/app-state';

SplashScreen.preventAutoHideAsync();

function Screens() {
  const { loading, ready } = useAppState();

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;

  return (
    <Stack>
      <Stack.Protected guard={ready}>
        <Stack.Screen name="index" options={{ headerShown: false, title: 'MuseHistory' }} />
        <Stack.Screen name="exhibit/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={!ready}>
        <Stack.Screen name="permissions" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AppStateProvider>
        <Screens />
      </AppStateProvider>
    </ThemeProvider>
  );
}
