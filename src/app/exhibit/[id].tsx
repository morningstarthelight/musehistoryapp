import { Stack, useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import catalog from '@/data/catalog.json';
import { useAppState } from '@/lib/app-state';
import { speechLocale, type Lang } from '@/lib/strings';

export default function ExhibitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang } = useAppState();
  const exhibit = catalog.exhibits.find((item) => item.id === id);

  if (!exhibit) {
    return (
      <ThemedView style={styles.content}>
        <ThemedText>{t.notFound}</ThemedText>
      </ThemedView>
    );
  }
  // The key restarts narration when the exhibit or language changes.
  return <Exhibit key={`${exhibit.id}-${lang}`} exhibit={exhibit} lang={lang} />;
}

function Exhibit({ exhibit, lang }: { exhibit: (typeof catalog.exhibits)[number]; lang: Lang }) {
  const { t, toggleLang } = useAppState();
  const onScreen = useRef(true);
  const [speaking, setSpeaking] = useState(false);
  const [noVoice, setNoVoice] = useState(false);

  async function say(text: string) {
    await Speech.stop();
    if (!onScreen.current) return;
    Speech.speak(text, {
      language: speechLocale[lang],
      onStart: () => setSpeaking(true),
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  }

  // Start talking as soon as the exhibit opens.
  useEffect(() => {
    onScreen.current = true;
    say(exhibit.story[lang]);
    Speech.getAvailableVoicesAsync()
      .then((voices) => setNoVoice(!voices.some((voice) => voice.language.startsWith(lang))))
      .catch(console.warn);
    return () => {
      onScreen.current = false;
      Speech.stop();
    };
    // `say` only depends on `lang`, and the parent key remounts us when it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ThemedView style={styles.fill}>
      <Stack.Screen options={{ title: exhibit.title[lang] }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}>
        <Button variant="text" title={t.otherLanguage} onPress={toggleLang} />
        <Button
          variant="outlined"
          title={speaking ? t.stop : t.play}
          onPress={() => (speaking ? Speech.stop() : say(exhibit.story[lang]))}
        />
        <ThemedText type="small" themeColor="textSecondary">
          {noVoice ? t.noVoice : t.silentHint}
        </ThemedText>
        <ThemedText>{exhibit.story[lang]}</ThemedText>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.three },
});
