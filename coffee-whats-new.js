// coffee-whats-new.js
// 版本更新功能提示（每次發版自動提示一次，並可在設定頁隨時重看）
(function () {
  'use strict';

  const RELEASE_ID = '2026-12-23-v2.5';
  const STORAGE_KEY = 'yiyu-coffee-whats-new-seen';
  const ONBOARDING_KEY = 'yiyu-coffee-onboarding-seen-v1';

  const RELEASE_NOTES = {
    id: RELEASE_ID,
    versionZh: '2.5 更新說明',
    versionEn: 'What’s New in v2.5',
    subtitleZh: '修復關鍵資料問題，並新增冷泡長時浸泡、配方版本歷史與匯入預覽',
    subtitleEn: 'Key reliability fixes plus true Cold Brew tracking, recipe versions, and import preview',
    items: [
      {
        titleZh: '修復豆價／袋重覆寫與診斷跨杯殘留',
        titleEn: 'Fixed Bean Weight/Price Loss & Cross-Cup Diagnostic Leak',
        descZh: '修復沖煮後重載可能清掉豆袋價格與重量的問題；統一四處每杯成本口徑；每次新沖煮自動重置診斷選項並引用本杯實際時間與水溫。',
        descEn: 'Fixed bag weight/price persistence, unified per-cup cost across views, and reset diagnostics per brew with live actual values.'
      },
      {
        titleZh: '匯入 JSON 預覽確認＋編輯草稿自動保存還原',
        titleEn: 'Backup Import Preview & Auto-Saved Edit Drafts',
        descZh: '匯入備份前先預覽內容筆數與備份日期，支援一鍵先備份現有資料再覆寫；編輯既有配方若不慎重整，可一鍵還原未儲存草稿。',
        descEn: 'Preview counts and date before overwriting on JSON import (with 1-tap safety backup), plus automatic draft recovery on reload.'
      },
      {
        titleZh: '真正的冷泡長時間浸泡流程（8–16 小時）',
        titleEn: 'True Cold Brew Immersion Flow (8–16 Hours)',
        descZh: '沖煮台與專家配方新增冷泡浸泡追蹤：設定粉量、冷水、時長並記錄開始／預計完成時間，跨重整保留剩餘時間與到時通知，過濾後直接入帳。',
        descEn: 'Track 8–16h cold brew steeps across reloads with finish time, live countdown, optional alerts, and filter-to-journal logging.'
      },
      {
        titleZh: '配方版本歷史與一鍵還原',
        titleEn: 'Recipe Version History & Restore',
        descZh: '每次儲存配方自動保存版本快照（粉量、水量、水溫、研磨、步驟），隨時可查看並還原任一舊版，並隨備份與雲端同步保留。',
        descEn: 'Every recipe save records a snapshot you can inspect and restore anytime, synced and backed up automatically.'
      },
      {
        titleZh: '離線 QR Code 分享、豆子刪除與月報趨勢',
        titleEn: 'Offline QR Sharing, Bean Deletion & Report Trends',
        descZh: '分享卡與配方彈窗支援離線 QR Code 與複製連結提示；咖啡豆新增刪除功能（保留舊紀錄豆名快照）；月報加入近期評分與成本趨勢。',
        descEn: 'Stamp offline QR codes on share cards, delete beans safely without breaking logs, and view rating/cost trends in Monthly Report.'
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
        max-height: min(86vh, 760px);
        overflow: auto;
        padding: 22px 24px;
        border-radius: 10px;
        border: 1px solid var(--rule-strong, #444);
        background: var(--surface, #1a1816);
        color: var(--ink, #f4f1ea);
      }
      dialog#coffeeWhatsNewDialog::backdrop {
        background: var(--backdrop, rgba(0, 0, 0, 0.72));
      }
      .wn-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        padding-bottom: 14px;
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
