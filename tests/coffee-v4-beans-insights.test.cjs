'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const Workspace = require('../coffee-workspace.js');
const Insights = require('../coffee-insights.js');
const GrinderGuide = require('../coffee-grinder-guide.js');

test('computeBeanBestSpec picks highest-rated cup (most recent tie-breaker), tracks latestCup/latestNext, and isolates by beanId', () => {
  const cups = [
    {
      id: 'c-inc',
      date: '2026-12-25T08:00:00Z',
      incomplete: true,
      rating: 5,
      next: 'should be ignored',
      recipe: { name: 'Incomplete', beanId: 'b1', bean: 'Yirgacheffe', dose: 15, temp: 95, grind: '20', dripper: 'V60', steps: [{ type: '注水', sec: 120, water: 240 }] }
    },
    {
      id: 'c-old-5',
      date: '2026-12-10T08:00:00Z',
      rating: 5,
      next: 'old note',
      recipe: { name: 'V60 Classic', beanId: 'b1', bean: 'Yirgacheffe', dose: 15, temp: 92, grind: '22', dripper: 'HARIO V60', steps: [{ type: '悶蒸注水', sec: 35, water: 45 }, { type: '注水', sec: 110, water: 180 }] }
    },
    {
      id: 'c-tie-5',
      date: '2026-12-18T08:00:00Z',
      rating: 5,
      next: 'dialed in',
      recipe: { name: 'OREA Sweet', beanId: 'b1', bean: 'Yirgacheffe', dose: 15, temp: 93, grind: '23', dripper: 'OREA V4', steps: [{ type: '悶蒸注水', sec: 40, water: 45 }, { type: '注水', sec: 120, water: 195 }] }
    },
    {
      id: 'c-latest-4',
      date: '2026-12-20T09:00:00Z',
      rating: 4,
      next: 'Try 1 click finer next time',
      recipe: { name: 'V60 Fast', beanId: 'b1', bean: 'Yirgacheffe', dose: 15, temp: 91, grind: '24', dripper: 'HARIO V60', steps: [{ type: '注水', sec: 130, water: 225 }] }
    },
    {
      id: 'c-other-bag',
      date: '2026-12-22T09:00:00Z',
      rating: 5,
      next: 'different bag',
      recipe: { name: 'Other Bag', beanId: 'b2', bean: 'Yirgacheffe', dose: 15, temp: 88, grind: '18', dripper: 'Origami', steps: [{ type: '注水', sec: 120, water: 225 }] }
    },
    {
      id: 'c-legacy-no-id',
      date: '2026-12-01T08:00:00Z',
      rating: 4,
      next: 'legacy brew',
      recipe: { name: 'Legacy V60', bean: 'Legacy Kenya', dose: 16, temp: 94, grind: '21', method: '手沖', steps: [{ type: '注水', sec: 150, water: 256 }] }
    }
  ];

  // 0 matches returns null
  assert.equal(Insights.computeBeanBestSpec(cups, 'b-missing', 'No Such Bean'), null);
  assert.equal(Insights.computeBeanBestSpec([cups[0]], 'b1', 'Yirgacheffe'), null);

  // b1 matches 3 completed cups, ignores incomplete & b2
  const spec = Insights.computeBeanBestSpec(cups, 'b1', 'Yirgacheffe');
  assert.ok(spec);
  assert.equal(spec.count, 3);
  assert.equal(spec.bestCup.id, 'c-tie-5', 'tie-breaker picks more recent 5-star cup');
  assert.equal(spec.bestTemp, 93);
  assert.equal(spec.bestGrind, '23');
  assert.equal(spec.bestRatio, 16);
  assert.equal(spec.bestRating, 5);
  assert.equal(spec.bestRecipeName, 'OREA Sweet');
  assert.equal(spec.bestDripper, 'OREA V4');
  assert.equal(spec.latestCup.id, 'c-latest-4');
  assert.equal(spec.latestNext, 'Try 1 click finer next time');

  // Legacy fallback by beanName when beanId is absent
  const legacySpec = Insights.computeBeanBestSpec(cups, '', 'Legacy Kenya');
  assert.ok(legacySpec);
  assert.equal(legacySpec.count, 1);
  assert.equal(legacySpec.bestRatio, 16);
  assert.equal(legacySpec.bestDripper, '手沖');
});

