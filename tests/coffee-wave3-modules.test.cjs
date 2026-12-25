const test = require('node:test');
const assert = require('node:assert/strict');

const Wheel = require('../coffee-flavor-wheel.js');
const Insights = require('../coffee-insights.js');
const Passport = require('../coffee-passport.js');
const Wrapped = require('../coffee-wrapped.js');
const Scanner = require('../coffee-bean-scanner.js');

const sampleDb = {
  beanCatalog: {
    items: [
      { id: 'b1', active: true, bean: '衣索比亞 耶加雪菲 沃卡', roaster: '興波', origin: '衣索比亞', process: '水洗', roast: '淺焙', roastDate: '2026-12-10', bagWeight: 227, bagPrice: 550 },
      { id: 'b2', active: true, bean: '阿里山 鄒築園 藝伎', roaster: '鄒築園', origin: '台灣 阿里山', process: '蜜處理', roast: '淺焙', roastDate: '2026-12-12', bagWeight: 100, bagPrice: 900 },
      { id: 'b3', active: true, bean: '衣索比亞 古吉 新豆', roaster: '新店', origin: '衣索比亞', process: '水洗', roast: '淺焙', roastDate: '2026-12-20' }
    ]
  },
  cups: [
    {
      id: 'c1', date: '2026-12-20T09:00:00Z', seconds: 165, rating: 5, acidity: 4, sweetness: 5, bitterness: 1, body: 3,
      taste: '[熱] 茉莉花、佛手柑、[溫] 水蜜桃、紅茶尾韻', next: '維持現狀即可',
      recipe: { name: 'V60 淺焙', beanId: 'b1', bean: '衣索比亞 耶加雪菲 沃卡', roaster: '興波', origin: '衣索比亞', process: '水洗', roast: '淺焙', roastDate: '2026-12-10', dripper: 'HARIO V60 02', method: '手沖', dose: 15, temp: 93, steps: [{ type: '悶蒸注水', sec: 40, water: 40 }, { type: '注水', sec: 120, water: 195 }] }
    },
    {
      id: 'c2', date: '2026-12-21T09:00:00Z', seconds: 170, rating: 4, acidity: 4, sweetness: 4, bitterness: 1, body: 3,
      taste: '佛手柑、柑橘、水蜜桃', next: '水溫 92°C 再試一次',
      recipe: { name: 'OREA 平底', beanId: 'b2', bean: '阿里山 鄒築園 藝伎', roaster: '鄒築園', origin: '台灣 阿里山', process: '蜜處理', roast: '淺焙', roastDate: '2026-12-12', dripper: 'OREA V4', method: '手沖', dose: 15, temp: 92, steps: [{ type: '悶蒸注水', sec: 40, water: 40 }, { type: '注水', sec: 130, water: 190 }] }
    },
    {
      id: 'c3', date: '2026-12-22T09:00:00Z', seconds: 12, rating: 1, incomplete: true, taste: '太酸',
      recipe: { name: '短杯', beanId: 'b1', bean: '衣索比亞 耶加雪菲 沃卡', dose: 15, temp: 85, steps: [{ type: '注水', sec: 120, water: 200 }] }
    }
  ],
  cafeLogs: [
    { id: 'cf1', shop: 'Simple Kaffa', drink: '巴拿馬 翡翠莊園 藝伎', origin: '巴拿馬', price: 320, rating: 5, date: '2026-12-22T14:00:00Z' }
  ]
};

test('CoffeeFlavorWheel provides 8 SCA categories with valid SVG donut arc paths', () => {
  assert.equal(Wheel.WHEEL_CATEGORIES.length, 8);
  const path = Wheel.donutArcPath(150, 150, 42, 95, 0, 44);
  assert.match(path, /^M /);
  assert.match(path, /Z$/);
});

