import { router } from 'expo-router';
import { Linking } from 'react-native';

import { OnboardingScreen } from '@/components/onboarding-screen';
import { useAppState } from '@/lib/app-state';

const goOn = () => router.push('/onboarding/photos');

export default function LocationAccessScreen() {
  const { t, location, requestLocation, preciseLocation } = useAppState();
  // Approximate location is not enough, and iOS will not ask again once answered.
  const approximate = !!location?.granted && !preciseLocation;
  const blocked = !preciseLocation && (approximate || location?.canAskAgain === false);

  async function onAction() {
    if (preciseLocation) return goOn();
    if (blocked) return Linking.openSettings();
    const response = await requestLocation();
    if (response.granted && response.ios?.accuracy === 'full') goOn();
  }

  return (
    <OnboardingScreen
      icon="location.fill"
      title={t.location}
      text={t.locationWhy}
      note={
        preciseLocation
          ? `✓ ${t.allowed}`
          : approximate
            ? t.preciseOff
            : blocked
              ? t.blocked
              : `${t.step} 2 / 3`
      }
      action={preciseLocation ? t.next : blocked ? t.openSettings : t.allow}
      onAction={onAction}
    />
  );
}