test('computePersonalGrindBias detects finer, coarser, match, and insufficient data', () => {
  const mkCup = (id, rating, grinder, grind, method = '手沖', shape = '錐形', extra = {}) => ({
    id,
    date: '2026-12-20T08:00:00Z',
    rating,
    ...extra,
    recipe: { name: 'Brew', method, shape, grinder, grind, dose: 15, temp: 92, steps: [{ type: '注水', sec: 120, water: 225 }] }
  });

  // Fewer than 3 high-rated cups -> null
  assert.equal(
    Insights.computePersonalGrindBias([
      mkCup('1', 5, 'Comandante C40', '17'),
      mkCup('2', 4, 'Comandante C40', '18'),
      mkCup('3', 3, 'Comandante C40', '17'), // rating < 4 ignored
      mkCup('4', 5, 'Comandante C40', '17', '手沖', '錐形', { incomplete: true }) // incomplete ignored
    ], 'comandante-c40', GrinderGuide),
    null
  );

  // Finer bias on C40 (default conical pour-over 550-680um => ~18-23 clicks, mid ~20.5)
  const finerRes = Insights.computePersonalGrindBias([
    mkCup('1', 5, 'Comandante C40', '17'),
    mkCup('2', 4, 'Comandante C40', '18'),
    mkCup('3', 5, 'Comandante C40', '17'),
    mkCup('4', 5, '1Zpresso ZP6 Special', '5.5') // other grinder ignored
  ], 'comandante-c40', GrinderGuide);
  assert.ok(finerRes);
  assert.equal(finerRes.count, 3);
  assert.equal(finerRes.direction, 'finer');
  assert.ok(finerRes.avgDeltaClicks < -1);
  assert.ok(finerRes.textZh.includes('細約'));
  assert.ok(finerRes.textEn.includes('finer'));

  // Coarser bias on ZP6 (default conical pour-over 550-680um => ~3.8-4.5, mid ~4.15 -> 41.5 clicks)
  const coarserRes = Insights.computePersonalGrindBias([
    mkCup('1', 5, '1Zpresso ZP6 Special', '4.8'),
    mkCup('2', 4, '1Zpresso ZP6 Special', '5.0'),
    mkCup('3', 5, '1Zpresso ZP6 Special', '4.9')
  ], '1zpresso-zp6', GrinderGuide);
  assert.ok(coarserRes);
  assert.equal(coarserRes.count, 3);
  assert.equal(coarserRes.direction, 'coarser');
  assert.ok(coarserRes.avgDeltaClicks > 5);
  assert.ok(coarserRes.textZh.includes('粗約'));
  assert.ok(coarserRes.textEn.includes('coarser'));

  // Match bias on Timemore C5 Pro (default conical pour-over 550-680um => ~10.2 to 15, mid ~38.5 clicks -> ~12.2 / 13)
  const matchRes = Insights.computePersonalGrindBias([
    mkCup('1', 5, 'Timemore C5 Pro', '12.2'),
    mkCup('2', 4, 'Timemore C5 Pro', '13'),
    mkCup('3', 5, 'Timemore C5 Pro', '12.2')
  ], null, GrinderGuide); // auto-detects grinderId
  assert.ok(matchRes);
  assert.equal(matchRes.count, 3);
  assert.equal(matchRes.direction, 'match');
  assert.ok(Math.abs(matchRes.avgDeltaClicks) < 0.8);
  assert.ok(matchRes.textZh.includes('吻合'));
  assert.ok(matchRes.textEn.includes('matches'));
});

