'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const Steps = require('../coffee-step-model.js');
const BrewFlowSource = fs.readFileSync(require.resolve('../coffee-brew-flow.js'), 'utf8');
const BrewFlow = require('../coffee-brew-flow.js');
const Diagnostic = require('../coffee-diagnostic.js');

const st = (type, sec, water = 0, note = '', extra = {}) => ({ type, sec, water, note, ...extra });

// Minimal mock DOM matching tests/coffee-brew-flow.test.cjs (no document.addEventListener)
class MockNode {
  constructor(tag, doc) {
    this.tagName = tag.toUpperCase();
    this.doc = doc;
    this.children = [];
    this.attributes = {};
    this.className = '';
    this.hidden = false;
    this.disabled = false;
    this._text = '';
  }
  set id(v) { this._id = v; this.doc.ids[v] = this; }
  get id() { return this._id; }
  get classList() {
    const n = this;
    return {
      contains: v => n.className.split(' ').includes(v),
      toggle(v, on) {
        const a = new Set(n.className.split(' ').filter(Boolean));
        const next = on === undefined ? !a.has(v) : Boolean(on);
        if (next) a.add(v);
        else a.delete(v);
        n.className = [...a].join(' ');
        return next;
      }
    };
  }
  set textContent(v) {
    this._text = String(v);
    for (const c of this.children) c.parent = null;
    this.children = [];
  }
  get textContent() {
    return this._text + this.children.map(c => c.textContent).join('');
  }
  append(...nodes) {
    for (const n of nodes) {
      if (n.parent) n.parent.children = n.parent.children.filter(c => c !== n);
      n.parent = this;
      this.children.push(n);
    }
  }
  prepend(...nodes) {
    for (const n of nodes) {
      if (n.parent) n.parent.children = n.parent.children.filter(c => c !== n);
      n.parent = this;
    }
    this.children.unshift(...nodes);
  }
  replaceChildren(...nodes) {
    for (const c of this.children) c.parent = null;
    this.children = [];
    this._text = '';
    this.append(...nodes);
  }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  removeAttribute(k) { delete this.attributes[k]; }
  querySelector(q) {
    for (const c of this.children) {
      if (
        q[0] === '.' ? c.classList.contains(q.slice(1))
        : q === '[role=list]' ? c.attributes.role === 'list'
        : c.tagName === q.toUpperCase()
      ) return c;
      const nested = c.querySelector(q);
      if (nested) return nested;
    }
    return null;
  }
  focus() { this.focused = true; }
  scrollIntoView() { this.scrolled = true; }
}

