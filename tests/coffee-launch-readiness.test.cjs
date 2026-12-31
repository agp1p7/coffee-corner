'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const Scanner = require('../coffee-bean-scanner.js');
const Pwa = require('../coffee-pwa.js');
const BrewFlow = require('../coffee-brew-flow.js');

function makeMemStorage() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k)
  };
}

test('AI daily scan quota enforces 20/day limit, resets on new local day, and classifies DAILY_QUOTA', () => {
  const storage = makeMemStorage();
  const day1 = Date.parse('2026-12-26T09:00:00');
  const day2 = Date.parse('2026-12-27T09:00:00');

  assert.equal(Scanner.DAILY_SCAN_LIMIT, 20);
  const q0 = Scanner.getDailyQuota({ storage, now: day1 });
  assert.equal(q0.used, 0);
  assert.equal(q0.remaining, 20);
  assert.equal(q0.exceeded, false);

  for (let i = 1; i <= 20; i++) {
    const q = Scanner.consumeDailyQuota({ storage, now: day1 });
    assert.equal(q.used, i);
    assert.equal(q.remaining, 20 - i);
  }

  let caught = null;
  try {
    Scanner.checkDailyQuota({ storage, now: day1 });
  } catch (e) {
    caught = e;
  }
  assert.ok(caught && caught.code === 'DAILY_QUOTA', 'expected DAILY_QUOTA error at limit');

  const classified = Scanner.classifyScanError(caught);
  assert.equal(classified.code, 'DAILY_QUOTA');
  assert.match(classified.zh, /20/);
  assert.match(classified.en, /20\/day/);

  // Next local day resets cleanly
  const qNext = Scanner.getDailyQuota({ storage, now: day2 });
  assert.equal(qNext.used, 0);
  assert.equal(qNext.remaining, 20);
  assert.equal(qNext.exceeded, false);
});

test('zero-PII error telemetry ring buffer caps at 20 entries, redacts emails & URL query/hash, and gates Vercel analytics', () => {
  const storage = makeMemStorage();
  const diag = Pwa.createDiagnostics(storage, {
    window: { innerWidth: 390, innerHeight: 844, matchMedia: () => ({ matches: false }) },
    document: { documentElement: { lang: 'en', dataset: { theme: 'washi' } }, querySelector: () => ({ textContent: '3.1.0' }) },
    navigator: { onLine: true, userAgent: 'TestAgent/1.0' }
  });

  for (let i = 0; i < 25; i++) {
    diag.recordError({
      type: 'error',
      msg: `Boom #${i} user@example.com https://coffee-corner-xi.vercel.app/#r=secretPayload?foo=bar`,
      src: 'https://coffee-corner-xi.vercel.app/coffee-workspace.js?v=57',
      line: i + 1,
      col: 2
    });
  }
  const errors = diag.getErrors();
  assert.equal(errors.length, 20, 'ring buffer keeps latest 20 entries');
  assert.ok(errors[0].msg.includes('Boom #5'), 'drops oldest 5 entries');
  assert.ok(errors[19].msg.includes('Boom #24'), 'keeps newest entry');
  assert.doesNotMatch(errors[19].msg, /user@example\.com|secretPayload|foo=bar/, 'redacts email and URL query/hash');
  assert.doesNotMatch(errors[19].src, /\?v=57/, 'strips query string from src URL');

  const issueUrl = diag.buildIssueUrl('en');
  assert.ok(issueUrl.startsWith('https://github.com/agp1p7/coffee-corner/issues/new?'));
  assert.ok(issueUrl.includes('390x844'));
  assert.equal(Pwa.APP_VERSION, '3.5');
  assert.equal(diag.getSummary().version, '3.5');

  // Vercel analytics is opt-in only so deployments without Vercel Web Analytics enabled produce 0 HTTP 404s
  assert.equal(Pwa.shouldInjectVercelAnalytics({ hostname: 'coffee-corner-xi.vercel.app' }, { onLine: true }, {}), false);
  assert.equal(Pwa.shouldInjectVercelAnalytics({ hostname: 'coffee-corner-xi.vercel.app' }, { onLine: true }, { __ENABLE_VERCEL_ANALYTICS__: true }), true);
  assert.equal(Pwa.shouldInjectVercelAnalytics({ hostname: 'coffee-corner-xi.vercel.app' }, { onLine: false }, { __ENABLE_VERCEL_ANALYTICS__: true }), false);
  assert.equal(Pwa.shouldInjectVercelAnalytics({ hostname: 'localhost' }, { onLine: true }, { __ENABLE_VERCEL_ANALYTICS__: true }), false);
  assert.equal(Pwa.shouldInjectVercelAnalytics({ hostname: '127.0.0.1' }, { onLine: true }, { __ENABLE_VERCEL_ANALYTICS__: true }), false);

  assert.equal(Pwa.shouldShowInstallBanner({ visits: 1, cupCount: 0, isStandalone: false, dismissed: false, hasPrompt: true }), false);
  assert.equal(Pwa.shouldShowInstallBanner({ visits: 2, cupCount: 0, isStandalone: false, dismissed: false, hasPrompt: true }), true);
  assert.equal(Pwa.shouldShowInstallBanner({ visits: 1, cupCount: 1, isStandalone: false, dismissed: false, isIosSafari: true }), true);
  assert.equal(Pwa.shouldShowInstallBanner({ visits: 5, cupCount: 3, isStandalone: false, dismissed: true, hasPrompt: true }), false);
  assert.equal(Pwa.shouldShowInstallBanner({ visits: 5, cupCount: 3, isStandalone: true, dismissed: false, hasPrompt: true }), false);
});

