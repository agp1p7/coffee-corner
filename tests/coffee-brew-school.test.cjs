const test = require('node:test');
const assert = require('node:assert/strict');
const School = require('../coffee-brew-school.js');
const Steps = require('../coffee-step-model.js');

test('CoffeeBrewSchool defines Pour-Over and AeroPress courses with 5 animated steps each', () => {
  assert.ok(School.COURSES.pourover);
  assert.ok(School.COURSES.aeropress);
  assert.equal(School.COURSES.pourover.steps.length, 5);
  assert.equal(School.COURSES.aeropress.steps.length, 5);

  for (const c of [School.COURSES.pourover, School.COURSES.aeropress]) {
    assert.equal(c.faqs.length, 3);
    for (const faq of c.faqs) {
      assert.ok(faq.qZh && faq.qEn && faq.aZh && faq.aEn);
    }
    for (const s of c.steps) {
      const svgZh = School.getStepSvg(s.id, false);
      const svgEn = School.getStepSvg(s.id, true);
      assert.match(svgZh, /<svg[\s\S]*<\/svg>/);
      assert.match(svgEn, /<svg[\s\S]*<\/svg>/);
      assert.doesNotMatch(svgEn, /[\u4e00-\u9fff\u3040-\u30ff]/);
      assert.ok(s.titleZh && s.titleEn && s.tipZh && s.tipEn);
    }
    // Starter recipe preset must pass strict CoffeeSteps validation
    const full = {
      id: 'test-' + c.id,
      ...c.recipePreset
    };
    Steps.validateSteps(full);
  }

  const po4En = School.getStepSvg('po-4', true);
  assert.doesNotMatch(po4En, /[\u4e00-\u9fff\u3040-\u30ff]/);
  assert.match(po4En, /Top: center spiral/);
});
