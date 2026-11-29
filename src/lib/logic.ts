// Pure functions only (no imports), so `npm test` can run this file with plain Node.

export type Coords = { latitude: number; longitude: number };

export function distanceM(a: Coords, b: Coords) {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) *
      Math.cos(rad(b.latitude)) *
      Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

/** Nearest museum whose radius contains `here`. Tune `radiusM` per museum for poor indoor GPS. */
export function findMuseum<T extends { lat: number; lng: number; radiusM: number }>(
  museums: T[],
  here: Coords
): T | null {
  const near = museums
    .map((museum) => ({ museum, d: distanceM(here, { latitude: museum.lat, longitude: museum.lng }) }))
    .filter(({ museum, d }) => d <= museum.radiusM)
    .sort((a, b) => a.d - b.d);
  return near[0]?.museum ?? null;
}

/** QR content is untrusted: only `muse:<known exhibit id>` is accepted. */
export function parseQr(data: string, ids: string[]): string | null {
  const id = data.startsWith('muse:') ? data.slice('muse:'.length) : '';
  return ids.includes(id) ? id : null;
}

export type Distance = { id: string; distance: number };

/**
 * The exhibit whose closest reference photo is near enough and clearly closer than any other
 * exhibit's. Null rather than a guess.
 */
export function pickMatch(distances: Distance[], maxDistance: number, minMargin: number) {
  const best = new Map<string, number>();
  for (const { id, distance } of distances) {
    best.set(id, Math.min(distance, best.get(id) ?? Infinity));
  }
  const [first, second] = [...best].sort((a, b) => a[1] - b[1]);
  if (!first || first[1] > maxDistance) return null;
  if (second && second[1] - first[1] < minMargin) return null;
  return first[0];
}

// GET /api/cities (docs/api-cities.md), only the fields the app reads.
export type Artifact = {
  id: number;
  artifact_type: string;
  title: string;
  short_description: string | null;
  audio_script: string | null;
  hall: string | null;
  facts: Record<string, string>;
  video_id: string | null;
  photos: string[];
};
export type Museum = {
  id: number;
  name: string;
  description: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  website: string | null;
  logo: string | null;
  artifacts: Artifact[];
};
export type City = { city: string | null; country: string | null; museums: Museum[] };

export type MuseumRow =
  | { type: 'country' | 'city'; key: string; title: string }
  | { type: 'museum'; key: string; museum: Museum };

/** One flat list with headers. Relies on the server's order: country, then city. */
export function museumRows(cities: City[], unknown: string) {
  const rows: MuseumRow[] = [];
  let country: string | null | undefined;
  for (const entry of cities) {
    if (entry.country !== country) {
      country = entry.country;
      rows.push({ type: 'country', key: `country:${country}`, title: country ?? unknown });
    }
    const key = `city:${entry.country}/${entry.city}`;
    rows.push({ type: 'city', key, title: entry.city ?? unknown });
    for (const museum of entry.museums) {
      rows.push({ type: 'museum', key: `museum:${museum.id}`, museum });
    }
  }
  return rows;
}

/** Server data is untrusted: only web addresses are handed to the system. */
export const isWebUrl = (url: string | null) => !!url && /^https?:\/\//i.test(url);

/** The API sends editors' text untranslated, so the voice follows the text, not the app language. */
export const textLanguage = (text: string) => (/[\u0400-\u04FF]/.test(text) ? 'bg-BG' : 'en-US');

type Voice = { identifier: string; language: string; quality: string };

/** The installed voice for a tag such as 'bg-BG', preferring a downloaded Enhanced one. */
export function pickVoice(voices: Voice[], language: string) {
  const prefix = language.split('-')[0];
  const matching = voices.filter((voice) => voice.language.startsWith(prefix));
  return (matching.find((voice) => voice.quality === 'Enhanced') ?? matching[0])?.identifier;
}