function bootFlow(steps, opts = {}) {
  const doc = {
    ids: {},
    createElement(tag) { return new MockNode(tag, this); },
    getElementById(id) { return this.ids[id] || null; },
    baseURI: 'https://example.test/coffee/',
    currentScript: { src: 'https://example.test/coffee/coffee-brew-flow.js' }
  };
  doc.documentElement = doc.createElement('html');
  doc.documentElement.lang = opts.lang || 'zh-Hant';
  doc.head = doc.createElement('head');
  const make = (id, tag = 'div') => { const n = doc.createElement(tag); n.id = id; return n; };
  const guide = make('guide'), grid = doc.createElement('div');
  grid.className = 'coffee-guide-grid';
  guide.append(grid);
  const timer = make('coffeeTimerPanel'), review = make('coffeeReviewPanel');
  review.append(doc.createElement('h2'));
  grid.append(timer, review);
  for (const id of ['start', 'finish', 'resetTimer', 'mark', 'unmark']) timer.append(make(id, 'button'));
  for (const id of ['actual', 'phase', 'target', 'timer', 'coffeeGuideSteps', 'coffeeGuideRecipe']) timer.append(make(id));

  const spoken = [];
  const storeMap = new Map(Object.entries(opts.storage || {}));
  const ls = {
    getItem: k => storeMap.has(k) ? storeMap.get(k) : null,
    setItem: (k, v) => storeMap.set(k, String(v)),
    removeItem: k => storeMap.delete(k)
  };
  const recipe = {
    id: 'hybrid-1',
    name: 'Switch Hybrid',
    dose: 20,
    temp: opts.temp ?? 93,
    dripper: 'Hario Switch',
    grinder: 'C5 Pro',
    grind: '13',
    steps
  };
  const ctx = {
    document: doc,
    URL,
    localStorage: ls,
    Date: { now: () => ctx.clock },
    MutationObserver: class { observe() {} },
    SpeechSynthesisUtterance: class {
      constructor(text) { this.text = text; }
    },
    speechSynthesis: {
      cancel() {},
      speak(u) { spoken.push(u.text); }
    },
    CoffeeSteps: Steps,
    CoffeeBleScale: opts.bleScale || null,
    clock: 0,
    run: null,
    running: false,
    ms: 0,
    startAt: 0,
    done: false,
    selected: 'hybrid-1',
    marks: [],
    undo: null,
    beeps: 0,
    render() {},
    read: () => JSON.parse(JSON.stringify(recipe)),
    m: r => ({
      water: r.steps.reduce((n, x) => n + (BrewFlow.isPour(x) ? x.water : 0), 0),
      total: r.steps.reduce((n, x) => n + x.sec, 0)
    }),
    beep: () => ctx.beeps++,
    noUndo: () => { ctx.undo = null; },
    msg: (text, undo) => { ctx.lastMsg = text; ctx.undo = undo; },
    fill: r => { ctx.filled = r; },
    lock: v => { ctx.locked = v; }
  };
  ctx.window = ctx;
  ctx.reset = () => {
    ctx.run = null; ctx.running = false; ctx.ms = 0; ctx.startAt = 0; ctx.done = false; ctx.marks = [];
    ctx.render();
  };
  doc.ids.start.onclick = () => {
    if (!ctx.run) ctx.run = JSON.parse(JSON.stringify(recipe));
    if (ctx.running) { ctx.ms = ctx.clock - ctx.startAt; ctx.running = false; }
    else { ctx.startAt = ctx.clock - ctx.ms; ctx.running = true; }
    ctx.render();
  };
  vm.createContext(ctx);
  vm.runInContext(BrewFlowSource, ctx);
  return {
    ctx, doc, recipe, spoken, storeMap,
    start() { doc.ids.flowBegin.onclick({}); },
    at(time) { ctx.clock = time; ctx.render(); }
  };
}

// ---------------------------------------------------------------------------
// 1. coffee-step-model.js: valve, stepTemp, pack/unpack roundtrip, inferValveState
// ---------------------------------------------------------------------------
test('step model validates optional valve and stepTemp and rejects invalid values', () => {
  const s1 = st('開關閥門', 5, 0, '關閥浸泡', { valve: 'closed' });
  const s2 = st('注水', 30, 120, '降溫注水', { valve: 'closed', stepTemp: 70 });
  const s3 = st('開關閥門', 5, 0, '開閥放流', { valve: 'open', stepTemp: 15 });
  const s4 = st('悶蒸注水', 30, 45, '', { stepTemp: 100 });
  for (const x of [s1, s2, s3, s4]) assert.equal(Steps.validateStep(x), x);

  assert.throws(() => Steps.validateStep(st('開關閥門', 5, 0, '', { valve: 'half' })));
  assert.throws(() => Steps.validateStep(st('注水', 20, 60, '', { stepTemp: 14.9 })));
  assert.throws(() => Steps.validateStep(st('注水', 20, 60, '', { stepTemp: 100.1 })));
  assert.throws(() => Steps.validateStep(st('注水', 20, 60, '', { stepTemp: NaN })));
  assert.throws(() => Steps.validateStep(st('注水', 20, 60, '', { stepTemp: '70' })));
});

test('packStep and unpackStep keep legacy vectors byte-identical and roundtrip valve/stepTemp', () => {
  assert.deepEqual(Steps.packStep(st('悶蒸注水', 30, 45)), [0, 30, 45]);
  assert.deepEqual(Steps.packStep(st('開關閥門', 5, 0)), [5, 5]);

  const cases = [
    st('開關閥門', 5, 0, '關閥', { valve: 'closed' }),
    st('注水', 30, 120, '二段降溫', { stepTemp: 70 }),
    st('注水', 25, 100, '閉閥浸泡', { valve: 'closed', stepTemp: 72.5 }),
    st('後加水（bypass）', 0, 30, '熱水稀釋', { waterKind: 'hot', stepTemp: 85 })
  ];
  for (const step of cases) {
    const packed = Steps.packStep(step);
    assert.deepEqual(Steps.unpackStep(packed), step);
  }

  // Malformed metadata vectors fail closed
  for (const bad of [
    [1, 20, 60, '', null, {}],
    [1, 20, 60, '', null, 9],
    [1, 20, 60, '', null, []],
    [1, 20, 60, '', null, { x: 1 }],
    [1, 20, 60, '', null, { v: 'invalid' }],
    [1, 20, 60, '', null, { t: 5 }]
  ]) {
    assert.throws(() => Steps.unpackStep(bad));
  }
});

