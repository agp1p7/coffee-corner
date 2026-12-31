(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CoffeeCardB = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const POUR = ['悶蒸注水', '注水', '繞圈注水', '中心注水'];
  const POST = '後加水（bypass）';
  const ICE = '後加冰塊';

  const THEMES = {
    sumi: {
      bg: '#11100F',
      surface: '#1A1815',
      border: '#3A352E',
      rule: '#2D2924',
      ink: '#ECE8E0',
      ink2: '#A8A095',
      accent: '#D98A4E',
      glint: '#F8E2C8'
    },
    ocean: {
      bg: '#0E151D',
      surface: '#141E29',
      border: '#2E4359',
      rule: '#243547',
      ink: '#E6EFF6',
      ink2: '#9BB1C6',
      accent: '#6EB2D4',
      glint: '#CBE8F7'
    },
    washi: {
      bg: '#F3EEE4',
      surface: '#FAF6EE',
      border: '#C8BFA8',
      rule: '#DDD4C3',
      ink: '#1C1915',
      ink2: '#6E655A',
      accent: '#A85A24',
      glint: '#FFF4E6'
    },
    sakura: {
      bg: '#FBF1F3',
      surface: '#FFF8F9',
      border: '#DDBAC4',
      rule: '#EBD3DA',
      ink: '#2B1A20',
      ink2: '#75545E',
      accent: '#B84A6E',
      glint: '#FFEAF0'
    },
    matcha: {
      bg: '#EFF3EC',
      surface: '#F7FAF5',
      border: '#B8C9B5',
      rule: '#D0DDD0',
      ink: '#1B241C',
      ink2: '#556657',
      accent: '#47734B',
      glint: '#E9F4EA'
    },
    mocha: {
      bg: '#EFEDB6',
      surface: '#F7F6D9',
      border: '#C4B38E',
      rule: '#DDD8A8',
      ink: '#36251D',
      ink2: '#6E5042',
      accent: '#A47864',
      glint: '#FFFDF0'
    },
    dusk: {
      bg: '#FFF2EF',
      surface: '#FFECE3',
      border: '#D9A7A7',
      rule: '#FFDBB6',
      ink: '#262D42',
      ink2: '#5D688A',
      accent: '#5D688A',
      glint: '#F7A5A5'
    },
    mint: {
      bg: '#A8DBD9',
      surface: '#C4E8E6',
      border: '#2E1503',
      rule: '#5A4A3E',
      ink: '#2E1503',
      ink2: '#4E2B14',
      accent: '#FF0000',
      glint: '#E4F5F4'
    },
    nightrose: {
      bg: '#232946',
      surface: '#2B3254',
      border: '#5E6899',
      rule: '#3E4772',
      ink: '#FFFFFE',
      ink2: '#B8C1EC',
      accent: '#EEBBC3',
      glint: '#343C63'
    },
    cocoa: {
      bg: '#271C19',
      surface: '#55423D',
      border: '#8A716A',
      rule: '#6A534D',
      ink: '#FFFFFE',
      ink2: '#FFF3EC',
      accent: '#FFC0AD',
      glint: '#3B2B26'
    },
    current: {
      bg: '#FF6B1A',
      surface: '#FFFFFF',
      border: '#111418',
      rule: '#111418',
      ink: '#111418',
      ink2: '#1E293B',
      accent: '#FF6B1A',
      glint: '#FFF0E5'
    },
    encore: {
      bg: '#091B4C',
      surface: '#102868',
      border: '#38BDF8',
      rule: '#FFD600',
      ink: '#FFFFFF',
      ink2: '#D6E6FF',
      accent: '#FFD600',
      glint: '#173688'
    }
  };

  function totals(r) {
    let water = 0;
    let postCold = r.cold || 0;
    let postRoom = 0;
    let postHot = 0;
    let postIce = r.ice || 0;
    const kinds = ['cold', 'room', 'hot'];
    if (!Array.isArray(r.steps)) throw Error('Invalid steps');
    for (const s of r.steps) {
      if (!Number.isFinite(s.water) || s.water < 0) throw Error('Invalid amount');
      if (POUR.includes(s.type)) water += s.water;
      else if (s.type === ICE) postIce += s.water;
      else if (s.type === POST) {
        if (s.waterKind !== undefined && !kinds.includes(s.waterKind)) throw Error('Invalid water kind');
        if ((s.waterKind || 'cold') === 'cold') postCold += s.water;
        else if (s.waterKind === 'room') postRoom += s.water;
        else postHot += s.water;
      }
    }
    if (
      (r.cold > 0 && r.steps.some(s => s.type === POST)) ||
      (r.ice > 0 && r.steps.some(s => s.type === ICE))
    ) {
      throw Error('Ambiguous additions');
    }
    if (![water, postCold, postRoom, postHot, postIce].every(v => Number.isFinite(v) && v >= 0) || water <= 0) {
      throw Error('Invalid totals');
    }
    return { water, postCold, postRoom, postHot, postIce, postWater: postCold + postRoom + postHot };
  }

  const ROAST_EN = {
    '淺焙': 'Light',
    '中淺焙': 'Medium-light',
    '中焙': 'Medium',
    '中深焙': 'Medium-dark',
    '深焙': 'Dark',
    '未填': '',
    'Not specified': ''
  };

  function displayRoast(roast, en) {
    const raw = String(roast || '').trim();
    if (!raw || raw === '未填' || raw === 'Not specified') return '';
    return en ? (ROAST_EN[raw] || raw) : raw;
  }

  function effectiveWater(c, x) {
    const aw = c && Number(c.actualWater);
    return Number.isFinite(aw) && aw > 0 ? Math.round(aw * 10) / 10 : x.water;
  }

  function getQrLib() {
    if (typeof CoffeeQR !== 'undefined' && CoffeeQR && typeof CoffeeQR.drawOnContext === 'function') return CoffeeQR;
    if (typeof globalThis !== 'undefined' && globalThis.CoffeeQR && typeof globalThis.CoffeeQR.drawOnContext === 'function') return globalThis.CoffeeQR;
    if (typeof window !== 'undefined' && window.CoffeeQR && typeof window.CoffeeQR.drawOnContext === 'function') return window.CoffeeQR;
    return null;
  }

  function lines(ctx, value, width, size, fontBuilder) {
    ctx.font = typeof fontBuilder === 'function' ? fontBuilder(size) : (size + 'px "Noto Serif TC", Georgia, serif');
    const result = [];
    let row = '';
    for (const ch of String(value).replace(/\r/g, '')) {
      if (ch === '\n') {
        result.push(row);
        row = '';
      } else if (ctx.measureText(row + ch).width > width && row) {
        result.push(row);
        row = ch;
      } else {
        row += ch;
      }
    }
    if (row || !result.length) result.push(row);
    return result;
  }

  function measureBlock(ctx, value, width, height, max, min, fontBuilder) {
    for (let size = max; size >= min; size--) {
      const a = lines(ctx, value, width, size, fontBuilder);
      const lineHeight = size * 1.28;
      if (a.length * lineHeight <= height && a.every(v => ctx.measureText(v).width <= width)) {
        return { fits: true, size, lineHeight, rows: a, usedHeight: a.length * lineHeight };
      }
    }
    return { fits: false, size: min, lineHeight: min * 1.28, rows: [], usedHeight: 0 };
  }

  function block(ctx, value, x, y, width, height, max, min) {
    const m = measureBlock(ctx, value, width, height, max, min);
    if (!m.fits) return false;
    ctx.font = m.size + 'px "Noto Serif TC", Georgia, serif';
    m.rows.forEach((v, i) => ctx.fillText(v, x, y + i * m.lineHeight));
    return true;
  }

  function drawBrandEmblem(ctx, x, y, size, pal) {
    const s = size / 24;
    const prevStroke = ctx.strokeStyle;
    const prevWidth = ctx.lineWidth;
    const prevFill = ctx.fillStyle;

    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, size, size);

    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = Math.max(1.5, 1.6 * s);

    // Top-left & bottom-right architectural corner brackets
    ctx.beginPath();
    ctx.moveTo(x + 3.5 * s, y + 8.5 * s);
    ctx.lineTo(x + 3.5 * s, y + 3.5 * s);
    ctx.lineTo(x + 8.5 * s, y + 3.5 * s);
    ctx.moveTo(x + 20.5 * s, y + 15.5 * s);
    ctx.lineTo(x + 20.5 * s, y + 20.5 * s);
    ctx.lineTo(x + 15.5 * s, y + 20.5 * s);
    ctx.stroke();

    // Minimal geometric V60 dripper + base line
    ctx.beginPath();
    ctx.moveTo(x + 6.8 * s, y + 6.6 * s);
    ctx.lineTo(x + 17.2 * s, y + 6.6 * s);
    ctx.lineTo(x + 13.6 * s, y + 13.6 * s);
    ctx.lineTo(x + 10.4 * s, y + 13.6 * s);
    ctx.lineTo(x + 6.8 * s, y + 6.6 * s);
    ctx.moveTo(x + 9.2 * s, y + 15.2 * s);
    ctx.lineTo(x + 14.8 * s, y + 15.2 * s);
    ctx.stroke();

    // Subtle inner rib lines
    ctx.strokeStyle = pal.ink2;
    ctx.lineWidth = Math.max(1, 0.9 * s);
    ctx.beginPath();
    ctx.moveTo(x + 9.5 * s, y + 6.8 * s);
    ctx.lineTo(x + 11.2 * s, y + 13.3 * s);
    ctx.moveTo(x + 14.5 * s, y + 6.8 * s);
    ctx.lineTo(x + 12.8 * s, y + 13.3 * s);
    ctx.stroke();

    // Warm copper/amber coffee drop (guarded for minimal mock canvases)
    if (typeof ctx.arc === 'function' && typeof ctx.fill === 'function') {
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.moveTo(x + 12 * s, y + 16.5 * s);
      ctx.lineTo(x + 13.9 * s, y + 19.1 * s);
      ctx.arc(x + 12 * s, y + 19.3 * s, 2.0 * s, 0, Math.PI, false);
      ctx.lineTo(x + 12 * s, y + 16.5 * s);
      ctx.fill();
    }

    ctx.strokeStyle = prevStroke;
    ctx.lineWidth = prevWidth;
    ctx.fillStyle = prevFill;
  }

  const STYLES = Object.freeze(['classic', 'receipt', 'note']);

  function drawDashedRule(ctx, x1, x2, y, color) {
    const prevStroke = ctx.strokeStyle;
    const prevWidth = ctx.lineWidth;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(x1, y);
      ctx.lineTo(x2, y);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      for (let xx = x1; xx < x2; xx += 14) {
        ctx.beginPath();
        ctx.moveTo(xx, y);
        ctx.lineTo(Math.min(x2, xx + 8), y);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = prevStroke;
    ctx.lineWidth = prevWidth;
  }

  function drawZigzagEdge(ctx, x, y, width, toothW, toothH, pointingUp, fillColor) {
    if (typeof ctx.fill !== 'function' || typeof ctx.closePath !== 'function') return;
    const count = Math.max(4, Math.floor(width / toothW));
    const step = width / count;
    const prevFill = ctx.fillStyle;
    ctx.fillStyle = fillColor;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 0; i < count; i++) {
      const xMid = x + i * step + step / 2;
      const xEnd = x + (i + 1) * step;
      ctx.lineTo(xMid, pointingUp ? y - toothH : y + toothH);
      ctx.lineTo(xEnd, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = prevFill;
  }

  function drawRoundedBox(ctx, x, y, w, h, r, fillColor, strokeColor, lineWidth) {
    const prevFill = ctx.fillStyle;
    const prevStroke = ctx.strokeStyle;
    const prevW = ctx.lineWidth;
    if (typeof ctx.roundRect === 'function' && typeof ctx.fill === 'function') {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      if (fillColor) {
        ctx.fillStyle = fillColor;
        ctx.fill();
      }
      if (strokeColor) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = lineWidth || 1.5;
        ctx.stroke();
      }
    } else {
      if (fillColor) {
        ctx.fillStyle = fillColor;
        ctx.fillRect(x, y, w, h);
      }
      if (strokeColor) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = lineWidth || 1.5;
        ctx.strokeRect(x, y, w, h);
      }
    }
    ctx.fillStyle = prevFill;
    ctx.strokeStyle = prevStroke;
    ctx.lineWidth = prevW;
  }

  function drawQrBlock(ctx, qrUrl, x, y, boxSize, borderColor) {
    const url = typeof qrUrl === 'string' ? qrUrl.trim() : '';
    if (!url) return false;
    const qrLib = (typeof globalThis !== 'undefined' && globalThis.CoffeeQR)
      || (typeof window !== 'undefined' && window.CoffeeQR)
      || null;
    if (!qrLib || typeof qrLib.drawOnContext !== 'function' || typeof ctx.save !== 'function') return false;
    try {
      drawRoundedBox(ctx, x, y, boxSize, boxSize, 10, '#FFFFFF', borderColor || '#D5CCBE', 1.5);
      qrLib.drawOnContext(ctx, url, x + 6, y + 6, boxSize - 12, {
        bg: '#FFFFFF',
        fg: '#1C1915',
        quietZone: 2,
        ecc: url.length < 220 ? 'M' : 'L'
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  function formatOrderNumber(c) {
    const raw = String(c.id || c.date || '0101');
    let hash = 0;
    for (let i = 0; i < raw.length; i++) hash = (hash * 31 + raw.charCodeAt(i)) % 9000;
    return String(1000 + Math.abs(hash));
  }

  function buildStepSummaryLine(r, en) {
    if (!Array.isArray(r.steps) || !r.steps.length) return '';
    const enMap = {
      '悶蒸注水': 'Bloom',
      '注水': 'Pour',
      '繞圈注水': 'Circle',
      '中心注水': 'Center',
      '等待／斷水': 'Wait',
      '攪拌／繞圈': 'Stir',
      '攪拌': 'Stir',
      '下壓': 'Press',
      '開關閥門': 'Valve',
      '滴濾／等待完成': 'Drawdown',
      '後加水（bypass）': 'Bypass',
      '後加冰塊': 'Ice'
    };
    const parts = [];
    let idx = 1;
    for (const s of r.steps) {
      if (!s) continue;
      if (POUR.includes(s.type) || s.type === POST || s.type === ICE) {
        const lbl = en ? (enMap[s.type] || s.type) : s.type.replace(/注水$/, '');
        parts.push(`${String(idx++).padStart(2, '0')} ${lbl} ${s.water}g`);
      }
      if (parts.length >= 6) break;
    }
    return parts.join('  ·  ');
  }

  function drawReceipt(ctx, c, x, options) {
    const r = c.recipe;
    const story = options.story === true;
    const en = options.lang === 'en';
    const L = (a, b) => (en ? b : a);
    const h = story ? 1920 : 1080;
    const clock = v => {
      const n = Math.floor(v);
      return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
    };

    const matBg = '#1C1915';
    const paperBg = '#FAF8F3';
    const ink = '#1A1816';
    const ink2 = '#5E564D';
    const accent = '#9E4F26';
    const ruleColor = '#C8BEB0';

    let fits = true;
    ctx.fillStyle = matBg;
    ctx.fillRect(0, 0, 1080, h);

    const paperX = 88;
    const paperW = 904;
    const toothH = 14;
    const paperTop = story ? 96 : 56;
    const paperBottom = h - (story ? 96 : 56);
    const paperH = paperBottom - paperTop;

    // Subtle paper drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(paperX + 10, paperTop + 10, paperW, paperH);

    // Thermal paper body + serrated zigzag edges
    ctx.fillStyle = paperBg;
    ctx.fillRect(paperX, paperTop, paperW, paperH);
    drawZigzagEdge(ctx, paperX, paperTop, paperW, 24, toothH, true, paperBg);
    drawZigzagEdge(ctx, paperX, paperBottom, paperW, 24, toothH, false, paperBg);

    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    const innerL = paperX + 54;
    const innerR = paperX + paperW - 54;
    const innerW = innerR - innerL;
    const monoFont = sz => `600 ${sz}px "JetBrains Mono", "Noto Sans TC", monospace`;

    function putMono(value, xx, yy, w, maxH, maxSz, minSz, color, align) {
      ctx.fillStyle = color || ink;
      const m = measureBlock(ctx, value, w, maxH, maxSz, minSz, monoFont);
      if (!m.fits) {
        fits = false;
        return 0;
      }
      ctx.font = monoFont(m.size);
      ctx.textAlign = align || 'left';
      m.rows.forEach((v, i) => ctx.fillText(v, align === 'right' ? xx + w : (align === 'center' ? xx + w / 2 : xx), yy + i * m.lineHeight));
      ctx.textAlign = 'left';
      return m.usedHeight;
    }

    let y = paperTop + (story ? 56 : 34);

    // Header
    ctx.fillStyle = ink;
    ctx.font = monoFont(story ? 28 : 22);
    ctx.textAlign = 'center';
    ctx.fillText('COFFEE CORNER · BREW RECEIPT', 540, y);
    y += story ? 42 : 32;

    const d = new Date(c.date);
    const dateStr = Number.isFinite(d.getTime())
      ? d.toLocaleDateString(en ? 'en-US' : 'zh-TW')
      : '';
    ctx.fillStyle = ink2;
    ctx.font = monoFont(story ? 20 : 16);
    ctx.fillText(`${L('一隅・咖啡角', 'ONE CORNER BREW BAR')}  ·  #${formatOrderNumber(c)}${dateStr ? '  ·  ' + dateStr : ''}`, 540, y);
    ctx.textAlign = 'left';
    y += story ? 40 : 28;

    drawDashedRule(ctx, innerL, innerR, y, ruleColor);
    y += story ? 34 : 20;

    // Bean & Roaster
    const beanTitle = r.bean || L('未指定咖啡豆', 'Coffee not specified');
    const beanUsed = putMono(beanTitle, innerL, y, innerW, story ? 120 : 62, story ? 44 : 34, story ? 26 : 22, ink, 'left');
    y += (beanUsed || (story ? 56 : 42)) + (story ? 14 : 8);

    const metaParts = [
      String(r.roaster || '').trim(),
      String(r.origin || '').trim(),
      String(r.process || '').trim(),
      displayRoast(r.roast, en)
    ].filter(Boolean);
    if (metaParts.length) {
      const metaUsed = putMono(metaParts.join('  /  '), innerL, y, innerW, story ? 76 : 42, story ? 24 : 18, story ? 18 : 14, ink2, 'left');
      y += (metaUsed || (story ? 32 : 24)) + (story ? 20 : 12);
    }

    drawDashedRule(ctx, innerL, innerR, y, ruleColor);
    y += story ? 32 : 18;

    // Itemized brew receipt rows
    const brewWater = effectiveWater(c, x);
    const ratioStr = `1:${(brewWater / r.dose).toFixed(1)}`;
    const grindText = r.grind
      ? L('刻度 ', 'Dial ') + r.grind + (r.grindUnit ? ' ' + r.grindUnit : '')
      : (r.grindGuide || r.grindGuideEn ? L(r.grindGuide || r.grindGuideEn, r.grindGuideEn || r.grindGuide) : '');
    const addParts = [
      [x.postCold, '冷水', 'Cold'],
      [x.postRoom, '常溫水', 'Room'],
      [x.postHot, '熱水', 'Hot'],
      [x.postIce, '冰塊', 'Ice']
    ].filter(a => a[0] > 0).map(a => `${L(a[1], a[2])} ${a[0]}g`);

    const rows = [
      [L('配方 RECIPE', 'RECIPE'), r.name || '—'],
      [L('粉量 DOSE', 'DOSE'), `${r.dose} g`],
      [L('萃取水 WATER', 'BREW WATER'), `${brewWater} g  (${ratioStr})`],
      ...(addParts.length ? [[L('後加 ADDITIONS', 'ADDITIONS'), addParts.join(' · ')]] : []),
      [L('水溫 TEMP', 'TEMP'), `${r.temp}°C`],
      [L('計時 TIME', 'TIME'), clock(c.seconds)],
      ...(options.gear && (r.dripper || r.grinder) ? [[L('器材 GEAR', 'GEAR'), [r.dripper, r.grinder].filter(Boolean).join(' · ')]] : []),
      ...(options.gear && grindText ? [[L('研磨 GRIND', 'GRIND'), grindText]] : [])
    ];

    const rowGap = story ? 48 : 34;
    const rowFontSz = story ? 24 : 18;
    for (const [k, v] of rows) {
      ctx.fillStyle = ink2;
      ctx.font = monoFont(rowFontSz);
      ctx.textAlign = 'left';
      ctx.fillText(k, innerL, y);
      ctx.fillStyle = ink;
      ctx.textAlign = 'right';
      const valStr = String(v).length > 34 ? String(v).slice(0, 33) + '…' : String(v);
      ctx.fillText(valStr, innerR, y);
      ctx.textAlign = 'left';
      y += rowGap;
    }

    y += story ? 10 : 4;
    drawDashedRule(ctx, innerL, innerR, y, ruleColor);
    y += story ? 28 : 16;

    // Pour steps summary
    const stepLine = buildStepSummaryLine(r, en);
    if (stepLine) {
      putMono(L('分段摘要 STEPS', 'POUR SEQUENCE'), innerL, y, innerW, story ? 36 : 24, story ? 20 : 15, 13, accent, 'left');
      y += story ? 34 : 24;
      const stepUsed = putMono(stepLine, innerL, y, innerW, story ? 100 : 54, story ? 22 : 16, story ? 16 : 13, ink, 'left');
      y += (stepUsed || (story ? 30 : 22)) + (story ? 20 : 12);
      drawDashedRule(ctx, innerL, innerR, y, ruleColor);
      y += story ? 28 : 16;
    }

    // Rating & 4-axis dots
    const ratingNum = Number(c.rating);
    const hasRating = Number.isFinite(ratingNum) && ratingNum >= 1 && ratingNum <= 5;
    const axes = [
      ['酸', 'ACID', c.acidity],
      ['甜', 'SWEET', c.sweetness],
      ['苦', 'BITTER', c.bitterness],
      ['厚', 'BODY', c.body]
    ].filter(a => Number.isInteger(a[2]) && a[2] >= 1 && a[2] <= 5);

    if (hasRating || axes.length) {
      if (hasRating) {
        const stars = '★'.repeat(Math.round(ratingNum)) + '☆'.repeat(5 - Math.round(ratingNum));
        ctx.fillStyle = ink2;
        ctx.font = monoFont(story ? 22 : 17);
        ctx.fillText(L('總評 RATING', 'RATING'), innerL, y);
        ctx.fillStyle = accent;
        ctx.textAlign = 'right';
        ctx.fillText(`${stars}  ${ratingNum}/5`, innerR, y);
        ctx.textAlign = 'left';
        y += story ? 40 : 28;
      }
      if (axes.length) {
        const axStr = axes.map(([zh, enK, val]) => `${en ? enK : zh} ${'●'.repeat(val)}${'○'.repeat(5 - val)}`).join('   ');
        const axUsed = putMono(axStr, innerL, y, innerW, story ? 72 : 42, story ? 20 : 15, 12, ink, 'left');
        y += (axUsed || (story ? 28 : 22)) + (story ? 18 : 10);
      }
      drawDashedRule(ctx, innerL, innerR, y, ruleColor);
      y += story ? 26 : 14;
    }

    // Reserve footer area (with optional QR)
    const qrBoxSize = story ? 168 : 124;
    const hasQrLib = Boolean((typeof globalThis !== 'undefined' && globalThis.CoffeeQR) || (typeof window !== 'undefined' && window.CoffeeQR));
    const willDrawQr = Boolean(options.qrUrl && hasQrLib && typeof ctx.save === 'function');
    const footerH = willDrawQr ? (qrBoxSize + (story ? 36 : 24)) : (story ? 120 : 78);
    const footerTop = paperBottom - footerH - (story ? 20 : 14);

    // Tasting notes / bean flavor
    const note = options.note === undefined ? String(c.taste || '') : String(options.note);
    const beanFlavor = options.beanFlavor === undefined
      ? (typeof r.beanFlavor === 'string' ? r.beanFlavor : (r.beanSnapshot && typeof r.beanSnapshot.beanFlavor === 'string' ? r.beanSnapshot.beanFlavor : ''))
      : String(options.beanFlavor);
    const combinedNote = note.trim() || beanFlavor.trim();
    if (combinedNote && footerTop - y > (story ? 70 : 48)) {
      putMono(L('風味筆記 TASTING NOTES', 'TASTING NOTES'), innerL, y, innerW, story ? 34 : 24, story ? 20 : 15, 13, accent, 'left');
      y += story ? 34 : 24;
      const availH = Math.max(story ? 44 : 26, footerTop - y - (story ? 20 : 12));
      putMono(combinedNote, innerL, y, innerW, availH, story ? 26 : 19, story ? 17 : 14, ink, 'left');
    }

    // Bottom footer (QR or thermal barcode)
    drawDashedRule(ctx, innerL, innerR, footerTop, ruleColor);
    const footY = footerTop + (story ? 24 : 14);
    let qrDrawn = false;
    if (willDrawQr) {
      const qrX = innerR - qrBoxSize;
      const drew = drawQrBlock(ctx, options.qrUrl, qrX, footY, qrBoxSize, ruleColor);
      if (drew) {
        qrDrawn = true;
        const leftW = innerW - qrBoxSize - 24;
        putMono(L('掃碼匯入配方', 'SCAN TO IMPORT RECIPE'), innerL, footY + (story ? 22 : 12), leftW, 38, story ? 24 : 18, 14, accent, 'left');
        putMono(
          L('手機相機掃描右側 QR Code\n即可一鍵複製這杯沖煮參數', 'Scan the QR code on the right\nto import this exact brew recipe'),
          innerL, footY + (story ? 62 : 44), leftW, 74, story ? 19 : 15, 12, ink2, 'left'
        );
        putMono('THANK YOU · 一隅・咖啡角', innerL, footY + qrBoxSize - (story ? 24 : 18), leftW, 28, story ? 17 : 13, 12, ink, 'left');
      }
    } else {
      // Crisp decorative receipt barcode bars
      const barTop = footY + (story ? 8 : 2);
      const barH = story ? 44 : 28;
      const barW = 360;
      const barStart = 540 - barW / 2;
      ctx.fillStyle = ink;
      const pattern = [3, 1, 2, 1, 4, 2, 1, 3, 1, 2, 3, 1, 1, 4, 2, 1, 2, 3, 1, 2, 1, 4, 1, 2, 3, 2, 1, 2, 4, 1, 2, 1, 3];
      let bx = barStart;
      for (let i = 0; i < pattern.length && bx < barStart + barW; i++) {
        const w = pattern[i] * 4;
        if (i % 2 === 0) ctx.fillRect(bx, barTop, Math.min(w, barStart + barW - bx), barH);
        bx += w + 3;
      }
      ctx.fillStyle = ink2;
      ctx.font = monoFont(story ? 19 : 15);
      ctx.textAlign = 'center';
      ctx.fillText(L('THANK YOU · 感謝這一杯安靜的片刻', 'THANK YOU FOR AN UNHURRIED CUP'), 540, barTop + barH + (story ? 18 : 10));
      ctx.textAlign = 'left';
    }

    return qrDrawn
      ? { fits, width: 1080, height: h, totals: x, style: 'receipt', qrDrawn: true }
      : { fits, width: 1080, height: h, totals: x, style: 'receipt' };
  }

  function drawNote(ctx, c, x, options) {
    const r = c.recipe;
    const story = options.story === true;
    const en = options.lang === 'en';
    const L = (a, b) => (en ? b : a);
    const h = story ? 1920 : 1080;
    const clock = v => {
      const n = Math.floor(v);
      return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
    };

    const washiBg = '#FAF6EE';
    const panelBg = '#F2ECE0';
    const ink = '#1C1915';
    const ink2 = '#6B5F52';
    const seal = '#B54935';
    const pillBg = '#EFE2D3';
    const pillBorder = '#CFA989';
    const ruleLine = 'rgba(155, 138, 118, 0.22)';
    const frameBorder = '#D6CBB8';

    let fits = true;
    ctx.fillStyle = washiBg;
    ctx.fillRect(0, 0, 1080, h);

    // Subtle ruled notebook paper lines across the writing zone
    const lineStep = story ? 64 : 52;
    const ruleStart = story ? 240 : 176;
    const ruleEnd = h - (story ? 140 : 96);
    ctx.strokeStyle = ruleLine;
    ctx.lineWidth = 1;
    for (let ly = ruleStart; ly <= ruleEnd; ly += lineStep) {
      ctx.beginPath();
      ctx.moveTo(76, ly);
      ctx.lineTo(1004, ly);
      ctx.stroke();
    }

    // Editorial stationery border
    ctx.strokeStyle = frameBorder;
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 42, 996, h - 84);
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    const leftX = 88;
    const contentW = 904;

    function putSerif(value, xx, yy, w, maxH, maxSz, minSz, color, weight) {
      ctx.fillStyle = color || ink;
      const m = measureBlock(ctx, value, w, maxH, maxSz, minSz);
      if (!m.fits) {
        fits = false;
        return 0;
      }
      ctx.font = `${weight || 500} ${m.size}px "Noto Serif TC", Georgia, serif`;
      m.rows.forEach((v, i) => ctx.fillText(v, xx, yy + i * m.lineHeight));
      return m.usedHeight;
    }

    let y = story ? 94 : 74;

    // Header eyebrow + Terracotta hanko stamp seal on top right
    const d = new Date(c.date);
    const dateStr = options.date && Number.isFinite(d.getTime())
      ? '  ·  ' + d.toLocaleDateString(en ? 'en-US' : 'zh-TW')
      : '';
    ctx.fillStyle = seal;
    ctx.font = `600 ${story ? 22 : 18}px "JetBrains Mono", "Noto Sans TC", monospace`;
    ctx.fillText(L('TASTING NOTE  ·  一隅品飲小卡', 'TASTING NOTE  ·  COFFEE CORNER') + dateStr, leftX, y);

    // Hanko terracotta circular seal
    const sealR = story ? 44 : 36;
    const sealCx = 1080 - 88 - sealR;
    const sealCy = y + sealR - 4;
    if (typeof ctx.arc === 'function') {
      ctx.strokeStyle = seal;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sealCx, sealCy, sealR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(sealCx, sealCy, sealR - 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = seal;
    ctx.font = `700 ${story ? 24 : 20}px "Noto Serif TC", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(en ? 'YIYU' : '一隅', sealCx, sealCy - (story ? 14 : 11));
    ctx.textAlign = 'left';

    y += story ? 54 : 40;

    // Bean title & Roaster/Origin subtitle
    const beanTitle = r.bean || L('未指定咖啡豆', 'Coffee not specified');
    const titleUsed = putSerif(beanTitle, leftX, y, contentW - (sealR * 2 + 24), story ? 150 : 86, story ? 56 : 44, story ? 34 : 26, ink, 600);
    y += (titleUsed || (story ? 72 : 56)) + (story ? 16 : 10);

    const subBits = [
      String(r.roaster || '').trim(),
      String(r.origin || '').trim(),
      String(r.process || '').trim(),
      displayRoast(r.roast, en)
    ].filter(Boolean);
    if (subBits.length) {
      const subUsed = putSerif(subBits.join('  ·  '), leftX, y, contentW, story ? 72 : 40, story ? 28 : 22, story ? 20 : 16, ink2, 400);
      y += (subUsed || (story ? 36 : 26)) + (story ? 26 : 16);
    } else {
      y += story ? 16 : 10;
    }

    // Flavor pills extracted from beanFlavor / note
    const beanFlavor = options.beanFlavor === undefined
      ? (typeof r.beanFlavor === 'string' ? r.beanFlavor : (r.beanSnapshot && typeof r.beanSnapshot.beanFlavor === 'string' ? r.beanSnapshot.beanFlavor : ''))
      : String(options.beanFlavor);
    const note = options.note === undefined ? String(c.taste || '') : String(options.note);
    const rawTokens = (beanFlavor.trim() || note.trim())
      .split(/[、,，\/｜|\n]+/)
      .map(s => s.trim())
      .filter(s => s.length > 0 && s.length <= 16)
      .slice(0, 6);

    if (rawTokens.length) {
      const pillH = story ? 48 : 38;
      const pillFont = story ? 22 : 18;
      ctx.font = `500 ${pillFont}px "Noto Sans TC", sans-serif`;
      let px = leftX;
      let py = y;
      for (const tok of rawTokens) {
        const tw = Math.ceil(ctx.measureText(tok).width);
        const pw = tw + (story ? 36 : 28);
        if (px + pw > leftX + contentW && px > leftX) {
          px = leftX;
          py += pillH + 10;
        }
        drawRoundedBox(ctx, px, py, pw, pillH, pillH / 2, pillBg, pillBorder, 1.5);
        ctx.fillStyle = '#5A3622';
        ctx.fillText(tok, px + (story ? 18 : 14), py + (story ? 11 : 8));
        px += pw + 10;
      }
      y = py + pillH + (story ? 32 : 20);
    }

    // Brew specs cream card (4 columns)
    const specH = story ? 126 : 96;
    drawRoundedBox(ctx, leftX, y, contentW, specH, 14, panelBg, frameBorder, 1.5);
    const brewWater = effectiveWater(c, x);
    const ratioStr = `1:${(brewWater / r.dose).toFixed(1)}`;
    const cols = [
      [L('粉量', 'DOSE'), `${r.dose}g`],
      [L('萃取水', 'WATER'), `${brewWater}g (${ratioStr})`],
      [L('水溫', 'TEMP'), `${r.temp}°C`],
      [L('計時', 'TIME'), clock(c.seconds)]
    ];
    const colW = contentW / 4;
    cols.forEach(([lbl, val], i) => {
      const cx = leftX + i * colW + colW / 2;
      if (i > 0) {
        ctx.strokeStyle = frameBorder;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(leftX + i * colW, y + 18);
        ctx.lineTo(leftX + i * colW, y + specH - 18);
        ctx.stroke();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = ink2;
      ctx.font = `600 ${story ? 20 : 16}px "JetBrains Mono", "Noto Sans TC", monospace`;
      ctx.fillText(lbl, cx, y + (story ? 22 : 16));
      ctx.fillStyle = ink;
      ctx.font = `700 ${story ? 30 : 23}px "JetBrains Mono", "Noto Sans TC", monospace`;
      ctx.fillText(val, cx, y + (story ? 58 : 44));
    });
    ctx.textAlign = 'left';
    y += specH + (story ? 28 : 18);

    // Optional 4-dimension tasting bars & overall rating
    const ratingNum = Number(c.rating);
    const hasRating = Number.isFinite(ratingNum) && ratingNum >= 1 && ratingNum <= 5;
    const axes = [
      [L('酸度', 'Acidity'), c.acidity],
      [L('甜感', 'Sweetness'), c.sweetness],
      [L('苦感', 'Bitterness'), c.bitterness],
      [L('厚實', 'Body'), c.body]
    ].filter(a => Number.isInteger(a[1]) && a[1] >= 1 && a[1] <= 5);

    if (hasRating || axes.length) {
      if (hasRating) {
        const stars = '★'.repeat(Math.round(ratingNum)) + '☆'.repeat(5 - Math.round(ratingNum));
        ctx.fillStyle = seal;
        ctx.font = `700 ${story ? 28 : 22}px "JetBrains Mono", "Noto Sans TC", monospace`;
        ctx.fillText(`${stars}  ${ratingNum} / 5`, leftX, y);
        y += story ? 44 : 32;
      }
      if (axes.length) {
        const barColW = (contentW - 36) / 2;
        const barTrackW = barColW - (story ? 130 : 108);
        const barRowH = story ? 42 : 30;
        axes.forEach(([lbl, val], idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const bx = leftX + col * (barColW + 36);
          const by = y + row * barRowH;
          ctx.fillStyle = ink2;
          ctx.font = `500 ${story ? 22 : 17}px "Noto Sans TC", sans-serif`;
          ctx.fillText(lbl, bx, by);
          const trackX = bx + (story ? 116 : 96);
          const trackY = by + (story ? 9 : 7);
          drawRoundedBox(ctx, trackX, trackY, barTrackW, story ? 14 : 11, 7, '#E6DEC9', null, 0);
          drawRoundedBox(ctx, trackX, trackY, Math.max(12, Math.round((barTrackW * val) / 5)), story ? 14 : 11, 7, seal, null, 0);
        });
        y += Math.ceil(axes.length / 2) * barRowH + (story ? 24 : 14);
      }
    }

    // Reserve bottom footer (with optional QR)
    const qrBoxSize = story ? 156 : 120;
    const hasQrLib = Boolean((typeof globalThis !== 'undefined' && globalThis.CoffeeQR) || (typeof window !== 'undefined' && window.CoffeeQR));
    const willDrawQr = Boolean(options.qrUrl && hasQrLib && typeof ctx.save === 'function');
    const footerH = willDrawQr ? (qrBoxSize + (story ? 28 : 16)) : (story ? 92 : 64);
    const footerTop = h - 42 - footerH - (story ? 28 : 18);

    // Handwritten-feel Tasting Note Block
    if (note.trim() && footerTop - y > (story ? 84 : 56)) {
      ctx.fillStyle = seal;
      ctx.font = `600 ${story ? 44 : 34}px Georgia, serif`;
      ctx.fillText('“', leftX, y - 6);
      const noteY = y + (story ? 36 : 26);
      const availH = Math.max(story ? 56 : 32, footerTop - noteY - (story ? 20 : 12));
      putSerif(note.trim(), leftX + 20, noteY, contentW - 28, availH, story ? 34 : 25, story ? 20 : 16, '#2B241E', 400);
    }

    // Footer divider + signature + optional QR
    ctx.strokeStyle = frameBorder;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(leftX, footerTop);
    ctx.lineTo(leftX + contentW, footerTop);
    ctx.stroke();

    const footY = footerTop + (story ? 22 : 14);
    const grindText = r.grind
      ? L('刻度 ', 'Dial ') + r.grind + (r.grindUnit ? ' ' + r.grindUnit : '')
      : '';
    const footMeta = [
      r.name,
      options.gear ? [r.dripper, r.grinder, grindText].filter(Boolean).join(' · ') : ''
    ].filter(Boolean).join('  ·  ');

    let qrDrawn = false;
    if (willDrawQr) {
      const qrX = leftX + contentW - qrBoxSize;
      const drew = drawQrBlock(ctx, options.qrUrl, qrX, footY, qrBoxSize, frameBorder);
      qrDrawn = drew;
      const leftW = drew ? (contentW - qrBoxSize - 24) : contentW;
      ctx.fillStyle = ink;
      ctx.font = `600 ${story ? 26 : 20}px "Noto Serif TC", Georgia, serif`;
      ctx.fillText(L('一隅・咖啡角', 'Coffee Corner'), leftX, footY + (story ? 18 : 8));
      if (footMeta) {
        putSerif(footMeta, leftX, footY + (story ? 56 : 38), leftW, 64, story ? 20 : 15, 13, ink2, 400);
      }
      if (drew) {
        ctx.fillStyle = seal;
        ctx.font = `600 ${story ? 18 : 14}px "JetBrains Mono", "Noto Sans TC", monospace`;
        ctx.fillText(L('掃碼匯入這杯配方 →', 'Scan to import recipe →'), leftX, footY + qrBoxSize - (story ? 24 : 18));
      }
    } else {
      ctx.fillStyle = ink;
      ctx.font = `600 ${story ? 26 : 20}px "Noto Serif TC", Georgia, serif`;
      ctx.fillText(L('一隅・咖啡角', 'Coffee Corner'), leftX, footY + 4);
      if (footMeta) {
        putSerif(footMeta, leftX, footY + (story ? 40 : 30), contentW, 44, story ? 20 : 15, 13, ink2, 400);
      }
    }

    return qrDrawn
      ? { fits, width: 1080, height: h, totals: x, style: 'note', qrDrawn: true }
      : { fits, width: 1080, height: h, totals: x, style: 'note' };
  }

  function draw(ctx, c, options = {}) {
    const r = c.recipe;
    const x = totals(r);
    if (!Number.isFinite(r.dose) || r.dose <= 0 || !Number.isFinite(r.temp) || !Number.isFinite(c.seconds) || c.seconds < 0) {
      throw Error('Invalid brew parameters');
    }
    if (options.style === 'receipt') return drawReceipt(ctx, c, x, options);
    if (options.style === 'note') return drawNote(ctx, c, x, options);

    const story = options.story === true;
    const h = story ? 1920 : 1080;
    const L = (a, b) => (options.lang === 'en' ? b : a);
    const pal = THEMES[options.theme] || THEMES.sumi;
    const clock = v => {
      const n = Math.floor(v);
      return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
    };

    let fits = true;
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, 1080, h);
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 36, 1008, h - 72);
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    function put(value, xx, y, w, height, max, min, color) {
      ctx.fillStyle = color || pal.ink;
      const m = measureBlock(ctx, value, w, height, max, min);
      if (!m.fits) {
        fits = false;
        return 0;
      }
      ctx.font = m.size + 'px "Noto Serif TC", Georgia, serif';
      m.rows.forEach((v, i) => ctx.fillText(v, xx, y + i * m.lineHeight));
      return m.usedHeight;
    }

    function rule(y) {
      ctx.strokeStyle = pal.rule;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(64, y);
      ctx.lineTo(1016, y);
      ctx.stroke();
    }

    // Top Header: Emblem + 44px Brand
    drawBrandEmblem(ctx, 96, story ? 86 : 68, story ? 56 : 50, pal);
    ctx.fillStyle = pal.ink;
    ctx.font = '44px "Noto Serif TC", Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(L('一隅・咖啡角', 'Coffee Corner'), 984, story ? 92 : 76);
    ctx.textAlign = 'left';

    // Title (Bean name) & optional Roaster
    const beanTitle = r.bean || L('未指定咖啡豆', 'Coffee not specified');
    const titleY = story ? 190 : 150;
    const titleMaxH = story ? 180 : 76;
    const titleUsed = put(beanTitle, 96, titleY, 888, titleMaxH, story ? 66 : 54, story ? 38 : 28, pal.ink);
    let cursorY = titleY + (titleUsed || (story ? 84 : 66)) + (story ? 18 : 10);

    const roasterStr = String(r.roaster || '').trim();
    if (roasterStr) {
      const rUsed = put(roasterStr, 96, cursorY, 888, story ? 86 : 42, story ? 38 : 26, story ? 24 : 18, pal.ink2);
      cursorY += (rUsed || (story ? 44 : 30)) + (story ? 22 : 12);
    }

    // Bean Metadata 2-Column Grid (aligned with 32px minimum padding, expanding dynamically if multi-line)
    const beanFlavor = options.beanFlavor === undefined
      ? (typeof r.beanFlavor === 'string'
        ? r.beanFlavor
        : r.beanSnapshot && typeof r.beanSnapshot.beanFlavor === 'string'
          ? r.beanSnapshot.beanFlavor
          : '')
      : String(options.beanFlavor);

    const fields = [
      ['產地', 'Origin', r.origin],
      ['處理法', 'Process', r.process],
      ['焙度', 'Roast', displayRoast(r.roast, options.lang === 'en')],
      ['風味描述', 'Flavor description', beanFlavor]
    ].filter(a => String(a[2] || '').trim());

    const minTop = story ? 550 : 300;
    const gridTop = Math.max(minTop, cursorY + 4);
    const pad = 32;
    const baseRowH = story ? 240 : 144;
    const valOffset = story ? 96 : 76;
    const labelH = story ? 44 : 32;

    if (fields.length) {
      const rowCount = Math.ceil(fields.length / 2);
      const rowHeights = [];
      for (let rowIdx = 0; rowIdx < rowCount; rowIdx++) {
        let neededH = baseRowH;
        for (let colIdx = 0; colIdx < 2; colIdx++) {
          const idx = rowIdx * 2 + colIdx;
          if (idx >= fields.length) continue;
          const f = fields[idx];
          const w = colIdx === 1 ? 424 : 400;
          const m = measureBlock(ctx, f[2], w, story ? 210 : 112, story ? 36 : 26, story ? 22 : 18);
          if (m.fits) {
            const candidate = valOffset + Math.ceil(m.usedHeight) + pad;
            if (candidate > neededH) neededH = candidate;
          }
        }
        rowHeights.push(neededH);
      }

      const totalGridH = rowHeights.reduce((a, b) => a + b, 0);
      const gridBottom = gridTop + totalGridH;
      rule(gridTop);

      let yy = gridTop;
      for (let rowIdx = 0; rowIdx < rowCount; rowIdx++) {
        const rowH = rowHeights[rowIdx];
        for (let colIdx = 0; colIdx < 2; colIdx++) {
          const idx = rowIdx * 2 + colIdx;
          if (idx >= fields.length) continue;
          const f = fields[idx];
          const xx = colIdx === 1 ? 560 : 96;
          const w = colIdx === 1 ? 424 : 400;
          put(L(f[0], f[1]), xx, yy + pad, w, labelH, story ? 30 : 22, story ? 24 : 18, pal.ink2);
          put(f[2], xx, yy + valOffset, w, rowH - valOffset - pad, story ? 36 : 26, story ? 22 : 18, pal.ink);
        }
        yy += rowH;
        if (rowIdx < rowCount - 1) rule(yy);
      }
      rule(gridBottom);
      if (fields.length > 1) {
        ctx.strokeStyle = pal.rule;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(528, gridTop);
        ctx.lineTo(528, gridBottom);
        ctx.stroke();
      }
      cursorY = gridBottom + (story ? 38 : 22);
    } else {
      rule(gridTop);
      cursorY = gridTop + (story ? 36 : 22);
    }

    // Reserve footer space if equipment or date is included
    const grindText = r.grind
      ? L('刻度 ', 'Setting ') + r.grind + (r.grindUnit ? ' ' + r.grindUnit : '')
      : (r.grindGuide || r.grindGuideEn
        ? L('推薦研磨 ', 'Recommended ') + L(r.grindGuide || r.grindGuideEn, r.grindGuideEn || r.grindGuide)
        : '');
    const extra = [];
    if (options.gear) {
      const gearStr = [r.dripper, r.grinder, grindText].filter(Boolean).join(' · ');
      if (gearStr) extra.push(gearStr);
    }
    if (options.date) {
      const d = new Date(c.date);
      if (Number.isFinite(d.getTime())) extra.push(d.toLocaleDateString(options.lang === 'en' ? 'en' : 'zh-TW'));
    }

    const bottomEdge = h - (story ? 64 : 48);
    const qrUrl = typeof options.qrUrl === 'string' ? options.qrUrl.trim() : '';
    const qrLib = qrUrl ? getQrLib() : null;
    const willDrawQr = Boolean(qrUrl && qrLib);
    const qrAreaW = 176;
    const qrAreaH = 196;
    const qrX = 984 - qrAreaW;
    const qrY = bottomEdge - qrAreaH;
    const leftColW = qrX - 24 - 96; // 688px beside the bottom-right QR box
    const widthAt = (yPos, estH) => (willDrawQr && yPos + estH > qrY - 12 ? leftColW : 888);

    const footerW = willDrawQr ? leftColW : 888;
    let footerReserve = 0;
    if (extra.length) {
      const extraText = extra.join(' · ');
      const fm = measureBlock(ctx, extraText, footerW, story ? 96 : 64, story ? 26 : 20, story ? 18 : 14);
      footerReserve = fm.fits ? Math.max(story ? 52 : 34, Math.ceil(fm.usedHeight) + 12) : (story ? 96 : 64);
    }
    const contentBottomLimit = bottomEdge - footerReserve;

    // Recipe name + Parameters Card
    if (r.name) {
      const nameH = story ? 60 : 38;
      const nameUsed = put(r.name, 96, cursorY, widthAt(cursorY, nameH), nameH, story ? 36 : 26, story ? 24 : 18, pal.accent);
      cursorY += (nameUsed || (story ? 44 : 30)) + (story ? 18 : 10);
    }

    const brewWater = effectiveWater(c, x);
    const parameters =
      r.dose + ' g ' + L('粉', 'coffee') + ' · ' + brewWater + ' g ' + L('萃取水', 'brew water') + ' · ' + r.temp + '°C\n' +
      L('粉水比 1:', 'Brew ratio 1:') + (brewWater / r.dose).toFixed(1) + ' · ' + L('實際計時 ', 'Actual time ') + clock(c.seconds);

    const paramH = story ? 136 : 82;
    const paramUsed = put(parameters, 96, cursorY, widthAt(cursorY, paramH), paramH, story ? 40 : 28, story ? 26 : 20, pal.ink);
    cursorY += (paramUsed || (story ? 96 : 66)) + (story ? 18 : 10);

    const additions = [
      [x.postCold, '後加冷水', 'Cold bypass'],
      [x.postRoom, '後加常溫水', 'Room-temperature bypass'],
      [x.postHot, '後加熱水', 'Hot bypass'],
      [x.postIce, '後加冰', 'Ice added']
    ]
      .filter(a => a[0] > 0)
      .map(a => L(a[1], a[2]) + ' ' + a[0] + ' g');

    if (additions.length) {
      const addH = story ? 84 : 42;
      const addUsed = put(additions.join(' · '), 96, cursorY, widthAt(cursorY, addH), addH, story ? 32 : 24, story ? 22 : 16, pal.accent);
      cursorY += (addUsed || (story ? 40 : 28)) + (story ? 20 : 12);
    }

    // Flexible Tasting Notes section consuming available height down to footer
    const note = options.note === undefined ? String(c.taste || '') : String(options.note);
    if (note.trim()) {
      const ruleY = cursorY + 4;
      if (willDrawQr && ruleY >= qrY - 12) {
        ctx.strokeStyle = pal.rule;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(64, ruleY);
        ctx.lineTo(qrX - 24, ruleY);
        ctx.stroke();
      } else {
        rule(ruleY);
      }
      const labelY = ruleY + (story ? 24 : 16);
      const nLabelH = story ? 42 : 34;
      const nLabelUsed = put(L('本杯風味筆記', 'This cup’s tasting notes'), 96, labelY, widthAt(labelY, nLabelH), nLabelH, story ? 28 : 22, story ? 22 : 18, pal.ink2);
      const noteBodyY = labelY + (nLabelUsed || (story ? 36 : 28)) + (story ? 14 : 8);
      const availNoteH = Math.max(story ? 44 : 28, contentBottomLimit - noteBodyY - (story ? 18 : 10));
      const noteW = willDrawQr ? leftColW : 888;
      put(note.trim(), 96, noteBodyY, noteW, availNoteH, story ? 34 : 26, story ? 20 : 15, pal.ink);
    }

    // Footer (Equipment & Date)
    if (extra.length) {
      const extraText = extra.join(' · ');
      const footerY = bottomEdge - footerReserve + 8;
      put(extraText, 96, footerY, footerW, footerReserve, story ? 26 : 20, story ? 18 : 14, pal.ink2);
    }

    // Optional bottom-right QR card inside reserved 176x196 zone
    let qrDrawn = false;
    if (willDrawQr) {
      try {
        const prevFill = ctx.fillStyle;
        const prevFont = ctx.font;
        const prevAlign = ctx.textAlign;
        const prevBaseline = ctx.textBaseline;
        if (typeof ctx.save === 'function') ctx.save();
        drawRoundedBox(ctx, qrX, qrY, qrAreaW, qrAreaH, 10, '#FFFFFF', pal.border, 1.5);
        const qrSize = 156;
        const qrPad = Math.floor((qrAreaW - qrSize) / 2);
        qrLib.drawOnContext(ctx, qrUrl, qrX + qrPad, qrY + qrPad, qrSize, {
          bg: '#FFFFFF',
          fg: '#1C1915',
          quietZone: 2,
          ecc: qrUrl.length < 220 ? 'M' : 'L'
        });
        ctx.fillStyle = '#1C1915';
        ctx.font = '600 15px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(L('掃碼匯入配方', 'Scan to import'), qrX + qrAreaW / 2, qrY + qrPad + qrSize + 6);
        if (typeof ctx.restore === 'function') ctx.restore();
        ctx.fillStyle = prevFill;
        ctx.font = prevFont;
        ctx.textAlign = prevAlign;
        ctx.textBaseline = prevBaseline;
        qrDrawn = true;
      } catch (e) {}
    }

    return qrDrawn
      ? { fits, width: 1080, height: h, totals: x, qrDrawn: true }
      : { fits, width: 1080, height: h, totals: x };
  }

  return Object.freeze({
    draw,
    renderCard: draw,
    totals,
    block,
    flavorSections: true,
    dualTheme: true,
    themes: Object.keys(THEMES),
    STYLES
  });
});
