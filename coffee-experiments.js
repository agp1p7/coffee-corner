// coffee-experiments.js
// Filter/Water Profiles, Structured Variable-Diff Comparison & Guided A/B Experiments
// with Blind Tasting Mode for 一隅・咖啡角 (Coffee Corner)
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined') {
    window.CoffeeExperiments = api;
  } else if (root && typeof root === 'object') {
    root.CoffeeExperiments = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const AB_STORAGE_KEY = 'yiyu-coffee-ab-exp-v1';

  // ---- Filter Paper & Brew Water Presets ----

  const FILTER_PRESETS = Object.freeze([
    {
      id: 'cafec-abaca',
      nameZh: 'Cafec Abaca 麻纖維濾紙',
      nameEn: 'Cafec Abaca Paper Filter',
      flow: 'fast',
      noteZh: '快流速 · 通透乾淨、不易阻塞，適合淺焙花果調',
      noteEn: 'Fast flow · Clean cup with low clogging; great for light roasts'
    },
    {
      id: 'cafec-t90',
      nameZh: 'Cafec T-90 濾紙',
      nameEn: 'Cafec T-90 Medium-Dark Filter',
      flow: 'fast',
      noteZh: '中快流速 · 皺紋較深、甜感集中且尾韻俐落',
      noteEn: 'Medium-fast flow · Deep crepe for concentrated sweetness and clean finish'
    },
    {
      id: 'sibarist-fast',
      nameZh: 'Sibarist FAST 濾紙',
      nameEn: 'Sibarist FAST Specialty Filter',
      flow: 'fast',
      noteZh: '極快流速 · 可搭配較細研磨拉高萃取率不苦澀',
      noteEn: 'Ultra-fast flow · Pairs with finer grinds for high extraction without bitterness'
    },
    {
      id: 'hario-v60-unbleached',
      nameZh: 'HARIO V60 原廠無漂白濾紙',
      nameEn: 'HARIO V60 Natural (Unbleached)',
      flow: 'medium',
      noteZh: '中速 · 經典平衡，建議充分沖濕去紙味',
      noteEn: 'Medium flow · Classic balance; rinse thoroughly before brewing'
    },
    {
      id: 'hario-v60-white',
      nameZh: 'HARIO V60 原廠漂白濾紙',
      nameEn: 'HARIO V60 White (Bleached)',
      flow: 'medium',
      noteZh: '中速 · 乾淨無紙味、表現穩定',
      noteEn: 'Medium flow · Clean, paper-free taste and consistent drawdown'
    },
    {
      id: 'kalita-wave',
      nameZh: 'Kalita Wave 蛋糕濾紙',
      nameEn: 'Kalita Wave Flat-Bottom Filter',
      flow: 'slow',
      noteZh: '中慢流速 · 平底波浪均勻萃取，甜感圓潤厚實',
      noteEn: 'Medium-slow flow · Even flat-bed extraction with rounded sweetness'
    },
    {
      id: 'aeropress-paper',
      nameZh: 'AeroPress 原廠紙濾',
      nameEn: 'AeroPress Standard Paper Filter',
      flow: 'medium',
      noteZh: '中速 · 過濾細粉油脂，口感乾淨俐落',
      noteEn: 'Medium flow · Traps oils and fines for a crisp, clean cup'
    },
    {
      id: 'metal-mesh',
      nameZh: '金屬濾網',
      nameEn: 'Metal Mesh Filter',
      flow: 'fast',
      noteZh: '快流速・油脂多 · 保留咖啡油脂與醇厚口感',
      noteEn: 'Fast flow · Rich oils & full body with slight fine sediment'
    }
  ]);

  const WATER_PRESETS = Object.freeze([
    {
      id: 'tw-soft',
      nameZh: '台灣超商軟水',
      nameEn: 'Taiwan Soft Bottled Water',
      tds: 50,
      gh: 35,
      kh: 20,
      noteZh: '約 50 ppm · 軟水低緩衝，花香與果酸清亮突顯',
      noteEn: '~50 ppm · Soft low-buffer water that highlights florals and bright acidity'
    },
    {
      id: 'filtered',
      nameZh: '過濾淨水',
      nameEn: 'Carbon Filtered Water',
      tds: 80,
      gh: 55,
      kh: 30,
      noteZh: '約 80 ppm · 日常平衡首選，酸甜協調乾淨',
      noteEn: '~80 ppm · Balanced everyday water with clean sweetness'
    },
    {
      id: 'ro-water',
      nameZh: 'RO 逆滲透水',
      nameEn: 'RO Reverse Osmosis Water',
      tds: 12,
      gh: 8,
      kh: 5,
      noteZh: '<15 ppm · 極低礦物質，酸感銳利偏薄，適合再調礦物',
      noteEn: '<15 ppm · Ultra-low minerals; sharp acidity, ideal base for remineralizing'
    },
    {
      id: 'tww-light',
      nameZh: 'Third Wave Water 淺焙配方',
      nameEn: 'Third Wave Water (Light Roast)',
      tds: 110,
      gh: 85,
      kh: 25,
      noteZh: 'GH 85 / KH 25 · 精品淺焙礦物配方，甜感與層次立體',
      noteEn: 'GH 85 / KH 25 · Specialty light-roast mineral profile for structured sweetness'
    },
    {
      id: 'custom-mineral',
      nameZh: '自調礦物水',
      nameEn: 'Custom Remineralized Water',
      tds: 70,
      gh: 50,
      kh: 20,
      noteZh: '約 70 ppm · 自訂鎂鈣與鹼度比例，穩定重現風味',
      noteEn: '~70 ppm · Tailored Mg/Ca & alkalinity for repeatable extractions'
    },
    {
      id: 'boiled-tap',
      nameZh: '自來水煮沸',
      nameEn: 'Boiled Tap Water',
      tds: 160,
      gh: 115,
      kh: 65,
      noteZh: '偏硬 · 高鹼度柔化酸感、口感厚實但香氣略收斂',
      noteEn: 'Harder profile · High buffer softens acidity for fuller body'
    }
  ]);

  const EXPERIMENT_VARIABLES = Object.freeze([
    { id: 'temp', labelZh: '水溫 ±2–4°C', labelEn: 'Water Temp ±2–4°C' },
    { id: 'grind', labelZh: '研磨 ±1–2 格', labelEn: 'Grind ±1–2 clicks' },
    { id: 'ratio', labelZh: '粉水比', labelEn: 'Brew Ratio' },
    { id: 'filter', labelZh: '濾紙／濾杯', labelEn: 'Filter / Dripper' },
    { id: 'bean', labelZh: '不同豆子', labelEn: 'Different Coffee' }
  ]);

  // ---- Helpers ----

  function deepCopy(x) {
    return x ? JSON.parse(JSON.stringify(x)) : x;
  }

  function round1(n) {
    return Math.round((Number(n) || 0) * 10) / 10;
  }

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function plannedWater(recipe) {
    const steps = Array.isArray(recipe && recipe.steps) ? recipe.steps : [];
    const pourTypes = new Set(['悶蒸注水', '注水', '繞圈注水', '中心注水']);
    return round1(steps.reduce((sum, s) => {
      if (!s || !pourTypes.has(s.type)) return sum;
      return sum + Math.max(0, Number(s.water) || 0);
    }, 0));
  }

  function cupWaterInfo(cup) {
    const planned = plannedWater(cup && cup.recipe);
    const hasActual = cup && cup.actualWater !== null && cup.actualWater !== undefined &&
      Number.isFinite(Number(cup.actualWater)) && Number(cup.actualWater) > 0;
    const actual = hasActual ? round1(Number(cup.actualWater)) : null;
    const effective = actual !== null ? actual : planned;
    return { effective, actual, planned };
  }

  function fmtSec(sec) {
    if (!Number.isFinite(Number(sec)) || Number(sec) < 0) return '—';
    const total = Math.round(Number(sec));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function fmtSigned(diff, suffix) {
    if (!Number.isFinite(diff) || Math.abs(diff) < 1e-9) return '';
    const rounded = Math.abs(diff) >= 10 || Number.isInteger(diff)
      ? Math.round(diff * 10) / 10
      : Math.round(diff * 10) / 10;
    const sign = rounded > 0 ? '+' : '';
    return `${sign}${rounded}${suffix || ''}`;
  }

  function normStr(v) {
    return String(v === null || v === undefined ? '' : v).trim();
  }

  function escHtml(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatGrinderGrind(r) {
    if (!r) return '';
    const g = normStr(r.grinder);
    const gr = normStr(r.grind);
    const unit = normStr(r.grindUnit);
    const grindPart = gr ? (unit ? `${gr} ${unit}` : gr) : '';
    return [g, grindPart].filter(Boolean).join(' · ');
  }

  // ---- Structured Variable-Diff Engine ----

  function computeCupDiff(cupA, cupB, lang) {
    const en = lang === 'en';
    const T = (zh, e) => (en ? e : zh);
    const rA = (cupA && cupA.recipe) || {};
    const rB = (cupB && cupB.recipe) || {};

    const wA = cupWaterInfo(cupA);
    const wB = cupWaterInfo(cupB);
    const doseA = Number.isFinite(Number(rA.dose)) && Number(rA.dose) > 0 ? round1(Number(rA.dose)) : null;
    const doseB = Number.isFinite(Number(rB.dose)) && Number(rB.dose) > 0 ? round1(Number(rB.dose)) : null;
    const ratioA = doseA && wA.effective > 0 ? round1(wA.effective / doseA) : null;
    const ratioB = doseB && wB.effective > 0 ? round1(wB.effective / doseB) : null;
    const tempA = Number.isFinite(Number(rA.temp)) ? round1(Number(rA.temp)) : null;
    const tempB = Number.isFinite(Number(rB.temp)) ? round1(Number(rB.temp)) : null;
    const secA = cupA && Number.isFinite(Number(cupA.seconds)) ? Math.round(Number(cupA.seconds)) : null;
    const secB = cupB && Number.isFinite(Number(cupB.seconds)) ? Math.round(Number(cupB.seconds)) : null;
    const ratA = cupA && cupA.rating !== null && cupA.rating !== undefined && Number.isFinite(Number(cupA.rating)) ? Number(cupA.rating) : null;
    const ratB = cupB && cupB.rating !== null && cupB.rating !== undefined && Number.isFinite(Number(cupB.rating)) ? Number(cupB.rating) : null;

    const rows = [];

    function pushText(key, label, rawA, rawB) {
      const a = normStr(rawA);
      const b = normStr(rawB);
      const changed = a !== b;
      rows.push({
        key,
        label,
        valA: a || '—',
        valB: b || '—',
        delta: changed ? T('不同', 'Changed') : '',
        changed
      });
    }

    function pushNum(key, label, nA, nB, fmt, unit) {
      const hasA = nA !== null && Number.isFinite(nA);
      const hasB = nB !== null && Number.isFinite(nB);
      const changed = hasA !== hasB || (hasA && hasB && Math.abs(nB - nA) > 1e-6);
      let delta = '';
      if (changed) {
        if (hasA && hasB) delta = fmtSigned(round2(nB - nA), unit);
        else delta = T('不同', 'Changed');
      }
      rows.push({
        key,
        label,
        valA: hasA ? fmt(nA) : '—',
        valB: hasB ? fmt(nB) : '—',
        delta,
        changed
      });
    }

    pushText('bean', T('咖啡豆', 'Bean'), rA.bean, rB.bean);
    pushText('recipe', T('配方', 'Recipe'), rA.name, rB.name);
    pushText('dripper', T('濾杯／器具', 'Dripper'), rA.dripper || rA.method, rB.dripper || rB.method);
    pushText('filter', T('濾紙／濾網', 'Filter'), rA.filter, rB.filter);
    pushText('waterSource', T('水源／水配方', 'Water source'), rA.waterSource, rB.waterSource);
    pushNum('dose', T('粉量', 'Dose'), doseA, doseB, v => `${v}g`, 'g');

    // Actual / Planned Water
    const fmtWater = info => {
      if (info.effective <= 0) return '—';
      if (info.actual !== null && info.planned > 0 && Math.abs(info.actual - info.planned) >= 0.5) {
        return `${info.actual}g (${T('計畫', 'plan')} ${info.planned}g)`;
      }
      return `${info.effective}g`;
    };
    const waterChanged = Math.abs((wB.effective || 0) - (wA.effective || 0)) > 1e-6;
    rows.push({
      key: 'water',
      label: T('實際／計畫水量', 'Water (Actual / Plan)'),
      valA: fmtWater(wA),
      valB: fmtWater(wB),
      delta: waterChanged && wA.effective > 0 && wB.effective > 0 ? fmtSigned(round1(wB.effective - wA.effective), 'g') : (waterChanged ? T('不同', 'Changed') : ''),
      changed: waterChanged
    });

    pushNum('ratio', T('粉水比', 'Ratio'), ratioA, ratioB, v => `1:${v.toFixed(1)}`, '');
    pushNum('temp', T('水溫', 'Temp'), tempA, tempB, v => `${v}°C`, '°C');
    pushText('grinder', T('磨豆機與刻度', 'Grinder & Grind'), formatGrinderGrind(rA), formatGrinderGrind(rB));
    pushNum('seconds', T('沖煮時間', 'Duration'), secA, secB, v => fmtSec(v), 's');
    pushNum('rating', T('評分', 'Rating'), ratA, ratB, v => `${v}★`, '★');
    pushText('strength', T('濃淡', 'Strength'), cupA && cupA.strength, cupB && cupB.strength);

    const axes = [
      ['acidity', T('酸感', 'Acidity')],
      ['sweetness', T('甜感', 'Sweetness')],
      ['bitterness', T('苦感', 'Bitterness')],
      ['body', T('厚實度', 'Body')]
    ];
    for (const [k, label] of axes) {
      const vA = cupA && cupA[k] !== null && cupA[k] !== undefined && Number.isFinite(Number(cupA[k])) ? Number(cupA[k]) : null;
      const vB = cupB && cupB[k] !== null && cupB[k] !== undefined && Number.isFinite(Number(cupB[k])) ? Number(cupB[k]) : null;
      pushNum(k, label, vA, vB, v => `${v}/5`, '');
    }

    const changedRows = rows.filter(r => r.changed);
    const changedCount = changedRows.length;
    const summary = changedCount === 0
      ? T('兩杯參數與品飲評價完全一致', 'No differences between Cup A and Cup B')
      : T(
          `共 ${changedCount} 項差異：${changedRows.map(r => r.label).join('、')}`,
          `${changedCount} differences: ${changedRows.map(r => r.label).join(', ')}`
        );

    return { rows, changedRows, changedCount, summary };
  }

  // ---- Dual-Cup 4-Axis SVG Radar Builder ----

  function buildDualRadarSvg(cupA, cupB, lang, size) {
    const en = lang === 'en';
    const dim = Number.isFinite(Number(size)) && Number(size) >= 120 ? Number(size) : 188;
    const cx = 90;
    const cy = 90;
    const maxR = 58;
    const axes = [
      { key: 'acidity', label: en ? 'Acidity' : '酸感', angle: -Math.PI / 2 },
      { key: 'sweetness', label: en ? 'Sweet' : '甜感', angle: 0 },
      { key: 'body', label: en ? 'Body' : '厚實', angle: Math.PI / 2 },
      { key: 'bitterness', label: en ? 'Bitter' : '苦感', angle: Math.PI }
    ];

    const getVal = (cup, key) => {
      const raw = cup && cup[key];
      if (raw === null || raw === undefined || raw === '') return 0;
      const n = Number(raw);
      return Number.isFinite(n) && n >= 1 && n <= 5 ? n : 0;
    };

    const pt = (angle, val) => {
      const r = (val / 5) * maxR;
      return [
        Number((cx + r * Math.cos(angle)).toFixed(1)),
        Number((cy + r * Math.sin(angle)).toFixed(1))
      ];
    };

    const rings = [1, 3, 5].map(lvl => {
      const pts = axes.map(a => pt(a.angle, lvl).join(',')).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="${lvl === 5 ? 'var(--rule-strong)' : 'var(--rule)'}" stroke-width="1"/>`;
    }).join('');

    const spokes = axes.map(a => {
      const [x2, y2] = pt(a.angle, 5);
      const [lx, ly] = pt(a.angle, 6.2);
      return `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="var(--rule)" stroke-width="1"/>` +
        `<text x="${lx}" y="${ly + 3.5}" fill="var(--ink-2)" font-size="11" text-anchor="middle">${escHtml(a.label)}</text>`;
    }).join('');

    function seriesSvg(cup, colorVar, dashed) {
      const vals = axes.map(a => getVal(cup, a.key));
      const count = vals.filter(v => v > 0).length;
      const poly = count >= 3
        ? `<polygon points="${axes.map((a, i) => pt(a.angle, vals[i]).join(',')).join(' ')}" fill="${colorVar}" fill-opacity="0.18" stroke="${colorVar}" stroke-width="2"${dashed ? ' stroke-dasharray="4 3"' : ''}/>`
        : '';
      const dots = axes.map((a, i) => {
        if (vals[i] <= 0) return '';
        const [px, py] = pt(a.angle, vals[i]);
        return `<circle cx="${px}" cy="${py}" r="${count < 3 ? '4' : '2.8'}" fill="${colorVar}"/>`;
      }).join('');
      return poly + dots;
    }

    return `<svg width="${dim}" height="${dim}" viewBox="0 0 180 180" role="img" aria-label="${en ? '4-axis flavor radar comparison' : '四軸風味雷達對照'}" style="display:block;margin:0 auto">` +
      rings + spokes +
      seriesSvg(cupB, 'var(--cup-b)', true) +
      seriesSvg(cupA, 'var(--accent)', false) +
      `</svg>`;
  }

  // ---- Guided A/B Single-Variable Experiment Engine ----

  function resolveStorage(explicit) {
    if (explicit) return explicit;
    try {
      if (typeof localStorage !== 'undefined') return localStorage;
    } catch (e) {}
    return null;
  }

  function genExpId() {
    return 'exp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function adjustNumericText(str, delta) {
    const s = normStr(str);
    if (!s) return delta > 0 ? `+${delta}` : String(delta);
    const m = s.match(/^([^0-9+-]*)([+-]?\d+(?:\.\d+)?)(.*)$/);
    if (!m) return `${s} (${delta > 0 ? '+' : ''}${delta})`;
    const nextNum = round1(Number(m[2]) + delta);
    return `${m[1]}${nextNum}${m[3]}`;
  }

  function scalePourWaterToRatio(recipe, targetRatio) {
    const out = deepCopy(recipe);
    const dose = Number(out.dose) || 15;
    const desiredWater = round1(dose * Number(targetRatio));
    const curWater = plannedWater(out);
    if (!Number.isFinite(desiredWater) || desiredWater <= 0 || curWater <= 0) return out;
    const factor = desiredWater / curWater;
    const pourTypes = new Set(['悶蒸注水', '注水', '繞圈注水', '中心注水']);
    if (Array.isArray(out.steps)) {
      out.steps.forEach(s => {
        if (s && pourTypes.has(s.type) && Number(s.water) > 0) {
          s.water = Math.max(0.1, round1(Number(s.water) * factor));
        }
      });
    }
    return out;
  }

  function buildVariantRecipe(baseRecipe, variable, spec) {
    const base = deepCopy(baseRecipe || {});
    const variant = deepCopy(base);
    const s = spec || {};

    if (variable === 'temp') {
      const curTemp = Number.isFinite(Number(base.temp)) ? Number(base.temp) : 92;
      const targetTemp = Number.isFinite(Number(s.value))
        ? Number(s.value)
        : curTemp + (Number.isFinite(Number(s.delta)) ? Number(s.delta) : 3);
      variant.temp = Math.max(15, Math.min(100, round1(targetTemp)));
    } else if (variable === 'grind') {
      if (s.value !== undefined && normStr(s.value)) {
        variant.grind = normStr(s.value);
      } else {
        const delta = Number.isFinite(Number(s.delta)) ? Number(s.delta) : 2;
        variant.grind = adjustNumericText(base.grind, delta);
      }
    } else if (variable === 'ratio') {
      const dose = Number(base.dose) || 15;
      const curW = plannedWater(base) || dose * 15;
      const curRatio = round1(curW / dose);
      const targetRatio = Number.isFinite(Number(s.value)) && Number(s.value) > 0
        ? Number(s.value)
        : Math.max(5, Math.min(25, round1(curRatio + (Number.isFinite(Number(s.delta)) ? Number(s.delta) : 1.5))));
      return scalePourWaterToRatio(variant, targetRatio);
    } else if (variable === 'filter') {
      if (s.filter !== undefined) variant.filter = normStr(s.filter);
      if (s.dripper !== undefined && normStr(s.dripper)) variant.dripper = normStr(s.dripper);
    } else if (variable === 'bean') {
      if (s.bean !== undefined) variant.bean = normStr(s.bean);
      if (s.roaster !== undefined) variant.roaster = normStr(s.roaster);
      if (s.origin !== undefined) variant.origin = normStr(s.origin);
      if (s.process !== undefined) variant.process = normStr(s.process);
    }

    return variant;
  }

  function saveExperiment(exp, storage) {
    const store = resolveStorage(storage);
    if (!store) return exp;
    try {
      if (!exp) store.removeItem(AB_STORAGE_KEY);
      else store.setItem(AB_STORAGE_KEY, JSON.stringify(exp));
    } catch (e) {}
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      try { window.dispatchEvent(new Event('coffee-ab-experiment-change')); } catch (e) {}
    }
    return exp;
  }

  function getActiveExperiment(storage) {
    const store = resolveStorage(storage);
    if (!store) return null;
    try {
      const raw = store.getItem(AB_STORAGE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object' || !obj.id || !obj.variable) return null;
      return obj;
    } catch (e) {
      return null;
    }
  }

  function clearExperiment(storage) {
    saveExperiment(null, storage);
    return true;
  }

  function createExperiment(opts, storage) {
    const o = opts || {};
    const blind = Boolean(o.blind);
    let blindOrder = Array.isArray(o.blindOrder) && o.blindOrder.length === 2 ? o.blindOrder.slice() : ['A', 'B'];
    if (blind && !Array.isArray(o.blindOrder)) {
      blindOrder = Math.random() < 0.5 ? ['A', 'B'] : ['B', 'A'];
    }
    const exp = {
      id: o.id || genExpId(),
      createdAt: o.createdAt || new Date().toISOString(),
      variable: o.variable || 'temp',
      labelA: normStr(o.labelA) || 'A',
      labelB: normStr(o.labelB) || 'B',
      blind,
      blindOrder,
      cupAId: null,
      cupBId: null,
      cupASnapshot: null,
      cupBSnapshot: null,
      revealed: !blind,
      baseRecipe: deepCopy(o.baseRecipe || {}),
      variantRecipe: deepCopy(o.variantRecipe || {})
    };
    return saveExperiment(exp, storage);
  }

  function getBlindDisplayInfo(exp, slot, lang) {
    const en = lang === 'en';
    const isB = slot === 'B';
    if (!exp) {
      return {
        masked: false,
        title: isB ? (en ? 'Cup B' : 'B 杯') : (en ? 'Cup A' : 'A 杯'),
        detail: ''
      };
    }
    if (exp.blind && !exp.revealed) {
      const order = Array.isArray(exp.blindOrder) && exp.blindOrder.length === 2 ? exp.blindOrder : ['A', 'B'];
      const blindIndex = order.indexOf(isB ? 'B' : 'A');
      const num = blindIndex >= 0 ? blindIndex + 1 : (isB ? 2 : 1);
      return {
        masked: true,
        title: en ? `Blind Cup #${num}` : `盲測杯 #${num}`,
        detail: en ? 'Hidden until both cups are rated' : '兩杯皆評分完成後自動揭曉'
      };
    }
    return {
      masked: false,
      title: isB ? (en ? `Cup B · ${exp.labelB}` : `B 組 · ${exp.labelB}`) : (en ? `Cup A · ${exp.labelA}` : `A 組 · ${exp.labelA}`),
      detail: isB ? exp.labelB : exp.labelA
    };
  }

  function findCupById(id, allCups) {
    if (!id) return null;
    if (Array.isArray(allCups)) {
      const found = allCups.find(c => c && c.id === id);
      if (found) return found;
    }
    try {
      if (typeof db !== 'undefined' && db && Array.isArray(db.cups)) {
        const found = db.cups.find(c => c && c.id === id);
        if (found) return found;
      }
    } catch (e) {}
    return null;
  }

  function attachSavedCup(cup, opts) {
    const o = opts || {};
    const store = resolveStorage(o.storage);
    const exp = getActiveExperiment(store);
    if (!exp || !cup || !cup.id) {
      return { attached: false, completed: false, revealed: false, experiment: exp || null };
    }
    if (exp.cupAId && exp.cupBId) {
      return { attached: false, completed: true, revealed: Boolean(exp.revealed), experiment: exp };
    }

    let slot = o.slot;
    if (slot !== 'A' && slot !== 'B') {
      const hintSlot = cup.recipe && cup.recipe._abSlot;
      if (hintSlot === 'A' && !exp.cupAId) slot = 'A';
      else if (hintSlot === 'B' && !exp.cupBId) slot = 'B';
      else slot = !exp.cupAId ? 'A' : 'B';
    }

    if (slot === 'A') {
      exp.cupAId = cup.id;
      exp.cupASnapshot = deepCopy(cup);
    } else {
      exp.cupBId = cup.id;
      exp.cupBSnapshot = deepCopy(cup);
    }

    const completed = Boolean(exp.cupAId && exp.cupBId);
    if (completed) {
      exp.revealed = true;
    }
    saveExperiment(exp, store);

    const cupA = findCupById(exp.cupAId, o.allCups) || exp.cupASnapshot;
    const cupB = findCupById(exp.cupBId, o.allCups) || exp.cupBSnapshot;

    if (completed && cupA && cupB && typeof document !== 'undefined' && o.openDialog !== false) {
      try {
        openCupDiffDialog(cupA, cupB, {
          experiment: exp,
          blindReveal: Boolean(exp.blind),
          labelA: `A · ${exp.labelA}`,
          labelB: `B · ${exp.labelB}`
        });
      } catch (e) {}
    }

    return {
      attached: true,
      slot,
      completed,
      revealed: Boolean(exp.revealed),
      experiment: exp,
      cupA,
      cupB
    };
  }

  // ---- Theme-Aware Dialog Styles (12 Themes Safe) ----

  function injectExperimentStyles() {
    if (typeof document === 'undefined' || document.getElementById('coffeeExperimentsStyle')) return;
    const st = document.createElement('style');
    st.id = 'coffeeExperimentsStyle';
    st.textContent = `
      dialog.ce-dialog {
        width: min(640px, calc(100vw - 24px));
        max-height: 90vh;
        overflow: auto;
        background: var(--surface, #171513);
        color: var(--ink, #F3EFE8);
        border: 1px solid var(--rule-strong, rgba(239,234,225,0.24));
        border-radius: 14px;
        padding: 20px;
      }
      dialog.ce-dialog::backdrop {
        background: var(--backdrop, rgba(8,7,6,0.8));
      }
      .ce-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        margin-bottom: 14px;
      }
      .ce-head h2 {
        margin: 0;
        font-size: 1.15rem;
        font-weight: 600;
        color: var(--ink, #F3EFE8);
      }
      .ce-close {
        margin: 0 !important;
        min-height: 36px !important;
        padding: 5px 12px !important;
        font-size: 13px !important;
        background: var(--surface-2, #1F1C19) !important;
        color: var(--ink, #F3EFE8) !important;
        border: 1px solid var(--rule-strong, rgba(239,234,225,0.24)) !important;
      }
      .ce-sec {
        margin-bottom: 16px;
      }
      .ce-sec-title {
        font-size: 14px;
        font-weight: 600;
        color: var(--ink, #F3EFE8);
        margin: 0 0 8px;
      }
      .ce-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
        margin-bottom: 10px;
      }
      .ce-chip {
        margin: 0 !important;
        min-height: 36px !important;
        padding: 6px 11px !important;
        font-size: 12.5px !important;
        border-radius: 999px !important;
        background: var(--surface-2, #1F1C19) !important;
        color: var(--ink, #F3EFE8) !important;
        border: 1px solid var(--rule-strong, rgba(239,234,225,0.24)) !important;
        text-align: left;
      }
      .ce-chip.is-active {
        background: var(--accent, #C88A4B) !important;
        color: var(--accent-ink, #11100F) !important;
        border-color: var(--accent, #C88A4B) !important;
        font-weight: 600 !important;
      }
      .ce-chip-meta {
        opacity: 0.8;
        font-size: 11px;
        margin-left: 4px;
      }
      .ce-note {
        font-size: 12.5px;
        color: var(--ink-2, #C8C0B4);
        margin: 4px 0 8px;
        line-height: 1.5;
      }
      .ce-input {
        width: 100%;
        background: var(--input-bg, #141210) !important;
        color: var(--ink, #F3EFE8) !important;
        border: 1px solid var(--rule-strong, rgba(239,234,225,0.24)) !important;
        border-radius: 8px;
        padding: 9px 11px;
      }
      .ce-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        justify-content: flex-end;
        margin-top: 14px;
      }
      .ce-actions button {
        margin: 0 !important;
        min-height: 42px !important;
        padding: 8px 16px !important;
        font-size: 14px !important;
      }
      .ce-primary {
        background: var(--accent, #C88A4B) !important;
        color: var(--accent-ink, #11100F) !important;
        border-color: var(--accent, #C88A4B) !important;
        font-weight: 600 !important;
      }
      .ce-secondary {
        background: var(--surface-2, #1F1C19) !important;
        color: var(--ink, #F3EFE8) !important;
        border: 1px solid var(--rule-strong, rgba(239,234,225,0.24)) !important;
      }
      .ce-danger {
        background: var(--danger-soft, rgba(209,107,98,0.11)) !important;
        color: var(--danger, #D16B62) !important;
        border: 1px solid var(--danger-border, rgba(209,107,98,0.42)) !important;
      }
      /* Diff dialog styles */
      .ce-reveal-banner {
        padding: 12px 14px;
        border-radius: 10px;
        border: 1px solid var(--accent-border, rgba(200,138,75,0.45));
        background: var(--accent-soft, rgba(200,138,75,0.14));
        color: var(--ink, #F3EFE8);
        margin-bottom: 14px;
        font-size: 13.5px;
        line-height: 1.55;
      }
      .ce-diff-badges {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
        margin-bottom: 14px;
      }
      .ce-diff-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 10px;
        border-radius: 999px;
        font-size: 12.5px;
        background: var(--accent-soft, rgba(200,138,75,0.14));
        border: 1px solid var(--accent-border, rgba(200,138,75,0.45));
        color: var(--ink, #F3EFE8);
      }
      .ce-diff-badge strong {
        color: var(--accent, #C88A4B);
        font-family: var(--font-mono, ui-monospace, monospace);
      }
      .ce-diff-table-wrap {
        overflow-x: auto;
        margin-bottom: 16px;
        border: 1px solid var(--rule, rgba(239,234,225,0.14));
        border-radius: 10px;
      }
      .ce-diff-table {
        width: 100%;
        min-width: 420px;
        border-collapse: collapse;
        font-size: 13.5px;
      }
      .ce-diff-table th, .ce-diff-table td {
        padding: 9px 10px;
        border-bottom: 1px solid var(--rule, rgba(239,234,225,0.12));
        color: var(--ink, #F3EFE8);
        text-align: left;
      }
      .ce-diff-table thead th {
        background: var(--surface-2, #1F1C19);
        font-weight: 600;
        color: var(--ink-2, #C8C0B4);
      }
      .ce-diff-table tr.is-changed td,
      .ce-diff-table tr.is-changed th {
        background: var(--accent-soft, rgba(200,138,75,0.12));
      }
      .ce-delta-pill {
        display: inline-block;
        padding: 2px 7px;
        border-radius: 6px;
        font-family: var(--font-mono, ui-monospace, monospace);
        font-size: 12px;
        font-weight: 600;
        background: var(--surface-2, #1F1C19);
        border: 1px solid var(--accent-border, rgba(200,138,75,0.42));
        color: var(--accent, #C88A4B);
      }
      .ce-radar-box {
        padding: 12px;
        border-radius: 12px;
        background: var(--input-bg, #141210);
        border: 1px solid var(--rule, rgba(239,234,225,0.12));
        margin-bottom: 14px;
        text-align: center;
      }
      .ce-radar-legend {
        display: flex;
        justify-content: center;
        gap: 16px;
        flex-wrap: wrap;
        font-size: 12.5px;
        margin-top: 8px;
      }
      .ce-notes-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }
      @media (max-width: 560px) {
        .ce-notes-grid { grid-template-columns: 1fr; }
      }
      .ce-note-card {
        padding: 11px 12px;
        border-radius: 10px;
        background: var(--surface-2, #1F1C19);
        border: 1px solid var(--rule, rgba(239,234,225,0.14));
        font-size: 13px;
        line-height: 1.55;
      }
      .ce-note-card h4 {
        margin: 0 0 6px;
        font-size: 13px;
        font-weight: 600;
      }
      .ce-ab-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
        margin: 10px 0;
      }
      @media (max-width: 520px) {
        .ce-ab-grid { grid-template-columns: 1fr; }
      }
      .ce-ab-card {
        padding: 12px;
        border-radius: 10px;
        background: var(--surface-2, #1F1C19);
        border: 1px solid var(--rule-strong, rgba(239,234,225,0.22));
      }
      .ce-toggle-row {
        display: flex !important;
        align-items: center;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid var(--accent-border, rgba(200,138,75,0.42));
        background: var(--accent-soft, rgba(200,138,75,0.11));
        color: var(--ink, #F3EFE8) !important;
        font-size: 13.5px !important;
        cursor: pointer;
        margin: 10px 0;
      }
      .ce-toggle-row input[type="checkbox"] {
        width: 20px !important;
        height: 20px !important;
        min-height: 20px !important;
        margin: 0;
        flex-shrink: 0;
      }
    `;
    document.head.append(st);
  }

  function isEnDoc() {
    return typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en';
  }

  function ensureDialog(id) {
    let d = document.getElementById(id);
    if (!d) {
      d = document.createElement('dialog');
      d.id = id;
      d.className = 'workspace-dialog ce-dialog';
      d.setAttribute('data-coffee-user-text', 'true');
      document.body.append(d);
    }
    return d;
  }

  // ---- Modal 1: Filter Paper & Brew Water Profile Picker ----

  function openFilterWaterModal(currentRecipe, onApply) {
    if (typeof document === 'undefined') return null;
    injectExperimentStyles();
    const en = isEnDoc();
    const L = (zh, e) => (en ? e : zh);
    const E = (tag, txt) => {
      const el = document.createElement(tag);
      if (txt !== undefined) el.textContent = txt;
      return el;
    };

    const r = currentRecipe || {};
    const d = ensureDialog('coffeeFilterWaterDialog');
    d.replaceChildren();

    const head = E('div');
    head.className = 'ce-head';
    head.append(E('h2', L('濾紙與水質設定', 'Filter Paper & Brew Water')));
    const closeBtn = E('button', L('關閉', 'Close'));
    closeBtn.type = 'button';
    closeBtn.className = 'ce-close';
    closeBtn.onclick = () => d.close();
    head.append(closeBtn);

    // Filter Section
    const fSec = E('div');
    fSec.className = 'ce-sec';
    fSec.append(E('div', L('濾紙／濾網（點擊快選或自行輸入）', 'Filter Paper / Mesh (1-tap preset or custom)')));
    fSec.firstChild.className = 'ce-sec-title';
    const fChips = E('div');
    fChips.className = 'ce-chips';
    const fNote = E('p');
    fNote.className = 'ce-note';
    const fInput = E('input');
    fInput.type = 'text';
    fInput.className = 'ce-input';
    fInput.maxLength = 300;
    fInput.value = normStr(r.filter);
    fInput.placeholder = L('例如：Cafec Abaca 麻纖維濾紙', 'e.g. Cafec Abaca Paper Filter');

    const flowLabel = fl => fl === 'fast' ? L('快', 'Fast') : fl === 'slow' ? L('慢', 'Slow') : L('中', 'Med');
    const fChipBtns = FILTER_PRESETS.map(p => {
      const label = en ? p.nameEn : p.nameZh;
      const btn = E('button');
      btn.type = 'button';
      btn.className = 'ce-chip';
      btn.append(document.createTextNode(label));
      const tag = E('span', flowLabel(p.flow));
      tag.className = 'ce-chip-meta';
      btn.append(tag);
      const syncActive = () => btn.classList.toggle('is-active', fInput.value.trim() === label);
      btn.onclick = () => {
        fInput.value = label;
        fNote.textContent = en ? p.noteEn : p.noteZh;
        fChipBtns.forEach(x => x.sync());
      };
      fChips.append(btn);
      return { btn, sync: syncActive };
    });
    fInput.oninput = () => fChipBtns.forEach(x => x.sync());
    fChipBtns.forEach(x => x.sync());
    fSec.append(fChips, fNote, fInput);

    // Water Section
    const wSec = E('div');
    wSec.className = 'ce-sec';
    wSec.append(E('div', L('水源／水質配方（TDS / GH / KH）', 'Brew Water Profile (TDS / GH / KH)')));
    wSec.firstChild.className = 'ce-sec-title';
    const wChips = E('div');
    wChips.className = 'ce-chips';
    const wNote = E('p');
    wNote.className = 'ce-note';
    const wInput = E('input');
    wInput.type = 'text';
    wInput.className = 'ce-input';
    wInput.maxLength = 300;
    wInput.value = normStr(r.waterSource);
    wInput.placeholder = L('例如：台灣超商軟水 (50 ppm)', 'e.g. Taiwan Soft Bottled Water (50 ppm)');

    const wChipBtns = WATER_PRESETS.map(p => {
      const baseName = en ? p.nameEn : p.nameZh;
      const fullVal = `${baseName} (${p.tds} ppm)`;
      const btn = E('button');
      btn.type = 'button';
      btn.className = 'ce-chip';
      btn.append(document.createTextNode(baseName));
      const tag = E('span', `${p.tds}ppm`);
      tag.className = 'ce-chip-meta';
      btn.append(tag);
      const syncActive = () => btn.classList.toggle('is-active', wInput.value.trim() === fullVal || wInput.value.trim() === baseName);
      btn.onclick = () => {
        wInput.value = fullVal;
        wNote.textContent = en
          ? `${p.noteEn} (TDS ${p.tds} · GH ${p.gh} · KH ${p.kh})`
          : `${p.noteZh}（TDS ${p.tds} · GH ${p.gh} · KH ${p.kh}）`;
        wChipBtns.forEach(x => x.sync());
      };
      wChips.append(btn);
      return { btn, sync: syncActive };
    });
    wInput.oninput = () => wChipBtns.forEach(x => x.sync());
    wChipBtns.forEach(x => x.sync());
    wSec.append(wChips, wNote, wInput);

    // Actions
    const actions = E('div');
    actions.className = 'ce-actions';
    const cancelBtn = E('button', L('取消', 'Cancel'));
    cancelBtn.type = 'button';
    cancelBtn.className = 'ce-secondary';
    cancelBtn.onclick = () => d.close();
    const applyBtn = E('button', L('套用設定', 'Apply'));
    applyBtn.type = 'button';
    applyBtn.className = 'ce-primary';
    applyBtn.onclick = () => {
      const payload = {
        filter: fInput.value.trim(),
        waterSource: wInput.value.trim()
      };
      d.close();
      if (typeof onApply === 'function') onApply(payload);
    };
    actions.append(cancelBtn, applyBtn);

    d.append(head, fSec, wSec, actions);
    if (typeof d.showModal === 'function' && !d.open) d.showModal();
    return d;
  }

  // ---- Modal 2: Variable-Diff Comparison Dialog ----

  function openCupDiffDialog(cupA, cupB, opts) {
    if (typeof document === 'undefined') return null;
    injectExperimentStyles();
    const o = opts || {};
    const en = o.lang ? o.lang === 'en' : isEnDoc();
    const L = (zh, e) => (en ? e : zh);
    const E = (tag, txt) => {
      const el = document.createElement(tag);
      if (txt !== undefined) el.textContent = txt;
      return el;
    };

    const diff = computeCupDiff(cupA, cupB, en ? 'en' : 'zh');
    const nameA = o.labelA || normStr(cupA && cupA.recipe && cupA.recipe.name) || L('第一杯 (A)', 'Cup A');
    const nameB = o.labelB || normStr(cupB && cupB.recipe && cupB.recipe.name) || L('第二杯 (B)', 'Cup B');

    const d = ensureDialog('coffeeCupDiffDialog');
    d.replaceChildren();

    const head = E('div');
    head.className = 'ce-head';
    head.append(E('h2', o.title || L('變因差異對照', 'Variable Diff Comparison')));
    const closeBtn = E('button', L('關閉', 'Close'));
    closeBtn.type = 'button';
    closeBtn.className = 'ce-close';
    closeBtn.onclick = () => d.close();
    head.append(closeBtn);
    d.append(head);

    // Blind reveal banner when completing a blind A/B experiment
    if (o.blindReveal && o.experiment) {
      const banner = E('div');
      banner.className = 'ce-reveal-banner';
      const rA = cupA && Number.isFinite(Number(cupA.rating)) ? `${cupA.rating}★` : '—';
      const rB = cupB && Number.isFinite(Number(cupB.rating)) ? `${cupB.rating}★` : '—';
      banner.textContent = L(
        `盲測揭曉！A 組（${o.experiment.labelA}）：${rA} ｜ B 組（${o.experiment.labelB}）：${rB}`,
        `Blind Reveal! Group A (${o.experiment.labelA}): ${rA} | Group B (${o.experiment.labelB}): ${rB}`
      );
      d.append(banner);
    }

    // Highlighted Changed Variables Badges
    const badgeTitle = E('div', diff.summary);
    badgeTitle.className = 'ce-sec-title';
    d.append(badgeTitle);

    const badgeWrap = E('div');
    badgeWrap.className = 'ce-diff-badges';
    if (diff.changedRows.length) {
      diff.changedRows.forEach(row => {
        const badge = E('span');
        badge.className = 'ce-diff-badge';
        badge.append(document.createTextNode(`${row.label}: ${row.valA} → ${row.valB}`));
        if (row.delta && row.delta !== '不同' && row.delta !== 'Changed') {
          badge.append(E('strong', row.delta));
        }
        badgeWrap.append(badge);
      });
    } else {
      const sameChip = E('span', L('所有參數相同', 'All parameters identical'));
      sameChip.className = 'ce-diff-badge';
      badgeWrap.append(sameChip);
    }
    d.append(badgeWrap);

    // Toggle: Changed only vs Full table
    let changedOnly = false;
    const toggleBtn = E('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'ce-chip';
    toggleBtn.style.marginBottom = '10px';
    const tableWrap = E('div');
    tableWrap.className = 'ce-diff-table-wrap';

    function renderTable() {
      toggleBtn.textContent = changedOnly
        ? L(`顯示全部欄位（${diff.rows.length}）`, `Show all fields (${diff.rows.length})`)
        : L(`只看變動項目（${diff.changedCount}）`, `Changed only (${diff.changedCount})`);
      const list = changedOnly ? diff.changedRows : diff.rows;
      const tbl = E('table');
      tbl.className = 'ce-diff-table';
      const thead = E('thead');
      const htr = E('tr');
      [L('項目', 'Field'), nameA, nameB, L('差異', 'Delta')].forEach(h => htr.append(E('th', h)));
      thead.append(htr);
      const tbody = E('tbody');
      list.forEach(row => {
        const tr = E('tr');
        if (row.changed) tr.className = 'is-changed';
        tr.append(E('th', row.label), E('td', row.valA), E('td', row.valB));
        const tdDelta = E('td');
        if (row.delta) {
          const pill = E('span', row.delta);
          pill.className = 'ce-delta-pill';
          tdDelta.append(pill);
        } else {
          tdDelta.textContent = '—';
        }
        tr.append(tdDelta);
        tbody.append(tr);
      });
      tbl.append(thead, tbody);
      tableWrap.replaceChildren(tbl);
    }
    toggleBtn.onclick = () => {
      changedOnly = !changedOnly;
      renderTable();
    };
    renderTable();
    d.append(toggleBtn, tableWrap);

    // Dual-Cup 4-Axis SVG Radar
    const radarBox = E('div');
    radarBox.className = 'ce-radar-box';
    radarBox.innerHTML = buildDualRadarSvg(cupA, cupB, en ? 'en' : 'zh', 184);
    const legend = E('div');
    legend.className = 'ce-radar-legend';
    const legA = E('span', `━━ ${nameA}`);
    legA.style.color = 'var(--accent)';
    const legB = E('span', `┅┅ ${nameB}`);
    legB.style.color = 'var(--cup-b)';
    legend.append(legA, legB);
    radarBox.append(legend);
    d.append(radarBox);

    // Side-by-side Tasting Notes
    const notesGrid = E('div');
    notesGrid.className = 'ce-notes-grid';
    [
      [nameA, cupA, 'var(--accent)'],
      [nameB, cupB, 'var(--cup-b)']
    ].forEach(([lbl, cup, color]) => {
      const card = E('div');
      card.className = 'ce-note-card';
      const h4 = E('h4', lbl);
      h4.style.color = color;
      const tasteP = E('p', (cup && cup.taste) ? cup.taste : L('（未填寫風味筆記）', '(No tasting notes)'));
      tasteP.style.margin = '0 0 6px';
      card.append(h4, tasteP);
      if (cup && cup.next) {
        const nextP = E('p', L('下次只改：', 'Next tweak: ') + cup.next);
        nextP.style.margin = '0';
        nextP.style.color = 'var(--ink-2)';
        card.append(nextP);
      }
      notesGrid.append(card);
    });
    d.append(notesGrid);

    if (typeof d.showModal === 'function' && !d.open) d.showModal();
    return d;
  }

  // ---- Modal 3: Guided A/B Single-Variable Experiment & Blind Tasting ----

  function openExperimentModal(currentRecipe, onLaunchVariant) {
    if (typeof document === 'undefined') return null;
    injectExperimentStyles();
    const en = isEnDoc();
    const L = (zh, e) => (en ? e : zh);
    const E = (tag, txt) => {
      const el = document.createElement(tag);
      if (txt !== undefined) el.textContent = txt;
      return el;
    };

    const d = ensureDialog('coffeeExperimentDialog');
    d.replaceChildren();

    const head = E('div');
    head.className = 'ce-head';
    head.append(E('h2', L('A/B 單一變因實驗室', 'A/B Single-Variable Lab')));
    const closeBtn = E('button', L('關閉', 'Close'));
    closeBtn.type = 'button';
    closeBtn.className = 'ce-close';
    closeBtn.onclick = () => d.close();
    head.append(closeBtn);
    d.append(head);

    const active = getActiveExperiment();
    if (active) {
      const varMeta = EXPERIMENT_VARIABLES.find(v => v.id === active.variable);
      const statusCard = E('div');
      statusCard.className = 'ce-sec';
      const title = E('div', L(
        `進行中實驗：${varMeta ? varMeta.labelZh : active.variable}${active.blind && !active.revealed ? '（盲測隱藏中）' : ''}`,
        `Active Experiment: ${varMeta ? varMeta.labelEn : active.variable}${active.blind && !active.revealed ? ' (Blind)' : ''}`
      ));
      title.className = 'ce-sec-title';
      statusCard.append(title);

      const grid = E('div');
      grid.className = 'ce-ab-grid';

      const order = active.blind && !active.revealed && Array.isArray(active.blindOrder)
        ? active.blindOrder
        : ['A', 'B'];

      order.forEach(slot => {
        const info = getBlindDisplayInfo(active, slot, en ? 'en' : 'zh');
        const logged = slot === 'A' ? Boolean(active.cupAId) : Boolean(active.cupBId);
        const card = E('div');
        card.className = 'ce-ab-card';
        const h = E('div', info.title);
        h.style.fontWeight = '600';
        h.style.marginBottom = '6px';
        const st = E('p', logged ? L('✓ 已完成並記錄', '✓ Logged') : L('待沖煮與評分', 'Pending brew & rating'));
        st.className = 'ce-note';
        const btn = E('button', logged ? L('重新沖煮這杯', 'Brew again') : L('開始沖煮這杯', 'Brew this cup'));
        btn.type = 'button';
        btn.className = logged ? 'ce-secondary' : 'ce-primary';
        btn.style.width = '100%';
        btn.onclick = () => {
          const rec = deepCopy(slot === 'A' ? active.baseRecipe : active.variantRecipe);
          rec._abSlot = slot;
          rec._abExpId = active.id;
          d.close();
          if (typeof onLaunchVariant === 'function') {
            onLaunchVariant(rec, { slot, experiment: active, display: info });
          }
        };
        card.append(h, st, btn);
        grid.append(card);
      });

      statusCard.append(grid);
      const acts = E('div');
      acts.className = 'ce-actions';
      if (active.cupAId && active.cupBId) {
        const diffBtn = E('button', L('查看 A/B 差異對照', 'Open A/B Diff'));
        diffBtn.type = 'button';
        diffBtn.className = 'ce-primary';
        diffBtn.onclick = () => {
          const cupA = findCupById(active.cupAId) || active.cupASnapshot;
          const cupB = findCupById(active.cupBId) || active.cupBSnapshot;
          d.close();
          if (cupA && cupB) {
            openCupDiffDialog(cupA, cupB, {
              experiment: active,
              blindReveal: Boolean(active.blind),
              labelA: `A · ${active.labelA}`,
              labelB: `B · ${active.labelB}`
            });
          }
        };
        acts.append(diffBtn);
      }
      const endBtn = E('button', L('結束並清除實驗', 'End Experiment'));
      endBtn.type = 'button';
      endBtn.className = 'ce-danger';
      endBtn.onclick = () => {
        clearExperiment();
        openExperimentModal(currentRecipe, onLaunchVariant);
      };
      acts.append(endBtn);
      statusCard.append(acts);
      d.append(statusCard);
      if (typeof d.showModal === 'function' && !d.open) d.showModal();
      return d;
    }

    // ---- Setup New A/B Experiment ----
    const base = deepCopy(currentRecipe || {
      name: 'V60',
      dose: 15,
      temp: 92,
      grind: '14',
      filter: '',
      dripper: 'HARIO V60 02',
      bean: '',
      steps: [{ type: '悶蒸注水', sec: 30, water: 40, note: '' }, { type: '注水', sec: 60, water: 185, note: '' }]
    });

    let selectedVar = 'temp';
    const curDose = Number(base.dose) || 15;
    const curWater = plannedWater(base) || curDose * 15;
    const curRatio = round1(curWater / curDose);

    const varTitle = E('div', L('步驟 1：選擇只改變「一個變因」', 'Step 1: Pick ONE variable to isolate'));
    varTitle.className = 'ce-sec-title';
    const varChips = E('div');
    varChips.className = 'ce-chips';

    const configBox = E('div');
    configBox.className = 'ce-sec';

    let labelAInput = null;
    let labelBInput = null;
    let currentVariantSpec = { delta: 3 };

    function renderVarConfig() {
      configBox.replaceChildren();
      const subTitle = E('div', L('步驟 2：設定 A（基準）與 B（對照組）', 'Step 2: Set Cup A (Baseline) vs Cup B (Variant)'));
      subTitle.className = 'ce-sec-title';
      configBox.append(subTitle);

      const quickRow = E('div');
      quickRow.className = 'ce-chips';
      const grid = E('div');
      grid.className = 'ce-ab-grid';

      const wrapA = E('label');
      wrapA.textContent = L('A 組（基準）', 'Group A (Base)');
      labelAInput = E('input');
      labelAInput.className = 'ce-input';
      labelAInput.readOnly = true;
      wrapA.append(labelAInput);

      const wrapB = E('label');
      wrapB.textContent = L('B 組（對照）', 'Group B (Variant)');
      labelBInput = E('input');
      labelBInput.className = 'ce-input';
      wrapB.append(labelBInput);
      grid.append(wrapA, wrapB);

      if (selectedVar === 'temp') {
        const tA = Number.isFinite(Number(base.temp)) ? Number(base.temp) : 92;
        labelAInput.value = `${tA}°C`;
        const deltas = [-4, -3, -2, 2, 3, 4];
        currentVariantSpec = { value: Math.max(15, Math.min(100, tA + 3)) };
        labelBInput.type = 'number';
        labelBInput.min = '15';
        labelBInput.max = '100';
        labelBInput.step = '0.5';
        labelBInput.value = String(currentVariantSpec.value);
        labelBInput.oninput = () => { currentVariantSpec = { value: Number(labelBInput.value) }; };
        deltas.forEach(dl => {
          const btn = E('button', `${dl > 0 ? '+' : ''}${dl}°C`);
          btn.type = 'button';
          btn.className = 'ce-chip';
          btn.onclick = () => {
            const v = Math.max(15, Math.min(100, round1(tA + dl)));
            labelBInput.value = String(v);
            currentVariantSpec = { value: v };
          };
          quickRow.append(btn);
        });
      } else if (selectedVar === 'grind') {
        const gA = normStr(base.grind) || L('目前刻度', 'Current');
        labelAInput.value = gA;
        currentVariantSpec = { value: adjustNumericText(base.grind, 2) };
        labelBInput.value = currentVariantSpec.value;
        labelBInput.oninput = () => { currentVariantSpec = { value: labelBInput.value }; };
        [[-2, L('細 2 格', '-2 finer')], [-1, L('細 1 格', '-1 finer')], [1, L('粗 1 格', '+1 coarser')], [2, L('粗 2 格', '+2 coarser')]].forEach(([dl, txt]) => {
          const btn = E('button', txt);
          btn.type = 'button';
          btn.className = 'ce-chip';
          btn.onclick = () => {
            const v = adjustNumericText(base.grind, dl);
            labelBInput.value = v;
            currentVariantSpec = { value: v };
          };
          quickRow.append(btn);
        });
      } else if (selectedVar === 'ratio') {
        labelAInput.value = `1:${curRatio}`;
        const defaultB = round1(curRatio + 1.5);
        currentVariantSpec = { value: defaultB };
        labelBInput.type = 'number';
        labelBInput.min = '5';
        labelBInput.max = '25';
        labelBInput.step = '0.5';
        labelBInput.value = String(defaultB);
        labelBInput.oninput = () => { currentVariantSpec = { value: Number(labelBInput.value) }; };
        [14, 15, 16, 17, 18].forEach(rt => {
          const btn = E('button', `1:${rt}`);
          btn.type = 'button';
          btn.className = 'ce-chip';
          btn.onclick = () => {
            labelBInput.value = String(rt);
            currentVariantSpec = { value: rt };
          };
          quickRow.append(btn);
        });
      } else if (selectedVar === 'filter') {
        labelAInput.value = normStr(base.filter) || normStr(base.dripper) || L('目前濾紙', 'Current filter');
        const alt = FILTER_PRESETS[0];
        const altName = en ? alt.nameEn : alt.nameZh;
        currentVariantSpec = { filter: altName };
        labelBInput.value = altName;
        labelBInput.oninput = () => { currentVariantSpec = { filter: labelBInput.value }; };
        FILTER_PRESETS.slice(0, 5).forEach(p => {
          const name = en ? p.nameEn : p.nameZh;
          const btn = E('button', name);
          btn.type = 'button';
          btn.className = 'ce-chip';
          btn.onclick = () => {
            labelBInput.value = name;
            currentVariantSpec = { filter: name };
          };
          quickRow.append(btn);
        });
      } else if (selectedVar === 'bean') {
        labelAInput.value = normStr(base.bean) || L('目前豆子', 'Current coffee');
        currentVariantSpec = { bean: '' };
        labelBInput.placeholder = L('輸入對照豆名', 'Enter comparison coffee name');
        labelBInput.value = '';
        labelBInput.oninput = () => { currentVariantSpec = { bean: labelBInput.value }; };
      }

      if (quickRow.children.length) configBox.append(quickRow);
      configBox.append(grid);
    }

    const varBtns = EXPERIMENT_VARIABLES.map(v => {
      const btn = E('button', en ? v.labelEn : v.labelZh);
      btn.type = 'button';
      btn.className = 'ce-chip';
      const sync = () => btn.classList.toggle('is-active', selectedVar === v.id);
      btn.onclick = () => {
        selectedVar = v.id;
        varBtns.forEach(x => x.sync());
        renderVarConfig();
      };
      varChips.append(btn);
      return { btn, sync };
    });
    varBtns.forEach(x => x.sync());
    renderVarConfig();

    // Blind Tasting Toggle
    const blindLabel = E('label');
    blindLabel.className = 'ce-toggle-row';
    const blindCheck = E('input');
    blindCheck.type = 'checkbox';
    const blindTxt = E('span', L(
      '盲測模式（兩杯都評分完畢前隱藏 A/B 標籤，避免先入為主！）',
      'Blind Tasting Mode (hide which cup is A/B until both are rated!)'
    ));
    blindLabel.append(blindCheck, blindTxt);

    function startWithSlot(slot) {
      const variantRecipe = buildVariantRecipe(base, selectedVar, currentVariantSpec);
      const rawB = labelBInput ? normStr(labelBInput.value) : '';
      const labelA = selectedVar === 'temp' ? `${base.temp}°C`
        : selectedVar === 'ratio' ? `1:${curRatio}`
          : (labelAInput ? normStr(labelAInput.value) : 'A');
      const labelB = selectedVar === 'temp' ? `${variantRecipe.temp}°C`
        : selectedVar === 'ratio' ? `1:${round1(plannedWater(variantRecipe) / (Number(variantRecipe.dose) || 15))}`
          : (rawB || 'B');

      const exp = createExperiment({
        variable: selectedVar,
        labelA,
        labelB,
        blind: blindCheck.checked,
        baseRecipe: base,
        variantRecipe
      });
      const rec = deepCopy(slot === 'A' ? exp.baseRecipe : exp.variantRecipe);
      rec._abSlot = slot;
      rec._abExpId = exp.id;
      d.close();
      if (typeof onLaunchVariant === 'function') {
        onLaunchVariant(rec, {
          slot,
          experiment: exp,
          display: getBlindDisplayInfo(exp, slot, en ? 'en' : 'zh')
        });
      }
    }

    const acts = E('div');
    acts.className = 'ce-actions';
    const btnA = E('button', L('建立並沖煮 A 組', 'Start Cup A'));
    btnA.type = 'button';
    btnA.className = 'ce-primary';
    btnA.onclick = () => startWithSlot('A');
    const btnB = E('button', L('建立並沖煮 B 組', 'Start Cup B'));
    btnB.type = 'button';
    btnB.className = 'ce-secondary';
    btnB.onclick = () => startWithSlot('B');
    acts.append(btnA, btnB);

    d.append(varTitle, varChips, configBox, blindLabel, acts);
    if (typeof d.showModal === 'function' && !d.open) d.showModal();
    return d;
  }

  return {
    AB_STORAGE_KEY,
    FILTER_PRESETS,
    WATER_PRESETS,
    EXPERIMENT_VARIABLES,
    // Pure helpers
    computeCupDiff,
    buildDualRadarSvg,
    buildVariantRecipe,
    getBlindDisplayInfo,
    // Experiment lifecycle
    createExperiment,
    getActiveExperiment,
    attachSavedCup,
    clearExperiment,
    // UI Modals
    openFilterWaterModal,
    openCupDiffDialog,
    openExperimentModal
  };
});