test('inferValveState respects explicit valve first, then regex notes on valve steps', () => {
  const hybridSteps = [
    st('悶蒸注水', 30, 50, '開閥悶蒸'),
    st('開關閥門', 5, 0, '關閉閥門準備浸泡'),
    st('注水', 30, 150, '70°C 浸泡注水', { stepTemp: 70 }),
    st('等待／斷水', 45, 0, '浸泡中'),
    st('開關閥門', 5, 0, 'Release valve to drain'),
    st('滴濾／等待完成', 40, 0, '濾乾')
  ];
  assert.equal(Steps.inferValveState(hybridSteps, 0), null);
  assert.equal(Steps.inferValveState(hybridSteps, 1), 'closed');
  assert.equal(Steps.inferValveState(hybridSteps, 2), 'closed');
  assert.equal(Steps.inferValveState(hybridSteps, 3), 'closed');
  assert.equal(Steps.inferValveState(hybridSteps, 4), 'open');
  assert.equal(Steps.inferValveState(hybridSteps, 5), 'open');
  assert.equal(Steps.inferValveState(hybridSteps), 'open');
  assert.equal(Steps.inferValveState([], 0), null);
  assert.equal(Steps.inferValveState(hybridSteps, -1), null);

  // Explicit s.valve takes precedence over note wording
  const explicitSteps = [
    st('開關閥門', 5, 0, 'note says open', { valve: 'closed' }),
    st('注水', 20, 100, '', { valve: 'open' })
  ];
  assert.equal(Steps.inferValveState(explicitSteps, 0), 'closed');
  assert.equal(Steps.inferValveState(explicitSteps, 1), 'open');
});

// ---------------------------------------------------------------------------
// 2. coffee-brew-flow.js: HUD, bed-dry tap, halfway voice, stepSplits, BLE scale
// ---------------------------------------------------------------------------
test('BrewFlow shows live Valve & Step-Temp HUD badges and switches Finish button to Bed-Dry Tap on final drawdown', () => {
  const steps = [
    st('悶蒸注水', 30, 60, '93°C 開閥悶蒸', { valve: 'open' }),
    st('開關閥門', 5, 0, '關閉閥門'),
    st('注水', 30, 140, '降溫浸泡', { stepTemp: 70 }),
    st('開關閥門', 5, 0, '開啟放流'),
    st('滴濾／等待完成', 40, 0, '等待濾乾')
  ];
  const b = bootFlow(steps, { temp: 93 });
  b.start();

  // Compatibility invariant: startButton remains a direct child of flow-focus
  assert.equal(b.doc.ids.start.parent.className, 'flow-focus');
  // Early finish is visible directly (not inside collapsed <details>)
  assert.notEqual(b.doc.ids.finish.parent.tagName, 'DETAILS');
  assert.equal(b.doc.ids.finish.textContent, '提前結束');

  // Step 0: valve open, temp matches run.temp -> valve badge visible, temp badge hidden
  assert.equal(b.doc.ids.flowHudBadges.hidden, false);
  assert.equal(b.doc.ids.flowValveBadge.hidden, false);
  assert.match(b.doc.ids.flowValveBadge.textContent, /🔓 閥門：開啟（放流中）/);
  assert.equal(b.doc.ids.flowStepTempBadge.hidden, true);

  // Step 2 (at 35s): valve closed, stepTemp 70 != 93
  b.at(35000);
  assert.equal(b.ctx.run.guideCursor.i, 2);
  assert.match(b.doc.ids.flowValveBadge.textContent, /🔒 閥門：關閉（浸泡中）/);
  assert.equal(b.doc.ids.flowStepTempBadge.hidden, false);
  assert.match(b.doc.ids.flowStepTempBadge.textContent, /🌡 本段水溫 70°C/);

  // Final drawdown step (at 70s): valve open, temp hidden, finish button becomes 💧 濾乾停錶
  b.at(70000);
  assert.equal(b.ctx.run.guideCursor.i, 4);
  assert.match(b.doc.ids.flowValveBadge.textContent, /🔓 閥門：開啟（放流中）/);
  assert.equal(b.doc.ids.flowStepTempBadge.hidden, true);
  assert.equal(b.doc.ids.finish.textContent, '💧 濾乾停錶');
  assert.equal(b.doc.ids.finish.classList.contains('is-bed-dry'), true);

  // English localization check
  b.doc.documentElement.lang = 'en';
  b.ctx.render();
  assert.match(b.doc.ids.flowValveBadge.textContent, /Valve: Open/);
  assert.match(b.doc.ids.finish.textContent, /Bed dry/);
});

