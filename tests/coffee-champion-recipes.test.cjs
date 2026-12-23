'use strict';
const assert = require('node:assert/strict');
const CoffeeSteps = require('../coffee-step-model.js');
const CoffeeGrinderGuide = require('../coffee-grinder-guide.js');
const Champs = require('../coffee-champion-recipes.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('PASS ' + name);
}

const METHODS = new Set(['手沖', '愛樂壓', '浸泡式', '越南滴濾壺', '其他']);
const SHAPES = new Set(['錐形', '平底', '梯形', '浸泡／閥門式', '其他／不適用']);
const MATERIALS = new Set(['樹脂／塑膠', '陶瓷', '玻璃', '金屬', '其他／未填']);
const ROASTS = new Set(['未填', '淺焙', '中淺焙', '中焙', '中深焙', '深焙']);

function assertValidRecipe(r) {
  assert.equal(typeof r.id, 'string');
  assert.ok(r.id.length > 0);
  assert.ok(r.name.trim().length > 0 && r.name.length <= 300);
  assert.ok(METHODS.has(r.method), 'valid method: ' + r.method);
  assert.ok(SHAPES.has(r.shape), 'valid shape: ' + r.shape);
  assert.ok(MATERIALS.has(r.material), 'valid material: ' + r.material);
  assert.ok(ROASTS.has(r.roast), 'valid roast: ' + r.roast);
  assert.equal(r.grind, '', 'grind should remain empty string for numeric input safety');
  assert.ok(r.dose > 0 && r.dose <= 200);
  assert.ok(r.temp >= 0 && r.temp <= 100);
  assert.equal(r.cold, 0);
  assert.equal(r.ice, 0);
  CoffeeSteps.validateSteps(r);
  const sum = CoffeeSteps.summary(r);
  assert.ok(sum.water > 0 && sum.water <= 10000);
}

test('includes 136 curated master, champion, and coffee drink recipes including pour-over, hybrid, iced, AeroPress, and drinks', () => {
  assert.equal(Champs.CHAMPIONS.length, 136);
  assert.equal(new Set(Champs.CHAMPIONS.map(c => c.id)).size, 136);
  const aeroCount = Champs.CHAMPIONS.filter(c => c.method === '愛樂壓').length;
  const pourCount = Champs.CHAMPIONS.filter(c => c.method === '手沖' || c.method === '浸泡式').length;
  const drinksAll = Champs.CHAMPIONS.filter(Champs.isDrinkRecipe);
  const newDrinks = Champs.CHAMPIONS.filter(c => c.category === 'drinks');
  assert.ok(aeroCount >= 30, 'expected >= 30 AeroPress recipes, got ' + aeroCount);
  assert.ok(pourCount >= 68, 'expected >= 68 pour-over/hybrid recipes, got ' + pourCount);
  assert.equal(newDrinks.length, 36, 'expected 36 new drink recipes');
  assert.equal(newDrinks.filter(c => c.drinkGroup === 'fruit').length, 18);
  assert.equal(newDrinks.filter(c => c.drinkGroup === 'milk').length, 18);
  assert.equal(drinksAll.length, 41, 'expected 41 total drink recipes (36 new + 5 existing)');
  assert.ok(Champs.CHAMPIONS.some(c => c.id === 'aeropress-iced-latte-espresso'));
  assert.ok(Champs.CHAMPIONS.some(c => c.id === 'hoffmann-aeropress-iced-latte'));
  assert.ok(Champs.CHAMPIONS.some(c => c.id === 'brewing-ceremony-seoul'));
  assert.ok(Champs.CHAMPIONS.some(c => c.id === 'tetsu-10-pour'));
  assert.ok(Champs.CHAMPIONS.some(c => c.id === 'glitch-tokyo-v60'));
  assert.ok(Champs.CHAMPIONS.some(c => c.id === 'cafec-deep27-10g'));
  assert.ok(Champs.CHAMPIONS.some(c => c.id === 'aeropress-inverted-daily'));
  assert.ok(Champs.CHAMPIONS.some(c => c.id === 'drink-espresso-tonic-aeropress'));
  assert.ok(Champs.CHAMPIONS.some(c => c.id === 'drink-vietnamese-egg-coffee-hot'));
});

