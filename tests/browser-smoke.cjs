const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const http = require('node:http');

const root = path.resolve(__dirname, '..');
const served = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/app.mjs', ['app.mjs', 'text/javascript; charset=utf-8']],
  ['/clinic.mjs', ['clinic.mjs', 'text/javascript; charset=utf-8']],
  ['/assets/logo.svg', ['assets/logo.svg', 'image/svg+xml']],
  ['/assets/studio.svg', ['assets/studio.svg', 'image/svg+xml']],
]);
const server = http.createServer((req, res) => {
  const asset = served.get(new URL(req.url, 'http://localhost').pathname);
  if (!asset) return res.writeHead(404).end();
  res.setHeader('Content-Type', asset[1]);
  res.end(fs.readFileSync(path.join(root, asset[0])));
});

async function main() {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const base = process.env.DEMO_URL || `http://127.0.0.1:${server.address().port}`;
  const launch = { headless: true };
  if (process.env.DEMO_CHROMIUM) launch.executablePath = process.env.DEMO_CHROMIUM;
  let browser;
  try {
    browser = await chromium.launch(launch);
    const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    const requests = [];
    desktop.on('pageerror', (err) => errors.push(err.message));
    desktop.on('request', (request) => requests.push(request.url()));
    const home = await desktop.goto(base, { waitUntil: 'networkidle' });
    assert.equal(home.status(), 200);
    assert.equal(await desktop.locator('#team-cards article').count(), 3);
    assert.equal(await desktop.locator('.hero-illustration img').evaluate((img) => img.complete && img.naturalWidth > 0), true);
    if (process.env.DEMO_SCREENSHOT) {
      const screenshot = { path: process.env.DEMO_SCREENSHOT };
      if (screenshot.path.endsWith('.jpg')) screenshot.quality = 87;
      await desktop.screenshot(screenshot);
    }

    const initialRequests = requests.length;
    await desktop.getByRole('button', { name: 'Preventive care', exact: true }).click();
    assert.equal(await desktop.locator('#team-cards article').count(), 2);
    assert.equal(await desktop.locator('#filter-status').textContent(), '2 sample clinicians shown');
    await desktop.getByRole('button', { name: 'Try booking with Dr. Elena Ruiz' }).focus();
    await desktop.keyboard.press('Enter');
    assert.equal(await desktop.getByRole('dialog').isVisible(), true);
    assert.equal(await desktop.evaluate(() => document.activeElement.id), 'booking-title');
    assert.equal(await desktop.locator('#service').inputValue(), 'preventive');
    assert.equal(await desktop.locator('#provider').inputValue(), 'elena');
    await desktop.locator('#service').selectOption('physio');
    assert.equal(await desktop.locator('#provider').inputValue(), 'dev');
    await desktop.locator('#slot').selectOption('thu');
    await desktop.getByRole('button', { name: 'Preview request' }).click();
    assert.equal(await desktop.locator('#booking-review').isVisible(), true);
    assert.equal(await desktop.locator('#review-provider').textContent(), 'Dev Shah, PT');
    await desktop.getByRole('button', { name: 'Edit choices' }).click();
    assert.equal(await desktop.locator('#slot').inputValue(), 'thu');
    await desktop.getByRole('button', { name: 'Preview request' }).click();
    await desktop.getByRole('button', { name: 'Complete demo' }).click();
    assert.match(await desktop.locator('#booking-summary').textContent(), /Physiotherapy with Dev Shah, PT · Example Thursday, 4:15 PM/);
    await desktop.getByRole('button', { name: 'Try another visit' }).click();
    assert.equal(await desktop.locator('#service').inputValue(), 'primary');
    await desktop.keyboard.press('Escape');
    assert.equal(await desktop.locator('#booking').isVisible(), false);
    assert.equal(await desktop.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Try booking with Dr. Elena Ruiz');
    assert.equal(await desktop.evaluate(() => localStorage.length + sessionStorage.length), 0);
    assert.equal(requests.length, initialRequests);
    assert.deepEqual(errors, []);

    for (const width of [320, 390]) {
      const phone = await browser.newPage({ viewport: { width, height: 780 }, isMobile: true, hasTouch: true });
      await phone.goto(base);
      assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth), width);
      await phone.getByRole('button', { name: 'Try appointment booking' }).click();
      await phone.getByRole('button', { name: 'Preview request' }).click();
      await phone.getByRole('button', { name: 'Complete demo' }).click();
      assert.equal(await phone.getByText('Sample request complete').isVisible(), true);
      await phone.close();
    }
    const noScript = await browser.newPage({ javaScriptEnabled: false });
    await noScript.goto(base);
    assert.equal(await noScript.getByRole('button', { name: 'Try appointment booking' }).isDisabled(), true);
    assert.equal(await noScript.getByRole('heading', { name: 'Care services.' }).isVisible(), true);
    console.log('Verified: screenshot, filtering, keyboard focus, three-step booking, no storage/network writes, 320/390px layouts, and no-script fallback.');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
