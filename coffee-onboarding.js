// coffee-onboarding.js
// 新手教學與使用說明（4 步互動導覽 + 快捷前往按鈕）
(function () {
  'use strict';
  if (typeof document === 'undefined' || document.getElementById('coffeeOnboardingDialog')) return;

  const STORAGE_KEY = 'yiyu-coffee-onboarding-seen-v1';
  const isEn = () => document.documentElement.lang === 'en';
  const L = (zh, en) => (isEn() ? en : zh);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));

  const STEPS = [
    {
      num: '01',
      tagZh: '沖煮台準備',
      tagEn: 'Brew Deck',
      titleZh: '選配方、換豆換磨豆機、微調刻度一頁完成',
      titleEn: 'Pick recipes, swap beans & grinders, and tune dials in one place',
      descZh: '沖煮前的參數都在「沖煮台」直接調整，不覆蓋原配方；想改分段步驟再點右上角「編輯」。',
      descEn: 'Adjust everything before pouring right on the Brew tab without overwriting your saved recipe—open Edit only when changing pour steps.',
      bulletsZh: [
        '點「專家配方」瀏覽 136 款手沖、Switch、愛樂壓、冰沖與特調配方，或用上方輔助列開啟「🧊 冷泡計時」、「版本歷史」與「萃取診斷」。',
        '點粉量／水溫格或粉水比（1:14–1:18）與成品量（ml）即可等比換算熱水與冰塊；選 0 杯新豆會自動提示參考首沖參數。',
        '在「建議研磨」卡片直接切換 30 款磨豆機換算刻度，個人讀數支援「1圈2」「4.3」並可直接按 −／＋ 微調 1 格。'
      ],
      bulletsEn: [
        'Tap "Champions" for 136 pour-over, Switch, AeroPress, iced & drink recipes, or use the sub-bar for Cold Brew (8–16h), Version History & Diagnostics.',
        'Tap DOSE, TEMP, ratio (1:14–1:18), or target cup yield (ml) to scale water and ice proportionally; new beans show a local first-brew starter hint.',
        'Switch among 30 calibrated grinders inside the Grind card and step personal dials (e.g. 1r 2, 4.3) inline with − / + buttons.'
      ],
      actionZh: '開啟專家配方庫 →',
      actionEn: 'Open Champion Recipes →',
      showBrewSchool: true,
      runAction: () => {
        const btn = document.getElementById('openChampionLibraryStudio') || document.getElementById('cvStudioChampBtn');
        if (btn) btn.click();
      }
    },
    {
      num: '02',
      tagZh: '豆庫與器材',
      tagEn: 'Beans & Gear',
      titleZh: '拍豆袋自動建檔、自動扣克數算單杯成本',
      titleEn: 'Scan bean bags, auto-track remaining grams & per-cup cost',
      descZh: '建好豆庫與常用器材（★ 主力）後，每沖一杯都會自動扣減剩餘粉量、追蹤養豆天數與單杯成本。',
      descEn: 'Log your beans and star (★) your primary gear once—every completed brew automatically tracks stock, bean age, and cost per cup.',
      bulletsZh: [
        '拍豆袋支援一次選取正反 2 張照片，自動辨識豆名、烘豆商、焙度、風味、袋重與價格（需登入 Google）。',
        '喝完的豆子按「喝完了」移入封存區（還能一鍵整理「復盤手記」），沖煮台點「換豆」可搜尋並隨時選回封存豆。',
        '「我的器材」內建 66 款濾杯與磨豆機一鍵加入，磨豆機可填「歸零偏移」自動套用到全站建議刻度。'
      ],
      bulletsEn: [
        'Snap or choose up to 2 bag photos (front & back) to auto-fill bean info, tasting notes, weight, and price (Google sign-in required).',
        'Mark finished bags as "Finished" to archive them with a 1-click Bag Reflection note—still searchable anytime in the Brew Deck bean picker.',
        'Quick-add from 66 common drippers and grinders under Equipment, and set a grinder zero-offset that auto-calibrates all recipes.'
      ],
      actionZh: '前往我的咖啡（豆庫／器材）→',
      actionEn: 'Go to My Coffee (Beans & Gear) →',
      runAction: () => {
        const tab = document.querySelector('nav button[data-tab="history"]');
        if (tab) tab.click();
      }
    },
    {
      num: '03',
      tagZh: '引導沖煮與品飲',
      tagEn: 'Guided Brew & Taste',
      titleZh: '即時配速導引專注沖煮，用風味輪記下這杯',
      titleEn: 'Pour with live pace guidance & log flavors with the SCA wheel',
      descZh: '開始計時自動保持螢幕常亮並防重整遺失進度；沖完可先存紀錄，等降溫後再慢慢補評。',
      descEn: 'Brewing automatically keeps the screen awake and recovers if reloaded; save immediately and record tasting notes as the cup cools.',
      bulletsZh: [
        '引導頁第一屏同時顯示「注水至 X g」大字、免硬體「即時配速導引」與圓環配速點；段尾剩 3 秒預告下一步，誤按可退回上一步。',
        '品飲單內建「SCA 互動風味輪」、[熱]/[溫]/[涼] 三溫層快插、3/8 分溫涼提醒與即時「豆袋風味命中率」。',
        '覺得太酸太苦時點「萃取診斷」，會依本杯實測時間、水溫與豆齡給具體建議，並能一鍵調細／調粗研磨 1 格。'
      ],
      bulletsEn: [
        'First screen shows target water, live pour pace weight, and a moving gauge dot—plus 3-second pre-step cues and a step-back button.',
        'Log tasting notes with the interactive SCA Flavor Wheel, [Hot]/[Warm]/[Cool] stage tags, 3m/8m cool-down alerts, and bag flavor match rate.',
        'Use Extraction Diagnostics for concrete advice grounded in your actual brew time, temp, and bean age, with 1-click grind adjustments.'
      ],
      actionZh: '回到沖煮台開始 →',
      actionEn: 'Go to Brew Deck →',
      showBrewSchool: true,
      runAction: () => {
        const tab = document.querySelector('nav button[data-tab="brew"]');
        if (tab) tab.click();
      }
    },
    {
      num: '04',
      tagZh: '月報、護照與同步',
      tagEn: 'Insights, Passport & Sync',
      titleZh: '自沖＋跑店全紀錄，跨裝置同步與離線可用',
      titleEn: 'Home + café ledger, origin passport, wrapped & cloud sync',
      descZh: '在「我的咖啡」上方 4 格探索卡就能一鍵回看數據、集章與年度故事，資料也能安全跨裝置同步。',
      descEn: 'Open your reports, palate lab, origin stamps, and annual recap straight from the 4-card strip in My Coffee.',
      bulletsZh: [
        '4 格探索卡直達：「咖啡月報」（自沖＋外喝帳本與預算）、「味覺洞察」（個人偏好與甜蜜點圖）、「產區護照」集章冊與「年度回顧」9:16 限動卡。',
        '「店家紀錄」支援拍咖啡小卡自動填表、依店家歸檔、一鍵轉入自宅豆庫並比對「店裡喝 vs 自己沖」。',
        '「設定」登入 Google 即自動雙向同步（含 7 天衝突備份還原）；支援離線開啟與 JSON 完整備份匯入預覽。'
      ],
      bulletsEn: [
        '4-card strip opens Monthly Report (home + café budget), Taste Insights (sweet-spot plots), World Origin Passport, and 9:16 Annual Wrapped.',
        'Café Log supports scanning tasting cards, grouping by shop, 1-tap adding café beans to your home catalog, and comparing café vs home brews.',
        'Sign in with Google in Settings for automatic two-way sync (with 7-day conflict backups), offline support, and JSON backup/import preview.'
      ],
      actionZh: '前往設定（同步／主題／備份）→',
      actionEn: 'Go to Settings (Sync & Backup) →',
      runAction: () => {
        const tab = document.querySelector('nav button[data-tab="settings"]');
        if (tab) tab.click();
        const box = document.getElementById('cloudSyncBox');
        if (box) setTimeout(() => box.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
      }
    }
  ];

  if (!document.getElementById('coffeeOnboardingStyle')) {
    const style = document.createElement('style');
    style.id = 'coffeeOnboardingStyle';
    style.textContent = String.raw`
      #coffeeOnboardingDialog {
        box-sizing: border-box;
        width: min(640px, calc(100vw - 24px)) !important;
        max-width: calc(100vw - 24px) !important;
        max-height: 90vh;
        overflow: auto;
        padding: 20px !important;
        border-radius: 8px !important;
        background: var(--bg, #171512) !important;
        color: var(--ink, #ECE8E0) !important;
        border: 1px solid var(--rule-strong, rgba(236, 232, 224, 0.22)) !important;
        box-shadow: var(--card-shadow, 0 20px 56px rgba(0, 0, 0, 0.38));
      }
      #coffeeOnboardingDialog::backdrop {
        background: var(--backdrop, rgba(10, 9, 8, 0.72));
        backdrop-filter: blur(4px);
      }
      .onb-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        padding-bottom: 12px;
        border-bottom: 1px solid var(--rule, rgba(236, 232, 224, 0.12));
      }
      .onb-step-tabs {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .onb-step-pill {
        margin: 0 !important;
        min-height: 30px !important;
        padding: 3px 10px !important;
        font-size: 12px !important;
        border-radius: 4px !important;
        background: var(--surface, #211E1A) !important;
        color: var(--ink-2, #A8A095) !important;
        border: 1px solid var(--rule, rgba(236, 232, 224, 0.14)) !important;
        font-family: 'JetBrains Mono', 'Noto Sans TC', monospace;
      }
      .onb-step-pill[aria-current="step"] {
        background: var(--accent, #D98A4E) !important;
        color: var(--accent-ink, #140E09) !important;
        border-color: var(--accent, #D98A4E) !important;
        font-weight: 700 !important;
      }
      .onb-skip-btn {
        margin: 0 !important;
        min-height: 32px !important;
        padding: 4px 10px !important;
        font-size: 12.5px !important;
        border-radius: 4px !important;
        background: transparent !important;
        color: var(--ink-2, #A8A095) !important;
        border: 1px solid var(--rule, rgba(236, 232, 224, 0.16)) !important;
        white-space: nowrap;
      }
      .onb-body {
        padding: 16px 0 12px;
        display: grid;
        gap: 12px;
      }
      .onb-kicker {
        font-family: 'JetBrains Mono', 'Noto Sans TC', monospace;
        font-size: 11.5px;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--accent, #D98A4E);
      }
      .onb-title {
        margin: 0;
        font-size: 1.28rem;
        line-height: 1.35;
        color: var(--ink, #ECE8E0);
      }
      .onb-desc {
        margin: 0;
        font-size: 14px;
        line-height: 1.65;
        color: var(--ink-2, #A8A095);
      }
      .onb-bullets {
        margin: 0;
        padding: 12px 14px 12px 30px;
        border-radius: 6px;
        background: var(--surface, #211E1A);
        border: 1px solid var(--rule, rgba(236, 232, 224, 0.12));
        display: grid;
        gap: 8px;
        font-size: 13.5px;
        line-height: 1.6;
        color: var(--ink, #ECE8E0);
      }
      .onb-quick-wrap {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-start;
        gap: 8px;
      }
      .onb-quick-btn {
        margin: 0 !important;
        min-height: 38px !important;
        padding: 6px 14px !important;
        font-size: 13.5px !important;
        font-weight: 600 !important;
        border-radius: 4px !important;
        background: var(--accent-soft, rgba(217, 138, 78, 0.14)) !important;
        border: 1px solid var(--accent-border, rgba(217, 138, 78, 0.45)) !important;
        color: var(--accent, #D98A4E) !important;
      }
      .onb-quick-btn:hover {
        background: var(--accent, #D98A4E) !important;
        color: var(--accent-ink, #140E09) !important;
      }
      .onb-quick-secondary {
        margin: 0 !important;
        min-height: 38px !important;
        padding: 6px 14px !important;
        font-size: 13.5px !important;
        font-weight: 500 !important;
        border-radius: 4px !important;
        background: var(--surface, #211E1A) !important;
        border: 1px solid var(--rule-strong, rgba(236, 232, 224, 0.22)) !important;
        color: var(--ink-2, #A8A095) !important;
      }
      .onb-quick-secondary:hover {
        border-color: var(--accent-border, rgba(217, 138, 78, 0.45)) !important;
        color: var(--ink, #ECE8E0) !important;
      }
      .onb-foot {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        padding-top: 12px;
        border-top: 1px solid var(--rule, rgba(236, 232, 224, 0.12));
      }
      .onb-foot button {
        margin: 0 !important;
        min-height: 40px !important;
        padding: 7px 16px !important;
        font-size: 14px !important;
        border-radius: 4px !important;
      }
      .onb-next-btn {
        background: var(--accent, #D98A4E) !important;
        color: var(--accent-ink, #140E09) !important;
        border-color: var(--accent, #D98A4E) !important;
        font-weight: 700 !important;
      }
      html body button#cvGuideHelpBtn {
        min-height: 32px !important;
        min-width: 32px !important;
        padding: 4px 9px !important;
        border-radius: 4px !important;
        background: var(--surface, #211E1A) !important;
        border: 1px solid var(--rule-strong, rgba(236, 232, 224, 0.2)) !important;
        color: var(--ink-2, #A8A095) !important;
        font-family: 'JetBrains Mono', sans-serif !important;
        font-size: 12.5px !important;
        font-weight: 600 !important;
        margin: 0 !important;
      }
      html body button#cvGuideHelpBtn:hover {
        border-color: var(--accent, #D98A4E) !important;
        color: var(--accent, #D98A4E) !important;
      }
      #openOnboardingGuide {
        margin: 8px 0 4px !important;
        font-size: 14px !important;
        font-weight: 600 !important;
      }
      @media (max-width: 599px) {
        #coffeeOnboardingDialog {
          padding: 15px !important;
        }
        .onb-title {
          font-size: 1.12rem;
        }
        .onb-step-pill {
          padding: 3px 8px !important;
          font-size: 11px !important;
        }
      }
    `;
    document.head.append(style);
  }

  let stepIdx = 0;
  const dialog = document.createElement('dialog');
  dialog.id = 'coffeeOnboardingDialog';
  dialog.setAttribute('data-coffee-user-text', 'true');
  document.body.append(dialog);

  function launchBrewSchool() {
    if (window.CoffeeBrewSchool && typeof window.CoffeeBrewSchool.openDialog === 'function') {
      window.CoffeeBrewSchool.openDialog('pourover');
    }
  }

  function markSeen() {
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch (e) {}
  }

  dialog.addEventListener('cancel', () => markSeen());

  function renderDialog() {
    const en = isEn();
    const s = STEPS[stepIdx] || STEPS[0];
    const isFirst = stepIdx === 0;
    const isLast = stepIdx === STEPS.length - 1;

    dialog.replaceChildren();

    const head = document.createElement('div');
    head.className = 'onb-head';
    const tabs = document.createElement('div');
    tabs.className = 'onb-step-tabs';
    STEPS.forEach((item, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'onb-step-pill';
      if (i === stepIdx) b.setAttribute('aria-current', 'step');
      b.textContent = `${item.num} ${en ? item.tagEn : item.tagZh}`;
      b.onclick = () => {
        stepIdx = i;
        renderDialog();
      };
      tabs.append(b);
    });
    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'onb-skip-btn';
    skipBtn.textContent = en ? 'Skip ✕' : '略過 ✕';
    skipBtn.onclick = () => {
      markSeen();
      dialog.close();
    };
    head.append(tabs, skipBtn);

    const body = document.createElement('div');
    body.className = 'onb-body';
    const bullets = en ? s.bulletsEn : s.bulletsZh;
    body.innerHTML = `
      <div class="onb-kicker">STEP ${s.num} / 0${STEPS.length} · ${esc(en ? s.tagEn : s.tagZh)}</div>
      <h2 class="onb-title">${esc(en ? s.titleEn : s.titleZh)}</h2>
      <p class="onb-desc">${esc(en ? s.descEn : s.descZh)}</p>
      <ul class="onb-bullets">${bullets.map(line => `<li>${esc(line)}</li>`).join('')}</ul>
    `;

    const quickWrap = document.createElement('div');
    quickWrap.className = 'onb-quick-wrap';
    const quickBtn = document.createElement('button');
    quickBtn.type = 'button';
    quickBtn.className = 'onb-quick-btn';
    quickBtn.textContent = en ? s.actionEn : s.actionZh;
    quickBtn.onclick = () => {
      markSeen();
      dialog.close();
      if (typeof s.runAction === 'function') s.runAction();
    };
    quickWrap.append(quickBtn);
    if (s.showBrewSchool) {
      const schoolBtn = document.createElement('button');
      schoolBtn.type = 'button';
      schoolBtn.className = 'onb-quick-secondary';
      schoolBtn.textContent = en
        ? '🎓 Animated Pour-Over & AeroPress Guide'
        : '🎓 新手手沖／愛樂壓動畫教學';
      schoolBtn.onclick = () => {
        markSeen();
        dialog.close();
        launchBrewSchool();
      };
      quickWrap.append(schoolBtn);
    }
    body.append(quickWrap);

    const foot = document.createElement('div');
    foot.className = 'onb-foot';
    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.textContent = en ? '← Previous' : '← 上一步';
    prevBtn.disabled = isFirst;
    prevBtn.onclick = () => {
      if (stepIdx > 0) {
        stepIdx--;
        renderDialog();
      }
    };

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'onb-next-btn';
    nextBtn.textContent = isLast
      ? (en ? 'Start brewing ✓' : '開始使用 ✓')
      : (en ? 'Next step →' : '下一步 →');
    nextBtn.onclick = () => {
      if (isLast) {
        markSeen();
        dialog.close();
      } else {
        stepIdx++;
        renderDialog();
      }
    };
    foot.append(prevBtn, nextBtn);

    dialog.append(head, body, foot);
  }

  function openGuide(startStep = 0) {
    stepIdx = Math.max(0, Math.min(STEPS.length - 1, startStep));
    renderDialog();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }

  function mountTriggers() {
    const actions = document.querySelector('#cvHeaderBar .cv-header-actions');
    if (actions && !document.getElementById('cvGuideHelpBtn')) {
      const helpBtn = document.createElement('button');
      helpBtn.type = 'button';
      helpBtn.id = 'cvGuideHelpBtn';
      helpBtn.setAttribute('data-coffee-user-text', 'true');
      helpBtn.textContent = '?';
      helpBtn.title = L('新手教學與使用說明', 'Quick start & usage guide');
      helpBtn.setAttribute('aria-label', L('新手教學與使用說明', 'Quick start & usage guide'));
      helpBtn.onclick = () => openGuide(0);
      const langSwitch = document.getElementById('coffeeLanguageSwitch');
      if (langSwitch && langSwitch.parentElement === actions) langSwitch.before(helpBtn);
      else actions.append(helpBtn);
    }

    const settings = document.getElementById('settings');
    if (settings && !document.getElementById('openOnboardingGuide')) {
      const sBtn = document.createElement('button');
      sBtn.type = 'button';
      sBtn.id = 'openOnboardingGuide';
      sBtn.className = 'champ-trigger-btn';
      sBtn.setAttribute('data-coffee-user-text', 'true');
      sBtn.textContent = L('📖 開啟新手教學（4 步使用指南）', '📖 Open Quick Start Guide (4 steps)');
      sBtn.onclick = () => openGuide(0);
      const usageDetails = settings.querySelector('details');
      if (usageDetails) usageDetails.before(sBtn);
      else settings.append(sBtn);
    }
    if (settings && !document.getElementById('openBrewSchoolGuide')) {
      const bBtn = document.createElement('button');
      bBtn.type = 'button';
      bBtn.id = 'openBrewSchoolGuide';
      bBtn.className = 'champ-trigger-btn';
      bBtn.setAttribute('data-coffee-user-text', 'true');
      bBtn.style.marginLeft = '8px';
      bBtn.textContent = L('🎓 新手沖煮教室（手沖／愛樂壓動畫）', '🎓 Beginner Brew School (Animated)');
      bBtn.onclick = launchBrewSchool;
      const anchor = document.getElementById('openOnboardingGuide');
      if (anchor) anchor.after(bBtn);
      else settings.append(bBtn);
    }
  }

  function refreshTriggerLabels() {
    const helpBtn = document.getElementById('cvGuideHelpBtn');
    if (helpBtn) {
      helpBtn.title = L('新手教學與使用說明', 'Quick start & usage guide');
      helpBtn.setAttribute('aria-label', L('新手教學與使用說明', 'Quick start & usage guide'));
    }
    const sBtn = document.getElementById('openOnboardingGuide');
    if (sBtn) {
      sBtn.textContent = L('📖 開啟新手教學（4 步使用指南）', '📖 Open Quick Start Guide (4 steps)');
    }
    const bBtn = document.getElementById('openBrewSchoolGuide');
    if (bBtn) {
      bBtn.textContent = L('🎓 新手沖煮教室（手沖／愛樂壓動畫）', '🎓 Beginner Brew School (Animated)');
    }
  }

  function hasExistingUserData() {
    try {
      if (typeof db !== 'undefined' && db) {
        if (Array.isArray(db.cups) && db.cups.length > 0) return true;
        if (Array.isArray(db.recipes) && db.recipes.length > 2) return true;
        if (db.beanCatalog && Array.isArray(db.beanCatalog.items) && db.beanCatalog.items.length > 0) return true;
        if (db.equipment && Array.isArray(db.equipment.items) && db.equipment.items.length > 0) return true;
      }
    } catch (e) {}
    return false;
  }

  function maybeAutoOpen() {
    mountTriggers();
    let seen = false;
    try {
      seen = localStorage.getItem(STORAGE_KEY) === '1';
    } catch (e) {}
    if (seen) return;

    if (hasExistingUserData()) {
      markSeen();
      return;
    }

    if (location.hash && /^#(r|s|share-recipe|share|recipe)=/i.test(location.hash)) {
      markSeen();
      return;
    }

    openGuide(0);
  }

  function init() {
    mountTriggers();
    setTimeout(maybeAutoOpen, 420);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  let lastLang = document.documentElement.lang;
  new MutationObserver(() => {
    const next = document.documentElement.lang;
    if (next === lastLang) return;
    lastLang = next;
    refreshTriggerLabels();
    if (dialog.open) renderDialog();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  if (typeof window !== 'undefined') {
    window.CoffeeOnboarding = { open: openGuide };
  }
})();