test('CoffeeAudio synthesizes warm chimes safely, respects #sound mute toggle, and computes liquid pour fill accurately', () => {
  const oscCalls = [];
  const vibCalls = [];
  const fakeCtx = {
    currentTime: 1.0,
    state: 'running',
    destination: {},
    createOscillator() {
      const node = {
        type: '',
        frequency: { setValueAtTime(f, t) { oscCalls.push({ f, t }); } },
        connect() {},
        start() {},
        stop() {}
      };
      return node;
    },
    createGain() {
      return {
        gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {}
      };
    }
  };
  let soundChecked = true;
  const audioApi = BrewFlow.createCoffeeAudio({
    context: fakeCtx,
    isEnabled: () => soundChecked,
    window: { matchMedia: () => ({ matches: false }) },
    navigator: { vibrate: p => vibCalls.push(p) }
  });

  assert.equal(audioApi.playTick(3), true);
  assert.equal(audioApi.playPreCue(), true);
  assert.equal(audioApi.playStep(), true);
  assert.equal(audioApi.playComplete(), true);
  assert.ok(oscCalls.length >= 12, 'plays multi-harmonic warm tones across cues');
  assert.equal(vibCalls.length, 4, 'triggers subtle haptic patterns when enabled');

  // Muted state suppresses sound & vibration
  soundChecked = false;
  const beforeCalls = oscCalls.length;
  assert.equal(audioApi.playStep(), false);
  assert.equal(oscCalls.length, beforeCalls);

  // Liquid fill percentage calculations
  const steps = [
    { type: '悶蒸注水', sec: 30, water: 50 },
    { type: '等待／斷水', sec: 15, water: 0 },
    { type: '注水', sec: 60, water: 150 },
    { type: '滴濾／等待完成', sec: 45, water: 0 }
  ];
  const s0Mid = BrewFlow.computeLiquidLevel(steps, 0, 15000, 0);
  assert.equal(s0Mid.fillPct, 12.5);
  assert.equal(s0Mid.isActivelyPouring, true);
  assert.equal(s0Mid.currentWater, 25);

  const s1Wait = BrewFlow.computeLiquidLevel(steps, 1, 35000, 30000);
  assert.equal(s1Wait.fillPct, 25);
  assert.equal(s1Wait.isActivelyPouring, false);

  const s2Half = BrewFlow.computeLiquidLevel(steps, 2, 75000, 45000);
  assert.equal(s2Half.fillPct, 62.5);
  assert.equal(s2Half.isActivelyPouring, true);

  const s3Draw = BrewFlow.computeLiquidLevel(steps, 3, 120000, 105000);
  assert.equal(s3Draw.fillPct, 100);
  assert.equal(s3Draw.isActivelyPouring, false);
});

test('launch readiness static files (privacy.html, terms.html, robots.txt, sitemap.xml) and GA Gemini models exist', () => {
  const rootDir = path.resolve(__dirname, '..');
  for (const file of ['privacy.html', 'terms.html', 'robots.txt', 'sitemap.xml']) {
    const content = fs.readFileSync(path.join(rootDir, file), 'utf8');
    assert.ok(content.length > 40, `${file} should be non-empty`);
  }
  const syncSrc = fs.readFileSync(path.join(rootDir, 'coffee-cloud-sync.js'), 'utf8');
  assert.ok(syncSrc.includes('gemini-3.5-flash-lite') && syncSrc.includes('gemini-3.5-flash'), 'uses active Gemini 3.5 Flash models');
  assert.ok(!syncSrc.includes('gemini-2.5-flash-lite'), 'does not use retired gemini-2.5-flash-lite');
  assert.ok(syncSrc.includes('deleteAccountAndCloudData'), 'exposes cloud account & data deletion');
  assert.ok(syncSrc.includes('reauthenticateWithPopup') && syncSrc.includes('isDeletingAccount'), 'guards cloud deletion against re-upload races');
  assert.ok(syncSrc.includes('canCreate()') && syncSrc.includes('AUTH_REQUIRED'), 'guards CoffeeShortShare.create for anonymous users');
});
