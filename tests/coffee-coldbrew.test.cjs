'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const cb = require('../coffee-coldbrew.js');

function makeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('computeColdBrew clamps duration to 8–16 hours and computes ratio and endAt', () => {
  const start = 1700000000000;
  const normal = cb.computeColdBrew(50, 500, 12, start);
  assert.equal(normal.dose, 50);
  assert.equal(normal.water, 500);
  assert.equal(normal.ratio, 10);
  assert.equal(normal.hours, 12);
  assert.equal(normal.endAt, start + 12 * 3600000);

  const clampedLow = cb.computeColdBrew(50, 500, 2, start);
  assert.equal(clampedLow.hours, 8);
  const clampedHigh = cb.computeColdBrew(50, 500, 24, start);
  assert.equal(clampedHigh.hours, 16);
});

test('remainingMs and formatRemaining report time left and ready state in zh/en', () => {
  const start = 1700000000000;
  const session = cb.computeColdBrew(50, 500, 12, start);
  const left = cb.remainingMs(session, start + 90 * 60000);
  assert.equal(left, (12 * 60 - 90) * 60000);
  assert.equal(cb.formatRemaining(left, false), '剩餘 10 小時 30 分');
  assert.equal(cb.formatRemaining(left, true), '10h 30m left');
  assert.equal(cb.formatRemaining(0, false), '浸泡完成，可以過濾了！');
  assert.equal(cb.formatRemaining(0, true), 'Ready to filter!');
});

test('loadActive and saveActive persist and clear active cold brew session', () => {
  const store = makeStorage();
  assert.equal(cb.loadActive(store), null);
  const session = cb.computeColdBrew(60, 480, 14, 1700000000000);
  cb.saveActive(store, session);
  const loaded = cb.loadActive(store);
  assert.deepEqual(loaded, session);
  cb.saveActive(store, null);
  assert.equal(cb.loadActive(store), null);
});

test('COLD_BREW_PRESETS includes true 8-16h immersion presets and is wired into index.html & sw.js', () => {
  assert.ok(Array.isArray(cb.COLD_BREW_PRESETS) && cb.COLD_BREW_PRESETS.length >= 2);
  assert.ok(cb.COLD_BREW_PRESETS.every(p => p.hours >= 8 && p.hours <= 16));
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  assert.ok(html.includes('coffee-coldbrew.js?v='));
  assert.ok(sw.includes('./coffee-coldbrew.js?v='));
});
