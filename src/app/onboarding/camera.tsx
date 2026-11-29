import { router } from 'expo-router';
import { Linking } from 'react-native';

import { OnboardingScreen } from '@/components/onboarding-screen';
import { useAppState } from '@/lib/app-state';

const goOn = () => router.push('/onboarding/location');

export default function CameraAccessScreen() {
  const { t, camera, requestCamera } = useAppState();
  const granted = !!camera?.granted;
  // iOS asks only once; after that the visitor has to change it in Settings.
  const blocked = !granted && camera?.canAskAgain === false;

  async function onAction() {
    if (granted) goOn();
    else if (blocked) Linking.openSettings();
    else if ((await requestCamera()).granted) goOn();
  }

  return (
    <OnboardingScreen
      icon="camera.fill"
      title={t.camera}
      text={t.cameraWhy}
      note={granted ? `✓ ${t.allowed}` : blocked ? t.blocked : `${t.step} 1 / 3`}
      action={granted ? t.next : blocked ? t.openSettings : t.allow}
      onAction={onAction}
    />
  );
}
