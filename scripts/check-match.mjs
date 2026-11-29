// Run with: npm run test:match   (the first run downloads the model, about 350 MB)
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

import { pickMatch } from '../src/lib/logic.ts';
import { referenceDistances } from '../src/server/match.ts';

const root = await mkdtemp(path.join(tmpdir(), 'muse-match-'));
try {
  const white = { background: '#ffffff' };
  await mkdir(path.join(root, 'logo'));
  await mkdir(path.join(root, 'qr'));
  await sharp('docs/logo.png').flatten(white).jpeg().toFile(path.join(root, 'logo', '1.jpg'));
  await sharp('docs/qr/ex-mug.png').flatten(white).png().toFile(path.join(root, 'qr', '1.png'));
  await writeFile(path.join(root, 'qr', 'broken.jpg'), 'not an image');

  // The same picture, smaller, slightly turned and re-encoded, like a new shot of it.
  const photo = await sharp('docs/logo.png')
    .flatten(white)
    .resize(400)
    .rotate(8, white)
    .jpeg({ quality: 70 })
    .toBuffer();

  const distances = await referenceDistances(photo, ['logo', 'qr', 'missing'], root);
  // One distance per readable reference; the broken file is skipped, not fatal.
  assert.deepEqual(distances.map((item) => item.id).sort(), ['logo', 'qr']);
  const by = Object.fromEntries(distances.map((item) => [item.id, item.distance]));
  assert.ok(by.logo < by.qr, `logo=${by.logo} qr=${by.qr}`);
  assert.equal(pickMatch(distances, 0.4, 0.05), 'logo', `logo=${by.logo} qr=${by.qr}`);
  // An unrelated picture is rejected even when nothing closer exists.
  assert.equal(pickMatch(distances.filter((item) => item.id === 'qr'), 0.4, 0.05), null);
  assert.deepEqual(await referenceDistances(photo, ['missing'], root), []);

  // The dev server evaluates the module again on each request; the model must not load again.
  const model = globalThis.dinov2;
  const again = await import('../src/server/match.ts?again');
  await again.referenceDistances(photo, ['logo'], root);
  assert.ok(model && globalThis.dinov2 === model, 'the model was not kept between evaluations');

  console.log(`match ok: logo=${by.logo.toFixed(3)} qr=${by.qr.toFixed(3)}`);
} finally {
  await rm(root, { recursive: true, force: true });
}
