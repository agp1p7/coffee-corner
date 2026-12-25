// tests/e2e/smoke.spec.js
// Playwright Smoke E2E across Desktop (1280x800), Mobile (390x844), and Tablet (820x1180)
const { test, expect } = require('@playwright/test');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { RELEASE_ID, STORAGE_KEY, ONBOARDING_KEY } = require('../../coffee-whats-new.js');

const ROOT = path.resolve(__dirname, '../..');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

let server;
let baseUrl;

test.beforeAll(async () => {
  server = http.createServer((req, res) => {
    const cleanPath = decodeURIComponent((req.url || '/').split('?')[0]);
    const filePath = path.join(ROOT, cleanPath === '/' ? 'index.html' : cleanPath);
    if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.afterAll(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
});

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 820, height: 1180 }
];

for (const vp of VIEWPORTS) {
  test(`smoke: ${vp.name} (${vp.width}x${vp.height}) loads with 0 errors and core modals work`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.addInitScript(({ onboardingKey, whatsNewKey, releaseId }) => {
      localStorage.setItem(onboardingKey, '1');
      localStorage.setItem(whatsNewKey, releaseId);
    }, { onboardingKey: ONBOARDING_KEY, whatsNewKey: STORAGE_KEY, releaseId: RELEASE_ID });

    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await expect(page.locator('#cvStudioStartBtn')).toBeVisible();

    // Switch to Brew Guide tab where #flowBegin and #openChampionLibraryGuide live
    await page.locator('nav button[data-tab="guide"]').click();
    await expect(page.locator('#flowBegin')).toBeVisible();

    // Open Champion Recipes (verifies lazy champions-data.json load)
    await page.locator('#openChampionLibraryGuide').click();
    await expect(page.locator('#coffeeChampionDialog')).toBeVisible();
    await expect(page.locator('#coffeeChampionDialog')).toContainText(/136|配方/);
    await page.keyboard.press('Escape');

    // Switch to My Coffee and open Insights + Passport
    await page.locator('nav button[data-tab="history"]').click();
    await expect(page.locator('#cvJournalInsightsBtn')).toBeVisible();
    await page.locator('#cvJournalInsightsBtn').click();
    await expect(page.locator('#coffeeInsightsDialog')).toBeVisible();
    await page.keyboard.press('Escape');

    await page.locator('#cvJournalPassportBtn').click();
    await expect(page.locator('#coffeePassportDialog')).toBeVisible();
    await page.keyboard.press('Escape');

    expect(errors).toEqual([]);
  });
}
