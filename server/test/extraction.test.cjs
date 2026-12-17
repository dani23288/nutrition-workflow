const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { json } = require('node:stream/consumers');
const { NestFactory } = require('@nestjs/core');
const { environment } = require('../src/environment');
const { providerException } = require('../src/extraction/extraction.errors');
const { calculateNutrition } = require('../../shared/nutrition/nutrition.utils');

// Exercise the real SDK serialization and HTTP error handling without using quota.
let app;
let endpoint;
let reply;
const requests = [];
let requestUrl;
const ricePortion = { kcal: 180, protein: 12, carbs: 30, fat: 1.5 };
const provider = createServer(async (req, res) => {
  requestUrl = req.url;
  requests.push(await json(req));
  res.writeHead(reply.status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(reply.body));
});

before(async () => {
  // Keep the offline extraction suite independent of a developer's diary setup.
  for (const key of ['MEAL_OWNER', 'MEAL_PASSWORD', 'SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'PUBLIC_DEPLOYMENT']) {
    process.env[key] = key === 'PUBLIC_DEPLOYMENT' ? 'false' : '';
  }
  // Point the SDK at our local HTTP server before Nest creates ExtractionService.
  // This lets each test choose Gemini's reply and inspect the outgoing request.
  await new Promise(resolve => provider.listen(0, '127.0.0.1', resolve));
  process.env.GOOGLE_GEMINI_BASE_URL = 'http://127.0.0.1:' + provider.address().port;
  process.env.GEMINI_API_KEY = 'offline-test';
  process.env.GEMINI_MODEL = 'gemini-test-model';
  process.env.GEMINI_TIMEOUT_MS = '5000';
  const { AppModule } = require('../src/app.module');
  app = await NestFactory.create(AppModule, { logger: false });
  await app.listen(0, '127.0.0.1');
  endpoint = (await app.getUrl()) + '/api/meals/extract';
});

after(async () => {
  await app?.close();
  provider.close();
});

function respondWith(text) {
  reply = { status: 200, body: { candidates: [{ content: { parts: [{ text }] } }] } };
}

function describeMeal(text) {
  return fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
}

function reanalyzeFoods(names) {
  return fetch(endpoint.replace('/extract', '/reanalyze'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ names }),
  });
}

function upload(bytes, { name = 'meal.png', type = 'image/png', text } = {}) {
  const body = new FormData();
  body.append('photo', new Blob([bytes], { type }), name);
  if (text) body.append('text', text);
  return fetch(endpoint, { method: 'POST', body });
}

// A one-pixel PNG exercises file detection and transport. Recognition needs a live photo test.
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
// A real JPEG with a JFIF header must still work when named .jpg or .jpeg.
const jpeg = Buffer.from(
  '/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQ' +
  'ERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQU' +
  'FBQUFBQUFBQUFBQUFBT/wAARCAABAAEDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAA' +
  'AgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6' +
  'Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXG' +
  'x8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREA' +
  'AgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5' +
  'OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPE' +
  'xcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD8qqKKKAP/2Q==',
  'base64',
);
const rice = { name: 'cooked rice', originalText: '150 g cooked rice', grams: 150,
  amountSource: 'stated', confidence: 'high',
  nutritionPer100g: { kcal: 120, protein: 8, carbs: 20, fat: 1 } };

test('validates model and timeout settings at startup', () => {
  assert.equal(environment.parse({ GEMINI_TIMEOUT_MS: '5000' }).GEMINI_TIMEOUT_MS, 5000);
  assert.equal(environment.safeParse({ GEMINI_TIMEOUT_MS: '-1' }).success, false);
  assert.equal(environment.safeParse({ GEMINI_MODEL: ' ' }).success, false);
});

