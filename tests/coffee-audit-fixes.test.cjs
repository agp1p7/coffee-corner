'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const FlavorWheel = require('../coffee-flavor-wheel.js');
const Workspace = require('../coffee-workspace.js');
const I18n = require('../coffee-i18n.js');

function makeFakeTextarea(initial = '') {
  let inputEvents = 0;
  return {
    value: initial,
    dispatchEvent(ev) {
      if (ev && ev.type === 'input') inputEvents++;
      return true;
    },
    get inputCount() {
      return inputEvents;
    }
  };
}

test('B6: flavor wheel toggleTasteToken preserves [熱]/[溫]/[涼] stage prefixes without stray separators and dispatches input', () => {
  const ta = makeFakeTextarea('[熱] ');
  FlavorWheel.toggleTasteToken(ta, '水蜜桃', false);
  assert.equal(ta.value, '[熱] 水蜜桃');
  assert.equal(ta.inputCount, 1);

  FlavorWheel.toggleTasteToken(ta, '佛手柑', false);
  assert.equal(ta.value, '[熱] 水蜜桃、佛手柑');
  assert.equal(ta.inputCount, 2);

  // Add second stage line and append onto last line
  ta.value += '\n[溫] ';
  FlavorWheel.toggleTasteToken(ta, '蜂蜜', false);
  assert.equal(ta.value, '[熱] 水蜜桃、佛手柑\n[溫] 蜂蜜');

  // Active token detection across multi-line text ignores stage prefixes
  const tokens = FlavorWheel.getTasteTokenSet(ta.value);
  assert.equal(tokens.has('水蜜桃'), true);
  assert.equal(tokens.has('佛手柑'), true);
  assert.equal(tokens.has('蜂蜜'), true);
  assert.equal(tokens.has('[熱]'), false);
  assert.equal(tokens.has('[溫]'), false);

  // Remove token from first line cleanly without touching second line
  FlavorWheel.toggleTasteToken(ta, '佛手柑', false);
  assert.equal(ta.value, '[熱] 水蜜桃\n[溫] 蜂蜜');

  // Remove last remaining token on [熱] line keeps [熱] prefix without stray 、
  FlavorWheel.toggleTasteToken(ta, '水蜜桃', false);
  assert.equal(ta.value, '[熱] \n[溫] 蜂蜜');

  // English stage prefixes work with ", " separator
  const taEn = makeFakeTextarea('[Hot] Jasmine\n[Warm] ');
  FlavorWheel.toggleTasteToken(taEn, 'Honey', true);
  assert.equal(taEn.value, '[Hot] Jasmine\n[Warm] Honey');
  FlavorWheel.toggleTasteToken(taEn, 'Caramel', true);
  assert.equal(taEn.value, '[Hot] Jasmine\n[Warm] Honey, Caramel');
  FlavorWheel.toggleTasteToken(taEn, 'Jasmine', true);
  assert.equal(taEn.value, '[Hot] \n[Warm] Honey, Caramel');

  // Plain unprefixed single token removes cleanly to empty string
  const taPlain = makeFakeTextarea('柑橘');
  FlavorWheel.toggleTasteToken(taPlain, '柑橘', false);
  assert.equal(taPlain.value, '');
});

