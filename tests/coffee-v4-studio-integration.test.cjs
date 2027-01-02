'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const CoffeeLazy = require('../coffee-lazy-loader.js');
const VisualUI = require('../coffee-visual-ui.js');
const Equipment = require('../coffee-equipment.js');

test('CoffeeLazy.MANIFEST registers bleScale and experiments with matching globals', () => {
  assert.ok(CoffeeLazy && CoffeeLazy.MANIFEST);
  assert.deepEqual(CoffeeLazy.MANIFEST.bleScale, {
    src: './coffee-ble-scale.js?v=2',
    globalKey: 'CoffeeBleScale'
  });
  assert.deepEqual(CoffeeLazy.MANIFEST.experiments, {
    src: './coffee-experiments.js?v=2',
    globalKey: 'CoffeeExperiments'
  });
});

test('sw.js bumps cache to v108, precaches bleScale & experiments, and matches versioned assets', () => {
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const visJs = fs.readFileSync(path.join(ROOT, 'coffee-visual-ui.js'), 'utf8');

  assert.ok(swSrc.includes("const CACHE_NAME = 'yiyu-coffee-shell-v108';"), 'sw.js cache bumped to v108');
  assert.ok(swSrc.includes("'./coffee-ble-scale.js?v=2'"), 'sw.js precaches coffee-ble-scale.js?v=2');
  assert.ok(swSrc.includes("'./coffee-experiments.js?v=2'"), 'sw.js precaches coffee-experiments.js?v=2');
  assert.ok(swSrc.includes("'./coffee-visual-ui.css?v=26'"), 'sw.js precaches coffee-visual-ui.css?v=26');
  assert.ok(swSrc.includes("'./coffee-visual-ui.js?v=90'"), 'sw.js precaches coffee-visual-ui.js?v=90');
  assert.ok(swSrc.includes("'./coffee-lazy-loader.js?v=4'"), 'sw.js precaches coffee-lazy-loader.js?v=4');
  assert.ok(swSrc.includes("'./coffee-recipe-share.js?v=8'"), 'sw.js keeps coffee-recipe-share.js?v=8 matched to coffee-pwa.js');

  assert.ok(htmlSrc.includes('./coffee-visual-ui.css?v=26'), 'index.html loads coffee-visual-ui.css?v=26');
  assert.ok(htmlSrc.includes('./coffee-visual-ui.js?v=90'), 'index.html loads coffee-visual-ui.js?v=90');
  assert.ok(htmlSrc.includes('./coffee-lazy-loader.js?v=4'), 'index.html loads coffee-lazy-loader.js?v=4');
  assert.ok(htmlSrc.includes('setInterval(()=>{if(running)render();},250)'), 'index.html keeps setInterval guarded by running');
  assert.ok(visJs.includes('./coffee-visual-ui.css?v=26'), 'coffee-visual-ui.js fallback CSS link matches v26');
});

test('parseRecommendedGrindMidpoint accurately parses dial ranges and seeds stepGrindText away from 0', () => {
  const parse = VisualUI.parseRecommendedGrindMidpoint;
  assert.equal(typeof parse, 'function');

  // Rotation ranges (Timemore C5 Pro)
  assert.equal(parse('1圈3.2 ～ 1圈6.2'), '1圈5');
  assert.equal(parse('Timemore C5 Pro · 建議刻度 1圈3.2 ～ 1圈6.2'), '1圈5');
  assert.equal(parse('1r 3.2 to 1r 6.2'), '1r 5');

  // Decimal ranges (ZP6 / K-Ultra)
  assert.equal(parse('4.2–5.0'), '4.6');
  assert.equal(parse('1Zpresso ZP6 Special · 4.2–5.0'), '4.6');

  // Integer ranges (Comandante C40)
  assert.equal(parse('18–22'), '20');
  assert.equal(parse('Comandante C40 · 18–22 格'), '20');

  // 3-part dot ranges (1Zpresso X-Ultra)
  assert.equal(parse('1.5.0–1.7.0'), '1.6.0');

  // Empty / non-numeric
  assert.equal(parse(''), '');
  assert.equal(parse('中研磨'), '');

  // Stepping from empty personal dial uses parsed midpoint instead of starting from 0
  assert.equal(Equipment.stepGrindText(parse('1圈3.2 ～ 1圈6.2'), -1), '1圈4.2');
  assert.equal(Equipment.stepGrindText(parse('1圈3.2 ～ 1圈6.2'), +1), '1圈5.1');
  assert.equal(Equipment.stepGrindText(parse('4.2–5.0'), -1), '4.5');
  assert.equal(Equipment.stepGrindText(parse('4.2–5.0'), +1), '4.7');
  assert.equal(Equipment.stepGrindText(parse('18–22'), -1), '19');
  assert.equal(Equipment.stepGrindText(parse('18–22'), +1), '21');
});

