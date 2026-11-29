import { Column, Icon, Row, Spacer, Text } from '@expo/ui';
import { router } from 'expo-router';

import { OnboardingScreen } from '@/components/onboarding-screen';
import { useAppState } from '@/lib/app-state';

export default function WelcomeScreen() {
  const { t } = useAppState();

  const needs = [
    { icon: 'camera.fill', title: t.camera, why: t.cameraWhy },
    { icon: 'location.fill', title: t.location, why: t.locationWhy },
    { icon: 'photo.stack.fill', title: t.photos, why: t.photosWhy },
  ] as const;

  return (
    <OnboardingScreen
      icon="building.columns.fill"
      title={t.welcome}
      text={t.welcomeText}
      note={t.required}
      action={t.start}
      onAction={() => router.push('/onboarding/camera')}>
      <Column spacing={16}>
        {needs.map((need) => (
          <Row key={need.icon} alignment="start" spacing={12}>
            <Icon name={need.icon} size={24} />
            <Column alignment="start" spacing={4}>
              <Text textStyle={{ fontSize: 17, fontWeight: '600' }}>{need.title}</Text>
              <Text textStyle={{ fontSize: 15 }}>{need.why}</Text>
            </Column>
            <Spacer flexible />
          </Row>
        ))}
      </Column>
    </OnboardingScreen>
  );
}