test('BrewFlow speaks halfway cue once for timed pour steps >= 20s when voice is enabled', () => {
  const steps = [
    st('悶蒸注水', 10, 40, '短步驟不播過半'),
    st('繞圈注水', 30, 120, '長注水播過半'),
    st('滴濾／等待完成', 30, 0, '')
  ];
  const b = bootFlow(steps, { storage: { 'yiyu-coffee-voice': '1' } });
  b.start();
  b.spoken.length = 0;

  // Step 0 is 10s (< 20s): halfway should NOT trigger
  b.at(5000);
  assert.equal(b.spoken.some(t => t.includes('已過半')), false);

  // Advance to step 1 (30s, cumulative target 160g)
  b.at(10000);
  b.spoken.length = 0;
  b.at(24000); // 14s into 30s step (< 15s) -> not yet
  assert.equal(b.spoken.length, 0);

  b.at(25000); // 15s into 30s step -> triggers once!
  assert.equal(b.spoken.length, 1);
  assert.match(b.spoken[0], /已過半，目標累計 160 克/);

  // Does not repeat on subsequent ticks
  b.at(26000);
  assert.equal(b.spoken.length, 1);

  // English check with #cvVoiceToggle checkbox
  const bEn = bootFlow([st('注水', 20, 150, '')], { lang: 'en' });
  const toggle = bEn.doc.createElement('input');
  toggle.id = 'cvVoiceToggle';
  toggle.checked = true;
  bEn.start();
  bEn.spoken.length = 0;
  bEn.at(10000);
  assert.equal(bEn.spoken.length, 1);
  assert.match(bEn.spoken[0], /Halfway, target 150 grams/);
});

test('BrewFlow tracks actual per-step splits, exposes getStepSplits(), and persists/restores them', () => {
  const steps = [
    st('悶蒸注水', 30, 45, ''),
    st('注水', 30, 155, ''),
    st('滴濾／等待完成', 40, 0, '')
  ];
  const b = bootFlow(steps);
  b.start();
  b.at(30000); // auto step 0 -> 30s
  b.ctx.clock = 65000;
  b.doc.ids.flowNext.onclick(); // manual advance step 1 -> 35s
  assert.deepEqual(Array.from(b.ctx.CoffeeBrewFlow.getStepSplits()), [30, 35]);

  // Verify persisted active brew carries stepSplits and restores cleanly
  const rawSaved = b.storeMap.get('yiyu-coffee-active-brew-v1');
  assert.ok(rawSaved);
  const parsed = JSON.parse(rawSaved);
  assert.deepEqual(parsed.stepSplits, [30, 35]);

  // Finish on final drawdown at 127s -> step 2 split = 62s (+22s slower than 40s!)
  b.ctx.clock = 127000;
  b.doc.ids.finish.onclick();
  assert.deepEqual(Array.from(b.ctx.CoffeeBrewFlow.getStepSplits()), [30, 35, 62]);

  // Restore into a fresh session preserves persisted stepSplits automatically on boot
  const b2 = bootFlow(steps, { storage: { 'yiyu-coffee-active-brew-v1': rawSaved } });
  assert.ok(b2.ctx.run, 'boot auto-restores active brew from localStorage');
  assert.deepEqual(Array.from(b2.ctx.CoffeeBrewFlow.getStepSplits()), [30, 35]);
});

test('BrewFlow BLE scale hook shows live weight & flow rate inside #flowPaceGuide when connected', () => {
  const steps = [
    st('悶蒸注水', 30, 45, ''),
    st('注水', 30, 115, ''),
    st('滴濾／等待完成', 40, 0, '')
  ];
  let subscriber = null;
  const mockScale = {
    connected: true,
    weight: 142.3,
    flowRate: 4.2,
    getState() { return { connected: this.connected, weight: this.weight, flowRate: this.flowRate }; },
    subscribe(fn) { subscriber = fn; }
  };
  const b = bootFlow(steps, { bleScale: mockScale });
  b.start();
  b.at(35000); // step 1, target water 160g
  assert.equal(b.doc.ids.flowPaceGuide.hidden, false);
  assert.equal(b.doc.ids.flowPaceGuide.textContent, '⚖️ 實測 142.3g / 目標 160g · 4.2 g/s');

  // Disconnect scale falls back to normal software pace guide
  mockScale.connected = false;
  if (subscriber) subscriber({ connected: false });
  b.ctx.render();
  assert.match(b.doc.ids.flowPaceGuide.textContent, /配速導引/);
});

