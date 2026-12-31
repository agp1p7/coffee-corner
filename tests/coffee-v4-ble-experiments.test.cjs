'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const ble = require('../coffee-ble-scale.js');
const expMod = require('../coffee-experiments.js');

function makeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

function xorBytes(arr) {
  let x = 0;
  for (const b of arr) x ^= (b & 0xff);
  return x & 0xff;
}

// ============================================================================
// 1. BLE Scale Parsers & Packet Builders
// ============================================================================

test('Acaia packet builders produce valid 0xEF 0xDD frames with dual checksums', () => {
  const tare = ble.buildAcaiaTarePacket();
  assert.deepEqual(Array.from(tare), [0xef, 0xdd, 0x04, 0x00, 0x00, 0x00]);

  const hb = ble.buildAcaiaHeartbeatPacket();
  assert.deepEqual(Array.from(hb), [0xef, 0xdd, 0x00, 0x02, 0x00, 0x02, 0x00]);

  const ident = ble.buildAcaiaIdentPacket();
  assert.equal(ident[0], 0xef);
  assert.equal(ident[1], 0xdd);
  assert.equal(ident[2], 0x0b);
});

test('parseAcaiaPacket decodes event weight frames, unit scaling, sign and stability', () => {
  // 245.6g -> raw = 2456 (0x0998), unit = 1 (/10), flags = 0x00 (positive, stable)
  const pkt1 = ble.buildAcaiaPacket(0x0c, [7, 0x05, 0x98, 0x09, 0x00, 0x00, 0x01, 0x00]);
  const r1 = ble.parseAcaiaPacket(pkt1);
  assert.deepEqual(r1, { weight: 245.6, stable: true, unit: 'g', protocol: 'acaia' });

  // -12.34g -> raw = 1234 (0x04D2), unit = 2 (/100), flags = 0x03 (negative + unstable)
  const pkt2 = ble.buildAcaiaPacket(0x0c, [7, 0x05, 0xd2, 0x04, 0x00, 0x00, 0x02, 0x03]);
  const r2 = ble.parseAcaiaPacket(pkt2);
  assert.deepEqual(r2, { weight: -12.34, stable: false, unit: 'g', protocol: 'acaia' });

  // Direct weight message (msgType 0x05): 18.5g
  const pkt3 = ble.buildAcaiaPacket(0x05, [0xb9, 0x00, 0x00, 0x00, 0x01, 0x00]);
  const r3 = ble.parseAcaiaPacket(pkt3);
  assert.equal(r3.weight, 18.5);
  assert.equal(r3.stable, true);

  // Invalid / truncated packet returns null
  assert.equal(ble.parseAcaiaPacket([0x00, 0x01, 0x02]), null);
});

test('parseDecentPacket decodes signed BE weight, stability and rejects bad XOR checksum', () => {
  // Stable 182.4g -> raw = 1824 (0x0720), type = 0xCA
  const body1 = [0x03, 0xca, 0x07, 0x20, 0x00, 0x00];
  body1.push(xorBytes(body1));
  const r1 = ble.parseDecentPacket(body1);
  assert.deepEqual(r1, { weight: 182.4, stable: true, unit: 'g', protocol: 'decent' });

  // Unstable -4.5g -> raw = -45 (0xFFD3), type = 0xCE
  const body2 = [0x03, 0xce, 0xff, 0xd3, 0x00, 0x00];
  body2.push(xorBytes(body2));
  const r2 = ble.parseDecentPacket(body2);
  assert.deepEqual(r2, { weight: -4.5, stable: false, unit: 'g', protocol: 'decent' });

  // Corrupted checksum
  body1[6] ^= 0xff;
  assert.equal(ble.parseDecentPacket(body1), null);
});

