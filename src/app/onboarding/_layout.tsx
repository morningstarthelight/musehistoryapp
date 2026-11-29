import { Stack } from 'expo-router';

// intro → camera → location → photos. Each screen moves on only once its access is granted.
export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
