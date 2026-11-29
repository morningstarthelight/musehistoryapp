import { Host } from '@expo/ui';
import { ContentUnavailableView, Text, VStack } from '@expo/ui/swift-ui';
import { font } from '@expo/ui/swift-ui/modifiers';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import YoutubePlayer from 'react-native-youtube-iframe';

import { ActionButton, Card, Lines, secondary } from '@/components/native';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppState } from '@/lib/app-state';
import { cachedMuseums } from '@/lib/cities';
import { pickVoice, textLanguage } from '@/lib/logic';

// react-native-youtube-iframe 2.4.1 sends {"eventName":"pauseVideo"}, but the player page its author
// hosts only understands the bare word, so `play={false}` never reaches the video. This adds that.
const playerWebView = {
  injectedJavaScript: `
    window.addEventListener('message', function (event) {
      if (String(event.data).indexOf('"pauseVideo"') !== -1 && window.player) player.pauseVideo();
    });
    true;
  `,
};

export default function ArtifactScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useAppState();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [artifact] = useState(() =>
    cachedMuseums()
      .flatMap((museum) => museum.artifacts ?? [])
      .find((item) => String(item.id) === id)
  );
  const [speaking, setSpeaking] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [voices, setVoices] = useState<Speech.Voice[]>([]);

  // Loaded up front, so a tap speaks at once.
  useEffect(() => {
    Speech.getAvailableVoicesAsync().then(setVoices).catch(console.warn);
  }, []);

  // Narration never outlives the screen.
  useEffect(
    () => () => {
      Speech.stop();
    },
    []
  );

  if (!artifact) {
    return (
      <Host style={styles.fill}>
        <ContentUnavailableView title={t.notFound} systemImage="photo" />
      </Host>
    );
  }

  const { title, artifact_type, short_description, audio_script, hall, video_id: videoId } = artifact;
  const photos = artifact.photos ?? [];
  const facts = Object.entries(artifact.facts ?? {}).map(([key, value]) => [
    t.factLabels[key] ?? key,
    value,
  ]);
  if (hall) facts.push([t.hall, hall]);
  const videoWidth = width - Spacing.three * 2;
  // With several photos the next one peeks in from the side, which says "swipe" without a control.
  const photoWidth = width - Spacing.three * (photos.length > 1 ? 4 : 2);

  function toggleAudio(text: string) {
    if (speaking) {
      Speech.stop();
      return;
    }
    const stopped = () => setSpeaking(false);
    // One voice at a time: the guide pauses the video, and the video stops the guide.
    setVideoPlaying(false);
    setSpeaking(true);
    const language = textLanguage(text);
    Speech.speak(text, {
      language,
      voice: pickVoice(voices, language),
      onDone: stopped,
      onStopped: stopped,
      onError: stopped,
    });
  }

  return (
    <ThemedView style={styles.fill}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
        {photos.length ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToInterval={photoWidth + Spacing.two}
            contentContainerStyle={styles.photos}>
            {photos.map((photo, index) => (
              <Image
                key={photo}
                source={photo}
                style={[
                  styles.photo,
                  { width: photoWidth, height: photoWidth, backgroundColor: theme.backgroundElement },
                ]}
                // The whole object matters more than a filled frame.
                contentFit="contain"
                transition={200}
                accessible
                accessibilityLabel={`${title} ${index + 1}/${photos.length}`}
              />
            ))}
          </ScrollView>
        ) : null}

        <View style={styles.padded}>
          <Lines spacing={Spacing.one}>
            <Text modifiers={[font({ textStyle: 'title', weight: 'bold' })]}>{title}</Text>
            <Text modifiers={[font({ textStyle: 'subheadline' }), secondary]}>
              {t.artifactTypes[artifact_type] ?? artifact_type}
            </Text>
          </Lines>
        </View>

        {audio_script ? (
          <View style={styles.padded}>
            <Host matchContents={{ vertical: true }} ignoreSafeArea="all">
              <VStack spacing={Spacing.two}>
                <ActionButton
                  prominent
                  title={speaking ? t.stop : t.audioGuide}
                  icon={speaking ? 'stop.fill' : 'play.fill'}
                  onPress={() => toggleAudio(audio_script)}
                />
                <Text modifiers={[font({ textStyle: 'footnote' }), secondary]}>
                  {t.silentHint}
                </Text>
              </VStack>
            </Host>
          </View>
        ) : null}

        {videoId ? (
          <View style={styles.padded}>
            <View style={styles.video}>
              <YoutubePlayer
                videoId={videoId}
                width={videoWidth}
                height={Math.round((videoWidth * 9) / 16)}
                play={videoPlaying}
                initialPlayerParams={{ rel: false }}
                webViewProps={playerWebView}
                onChangeState={(state: string) => {
                  if (state === 'playing') {
                    Speech.stop();
                    setVideoPlaying(true);
                  } else if (state === 'paused' || state === 'ended') {
                    setVideoPlaying(false);
                  }
                }}
              />
            </View>
          </View>
        ) : null}

        {/* Facts first: they scan in seconds, the story can run to pages. */}
        {facts.length ? (
          <View style={styles.padded}>
            <Card spacing={Spacing.three}>
              {facts.map(([label, value]) => (
                // Label above value: some values are long sentences.
                <VStack key={label} alignment="leading" spacing={Spacing.half}>
                  <Text modifiers={[font({ textStyle: 'footnote' }), secondary]}>{label}</Text>
                  <Text modifiers={[font({ textStyle: 'body' })]}>{value}</Text>
                </VStack>
              ))}
            </Card>
          </View>
        ) : null}

        {short_description ? (
          <View style={styles.padded}>
            <Card>
              <Text modifiers={[font({ textStyle: 'body' })]}>{short_description}</Text>
            </Card>
          </View>
        ) : null}

        {audio_script && audio_script !== short_description ? (
          <View style={styles.padded}>
            <Card spacing={Spacing.two}>
              <Text modifiers={[font({ textStyle: 'headline' })]}>{t.transcript}</Text>
              <Text modifiers={[font({ textStyle: 'body' })]}>{audio_script}</Text>
            </Card>
          </View>
        ) : null}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingVertical: Spacing.three, gap: Spacing.three },
  padded: { paddingHorizontal: Spacing.three },
  photos: { paddingHorizontal: Spacing.three, gap: Spacing.two },
  photo: { borderRadius: 20, borderCurve: 'continuous' },
  video: { borderRadius: 20, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: '#000000' },
});
