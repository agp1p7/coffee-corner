'use strict';
const assert = require('node:assert/strict');
const GrinderGuide = require('../coffee-grinder-guide.js');
const Champs = require('../coffee-champion-recipes.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('PASS ' + name);
}

test('includes 30 mainstream grinders with monotonic anchor curves and distinct 610N ghost burr', () => {
  assert.equal(GrinderGuide.GRINDERS.length, 30);
  assert.equal(new Set(GrinderGuide.GRINDERS.map(g => g.id)).size, 30);
  assert.ok(GrinderGuide.GRINDERS.some(g => g.id === '1zpresso-x-ultra'));
  assert.equal(GrinderGuide.matchGrinderByName('小飛馬 610N 鬼齒'), 'feima-610n');
  assert.equal(GrinderGuide.matchGrinderByName('小富士 R-220 鬼齒'), 'fuji-r220');
  assert.equal(GrinderGuide.matchGrinderByName('Timemore S3'), 'timemore-s3');
  assert.equal(GrinderGuide.matchGrinderByName('DF64 Gen 2'), 'df64-gen2');
  assert.equal(GrinderGuide.matchGrinderByName('Comandante C40 Red Clix'), 'comandante-c40-red');
  for (const g of GrinderGuide.GRINDERS) {
    assert.equal(g.anchors.length, GrinderGuide.MICRON_ANCHORS.length, g.id);
    for (let i = 1; i < g.anchors.length; i++) {
      assert.ok(g.anchors[i] > g.anchors[i - 1], `monotonic anchors for ${g.id}`);
    }
  }
  const shifted = GrinderGuide.convertMicronsToDial('1zpresso-zp6', 550, 750, 'zh-Hant', '紅點在 0.2');
  assert.equal(shifted.rangeText, '4.0–5.0');
});

test('converts micron ranges cleanly across all 13 grinders', () => {
  for (const g of GrinderGuide.GRINDERS) {
    const pourOver = GrinderGuide.convertMicronsToDial(g.id, 700, 820, 'zh-Hant');
    assert.ok(pourOver.rangeText.length > 0, g.id);
    assert.ok(!/undefined|NaN/.test(pourOver.rangeText), g.id + ': ' + pourOver.rangeText);
    const aero = GrinderGuide.convertMicronsToDial(g.id, 550, 680, 'en');
    assert.ok(aero.rangeText.length > 0, g.id);
    assert.ok(!/undefined|NaN/.test(aero.rangeText), g.id + ': ' + aero.rangeText);
  }
});

test('matches user equipment names accurately including C5 ESP vs C5 Pro and X-Ultra', () => {
  assert.equal(GrinderGuide.matchGrinderByName('Timemore C5 Pro'), 'timemore-c5-pro');
  assert.equal(GrinderGuide.matchGrinderByName('泰摩 C5 ESP Pro'), 'timemore-c5-esp-pro');
  assert.equal(GrinderGuide.matchGrinderByName('1Zpresso X-Ultra'), '1zpresso-x-ultra');
  assert.equal(GrinderGuide.matchGrinderByName('1Z K-Ultra'), '1zpresso-k-ultra');
  assert.equal(GrinderGuide.matchGrinderByName('ZP6 Special'), '1zpresso-zp6');
  assert.equal(GrinderGuide.matchGrinderByName('Q Air'), '1zpresso-q-air');
  assert.equal(GrinderGuide.matchGrinderByName('KINGrinder K6'), 'kingrinder-k6');
  assert.equal(GrinderGuide.matchGrinderByName('Fellow Ode Gen 2'), 'fellow-ode-gen2');
  assert.equal(GrinderGuide.matchGrinderByName('Baratza Encore ESP'), 'baratza-encore-esp');
  assert.equal(GrinderGuide.matchGrinderByName('小飛馬 600N'), 'feima-600n');
  assert.equal(GrinderGuide.matchGrinderByName('Niche Zero'), 'niche-zero');
  assert.equal(GrinderGuide.matchGrinderByName('Comandante C40'), 'comandante-c40');
  assert.equal(GrinderGuide.matchGrinderByName('Timemore C3 Pro'), 'timemore-c3');
});

test('formats X-Ultra rot.num.click notation and standard bilingual guide text', () => {
  const xUltra = GrinderGuide.convertMicronsToDial('1zpresso-x-ultra', 700, 820, 'zh-Hant');
  assert.match(xUltra.rangeText, /^\d+\.\d+\.\d+–\d+\.\d+\.\d+$/);

  const tpl = Champs.CHAMPIONS.find(c => c.id === 'chad-wang-2017');
  const zh = GrinderGuide.formatGrindGuide(tpl, { lang: 'zh-Hant', grinderId: '1zpresso-x-ultra' });
  const en = GrinderGuide.formatGrindGuide(tpl, { lang: 'en', grinderId: '1zpresso-x-ultra' });
  assert.ok(zh.includes('1Zpresso X-Ultra') && zh.includes('μm') && zh.includes('鎖死歸零'), zh);
  assert.ok(en.includes('1Zpresso X-Ultra') && en.includes('μm') && en.includes('rot.num.click'), en);
});

