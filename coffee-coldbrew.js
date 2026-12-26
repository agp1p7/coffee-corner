// coffee-coldbrew.js
// 真正的冷泡長時間浸泡流程（8–16 小時浸泡追蹤、跨重整保留、完成通知、過濾記錄）
(function () {
  'use strict';

  const STORAGE_KEY = 'yiyu-coffee-coldbrew-active-v1';
  const COLD_BREW_PRESETS = [
    {
      id: 'coldbrew-12h-classic',
      titleZh: '經典 12 小時冷藏冷泡浸泡法',
      titleEn: 'Classic 12-Hour Cold Brew Immersion',
      badgeZh: '長時冷泡 · 12 小時',
      badgeEn: 'Cold Brew · 12h',
      dose: 50,
      water: 500,
      hours: 12,
      grindZh: '粗研磨（約 900–1100 μm，法壓壺粗細，減少過濾阻塞與苦澀）',
      grindEn: 'Coarse (900–1100 μm, French press coarse for clean filtration)',
      summaryZh: '真正 8–16 小時低溫慢萃：粗研磨粉與冷水 1:10 拌勻，冷藏浸泡 12 小時後以濾紙過濾即飲（或依濃度加冰塊稀釋）。',
      summaryEn: 'True 8–16h cold immersion: steep coarse grounds with cold water at 1:10 in the fridge for 12 hours, then filter through paper.'
    },
    {
      id: 'coldbrew-14h-concentrate',
      titleZh: '14 小時濃縮冷泡原液（1:8，可兌奶／冰水）',
      titleEn: '14-Hour Cold Brew Concentrate (1:8)',
      badgeZh: '冷泡濃縮 · 14 小時',
      badgeEn: 'Concentrate · 14h',
      dose: 60,
      water: 480,
      hours: 14,
      grindZh: '粗研磨（約 950–1150 μm）',
      grindEn: 'Coarse (950–1150 μm)',
      summaryZh: '高濃度冷泡原液：60g 粉配 480g 冷水浸泡 14 小時，過濾後可冷藏保存 5–7 天，飲用時以 1:1 兌冰水或鮮奶。',
      summaryEn: 'Rich cold brew concentrate at 1:8 for 14 hours. Keeps 5–7 days chilled; dilute 1:1 with cold water or milk.'
    }
  ];

  function computeColdBrew(dose, water, hours, startedAt = Date.now()) {
    const d = Math.max(5, Math.min(200, Number(dose) || 50));
    const w = Math.max(50, Math.min(3000, Number(water) || 500));
    const h = Math.max(8, Math.min(16, Number(hours) || 12));
    const start = Number.isFinite(Number(startedAt)) ? Number(startedAt) : Date.now();
    return {
      dose: Math.round(d * 10) / 10,
      water: Math.round(w * 10) / 10,
      ratio: Math.round((w / d) * 10) / 10,
      hours: h,
      startedAt: start,
      endAt: start + Math.round(h * 3600000)
    };
  }

  function remainingMs(session, nowMs = Date.now()) {
    if (!session || !Number.isFinite(Number(session.endAt))) return 0;
    return Math.max(0, Number(session.endAt) - nowMs);
  }

  function formatRemaining(msLeft, en = false) {
    const totalMin = Math.ceil(Math.max(0, Number(msLeft) || 0) / 60000);
    if (totalMin <= 0) return en ? 'Ready to filter!' : '浸泡完成，可以過濾了！';
    const hrs = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    if (en) return hrs > 0 ? `${hrs}h ${mins}m left` : `${mins}m left`;
    return hrs > 0 ? `剩餘 ${hrs} 小時 ${mins} 分` : `剩餘 ${mins} 分鐘`;
  }

  function loadActive(storage) {
    if (!storage) return null;
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (!obj || !Number.isFinite(Number(obj.startedAt)) || !Number.isFinite(Number(obj.endAt))) return null;
      return obj;
    } catch (e) {
      return null;
    }
  }

  function saveActive(storage, session) {
    if (!storage) return;
    try {
      if (!session) storage.removeItem(STORAGE_KEY);
      else storage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch (e) {}
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { STORAGE_KEY, COLD_BREW_PRESETS, computeColdBrew, remainingMs, formatRemaining, loadActive, saveActive };
  }

  if (typeof document === 'undefined' || window.CoffeeColdBrew) return;

  const isEn = () => document.documentElement.lang === 'en';
  const L = (zh, en) => (isEn() ? en : zh);
  const E = (tag, txt) => { const el = document.createElement(tag); if (txt !== undefined) el.textContent = txt; return el; };
  const own = el => { el.setAttribute('data-coffee-user-text', 'true'); return el; };

  function fmtDateTime(msVal) {
    const d = new Date(msVal);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${mm}/${dd} ${hh}:${mi}`;
  }

  if (!document.getElementById('coffeeColdBrewStyle')) {
    const st = document.createElement('style');
    st.id = 'coffeeColdBrewStyle';
    st.textContent = `
      .cb-active-card {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px 14px;
        margin: 0 0 14px;
        border-radius: 8px;
        border: 1px solid var(--accent-border, rgba(200,138,75,.5));
        background: var(--accent-soft, rgba(200,138,75,.12));
        color: var(--ink, #f4f1ea);
      }
      .cb-active-card.is-ready {
        border-color: var(--success, #67a87d);
        background: var(--surface, #171513);
        background: color-mix(in srgb, var(--success, #67a87d) 14%, var(--surface, transparent));
      }
      .cb-active-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .cb-active-title {
        font-size: 14px;
        font-weight: 700;
      }
      .cb-active-rem {
        font-family: var(--font-mono), monospace;
        font-size: 13px;
        font-weight: 700;
        color: var(--accent, #c88a4b);
      }
      .cb-active-card.is-ready .cb-active-rem {
        color: var(--success, #67a87d);
      }
      .cb-active-meta {
        font-size: 12.5px;
        color: var(--ink-2, #c8c0b4);
        line-height: 1.5;
      }
      .cb-active-acts {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .cb-active-acts button {
        margin: 0 !important;
        min-height: 36px !important;
        padding: 5px 12px !important;
        font-size: 12.5px !important;
      }
      .cb-primary-btn {
        background: var(--accent, #c88a4b) !important;
        color: var(--accent-ink, #111) !important;
        border-color: var(--accent, #c88a4b) !important;
        font-weight: 600 !important;
      }
      dialog#coffeeColdBrewDialog {
        width: min(520px, calc(100vw - 24px));
        max-height: 88vh;
        overflow: auto;
      }
      .cb-dialog-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin-bottom: 10px;
      }
      .cb-dialog-head h2 {
        margin: 0;
        min-width: 0;
        flex: 1 1 auto;
        font-size: 1.15rem;
        line-height: 1.35;
      }
      .cb-close-btn {
        margin: 0 !important;
        white-space: nowrap !important;
        flex-shrink: 0 !important;
        min-height: 36px !important;
        padding: 5px 12px !important;
        font-size: 13px !important;
      }
      .cb-ratio-row {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        margin: 4px 0 8px;
      }
      .cb-ratio-row button {
        margin: 0 !important;
        min-height: 34px !important;
        padding: 4px 10px !important;
        font-size: 12.5px !important;
      }
    `;
    document.head.append(st);
  }

  let dlg = null;
  function getDialog() {
    if (!dlg) {
      dlg = own(E('dialog'));
      dlg.id = 'coffeeColdBrewDialog';
      dlg.className = 'workspace-dialog';
      document.body.append(dlg);
    }
    return dlg;
  }

  function getActive() {
    return typeof localStorage !== 'undefined' ? loadActive(localStorage) : null;
  }

  function setActive(session) {
    if (typeof localStorage !== 'undefined') saveActive(localStorage, session);
    renderWidgets();
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      try { window.dispatchEvent(new Event('coffee-coldbrew-change')); } catch (e) {}
    }
  }

  function openDialog(preset = null) {
    const p = preset || COLD_BREW_PRESETS[0];
    const d = getDialog();
    d.replaceChildren();

    const head = E('div');
    head.className = 'cb-dialog-head';
    head.append(E('h2', L('建立冷泡浸泡（8–16 小時）', 'Start Cold Brew Immersion (8–16h)')));
    const closeBtn = E('button', L('關閉', 'Close'));
    closeBtn.type = 'button';
    closeBtn.className = 'cb-close-btn';
    closeBtn.onclick = () => d.close();
    head.append(closeBtn);

    const form = E('form');
    form.style.cssText = 'display:grid;gap:10px;';

    const mkField = (lbl, el) => {
      const w = E('label');
      w.append(E('span', lbl), el);
      form.append(w);
      return el;
    };

    const nameInp = mkField(L('冷泡名稱', 'Cold brew name'), E('input'));
    nameInp.type = 'text';
    nameInp.value = isEn() ? (p.titleEn || '12h Cold Brew') : (p.titleZh || '12 小時冷藏冷泡');
    nameInp.required = true;

    const beanSel = mkField(L('咖啡豆（選填）', 'Coffee bean (optional)'), E('select'));
    const noneOpt = E('option', L('暫不指定', 'Not specified'));
    noneOpt.value = '';
    beanSel.append(noneOpt);
    const catalog = (typeof db !== 'undefined' && db.beanCatalog && Array.isArray(db.beanCatalog.items)) ? db.beanCatalog.items.filter(b => b && b.active) : [];
    for (const b of catalog) {
      const o = E('option', b.bean + (b.roastDate ? ' · ' + b.roastDate : ''));
      o.value = b.id;
      beanSel.append(o);
    }

    const row = E('div');
    row.className = 'fields';
    const doseLbl = E('label');
    const doseInp = E('input'); doseInp.type = 'number'; doseInp.min = '5'; doseInp.max = '200'; doseInp.step = '0.5'; doseInp.value = String(Math.min(200, p.dose || 50)); doseInp.required = true;
    doseLbl.append(E('span', L('粉量 (g)', 'Coffee dose (g)')), doseInp);
    const waterLbl = E('label');
    const waterInp = E('input'); waterInp.type = 'number'; waterInp.min = '50'; waterInp.max = '3000'; waterInp.step = '5'; waterInp.value = String(Math.min(3000, p.water || 500)); waterInp.required = true;
    waterLbl.append(E('span', L('冷水量 (g)', 'Cold water (g)')), waterInp);
    row.append(doseLbl, waterLbl);
    form.append(row);

    const ratioRow = E('div');
    ratioRow.className = 'cb-ratio-row';
    for (const rv of [8, 10, 12, 15]) {
      const bt = E('button', `1:${rv}`);
      bt.type = 'button';
      bt.onclick = () => {
        const dv = Math.max(5, Math.min(200, Number(doseInp.value) || 50));
        waterInp.value = String(Math.min(3000, Math.round(dv * rv)));
        syncPreview();
      };
      ratioRow.append(bt);
    }
    form.append(ratioRow);

    const hoursInp = mkField(L('浸泡時長（小時，建議 8–16）', 'Steep duration (hours, 8–16)'), E('input'));
    hoursInp.type = 'number'; hoursInp.min = '8'; hoursInp.max = '16'; hoursInp.step = '0.5'; hoursInp.value = String(p.hours || 12); hoursInp.required = true;

    const previewP = E('p');
    previewP.className = 'hint';
    previewP.style.margin = '2px 0';
    form.append(previewP);

    const notifyLbl = E('label');
    notifyLbl.style.cssText = 'display:flex;align-items:center;gap:8px;font-size:13px;';
    const notifyChk = E('input'); notifyChk.type = 'checkbox'; notifyChk.style.width = '20px'; notifyChk.checked = typeof Notification !== 'undefined' && Notification.permission === 'granted';
    notifyLbl.append(notifyChk, E('span', L('到時發送瀏覽器提醒通知（需允許通知權限）', 'Send browser notification when ready')));
    form.append(notifyLbl);

    const syncPreview = () => {
      const calc = computeColdBrew(doseInp.value, waterInp.value, hoursInp.value, Date.now());
      previewP.textContent = L(
        `粉水比 1:${calc.ratio} · 粗研磨建議（900–1100 μm）· 預計完成：${fmtDateTime(calc.endAt)}`,
        `Ratio 1:${calc.ratio} · Coarse grind (900–1100 μm) · Ready at ${fmtDateTime(calc.endAt)}`
      );
    };
    doseInp.oninput = waterInp.oninput = hoursInp.oninput = syncPreview;
    syncPreview();

    const submitBtn = E('button', L('開始冷泡浸泡', 'Start Cold Brew Steep'));
    submitBtn.type = 'submit';
    submitBtn.className = 'cb-primary-btn';
    form.append(submitBtn);

    form.onsubmit = async e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      if (notifyChk.checked && typeof Notification !== 'undefined' && Notification.permission === 'default') {
        try { await Notification.requestPermission(); } catch (err) {}
      }
      const calc = computeColdBrew(doseInp.value, waterInp.value, hoursInp.value, Date.now());
      const beanObj = catalog.find(b => b.id === beanSel.value) || null;
      const session = {
        id: 'cb-' + Date.now().toString(36),
        name: nameInp.value.trim() || L('冷泡咖啡', 'Cold Brew'),
        bean: beanObj ? beanObj.bean : '',
        beanId: beanObj ? beanObj.id : '',
        beanSnapshot: beanObj ? JSON.parse(JSON.stringify(beanObj)) : null,
        dose: calc.dose,
        water: calc.water,
        ratio: calc.ratio,
        hours: calc.hours,
        startedAt: calc.startedAt,
        endAt: calc.endAt,
        notify: !!notifyChk.checked,
        notified: false
      };
      setActive(session);
      d.close();
      if (typeof msg === 'function') {
        msg(L(`已開始冷泡浸泡（預計 ${fmtDateTime(session.endAt)} 完成）`, `Cold brew started (ready ${fmtDateTime(session.endAt)})`));
      }
    };

    d.append(head, form);
    d.showModal();
  }

  function openFinishDialog(session) {
    if (!session) return;
    const d = getDialog();
    d.replaceChildren();

    const head = E('div');
    head.className = 'cb-dialog-head';
    head.append(E('h2', L('完成冷泡過濾與品飲紀錄', 'Filter & Log Cold Brew')));
    const closeBtn = E('button', L('關閉', 'Close'));
    closeBtn.type = 'button';
    closeBtn.className = 'cb-close-btn';
    closeBtn.onclick = () => d.close();
    head.append(closeBtn);

    const elapsedHrs = Math.round(((Date.now() - session.startedAt) / 3600000) * 10) / 10;
    const guide = E('p', L(
      `步驟：將冷泡液緩慢倒入濾紙（V60 或濾網）過濾咖啡渣即可飲用。本次實際浸泡約 ${elapsedHrs} 小時（${session.dose}g 粉 / ${session.water}g 冷水，1:${session.ratio}）。`,
      `Step: Slowly filter the cold brew through paper to remove grounds. Actual steep: ~${elapsedHrs}h (${session.dose}g / ${session.water}g, 1:${session.ratio}).`
    ));
    guide.className = 'hint';

    const form = E('form');
    form.style.cssText = 'display:grid;gap:10px;';

    const ratingSel = E('select');
    for (const [v, t] of [['', L('未評分（選填）', 'Unrated (optional)')], ['5', '5 ★'], ['4', '4 ★'], ['3', '3 ★'], ['2', '2 ★'], ['1', '1 ★']]) {
      const o = E('option', t); o.value = v; ratingSel.append(o);
    }
    const rLbl = E('label'); rLbl.append(E('span', L('喜歡程度', 'Enjoyment')), ratingSel);

    const strSel = E('select');
    for (const [v, t] of [['', L('未選（選填）', 'Unselected (optional)')], ['剛好', L('剛好', 'Balanced')], ['太淡', L('太淡', 'Too weak')], ['太濃', L('太濃', 'Too strong')]]) {
      const o = E('option', t); o.value = v; strSel.append(o);
    }
    const sLbl = E('label'); sLbl.append(E('span', L('濃淡感受', 'Strength')), strSel);

    const tasteInp = E('textarea'); tasteInp.rows = 3; tasteInp.placeholder = L('例如：滑順巧克力、低酸、酒香尾韻…', 'e.g. smooth chocolate, low acidity...');
    const tLbl = E('label'); tLbl.append(E('span', L('風味筆記（選填）', 'Tasting notes (optional)')), tasteInp);

    const nextInp = E('input'); nextInp.type = 'text'; nextInp.placeholder = L('例如：下次縮短至 10 小時或改 1:12', 'e.g. try 10h or 1:12 next time');
    const nLbl = E('label'); nLbl.append(E('span', L('下次只改一件事（選填）', 'Next change (optional)')), nextInp);

    const saveBtn = E('button', L('儲存至沖煮紀錄', 'Save to Brew Journal'));
    saveBtn.type = 'submit';
    saveBtn.className = 'cb-primary-btn';
    form.append(rLbl, sLbl, tLbl, nLbl, saveBtn);

    form.onsubmit = e => {
      e.preventDefault();
      if (typeof db === 'undefined' || !Array.isArray(db.cups)) return;
      if (db.cups.length >= 20000) {
        if (typeof msg === 'function') msg(L('紀錄已達上限，請先備份清理', 'Journal limit reached; back up and archive older entries'));
        return;
      }
      const actualSec = Math.max(60, Math.round((Date.now() - session.startedAt) / 1000));
      const b = session.beanSnapshot || {};
      const safeDose = Math.max(0.1, Math.min(200, Math.round((Number(session.dose) || 50) * 10) / 10));
      const safeWater = Math.max(1, Math.min(10000, Math.round((Number(session.water) || 500) * 10) / 10));
      const pourSteps = [];
      let remWater = safeWater;
      while (remWater > 0 && pourSteps.length < 60) {
        const chunk = Math.round(Math.min(3000, remWater) * 10) / 10;
        pourSteps.push({
          type: '注水',
          sec: 60,
          water: chunk,
          note: pourSteps.length === 0
            ? L(`冷水與粗研磨咖啡粉拌勻，冷藏浸泡 ${session.hours} 小時後過濾`, `Steep coarse grounds in cold water for ${session.hours}h, then filter`)
            : L('續加冷水至目標水量', 'Continue adding cold water to target volume')
        });
        remWater = Math.round((remWater - chunk) * 10) / 10;
      }
      const recipeSnap = {
        id: String(session.id || ('cb-' + Date.now().toString(36))),
        name: String(session.name || L('冷泡咖啡', 'Cold Brew')).trim().slice(0, 300) || L('冷泡咖啡', 'Cold Brew'),
        method: '浸泡式',
        dripper: L('冷泡瓶／長時浸泡', 'Cold Brew Steep'),
        shape: '浸泡／閥門式',
        material: '玻璃',
        filter: L('濾紙過濾', 'Paper filter'),
        grinder: '',
        grind: '',
        waterSource: '',
        dose: safeDose,
        temp: 15,
        cold: 0,
        ice: 0,
        bean: String(session.bean || ''),
        beanId: String(session.beanId || ''),
        roaster: String(b.roaster || ''),
        origin: String(b.origin || ''),
        process: String(b.process || ''),
        roast: String(b.roast || '未填'),
        roastDate: String(b.roastDate || ''),
        openDate: String(b.openDate || ''),
        notes: L(`冷泡長時浸泡 ${elapsedHrs} 小時（計畫 ${session.hours} 小時）`, `Cold brew steeped ${elapsedHrs}h (planned ${session.hours}h)`),
        steps: pourSteps
      };
      const cup = {
        id: typeof uid === 'function' ? uid() : 'cb-' + Date.now().toString(36),
        date: new Date().toISOString(),
        recipe: recipeSnap,
        seconds: actualSec,
        breaks: 0,
        markers: [],
        strength: strSel.value || '',
        rating: ratingSel.value ? Number(ratingSel.value) : null,
        taste: tasteInp.value.trim(),
        next: nextInp.value.trim(),
        acidity: null, sweetness: null, bitterness: null, body: null,
        yieldMass: null, tds: null
      };
      if ((typeof vr === 'function' && !vr(recipeSnap)) || (typeof vd === 'function' && !vd({ ...db, cups: [cup, ...db.cups] }))) {
        if (typeof msg === 'function') msg(L('冷泡數值超出紀錄上限（粉量上限 200g、水量上限 3000g），未儲存', 'Cold brew values exceed journal schema limits (max 200g dose / 3000g water); not saved'));
        return;
      }
      db.cups.unshift(cup);
      const savedOk = typeof save === 'function' ? save() : true;
      if (savedOk === false) {
        db.cups.shift();
        if (typeof msg === 'function') msg(L('儲存失敗，請先備份資料再重試', 'Save failed; please back up your data and retry'));
        return;
      }
      setActive(null);
      d.close();
      if (typeof logs === 'function') logs();
      if (typeof msg === 'function') msg(L('冷泡紀錄已儲存至沖煮日記！', 'Cold brew saved to journal!'));
    };

    d.append(head, guide, form);
    d.showModal();
  }

  function buildWidgetCard(session, containerId) {
    const rem = remainingMs(session, Date.now());
    const ready = rem <= 0;
    const card = own(E('div'));
    card.id = containerId;
    card.className = 'cb-active-card' + (ready ? ' is-ready' : '');

    const top = E('div');
    top.className = 'cb-active-top';
    top.append(
      Object.assign(E('span', L('冷泡進行中：', 'Cold Brew: ') + session.name), { className: 'cb-active-title' }),
      Object.assign(E('span', formatRemaining(rem, isEn())), { className: 'cb-active-rem' })
    );

    const meta = E('div', L(
      `${session.bean ? session.bean + ' · ' : ''}${session.dose}g 粉 / ${session.water}g 冷水（1:${session.ratio}）· 開始 ${fmtDateTime(session.startedAt)} · 預計完成 ${fmtDateTime(session.endAt)}`,
      `${session.bean ? session.bean + ' · ' : ''}${session.dose}g / ${session.water}g (1:${session.ratio}) · Started ${fmtDateTime(session.startedAt)} · Ready ${fmtDateTime(session.endAt)}`
    ));
    meta.className = 'cb-active-meta';

    const acts = E('div');
    acts.className = 'cb-active-acts';
    const finBtn = E('button', L('過濾完成並記錄', 'Filter & log cup'));
    finBtn.type = 'button';
    finBtn.className = 'cb-primary-btn';
    finBtn.onclick = () => openFinishDialog(session);

    const cancelBtn = E('button', L('取消浸泡', 'Cancel steep'));
    cancelBtn.type = 'button';
    cancelBtn.onclick = () => {
      const doCancel = () => {
        setActive(null);
        if (typeof msg === 'function') msg(L('已取消冷泡浸泡追蹤', 'Cold brew tracker cancelled'));
      };
      if (typeof ask === 'function') ask(L('取消目前的冷泡浸泡計時？', 'Cancel active cold brew steep?'), doCancel);
      else doCancel();
    };
    acts.append(finBtn, cancelBtn);
    card.append(top, meta, acts);
    return card;
  }

  function renderWidgets() {
    const session = getActive();
    const mounts = [
      ['cvColdBrewBannerBrew', document.getElementById('brew')],
      ['cvColdBrewBannerHistory', document.getElementById('history')]
    ];
    for (const [id, host] of mounts) {
      const old = document.getElementById(id);
      if (!session || !host) {
        if (old) old.remove();
        continue;
      }
      const next = buildWidgetCard(session, id);
      if (old) old.replaceWith(next);
      else host.prepend(next);
    }

    // Fire notification once when steep finishes
    if (session && !session.notified && remainingMs(session, Date.now()) <= 0) {
      session.notified = true;
      saveActive(localStorage, session);
      if (typeof msg === 'function') msg(L(`冷泡「${session.name}」浸泡時間已到，可以開始過濾了！`, `Cold brew "${session.name}" is ready to filter!`));
      if (session.notify && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(L('冷泡浸泡完成', 'Cold Brew Ready'), {
            body: L(`「${session.name}」已達 ${session.hours} 小時，可以過濾享用囉！`, `"${session.name}" reached ${session.hours}h and is ready to filter.`)
          });
        } catch (e) {}
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderWidgets, { once: true });
  } else {
    renderWidgets();
  }
  setInterval(renderWidgets, 30000);

  let lastLang = document.documentElement.lang;
  new MutationObserver(() => {
    if (document.documentElement.lang !== lastLang) {
      lastLang = document.documentElement.lang;
      renderWidgets();
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  window.CoffeeColdBrew = {
    COLD_BREW_PRESETS,
    openDialog,
    openFinishDialog,
    getActive,
    loadActive,
    setActive,
    renderWidgets,
    computeColdBrew,
    remainingMs,
    formatRemaining
  };
})();