test('B6: coffee-tasting-ui.js toggleTokenInField preserves multi-line stage prefixes and dispatches input', () => {
  const src = fs.readFileSync(path.join(ROOT, 'coffee-tasting-ui.js'), 'utf8');
  const m = src.match(/const STAGE_PREFIX_RE=[\s\S]*?function toggleTokenInField\(el,token\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'toggleTokenInField block should exist in coffee-tasting-ui.js');
  const ctx = {
    document: { documentElement: { lang: 'zh-Hant' } },
    Event: class FakeEvent { constructor(type, opts) { this.type = type; this.bubbles = !!(opts && opts.bubbles); } }
  };
  vm.createContext(ctx);
  vm.runInContext(m[0], ctx);

  const ta = makeFakeTextarea('[熱] ');
  ctx.toggleTokenInField(ta, '花香');
  assert.equal(ta.value, '[熱] 花香');
  assert.equal(ta.inputCount, 1);

  ta.value = '[熱] 花香、柑橘\n[涼] 紅茶';
  ctx.toggleTokenInField(ta, '花香');
  assert.equal(ta.value, '[熱] 柑橘\n[涼] 紅茶');

  ctx.toggleTokenInField(ta, '回甘');
  assert.equal(ta.value, '[熱] 柑橘\n[涼] 紅茶、回甘');
  assert.equal(ctx.getTasteTokenSet(ta.value).has('回甘'), true);
});

test('M6: normalizeBeanCatalog and beanOK preserve optional varietal and altitude', () => {
  const data = {
    beanCatalog: {
      version: 1,
      items: [
        {
          id: 'bean-1',
          active: true,
          bean: '衣索比亞 耶加雪菲',
          roaster: 'Simple Kaffa',
          origin: 'Ethiopia Yirgacheffe',
          varietal: '  74110 / Heirloom  ',
          altitude: '  1950–2100 m  ',
          process: '水洗',
          roast: '淺焙',
          roastDate: '2026-12-20',
          openDate: '2026-12-25',
          beanFlavor: '白花、水蜜桃、檸檬'
        },
        {
          id: 'bean-2',
          active: true,
          bean: '肯亞 AA',
          roaster: '',
          origin: 'Kenya',
          varietal: '   ',
          altitude: null,
          process: '水洗',
          roast: '淺焙',
          roastDate: '',
          openDate: ''
        }
      ]
    }
  };

  const cat = Workspace.normalizeBeanCatalog(data);
  assert.equal(Workspace.catalogOK(cat), true);
  assert.equal(cat.items.length, 2);
  assert.equal(cat.items[0].varietal, '74110 / Heirloom');
  assert.equal(cat.items[0].altitude, '1950–2100 m');
  assert.equal('varietal' in cat.items[1], false, 'blank varietal should be omitted');
  assert.equal('altitude' in cat.items[1], false, 'null altitude should be omitted');

  // Length clamping
  const longData = {
    beanCatalog: {
      version: 1,
      items: [{ id: 'bean-long', active: true, bean: 'Test', varietal: 'V'.repeat(200), altitude: 'A'.repeat(150) }]
    }
  };
  const normLong = Workspace.normalizeBeanCatalog(longData);
  assert.equal(normLong.items[0].varietal.length, 120);
  assert.equal(normLong.items[0].altitude.length, 80);
  assert.ok(Workspace.beanOK(normLong.items[0]));

  // Check editBean no longer jams varietal/altitude into origin parentheses
  const wsSrc = fs.readFileSync(path.join(ROOT, 'coffee-workspace.js'), 'utf8');
  assert.ok(wsSrc.includes("'品種（選填）'") && wsSrc.includes("'海拔（選填）'"), 'editBean has varietal & altitude fields');
  assert.ok(!wsSrc.includes('`${controls.origin.value}（${extra}）`'), 'AI scan populates varietal/altitude directly instead of origin parens');
});

test('B4: coffee-cloud-sync.js guards saveSyncMeta on applyDbToMemoryAndUI return value and normalizes recipes/cups/equipment', () => {
  const src = fs.readFileSync(path.join(ROOT, 'coffee-cloud-sync.js'), 'utf8');

  // 1. Structural check: syncWithCloud must check applied = applyDbToMemoryAndUI(...) before saveSyncMeta
  const syncIdx = src.indexOf('const applied = applyDbToMemoryAndUI(updatedDB, true);');
  const saveMetaIdx = src.indexOf('saveSyncMeta(userId,', syncIdx);
  assert.ok(syncIdx > 0, 'syncWithCloud captures boolean return value from applyDbToMemoryAndUI');
  assert.ok(saveMetaIdx > syncIdx, 'saveSyncMeta occurs after applyDbToMemoryAndUI check');
  const guardSlice = src.slice(syncIdx, saveMetaIdx);
  assert.ok(guardSlice.includes('if (!applied)'), 'checks if (!applied)');
  assert.ok(guardSlice.includes("state: 'error'"), 'sets error state when validation fails');
  assert.ok(guardSlice.includes('return;'), 'returns early before saveSyncMeta to prevent tombstoning cloud docs');

  // 2. Behavioral check of cleanItemForLocal extracted into an isolated VM sandbox
  const startMark = 'const VOLATILE_KEYS = new Set([';
  const endMark = 'function prepareCloudPayload(';
  const sIdx = src.indexOf(startMark);
  const eIdx = src.indexOf(endMark);
  assert.ok(sIdx > 0 && eIdx > sIdx, 'cleanItemForLocal section located');
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(src.slice(sIdx, eIdx), ctx);

  // Recipe normalization & clamping
  const cleanRec = ctx.cleanItemForLocal('recipes', {
    id: 'r1',
    name: null,
    method: undefined,
    dripper: null,
    dose: 999,
    temp: 5,
    cold: -10,
    ice: 5000,
    notes: undefined,
    steps: [{ type: '注水', sec: 30, water: 200, note: null }]
  });
  assert.equal(cleanRec.name, '未命名配方');
  assert.equal(cleanRec.method, '手沖');
  assert.equal(cleanRec.dripper, '');
  assert.equal(cleanRec.notes, '');
  assert.equal(cleanRec.dose, 200);
  assert.equal(cleanRec.temp, 15);
  assert.equal(cleanRec.cold, 0);
  assert.equal(cleanRec.ice, 3000);
  assert.equal(cleanRec.steps[0].note, '');

  // Cup normalization
  const cleanCup = ctx.cleanItemForLocal('cups', {
    id: 'c1',
    date: '2026-12-30T08:00:00.000Z',
    seconds: 150,
    breaks: 1,
    rating: 7,
    acidity: 4.6,
    sweetness: 0,
    bitterness: '',
    body: null,
    yieldMass: -5,
    tds: 1.38,
    strength: null,
    taste: undefined,
    next: null,
    markers: [30, 'bad', -2, 75],
    recipe: { id: 'r1', name: 'V60', dose: 0, temp: 120, cold: -1, ice: 10, steps: [{ type: '注水', sec: 30, water: 100, note: null }] }
  });
  assert.equal(cleanCup.rating, 5);
  assert.equal(cleanCup.acidity, 5);
  assert.equal(cleanCup.sweetness, 1);
  assert.equal(cleanCup.bitterness, null);
  assert.equal(cleanCup.body, null);
  assert.equal(cleanCup.yieldMass, null);
  assert.equal(cleanCup.tds, 1.38);
  assert.equal(cleanCup.strength, '');
  assert.equal(cleanCup.taste, '');
  assert.equal(cleanCup.next, '');
  assert.deepEqual(Array.from(cleanCup.markers), [30, 75]);
  assert.equal(cleanCup.recipe.dose, 0.1);
  assert.equal(cleanCup.recipe.temp, 100);
  assert.equal(cleanCup.recipe.cold, 0);

  // Equipment preserves primary & zeroOffset
  const cleanGrinder = ctx.cleanItemForLocal('equipment', {
    id: 'eq1',
    type: 'grinder',
    name: '1Zpresso ZP6',
    primary: true,
    zeroOffset: '紅點在 0.2'
  });
  assert.equal(cleanGrinder.primary, true);
  assert.equal(cleanGrinder.zeroOffset, '紅點在 0.2');
});

test('M7: manifest.webmanifest declares share_target enctype and standalone display mode', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.deepEqual(manifest.display_override, ['standalone', 'fullscreen']);
  assert.equal(manifest.share_target.enctype, 'application/x-www-form-urlencoded');
});

