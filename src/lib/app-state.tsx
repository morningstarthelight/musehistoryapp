import { useCameraPermissions } from 'expo-camera';
import * as Device from 'expo-device';
import { File, Paths } from 'expo-file-system';
import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { request, type User } from '@/lib/laravel-api';
import { strings, type Lang } from '@/lib/strings';

type Settings = { lang: Lang; consent: boolean | null };

// Kept in the Keychain, which survives reinstalling the app.
const TOKEN_KEY = 'token';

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
  const [token, setToken] = useState(() => SecureStore.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User | null>(null);

  /** Discards the token on this phone only. */
  const forget = useCallback(() => {
    SecureStore.deleteItemAsync(TOKEN_KEY).catch(console.warn);
    setToken(null);
    setUser(null);
  }, []);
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

  // Tokens never expire but can be revoked (a password reset on the website revokes all of
  // them), so ask the server at launch and every time the app returns. Offline keeps the token.
  useEffect(() => {
    if (!token) return;
    let stale = false;
    const check = () =>
      request<User>('GET', '/user', { token }).then(
        (found) => {
          if (!stale) setUser(found);
        },
        (error) => {
          if (stale) return;
          if (error.status !== 401) return console.warn(error);
          forget();
        }
      );
    check();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => {
      stale = true;
      subscription.remove();
    };
  }, [token, forget]);

  /** Log in ('/tokens') or register ('/register'). Both answer with a token for this device. */
  async function authenticate(path: '/tokens' | '/register', values: object) {
    const device_name = Device.modelName ?? 'iPhone';
    const { token: next } = await request<{ token: string }>('POST', path, {
      body: { ...values, device_name },
    });
    SecureStore.setItem(TOKEN_KEY, next);
    setToken(next);
  }

  function signOut() {
    // The phone is signed out even when the server cannot be reached.
    request('DELETE', '/tokens/current', { token }).catch(console.warn);
    forget();
  }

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
    token,
    user,
    authenticate,
    signOut,
    forget,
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
