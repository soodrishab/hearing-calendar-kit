import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';
import { chromium, webkit } from 'playwright-core';

const require = createRequire(import.meta.url);
const origin = 'https://hearing-test.invalid';
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const assets = new Map(await Promise.all([
  'index.html', 'styles.css', 'main.js', 'ui/app.js', 'ui/download.js',
  'core/date-only.js', 'core/hearing-entry.js', 'ics/text.js', 'ics/serialize.js',
].map(async file => ['/' + file, {
  body: await readFile(new URL('../dist/' + file, import.meta.url)),
  contentType: mime[file.split('.').at(-1)],
}])));

async function withPage(engine, options, inspect) {
  const browser = await engine.launch({ timeout: 12_000 });
  try {
    const context = await browser.newContext({ acceptDownloads: true, serviceWorkers: 'block', ...options });
    const unexpected = [];
    const errors = [];
    await context.route('**/*', async route => {
      const request = route.request();
      const url = new URL(request.url());
      const asset = assets.get(url.pathname);
      if (url.origin === origin && asset && !url.search && request.method() === 'GET') {
        await route.fulfill(asset);
      } else {
        unexpected.push(request.url());
        await route.abort();
      }
    });
    const page = await context.newPage();
    page.setDefaultTimeout(3000);
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      window.privacyViolations = [];
      window.addEventListener('securitypolicyviolation', event => window.privacyViolations.push(event.violatedDirective));
    });
    await page.goto(origin + '/index.html', { timeout: 5000 });
    await page.locator('#save').waitFor();
    await inspect(page, context);
    assert.deepEqual(await page.evaluate(() => ({
      local: localStorage.length, session: sessionStorage.length, cookies: document.cookie,
      violations: window.privacyViolations, history: location.search,
    })), { local: 0, session: 0, cookies: '', violations: [], history: '' });
    assert.deepEqual(await page.evaluate(async () => ({
      databases: (await indexedDB.databases()).length, caches: (await caches.keys()).length,
    })), { databases: 0, caches: 0 });
    assert.deepEqual(unexpected, []);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

async function seal(page) {
  const file = page.waitForEvent('download');
  await page.keyboard.press('Enter');
  const download = await file;
  assert.equal(download.suggestedFilename(), 'hearing-calendar.ics');
  return readFile(await download.path(), 'utf8');
}

async function focusIs(page, id) {
  assert.equal(await page.evaluate(() => document.activeElement.id), id);
}

test('Chromium mobile viewport keyboard flow, download and privacy', { timeout: 30_000 }, async () => {
  await withPage(chromium, { viewport: { width: 360, height: 800 }, timezoneId: 'America/Los_Angeles' }, async (page, context) => {
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Skip to main content');
    await page.keyboard.press('Enter');
    await focusIs(page, 'main');
    await page.keyboard.press('Tab');
    await focusIs(page, 'date');
    await page.locator('#save').focus();
    await page.keyboard.press('Enter');
    await focusIs(page, 'date');
    assert.equal(await page.locator('#date').getAttribute('aria-invalid'), 'true');
    assert.match(await page.locator('#date-error').textContent(), /valid date/);

    // Set the native date control directly, since keyboard segments depend on browser locale.
    await page.locator('#date').fill('2000-02-29');
    await page.keyboard.press('Escape');
    // Native date controls can expose multiple tab stops.
    for (let segment = 0; segment < 6; segment++) {
      await page.keyboard.press('Tab');
      if (await page.evaluate(() => document.activeElement.id) !== 'date') break;
    }
    await focusIs(page, 'title');
    await page.keyboard.insertText('<img src=example.invalid> Synthetic');
    await page.keyboard.press('Tab');
    await focusIs(page, 'alias');
    const attack = await page.locator('#alias').evaluate(input => {
      const clipboardData = new DataTransfer();
      clipboardData.setData('text/plain', 'demo\r\nBEGIN:VEVENT');
      return !input.dispatchEvent(new ClipboardEvent('paste', { clipboardData, cancelable: true, bubbles: true }));
    });
    assert.equal(attack, true);
    assert.equal(await page.locator('#alias').getAttribute('aria-invalid'), 'true');
    await page.keyboard.insertText('Synthetic A');
    await page.keyboard.press('Tab');
    await focusIs(page, 'location');
    await page.keyboard.insertText('Example Room');
    await page.keyboard.press('Tab');
    await focusIs(page, 'save');
    await page.keyboard.press('Enter');

    assert.equal(await page.locator('#entries img').count(), 0);
    assert.match(await page.locator('#entries').textContent(), /<img src=example.invalid>/);
    await page.getByRole('button', { name: /^Edit hearing 1/ }).focus();
    await page.keyboard.press('Enter');
    await focusIs(page, 'date');
    await page.locator('#title').fill('Synthetic hearing');
    await page.locator('#save').focus();
    await page.keyboard.press('Enter');
    await page.locator('#date').fill('2000-02-29');
    await page.locator('#title').fill('Synthetic hearing');
    await page.locator('#alias').fill('Synthetic A');
    await page.locator('#save').focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.getByText(/Possible duplicate/).count(), 2);
    await page.getByRole('button', { name: /^Remove hearing 2/ }).focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.getByText(/Possible duplicate/).count(), 0);

    await page.locator('#review').focus();
    await page.keyboard.press('Enter');
    await focusIs(page, 'schedule-heading');
    assert.match(await page.locator('#review-notice').textContent(), /sync.*duplicate/s);
    assert.match(await page.locator('#entries').textContent(), /Synthetic hearing.*Synthetic A.*Example Room/);
    // Run axe from an automation evaluation context without adding a page script or relaxing CSP.
    const source = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8');
    const findings = await page.evaluate(`(async () => { ${source}\n return (await axe.run({ runOnly: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] })).violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)]); })()`);
    assert.deepEqual(findings, []);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.keyboard.press('Tab');
    await focusIs(page, 'download');
    const output = await seal(page);
    assert.match(output, /DTSTART;VALUE=DATE:20000229\r\nDTEND;VALUE=DATE:20000301/);
    assert.match(output, /SUMMARY:Synthetic hearing\r\nDESCRIPTION:Synthetic A\r\nLOCATION:Example Room/);
    assert.doesNotMatch(output, /img src/);
    assert.equal(output.match(/BEGIN:VEVENT/g).length, 1);

    await page.keyboard.press('Tab');
    await focusIs(page, 'back');
    await page.keyboard.press('Enter');
    await focusIs(page, 'review');
    assert.deepEqual(await page.evaluate(() => window.privacyViolations), []);
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
    page.once('dialog', dialog => dialog.accept());
    await page.reload();
    await page.locator('#save').waitFor();
    assert.equal(await page.locator('#entries li').count(), 0);
    assert.deepEqual(await context.cookies(), []);
  });
});

test('WebKit exports the same all-day date in Asia/Kolkata', { timeout: 25_000 }, async () => {
  await withPage(webkit, { timezoneId: 'Asia/Kolkata' }, async page => {
    await page.locator('#date').fill('2000-02-29');
    await page.locator('#save').click();
    await page.locator('#review').click();
    await page.locator('#download').focus();
    const output = await seal(page);
    assert.match(output, /DTSTART;VALUE=DATE:20000229\r\nDTEND;VALUE=DATE:20000301\r\nSUMMARY:Hearing/);
  });
});
