import { Stack, useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, TextInput } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import catalog from '@/data/catalog.json';
import { useTheme } from '@/hooks/use-theme';
import { post } from '@/lib/api';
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
  // The key restarts narration and clears the chat when the exhibit or language changes.
  return <Exhibit key={`${exhibit.id}-${lang}`} exhibit={exhibit} lang={lang} />;
}

function Exhibit({ exhibit, lang }: { exhibit: (typeof catalog.exhibits)[number]; lang: Lang }) {
  const { t, toggleLang } = useAppState();
  const theme = useTheme();
  const onScreen = useRef(true);
  const [speaking, setSpeaking] = useState(false);
  const [noVoice, setNoVoice] = useState(false);
  const [question, setQuestion] = useState('');
  const [chat, setChat] = useState<{ question: string; answer: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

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

  async function ask() {
    const text = question.trim();
    if (!text || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const { answer } = await post<{ answer: string }>('/api/ask', {
        exhibitId: exhibit.id,
        lang,
        question: text,
      });
      setChat((items) => [...items, { question: text, answer }]);
      setQuestion('');
      say(answer);
    } catch (error) {
      console.warn(error);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ThemedView style={styles.fill}>
      <Stack.Screen options={{ title: exhibit.title[lang] }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}>
        <Button title={t.otherLanguage} onPress={toggleLang} />
        <Button
          title={speaking ? t.stop : t.play}
          onPress={() => (speaking ? Speech.stop() : say(exhibit.story[lang]))}
        />
        <ThemedText type="small" themeColor="textSecondary">
          {noVoice ? t.noVoice : t.silentHint}
        </ThemedText>
        <ThemedText>{exhibit.story[lang]}</ThemedText>

        {chat.map((item, index) => (
          <ThemedView key={index} type="backgroundElement" style={styles.answer}>
            <ThemedText type="smallBold">{item.question}</ThemedText>
            <ThemedText>{item.answer}</ThemedText>
          </ThemedView>
        ))}

        {failed && <ThemedText type="small">{t.serverError}</ThemedText>}
        <TextInput
          style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
          accessibilityLabel={t.askPlaceholder}
          placeholder={t.askPlaceholder}
          placeholderTextColor={theme.textSecondary}
          value={question}
          onChangeText={setQuestion}
          onSubmitEditing={ask}
          returnKeyType="send"
          maxLength={500}
        />
        <Button
          title={busy ? t.thinking : t.send}
          onPress={ask}
          disabled={busy || !question.trim()}
        />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.three },
  answer: { padding: Spacing.three, gap: Spacing.two, borderRadius: Spacing.three },
  input: { minHeight: 44, borderWidth: 1, borderRadius: Spacing.three, paddingHorizontal: Spacing.three },
});
