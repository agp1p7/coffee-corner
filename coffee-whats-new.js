// coffee-whats-new.js
// 版本更新功能提示（每次發版自動提示一次，並可在設定頁隨時重看）
(function () {
  'use strict';

  const RELEASE_ID = '2026-12-26-v3.5';
  const STORAGE_KEY = 'yiyu-coffee-whats-new-seen';
  const ONBOARDING_KEY = 'yiyu-coffee-onboarding-seen-v1';

  const RELEASE_NOTES = {
    id: RELEASE_ID,
    versionZh: '最新功能一覽（v3.5）',
    versionEn: 'What’s New (v3.5)',
    subtitleZh: '公開發佈版：精簡沖煮台、溫潤音效、熱感收據／手寫分享卡與 30 秒首沖',
    subtitleEn: 'Launch & Design Edition: refined studio, warm brew chimes, viral share cards & 30s setup',
    items: [
      {
        titleZh: '✨ 沖煮台精簡工具列與 6 款旗艦主題分級',
        titleEn: '✨ Streamlined Brew Studio & Flagship Theme Tiers',
        descZh: '將沖煮教室、冷泡、版本歷史與萃取診斷收整至單一「⋯ 工具」選單，主畫面更專注；12 主題劃分為 6 款旗艦精選與更多主題，全站換上客製快搜下拉選單。',
        descEn: 'Folded Brew School, Cold Brew, Version History & Diagnostics into a single "Tools" menu; organized 12 themes into 6 Flagship picks + More Themes with custom quick-search dropdowns.'
      },
      {
        titleZh: '🎵 溫潤手沖木質音效與液面節奏視覺',
        titleEn: '🎵 Warm Web Audio Chimes & Live Liquid Pour Rhythm',
        descZh: '以純 Web Audio 合成木琴與水滴提示音取代生硬嗶聲（搭配細緻震動回饋）；沖煮畫面背景隨注水進度溫柔上升並脈動提示配速。',
        descEn: 'Replaced harsh beeps with synthesized warm wood-chime & water-drop tones plus subtle haptics, paired with a calm rising liquid level backdrop during pouring.'
      },
      {
        titleZh: '🧾 全新「熱感收據」與「日系手寫小卡」分享圖卡',
        titleEn: '🧾 New Café Receipt & Japanese Tasting Note Share Cards',
        descZh: '分享沖煮紀錄新增「熱感紙收據」與「和紙手寫小卡」兩款新模板，可附上專屬 QR Code 讓好友一掃匯入同款配方。',
        descEn: 'Share cups as serrated thermal Café Receipts or ruled Washi Tasting Note cards—complete with an optional scannable QR code to import the exact recipe.'
      },
      {
        titleZh: '⚡ 30 秒專屬首沖引導與水彩空狀態插畫',
        titleEn: '⚡ 30-Second Personalized Setup & Editorial Empty States',
        descZh: '新手開啟即可點選濾杯與磨豆機，一鍵設為主力器材並建立對應刻度的專屬首沖配方；豆庫、日記與月報空白頁全面加入溫潤水彩插畫引導。',
        descEn: 'Pick your brewer & grinder in 30 seconds to star primary gear and generate a calibrated starter recipe, complemented by watercolor empty-state illustrations.'
      },
      {
        titleZh: '🚀 啟動效能瘦身、離線快取與隱私／帳號管理',
        titleEn: '🚀 Faster Lazy Loading, Offline Cache & Privacy Controls',
        descZh: '重型圖卡與探索模組改採按需載入大幅加速首屏；新增隱私政策、使用條款、意見回報與「一鍵刪除雲端帳號與資料」完整自主控制。',
        descEn: 'On-demand lazy loading speeds up startup while preserving full offline caching; added Privacy Policy, Terms, feedback link, and 1-click cloud account & data deletion.'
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
