// The last GET /api/cities answer, kept on the phone. The server forbids HTTP caching, and it has no
// single museum or artifact endpoint, so the detail screens read from here too.
import { File, Paths } from 'expo-file-system';

import type { City } from '@/lib/logic';

const cacheFile = () => new File(Paths.cache, 'cities.json');

export function readCache(): City[] {
  try {
    const file = cacheFile();
    return file.exists ? JSON.parse(file.textSync()) : [];
  } catch {
    return [];
  }
}

export function writeCache(cities: City[]) {
  try {
    const file = cacheFile();
    if (!file.exists) file.create();
    file.write(JSON.stringify(cities)).catch(console.warn);
  } catch (error) {
    console.warn(error);
  }
}

export const cachedMuseums = () => readCache().flatMap((city) => city.museums);
