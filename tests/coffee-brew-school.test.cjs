const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const School = require('../coffee-brew-school.js');
const Steps = require('../coffee-step-model.js');

const ROOT = path.resolve(__dirname, '..');

test('CoffeeBrewSchool defines Pour-Over and Inverted AeroPress courses with illustrated 3-phase steps', () => {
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
      assert.ok(s.img && s.img.startsWith('./assets/brew-school/'));
      const diskPath = path.join(ROOT, s.img.split('?')[0].replace(/^\.\//, ''));
      assert.ok(fs.existsSync(diskPath), `Missing illustration asset: ${diskPath}`);
      assert.equal(s.phases.length, 3, `${s.id} should define 3 sequential phases`);
      for (const ph of s.phases) {
        assert.ok(ph.labelZh && ph.labelEn && ph.statusZh && ph.statusEn);
      }

      const svgZh = School.getStepSvg(s.id, false);
      const svgEn = School.getStepSvg(s.id, true);
      assert.match(svgZh, /<svg[\s\S]*<\/svg>/);
      assert.match(svgEn, /<svg[\s\S]*<\/svg>/);
      assert.match(svgZh, /data-phase-idx="0"/);
      assert.match(svgZh, /data-phase-idx="1"/);
      assert.match(svgZh, /data-phase-idx="2"/);
      assert.doesNotMatch(svgEn, /[\u4e00-\u9fff\u3040-\u30ff]/);
      assert.ok(s.titleZh && s.titleEn && s.tipZh && s.tipEn);
    }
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
