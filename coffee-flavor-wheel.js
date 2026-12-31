// coffee-flavor-wheel.js
// 輕量純 SVG 兩層互動 SCA / CVA 風味輪（點選細項直接同步寫入 #taste，向下相容既有純文字紀錄）
(function () {
  'use strict';

  const WHEEL_CATEGORIES = [
    {
      id: 'floral',
      zh: '花香',
      en: 'Floral',
      color: '#D97B9B',
      notes: [
        { zh: '茉莉花', en: 'Jasmine' },
        { zh: '白花', en: 'White floral' },
        { zh: '橙花', en: 'Orange blossom' },
        { zh: '洋甘菊', en: 'Chamomile' },
        { zh: '玫瑰', en: 'Rose' },
        { zh: '薰衣草', en: 'Lavender' },
        { zh: '桂花', en: 'Osmanthus' }
      ]
    },
    {
      id: 'fruity',
      zh: '果香',
      en: 'Fruity',
      color: '#E06D4F',
      notes: [
        { zh: '佛手柑', en: 'Bergamot' },
        { zh: '柑橘', en: 'Citrus' },
        { zh: '水蜜桃', en: 'Peach' },
        { zh: '藍莓', en: 'Blueberry' },
        { zh: '草莓', en: 'Strawberry' },
        { zh: '蘋果', en: 'Apple' },
        { zh: '葡萄', en: 'Grape' },
        { zh: '百香果', en: 'Passionfruit' },
        { zh: '芒果', en: 'Mango' }
      ]
    },
    {
      id: 'sweet',
      zh: '甜感',
      en: 'Sweet',
      color: '#D89B3C',
      notes: [
        { zh: '焦糖', en: 'Caramel' },
        { zh: '蜂蜜', en: 'Honey' },
        { zh: '黑糖', en: 'Brown sugar' },
        { zh: '楓糖', en: 'Maple' },
        { zh: '香草', en: 'Vanilla' },
        { zh: '太妃糖', en: 'Toffee' },
        { zh: '甘蔗甜', en: 'Cane sugar' }
      ]
    },
    {
      id: 'nutty',
      zh: '堅果可可',
      en: 'Nutty & Cocoa',
      color: '#9D6B48',
      notes: [
        { zh: '可可', en: 'Cocoa' },
        { zh: '黑巧克力', en: 'Dark chocolate' },
        { zh: '牛奶巧克力', en: 'Milk chocolate' },
        { zh: '烤杏仁', en: 'Roasted almond' },
        { zh: '榛果', en: 'Hazelnut' },
        { zh: '核桃', en: 'Walnut' },
        { zh: '花生', en: 'Peanut' }
      ]
    },
    {
      id: 'tea',
      zh: '茶感',
      en: 'Tea-like',
      color: '#73956F',
      notes: [
        { zh: '紅茶尾韻', en: 'Black tea' },
        { zh: '烏龍茶', en: 'Oolong tea' },
        { zh: '伯爵茶', en: 'Earl Grey' },
        { zh: '綠茶', en: 'Green tea' },
        { zh: '高山茶', en: 'High mountain tea' },
        { zh: '草本', en: 'Herbal' }
      ]
    },
    {
      id: 'spice',
      zh: '香料酒香',
      en: 'Spice & Ferment',
      color: '#B55858',
      notes: [
        { zh: '肉桂', en: 'Cinnamon' },
        { zh: '丁香', en: 'Clove' },
        { zh: '紅酒感', en: 'Winey' },
        { zh: '蘭姆酒', en: 'Rum' },
        { zh: '威士忌', en: 'Whiskey' },
        { zh: '雪莉桶', en: 'Sherry cask' }
      ]
    },
    {
      id: 'roast',
      zh: '烘焙木質',
      en: 'Roast & Wood',
      color: '#7E6557',
      notes: [
        { zh: '烤吐司', en: 'Toast' },
        { zh: '麥芽', en: 'Malt' },
        { zh: '雪松', en: 'Cedar' },
        { zh: '煙燻', en: 'Smoky' },
        { zh: '焦苦', en: 'Burnt' },
        { zh: '玄米', en: 'Genmai' }
      ]
    },
    {
      id: 'mouthfeel',
      zh: '口感結構',
      en: 'Mouthfeel',
      color: '#5C8299',
      notes: [
        { zh: '乾淨', en: 'Clean' },
        { zh: '絲滑', en: 'Silky' },
        { zh: '果汁感', en: 'Juicy' },
        { zh: '奶油感', en: 'Creamy' },
        { zh: '飽滿', en: 'Full body' },
        { zh: '澀口', en: 'Astringent' },
        { zh: '餘韻悠長', en: 'Long finish' }
      ]
    }
  ];

  function polarToCartesian(cx, cy, r, angleDeg) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function donutArcPath(cx, cy, rInner, rOuter, startAngle, endAngle) {
    const p1 = polarToCartesian(cx, cy, rOuter, startAngle);
    const p2 = polarToCartesian(cx, cy, rOuter, endAngle);
    const p3 = polarToCartesian(cx, cy, rInner, endAngle);
    const p4 = polarToCartesian(cx, cy, rInner, startAngle);
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;
    return [
      `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
      `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
      `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
      `A ${rInner} ${rInner} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
      'Z'
    ].join(' ');
  }

  const STAGE_PREFIX_RE = /^(\[(?:熱|溫|涼|Hot|Warm|Cool)\]\s*)/i;

  function parseTasteLines(rawText) {
    return String(rawText || '').split(/\r?\n/).map(line => {
      const m = line.match(STAGE_PREFIX_RE);
      const prefix = m ? m[1] : '';
      const rest = prefix ? line.slice(prefix.length) : line;
      const tokens = rest.split(/[、,，]+/).map(s => s.trim()).filter(Boolean);
      return { prefix, tokens };
    });
  }

  function getTasteTokenSet(rawText) {
    const set = new Set();
    for (const row of parseTasteLines(rawText)) {
      for (const t of row.tokens) set.add(t);
    }
    return set;
  }

  function toggleTasteToken(el, token, isEn) {
    if (!el || !token) return;
    const sep = isEn ? ', ' : '、';
    const raw = String(el.value || '');
    if (!raw.trim()) {
      el.value = token;
      if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') {
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return;
    }
    const rows = parseTasteLines(raw);
    let removed = false;
    for (const row of rows) {
      row.tokens = row.tokens.filter(t => {
        if (t === token) {
          removed = true;
          return false;
        }
        return true;
      });
    }
    if (!removed) {
      rows[rows.length - 1].tokens.push(token);
    }
    const rebuilt = rows
      .filter(row => row.prefix || row.tokens.length > 0)
      .map(row => {
        if (!row.prefix) return row.tokens.join(sep);
        if (!row.tokens.length) return row.prefix;
        const pfx = /\s$/.test(row.prefix) ? row.prefix : row.prefix + ' ';
        return pfx + row.tokens.join(sep);
      });
    el.value = rebuilt.join('\n');
    if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') {
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  function mountWheel(container, opts = {}) {
    if (!container || typeof document === 'undefined') return { refresh() {} };
    const getTextarea = () => opts.textarea || document.getElementById('taste');
    const onChange = typeof opts.onChange === 'function' ? opts.onChange : null;
    const isEn = () => document.documentElement.lang === 'en';
    const L = (zh, en) => (isEn() ? en : zh);

    let activeCatId = WHEEL_CATEGORIES[1].id; // default Fruity
    const wrap = document.createElement('div');
    wrap.className = 'cv-flavor-wheel-wrap';
    wrap.style.cssText = 'display:flex;flex-direction:column;gap:10px;padding:12px;border:1px solid var(--rule,rgba(255,255,255,.12));border-radius:10px;background:var(--surface-2,rgba(255,255,255,.03));margin:6px 0 10px;';

    const svgHolder = document.createElement('div');
    svgHolder.style.cssText = 'display:flex;justify-content:center;align-items:center;';
    const subRow = document.createElement('div');
    subRow.className = 'cv-chips-list';
    const hint = document.createElement('div');
    hint.className = 'hint';
    hint.style.cssText = 'font-size:12px;text-align:center;margin:0;';
    wrap.append(svgHolder, subRow, hint);
    container.append(wrap);

    function render() {
      const ta = getTextarea();
      const curText = ta ? String(ta.value || '') : '';
      const activeTokens = getTasteTokenSet(curText);
      const activeCat = WHEEL_CATEGORIES.find(c => c.id === activeCatId) || WHEEL_CATEGORIES[0];
      const cx = 150, cy = 150;
      const svgNS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('viewBox', '0 0 300 300');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', L('SCA 互動咖啡風味輪', 'Interactive SCA Coffee Flavor Wheel'));
      svg.style.cssText = 'width:min(280px,100%);height:auto;display:block;user-select:none;';

      const stepDeg = 360 / WHEEL_CATEGORIES.length;
      WHEEL_CATEGORIES.forEach((cat, idx) => {
        const start = idx * stepDeg;
        const end = start + stepDeg - 1.2;
        const isActive = cat.id === activeCat.id;
        const selectedCount = cat.notes.filter(n => activeTokens.has(L(n.zh, n.en))).length;

        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', donutArcPath(cx, cy, 40, isActive ? 97 : 91, start, end));
        path.setAttribute('fill', cat.color);
        path.setAttribute('fill-opacity', isActive ? '0.98' : selectedCount > 0 ? '0.90' : '0.84');
        path.setAttribute('stroke', 'var(--bg, #111)');
        path.setAttribute('stroke-width', '1.5');
        path.style.cursor = 'pointer';
        path.onclick = () => { activeCatId = cat.id; render(); };
        svg.appendChild(path);

        const mid = start + (end - start) / 2;
        const labelPos = polarToCartesian(cx, cy, 67, mid);
        const innerBase = L(cat.zh, cat.en.split(' ')[0]);
        const innerText = innerBase + (selectedCount > 0 ? `·${selectedCount}` : '');
        const innerFontSize = isEn()
          ? (innerText.length >= 7 ? '8.5' : '9.5')
          : (innerText.length >= 5 ? '8.6' : innerBase.length >= 4 ? '9.5' : '10.5');
        const txt = document.createElementNS(svgNS, 'text');
        txt.setAttribute('x', labelPos.x.toFixed(1));
        txt.setAttribute('y', labelPos.y.toFixed(1));
        txt.setAttribute('text-anchor', 'middle');
        txt.setAttribute('dominant-baseline', 'central');
        txt.setAttribute('fill', '#ffffff');
        txt.setAttribute('stroke', 'rgba(0,0,0,0.45)');
        txt.setAttribute('stroke-width', '1.8');
        txt.setAttribute('paint-order', 'stroke');
        txt.setAttribute('font-size', innerFontSize);
        txt.setAttribute('font-weight', isActive ? '700' : '600');
        txt.style.pointerEvents = 'none';
        txt.textContent = innerText;
        svg.appendChild(txt);
      });

      // Outer petals for active category
      const notes = activeCat.notes;
      const outerStep = 360 / notes.length;
      notes.forEach((n, idx) => {
        const start = idx * outerStep;
        const end = start + outerStep - 1.6;
        const lbl = L(n.zh, n.en);
        const picked = activeTokens.has(lbl);

        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', donutArcPath(cx, cy, 102, picked ? 146 : 142, start, end));
        path.setAttribute('fill', activeCat.color);
        path.setAttribute('fill-opacity', picked ? '0.98' : '0.26');
        path.setAttribute('stroke', picked ? 'var(--ink, #f3efe8)' : activeCat.color);
        path.setAttribute('stroke-width', picked ? '1.8' : '0.9');
        path.style.cursor = 'pointer';
        path.onclick = () => {
          toggleTasteToken(ta, lbl, isEn());
          if (onChange) onChange();
          render();
        };
        svg.appendChild(path);

        const mid = start + (end - start) / 2;
        const pos = polarToCartesian(cx, cy, 123, mid);
        const outerFontSize = isEn()
          ? '8.2'
          : (lbl.length >= 5 ? '7.6' : lbl.length >= 4 ? '8.4' : lbl.length === 3 ? '9.2' : '10');
        const txt = document.createElementNS(svgNS, 'text');
        txt.setAttribute('x', pos.x.toFixed(1));
        txt.setAttribute('y', pos.y.toFixed(1));
        txt.setAttribute('text-anchor', 'middle');
        txt.setAttribute('dominant-baseline', 'central');
        txt.setAttribute('fill', picked ? '#ffffff' : 'var(--ink, #f4f1ea)');
        if (picked) {
          txt.setAttribute('stroke', 'rgba(0,0,0,0.42)');
          txt.setAttribute('stroke-width', '1.6');
          txt.setAttribute('paint-order', 'stroke');
        }
        txt.setAttribute('font-size', outerFontSize);
        txt.setAttribute('font-weight', picked ? '700' : '500');
        txt.style.pointerEvents = 'none';
        txt.textContent = lbl.length > 7 && isEn() ? lbl.slice(0, 6) + '…' : lbl;
        svg.appendChild(txt);
      });

      // Center cap
      const center = document.createElementNS(svgNS, 'circle');
      center.setAttribute('cx', String(cx));
      center.setAttribute('cy', String(cy));
      center.setAttribute('r', '36');
      center.setAttribute('fill', 'var(--surface, #1a1816)');
      center.setAttribute('stroke', activeCat.color);
      center.setAttribute('stroke-width', '2');
      svg.appendChild(center);

      const cText = document.createElementNS(svgNS, 'text');
      cText.setAttribute('x', String(cx));
      cText.setAttribute('y', String(cy - 4));
      cText.setAttribute('text-anchor', 'middle');
      cText.setAttribute('fill', 'var(--ink, #f4f1ea)');
      cText.setAttribute('font-size', '11');
      cText.setAttribute('font-weight', '600');
      cText.textContent = L(activeCat.zh, activeCat.en.split(' ')[0]);
      svg.appendChild(cText);

      const cSub = document.createElementNS(svgNS, 'text');
      cSub.setAttribute('x', String(cx));
      cSub.setAttribute('y', String(cy + 12));
      cSub.setAttribute('text-anchor', 'middle');
      cSub.setAttribute('fill', 'var(--ink-2, #b8b0a4)');
      cSub.setAttribute('font-size', '9');
      cSub.textContent = L('點外圈勾選', 'Tap outer ring');
      svg.appendChild(cSub);

      svgHolder.replaceChildren(svg);

      // Accessible chip mirror for active category (easier on narrow screens & keyboard)
      subRow.replaceChildren();
      activeCat.notes.forEach(n => {
        const lbl = L(n.zh, n.en);
        const picked = activeTokens.has(lbl);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cv-chip' + (picked ? ' is-active' : '');
        b.textContent = lbl;
        b.setAttribute('aria-pressed', String(picked));
        b.onclick = () => {
          toggleTasteToken(ta, lbl, isEn());
          if (onChange) onChange();
          render();
        };
        subRow.append(b);
      });

      hint.textContent = L(
        `內圈切大類（目前：${activeCat.zh}），點外圈或按鈕同步寫入風味筆記`,
        `Tap inner ring for category (${activeCat.en}), outer petals to toggle notes`
      );
    }

    render();
    return { refresh: render, element: wrap };
  }

  const api = {
    WHEEL_CATEGORIES,
    donutArcPath,
    toggleTasteToken,
    getTasteTokenSet,
    mountWheel
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined') {
    window.CoffeeFlavorWheel = api;
  }
})();
