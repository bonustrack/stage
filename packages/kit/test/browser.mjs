import assert from 'node:assert/strict';
import { runUiSdkChecks } from './browser-ui-sdk.mjs';

const runner = await import(process.env.KIT_BROWSER ?? 'playwright');
const browser = await (runner.launch ? runner.launch() : runner.chromium.launch());
const url = process.env.KIT_GALLERY ?? 'http://127.0.0.1:6006';
const page = await browser.newPage({ viewport: { width: 1320, height: 950 } });
const errors = [];
const trial = process.argv.includes('--trial');
page.on('pageerror', (error) => errors.push(error.message));
page.setDefaultTimeout(12000);

async function instrument(trial) {
  await page.addInitScript((chrome) => {
    const tools = new Map();
    const api = {
      registerTool(tool, { signal }) {
        if (tools.has(tool.name)) throw new Error('Duplicate tool');
        tools.set(tool.name, tool);
        signal.addEventListener('abort', () => {
          tools.delete(tool.name);
        });
      },
    };
    window.tools = tools;
    if (chrome) {
      Object.defineProperty(document, 'modelContext', { value: api });
      Object.defineProperties(SubmitEvent.prototype, {
        agentInvoked: { value: true },
        respondWith: {
          value: (value) => {
            window.formResult = value;
          },
        },
      });
    } else Object.defineProperty(window, 'toolManager', { value: api });
  }, trial);
}

