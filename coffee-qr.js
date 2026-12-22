// coffee-qr.js
// 零依賴離線 QR Code 產生器（ISO/IEC 18004，Versions 1–20，Byte mode，EC Level L / M）
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CoffeeQR = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // [eccCodewordsPerBlock, numBlocks] for versions 1..20
  const ECC_L = [
    null,
    [7, 1], [10, 1], [15, 1], [20, 1], [26, 1],
    [18, 2], [20, 2], [24, 2], [30, 2], [18, 4],
    [20, 4], [24, 4], [26, 4], [30, 4], [22, 6],
    [24, 6], [28, 6], [30, 6], [28, 7], [28, 8]
  ];
  const ECC_M = [
    null,
    [10, 1], [16, 1], [26, 1], [18, 2], [24, 2],
    [16, 4], [18, 4], [22, 4], [22, 5], [26, 5],
    [30, 5], [22, 8], [22, 9], [24, 9], [24, 10],
    [28, 10], [28, 11], [26, 13], [26, 14], [26, 16]
  ];

  // Alignment pattern center coordinates for versions 1..20
  const ALIGN = [
    null,
    [],
    [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
    [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
    [6, 30, 54], [6, 32, 58], [6, 34, 62],
    [6, 26, 46, 66], [6, 26, 48, 70], [6, 26, 50, 74],
    [6, 30, 54, 78], [6, 30, 56, 82], [6, 30, 58, 86], [6, 34, 62, 90]
  ];

  // GF(256) with primitive polynomial 0x11D
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11D;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  }

  function gfMul(a, b) {
    return (a === 0 || b === 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeRemainder(data, eccLen) {
    const gen = rsGeneratorPoly(eccLen);
    const rem = new Uint8Array(eccLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      rem.copyWithin(0, 1);
      rem[eccLen - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < eccLen; j++) {
          rem[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return rem;
  }

  function buildFunctionMap(ver) {
    const size = ver * 4 + 17;
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
    const mod = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, v) => {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        isFunc[r][c] = 1;
        mod[r][c] = v ? 1 : 0;
      }
    };

    // Finder patterns + separators
    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr, c = c0 + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
          setFunc(r, c, dist !== 2 && dist !== 4);
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Alignment patterns
    const pos = ALIGN[ver];
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < pos.length; j++) {
        const cr = pos[i], cc = pos[j];
        if ((cr <= 8 && cc <= 8) || (cr <= 8 && cc >= size - 9) || (cr >= size - 9 && cc <= 8)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dist = Math.max(Math.abs(dr), Math.abs(dc));
            setFunc(cr + dr, cc + dc, dist !== 1);
          }
        }
      }
    }

    // Reserve format info areas + dark module
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        setFunc(8, i, 0);
        setFunc(i, 8, 0);
      }
    }
    for (let i = 0; i < 8; i++) {
      setFunc(8, size - 1 - i, 0);
      if (i < 7) setFunc(size - 1 - i, 8, 0);
    }
    setFunc(size - 8, 8, 1); // Dark module

    // Reserve version info areas (v >= 7)
    if (ver >= 7) {
      let rem = ver;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      const bits = (ver << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = (bits >>> i) & 1;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    let freeCount = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunc[r][c]) freeCount++;
      }
    }
    return { size, isFunc, mod, totalCodewords: Math.floor(freeCount / 8) };
  }

  function formatBits(eccLevel, mask) {
    const eccBits = eccLevel === 'M' ? 0 : 1; // L=01, M=00
    const data = (eccBits << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    return ((data << 10) | rem) ^ 0x5412;
  }

  function applyFormat(mod, size, eccLevel, mask) {
    const bits = formatBits(eccLevel, mask);
    // Bit 0..14 (LSB first in placement order)
    for (let i = 0; i <= 5; i++) mod[8][i] = (bits >>> (14 - i)) & 1;
    mod[8][7] = (bits >>> 8) & 1;
    mod[8][8] = (bits >>> 7) & 1;
    mod[7][8] = (bits >>> 6) & 1;
    for (let i = 0; i <= 5; i++) mod[5 - i][8] = (bits >>> (5 - i)) & 1;

    for (let i = 0; i < 7; i++) mod[size - 1 - i][8] = (bits >>> (14 - i)) & 1;
    for (let i = 0; i < 8; i++) mod[8][size - 8 + i] = (bits >>> (7 - i)) & 1;
  }

  function maskBit(mask, r, c) {
    switch (mask) {
      case 0: return ((r + c) & 1) === 0;
      case 1: return (r & 1) === 0;
      case 2: return (c % 3) === 0;
      case 3: return ((r + c) % 3) === 0;
      case 4: return ((Math.floor(r / 2) + Math.floor(c / 3)) & 1) === 0;
      case 5: return (((r * c) & 1) + ((r * c) % 3)) === 0;
      case 6: return ((((r * c) & 1) + ((r * c) % 3)) & 1) === 0;
      case 7: return ((((r + c) & 1) + ((r * c) % 3)) & 1) === 0;
      default: return false;
    }
  }

  function penaltyScore(mod, size) {
    let score = 0;
    // Rule 1: runs of 5+ same color
    for (let r = 0; r < size; r++) {
      let runC = mod[r][0], runL = 1;
      for (let c = 1; c < size; c++) {
        if (mod[r][c] === runC) {
          runL++;
          if (runL === 5) score += 3;
          else if (runL > 5) score += 1;
        } else { runC = mod[r][c]; runL = 1; }
      }
    }
    for (let c = 0; c < size; c++) {
      let runC = mod[0][c], runL = 1;
      for (let r = 1; r < size; r++) {
        if (mod[r][c] === runC) {
          runL++;
          if (runL === 5) score += 3;
          else if (runL > 5) score += 1;
        } else { runC = mod[r][c]; runL = 1; }
      }
    }
    // Rule 2: 2x2 blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = mod[r][c];
        if (v === mod[r][c + 1] && v === mod[r + 1][c] && v === mod[r + 1][c + 1]) score += 3;
      }
    }
    // Rule 4: dark ratio
    let dark = 0;
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (mod[r][c]) dark++;
    const pct = (dark * 100) / (size * size);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  function encodeMatrix(text, ecc = 'M') {
    const str = String(text ?? '');
    const bytes = new TextEncoder().encode(str);
    let eccLevel = ecc === 'L' ? 'L' : 'M';
    let chosenVer = -1, chosenMap = null, eccInfo = null;

    const tryPick = lvl => {
      const tbl = lvl === 'M' ? ECC_M : ECC_L;
      for (let v = 1; v <= 20; v++) {
        const fMap = buildFunctionMap(v);
        const [eccPerBlock, numBlocks] = tbl[v];
        const dataCap = fMap.totalCodewords - eccPerBlock * numBlocks;
        const countBits = v <= 9 ? 8 : 16;
        const neededBits = 4 + countBits + bytes.length * 8;
        if (neededBits <= dataCap * 8) {
          return { v, fMap, eccInfo: tbl[v], dataCap };
        }
      }
      return null;
    };

    let picked = tryPick(eccLevel);
    if (!picked && eccLevel === 'M') {
      eccLevel = 'L';
      picked = tryPick('L');
    }
    if (!picked) throw new Error('Text too long for QR Code (max ~850 bytes)');

    chosenVer = picked.v;
    chosenMap = picked.fMap;
    eccInfo = picked.eccInfo;
    const dataCap = picked.dataCap;

    // Build data bit stream (Byte mode: 0100)
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };
    pushBits(0b0100, 4);
    pushBits(bytes.length, chosenVer <= 9 ? 8 : 16);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
    // Terminator (up to 4 zero bits)
    const maxBits = dataCap * 8;
    for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataBytes = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      dataBytes.push(b);
    }
    let padToggle = 0;
    while (dataBytes.length < dataCap) {
      dataBytes.push(padToggle++ % 2 === 0 ? 0xEC : 0x11);
    }

    // Split into blocks + compute RS ECC
    const [eccPerBlock, numBlocks] = eccInfo;
    const shortBlockLen = Math.floor(dataCap / numBlocks);
    const numLongBlocks = dataCap % numBlocks;
    const numShortBlocks = numBlocks - numLongBlocks;

    const blocks = [];
    const eccBlocks = [];
    let offset = 0;
    for (let b = 0; b < numBlocks; b++) {
      const len = shortBlockLen + (b >= numShortBlocks ? 1 : 0);
      const slice = dataBytes.slice(offset, offset + len);
      offset += len;
      blocks.push(slice);
      eccBlocks.push(rsComputeRemainder(slice, eccPerBlock));
    }

    // Interleave data codewords then ECC codewords
    const finalBytes = [];
    const maxDataLen = shortBlockLen + (numLongBlocks > 0 ? 1 : 0);
    for (let i = 0; i < maxDataLen; i++) {
      for (let b = 0; b < numBlocks; b++) {
        if (i < blocks[b].length) finalBytes.push(blocks[b][i]);
      }
    }
    for (let i = 0; i < eccPerBlock; i++) {
      for (let b = 0; b < numBlocks; b++) {
        finalBytes.push(eccBlocks[b][i]);
      }
    }

    // Place codeword bits in zigzag upward/downward columns
    const { size, isFunc, mod } = chosenMap;
    let bitIdx = 0;
    const totalBits = finalBytes.length * 8;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          const upward = (((right + 1) & 2) === 0);
          const r = upward ? (size - 1 - vert) : vert;
          if (!isFunc[r][c]) {
            let bit = 0;
            if (bitIdx < totalBits) {
              bit = (finalBytes[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            mod[r][c] = bit;
          }
        }
      }
    }

    // Evaluate all 8 masks and pick lowest penalty
    let bestMask = 0, bestScore = Infinity, bestMod = null;
    for (let m = 0; m < 8; m++) {
      const cand = mod.map(row => new Uint8Array(row));
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!isFunc[r][c] && maskBit(m, r, c)) cand[r][c] ^= 1;
        }
      }
      applyFormat(cand, size, eccLevel, m);
      const sc = penaltyScore(cand, size);
      if (sc < bestScore) {
        bestScore = sc;
        bestMask = m;
        bestMod = cand;
      }
    }

    return { version: chosenVer, ecc: eccLevel, mask: bestMask, size, modules: bestMod };
  }

  function drawToCanvas(canvas, text, opts = {}) {
    const qr = encodeMatrix(text, opts.ecc || 'M');
    const quiet = Number.isInteger(opts.quietZone) ? opts.quietZone : 4;
    const targetPx = Number(opts.size) || 220;
    const totalModules = qr.size + quiet * 2;
    const cell = Math.max(2, Math.floor(targetPx / totalModules));
    const px = cell * totalModules;
    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = opts.bg || '#FFFFFF';
    ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = opts.fg || '#111111';
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
        }
      }
    }
    return qr;
  }

  function drawOnContext(ctx, text, x, y, boxSize, opts = {}) {
    const qr = encodeMatrix(text, opts.ecc || 'M');
    const quiet = Number.isInteger(opts.quietZone) ? opts.quietZone : 3;
    const totalModules = qr.size + quiet * 2;
    const cell = Math.max(1, Math.floor(boxSize / totalModules));
    const drawPx = cell * totalModules;
    const ox = Math.round(x + (boxSize - drawPx) / 2);
    const oy = Math.round(y + (boxSize - drawPx) / 2);
    ctx.save();
    ctx.fillStyle = opts.bg || '#FFFFFF';
    ctx.fillRect(x, y, boxSize, boxSize);
    ctx.fillStyle = opts.fg || '#111111';
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          ctx.fillRect(ox + (c + quiet) * cell, oy + (r + quiet) * cell, cell, cell);
        }
      }
    }
    ctx.restore();
    return qr;
  }

  return { encodeMatrix, drawToCanvas, drawOnContext };
});
