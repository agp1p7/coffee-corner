// coffee-whats-new.js
// 版本更新功能提示（每次發版自動提示一次，並可在設定頁隨時重看）
(function () {
  'use strict';

  const RELEASE_ID = '2026-12-31-v4.0';
  const STORAGE_KEY = 'yiyu-coffee-whats-new-seen';
  const ONBOARDING_KEY = 'yiyu-coffee-onboarding-seen-v1';

  const RELEASE_NOTES = {
    id: RELEASE_ID,
    versionZh: '最新功能一覽（v4.0）',
    versionEn: "What's New (v4.0)",
    subtitleZh: 'v4.0 專業沖煮工作流全面升級：豆單記憶、智慧秤直連、A/B 盲測與流暢體驗',
    subtitleEn: 'v4.0 Craft Workflow Edition: per-bean memory, BLE scale link, A/B blind tests & faster UX',
    items: [
      {
        titleZh: '🫘 單豆最佳參數記憶、養豆適飲期與尾豆清袋／雙豆拼配',
        titleEn: '🫘 Per-Bean Best Params, Rest Window & Tail-of-Bag / Blending',
        descZh: '每支豆自動記住你沖過最高分的水溫、研磨與粉水比，清楚標示養豆適飲期；見底自動提示清袋封存，也支援自組雙豆拼配比例。',
        descEn: 'Automatically recalls your highest-rated temp, grind & ratio per bean, tracks roast rest windows, prompts to archive nearly-empty bags on save, and supports custom 2-bean blends.'
      },
      {
        titleZh: '📷 拍豆袋正反雙拍預覽（旋轉／裁切）與連續掃下一包',
        titleEn: '📷 Dual-Side Bag Scan Preview (Rotate / Crop) & Continuous Scan',
        descZh: '拍豆袋辨識新增正反面雙拍預覽，可即時旋轉與裁切標籤區域提升準確度，存完一包直接連續掃下一包豆子建檔更省時。',
        descEn: 'Preview front & back coffee bag photos with quick rotate & crop before OCR, and chain straight into scanning the next bag right after saving.'
      },
      {
        titleZh: '⏱️ Switch 雙水溫／閥門狀態徽章、濕手大按鈕與濾乾停錶',
        titleEn: '⏱️ Switch Dual-Temp & Valve Badges, Wet-Hand Controls & Drawdown Stop',
        descZh: '引導沖煮支援 Switch 浸漬雙水溫與開關閥即時狀態徽章，放大濕手好按的主要按鈕，並支援分段計時與濾乾即時停錶紀錄。',
        descEn: 'Guided brewing adds live Switch valve state & dual-temp cues, larger wet-hand friendly buttons, per-step split capture, and one-tap drawdown stop.'
      },
      {
        titleZh: '⚖️ 選配藍牙智慧電子秤直連、濾紙／水質連動診斷與 A/B 盲測對照',
        titleEn: '⚖️ Optional BLE Smart Scale, Filter/Water Diagnostics & A/B Blind Tests',
        descZh: '選配連線相容藍牙手沖秤同步克數與注水曲線；萃取診斷納入濾紙流速與水質條件，沖完可一鍵比較同豆上一杯或展開 A/B 盲測。',
        descEn: 'Optionally pair compatible Bluetooth coffee scales for live weight & pour traces, diagnose extraction with filter/water context, compare with your last cup of the same bean, and run A/B blind tests.'
      },
      {
        titleZh: '⚡ 手機沖煮台排版、雙欄分享卡預覽與底層效能全面提速',
        titleEn: '⚡ Mobile Brew Studio Polish, Split Share Card Preview & Faster Engine',
        descZh: '優化手機版沖煮台與新手／專家配方置底按鈕免捲動操作，分享卡改為雙欄即時預覽，並全面瘦身渲染與儲存流程大幅提速。',
        descEn: 'Refined mobile Brew Studio layout with sticky modal CTAs, side-by-side share card live preview, and leaner rendering & storage pipelines across the app.'
      }
    ]
  };

  function shouldAutoShow(storage) {
    if (!storage) return false;
    try {
      const seenRelease = storage.getItem(STORAGE_KEY);
      if (seenRelease === RELEASE_ID) return false;
      // 若使用者尚未看過新手導覽，先讓新手導覽顯示，避免兩個彈窗相撞
      const seenOnboarding = storage.getItem(ONBOARDING_KEY);
      if (!seenOnboarding) return false;
      return true;
    } catch (e) {
      return false;
    }
  }

  function markSeen(storage) {
    if (!storage) return;
    try {
      storage.setItem(STORAGE_KEY, RELEASE_ID);
    } catch (e) {}
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { RELEASE_ID, STORAGE_KEY, ONBOARDING_KEY, RELEASE_NOTES, shouldAutoShow, markSeen };
  }

  if (typeof document === 'undefined' || document.getElementById('coffeeWhatsNewDialog')) return;

  const isEn = () => document.documentElement.lang === 'en';
  const L = (zh, en) => (isEn() ? en : zh);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));

  if (!document.getElementById('coffeeWhatsNewStyle')) {
    const style = document.createElement('style');
    style.id = 'coffeeWhatsNewStyle';
    style.textContent = `
      dialog#coffeeWhatsNewDialog {
        width: min(560px, calc(100vw - 24px));
        max-height: min(82vh, 660px);
        overflow: auto;
        padding: 0 24px 22px;
        border-radius: 10px;
        border: 1px solid var(--rule-strong, #444);
        background: var(--surface, #1a1816);
        color: var(--ink, #f4f1ea);
      }
      dialog#coffeeWhatsNewDialog::backdrop {
        background: var(--backdrop, rgba(0, 0, 0, 0.72));
      }
      .wn-head {
        position: sticky;
        top: 0;
        z-index: 2;
        background: var(--surface, #1a1816);
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        padding: 20px 0 14px;
        border-bottom: 1px solid var(--rule, rgba(255, 255, 255, 0.12));
      }
      .wn-head h2 {
        margin: 0;
        font-size: 1.2rem;
        font-weight: 600;
        color: var(--ink, #f4f1ea);
      }
      .wn-sub {
        margin: 4px 0 0;
        font-size: 13px;
        color: var(--ink-2, #b8b0a4);
        line-height: 1.5;
      }
      .wn-list {
        list-style: none;
        margin: 16px 0 18px;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .wn-item {
        padding: 12px 14px;
        border: 1px solid var(--rule, rgba(255, 255, 255, 0.12));
        border-radius: 6px;
        background: var(--bg, #12100f);
      }
      .wn-item-title {
        font-size: 14px;
        font-weight: 600;
        color: var(--ink, #f4f1ea);
        margin: 0 0 4px;
      }
      .wn-item-desc {
        font-size: 12.5px;
        color: var(--ink-2, #b8b0a4);
        margin: 0;
        line-height: 1.6;
      }
      .wn-foot {
        display: flex;
        justify-content: flex-end;
        align-items: center;
        gap: 8px;
        padding-top: 12px;
        border-top: 1px solid var(--rule, rgba(255, 255, 255, 0.12));
      }
      .wn-primary {
        min-height: 40px !important;
        padding: 8px 18px !important;
        background: var(--accent, #c78b4b) !important;
        color: var(--accent-ink, #140e09) !important;
        border-color: var(--accent, #c78b4b) !important;
        font-weight: 600 !important;
      }
      #openWhatsNewBtn {
        margin-top: 8px;
      }
    `;
    document.head.append(style);
  }

  const dialog = document.createElement('dialog');
  dialog.id = 'coffeeWhatsNewDialog';
  dialog.setAttribute('data-coffee-user-text', 'true');
  document.body.append(dialog);

  function renderDialog() {
    const en = isEn();
    const itemsHtml = RELEASE_NOTES.items.map(item => `
      <li class="wn-item">
        <div class="wn-item-title">${esc(en ? item.titleEn : item.titleZh)}</div>
        <p class="wn-item-desc">${esc(en ? item.descEn : item.descZh)}</p>
      </li>
    `).join('');

    dialog.innerHTML = `
      <div class="wn-head">
        <div>
          <h2>${esc(en ? RELEASE_NOTES.versionEn : RELEASE_NOTES.versionZh)}</h2>
          <p class="wn-sub">${esc(en ? RELEASE_NOTES.subtitleEn : RELEASE_NOTES.subtitleZh)}</p>
        </div>
        <button type="button" id="wnCloseTopBtn" style="margin:0 !important;min-height:36px !important;padding:6px 12px !important;">${en ? 'Close' : '關閉'}</button>
      </div>
      <ul class="wn-list">${itemsHtml}</ul>
      <div class="wn-foot">
        <button type="button" class="wn-primary" id="wnConfirmBtn">${en ? 'Got it' : '知道了'}</button>
      </div>
    `;

    const closeAll = () => {
      markSeen(typeof localStorage !== 'undefined' ? localStorage : null);
      if (dialog.open) dialog.close();
    };
    const topBtn = dialog.querySelector('#wnCloseTopBtn');
    const okBtn = dialog.querySelector('#wnConfirmBtn');
    if (topBtn) topBtn.onclick = closeAll;
    if (okBtn) okBtn.onclick = closeAll;
  }

  dialog.addEventListener('cancel', () => {
    markSeen(typeof localStorage !== 'undefined' ? localStorage : null);
  });

  function openWhatsNew() {
    renderDialog();
    if (!dialog.open) {
      try { dialog.showModal(); } catch (e) {}
    }
  }

  function mountSettingsTrigger() {
    const settings = document.getElementById('settings');
    if (!settings || document.getElementById('openWhatsNewBtn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'openWhatsNewBtn';
    btn.setAttribute('data-coffee-user-text', 'true');
    btn.textContent = L('查看最近更新內容', "View what's new");
    btn.onclick = openWhatsNew;
    const installPanel = document.getElementById('coffeeInstallPanel');
    if (installPanel) installPanel.before(btn);
    else settings.append(btn);
  }

  function scheduleAutoShow() {
    if (typeof localStorage === 'undefined') return;
    if (!shouldAutoShow(localStorage)) return;
    setTimeout(() => {
      // 避免蓋住任何已經開啟的 modal（如新手教學或分享匯入預覽）
      if (document.querySelector('dialog[open]') || (typeof run !== 'undefined' && run)) return;
      openWhatsNew();
    }, 650);
  }

  let lastLang = document.documentElement.lang;
  new MutationObserver(() => {
    if (document.documentElement.lang === lastLang) return;
    lastLang = document.documentElement.lang;
    const btn = document.getElementById('openWhatsNewBtn');
    if (btn) btn.textContent = L('查看最近更新內容', "View what's new");
    if (dialog.open) renderDialog();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      mountSettingsTrigger();
      scheduleAutoShow();
    }, { once: true });
  } else {
    mountSettingsTrigger();
    scheduleAutoShow();
  }
  setTimeout(mountSettingsTrigger, 600);

  window.CoffeeWhatsNew = {
    RELEASE_ID,
    RELEASE_NOTES,
    open: openWhatsNew,
    shouldAutoShow,
    markSeen
  };
})();