test('normalizeBeanCatalog and beanOK preserve optional rebuy and reflectionNote', () => {
  const data = {
    beanCatalog: {
      version: 1,
      items: [
        {
          id: 'b-yes',
          active: false,
          bean: '巴拿馬 翡翠莊園 藝伎',
          roaster: 'Simple Kaffa',
          origin: 'Panama',
          process: '水洗',
          roast: '淺焙',
          roastDate: '2026-11-01',
          openDate: '2026-11-10',
          finishedDate: '2026-12-01',
          rebuy: 'yes',
          reflectionNote: '  93°C 1:16 表現最乾淨，花香炸裂！  '
        },
        {
          id: 'b-invalid',
          active: false,
          bean: '肯亞 AA',
          roaster: '',
          origin: 'Kenya',
          process: '水洗',
          roast: '淺焙',
          roastDate: '',
          openDate: '',
          rebuy: 'definitely-not-valid',
          reflectionNote: 'R'.repeat(1500)
        }
      ]
    }
  };

  const cat = Workspace.normalizeBeanCatalog(data);
  assert.equal(Workspace.catalogOK(cat), true);
  assert.equal(cat.items.length, 2);
  assert.equal(cat.items[0].rebuy, 'yes');
  assert.equal(cat.items[0].reflectionNote, '93°C 1:16 表現最乾淨，花香炸裂！');

  assert.equal('rebuy' in cat.items[1], false, 'invalid rebuy stripped');
  assert.equal(cat.items[1].reflectionNote.length, 1000, 'reflectionNote clamped to 1000 chars');

  const validBase = { id: 'x', active: false, bean: 'Test', roaster: '', origin: '', process: '', roast: '', roastDate: '', openDate: '' };
  for (const rb of [undefined, '', 'yes', 'maybe', 'no']) {
    assert.ok(Workspace.beanOK({ ...validBase, rebuy: rb }), `rebuy=${String(rb)} should be valid`);
  }
  assert.ok(!Workspace.beanOK({ ...validBase, rebuy: 'invalid' }));
  assert.ok(!Workspace.beanOK({ ...validBase, reflectionNote: 'x'.repeat(1001) }));
  assert.ok(!Workspace.beanOK({ ...validBase, reflectionNote: 123 }));
});

test('Frankenbrew beanComponents multi-bean stock deduction and clean() preservation', () => {
  const allBeans = [
    { id: 'bA', active: true, bean: '衣索比亞 日曬', roaster: '', origin: '', process: '', roast: '淺焙', roastDate: '', openDate: '', bagWeight: 200 },
    { id: 'bB', active: true, bean: '哥倫比亞 水洗', roaster: '', origin: '', process: '', roast: '中淺焙', roastDate: '', openDate: '', bagWeight: 200 }
  ];
  const cups = [
    // Single-bean cup on bA: deducts 15g from bA
    {
      id: 'c1',
      date: '2026-12-18T08:00:00Z',
      rating: 4,
      recipe: { beanId: 'bA', bean: '衣索比亞 日曬', dose: 15, steps: [{ type: '注水', sec: 120, water: 225 }] }
    },
    // Frankenbrew 2-bean blend: 9g bA + 6g bB = 15g total
    {
      id: 'c2',
      date: '2026-12-20T09:00:00Z',
      rating: 5,
      recipe: {
        beanId: 'bA',
        bean: '特調 60/40',
        dose: 15,
        beanComponents: [
          { beanId: 'bA', bean: '衣索比亞 日曬', grams: 9 },
          { beanId: 'bB', bean: '哥倫比亞 水洗', grams: 6 }
        ],
        steps: [{ type: '注水', sec: 120, water: 225 }]
      }
    },
    // Incomplete blend cup: must NOT deduct from either bean
    {
      id: 'c3',
      date: '2026-12-21T09:00:00Z',
      incomplete: true,
      rating: 2,
      recipe: {
        dose: 15,
        beanComponents: [
          { beanId: 'bA', bean: '衣索比亞 日曬', grams: 10 },
          { beanId: 'bB', bean: '哥倫比亞 水洗', grams: 5 }
        ],
        steps: [{ type: '注水', sec: 120, water: 225 }]
      }
    }
  ];

  const statsMap = Workspace.computeBeanCupStatsMap(allBeans, cups);
  const stA = statsMap.get('bA');
  const stB = statsMap.get('bB');

  assert.equal(stA.count, 2);
  assert.equal(stA.usedGrams, 24, '15g single + 9g blend = 24g');
  assert.equal(stA.avgRating, 4.5);

  assert.equal(stB.count, 1);
  assert.equal(stB.usedGrams, 6, '6g blend deducted from bB');
  assert.equal(stB.avgRating, 5);

  // clean() preserves beanComponents and stepTemp / valve on steps
  const cleaned = Workspace.clean({
    name: 'Switch Blend',
    dose: 15,
    temp: 92,
    guideEvents: [{ step: 0 }],
    guideCursor: 1,
    guideMode: 'auto',
    beanComponents: [
      { beanId: 'bA', bean: '衣索比亞 日曬', grams: 9.5 },
      { beanId: 'bB', bean: '哥倫比亞 水洗', grams: 5.5 }
    ],
    steps: [
      { type: '悶蒸注水', sec: 40, water: 45, note: '高溫悶蒸', stepTemp: 93, valve: 'closed' },
      { type: '注水', sec: 60, water: 180, note: '降溫注水', stepTemp: 86, valve: 'open' }
    ]
  });
  assert.equal('guideEvents' in cleaned, false);
  assert.equal('guideCursor' in cleaned, false);
  assert.equal('guideMode' in cleaned, false);
  assert.deepEqual(cleaned.beanComponents, [
    { beanId: 'bA', bean: '衣索比亞 日曬', grams: 9.5 },
    { beanId: 'bB', bean: '哥倫比亞 水洗', grams: 5.5 }
  ]);
  assert.equal(cleaned.steps[0].stepTemp, 93);
  assert.equal(cleaned.steps[0].valve, 'closed');
  assert.equal(cleaned.steps[1].stepTemp, 86);
  assert.equal(cleaned.steps[1].valve, 'open');
});

