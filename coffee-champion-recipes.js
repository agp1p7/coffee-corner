(function () {
  'use strict';

  const copy = x => JSON.parse(JSON.stringify(x));
  const round1 = v => Math.max(0.1, Math.round(Number(v) * 10) / 10);
  const newId = () => (typeof uid === 'function' ? uid() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const STEP_TYPES = (typeof CoffeeSteps !== 'undefined' && CoffeeSteps.TYPES)
    ? CoffeeSteps.TYPES
    : ['悶蒸注水', '注水', '等待／斷水', '攪拌／繞圈', '下壓', '開關閥門', '滴濾／等待完成', '繞圈注水', '中心注水', '攪拌', '後加水（bypass）', '後加冰塊'];
  const POUR_SET = new Set([STEP_TYPES[0], STEP_TYPES[1], STEP_TYPES[7], STEP_TYPES[8]]);
  const MANUAL_SET = new Set([STEP_TYPES[10], STEP_TYPES[11]]);

  function splitTotal(total, parts) {
    const raw = [];
    let acc = 0;
    for (let i = 0; i < parts - 1; i++) {
      const val = round1(total / parts);
      raw.push(val);
      acc = Math.round((acc + val) * 10) / 10;
    }
    raw.push(round1(total - acc));
    return raw;
  }

  /**
   * 建構粕谷哲 4:6 法動態步驟
   * @param {number} totalWater 總注水量 (g)
   * @param {'balance'|'sweet'|'bright'} tasteMode 前 40% 甜酸比例
   * @param {'light'|'standard'|'strong'} strengthMode 後 60% 濃淡段數
   * @param {'zh-Hant'|'en'} lang 語系
   */
  function buildTetsu46Steps(totalWater, tasteMode = 'balance', strengthMode = 'standard', lang = 'zh-Hant') {
    const en = lang === 'en';
    const first40 = Math.round(totalWater * 0.4 * 10) / 10;
    const last60 = round1(totalWater - first40);

    let p1Ratio = 0.5;
    if (tasteMode === 'sweet') p1Ratio = 5 / 12;
    else if (tasteMode === 'bright') p1Ratio = 7 / 12;

    const p1 = round1(first40 * p1Ratio);
    const p2 = round1(first40 - p1);

    const partCount = strengthMode === 'light' ? 2 : strengthMode === 'strong' ? 4 : 3;
    const tailPours = splitTotal(last60, partCount);
    const waitSec = strengthMode === 'strong' ? 25 : 30;
    const allPours = [p1, p2, ...tailPours];
    const steps = [];

    let cum = 0;
    allPours.forEach((water, idx) => {
      cum = Math.round((cum + water) * 10) / 10;
      const isLast = idx === allPours.length - 1;
      let type = STEP_TYPES[7]; // 繞圈注水
      let note = '';

      if (idx === 0) {
        type = STEP_TYPES[0]; // 悶蒸注水
        const tasteHint = tasteMode === 'sweet'
          ? (en ? 'First 40% (Sweet focus): lower 1st pour slows early extraction' : '前 40%（偏甜設定）：減少第一段水量，保留更多甜感空間')
          : tasteMode === 'bright'
            ? (en ? 'First 40% (Bright focus): higher 1st pour highlights acidity' : '前 40%（偏酸設定）：提高第一段水量，拉出明亮果酸')
            : (en ? 'First 40% (Balanced 50/50): bloom saturation' : '前 40%（標準平衡 5:5）：均勻浸潤排氣');
        note = tasteHint;
      } else if (idx === 1) {
        note = en
          ? `Second pour to 40% (${cum} g) after full drawdown`
          : `前 40% 完成（累計 ${cum}g），建議待前段流乾後再注水`;
      } else {
        const tailIdx = idx - 1;
        note = en
          ? `Last 60% part ${tailIdx}/${partCount} (cum. ${cum} g)`
          : `後 60% 濃淡調整 第 ${tailIdx}/${partCount} 段（累計 ${cum}g）`;
      }

      steps.push({ type, sec: 15, water, note });
      if (!isLast) {
        steps.push({
          type: STEP_TYPES[2], // 等待／斷水
          sec: waitSec,
          water: 0,
          note: en ? 'Wait until water bed drains completely before next pour' : '等待粉層液面流乾後再進行下一段注水'
        });
      } else {
        steps.push({
          type: STEP_TYPES[6], // 滴濾／等待完成
          sec: 30,
          water: 0,
          note: en ? 'Allow complete drawdown (~3:30 total); coarse grind prevents bitterness' : '等待完全滴濾完成（總時間約 3:30），粗研磨即使拉長時間也不易過萃'
        });
      }
    });

    return steps;
  }

  const CHAMPIONS = [];
  const CHAMPIONS_DATA_URL = './champions-data.json?v=1';
  let championsLoadPromise = null;
  if (typeof module !== 'undefined' && module.exports && typeof require === 'function') {
    try {
      const fsNode = require('fs');
      const pathNode = require('path');
      const rawData = JSON.parse(fsNode.readFileSync(pathNode.join(__dirname, 'champions-data.json'), 'utf8'));
      if (Array.isArray(rawData)) CHAMPIONS.push(...rawData);
    } catch (e) {}
  }
  function ensureChampionsLoaded() {
    if (CHAMPIONS.length > 0) return Promise.resolve(CHAMPIONS);
    if (!championsLoadPromise) {
      championsLoadPromise = fetch(CHAMPIONS_DATA_URL)
        .then(res => { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
        .then(arr => { if (Array.isArray(arr)) CHAMPIONS.splice(0, CHAMPIONS.length, ...arr); return CHAMPIONS; })
        .catch(err => { championsLoadPromise = null; throw err; });
    }
    return championsLoadPromise;
  }

  function recipeSums(r) {
    let brewWater = 0;
    let totalSec = 0;
    let postWater = 0;
    let postIce = 0;
    let pours = 0;
    for (const s of r.steps) {
      if (MANUAL_SET.has(s.type)) {
        if (s.type === STEP_TYPES[11]) postIce += Number(s.water) || 0;
        else postWater += Number(s.water) || 0;
      } else {
        totalSec += Number(s.sec) || 0;
        if (POUR_SET.has(s.type)) {
          brewWater += Number(s.water) || 0;
          pours++;
        }
      }
    }
    brewWater = Math.round(brewWater * 10) / 10;
    postWater = Math.round(postWater * 10) / 10;
    postIce = Math.round(postIce * 10) / 10;
    const totalInput = Math.round((brewWater + postWater + postIce) * 10) / 10;
    return { brewWater, totalSec, postWater, postIce, pours, totalInput };
  }

  function fmtScaledNum(val, factor) {
    const n = Math.round(Number(val) * factor * 10) / 10;
    return Number.isInteger(n) ? String(n) : String(n);
  }

  function scaleGramText(text, factor) {
    if (typeof text !== 'string' || !text || !Number.isFinite(factor) || Math.abs(factor - 1) < 1e-6) return text;
    return text.replace(
      /(\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)+|\d+(?:\.\d+)?\s*[–\-~～]\s*\d+(?:\.\d+)?|\d+(?:\.\d+)?)(\s*g)(?![A-Za-z/／])/g,
      (match, nums, unit) => nums.replace(/\d+(?:\.\d+)?/g, n => fmtScaledNum(n, factor)) + unit
    );
  }

  function scaleRecipeToDose(recipe, targetDose) {
    if (!targetDose || !Number.isFinite(targetDose) || targetDose <= 0) return recipe;
    const nextDose = Math.min(200, Math.max(0.1, Math.round(targetDose * 10) / 10));
    const factor = nextDose / recipe.dose;
    if (Math.abs(factor - 1) < 1e-6) return recipe;

    const scaled = copy(recipe);
    scaled.dose = nextDose;
    if (typeof scaled.notes === 'string' && scaled.notes) {
      scaled.notes = scaleGramText(scaled.notes, factor).slice(0, 3000);
    }
    scaled.steps = scaled.steps.map(s => {
      const next = { ...s };
      if (POUR_SET.has(next.type) || MANUAL_SET.has(next.type)) {
        next.water = Math.min(3000, round1(next.water * factor));
      }
      if (typeof next.note === 'string' && next.note) {
        next.note = scaleGramText(next.note, factor).slice(0, 1000);
      }
      return next;
    });
    return scaled;
  }

  function buildRecipeFromTemplate(tpl, options = {}) {
    const lang = options.lang || 'zh-Hant';
    const targetDose = (options.targetDose && Number.isFinite(Number(options.targetDose)))
      ? Math.min(200, Math.max(0.1, round1(Number(options.targetDose))))
      : tpl.dose;

    const tasteMode = options.tasteMode || 'balance';
    const strengthMode = options.strengthMode || 'standard';
    const factor = targetDose / tpl.dose;
    const isDoseScaled = Math.abs(factor - 1) > 1e-6;

    let steps = copy(tpl.steps);
    if (tpl.custom46) {
      const totalWater = Math.min(10000, round1(tpl.baseTotalWater * factor));
      steps = buildTetsu46Steps(totalWater, tasteMode, strengthMode, lang);
    } else if (isDoseScaled) {
      steps = steps.map(s => {
        const next = { ...s };
        if (POUR_SET.has(next.type) || MANUAL_SET.has(next.type)) {
          next.water = Math.min(3000, round1(next.water * factor));
        }
        if (typeof next.note === 'string' && next.note) {
          next.note = scaleGramText(next.note, factor).slice(0, 1000);
        }
        return next;
      });
    }

    let suffix = '';
    if (tpl.custom46) {
      const tMap = lang === 'en'
        ? { balance: 'Balanced', sweet: 'Sweet', bright: 'Bright' }
        : { balance: '平衡', sweet: '偏甜', bright: '偏酸' };
      const sMap = lang === 'en'
        ? { light: 'Light', standard: 'Std', strong: 'Strong' }
        : { light: '清爽', standard: '標準', strong: '濃郁' };
      suffix = ` (${tMap[tasteMode]}·${sMap[strengthMode]})`;
    }

    const scaledNotes = isDoseScaled ? scaleGramText(String(tpl.notes || ''), factor) : String(tpl.notes || '');

    const r = {
      id: newId(),
      favorite: false,
      name: (tpl.name + suffix).slice(0, 300),
      method: tpl.method,
      dripper: tpl.dripper,
      shape: tpl.shape,
      material: tpl.material,
      filter: tpl.filter || '',
      grinder: '',
      grind: '',
      grindGuide: tpl.grindGuide || '',
      grindGuideEn: tpl.grindGuideEn || '',
      grindMinUm: tpl.grindMinUm,
      grindMaxUm: tpl.grindMaxUm,
      grindLevel: tpl.grindLevel || '',
      grindLevelEn: tpl.grindLevelEn || '',
      dose: targetDose,
      temp: tpl.temp,
      waterSource: tpl.waterSource || '',
      cold: 0,
      ice: 0,
      bean: '',
      roaster: '',
      origin: '',
      process: '',
      roast: tpl.roast || '未填',
      roastDate: '',
      openDate: '',
      notes: scaledNotes.slice(0, 3000),
      steps
    };
    return r;
  }

  const isDrinkRecipe = c => Boolean(c && (c.category === 'drinks' || c.drinkGroup));

  function scaleDrinkIngredients(tpl, targetDose) {
    if (!tpl || !Array.isArray(tpl.drinkIngredients) || !tpl.drinkIngredients.length) return [];
    const baseDose = Number(tpl.dose) || 1;
    const nextDose = (targetDose && Number.isFinite(Number(targetDose)) && Number(targetDose) > 0) ? Number(targetDose) : baseDose;
    const factor = nextDose / baseDose;
    return tpl.drinkIngredients.map(item => {
      const rawAmt = Number(item.amount);
      const hasAmount = Number.isFinite(rawAmt) && rawAmt > 0;
      const scaledAmount = hasAmount ? Math.round(rawAmt * factor * 10) / 10 : 0;
      return {
        ...item,
        amount: scaledAmount
      };
    });
  }

  if (typeof window !== 'undefined') {
    window.CoffeeScaleGramText = scaleGramText;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CHAMPIONS, buildTetsu46Steps, buildRecipeFromTemplate, scaleRecipeToDose, scaleGramText, recipeSums, isDrinkRecipe, scaleDrinkIngredients };
  }

  if (typeof document === 'undefined' || document.getElementById('coffeeChampionDialog')) return;

  const isEn = () => document.documentElement.lang === 'en';
  const L = (zh, en) => (isEn() ? en : zh);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  // Inject Theme-Unified Styles (all 12 themes via CSS custom properties)
  if (!document.getElementById('coffeeChampionStyle')) {
    const style = document.createElement('style');
    style.id = 'coffeeChampionStyle';
    style.textContent = String.raw`
      .champ-trigger-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        background: var(--accent-soft, rgba(200, 138, 75, 0.13)) !important;
        border: 1.5px solid var(--accent-border, rgba(200, 138, 75, 0.42)) !important;
        color: var(--accent, #c88a4b) !important;
        font-weight: 600 !important;
        border-radius: 13px !important;
        padding: 9px 14px !important;
        min-height: 44px;
        transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;
      }
      .champ-trigger-btn:hover {
        background: var(--accent, #c88a4b) !important;
        color: var(--accent-ink, #11100f) !important;
        border-color: var(--accent, #c88a4b) !important;
        box-shadow: var(--card-shadow, none);
      }
      #openChampionLibraryGuide {
        display: flex;
        width: 100%;
        margin: 10px 0 16px !important;
      }
      #coffeeChampionDialog {
        box-sizing: border-box;
        width: min(920px, calc(100% - 24px)) !important;
        max-width: calc(100% - 24px) !important;
        max-height: 90vh;
        overflow-y: auto;
        overscroll-behavior: contain;
        background: var(--bg, #11100f) !important;
        border: 1px solid var(--rule-strong, rgba(239, 234, 225, 0.24)) !important;
        border-radius: 20px !important;
        padding: 18px !important;
        color: var(--ink, #f3efe8) !important;
        box-shadow: var(--card-shadow, 0 20px 56px rgba(0, 0, 0, 0.38));
      }
      #coffeeChampionDialog.is-detail-view {
        padding-bottom: 0 !important;
      }
      #coffeeChampionDialog::backdrop {
        background: var(--backdrop, rgba(8, 7, 6, 0.8));
      }
      .champ-head {
        display: flex;
        flex-wrap: nowrap;
        justify-content: space-between;
        align-items: flex-start;
        gap: 10px;
        margin-bottom: 12px;
        padding-bottom: 10px;
        border-bottom: 1px solid var(--rule, rgba(239, 234, 225, 0.11));
      }
      .champ-head > div {
        min-width: 0;
        flex: 1 1 auto;
      }
      .champ-head > button {
        flex-shrink: 0;
        margin: 0 !important;
        padding: 6px 12px !important;
        min-height: 36px !important;
        font-size: 13.5px !important;
        white-space: nowrap;
      }
      .champ-head h2 {
        margin: 0;
        font-size: 1.25rem;
        color: var(--ink, #f3efe8);
      }
      .champ-controls {
        display: grid;
        gap: 12px;
        margin-bottom: 16px;
      }
      .champ-cats, .champ-dose-bar, .champ-pills {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .champ-pill {
        margin: 0 !important;
        min-height: 36px !important;
        padding: 5px 12px !important;
        font-size: 13.5px !important;
        border-radius: 999px !important;
        background: var(--surface, #171513) !important;
        border: 1px solid var(--rule-strong, rgba(239, 234, 225, 0.24)) !important;
        color: var(--ink-2, #c8c0b4) !important;
      }
      .champ-pill[aria-pressed="true"] {
        background: var(--accent, #c88a4b) !important;
        color: var(--accent-ink, #11100f) !important;
        border-color: var(--accent, #c88a4b) !important;
        font-weight: 700 !important;
        box-shadow: none;
      }
      .champ-dose-wrap {
        background: var(--surface, #171513);
        border: 1px solid var(--rule, rgba(239, 234, 225, 0.11));
        border-radius: 14px;
        padding: 10px 14px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .champ-dose-custom {
        width: 88px !important;
        min-height: 36px !important;
        padding: 4px 10px !important;
        font-size: 14px !important;
        font-family: 'JetBrains Mono', monospace;
      }
      .champ-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
      }
      @media (max-width: 720px) {
        .champ-grid {
          grid-template-columns: 1fr;
        }
      }
      .champ-head-acts {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: nowrap;
        flex-shrink: 0;
      }
      .champ-head-acts button {
        margin: 0 !important;
        padding: 6px 12px !important;
        min-height: 36px !important;
        font-size: 13px !important;
        white-space: nowrap !important;
        flex-shrink: 0;
      }
      @media (max-width: 599px) {
        #coffeeChampionDialog {
          padding: 14px !important;
          border-radius: 16px !important;
        }
        .champ-head {
          flex-direction: column;
          align-items: stretch;
          gap: 8px;
          margin-bottom: 10px;
          padding-bottom: 8px;
        }
        .champ-head h2 {
          font-size: 1.12rem;
          line-height: 1.3;
        }
        .champ-head p {
          display: none;
        }
        .champ-head-acts {
          width: 100%;
          justify-content: flex-end;
        }
        .champ-head-acts button:first-child {
          flex: 1 1 auto;
        }
        .champ-controls {
          gap: 8px;
          margin-bottom: 12px;
        }
        .champ-cats {
          flex-wrap: nowrap;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
          -ms-overflow-style: none;
          padding: 2px 18px 2px 0;
          -webkit-mask-image: linear-gradient(to right, #000 88%, transparent 100%);
          mask-image: linear-gradient(to right, #000 88%, transparent 100%);
        }
        .champ-cats::-webkit-scrollbar {
          display: none;
        }
        .champ-cats .champ-pill {
          flex-shrink: 0;
          white-space: nowrap;
          min-height: 34px !important;
          padding: 4px 10px !important;
          font-size: 13px !important;
        }
        .champ-dose-wrap {
          padding: 8px 10px;
          gap: 6px;
        }
        .champ-card {
          padding: 14px;
        }
      }
      .champ-card {
        background: var(--surface, #171513);
        border: 1px solid var(--rule, rgba(239, 234, 225, 0.11));
        border-radius: 16px;
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .champ-card-top {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 6px;
      }
      .champ-badge {
        display: inline-block;
        font-size: 12px;
        padding: 3px 10px;
        border-radius: 999px;
        background: var(--accent, #c88a4b);
        color: var(--accent-ink, #11100f);
        font-weight: 700;
      }
      .champ-barista {
        font-size: 13px;
        color: var(--ink-2, #c8c0b4);
      }
      .champ-title {
        margin: 0;
        font-size: 1.08rem;
        color: var(--ink, #f3efe8);
        font-weight: 600;
      }
      .champ-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .champ-chip {
        font-size: 12px;
        padding: 3px 8px;
        border-radius: 8px;
        background: var(--surface-2, #1f1c19);
        border: 1px solid var(--rule, rgba(239, 234, 225, 0.11));
        color: var(--ink, #f3efe8);
        font-family: 'JetBrains Mono', 'Noto Sans TC', monospace;
      }
      .champ-chip.scaled {
        background: var(--accent-soft, rgba(200, 138, 75, 0.11));
        border-color: var(--accent-border, rgba(200, 138, 75, 0.42));
        color: var(--accent, #c88a4b);
      }
      .champ-desc {
        margin: 0;
        font-size: 13.5px;
        line-height: 1.55;
        color: var(--ink-2, #c8c0b4);
      }
      .champ-46-box {
        background: var(--surface-2, #1f1c19);
        border: 1px solid var(--rule, rgba(239, 234, 225, 0.11));
        border-radius: 12px;
        padding: 10px;
        display: grid;
        gap: 8px;
      }
      .champ-46-row {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .champ-46-label {
        font-size: 12px;
        color: var(--ink-2, #c8c0b4);
      }
      .champ-steps-details {
        background: var(--surface-2, #1f1c19);
        border: 1px solid var(--rule, rgba(239, 234, 225, 0.11));
        border-radius: 12px;
        padding: 8px 12px;
      }
      .champ-steps-details summary {
        font-size: 13.5px !important;
        margin: 0 !important;
        color: var(--ink, #f3efe8);
      }
      .champ-step-list {
        margin: 8px 0 0;
        padding-left: 18px;
        font-size: 13px;
        line-height: 1.6;
        color: var(--ink-2, #c8c0b4);
      }
      .champ-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: auto;
        padding-top: 6px;
      }
      .champ-detail-actions {
        position: sticky;
        bottom: 0;
        z-index: 4;
        margin: 4px -18px 0 !important;
        padding: 12px 18px calc(14px + env(safe-area-inset-bottom, 0px)) !important;
        background: var(--surface, #171513);
        border-top: 1px solid var(--rule-strong, rgba(239, 234, 225, 0.2));
        box-shadow: 0 -8px 22px rgba(0, 0, 0, 0.24);
      }
      .champ-detail-actions .champ-btn-primary {
        min-height: 44px !important;
        padding: 9px 14px !important;
      }
      .champ-detail-actions .champ-btn-sec {
        min-height: 38px !important;
        padding: 7px 10px !important;
        font-size: 13px !important;
      }
      @media (max-width: 599px) {
        .champ-detail-actions {
          margin: 4px -14px 0 !important;
          padding: 10px 14px calc(12px + env(safe-area-inset-bottom, 0px)) !important;
        }
      }
      .champ-btn-primary {
        flex: 1 1 100%;
        margin: 0 !important;
        background: var(--accent, #c88a4b) !important;
        color: var(--accent-ink, #11100f) !important;
        border-color: var(--accent, #c88a4b) !important;
        font-weight: 700 !important;
      }
      .champ-btn-sec {
        flex: 1 1 calc(50% - 4px);
        margin: 0 !important;
        font-size: 13.5px !important;
        background: var(--surface, #171513);
        border: 1px solid var(--rule-strong, rgba(239, 234, 225, 0.24));
        color: var(--ink, #f3efe8);
      }
      .champ-card-clickable {
        cursor: pointer;
        transition: border-color 0.16s ease, background 0.16s ease, transform 0.12s ease;
      }
      .champ-card-clickable:hover,
      .champ-card-clickable:focus-visible {
        border-color: var(--accent-border, rgba(200, 138, 75, 0.42)) !important;
        background: var(--surface-2, #1f1c19);
        outline: none;
      }
      .champ-desc-clamp {
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .champ-card-cue {
        margin-top: auto;
        padding-top: 4px;
        font-size: 13px;
        font-weight: 600;
        color: var(--accent, #c88a4b);
        text-align: right;
      }
      .champ-detail {
        display: grid;
        gap: 14px;
      }
      .champ-detail-nav {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding-bottom: 10px;
        border-bottom: 1px solid var(--rule, rgba(239, 234, 225, 0.11));
      }
      .champ-detail-nav button {
        margin: 0 !important;
        min-height: 38px !important;
        padding: 6px 12px !important;
        font-size: 13.5px !important;
      }
      .champ-metrics {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
      }
      .champ-metric {
        background: var(--surface, #171513);
        border: 1px solid var(--rule, rgba(239, 234, 225, 0.11));
        border-radius: 12px;
        padding: 10px 8px;
        text-align: center;
      }
      .champ-metric span {
        display: block;
        font-size: 12px;
        color: var(--ink-2, #c8c0b4);
      }
      .champ-metric strong {
        display: block;
        margin-top: 4px;
        font-size: 18px;
        font-family: 'JetBrains Mono', monospace;
        color: var(--accent, #c88a4b);
      }
      @media (max-width: 520px) {
        .champ-metrics {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .champ-detail-box {
        background: var(--surface, #171513);
        border: 1px solid var(--rule, rgba(239, 234, 225, 0.11));
        border-radius: 14px;
        padding: 12px 14px;
      }
      .champ-detail-box h4 {
        margin: 0 0 8px;
        font-size: 14.5px;
        color: var(--accent, #c88a4b);
      }
      .champ-detail-steps {
        margin: 0;
        padding: 0;
        list-style: none;
        display: grid;
        gap: 8px;
      }
      .champ-detail-step {
        background: var(--surface-2, #1f1c19);
        border: 1px solid var(--rule, rgba(239, 234, 225, 0.11));
        border-radius: 10px;
        padding: 10px 12px;
        font-size: 13.5px;
        line-height: 1.55;
      }
      .champ-detail-step-head {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 6px;
        font-weight: 600;
        color: var(--ink, #f3efe8);
        margin-bottom: 3px;
      }
      .champ-detail-step-time {
        font-family: 'JetBrains Mono', monospace;
        font-size: 12.5px;
        color: var(--accent, #c88a4b);
      }
      .champ-detail-step-note {
        color: var(--ink-2, #c8c0b4);
        font-size: 13px;
      }
      .champ-filter-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }
      .champ-search-input {
        flex: 1 1 220px;
        min-height: 38px !important;
        padding: 6px 12px !important;
        font-size: 13.5px !important;
        border-radius: 10px !important;
      }
      .champ-grinder-select {
        flex: 0 1 260px;
        min-height: 38px !important;
        padding: 6px 10px !important;
        font-size: 13.5px !important;
        border-radius: 10px !important;
      }
      .champ-drippers {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .champ-count-note {
        font-size: 12.5px;
        color: var(--ink-2, #c8c0b4);
        margin: 0;
      }
      .champ-empty {
        grid-column: 1 / -1;
        text-align: center;
        padding: 28px 14px;
        border-radius: 14px;
        border: 1px dashed var(--rule-strong, rgba(239, 234, 225, 0.24));
        color: var(--ink-2, #c8c0b4);
        font-size: 14px;
      }
      .champ-detail-head-row {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
      }
      .champ-detail-head-row h4 {
        margin: 0 !important;
      }
      .champ-select-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      @media (max-width: 520px) {
        .champ-select-row {
          grid-template-columns: 1fr;
        }
      }
      .champ-select-row select {
        width: 100% !important;
        max-width: none !important;
      }
      .champ-count-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .champ-reset-filter {
        margin: 0 !important;
        min-height: 28px !important;
        padding: 2px 10px !important;
        font-size: 12px !important;
        background: var(--surface, #171513);
        border: 1px solid var(--rule-strong, rgba(239, 234, 225, 0.24));
        color: var(--ink, #f3efe8);
      }
      .champ-star-btn {
        display: inline-flex !important;
        align-items: center;
        justify-content: center;
        gap: 4px;
        min-width: 34px !important;
        min-height: 34px !important;
        padding: 4px 8px !important;
        margin: 0 0 0 auto !important;
        border-radius: 6px !important;
        background: transparent !important;
        border: 1px solid var(--rule, rgba(239, 234, 225, 0.16)) !important;
        color: var(--ink-2, #c8c0b4) !important;
        font-size: 12.5px !important;
        line-height: 1 !important;
        cursor: pointer;
        flex-shrink: 0;
        transition: transform 140ms cubic-bezier(0.23, 1, 0.32, 1), color 150ms ease, border-color 150ms ease, background-color 150ms ease;
      }
      .champ-star-btn:active {
        transform: scale(0.92);
      }
      .champ-star-btn[aria-pressed="true"] {
        color: var(--accent, #c88a4b) !important;
        border-color: var(--accent-border, rgba(200, 138, 75, 0.42)) !important;
        background: var(--accent-soft, rgba(200, 138, 75, 0.11)) !important;
        font-weight: 600;
      }
      .champ-star-btn svg {
        width: 15px;
        height: 15px;
        display: block;
        flex-shrink: 0;
      }
      .champ-subcats {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        padding: 6px 0 2px;
        border-top: 1px solid var(--rule, rgba(239, 234, 225, 0.11));
      }
      .champ-subcats .champ-pill {
        min-height: 30px !important;
        padding: 3px 11px !important;
        font-size: 12.5px !important;
      }
      .champ-ing-list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 6px;
      }
      .champ-ing-item {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 10px;
        padding: 6px 10px;
        border-radius: 8px;
        background: var(--surface-2, #1f1c19);
        border: 1px solid var(--rule, rgba(239, 234, 225, 0.11));
        font-size: 13px;
      }
      .champ-ing-name {
        color: var(--ink, #f3efe8);
      }
      .champ-ing-note {
        color: var(--ink-2, #c8c0b4);
        font-size: 11.5px;
        margin-left: 6px;
      }
      .champ-ing-amt {
        color: var(--accent, #c88a4b);
        font-weight: 600;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .champ-source-line {
        margin: 8px 0 0;
        font-size: 12px;
        color: var(--ink-3, #9e9488);
      }
    `;
    document.head.append(style);
  }

  const CHAMP_FAV_KEY = 'yiyu-coffee-champ-favorites';
  function loadChampFavs() {
    try {
      const raw = localStorage.getItem(CHAMP_FAV_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr.filter(x => typeof x === 'string') : []);
    } catch (e) {
      return new Set();
    }
  }
  const champFavs = loadChampFavs();
  function saveChampFavs() {
    try { localStorage.setItem(CHAMP_FAV_KEY, JSON.stringify([...champFavs])); } catch (e) {}
  }
  function isChampFav(id) {
    return champFavs.has(id);
  }
  function toggleChampFav(id) {
    if (champFavs.has(id)) champFavs.delete(id);
    else champFavs.add(id);
    saveChampFavs();
    return champFavs.has(id);
  }
  const STAR_OUTLINE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
  const STAR_FILLED_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

  let activeCategory = 'all';
  let activeDrinkGroup = 'all';
  let activeDripper = 'all';
  let activeDoseBand = 'all';
  let searchQuery = '';
  let champPageLimit = 36;
  let activeRecipeId = null;
  let listScrollTop = 0;
  let targetDose = null;
  let tetsuTaste = 'balance';
  let tetsuStrength = 'standard';

  const dialog = document.createElement('dialog');
  dialog.id = 'coffeeChampionDialog';
  dialog.setAttribute('data-coffee-user-text', 'true');
  document.body.append(dialog);

  const isIcedRecipe = c => c.category === 'iced' || /冰|iced/i.test(`${c.title} ${c.titleEn}`);
  const isSwitchRecipe = c => /switch/i.test(`${c.dripper || ''} ${c.title || ''} ${c.titleEn || ''}`);
  const catCount = id => (
    id === 'all' ? CHAMPIONS.length
      : id === 'favorites' ? CHAMPIONS.filter(c => isChampFav(c.id)).length
        : id === 'switch' ? CHAMPIONS.filter(isSwitchRecipe).length
          : id === 'iced' ? CHAMPIONS.filter(isIcedRecipe).length
            : id === 'drinks' ? CHAMPIONS.filter(isDrinkRecipe).length
              : CHAMPIONS.filter(c => c.category === id).length
  );
  function getCats() {
    return [
      { id: 'all', zh: `全部 (${catCount('all')})`, en: `All (${catCount('all')})` },
      { id: 'favorites', zh: `★ 常用 (${catCount('favorites')})`, en: `★ Favorites (${catCount('favorites')})` },
      { id: 'wbrc', zh: `世界冠軍 (${catCount('wbrc')})`, en: `WBrC (${catCount('wbrc')})` },
      { id: 'masters', zh: `名家經典 (${catCount('masters')})`, en: `Masters (${catCount('masters')})` },
      { id: 'switch', zh: `Switch (${catCount('switch')})`, en: `Switch (${catCount('switch')})` },
      { id: 'iced', zh: `冰沖／冰飲 (${catCount('iced')})`, en: `Iced (${catCount('iced')})` },
      { id: 'drinks', zh: `咖啡調飲 (${catCount('drinks')})`, en: `Drinks (${catCount('drinks')})` }
    ];
  }

  function ownedDrippers() {
    try {
      const items = (typeof db !== 'undefined' && db && db.equipment && Array.isArray(db.equipment.items)) ? db.equipment.items : [];
      return items.filter(x => x.type === 'dripper' && x.active !== false);
    } catch (e) {
      return [];
    }
  }

  function matchMyDrippers(c) {
    const owned = ownedDrippers();
    if (!owned.length) return true;
    return owned.some(eq => {
      const hay = `${eq.name || ''} ${eq.brand || ''} ${eq.model || ''}`.toLowerCase();
      if (/aeropress|愛樂壓/i.test(hay)) return c.method === '愛樂壓';
      if (/phin|越式|越南/i.test(hay)) return c.method === '越南滴濾壺';
      if (/switch|clever|聰明/i.test(hay) || eq.shape === '浸泡／閥門式') return c.method === '浸泡式';
      if (/kono|melitta|nel|法蘭絨|pegasus|101|102/i.test(hay) || eq.shape === '梯形') return /kono|nel|法蘭絨|melitta/i.test(c.dripper) || c.shape === '梯形';
      if (/orea|kalita|april|b75|stagg|solo/i.test(hay) || eq.shape === '平底') return /orea|kalita|april|solo/i.test(c.dripper) || c.shape === '平底';
      if (/v60|origami|deep 27|flower|星芒|ct62|driver|chemex|mugen|suiren|睡蓮/i.test(hay) || eq.shape === '錐形') return /v60|origami/i.test(c.dripper);
      return false;
    });
  }

  const DRIPPERS = [
    { id: 'all', group: 'top', zh: '全部器具', en: 'All brewers', match: () => true },
    { id: 'mine', group: 'top', zh: '★ 只看我的器具', en: '★ My brewers only', match: matchMyDrippers },
    { id: 'brand-hario', group: 'brand', zh: 'HARIO（V60 / NEO / 睡蓮 / Switch / Mugen）', en: 'HARIO (V60 / NEO / Suiren / Switch / Mugen)', match: c => /hario|v60|switch|mugen|neo|suiren|睡蓮/i.test(c.dripper) },
    { id: 'brand-switch', group: 'brand', zh: 'HARIO Switch 浸漬濾杯', en: 'HARIO Switch', match: isSwitchRecipe },
    { id: 'brand-cafec', group: 'brand', zh: 'CAFEC（花瓣 / Deep 27）', en: 'CAFEC (Flower / Deep 27)', match: c => /cafec|flower|deep 27/i.test(c.dripper) },
    { id: 'brand-kalita', group: 'brand', zh: 'Kalita（Wave 155 / 185）', en: 'Kalita (Wave 155 / 185)', match: c => /kalita/i.test(c.dripper) },
    { id: 'brand-origami', group: 'brand', zh: 'ORIGAMI 摺紙濾杯', en: 'ORIGAMI Dripper', match: c => /origami/i.test(c.dripper) },
    { id: 'brand-orea', group: 'brand', zh: 'OREA', en: 'OREA', match: c => /orea/i.test(c.dripper) },
    { id: 'brand-april', group: 'brand', zh: 'April', en: 'April', match: c => /april/i.test(c.dripper) },
    { id: 'brand-timemore', group: 'brand', zh: 'TIMEMORE 泰摩（B75 / 冰瞳）', en: 'TIMEMORE (B75 / Crystal Eye)', match: c => /timemore|b75/i.test(c.dripper) },
    { id: 'brand-kono', group: 'brand', zh: 'KONO 名門濾杯', en: 'KONO', match: c => /kono/i.test(c.dripper) },
    { id: 'brand-aeropress', group: 'brand', zh: 'AeroPress 愛樂壓', en: 'AeroPress', match: c => c.method === '愛樂壓' || /aeropress/i.test(c.dripper) },
    { id: 'brand-other', group: 'brand', zh: '其他品牌（Clever / Chemex / 法壓 / Phin）', en: 'Other (Clever / Chemex / Press / Phin)', match: c => /clever|chemex|melitta|nel|法蘭絨|法壓|french press|phin|stagg|fellow|solo|星芒|ct62/i.test(c.dripper) || c.method === '越南滴濾壺' },
    { id: 'v60', group: 'style', zh: '錐形濾杯（通用）', en: 'Conical (all)', match: c => /v60|origami|deep 27|flower|星芒|ct62|mugen|chemex/i.test(c.dripper) || c.shape === '錐形' },
    { id: 'flat', group: 'style', zh: '平底濾杯（通用）', en: 'Flat-Bottom (all)', match: c => /orea|kalita|april|solo|b75|stagg/i.test(c.dripper) || c.shape === '平底' },
    { id: 'switch', group: 'style', zh: '浸泡／閥門式', en: 'Immersion / Valve', match: c => c.method === '浸泡式' },
    { id: 'classic', group: 'style', zh: '梯形／法蘭絨', en: 'Trapezoid / Nel', match: c => /kono|nel|法蘭絨|melitta/i.test(c.dripper) || c.shape === '梯形' },
    { id: 'aeropress', group: 'style', zh: '愛樂壓', en: 'AeroPress', match: c => c.method === '愛樂壓' },
    { id: 'phin', group: 'style', zh: '越式滴濾壺 Phin', en: 'Phin', match: c => c.method === '越南滴濾壺' }
  ];

  const EN_DRIPPER_MAP = {
    'Clever 聰明濾杯': 'Clever Dripper',
    'KONO 名門濾杯': 'KONO Meimon',
    'KONO 名門濾杯 MDN-21': 'KONO Meimon MDN-21',
    'Melitta 梯形濾杯': 'Melitta Wedge',
    '法蘭絨濾布 Nel Drip': 'Nel Drip (Flannel)',
    '越南滴濾壺 Phin': 'Vietnamese Phin',
    'Solo 平底濾杯': 'Solo Flat-Bottom',
    'CAFEC Flower 花瓣濾杯': 'CAFEC Flower Dripper',
    'Timemore B75 冰瞳平底': 'Timemore B75',
    'HARIO Mugen 無限濾杯': 'HARIO Mugen',
    'Chemex 經典手沖壺': 'Chemex',
    '星芒濾杯 M1': 'Starry M1 Dripper',
    'CT62 濾杯': 'CT62 Dripper',
    'AeroPress 愛樂壓': 'AeroPress',
    '法式濾壓壺 French Press': 'French Press'
  };
  const EN_ROAST_MAP = {
    '淺焙': 'Light',
    '中淺焙': 'Medium-Light',
    '中焙': 'Medium',
    '中深焙': 'Medium-Dark',
    '深焙': 'Dark'
  };
  const EN_GRINDER_MAP = {
    'feima-600n': 'Yang Chia / Feima 600N',
    'feima-610n': 'Feima 610N (Ghost Burr)',
    'feima-cm300au': 'Feiying CM-300AU',
    'fuji-r220': 'Fuji Royal R-220 (Ghost Burr)'
  };
  const EN_STEP_TYPE_MAP = {
    '悶蒸注水': 'Bloom pour',
    '注水': 'Pour',
    '等待／斷水': 'Wait / pause pouring',
    '攪拌／繞圈': 'Stir / swirl',
    '下壓': 'Press',
    '開關閥門': 'Operate valve',
    '滴濾／等待完成': 'Drawdown / finish',
    '繞圈注水': 'Circle pour',
    '中心注水': 'Center pour',
    '攪拌': 'Stir',
    '後加水（bypass）': 'Bypass water',
    '後加冰塊': 'Add ice'
  };
  function displayDripper(raw, en) {
    if (!en || !raw) return raw;
    return EN_DRIPPER_MAP[raw] || raw;
  }
  function displayRoast(raw, en) {
    if (!en || !raw) return raw;
    return EN_ROAST_MAP[raw] || raw;
  }
  function displayGrinderName(g, en) {
    if (!g) return '';
    if (!en) return g.name;
    return EN_GRINDER_MAP[g.id] || g.name;
  }

  function grinderGuideLine(tpl, en, compact) {
    const api = typeof window !== 'undefined' ? window.CoffeeGrinderGuide : null;
    if (api) return api.formatGrindGuide(tpl, { lang: en ? 'en' : 'zh-Hant', compact });
    return en ? tpl.grindGuideEn : tpl.grindGuide;
  }

  function makeGrinderSelect(id, en, onSelect) {
    const api = typeof window !== 'undefined' ? window.CoffeeGrinderGuide : null;
    if (!api) return null;
    const sel = document.createElement('select');
    sel.id = id;
    sel.className = 'champ-grinder-select';
    sel.setAttribute('aria-label', en ? 'Select grinder for calibration' : '選擇換算磨豆機');
    const currentId = api.getPreferredGrinderId();
    for (const g of api.GRINDERS) {
      const opt = document.createElement('option');
      opt.value = g.id;
      opt.textContent = (en ? 'Grinder: ' : '磨豆機：') + displayGrinderName(g, en);
      if (g.id === currentId) opt.selected = true;
      sel.append(opt);
    }
    sel.onchange = () => {
      api.setPreferredGrinderId(sel.value);
      if (typeof onSelect === 'function') onSelect();
    };
    return sel;
  }

  function filteredRecipes() {
    const dripperRule = DRIPPERS.find(d => d.id === activeDripper) || DRIPPERS[0];
    const qRaw = searchQuery.trim().toLowerCase();
    const qNorm = qRaw.replace(/46/g, '4:6').replace(/10段/g, '十段');
    return CHAMPIONS.filter(c => {
      if (activeCategory === 'favorites' && !isChampFav(c.id)) return false;
      if (activeCategory === 'switch' && !isSwitchRecipe(c)) return false;
      if (activeCategory === 'iced' && !isIcedRecipe(c)) return false;
      if (activeCategory === 'drinks') {
        if (!isDrinkRecipe(c)) return false;
        if (activeDrinkGroup !== 'all' && c.drinkGroup !== activeDrinkGroup) return false;
      } else if (activeCategory !== 'all' && activeCategory !== 'favorites' && activeCategory !== 'switch' && activeCategory !== 'iced' && c.category !== activeCategory) {
        return false;
      }
      if (!dripperRule.match(c)) return false;
      if (!qRaw) return true;
      const ingText = Array.isArray(c.drinkIngredients) ? c.drinkIngredients.map(i => `${i.name || ''} ${i.nameEn || ''}`).join(' ') : '';
      const hay = [c.name, c.title, c.titleEn, c.barista, c.baristaEn, c.dripper, c.filter, c.method, c.shape, c.roast, c.grindLevel, c.waterSource, c.summary, c.summaryEn, c.notes, c.badge, c.badgeEn, c.source || '', ingText].join(' ').toLowerCase();
      return hay.includes(qRaw) || (qNorm !== qRaw && hay.includes(qNorm));
    }).sort((a, b) => Number(isChampFav(b.id)) - Number(isChampFav(a.id)));
  }

  function stageDraftRecipe(r) {
    if (typeof run !== 'undefined' && run) {
      if (typeof msg === 'function') msg(L('請先重設計時', 'Reset the timer first'));
      return false;
    }
    const addBtn = document.getElementById('add');
    if (!addBtn || typeof window.sample !== 'function') {
      return false;
    }
    const origSample = window.sample;
    window.sample = () => copy(r);
    try {
      addBtn.click();
    } finally {
      window.sample = origSample;
    }
    // If recipe-draft-fix reused an existing 'pour' draft slot, push r into the form & draft map:
    const nameInput = document.getElementById('name');
    const doseEl = document.getElementById('dose');
    const recipesSel = document.getElementById('recipes');
    const stepBoxCount = document.querySelectorAll('#steps > .box').length;
    const firstWater = Number(document.getElementById('sw0')?.value);
    const expectedFirstWater = r.steps[0] ? Number(r.steps[0].water) : NaN;
    const tempEl = document.getElementById('temp');
    const notesEl = document.getElementById('notes');
    if (
      nameInput &&
      recipesSel &&
      typeof fill === 'function' &&
      (
        nameInput.value !== r.name ||
        (doseEl && Number(doseEl.value) !== r.dose) ||
        (tempEl && Number(tempEl.value) !== r.temp) ||
        (notesEl && notesEl.value !== r.notes) ||
        stepBoxCount !== r.steps.length ||
        firstWater !== expectedFirstWater
      )
    ) {
      const targetId = typeof selected !== 'undefined' ? selected : recipesSel.value;
      const nextDraft = copy(r);
      nextDraft.id = targetId;
      fill(nextDraft);
      if (typeof recipesSel.onchange === 'function') {
        recipesSel.onchange({ target: { value: targetId } });
      }
    }
    if (typeof render === 'function') {
      try { render(); } catch (e) {}
    }
    return true;
  }

  function brewNow(r) {
    if (!stageDraftRecipe(r)) return;
    dialog.close();
    const brewTab = document.querySelector('nav button[data-tab="brew"]');
    if (brewTab) brewTab.click();
    if (typeof window.CoffeeScheduleVisualSync === 'function') {
      try { window.CoffeeScheduleVisualSync(true); } catch (e) {}
    }
    const triggerStart = () => {
      const studioStart = document.getElementById('cvStudioStartBtn');
      if (studioStart) {
        studioStart.click();
        return;
      }
      const recipesSel = document.getElementById('recipes');
      if (recipesSel && typeof recipesSel.onchange === 'function') {
        recipesSel.onchange({ target: { value: recipesSel.value } });
      }
      const enterGuide = document.getElementById('coffeeEnterGuide');
      if (enterGuide) {
        enterGuide.click();
      } else {
        const guideTab = document.querySelector('nav button[data-tab="guide"]');
        if (guideTab) guideTab.click();
      }
    };
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => setTimeout(triggerStart, 0));
    } else {
      setTimeout(triggerStart, 0);
    }
    if (typeof msg === 'function') {
      msg(L(`已帶入「${r.name}」至引導沖煮，準備倒數計時`, `Loaded "${r.name}" into Guided Brewing`));
    }
  }

  function loadToStudio(r) {
    if (!stageDraftRecipe(r)) return;
    dialog.close();
    const brewTab = document.querySelector('nav button[data-tab="brew"]');
    if (brewTab) brewTab.click();
    const panel = document.getElementById('coffeeRecipePanel');
    if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (typeof msg === 'function') {
      msg(L(`已載入「${r.name}」至沖煮台，可微調參數或點「編輯」另存配方`, `Loaded "${r.name}" into Brew Studio`));
    }
  }

  function saveToMyRecipes(r) {
    if (typeof db === 'undefined' || !Array.isArray(db.recipes)) return;
    if (db.recipes.length >= 500) {
      if (typeof msg === 'function') msg(L('配方已達上限', 'Recipe limit reached'));
      return;
    }
    const item = copy(r);
    const baseName = item.name;
    let uniqueName = baseName;
    let idx = 2;
    while (db.recipes.some(x => x.name === uniqueName)) {
      uniqueName = `${baseName.slice(0, 280)}（${idx++}）`;
    }
    item.name = uniqueName;
    if (typeof vr === 'function' && !vr(item)) {
      if (typeof msg === 'function') msg(L('配方格式驗證未通過', 'Recipe failed validation'));
      return;
    }
    db.recipes.push(item);
    if (typeof selected !== 'undefined') selected = item.id;
    const ok = typeof save === 'function' ? save() : true;
    if (typeof load === 'function') load();
    dialog.close();
    if (typeof msg === 'function') {
      msg(ok
        ? L(`已存入我的配方：${item.name}`, `Saved to your recipes: ${item.name}`)
        : L('目前僅暫存於記憶體，請備份', 'Saved in memory only; back up data'));
    }
  }

  function fmtSec(sec) {
    const s = Math.max(0, Math.round(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${String(rem).padStart(2, '0')}`;
  }

  function renderDetailView(tpl, en) {
    const built = buildRecipeFromTemplate(tpl, {
      lang: en ? 'en' : 'zh-Hant',
      targetDose,
      tasteMode: tetsuTaste,
      strengthMode: tetsuStrength
    });
    const sums = recipeSums(built);
    const isScaled = Math.abs(built.dose - tpl.dose) > 1e-6;
    const ratio = built.dose > 0 ? (sums.brewWater / built.dose).toFixed(1) : '—';

    const wrap = document.createElement('div');
    wrap.className = 'champ-detail';

    // Top Nav: Back to List + Close
    const nav = document.createElement('div');
    nav.className = 'champ-detail-nav';
    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.textContent = en ? '← Back to recipes' : '← 返回配方清單';
    backBtn.onclick = () => {
      activeRecipeId = null;
      targetDose = null;
      renderDialogContent();
      dialog.scrollTop = listScrollTop;
    };
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = en ? 'Close' : '關閉';
    closeBtn.onclick = () => dialog.close();
    const detailStarBtn = document.createElement('button');
    detailStarBtn.type = 'button';
    detailStarBtn.className = 'champ-star-btn';
    const starredDetail = isChampFav(tpl.id);
    detailStarBtn.setAttribute('aria-pressed', String(starredDetail));
    detailStarBtn.setAttribute('aria-label', starredDetail ? (en ? 'Remove from favorites' : '取消常用星號') : (en ? 'Add to favorites' : '加入常用星號'));
    detailStarBtn.innerHTML = `${starredDetail ? STAR_FILLED_SVG : STAR_OUTLINE_SVG}<span>${starredDetail ? (en ? 'Starred' : '已設常用') : (en ? 'Star' : '設為常用')}</span>`;
    detailStarBtn.onclick = () => {
      const nowStar = toggleChampFav(tpl.id);
      if (typeof msg === 'function') msg(nowStar ? L('已加入常用配方 ★', 'Added to favorites ★') : L('已取消常用配方', 'Removed from favorites'));
      renderDialogContent();
    };
    nav.append(backBtn, detailStarBtn, closeBtn);
    wrap.append(nav);

    // Header: Badge + Barista + Title + Summary
    const top = document.createElement('div');
    top.className = 'champ-card-top';
    top.innerHTML = `
      <span class="champ-badge">${esc(en ? tpl.badgeEn : tpl.badge)}</span>
      <span class="champ-barista">${esc(en ? tpl.baristaEn : tpl.barista)}</span>
    `;
    const h2 = document.createElement('h2');
    h2.style.margin = '0';
    h2.style.fontSize = '1.3rem';
    h2.textContent = en ? tpl.titleEn : tpl.title;
    const summaryP = document.createElement('p');
    summaryP.className = 'champ-desc';
    const rawSummary = en ? tpl.summaryEn : tpl.summary;
    summaryP.textContent = isScaled ? scaleGramText(rawSummary, built.dose / tpl.dose) : rawSummary;
    wrap.append(top, h2, summaryP);

    // 4-tile Core Metrics Grid
    const metrics = document.createElement('div');
    metrics.className = 'champ-metrics';
    for (const [k, v] of [
      [en ? 'Coffee' : '粉量', `${built.dose} g`],
      [en ? `Water (1:${ratio})` : `萃取水 (1:${ratio})`, `${sums.brewWater} g`],
      [en ? 'Temp' : '水溫', `${built.temp}°C`],
      [en ? 'Time' : '預計時間', fmtSec(sums.totalSec)]
    ]) {
      const box = document.createElement('div');
      box.className = 'champ-metric';
      box.innerHTML = `<span>${esc(k)}</span><strong>${esc(v)}</strong>`;
      metrics.append(box);
    }
    wrap.append(metrics);

    // Gear & Grind Card
    const gearBox = document.createElement('div');
    gearBox.className = 'champ-detail-box';
    const gearHead = document.createElement('div');
    gearHead.className = 'champ-detail-head-row';
    const gearTitle = document.createElement('h4');
    gearTitle.textContent = en ? 'Equipment & Recommended Grind' : '器材與推薦研磨';
    gearHead.append(gearTitle);
    const detailGrinderSel = makeGrinderSelect('champDetailGrinderSelect', en, () => renderDialogContent());
    if (detailGrinderSel) gearHead.append(detailGrinderSel);
    const gearMeta = document.createElement('div');
    gearMeta.className = 'champ-meta';
    const gearChips = [
      `<span class="champ-chip">${esc(displayDripper(built.dripper, en))}</span>`,
      built.filter && !en ? `<span class="champ-chip">${esc(built.filter)}</span>` : '',
      built.roast && built.roast !== '未填' ? `<span class="champ-chip">${esc(displayRoast(built.roast, en))}</span>` : '',
      `<span class="champ-chip scaled">${esc(grinderGuideLine(tpl, en, false))}</span>`
    ].filter(Boolean);
    if (sums.postIce > 0) gearChips.push(`<span class="champ-chip scaled">+${sums.postIce}g ${en ? 'Ice' : '冰塊'}</span>`);
    if (sums.postWater > 0) gearChips.push(`<span class="champ-chip scaled">+${sums.postWater}g Bypass</span>`);
    if (isScaled) gearChips.push(`<span class="champ-chip scaled">${en ? `Scaled from ${tpl.dose}g` : `原 ${tpl.dose}g 已換算`}</span>`);
    gearMeta.innerHTML = gearChips.join('');
    gearBox.append(gearHead, gearMeta);
    if (tpl.source) {
      const srcP = document.createElement('p');
      srcP.className = 'champ-source-line';
      srcP.textContent = (en ? 'Source: ' : '資料來源：') + tpl.source;
      gearBox.append(srcP);
    }
    wrap.append(gearBox);

    // Drink Ingredients Card (auto-scaled with targetDose)
    const scaledIngs = scaleDrinkIngredients(tpl, built.dose);
    if (scaledIngs.length > 0) {
      const ingBox = document.createElement('div');
      ingBox.className = 'champ-detail-box';
      const ingTitle = document.createElement('h4');
      ingTitle.textContent = en
        ? `Drink Ingredients${isScaled ? ` (scaled to ${built.dose}g)` : ''}`
        : `調飲材料清單${isScaled ? `（已隨 ${built.dose}g 粉量換算）` : '（隨目標粉量自動換算）'}`;
      const ingUl = document.createElement('ul');
      ingUl.className = 'champ-ing-list';
      for (const item of scaledIngs) {
        const li = document.createElement('li');
        li.className = 'champ-ing-item';
        const nameText = en ? (item.nameEn || item.name) : item.name;
        const noteText = en ? (item.noteEn || item.note || '') : (item.note || '');
        const amtText = item.amount > 0
          ? `${item.amount}${item.unit || 'g'}`
          : (noteText || (en ? 'to taste' : '適量'));
        const showSubNote = item.amount > 0 && noteText;
        li.innerHTML = `<span class="champ-ing-name">${esc(nameText)}${showSubNote ? `<span class="champ-ing-note">(${esc(noteText)})</span>` : ''}</span><span class="champ-ing-amt">${esc(amtText)}</span>`;
        ingUl.append(li);
      }
      ingBox.append(ingTitle, ingUl);
      wrap.append(ingBox);
    }

    // Dose Scaler
    const doseWrap = document.createElement('div');
    doseWrap.className = 'champ-dose-wrap';
    const doseLabel = document.createElement('span');
    doseLabel.style.fontSize = '13.5px';
    doseLabel.style.color = 'var(--ink, #f3efe8)';
    doseLabel.textContent = en ? 'Scale Coffee Dose:' : '目標粉量（自動換算水量）：';
    const doseBar = document.createElement('div');
    doseBar.className = 'champ-dose-bar';
    const dosePresets = [null, ...[12, 15, 18, 20, 25].filter(v => Math.abs(v - Number(tpl.dose)) > 1e-6)];
    for (const val of dosePresets) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'champ-pill';
      b.setAttribute('aria-pressed', String(targetDose === val));
      b.textContent = val === null ? (en ? `Original (${tpl.dose}g)` : `原配方 (${tpl.dose}g)`) : `${val}g`;
      b.onclick = () => {
        targetDose = val;
        renderDialogContent();
      };
      doseBar.append(b);
    }
    const customInput = document.createElement('input');
    customInput.type = 'number';
    customInput.min = '5';
    customInput.max = '100';
    customInput.step = '0.5';
    customInput.placeholder = en ? 'Custom g' : '自訂 g';
    customInput.className = 'champ-dose-custom';
    customInput.value = targetDose && ![12, 15, 18, 20, 25].includes(targetDose) ? String(targetDose) : '';
    customInput.onchange = () => {
      const v = Number(customInput.value);
      targetDose = Number.isFinite(v) && v >= 5 && v <= 100 ? v : null;
      renderDialogContent();
    };
    doseBar.append(customInput);
    doseWrap.append(doseLabel, doseBar);
    wrap.append(doseWrap);

    // Tetsu 4:6 Customizer Controls
    if (tpl.custom46) {
      const box46 = document.createElement('div');
      box46.className = 'champ-46-box';
      const r1 = document.createElement('div');
      r1.className = 'champ-46-row';
      const l1 = document.createElement('span');
      l1.className = 'champ-46-label';
      l1.textContent = en ? 'First 40% (Acidity / Sweetness balance):' : '前 40% 兩段比例（決定甜酸走向）：';
      const p1 = document.createElement('div');
      p1.className = 'champ-pills';
      for (const [id, zhLabel, enLabel] of [
        ['balance', '標準平衡 (5:5)', 'Balanced (5:5)'],
        ['sweet', '偏甜飽滿 (5:7)', 'Sweeter (5:7)'],
        ['bright', '偏酸明亮 (7:5)', 'Brighter (7:5)']
      ]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'champ-pill';
        b.setAttribute('aria-pressed', String(tetsuTaste === id));
        b.textContent = en ? enLabel : zhLabel;
        b.onclick = () => {
          tetsuTaste = id;
          renderDialogContent();
        };
        p1.append(b);
      }
      r1.append(l1, p1);

      const r2 = document.createElement('div');
      r2.className = 'champ-46-row';
      const l2 = document.createElement('span');
      l2.className = 'champ-46-label';
      l2.textContent = en ? 'Remaining 60% (Strength / Body pours):' : '後 60% 注水段數（決定濃度厚薄）：';
      const p2 = document.createElement('div');
      p2.className = 'champ-pills';
      for (const [id, zhLabel, enLabel] of [
        ['light', '清爽 (2段)', 'Light (2 pours)'],
        ['standard', '標準 (3段)', 'Standard (3 pours)'],
        ['strong', '濃郁 (4段)', 'Strong (4 pours)']
      ]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'champ-pill';
        b.setAttribute('aria-pressed', String(tetsuStrength === id));
        b.textContent = en ? enLabel : zhLabel;
        b.onclick = () => {
          tetsuStrength = id;
          renderDialogContent();
        };
        p2.append(b);
      }
      r2.append(l2, p2);
      box46.append(r1, r2);
      wrap.append(box46);
    }

    // Brewing Tips
    if (built.notes) {
      const notesBox = document.createElement('div');
      notesBox.className = 'champ-detail-box';
      notesBox.innerHTML = `<h4>${en ? 'Brewing Notes & Tips' : '沖煮要點'}</h4><p class="champ-desc" style="margin:0">${esc(built.notes)}</p>`;
      wrap.append(notesBox);
    }

    // Expanded Full Step Timeline
    const stepsBox = document.createElement('div');
    stepsBox.className = 'champ-detail-box';
    const stepsTitle = document.createElement('h4');
    stepsTitle.textContent = en
      ? `Brewing Steps (${built.steps.length} steps · ${sums.pours} pours · ${sums.brewWater}g)`
      : `完整沖煮步驟（共 ${built.steps.length} 段 · ${sums.pours} 段注水 · ${sums.brewWater}g）`;
    const ul = document.createElement('ol');
    ul.className = 'champ-detail-steps';
    let cum = 0;
    let elapsed = 0;
    built.steps.forEach((st, idx) => {
      const li = document.createElement('li');
      li.className = 'champ-detail-step';
      const isManual = MANUAL_SET.has(st.type);
      if (POUR_SET.has(st.type)) cum = Math.round((cum + st.water) * 10) / 10;
      const timeLabel = isManual ? (en ? 'Manual' : '手動確認') : `${fmtSec(elapsed)} (${st.sec}s)`;
      const amtLabel = isManual
        ? `+${st.water}g`
        : POUR_SET.has(st.type)
          ? `+${st.water}g → ${cum}g`
          : '';
      if (!isManual) elapsed += st.sec;
      const stepTypeLabel = (() => {
        if (st.type === '開關閥門') {
          const n = String(st.note || '');
          if (/關閥|關閉|close/i.test(n)) return en ? 'Close valve' : '關閉閥門';
          if (/開閥|開啟|打開|放流|open|release/i.test(n)) return en ? 'Open valve' : '開啟閥門';
        }
        return en ? (EN_STEP_TYPE_MAP[st.type] || st.type) : st.type;
      })();
      li.innerHTML = `
        <div class="champ-detail-step-head">
          <span>${idx + 1}. ${esc(stepTypeLabel)}${amtLabel ? ' · ' + esc(amtLabel) : ''}</span>
          <span class="champ-detail-step-time">${esc(timeLabel)}</span>
        </div>
        ${st.note ? `<div class="champ-detail-step-note">${esc(st.note)}</div>` : ''}
      `;
      ul.append(li);
    });
    stepsBox.append(stepsTitle, ul);
    wrap.append(stepsBox);

    // Sticky Bottom Actions
    const actions = document.createElement('div');
    actions.className = 'champ-actions champ-detail-actions';
    const btnBrew = document.createElement('button');
    btnBrew.type = 'button';
    btnBrew.className = 'champ-btn-primary';
    btnBrew.textContent = en ? 'Start Guided Brew →' : '直接開始倒數沖煮 →';
    btnBrew.onclick = () => brewNow(built);

    const btnStudio = document.createElement('button');
    btnStudio.type = 'button';
    btnStudio.className = 'champ-btn-sec';
    btnStudio.textContent = en ? 'Load to Studio & Tune' : '帶入沖煮台微調';
    btnStudio.onclick = () => loadToStudio(built);

    const btnSave = document.createElement('button');
    btnSave.type = 'button';
    btnSave.className = 'champ-btn-sec';
    btnSave.textContent = en ? '＋ Save to My Recipes' : '＋ 存入我的配方';
    btnSave.onclick = () => saveToMyRecipes(built);

    actions.append(btnBrew, btnStudio, btnSave);
    wrap.append(actions);

    dialog.append(wrap);
  }

  function renderDialogContent() {
    const en = isEn();
    dialog.replaceChildren();

    if (activeRecipeId) {
      const tpl = CHAMPIONS.find(c => c.id === activeRecipeId);
      if (tpl) {
        dialog.classList.add('is-detail-view');
        renderDetailView(tpl, en);
        return;
      }
      activeRecipeId = null;
    }
    dialog.classList.remove('is-detail-view');

    const head = document.createElement('div');
    head.className = 'champ-head';
    head.innerHTML = `
      <div>
        <h2>${en ? 'Master & Champion Recipes' : '名家與世界賽配方總覽'}</h2>
        <p class="hint" style="margin:4px 0 0">${en
          ? 'Tap any recipe to view full overview, scale dose, inspect steps, and start brewing.'
          : '點選任一配方查看完整概覽、換算粉量、檢視步驟並一鍵帶入沖煮。'}</p>
      </div>
    `;
    const headActs = document.createElement('div');
    headActs.className = 'champ-head-acts';
    const importBtn = document.createElement('button');
    importBtn.type = 'button';
    importBtn.textContent = en ? 'Import link / code' : '匯入連結／代碼';
    importBtn.style.margin = '0';
    importBtn.onclick = () => {
      dialog.close();
      if (window.CoffeeRecipeShare && typeof window.CoffeeRecipeShare.openPasteImport === 'function') {
        window.CoffeeRecipeShare.openPasteImport();
      }
    };
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = en ? 'Close' : '關閉';
    closeBtn.style.margin = '0';
    closeBtn.onclick = () => dialog.close();
    headActs.append(importBtn, closeBtn);
    head.append(headActs);
    dialog.append(head);

    const controls = document.createElement('div');
    controls.className = 'champ-controls';

    const filterRow = document.createElement('div');
    filterRow.className = 'champ-filter-row';
    const searchInput = document.createElement('input');
    searchInput.id = 'champSearchInput';
    searchInput.type = 'search';
    searchInput.className = 'champ-search-input';
    searchInput.value = searchQuery;
    searchInput.placeholder = en ? 'Search recipes, champions, drippers (e.g. 4:6, V60, Seoul)…' : '搜尋配方、冠軍、濾杯（如 4:6、十段、首爾、冰拿鐵）…';
    searchInput.setAttribute('aria-label', searchInput.placeholder);
    filterRow.append(searchInput);
    controls.append(filterRow);

    const selectRow = document.createElement('div');
    selectRow.className = 'champ-select-row';

    const dripperSel = document.createElement('select');
    dripperSel.id = 'champDripperSelect';
    dripperSel.className = 'champ-grinder-select';
    dripperSel.setAttribute('aria-label', en ? 'Filter by brewer' : '依器具篩選配方');
    const hasOwnedDrippers = ownedDrippers().length > 0;
    if (activeDripper === 'mine' && !hasOwnedDrippers) activeDripper = 'all';
    const addDripperOpt = (parent, d, prefix) => {
      if (d.id === 'mine' && !hasOwnedDrippers) return;
      const cnt = CHAMPIONS.filter(c => d.match(c)).length;
      if (d.group !== 'top' && cnt === 0) return;
      const opt = document.createElement('option');
      opt.value = d.id;
      opt.textContent = (prefix ? (en ? 'Brewer: ' : '器具：') : '') + (en ? d.en : d.zh) + ` (${cnt})`;
      if (d.id === activeDripper) opt.selected = true;
      parent.append(opt);
    };
    for (const d of DRIPPERS.filter(x => x.group === 'top')) addDripperOpt(dripperSel, d, true);
    const brandGroup = document.createElement('optgroup');
    brandGroup.label = en ? 'By brand' : '依濾杯品牌';
    for (const d of DRIPPERS.filter(x => x.group === 'brand')) addDripperOpt(brandGroup, d, false);
    if (brandGroup.children.length) dripperSel.append(brandGroup);
    const styleGroup = document.createElement('optgroup');
    styleGroup.label = en ? 'By brew style' : '依沖煮類型';
    for (const d of DRIPPERS.filter(x => x.group === 'style')) addDripperOpt(styleGroup, d, false);
    if (styleGroup.children.length) dripperSel.append(styleGroup);
    dripperSel.onchange = () => {
      activeDripper = dripperSel.value;
      renderCardsGrid();
    };
    selectRow.append(dripperSel);

    const doseSel = document.createElement('select');
    doseSel.id = 'champDoseSelect';
    doseSel.className = 'champ-grinder-select';
    doseSel.setAttribute('aria-label', en ? 'Filter by dose' : '依粉量篩選');
    for (const [val, zh, enLbl] of [
      ['all', '粉量：全部', 'Dose: All'],
      ['small', '≤ 15g（小杯）', '≤ 15g (Small)'],
      ['medium', '16–20g（標準）', '16–20g (Standard)'],
      ['large', '> 20g（大壺／分享）', '> 20g (Large)']
    ]) {
      const o = document.createElement('option');
      o.value = val;
      o.textContent = en ? enLbl : zh;
      if (val === activeDoseBand) o.selected = true;
      doseSel.append(o);
    }
    doseSel.onchange = () => {
      activeDoseBand = doseSel.value;
      champPageLimit = 36;
      renderCardsGrid();
    };
    selectRow.append(doseSel);

    const grinderSel = makeGrinderSelect('champGrinderSelect', en, () => renderCardsGrid());
    if (grinderSel) selectRow.append(grinderSel);
    controls.append(selectRow);

    const catRow = document.createElement('div');
    catRow.className = 'champ-cats';
    for (const c of getCats()) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'champ-pill';
      btn.setAttribute('aria-pressed', String(activeCategory === c.id));
      btn.textContent = en ? c.en : c.zh;
      btn.onclick = () => {
        activeCategory = c.id;
        if (c.id !== 'drinks') activeDrinkGroup = 'all';
        champPageLimit = c.id === 'drinks' ? 48 : 36;
        renderDialogContent();
      };
      catRow.append(btn);
    }
    controls.append(catRow);

    if (activeCategory === 'drinks') {
      const drinksAll = CHAMPIONS.filter(isDrinkRecipe);
      const fruitCnt = drinksAll.filter(c => c.drinkGroup === 'fruit').length;
      const milkCnt = drinksAll.filter(c => c.drinkGroup === 'milk').length;
      const subRow = document.createElement('div');
      subRow.className = 'champ-subcats';
      subRow.setAttribute('role', 'group');
      subRow.setAttribute('aria-label', en ? 'Drink type filter' : '調飲類型子篩選');
      for (const [id, zhLbl, enLbl] of [
        ['all', `全部調飲 (${drinksAll.length})`, `All drinks (${drinksAll.length})`],
        ['fruit', `果香氣泡 (${fruitCnt})`, `Fruit & sparkling (${fruitCnt})`],
        ['milk', `奶類與植物奶 (${milkCnt})`, `Milk & plant-milk (${milkCnt})`]
      ]) {
        const sb = document.createElement('button');
        sb.type = 'button';
        sb.className = 'champ-pill';
        sb.setAttribute('aria-pressed', String(activeDrinkGroup === id));
        sb.textContent = en ? enLbl : zhLbl;
        sb.onclick = () => {
          activeDrinkGroup = id;
          renderDialogContent();
        };
        subRow.append(sb);
      }
      controls.append(subRow);
    }

    const countRow = document.createElement('div');
    countRow.className = 'champ-count-row';
    const countNote = document.createElement('p');
    countNote.className = 'champ-count-note';
    const resetFilterBtn = document.createElement('button');
    resetFilterBtn.type = 'button';
    resetFilterBtn.className = 'champ-reset-filter';
    resetFilterBtn.textContent = en ? 'Reset filters' : '清除篩選';
    resetFilterBtn.onclick = () => {
      activeCategory = 'all';
      activeDrinkGroup = 'all';
      activeDripper = 'all';
      activeDoseBand = 'all';
      searchQuery = '';
      champPageLimit = 36;
      renderDialogContent();
    };
    countRow.append(countNote, resetFilterBtn);
    controls.append(countRow);
    dialog.append(controls);

    const grid = document.createElement('div');
    grid.className = 'champ-grid';
    dialog.append(grid);

    function renderCardsGrid() {
      const items = filteredRecipes().filter(tpl => {
        if (activeDoseBand === 'small') return Number(tpl.dose) <= 15;
        if (activeDoseBand === 'medium') return Number(tpl.dose) > 15 && Number(tpl.dose) <= 20;
        if (activeDoseBand === 'large') return Number(tpl.dose) > 20;
        return true;
      });
      const isFiltered = !(activeCategory === 'all' && activeDrinkGroup === 'all' && activeDripper === 'all' && activeDoseBand === 'all' && !searchQuery.trim());
      resetFilterBtn.hidden = !isFiltered;
      grid.replaceChildren();

      const qLower = searchQuery.trim().toLowerCase();
      const showColdBrewCards = Boolean(
        window.CoffeeColdBrew && Array.isArray(window.CoffeeColdBrew.COLD_BREW_PRESETS) && (
          activeCategory === 'iced' ||
          /冷泡|冷萃|cold\s*brew|immersion|浸泡|12\s*小|長時/.test(qLower)
        )
      );
      const cbList = showColdBrewCards
        ? window.CoffeeColdBrew.COLD_BREW_PRESETS.filter(cb => {
            if (activeDoseBand === 'small') return Number(cb.dose) <= 15;
            if (activeDoseBand === 'medium') return Number(cb.dose) > 15 && Number(cb.dose) <= 20;
            if (activeDoseBand === 'large') return Number(cb.dose) > 20;
            return true;
          })
        : [];
      const visibleItems = items.slice(0, champPageLimit);
      const totalMatched = cbList.length + items.length;
      const shownCount = cbList.length + visibleItems.length;
      if (shownCount < totalMatched) {
        countNote.textContent = en
          ? `Showing ${shownCount} / ${totalMatched} recipes`
          : `已顯示 ${shownCount} / 共 ${totalMatched} 筆`;
      } else if (isFiltered) {
        countNote.textContent = en
          ? `${totalMatched} matching recipes`
          : `符合 ${totalMatched} 筆`;
      } else {
        countNote.textContent = en
          ? `Showing ${shownCount} / ${totalMatched} recipes`
          : `已顯示 ${shownCount} / 共 ${totalMatched} 筆`;
      }

      if (cbList.length) {
        for (const cb of cbList) {
          const cbCard = document.createElement('article');
          cbCard.className = 'champ-card';
          cbCard.style.borderColor = 'var(--accent-border)';
          const top = document.createElement('div');
          top.className = 'champ-card-top';
          top.innerHTML = `<span class="champ-badge">${esc(en ? cb.badgeEn : cb.badgeZh)}</span><span class="champ-barista">${en ? 'Long Steep Immersion' : '長時低溫浸泡'}</span>`;
          const h3 = document.createElement('h3');
          h3.className = 'champ-title';
          h3.textContent = en ? cb.titleEn : cb.titleZh;
          const meta = document.createElement('div');
          meta.className = 'champ-meta';
          meta.innerHTML = `<span class="champ-chip">${cb.dose}g : ${cb.water}g (1:${(cb.water / cb.dose).toFixed(0)})</span><span class="champ-chip">${cb.hours} ${en ? 'hours' : '小時'}</span><span class="champ-chip">${esc(en ? cb.grindEn : cb.grindZh)}</span>`;
          const desc = document.createElement('p');
          desc.className = 'champ-desc';
          desc.textContent = en ? cb.summaryEn : cb.summaryZh;
          const startCb = document.createElement('button');
          startCb.type = 'button';
          startCb.className = 'champ-btn-primary';
          startCb.style.marginTop = '6px';
          startCb.textContent = en ? `Start ${cb.hours}h Cold Brew Steep →` : `開始 ${cb.hours} 小時冷泡浸泡 →`;
          startCb.onclick = () => {
            dialog.close();
            window.CoffeeColdBrew.openDialog(cb);
          };
          cbCard.append(top, h3, meta, desc, startCb);
          grid.append(cbCard);
        }
      }

      if (!items.length && !cbList.length) {
        const empty = document.createElement('div');
        empty.className = 'champ-empty';
        empty.textContent = activeCategory === 'favorites'
          ? (en ? 'No starred recipes yet. Tap the ★ star on any recipe to pin it here.' : '尚未標記常用配方，點選任一配方右上角的 ☆ 星號即可加入常用清單。')
          : (en ? 'No recipes match the current search and filters.' : '沒有符合搜尋或篩選條件的配方，試著清空關鍵字或切換全部器具。');
        grid.append(empty);
        return;
      }

      for (const tpl of visibleItems) {
        const built = buildRecipeFromTemplate(tpl, { lang: en ? 'en' : 'zh-Hant' });
        const sums = recipeSums(built);
        const ratio = built.dose > 0 ? (sums.brewWater / built.dose).toFixed(1) : '—';

        const card = document.createElement('article');
        card.className = 'champ-card champ-card-clickable';

        const openDetail = () => {
          listScrollTop = dialog.scrollTop;
          activeRecipeId = tpl.id;
          targetDose = null;
          renderDialogContent();
          dialog.scrollTop = 0;
        };
        card.onclick = e => {
          if (e.target && e.target.closest('button')) return;
          openDetail();
        };

        const top = document.createElement('div');
        top.className = 'champ-card-top';
        top.innerHTML = `
          <span class="champ-badge">${esc(en ? tpl.badgeEn : tpl.badge)}</span>
          <span class="champ-barista">${esc(en ? tpl.baristaEn : tpl.barista)}</span>
        `;
        const starBtn = document.createElement('button');
        starBtn.type = 'button';
        starBtn.className = 'champ-star-btn';
        const starred = isChampFav(tpl.id);
        starBtn.setAttribute('aria-pressed', String(starred));
        starBtn.setAttribute('aria-label', starred ? (en ? 'Remove from favorites' : '取消常用星號') : (en ? 'Add to favorites' : '設為常用配方'));
        starBtn.title = starBtn.getAttribute('aria-label');
        starBtn.innerHTML = starred ? STAR_FILLED_SVG : STAR_OUTLINE_SVG;
        starBtn.onclick = e => {
          e.stopPropagation();
          toggleChampFav(tpl.id);
          const scrollY = dialog.scrollTop;
          renderDialogContent();
          dialog.scrollTop = scrollY;
        };
        top.append(starBtn);
        card.append(top);

        const h3 = document.createElement('h3');
        h3.className = 'champ-title';
        const titleBtn = document.createElement('button');
        titleBtn.type = 'button';
        titleBtn.style.cssText = 'background:none !important;border:0 !important;padding:0 !important;margin:0 !important;min-height:auto !important;color:inherit !important;font:inherit !important;text-align:left !important;width:100% !important;box-shadow:none !important;';
        titleBtn.textContent = en ? tpl.titleEn : tpl.title;
        titleBtn.onclick = openDetail;
        h3.append(titleBtn);
        card.append(h3);

        const meta = document.createElement('div');
        meta.className = 'champ-meta';
        const chips = [
          `<span class="champ-chip">${esc(displayDripper(built.dripper, en))}</span>`,
          `<span class="champ-chip">${built.dose}g : ${sums.brewWater}g (1:${ratio})</span>`,
          `<span class="champ-chip">${built.temp}°C</span>`,
          `<span class="champ-chip">${fmtSec(sums.totalSec)}</span>`,
          `<span class="champ-chip">${esc(grinderGuideLine(tpl, en, true))}</span>`
        ];
        if (sums.postIce > 0) chips.push(`<span class="champ-chip scaled">+${sums.postIce}g ${en ? 'Ice' : '冰塊'}</span>`);
        if (sums.postWater > 0) chips.push(`<span class="champ-chip scaled">+${sums.postWater}g Bypass</span>`);
        meta.innerHTML = chips.join('');
        card.append(meta);

        const desc = document.createElement('p');
        desc.className = 'champ-desc champ-desc-clamp';
        desc.textContent = en ? tpl.summaryEn : tpl.summary;
        card.append(desc);

        const cue = document.createElement('div');
        cue.className = 'champ-card-cue';
        cue.textContent = en ? 'View overview & steps →' : '查看概覽與步驟 →';
        card.append(cue);

        grid.append(card);
      }
      if (items.length > champPageLimit) {
        const moreBtn = document.createElement('button');
        moreBtn.type = 'button';
        moreBtn.className = 'champ-reset-filter';
        moreBtn.style.cssText = 'grid-column:1/-1;width:100%;min-height:44px;margin-top:4px;';
        const rem = items.length - champPageLimit;
        moreBtn.textContent = en ? `Show more recipes (${rem} left)` : `載入更多配方（還有 ${rem} 支）`;
        moreBtn.onclick = () => {
          champPageLimit += 36;
          renderCardsGrid();
        };
        grid.append(moreBtn);
      }
    }

    searchInput.oninput = () => {
      searchQuery = searchInput.value;
      renderCardsGrid();
    };

    renderCardsGrid();
  }

  function openChampionDialog() {
    activeRecipeId = null;
    targetDose = null;
    listScrollTop = 0;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    if (CHAMPIONS.length === 0) {
      dialog.replaceChildren();
      const loadBox = document.createElement('div');
      loadBox.style.cssText = 'padding:36px 20px;text-align:center;color:var(--ink-2,#b8b0a4);font-size:15px;';
      loadBox.textContent = L('載入 136 款名家與世界賽配方中…', 'Loading 136 master & champion recipes…');
      dialog.append(loadBox);
      ensureChampionsLoaded()
        .then(() => {
          if (dialog.open) {
            renderDialogContent();
            dialog.scrollTop = 0;
          }
        })
        .catch(() => {
          if (dialog.open) {
            loadBox.textContent = L('無法載入配方資料，請確認連線或重新整理頁面。', 'Could not load recipes. Check connection or reload.');
          }
        });
      return;
    }
    renderDialogContent();
  }

  function mountTriggers() {
    // 1. Recipe Studio trigger button
    const aeroBtn = document.getElementById('aero');
    if (aeroBtn && !document.getElementById('openChampionLibraryStudio')) {
      const studioBtn = document.createElement('button');
      studioBtn.id = 'openChampionLibraryStudio';
      studioBtn.type = 'button';
      studioBtn.className = 'champ-trigger-btn';
      studioBtn.setAttribute('data-coffee-user-text', 'true');
      studioBtn.textContent = L('名家／世界賽配方庫', 'Master & Champion Recipes');
      studioBtn.onclick = openChampionDialog;
      aeroBtn.after(studioBtn);
    }

    // 2. Guided Brewing preparation panel trigger button
    const flowPrepare = document.getElementById('flowPrepare');
    if (flowPrepare && !document.getElementById('openChampionLibraryGuide')) {
      const guideBtn = document.createElement('button');
      guideBtn.id = 'openChampionLibraryGuide';
      guideBtn.type = 'button';
      guideBtn.className = 'champ-trigger-btn';
      guideBtn.setAttribute('data-coffee-user-text', 'true');
      guideBtn.textContent = L('載入名家／冠軍配方', 'Champion Recipes');
      guideBtn.onclick = openChampionDialog;
      const beginBtn = document.getElementById('flowBegin');
      if (beginBtn) beginBtn.after(guideBtn);
      else flowPrepare.append(guideBtn);
    }
  }

  function refreshTriggerLabels() {
    const sBtn = document.getElementById('openChampionLibraryStudio');
    if (sBtn) sBtn.textContent = L('名家／世界賽配方庫', 'Master & Champion Recipes');
    const gBtn = document.getElementById('openChampionLibraryGuide');
    if (gBtn) gBtn.textContent = L('載入名家／冠軍配方', 'Champion Recipes');
  }

  mountTriggers();

  let lastLang = document.documentElement.lang;
  new MutationObserver(() => {
    const nextLang = document.documentElement.lang;
    if (nextLang === lastLang) return;
    lastLang = nextLang;
    refreshTriggerLabels();
    if (dialog.open) renderDialogContent();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('coffee-grinder-change', () => {
      if (dialog.open) renderDialogContent();
    });
  }
})();
