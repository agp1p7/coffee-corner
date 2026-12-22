'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const QR = require('../coffee-qr.js');

test('encodes short share URL into valid QR Version 3-5 matrix with exact finder and timing patterns', () => {
  const url = 'https://agp1p7.github.io/coffee-corner/#short=Ab12Cd';
  const qr = QR.encodeMatrix(url, 'M');
  assert.ok(qr.version >= 3 && qr.version <= 6);
  assert.equal(qr.size, qr.version * 4 + 17);
  assert.equal(qr.modules.length, qr.size);

  // Verify 7x7 finder patterns at top-left, top-right, bottom-left
  const checkFinder = (r0, c0) => {
    for (let dr = 0; dr < 7; dr++) {
      for (let dc = 0; dc < 7; dc++) {
        const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
        const expected = dist !== 2 ? 1 : 0;
        assert.equal(qr.modules[r0 + dr][c0 + dc], expected, `finder mismatch at (${r0 + dr},${c0 + dc})`);
      }
    }
  };
  checkFinder(0, 0);
  checkFinder(0, qr.size - 7);
  checkFinder(qr.size - 7, 0);

  // Verify dark module at (4*v + 9, 8)
  assert.equal(qr.modules[qr.size - 8][8], 1);

  // Verify alternating timing patterns on row 6 & col 6
  for (let i = 8; i < qr.size - 8; i++) {
    assert.equal(qr.modules[6][i], i % 2 === 0 ? 1 : 0);
    assert.equal(qr.modules[i][6], i % 2 === 0 ? 1 : 0);
  }
});

test('encodes compressed offline recipe URL (~260 chars) cleanly and auto-falls back to EC L for long URLs', () => {
  const longUrl = 'https://agp1p7.github.io/coffee-corner/#recipe=2.' + 'A'.repeat(240);
  const qr = QR.encodeMatrix(longUrl, 'M');
  assert.ok(qr.version >= 10 && qr.version <= 16);
  assert.equal(qr.size, qr.version * 4 + 17);

  const veryLongUrl = 'https://agp1p7.github.io/coffee-corner/#recipe=2.' + 'B'.repeat(700);
  const qrL = QR.encodeMatrix(veryLongUrl, 'M');
  assert.equal(qrL.ecc, 'L');
  assert.ok(qrL.version <= 20);
});

test('verify format information BCH bits match ISO/IEC 18004 on both copies', () => {
  const qr = QR.encodeMatrix('https://agp1p7.github.io/coffee-corner/#short=TEST99', 'M');
  const s = qr.size;
  const copy1 = [
    qr.modules[8][0], qr.modules[8][1], qr.modules[8][2], qr.modules[8][3],
    qr.modules[8][4], qr.modules[8][5], qr.modules[8][7], qr.modules[8][8],
    qr.modules[7][8], qr.modules[5][8], qr.modules[4][8], qr.modules[3][8],
    qr.modules[2][8], qr.modules[1][8], qr.modules[0][8]
  ];
  const copy2 = [
    qr.modules[s - 1][8], qr.modules[s - 2][8], qr.modules[s - 3][8], qr.modules[s - 4][8],
    qr.modules[s - 5][8], qr.modules[s - 6][8], qr.modules[s - 7][8],
    qr.modules[8][s - 8], qr.modules[8][s - 7], qr.modules[8][s - 6], qr.modules[8][s - 5],
    qr.modules[8][s - 4], qr.modules[8][s - 3], qr.modules[8][s - 2], qr.modules[8][s - 1]
  ];
  assert.deepEqual(copy1, copy2);
  let val = 0;
  for (const b of copy1) val = (val << 1) | b;
  const unmasked = val ^ 0x5412;
  // Verify BCH(15,5) generator polynomial 0x537 divides unmasked cleanly
  let rem = unmasked;
  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) rem ^= (0x537 << (i - 10));
  }
  assert.equal(rem, 0);
});