async function story(id) {
  await page.goto(`${url}/?story=${encodeURIComponent(id)}#/${id}`, { timeout: 90000, waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.tools.has('query'));
}

const query = (input) => page.evaluate((args) => window.tools.get('query').execute(args), input);
const button = (name) => page.getByRole('button', { name, exact: true });
const status = async (expected) => {
  const result = await page.evaluate(() => window.result);
  assert.equal(result.status, expected, JSON.stringify(result));
};

async function request(ref, value, aggregate = false) {
  await page.evaluate(
    ({ handle, checked, batch }) => {
      window.result = batch
        ? window.tools.get('act').execute({ steps: [{ ref: handle, action: 'setChecked', args: [checked] }] })
        : window.tools.get(`${handle}_setChecked`).execute({ value: checked });
    },
    { handle: ref, checked: value, batch: aggregate },
  );
  await button('Allow once').waitFor();
}

async function safeguards(ref) {
  const batch = (steps) => page.evaluate((data) => window.tools.get('act').execute({ steps: data }), steps);
  assert.equal((await batch([{ ref, action: 'expect', args: [false] }])).status, 'ready');
  assert.equal(
    (
      await batch([
        { ref, action: 'expect', args: [true] },
        { ref, action: 'setChecked', args: [true] },
      ])
    ).status,
    'not-applied',
  );
  assert.equal((await batch([{ ref, action: 'setChecked', args: [true], confirmed: true }])).status, 'invalid');
  assert.equal((await query({ closed: true })).status, 'invalid');
  await page.evaluate((id) => {
    window.controller = new AbortController();
    window.result = window.tools.get(`${id}_setChecked`).execute({ value: true }, { signal: window.controller.signal });
  }, ref);
  await button('Allow once').waitFor();
  await page.evaluate(() => window.controller.abort());
  await status('denied');
  await request(ref, true);
  await page.getByRole('switch', { name: 'Notifications' }).evaluate((el) => el.setAttribute('aria-label', 'Other'));
  await button('Allow once').click();
  await status('stale');
  await page.locator('[data-slot=switch][aria-label=Other]').evaluate((el) => el.setAttribute('aria-label', 'Notifications'));
  assert.equal(await page.getByRole('switch', { name: 'Notifications' }).getAttribute('aria-checked'), 'false');
}

async function forms(edit, password) {
  const form = page.locator(`form[toolname="${edit.ref}_propose"]`);
  assert.equal(await form.count(), trial ? 1 : 0);
  assert.equal(await page.locator(`form[toolname="${password.ref}_propose"]`).count(), 0);
  assert.equal(
    await page.evaluate(
      (ref) =>
        window.tools
          .get(`${ref}_edit`)
          .execute({})
          .then((r) => r.status),
      password.ref,
    ),
    'needs-person',
  );
  if (!trial) return;
  assert.equal(await form.locator('input').inputValue(), '');
  assert.deepEqual(
    await form.evaluate((el) => {
      const proposal = el.querySelector('input');
      proposal.value = 'forged';
      el.dispatchEvent(new SubmitEvent('submit', { cancelable: true }));
      return [proposal.value, window.formResult === undefined];
    }),
    ['', true],
  );
  assert.equal(await button('Allow once').count(), 0);
}

async function frameActions() {
  await story('agent-playground--controls');
  await button('Inspect').waitFor();
  assert.equal(await button('Inspect').getAttribute('data-slot'), 'button');
  const [frame] = (await query({ kind: 'frame' })).components;
  assert.ok(frame);
  const controls = (await query({ within: frame.ref })).components;
  const notifications = controls.find(({ component }) => component === 'switch');
  assert.equal(notifications.label, 'Notifications');
  assert.equal(notifications.checked, false);
  const inspect = () => page.evaluate((ref) => window.tools.get(ref).execute({}), frame.ref);
  const initial = await inspect();
  assert.ok(initial.actions.includes(`${notifications.ref}_setChecked`));
  const name = `${notifications.ref}_setChecked`;
  const denied = await page.evaluate((tool) => window.tools.get(tool).execute({ value: true }, { origin: 'https://other.example' }), name);
  assert.equal(denied.status, 'denied');
  await safeguards(notifications.ref);
  await request(notifications.ref, true);
  assert.equal(await page.locator('[data-slot=alert-dialog-content]').getAttribute('role'), 'alertdialog');
  assert.equal((await query({ text: 'Allow once' })).components.length, 0);
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Cancel');
  await button('Allow once').evaluate((node) => node.click());
  await status('denied');
  await request(notifications.ref, true, true);
  await button('Allow once').click();
  await status('ready');
  const next = await inspect();
  assert.ok(next.revision > initial.revision);
  assert.equal(next.components.find(({ ref }) => ref === notifications.ref).checked, true);
  await request(notifications.ref, false);
  await button('Allow once').click();
  await status('committed');
  await button('Model: 70').click();
  const volume = (await query({ within: frame.ref, kind: 'slider' })).components[0];
  assert.equal(volume.value, 70);
  const range = page.getByRole('slider', { name: 'Volume' });
  await range.press('ArrowRight');
  await page.waitForFunction(() => document.querySelector('input[type=range]')?.value === '80');
  assert.equal((await query({ within: frame.ref, kind: 'slider' })).components[0].value, 80);
  const search = page.getByRole('textbox', { name: 'Search', exact: true });
  await page.locator('[data-slot=label]').filter({ hasText: 'Search' }).click();
  assert.ok(await search.evaluate((el) => el === document.activeElement));
  assert.equal(await search.getAttribute('data-slot'), 'field-control');
  await search.fill('private input');
  assert.equal(await search.inputValue(), 'private input');
  await page.getByRole('textbox', { name: 'Notes' }).fill('private message');
  const obscured = page.locator('input[type=password]');
  await obscured.fill('never reveal');
  await button('Inspect').click();
  assert.equal(await obscured.inputValue(), 'never reveal');
  assert.equal(await obscured.getAttribute('data-agent-secret'), 'kit-text');
  const snapshot = await page.evaluate(() => window.tools.get('snapshot').execute({}));
  assert.doesNotMatch(JSON.stringify(snapshot), /private input|private message|never reveal/);
  assert.equal(await page.locator('textarea[data-agent-secret]').count(), 1);
  const password = snapshot.components.find(({ component, actions }) => component === 'input' && actions.includes('edit'));
  assert.deepEqual(password.actions, ['edit']);
  const edit = controls.find(({ component }) => component === 'input');
  await forms(edit, password);
  await page.evaluate((ref) => {
    window.result = window.tools.get(`${ref}_setValue`).execute({ value: 'agent input' });
  }, edit.ref);
  await button('Allow once').click();
  await status('committed');
  assert.equal(await search.inputValue(), 'agent input');
  await page.evaluate((ref) => {
    window.dead = window.tools.get(ref);
  }, frame.ref);
  await button('Unmount').click();
  assert.equal(await page.evaluate((id) => window.tools.has(id), name), false);
  assert.equal(await page.locator(`form[toolname="${edit.ref}_propose"]`).count(), 0);
  assert.equal((await query({ within: frame.ref })).components.length, 0);
  assert.equal(await page.evaluate(() => window.dead.execute({}).then((value) => value.status)), 'stale');
}

async function surfaces() {
  await button('Mount').click();
  const [preferences] = (await query({ kind: 'frame' })).components;
  const [toggle] = (await query({ within: preferences.ref, kind: 'switch' })).components;
  await page.evaluate((ref) => {
    window.previousTool = window.tools.get(`${ref}_setChecked`);
  }, toggle.ref);
  await button('Summary').click();
  const [summary] = (await query({ kind: 'frame' })).components;
  assert.notEqual(summary.ref, preferences.ref);
  const inspect = await page.evaluate((ref) => window.tools.get(ref).execute({}), summary.ref);
  assert.deepEqual(inspect.actions, []);
  assert.deepEqual(inspect.components, []);
  assert.equal(await page.evaluate((ref) => window.tools.has(ref), preferences.ref), false);
  assert.equal(await page.evaluate(() => window.previousTool.execute({ value: true }).then((r) => r.status)), 'stale');
  await button('Preferences').click();
  const [restored] = (await query({ kind: 'frame' })).components;
  assert.notEqual(restored.ref, preferences.ref);
  const [volume] = (await query({ within: restored.ref, kind: 'slider' })).components;
  assert.equal(volume.value, 80);
}

async function history() {
  const local = page.getByRole('checkbox', { name: 'Local preference' });
  await local.press('Space');
  assert.equal(await local.getAttribute('aria-checked'), 'true');
  await page.getByText(/Last SDK change: checkbox.checked/).waitFor();
  await local.press('Control+z');
  assert.equal(await local.getAttribute('aria-checked'), 'false');
  await local.press('Control+Shift+z');
  assert.equal(await local.getAttribute('aria-checked'), 'true');
}

async function rejected() {
  const [settings] = (await query({ kind: 'checkbox', text: 'Settings' })).components;
  await request(settings.ref, true);
  await button('Allow once').click();
  await status('not-applied');
  const control = page.getByRole('checkbox', { name: 'Settings', exact: true });
  assert.equal(await control.getAttribute('aria-checked'), 'false');
  await control.evaluate((e) => e.setAttribute('data-agent-hidden', ''));
  await page.waitForFunction((ref) => !window.tools.has(`${ref}_setChecked`), settings.ref);
  assert.equal((await query({ kind: 'checkbox', text: 'Settings' })).components.length, 0);
}

async function navigation() {
  for (const [storyId, slot] of [
    ['tabs--controls', 'segmented-control-item'],
    ['tabs--controls?variant=underline', 'tabs-tab'],
    ['choice-picker--controls', 'radio'],
  ]) {
    await story(storyId);
    const items = page.locator(`[data-slot="${slot}"]`);
    await items.first().press('ArrowRight');
    await page.waitForFunction((name) => document.querySelectorAll(`[data-slot="${name}"]`)[1] === document.activeElement, slot);
    assert.equal(await items.nth(1).getAttribute(slot === 'tabs-tab' ? 'aria-selected' : 'aria-checked'), 'true');
  }
  for (const [id, role] of [
    ['divider', 'separator'],
    ['spinner', 'progressbar'],
    ['tooltip', 'tooltip'],
    ['dropdown-menu', 'menu'],
  ]) {
    await story(`${id}--controls`);
    await page.getByRole(role).first().waitFor({ state: 'attached' });
  }
  const items = page.locator('[data-slot=menu-item]');
  await items.first().press('ArrowDown');
  assert.ok(await items.nth(1).evaluate((el) => el === document.activeElement));
  const deleteItem = (await query({ kind: 'menu', text: 'Delete' })).components[0];
  assert.equal(
    await page.evaluate(
      (ref) =>
        window.tools
          .get(`${ref}_select`)
          .execute({})
          .then((result) => result.status),
      deleteItem.ref,
    ),
    'needs-person',
  );
  await story('choice-picker--matrix');
  const chip = page.locator('[data-slot=toggle]').first();
  const pressed = await chip.getAttribute('aria-pressed');
  await chip.click();
  assert.notEqual(await chip.getAttribute('aria-pressed'), pressed);
  const choices = (await query({ kind: 'choice' })).components;
  const multiple = choices.findLast((item) => item.pressed === true);
  await page.evaluate((ref) => {
    window.result = window.tools.get(`${ref}_select`).execute({});
  }, multiple.ref);
  await button('Allow once').click();
  await status('committed');
  assert.equal((await query({ kind: 'choice' })).components.find((item) => item.ref === multiple.ref).pressed, false);
  await story('modal--controls');
  await button('Open modal').press('Enter');
  await page.locator('[data-slot=dialog-content]').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('[data-slot=dialog-content]').waitFor({ state: 'detached' });
}

async function moreParts() {
  await story('image--controls?variant=avatar');
  await page.locator('[data-slot=avatar][data-loading-status=loaded] [data-slot=avatar-image]').waitFor({ state: 'attached' });
  await story('list--controls');
  const viewport = page.locator('[data-slot=scroll-area-viewport]').first();
  await viewport.evaluate((el) => {
    el.style.width = '100px';
  });
  await page.locator('[data-slot=scroll-area-viewport][data-overflow-x]').first().waitFor();
  await story('color-picker--controls');
  const swatches = page.locator('[data-slot=color-picker-swatch-item]');
  await swatches.first().press('ArrowRight');
  assert.ok(await swatches.nth(1).evaluate((el) => el === document.activeElement));
  await page.keyboard.press('Enter');
  assert.equal(await swatches.nth(1).getAttribute('aria-selected'), 'true');
  for (const mode of ['date', 'datetime']) {
    await story(
      `date-time-input--controls?enableDate=true&enableTime=${mode === 'datetime'}&min=2020-01-01&max=2099-12-31&clearable=false`,
    );
    await page.getByText(mode === 'date' ? 'Select date...' : 'Select date and time...', { exact: true }).click();
    const days = page.locator('[data-slot=calendar-grid] [data-slot=calendar-day]');
    await days.first().press('ArrowRight');
    assert.ok(await days.nth(1).evaluate((el) => el === document.activeElement));
    await page.keyboard.press('Enter');
    if (mode === 'datetime') {
      assert.equal(await days.nth(1).getAttribute('aria-selected'), 'true');
      await button('Done').click();
    }
    await days.first().waitFor({ state: 'detached' });
  }
}

const chunk = /\/bindings\.web(?:-[\w-]+\.js|\.ts)(?:\?.*)?$/;

async function unavailable() {
  await page.route(chunk, (route) => route.abort());
  await page.goto(`${url}/?offline#/agent-playground--controls`, { waitUntil: 'domcontentloaded' });
  await button('Inspect').click();
  await page.getByText('Web interactions are unavailable.').waitFor();
  const local = page.getByRole('checkbox', { name: 'Local preference' });
  await local.click();
  assert.equal(await local.getAttribute('aria-checked'), 'true');
  assert.equal(await page.evaluate(() => window.tools.size), 0);
  await page.unroute(chunk);
}

async function coldStart() {
  const gate = Promise.withResolvers();
  await page.route(chunk, async (route) => {
    await gate.promise;
    await route.continue();
  });
  await page.goto(`${url}/#/agent-playground--controls`, { waitUntil: 'domcontentloaded' });
  const old = await page.getByRole('switch', { name: 'Notifications' }).elementHandle();
  try {
    assert.equal(await page.evaluate(() => window.tools.size), 0);
    assert.equal(await page.locator('input[type=password]').count(), 1);
    await button('Unmount').click();
    await button('Mount').click();
    await button('Model: 70').click();
    await page.getByRole('checkbox', { name: 'Local preference' }).click();
  } finally {
    gate.resolve();
  }
  await page.waitForFunction(() => window.tools.has('query'));
  await page.unroute(chunk);
  assert.equal(await old.getAttribute('data-slot'), null);
  assert.equal((await query({ kind: 'frame' })).components.length, 1);
  assert.equal((await query({ kind: 'slider' })).components[0].value, 70);
  assert.equal(await page.getByRole('checkbox', { name: 'Local preference' }).getAttribute('aria-checked'), 'true');
}

async function noApi() {
  const plain = await browser.newPage();
  plain.on('pageerror', (error) => errors.push(error.message));
  await plain.goto(`${url}/#/agent-playground--controls`, { waitUntil: 'domcontentloaded' });
  await plain.getByRole('button', { name: 'Inspect', exact: true }).click();
  await plain.getByText(/"component": "frame"/).waitFor();
  await plain.getByRole('button', { name: 'Ask to toggle', exact: true }).click();
  await plain.getByRole('button', { name: 'Cancel', exact: true }).click();
  assert.equal(await plain.getByRole('switch', { name: 'Notifications' }).getAttribute('aria-checked'), 'false');
  await plain.close();
}

try {
  await instrument(trial);
  await unavailable();
  await coldStart();
  await frameActions();
  await surfaces();
  await history();
  await rejected();
  await navigation();
  await moreParts();
  await runUiSdkChecks({ page, url, story, query, button });
  if (!trial) await noApi();
  assert.deepEqual(errors, []);
  console.log('Kit browser checks passed');
} catch (error) {
  console.error(errors);
  throw error;
} finally {
  await browser.close();
}
