import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { AppStateProvider, useAppState } from '@/lib/app-state';

SplashScreen.preventAutoHideAsync();

function Screens() {
  const { loading, ready, token, t } = useAppState();

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;

  return (
    <Stack>
      <Stack.Protected guard={ready && !!token}>
        <Stack.Screen name="index" options={{ headerShown: false, title: 'MuseHistory' }} />
        {/* A fixed layout, not a scroll view, so it must start below the Liquid Glass header. */}
        <Stack.Screen name="scan" options={{ title: t.scan, headerTransparent: false }} />
        <Stack.Screen name="exhibit/[id]" />
        {/* The name is large in the page itself, where long names can wrap. */}
        <Stack.Screen name="museum/[id]" options={{ title: '' }} />
        <Stack.Screen name="artifact/[id]" options={{ title: '' }} />
        <Stack.Screen name="account" options={{ title: t.account }} />
      </Stack.Protected>
      <Stack.Protected guard={ready && !token}>
        <Stack.Screen name="login" options={{ title: t.login }} />
        <Stack.Screen name="register" options={{ title: t.register }} />
        <Stack.Screen name="forgot-password" options={{ title: t.forgotTitle }} />
      </Stack.Protected>
      <Stack.Protected guard={!ready}>
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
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