test('parseBookooPacket decodes 20-byte weight and flow rate with XOR verification', () => {
  // Weight: +125.50g -> 12550 (0x003106); Flow: +4.25 g/s -> 425 (0x01A9)
  const frame = new Array(19).fill(0);
  frame[0] = 0x03;
  frame[1] = 0x0b;
  frame[6] = 0x2b; // '+'
  frame[7] = 0x00;
  frame[8] = 0x31;
  frame[9] = 0x06;
  frame[10] = 0x2b; // '+'
  frame[11] = 0x01;
  frame[12] = 0xa9;
  frame.push(xorBytes(frame));

  const res = ble.parseBookooPacket(frame);
  assert.equal(res.protocol, 'bookoo');
  assert.equal(res.weight, 125.5);
  assert.equal(res.flowRate, 4.25);
  assert.equal(res.stable, false);

  // Negative weight with 0 flow -> stable
  const neg = new Array(19).fill(0);
  neg[0] = 0x03;
  neg[1] = 0x0b;
  neg[6] = 0x2d; // '-'
  neg[9] = 0x64; // 100 -> -1.00g
  neg.push(xorBytes(neg));
  const resNeg = ble.parseBookooPacket(neg);
  assert.equal(resNeg.weight, -1);
  assert.equal(resNeg.flowRate, 0);
  assert.equal(resNeg.stable, true);

  // Bad checksum -> null
  frame[19] ^= 0x01;
  assert.equal(ble.parseBookooPacket(frame), null);
});

test('parseGenericWeight handles Felicita Arc, ASCII strings, Timemore 24-bit LE, and signed int16 fallback', () => {
  // Felicita Arc: [0x01, 0x02, '+', '0','0','3','5','2','0', ...] -> 35.20g
  const fel = [0x01, 0x02, 0x2b, 0x30, 0x30, 0x33, 0x35, 0x32, 0x30, 0x20, 0x67];
  const rFel = ble.parseGenericWeight(fel);
  assert.deepEqual(rFel, { weight: 35.2, stable: true, unit: 'g', protocol: 'felicita' });

  // ASCII string
  const rAscii = ble.parseGenericWeight('+148.3 g\r\n');
  assert.equal(rAscii.weight, 148.3);
  assert.equal(rAscii.protocol, 'ascii');

  // Timemore Black Mirror 24-bit LE (150.5g -> 1505 = 0x0005E1)
  const tm = [0x00, 0xe1, 0x05, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00];
  const rTm = ble.parseGenericWeight(tm, 'timemore');
  assert.equal(rTm.weight, 150.5);
  assert.equal(rTm.protocol, 'timemore');

  // Generic signed int16 LE fallback: -25.4g -> -254 (0xFF02 => lo=0x02, hi=0xFF)
  const rInt16 = ble.parseGenericWeight([0x02, 0xff]);
  assert.deepEqual(rInt16, { weight: -25.4, stable: true, unit: 'g', protocol: 'int16' });
});

// ============================================================================
// 2. Flow Rate, 1 Hz Trace Downsampling & Bridge Runtime Behavior
// ============================================================================

test('computeFlowRate computes accurate rolling g/s slope and handles edge cases', () => {
  assert.equal(ble.computeFlowRate([]), 0);
  assert.equal(ble.computeFlowRate([{ t: 0, w: 10 }]), 0);

  // Constant 5.0 g/s pour over 1 second
  const samples = [
    { t: 1000, w: 0 },
    { t: 1250, w: 1.25 },
    { t: 1500, w: 2.5 },
    { t: 1750, w: 3.75 },
    { t: 2000, w: 5.0 }
  ];
  assert.equal(ble.computeFlowRate(samples, 1000), 5);

  // Window isolates recent faster pour (10 g/s in last 1000ms)
  const stepped = [
    { t: 0, w: 0 },
    { t: 1000, w: 1 },
    { t: 2000, w: 2 },
    { t: 2500, w: 7 },
    { t: 3000, w: 12 }
  ];
  assert.equal(ble.computeFlowRate(stepped, 1000), 10);
});

test('downsampleTrace buckets 10Hz samples to 1Hz and caps long brews at <= 600 points', () => {
  // 10 Hz over 5 seconds -> 51 raw samples -> 6 1Hz buckets (0..5s)
  const raw = [];
  for (let i = 0; i <= 50; i++) {
    raw.push({ t: 10000 + i * 100, w: i * 1.2 });
  }
  const trace = ble.downsampleTrace(raw, 600);
  assert.equal(trace.length, 6);
  assert.deepEqual(trace[0], [0, 10.8]); // latest sample in second 0 (t=900ms, i=9 -> 10.8)
  assert.deepEqual(trace[5], [5, 60]);

  // 1200 seconds (> 600s) capped at 600 points preserving first and last
  const longRaw = [];
  for (let s = 0; s <= 1200; s++) {
    longRaw.push({ t: s * 1000, w: s * 0.25 });
  }
  const capped = ble.downsampleTrace(longRaw, 600);
  assert.equal(capped.length, 600);
  assert.deepEqual(capped[0], [0, 0]);
  assert.deepEqual(capped[599], [1200, 300]);
});

