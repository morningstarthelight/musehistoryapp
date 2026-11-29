/// <reference types="node" />
// Server only: matches a photo against references/<exhibit id>/ with DINOv2 image embeddings.
import { readdir, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

import type { Distance } from '@/lib/logic';

const MODEL = 'Xenova/dinov2-base';
// ponytail: no HEIC, the library's image decoder cannot read iPhone HEIC; export as JPEG.
const IMAGE = /\.(jpe?g|png|webp)$/i;

async function load() {
  // Node's own require: Metro cannot bundle the library's native binaries.
  const require = createRequire(path.join(process.cwd(), 'package.json'));
  const { pipeline, cos_sim, RawImage }: typeof import('@huggingface/transformers') =
    require('@huggingface/transformers');
  // Downloaded on first use (about 350 MB) and cached inside node_modules.
  const extract = await pipeline('image-feature-extraction', MODEL, { dtype: 'fp32' });

  /** The CLS token: one vector that describes the whole picture. */
  async function embed(image: string | Blob) {
    const { data, dims } = await extract(await RawImage.read(image));
    return Array.from(data.slice(0, dims.at(-1)) as Float32Array);
  }
  return { embed, cos_sim, prints: new Map<string, number[]>() };
}

// The dev server evaluates this module again on every request, so the model is kept on globalThis.
// Restart the server after changing MODEL or load().
const cache = globalThis as { dinov2?: ReturnType<typeof load> };

/**
 * Distance (1 - cosine similarity) from the photo to every reference photo of these exhibits;
 * empty if they have none. Smaller means more alike.
 * ponytail: reference vectors live in memory, so a restart recomputes them on the first request;
 * store them on disk past a few hundred photos.
 */
export async function referenceDistances(
  jpeg: Buffer,
  ids: string[],
  root = path.join(process.cwd(), 'references')
): Promise<Distance[]> {
  const references: { id: string; file: string }[] = [];
  for (const id of ids) {
    const folder = path.join(root, id);
    const names = await readdir(folder).catch(() => []);
    for (const name of names) {
      if (IMAGE.test(name)) references.push({ id, file: path.join(folder, name) });
      else if (!name.startsWith('.')) console.warn(`unsupported reference: ${id}/${name}`);
    }
  }
  if (!references.length) return [];

  // A failed load (for example no network for the download) is retried on the next request.
  cache.dinov2 ??= load().catch((error) => {
    cache.dinov2 = undefined;
    throw error;
  });
  const { embed, cos_sim, prints } = await cache.dinov2;
  // The visitor's photo stays in memory, never on disk.
  const query = await embed(new Blob([new Uint8Array(jpeg)]));

  const distances: Distance[] = [];
  for (const { id, file } of references) {
    // Keyed by modification time too, so a replaced photo is read again.
    const key = `${file}:${(await stat(file)).mtimeMs}`;
    try {
      const print = prints.get(key) ?? (await embed(file));
      prints.set(key, print);
      distances.push({ id, distance: 1 - cos_sim(query, print) });
    } catch (error) {
      // An unreadable reference is skipped, not fatal.
      console.warn(`unreadable reference: ${file}: ${(error as Error).message}`);
    }
  }
  return distances;
}
