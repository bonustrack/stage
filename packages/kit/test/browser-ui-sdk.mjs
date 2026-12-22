import assert from 'node:assert/strict';

async function uiSdkDisclosure({ page, story, button }) {
  await story('ui-sdk-disclosure--controls');
  await page.locator('[data-slot=accordion]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=meter]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=progress]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=separator]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=stepper]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=timeline]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=scroll-area-viewport]').first().waitFor({ state: 'attached' });
  await page.getByText('Does native stay clean?').click();
  await page.getByText('Yes, native bundles never import @ui-sdk packages.').waitFor();
  await page.getByText('Release details').click();
  await page.getByText('All 56 UI SDK families are available from @stage-labs/kit.').waitFor({ state: 'detached' });
  await page.getByText('Next').click();
  await page.getByText('Check your default preferences.').waitFor();
  await page.getByRole('radio', { name: 'dark', exact: true }).click();
  assert.equal(await page.getByRole('radio', { name: 'dark', exact: true }).getAttribute('aria-checked'), 'true');
  assert.equal(await page.locator('[data-slot=preferences]').first().getAttribute('data-color-scheme'), 'dark');
  await button('Push toast').click();
  await page.getByText('Saved draft').waitFor();
}

async function uiSdkForms({ page, story, query }) {
  await story('ui-sdk-forms--controls');
  await page.locator('[data-slot=field-set]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=number-input]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=date-input]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=time-input]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=rating]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=segmented-control]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=toggle-group]').first().waitFor({ state: 'attached' });
  const secretInput = page.locator('input[type=password]').first();
  await secretInput.fill('top-secret-pass');
  assert.equal(await secretInput.inputValue(), 'top-secret-pass');
  const snapshot = await page.evaluate(() => window.tools.get('snapshot').execute({}));
  assert.doesNotMatch(JSON.stringify(snapshot), /top-secret-pass/);
  const discovered = (await query({})).components;
  assert.ok(discovered.length > 0);
  await page.getByText('Auto-save drafts').click();
  await page.getByText('Stable', { exact: true }).click();
  await page.getByText('Week', { exact: true }).click();
  await page.getByText('Italic', { exact: true }).click();
}

async function uiSdkSelection({ page, story }) {
  await story('ui-sdk-selection--controls');
  await page.locator('[data-slot=avatar]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=select]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=listbox]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=combobox]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=autocomplete-input]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=command]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=token-input]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=trigger-menu-input]').first().waitFor({ state: 'attached' });
  await page.getByText('Switzerland', { exact: true }).click();
  await page.getByText('Thailand', { exact: true }).click();
  await page.getByText('New issue', { exact: true }).click();
  await page.getByText('Last command: new-issue').waitFor();
}

async function uiSdkOverlays({ page, story, button }) {
  await story('ui-sdk-overlays--controls');
  await page.locator('[data-slot=toolbar]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=menubar]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=navigation-menu]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=pagination]').first().waitFor({ state: 'attached' });
  await page.getByText('Open popover', { exact: true }).click();
  await page.getByText('Popover panel details.').waitFor();
  await page.getByText('Delete workspace', { exact: true }).click();
  await page.getByText('Delete workspace?').waitFor();
  await page.getByText('Cancel', { exact: true }).click();
  await page.getByText('Delete workspace?').waitFor({ state: 'detached' });
  await button('Open dialog').click();
  await page.locator('[data-slot=dialog-content]').waitFor();
  await page.getByText('Dialog header').waitFor();
  await button('Close dialog').click();
  await page.locator('[data-slot=dialog-content]').waitFor({ state: 'detached' });
  await page.getByText('Open drawer', { exact: true }).click();
  await page.getByText('Filter controls live inside this drawer.').waitFor();
  await page.getByRole('button', { name: 'Close drawer' }).click();
  await page.getByText('File', { exact: true }).click();
  await page.getByText('Export PDF', { exact: true }).waitFor();
}

async function uiSdkData({ page, story }) {
  await story('ui-sdk-data--controls');
  await page.locator('[data-slot=carousel]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=resizable]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=tree]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=waterfall]').first().waitFor({ state: 'attached' });
  await page.locator('[data-slot=image-cropper]').first().waitFor({ state: 'attached' });
  await page.getByRole('button', { name: 'Next slide' }).click();
  await page.getByText('Slide 2').waitFor();
  await page.getByText('Zoom 1.00x', { exact: true }).click();
  await page.getByText('Zoom 1.25x').waitFor();
  await page.getByText('GET /kit/status').waitFor();
}

async function homeLayout({ page, url }) {
  await page.goto(url, { timeout: 90000, waitUntil: 'domcontentloaded' });
  await page.locator('[data-slot=menu-content]').first().waitFor({ state: 'attached' });
  await page.waitForTimeout(300);
  const state = await page.evaluate(() => {
    const popovers = document.querySelectorAll('[popover]').length;
    const menu = document.querySelector('[data-slot=menu-content]')?.getBoundingClientRect();
    const toast = document.querySelector('[data-slot=toast-region]')?.getBoundingClientRect();
    return { popovers, menuLeft: menu?.left ?? 0, toastLeft: toast?.left ?? 0 };
  });
  assert.equal(state.popovers, 0);
  assert.ok(state.menuLeft > 240, `Expected menu inside Home card, got left=${state.menuLeft}`);
  assert.ok(state.toastLeft > 240, `Expected toast inside Home card, got left=${state.toastLeft}`);
}

export async function runUiSdkChecks(ctx) {
  await homeLayout(ctx);
  await uiSdkDisclosure(ctx);
  await uiSdkForms(ctx);
  await uiSdkSelection(ctx);
  await uiSdkOverlays(ctx);
  await uiSdkData(ctx);
}
