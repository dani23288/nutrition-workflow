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

async function render(context, respond, {
  analyze = () => Response.json({ items: [item], totals }),
  reanalyze = () => assert.fail('Unexpected re-analysis'),
  quota = () => Response.json({ remaining: 20, limit: 20 }),
} = {}) {
  context.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url === '/api/health') return Response.json({ status: 'ok' });
    if (url.endsWith('/extract')) return analyze(init);
    if (url.endsWith('/reanalyze')) return reanalyze(init);
    if (url.endsWith('/quota')) return quota(init);
    return respond(url, init);
  });
  const root = createRoot(find('#root'));
  context.after(() => act(async () => root.unmount()));
  await act(async () => root.render(createElement(App)));
}

function edit(selector, value) {
  return act(async () => {
    const field = find(selector);
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

function signIn() {
  find('[name=owner]').value = 'owner';
  find('[name=password]').value = 'password';
  return click('Sign in');
}

function diary(init) {
  return init.headers.has('authorization') ? Response.json([]) : Response.json({}, { status: 401 });
}

function recordSaves(saves) {
  return (_, init) => {
    if (init.method !== 'POST') return diary(init);
    const body = JSON.parse(init.body);
    saves.push(body);
    return Response.json({ ...body, id: init.headers.get('Idempotency-Key'),
      totals, logged_at: new Date().toISOString() }, { status: 201 });
  };
}

function reviewTotal() {
  return find('.ingredients [role=status]').textContent;
}

function foodName(index) {
  return `.review-item:nth-child(${index}) [name=food-name]`;
}

function grams(index) {
  return `.review-item:nth-child(${index}) [type=number]`;
}

test('labels each portion, analysis, save, and quota state', async () => {
  const { amountLabel, analysisLabel, saveStatus, quotaLabel } = await vite.ssrLoadModule('/src/meal/utils/meal.utils.ts');
  assert.equal(amountLabel(null, item), 'Enter a positive amount');
  assert.equal(amountLabel(70, item), 'Edited amount');
  assert.equal(amountLabel(100, { ...item, amountSource: 'stated' }), 'Stated amount');
  assert.equal(amountLabel(100, item), 'Estimated amount');

  for (const [mode, subject] of [['text', 'description'], ['photo', 'photo']]) {
    assert.equal(analysisLabel(mode, false), 'Analyze ' + subject);
    assert.equal(analysisLabel(mode, false, true), 'Retry ' + subject);
    assert.equal(analysisLabel(mode, true), 'Analyzing ' + subject + '…');
    assert.equal(analysisLabel(mode, true, true), 'Analyzing ' + subject + '…');
  }

  assert.equal(saveStatus(true, totals), 'Saving…');
  assert.equal(saveStatus(false, null), 'A complete total needs an amount and estimated nutrition for each food.');
  assert.match(saveStatus(false, totals), /^100 kcal/);
  assert.equal(quotaLabel(null), 'Could not load the daily analysis count.');
  assert.equal(quotaLabel({ remaining: 0, limit: 3 }), '0 of 3 analyses left today');
});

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

test('edits grams locally, counts reverted names as unchanged and saves a rename with its prior estimate', async context => {
  let analyses = 0;
  const quotaReads = [];
  const saves = [];
  await render(context, recordSaves(saves), {
    analyze: init => {
      assert.equal(init.body.get('text'), 'rice');
      assert.ok(init.headers.has('authorization'));
      analyses += 1;
      return Response.json({ items: [item], totals });
    },
    quota: init => {
      assert.ok(init.headers.has('authorization'));
      quotaReads.push(20 - analyses);
      return Response.json({ remaining: 20 - analyses, limit: 20 });
    },
  });
  await signIn();
  assert.match(document.body.textContent, /20 of 20 analyses left today/);
  await edit('textarea', 'rice');
  await click('Analyze description');
  assert.match(document.body.textContent, /19 of 20 analyses left today/);
  assert.ok(button('Re-analyze').disabled);
  await edit(grams(1), '150');
  assert.match(reviewTotal(), /150 kcal/);
  assert.ok(button('Re-analyze').disabled);
  await edit(foodName(1), 'beans');
  assert.ok(button('Re-analyze').matches(':enabled'));
  assert.equal(button('Re-analyze').textContent.trim(), 'Re-analyze');
  await edit(foodName(1), ' rice ');
  assert.ok(button('Re-analyze').disabled);
  await edit(foodName(1), '   ');
  assert.ok(button('Save').disabled);
  assert.ok(button('Re-analyze').disabled);
  await act(async () => find('.ingredients form').dispatchEvent(new Event('submit', { bubbles: true })));
  assert.deepEqual(saves, []);
  await edit(foodName(1), 'beans');
  assert.match(reviewTotal(), /150 kcal/);
  await click('Save');
  assert.deepEqual(saves, [{ items: [
    { name: 'beans', grams: 150, nutritionPer100g: totals },
  ] }]);
  assert.equal(analyses, 1);
  assert.deepEqual(quotaReads, [20, 19]);
});

test('an initial analysis failure refreshes quota and leaves the description ready for a manual retry', async context => {
  const description = 'rice and eggs';
  const requests = [];
  const quotaReads = [];
  await render(context, (_, init) => diary(init), {
    analyze: init => {
      assert.ok(init.headers.has('authorization'));
      requests.push(init.body.get('text'));
      return requests.length === 1
        ? Response.json({ message: 'Meal analysis timed out.' }, { status: 504 })
        : Response.json({ items: [item], totals });
    },
    quota: () => {
      const remaining = 20 - requests.length;
      quotaReads.push(remaining);
      return Response.json({ remaining, limit: 20 });
    },
  });
  await signIn();
  await edit('textarea', description);
  await click('Analyze description');
  assert.equal(find('textarea').value, description);
  assert.match(find('.meal-input [role=alert]').textContent, /timed out/);
  assert.deepEqual(requests, [description]);
  assert.deepEqual(quotaReads, [20, 19]);
  await click('Retry description');
  assert.match(reviewTotal(), /100 kcal/);
  assert.deepEqual(requests, [description, description]);
  assert.deepEqual(quotaReads, [20, 19, 18]);
});

test('a network failure shows the fallback analysis message and a retry', async context => {
  await render(context, (_, init) => diary(init), {
    analyze: () => { throw new TypeError('Network error'); },
  });
  await edit('textarea', 'rice');
  await click('Analyze description');
  assert.equal(find('.meal-input [role=alert]').textContent,
    'Meal analysis did not finish. Check your connection and try again.');
  assert.ok(button('Retry description').matches(':enabled'));
});

test('batches renamed foods, preserves the draft on failure, and refreshes quota through 429', async context => {
  const items = [item, { ...item, name: 'tofu' }, { ...item, name: 'corn' }, { ...item, name: 'egg' }];
  const names = ['beans', 'peas', 'beans'];
  const estimates = [140, 120, 140].map(kcal => ({ ...totals, kcal }));
  const requests = [];
  const quotaReads = [];
  const saves = [];
  let finishAttempt;
  let remaining = 3;
  await render(context, recordSaves(saves), {
    analyze: () => {
      remaining -= 1;
      return Response.json({ items, totals });
    },
    reanalyze: init => {
      requests.push(JSON.parse(init.body));
      if (remaining === 0) return Response.json({ message: 'Daily estimate limit reached.' }, { status: 429 });
      remaining -= 1;
      if (requests.length === 1) return new Promise(resolve => { finishAttempt = resolve; });
      return Response.json({ nutritionPer100g: estimates });
    },
    quota: () => {
      quotaReads.push(remaining);
      return Response.json({ remaining, limit: 3 });
    },
  });
  await signIn();
  await edit('textarea', 'rice, tofu, corn and egg');
  await click('Analyze description');
  await edit(foodName(1), names[0]);
  await edit(foodName(2), names[1]);
  await edit(foodName(3), names[2]);
  await edit(grams(1), '50');
  await edit(grams(4), '150');
  assert.match(reviewTotal(), /400 kcal/);
  await act(async () => {
    button('Re-analyze').click();
    button('Re-analyze').click();
  });
  assert.deepEqual(requests, [{ names }]);
  assert.ok(button('Save').disabled);
  assert.ok(button('Close review').disabled);
  assert.match(find('.ingredients').textContent, /Re-analyzing changed foods/);
  await act(async () => finishAttempt(Response.json({ nutritionPer100g: estimates.slice(0, 1) })));
  assert.match(find('.ingredients [role=alert]').textContent, /Could not update nutrition/);
  assert.match(reviewTotal(), /400 kcal/);
  assert.equal(find(foodName(2)).value, 'peas');
  assert.match(document.body.textContent, /1 of 3 analyses left today/);
  assert.ok(button('Save').matches(':enabled'));

  await click('Re-analyze');
  assert.match(reviewTotal(), /480 kcal/);
  assert.ok(button('Re-analyze').disabled);
  assert.equal(find(grams(1)).value, '50');
  assert.equal(find(grams(4)).value, '150');
  assert.match(find('.review-item small[dir=auto]').textContent, /rice/);
  assert.match(document.body.textContent, /0 of 3 analyses left today/);
  await click('Re-analyze');
  assert.deepEqual(requests, [{ names }, { names }]);
  await edit(foodName(1), 'lentils');
  await click('Re-analyze');
  assert.deepEqual(requests.at(-1), { names: ['lentils'] });
  assert.match(find('.ingredients [role=alert]').textContent, /Daily estimate limit reached/);
  await edit(foodName(1), 'beans');
  await edit(grams(4), '50');
  assert.ok(button('Re-analyze').disabled);
  assert.match(reviewTotal(), /380 kcal/);
  await click('Save');
  assert.deepEqual(saves, [{ items: [
    { name: 'beans', grams: 50, nutritionPer100g: estimates[0] },
    { name: 'peas', grams: 100, nutritionPer100g: estimates[1] },
    { name: 'beans', grams: 100, nutritionPer100g: estimates[2] },
    { name: 'egg', grams: 50, nutritionPer100g: totals },
  ] }]);
  assert.deepEqual(quotaReads, [3, 2, 1, 0, 0]);
});

test('an unchanged food with missing nutrition needs clarification and a complete meal needs grams', async context => {
  const saves = [];
  const requests = [];
  const unknown = { ...item, amountSource: 'unknown', grams: null, nutrition: null, nutritionPer100g: null };
  await render(context, recordSaves(saves), {
    analyze: () => Response.json({ items: [unknown], totals: null }),
    reanalyze: init => {
      requests.push(JSON.parse(init.body));
      return Response.json({ nutritionPer100g: [totals] });
    },
    quota: () => Response.json({}, { status: 503 }),
  });
  await signIn();
  await edit('textarea', 'rice');
  await click('Analyze description');
  assert.match(document.body.textContent, /Could not load the daily analysis count/);
  assert.ok(button('Save').disabled);
  assert.ok(button('Re-analyze').disabled);
  assert.match(find('.review-item').textContent, /Clarify the food name/);
  assert.deepEqual(requests, []);
  await edit(foodName(1), ' ');
  assert.match(find('.ingredients').textContent, /Enter a name for each food/);
  assert.ok(button('Re-analyze').disabled);
  await edit(foodName(1), 'cooked rice');
  await click('Re-analyze');
  assert.deepEqual(requests, [{ names: ['cooked rice'] }]);
  assert.ok(button('Save').disabled);
  await edit(grams(1), '50');
  assert.match(reviewTotal(), /50 kcal/);
  await click('Save');
  assert.deepEqual(saves, [{ items: [{ name: 'cooked rice', grams: 50, nutritionPer100g: totals }] }]);
});

test('closing a corrected review discards the changes without a diary write', async context => {
  const saves = [];
  await render(context, (_, init) => {
    if (init.method === 'POST') saves.push(init.body);
    return diary(init);
  });
  await signIn();
  await edit('textarea', 'rice');
  await click('Analyze description');
  await edit('[type=number]', '200');
  await edit('[name=food-name]', 'beans');
  await click('Close review');
  assert.equal(find('.ingredients'), null);
  assert.equal(find('textarea').value, 'rice');
  assert.deepEqual(saves, []);
  await click('Analyze description');
  assert.equal(find('[name=food-name]').value, 'rice');
  assert.equal(find('[type=number]').value, '100');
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
  await edit('textarea', 'rice');
  await click('Analyze description');
  await act(async () => {
    button('Save').click();
    button('Save').click();
  });
  assert.equal(requests.length, 1);
  for (const control of [find('textarea'), find('[type=number]'), button('Photo'),
    button('Analyze description'), button('Close review'), button('Sign out')]) {
    assert.ok(control.matches(':disabled'));
  }
  await click('Photo');
  assert.equal(find('textarea').value, 'rice');
  await act(async () => timeout(new DOMException('timeout', 'TimeoutError')));
  assert.match(find('.ingredients [role=alert]').textContent, /Could not confirm the save/);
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