test('coffee-recipe-share.js removes 500ms setInterval polling while keeping event listeners', () => {
  const src = fs.readFileSync(path.join(ROOT, 'coffee-recipe-share.js'), 'utf8');
  assert.equal(src.includes('setInterval'), false, 'must not poll hash with setInterval');
  assert.ok(src.includes("addEventListener('hashchange',consume"), 'hashchange listener retained');
  assert.ok(src.includes("addEventListener('popstate',consume"), 'popstate listener retained');
  assert.ok(src.includes("addEventListener('visibilitychange'"), 'visibilitychange listener retained');
});

test('Wave 1-C structural checks: workspace staging tray/save-next/restInfo/logs perf & cloud-sync iOS standalone UX', () => {
  const wsSrc = fs.readFileSync(path.join(ROOT, 'coffee-workspace.js'), 'utf8');
  assert.ok(wsSrc.includes('window.CoffeeBeanRestInfo=beanRestInfo'), 'exports CoffeeBeanRestInfo');
  assert.ok(wsSrc.includes('旋轉 90°') && wsSrc.includes('裁切邊緣') && wsSrc.includes('開始 AI 辨識'), '2-slot staging tray with rotate/crop/scan buttons');
  assert.ok(wsSrc.includes('儲存並掃描下一包') && wsSrc.includes('Save & Scan Next'), 'Save & Scan Next button present');
  assert.ok(wsSrc.includes('今日開封'), 'Today openDate chip present');
  assert.ok(wsSrc.includes('if(history&&history.hidden){logsDirty=true;return;}'), 'logs() defers DOM work when #history is hidden');
  assert.equal(wsSrc.includes('JSON.stringify(c).toLowerCase().includes(q)'), false, 'logs() no longer runs JSON.stringify(c) on filter renders');

  const csSrc = fs.readFileSync(path.join(ROOT, 'coffee-cloud-sync.js'), 'utf8');
  assert.equal(csSrc.includes('getRedirectResult(auth).catch(() => {})'), false, 'getRedirectResult errors are no longer swallowed silently');
  assert.ok(csSrc.includes('iOS 主畫面 App 受限於 Safari 跨網域登入政策'), 'iOS standalone PWA redirect guidance toast present');
  assert.ok(csSrc.includes("reason: 'ios-standalone-unsupported'"), 'deleteAccountAndCloudData guards iOS standalone PWA upfront before wiping Firestore');
});
