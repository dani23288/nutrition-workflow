const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { NestFactory } = require('@nestjs/core');
const { GeminiClient } = require('../src/extraction/gemini.client');

const nutritionPer100g = { kcal: 120, protein: 8, carbs: 20, fat: 1 };
const item = { name: 'cooked rice', grams: 150, nutritionPer100g };
const totals = { kcal: 180, protein: 12, carbs: 30, fat: 1.5 };
const text = '150 g cooked rice';
const start = '2026-03-28T22:00:00.000Z';
const end = '2026-03-29T21:00:00.000Z';
const ownerName = 'test-owner';
const dailyLimit = 2;

function mockSupabase(mock) {
  const calls = [];
  const realFetch = globalThis.fetch;
  const stored = new Map();
  let reservations = 0;
  mock.method(globalThis, 'fetch', async (input, init) => {
    const url = new URL(input);
    if (url.hostname !== 'diary.invalid') return realFetch(input, init);
    calls.push(init.method ?? "GET");
    if (url.pathname.endsWith('/reserve_meal_estimate')) {
      assert.deepEqual(JSON.parse(init.body), { meal_owner: ownerName, daily_limit: dailyLimit });
      if (reservations >= dailyLimit) return Response.json(false);
      reservations += 1;
      return Response.json(true);
    }
    if (url.pathname.endsWith('/meal_estimate_usage')) {
      assert.equal(init.method ?? 'GET', 'GET');
      assert.equal(url.searchParams.get('owner'), 'eq.' + ownerName);
      assert.equal(url.searchParams.get('utc_day'), 'eq.' + new Date().toISOString().slice(0, 10));
      assert.equal(url.searchParams.get('select'), 'requests');
      return Response.json(reservations ? [{ requests: reservations }] : []);
    }
    if (init.method === 'POST') {
      const { id, owner, items, totals } = JSON.parse(init.body);
      const meal = { id, owner, items, totals, logged_at: '2026-03-29T05:30:00Z' };
      if (stored.has(id)) return Response.json([]);
      stored.set(id, meal);
      return Response.json([meal]);
    }
    assert.equal(url.searchParams.get('owner'), 'eq.' + ownerName);
    const ownerMeals = [...stored.values()].filter(meal => meal.owner === ownerName);
    const identifier = url.searchParams.get('id');
    if (identifier) return Response.json(ownerMeals.filter(meal => 'eq.' + meal.id === identifier));
    const [lower, upper] = url.searchParams.getAll('logged_at');
    assert.equal(lower, 'gte.' + start);
    assert.equal(upper, 'lt.' + end);
    return Response.json(ownerMeals.filter(({ logged_at }) =>
      Date.parse(logged_at) >= Date.parse(lower.slice(4)) && Date.parse(logged_at) < Date.parse(upper.slice(3))));
  });
  return { stored, calls };
}

async function setup(context) {
  const { mock } = context;
  const password = 'test-password';
  Object.assign(process.env, {
    GEMINI_API_KEY: 'offline',
    MEAL_OWNER: ownerName,
    MEAL_PASSWORD: password,
    SUPABASE_URL: 'https://diary.invalid',
    SUPABASE_SECRET_KEY: 'sb_secret_offline',
    MEAL_DAILY_LIMIT: String(dailyLimit),
  });
  const gemini = mock.method(GeminiClient.prototype, 'generate', async () => JSON.stringify({
    items: [{ ...item, originalText: text, amountSource: 'stated', confidence: 'high' }],
  }));
  const db = mockSupabase(mock);
  const { AppModule } = require('../src/app.module');
  const app = await NestFactory.create(AppModule, { logger: false });
  context.after(() => app.close());
  await app.listen(0, '127.0.0.1');
  const endpoint = (await app.getUrl()) + '/api/meals';
  const authorization = 'Basic ' + Buffer.from(ownerName + ':' + password).toString('base64');
  const headers = { authorization, 'Content-Type': 'application/json' };
  const analyze = description => fetch(endpoint + '/extract', {
    method: 'POST', headers, body: JSON.stringify({ text: description }),
  });
  const reanalyze = names => fetch(endpoint + '/reanalyze', {
    method: 'POST', headers, body: JSON.stringify({ names }),
  });
  const quota = () => fetch(endpoint + '/quota', { headers });
  const save = (key, food = item) => fetch(endpoint, {
    method: 'POST', headers: { ...headers, 'Idempotency-Key': key }, body: JSON.stringify({ items: [food] }),
  });
  return { ...db, gemini, save, analyze, reanalyze, quota, endpoint, authorization };
}

test('protects both meal controllers before contacting Supabase', async context => {
  const { endpoint, calls } = await setup(context);
  assert.equal((await fetch(endpoint)).status, 401);
  assert.equal((await fetch(endpoint, { method: 'POST' })).status, 401);
  assert.equal((await fetch(endpoint + '/extract', { method: 'POST' })).status, 401);
  assert.equal((await fetch(endpoint + '/reanalyze', { method: 'POST' })).status, 401);
  assert.equal((await fetch(endpoint + '/quota')).status, 401);
  assert.deepEqual(calls, []);
});

