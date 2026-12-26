// coffee-whats-new.js
// 版本更新功能提示（每次發版自動提示一次，並可在設定頁隨時重看）
(function () {
  'use strict';

  const RELEASE_ID = '2026-12-26-v3.4';
  const STORAGE_KEY = 'yiyu-coffee-whats-new-seen';
  const ONBOARDING_KEY = 'yiyu-coffee-onboarding-seen-v1';

  const RELEASE_NOTES = {
    id: RELEASE_ID,
    versionZh: '最新功能一覽（v3.4）',
    versionEn: 'What’s New (v3.4)',
    subtitleZh: '全站客製主題選單、12 主題視覺統一與行動端健檢升級',
    subtitleEn: 'Themed custom dropdowns, 12-theme unification & mobile polish',
    items: [
      {
        titleZh: '✨ 全站主題化客製下拉選單（含長清單快搜）',
        titleEn: '✨ Themed Custom Dropdowns with Quick Search',
        descZh: '沖煮台、配方庫、磨豆機與各視窗下拉選單全面換上客製主題元件，支援鍵盤操作與彈窗頂層顯示；超過 10 個選項時自動提供關鍵字搜尋。',
        descEn: 'Replaced native dropdowns across Studio, Champions, grinders, and modals with custom 12-theme menus featuring keyboard navigation and auto quick-search for 10+ options.'
      },
      {
        titleZh: '🎨 12 主題全模組視覺統一與對比度升級',
        titleEn: '🎨 Unified 12-Theme Visual System & Contrast Polish',
        descZh: '名家配方庫、分享、沖煮教室、冷泡、風味輪與新手導覽全面對齊 12 種主題色票，並提升高對比警示按鈕、主題預覽圖示與淺色系細節辨識度。',
        descEn: 'Unified Champions, Share, Brew School, Cold Brew, Flavor Wheel, and Onboarding under all 12 themes with crisper danger button contrast and centered swatch previews.'
      },
      {
        titleZh: '📱 手機介面優化與全站核心健檢',
        titleEn: '📱 Mobile Layout Polish & Core Reliability Fixes',
        descZh: '精簡手機頂欄與懸浮「開始沖煮」列、修正窄螢幕彈窗按鈕排版；強化冷泡紀錄驗證、沖煮退回上一步、品飲診斷一鍵套用與離線同步穩定度。',
        descEn: 'Refined compact mobile header, floating Start Brew dock, and modal wrapping; hardened cold-brew validation, auto-mode step-back, post-brew diagnostics, and offline sync.'
      },
      {
        titleZh: '🎓 新手沖煮教室（手沖 ＋ 愛樂壓圖解分鏡）',
        titleEn: '🎓 Beginner Brew School (Pour-Over & AeroPress)',
        descZh: '手沖 V60 與愛樂壓各 5 步圖解分鏡教學，提供慢動作／暫停與重播控制、常見新手失誤避雷提示，並支援一鍵帶入新手配方直接開沖。',
        descEn: '5-step illustrated guides for Pour-Over (V60) and AeroPress with slow-motion, pause & replay controls, rookie mistake tips, and 1-click starter recipe loading.'
      },
      {
        titleZh: '即時注水配速導引、30 款磨豆機換算與 8–16 小時冷泡',
        titleEn: 'Live Pour Pace Guide, 30 Grinder Curves & 8–16h Cold Brew',
        descZh: '沖煮時免藍牙秤即看即時應達克數、自動亮屏與 3 秒預告；支援 30 款磨豆機換算、刻度 ±1 快調與 8–16 小時長時冷泡計時。',
        descEn: 'Track real-time target weight with auto wake lock and 3s cues, switch among 30 calibrated grinders with ±1 steppers, and time 8–16h cold brews.'
      },
      {
        titleZh: 'SCA 風味輪、咖啡月報、味覺洞察、產區護照與年度回顧',
        titleEn: 'SCA Flavor Wheel, Monthly Report, Insights, Passport & Wrapped',
        descZh: '品飲單內建純 SVG 風味輪與 3/8 分降溫提醒；「我的咖啡」一鍵查看合併帳本、月預算、味覺甜蜜點、世界產區集章與 9:16 年度回顧圖卡。',
        descEn: 'Tap petals on the SVG flavor wheel with 3m/8m alerts; explore combined home/café reports, inline monthly budget, sweet-spot charts, origin stamps, and 9:16 Annual Wrapped.'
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
    btn.textContent = L('查看最近更新內容', 'View what’s new');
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
    if (btn) btn.textContent = L('查看最近更新內容', 'View what’s new');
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
