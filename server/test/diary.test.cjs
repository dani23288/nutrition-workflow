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

function mockSupabase(mock) {
  const calls = [];
  const realFetch = globalThis.fetch;
  const stored = new Map();
  let reservations = 0;
  mock.method(globalThis, 'fetch', async (input, init) => {
    const url = new URL(input);
    if (url.hostname !== 'diary.invalid') return realFetch(input, init);
    calls.push(init.method ?? "GET");
    if (url.pathname.endsWith('/reserve_meal_estimate')) return Response.json(++reservations <= 1);
    if (init.method === 'POST') {
      const { id, owner, items, totals } = JSON.parse(init.body);
      const meal = { id, owner, items, totals, logged_at: '2026-03-29T05:30:00Z' };
      if (stored.has(id)) return Response.json([]);
      stored.set(id, meal);
      return Response.json([meal]);
    }
    assert.equal(url.searchParams.get('owner'), 'eq.test-owner');
    const identifier = url.searchParams.get('id');
    if (identifier) return Response.json([...stored.values()].filter(meal => 'eq.' + meal.id === identifier));
    const [lower, upper] = url.searchParams.getAll('logged_at');
    assert.equal(lower, 'gte.' + start);
    assert.equal(upper, 'lt.' + end);
    return Response.json([...stored.values()].filter(({ logged_at }) =>
      Date.parse(logged_at) >= Date.parse(lower.slice(4)) && Date.parse(logged_at) < Date.parse(upper.slice(3))));
  });
  return { stored, calls };
}

async function setup(context) {
  const { mock } = context;
  const password = 'test-password';
  Object.assign(process.env, {
    GEMINI_API_KEY: 'offline',
    MEAL_OWNER: 'test-owner',
    MEAL_PASSWORD: password,
    SUPABASE_URL: 'https://diary.invalid',
    SUPABASE_SECRET_KEY: 'sb_secret_offline',
    MEAL_DAILY_LIMIT: '1',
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
  const authorization = 'Basic ' + Buffer.from('test-owner:' + password).toString('base64');
  const headers = { authorization, 'Content-Type': 'application/json' };
  const analyze = description => fetch(endpoint + '/extract', {
    method: 'POST', headers, body: JSON.stringify({ text: description }),
  });
  const save = (key, food = item) => fetch(endpoint, {
    method: 'POST', headers: { ...headers, 'Idempotency-Key': key }, body: JSON.stringify({ items: [food] }),
  });
  return { ...db, gemini, save, analyze, endpoint, authorization };
}

test('protects both meal controllers before contacting Supabase', async context => {
  const { endpoint, calls } = await setup(context);
  assert.equal((await fetch(endpoint)).status, 401);
  assert.equal((await fetch(endpoint, { method: 'POST' })).status, 401);
  assert.equal((await fetch(endpoint + '/extract', { method: 'POST' })).status, 401);
  assert.deepEqual(calls, []);
});

test('bad descriptions and rejected photos leave the daily reservation available', async context => {
  const { endpoint, authorization, analyze, calls } = await setup(context);
  assert.equal((await analyze('   ')).status, 400);
  assert.equal((await analyze('a'.repeat(2001))).status, 400);
  const body = new FormData();
  body.append('photo', new Blob(['fake'], { type: 'image/png' }), 'meal.png');
  assert.equal((await fetch(endpoint + '/extract', { method: 'POST', headers: { authorization }, body })).status, 400);
  assert.deepEqual(calls, []);
  assert.equal((await analyze(text)).status, 200);
});

test('stops at quota before a second Gemini call', async context => {
  const { analyze, gemini } = await setup(context);
  assert.equal((await analyze(text)).status, 200);
  assert.equal((await analyze(text)).status, 429);
  assert.equal(gemini.mock.callCount(), 1);
});

test('rejects invalid IDs, negative nutrients and incomplete meals before persistence', async context => {
  const { save, calls } = await setup(context);
  assert.equal((await save('invalid')).status, 400);
  assert.equal((await save(randomUUID(), { ...item, nutritionPer100g: { ...nutritionPer100g, fat: -1 } })).status, 400);
  assert.equal((await save(randomUUID(), { ...item, nutritionPer100g: null })).status, 422);
  assert.deepEqual(calls, []);
});

test('a new save calculates totals with one insert', async context => {
  const { save, calls } = await setup(context);
  const response = await save(randomUUID());
  assert.equal(response.status, 201);
  assert.deepEqual((await response.json()).totals, totals);
  assert.deepEqual(calls, ['POST']);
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

test('a 23-hour local day includes midnight and excludes the next midnight', async context => {
  const { stored, endpoint, authorization } = await setup(context);
  const ids = [Date.parse(start) - 1, Date.parse(start), Date.parse(end) - 1, Date.parse(end)].map(time => {
    const id = randomUUID();
    stored.set(id, { id, items: [item], totals, logged_at: new Date(time).toISOString() });
    return id;
  });
  const response = await fetch(endpoint + '?' + new URLSearchParams({ start, end }), { headers: { authorization } });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual((await response.json()).map(meal => meal.id), ids.slice(1, 3));
});