test('BLE bridge state, subscribe, trace recording, tare and first-drop auto-start work in Node', async () => {
  ble._resetForTest();
  assert.equal(ble.isSupported(), false);

  const events = [];
  const unsub = ble.subscribe(st => events.push(st));

  let autoTriggered = 0;
  ble.setAutoStart(true, () => { autoTriggered++; });
  assert.equal(ble.getState().autoStartArmed, true);

  ble.startTrace();
  assert.equal(ble.getState().recording, true);

  // Below threshold (0.4g) should NOT trigger auto-start
  ble.ingestReading({ weight: 0.4, stable: true }, 1000);
  assert.equal(autoTriggered, 0);
  assert.equal(ble.getState().autoStartArmed, true);

  // First drop >= 0.5g triggers callback and disarms
  ble.ingestReading({ weight: 0.8, stable: false }, 1500);
  assert.equal(autoTriggered, 1);
  assert.equal(ble.getState().autoStartArmed, false);

  // Subsequent pour does not re-trigger
  ble.ingestReading({ weight: 40.2, stable: false }, 2500);
  assert.equal(autoTriggered, 1);
  assert.ok(ble.getState().flowRate > 0);

  const trace = ble.stopTrace();
  assert.equal(ble.getState().recording, false);
  assert.ok(Array.isArray(trace) && trace.length >= 2 && trace.length <= 600);

  // Software tare zeroes reported weight
  await ble.tare();
  assert.equal(ble.getState().weight, 0);
  ble.ingestReading({ weight: 50.2, stable: true }, 3500);
  assert.equal(ble.getState().weight, 10);

  assert.ok(events.length >= 5);
  unsub();
  ble._resetForTest();
});

// ============================================================================
// 3. Filter Paper & Brew Water Presets
// ============================================================================

test('FILTER_PRESETS and WATER_PRESETS cover all required profiles with valid schemas', () => {
  assert.ok(Array.isArray(expMod.FILTER_PRESETS) && expMod.FILTER_PRESETS.length >= 7);
  const validFlows = new Set(['fast', 'medium', 'slow']);
  for (const f of expMod.FILTER_PRESETS) {
    assert.ok(f.id && f.nameZh && f.nameEn && f.noteZh && f.noteEn);
    assert.ok(validFlows.has(f.flow), `Unexpected flow: ${f.flow}`);
  }
  const fNames = expMod.FILTER_PRESETS.map(f => f.nameZh).join(' | ');
  for (const kw of ['Cafec Abaca', 'Cafec T-90', 'Sibarist FAST', 'HARIO V60', 'Kalita Wave', 'AeroPress', '金屬濾網']) {
    assert.ok(fNames.includes(kw), `Missing filter preset: ${kw}`);
  }

  assert.ok(Array.isArray(expMod.WATER_PRESETS) && expMod.WATER_PRESETS.length >= 6);
  for (const w of expMod.WATER_PRESETS) {
    assert.ok(w.id && w.nameZh && w.nameEn && w.noteZh && w.noteEn);
    assert.ok(Number.isFinite(w.tds) && Number.isFinite(w.gh) && Number.isFinite(w.kh));
  }
  const wNames = expMod.WATER_PRESETS.map(w => w.nameZh).join(' | ');
  for (const kw of ['台灣超商軟水', '過濾淨水', 'RO 逆滲透水', 'Third Wave Water', '自調礦物水', '自來水煮沸']) {
    assert.ok(wNames.includes(kw), `Missing water preset: ${kw}`);
  }
});

// ============================================================================
// 4. Structured Variable-Diff Engine & Dual-Cup Radar
// ============================================================================

