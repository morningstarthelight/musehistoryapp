import { Host, Text } from '@expo/ui';
import {
  HStack,
  Button as NativeButton,
  Text as NativeText,
  RNHostView,
  Image as SymbolImage,
  VStack,
} from '@expo/ui/swift-ui';
import {
  buttonStyle,
  contentShape,
  font,
  frame,
  padding,
  shapes,
} from '@expo/ui/swift-ui/modifiers';
import { FlashList } from '@shopify/flash-list';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Lines, secondary } from '@/components/native';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { formErrors, request } from '@/lib/laravel-api';
import { useAppState } from '@/lib/app-state';
import { readCache, writeCache } from '@/lib/cities';
import { museumRows, type City, type MuseumRow } from '@/lib/logic';

function renderRow({ item }: { item: MuseumRow }) {
  if (item.type !== 'museum') {
    const isCountry = item.type === 'country';
    return (
      <View style={isCountry ? styles.country : styles.city}>
        <Lines>
          <Text
            textStyle={{ fontSize: isCountry ? 22 : 15, fontWeight: isCountry ? 'bold' : '600' }}
            modifiers={isCountry ? [] : [secondary]}>
            {item.title}
          </Text>
        </Lines>
      </View>
    );
  }

  const { id, name, address, logo } = item.museum;
  return (
    <Host matchContents={{ vertical: true }}>
      {/* A plain native button: the whole row dims as soon as it is touched. */}
      <NativeButton
        onPress={() => router.push({ pathname: '/museum/[id]', params: { id: String(id) } })}
        modifiers={[buttonStyle('plain')]}>
        <HStack
          spacing={Spacing.three}
          modifiers={[
            padding({ horizontal: Spacing.three, vertical: Spacing.two }),
            contentShape(shapes.rectangle()),
          ]}>
          {logo ? (
            <RNHostView matchContents>
              <View pointerEvents="none">
                <Image source={logo} recyclingKey={logo} style={styles.logo} contentFit="contain" />
              </View>
            </RNHostView>
          ) : (
            <SymbolImage systemName="building.columns" size={28} modifiers={[frame(logoSize)]} />
          )}
          {/* The text takes all the remaining width, which pushes the chevron to the edge. */}
          <VStack
            alignment="leading"
            spacing={Spacing.half}
            modifiers={[frame({ maxWidth: 10_000, alignment: 'leading' })]}>
            <NativeText modifiers={[font({ textStyle: 'body' })]}>{name}</NativeText>
            {address ? (
              <NativeText modifiers={[font({ textStyle: 'subheadline' }), secondary]}>
                {address}
              </NativeText>
            ) : null}
          </VStack>
          <SymbolImage systemName="chevron.right" size={13} modifiers={[secondary]} />
        </HStack>
      </NativeButton>
    </Host>
  );
}

export default function HomeScreen() {
  const { t, toggleLang } = useAppState();
  const [cities, setCities] = useState(readCache);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    () =>
      request<{ data: City[] }>('GET', '/cities')
        .then(({ data }) => {
          if (!Array.isArray(data)) throw new Error('Unexpected /cities response');
          setCities(data);
          setError(null);
          writeCache(data);
        })
        .catch((failure) => {
          console.warn(failure);
          setError(failure);
        })
        .finally(() => setLoading(false)),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  function refresh() {
    setRefreshing(true);
    load().finally(() => setRefreshing(false));
  }

  const rows = museumRows(cities, t.unknownPlace);
  // An error is shown above the cached list, which stays usable.
  let status = null;
  if (error) status = formErrors(error, t)['']?.[0];
  else if (!rows.length) status = loading ? t.loading : t.noMuseums;

  return (
    <ThemedView style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.top}>
          <Lines style={styles.fill}>
            <Text textStyle={{ fontSize: 28, fontWeight: 'bold' }}>{t.museums}</Text>
          </Lines>
          <Button compact variant="text" title={t.otherLanguage} onPress={toggleLang} />
          <Button
            compact
            variant="outlined"
            title={t.account}
            onPress={() => router.push('/account')}
          />
        </View>

        {status ? (
          <View style={styles.city}>
            <Lines>
              <Text textStyle={{ fontSize: 15 }}>{status}</Text>
            </Lines>
          </View>
        ) : null}

        <FlashList
          data={rows}
          renderItem={renderRow}
          keyExtractor={(row) => row.key}
          getItemType={(row) => row.type}
          refreshing={refreshing}
          onRefresh={refresh}
        />

        <View style={styles.bottom}>
          <Button title={t.scan} onPress={() => router.push('/scan')} />
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const logoSize = { width: 56, height: 56 };

const styles = StyleSheet.create({
  fill: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three },
  country: { paddingHorizontal: Spacing.three, paddingTop: Spacing.four },
  city: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  // White behind logos, so dark artwork on a transparent background stays visible in dark mode.
  logo: { ...logoSize, borderRadius: Spacing.two, backgroundColor: '#ffffff' },
  bottom: { padding: Spacing.three },
});
