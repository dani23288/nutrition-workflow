import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';
import { act, createElement } from 'react';

const { window } = new JSDOM('<div id="root"></div>', { pretendToBeVisual: true });
const { document, FormData, Event } = window;
Object.assign(globalThis, { window, document, FormData, IS_REACT_ACT_ENVIRONMENT: true });
const { createRoot } = await import('react-dom/client');
let vite;
let App;
before(async () => {
  vite = await createServer({ server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true } });
  ({ App } = await vite.ssrLoadModule('/src/App.tsx'));
});
after(async () => {
  await vite.close();
  window.close();
});

const totals = { kcal: 100, protein: 10, carbs: 15, fat: 0 };
const item = {
  name: 'rice', grams: 100, originalText: 'rice', amountSource: 'estimated', confidence: 'high',
  nutritionPer100g: totals, nutrition: totals, needsClarification: false, clarificationQuestion: null,
};
const find = selector => document.querySelector(selector);
const button = label => [...document.querySelectorAll('button')].find(node => node.textContent.startsWith(label));
const click = label => act(async () => button(label).click());

async function render(context, respond) {
  context.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url === '/api/health') return Response.json({ status: 'ok' });
    if (url.endsWith('/extract')) return Response.json({ items: [item], totals });
    return respond(url, init);
  });
  const root = createRoot(find('#root'));
  context.after(() => act(async () => root.unmount()));
  await act(async () => root.render(createElement(App)));
}

function signIn() {
  find('[name=owner]').value = 'owner';
  find('[name=password]').value = 'password';
  return click('Sign in');
}

function diary(init) {
  return init.headers.has('authorization') ? Response.json([]) : Response.json({}, { status: 401 });
}

test('mobile sign-in preserves case and password whitespace and trims the owner', async context => {
  const attempts = [];
  await render(context, (_, init) => {
    const header = init.headers.get('authorization');
    if (header) attempts.push(header);
    return Response.json({}, { status: 401 });
  });
  const owner = find('[name=owner]');
  assert.equal(owner.getAttribute('autocapitalize'), 'none');
  assert.equal(owner.getAttribute('autocorrect'), 'off');
  assert.equal(owner.getAttribute('spellcheck'), 'false');
  owner.value = ' Alice ';
  find('[name=password]').value = ' Password ';
  await click('Sign in');
  assert.deepEqual(attempts, ['Basic ' + btoa('Alice: Password ')]);
  assert.match(find('[role=alert]').textContent, /capitalization/);
});

test('a failed initial load offers a retry and restores sign-in', async context => {
  let calls = 0;
  await render(context, (_, init) => {
    if (++calls === 1) throw new TypeError('offline');
    if (calls === 2) return Response.json({}, { status: 503 });
    return diary(init);
  });
  await click('Retry loading meals');
  await click('Retry loading meals');
  await signIn();
  assert.ok(button('Sign out'));
});

test('disabled diary leaves local analysis available', async context => {
  await render(context, () => Response.json({ code: 'DIARY_DISABLED' }, { status: 404 }));
  assert.equal(find('.diary'), null);
  assert.ok(find('textarea:enabled'));
});

test('pending save locks input and a timeout after commit retries the original key and body', async context => {
  const committed = new Map();
  const requests = [];
  let timeout;
  await render(context, (_, init) => {
    if (init.method !== 'POST') return diary(init);
    const id = init.headers.get('Idempotency-Key');
    requests.push({ id, body: init.body });
    if (!committed.has(id)) committed.set(id, { id, items: [item], totals, logged_at: new Date().toISOString() });
    if (requests.length === 1) return new Promise((_, reject) => { timeout = reject; });
    return Response.json(committed.get(id), { status: 201 });
  });
  await signIn();
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
    setter.call(find('textarea'), 'rice');
    find('textarea').dispatchEvent(new Event('input', { bubbles: true }));
  });
  await click('Analyze description');
  await click('Confirm and save');
  for (const control of [find('textarea'), find('[type=number]'), button('Photo'),
    button('Analyze description'), button('Close review'), button('Sign out')]) {
    assert.ok(control.matches(':disabled'));
  }
  await click('Photo');
  assert.equal(find('textarea').value, 'rice');
  await act(async () => timeout(new DOMException('timeout', 'TimeoutError')));
  assert.ok(find('textarea:disabled'));
  await click('Retry save');
  assert.equal(requests.length, 2);
  assert.deepEqual(requests[0], requests[1]);
  assert.equal(committed.size, 1);
  assert.match(document.body.textContent, /Meal saved/);
  assert.ok(find('textarea:enabled'));
});

for (const trigger of ['timer', 'visibilitychange']) {
  test('reloads the new local day on ' + trigger, async context => {
    const now = new Date(2026, 2, 28, 23, 59, 59);
    context.mock.timers.enable({ apis: ['Date'], now: now.getTime() });
    let wake;
    context.mock.method(window, 'setTimeout', (callback, delay) => {
      if (delay === 1000) wake = callback;
      return 1;
    });
    const days = [];
    await render(context, (url, init) => {
      if (init.headers.has('authorization')) days.push(new URL(url, 'http://localhost').searchParams);
      return diary(init);
    });
    await signIn();
    context.mock.timers.tick(1001);
    await act(async () => {
      if (trigger === 'timer') wake();
      else document.dispatchEvent(new Event('visibilitychange'));
    });
    assert.equal(days.length, 2);
    assert.equal(days[0].get('end'), days[1].get('start'));
  });
}


test('sign out remains available when the new day cannot load', async context => {
  const now = new Date(2026, 2, 28, 12);
  context.mock.timers.enable({ apis: ['Date'], now: now.getTime() });
  let loaded = false;
  await render(context, (_, init) => {
    if (loaded) return Response.json({}, { status: 503 });
    loaded = init.headers.has('authorization');
    return diary(init);
  });
  await signIn();
  context.mock.timers.tick(24 * 60 * 60 * 1000);
  await act(async () => document.dispatchEvent(new Event('visibilitychange')));
  assert.ok(button('Retry loading meals'));
  await click('Sign out');
  assert.ok(button('Sign in'));
  assert.equal(button('Retry loading meals'), undefined);
});