test('all 41 drink recipes have bilingual drinkIngredients, source attribution on new drinks, and accurate dose scaling', () => {
  const drinksAll = Champs.CHAMPIONS.filter(Champs.isDrinkRecipe);
  assert.equal(drinksAll.length, 41);
  for (const tpl of drinksAll) {
    assert.ok(tpl.drinkGroup === 'fruit' || tpl.drinkGroup === 'milk', 'valid drinkGroup: ' + tpl.id);
    assert.ok(Array.isArray(tpl.drinkIngredients) && tpl.drinkIngredients.length > 0, 'drinkIngredients present: ' + tpl.id);
    if (tpl.category === 'drinks') {
      assert.ok(typeof tpl.source === 'string' && tpl.source.trim().length > 0, 'source present: ' + tpl.id);
      assert.ok(tpl.notes.includes('【資料來源】'), 'notes include source line: ' + tpl.id);
    }
    const scaled = Champs.scaleDrinkIngredients(tpl, tpl.dose * 0.5);
    assert.equal(scaled.length, tpl.drinkIngredients.length);
    tpl.drinkIngredients.forEach((orig, i) => {
      assert.ok(typeof orig.name === 'string' && orig.name.trim().length > 0, 'ingredient zh name: ' + tpl.id);
      assert.ok(typeof orig.nameEn === 'string' && orig.nameEn.trim().length > 0, 'ingredient en name: ' + tpl.id);
      if (orig.amount > 0) {
        const expected = Math.round(orig.amount * 0.5 * 10) / 10;
        assert.equal(scaled[i].amount, expected, `ingredient scaling mismatch on ${tpl.id} / ${orig.name}`);
      } else {
        assert.equal(scaled[i].amount, 0);
      }
    });
  }
});

test('all 136 built recipes pass strict schema and CoffeeSteps validation', () => {
  for (const tpl of Champs.CHAMPIONS) {
    assert.ok(typeof tpl.grindGuide === 'string' && tpl.grindGuide.includes('C5 Pro') && !/C40/i.test(tpl.grindGuide), 'C5 Pro grindGuide present: ' + tpl.id);
    assert.ok(typeof tpl.grindGuideEn === 'string' && tpl.grindGuideEn.includes('C5 Pro') && !/C40/i.test(tpl.grindGuideEn), 'C5 Pro grindGuideEn present: ' + tpl.id);
    assert.ok(Number.isFinite(tpl.grindMinUm) && Number.isFinite(tpl.grindMaxUm) && tpl.grindMinUm > 200 && tpl.grindMaxUm >= tpl.grindMinUm, 'valid micron range: ' + tpl.id);
    assert.ok(/研磨/.test(tpl.notes) && !/C40/i.test(tpl.notes), 'notes include C5 Pro grind guidance: ' + tpl.id);
    for (const lang of ['zh-Hant', 'en']) {
      const r = Champs.buildRecipeFromTemplate(tpl, { lang });
      assertValidRecipe(r);
      assert.equal(r.grindGuide, tpl.grindGuide);
      assert.equal(r.grindGuideEn, tpl.grindGuideEn);
    }
  }
});

test('all 9 Tetsu 4:6 taste & strength combinations pass validation and preserve 40/60 split', () => {
  const tetsu = Champs.CHAMPIONS.find(c => c.id === 'tetsu-46');
  assert.ok(tetsu);
  for (const dose of [15, 20, 25]) {
    for (const tasteMode of ['balance', 'sweet', 'bright']) {
      for (const strengthMode of ['light', 'standard', 'strong']) {
        const r = Champs.buildRecipeFromTemplate(tetsu, { targetDose: dose, tasteMode, strengthMode });
        assertValidRecipe(r);
        const sum = CoffeeSteps.summary(r);
        const expectedWater = Math.round(tetsu.baseTotalWater * (dose / tetsu.dose) * 10) / 10;
        assert.ok(Math.abs(sum.water - expectedWater) <= 0.2, `Expected ~${expectedWater}, got ${sum.water}`);
      }
    }
  }
});

test('all 136 recipes pass dose scaling for 12g, 15g, 18g, 20g, 25g', () => {
  for (const tpl of Champs.CHAMPIONS) {
    for (const targetDose of [12, 15, 18, 20, 25]) {
      const r = Champs.buildRecipeFromTemplate(tpl, { targetDose });
      assertValidRecipe(r);
      assert.equal(r.dose, targetDose);
    }
  }
});

test('scaleGramText scales gram amounts while preserving flow rate, temperature, ratios, and grind dial', () => {
  const input = '20g 粉對 300g 水（1:15）；約 6–7g/s、60/60/50/100g，range 60–70g，93°C，C5 Pro 刻度 13.5–15，15.5 g 參考';
  const out = Champs.scaleGramText(input, 0.75);
  assert.ok(out.includes('15g 粉對 225g 水（1:15）'), out);
  assert.ok(out.includes('6–7g/s'), out);
  assert.ok(out.includes('45/45/37.5/75g'), out);
  assert.ok(out.includes('45–52.5g'), out);
  assert.ok(out.includes('93°C'), out);
  assert.ok(out.includes('C5 Pro 刻度 13.5–15'), out);
  assert.ok(out.includes('11.6 g'), out);
});

