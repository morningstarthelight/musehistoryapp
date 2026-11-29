import { useCameraPermissions } from 'expo-camera';
import { File, Paths } from 'expo-file-system';
import * as Location from 'expo-location';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { strings, type Lang } from '@/lib/strings';

type Settings = { lang: Lang; consent: boolean | null };

const settingsFile = () => new File(Paths.document, 'settings.json');

function loadSettings(): Settings {
  const defaults: Settings = { lang: 'bg', consent: null };
  try {
    const file = settingsFile();
    return file.exists ? { ...defaults, ...JSON.parse(file.textSync()) } : defaults;
  } catch {
    return defaults;
  }
}

function useAppStateValue() {
  const [settings, setSettings] = useState(loadSettings);
  const [museumId, setMuseumId] = useState<string | null>(null);
  const [camera, requestCamera, refreshCamera] = useCameraPermissions();
  const [location, requestLocation, refreshLocation] = Location.useForegroundPermissions();

  // Permissions can change in the Settings app while we are in the background.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refreshCamera();
        refreshLocation();
      }
    });
    return () => subscription.remove();
  }, [refreshCamera, refreshLocation]);

  function update(patch: Partial<Settings>) {
    const next = { ...settings, ...patch };
    setSettings(next);
    try {
      const file = settingsFile();
      if (!file.exists) file.create();
      file.write(JSON.stringify(next)).catch(console.warn);
    } catch (error) {
      console.warn(error);
    }
  }

  const preciseLocation = !!location?.granted && location.ios?.accuracy === 'full';

  return {
    ...settings,
    t: strings[settings.lang],
    update,
    toggleLang: () => update({ lang: settings.lang === 'bg' ? 'en' : 'bg' }),
    museumId,
    setMuseumId,
    camera,
    requestCamera,
    location,
    requestLocation,
    preciseLocation,
    loading: !camera || !location,
    // Every access is mandatory; withdrawing one sends the visitor back to onboarding.
    ready: !!camera?.granted && preciseLocation && settings.consent === true,
  };
}

const Context = createContext<ReturnType<typeof useAppStateValue> | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  return <Context value={useAppStateValue()}>{children}</Context>;
}

export function useAppState() {
  const value = use(Context);
  if (!value) throw new Error('AppStateProvider is missing');
  return value;
}
