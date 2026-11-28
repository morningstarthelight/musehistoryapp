import { Linking, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useAppState } from '@/lib/app-state';

export default function PermissionsScreen() {
  const state = useAppState();
  const { t, camera, location, preciseLocation, consent } = state;

  // iOS asks only once; after that the user has to change it in Settings.
  const cameraBlocked = camera && !camera.granted && !camera.canAskAgain;
  const locationBlocked = location && (location.granted || !location.canAskAgain);

  return (
    <ThemedView style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content}>
          <Button title={t.otherLanguage} onPress={state.toggleLang} />
          <ThemedText type="subtitle">{t.welcome}</ThemedText>

          <ThemedText type="smallBold">{t.camera}</ThemedText>
          <ThemedText>{t.cameraWhy}</ThemedText>
          {camera?.granted ? (
            <ThemedText themeColor="textSecondary">✓ {t.allowed}</ThemedText>
          ) : (
            <Button
              title={cameraBlocked ? t.openSettings : t.allow}
              onPress={() => (cameraBlocked ? Linking.openSettings() : state.requestCamera())}
            />
          )}

          <ThemedText type="smallBold">{t.location}</ThemedText>
          <ThemedText>{t.locationWhy}</ThemedText>
          {preciseLocation ? (
            <ThemedText themeColor="textSecondary">✓ {t.allowed}</ThemedText>
          ) : (
            <>
              {location?.granted && <ThemedText type="smallBold">{t.preciseOff}</ThemedText>}
              <Button
                title={locationBlocked ? t.openSettings : t.allow}
                onPress={() => (locationBlocked ? Linking.openSettings() : state.requestLocation())}
              />
            </>
          )}

          <ThemedText type="smallBold">{t.photos}</ThemedText>
          <ThemedText>{t.photosWhy}</ThemedText>
          <Button
            title={consent === true ? `✓ ${t.keepPhotos}` : t.keepPhotos}
            onPress={() => state.update({ consent: true })}
          />
          <Button
            title={consent === false ? `✓ ${t.dontKeepPhotos}` : t.dontKeepPhotos}
            onPress={() => state.update({ consent: false })}
          />
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: Spacing.four, gap: Spacing.three },
});