// ---------------------------------------------------------------------------
// 3. coffee-diagnostic.js: phase splits, filter paper, and water source awareness
// ---------------------------------------------------------------------------
test('diagnose cites exact slow final drawdown phase from stepSplits and suggests fast filter on slow paper', () => {
  const recipe = {
    method: '手沖',
    filter: 'Hario 原廠有耳慢速濾紙 (Tabbed)',
    waterSource: '軟水 60ppm',
    steps: [
      st('悶蒸注水', 30, 45, ''),
      st('注水', 30, 155, ''),
      st('滴濾／等待完成', 40, 0, '')
    ]
  };
  const res = Diagnostic.diagnose(['bitter', 'slow'], {
    temp: 92,
    ratio: 15,
    actualSec: 122,
    targetSec: 100,
    grind: '12',
    recipe,
    stepSplits: [30, 30, 62]
  });
  assert.ok(res && res.primary);
  assert.equal(res.primary.key, 'phase-drawdown-slow');
  assert.match(res.primary.title, /尾段滴濾比預計慢了 22 秒/);
  assert.match(res.primary.why, /細粉阻塞/);
  assert.equal(res.primary.action.kind, 'grind');
  assert.equal(res.primary.action.delta, 1);

  const allTips = [res.primary, ...res.alternatives];
  assert.ok(allTips.some(t => t.key === 'filter-faster' && /Abaca|T-90|Sibarist/.test(t.title)));
});

test('diagnose detects short bloom and fast drawdown phases from stepSplits', () => {
  const recipe = {
    method: '手沖',
    filter: 'CAFEC Abaca',
    steps: [
      st('悶蒸注水', 10, 40, ''),
      st('等待／斷水', 30, 0, ''),
      st('注水', 30, 160, ''),
      st('滴濾／等待完成', 45, 0, '')
    ]
  };
  const res = Diagnostic.diagnose(['sour'], {
    temp: 92,
    ratio: 16,
    actualSec: 75,
    targetSec: 115,
    recipe,
    stepSplits: [8, 12, 30, 25]
  });
  assert.ok(res && res.primary);
  assert.equal(res.primary.key, 'phase-drawdown-fast');
  assert.match(res.primary.title, /尾段滴濾比預計快了 20 秒/);

  const allTips = [res.primary, ...res.alternatives];
  assert.ok(allTips.some(t => t.key === 'phase-bloom-short' && /悶蒸比預計短了 20 秒/.test(t.title)));
  assert.ok(allTips.some(t => t.key === 'filter-slower' && /Abaca/.test(t.title)));
});

test('diagnose detects low-KH RO water on sourness, ignores remineralized RO + 50ppm, and flags hard tap water', () => {
  const roRes = Diagnostic.diagnose(['sour'], {
    temp: 92,
    ratio: 16,
    recipe: { waterSource: 'RO 純水', steps: [st('注水', 60, 240, '')] }
  });
  const roTips = [roRes.primary, ...roRes.alternatives];
  assert.ok(roTips.some(t => t.key === 'water-low-kh' && /低鹼度|RO 純水/.test(t.title)));

  // Remineralized RO should NOT trigger low-KH warning
  const reminRes = Diagnostic.diagnose(['sour'], {
    temp: 92,
    ratio: 16,
    recipe: { waterSource: 'RO + 50ppm TWW', steps: [st('注水', 60, 240, '')] }
  });
  const reminTips = [reminRes.primary, ...reminRes.alternatives];
  assert.equal(reminTips.some(t => t.key === 'water-low-kh'), false);

  // Hard / tap water on flat/heavy cup triggers water-too-hard
  const hardRes = Diagnostic.diagnose(['flat', 'heavy'], {
    temp: 92,
    ratio: 15,
    recipe: { waterSource: '台北自來水（硬水）', steps: [st('注水', 60, 240, '')] }
  });
  const hardTips = [hardRes.primary, ...hardRes.alternatives];
  assert.ok(hardTips.some(t => t.key === 'water-too-hard' && /偏硬|軟水/.test(t.title)));
});
