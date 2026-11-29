import { CameraView } from 'expo-camera';
import * as Location from 'expo-location';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import catalog from '@/data/catalog.json';
import { post } from '@/lib/api';
import { useAppState } from '@/lib/app-state';
import { findMuseum, parseQr } from '@/lib/logic';
import { keepPhoto } from '@/lib/photos';

const exhibitIds = catalog.exhibits.map((exhibit) => exhibit.id);

const openExhibit = (id: string) => router.push({ pathname: '/exhibit/[id]', params: { id } });

export default function ScanScreen() {
  const { t, lang, consent, update, museumId, setMuseumId } = useAppState();
  const focused = useIsFocused();
  const camera = useRef<CameraView>(null);
  const scanned = useRef(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useFocusEffect(
    useCallback(() => {
      scanned.current = false;
      setMessage('');
      return () => setCameraReady(false);
    }, [])
  );

  // Coordinates are used on the phone only; the server receives just the museum id.
  useEffect(() => {
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest })
      .then(({ coords }) => {
        const found = findMuseum(catalog.museums, coords);
        // Never overwrite a museum the visitor already picked.
        if (found) setMuseumId((current) => current ?? found.id);
      })
      .catch(console.warn);
  }, [setMuseumId]);

  function onScan({ data }: { data: string }) {
    if (scanned.current || busy) return;
    const id = parseQr(data, exhibitIds);
    if (!id) return setMessage(t.unknownQr);
    scanned.current = true;
    openExhibit(id);
  }

  async function takePhoto() {
    if (!camera.current || busy || !museumId) return;
    setBusy(true);
    setMessage('');
    try {
      const photo = await camera.current.takePictureAsync({ quality: 0.6, base64: true });
      await keepPhoto(photo.uri);
      const { exhibitId } = await post<{ exhibitId: string | null }>('/api/recognize', {
        museumId,
        image: photo.base64,
        store: consent === true,
      });
      const exhibit = catalog.exhibits.find((item) => item.id === exhibitId);
      if (!exhibit) return setMessage(t.notRecognized);
      Alert.alert(t.isThis, exhibit.title[lang], [
        { text: t.no, style: 'cancel' },
        { text: t.yes, onPress: () => openExhibit(exhibit.id) },
      ]);
    } catch (error) {
      console.warn(error);
      setMessage(t.serverError);
    } finally {
      setBusy(false);
    }
  }

  const museum = catalog.museums.find((item) => item.id === museumId);

  return (
    <ThemedView style={styles.fill}>
      {/* No top edge: the header above already covers the status bar. */}
      <SafeAreaView style={styles.content} edges={['bottom', 'left', 'right']}>
        <ThemedText type="smallBold">{museum ? museum.name[lang] : t.chooseMuseum}</ThemedText>

        {!museum &&
          catalog.museums.map((item) => (
            <Button
              key={item.id}
              variant="outlined"
              title={item.name[lang]}
              onPress={() => setMuseumId(item.id)}
            />
          ))}

        <View style={styles.preview}>
          {/* Only one camera preview may be active, so unmount it when not on screen. */}
          {focused && (
            <CameraView
              ref={camera}
              style={styles.fill}
              pictureSize="1280x720"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={onScan}
              onCameraReady={() => setCameraReady(true)}
            />
          )}
        </View>

        <ThemedText type="small" accessibilityLiveRegion="polite">
          {busy ? t.recognizing : message || t.scanHint}
        </ThemedText>
        <Button
          title={t.takePhoto}
          onPress={takePhoto}
          disabled={!cameraReady || busy || !museum}
        />

        <View style={styles.row}>
          <ThemedText type="small" style={styles.fill}>
            {t.savePhotos}
          </ThemedText>
          <Switch
            accessibilityLabel={t.savePhotos}
            value={consent === true}
            onValueChange={(value) => update({ consent: value })}
          />
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flex: 1, padding: Spacing.three, gap: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  preview: { flex: 1, borderRadius: Spacing.three, overflow: 'hidden' },
});