test('computeCupDiff calculates structured deltas across brew params and 4-axis flavor', () => {
  const cupA = {
    id: 'cup-a',
    date: '2026-04-01T08:00:00Z',
    seconds: 135,
    actualWater: 240,
    rating: 4,
    strength: '剛好',
    acidity: 3,
    sweetness: 4,
    bitterness: 2,
    body: 3,
    taste: '白桃、茉莉花香',
    recipe: {
      name: 'V60 基準配方',
      bean: '衣索比亞 水洗耶加',
      dripper: 'HARIO V60 02',
      filter: 'Cafec Abaca 麻纖維濾紙',
      waterSource: '台灣超商軟水 (50 ppm)',
      dose: 15,
      temp: 90,
      grinder: 'Comandante C40',
      grind: '24',
      grindUnit: '格',
      steps: [
        { type: '悶蒸注水', sec: 30, water: 40, note: '' },
        { type: '注水', sec: 105, water: 200, note: '' }
      ]
    }
  };

  const cupB = {
    id: 'cup-b',
    date: '2026-04-01T08:15:00Z',
    seconds: 150,
    actualWater: 255,
    rating: 5,
    strength: '剛好',
    acidity: 4,
    sweetness: 5,
    bitterness: 2,
    body: 3,
    taste: '熟甜柑橘、蜂蜜尾韻',
    recipe: {
      name: 'V60 基準配方',
      bean: '衣索比亞 水洗耶加',
      dripper: 'HARIO V60 02',
      filter: 'Cafec Abaca 麻纖維濾紙',
      waterSource: '台灣超商軟水 (50 ppm)',
      dose: 15,
      temp: 93,
      grinder: 'Comandante C40',
      grind: '22',
      grindUnit: '格',
      steps: [
        { type: '悶蒸注水', sec: 30, water: 40, note: '' },
        { type: '注水', sec: 105, water: 200, note: '' }
      ]
    }
  };

  const diff = expMod.computeCupDiff(cupA, cupB, 'zh');
  const byKey = Object.fromEntries(diff.rows.map(r => [r.key, r]));

  assert.equal(byKey.bean.changed, false);
  assert.equal(byKey.dose.changed, false);
  assert.equal(byKey.temp.changed, true);
  assert.equal(byKey.temp.delta, '+3°C');
  assert.equal(byKey.water.changed, true);
  assert.equal(byKey.water.delta, '+15g');
  assert.equal(byKey.ratio.changed, true);
  assert.equal(byKey.ratio.delta, '+1');
  assert.equal(byKey.grinder.changed, true);
  assert.equal(byKey.seconds.changed, true);
  assert.equal(byKey.seconds.delta, '+15s');
  assert.equal(byKey.rating.changed, true);
  assert.equal(byKey.rating.delta, '+1★');
  assert.equal(byKey.acidity.delta, '+1');
  assert.equal(byKey.sweetness.delta, '+1');
  assert.equal(byKey.bitterness.changed, false);
  assert.equal(diff.changedCount, 8);
  assert.ok(diff.summary.includes('水溫'));

  // Identical cups produce 0 changes
  const same = expMod.computeCupDiff(cupA, cupA, 'en');
  assert.equal(same.changedCount, 0);
  assert.ok(same.summary.includes('No differences'));

  // Dual-cup 4-axis SVG radar uses theme tokens
  const svg = expMod.buildDualRadarSvg(cupA, cupB, 'zh', 180);
  assert.ok(svg.startsWith('<svg') && svg.includes('var(--accent)') && svg.includes('var(--cup-b)'));
});

// ============================================================================
// 5. Guided A/B Single-Variable Experiment & Blind Tasting Lifecycle
// ============================================================================

test('buildVariantRecipe modifies only the isolated variable', () => {
  const base = {
    name: 'Test V60',
    bean: 'Kenya SL28',
    dripper: 'HARIO V60 02',
    filter: 'HARIO V60 原廠漂白濾紙',
    dose: 15,
    temp: 91,
    grind: '22',
    steps: [
      { type: '悶蒸注水', sec: 30, water: 45, note: '' },
      { type: '注水', sec: 90, water: 180, note: '' }
    ]
  };

  const tempVar = expMod.buildVariantRecipe(base, 'temp', { delta: 3 });
  assert.equal(tempVar.temp, 94);
  assert.equal(tempVar.grind, base.grind);
  assert.equal(base.temp, 91); // base unchanged

  const grindVar = expMod.buildVariantRecipe(base, 'grind', { delta: -2 });
  assert.equal(grindVar.grind, '20');
  assert.equal(grindVar.temp, 91);

  const ratioVar = expMod.buildVariantRecipe(base, 'ratio', { value: 17 });
  const ratioWater = ratioVar.steps.reduce((s, x) => s + x.water, 0);
  assert.equal(Math.round(ratioWater), 255); // 15 * 17
});