test('bad descriptions, correction names and rejected photos leave the reservation available', async context => {
  const { endpoint, authorization, analyze, reanalyze, calls } = await setup(context);
  assert.equal((await analyze('   ')).status, 400);
  assert.equal((await analyze('a'.repeat(2001))).status, 400);
  for (const names of [[], ['ok', '  '], ['a'.repeat(161)], Array(41).fill('rice')]) {
    assert.equal((await reanalyze(names)).status, 400);
  }
  const body = new FormData();
  body.append('photo', new Blob(['fake'], { type: 'image/png' }), 'meal.png');
  assert.equal((await fetch(endpoint + '/extract', { method: 'POST', headers: { authorization }, body })).status, 400);
  assert.deepEqual(calls, []);
  assert.equal((await analyze(text)).status, 200);
});

test('quota reads are owner scoped and one batch reserves one analysis even for duplicate names', async context => {
  const { analyze, reanalyze, quota, calls, gemini } = await setup(context);
  const initialQuota = await quota();
  assert.equal(initialQuota.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(await initialQuota.json(), { remaining: 2, limit: 2 });
  assert.equal((await analyze(text)).status, 200);
  assert.deepEqual(await (await quota()).json(), { remaining: 1, limit: 2 });

  const names = ['beans', 'tofu', 'beans'];
  const estimates = names.map((_, index) => ({ ...nutritionPer100g, kcal: 100 + index }));
  const items = names.map((name, index) => ({ index, name, nutritionPer100g: estimates[index] }));
  gemini.mock.mockImplementationOnce(async () => JSON.stringify({ items: items.toReversed() }));
  const correction = await reanalyze(names);
  assert.equal(correction.status, 200);
  assert.deepEqual(await correction.json(), { nutritionPer100g: estimates });
  assert.deepEqual(await (await quota()).json(), { remaining: 0, limit: 2 });
  assert.deepEqual(calls, ['GET', 'POST', 'GET', 'POST', 'GET']);
  assert.equal((await reanalyze(['lentils'])).status, 429);
  assert.equal(gemini.mock.callCount(), 2);
});

test('an incomplete provider reply still uses one reservation', async context => {
  const { reanalyze, quota, gemini, calls } = await setup(context);
  gemini.mock.mockImplementationOnce(async () => JSON.stringify({ items: [] }));
  assert.equal((await reanalyze(['tofu'])).status, 502);
  assert.deepEqual(await (await quota()).json(), { remaining: 1, limit: 2 });
  assert.deepEqual(calls, ['POST', 'GET']);
  assert.equal(gemini.mock.callCount(), 1);
});

test('stops at quota before another Gemini call', async context => {
  const { analyze, gemini } = await setup(context);
  assert.equal((await analyze(text)).status, 200);
  assert.equal((await analyze(text)).status, 200);
  assert.equal((await analyze(text)).status, 429);
  assert.equal(gemini.mock.callCount(), 2);
});

test('rejects invalid IDs, negative nutrients and incomplete meals before persistence', async context => {
  const { save, calls } = await setup(context);
  assert.equal((await save('invalid')).status, 400);
  assert.equal((await save(randomUUID(), { ...item, nutritionPer100g: { ...nutritionPer100g, fat: -1 } })).status, 400);
  assert.equal((await save(randomUUID(), { ...item, nutritionPer100g: null })).status, 422);
  assert.deepEqual(calls, []);
});

test('a new save calculates totals and inserts under the authenticated owner', async context => {
  const { save, calls, stored } = await setup(context);
  const id = randomUUID();
  const response = await save(id);
  assert.equal(response.status, 201);
  assert.deepEqual((await response.json()).totals, totals);
  assert.deepEqual(calls, ['POST']);
  assert.equal(stored.get(id).owner, ownerName);
});

test('saves reject photo data and caller-supplied ownership before persistence', async context => {
  const { endpoint, authorization, calls } = await setup(context);
  const photo = 'data:image/png;base64,cGhvdG8=';
  for (const meal of [{ items: [item], photo }, { items: [{ ...item, photo }] }, { items: [item], owner: 'other-owner' }]) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { authorization, 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
      body: JSON.stringify(meal),
    });
    assert.equal(response.status, 400);
  }
  assert.deepEqual(calls, []);
});

test('valid retries return the first insert even with changed amounts, incomplete retries fail validation', async context => {
  const { save, stored, calls } = await setup(context);
  const id = randomUUID();
  const original = await (await save(id)).json();
  assert.equal(original.id, id);
  assert.deepEqual(await (await save(id, { ...item, grams: 300 })).json(), original);
  assert.equal((await save(id, { ...item, grams: null })).status, 422);
  assert.equal(stored.size, 1);
  assert.deepEqual(calls, ['POST', 'POST', 'GET']);
});

test('a 23-hour local day includes only the owner’s meals between the local midnights', async context => {
  const { stored, endpoint, authorization } = await setup(context);
  const ids = [Date.parse(start) - 1, Date.parse(start), Date.parse(end) - 1, Date.parse(end)].map(time => {
    const id = randomUUID();
    stored.set(id, { id, owner: ownerName, items: [item], totals, logged_at: new Date(time).toISOString() });
    return id;
  });
  const otherId = randomUUID();
  stored.set(otherId, {
    id: otherId, owner: 'other-owner', items: [item], totals, logged_at: start,
  });
  const response = await fetch(endpoint + '?' + new URLSearchParams({ start, end }), { headers: { authorization } });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual((await response.json()).map(meal => meal.id), ids.slice(1, 3));
});