test('CoffeeInsights computes taste fingerprint, sweet-spots, new-bean starter hint, and bean reflection', () => {
  const fp = Insights.computeTasteFingerprint(sampleDb.cups);
  assert.equal(fp.totalCups, 2); // incomplete excluded
  assert.equal(fp.highCups, 2);
  assert.ok(fp.topFlavors.some(f => f.name === '佛手柑'));
  assert.ok(fp.buyPrefer.includes('淺焙'));

  const ss = Insights.computeSweetSpots(sampleDb.cups);
  assert.ok(ss.temp && ss.temp.min === 92 && ss.temp.max === 93);
  assert.ok(ss.ratio && ss.ratio.count === 2);

  const hint = Insights.recommendForNewBean(sampleDb.beanCatalog.items[2], sampleDb.cups, 'zh-Hant');
  assert.ok(hint && hint.matchCount >= 1 && hint.text.includes('首沖參考'));
  assert.equal(Insights.recommendForNewBean(sampleDb.beanCatalog.items[0], sampleDb.cups, 'zh-Hant'), null);

  const ref = Insights.buildBeanReflection(sampleDb.beanCatalog.items[0], sampleDb.cups, 'zh-Hant');
  assert.ok(ref.includes('衣索比亞 耶加雪菲 沃卡') && ref.includes('1 杯'));
});

test('CoffeePassport unlocks world origins (incl. Taiwan), processes, brewers, and café check-ins', () => {
  const p = Passport.computePassport(sampleDb);
  assert.equal(p.origins.find(o => o.id === 'ethiopia').unlocked, true);
  assert.equal(p.origins.find(o => o.id === 'taiwan').unlocked, true);
  assert.equal(p.origins.find(o => o.id === 'panama').unlocked, true); // unlocked via cafeLogs
  assert.equal(p.processes.find(x => x.id === 'washed').unlocked, true);
  assert.equal(p.processes.find(x => x.id === 'honey').unlocked, true);
  assert.equal(p.brewers.find(x => x.id === 'v60').unlocked, true);
  assert.equal(p.brewers.find(x => x.id === 'flat').unlocked, true);
  assert.equal(p.summary.uniqueShops, 1);
});

test('CoffeeWrapped aggregates yearly totals, home+café spend, savings, and 6 story slides', () => {
  const years = Wrapped.getAvailableYears(sampleDb.cups, sampleDb.cafeLogs);
  assert.deepEqual(years, ['2026']);
  const w = Wrapped.computeWrapped(sampleDb, '2026');
  assert.equal(w.homeCups, 2);
  assert.equal(w.cafeCups, 1);
  assert.equal(w.totalCups, 3);
  assert.equal(w.totalDose, 30);
  assert.equal(w.cafeSpend, 320);
  assert.ok(w.homeSpend > 0 && w.totalSpend === w.homeSpend + 320);
  const slides = Wrapped.buildSlides(w, false);
  assert.equal(slides.length, 6);
  assert.equal(slides[0].big, '3');
});

test('CoffeeBeanScanner parses dual-side bag weight/price/varietal/altitude and café cards', () => {
  const b = Scanner.parseScannerJson(JSON.stringify({
    bean: 'Panama Boquete Gesha', roaster: 'Test Roaster', origin: 'Panama',
    process: 'Washed', roast: 'Light', roastDate: '2026-12-20',
    beanFlavor: 'Jasmine, Peach', bagWeight: '227g', bagPrice: 'NT$680', varietal: 'Gesha', altitude: '1850m'
  }));
  assert.equal(b.bagWeight, 227);
  assert.equal(b.bagPrice, 680);
  assert.equal(b.varietal, 'Gesha');
  assert.equal(b.altitude, '1850m');

  const cf = Scanner.parseCafeCardJson(JSON.stringify({
    shop: 'Simple Kaffa', drink: 'Kenya AA', roaster: 'Kenya', price: '220', notes: 'Blackcurrant, Grapefruit'
  }));
  assert.equal(cf.shop, 'Simple Kaffa');
  assert.equal(cf.price, 220);
});
