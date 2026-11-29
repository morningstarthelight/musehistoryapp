import { Column, Host, Text } from '@expo/ui';
import { Image as SymbolImage } from '@expo/ui/swift-ui';
import { foregroundStyle, frame } from '@expo/ui/swift-ui/modifiers';
import { FlashList } from '@shopify/flash-list';
import { File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { formErrors, request } from '@/lib/laravel-api';
import { useAppState } from '@/lib/app-state';
import { museumRows, type City, type MuseumRow } from '@/lib/logic';

const secondary = foregroundStyle({ type: 'hierarchical', style: 'secondary' });

// The server forbids HTTP caching, so the last answer is kept here for offline and instant start.
const cacheFile = () => new File(Paths.cache, 'cities.json');

function readCache(): City[] {
  try {
    const file = cacheFile();
    return file.exists ? JSON.parse(file.textSync()) : [];
  } catch {
    return [];
  }
}

function writeCache(cities: City[]) {
  try {
    const file = cacheFile();
    if (!file.exists) file.create();
    file.write(JSON.stringify(cities)).catch(console.warn);
  } catch (error) {
    console.warn(error);
  }
}

/** Left-aligned native text lines: as wide as the parent allows, as tall as the text. */
function Lines({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Host matchContents={{ vertical: true }} style={style}>
      <Column
        alignment="start"
        spacing={Spacing.half}
        modifiers={[frame({ maxWidth: 10_000, alignment: 'leading' })]}>
        {children}
      </Column>
    </Host>
  );
}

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

  const { name, address, logo } = item.museum;
  return (
    <View style={styles.museum}>
      {logo ? (
        <Image source={logo} recyclingKey={logo} style={styles.logo} contentFit="contain" />
      ) : (
        <Host style={logoSize}>
          {/* The frame centers the symbol; a Host alone puts it in the top-left corner. */}
          <SymbolImage systemName="building.columns" size={28} modifiers={[frame(logoSize)]} />
        </Host>
      )}
      <Lines style={styles.fill}>
        <Text textStyle={{ fontSize: 17 }}>{name}</Text>
        {address ? (
          <Text textStyle={{ fontSize: 14 }} modifiers={[secondary]}>
            {address}
          </Text>
        ) : null}
      </Lines>
    </View>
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
  museum: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  // White behind logos, so dark artwork on a transparent background stays visible in dark mode.
  logo: { ...logoSize, borderRadius: Spacing.two, backgroundColor: '#ffffff' },
  bottom: { padding: Spacing.three },
});
