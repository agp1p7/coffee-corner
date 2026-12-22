'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const wn = require('../coffee-whats-new.js');

function makeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v))
  };
}

test('RELEASE_NOTES includes bilingual title and non-empty items', () => {
  assert.ok(wn.RELEASE_ID);
  assert.ok(wn.RELEASE_NOTES.versionZh.length > 0);
  assert.ok(wn.RELEASE_NOTES.versionEn.length > 0);
  assert.ok(Array.isArray(wn.RELEASE_NOTES.items) && wn.RELEASE_NOTES.items.length >= 4);
  for (const item of wn.RELEASE_NOTES.items) {
    assert.ok(item.titleZh && item.titleEn && item.descZh && item.descEn);
  }
});

test('shouldAutoShow waits for onboarding on brand-new users', () => {
  const fresh = makeStorage({});
  assert.equal(wn.shouldAutoShow(fresh), false);
});

test('shouldAutoShow returns true once for returning users and false after markSeen', () => {
  const returning = makeStorage({ [wn.ONBOARDING_KEY]: '1' });
  assert.equal(wn.shouldAutoShow(returning), true);
  wn.markSeen(returning);
  assert.equal(returning.getItem(wn.STORAGE_KEY), wn.RELEASE_ID);
  assert.equal(wn.shouldAutoShow(returning), false);
});

test('index.html and sw.js include coffee-whats-new.js', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  assert.ok(html.includes('coffee-whats-new.js?v=1'));
  assert.ok(sw.includes('./coffee-whats-new.js?v=1'));
});