test('buildRecipeFromTemplate scales step notes and recipe notes on dose change', () => {
  const matt = Champs.CHAMPIONS.find(c => c.id === 'matt-winton-2021');
  const mattScaled = Champs.buildRecipeFromTemplate(matt, { targetDose: 15 });
  assert.equal(mattScaled.dose, 15);
  assert.ok(mattScaled.steps[0].note.includes('45g') && !mattScaled.steps[0].note.includes('60g'), mattScaled.steps[0].note);
  assert.ok(mattScaled.steps[1].note.includes('90g') && !mattScaled.steps[1].note.includes('120g'), mattScaled.steps[1].note);
  assert.ok(mattScaled.notes.includes('15g') && mattScaled.notes.includes('225g') && mattScaled.notes.includes('93°C') && mattScaled.notes.includes('88°C'), mattScaled.notes);

  const devil = Champs.CHAMPIONS.find(c => c.id === 'tetsu-devil');
  assert.ok(devil);
  const devilScaled = Champs.buildRecipeFromTemplate(devil, { targetDose: 15 });
  assert.equal(devilScaled.dose, 15);
  assert.ok(devilScaled.steps[0].note.includes('45g'), devilScaled.steps[0].note);
  assert.ok(devilScaled.steps[3].note.includes('120g') && devilScaled.steps[3].note.includes('210g'), devilScaled.steps[3].note);
  assert.ok(devilScaled.notes.includes('90g') && devilScaled.notes.includes('210g') && devilScaled.notes.includes('90°C') && devilScaled.notes.includes('70°C'), devilScaled.notes);

  const latte = Champs.CHAMPIONS.find(c => c.id === 'aeropress-iced-latte-espresso');
  assert.ok(latte);
  const latteScaled = Champs.buildRecipeFromTemplate(latte, { targetDose: 15 });
  assert.equal(latteScaled.dose, 15);
  assert.ok(latteScaled.steps[0].note.includes('62.5g'), latteScaled.steps[0].note);
  assert.ok(latteScaled.steps[4].note.includes('66.7g') && latteScaled.steps[4].note.includes('125g'), latteScaled.steps[4].note);
});

test('all 136 recipes have zero C5 Pro dial drift vs CoffeeGrinderGuide and calibrated micron ranges', () => {
  for (const tpl of Champs.CHAMPIONS) {
    const convZh = CoffeeGrinderGuide.convertMicronsToDial('timemore-c5-pro', tpl.grindMinUm, tpl.grindMaxUm, 'zh-Hant');
    const convEn = CoffeeGrinderGuide.convertMicronsToDial('timemore-c5-pro', tpl.grindMinUm, tpl.grindMaxUm, 'en');
    assert.ok(tpl.grindGuide.includes(convZh.rangeText), `zh drift on ${tpl.id}: ${tpl.grindGuide} vs ${convZh.rangeText}`);
    assert.ok(tpl.grindGuideEn.includes(convEn.rangeText), `en drift on ${tpl.id}: ${tpl.grindGuideEn} vs ${convEn.rangeText}`);
    assert.ok(tpl.notes.includes(convZh.rangeText), `notes drift on ${tpl.id}: expected ${convZh.rangeText}`);
  }
  const seoul = Champs.CHAMPIONS.find(c => c.id === 'brewing-ceremony-seoul');
  assert.equal(seoul.grindMinUm, 750);
  assert.equal(seoul.grindMaxUm, 750);
  assert.equal(CoffeeGrinderGuide.convertMicronsToDial('timemore-c5-pro', 750, 750, 'zh-Hant').rangeText, '1圈2');

  const hoffmannV60 = Champs.CHAMPIONS.find(c => c.id === 'james-hoffmann-v60');
  assert.ok(hoffmannV60.grindMinUm >= 500 && hoffmannV60.grindMaxUm <= 650);
  const hoffmannAero = Champs.CHAMPIONS.find(c => c.id === 'hoffmann-aeropress-classic');
  assert.ok(hoffmannAero.grindMinUm >= 420 && hoffmannAero.grindMaxUm <= 580);
  const tetsu46 = Champs.CHAMPIONS.find(c => c.id === 'tetsu-46');
  assert.ok(tetsu46.grindMinUm >= 800 && tetsu46.grindMaxUm <= 960);
});

console.log(JSON.stringify({ passed, failed: 0 }));
