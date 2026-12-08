import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';
import { seedLocations } from '../src/data/locations.js';
import { createMemoryRepo } from '../src/repositories/memoryRepo.js';

// Fake auth: tokens "alice" and "bob" are valid users.
const users = { alice: { id: 'a1111111-0000-0000-0000-000000000000' }, bob: { id: 'b2222222-0000-0000-0000-000000000000' } };
const verifyToken = async (t) => users[t] ?? null;
const historicReviewId = 'c1111111-0000-0000-0000-000000000000';

let server;
let base;

before(async () => {
  const repo = createMemoryRepo({
    locations: seedLocations,
    usernames: { [users.alice.id]: 'alice', [users.bob.id]: 'bob' },
    reviews: [{
      id: historicReviewId, location_id: 'undergrad-library', user_id: users.bob.id,
      rating: 4, noise: 3, outlets: 4, wifi: 4, seating: 2, body: 'Historical review from before closure.',
      created_at: '2022-05-01T12:00:00Z', updated_at: '2022-05-01T12:00:00Z',
    }],
  });
  server = createApp({ repo, verifyToken }).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://localhost:${server.address().port}/api`;
});
after(() => server.close());

const call = async (path, { token, method = 'GET', body } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = res.status === 204 ? null : await res.json();
  return { status: res.status, json };
};

const review = { rating: 5, noise: 1, outlets: 4, wifi: 5, seating: 3, body: 'Silent floor is great.' };

test('lists and filters locations', async () => {
  const { status, json } = await call('/locations?category=library&sort=quiet&hour=14');
  assert.equal(status, 200);
  assert.ok(json.data.length > 0);
  assert.ok(json.data.every((l) => l.category === 'library'));
  assert.equal(json.meta.hour, 14);
});

test('400 on invalid filters, 404 on unknown spot', async () => {
  assert.equal((await call('/locations?noiseMax=11')).status, 400);
  assert.equal((await call('/locations/nope')).status, 404);
  assert.equal((await call('/nope')).status, 404);
});

test('writing a review requires login', async () => {
  assert.equal((await call('/locations/grainger-library/reviews', { method: 'POST', body: review })).status, 401);
  assert.equal((await call('/locations/grainger-library/reviews', { method: 'POST', body: review, token: 'mallory' })).status, 401);
});

test('schedule endpoint is public, validates queries, and respects archived locations', async () => {
  const result = await call('/locations/cif/schedule?date=2026-12-08&time=12:00');
  assert.equal(result.status, 200);
  assert.equal(result.json.data.timeZone, 'America/Chicago');
  assert.equal(result.json.data.date, '2026-12-08');
  assert.equal((await call('/locations/cif/schedule?date=2026-02-30')).status, 400);
  assert.equal((await call('/locations/cif/schedule?time=24:00')).status, 400);
  assert.equal((await call('/locations/nope/schedule')).status, 404);
  assert.equal((await call('/locations/undergrad-library/schedule')).status, 409);
});

test('archived locations retain detail/history but reject new reviews', async () => {
  const list = await call('/locations');
  assert.ok(!list.json.data.some((l) => l.id === 'undergrad-library'));
  assert.equal(list.json.meta.total, seedLocations.length - 1);
  const detail = await call('/locations/undergrad-library');
  assert.equal(detail.status, 200);
  assert.equal(detail.json.data.archived, true);
  assert.equal(detail.json.data.reviewCount, 1);
  assert.equal((await call('/locations/undergrad-library/reviews')).json.data[0].id, historicReviewId);
  assert.equal((await call('/locations/undergrad-library/reviews', { method: 'POST', body: review, token: 'alice' })).status, 409);
});

test('owners retain control of archived review history', async () => {
  const mine = await call('/me/reviews', { token: 'bob' });
  assert.ok(mine.json.data.some((r) => r.id === historicReviewId));
  assert.equal((await call(`/reviews/${historicReviewId}`, { method: 'PUT', body: review, token: 'alice' })).status, 403);
  assert.equal((await call(`/reviews/${historicReviewId}`, { method: 'PUT', body: review, token: 'bob' })).status, 200);
  assert.equal((await call(`/reviews/${historicReviewId}`, { method: 'DELETE', token: 'alice' })).status, 403);
  assert.equal((await call(`/reviews/${historicReviewId}`, { method: 'DELETE', token: 'bob' })).status, 204);
});

test('review lifecycle: create, duplicate, edit, ownership, delete', async () => {
  const created = await call('/locations/grainger-library/reviews', { method: 'POST', body: review, token: 'alice' });
  assert.equal(created.status, 201);
  assert.equal(created.json.data.username, 'alice');
  const id = created.json.data.id;

  const dup = await call('/locations/grainger-library/reviews', { method: 'POST', body: review, token: 'alice' });
  assert.equal(dup.status, 409);

  const bad = await call('/locations/grainger-library/reviews', { method: 'POST', body: { ...review, rating: 0 }, token: 'bob' });
  assert.equal(bad.status, 400);

  const spot = await call('/locations/grainger-library');
  assert.equal(spot.json.data.reviewCount, 1);
  assert.equal(spot.json.data.rating, 5);
  assert.equal(spot.json.data.noise, 1);

  assert.equal((await call(`/reviews/${id}`, { method: 'PUT', body: review, token: 'bob' })).status, 403);
  const edited = await call(`/reviews/${id}`, { method: 'PUT', body: { ...review, rating: 3 }, token: 'alice' });
  assert.equal(edited.status, 200);
  assert.equal(edited.json.data.rating, 3);

  const mine = await call('/me/reviews', { token: 'alice' });
  assert.equal(mine.json.data.length, 1);
  assert.equal(mine.json.data[0].locationName, 'Grainger Engineering Library');

  assert.equal((await call(`/reviews/${id}`, { method: 'DELETE', token: 'bob' })).status, 403);
  assert.equal((await call(`/reviews/${id}`, { method: 'DELETE', token: 'alice' })).status, 204);
  assert.equal((await call('/locations/grainger-library/reviews')).json.data.length, 0);
});