test('retains Hebrew, mixed and English phrases and flags missing amounts', async () => {
  const items = [
    { name: 'eggs', originalText: 'שתי ביצים', grams: 100, amountSource: 'estimated', confidence: 'medium', nutritionPer100g: null },
    { name: 'avocado', originalText: 'חצי avocado', grams: 70, amountSource: 'estimated', confidence: 'low', nutritionPer100g: null },
    rice,
    { name: 'salad', originalText: 'סלט', grams: null, amountSource: 'unknown', confidence: 'low', nutritionPer100g: null },
  ];
  const text = items.map(food => food.originalText).join(', ');
  respondWith(JSON.stringify({ items }));
  const response = await describeMeal(text);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.deepEqual(result.items.map(food => food.needsClarification), [false, true, false, true]);
  assert.deepEqual(result.items.map(food => food.clarificationQuestion), [
    null, 'Does 70 g of avocado look right?', null, 'How many grams of salad did you have?',
  ]);
  assert.deepEqual(result.items.map(({ needsClarification, clarificationQuestion, nutrition, ...food }) => food), items);
  assert.deepEqual(result.items[2].nutrition, ricePortion);
  assert.equal(result.items[0].nutrition, null);
  assert.equal(result.totals, null);
  const request = requests.at(-1);
  assert.match(requestUrl, /models\/gemini-test-model:generateContent/);
  assert.equal(request.contents[0].parts[0].text, text);
  assert.equal(request.generationConfig.responseMimeType, 'application/json');
  assert.equal(request.generationConfig.responseJsonSchema.properties.items.type, 'array');
  assert.equal(request.generationConfig.responseJsonSchema.properties.items.maxItems, undefined);
});

test('sends the image inline and only accepts inferred or unknown photo amounts', async () => {
  const item = { ...rice, originalText: null, amountSource: 'estimated' };
  const unknown = { ...item, name: 'tofu', grams: null, amountSource: 'unknown' };
  respondWith(JSON.stringify({ items: [item, unknown] }));
  const response = await upload(png);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.deepEqual(result.items.map(food => food.needsClarification), [false, true]);
  assert.deepEqual(result.items.map(food => food.clarificationQuestion), [
    null, 'How many grams of tofu did you have?',
  ]);
  assert.deepEqual(result.items[0].nutrition, ricePortion);
  assert.equal(result.items[1].nutrition, null);
  assert.equal(result.totals, null);
  assert.deepEqual(requests.at(-1).contents[0].parts[0].inlineData,
    { data: png.toString('base64'), mimeType: 'image/png' });
  respondWith(JSON.stringify({ items: [{ ...item, amountSource: 'stated' }] }));
  assert.equal((await upload(png)).status, 502);
});

test('invalid, oversized and ambiguous inputs never reach Gemini', async () => {
  const count = requests.length;
  for (const text of ['', '   ', 'x'.repeat(2001), 5]) {
    assert.equal((await describeMeal(text)).status, 400);
  }
  assert.equal((await upload('fake PNG')).status, 400);
  assert.equal((await upload(png, { text: 'rice' })).status, 400);
  assert.equal((await upload(Buffer.alloc(8 * 1024 * 1024 + 1))).status, 413);
  assert.equal(requests.length, count);
});

test('blocks unlisted extensions and mismatched image types before calling Gemini', async () => {
  const count = requests.length;
  respondWith('{"items":[]}');
  for (const name of ['meal.jfif', 'meal.jifjif', 'meal.jpg.exe', 'meal.gif', 'meal']) {
    const response = await upload(jpeg, { name, type: 'image/jpeg' });
    assert.equal(response.status, 400, name);
  }
  assert.equal((await upload(png, { name: 'meal.jpg', type: 'image/jpeg' })).status, 400);
  assert.equal((await upload(png, { type: 'image/jpeg' })).status, 400);
  assert.equal(requests.length, count);
});

test('accepts JPEG bytes under supported extensions regardless of case', async () => {
  respondWith(JSON.stringify({ items: [{ ...rice, originalText: null, amountSource: 'estimated' }] }));
  for (const name of ['meal.JPG', 'dinner.1.jpeg']) {
    assert.equal((await upload(jpeg, { name, type: 'image/jpeg' })).status, 200);
  }
});

