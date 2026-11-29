// Run with: npm test
import assert from 'node:assert/strict';

import catalog from '../src/data/catalog.json' with { type: 'json' };
import { distanceM, findMuseum, parseExhibitId, parseQr, pickMatch } from '../src/lib/logic.ts';

const sofia = { latitude: 42.6977, longitude: 23.3219 };
assert.equal(distanceM(sofia, sofia), 0);
// 0.001 degrees of latitude is about 111 m.
assert.ok(Math.abs(distanceM(sofia, { ...sofia, latitude: 42.6987 }) - 111) < 2);

const museums = [
  { id: 'far', lat: 42.699, lng: 23.3219, radiusM: 500 },
  { id: 'near', lat: 42.6978, lng: 23.3219, radiusM: 500 },
];
assert.equal(findMuseum(museums, sofia).id, 'near');
assert.equal(findMuseum(museums, { latitude: 43.2, longitude: 27.9 }), null);

const ids = ['ex-mug', 'ex-watch'];
assert.equal(parseQr('muse:ex-mug', ids), 'ex-mug');
assert.equal(parseQr('muse:ex-unknown', ids), null);
assert.equal(parseQr('https://example.com', ids), null);

assert.equal(parseExhibitId('ex-watch', ids), 'ex-watch');
assert.equal(parseExhibitId('The answer is "ex-mug".', ids), 'ex-mug');
assert.equal(parseExhibitId('<think>maybe ex-watch</think>NONE', ids), null);
assert.equal(parseExhibitId('ex-mug or ex-watch', ids), null);
assert.equal(parseExhibitId('', ids), null);

const near = (id, distance) => ({ id, distance });
// Closest reference photo wins, using each exhibit's best photo.
assert.equal(pickMatch([near('ex-mug', 0.9), near('ex-mug', 0.4), near('ex-watch', 0.6)], 0.75, 0.05), 'ex-mug');
// Too far from everything.
assert.equal(pickMatch([near('ex-mug', 0.8)], 0.75, 0.05), null);
// Two exhibits almost equally close: do not guess.
assert.equal(pickMatch([near('ex-mug', 0.4), near('ex-watch', 0.42)], 0.75, 0.05), null);
assert.equal(pickMatch([], 0.75, 0.05), null);

// The catalog is internally consistent and complete in both languages.
const museumIds = new Set(catalog.museums.map((m) => m.id));
assert.equal(new Set(catalog.exhibits.map((e) => e.id)).size, catalog.exhibits.length);
for (const exhibit of catalog.exhibits) {
  assert.match(exhibit.id, /^ex-[a-z0-9-]+$/);
  assert.ok(museumIds.has(exhibit.museumId), exhibit.id);
  assert.ok(exhibit.visual, exhibit.id);
  for (const field of ['title', 'story', 'facts']) {
    assert.ok(exhibit[field].bg && exhibit[field].en, `${exhibit.id}.${field}`);
  }
}

console.log('logic ok');
