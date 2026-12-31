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

  const QUICK_DRIPPERS = [
    {
      id: 'v60',
      name: 'HARIO V60 02',
      labelZh: 'HARIO V60 02',
      labelEn: 'HARIO V60 02',
      subZh: '錐形手沖',
      subEn: 'Conical pour-over',
      method: '手沖',
      shape: '錐形',
      material: '樹脂／塑膠',
      brand: 'HARIO',
      model: 'V60 02',
      filter: 'V60 02 濾紙',
      dose: 15,
      temp: 92,
      grindMinUm: 650,
      grindMaxUm: 780,
      grindLevel: '中細至中研磨',
      grindLevelEn: 'Medium-fine to medium',
      recipeNameZh: '我的 V60 專屬首沖（15g / 240g）',
      recipeNameEn: 'My V60 Starter Brew (15g / 240g)',
      steps: [
        { type: '悶蒸注水', sec: 10, water: 45, note: '繞圈均勻浸潤咖啡粉' },
        { type: '等待／斷水', sec: 25, water: 0, note: '悶蒸排氣 25 秒' },
        { type: '繞圈注水', sec: 25, water: 95, note: '穩定繞圈注水至 140g' },
        { type: '等待／斷水', sec: 10, water: 0, note: '液面微降後接續末段' },
        { type: '中心注水', sec: 25, water: 100, note: '柔水集中至 240g 拉出甜感' },
        { type: '滴濾／等待完成', sec: 40, water: 0, note: '待粉床流乾，總時間約 2:15' }
      ]
    },
    {
      id: 'switch',
      name: 'HARIO Switch',
      labelZh: 'HARIO Switch',
      labelEn: 'HARIO Switch',
      subZh: '浸泡／閥門',
      subEn: 'Immersion valve',
      method: '浸泡式',
      shape: '浸泡／閥門式',
      material: '玻璃',
      brand: 'HARIO',
      model: 'Switch 02',
      filter: 'V60 02 濾紙',
      dose: 15,
      temp: 93,
      grindMinUm: 700,
      grindMaxUm: 840,
      grindLevel: '中研磨',
      grindLevelEn: 'Medium',
      recipeNameZh: '我的 Switch 專屬首沖（15g / 240g）',
      recipeNameEn: 'My Switch Starter Brew (15g / 240g)',
      steps: [
        { type: '開關閥門', sec: 5, water: 0, note: '關閥：準備浸泡萃取' },
        { type: '悶蒸注水', sec: 15, water: 50, note: '均勻淋濕粉層' },
        { type: '繞圈注水', sec: 25, water: 190, note: '注滿至 240g 後輕搖' },
        { type: '等待／斷水', sec: 60, water: 0, note: '關閥浸泡 60 秒' },
        { type: '開關閥門', sec: 5, water: 0, note: '開閥放流' },
        { type: '滴濾／等待完成', sec: 45, water: 0, note: '等待完全滴濾完成，約 2:35' }
      ]
    },
    {
      id: 'aeropress',
      name: 'AeroPress',
      labelZh: 'AeroPress',
      labelEn: 'AeroPress',
      subZh: '愛樂壓反壓',
      subEn: 'Inverted AeroPress',
      method: '愛樂壓',
      shape: '其他／不適用',
      material: '樹脂／塑膠',
      brand: 'AeroPress',
      model: 'Original',
      filter: 'AeroPress 單層濾紙',
      dose: 16,
      temp: 90,
      grindMinUm: 580,
      grindMaxUm: 700,
      grindLevel: '中細研磨',
      grindLevelEn: 'Medium-fine',
      recipeNameZh: '我的愛樂壓反壓首沖（16g / 220g）',
      recipeNameEn: 'My Inverted AeroPress Starter (16g / 220g)',
      steps: [
        { type: '注水', sec: 15, water: 220, note: '反壓朝上一次注入 220g 熱水' },
        { type: '攪拌', sec: 10, water: 0, note: '前後輕攪 4–5 下讓粉均勻浸潤' },
        { type: '等待／斷水', sec: 65, water: 0, note: '浸泡 65 秒後蓋緊濾紙蓋並翻轉' },
        { type: '下壓', sec: 30, water: 0, note: '穩定緩慢下壓 30 秒，聽到嘶聲即停' }
      ]
    },
    {
      id: 'kalita',
      name: 'Kalita Wave 185',
      labelZh: 'Kalita Wave 185',
      labelEn: 'Kalita Wave 185',
      subZh: '平底濾杯',
      subEn: 'Flat-bottom',
      method: '手沖',
      shape: '平底',
      material: '陶瓷',
      brand: 'Kalita',
      model: 'Wave 185',
      filter: 'Kalita 185 波浪蛋糕濾紙',
      dose: 16,
      temp: 92,
      grindMinUm: 700,
      grindMaxUm: 820,
      grindLevel: '中研磨',
      grindLevelEn: 'Medium',
      recipeNameZh: '我的 Kalita 平底首沖（16g / 256g）',
      recipeNameEn: 'My Kalita Wave Starter (16g / 256g)',
      steps: [
        { type: '悶蒸注水', sec: 10, water: 48, note: '均勻浸潤平底粉床' },
        { type: '等待／斷水', sec: 25, water: 0, note: '悶蒸排氣 25 秒' },
        { type: '繞圈注水', sec: 25, water: 104, note: '小圈穩定注水至 152g' },
        { type: '等待／斷水', sec: 10, water: 0, note: '待水位下降' },
        { type: '繞圈注水', sec: 25, water: 104, note: '補水至 256g 維持甜感厚度' },
        { type: '滴濾／等待完成', sec: 45, water: 0, note: '自然滴濾完成，約 2:20' }
      ]
    },
    {
      id: 'clever',
      name: 'Clever 聰明濾杯',
      labelZh: 'Clever 聰明濾杯',
      labelEn: 'Clever Dripper',
      subZh: '經典浸泡',
      subEn: 'Easy immersion',
      method: '浸泡式',
      shape: '浸泡／閥門式',
      material: '樹脂／塑膠',
      brand: 'Clever',
      model: 'Dripper',
      filter: '102 梯形濾紙',
      dose: 16,
      temp: 93,
      grindMinUm: 750,
      grindMaxUm: 900,
      grindLevel: '中研磨',
      grindLevelEn: 'Medium',
      recipeNameZh: '我的聰明濾杯首沖（16g / 256g）',
      recipeNameEn: 'My Clever Dripper Starter (16g / 256g)',
      steps: [
        { type: '注水', sec: 20, water: 256, note: '先倒水再下粉更不易堵塞，共 256g' },
        { type: '攪拌', sec: 10, water: 0, note: '輕輕壓破粉殼攪勻' },
        { type: '等待／斷水', sec: 120, water: 0, note: '蓋上蓋子靜置浸泡 2 分鐘' },
        { type: '滴濾／等待完成', sec: 45, water: 0, note: '放上馬克杯自動放流完成' }
      ]
    }
  ];

  const QUICK_GRINDERS = [
    { id: 'timemore-c5-pro', name: 'Timemore C5 Pro', brand: 'Timemore', model: 'C5 Pro', unitZh: '圈數.大格.小格', unitEn: 'rot.num.sub' },
    { id: '1zpresso-zp6', name: '1Zpresso ZP6 Special', brand: '1Zpresso', model: 'ZP6 Special', unitZh: '刻度 (號.小格)', unitEn: 'Dial (num.click)' },
    { id: '1zpresso-k-ultra', name: '1Zpresso K-Ultra', brand: '1Zpresso', model: 'K-Ultra', unitZh: '刻度 (號.小格)', unitEn: 'Dial (num.click)' },
    { id: 'comandante-c40', name: 'Comandante C40 MK4', brand: 'Comandante', model: 'C40 MK4', unitZh: '格數 (clicks)', unitEn: 'Clicks' },
    { id: 'fellow-ode-g2', name: 'Fellow Ode Gen 2', brand: 'Fellow', model: 'Ode Gen 2', unitZh: '刻度 (1–11)', unitEn: 'Dial (1–11)' },
    { id: 'none', nameZh: '暫不指定', nameEn: 'Not specified' }
  ];

  const STEPS = [
    {
      num: '00',
      isQuickSetup: true,
      tagZh: '30 秒首沖',
      tagEn: '30s Setup',
      pillZh: '首沖',
      pillEn: 'Setup',
      titleZh: '30 秒配出你的第一杯專屬配方',
      titleEn: '30-sec Personalized First Brew',
      descZh: '挑出你手邊的濾杯與磨豆機，立刻幫你設為主力器材並換算好第一杯起始參數（之後隨時都能改）。',
      descEn: 'Pick your brewer and grinder below—we will star them as your primary gear and build a calibrated starter recipe right away.'
    },
    {
      num: '01',
      tagZh: '沖煮台準備',
      tagEn: 'Brew Deck',
      pillZh: '沖煮台',
      pillEn: 'Brew',
      titleZh: '選配方、換豆換磨豆機、微調刻度一頁完成',
      titleEn: 'Pick recipes, swap beans & grinders, and tune dials in one place',
      descZh: '沖煮前的參數都在「沖煮台」直接調整，不覆蓋原配方；想改分段步驟再點右上角「編輯」。',
      descEn: 'Adjust everything before pouring right on the Brew tab without overwriting your saved recipe—open Edit only when changing pour steps.',
      bulletsZh: [
        '點「專家配方」瀏覽 136 款手沖、Switch、愛樂壓、冰沖與特調配方，或點「⋯ 工具」開啟「🎓 沖煮教室」、「🧊 冷泡計時」、「版本歷史」與「萃取診斷」。',
        '點粉量／水溫格或粉水比（1:14–1:18）與成品量（ml）即可等比換算熱水與冰塊；選 0 杯新豆會自動提示參考首沖參數。',
        '在「建議研磨」卡片直接切換 30 款磨豆機換算刻度，個人讀數支援「1圈2」「4.3」並可直接按 −／＋ 微調 1 格。'
      ],
      bulletsEn: [
        'Tap "Champions" for 136 pour-over, Switch, AeroPress, iced & drink recipes, or open "⋯ Tools" for Brew School, Cold Brew (8–16h), Version History & Diagnostics.',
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
      pillZh: '豆與器材',
      pillEn: 'Beans',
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
      pillZh: '引導品飲',
      pillEn: 'Guide',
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
      pillZh: '月報同步',
      pillEn: 'Sync',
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
        width: min(660px, calc(100vw - 24px)) !important;
        max-width: calc(100vw - 24px) !important;
        max-height: min(88vh, 720px);
        overflow: hidden;
        padding: 0 !important;
        border-radius: 8px !important;
        background: var(--bg, #171512) !important;
        color: var(--ink, #ECE8E0) !important;
        border: 1px solid var(--rule-strong, rgba(236, 232, 224, 0.22)) !important;
        box-shadow: var(--card-shadow, 0 20px 56px rgba(0, 0, 0, 0.38));
      }
      #coffeeOnboardingDialog[open] {
        display: flex;
        flex-direction: column;
      }
      #coffeeOnboardingDialog::backdrop {
        background: var(--backdrop, rgba(10, 9, 8, 0.72));
        backdrop-filter: blur(4px);
      }
      .onb-head {
        flex-shrink: 0;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        padding: 14px 20px 10px;
        background: var(--bg, #171512);
        border-bottom: 1px solid var(--rule, rgba(236, 232, 224, 0.12));
      }
      .onb-step-tabs {
        display: flex;
        flex-wrap: nowrap;
        gap: 5px;
        align-items: center;
        min-width: 0;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
      }
      .onb-step-tabs::-webkit-scrollbar {
        display: none;
      }
      .onb-step-pill {
        flex-shrink: 0;
        white-space: nowrap;
        margin: 0 !important;
        min-height: 28px !important;
        padding: 2px 9px !important;
        font-size: 11.5px !important;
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
        flex-shrink: 0;
        margin: 0 !important;
        min-height: 30px !important;
        padding: 3px 10px !important;
        font-size: 12px !important;
        border-radius: 4px !important;
        background: transparent !important;
        color: var(--ink-2, #A8A095) !important;
        border: 1px solid var(--rule, rgba(236, 232, 224, 0.16)) !important;
        white-space: nowrap;
      }
      .onb-body {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 14px 20px 14px;
        display: flex;
        flex-direction: column;
        gap: 11px;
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
      .onb-setup-group {
        display: grid;
        gap: 6px;
      }
      .onb-setup-label {
        font-size: 12.5px;
        font-weight: 600;
        color: var(--ink-2, #A8A095);
      }
      .onb-setup-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
        gap: 7px;
      }
      .onb-setup-chip {
        margin: 0 !important;
        min-height: 44px !important;
        padding: 7px 10px !important;
        border-radius: 6px !important;
        background: var(--surface, #211E1A) !important;
        border: 1px solid var(--rule-strong, rgba(236, 232, 224, 0.22)) !important;
        color: var(--ink, #ECE8E0) !important;
        text-align: left;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 2px;
        font-size: 13px !important;
        font-weight: 600 !important;
        line-height: 1.25;
      }
      .onb-setup-chip small {
        font-size: 11px;
        font-weight: 400;
        color: var(--ink-2, #A8A095);
      }
      .onb-setup-chip[aria-pressed="true"] {
        background: var(--accent-soft, rgba(217, 138, 78, 0.14)) !important;
        border: 1.5px solid var(--accent, #D98A4E) !important;
        color: var(--accent, #D98A4E) !important;
      }
      .onb-setup-preview {
        padding: 10px 12px;
        border-radius: 6px;
        background: var(--surface, #211E1A);
        border: 1px dashed var(--accent-border, rgba(217, 138, 78, 0.45));
        font-size: 13px;
        line-height: 1.55;
        color: var(--ink, #ECE8E0);
      }
      .onb-setup-preview strong {
        color: var(--accent, #D98A4E);
      }
      .onb-setup-apply {
        width: 100%;
        margin: 0 !important;
        min-height: 44px !important;
        padding: 9px 16px !important;
        font-size: 14.5px !important;
        font-weight: 700 !important;
        border-radius: 6px !important;
        background: var(--accent, #D98A4E) !important;
        color: var(--accent-ink, #140E09) !important;
        border: 1px solid var(--accent, #D98A4E) !important;
      }
      .onb-foot {
        position: sticky;
        bottom: 0;
        z-index: 2;
        flex-shrink: 0;
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px 20px calc(12px + env(safe-area-inset-bottom, 0px));
        background: var(--surface, #211E1A);
        border-top: 1px solid var(--rule, rgba(236, 232, 224, 0.12));
      }
      .onb-foot-nav {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
      }
      .onb-foot-nav button {
        margin: 0 !important;
        min-height: 38px !important;
        padding: 6px 15px !important;
        font-size: 13.5px !important;
        border-radius: 4px !important;
      }
      .onb-next-btn {
        background: var(--accent, #D98A4E) !important;
        color: var(--accent-ink, #140E09) !important;
        border-color: var(--accent, #D98A4E) !important;
        font-weight: 700 !important;
      }
      .onb-next-btn.is-secondary {
        background: transparent !important;
        color: var(--ink, #ECE8E0) !important;
        border: 1px solid var(--rule-strong, rgba(236, 232, 224, 0.24)) !important;
        font-weight: 600 !important;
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
      #cvSettingsGuidesCard .onb-settings-guides-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 10px;
      }
      #openOnboardingGuide,
      #openBrewSchoolGuide {
        margin: 0 !important;
        font-size: 14px !important;
        font-weight: 600 !important;
      }
      @media (max-width: 599px) {
        #coffeeOnboardingDialog {
          max-height: 92dvh;
          padding: 0 !important;
        }
        .onb-head {
          padding: 11px 14px 9px;
        }
        .onb-body {
          padding: 12px 14px 12px;
          gap: 9px;
        }
        .onb-foot {
          padding: 10px 14px calc(10px + env(safe-area-inset-bottom, 0px));
        }
        .onb-title {
          font-size: 1.08rem;
        }
        .onb-step-pill {
          padding: 2px 7px !important;
          font-size: 11px !important;
        }
        .onb-setup-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 6px;
        }
        .onb-setup-chip {
          min-height: 40px !important;
          padding: 5px 8px !important;
          font-size: 12.5px !important;
        }
      }
    `;
    document.head.append(style);
  }

  let stepIdx = 0;
  let pickedDripperId = 'v60';
  let pickedGrinderId = 'timemore-c5-pro';
  const dialog = document.createElement('dialog');
  dialog.id = 'coffeeOnboardingDialog';
  dialog.setAttribute('data-coffee-user-text', 'true');
  document.body.append(dialog);

  function getGrinderPreviewText(dripper, grinderId, en) {
    const api = typeof window !== 'undefined' ? window.CoffeeGrinderGuide : null;
    if (api && typeof api.formatGrindGuide === 'function') {
      const targetId = grinderId && grinderId !== 'none' ? grinderId : api.getPreferredGrinderId();
      return api.formatGrindGuide({
        grindMinUm: dripper.grindMinUm,
        grindMaxUm: dripper.grindMaxUm,
        grindLevel: dripper.grindLevel,
        grindLevelEn: dripper.grindLevelEn,
        method: dripper.method,
        shape: dripper.shape
      }, { lang: en ? 'en' : 'zh-Hant', grinderId: targetId });
    }
    return en ? dripper.grindLevelEn : dripper.grindLevel;
  }

  function applyQuickSetup() {
    const en = isEn();
    const dSpec = QUICK_DRIPPERS.find(x => x.id === pickedDripperId) || QUICK_DRIPPERS[0];
    const gSpec = QUICK_GRINDERS.find(x => x.id === pickedGrinderId) || QUICK_GRINDERS[0];
    const genId = () => (typeof uid === 'function' ? uid() : Date.now().toString(36) + Math.random().toString(36).slice(2));
    const api = typeof window !== 'undefined' ? window.CoffeeGrinderGuide : null;

    if (typeof db === 'undefined' || !db || !Array.isArray(db.recipes)) {
      markSeen();
      dialog.close();
      return;
    }

    // 1. Upsert primary starred dripper & grinder in db.equipment
    if (!db.equipment || !Array.isArray(db.equipment.items)) {
      db.equipment = { version: 1, items: [] };
    }
    const items = db.equipment.items;
    items.forEach(x => { if (x && x.type === 'dripper') x.primary = false; });
    let dripperItem = items.find(x => x && x.type === 'dripper' && x.name === dSpec.name);
    if (!dripperItem && items.length < 1000) {
      dripperItem = {
        id: genId(),
        type: 'dripper',
        name: dSpec.name,
        brand: dSpec.brand,
        model: dSpec.model,
        shape: dSpec.shape,
        material: dSpec.material,
        unit: '',
        active: true,
        primary: true
      };
      items.push(dripperItem);
    } else if (dripperItem) {
      dripperItem.active = true;
      dripperItem.primary = true;
    }

    let grinderItem = null;
    if (gSpec && gSpec.id !== 'none') {
      items.forEach(x => { if (x && x.type === 'grinder') x.primary = false; });
      grinderItem = items.find(x => x && x.type === 'grinder' && x.name === gSpec.name);
      if (!grinderItem && items.length < 1000) {
        grinderItem = {
          id: genId(),
          type: 'grinder',
          name: gSpec.name,
          brand: gSpec.brand,
          model: gSpec.model,
          shape: '',
          material: '',
          unit: en ? gSpec.unitEn : gSpec.unitZh,
          active: true,
          primary: true
        };
        items.push(grinderItem);
      } else if (grinderItem) {
        grinderItem.active = true;
        grinderItem.primary = true;
      }
      if (api && typeof api.setPreferredGrinderId === 'function') {
        try { api.setPreferredGrinderId(gSpec.id); } catch (e) {}
      }
    }

    // 2. Build calibrated starter recipe
    const grindZh = getGrinderPreviewText(dSpec, gSpec.id, false);
    const grindEn = getGrinderPreviewText(dSpec, gSpec.id, true);
    const baseName = en ? dSpec.recipeNameEn : dSpec.recipeNameZh;
    let uniqueName = baseName;
    let idx = 2;
    while (db.recipes.some(x => x && x.name === uniqueName)) {
      uniqueName = `${baseName} (${idx++})`;
    }
    const starter = {
      id: genId(),
      favorite: true,
      name: uniqueName.slice(0, 300),
      method: dSpec.method,
      dripper: dSpec.name,
      dripperEquipmentId: dripperItem ? dripperItem.id : '',
      shape: dSpec.shape,
      material: dSpec.material,
      filter: dSpec.filter,
      grinder: grinderItem ? grinderItem.name : '',
      grinderEquipmentId: grinderItem ? grinderItem.id : '',
      grind: '',
      grindUnit: grinderItem ? grinderItem.unit : '',
      grindGuide: grindZh,
      grindGuideEn: grindEn,
      grindMinUm: dSpec.grindMinUm,
      grindMaxUm: dSpec.grindMaxUm,
      grindLevel: dSpec.grindLevel,
      grindLevelEn: dSpec.grindLevelEn,
      equipmentSnapshot: {
        dripper: dripperItem ? JSON.parse(JSON.stringify(dripperItem)) : null,
        grinder: grinderItem ? JSON.parse(JSON.stringify(grinderItem)) : null
      },
      dose: dSpec.dose,
      temp: dSpec.temp,
      waterSource: '',
      cold: 0,
      ice: 0,
      bean: '',
      roaster: '',
      origin: '',
      process: '',
      roast: '未填',
      roastDate: '',
      openDate: '',
      notes: en
        ? `Starter recipe for ${dSpec.labelEn}. Recommended grind: ${grindEn}.`
        : `【專屬首沖配方】為 ${dSpec.labelZh} 建立的起始參數。推薦研磨：${grindZh}。`,
      steps: JSON.parse(JSON.stringify(dSpec.steps))
    };

    const isBrewActive = typeof run !== 'undefined' && !!run;
    if (db.recipes.length < 500 && (typeof vr !== 'function' || vr(starter))) {
      db.recipes.unshift(starter);
      if (!isBrewActive && typeof selected !== 'undefined') {
        // eslint-disable-next-line no-global-assign
        selected = starter.id;
      }
    }
    if (typeof save === 'function') save();
    if (!isBrewActive && typeof load === 'function') load();
    if (typeof window !== 'undefined') {
      if (!isBrewActive && typeof window.CoffeeScheduleVisualSync === 'function') {
        try { window.CoffeeScheduleVisualSync(); } catch (e) {}
      }
      if (!isBrewActive && typeof window.dispatchEvent === 'function') {
        try { window.dispatchEvent(new Event('coffee-grinder-change')); } catch (e) {}
      }
    }
    markSeen();
    dialog.close();
    if (!isBrewActive) {
      const brewTab = document.querySelector('nav button[data-tab="brew"]');
      if (brewTab) brewTab.click();
    }
    if (typeof msg === 'function') {
      msg(isBrewActive
        ? (en
          ? `Saved "${starter.name}" & starred your primary gear — ready once your current brew finishes.`
          : `已建立「${starter.name}」並設為主力器材 ★（目前沖煮進行中，結束後即可選用）`)
        : (en
          ? `Ready! Created "${starter.name}" and starred your primary gear.`
          : `設定完成！已建立「${starter.name}」並將器材設為主力 ★`));
    }
  }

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
      b.textContent = `${item.num} ${en ? (item.pillEn || item.tagEn) : (item.pillZh || item.tagZh)}`;
      b.title = `${item.num} ${en ? item.tagEn : item.tagZh}`;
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
    if (s.isQuickSetup) {
      const dSpec = QUICK_DRIPPERS.find(x => x.id === pickedDripperId) || QUICK_DRIPPERS[0];
      const totalWater = dSpec.steps.reduce((acc, st) => acc + (Number(st.water) || 0), 0);
      const grindHint = getGrinderPreviewText(dSpec, pickedGrinderId, en);

      body.innerHTML = `
        <div class="onb-kicker">${en ? '30-SEC SETUP · STEP 00' : '30 秒專屬設定 · STEP 00'}</div>
        <h2 class="onb-title">${esc(en ? s.titleEn : s.titleZh)}</h2>
        <p class="onb-desc">${esc(en ? s.descEn : s.descZh)}</p>
      `;

      const dGroup = document.createElement('div');
      dGroup.className = 'onb-setup-group';
      const dLbl = document.createElement('div');
      dLbl.className = 'onb-setup-label';
      dLbl.textContent = en ? '1. Pick your primary brewer' : '1. 選擇你的主力濾杯／器材';
      const dGrid = document.createElement('div');
      dGrid.className = 'onb-setup-grid';
      QUICK_DRIPPERS.forEach(item => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'onb-setup-chip';
        b.setAttribute('aria-pressed', String(pickedDripperId === item.id));
        b.innerHTML = `<span>${esc(en ? item.labelEn : item.labelZh)}</span><small>${esc(en ? item.subEn : item.subZh)}</small>`;
        b.onclick = () => { pickedDripperId = item.id; renderDialog(); };
        dGrid.append(b);
      });
      dGroup.append(dLbl, dGrid);

      const gGroup = document.createElement('div');
      gGroup.className = 'onb-setup-group';
      const gLbl = document.createElement('div');
      gLbl.className = 'onb-setup-label';
      gLbl.textContent = en ? '2. Pick your grinder (for instant dial calibration)' : '2. 選擇磨豆機（自動換算起始刻度）';
      const gGrid = document.createElement('div');
      gGrid.className = 'onb-setup-grid';
      QUICK_GRINDERS.forEach(item => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'onb-setup-chip';
        b.setAttribute('aria-pressed', String(pickedGrinderId === item.id));
        b.textContent = item.id === 'none' ? (en ? item.nameEn : item.nameZh) : item.name;
        b.onclick = () => { pickedGrinderId = item.id; renderDialog(); };
        gGrid.append(b);
      });
      gGroup.append(gLbl, gGrid);

      const preview = document.createElement('div');
      preview.className = 'onb-setup-preview';
      preview.innerHTML = en
        ? `Starter preview: <strong>${esc(dSpec.labelEn)}</strong> · ${dSpec.dose}g coffee / ${totalWater}g water (1:${(totalWater / dSpec.dose).toFixed(1)}) · ${dSpec.temp}°C<br>Calibrated grind: <strong>${esc(grindHint)}</strong>`
        : `專屬起始配方預覽：<strong>${esc(dSpec.labelZh)}</strong> · ${dSpec.dose}g 粉 / ${totalWater}g 水（1:${(totalWater / dSpec.dose).toFixed(1)}）· ${dSpec.temp}°C<br>建議研磨：<strong>${esc(grindHint)}</strong>`;

      body.append(dGroup, gGroup, preview);
    } else {
      const bullets = en ? s.bulletsEn : s.bulletsZh;
      body.innerHTML = `
        <div class="onb-kicker">STEP ${s.num} / 0${STEPS.length - 1} · ${esc(en ? s.tagEn : s.tagZh)}</div>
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
    }

    const foot = document.createElement('div');
    foot.className = 'onb-foot';
    if (s.isQuickSetup) {
      const applyBtn = document.createElement('button');
      applyBtn.type = 'button';
      applyBtn.id = 'onbApplyQuickSetupBtn';
      applyBtn.className = 'onb-setup-apply';
      applyBtn.textContent = en ? 'Apply & Create My Starter Recipe →' : '套用並建立專屬配方 →';
      applyBtn.onclick = applyQuickSetup;
      foot.append(applyBtn);
    }
    const footNav = document.createElement('div');
    footNav.className = 'onb-foot-nav';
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
    nextBtn.className = s.isQuickSetup ? 'onb-next-btn is-secondary' : 'onb-next-btn';
    nextBtn.textContent = isLast
      ? (en ? 'Start brewing ✓' : '開始使用 ✓')
      : (s.isQuickSetup ? (en ? 'View 4-step tour →' : '看 4 步功能導覽 →') : (en ? 'Next step →' : '下一步 →'));
    nextBtn.onclick = () => {
      if (isLast) {
        markSeen();
        dialog.close();
      } else {
        stepIdx++;
        renderDialog();
      }
    };
    footNav.append(prevBtn, nextBtn);
    foot.append(footNav);

    dialog.append(head, body, foot);
    body.scrollTop = 0;
  }

  function openGuide(startStep = 0) {
    stepIdx = Math.max(0, Math.min(STEPS.length - 1, startStep));
    renderDialog();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    const bodyEl = dialog.querySelector('.onb-body');
    if (bodyEl) bodyEl.scrollTop = 0;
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
    if (settings) {
      let guidesCard = document.getElementById('cvSettingsGuidesCard');
      if (!guidesCard) {
        guidesCard = document.createElement('article');
        guidesCard.id = 'cvSettingsGuidesCard';
        guidesCard.className = 'box';
        guidesCard.setAttribute('data-coffee-user-text', 'true');
        const gTitle = document.createElement('h3');
        gTitle.id = 'cvSettingsGuidesTitle';
        gTitle.textContent = L('📖 教學與使用指南', '📖 Guides & Tutorials');
        const gRow = document.createElement('div');
        gRow.className = 'onb-settings-guides-row';
        guidesCard.append(gTitle, gRow);
        // Only match direct child <details> of #settings (never details.cv-theme-more inside #cvSettingsThemeBox)
        const directDetails = Array.from(settings.children).find(el => el.tagName === 'DETAILS');
        const installPanel = document.getElementById('coffeeInstallPanel');
        if (directDetails) directDetails.before(guidesCard);
        else if (installPanel && installPanel.parentElement === settings) installPanel.before(guidesCard);
        else settings.append(guidesCard);
      }
      const gRow = guidesCard.querySelector('.onb-settings-guides-row') || guidesCard;
      let sBtn = document.getElementById('openOnboardingGuide');
      if (!sBtn) {
        sBtn = document.createElement('button');
        sBtn.type = 'button';
        sBtn.id = 'openOnboardingGuide';
        sBtn.className = 'champ-trigger-btn';
        sBtn.setAttribute('data-coffee-user-text', 'true');
        sBtn.textContent = L('📖 開啟新手教學（30 秒首沖與 4 步指南）', '📖 Quick Setup & 4-Step Guide');
        sBtn.onclick = () => openGuide(0);
        gRow.append(sBtn);
      } else if (sBtn.parentElement !== gRow) {
        gRow.append(sBtn);
      }
      let bBtn = document.getElementById('openBrewSchoolGuide');
      if (!bBtn) {
        bBtn = document.createElement('button');
        bBtn.type = 'button';
        bBtn.id = 'openBrewSchoolGuide';
        bBtn.className = 'champ-trigger-btn';
        bBtn.setAttribute('data-coffee-user-text', 'true');
        bBtn.textContent = L('🎓 新手沖煮教室（手沖／愛樂壓動畫）', '🎓 Beginner Brew School (Animated)');
        bBtn.onclick = launchBrewSchool;
        gRow.append(bBtn);
      } else if (bBtn.parentElement !== gRow) {
        gRow.append(bBtn);
      }
    }
  }

  function refreshTriggerLabels() {
    const helpBtn = document.getElementById('cvGuideHelpBtn');
    if (helpBtn) {
      helpBtn.title = L('新手教學與使用說明', 'Quick start & usage guide');
      helpBtn.setAttribute('aria-label', L('新手教學與使用說明', 'Quick start & usage guide'));
    }
    const gTitle = document.getElementById('cvSettingsGuidesTitle');
    if (gTitle) {
      gTitle.textContent = L('📖 教學與使用指南', '📖 Guides & Tutorials');
    }
    const sBtn = document.getElementById('openOnboardingGuide');
    if (sBtn) {
      sBtn.textContent = L('📖 開啟新手教學（30 秒首沖與 4 步指南）', '📖 Quick Setup & 4-Step Guide');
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