test('M7: coffee-i18n formatStep omits +0 g on wait/drawdown steps and keeps +water on pour steps', () => {
  assert.equal(I18n.formatStep({ type: '等待／斷水', sec: 30, water: 0, note: '' }), 'Wait / pause pouring 30 s');
  assert.equal(I18n.formatStep({ type: '滴濾／等待完成', sec: 45, water: 0, note: '' }), 'Drawdown / finish 45 s');
  assert.equal(I18n.formatStep({ type: '悶蒸注水', sec: 10, water: 40, note: '' }), 'Bloom pour 10 s +40 g');
  assert.equal(I18n.formatStep({ type: '注水', sec: 30, water: 120, note: 'center' }), 'Pour 30 s +120 g center');
});

test('M7: recipe-draft-fix isRecipeDifferent detects extended bean & equipment metadata fields', () => {
  const mock = String.raw`
    const elements = new Map();
    function $(id) {
      if (!elements.has(id)) elements.set(id, { onclick: () => {}, onchange: null, textContent: '', value: '', children: [], replaceChildren() { this.children = []; }, append(x) { this.children.push(x); }, addEventListener() {} });
      return elements.get(id);
    }
    const cp = x => JSON.parse(JSON.stringify(x));
    let seq = 0;
    const uid = () => String(++seq);
    let db = { recipes: [{ id: 'saved', name: 'saved', method: '手沖', dripper: 'V60', grinder: 'C5 Pro', bean: 'Ethiopia', dose: 15, temp: 92, cold: 0, ice: 0, grind: '14', notes: '', steps: [{ type: '注水', sec: 30, water: 200, note: '' }], favorite: false }], cups: [] };
    let selected = 'saved', run = null, current = cp(db.recipes[0]);
    function read() { return { ...cp(current), id: selected }; }
    function e(tag, text) { return { textContent: text, value: '' }; }
    function fill(r) { current = cp(r); }
    function sample() { return { id: uid(), name: 's', method: '手沖', favorite: false }; }
    function noUndo() {}
    function reset() {}
    function msg() {}
    function save() { return true; }
    function valid() { return read(); }
    function ask(t, f) { f(); }
    function load() {}
    const setTimeout = () => 0;
    const clearTimeout = () => {};
  `;
  const ctx = { console, window: { addEventListener() {} } };
  vm.createContext(ctx);
  vm.runInContext(mock + fs.readFileSync(path.join(ROOT, 'recipe-draft-fix.js'), 'utf8'), ctx);
  const diff = ctx.window.CoffeeRecipeVersions.isRecipeDifferent;

  const base = {
    name: 'V60', method: '手沖', dripper: 'V60', shape: '錐形', material: '陶瓷',
    grinder: 'C5 Pro', bean: 'Ethiopia', roaster: 'R1', origin: 'Yirgacheffe',
    process: '水洗', roast: '淺焙', roastDate: '2026-12-01', openDate: '2026-12-10',
    beanId: 'b1', dripperEquipmentId: 'd1', grinderEquipmentId: 'g1',
    filter: 'Abaca', waterSource: 'RO', dose: 15, temp: 92, cold: 0, ice: 0, grind: '14', notes: '',
    steps: [{ type: '注水', sec: 30, water: 225, note: '' }]
  };
  assert.equal(diff(base, { ...base }), false);
  for (const [k, v] of [
    ['shape', '平底'],
    ['material', '玻璃'],
    ['roaster', 'R2'],
    ['origin', 'Kenya'],
    ['process', '日曬'],
    ['roast', '中焙'],
    ['roastDate', '2026-12-15'],
    ['openDate', '2026-12-20'],
    ['beanId', 'b2'],
    ['dripperEquipmentId', 'd2'],
    ['grinderEquipmentId', 'g2']
  ]) {
    assert.equal(diff(base, { ...base, [k]: v }), true, `expected diff for ${k}`);
  }
});