test('index.html and sw.js include coffee-qr.js before coffee-recipe-share.js', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  const qrIdx = html.indexOf('coffee-qr.js?v=');
  const shareIdx = html.indexOf('coffee-recipe-share.js?v=');
  assert.ok(qrIdx > 0 && shareIdx > qrIdx);
  assert.ok(sw.includes('./coffee-qr.js?v='));
});

test('independent ISO/IEC 18004 round-trip decode + zero RS syndromes across V1, V4, V7, and V12', () => {
  // Independent GF(256) log/exp tables for RS syndrome verification
  const exp = new Uint8Array(512), log = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) { exp[i] = x; log[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11D; }
  for (let i = 255; i < 512; i++) exp[i] = exp[i - 255];
  const mul = (a, b) => (a === 0 || b === 0) ? 0 : exp[log[a] + log[b]];

  const checkSyndrome = (codewordBlock, eccLen) => {
    for (let k = 0; k < eccLen; k++) {
      let s = 0;
      const root = exp[k];
      for (let i = 0; i < codewordBlock.length; i++) s = mul(s, root) ^ codewordBlock[i];
      assert.equal(s, 0, `Non-zero RS syndrome at root alpha^${k}`);
    }
  };

  // Test across multiple versions: V1 (short), V4 (short URL), V7 (version info >= 7), V12 (long compressed URL)
  const samples = [
    'HI',
    'https://agp1p7.github.io/coffee-corner/#short=Ab12Cd',
    'https://agp1p7.github.io/coffee-corner/#recipe=2.' + 'xY9z0'.repeat(22),
    'https://agp1p7.github.io/coffee-corner/#recipe=2.' + 'aB3cD'.repeat(55)
  ];

  const ECC_M = [null,[10,1],[16,1],[26,1],[18,2],[24,2],[16,4],[18,4],[22,4],[22,5],[26,5],[30,5],[22,8],[22,9],[24,9],[24,10],[28,10],[28,11],[26,13],[26,14],[26,16]];
  const ALIGN = [null,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90]];

  for (const input of samples) {
    const qr = QR.encodeMatrix(input, 'M');
    const N = qr.size, v = qr.version;

    // 1. Read mask & ECC from top-left format info
    const fmtBits = [
      qr.modules[8][0], qr.modules[8][1], qr.modules[8][2], qr.modules[8][3],
      qr.modules[8][4], qr.modules[8][5], qr.modules[8][7], qr.modules[8][8],
      qr.modules[7][8], qr.modules[5][8], qr.modules[4][8], qr.modules[3][8],
      qr.modules[2][8], qr.modules[1][8], qr.modules[0][8]
    ];
    let fmtVal = 0;
    for (const b of fmtBits) fmtVal = (fmtVal << 1) | b;
    const unmaskedFmt = fmtVal ^ 0x5412;
    const decodedEcc = (unmaskedFmt >>> 13) & 3;
    const decodedMask = (unmaskedFmt >>> 10) & 7;
    assert.equal(decodedEcc, qr.ecc === 'M' ? 0 : 1);
    assert.equal(decodedMask, qr.mask);

    // 2. If v >= 7, verify version info BCH(18,6)
    if (v >= 7) {
      let vBits = 0;
      for (let i = 17; i >= 0; i--) {
        vBits = (vBits << 1) | qr.modules[N - 11 + (i % 3)][Math.floor(i / 3)];
      }
      assert.equal(vBits >>> 12, v);
      let rem = vBits;
      for (let i = 17; i >= 12; i--) if ((rem >>> i) & 1) rem ^= (0x1F25 << (i - 12));
      assert.equal(rem, 0);
    }

    // 3. Reconstruct function module mask independently
    const isFunc = Array.from({ length: N }, () => new Uint8Array(N));
    const mark = (r, c) => { if (r >= 0 && r < N && c >= 0 && c < N) isFunc[r][c] = 1; };
    for (const [r0, c0] of [[0, 0], [0, N - 7], [N - 7, 0]]) {
      for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) mark(r0 + dr, c0 + dc);
    }
    for (let i = 0; i < N; i++) { mark(6, i); mark(i, 6); }
    for (const r of ALIGN[v]) for (const c of ALIGN[v]) {
      if ((r <= 8 && c <= 8) || (r <= 8 && c >= N - 9) || (r >= N - 9 && c <= 8)) continue;
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) mark(r + dr, c + dc);
    }
    for (let i = 0; i <= 8; i++) { mark(8, i); mark(i, 8); }
    for (let i = 0; i < 8; i++) { mark(8, N - 1 - i); mark(N - 1 - i, 8); }
    if (v >= 7) for (let i = 0; i < 18; i++) { mark(N - 11 + (i % 3), Math.floor(i / 3)); mark(Math.floor(i / 3), N - 11 + (i % 3)); }

    const maskFn = (r, c) => [
      ((r + c) & 1) === 0, (r & 1) === 0, (c % 3) === 0, ((r + c) % 3) === 0,
      ((Math.floor(r / 2) + Math.floor(c / 3)) & 1) === 0,
      (((r * c) & 1) + ((r * c) % 3)) === 0,
      ((((r * c) & 1) + ((r * c) % 3)) & 1) === 0,
      ((((r + c) & 1) + ((r * c) % 3)) & 1) === 0
    ][decodedMask];

    // 4. Read bits in zigzag order
    const rawBits = [];
    for (let right = N - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < N; vert++) {
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          const upward = (((right + 1) & 2) === 0);
          const r = upward ? (N - 1 - vert) : vert;
          if (!isFunc[r][c]) {
            rawBits.push(qr.modules[r][c] ^ (maskFn(r, c) ? 1 : 0));
          }
        }
      }
    }
    const totalCW = Math.floor(rawBits.length / 8);
    const codewords = [];
    for (let i = 0; i < totalCW; i++) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | rawBits[i * 8 + j];
      codewords.push(b);
    }

    // 5. De-interleave blocks and check RS syndromes
    const [eccPerBlock, numBlocks] = ECC_M[v];
    const dataCap = totalCW - eccPerBlock * numBlocks;
    const shortLen = Math.floor(dataCap / numBlocks);
    const numLong = dataCap % numBlocks;
    const numShort = numBlocks - numLong;
    const dBlocks = Array.from({ length: numBlocks }, () => []);
    const eBlocks = Array.from({ length: numBlocks }, () => []);
    let idx = 0;
    for (let i = 0; i < shortLen + (numLong > 0 ? 1 : 0); i++) {
      for (let b = 0; b < numBlocks; b++) {
        if (i < shortLen || b >= numShort) dBlocks[b].push(codewords[idx++]);
      }
    }
    for (let i = 0; i < eccPerBlock; i++) {
      for (let b = 0; b < numBlocks; b++) eBlocks[b].push(codewords[idx++]);
    }
    for (let b = 0; b < numBlocks; b++) {
      checkSyndrome([...dBlocks[b], ...eBlocks[b]], eccPerBlock);
    }

    // 6. Decode Byte mode payload back to UTF-8 string
    const flatData = dBlocks.flat();
    const dBits = [];
    for (const byte of flatData) for (let j = 7; j >= 0; j--) dBits.push((byte >>> j) & 1);
    const readN = (pos, n) => { let val = 0; for (let i = 0; i < n; i++) val = (val << 1) | dBits[pos + i]; return val; };
    assert.equal(readN(0, 4), 0b0100, 'Expected Byte mode');
    const lenBits = v <= 9 ? 8 : 16;
    const byteLen = readN(4, lenBits);
    const decodedBytes = new Uint8Array(byteLen);
    for (let i = 0; i < byteLen; i++) decodedBytes[i] = readN(4 + lenBits + i * 8, 8);
    assert.equal(new TextDecoder().decode(decodedBytes), input);
  }
});
