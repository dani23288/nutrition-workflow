const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('../src/main');

// Exercise the real SDK serialization and HTTP error handling without using quota.
let app;
let endpoint;
let reply;
const requests = [];
const provider = createServer(async (req, res) => {
  let body = '';
  req.setEncoding('utf8');
  for await (const chunk of req) body += chunk;
  requests.push(JSON.parse(body));
  res.writeHead(reply.status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(reply.body));
});

before(async () => {
  // Point the SDK at our local HTTP server before Nest creates ExtractionService.
  // This lets each test choose Gemini's reply and inspect the outgoing request.
  await new Promise(resolve => provider.listen(0, '127.0.0.1', resolve));
  process.env.GOOGLE_GEMINI_BASE_URL = 'http://127.0.0.1:' + provider.address().port;
  process.env.GEMINI_API_KEY = 'offline-test';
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

function upload(bytes, text) {
  const body = new FormData();
  body.append('photo', new Blob([bytes], { type: 'image/png' }), 'meal.png');
  if (text) body.append('text', text);
  return fetch(endpoint, { method: 'POST', body });
}

// A one-pixel PNG exercises file detection and transport. Recognition needs a live photo test.
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
const rice = { name: 'cooked rice', originalText: '150 g cooked rice', grams: 150,
  amountSource: 'stated', confidence: 'high' };

test('retains Hebrew, mixed and English phrases and flags missing amounts', async () => {
  const items = [
    { name: 'eggs', originalText: 'שתי ביצים', grams: 100, amountSource: 'estimated', confidence: 'medium' },
    { name: 'avocado', originalText: 'חצי avocado', grams: 70, amountSource: 'estimated', confidence: 'low' },
    rice,
    { name: 'salad', originalText: 'סלט', grams: null, amountSource: 'unknown', confidence: 'low' },
  ];
  const text = items.map(food => food.originalText).join(', ');
  respondWith(JSON.stringify({ items }));
  const response = await describeMeal(text);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.deepEqual(result.items.map(food => food.needsClarification), [false, true, false, true]);
  assert.deepEqual(result.items.map(({ needsClarification, ...food }) => food), items);
  const request = requests.at(-1);
  assert.equal(request.contents[0].parts[0].text, text);
  assert.equal(request.generationConfig.responseMimeType, 'application/json');
  assert.equal(request.generationConfig.responseJsonSchema.properties.items.type, 'array');
});

test('sends the image inline and only accepts inferred or unknown photo amounts', async () => {
  const item = { ...rice, originalText: null, amountSource: 'estimated' };
  respondWith(JSON.stringify({ items: [item] }));
  const response = await upload(png);
  assert.equal(response.status, 200);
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
  assert.equal((await upload(png, 'rice')).status, 400);
  assert.equal((await upload(Buffer.alloc(8 * 1024 * 1024 + 1))).status, 413);
  assert.equal(requests.length, count);
});

test('rejects malformed, contradictory or ungrounded responses', async () => {
  for (const text of ['{', '{}', ...[
    { grams: -1 }, { grams: null }, { amountSource: 'unknown' },
    { name: ' ' }, { originalText: 'potatoes' }, { confidence: 'certain' },
  ].map(fields => JSON.stringify({ items: [{ ...rice, ...fields }] }))]) {
    respondWith(text);
    assert.equal((await describeMeal(rice.originalText)).status, 502);
  }
  respondWith('{"items":[]}');
  assert.equal((await describeMeal('a blue car')).status, 422);
});

test('stops at quota and hides provider details', async () => {
  const count = requests.length;
  reply = { status: 429, body: { error: { code: 429, message: 'private detail' } } };
  const response = await describeMeal('שתי ביצים');
  assert.equal(response.status, 429);
  assert.doesNotMatch(await response.text(), /private detail|offline-test/);
  assert.equal(requests.length, count + 1);
});