test('Wave 2 Brew Studio, Journal Diff, 2-Col Share Card, Sticky Editor & Grouped Settings hooks exist cleanly', () => {
  const visJs = fs.readFileSync(path.join(ROOT, 'coffee-visual-ui.js'), 'utf8');
  const visCss = fs.readFileSync(path.join(ROOT, 'coffee-visual-ui.css'), 'utf8');

  // 1. Idle interval guards
  assert.ok(visJs.includes('if (document.hidden) return;'), '250ms interval skips hidden tabs');
  assert.ok(visJs.includes('if (!document.hidden)'), '2500ms interval skips hidden tabs');

  // 2. Pending Tasting banner
  assert.ok(visJs.includes('id="cvPendingTastingBanner"'), 'renders #cvPendingTastingBanner');
  assert.ok(visJs.includes('id="cvPendingRemindBtn"') && visJs.includes('id="cvPendingRateNowBtn"'), 'pending banner actions exist');

  // 3. Roast-aware rest/peak/aged pill
  assert.ok(visJs.includes('window.CoffeeBeanRestInfo'), 'uses CoffeeBeanRestInfo');
  assert.ok(visJs.includes('養豆第') && visJs.includes('適飲巔峰期'), 'renders resting and peak pills');

  // 4. Per-bean dial-in memory, 1-tap apply, bean-first lastCupMatch & personal grind bias
  assert.ok(visJs.includes('computeBeanBestSpec') && visJs.includes('id="cvBeanBestSpecBar"') && visJs.includes('id="cvApplyBeanBestBtn"'), 'per-bean best spec bar & 1-tap apply');
  assert.ok(visJs.includes('computePersonalGrindBias') && visJs.includes('cv-grind-bias-note'), 'personal grind bias note in grind card');

  // 5. Clear-bag chip & Frankenbrew 2-bean blend
  assert.ok(visJs.includes('id="cvStudioClearBagBtn"') && visJs.includes('清袋沖煮'), 'tail-of-bag clear-bag chip');
  assert.ok(visJs.includes('cvBlendToggleBtn') && visJs.includes('beanComponents') && visJs.includes('雙豆拼配'), 'Frankenbrew 2-bean blend mode');

  // 6. Filter/Water pill, BLE Scale, A/B Experiment & unified Tools menu
  assert.ok(visJs.includes('id="cvStudioFilterWaterBtn"') && visJs.includes('openFilterWaterModal'), 'Filter/Water quick pill');
  assert.ok(visJs.includes('id="cvStudioExpBtn"') && visJs.includes('openExperimentModal'), 'A/B Blind Lab in tools menu');
  assert.ok(visJs.includes('id="cvStudioBleBtn"') && visJs.includes("CoffeeLazy.load('bleScale')"), 'BLE Smart Scale in tools menu');
  assert.ok(visJs.includes('id="cvActiveAbExpBanner"') && visJs.includes('A/B 實驗進行中'), 'active A/B experiment chip');

  // 7. Dual-ratio clarity & mobile grind-above-steps
  assert.ok(visJs.includes('總比 1:') && visJs.includes('熱萃 1:'), 'Ice/Bypass dual-ratio clarity on Water card');
  assert.ok(visJs.includes('cv-grind-mobile-top') && visJs.includes('cv-grind-desktop-card'), 'mobile top grind block & desktop card');
  assert.ok(visJs.includes('cvGrindStepDown') && visJs.includes('cvGrindStepUp'), 'mobile grind steppers');

  // 8. Journal 1-tap diff, 2-col Share Card, Sticky Editor, Grouped Settings
  assert.ok(visJs.includes('cv-diff-compare-btn') && visJs.includes('openCupDiffDialog'), 'Journal 1-tap same-bean diff');
  assert.ok(visJs.includes("compEl.scrollIntoView({ behavior: 'smooth'"), 'smooth scroll #comparison on compare');
  assert.ok(visJs.includes('cv-share-modal-body') && visJs.includes('cv-share-theme-disabled'), '2-col share card & theme disable on receipt/note');
  assert.ok(visJs.includes('cvEditorStickyBar') && visJs.includes('cv-editor-open'), 'sticky editor save/cancel bar');
  assert.ok(visJs.includes('cvSettingsBackupCard') && visJs.includes('cvSettingsPrefsCard'), 'grouped settings cards');

  // 9. CSS layout & polish hooks
  assert.ok(!visCss.includes('#brew.cv-editor-collapsed .cv-steps-section {\n        margin-top: auto;'), 'removed margin-top: auto void on desktop/tablet left column');
  assert.ok(visCss.includes('.cv-acaia-edit-mark'), 'editable metric affordance CSS');
  assert.ok(visCss.includes('.cv-grind-mobile-top') && visCss.includes('.cv-grind-desktop-card'), 'mobile grind-above-steps CSS');
  assert.ok(visCss.includes('@media (min-width: 840px)') && visCss.includes('.cv-share-modal-body'), 'desktop 2-col share card CSS');
  assert.ok(visCss.includes('#brew.cv-editor-open .cv-editor-sticky-bar'), 'sticky editor bar CSS');
  assert.ok(visCss.includes('#cvSettingsPrefsCard') && visCss.includes('.cv-settings-group-card'), 'grouped settings CSS');
});
