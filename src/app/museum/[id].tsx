import { Host } from '@expo/ui';
import {
  Button,
  ContentUnavailableView,
  HStack,
  RNHostView,
  Image as SymbolImage,
  Text,
  VStack,
} from '@expo/ui/swift-ui';
import {
  buttonStyle,
  contentShape,
  font,
  frame,
  lineLimit,
  multilineTextAlignment,
  shapes,
} from '@expo/ui/swift-ui/modifiers';
import { FlashList } from '@shopify/flash-list';
import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ActionButton, Card, Lines, secondary } from '@/components/native';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppState } from '@/lib/app-state';
import { cachedMuseums } from '@/lib/cities';
import { isWebUrl, type Artifact, type Museum } from '@/lib/logic';

export default function MuseumScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useAppState();
  const { width } = useWindowDimensions();
  const [museum] = useState(() => cachedMuseums().find((item) => String(item.id) === id));

  if (!museum) {
    return (
      <Host style={styles.fill}>
        <ContentUnavailableView title={t.museumNotFound} systemImage="building.columns" />
      </Host>
    );
  }

  // Two columns: the list pads 8 pt and each cell 8 pt, giving 16 pt margins and gutter.
  const tileWidth = Math.floor(width / 2 - Spacing.four);

  return (
    <ThemedView style={styles.fill}>
      <FlashList
        data={museum.artifacts ?? []}
        numColumns={2}
        keyExtractor={(artifact) => String(artifact.id)}
        renderItem={({ item }) => <ArtifactTile artifact={item} width={tileWidth} />}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.list}
        ListHeaderComponent={<MuseumHeader museum={museum} />}
        ListEmptyComponent={
          <Host style={styles.empty}>
            <ContentUnavailableView title={t.noArtifacts} systemImage="photo.on.rectangle" />
          </Host>
        }
      />
    </ThemedView>
  );
}

function MuseumHeader({ museum }: { museum: Museum }) {
  const { t } = useAppState();
  const theme = useTheme();
  const { name, description, address, city, country, latitude, longitude, website, logo } = museum;
  const place = [city, country].filter(Boolean).join(', ');
  // Editors often repeat the name as the description; saying it twice adds nothing.
  const about = description && description !== name ? description : null;
  const hasWebsite = isWebUrl(website);
  const hasPosition = latitude != null && longitude != null;

  return (
    <View style={styles.header}>
      <View style={[styles.logoFrame, { backgroundColor: logo ? '#ffffff' : theme.backgroundElement }]}>
        {logo ? (
          <Image source={logo} style={styles.logo} contentFit="contain" />
        ) : (
          <Host style={styles.logo}>
            <SymbolImage
              systemName="building.columns"
              size={48}
              modifiers={[frame({ width: 96, height: 96 })]}
            />
          </Host>
        )}
      </View>

      <Lines align="center" spacing={Spacing.one}>
        <Text
          modifiers={[
            font({ textStyle: 'title', weight: 'bold' }),
            multilineTextAlignment('center'),
          ]}>
          {name}
        </Text>
        {place ? (
          <Text modifiers={[font({ textStyle: 'subheadline' }), secondary]}>{place}</Text>
        ) : null}
      </Lines>

      {hasWebsite || hasPosition ? (
        <Host matchContents={{ vertical: true }} ignoreSafeArea="all">
          <HStack spacing={Spacing.two + Spacing.one}>
            {hasWebsite ? (
              <ActionButton
                title={t.website}
                icon="safari"
                onPress={() => WebBrowser.openBrowserAsync(website!).catch(console.warn)}
              />
            ) : null}
            {hasPosition ? (
              <ActionButton
                title={t.directions}
                icon="map"
                onPress={() =>
                  Linking.openURL(
                    `https://maps.apple.com/?ll=${latitude},${longitude}&q=${encodeURIComponent(name)}`
                  ).catch(console.warn)
                }
              />
            ) : null}
          </HStack>
        </Host>
      ) : null}

      {about || address ? (
        <Card spacing={Spacing.two}>
          {about ? <Text modifiers={[font({ textStyle: 'body' })]}>{about}</Text> : null}
          {address ? (
            <Text modifiers={[font({ textStyle: 'subheadline' }), secondary]}>{address}</Text>
          ) : null}
        </Card>
      ) : null}

      {museum.artifacts?.length ? (
        <Lines style={styles.sectionTitle}>
          <Text modifiers={[font({ textStyle: 'title2', weight: 'bold' })]}>
            {`${t.artifacts} · ${museum.artifacts.length}`}
          </Text>
        </Lines>
      ) : null}
    </View>
  );
}

function ArtifactTile({ artifact, width }: { artifact: Artifact; width: number }) {
  const theme = useTheme();
  const photo = artifact.photos?.[0];
  const detail = artifact.facts?.period ?? artifact.facts?.author ?? artifact.hall;

  return (
    // The padding is on a View: a Host does not inset its native content.
    <View style={styles.tile}>
      <Host matchContents={{ vertical: true }} ignoreSafeArea="all">
        <Button
          onPress={() =>
            router.push({ pathname: '/artifact/[id]', params: { id: String(artifact.id) } })
          }
          modifiers={[buttonStyle('plain')]}>
          <VStack
            alignment="leading"
            spacing={Spacing.one}
            modifiers={[
              frame({ maxWidth: 10_000, alignment: 'topLeading' }),
              contentShape(shapes.rectangle()),
            ]}>
            <RNHostView matchContents>
              {/* Touches pass through to the native button around it. */}
              <View
                pointerEvents="none"
                style={[
                  styles.photo,
                  { width, height: width, backgroundColor: theme.backgroundElement },
                ]}>
                <Image
                  source={photo ?? 'sf:photo'}
                  recyclingKey={String(artifact.id)}
                  style={photo ? styles.fill : styles.noPhoto}
                  tintColor={photo ? undefined : theme.textSecondary}
                  contentFit={photo ? 'cover' : 'contain'}
                  transition={200}
                />
              </View>
            </RNHostView>
            <Text modifiers={[font({ textStyle: 'subheadline', weight: 'semibold' }), lineLimit(2)]}>
              {artifact.title}
            </Text>
            {detail ? (
              <Text modifiers={[font({ textStyle: 'footnote' }), secondary, lineLimit(1)]}>
                {detail}
              </Text>
            ) : null}
          </VStack>
        </Button>
      </Host>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { paddingHorizontal: Spacing.two, paddingBottom: Spacing.five },
  header: { paddingHorizontal: Spacing.two, paddingBottom: Spacing.two, gap: Spacing.three },
  logoFrame: {
    alignSelf: 'center',
    padding: Spacing.two,
    borderRadius: 28,
    borderCurve: 'continuous',
  },
  logo: { width: 96, height: 96 },
  sectionTitle: { marginTop: Spacing.three },
  tile: { padding: Spacing.two },
  photo: { borderRadius: Spacing.three, borderCurve: 'continuous', overflow: 'hidden' },
  noPhoto: { width: 40, height: 40, margin: 'auto' },
  empty: { height: 240 },
});
