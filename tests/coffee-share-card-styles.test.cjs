'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Card = require('../coffee-share-card-renderer.js');
const QR = require('../coffee-qr.js');

function makeMockCtx(withFull2d = true) {
  const calls = [];
  const rects = [];
  const ctx = {
    calls,
    rects,
    font: '20px serif',
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    textAlign: 'left',
    textBaseline: 'top',
    fillRect(x, y, w, h) { rects.push({ x, y, w, h, fill: this.fillStyle }); },
    strokeRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    stroke() {},
    measureText(s) {
      const m = String(this.font).match(/(\d+(?:\.\d+)?)px/);
      const sz = m ? parseFloat(m[1]) : 20;
      return { width: [...String(s)].length * sz * 0.62 };
    },
    fillText(text, x, y) {
      calls.push({ text: String(text), x, y, align: this.textAlign });
    }
  };
  if (withFull2d) {
    ctx.save = () => {};
    ctx.restore = () => {};
    ctx.closePath = () => {};
    ctx.fill = () => {};
    ctx.arc = () => {};
    ctx.roundRect = () => {};
    ctx.setLineDash = () => {};
  }
  return ctx;
}

function sampleCup() {
  return {
    id: 'cup-demo-01',
    date: '2026-12-26T08:30:00Z',
    seconds: 155,
    rating: 5,
    acidity: 4,
    sweetness: 5,
    bitterness: 2,
    body: 4,
    taste: '白桃、茉莉花香、蜂蜜尾韻乾淨',
    next: 'PRIVATE NEXT',
    recipe: {
      name: 'V60 三段平衡手沖',
      bean: '衣索比亞 古吉 烏拉嘎 水洗',
      roaster: 'Kurasu Kyoto',
      origin: '衣索比亞 古吉',
      process: '水洗',
      roast: '淺焙',
      beanFlavor: '白桃、柑橘、茉莉花',
      dose: 15,
      temp: 92,
      cold: 0,
      ice: 0,
      dripper: 'HARIO V60 02',
      grinder: 'Timemore C5 Pro',
      grind: '13.1',
      grindUnit: '刻度',
      steps: [
        { type: '悶蒸注水', sec: 10, water: 45, note: '' },
        { type: '等待／斷水', sec: 25, water: 0, note: '' },
        { type: '繞圈注水', sec: 25, water: 95, note: '' },
        { type: '中心注水', sec: 25, water: 100, note: '' },
        { type: '滴濾／等待完成', sec: 45, water: 0, note: '' }
      ]
    }
  };
}

test('CoffeeCardB exports STYLES including classic, receipt, note and renderCard alias', () => {
  assert.deepEqual([...Card.STYLES], ['classic', 'receipt', 'note']);
  assert.equal(Card.renderCard, Card.draw);
});

test('receipt style renders cleanly in square and story for zh-Hant and en (with and without full 2D API)', () => {
  for (const story of [false, true]) {
    for (const lang of ['zh-Hant', 'en']) {
      for (const full2d of [true, false]) {
        const ctx = makeMockCtx(full2d);
        const res = Card.draw(ctx, sampleCup(), { style: 'receipt', story, lang, gear: true, date: true });
        assert.equal(res.fits, true);
        assert.equal(res.style, 'receipt');
        assert.equal(res.width, 1080);
        assert.equal(res.height, story ? 1920 : 1080);
        const joined = ctx.calls.map(c => c.text).join('\n');
        assert.match(joined, /COFFEE CORNER · BREW RECEIPT/);
        assert.match(joined, /15 g/);
        assert.match(joined, /240 g/);
        assert.doesNotMatch(joined, /PRIVATE NEXT/);
      }
    }
  }
});

test('note style renders cleanly in square and story for zh-Hant and en (with and without full 2D API)', () => {
  for (const story of [false, true]) {
    for (const lang of ['zh-Hant', 'en']) {
      for (const full2d of [true, false]) {
        const ctx = makeMockCtx(full2d);
        const res = Card.draw(ctx, sampleCup(), { style: 'note', story, lang, gear: true, date: true });
        assert.equal(res.fits, true);
        assert.equal(res.style, 'note');
        assert.equal(res.width, 1080);
        assert.equal(res.height, story ? 1920 : 1080);
        const joined = ctx.calls.map(c => c.text).join('\n');
        assert.match(joined, lang === 'en' ? /YIYU/ : /一隅/);
        assert.match(joined, /15g/);
        assert.match(joined, /240g/);
        assert.doesNotMatch(joined, /PRIVATE NEXT/);
      }
    }
  }
});

test('receipt and note styles draw QR block when CoffeeQR and qrUrl are present', () => {
  const prevQR = globalThis.CoffeeQR;
  globalThis.CoffeeQR = QR;
  try {
    for (const style of ['receipt', 'note']) {
      const ctx = makeMockCtx(true);
      const res = Card.draw(ctx, sampleCup(), {
        style,
        story: false,
        lang: 'zh-Hant',
        gear: true,
        qrUrl: 'https://coffee-corner-xi.vercel.app/#s=abc123'
      });
      assert.equal(res.fits, true);
      // QR modules generate many fillRect calls
      assert.ok(ctx.rects.length > 50, `expected QR modules to draw rects for ${style}`);
      const joined = ctx.calls.map(c => c.text).join('\n');
      assert.match(joined, /掃碼/);
    }
  } finally {
    if (prevQR === undefined) delete globalThis.CoffeeQR;
    else globalThis.CoffeeQR = prevQR;
  }
});