test('infers micron ranges from C5 Pro notes or method fallbacks', () => {
  const fromNotesSingle = GrinderGuide.inferMicronRange({
    method: '愛樂壓',
    notes: '【推薦研磨】中研磨（C5 Pro 刻度 11–15.2）。'
  });
  assert.ok(fromNotesSingle.minUm >= 540 && fromNotesSingle.maxUm <= 710, JSON.stringify(fromNotesSingle));

  const fromNotesMulti = GrinderGuide.inferMicronRange({
    method: '手沖',
    notes: '【推薦研磨】中細至中研磨（C5 Pro 刻度 14 ～ 1圈2）。'
  });
  assert.ok(fromNotesMulti.minUm >= 640 && fromNotesMulti.maxUm <= 760, JSON.stringify(fromNotesMulti));

  const fromNotesLegacyPlus = GrinderGuide.inferMicronRange({
    method: '手沖',
    notes: 'C5 Pro 刻度 14–1圈+2'
  });
  assert.ok(fromNotesLegacyPlus.minUm >= 640 && fromNotesLegacyPlus.maxUm <= 760, JSON.stringify(fromNotesLegacyPlus));

  const fromNotesEn = GrinderGuide.inferMicronRange({
    method: '手沖',
    notes: 'C5 Pro dial 14.2 to 1r 4.1'
  });
  assert.ok(fromNotesEn.minUm >= 660 && fromNotesEn.maxUm <= 860, JSON.stringify(fromNotesEn));

  const fallbackAero = GrinderGuide.inferMicronRange({ method: '愛樂壓' });
  assert.equal(fallbackAero.minUm, 450);
  assert.equal(fallbackAero.maxUm, 580);

  const fallbackV60 = GrinderGuide.inferMicronRange({ method: '手沖' });
  assert.equal(fallbackV60.minUm, 550);
  assert.equal(fallbackV60.maxUm, 680);
});

test('aligns Timemore C5 Pro conversion with calibrated smooth curve and user-tested 1圈2', () => {
  assert.equal(GrinderGuide.convertMicronsToDial('timemore-c5-pro', 650, 650, 'zh-Hant').rangeText, '14');
  assert.equal(GrinderGuide.convertMicronsToDial('timemore-c5-pro', 750, 750, 'zh-Hant').rangeText, '1圈2');
  assert.equal(GrinderGuide.convertMicronsToDial('timemore-c5-pro', 750, 750, 'en').rangeText, '1r\u00A02');
  assert.equal(GrinderGuide.convertMicronsToDial('timemore-c5-pro', 850, 850, 'zh-Hant').rangeText, '1圈4.1');
  assert.equal(GrinderGuide.convertMicronsToDial('timemore-c5-pro', 820, 950, 'zh-Hant').rangeText, '1圈3.2 ～ 1圈6.2');
  assert.equal(GrinderGuide.convertMicronsToDial('timemore-c5-pro', 1100, 1250, 'zh-Hant').rangeText, '1圈10.1 ～ 1圈13.2');
  assert.equal(GrinderGuide.convertMicronsToDial('timemore-c5-pro', 560, 680, 'zh-Hant').rangeText, '11–15.1');
});

test('clamps physical dial ceilings for Ode Gen 2, Encore ESP, and Feima 600N', () => {
  assert.equal(GrinderGuide.convertMicronsToDial('fellow-ode-gen2', 1400, 1500, 'zh-Hant').rangeText, '11');
  assert.equal(GrinderGuide.convertMicronsToDial('baratza-encore-esp', 1400, 1500, 'zh-Hant').rangeText, '40');
  assert.equal(GrinderGuide.convertMicronsToDial('feima-600n', 1700, 1800, 'zh-Hant').rangeText, '8');
});

test('aligns multi-source calibrated curves for C5 ESP Pro, Q Air, K-Ultra, X-Ultra, and Niche Zero', () => {
  assert.equal(GrinderGuide.convertMicronsToDial('timemore-c5-esp-pro', 550, 680, 'zh-Hant').rangeText, '50–66 格');
  assert.equal(GrinderGuide.convertMicronsToDial('1zpresso-q-air', 550, 680, 'zh-Hant').rangeText, '1.5.1–1.8.2');
  assert.equal(GrinderGuide.convertMicronsToDial('1zpresso-k-ultra', 550, 680, 'zh-Hant').rangeText, '5.8–7.0');
  assert.equal(GrinderGuide.convertMicronsToDial('1zpresso-x-ultra', 550, 680, 'zh-Hant').rangeText, '1.3.8–1.5.8');
  assert.equal(GrinderGuide.convertMicronsToDial('niche-zero', 550, 680, 'zh-Hant').rangeText, '31–39');
  assert.equal(GrinderGuide.convertMicronsToDial('1zpresso-zp6', 400, 400, 'zh-Hant').rangeText, '3.1');
  assert.equal(GrinderGuide.convertMicronsToDial('1zpresso-zp6', 550, 750, 'zh-Hant').rangeText, '3.8–4.8');
  assert.equal(GrinderGuide.convertMicronsToDial('1zpresso-zp6', 820, 950, 'zh-Hant').rangeText, '5.2–5.8');
});

test('all 136 champion and drink recipes convert cleanly across all 13 grinders', () => {
  for (const tpl of Champs.CHAMPIONS) {
    for (const g of GrinderGuide.GRINDERS) {
      const text = GrinderGuide.formatGrindGuide(tpl, { lang: 'zh-Hant', grinderId: g.id });
      assert.ok(text.includes(g.name) && text.includes('μm'), `${tpl.id} / ${g.id}: ${text}`);
    }
  }
});

test('does not duplicate grinder label when recipe.grindGuide already contains formatted text', () => {
  const rec = {
    method: '手沖',
    grindGuide: '中粗研磨 · 小飛馬 600N / 楊家 600N 刻度 4.5–5（約 800–930 μm · 刀盤輕觸歸0 · 1–8刻度）',
    grindMinUm: 800,
    grindMaxUm: 930
  };
  const out = GrinderGuide.formatGrindGuide(rec, { lang: 'zh-Hant', grinderId: 'feima-600n' });
  const matches = out.match(/小飛馬 600N/g) || [];
  assert.equal(matches.length, 1, 'expected single grinder name occurrence: ' + out);
});

console.log(JSON.stringify({ passed, failed: 0 }));