test('B5 & M2 & M7 static checks: share card loader, PWA banner positioning/apostrophes, equipment search localization', () => {
  const wsSrc = fs.readFileSync(path.join(ROOT, 'coffee-workspace.js'), 'utf8');
  assert.ok(wsSrc.includes("window.CoffeeLazy.load('shareCard')"), 'uses CoffeeLazy.load("shareCard")');
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const swCardMatch = swSrc.match(/coffee-share-card-renderer\.js\?v=[A-Za-z0-9_.\-]+/);
  assert.ok(swCardMatch, 'sw.js precaches versioned coffee-share-card-renderer.js');
  assert.ok(wsSrc.includes(swCardMatch[0]), `fallback URL matches sw.js (${swCardMatch[0]})`);
  assert.ok(wsSrc.includes('document.fonts.load(\'600 24px "JetBrains Mono"\')'), 'preloads JetBrains Mono before canvas draw');
  assert.ok(wsSrc.includes('!(result&&result.qrDrawn)'), 'skips legacy classic QR overlay when renderer already drew QR');

  const pwaSrc = fs.readFileSync(path.join(ROOT, 'coffee-pwa.js'), 'utf8');
  assert.ok(pwaSrc.includes('#coffeeInstallPromptBanner{position:fixed;top:64px;right:16px;'), 'PWA install banner positioned top-right');
  assert.ok(!pwaSrc.includes("browser’s") && !pwaSrc.includes("Safari’s"), 'curly apostrophes replaced with straight ASCII apostrophes');
  assert.ok(pwaSrc.includes("browser\\'s Install") && pwaSrc.includes("Safari\\'s Share"), 'ASCII apostrophes present');

  const eqSrc = fs.readFileSync(path.join(ROOT, 'coffee-equipment.js'), 'utf8');
  assert.ok(!eqSrc.includes("setAttribute('aria-label','Search equipment')"), 'no hardcoded English aria-label');
  assert.ok(eqSrc.includes("'搜尋器材名稱、品牌或型號…'"), 'zh-Hant equipment search placeholder/label present');
});

