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

/** The one known id the model named, or null if it named none or several. */
export function parseExhibitId(reply: string, ids: string[]): string | null {
  const words = new Set(
    reply
      .replace(/<think>[\s\S]*?<\/think>/g, '')
      .toLowerCase()
      .split(/[^a-z0-9-]+/)
  );
  const found = ids.filter((id) => words.has(id));
  return found.length === 1 ? found[0] : null;
}
