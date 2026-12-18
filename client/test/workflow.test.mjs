import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';
import { act, createElement } from 'react';

const { window } = new JSDOM('<div id="root"></div>', { pretendToBeVisual: true, url: 'http://localhost:5173/' });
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

test('labels missing portions and quota states', async () => {
  const { clarificationFor, toIngredientDrafts, quotaLabel } = await vite.ssrLoadModule('/src/meal/utils/meal.utils.ts');
  const [draft] = toIngredientDrafts({ items: [item], totals });
  assert.equal(clarificationFor(draft, null), 'Enter a positive amount');
  assert.equal(clarificationFor(draft, 100), undefined);
  assert.equal(quotaLabel(null), 'Could not load the daily analysis count.');
  assert.equal(quotaLabel({ remaining: 0, limit: 3 }), '0 of 3 analyses left today');
});

test('remembers an explicit theme across app mounts and lets System follow the browser', async context => {
  const key = 'nutrition-workflow-theme';
  window.localStorage.setItem(key, 'dark');
  context.after(() => window.localStorage.removeItem(key));
  await render(context, (_, init) => diary(init));
  const theme = find('[aria-label=Theme]');
  assert.equal(theme.value, 'dark');
  assert.equal(document.documentElement.dataset.theme, 'dark');
  await act(async () => {
    theme.value = 'system';
    theme.dispatchEvent(new Event('change', { bubbles: true }));
  });
  assert.equal(document.documentElement.dataset.theme, 'system');
  assert.equal(window.localStorage.getItem(key), null);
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

test('analysis stays behind sign-in when the diary is disabled', async context => {
  await render(context, () => Response.json({ code: 'DIARY_DISABLED' }, { status: 404 }));
  assert.equal(find('.diary'), null);
  assert.equal(find('textarea'), null);
  assert.match(find('[role=alert]').textContent, /not configured/);
});

test('the composer switches between a description and a photo without submitting both', async context => {
  const requests = [];
  context.mock.method(URL, 'createObjectURL', () => 'blob:preview');
  context.mock.method(URL, 'revokeObjectURL', () => {});
  await render(context, (_, init) => diary(init), {
    analyze: init => {
      requests.push({ text: init.body.get('text'), photo: init.body.get('photo')?.name });
      return Response.json({ items: [item], totals });
    },
  });
  await signIn();
  await edit('textarea', 'rice');
  assert.ok(find('[type=file]:disabled'));
  await click('Clear description');
  const picker = find('[type=file]:enabled');
  const file = new window.File(['photo'], 'lunch.jpg', { type: 'image/jpeg' });
  await act(async () => {
    Object.defineProperty(picker, 'files', { value: [file] });
    picker.dispatchEvent(new Event('change', { bubbles: true }));
  });
  assert.ok(find('textarea:disabled'));
  assert.match(find('.selected-photo').textContent, /lunch.jpg/);
  await click('Remove photo');
  assert.ok(find('textarea:enabled'));
  await act(async () => { picker.dispatchEvent(new Event('change', { bubbles: true })); });
  await click('Analyze meal');
  assert.deepEqual(requests, [{ text: null, photo: 'lunch.jpg' }]);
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
  await click('Analyze meal');
  assert.match(document.body.textContent, /19 of 20 analyses left today/);
  assert.ok(button('Re-analyze').disabled);
  await edit(grams(1), '150');
  assert.match(reviewTotal(), /150 kcal/);
  assert.equal(find('.ingredient-nutrition').textContent, '150 kcal · 15 g protein · 22.5 g carbs · 0 g fat');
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
  await click('Analyze meal');
  assert.equal(find('textarea').value, description);
  assert.match(find('.meal-input [role=alert]').textContent, /timed out/);
  assert.deepEqual(requests, [description]);
  assert.deepEqual(quotaReads, [20, 19]);
  await click('Retry analysis');
  assert.match(reviewTotal(), /100 kcal/);
  assert.deepEqual(requests, [description, description]);
  assert.deepEqual(quotaReads, [20, 19, 18]);
});

test('a network failure shows the fallback analysis message and a retry', async context => {
  await render(context, (_, init) => diary(init), {
    analyze: () => { throw new TypeError('Network error'); },
  });
  await signIn();
  await edit('textarea', 'rice');
  await click('Analyze meal');
  assert.equal(find('.meal-input [role=alert]').textContent,
    'Meal analysis did not finish. Check your connection and try again.');
  assert.ok(button('Retry analysis').matches(':enabled'));
});

test('batches renamed foods and preserves the draft on failure and at the analysis limit', async context => {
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
  await click('Analyze meal');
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
  assert.ok(button('Sign out').disabled);
  assert.match(find('.ingredients').textContent, /Re-analyzing changed foods/);
  await act(async () => finishAttempt(Response.json({ nutritionPer100g: estimates.slice(0, 1) })));
  assert.match(find('.ingredients [role=alert]').textContent, /Could not update nutrition/);
  assert.match(reviewTotal(), /400 kcal/);
  assert.equal(find(foodName(2)).value, 'peas');
  assert.match(document.body.textContent, /1 of 3 analyses left today/);
  assert.ok(button('Save').matches(':enabled'));

  await click('Re-analyze');
  assert.match(reviewTotal(), /480 kcal/);
  assert.deepEqual([...document.querySelectorAll('.ingredient-nutrition')].map(node => node.textContent), [
    '70 kcal · 5 g protein · 7.5 g carbs · 0 g fat',
    '120 kcal · 10 g protein · 15 g carbs · 0 g fat',
    '140 kcal · 10 g protein · 15 g carbs · 0 g fat',
    '150 kcal · 15 g protein · 22.5 g carbs · 0 g fat',
  ]);
  assert.ok(button('Re-analyze').disabled);
  assert.equal(find(grams(1)).value, '50');
  assert.equal(find(grams(4)).value, '150');
  assert.match(document.body.textContent, /0 of 3 analyses left today/);
  await click('Re-analyze');
  assert.deepEqual(requests, [{ names }, { names }]);
  await edit(foodName(1), 'lentils');
  assert.ok(button('Re-analyze').disabled);
  assert.match(find('.quota').textContent, /Daily analysis limit reached/);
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
  assert.deepEqual(quotaReads, [3, 2, 1, 0]);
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
  await click('Analyze meal');
  assert.match(document.body.textContent, /Could not load the daily analysis count/);
  assert.ok(button('Save').disabled);
  assert.ok(button('Re-analyze').disabled);
  assert.match(find('.review-item').textContent, /Clarify the food name/);
  assert.equal(find('.ingredient-nutrition').textContent, 'Nutrition estimate unavailable for this portion.');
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
  assert.equal(find('.ingredient-nutrition').textContent, '50 kcal · 5 g protein · 7.5 g carbs · 0 g fat');
  await click('Save');
  assert.deepEqual(saves, [{ items: [{ name: 'cooked rice', grams: 50, nutritionPer100g: totals }] }]);
});

test('switching screens preserves the review and discarding clears it without a diary write', async context => {
  const saves = [];
  await render(context, (_, init) => {
    if (init.method === 'POST') saves.push(init.body);
    return diary(init);
  });
  await signIn();
  await edit('textarea', 'rice');
  await click('Analyze meal');
  await edit('[type=number]', '200');
  await edit('[name=food-name]', 'beans');
  await click('Diary');
  await click('Log meal');
  await click('Resume meal');
  assert.equal(find('[type=number]').value, '200');
  assert.equal(find('[name=food-name]').value, 'beans');
  await click('← Back to meal');
  await click('Discard meal');
  assert.equal(find('.ingredients'), null);
  assert.equal(find('textarea').value, '');
  assert.deepEqual(saves, []);
  await edit('textarea', 'rice');
  await click('Analyze meal');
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
  await click('Analyze meal');
  await act(async () => {
    button('Save').click();
    button('Save').click();
  });
  assert.equal(requests.length, 1);
  for (const control of [find('[type=number]'), button('Saving'), button('Sign out')]) {
    assert.ok(control.matches(':disabled'));
  }
  await act(async () => timeout(new DOMException('timeout', 'TimeoutError')));
  assert.match(find('.ingredients [role=alert]').textContent, /Could not confirm the save/);
  assert.ok(find('[type=number]:enabled'));
  await edit(grams(1), '150');
  await click('Retry save');
  assert.equal(requests.length, 2);
  assert.deepEqual(requests[0], requests[1]);
  assert.equal(committed.size, 1);
  assert.match(document.body.textContent, /Meal saved.*newer edits/);
  assert.match(find('summary').textContent, /rice.*100 kcal/);
  await click('Log meal');
  await click('Resume meal');
  assert.equal(find('[type=number]').value, '150');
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