test('rejects malformed, contradictory or ungrounded responses', async () => {
  respondWith(JSON.stringify({ items: Array(41).fill(rice) }));
  assert.equal((await describeMeal(rice.originalText)).status, 502);
  for (const text of ['{', '{}', ...[
    { grams: -1 }, { grams: null }, { amountSource: 'unknown' },
    { name: ' ' }, { originalText: 'potatoes' }, { confidence: 'certain' },
    { nutritionPer100g: { ...rice.nutritionPer100g, kcal: -1 } },
    { nutritionPer100g: { ...rice.nutritionPer100g, fat: '1' } },
    { nutritionPer100g: { kcal: 120 } },
  ].map(fields => JSON.stringify({ items: [{ ...rice, ...fields }] }))]) {
    respondWith(text);
    assert.equal((await describeMeal(rice.originalText)).status, 502);
  }
  respondWith('{"items":[]}');
  assert.equal((await describeMeal('a blue car')).status, 422);
});

test('maps provider failures to safe HTTP errors', async () => {
  for (const [status, expected] of [[401, 503], [403, 503], [500, 502], [504, 504]]) {
    reply = { status, body: { error: { code: status, message: 'private detail' } } };
    const response = await describeMeal('rice');
    assert.equal(response.status, expected);
    assert.doesNotMatch(await response.text(), /private detail/);
  }
  assert.equal(providerException(new Error('aborted'), true).getStatus(), 504);
});

test('stops at quota and hides provider details', async () => {
  const count = requests.length;
  reply = { status: 429, body: { error: { code: 429, message: 'private detail' } } };
  const response = await describeMeal('שתי ביצים');
  assert.equal(response.status, 429);
  assert.doesNotMatch(await response.text(), /private detail|offline-test/);
  assert.equal(requests.length, count + 1);
});

test('returns the complete meal estimate with one Gemini call', async () => {
  const count = requests.length;
  respondWith(JSON.stringify({ items: [rice] }));
  const response = await describeMeal(rice.originalText);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.deepEqual(result.items[0].nutritionPer100g, rice.nutritionPer100g);
  assert.deepEqual(result.totals, ricePortion);
  assert.equal(requests.length, count + 1);
});

test('batches only indexed names and rejects mismatched, partial or ambiguous corrections', async () => {
  const names = ['cooked rice', 'black beans', 'cooked rice'];
  const entries = names.map((name, index) => ({ index, name }));
  const items = entries.map(entry => ({ ...entry, nutritionPer100g: rice.nutritionPer100g }));
  const count = requests.length;
  respondWith(JSON.stringify({ items: items.toReversed() }));
  const response = await reanalyzeFoods(names);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { nutritionPer100g: items.map(food => food.nutritionPer100g) });
  assert.equal(requests.length, count + 1);
  const request = requests.at(-1);
  assert.deepEqual(JSON.parse(request.contents[0].parts[0].text), entries);
  assert.equal(request.generationConfig.responseJsonSchema.properties.items.type, 'array');

  for (const food of [items[0], { ...items[2], name: 'wrong food' }, { ...items[2], nutritionPer100g: null }]) {
    respondWith(JSON.stringify({ items: [items[0], items[1], food] }));
    assert.equal((await reanalyzeFoods(names)).status, 502);
  }
  respondWith(JSON.stringify({ items: items.slice(0, 2) }));
  assert.equal((await reanalyzeFoods(names)).status, 502);
});

test('scales portion edits and keeps genuine zero values while withholding incomplete totals', () => {
  const item = { ...rice, grams: 50, nutritionPer100g: { ...rice.nutritionPer100g, fat: 0 } };
  assert.deepEqual(calculateNutrition([item]).totals, { kcal: 60, protein: 4, carbs: 10, fat: 0 });
  for (const incomplete of [{ grams: null }, { nutritionPer100g: null }]) {
    const estimate = calculateNutrition([item, { ...item, ...incomplete }]);
    assert.equal(estimate.items[1].nutrition, null);
    assert.equal(estimate.totals, null);
  }
});

test('local mode explicitly indicates a disabled diary', async () => {
  const response = await fetch(endpoint.replace('/extract', ''));
  assert.equal(response.status, 404);
  assert.equal((await response.json()).code, 'DIARY_DISABLED');
});