test('B2, B3, M1, M3 & M5 regressions: beanId isolation, 31+ cup ARTICLE filter, light compare CSS, 3-col themes, passport non-double-count', () => {
  const visJs = fs.readFileSync(path.join(ROOT, 'coffee-visual-ui.js'), 'utf8');
  assert.ok(visJs.includes("el.tagName === 'ARTICLE'"), 'B3: enhanceJournalEntries filters ARTICLE cards so Show More button is untouched');
  assert.ok(visJs.includes('c.recipe.beanId === activeBeanItem.id'), 'B2: Brew Studio stock deduction prioritizes beanId');
  assert.ok(visJs.includes('const ROAST_EN ='), 'M7: visual-ui translates roast levels in EN');

  const visCss = fs.readFileSync(path.join(ROOT, 'coffee-visual-ui.css'), 'utf8');
  assert.ok(visCss.includes('repeat(3, minmax(0, 1fr))'), 'M3: 3-column balanced desktop theme grid');
  assert.ok(visCss.includes('.ws-bean-seg') && visCss.includes('grid-column: 1 / -1'), 'M3: bean segmented filter spans full width');
  assert.ok(visCss.includes('#cvStudioEditDraftBanner:not([hidden])'), 'M4: tablet zero-scroll unlocks when draft/cold-brew banner visible');

  const onbJs = fs.readFileSync(path.join(ROOT, 'coffee-onboarding.js'), 'utf8');
  assert.ok(onbJs.includes('cvSettingsGuidesCard'), 'M3: Settings guide buttons mount in dedicated card outside theme grid');

  const Passport = require('../coffee-passport.js');
  const res = Passport.computePassport({
    beanCatalog: { items: [{ id: 'b1', bean: '衣索比亞 耶加雪菲', origin: 'Ethiopia', process: '水洗' }] },
    cups: [{ id: 'c1', date: '2026-12-31T16:30:00.000Z', rating: 5, recipe: { bean: '衣索比亞 耶加雪菲', origin: 'Ethiopia', process: '水洗', dripper: 'HARIO V60 02' } }],
    cafeLogs: []
  });
  const eth = res.origins.find(o => o.code === 'ETH');
  const wsh = res.processes.find(p => p.code === 'WSH');
  assert.equal(eth.count, 1, 'M5: 1 bean + 1 brewed cup counts as 1 (not 2)');
  assert.equal(wsh.count, 1, 'M5: 1 bean + 1 brewed cup process counts as 1 (not 2)');

  const Wrapped = require('../coffee-wrapped.js');
  const rep = Wrapped.computeWrapped({
    beanCatalog: {
      items: [
        { id: 'old-bag', active: false, bean: '耶加雪菲', bagWeight: 200, bagPrice: 400 },
        { id: 'new-bag', active: true, bean: '耶加雪菲', bagWeight: 200, bagPrice: 800 }
      ]
    },
    cups: [
      { id: 'c-old', date: '2026-06-01T08:00:00.000Z', rating: 4, recipe: { beanId: 'old-bag', bean: '耶加雪菲', dose: 20, steps: [{ type: '注水', sec: 60, water: 300 }] } },
      { id: 'c-new', date: '2026-06-02T08:00:00.000Z', rating: 5, recipe: { beanId: 'new-bag', bean: '耶加雪菲', dose: 20, steps: [{ type: '注水', sec: 60, water: 300 }] } }
    ],
    cafeLogs: []
  }, 2026);
  assert.equal(rep.homeSpend, 120, 'B2: Wrapped resolves per-cup spend by beanId ($40 old bag + $80 new bag = $120)');
});
