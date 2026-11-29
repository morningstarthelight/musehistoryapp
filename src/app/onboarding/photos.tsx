import { router } from 'expo-router';

import { OnboardingScreen } from '@/components/onboarding-screen';
import { useAppState } from '@/lib/app-state';

export default function PhotoConsentScreen() {
  const { t, camera, preciseLocation, update } = useAppState();

  function onAction() {
    // With everything granted, this makes the app ready and the root layout switches to it.
    update({ consent: true });
    // Reached without an earlier grant (deep link, revoked access): go back and get it.
    if (!camera?.granted) router.push('/onboarding/camera');
    else if (!preciseLocation) router.push('/onboarding/location');
  }

  return (
    <OnboardingScreen
      icon="photo.stack.fill"
      title={t.photos}
      text={t.photosWhy}
      note={`${t.step} 3 / 3`}
      action={t.agree}
      onAction={onAction}
    />
  );
}
