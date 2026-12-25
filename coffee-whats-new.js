// coffee-whats-new.js
// 版本更新功能提示（每次發版自動提示一次，並可在設定頁隨時重看）
(function () {
  'use strict';

  const RELEASE_ID = '2026-12-25-v3.3';
  const STORAGE_KEY = 'yiyu-coffee-whats-new-seen';
  const ONBOARDING_KEY = 'yiyu-coffee-onboarding-seen-v1';

  const RELEASE_NOTES = {
    id: RELEASE_ID,
    versionZh: '最新功能一覽（v3.3）',
    versionEn: 'What’s New (v3.3)',
    subtitleZh: '近期新增的核心沖煮、品飲與咖啡手札功能',
    subtitleEn: 'New brewing, tasting, and coffee journal features',
    items: [
      {
        titleZh: '🎓 新手沖煮教室（手沖 ＋ 愛樂壓互動動畫）',
        titleEn: '🎓 Beginner Brew School (Pour-Over & AeroPress Animations)',
        descZh: '手沖 V60 與愛樂壓各 5 步互動動畫教學，提供慢動作／暫停與重播控制、常見新手失誤避雷提示，並支援一鍵帶入新手配方直接開沖。',
        descEn: '5-step animated guides for Pour-Over (V60) and AeroPress with slow-motion, pause & replay controls, rookie mistake tips, and 1-click starter recipe loading.'
      },
      {
        titleZh: '即時注水配速導引 ＋ 自動亮屏 ＋ 3 秒預告',
        titleEn: 'Live Pour Pace Guide, Auto Wake Lock & 3s Pre-Step Cue',
        descZh: '沖煮時免藍牙秤即可看即時應達克數與圓環配速點，開始計時自動保持亮屏、段尾剩 3 秒預告下一步，誤按可隨時退回上一步。',
        descEn: 'Follow real-time target weight and the moving gauge dot without smart scales, with auto wake lock, 3-second cues, and step-back.'
      },
      {
        titleZh: '30 款磨豆機換算、刻度 ±1 快調與真冷泡計時',
        titleEn: '30 Grinder Curves, Inline ±1 Dial Steppers & 8–16h Cold Brew',
        descZh: '沖煮台「建議研磨」直接切換 30 款磨豆機並套用歸零偏移；個人讀數支援 1圈2／4.3 與 −／＋ 一鍵調格；新增 8–16 小時冷泡浸泡追蹤。',
        descEn: 'Switch among 30 calibrated grinders with zero-offset math, step personal dials (1r 2 / 4.3) with ±1 buttons, and track 8–16h cold brews.'
      },
      {
        titleZh: 'SCA 互動風味輪、熱／溫／涼筆記與診斷一鍵調格',
        titleEn: 'SCA Flavor Wheel, Hot/Warm/Cool Notes & 1-Click Grind Diagnostics',
        descZh: '品飲單新增純 SVG 風味輪、[熱]/[溫]/[涼] 快插標籤、3/8 分降溫提醒與豆袋風味命中率；萃取診斷可直接一鍵調細或調粗 1 格。',
        descEn: 'Tap petals on the 2-tier SVG flavor wheel, tag Hot/Warm/Cool stages with 3m/8m alerts, track bag flavor hit rate, and step grind from diagnostics.'
      },
      {
        titleZh: '咖啡月報、味覺洞察、產區護照與年度回顧',
        titleEn: 'Monthly Report, Taste Insights, Origin Passport & Annual Wrapped',
        descZh: '「我的咖啡」4 格探索卡一鍵開啟：自沖＋外喝合併帳本、個人味覺指紋與甜蜜點圖表、世界產區和紙集章護照，以及 9:16 年度咖啡回顧限動圖卡。',
        descEn: '1-tap access in My Coffee to combined home/café reports, taste fingerprint & sweet-spot charts, origin stamp passport, and 9:16 Annual Wrapped.'
      },
      {
        titleZh: '正反面拍豆袋、拍咖啡小卡與封存豆換豆',
        titleEn: 'Dual-Side Bag Scan, Café Card Scan & Archived Bean Picker',
        descZh: '拍豆袋支援一次選正反 2 張並補抓袋重與價格；店家紀錄支援拍小卡填表、依店家歸檔與一鍵轉入豆庫；沖煮台換豆可直接搜尋並選用封存豆。',
        descEn: 'Scan front & back bag photos with weight/price, scan café cards, group visits by shop, send café beans to your library, and search archived beans.'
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