test('A/B Blind Tasting lifecycle: start -> save A -> blind mask -> save B -> reveal -> clear', () => {
  const storage = makeStorage();
  assert.equal(expMod.getActiveExperiment(storage), null);

  const baseRecipe = {
    name: 'V60 Base',
    bean: 'Ethiopia Guji',
    dose: 15,
    temp: 90,
    grind: '24',
    steps: [{ type: '悶蒸注水', sec: 30, water: 45, note: '' }, { type: '注水', sec: 90, water: 195, note: '' }]
  };
  const variantRecipe = expMod.buildVariantRecipe(baseRecipe, 'temp', { value: 94 });

  // 1. Start blind A/B experiment
  const created = expMod.createExperiment({
    variable: 'temp',
    labelA: '90°C',
    labelB: '94°C',
    blind: true,
    blindOrder: ['B', 'A'],
    baseRecipe,
    variantRecipe
  }, storage);

  assert.equal(created.blind, true);
  assert.equal(created.revealed, false);
  assert.equal(created.cupAId, null);
  assert.equal(created.cupBId, null);

  // Loaded from storage
  const loaded = expMod.getActiveExperiment(storage);
  assert.equal(loaded.id, created.id);

  // 2. Blind masking hides A/B identities before both cups are logged
  const maskA = expMod.getBlindDisplayInfo(loaded, 'A', 'zh');
  const maskB = expMod.getBlindDisplayInfo(loaded, 'B', 'zh');
  assert.equal(maskA.masked, true);
  assert.equal(maskB.masked, true);
  assert.equal(maskB.title, '盲測杯 #1');
  assert.equal(maskA.title, '盲測杯 #2');
  assert.ok(!maskA.title.includes('90°C') && !maskB.title.includes('94°C'));

  // 3. Save Cup A -> still masked & unrevealed
  const cupA = {
    id: 'cup-exp-1',
    date: '2026-04-02T09:00:00Z',
    seconds: 140,
    rating: 4,
    acidity: 4,
    sweetness: 3,
    bitterness: 2,
    body: 3,
    taste: '花香清爽',
    recipe: { ...baseRecipe, _abSlot: 'A' }
  };
  const resA = expMod.attachSavedCup(cupA, { storage, openDialog: false });
  assert.equal(resA.attached, true);
  assert.equal(resA.slot, 'A');
  assert.equal(resA.completed, false);
  assert.equal(resA.revealed, false);
  assert.equal(expMod.getBlindDisplayInfo(resA.experiment, 'A', 'zh').masked, true);

  // 4. Save Cup B -> completes experiment & auto-reveals blind identities
  const cupB = {
    id: 'cup-exp-2',
    date: '2026-04-02T09:10:00Z',
    seconds: 132,
    rating: 5,
    acidity: 4,
    sweetness: 5,
    bitterness: 2,
    body: 4,
    taste: '甜感爆發、蜜桃果香',
    recipe: { ...variantRecipe, _abSlot: 'B' }
  };
  const resB = expMod.attachSavedCup(cupB, { storage, openDialog: false });
  assert.equal(resB.attached, true);
  assert.equal(resB.slot, 'B');
  assert.equal(resB.completed, true);
  assert.equal(resB.revealed, true);
  assert.equal(resB.cupA.id, 'cup-exp-1');
  assert.equal(resB.cupB.id, 'cup-exp-2');

  // After reveal, labels are unmasked
  const revealedA = expMod.getBlindDisplayInfo(resB.experiment, 'A', 'zh');
  const revealedB = expMod.getBlindDisplayInfo(resB.experiment, 'B', 'zh');
  assert.equal(revealedA.masked, false);
  assert.equal(revealedB.masked, false);
  assert.ok(revealedA.title.includes('90°C'));
  assert.ok(revealedB.title.includes('94°C'));

  // 5. Clear experiment
  expMod.clearExperiment(storage);
  assert.equal(expMod.getActiveExperiment(storage), null);
});
