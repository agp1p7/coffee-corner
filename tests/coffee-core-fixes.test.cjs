'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const GrinderGuide = require('../coffee-grinder-guide.js');
globalThis.CoffeeGrinderGuide = GrinderGuide;
const Equipment = require('../coffee-equipment.js');

test('stepGrindText steps 1Zpresso X-Ultra with 60 clicks/rot and 10 sub-clicks/num', () => {
  assert.equal(Equipment.stepGrindText('1.2.8', -1, '1zpresso-x-ultra'), '1.2.7');
  assert.equal(Equipment.stepGrindText('1.2.9', +1, '1zpresso-x-ultra'), '1.3.0');
  assert.equal(Equipment.stepGrindText('1.5.9', +1, '1zpresso-x-ultra'), '2.0.0');
  assert.equal(Equipment.stepGrindText('2.0.0', -1, '1zpresso-x-ultra'), '1.5.9');
  assert.equal(Equipment.stepGrindText('1.2.8', -1, { grinder: '1Zpresso X-Ultra' }), '1.2.7');
});

test('stepGrindText steps 1Zpresso Q Air with 30 clicks/rot and 3 sub-clicks/num', () => {
  assert.equal(Equipment.stepGrindText('1.5.2', +1, '1zpresso-q-air'), '1.6.0');
  assert.equal(Equipment.stepGrindText('1.6.0', -1, '1zpresso-q-air'), '1.5.2');
  assert.equal(Equipment.stepGrindText('1.9.2', +1, '1zpresso-q-air'), '2.0.0');
  assert.equal(Equipment.stepGrindText('2.0.0', -1, '1zpresso-q-air'), '1.9.2');
  assert.equal(Equipment.stepGrindText('1.5.2', +1, { grinder: '1Zpresso Q Air / Q2' }), '1.6.0');
});

test('stepGrindText steps Timemore C5 Pro by single sub-clicks (48/rot, 3/num) without jumping full numbers', () => {
  const s1 = Equipment.stepGrindText('1圈0.2', +1, 'timemore-c5-pro');
  assert.equal(s1, '1圈1');
  const s2 = Equipment.stepGrindText(s1, +1, 'timemore-c5-pro');
  assert.equal(s2, '1圈1.1', 'must step 1 sub-click from 1圈1 instead of jumping to 1圈2');
  assert.equal(Equipment.stepGrindText(s2, +1, 'timemore-c5-pro'), '1圈1.2');
  assert.equal(Equipment.stepGrindText('1圈1.2', +1, 'timemore-c5-pro'), '1圈2');
  assert.equal(Equipment.stepGrindText('1圈1', -1, 'timemore-c5-pro'), '1圈0.2');
  assert.equal(Equipment.stepGrindText('15.2', +1, 'timemore-c5-pro'), '1圈0');
  assert.equal(Equipment.stepGrindText('1圈0', -1, 'timemore-c5-pro'), '15.2');
  assert.equal(Equipment.stepGrindText('14', +1, 'timemore-c5-pro'), '14.1');
  assert.equal(Equipment.stepGrindText('1r 0.2', +1, 'timemore-c5-pro'), '1r 1');
  assert.equal(Equipment.stepGrindText('1r 1', +1, 'timemore-c5-pro'), '1r 1.1');
  // Even without explicit grinder arg, X圈Y notation stays 48/rot, 3/num
  assert.equal(Equipment.stepGrindText('1圈1', +1), '1圈1.1');
});

test('stepGrindText preserves ZP6 decimal and C40 integer stepping', () => {
  assert.equal(Equipment.stepGrindText('4.3', +1, '1zpresso-zp6'), '4.4');
  assert.equal(Equipment.stepGrindText('4.4', -1, '1zpresso-zp6'), '4.3');
  assert.equal(Equipment.stepGrindText('4.3', +1), '4.4');
  assert.equal(Equipment.stepGrindText('24', +1, 'comandante-c40'), '25');
  assert.equal(Equipment.stepGrindText('24', -1, 'comandante-c40'), '23');
});

test('recipe-draft-fix isRecipeDifferent detects changes in dripper, method, grinder, bean, filter, waterSource, cold, and ice', () => {
  const elements = new Map();
  const mock = String.raw`
    const elements = new Map();
    function $(id) {
      if (!elements.has(id)) elements.set(id, { onclick: () => {}, onchange: null, textContent: '', value: '', children: [], replaceChildren() { this.children = []; }, append(x) { this.children.push(x); }, addEventListener() {} });
      return elements.get(id);
    }
    const cp = x => JSON.parse(JSON.stringify(x));
    let seq = 0;
    const uid = () => String(++seq);
    let db = { recipes: [{ id: 'saved', name: 'saved', method: '手沖', dripper: 'V60', grinder: 'C5 Pro', bean: 'Ethiopia', filter: 'V60 02', waterSource: 'Filtered', dose: 15, temp: 92, cold: 0, ice: 0, grind: '14', notes: '', steps: [{ type: '注水', sec: 30, water: 200, note: '' }], favorite: false }], cups: [] };
    let selected = 'saved', run = null, current = cp(db.recipes[0]);
    function read() { return { ...cp(current), id: selected }; }
    function e(tag, text) { return { textContent: text, value: '' }; }
    function fill(r) { current = cp(r); }
    function sample(a = false) { return { id: uid(), name: a ? '愛樂壓示範' : '手沖示範', method: a ? '愛樂壓' : '手沖', favorite: false }; }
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
  vm.runInContext(mock + fs.readFileSync(require.resolve('../recipe-draft-fix.js'), 'utf8'), ctx);
  const diff = ctx.window.CoffeeRecipeVersions.isRecipeDifferent;
  assert.equal(typeof diff, 'function');

  const base = {
    name: 'V60', method: '手沖', dripper: 'HARIO V60 02', grinder: 'Timemore C5 Pro',
    bean: 'Ethiopia', filter: 'CAFEC Abaca', waterSource: 'RO + 50ppm',
    dose: 15, temp: 92, cold: 0, ice: 0, grind: '14', notes: 'test',
    steps: [{ type: '注水', sec: 30, water: 225, note: '' }]
  };
  assert.equal(diff(base, { ...base }), false);
  for (const [k, v] of [
    ['dripper', 'OREA V4'],
    ['method', '愛樂壓'],
    ['grinder', '1Zpresso ZP6 Special'],
    ['bean', 'Kenya AA'],
    ['filter', 'Kalita Wave 185'],
    ['waterSource', 'Third Wave Water'],
    ['cold', 30],
    ['ice', 80]
  ]) {
    assert.equal(diff(base, { ...base, [k]: v }), true, `expected diff for field ${k}`);
  }
});
