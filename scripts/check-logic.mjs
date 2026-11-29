// Run with: npm test
import assert from 'node:assert/strict';

import catalog from '../src/data/catalog.json' with { type: 'json' };
import { ApiError, formErrors, request } from '../src/lib/laravel-api.ts';
import { distanceM, findMuseum, isWebUrl, museumRows, parseQr, pickMatch, pickVoice, textLanguage } from '../src/lib/logic.ts';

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

const near = (id, distance) => ({ id, distance });
// Closest reference photo wins, using each exhibit's best photo.
assert.equal(pickMatch([near('ex-mug', 0.9), near('ex-mug', 0.4), near('ex-watch', 0.6)], 0.75, 0.05), 'ex-mug');
// Too far from everything.
assert.equal(pickMatch([near('ex-mug', 0.8)], 0.75, 0.05), null);
// Two exhibits almost equally close: do not guess.
assert.equal(pickMatch([near('ex-mug', 0.4), near('ex-watch', 0.42)], 0.75, 0.05), null);
assert.equal(pickMatch([], 0.75, 0.05), null);

// Museums are listed under one header per country and one per city.
const cities = [
  { country: 'BG', city: 'Sofia', museums: [{ id: 1 }, { id: 2 }] },
  { country: 'BG', city: 'Varna', museums: [] },
  { country: null, city: null, museums: [{ id: 3 }] },
];
assert.deepEqual(
  museumRows(cities, '?').map((row) => row.title ?? row.museum.id),
  ['BG', 'Sofia', 1, 2, 'Varna', '?', '?', 3]
);

// Only web links from the server are opened, and the voice matches the text's alphabet.
assert.ok(isWebUrl('https://naim.bg'));
assert.ok(!isWebUrl('javascript:alert(1)'));
assert.ok(!isWebUrl(null));
assert.equal(textLanguage('Златен ритон'), 'bg-BG');
assert.equal(textLanguage('Golden rhyton'), 'en-US');

// The guide uses an Enhanced voice of the text's language when one is installed.
const voice = (identifier, language, quality = 'Default') => ({ identifier, language, quality });
const installed = [voice('en', 'en-US', 'Enhanced'), voice('daria', 'bg-BG'), voice('daria+', 'bg-BG', 'Enhanced')];
assert.equal(pickVoice(installed, 'bg-BG'), 'daria+');
assert.equal(pickVoice(installed.slice(0, 2), 'bg-BG'), 'daria');
assert.equal(pickVoice(installed.slice(0, 1), 'bg-BG'), undefined);

// The catalog is internally consistent and complete in both languages.
const museumIds = new Set(catalog.museums.map((m) => m.id));
assert.equal(new Set(catalog.exhibits.map((e) => e.id)).size, catalog.exhibits.length);
for (const exhibit of catalog.exhibits) {
  assert.match(exhibit.id, /^ex-[a-z0-9-]+$/);
  assert.ok(museumIds.has(exhibit.museumId), exhibit.id);
  for (const field of ['title', 'story', 'facts']) {
    assert.ok(exhibit[field].bg && exhibit[field].en, `${exhibit.id}.${field}`);
  }
}

// Account API client, against a stubbed server.
let sent;
const reply = (status, body, headers) => {
  globalThis.fetch = async (url, init) => {
    sent = { url, ...init };
    return new Response(body === undefined ? null : body, { status, headers });
  };
};

reply(201, '{"token":"1|abc"}');
assert.deepEqual(await request('POST', '/tokens', { body: { email: 'a@b.c' } }), { token: '1|abc' });
assert.equal(sent.url, 'http://localhost:8000/api/tokens');
assert.equal(sent.headers.Accept, 'application/json');
assert.equal(sent.headers['Content-Type'], 'application/json');
assert.equal(sent.headers.Authorization, undefined);

reply(204);
assert.equal(await request('DELETE', '/tokens/current', { token: '1|abc' }), undefined);
assert.equal(sent.headers.Authorization, 'Bearer 1|abc');
assert.equal(sent.headers['Content-Type'], undefined);

const failure = () => request('POST', '/tokens', { body: {} }).then(assert.fail, (error) => error);
const text = { offline: 'offline', tooMany: 'wait {s}' };

reply(422, '{"message":"bad","errors":{"email":["bad email"]}}');
assert.deepEqual(formErrors(await failure(), text), { email: ['bad email'] });
reply(429, '{"message":"Too Many Attempts."}', { 'Retry-After': '42' });
assert.deepEqual(formErrors(await failure(), text), { '': ['wait 42'] });
reply(500, '<html>oops</html>');
assert.equal((await failure()).status, 500);
reply(200, '<html>wrong server</html>');
assert.ok((await failure()) instanceof ApiError);
assert.deepEqual(formErrors(new TypeError('Network request failed'), text), { '': ['offline'] });

console.log('logic ok');
