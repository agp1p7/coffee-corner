// coffee-visual-ui.js
// 一隅・咖啡角｜雙主題器物手札系統：Sumi Dark (深夜吧台) × Washi Light (和紙手札)
// 非破壞式結構升級：對齊美術樣張排版骨架，100% 保留既有資料模型、雲端同步、測試與核心邏輯

(function () {
  'use strict';
  if (typeof document === 'undefined' || document.getElementById('coffeeVisualUILoaded')) return;

  const marker = document.createElement('meta');
  marker.id = 'coffeeVisualUILoaded';
  document.head.append(marker);

  const THEME_KEY = 'yiyu-coffee-theme';
  const THEME_LIST = [
    { id: 'sumi', mode: 'dark', zh: '深夜吧台', en: 'Sumi Dark', descZh: '炭墨深色 · 琥珀金', descEn: 'Charcoal dark · warm amber', bg: '#11100F', surface: '#171513', ink: '#EFEAE1', accent: '#C88A4B' },
    { id: 'ocean', mode: 'dark', zh: '海霧藍', en: 'Ocean Mist', descZh: '深海靜謐 · 霧藍光澤', descEn: 'Midnight slate · misty blue', bg: '#0E151D', surface: '#141E29', ink: '#E6EFF6', accent: '#6EB2D4' },
    { id: 'nightrose', mode: 'dark', zh: '夜櫻星藍', en: 'Night Rose', descZh: '靜謐靛藍 · 柔粉玫瑰', descEn: 'Deep indigo · soft rose', bg: '#232946', surface: '#2C3357', ink: '#FFFFFE', accent: '#EEBBC3', secondary: '#B8C1EC' },
    { id: 'cocoa', mode: 'dark', zh: '可可蜜桃', en: 'Cocoa Peach', descZh: '深焙可可 · 暖杏蜜桃', descEn: 'Roasted cocoa · soft peach', bg: '#271C19', surface: '#55423D', ink: '#FFFFFE', accent: '#FFC0AD', secondary: '#FFF3EC' },
    { id: 'washi', mode: 'light', zh: '和紙手札', en: 'Washi Light', descZh: '溫潤米紙 · 陶土棕', descEn: 'Warm paper · terracotta', bg: '#F3EEE4', surface: '#EBE4D6', ink: '#1D1A17', accent: '#A6542B' },
    { id: 'sakura', mode: 'light', zh: '櫻花粉', en: 'Sakura Rose', descZh: '柔霧櫻粉 · 莓果玫瑰', descEn: 'Soft sakura · berry rose', bg: '#FBF1F3', surface: '#F4E4E8', ink: '#2B1A20', accent: '#B84A6E' },
    { id: 'matcha', mode: 'light', zh: '抹茶綠', en: 'Matcha Paper', descZh: '宇治淺紙 · 焙茶深綠', descEn: 'Matcha paper · tea green', bg: '#EFF3EC', surface: '#E3EAE0', ink: '#1B241C', accent: '#47734B' },
    { id: 'mocha', mode: 'light', zh: '摩卡奶油', en: 'Mocha Cream', descZh: '奶油柔黃 · 摩卡慕斯', descEn: 'Butter cream · mocha mousse', bg: '#EFEDB6', surface: '#F6F5D4', ink: '#36251D', accent: '#A47864' },
    { id: 'dusk', mode: 'light', zh: '暮色蜜桃', en: 'Peach Dusk', descZh: '粉瓷暖杏 · 暮藍蜜桃', descEn: 'Blush cream · peach & slate', bg: '#FFF2EF', surface: '#FFDBB6', ink: '#262D42', accent: '#5D688A', secondary: '#F7A5A5' },
    { id: 'mint', mode: 'light', zh: '薄荷朱紅', en: 'Mint Pop', descZh: '薄荷青底 · 朱紅按鈕 · 深焙線條', descEn: 'Mint aqua · crimson accent · espresso lines', bg: '#A8DBD9', surface: '#C4E8E6', ink: '#2E1503', accent: '#FF0000' },
    { id: 'current', mode: 'light', zh: '洋流啟航', en: 'Current Sail', descZh: '滿版陽光橘 · 黑白海報框 · 洋流雙箭頭', descEn: 'Full sunlight orange · bold B&W · ocean loop', bg: '#FF6B1A', surface: '#FFFFFF', ink: '#111418', accent: '#FF6B1A', secondary: '#0D5BB5', logoKey: 'current' },
    { id: 'encore', mode: 'dark', zh: '台北安可', en: 'Taipei Encore', descZh: '舞台聚光燈 · 皇家藍底 · 交錯應援黃', descEn: 'Stage spotlights · royal blue · encore yellow', bg: '#091B4C', surface: '#102868', ink: '#FFFFFF', accent: '#FFD600', secondary: '#38BDF8', logoKey: 'encore' }
  ];
  const THEME_DEFS = Object.fromEntries(THEME_LIST.map(t => [t.id, t]));
  const isEn = () => document.documentElement.lang === 'en';
  const L = (zh, en) => (isEn() ? en : zh);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));

  function readSavedTheme() {
    try {
      const v = localStorage.getItem(THEME_KEY);
      return v && THEME_DEFS[v] ? v : 'sumi';
    } catch (e) {
      return 'sumi';
    }
  }

  let currentTheme = readSavedTheme();

  function applyTheme(theme, persist = true) {
    const def = THEME_DEFS[theme] || THEME_DEFS.sumi;
    currentTheme = def.id;
    const root = document.documentElement;
    root.dataset.theme = currentTheme;
    root.style.colorScheme = def.mode === 'light' ? 'light' : 'dark';

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.content = def.bg;
    }
    if (persist) {
      try { localStorage.setItem(THEME_KEY, currentTheme); } catch (e) {}
    }
    updateThemeButton();
    updateBrandLogo();
    refreshThemePickers();
  }

  // =========================================================================
  // 1. 字體與雙主題設計系統 CSS Tokens ＋ 樣張同款骨架排版
  // =========================================================================
  if (!document.querySelector('link[href*="Noto+Serif+TC"]')) {
    const fontLink = document.createElement('link');
    fontLink.rel = 'stylesheet';
    fontLink.href = 'https://fonts.googleapis.com/css2?family=Iansui&family=JetBrains+Mono:wght@400;500;600;700&family=Noto+Sans+TC:wght@400;500;600;700&family=Noto+Serif+TC:wght@500;600&display=swap';
    document.head.append(fontLink);
  }

  const style = document.createElement('style');
  style.id = 'coffeeSchemeCOledStyle';
  style.textContent = String.raw`
    :root,
    html[data-theme="sumi"] {
      color-scheme: dark;
      --font-brand: 'Iansui', '芫荽', serif;
      --font-serif: 'Noto Serif TC', 'Iansui', Georgia, serif;
      --font-ui: 'Noto Sans TC', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      --font-mono: 'JetBrains Mono', ui-monospace, 'SF Mono', Consolas, monospace;
      --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
      --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
      --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
      --card-shadow: none;

      --bg: #11100F;
      --surface: #171513;
      --surface-2: #1F1C19;
      --input-bg: #141210;
      --ink: #F3EFE8;
      --ink-2: #C8C0B4;
      --ink-3: #9E9488;
      --accent: #C88A4B;
      --accent-hover: #D69B5E;
      --accent-ink: #11100F;
      --accent-soft: rgba(200, 138, 75, 0.11);
      --accent-border: rgba(200, 138, 75, 0.42);
      --rule: rgba(239, 234, 225, 0.11);
      --rule-strong: rgba(239, 234, 225, 0.24);
      --danger: #D16B62;
      --danger-soft: rgba(209, 107, 98, 0.11);
      --danger-border: rgba(209, 107, 98, 0.42);
      --success: #67A87D;
      --cup-b: #6FA3BF;
      --backdrop: rgba(8, 7, 6, 0.80);
      --grain-op: 0.032;
    }

    html[data-theme="ocean"] {
      color-scheme: dark;
      --bg: #0E151D;
      --surface: #141E29;
      --surface-2: #1C2836;
      --input-bg: #101923;
      --ink: #E6EFF6;
      --ink-2: #9BB1C6;
      --ink-3: #6C8399;
      --accent: #6EB2D4;
      --accent-hover: #88C5E3;
      --accent-ink: #0C141C;
      --accent-soft: rgba(110, 178, 212, 0.14);
      --accent-border: rgba(110, 178, 212, 0.44);
      --rule: rgba(230, 239, 246, 0.12);
      --rule-strong: rgba(230, 239, 246, 0.24);
      --danger: #D97676;
      --danger-soft: rgba(217, 118, 118, 0.12);
      --danger-border: rgba(217, 118, 118, 0.42);
      --success: #66B58B;
      --cup-b: #D9A462;
      --backdrop: rgba(8, 13, 19, 0.80);
      --grain-op: 0.032;
    }

    html[data-theme="washi"] {
      color-scheme: light;
      --bg: #F3EEE4;
      --surface: #EBE4D6;
      --surface-2: #E2DAC9;
      --input-bg: #FAF7F1;
      --ink: #1D1A17;
      --ink-2: #5D554B;
      --ink-3: #877D70;
      --accent: #A6542B;
      --accent-hover: #8D431E;
      --accent-ink: #FAF6EE;
      --accent-soft: rgba(166, 84, 43, 0.09);
      --accent-border: rgba(166, 84, 43, 0.38);
      --rule: rgba(29, 26, 23, 0.13);
      --rule-strong: rgba(29, 26, 23, 0.26);
      --danger: #B0453E;
      --danger-soft: rgba(176, 69, 62, 0.09);
      --danger-border: rgba(176, 69, 62, 0.36);
      --success: #3E7B54;
      --cup-b: #3F6F8A;
      --backdrop: rgba(29, 26, 23, 0.56);
      --grain-op: 0.038;
    }

    html[data-theme="sakura"] {
      color-scheme: light;
      --bg: #FBF1F3;
      --surface: #F4E4E8;
      --surface-2: #ECD7DC;
      --input-bg: #FFF9FA;
      --ink: #2B1A20;
      --ink-2: #6B4D57;
      --ink-3: #967580;
      --accent: #B84A6E;
      --accent-hover: #9C3859;
      --accent-ink: #FFF7F9;
      --accent-soft: rgba(184, 74, 110, 0.11);
      --accent-border: rgba(184, 74, 110, 0.38);
      --rule: rgba(43, 26, 32, 0.12);
      --rule-strong: rgba(43, 26, 32, 0.24);
      --danger: #B33E4A;
      --danger-soft: rgba(179, 62, 74, 0.10);
      --danger-border: rgba(179, 62, 74, 0.36);
      --success: #3E7B5A;
      --cup-b: #53729B;
      --backdrop: rgba(43, 26, 32, 0.54);
      --grain-op: 0.032;
    }

    html[data-theme="matcha"] {
      color-scheme: light;
      --bg: #EFF3EC;
      --surface: #E3EAE0;
      --surface-2: #D6E0D2;
      --input-bg: #F8FBF7;
      --ink: #1B241C;
      --ink-2: #4D5E4F;
      --ink-3: #758777;
      --accent: #47734B;
      --accent-hover: #385E3B;
      --accent-ink: #F5FBF5;
      --accent-soft: rgba(71, 115, 75, 0.11);
      --accent-border: rgba(71, 115, 75, 0.38);
      --rule: rgba(27, 36, 28, 0.12);
      --rule-strong: rgba(27, 36, 28, 0.24);
      --danger: #AE453E;
      --danger-soft: rgba(174, 69, 62, 0.10);
      --danger-border: rgba(174, 69, 62, 0.36);
      --success: #3A7A4C;
      --cup-b: #3E6C85;
      --backdrop: rgba(27, 36, 28, 0.54);
      --grain-op: 0.032;
    }

    html[data-theme="mocha"] {
      color-scheme: light;
      --bg: #EFEDB6;
      --surface: #F6F5D4;
      --surface-2: #E4E1A2;
      --input-bg: #FCFBEF;
      --ink: #36251D;
      --ink-2: #6B4D3F;
      --ink-3: #876353;
      --accent: #A47864;
      --accent-hover: #8C6351;
      --accent-ink: #FFFDF2;
      --accent-soft: rgba(164, 120, 100, 0.14);
      --accent-border: rgba(164, 120, 100, 0.45);
      --rule: rgba(54, 37, 29, 0.14);
      --rule-strong: rgba(54, 37, 29, 0.26);
      --danger: #A93F3A;
      --danger-soft: rgba(169, 63, 58, 0.11);
      --danger-border: rgba(169, 63, 58, 0.38);
      --success: #3D7348;
      --cup-b: #4B6E8C;
      --backdrop: rgba(54, 37, 29, 0.54);
      --grain-op: 0.032;
      --card-shadow: 0 2px 12px rgba(54, 37, 29, 0.06);
    }

    html[data-theme="dusk"] {
      color-scheme: light;
      --bg: #FFF2EF;
      --surface: #FFECE3;
      --surface-2: #FFDBB6;
      --input-bg: #FFF9F7;
      --ink: #262D42;
      --ink-2: #4A5473;
      --ink-3: #5D688A;
      --accent: #5D688A;
      --accent-hover: #4A5473;
      --accent-ink: #FFF2EF;
      --accent-soft: rgba(247, 165, 165, 0.24);
      --accent-border: rgba(93, 104, 138, 0.42);
      --rule: rgba(93, 104, 138, 0.16);
      --rule-strong: rgba(93, 104, 138, 0.30);
      --danger: #B84A52;
      --danger-soft: rgba(247, 165, 165, 0.28);
      --danger-border: rgba(184, 74, 82, 0.40);
      --success: #3B7A5E;
      --cup-b: #D97777;
      --backdrop: rgba(38, 45, 66, 0.52);
      --grain-op: 0.028;
      --card-shadow: 0 3px 16px rgba(93, 104, 138, 0.08);
    }

    html[data-theme="mint"] {
      color-scheme: light;
      --bg: #A8DBD9;
      --surface: #C4E8E6;
      --surface-2: #93CFCB;
      --input-bg: #E4F5F4;
      --ink: #2E1503;
      --ink-2: #4E2B14;
      --ink-3: #633C22;
      --accent: #FF0000;
      --accent-hover: #D90000;
      --accent-ink: #FFFDFB;
      --accent-soft: rgba(255, 0, 0, 0.12);
      --accent-border: rgba(255, 0, 0, 0.55);
      --rule: rgba(46, 21, 3, 0.34);
      --rule-strong: #2E1503;
      --danger: #C80000;
      --danger-soft: rgba(255, 0, 0, 0.14);
      --danger-border: rgba(200, 0, 0, 0.55);
      --success: #1E6B4B;
      --cup-b: #2E1503;
      --backdrop: rgba(46, 21, 3, 0.56);
      --grain-op: 0.026;
      --card-shadow: 0 3px 14px rgba(46, 21, 3, 0.08);
    }

    html[data-theme="nightrose"] {
      color-scheme: dark;
      --bg: #232946;
      --surface: #2B3254;
      --surface-2: #343C63;
      --input-bg: #1C2138;
      --ink: #FFFFFE;
      --ink-2: #B8C1EC;
      --ink-3: #8F99C7;
      --accent: #EEBBC3;
      --accent-hover: #F5CCD2;
      --accent-ink: #271C19;
      --accent-soft: rgba(238, 187, 195, 0.15);
      --accent-border: rgba(238, 187, 195, 0.48);
      --rule: rgba(184, 193, 236, 0.18);
      --rule-strong: rgba(184, 193, 236, 0.34);
      --danger: #F28B82;
      --danger-soft: rgba(242, 139, 130, 0.14);
      --danger-border: rgba(242, 139, 130, 0.44);
      --success: #8CE0B5;
      --cup-b: #B8C1EC;
      --backdrop: rgba(16, 19, 34, 0.78);
      --grain-op: 0.028;
      --card-shadow: 0 4px 18px rgba(10, 12, 24, 0.28);
    }

    html[data-theme="cocoa"] {
      color-scheme: dark;
      --bg: #271C19;
      --surface: #3B2B26;
      --surface-2: #55423D;
      --input-bg: #1F1613;
      --ink: #FFFFFE;
      --ink-2: #FFF3EC;
      --ink-3: #C9B5AC;
      --accent: #FFC0AD;
      --accent-hover: #FFD0C2;
      --accent-ink: #271C19;
      --accent-soft: rgba(255, 192, 173, 0.15);
      --accent-border: rgba(255, 192, 173, 0.46);
      --rule: rgba(255, 243, 236, 0.14);
      --rule-strong: rgba(255, 243, 236, 0.28);
      --danger: #E8837C;
      --danger-soft: rgba(232, 131, 124, 0.14);
      --danger-border: rgba(232, 131, 124, 0.44);
      --success: #88C9A1;
      --cup-b: #FFF3EC;
      --backdrop: rgba(18, 12, 10, 0.80);
      --grain-op: 0.030;
      --card-shadow: 0 4px 18px rgba(12, 7, 5, 0.30);
    }

    html[data-theme="current"] {
      color-scheme: light;
      --bg: #FF6B1A;
      --surface: #FFFFFF;
      --surface-2: #FFF0E5;
      --input-bg: #FFFFFF;
      --ink: #111418;
      --ink-2: #1E293B;
      --ink-3: #475569;
      --accent: #111418;
      --accent-hover: #0D5BB5;
      --accent-ink: #FFFFFF;
      --accent-soft: rgba(255, 107, 26, 0.16);
      --accent-border: #111418;
      --rule: rgba(17, 20, 24, 0.24);
      --rule-strong: #111418;
      --danger: #C81E1E;
      --danger-soft: rgba(200, 30, 30, 0.12);
      --danger-border: rgba(200, 30, 30, 0.50);
      --success: #0D5BB5;
      --cup-b: #0D5BB5;
      --backdrop: rgba(17, 20, 24, 0.65);
      --grain-op: 0.020;
      --card-shadow: 4px 4px 0 #111418;
    }
    html[data-theme="current"] body {
      background-image: repeating-linear-gradient(-24deg, rgba(255, 255, 255, 0.08) 0 18px, transparent 18px 46px) !important;
    }
    html[data-theme="current"] .card,
    html[data-theme="current"] .cv-studio-card,
    html[data-theme="current"] .flow-timeline,
    html[data-theme="current"] dialog {
      border: 2px solid #111418 !important;
      box-shadow: 4px 4px 0 #111418 !important;
    }
    html[data-theme="current"] .cv-header-bar {
      background: #FFFFFF !important;
      border: 2px solid #111418 !important;
      border-radius: 8px !important;
      padding: 12px 16px !important;
      box-shadow: 4px 4px 0 #111418 !important;
    }

    html[data-theme="encore"] {
      color-scheme: dark;
      --bg: #091B4C;
      --surface: #102868;
      --surface-2: #173688;
      --input-bg: #07153B;
      --ink: #FFFFFF;
      --ink-2: #D6E6FF;
      --ink-3: #8CB4F5;
      --accent: #FFD600;
      --accent-hover: #FFE44D;
      --accent-ink: #091B4C;
      --accent-soft: rgba(255, 214, 0, 0.18);
      --accent-border: #FFD600;
      --rule: rgba(56, 189, 248, 0.28);
      --rule-strong: #FFD600;
      --danger: #FF6B6B;
      --danger-soft: rgba(255, 107, 107, 0.15);
      --danger-border: rgba(255, 107, 107, 0.50);
      --success: #38BDF8;
      --cup-b: #38BDF8;
      --backdrop: rgba(5, 12, 36, 0.84);
      --grain-op: 0.022;
      --card-shadow: 0 0 0 1px rgba(56, 189, 248, 0.28), 0 10px 28px rgba(4, 10, 32, 0.45);
    }
    html[data-theme="encore"] body {
      background-image:
        linear-gradient(122deg, transparent 22%, rgba(255, 214, 0, 0.15) 38%, rgba(255, 214, 0, 0.04) 50%, transparent 62%),
        linear-gradient(58deg, transparent 32%, rgba(56, 189, 248, 0.16) 46%, rgba(56, 189, 248, 0.04) 58%, transparent 70%) !important;
      background-attachment: fixed !important;
    }
    html[data-theme="encore"] .card,
    html[data-theme="encore"] .cv-studio-card,
    html[data-theme="encore"] .flow-timeline,
    html[data-theme="encore"] dialog {
      border: 1.5px solid rgba(56, 189, 248, 0.45) !important;
      box-shadow: 0 0 24px rgba(20, 82, 200, 0.35), 0 0 0 1px rgba(255, 214, 0, 0.20) !important;
    }
    html[data-theme="encore"] .cv-header-bar {
      border-bottom: 2px solid #FFD600 !important;
    }

    html[data-theme="washi"],
    html[data-theme="sakura"],
    html[data-theme="matcha"] {
      --card-shadow: 0 2px 10px rgba(29, 26, 23, 0.05);
    }

    html {
      background-color: var(--bg);
      overflow-x: clip;
      overscroll-behavior-y: none;
      scrollbar-width: thin;
      scrollbar-color: var(--rule-strong) transparent;
    }
    ::selection {
      background: var(--accent-soft);
      color: var(--ink);
    }
    ::-webkit-scrollbar {
      width: 8px;
      height: 8px;
    }
    ::-webkit-scrollbar-track {
      background: transparent;
    }
    ::-webkit-scrollbar-thumb {
      background: var(--rule-strong);
      border-radius: 999px;
      border: 2px solid transparent;
      background-clip: padding-box;
    }
    ::-webkit-scrollbar-thumb:hover {
      background: var(--ink-3);
      background-clip: padding-box;
    }
    a {
      text-underline-offset: 3px;
    }
    ::placeholder {
      color: var(--ink-3) !important;
      opacity: 0.85;
    }

    body {
      position: relative;
      background-color: var(--bg) !important;
      background-image: none !important;
      color: var(--ink) !important;
      font-family: var(--font-ui) !important;
      font-size: 15.5px !important;
      line-height: 1.55;
      max-width: 1360px !important;
      padding: 16px 24px 56px !important;
      -webkit-font-smoothing: antialiased;
      overflow-x: clip;
      overscroll-behavior-y: none;
      transition: background-color 0.2s ease, color 0.2s ease;
    }

    body::before {
      content: "";
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 0;
      opacity: var(--grain-op);
      background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
    }
    body > * {
      position: relative;
      z-index: 1;
    }

    main, section, .grid, .fields, .card, .box {
      min-width: 0;
    }

    h1, .font-brand {
      font-family: var(--font-brand) !important;
      letter-spacing: 0.03em;
      text-wrap: balance;
    }
    h2, h3, summary, .flow-prepare-summary h4, #entries .box h3,
    #flowPrepare h3:nth-of-type(2), #coffeeGuideRecipe, #taste, #notes,
    .cv-serif {
      font-family: var(--font-serif) !important;
      letter-spacing: 0.02em;
    }
    h2, h3, .cv-studio-title {
      text-wrap: balance;
    }
    h2 {
      color: var(--ink) !important;
      font-weight: 600 !important;
      font-size: 1.25rem !important;
      margin: 12px 0 10px !important;
    }
    h3 {
      color: var(--ink) !important;
      font-weight: 600 !important;
    }

    #timer, #flowTarget, #flowRemaining, #stats, #ey, #count, #actual,
    input[type="number"], .cv-mono {
      font-family: var(--font-mono), var(--font-ui) !important;
      font-variant-numeric: tabular-nums !important;
    }

    input[type="checkbox"] {
      width: 20px !important;
      height: 20px !important;
      min-height: 20px !important;
      padding: 0 !important;
      border-radius: 4px !important;
      accent-color: var(--accent);
      cursor: pointer;
      flex-shrink: 0;
      vertical-align: middle;
    }

    .cv-kicker {
      font-size: 10px;
      letter-spacing: 0.10em;
      text-transform: uppercase;
      color: var(--ink-3);
      font-family: var(--font-mono);
    }

    /* ================= 頂部品牌列 ================= */
    .cv-header-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px 16px;
      padding-bottom: 12px;
      margin-bottom: 4px;
      border-bottom: 1px solid var(--rule);
    }
    .cv-brand-group {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .cv-brand-logo {
      width: 34px;
      height: 34px;
      border-radius: 4px;
      background: var(--surface);
      border: 1px solid var(--rule-strong);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .cv-brand-logo svg {
      width: 22px;
      height: 22px;
      display: block;
    }
    .cv-brand-title h1 {
      margin: 0 !important;
      font-size: clamp(1.28rem, 3.2vw, 1.7rem) !important;
      line-height: 1.2;
      color: var(--ink) !important;
    }
    .cv-brand-meta,
    body > small,
    #coffeeLayoutStatus {
      display: none !important;
    }
    .cv-header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-left: auto;
    }

    html body button.cv-sync-pill,
    html body button.cv-theme-toggle {
      display: inline-flex !important;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 5px 10px !important;
      border-radius: 4px !important;
      background: transparent !important;
      border: 1px solid var(--rule-strong) !important;
      font-size: 12px !important;
      color: var(--ink-2) !important;
      cursor: pointer;
      min-height: 34px !important;
      margin: 0 !important;
      white-space: nowrap;
      box-shadow: none !important;
    }
    html body button.cv-sync-pill:hover,
    html body button.cv-theme-toggle:hover {
      border-color: var(--accent) !important;
      color: var(--ink) !important;
      background: var(--surface) !important;
    }
    .cv-sync-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--ink-3);
      flex-shrink: 0;
    }
    .cv-sync-dot.online { background: var(--success); }
    .cv-sync-dot.warn { background: var(--accent); }

    .cv-theme-dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      border: 1.5px solid var(--rule-strong);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .cv-theme-dot::after {
      content: "";
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: var(--dot-accent, var(--accent));
    }
    html body #cvThemeDialog {
      box-sizing: border-box;
      width: min(560px, calc(100vw - 24px)) !important;
      max-width: calc(100vw - 24px) !important;
      max-height: 88vh;
      overflow: auto;
      padding: 20px !important;
      border-radius: 6px !important;
      background: var(--bg) !important;
      color: var(--ink) !important;
      border: 1px solid var(--rule-strong) !important;
    }
    .cv-theme-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
      gap: 10px;
      margin-top: 10px;
    }
    @media (max-width: 520px) {
      .cv-theme-grid { grid-template-columns: 1fr; }
    }
    html body button.cv-theme-card {
      display: flex !important;
      align-items: center;
      gap: 12px;
      width: 100%;
      margin: 0 !important;
      padding: 10px 12px !important;
      min-height: 60px !important;
      border-radius: 6px !important;
      background: var(--surface) !important;
      border: 1.5px solid var(--rule) !important;
      text-align: left;
      color: var(--ink) !important;
    }
    html body button.cv-theme-card:hover {
      border-color: var(--accent) !important;
      background: var(--surface-2) !important;
    }
    html body button.cv-theme-card[aria-pressed="true"] {
      border-color: var(--accent) !important;
      box-shadow: inset 0 0 0 1px var(--accent) !important;
      background: var(--accent-soft) !important;
    }
    .cv-theme-preview {
      width: 42px;
      height: 42px;
      border-radius: 6px;
      border: 1px solid rgba(128, 128, 128, 0.28);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 6px;
      box-sizing: border-box;
      flex-shrink: 0;
    }
    .cv-theme-preview-bar {
      height: 6px;
      width: 100%;
      border-radius: 2px;
    }
    .cv-theme-preview-dots {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 2px;
    }
    .cv-theme-preview-dots span {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      display: inline-block;
    }
    .cv-theme-meta {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
      flex: 1;
    }
    .cv-theme-name-row {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .cv-theme-name-row strong {
      font-size: 14px;
      color: var(--ink);
    }
    .cv-theme-badge {
      font-size: 10.5px;
      padding: 1px 6px;
      border-radius: 3px;
      border: 1px solid var(--rule-strong);
      color: var(--ink-2);
    }
    .cv-theme-desc {
      font-size: 11.5px;
      color: var(--ink-2);
    }

    html #coffeeAppHeader #coffeeLanguageSwitch button::before,
    #coffeeLanguageSwitch button::before {
      content: none !important;
      display: none !important;
    }
    html body #coffeeLanguageSwitch {
      display: inline-flex !important;
      align-items: center;
      gap: 0 !important;
      padding: 0 !important;
      border-radius: 4px !important;
      background: transparent !important;
      border: 1px solid var(--rule-strong) !important;
      overflow: hidden;
      margin: 0 !important;
    }
    html body #coffeeLanguageSwitch button {
      min-height: 32px !important;
      height: auto !important;
      min-width: 0 !important;
      padding: 4px 10px !important;
      font-size: 12px !important;
      border-radius: 0 !important;
      border: 0 !important;
      border-right: 1px solid var(--rule) !important;
      background: transparent !important;
      color: var(--ink-2) !important;
      margin: 0 !important;
      white-space: nowrap;
      box-shadow: none !important;
    }
    html body #coffeeLanguageSwitch button:last-child { border-right: 0 !important; }
    html body #coffeeLanguageSwitch button[aria-pressed="true"] {
      background: var(--ink) !important;
      color: var(--bg) !important;
      font-weight: 600 !important;
    }

    /* ================= 髮線主導覽列 ================= */
    nav {
      display: flex !important;
      flex-wrap: nowrap;
      align-items: stretch;
      gap: 4px !important;
      background: transparent !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      border: 0 !important;
      border-bottom: 1px solid var(--rule) !important;
      border-radius: 0 !important;
      padding: 0 !important;
      margin: 0 0 18px !important;
      box-shadow: none !important;
    }
    html body nav button {
      flex: 1 1 0;
      display: inline-flex !important;
      align-items: center;
      justify-content: center;
      gap: 7px;
      border: 0 !important;
      border-bottom: 2px solid transparent !important;
      background: transparent !important;
      color: var(--ink-3) !important;
      border-radius: 0 !important;
      font-weight: 500 !important;
      font-size: 14px !important;
      padding: 11px 10px !important;
      min-height: 44px !important;
      margin: 0 0 -1px !important;
      box-shadow: none !important;
    }
    html body nav button:hover:not(.coffee-current-tab):not([aria-current="page"]) {
      color: var(--ink) !important;
      background: var(--surface) !important;
      border-bottom-color: var(--rule-strong) !important;
    }
    html body nav button.coffee-current-tab,
    html body nav button.coffee-current-tab:hover,
    html body nav button[aria-current="page"],
    html body nav button[aria-current="page"]:hover {
      background: transparent !important;
      color: var(--ink) !important;
      border-bottom: 2px solid var(--accent) !important;
      font-weight: 700 !important;
      box-shadow: none !important;
    }
    html body nav button.coffee-current-tab::before,
    html body nav button[aria-current="page"]::before {
      color: var(--accent);
    }
    nav button::before {
      content: "";
      display: inline-block;
      width: 15px;
      height: 15px;
      margin-right: 0;
      flex-shrink: 0;
      background-color: currentColor;
      -webkit-mask-size: contain;
      mask-size: contain;
      -webkit-mask-repeat: no-repeat;
      mask-repeat: no-repeat;
      -webkit-mask-position: center;
      mask-position: center;
    }
    nav button[data-tab="history"]::before {
      -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M17 8h1a4 4 0 1 1 0 8h-1'/%3E%3Cpath d='M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z'/%3E%3Cline x1='6' y1='2' x2='6' y2='4'/%3E%3Cline x1='10' y1='2' x2='10' y2='4'/%3E%3Cline x1='14' y1='2' x2='14' y2='4'/%3E%3C/svg%3E");
      mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M17 8h1a4 4 0 1 1 0 8h-1'/%3E%3Cpath d='M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z'/%3E%3Cline x1='6' y1='2' x2='6' y2='4'/%3E%3Cline x1='10' y1='2' x2='10' y2='4'/%3E%3Cline x1='14' y1='2' x2='14' y2='4'/%3E%3C/svg%3E");
    }
    nav button[data-tab="brew"]::before {
      -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 4h14l-4.5 9h-5L5 4z'/%3E%3Cpath d='M8 17h8'/%3E%3Cpath d='M12 13v7'/%3E%3C/svg%3E");
      mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 4h14l-4.5 9h-5L5 4z'/%3E%3Cpath d='M8 17h8'/%3E%3Cpath d='M12 13v7'/%3E%3C/svg%3E");
    }
    nav button[data-tab="guide"] {
      display: none !important;
    }
    nav button[data-tab="guide"]::before {
      -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='13' r='8'/%3E%3Cpath d='M12 9v4l2.5 2.5'/%3E%3Cpath d='M9 2h6'/%3E%3C/svg%3E");
      mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='13' r='8'/%3E%3Cpath d='M12 9v4l2.5 2.5'/%3E%3Cpath d='M9 2h6'/%3E%3C/svg%3E");
    }
    nav button[data-tab="settings"]::before {
      -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z'/%3E%3C/svg%3E");
      mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z'/%3E%3C/svg%3E");
    }

    /* ================= 樣張同款首頁：雙欄沖煮工作室 (#cvStudioView) ================= */
    #brew.cv-editor-collapsed > .grid {
      display: none !important;
    }
    #brew:not(.cv-editor-collapsed) > #cvStudioView {
      display: none !important;
    }

    .cv-studio-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.38fr) minmax(290px, 0.85fr);
      border: 1px solid var(--rule);
      border-radius: 6px;
      overflow: hidden;
      background: var(--bg);
      box-shadow: var(--card-shadow);
    }
    .cv-studio-left {
      padding: 22px 26px;
      display: flex;
      flex-direction: column;
      gap: 18px;
      min-width: 0;
    }
    .cv-studio-right {
      padding: 18px 20px;
      border-left: 1px solid var(--rule);
      background: var(--surface);
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
    }

    @media (max-width: 899px) {
      .cv-studio-grid {
        grid-template-columns: 1fr;
      }
      .cv-studio-right {
        border-left: 0;
        border-top: 1px solid var(--rule);
      }
    }

    .cv-studio-head {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--rule);
    }
    .cv-studio-title {
      font-size: clamp(1.25rem, 2.4vw, 1.5rem);
      font-weight: 600;
      line-height: 1.3;
      color: var(--ink);
      margin-top: 3px;
    }
    .cv-studio-tools {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    html body #cvStudioRecipeSelect {
      width: auto !important;
      max-width: clamp(190px, 28vw, 320px);
      min-height: 34px !important;
      padding: 4px 10px !important;
      font-size: 12px !important;
      background: transparent !important;
      border: 1px solid var(--rule-strong) !important;
      border-radius: 4px !important;
      color: var(--ink) !important;
    }
    html body button.cv-hair-btn {
      display: inline-flex !important;
      align-items: center;
      justify-content: center;
      gap: 5px;
      min-height: 34px !important;
      padding: 5px 10px !important;
      margin: 0 !important;
      font-size: 12px !important;
      border-radius: 4px !important;
      background: transparent !important;
      border: 1px solid var(--rule-strong) !important;
      color: var(--ink) !important;
      white-space: nowrap;
    }
    html body button.cv-hair-btn:hover {
      border-color: var(--accent) !important;
      background: var(--surface) !important;
    }
    html body button.cv-hair-btn.accent {
      border-color: var(--accent) !important;
      color: var(--accent) !important;
      background: var(--accent-soft) !important;
    }
    html body button.cv-hair-btn svg {
      width: 14px !important;
      height: 14px !important;
      flex-shrink: 0;
      display: block;
    }
    html body #cvStudioFavBtn {
      min-width: 34px !important;
      padding: 5px 8px !important;
    }

    /* Acaia 電子秤風格數據條 */
    .cv-acaia-strip {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      border-top: 1px solid var(--rule);
      border-bottom: 1px solid var(--rule);
    }
    .cv-acaia-cell {
      padding: 12px 12px;
      border-right: 1px solid var(--rule);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .cv-acaia-cell[data-cv-tap] {
      cursor: pointer;
      transition: background 0.14s ease, box-shadow 0.14s ease;
    }
    .cv-acaia-cell[data-cv-tap]:hover,
    .cv-acaia-cell[data-cv-tap]:focus-visible {
      background: var(--accent-soft);
      box-shadow: inset 0 -2px 0 var(--accent);
      outline: none;
    }
    .cv-acaia-tap-hint {
      font-size: 10px;
      color: var(--accent);
      opacity: 0.85;
      margin-left: 4px;
    }
    .cv-acaia-cell:last-child { border-right: 0; }
    .cv-acaia-val {
      font-size: clamp(1.45rem, 2.8vw, 1.9rem);
      font-weight: 600;
      line-height: 1.05;
      color: var(--ink);
      letter-spacing: -0.02em;
    }
    .cv-acaia-unit {
      font-size: 13px;
      font-weight: 400;
      color: var(--ink-2);
      margin-left: 2px;
    }
    @media (max-width: 560px) {
      .cv-acaia-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .cv-acaia-cell:nth-child(2) { border-right: 0; }
      .cv-acaia-cell:nth-child(1),
      .cv-acaia-cell:nth-child(2) { border-bottom: 1px solid var(--rule); }
    }

    /* 豆單與粉量快選橫條 */
    .cv-bean-strip {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px 14px;
      padding: 12px 14px;
      background: var(--surface);
      border: 1px solid var(--rule);
      border-radius: 4px;
    }
    .cv-dose-group {
      display: inline-flex;
      border: 1px solid var(--rule-strong);
      border-radius: 4px;
      overflow: hidden;
    }
    html body button.cv-dose-tab {
      min-height: 32px !important;
      padding: 4px 10px !important;
      margin: 0 !important;
      border: 0 !important;
      border-right: 1px solid var(--rule) !important;
      border-radius: 0 !important;
      background: transparent !important;
      color: var(--ink-2) !important;
      font-size: 12px !important;
      font-family: var(--font-mono) !important;
    }
    html body button.cv-dose-tab:last-child { border-right: 0 !important; }
    html body button.cv-dose-tab.active {
      background: var(--ink) !important;
      color: var(--bg) !important;
      font-weight: 600 !important;
    }

    /* 2x2 髮線步驟摘要格 */
    .cv-steps-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1px;
      background: var(--rule);
      border: 1px solid var(--rule);
      border-radius: 4px;
      overflow: hidden;
    }
    .cv-step-cell {
      background: var(--bg);
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .cv-step-cell.active {
      background: var(--accent-soft);
      box-shadow: inset 0 0 0 1px var(--accent-border);
    }
    @media (max-width: 620px) {
      .cv-steps-grid { grid-template-columns: 1fr; }
    }

    .cv-grind-note {
      padding: 11px 13px;
      border: 1px solid var(--rule);
      border-radius: 4px;
      background: var(--bg);
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    html body button.cv-primary-cta {
      width: 100% !important;
      min-height: 48px !important;
      padding: 12px 16px !important;
      margin: 0 !important;
      background: var(--accent) !important;
      border: 1px solid var(--accent) !important;
      border-radius: 4px !important;
      color: var(--accent-ink) !important;
      font-size: 14.5px !important;
      font-weight: 700 !important;
      display: inline-flex !important;
      align-items: center;
      justify-content: center;
      gap: 8px;
      letter-spacing: 0.03em;
    }
    html body button.cv-primary-cta:hover {
      background: var(--accent-hover) !important;
      border-color: var(--accent-hover) !important;
    }

    .cv-editor-top-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 14px;
      margin-bottom: 14px;
      background: var(--surface);
      border: 1px solid var(--rule);
      border-radius: 4px;
    }

    /* ================= 引導沖煮：保留清楚的目標水量 #flowTarget 在最上方首屏，只隱藏重複倒數文字 ================= */
    #guide:has(#flowBrewing:not([hidden])) > h2,
    #guide:has(#flowBrewing:not([hidden])) > p.hint {
      display: none !important;
    }
    #guide:has(#flowBrewing:not([hidden])) > button:first-child {
      margin: 0 0 8px !important;
      padding: 6px 12px !important;
      min-height: 36px !important;
      font-size: 13px !important;
    }
    #guide:has(#flowBrewing:not([hidden])) .flow-progress {
      margin: 4px 0 10px !important;
      gap: 6px !important;
    }
    #guide:has(#flowBrewing:not([hidden])) .flow-progress span {
      padding: 6px 8px !important;
      font-size: 12px !important;
    }
    #guide:has(#flowBrewing:not([hidden])) #coffeeTimerPanel {
      padding: 14px 16px !important;
    }
    #flowBrewing .flow-focus > p:first-child {
      margin: 0 0 2px !important;
      font-size: 12px !important;
    }
    #flowBrewing .flow-focus > h3 {
      margin: 0 0 4px !important;
      font-size: 1.25rem !important;
    }
    #flowBrewing .flow-focus:has(#cvBrewVisualBox) #flowTarget {
      font-size: clamp(2.5rem, 9vw, 3.6rem) !important;
      font-weight: 700 !important;
      color: var(--accent) !important;
      line-height: 1.08 !important;
      margin: 0 0 4px !important;
      font-family: var(--font-mono), var(--font-ui) !important;
      font-variant-numeric: tabular-nums !important;
    }
    @media (max-width: 899px) {
      #flowBrewing #cvBrewVisualBox .cv-gauge-wrap {
        width: 168px !important;
        height: 168px !important;
      }
      #flowBrewing #cvBrewVisualBox {
        gap: 8px !important;
        margin: 6px 0 10px !important;
      }
    }
    #flowBrewing .flow-focus:has(#cvBrewVisualBox) #flowRemaining {
      position: absolute !important;
      width: 1px !important;
      height: 1px !important;
      padding: 0 !important;
      margin: -1px !important;
      overflow: hidden !important;
      clip-path: inset(50%) !important;
      white-space: nowrap !important;
      border: 0 !important;
    }
    .cv-last-cup-callout {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      padding: 9px 12px;
      border-radius: 6px;
      border: 1px solid var(--accent-border);
      background: var(--accent-soft);
      font-size: 12.5px;
      color: var(--ink);
      line-height: 1.5;
    }
    .cv-personal-grind-row {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 6px;
      padding-top: 6px;
      border-top: 1px dashed var(--rule);
    }
    .cv-personal-grind-row input {
      width: 110px !important;
      min-height: 30px !important;
      padding: 3px 8px !important;
      font-size: 12px !important;
    }
    html body .cv-curve-toggle-btn {
      display: none !important;
    }
    .ws-saved-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      padding: 10px 14px;
      margin-bottom: 12px;
      border-radius: 6px;
      border: 1px solid var(--accent-border);
      background: var(--accent-soft);
      color: var(--ink);
      font-size: 13px;
    }
    .ws-saved-banner-acts {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .ws-saved-banner-acts button {
      margin: 0 !important;
      min-height: 32px !important;
      padding: 4px 10px !important;
      font-size: 12px !important;
    }
    .ws-saved-share-btn {
      background: var(--accent) !important;
      color: var(--accent-ink) !important;
      border-color: var(--accent) !important;
      font-weight: 600 !important;
    }
    #deleteRecipe {
      display: block !important;
      margin-top: 22px !important;
      border-color: var(--danger-border) !important;
      color: var(--danger) !important;
      background: var(--danger-soft) !important;
    }
    @media (max-width: 899px) {
      html body .cv-curve-toggle-btn {
        display: inline-flex !important;
      }
      .cv-curve-visual.is-mobile-collapsed {
        display: none !important;
      }
      #brew.cv-editor-collapsed:not([hidden]) {
        padding-bottom: 104px !important;
      }
      #brew.cv-editor-collapsed:not([hidden]) .cv-studio-cta-wrap {
        position: fixed !important;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 25;
        background: var(--surface);
        border-top: 1px solid var(--rule-strong);
        padding: 10px 16px calc(10px + env(safe-area-inset-bottom)) !important;
        margin: 0 !important;
        box-shadow: 0 -8px 24px rgba(0, 0, 0, 0.28);
      }
      #toast, #coffeeUpdateBanner {
        bottom: 112px !important;
      }
      .cv-card-actions button,
      #coffeeOnboardingTrigger {
        min-height: 44px !important;
        min-width: 44px !important;
      }
    }
    .ws-bean-rest.is-old {
      color: var(--danger) !important;
      font-weight: 700 !important;
      background: var(--danger-soft) !important;
      padding: 3px 8px;
      border-radius: 4px;
      border: 1px solid var(--danger-border);
      display: inline-block;
    }
    .cv-roaster-card h3,
    .ws-bean-list h3 {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    #flowBrewing .flow-focus > h3 {
      font-size: 1.35rem !important;
      margin: 4px 0 8px !important;
    }

    /* ================= 我的咖啡：印刷規格列 ＋ 雙欄手札 ================= */
    .cv-journal-header {
      display: flex;
      flex-direction: column;
      gap: 14px;
      margin-bottom: 18px;
    }
    .cv-spec-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px 16px;
      padding: 10px 0;
      border-top: 1px solid var(--rule-strong);
      border-bottom: 1px solid var(--rule-strong);
      font-size: 11.5px;
      color: var(--ink-2);
    }
    .cv-spec-stat {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 2px 5px;
      min-width: 0;
    }
    .cv-spec-stat strong {
      color: var(--ink);
      font-size: 15px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    .cv-spec-sep {
      color: var(--ink-3);
    }
    @media (max-width: 640px) {
      .cv-spec-sep { display: none; }
      .cv-spec-bar {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px 12px;
      }
      .cv-spec-stat {
        flex-direction: column;
        align-items: flex-start;
        gap: 1px;
      }
    }

    /* 隱藏被 #cvJournalHeader 接管的重複標題與重複工具列按鈕 */
    #history.cv-journal-enhanced #coffeeWorkspace > h2:first-child,
    #history.cv-journal-enhanced > div:last-child > h2:first-child,
    #history.cv-journal-enhanced #compare,
    #history.cv-journal-enhanced #addCupEntry,
    #history.cv-journal-enhanced #openMonthlyReportBtn {
      display: none !important;
    }
    #history.cv-journal-enhanced #count {
      display: inline-block;
      margin-left: 8px;
      font-size: 12px;
    }
    .cv-empty-state {
      border: 1px dashed var(--rule-strong);
      border-radius: 6px;
      padding: 24px 18px;
      text-align: center;
      color: var(--ink-2);
      font-size: 13px;
      line-height: 1.65;
      background: var(--surface);
      margin-top: 10px;
    }

    /* 總覽雙欄模式 (桌機 & 小米 Pad 橫向 >= 960px) */
    @media (min-width: 960px) {
      #history.cv-overview-active {
        display: grid;
        grid-template-columns: minmax(280px, 0.85fr) minmax(0, 1.35fr);
        gap: 14px 24px;
        align-items: start;
      }
      #history.cv-overview-active > #cvJournalHeader {
        grid-column: 1 / -1;
        margin-bottom: 4px;
      }
      #history.cv-overview-active > #coffeeWorkspace {
        display: contents;
      }
      #history.cv-overview-active #coffeeWorkspace > .workspace-tabs {
        grid-column: 1 / -1;
        margin: 0 0 4px !important;
      }
      #history.cv-overview-active #coffeeWorkspace > div:nth-of-type(2) {
        display: flex !important;
        flex-direction: column;
        gap: 10px;
        grid-column: 1;
      }
      #history.cv-overview-active > div:last-child {
        display: block !important;
        grid-column: 2;
      }
      #history.cv-overview-active #coffeeWorkspace > div:nth-of-type(3) {
        display: none !important;
      }
    }

    /* 豆庫上方動作按鈕精簡成單列小按鈕（取代滿版巨無霸長條） */
    #coffeeWorkspace > div:nth-of-type(2) > button {
      width: auto !important;
      display: inline-flex !important;
      margin: 0 8px 8px 0 !important;
      min-height: 36px !important;
      padding: 6px 12px !important;
      font-size: 12.5px !important;
    }
    @media (min-width: 720px) {
      #history:not(.cv-overview-active) #coffeeWorkspace > div:nth-of-type(2) {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        align-items: start;
      }
      #history:not(.cv-overview-active) #coffeeWorkspace > div:nth-of-type(2) > .cv-bean-actions-wrap,
      #history:not(.cv-overview-active) #coffeeWorkspace > div:nth-of-type(2) > p {
        grid-column: 1 / -1;
      }
      #history:not(.cv-overview-active) #coffeeWorkspace > div:nth-of-type(2) > article.box {
        margin: 0 !important;
      }
    }

    @media (min-width: 900px) {
      #brew > .grid {
        grid-template-columns: minmax(0, 1.04fr) minmax(0, 0.96fr) !important;
        gap: 20px !important;
        align-items: start;
      }
      #coffeeBrewFlow .flow-brewing {
        grid-template-columns: minmax(0, 1.06fr) minmax(0, 0.94fr) !important;
        gap: 20px !important;
        align-items: start;
      }
      #coffeeBrewFlow .flow-timeline > h3,
      #coffeeBrewFlow .flow-timeline > p,
      #coffeeBrewFlow .flow-timeline > [role="list"] {
        display: block !important;
      }
      #coffeeBrewFlow .flow-timeline-toggle {
        display: none !important;
      }
      #history:not(.cv-overview-active) #entries {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 16px;
        align-items: start;
      }
      #history.cv-overview-active #entries {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      #entries > .box {
        margin: 0 !important;
      }
    }

    @media (max-width: 899px) {
      body { padding: 14px 16px 52px !important; }
      #brew > .grid { grid-template-columns: 1fr !important; }
    }

    /* ================= 手機版面 (<= 599px) ================= */
    @media (max-width: 599px) {
      body { padding: 10px 12px 48px !important; }
      .cv-header-bar {
        padding-bottom: 10px;
        margin-bottom: 4px;
        gap: 8px 10px;
      }
      .cv-brand-logo { width: 32px; height: 32px; }
      .cv-header-actions {
        width: 100%;
        justify-content: space-between;
        gap: 6px;
      }
      html body button.cv-sync-pill,
      html body button.cv-theme-toggle {
        padding: 4px 8px !important;
        font-size: 11.5px !important;
        min-height: 32px !important;
      }
      nav,
      html:not(.coffee-installed) nav,
      html.coffee-installed nav {
        display: grid !important;
        grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
        gap: 2px !important;
        margin: 0 0 14px !important;
      }
      html body nav button,
      html body nav .workspace-settings,
      html.coffee-installed nav .workspace-settings {
        grid-column: auto !important;
        flex-direction: column !important;
        width: 100% !important;
        font-size: 11.5px !important;
        padding: 8px 4px !important;
        min-height: 50px !important;
        gap: 4px !important;
        line-height: 1.2 !important;
      }
      html.coffee-installed nav .workspace-settings::after {
        content: none !important;
      }
      .cv-studio-left, .cv-studio-right {
        padding: 16px 14px;
      }
      .card, .flow-timeline {
        padding: 14px !important;
        border-radius: 6px !important;
      }
      dialog {
        padding: 16px !important;
        border-radius: 6px !important;
      }
      details {
        padding: 4px 12px !important;
        border-radius: 4px !important;
        margin: 10px 0 !important;
      }
      details[open] { padding-bottom: 12px !important; }
      .box, .flow-step, .cv-chart-card {
        padding: 12px !important;
        border-radius: 4px !important;
      }
      #coffeeRecipeSharing {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px !important;
        margin: 10px 0 !important;
      }
      #coffeeRecipeSharing button { width: 100%; margin: 0 !important; }
      #coffeeRecipePanel > #add,
      #coffeeRecipePanel > #aero,
      #coffeeRecipePanel > #copy,
      #coffeeRecipePanel > #fav {
        width: calc(50% - 4px);
        margin: 4px 0 !important;
      }
      #coffeeRecipePanel > #add,
      #coffeeRecipePanel > #copy { margin-right: 8px !important; }
      #coffeeRecipePanel > #openChampionLibraryStudio {
        display: flex;
        width: 100%;
        margin: 8px 0 4px !important;
      }
      #steps > .box .fields {
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 8px !important;
      }
      #steps > .box .fields > label:first-child,
      #steps > .box .fields > label:last-child {
        grid-column: 1 / -1;
      }
    }

    /* ================= 器物卡片、髮線框體與統一主題覆蓋 ================= */
    .card, .flow-timeline, dialog {
      background: var(--surface) !important;
      border: 1px solid var(--rule) !important;
      border-radius: 6px !important;
      padding: 20px !important;
      color: var(--ink) !important;
      box-shadow: var(--card-shadow) !important;
    }
    dialog {
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.36) !important;
      transition: opacity 220ms var(--ease-out), transform 220ms var(--ease-out);
    }
    dialog[open] {
      opacity: 1;
      transform: scale(1) translateY(0);
    }
    @starting-style {
      dialog[open] {
        opacity: 0;
        transform: scale(0.96) translateY(6px);
      }
    }
    dialog::backdrop {
      background: var(--backdrop) !important;
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      transition: opacity 200ms var(--ease-out);
    }
    @starting-style {
      dialog[open]::backdrop {
        opacity: 0;
      }
    }
    .box, .flow-step {
      background: var(--bg) !important;
      border: 1px solid var(--rule) !important;
      border-radius: 4px !important;
      padding: 14px 16px !important;
      color: var(--ink) !important;
    }
    .flow-step {
      grid-template-columns: 24px minmax(0, 1fr) auto !important;
      align-items: center;
    }
    .flow-step.current, .live {
      background: var(--accent-soft) !important;
      border: 1px solid var(--accent) !important;
      box-shadow: inset 0 0 0 1px var(--accent-border) !important;
    }

    article.box.cv-roaster-card {
      position: relative;
      padding-left: 17px !important;
      border-left: 3px solid var(--roast-stripe, var(--rule-strong)) !important;
      background: var(--surface) !important;
    }

    /* 準備沖煮區 4 格數據條 */
    .flow-metrics {
      display: grid !important;
      grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
      gap: 0 !important;
      margin: 12px 0 !important;
      border-top: 1px solid var(--rule);
      border-bottom: 1px solid var(--rule);
      background: transparent !important;
    }
    .flow-metric {
      background: transparent !important;
      border: 0 !important;
      border-right: 1px solid var(--rule) !important;
      border-radius: 0 !important;
      padding: 12px 10px !important;
      text-align: left !important;
    }
    .flow-metric:last-child { border-right: 0 !important; }
    @media (max-width: 520px) {
      .flow-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
      .flow-metric:nth-child(2) { border-right: 0 !important; }
      .flow-metric:nth-child(1),
      .flow-metric:nth-child(2) { border-bottom: 1px solid var(--rule) !important; }
    }
    .flow-metric span {
      display: flex !important;
      font-size: 11px !important;
      letter-spacing: 0.05em;
      color: var(--ink-3) !important;
    }
    .flow-metric strong {
      display: block !important;
      margin-top: 4px !important;
      font-size: clamp(1.3rem, 2.5vw, 1.7rem) !important;
      font-weight: 600 !important;
      line-height: 1.1;
      font-family: var(--font-mono) !important;
      color: var(--ink) !important;
    }
    .flow-prepare-steps {
      margin: 12px 0 6px;
      border: 1px solid var(--rule);
      border-radius: 6px;
      background: var(--bg);
      overflow: hidden;
    }
    .flow-prepare-steps-head {
      padding: 8px 12px;
      border-bottom: 1px solid var(--rule);
      background: var(--surface);
      font-size: 12.5px;
      letter-spacing: 0.03em;
      color: var(--ink-2);
    }
    .flow-prepare-steps-head strong {
      color: var(--ink);
      font-weight: 600;
    }
    .flow-prepare-steps-list {
      display: flex;
      flex-direction: column;
    }
    .flow-prepare-step-item {
      padding: 10px 12px;
      border-bottom: 1px solid var(--rule);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .flow-prepare-step-item:last-child {
      border-bottom: 0;
    }
    .flow-prepare-step-top {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 4px 10px;
    }
    .flow-prepare-step-time {
      font-family: var(--font-mono);
      font-variant-numeric: tabular-nums;
      font-size: 12px;
      font-weight: 600;
      color: var(--accent);
      min-width: 44px;
    }
    .flow-prepare-step-type {
      font-size: 13.5px;
      font-weight: 600;
      color: var(--ink);
    }
    .flow-prepare-step-meta {
      margin-left: auto;
      font-family: var(--font-mono);
      font-variant-numeric: tabular-nums;
      font-size: 12.5px;
      color: var(--ink-2);
    }
    .flow-prepare-step-note {
      margin: 0 !important;
      padding-left: 54px;
      font-size: 12.5px !important;
      line-height: 1.5 !important;
      color: var(--ink-2) !important;
    }
    @media (max-width: 480px) {
      .flow-prepare-step-note {
        padding-left: 0;
      }
    }
    .cv-brew-sec-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin: 10px 0 4px;
    }
    .cv-brew-sec-actions > button {
      width: 100% !important;
      min-height: 48px !important;
      margin: 0 !important;
      font-size: 14.5px !important;
    }
    html body #resetTimer.cv-hold-reset {
      position: relative;
      overflow: hidden;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
      touch-action: manipulation;
      background: var(--danger-soft) !important;
      border-color: var(--danger-border) !important;
      color: var(--danger) !important;
      font-weight: 600 !important;
    }
    html body #resetTimer.cv-hold-reset::after {
      content: "";
      position: absolute;
      inset: 0;
      background: var(--danger);
      opacity: 0.28;
      pointer-events: none;
      clip-path: inset(0 100% 0 0);
      transition: clip-path 200ms var(--ease-out);
    }
    html body #resetTimer.cv-hold-reset.is-holding::after {
      clip-path: inset(0 0 0 0);
      transition: clip-path 800ms linear;
    }
    html body #resetTimer.cv-hold-reset.is-holding {
      transform: scale(0.97);
      border-color: var(--danger) !important;
    }
    .flow-autofinish-label {
      display: flex !important;
      align-items: center;
      gap: 8px;
      margin-top: 10px;
      cursor: pointer;
      color: var(--ink) !important;
      font-size: 13.5px !important;
    }
    @keyframes cvCompletePulse {
      0%, 100% { box-shadow: 0 0 0 0 var(--accent-border); }
      50% { box-shadow: 0 0 0 8px var(--accent-soft); }
    }
    html body #flowNext.is-complete-due {
      animation: cvCompletePulse 1.5s ease-in-out infinite;
    }
    html body #flowFinishTarget {
      width: 100% !important;
      min-height: 44px !important;
      margin: 6px 0 4px !important;
      font-size: 13.5px !important;
      font-weight: 600 !important;
      background: var(--accent-soft) !important;
      border: 1px solid var(--accent-border) !important;
      color: var(--accent) !important;
    }

    /* ── Brew Complete Breathing Card & Quiet Tasting Sheet ── */
    .cv-tasting-shell {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .cv-complete-card {
      padding: 4px 0;
    }
    .cv-complete-eyebrow {
      margin: 0 0 6px !important;
      font-family: var(--font-mono) !important;
      font-size: 11px !important;
      letter-spacing: 0.14em !important;
      text-transform: uppercase;
      color: var(--ink-3) !important;
    }
    .cv-complete-title {
      margin: 0 !important;
      font-family: var(--font-serif) !important;
      font-size: 24px !important;
      line-height: 1.35 !important;
      color: var(--ink) !important;
      font-weight: 500 !important;
    }
    .cv-complete-sub {
      margin: 4px 0 0 !important;
      font-size: 14px !important;
      color: var(--ink-2) !important;
    }
    .cv-complete-metrics {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
      margin: 18px 0 14px;
    }
    @media (max-width: 640px) {
      .cv-complete-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    .cv-complete-metric {
      border: 1px solid var(--rule);
      border-radius: 6px;
      padding: 12px 10px;
      background: var(--surface-2);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .cv-cm-k {
      font-size: 12px;
      color: var(--ink-3);
    }
    .cv-cm-v {
      font-family: var(--font-mono);
      font-size: 18px;
      font-weight: 600;
      color: var(--ink);
      font-variant-numeric: tabular-nums;
    }
    .cv-cm-s {
      font-size: 11.5px;
      color: var(--ink-2);
      line-height: 1.4;
      overflow-wrap: anywhere;
    }
    .cv-complete-note {
      margin: 0 0 16px !important;
      font-size: 14px !important;
      line-height: 1.7 !important;
      color: var(--ink-2) !important;
    }
    .cv-complete-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    @media (max-width: 520px) {
      .cv-complete-actions { grid-template-columns: 1fr; }
    }
    html body button.cv-btn-quiet {
      min-height: 48px !important;
      margin: 0 !important;
      background: transparent !important;
      border: 1px solid var(--rule-strong) !important;
      color: var(--ink) !important;
      font-size: 14.5px !important;
      font-weight: 500 !important;
      transition: background 0.16s var(--ease-out), border-color 0.16s var(--ease-out), transform 0.12s var(--ease-out);
    }
    html body button.cv-btn-quiet:hover {
      background: var(--surface-2) !important;
      border-color: var(--ink-2) !important;
    }
    html body button.cv-btn-primary {
      min-height: 48px !important;
      margin: 0 !important;
      background: var(--accent) !important;
      border: 1px solid var(--accent) !important;
      color: var(--accent-ink) !important;
      font-size: 14.5px !important;
      font-weight: 600 !important;
      transition: background 0.16s var(--ease-out), transform 0.12s var(--ease-out);
    }
    html body button.cv-btn-primary:hover {
      background: var(--accent-hover) !important;
    }
    html body button.cv-btn-quiet:active,
    html body button.cv-btn-primary:active,
    html body button.cv-star-btn:active,
    html body button.cv-seg-btn:active,
    html body button.cv-axis-pip:active,
    html body button.cv-chip:active {
      transform: scale(0.97);
    }

    .cv-tasting-sheet {
      border-top: 1px solid var(--rule);
      padding-top: 20px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .cv-tasting-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
    }
    .cv-tasting-title {
      margin: 0 !important;
      font-family: var(--font-serif) !important;
      font-size: 20px !important;
      font-weight: 500 !important;
      color: var(--ink) !important;
    }
    html body button.cv-tasting-back {
      min-height: 32px !important;
      padding: 4px 10px !important;
      margin: 0 !important;
      font-size: 12.5px !important;
      background: transparent !important;
      border: 1px solid var(--rule) !important;
      color: var(--ink-2) !important;
    }
    .cv-tasting-block {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .cv-tasting-label-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
    }
    .cv-tasting-label {
      font-size: 13.5px;
      font-weight: 500;
      color: var(--ink);
    }
    .cv-tasting-value-hint {
      font-size: 13px;
      color: var(--accent);
      font-weight: 500;
    }
    .cv-tasting-sub-hint {
      font-size: 12px;
      color: var(--ink-3);
    }
    .cv-stars-row {
      display: inline-flex;
      gap: 6px;
      align-items: center;
    }
    html body button.cv-star-btn {
      width: 44px !important;
      min-height: 44px !important;
      padding: 0 !important;
      margin: 0 !important;
      border-radius: 6px !important;
      border: 1px solid var(--rule) !important;
      background: var(--surface-2) !important;
      color: var(--ink-3) !important;
      font-size: 20px !important;
      line-height: 1 !important;
      transition: color 0.14s var(--ease-out), border-color 0.14s var(--ease-out), background 0.14s var(--ease-out), transform 0.12s var(--ease-out);
    }
    html body button.cv-star-btn.is-on {
      color: var(--accent) !important;
      border-color: var(--accent-border) !important;
      background: var(--accent-soft) !important;
    }
    .cv-seg-group {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      border: 1px solid var(--rule-strong);
      border-radius: 6px;
      overflow: hidden;
      background: var(--surface-2);
    }
    html body button.cv-seg-btn {
      min-height: 42px !important;
      margin: 0 !important;
      border: 0 !important;
      border-right: 1px solid var(--rule) !important;
      border-radius: 0 !important;
      background: transparent !important;
      color: var(--ink-2) !important;
      font-size: 14px !important;
      font-weight: 500 !important;
    }
    html body button.cv-seg-btn:last-child {
      border-right: 0 !important;
    }
    html body button.cv-seg-btn.is-active {
      background: var(--accent) !important;
      color: var(--accent-ink) !important;
      font-weight: 600 !important;
    }
    .cv-axis-grid {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .cv-axis-row {
      display: grid;
      grid-template-columns: 72px minmax(0, 1fr);
      align-items: center;
      gap: 10px;
    }
    .cv-axis-name {
      font-size: 13.5px;
      color: var(--ink-2);
    }
    .cv-axis-pips {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 6px;
    }
    html body button.cv-axis-pip {
      min-height: 36px !important;
      padding: 0 !important;
      margin: 0 !important;
      border-radius: 4px !important;
      border: 1px solid var(--rule) !important;
      background: var(--surface-2) !important;
      color: var(--ink-3) !important;
      font-family: var(--font-mono) !important;
      font-size: 13px !important;
    }
    html body button.cv-axis-pip.is-filled {
      background: var(--accent-soft) !important;
      border-color: var(--accent-border) !important;
      color: var(--accent) !important;
    }
    html body button.cv-axis-pip.is-selected {
      background: var(--accent) !important;
      border-color: var(--accent) !important;
      color: var(--accent-ink) !important;
      font-weight: 700 !important;
    }
    .cv-chips-block {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .cv-chips-label {
      font-size: 12.5px;
      color: var(--ink-3);
    }
    .cv-flavor-cats {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin-bottom: 4px;
    }
    html body button.cv-flavor-cat-btn {
      min-height: 28px !important;
      padding: 2px 9px !important;
      margin: 0 !important;
      border-radius: 4px !important;
      border: 1px solid var(--rule) !important;
      background: transparent !important;
      color: var(--ink-3) !important;
      font-size: 12px !important;
    }
    html body button.cv-flavor-cat-btn[aria-pressed="true"] {
      background: var(--surface-2) !important;
      border-color: var(--rule-strong) !important;
      color: var(--ink) !important;
      font-weight: 600 !important;
    }
    .cv-chips-list {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    html body button.cv-chip {
      min-height: 32px !important;
      padding: 4px 11px !important;
      margin: 0 !important;
      border-radius: 999px !important;
      border: 1px solid var(--rule-strong) !important;
      background: transparent !important;
      color: var(--ink-2) !important;
      font-size: 13px !important;
      line-height: 1.3 !important;
    }
    html body button.cv-chip.cv-chip-bean {
      border-style: dashed !important;
      border-color: var(--accent-border) !important;
      color: var(--ink) !important;
    }
    html body button.cv-chip.is-active {
      background: var(--accent-soft) !important;
      border-style: solid !important;
      border-color: var(--accent) !important;
      color: var(--accent) !important;
      font-weight: 600 !important;
    }
    .cv-tasting-save-row {
      margin-top: 4px;
    }
    .cv-tasting-foot {
      display: flex;
      justify-content: center;
      padding-top: 6px;
      border-top: 1px solid var(--rule);
    }
    html body button.cv-again-link {
      min-height: 38px !important;
      padding: 6px 14px !important;
      margin: 0 !important;
      background: transparent !important;
      border: 1px solid transparent !important;
      color: var(--ink-3) !important;
      font-size: 13.5px !important;
    }
    html body button.cv-again-link:hover {
      color: var(--ink) !important;
      border-color: var(--rule) !important;
    }
    .ws-pending-badge {
      display: inline-block;
      margin-left: 6px;
      padding: 2px 7px;
      border-radius: 4px;
      border: 1px solid var(--accent-border);
      background: var(--accent-soft);
      color: var(--accent);
      font-family: var(--font-ui);
      font-size: 11.5px;
      font-weight: 600;
      vertical-align: middle;
    }
    html body button.ws-pending-edit {
      border-color: var(--accent-border) !important;
      color: var(--accent) !important;
      background: var(--accent-soft) !important;
    }
    html body button#logPendingToggle.is-active {
      background: var(--accent-soft) !important;
      border-color: var(--accent) !important;
      color: var(--accent) !important;
      font-weight: 600 !important;
    }
    .ws-bean-seg {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      margin: 10px 0 6px;
    }
    html body button.ws-bean-seg-btn {
      min-height: 40px !important;
      margin: 0 !important;
      border-radius: 6px !important;
      border: 1px solid var(--rule-strong) !important;
      background: var(--surface) !important;
      color: var(--ink-2) !important;
      font-size: 13.5px !important;
      font-weight: 500 !important;
    }
    html body button.ws-bean-seg-btn[aria-pressed="true"] {
      background: var(--ink) !important;
      border-color: var(--ink) !important;
      color: var(--bg) !important;
      font-weight: 600 !important;
    }
    .ws-bean-empty {
      padding: 16px 14px;
      border: 1px dashed var(--rule-strong);
      border-radius: 6px;
      text-align: center;
      margin: 10px 0 !important;
    }
    article.box.ws-bean-finished {
      opacity: 0.9;
    }
    .ws-bean-tracker {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin: 8px 0;
      padding: 8px 10px;
      border-radius: 6px;
      border: 1px solid var(--rule);
      background: var(--surface);
      font-size: 12.5px;
    }
    .ws-bean-rest {
      color: var(--ink-2);
      font-weight: 500;
    }
    .ws-bean-rest.is-peak { color: var(--success); }
    .ws-bean-rest.is-rest { color: var(--accent); }
    .ws-bean-rest.is-old { color: var(--ink-3); }
    .ws-bean-stock-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
      color: var(--ink-2);
      font-family: var(--font-mono);
      font-size: 12px;
    }
    .ws-bean-stock-pct.is-low {
      color: var(--danger);
      font-weight: 700;
    }
    .ws-bean-bar {
      width: 100%;
      height: 5px;
      border-radius: 999px;
      background: var(--rule);
      overflow: hidden;
    }
    .ws-bean-bar-fill {
      height: 100%;
      border-radius: 999px;
      background: var(--accent);
      transition: width 0.25s var(--ease-out);
    }
    .ws-bean-bar-fill.is-low {
      background: var(--danger);
    }
    .cv-scale-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      padding: 0 0 12px;
      border-bottom: 1px solid var(--rule);
    }
    @media (max-width: 460px) {
      .cv-scale-bar .cv-dose-tab { padding: 4px 7px !important; font-size: 11.5px !important; }
    }
    .cv-ice-callout {
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 10px 14px;
      margin: 8px 0;
      border-radius: 6px;
      border: 1px solid var(--cup-b);
      background: var(--surface-2);
      color: var(--ink);
    }
    .cv-ice-callout strong {
      font-size: 15px;
      font-weight: 700;
      color: var(--ink);
    }
    .cv-ice-callout span {
      font-size: 12px;
      color: var(--ink-2);
    }
    .prep-countdown-ice {
      text-align: center;
      margin: 8px auto 4px;
    }
    .ws-autoscale-label {
      display: flex !important;
      align-items: center;
      gap: 8px;
      margin: 8px 0 6px !important;
      font-size: 13.5px !important;
      color: var(--ink) !important;
      cursor: pointer;
    }
    .ws-ratio-wrap {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 10px;
    }
    .ws-ratio-row {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 6px;
    }
    html body button.ws-ratio-btn {
      min-height: 38px !important;
      padding: 4px 2px !important;
      margin: 0 !important;
      border-radius: 6px !important;
      border: 1px solid var(--rule-strong) !important;
      background: var(--surface) !important;
      color: var(--ink-2) !important;
      font-family: var(--font-mono) !important;
      font-size: 12.5px !important;
      font-weight: 500 !important;
    }
    html body button.ws-ratio-btn[aria-pressed="true"] {
      background: var(--ink) !important;
      border-color: var(--ink) !important;
      color: var(--bg) !important;
      font-weight: 700 !important;
    }

    /* ── Extraction Diagnostic Helper ── */
    .cv-diag-details {
      margin: 4px 0 6px;
      padding: 8px 12px;
      border: 1px solid var(--rule);
      border-radius: 6px;
      background: var(--surface);
    }
    .cv-diag-details summary {
      font-size: 13px !important;
      font-weight: 500;
      color: var(--ink-2) !important;
      margin: 0 !important;
      cursor: pointer;
    }
    .cv-diag-body {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 8px;
    }
    .cv-diag-body.is-compact { margin-top: 10px; }
    .cv-diag-hint {
      margin: 0 !important;
      font-size: 12.5px !important;
      color: var(--ink-3) !important;
    }
    .cv-diag-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .cv-diag-card {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 12px 14px;
      border-radius: 6px;
      border: 1px solid var(--accent-border);
      background: var(--accent-soft);
    }
    .cv-diag-kicker {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.06em;
      color: var(--accent);
    }
    .cv-diag-title {
      font-size: 16px;
      color: var(--ink);
    }
    .cv-diag-why {
      margin: 0 !important;
      font-size: 13px !important;
      line-height: 1.55 !important;
      color: var(--ink-2) !important;
    }
    .cv-diag-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 4px;
    }
    html body button.cv-diag-btn-primary {
      min-height: 36px !important;
      padding: 5px 12px !important;
      margin: 0 !important;
      border-radius: 4px !important;
      background: var(--accent) !important;
      border: 1px solid var(--accent) !important;
      color: var(--accent-ink) !important;
      font-size: 13px !important;
      font-weight: 600 !important;
    }
    html body button.cv-diag-btn-sec {
      min-height: 36px !important;
      padding: 5px 12px !important;
      margin: 0 !important;
      border-radius: 4px !important;
      background: var(--surface) !important;
      border: 1px solid var(--rule-strong) !important;
      color: var(--ink) !important;
      font-size: 13px !important;
    }
    .cv-diag-alts {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px solid var(--rule);
    }
    .cv-diag-alt-label {
      font-size: 12px;
      color: var(--ink-3);
    }
    .cv-diag-alt-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 13px;
      color: var(--ink-2);
    }
    html body button.cv-diag-alt-btn {
      min-height: 28px !important;
      padding: 2px 9px !important;
      margin: 0 !important;
      font-size: 12px !important;
      background: transparent !important;
      border: 1px solid var(--rule-strong) !important;
      color: var(--ink-2) !important;
      flex-shrink: 0;
    }
    html body dialog.cv-diag-dialog {
      width: min(560px, calc(100vw - 24px)) !important;
    }

    /* ── Monthly Coffee Report ── */
    html body dialog.cv-report-dialog {
      width: min(600px, calc(100vw - 24px)) !important;
    }
    .cv-report-select {
      width: 100%;
      margin: 6px 0 12px !important;
    }
    .cv-report-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
      margin-bottom: 12px;
    }
    @media (max-width: 440px) {
      .cv-report-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .cv-report-grid > :last-child { grid-column: 1 / -1; }
    }
    .cv-report-metric {
      display: flex;
      flex-direction: column;
      gap: 3px;
      padding: 12px;
      border-radius: 6px;
      border: 1px solid var(--rule);
      background: var(--surface-2);
    }
    .cv-report-metric span {
      font-size: 12px;
      color: var(--ink-3);
    }
    .cv-report-metric strong {
      font-family: var(--font-mono);
      font-size: clamp(17px, 4.2vw, 22px);
      white-space: nowrap;
      color: var(--ink);
    }
    .cv-report-metric small {
      font-size: 11.5px;
      color: var(--ink-2);
    }
    .cv-report-highlights {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 10px 12px;
      border-radius: 6px;
      border: 1px solid var(--rule);
      background: var(--surface);
      margin-bottom: 14px;
    }
    .cv-report-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 10px;
      font-size: 13.5px;
      border-bottom: 1px solid var(--rule);
      padding-bottom: 5px;
    }
    .cv-report-row:last-child {
      border-bottom: 0;
      padding-bottom: 0;
    }
    .cv-report-row span {
      color: var(--ink-3);
      flex-shrink: 0;
    }
    .cv-report-row strong {
      color: var(--ink);
      text-align: right;
      overflow-wrap: anywhere;
    }
    .cv-report-canvas {
      display: block;
      width: 100%;
      max-width: 340px;
      height: auto;
      margin: 0 auto 12px;
      border-radius: 8px;
      border: 1px solid var(--rule);
    }
    .cv-report-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: center;
    }
    html body button#openMonthlyReportBtn {
      background: var(--accent-soft) !important;
      border-color: var(--accent-border) !important;
      color: var(--accent) !important;
      font-weight: 600 !important;
    }

    /* ── Café Log Dialog ── */
    html body dialog.cv-cafe-dialog {
      width: min(640px, calc(100vw - 24px)) !important;
    }
    .cv-cafe-sum {
      font-size: 13px;
      color: var(--ink-2);
      padding: 8px 12px;
      border-radius: 6px;
      border: 1px solid var(--rule);
      background: var(--surface-2);
      margin-bottom: 10px;
    }
    .cv-cafe-form-wrap {
      border: 1px solid var(--rule);
      border-radius: 6px;
      padding: 8px 12px;
      background: var(--surface);
      margin-bottom: 12px;
    }
    .cv-cafe-form-wrap summary {
      margin: 0 !important;
      font-size: 14px !important;
      font-weight: 600;
      cursor: pointer;
    }
    .cv-cafe-form {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 10px;
    }
    .cv-cafe-form-btns {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .cv-cafe-search {
      width: 100%;
      margin-bottom: 8px !important;
    }
    .cv-cafe-cards {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 44vh;
      overflow: auto;
    }
    .cv-cafe-card {
      padding: 10px 12px;
      border-radius: 6px;
      border: 1px solid var(--rule);
      background: var(--surface);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .cv-cafe-card-top {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
    }
    .cv-cafe-stars {
      color: var(--accent);
      font-size: 13px;
      white-space: nowrap;
    }
    .cv-cafe-card-meta {
      font-size: 12px;
      color: var(--ink-3);
    }
    .cv-cafe-card-notes {
      margin: 2px 0 0 !important;
      font-size: 13px !important;
      color: var(--ink-2) !important;
    }
    .cv-cafe-card-acts {
      display: flex;
      gap: 6px;
      margin-top: 4px;
    }
    .cv-cafe-card-acts button {
      margin: 0 !important;
      min-height: 30px !important;
      padding: 2px 10px !important;
      font-size: 12px !important;
    }
    .cv-edit-cup-meta {
      margin: -4px 0 14px !important;
      font-size: 13px !important;
      color: var(--ink-2) !important;
      line-height: 1.5 !important;
    }
    .cv-tasting-modal-block {
      display: flex;
      flex-direction: column;
      gap: 16px;
      margin-bottom: 14px;
    }
    .cv-step-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 26px;
      height: 26px;
      border-radius: 4px;
      background: transparent;
      border: 1px solid var(--rule-strong);
      color: var(--accent);
      flex-shrink: 0;
    }

    input:not([type="checkbox"]), select, textarea {
      background: var(--input-bg) !important;
      border: 1px solid var(--rule-strong) !important;
      border-radius: 4px !important;
      padding: 9px 12px !important;
      color: var(--ink) !important;
      caret-color: var(--accent);
      transition: border-color 150ms ease, box-shadow 180ms var(--ease-out);
    }
    input:not([type="checkbox"]):focus, select:focus, textarea:focus {
      border-color: var(--accent) !important;
      box-shadow: 0 0 0 2px var(--accent-soft) !important;
      outline: none !important;
    }
    label {
      color: var(--ink-2) !important;
      font-size: 13.5px !important;
      font-weight: 500;
    }
    .hint, small, #stats, #ey, #count, .flow-prepare-gear {
      color: var(--ink-2) !important;
    }

    button {
      background: var(--surface-2) !important;
      border: 1px solid var(--rule-strong) !important;
      border-radius: 4px !important;
      color: var(--ink) !important;
      font-weight: 500;
      box-shadow: none !important;
      transition: transform 140ms var(--ease-out), background-color 150ms ease, border-color 150ms ease, color 150ms ease;
    }
    button:active:not(:disabled) {
      transform: scale(0.97);
    }
    .cv-acaia-cell[data-cv-tap]:active {
      transform: scale(0.985);
    }
    @media (hover: hover) and (pointer: fine) {
      button:hover:not(:disabled) {
        background: var(--surface) !important;
        border-color: var(--ink-2) !important;
      }
      html body button.cv-theme-card:hover {
        transform: translateY(-1px);
      }
    }
    button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible {
      outline: 2px solid var(--accent) !important;
      outline-offset: 2px;
    }

    html body #addCupEntry,
    html body .bean-scan-btn,
    html body .ws-scale-prep-btn,
    html body .champ-trigger-btn {
      background: var(--accent-soft) !important;
      border-color: var(--accent-border) !important;
      color: var(--accent) !important;
      font-weight: 600 !important;
      border-radius: 4px !important;
    }
    html body #addCupEntry:hover:not(:disabled),
    html body .bean-scan-btn:hover:not(:disabled),
    html body .ws-scale-prep-btn:hover:not(:disabled),
    html body .champ-trigger-btn:hover:not(:disabled) {
      background: var(--accent) !important;
      color: var(--accent-ink) !important;
      border-color: var(--accent) !important;
    }

    html body #deleteRecipe {
      background: var(--danger-soft) !important;
      border-color: var(--danger-border) !important;
      color: var(--danger) !important;
    }
    html body #deleteRecipe:hover:not(:disabled) {
      background: var(--danger) !important;
      color: var(--accent-ink) !important;
      border-color: var(--danger) !important;
    }

    html body #coffeeEnterGuide,
    html body #flowBegin,
    html body .flow-primary,
    html body #saveRecipe,
    html body #saveCup,
    html body #btnGoogleLogin,
    html body .champ-btn-primary,
    html body .recipe-share-actions .recipe-share-primary {
      background: var(--accent) !important;
      color: var(--accent-ink) !important;
      border-color: var(--accent) !important;
      font-weight: 700 !important;
      border-radius: 4px !important;
      box-shadow: none !important;
    }
    html body #coffeeEnterGuide:hover:not(:disabled),
    html body #flowBegin:hover:not(:disabled),
    html body .flow-primary:hover:not(:disabled),
    html body #saveRecipe:hover:not(:disabled),
    html body #saveCup:hover:not(:disabled),
    html body #btnGoogleLogin:hover:not(:disabled),
    html body .champ-btn-primary:hover:not(:disabled),
    html body .recipe-share-actions .recipe-share-primary:hover:not(:disabled) {
      background: var(--accent-hover) !important;
      border-color: var(--accent-hover) !important;
      color: var(--accent-ink) !important;
    }

    html body .workspace-tabs {
      background: var(--bg) !important;
      border: 1px solid var(--rule-strong) !important;
      border-radius: 4px !important;
      padding: 2px !important;
      gap: 2px !important;
    }
    html body .workspace-tabs button {
      border: 0 !important;
      border-radius: 3px !important;
      background: transparent !important;
      color: var(--ink-2) !important;
      min-height: 38px !important;
    }
    html body .workspace-tabs button[aria-pressed="true"] {
      background: var(--ink) !important;
      color: var(--bg) !important;
      font-weight: 700 !important;
    }

    html body .flow-progress span {
      border-color: var(--rule) !important;
      border-radius: 4px !important;
      color: var(--ink-3) !important;
      background: transparent !important;
    }
    html body .flow-progress .active {
      background: var(--ink) !important;
      color: var(--bg) !important;
      border-color: var(--ink) !important;
      font-weight: 700;
    }
    html body .flow-prepare-summary h4,
    html body #entries .box h3,
    html body .prep-countdown-step,
    html body #flowPhase {
      color: var(--ink) !important;
    }
    html body #entries .box small { color: var(--ink-3) !important; }
    html body .prep-countdown-num {
      color: var(--accent) !important;
      text-shadow: none !important;
    }
    html body .bean-scan-box {
      border: 1px dashed var(--accent-border) !important;
      border-radius: 4px !important;
      background: var(--accent-soft) !important;
    }
    html body .bean-scan-status.is-ok { color: var(--success) !important; }
    html body .bean-scan-status.is-error { color: var(--danger) !important; }
    html body .equipment-confirm {
      border-color: var(--accent-border) !important;
      background: var(--accent-soft) !important;
      border-radius: 4px !important;
    }
    html body #coffeeChampionDialog {
      background: var(--bg) !important;
      color: var(--ink) !important;
      border-color: var(--rule-strong) !important;
      border-radius: 6px !important;
    }
    html body .champ-head,
    html body .champ-detail-nav {
      border-bottom-color: var(--rule) !important;
    }
    html body .champ-head h2,
    html body .champ-title,
    html body .champ-detail-step-head {
      color: var(--ink) !important;
    }
    html body .champ-barista,
    html body .champ-desc,
    html body .champ-46-label,
    html body .champ-detail-step-note,
    html body .champ-step-list,
    html body .champ-metric span {
      color: var(--ink-2) !important;
    }
    html body .champ-pill {
      border-radius: 4px !important;
      background: var(--surface) !important;
      border-color: var(--rule-strong) !important;
      color: var(--ink-2) !important;
    }
    html body .champ-pill[aria-pressed="true"] {
      background: var(--ink) !important;
      color: var(--bg) !important;
      border-color: var(--ink) !important;
      box-shadow: none !important;
    }
    html body .champ-dose-wrap,
    html body .champ-card,
    html body .champ-46-box,
    html body .champ-steps-details,
    html body .champ-detail-box,
    html body .champ-detail-step,
    html body .champ-metric {
      background: var(--surface) !important;
      border-color: var(--rule) !important;
      border-radius: 4px !important;
    }
    html body .champ-dose-wrap > span { color: var(--ink) !important; }
    html body .champ-card-clickable:hover,
    html body .champ-card-clickable:focus-visible {
      border-color: var(--accent) !important;
      background: var(--surface-2) !important;
    }
    html body .champ-badge {
      background: var(--accent) !important;
      color: var(--accent-ink) !important;
      border-radius: 3px !important;
    }
    html body .champ-chip {
      border-radius: 3px !important;
      background: var(--bg) !important;
      border-color: var(--rule) !important;
      color: var(--ink) !important;
    }
    html body .champ-chip.scaled {
      background: var(--accent-soft) !important;
      border-color: var(--accent-border) !important;
      color: var(--accent) !important;
    }
    html body .champ-card-cue,
    html body .champ-detail-box h4,
    html body .champ-detail-step-time,
    html body .champ-metric strong {
      color: var(--accent) !important;
    }
    html body .champ-search-input,
    html body .champ-grinder-select,
    html body .champ-select-row select {
      background: var(--surface) !important;
      border: 1px solid var(--rule-strong) !important;
      color: var(--ink) !important;
      border-radius: 4px !important;
    }
    html body .champ-btn-primary {
      background: var(--accent) !important;
      border: 1px solid var(--accent) !important;
      color: var(--accent-ink) !important;
      border-radius: 4px !important;
      box-shadow: none !important;
    }
    html body .champ-btn-sec,
    html body .champ-reset-filter {
      background: var(--surface) !important;
      border: 1px solid var(--rule-strong) !important;
      color: var(--ink) !important;
      border-radius: 4px !important;
    }
    html body .champ-btn-sec:hover,
    html body .champ-reset-filter:hover {
      background: var(--surface-2) !important;
      border-color: var(--accent-border) !important;
    }
    html body .champ-trigger-btn {
      background: var(--accent-soft) !important;
      border: 1px solid var(--accent-border) !important;
      color: var(--accent) !important;
      border-radius: 4px !important;
    }
    html body .champ-trigger-btn:hover {
      background: var(--accent) !important;
      border-color: var(--accent) !important;
      color: var(--accent-ink) !important;
    }
    html body .champ-count-note,
    html body .champ-empty {
      color: var(--ink-2) !important;
      border-color: var(--rule-strong) !important;
    }
    /* ── Compact Journal Compare Checkbox & Tablet (Pad 6 / Pad 8 Pro) Polish ── */
    html body #entries > .box > label:first-child {
      display: inline-flex !important;
      align-items: center;
      gap: 6px;
      font-size: 12px !important;
      color: var(--ink-3) !important;
      margin: 0 0 6px !important;
      cursor: pointer;
    }
    html body #entries > .box > label:first-child input[type="checkbox"] {
      width: 16px !important;
      height: 16px !important;
      min-height: 16px !important;
      margin: 0 !important;
    }
    @media (min-width: 720px) and (max-width: 1180px) {
      html body {
        padding-left: max(20px, env(safe-area-inset-left)) !important;
        padding-right: max(20px, env(safe-area-inset-right)) !important;
        padding-bottom: max(20px, env(safe-area-inset-bottom)) !important;
        touch-action: manipulation;
      }
      html body #coffeeBrewFlow .flow-primary,
      html body #coffeeBrewFlow #start,
      html body #coffeeBrewFlow #resetTimer {
        min-height: 54px !important;
      }
      html body .workspace-dialog {
        width: min(760px, calc(100vw - 48px)) !important;
      }
      html body #coffeeBrewFlow .flow-brewing {
        grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.95fr) !important;
        align-items: start !important;
        gap: 18px !important;
      }
      html body #coffeeBrewFlow .flow-timeline {
        max-height: calc(100dvh - 150px);
        overflow-y: auto;
        position: sticky;
        top: 16px;
      }
      html body #coffeeBrewFlow .flow-timeline-toggle {
        display: none !important;
      }
      html body #coffeeBrewFlow .flow-timeline > h3,
      html body #coffeeBrewFlow .flow-timeline > p,
      html body #coffeeBrewFlow .flow-timeline > [role="list"] {
        display: block !important;
      }
      html body #history.cv-overview-active {
        display: grid;
        grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
        gap: 16px;
        align-items: start;
      }
      html body #history.cv-overview-active > #cvJournalHeader,
      html body #history.cv-overview-active > #coffeeWorkspace {
        grid-column: 1 / -1;
      }
    }
    html body .cv-grinder-select {
      font-family: 'JetBrains Mono', 'Noto Sans TC', monospace !important;
      font-size: 11px !important;
      min-height: 28px !important;
      padding: 2px 8px !important;
      border-radius: 3px !important;
      background: var(--surface) !important;
      border: 1px solid var(--rule-strong) !important;
      color: var(--ink) !important;
      width: auto !important;
      max-width: 195px;
    }
    html body #cvQuickDialog {
      box-sizing: border-box;
      width: min(500px, calc(100vw - 24px)) !important;
      max-width: calc(100vw - 24px) !important;
      max-height: 86vh;
      overflow: auto;
      padding: 18px !important;
      border-radius: 6px !important;
      background: var(--bg) !important;
      color: var(--ink) !important;
      border: 1px solid var(--rule-strong) !important;
    }
    .cv-quick-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--rule);
      margin-bottom: 12px;
    }
    .cv-quick-head h3 { margin: 0; font-size: 1.15rem; color: var(--ink); }
    .cv-quick-head button { margin: 0 !important; min-height: 34px !important; padding: 4px 10px !important; font-size: 13px !important; }
    .cv-quick-list { display: grid; gap: 8px; }
    .cv-quick-item {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      text-align: left;
      gap: 2px;
      width: 100%;
      margin: 0 !important;
      padding: 10px 12px !important;
      border-radius: 4px !important;
      background: var(--surface) !important;
      border: 1px solid var(--rule) !important;
      color: var(--ink) !important;
    }
    .cv-quick-item.active {
      border-color: var(--accent) !important;
      background: var(--accent-soft) !important;
    }
    .cv-quick-item strong { font-size: 14.5px; color: var(--ink); }
    .cv-quick-item span { font-size: 12.5px; color: var(--ink-2); }
    .cv-quick-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--rule); }
    .cv-quick-actions button { flex: 1 1 auto; margin: 0 !important; min-height: 40px !important; font-size: 13.5px !important; }
    .cv-scale-presets { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
    .cv-scale-presets button { margin: 0 !important; min-height: 36px !important; padding: 4px 12px !important; font-size: 13.5px !important; font-family: 'JetBrains Mono', monospace; }

    td, th {
      border-bottom-color: var(--rule) !important;
      color: var(--ink);
    }

    #toast {
      z-index: 50 !important;
      background: var(--ink) !important;
      color: var(--bg) !important;
      border: 1px solid var(--rule-strong) !important;
      border-radius: 4px !important;
      padding: 10px 16px !important;
      opacity: 1 !important;
      backdrop-filter: none !important;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.38) !important;
      font-weight: 600;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35) !important;
      opacity: 1;
      transform: translateX(-50%) translateY(0);
      transition: opacity 220ms var(--ease-out), transform 240ms var(--ease-out);
    }
    @starting-style {
      #toast:not([hidden]) {
        opacity: 0;
        transform: translateX(-50%) translateY(10px);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        scroll-behavior: auto !important;
      }
      button:active:not(:disabled),
      .cv-acaia-cell[data-cv-tap]:active,
      html body button.cv-theme-card:hover {
        transform: none !important;
      }
      dialog, dialog[open], #toast {
        transition: opacity 150ms ease !important;
      }
    }
    html body #toast button {
      background: var(--accent) !important;
      color: var(--accent-ink) !important;
      border-color: var(--accent) !important;
      padding: 5px 11px !important;
      min-height: 32px !important;
      margin: 0 0 0 10px !important;
    }

    details {
      background: transparent;
      border: 1px solid var(--rule);
      border-radius: 4px;
      padding: 6px 14px;
      margin: 12px 0;
    }
    details[open] {
      padding-bottom: 14px;
      background: var(--bg);
      border-color: var(--rule-strong);
    }
    summary {
      font-size: 16px !important;
      margin: 6px 0 !important;
      color: var(--ink) !important;
    }

    footer#storageStatus {
      margin-top: 28px;
      padding-top: 14px;
      border-top: 1px solid var(--rule);
      color: var(--ink-3);
      font-size: 12.5px;
      text-align: center;
    }

    /* ================= 圖表與手札元件 ================= */
    .cv-chart-card {
      background: var(--bg);
      border: 1px solid var(--rule);
      border-radius: 4px;
      padding: 16px;
      margin: 14px 0;
    }
    .cv-chart-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 10px;
    }
    .cv-chart-title {
      font-family: var(--font-serif);
      font-size: 15px;
      font-weight: 600;
      color: var(--ink);
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .cv-chart-title svg { stroke: var(--accent); }
    .cv-specs-line {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 12px;
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px solid var(--rule);
      font-size: 12px;
      color: var(--ink-2);
    }
    .cv-spec-item {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .cv-roast-dots {
      display: inline-flex;
      gap: 3px;
      align-items: center;
    }
    .cv-roast-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      border: 1px solid var(--accent);
    }
    .cv-roast-dot.filled { background: var(--accent); }

    .cv-brew-visual {
      margin: 6px 0 14px;
      padding: 16px;
      background: var(--bg);
      border: 1px solid var(--rule);
      border-radius: 4px;
    }
    .cv-prop-bar {
      display: flex;
      gap: 3px;
      height: 5px;
      margin-bottom: 14px;
      overflow: hidden;
    }
    .cv-prop-seg {
      height: 100%;
      border-radius: 1px;
      background: var(--rule);
      transition: background 0.25s ease;
    }
    .cv-prop-seg.manual {
      background: repeating-linear-gradient(45deg, var(--rule), var(--rule) 3px, var(--rule-strong) 3px, var(--rule-strong) 6px);
    }
    .cv-prop-seg.done { background: var(--ink-2); }
    .cv-prop-seg.active { background: var(--accent); }

    .cv-gauge-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      position: relative;
      width: 214px;
      height: 214px;
      margin: 2px auto 12px;
    }
    .cv-gauge-svg { width: 100%; height: 100%; }
    .cv-gauge-center {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      pointer-events: none;
      padding: 18px;
    }
    .cv-telemetry-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0;
      border-top: 1px solid var(--rule);
      border-bottom: 1px solid var(--rule);
      margin-top: 6px;
    }
    .cv-telemetry-cell {
      border-right: 1px solid var(--rule);
      padding: 10px 8px;
      text-align: center;
    }
    .cv-telemetry-cell:last-child { border-right: 0; }
    .cv-telemetry-label {
      font-size: 11px;
      letter-spacing: 0.04em;
      color: var(--ink-3);
    }
    .cv-telemetry-val {
      font-family: var(--font-mono);
      font-size: clamp(1.1rem, 2.8vw, 1.4rem);
      font-weight: 600;
      color: var(--ink);
      margin-top: 3px;
    }
    .cv-telemetry-cell.highlight .cv-telemetry-val { color: var(--accent); }

    .cv-radar-box {
      display: grid;
      grid-template-columns: 128px minmax(0, 1fr);
      gap: 14px;
      align-items: center;
      background: var(--surface);
      border: 1px solid var(--rule);
      border-radius: 4px;
      padding: 10px 14px;
      margin: 8px 0;
    }
    @media (max-width: 480px) {
      .cv-radar-box { grid-template-columns: 1fr; justify-items: center; }
    }
    .cv-bars-list {
      width: 100%;
      display: grid;
      gap: 5px;
      font-size: 12px;
      color: var(--ink-2);
    }
    .cv-bar-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .cv-bar-segments { display: flex; gap: 3px; }
    .cv-bar-seg {
      width: 15px;
      height: 3px;
      border-radius: 1px;
      background: var(--rule);
    }
    .cv-bar-seg.on { background: var(--accent); }
    .cv-radar-note { font-size: 11px; color: var(--ink-3); margin-top: 2px; }

    .cv-btn-content {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      pointer-events: none;
    }
    .cv-btn-content svg,
    .cv-spec-item svg,
    .cv-metric-label svg,
    .cv-cup-inline-spec svg {
      width: 14px;
      height: 14px;
      flex-shrink: 0;
      stroke: currentColor;
    }
    .cv-icon-only {
      width: 36px !important;
      min-width: 36px !important;
      padding: 0 !important;
      display: inline-flex !important;
      align-items: center;
      justify-content: center;
    }
    .cv-icon-danger {
      background: var(--danger-soft) !important;
      border-color: var(--danger-border) !important;
      color: var(--danger) !important;
      margin-left: auto !important;
    }
    .cv-icon-danger:hover:not(:disabled) {
      background: var(--danger) !important;
      color: var(--accent-ink) !important;
      border-color: var(--danger) !important;
    }
    .cv-card-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px solid var(--rule);
    }
    .cv-card-actions button {
      margin: 0 !important;
      min-height: 34px !important;
      padding: 4px 10px !important;
      font-size: 12px !important;
    }
    .cv-cup-chips {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 10px;
      margin: 6px 0 10px;
      padding: 6px 0;
      border-top: 1px solid var(--rule);
      border-bottom: 1px solid var(--rule);
      font-size: 12px;
      color: var(--ink-2);
    }
    .cv-cup-inline-spec {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .cv-cup-inline-spec.accent { color: var(--accent); font-weight: 600; }
    .cv-raw-hidden { display: none !important; }
    .cv-metric-label {
      display: inline-flex !important;
      align-items: center;
      justify-content: flex-start;
      gap: 4px;
    }
    .cv-metric-label svg { width: 12px; height: 12px; color: var(--accent); }
  `;
  document.head.append(style);

  // =========================================================================
  // 2. 細線 SVG 圖示庫
  // =========================================================================
  function getActionSvg(typeStr) {
    const t = String(typeStr || '');
    if (t.includes('悶蒸')) {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`;
    }
    if (t.includes('繞圈')) {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 12m-1 0a1 1 0 1 0 2 0a3 3 0 1 0-6 0a5 5 0 1 0 10 0a7 7 0 1 0-14 0"/></svg>`;
    }
    if (t.includes('中心')) {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/></svg>`;
    }
    if (t.includes('注水') || t.includes('加水')) {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z"/><path d="M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97"/></svg>`;
    }
    if (t.includes('等待') && !t.includes('滴濾')) {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/></svg>`;
    }
    if (t.includes('攪拌')) {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/><polyline points="22 2 22 8 16 8"/></svg>`;
    }
    if (t.includes('下壓')) {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10"/><path d="M12 4v11"/><path d="m8 11 4 4 4-4"/><path d="M6 19h12"/></svg>`;
    }
    if (t.includes('閥門')) {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M3 12h5"/><path d="M16 12h5"/><path d="M12 3v5"/></svg>`;
    }
    if (t.includes('滴濾')) {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h14l-5 8h-4L5 4z"/><path d="M12 16v2"/><circle cx="12" cy="20.5" r="1"/></svg>`;
    }
    if (t.includes('冰')) {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>`;
    }
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v14"/><path d="m7 12 5 5 5-5"/><path d="M5 21h14"/></svg>`;
  }

  function roastDotsCount(roastStr) {
    const map = { '淺焙': 1, '中淺焙': 2, '中焙': 3, '中深焙': 4, '深焙': 5 };
    return map[roastStr] || 0;
  }

  function roastStripeColor(roastStr) {
    const map = {
      '淺焙': '#B85D43',
      '中淺焙': '#C88A4B',
      '中焙': '#9E6B3E',
      '中深焙': '#6B4C35',
      '深焙': '#4A3425'
    };
    return map[roastStr] || 'var(--rule-strong)';
  }

  const UI_ICONS = {
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>`,
    camera: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
    share: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98"/><path d="m15.41 6.51-6.82 3.98"/></svg>`,
    copy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`,
    star: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    starFilled: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
    archive: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>`,
    unarchive: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M12 17v-6"/><path d="m9 14 3-3 3 3"/></svg>`,
    bookmark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>`,
    trophy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
    scale: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>`,
    sort: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 16 4 4 4-4"/><path d="M7 20V4"/><path d="m21 8-4-4-4 4"/><path d="M17 4v16"/></svg>`,
    compare: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M15 3h4a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-4"/><line x1="12" y1="2" x2="12" y2="22"/></svg>`,
    save: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
    sliders: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/></svg>`,
    droplet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`,
    thermometer: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/></svg>`,
    clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    bean: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="12" rx="7" ry="10" transform="rotate(30 12 12)"/><path d="M15.5 5.5c-2.5 3-1 6-3.5 9s-1 4.5-3.5 5"/></svg>`,
    dripper: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h14l-4.5 9h-5L5 4z"/><path d="M8 17h8"/><path d="M12 13v7"/></svg>`,
    cloud: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>`,
    refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>`,
    sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
    moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`,
    palette: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>`,
    play: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5.5v13l11-6.5L7 5.5z"/></svg>`
  };

  function setBtnIcon(btn, iconKey, label, fullTitle, iconOnly = false) {
    if (!btn || !UI_ICONS[iconKey]) return;
    const key = [iconKey, label, fullTitle, iconOnly ? '1' : '0', document.documentElement.lang].join('|');
    const hasContent = iconOnly ? Boolean(btn.querySelector('svg')) : Boolean(btn.querySelector('.cv-btn-content'));
    if (btn.dataset.cvIconKey === key && hasContent) return;
    btn.dataset.cvIconKey = key;
    btn.setAttribute('data-coffee-user-text', 'true');
    btn.title = fullTitle;
    btn.setAttribute('aria-label', fullTitle);
    btn.classList.toggle('cv-icon-only', iconOnly);
    btn.innerHTML = iconOnly
      ? UI_ICONS[iconKey]
      : `<span class="cv-btn-content">${UI_ICONS[iconKey]}<span>${esc(label)}</span></span>`;
  }

  function updateThemeButton() {
    const btn = document.getElementById('cvThemeToggle');
    if (!btn) return;
    const def = THEME_DEFS[currentTheme] || THEME_DEFS.sumi;
    const en = isEn();
    const label = en ? def.en : def.zh;
    const title = en ? `Appearance theme: ${def.en} (click to choose from ${THEME_LIST.length} colors)` : `色彩風格：${def.zh}（點選更換 ${THEME_LIST.length} 種主題配色）`;
    const key = [def.id, label, title, en ? 'en' : 'zh'].join('|');
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-pressed', 'false');
    btn.title = title;
    btn.setAttribute('aria-label', title);
    if (btn.dataset.cvThemeBtnKey !== key || !btn.querySelector('.cv-theme-dot')) {
      btn.dataset.cvThemeBtnKey = key;
      btn.innerHTML = `<span class="cv-btn-content"><span class="cv-theme-dot" style="background:${def.bg};--dot-accent:${def.accent}"></span><span>${esc(label)}</span></span>`;
    }
  }

  function renderThemeSwatchGrid(container) {
    if (!container) return;
    const en = isEn();
    container.replaceChildren();
    for (const t of THEME_LIST) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cv-theme-card';
      btn.setAttribute('aria-pressed', String(currentTheme === t.id));
      btn.setAttribute('data-coffee-user-text', 'true');
      const modeBadge = t.mode === 'light' ? (en ? 'Light' : '淺色') : (en ? 'Dark' : '深色');
      const checkMark = currentTheme === t.id ? ' ✓' : '';
      btn.innerHTML = `
        <span class="cv-theme-preview" style="background:${t.bg}" aria-hidden="true">
          <span class="cv-theme-preview-bar" style="background:${t.surface}"></span>
          ${t.logoKey ? `<span class="cv-theme-preview-logo" style="position:absolute;left:8px;top:50%;transform:translateY(-50%);width:20px;height:20px;display:inline-flex">${getBrandLogoSvg(t.logoKey)}</span>` : ''}
          <span class="cv-theme-preview-dots">
            <span style="background:${t.ink}"></span>
            ${t.secondary ? `<span style="background:${t.secondary}"></span>` : ''}
            <span style="background:${t.accent}"></span>
          </span>
        </span>
        <span class="cv-theme-meta">
          <span class="cv-theme-name-row">
            <strong>${esc(en ? t.en : t.zh)}${checkMark}</strong>
            <span class="cv-theme-badge">${esc(modeBadge)}</span>
          </span>
          <span class="cv-theme-desc">${esc(en ? t.descEn : t.descZh)}</span>
        </span>
      `;
      btn.onclick = () => {
        applyTheme(t.id, true);
      };
      container.append(btn);
    }
  }

  let themeDialog = null;
  function refreshThemePickers() {
    const modalGrid = document.getElementById('cvThemeModalGrid');
    if (modalGrid) renderThemeSwatchGrid(modalGrid);
    const settingsGrid = document.getElementById('cvSettingsThemeGrid');
    if (settingsGrid) renderThemeSwatchGrid(settingsGrid);
    const settingsTitle = document.getElementById('cvSettingsThemeTitle');
    if (settingsTitle) {
      settingsTitle.innerHTML = `<span class="cv-btn-content" style="justify-content:flex-start">${UI_ICONS.palette}<span>${esc(L(`介面色彩風格（${THEME_LIST.length} 款主題）`, `Appearance Theme (${THEME_LIST.length} Styles)`))}</span></span>`;
    }
    const settingsHint = document.getElementById('cvSettingsThemeHint');
    if (settingsHint) settingsHint.textContent = L('選擇適合目前光線與心情的配色，分享圖卡也會預設套用同款風格。', 'Pick a color palette for the interface; PNG share cards default to your selected theme.');
  }

  function openThemeDialog() {
    const en = isEn();
    if (!themeDialog) {
      themeDialog = document.createElement('dialog');
      themeDialog.id = 'cvThemeDialog';
      themeDialog.setAttribute('data-coffee-user-text', 'true');
      themeDialog.onclick = e => {
        if (e.target === themeDialog) themeDialog.close();
      };
      document.body.append(themeDialog);
    }
    themeDialog.replaceChildren();

    const head = document.createElement('div');
    head.className = 'cv-quick-head';
    head.innerHTML = `<h3><span class="cv-btn-content" style="justify-content:flex-start">${UI_ICONS.palette}<span>${en ? 'Choose Color Theme' : '選擇介面色彩風格'}</span></span></h3>`;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = en ? 'Close' : '關閉';
    closeBtn.onclick = () => themeDialog.close();
    head.append(closeBtn);

    const hint = document.createElement('p');
    hint.className = 'hint';
    hint.style.margin = '0 0 6px';
    hint.textContent = en
      ? 'Pick a light or dark color style. Changes apply immediately and sync with PNG share cards.'
      : '挑選喜愛的深淺配色，點擊色票即可即時套用；「產生分享卡」也會自動帶入同款色系。';

    const grid = document.createElement('div');
    grid.id = 'cvThemeModalGrid';
    grid.className = 'cv-theme-grid';
    renderThemeSwatchGrid(grid);

    const actions = document.createElement('div');
    actions.className = 'cv-quick-actions';
    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'cv-primary-cta';
    doneBtn.style.minHeight = '40px';
    doneBtn.textContent = en ? 'Done' : '完成';
    doneBtn.onclick = () => themeDialog.close();
    actions.append(doneBtn);

    themeDialog.append(head, hint, grid, actions);
    themeDialog.showModal();
  }

  function ensureSettingsThemeBox() {
    const settingsSec = document.getElementById('settings');
    if (!settingsSec) return;
    let box = document.getElementById('cvSettingsThemeBox');
    if (!box) {
      box = document.createElement('article');
      box.id = 'cvSettingsThemeBox';
      box.className = 'box';
      box.setAttribute('data-coffee-user-text', 'true');
      const title = document.createElement('h3');
      title.id = 'cvSettingsThemeTitle';
      const hint = document.createElement('p');
      hint.id = 'cvSettingsThemeHint';
      hint.className = 'hint';
      hint.style.margin = '4px 0 8px';
      const grid = document.createElement('div');
      grid.id = 'cvSettingsThemeGrid';
      grid.className = 'cv-theme-grid';
      box.append(title, hint, grid);
      const cloudBox = document.getElementById('cloudSyncBox');
      if (cloudBox) cloudBox.after(box);
      else settingsSec.prepend(box);
    }
    refreshThemePickers();
  }

  function buildChronometerTicksSvg() {
    let ticks = '';
    for (let i = 0; i < 60; i++) {
      const angle = (i * 6 - 90) * Math.PI / 180;
      const isMajor = i % 5 === 0;
      const r1 = isMajor ? 92 : 95;
      const r2 = 101;
      const x1 = (107 + r1 * Math.cos(angle)).toFixed(2);
      const y1 = (107 + r1 * Math.sin(angle)).toFixed(2);
      const x2 = (107 + r2 * Math.cos(angle)).toFixed(2);
      const y2 = (107 + r2 * Math.sin(angle)).toFixed(2);
      ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--ink)" stroke-opacity="${isMajor ? 0.42 : 0.16}" stroke-width="${isMajor ? 1.4 : 1}"/>`;
    }
    return ticks;
  }

  const CHRONO_TICKS_HTML = buildChronometerTicksSvg();

  function buildBlueprintCurveSvg(r, summary, W = 560, H = 128) {
    const stepsList = Array.isArray(r.steps) ? r.steps : [];
    const points = [[0, 0]];
    let t = 0;
    let w = 0;
    const stepMarkers = [];
    for (const s of stepsList) {
      const isMan = typeof manual === 'function' ? manual(s) : ['後加水（bypass）', '後加冰塊'].includes(s.type);
      const isPourStep = typeof pour === 'function' ? pour(s) : ['悶蒸注水', '注水', '繞圈注水', '中心注水'].includes(s.type);
      if (isMan) continue;
      const sec = Math.max(0, Number(s.sec) || 0);
      const addW = isPourStep ? Math.max(0, Number(s.water) || 0) : 0;
      t += sec;
      w += addW;
      points.push([t, w]);
      if (isPourStep) stepMarkers.push([t, w, addW, sec]);
    }
    const maxT = Math.max(t, 60);
    const maxW = Math.max(w, 100);
    const padL = 40, padR = 22, padT = 22, padB = 22;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const toX = sec => padL + (sec / maxT) * plotW;
    const toY = water => padT + plotH - (water / maxW) * plotH;
    const polyPoints = points.map(([px, py]) => `${toX(px).toFixed(1)},${toY(py).toFixed(1)}`).join(' ');

    let lastLabelX = -999;
    const dots = stepMarkers.map(([px, py], idx) => {
      const x = toX(px);
      const y = toY(py);
      const isLast = idx === stepMarkers.length - 1;
      const showLabel = isLast || (x - lastLabelX >= 42);
      if (showLabel) lastLabelX = x;
      const labelHtml = showLabel
        ? `<text x="${x.toFixed(1)}" y="${(y - 7).toFixed(1)}" fill="var(--ink-2)" font-size="9.5" text-anchor="middle" font-family="JetBrains Mono, monospace">${Math.round(py * 10) / 10}g</text>`
        : '';
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isLast ? 3.5 : 3}" fill="${isLast ? 'var(--accent)' : 'var(--bg)'}" stroke="var(--accent)" stroke-width="1.8"/>${labelHtml}`;
    }).join('');

    const fmtFn = typeof fmt === 'function' ? fmt : msVal => `${Math.floor(msVal / 60000)}:${String(Math.floor((msVal % 60000) / 1000)).padStart(2, '0')}`;

    return `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">
        <line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" stroke="var(--rule)" stroke-dasharray="3 4"/>
        <line x1="${padL}" y1="${(padT + plotH / 2).toFixed(1)}" x2="${W - padR}" y2="${(padT + plotH / 2).toFixed(1)}" stroke="var(--rule)" stroke-dasharray="3 4"/>
        <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="var(--rule-strong)"/>
        <text x="${padL - 6}" y="${padT + 4}" fill="var(--ink-3)" font-size="9.5" text-anchor="end" font-family="JetBrains Mono, monospace">${Math.round(maxW)}g</text>
        <text x="${padL - 6}" y="${(padT + plotH / 2 + 3).toFixed(1)}" fill="var(--ink-3)" font-size="9.5" text-anchor="end" font-family="JetBrains Mono, monospace">${Math.round(maxW / 2)}g</text>
        <text x="${padL - 6}" y="${padT + plotH + 3}" fill="var(--ink-3)" font-size="9.5" text-anchor="end" font-family="JetBrains Mono, monospace">0g</text>
        <polyline points="${polyPoints}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="miter" stroke-linecap="square"/>
        ${dots}
        <text x="${padL}" y="${H - 4}" fill="var(--ink-3)" font-size="9.5" text-anchor="start" font-family="JetBrains Mono, monospace">0:00</text>
        <text x="${(padL + plotW / 2).toFixed(1)}" y="${H - 4}" fill="var(--ink-3)" font-size="9.5" text-anchor="middle" font-family="JetBrains Mono, monospace">${fmtFn(maxT * 500)}</text>
        <text x="${W - padR}" y="${H - 4}" fill="var(--ink-3)" font-size="9.5" text-anchor="end" font-family="JetBrains Mono, monospace">${fmtFn(maxT * 1000)}</text>
      </svg>
    `;
  }

  // =========================================================================
  // 3. 頂部品牌列 + 主題切換鈕
  // =========================================================================
  function getBrandLogoSvg(themeId) {
    if (themeId === 'current') {
      // 洋流啟航：高對比陽光橘底＋黑白雙箭頭無限循環＋海洋水滴
      return `<svg viewBox="0 0 24 24" fill="none"><rect x="1" y="1" width="22" height="22" rx="5" fill="#FF6214" stroke="#111418" stroke-width="1.4"/><path d="M4.8 10.5C6.2 7.2 9.4 6.6 12 9.1C14.6 11.6 17.8 11 19.2 7.7" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/><path d="M16.4 7.3L19.6 7.1L19.4 10.3" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M19.2 13.5C17.8 16.8 14.6 17.4 12 14.9C9.4 12.4 6.2 13 4.8 16.3" stroke="#111418" stroke-width="2.2" stroke-linecap="round"/><path d="M7.6 16.7L4.4 16.9L4.6 13.7" stroke="#111418" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }
    if (themeId === 'encore') {
      // 台北安可：深藍舞台＋亮黃＆亮藍交錯直立應援棒／聚光燈幾何造型
      return `<svg viewBox="0 0 24 24" fill="none"><rect x="1" y="1" width="22" height="22" rx="5" fill="#0B1E4A" stroke="#38BDF8" stroke-width="1.2"/><rect x="9.6" y="2.8" width="3.4" height="18.4" rx="1.7" transform="rotate(-18 11.3 12)" fill="#FFD400"/><rect x="11" y="2.8" width="3.4" height="18.4" rx="1.7" transform="rotate(18 12.7 12)" fill="#38BDF8"/><rect x="9.6" y="2.8" width="3.4" height="18.4" rx="1.7" transform="rotate(-18 11.3 12)" fill="#FFD400" fill-opacity="0.72"/></svg>`;
    }
    return `<svg viewBox="0 0 24 24" fill="none"><path d="M3.2 8.2V3.2H8.2" stroke="var(--ink)" stroke-width="1.5" stroke-linecap="square"/><path d="M20.8 15.8V20.8H15.8" stroke="var(--ink)" stroke-width="1.5" stroke-linecap="square"/><path d="M6.8 6.5H17.2L13.5 13.5H10.5L6.8 6.5Z" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/><path d="M9.4 6.7L11.2 13.3M14.6 6.7L12.8 13.3" stroke="var(--ink)" stroke-opacity="0.38" stroke-width="1"/><path d="M9.2 15H14.8" stroke="var(--ink)" stroke-width="1.4" stroke-linecap="round"/><path d="M12 16.5C12 16.5 14 18.4 14 19.6A2 2 0 1 1 10 19.6C10 18.4 12 16.5 12 16.5Z" fill="var(--accent)"/></svg>`;
  }

  function updateBrandLogo() {
    const logo = document.querySelector('#cvHeaderBar .cv-brand-logo');
    if (!logo) return;
    if (logo.dataset.logoTheme === currentTheme) return;
    logo.dataset.logoTheme = currentTheme;
    logo.innerHTML = getBrandLogoSvg(currentTheme);
  }

  function ensureHeaderLayout() {
    const h1 = document.querySelector('h1');
    const small = document.querySelector('body > small') || document.querySelector('.cv-brand-meta > small');
    const langSwitch = document.getElementById('coffeeLanguageSwitch');
    const layoutBadge = document.getElementById('coffeeLayoutStatus');
    if (!h1) return;

    let header = document.getElementById('cvHeaderBar');
    let titleWrap, metaWrap, actions;

    if (!header) {
      header = document.createElement('header');
      header.id = 'cvHeaderBar';
      header.className = 'cv-header-bar';

      const brandGroup = document.createElement('div');
      brandGroup.className = 'cv-brand-group';

      const logo = document.createElement('div');
      logo.className = 'cv-brand-logo';
      logo.setAttribute('aria-hidden', 'true');
      logo.dataset.logoTheme = currentTheme;
      logo.innerHTML = getBrandLogoSvg(currentTheme);

      titleWrap = document.createElement('div');
      titleWrap.className = 'cv-brand-title';
      metaWrap = document.createElement('div');
      metaWrap.className = 'cv-brand-meta';
      titleWrap.append(metaWrap);
      brandGroup.append(logo, titleWrap);

      actions = document.createElement('div');
      actions.className = 'cv-header-actions';

      const syncPill = document.createElement('button');
      syncPill.type = 'button';
      syncPill.id = 'cvHeaderSyncPill';
      syncPill.className = 'cv-sync-pill';
      syncPill.setAttribute('data-coffee-user-text', 'true');
      syncPill.innerHTML = `<span class="cv-sync-dot" id="cvSyncDot"></span><span id="cvSyncLabel"></span>`;
      syncPill.onclick = () => {
        const settingsBtn = document.querySelector('nav button[data-tab="settings"]');
        if (settingsBtn) settingsBtn.click();
        const box = document.getElementById('cloudSyncBox');
        if (box) setTimeout(() => box.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
      };

      const themeBtn = document.createElement('button');
      themeBtn.type = 'button';
      themeBtn.id = 'cvThemeToggle';
      themeBtn.className = 'cv-theme-toggle';
      themeBtn.setAttribute('data-coffee-user-text', 'true');
      themeBtn.onclick = () => {
        openThemeDialog();
      };

      actions.append(syncPill, themeBtn);
      header.append(brandGroup, actions);

      const navEl = document.querySelector('nav');
      if (navEl) navEl.before(header);
      else document.body.prepend(header);
    } else {
      titleWrap = header.querySelector('.cv-brand-title');
      metaWrap = header.querySelector('.cv-brand-meta');
      actions = header.querySelector('.cv-header-actions');
    }

    if (titleWrap && h1.parentElement !== titleWrap) {
      titleWrap.prepend(h1);
    }
    if (metaWrap) {
      if (small && small.parentElement !== metaWrap) metaWrap.append(small);
      if (layoutBadge && layoutBadge.parentElement !== metaWrap) metaWrap.append(layoutBadge);
    }
    if (actions && langSwitch && langSwitch.parentElement !== actions) {
      actions.append(langSwitch);
    }

    const rogueHeader = document.getElementById('coffeeAppHeader');
    if (rogueHeader && rogueHeader !== header) {
      while (rogueHeader.firstChild) header.append(rogueHeader.firstChild);
      rogueHeader.remove();
    }
    updateThemeButton();
    updateSyncPill();
  }

  function updateSyncPill() {
    const desc = document.getElementById('syncStatusDesc');
    const dot = document.getElementById('cvSyncDot');
    const label = document.getElementById('cvSyncLabel');
    if (!dot || !label) return;

    const state = desc ? desc.getAttribute('data-sync-state') : '';
    const txt = desc ? (desc.textContent || '') : '';

    let nextDotClass = 'cv-sync-dot';
    let iconKey = 'cloud';
    let nextText = '';
    if (state === 'synced' || txt.includes('已同步') || txt.includes('已連結') || txt.includes('Synced')) {
      nextDotClass = 'cv-sync-dot online';
      nextText = L('已同步', 'Synced');
    } else if (state === 'syncing' || txt.includes('正在同步') || txt.includes('Syncing')) {
      nextDotClass = 'cv-sync-dot online';
      iconKey = 'refresh';
      nextText = L('同步中', 'Syncing');
    } else if (state === 'offline' || state === 'error') {
      nextDotClass = 'cv-sync-dot warn';
      nextText = L('離線', 'Offline');
    } else {
      nextDotClass = 'cv-sync-dot warn';
      nextText = L('未同步（本機）', 'Local only');
    }
    const syncPillBtn = document.getElementById('cvSyncPill');
    if (syncPillBtn) {
      syncPillBtn.title = nextDotClass.includes('online')
        ? L('雲端同步正常', 'Cloud sync active')
        : L('目前僅存本機，清除瀏覽器快取會遺失資料；點此登入 Google 同步', 'Saved locally only — clearing browser cache will erase data. Tap to sign in.');
    }
    const footerStatus = document.getElementById('storageStatus');
    if (footerStatus && !nextDotClass.includes('online')) {
      const fTxt = L('本機模式・尚未同步（清快取會遺失，建議登入或定期備份）', 'Local mode · Not synced (clearing cache erases data; sign in or export JSON)');
      if (footerStatus.textContent !== fTxt) footerStatus.textContent = fTxt;
    }
    const syncKey = `${nextDotClass}|${iconKey}|${nextText}`;
    if (dot.className !== nextDotClass) dot.className = nextDotClass;
    if (label.dataset.cvSyncKey !== syncKey) {
      label.dataset.cvSyncKey = syncKey;
      label.innerHTML = `<span class="cv-btn-content">${UI_ICONS[iconKey]}<span>${esc(nextText)}</span></span>`;
    }
  }

  // =========================================================================
  // 4. 樣張同款「雙欄沖煮工作室」(#cvStudioView) + 編輯切換
  // =========================================================================
  let lastStudioKey = '';

  function setStudioEditorExpanded(expanded, pushState = true) {
    const brewSection = document.getElementById('brew');
    if (!brewSection) return;
    brewSection.classList.toggle('cv-editor-collapsed', !expanded);
    if (expanded) {
      ensureBackToStudioBar();
      if (pushState && location.hash !== '#brew-edit' && typeof window.history?.pushState === 'function') {
        try { window.history.pushState({ cvEditor: true }, '', '#brew-edit'); } catch (e) {}
      }
    }
    if (window.CoffeeRecipeVersions && typeof window.CoffeeRecipeVersions.renderEditDraftBanner === 'function') {
      window.CoffeeRecipeVersions.renderEditDraftBanner();
    }
  }
  window.CoffeeOpenRecipeEditor = (pushState = true) => setStudioEditorExpanded(true, pushState);

  function ensureBackToStudioBar() {
    const brewGrid = document.querySelector('#brew > .grid');
    if (!brewGrid) return;
    let bar = document.getElementById('cvBackToStudioBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'cvBackToStudioBar';
      bar.className = 'cv-editor-top-bar';
      bar.setAttribute('data-coffee-user-text', 'true');
      const left = document.createElement('span');
      left.id = 'cvEditorBarHint';
      left.style.fontSize = '13px';
      left.style.color = 'var(--ink-2)';
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.id = 'cvBackToStudioBtn';
      backBtn.className = 'cv-hair-btn accent';
      backBtn.onclick = () => {
        setStudioEditorExpanded(false, false);
        renderStudioView(true);
        if (location.hash === '#brew-edit' && typeof window.history?.back === 'function') {
          try { window.history.back(); } catch (e) {}
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
      bar.append(left, backBtn);
      brewGrid.prepend(bar);
      bar.style.gridColumn = '1 / -1';
    }
    const hintEl = document.getElementById('cvEditorBarHint');
    const btnEl = document.getElementById('cvBackToStudioBtn');
    if (hintEl) hintEl.textContent = L('正在編輯完整配方明細（修改後可於下方儲存）', 'Editing full recipe parameters (save below when ready)');
    if (btnEl) btnEl.textContent = L('← 返回沖煮工作室', '← Back to Brew Studio');
  }

  function findWorkspaceBeanSelect() {
    const fields = document.getElementById('fields');
    if (!fields) return null;
    const allSelects = Array.from(fields.querySelectorAll('select'));
    return allSelects[allSelects.length - 1] || null;
  }

  function findWorkspaceBeanButtons() {
    const fields = document.getElementById('fields');
    let addBtn = null;
    let scanBtn = null;
    if (fields) {
      for (const b of fields.querySelectorAll('button')) {
        const txt = b.textContent || b.dataset.cvOrigText || '';
        if (/新增咖啡豆|Add coffee/i.test(txt)) addBtn = b;
        if (/拍豆袋|Scan coffee/i.test(txt)) scanBtn = b;
      }
    }
    return { addBtn, scanBtn };
  }

  function findWorkspaceScanButton() {
    return findWorkspaceBeanButtons().scanBtn;
  }

  let quickDialog = null;
  function getQuickDialog() {
    if (!quickDialog) {
      quickDialog = document.createElement('dialog');
      quickDialog.id = 'cvQuickDialog';
      quickDialog.setAttribute('data-coffee-user-text', 'true');
      document.body.append(quickDialog);
    }
    return quickDialog;
  }

  function openStudioScaleModal(currentDose) {
    const dlg = getQuickDialog();
    const en = isEn();
    dlg.replaceChildren();

    const head = document.createElement('div');
    head.className = 'cv-quick-head';
    head.innerHTML = `<h3>${en ? 'Scale Coffee Dose' : '調整粉量與水量'}</h3>`;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = en ? 'Close' : '關閉';
    closeBtn.onclick = () => dlg.close();
    head.append(closeBtn);

    const hint = document.createElement('p');
    hint.className = 'hint';
    hint.style.margin = '0 0 10px';
    hint.textContent = en
      ? `Current dose: ${currentDose}g. Pick a preset or enter a custom weight to scale water proportionally.`
      : `目前粉量 ${currentDose}g。選擇常用克數或輸入自訂粉量，系統會等比例換算所有段數水量（不改水溫、時間與刻度）。`;

    const presets = document.createElement('div');
    presets.className = 'cv-scale-presets';
    const applyDose = val => {
      const scaleDose = document.getElementById('scaleDose');
      const scaleBtn = document.getElementById('scale');
      if (scaleDose && scaleBtn) {
        scaleDose.value = String(val);
        scaleBtn.click();
        renderStudioView(true);
      }
      dlg.close();
    };
    for (const d of [12, 14, 15, 16, 18, 20, 22, 25, 30]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `${d}g`;
      if (Math.abs(Number(currentDose) - d) < 0.05) b.className = 'champ-pill';
      b.onclick = () => applyDose(d);
      presets.append(b);
    }

    const form = document.createElement('form');
    form.style.display = 'grid';
    form.style.gap = '10px';
    const lbl = document.createElement('label');
    lbl.textContent = en ? 'Custom coffee dose (g)' : '自訂目標粉量 (g)';
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0.1';
    input.max = '200';
    input.step = '0.1';
    input.required = true;
    input.value = String(currentDose || 15);
    lbl.append(input);
    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'cv-primary-cta';
    submitBtn.style.minHeight = '40px';
    submitBtn.style.margin = '0';
    submitBtn.textContent = en ? 'Apply scale' : '套用等比例縮放';
    form.append(lbl, submitBtn);
    form.onsubmit = e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const v = Number(input.value);
      if (Number.isFinite(v) && v > 0) applyDose(v);
    };

    const yieldTitle = document.createElement('p');
    yieldTitle.className = 'hint';
    yieldTitle.style.margin = '12px 0 6px';
    yieldTitle.textContent = en
      ? 'Reverse-scale by target cup yield (ml, accounts for ~2× dose absorption):'
      : '或依「目標成品量」反推粉量、熱水與冰塊（已扣粉吸水約 粉×2）：';
    const yieldPresets = document.createElement('div');
    yieldPresets.className = 'cv-scale-presets';
    for (const yv of [200, 250, 300, 350, 500]) {
      const yb = document.createElement('button');
      yb.type = 'button';
      yb.textContent = `${yv}ml`;
      yb.onclick = () => {
        if (typeof window.CoffeeScaleRecipeByYield !== 'function' || typeof read !== 'function' || typeof fill !== 'function') return;
        const scaled = window.CoffeeScaleRecipeByYield(read(), yv);
        if (!scaled) {
          if (typeof msg === 'function') msg(en ? 'Scaled amounts out of range' : '反推結果超出範圍');
          return;
        }
        if (typeof noUndo === 'function') noUndo();
        fill(scaled);
        renderStudioView(true);
        if (typeof msg === 'function') msg(en ? `Reverse-scaled for ${yv}ml: ${scaled.dose}g dose` : `已依目標成品 ${yv} ml 反推：粉 ${scaled.dose} g`);
        dlg.close();
      };
      yieldPresets.append(yb);
    }

    dlg.append(head, hint, presets, yieldTitle, yieldPresets, form);
    dlg.showModal();
  }

  function openStudioBeanModal() {
    const dlg = getQuickDialog();
    const en = isEn();
    const beanSel = findWorkspaceBeanSelect();
    const { addBtn, scanBtn } = findWorkspaceBeanButtons();
    const catalog = (typeof db !== 'undefined' && db.beanCatalog && Array.isArray(db.beanCatalog.items))
      ? db.beanCatalog.items
      : [];
    dlg.replaceChildren();

    const head = document.createElement('div');
    head.className = 'cv-quick-head';
    head.innerHTML = `<h3>${en ? 'Select Coffee Bean' : '快速切換咖啡豆'}</h3>`;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = en ? 'Close' : '關閉';
    closeBtn.onclick = () => dlg.close();
    head.append(closeBtn);

    const list = document.createElement('div');
    list.className = 'cv-quick-list';
    if (beanSel) {
      const currentVal = beanSel.value;
      for (const opt of Array.from(beanSel.options)) {
        const b = catalog.find(x => x.id === opt.value);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cv-quick-item' + (opt.value === currentVal ? ' active' : '');
        const sub = b
          ? [b.roaster, b.roast && b.roast !== '未填' ? b.roast : '', b.process, b.beanFlavor].filter(Boolean).join(' · ')
          : '';
        let agedBadge = '';
        let isAged = false;
        if (b && b.roastDate) {
          const rt = Date.parse(b.roastDate + 'T00:00:00');
          if (Number.isFinite(rt)) {
            const d = Math.floor((Date.now() - rt) / 86400000);
            if (d > 45) {
              isAged = true;
              agedBadge = `<span style="display:block;margin-top:6px;padding:6px 10px;border-radius:6px;background:var(--danger-soft);border:1.5px solid var(--danger-border);color:var(--danger);font-weight:800;font-size:14px;line-height:1.4;">${L(`⚠ 老豆提醒：已烘 ${d} 天（風味可能明顯老化）`, `⚠ AGED BEAN: ${d}d off roast (flavor may be stale)`)}</span>`;
            }
          }
        }
        if (isAged) btn.style.borderColor = 'var(--danger-border)';
        btn.innerHTML = `<strong${isAged ? ' style="font-size:15px;font-weight:800;"' : ''}>${esc(opt.textContent)}</strong>${agedBadge}${sub ? `<span>${esc(sub)}</span>` : ''}`;
        btn.onclick = () => {
          beanSel.value = opt.value;
          beanSel.dispatchEvent(new Event('change'));
          renderStudioView(true);
          dlg.close();
        };
        list.append(btn);
      }
    }

    const actions = document.createElement('div');
    actions.className = 'cv-quick-actions';
    if (addBtn) {
      const bAdd = document.createElement('button');
      bAdd.type = 'button';
      bAdd.className = 'bean-scan-btn';
      bAdd.textContent = en ? '＋ Add Coffee Bean' : '＋ 新增咖啡豆';
      bAdd.onclick = () => { dlg.close(); addBtn.click(); };
      actions.append(bAdd);
    }
    if (scanBtn) {
      const bScan = document.createElement('button');
      bScan.type = 'button';
      bScan.className = 'bean-scan-btn';
      bScan.textContent = en ? 'Scan Coffee Bag' : '拍豆袋辨識';
      bScan.onclick = () => { dlg.close(); scanBtn.click(); };
      actions.append(bScan);
    }

    dlg.append(head, list);
    if (actions.children.length) dlg.append(actions);
    dlg.showModal();
  }

  function openStudioTempModal(currentTemp) {
    const dlg = getQuickDialog();
    const en = isEn();
    dlg.replaceChildren();

    const head = document.createElement('div');
    head.className = 'cv-quick-head';
    head.innerHTML = `<h3>${en ? 'Adjust Water Temperature' : '調整水溫'}</h3>`;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = en ? 'Close' : '關閉';
    closeBtn.onclick = () => dlg.close();
    head.append(closeBtn);

    const applyTemp = val => {
      const tempInput = document.getElementById('temp');
      if (tempInput) {
        tempInput.value = String(val);
        tempInput.dispatchEvent(new Event('input', { bubbles: true }));
        renderStudioView(true);
      }
      dlg.close();
    };

    const presets = document.createElement('div');
    presets.className = 'cv-scale-presets';
    for (const t of [80, 84, 86, 88, 90, 91, 92, 93, 95, 96]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `${t}°C`;
      if (Math.abs(Number(currentTemp) - t) < 0.25) b.className = 'champ-pill';
      b.onclick = () => applyTemp(t);
      presets.append(b);
    }

    const form = document.createElement('form');
    form.style.display = 'grid';
    form.style.gap = '10px';
    const lbl = document.createElement('label');
    lbl.textContent = en ? 'Custom temperature (°C)' : '自訂水溫 (°C)';
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0';
    input.max = '100';
    input.step = '0.5';
    input.required = true;
    input.value = String(currentTemp ?? 92);
    lbl.append(input);
    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'cv-primary-cta';
    submitBtn.style.minHeight = '40px';
    submitBtn.style.margin = '0';
    submitBtn.textContent = en ? 'Apply temperature' : '套用水溫';
    form.append(lbl, submitBtn);
    form.onsubmit = e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const v = Number(input.value);
      if (Number.isFinite(v) && v >= 0 && v <= 100) applyTemp(v);
    };

    dlg.append(head, presets, form);
    dlg.showModal();
  }

  function openStudioVersionsModal(recipe) {
    const dlg = getQuickDialog();
    const en = isEn();
    const api = window.CoffeeRecipeVersions;
    const versions = (api && typeof api.getVersions === 'function' && recipe) ? api.getVersions(recipe.id) : [];
    dlg.replaceChildren();

    const head = document.createElement('div');
    head.className = 'cv-quick-head';
    head.innerHTML = `<h3>${en ? 'Recipe Version History' : '配方版本歷史'} (${versions.length})</h3>`;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = en ? 'Close' : '關閉';
    closeBtn.onclick = () => dlg.close();
    head.append(closeBtn);

    const list = document.createElement('div');
    list.className = 'cv-quick-list';
    if (!versions.length) {
      const p = document.createElement('p');
      p.className = 'hint';
      p.textContent = en ? 'No saved version snapshots yet. Edit and save this recipe to record versions.' : '目前尚無版本紀錄。每次編輯並儲存配方時會自動保留一版快照，方便日後比對與還原。';
      list.append(p);
    } else {
      versions.forEach((v, idx) => {
        const row = document.createElement('div');
        row.className = 'cv-quick-item';
        row.style.cssText = 'cursor:default;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;';
        const left = document.createElement('div');
        left.style.cssText = 'display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 200px;';
        const dtStr = v.savedAt ? new Date(v.savedAt).toLocaleString(en ? 'en-US' : 'zh-TW') : '';
        const tag = v.reason === 'restore' ? (en ? ' · Restored' : ' · 還原') : idx === 0 ? (en ? ' · Latest' : ' · 最新') : '';
        left.innerHTML = `
          <strong>${esc(`v${versions.length - idx}${tag}`)} <span style="font-weight:400;font-size:11.5px;color:var(--ink-2)">${esc(dtStr)}</span></strong>
          <span>${esc(`${v.dose}g / ${v.water}g · ${v.temp}°C${v.grind ? ' · ' + v.grind : ''} · ${v.stepsCount} ${en ? 'steps' : '步'}`)}</span>
        `;
        row.append(left);
        if (idx > 0) {
          const restBtn = document.createElement('button');
          restBtn.type = 'button';
          restBtn.className = 'cv-hair-btn accent';
          restBtn.textContent = en ? 'Restore' : '還原此版';
          restBtn.onclick = () => {
            const doRestore = () => {
              if (api.restoreVersion(recipe.id, v.id)) {
                dlg.close();
                renderStudioView(true);
                if (typeof msg === 'function') msg(en ? 'Restored selected recipe version' : '已還原所選配方版本（已記錄新版本）');
              }
            };
            if (typeof ask === 'function') {
              ask(en ? `Restore v${versions.length - idx} (${v.dose}g / ${v.water}g, ${v.temp}°C)? Current settings will remain in history.` : `確定還原為 v${versions.length - idx}（${v.dose}g / ${v.water}g、${v.temp}°C）？目前版本仍會保留在歷史中。`, doRestore);
            } else doRestore();
          };
          row.append(restBtn);
        }
        list.append(row);
      });
    }
    dlg.append(head, list);
    dlg.showModal();
  }

  function openStudioGearModal() {
    const dlg = getQuickDialog();
    const en = isEn();
    dlg.replaceChildren();

    const head = document.createElement('div');
    head.className = 'cv-quick-head';
    head.innerHTML = `<h3>${en ? 'Select Dripper & Grinder' : '切換濾杯與磨豆機'}</h3>`;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = en ? 'Close' : '關閉';
    closeBtn.onclick = () => dlg.close();
    head.append(closeBtn);

    const body = document.createElement('div');
    body.style.display = 'grid';
    body.style.gap = '12px';

    for (const [id, labelZh, labelEn] of [
      ['equipment-dripper', '濾杯／沖煮器具', 'Dripper / brewer'],
      ['equipment-grinder', '我的磨豆機（自動換算刻度）', 'Grinder (auto-calibrates dial)']
    ]) {
      const realSel = document.getElementById(id);
      if (!realSel) continue;
      const lbl = document.createElement('label');
      lbl.textContent = en ? labelEn : labelZh;
      const sel = document.createElement('select');
      for (const opt of Array.from(realSel.options)) {
        const o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.textContent;
        if (opt.selected) o.selected = true;
        sel.append(o);
      }
      sel.onchange = () => {
        realSel.value = sel.value;
        realSel.dispatchEvent(new Event('change'));
        if (id === 'equipment-grinder') studioGrinderOverrideId = null;
        renderStudioView(true);
      };
      lbl.append(sel);
      body.append(lbl);
    }

    const actions = document.createElement('div');
    actions.className = 'cv-quick-actions';
    const manageBtn = document.createElement('button');
    manageBtn.type = 'button';
    manageBtn.className = 'bean-scan-btn';
    manageBtn.textContent = en ? 'Manage / Quick-add common gear' : '管理／新增常見器材';
    manageBtn.onclick = () => {
      dlg.close();
      if (window.CoffeeEquipment && typeof window.CoffeeEquipment.openPresets === 'function') {
        window.CoffeeEquipment.openPresets('dripper');
      } else {
        const mgrBtn = document.querySelector('#coffeeEquipmentManager button');
        if (mgrBtn) mgrBtn.click();
      }
    };
    actions.append(manageBtn);

    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'cv-primary-cta';
    doneBtn.style.minHeight = '40px';
    doneBtn.textContent = en ? 'Done' : '完成';
    doneBtn.onclick = () => dlg.close();
    actions.append(doneBtn);

    dlg.append(head, body, actions);
    dlg.showModal();
  }

  let studioGrinderOverrideId = null;
  let studioGrinderOverrideRecipeId = null;

  function renderStudioView(force = false) {
    const brewSection = document.getElementById('brew');
    if (!brewSection || typeof read !== 'function' || typeof m !== 'function') return;

    if (!brewSection.dataset.cvStudioInit) {
      brewSection.dataset.cvStudioInit = '1';
      brewSection.classList.add('cv-editor-collapsed');
    }

    let studio = document.getElementById('cvStudioView');
    if (!studio) {
      studio = document.createElement('section');
      studio.id = 'cvStudioView';
      studio.className = 'cv-studio-grid';
      studio.setAttribute('data-coffee-user-text', 'true');
      brewSection.prepend(studio);
    }

    let r;
    try { r = read(); } catch (e) { return; }
    if (!r || !Array.isArray(r.steps)) return;

    const summary = m(r);
    const soundEl = document.getElementById('sound');
    const soundOn = soundEl ? !!soundEl.checked : true;
    const syncLabelEl = document.getElementById('cvSyncLabel');
    const syncTxt = syncLabelEl ? syncLabelEl.textContent.trim() : L('本機模式', 'LOCAL');
    const recipeIds = (typeof db !== 'undefined' && Array.isArray(db.recipes))
      ? db.recipes.map(x => `${x.id}:${x.favorite ? 1 : 0}:${x.name}`)
      : [];
    const beanItems = (typeof db !== 'undefined' && db.beanCatalog && Array.isArray(db.beanCatalog.items))
      ? db.beanCatalog.items.filter(b => b.active)
      : [];
    const beanKey = beanItems.map(b => `${b.id}:${b.bean}`).join(',');

    const grinderApi = typeof window !== 'undefined' ? window.CoffeeGrinderGuide : null;
    const activeGrinderPref = grinderApi ? grinderApi.getPreferredGrinderId() : '';
    const isBrewActive = typeof run !== 'undefined' && Boolean(run);

    const key = JSON.stringify([
      r.id, r.name, r.method, r.dripper, r.shape, r.filter, r.grinder, r.grind,
      r.dose, r.temp, r.cold, r.ice, r.bean, r.roaster, r.roast, r.process, r.beanFlavor,
      r.steps, recipeIds, beanKey, soundOn, syncTxt, activeGrinderPref, isBrewActive, document.documentElement.lang
    ]);
    if (!force && key === lastStudioKey) return;
    lastStudioKey = key;

    const en = isEn();
    const fmtFn = typeof fmt === 'function' ? fmt : msVal => `${Math.floor(msVal / 60000)}:${String(Math.floor((msVal % 60000) / 1000)).padStart(2, '0')}`;
    const totalTimeStr = fmtFn(summary.total * 1000);
    const ratioStr = r.dose > 0 ? `1 : ${(summary.water / r.dose).toFixed(1)}` : '—';
    const isPourFn = s => (typeof pour === 'function' ? pour(s) : ['悶蒸注水', '注水', '繞圈注水', '中心注水'].includes(s.type));
    const isManFn = s => (typeof manual === 'function' ? manual(s) : ['後加水（bypass）', '後加冰塊'].includes(s.type));

    const firstStep = r.steps[0] || { type: '悶蒸注水', sec: 30, water: 40, note: '' };
    const firstTimeStr = isManFn(firstStep) ? L('手動', 'Manual') : fmtFn((Number(firstStep.sec) || 30) * 1000);
    const firstArcRatio = 0.65;
    const outerCirc = 508.94;
    const innerCirc = 439.82;
    const outerOffset = (outerCirc * (1 - firstArcRatio)).toFixed(1);
    const innerOffset = (innerCirc * 0.84).toFixed(1);

    // 計算步驟累計水量與時間軸摘要
    let cumW = 0;
    let cumSec = 0;
    const stepsCardsHtml = r.steps.map((s, idx) => {
      const man = isManFn(s);
      const isP = isPourFn(s);
      const addW = Number(s.water) || 0;
      if (isP) cumW += addW;
      const startSec = cumSec;
      if (!man) cumSec += Number(s.sec) || 0;
      const numStr = String(idx + 1).padStart(2, '0');
      const deltaStr = isP
        ? `+${Math.round(addW * 10) / 10}g → ${Math.round(cumW * 10) / 10}g`
        : man
          ? `+${Math.round(addW * 10) / 10}g (${L('手動', 'Manual')})`
          : `${s.sec}s (${fmtFn(startSec * 1000)})`;
      const subText = s.note
        ? esc(s.note)
        : isP
          ? L(`於 ${fmtFn(startSec * 1000)} 注水 ${addW}g（${s.sec} 秒）`, `Pour ${addW}g at ${fmtFn(startSec * 1000)} (${s.sec}s)`)
          : man
            ? L('完成前序步驟後手動確認加入', 'Confirm manually after pouring')
            : L(`靜置／操作 ${s.sec} 秒`, `Hold / act for ${s.sec}s`);
      const displayType = (() => {
        if (s.type === '開關閥門') {
          const n = String(s.note || '');
          if (/關閥|關閉|close/i.test(n)) return L('關閉閥門', 'Close valve');
          if (/開閥|開啟|打開|放流|open|release/i.test(n)) return L('開啟閥門', 'Open valve');
        }
        return s.type;
      })();
      return `
        <div class="cv-step-cell ${idx === 0 ? 'active' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;">
            <span style="font-size:12.5px;font-weight:700;color:${idx === 0 ? 'var(--accent)' : 'var(--ink)'};white-space:nowrap;">${numStr} · ${esc(displayType)}</span>
            <span class="cv-mono" style="font-size:11px;color:${idx === 0 ? 'var(--accent)' : 'var(--ink-2)'};font-weight:${idx === 0 ? 600 : 500};white-space:nowrap;">${esc(deltaStr)}</span>
          </div>
          <span style="font-size:12px;color:var(--ink-2);line-height:1.45;">${subText}</span>
        </div>
      `;
    }).join('');

    // 時間軸下方座標文字
    let axCumW = 0;
    let axCumSec = 0;
    const axisMarks = [];
    for (const s of r.steps) {
      if (isManFn(s)) continue;
      if (isPourFn(s)) axCumW += Number(s.water) || 0;
      const tLabel = fmtFn(axCumSec * 1000);
      if (isPourFn(s) && axisMarks.length < 4) {
        axisMarks.push(`${tLabel} · ${Math.round(axCumW)}g`);
      }
      axCumSec += Number(s.sec) || 0;
    }
    axisMarks.push(fmtFn(axCumSec * 1000));

    // 研磨推薦字串 + 磨豆機換算切換
    if (studioGrinderOverrideRecipeId !== r.id) {
      studioGrinderOverrideRecipeId = r.id;
      studioGrinderOverrideId = null;
    }
    const noteMatch = String(r.notes || '').match(/【推薦研磨】([^。\n]+)/);
    const resolvedGrinderId = studioGrinderOverrideId || (grinderApi ? grinderApi.resolveGrinderId(r) : 'timemore-c5-pro');
    const useOverrideGuide = Boolean(studioGrinderOverrideId && grinderApi);
    const defaultGrind = (!useOverrideGuide && r.grind)
      ? `${r.grinder ? r.grinder + ' · ' : ''}${en ? 'Dial ' : '刻度 '}${r.grind}`
      : grinderApi
        ? grinderApi.formatGrindGuide(r, { lang: en ? 'en' : 'zh-Hant', grinderId: resolvedGrinderId })
        : (r.grindGuide || r.grindGuideEn)
          ? L(r.grindGuide || r.grindGuideEn, r.grindGuideEn || r.grindGuide)
          : noteMatch
            ? noteMatch[1]
            : r.method === '愛樂壓'
              ? L('Timemore C5 Pro · 建議刻度 11–15.2', 'Timemore C5 Pro · Dial 11–15.2')
              : r.shape === '平底'
                ? L('Timemore C5 Pro · 建議刻度 1圈1.2 ～ 1圈8.1', 'Timemore C5 Pro · Dial 1r 1.2 to 1r 8.1')
                : L('Timemore C5 Pro · 建議刻度 14.2 ～ 1圈5.2', 'Timemore C5 Pro · Dial 14.2 to 1r 5.2');
    const studioGrinderOptionsHtml = grinderApi
      ? grinderApi.GRINDERS.map(g => `<option value="${esc(g.id)}" ${g.id === resolvedGrinderId ? 'selected' : ''}>${esc(g.shortName)}</option>`).join('')
      : '';

    const sortedRecipes = (typeof db !== 'undefined' && Array.isArray(db.recipes))
      ? [...db.recipes].sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite))
      : [r];
    const hasSavedMatch = sortedRecipes.some(x => x.id === r.id && x.name === r.name);
    const draftOptionHtml = !hasSavedMatch
      ? `<option value="${esc(r.id)}" selected>${esc(r.name)} (${L('草稿', 'Draft')})</option>`
      : '';
    const recipeOptionsHtml = draftOptionHtml + sortedRecipes.map(x => {
      const sel = hasSavedMatch && x.id === r.id ? 'selected' : '';
      return `<option value="${esc(x.id)}" ${sel}>${x.favorite ? '★ ' : ''}${esc(x.name)}</option>`;
    }).join('');

    const activeBeanItem = (typeof db !== 'undefined' && db.beanCatalog && Array.isArray(db.beanCatalog.items) && r.bean)
      ? db.beanCatalog.items.find(x => x && x.bean === r.bean)
      : null;
    let beanStockText = '';
    let beanAgingWarnHtml = '';
    if (activeBeanItem) {
      const bw = Number(activeBeanItem.bagWeight);
      const bp = Number(activeBeanItem.bagPrice);
      if (Number.isFinite(bw) && bw > 0) {
        const usedG = (Array.isArray(db.cups) ? db.cups : []).reduce((acc, c) => (
          c && !c.incomplete && c.recipe && c.recipe.bean === activeBeanItem.bean ? acc + (Number(c.recipe.dose) || 0) : acc
        ), 0);
        const remG = Math.max(0, Math.round((bw - usedG) * 10) / 10);
        beanStockText = L(`剩約 ${remG}g / ${bw}g`, `~${remG}g / ${bw}g left`);
        if (Number.isFinite(bp) && bp > 0 && Number(r.dose) > 0) {
          const cupCost = Math.round((bp / bw) * Number(r.dose));
          beanStockText += L(` · 本杯約 $${cupCost}`, ` · ~$${cupCost}/cup`);
        }
      }
      if (activeBeanItem.roastDate) {
        const rt = Date.parse(activeBeanItem.roastDate + 'T00:00:00');
        if (Number.isFinite(rt)) {
          const rDays = Math.floor((Date.now() - rt) / 86400000);
          if (rDays > 45) {
            beanAgingWarnHtml = `<div class="cv-last-cup-callout" style="border-color:var(--danger-border);background:var(--danger-soft);">${L(`新鮮度提醒：「${activeBeanItem.bean}」已烘 ${rDays} 天（超過 45 天），風味可能偏淡或老化，可考慮微調高粉量或縮短比例。`, `Freshness note: "${activeBeanItem.bean}" is ${rDays}d off roast (>45d); flavor may be fading.`)}</div>`;
          }
        }
      }
    }
    const beanMetaLine = [beanStockText, r.roast && r.roast !== '未填' ? r.roast : '', r.process, r.roaster, r.beanFlavor].filter(Boolean).join(' · ')
      || L('點選右方「換豆／拍豆袋」或編輯配方設定豆單', 'Select a coffee bean or scan a coffee bag');

    const savedRecipeRef = (typeof db !== 'undefined' && Array.isArray(db.recipes))
      ? db.recipes.find(x => x && x.id === r.id)
      : null;
    const isTweakedFromSaved = Boolean(
      !isBrewActive && savedRecipeRef && (
        Math.abs((Number(savedRecipeRef.dose) || 0) - (Number(r.dose) || 0)) > 1e-6 ||
        Math.abs((Number(savedRecipeRef.temp) || 0) - (Number(r.temp) || 0)) > 1e-6 ||
        String(savedRecipeRef.grind || '') !== String(r.grind || '') ||
        JSON.stringify(savedRecipeRef.steps) !== JSON.stringify(r.steps)
      )
    );
    const tweakedBarHtml = isTweakedFromSaved ? `
      <div class="cv-last-cup-callout" style="border-style:dashed;">
        <span>${L('已微調本杯參數（尚未覆蓋原配方）', 'Tweaked for this brew (saved recipe unchanged)')}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="cv-hair-btn" id="cvStudioRevertBtn" style="padding:3px 9px !important;font-size:11.5px !important;">${L('還原原配方', 'Revert')}</button>
          <button type="button" class="cv-hair-btn accent" id="cvStudioSaveTweakBtn" style="padding:3px 9px !important;font-size:11.5px !important;">${L('存回配方', 'Save')}</button>
        </div>
      </div>
    ` : '';

    const lastCupMatch = (typeof db !== 'undefined' && Array.isArray(db.cups))
      ? db.cups.find(c => c && c.recipe && ((r.bean && c.recipe.bean === r.bean) || (r.name && c.recipe.name === r.name)))
      : null;
    let lastCupBannerHtml = '';
    if (lastCupMatch && (String(lastCupMatch.next || '').trim() || lastCupMatch.strength === '太淡' || lastCupMatch.strength === '太濃')) {
      const lm = typeof m === 'function' ? m(lastCupMatch.recipe) : { water: 0, totalInput: 0, postIce: 0 };
      const lRatio = lastCupMatch.recipe.dose > 0 ? `1:${((lm.postIce > 0 ? lm.totalInput : lm.water) / lastCupMatch.recipe.dose).toFixed(1)}` : '';
      const lMeta = [lRatio, lastCupMatch.strength].filter(Boolean).join(' · ');
      const lNext = String(lastCupMatch.next || '').trim();
      lastCupBannerHtml = `
        <div class="cv-last-cup-callout">
          <span><strong>${L('上次紀錄', 'Last brew')}${lMeta ? `（${esc(lMeta)}）` : ''}</strong>${lNext ? ` · ${L('下次只改：', 'Next: ')}${esc(lNext)}` : ''}</span>
        </div>
      `;
    }

    const activeGrinderItem = (typeof db !== 'undefined' && db.equipment && Array.isArray(db.equipment.items))
      ? (db.equipment.items.find(x => x && x.type === 'grinder' && (x.id === r.grinderEquipmentId || (r.grinder && x.name === r.grinder))) || db.equipment.items.find(x => x && x.type === 'grinder' && x.primary))
      : null;
    const zeroOffsetNote = activeGrinderItem && activeGrinderItem.zeroOffset ? String(activeGrinderItem.zeroOffset).trim() : '';

    const doses = [15, 17, 20];
    const doseTabsHtml = doses.map(d => {
      const isAct = Math.abs(Number(r.dose) - d) < 0.05;
      return `<button type="button" class="cv-dose-tab ${isAct ? 'active' : ''}" data-cv-dose="${d}">${d}g</button>`;
    }).join('') + `<button type="button" class="cv-dose-tab" data-cv-dose="custom">${L('縮放', 'Scale')}</button>`;

    const extraLineParts = [];
    if (r.filter) extraLineParts.push(r.filter);
    if (summary.postWater > 0) extraLineParts.push(`+${summary.postWater}g ${L('後加水', 'Bypass')}`);
    if (summary.postIce > 0) extraLineParts.push(`+${summary.postIce}g ${L('冰', 'Ice')}`);
    const calibrationSub = [r.dripper || r.method, ...extraLineParts].filter(Boolean).join(' · ');

    const activeRatioVal = r.dose > 0 ? (summary.postIce > 0 ? summary.totalInput : summary.water) / r.dose : 0;
    const ratioTabsHtml = [14, 15, 16, 17, 18].map(rv => {
      const isAct = Math.abs(activeRatioVal - rv) < 0.35;
      return `<button type="button" class="cv-dose-tab ${isAct ? 'active' : ''}" aria-pressed="${isAct}" data-cv-ratio="${rv}">1:${rv}</button>`;
    }).join('');
    const iceCalloutHtml = summary.postIce > 0 ? `
      <div class="cv-ice-callout">
        <strong>${L(`下壺先放 ${Math.round(summary.postIce * 10) / 10} g 冰塊`, `Put ${Math.round(summary.postIce * 10) / 10} g ice in carafe first`)}</strong>
        <span>${L('冰量會隨粉量與粉水比同步等比縮放，直接對冰萃取', 'Ice scales proportionally with dose & ratio')}</span>
      </div>` : '';

    studio.innerHTML = `
      <div class="cv-studio-left">
        <div class="cv-studio-head">
          <div style="min-width:0;flex:1 1 220px;">
            <div class="cv-kicker">${esc(r.method || L('手沖', 'POUR-OVER'))} · ${esc(r.dripper || r.shape || '—')}</div>
            <div class="cv-studio-title cv-serif">${esc(r.name)}</div>
          </div>
          <div class="cv-studio-tools">
            <select id="cvStudioRecipeSelect" aria-label="${L('切換配方', 'Switch recipe')}">${recipeOptionsHtml}</select>
            <button type="button" class="cv-hair-btn ${r.favorite ? 'accent' : ''}" id="cvStudioFavBtn" aria-pressed="${r.favorite ? 'true' : 'false'}" title="${r.favorite ? L('取消常用星號', 'Remove favorite star') : L('設為常用配方 ★', 'Star as favorite')}" aria-label="${r.favorite ? L('取消常用星號', 'Remove favorite star') : L('設為常用配方 ★', 'Star as favorite')}">${r.favorite ? UI_ICONS.starFilled : UI_ICONS.star}</button>
            <button type="button" class="cv-hair-btn accent" id="cvStudioChampBtn">${UI_ICONS.trophy}<span>${L('專家配方', 'Champions')}</span></button>
            <button type="button" class="cv-hair-btn" id="cvStudioColdBrewBtn"><span>${L('冷泡', 'Cold Brew')}</span></button>
            <button type="button" class="cv-hair-btn" id="cvStudioVersionsBtn"><span>${L('版本', 'Versions')}${savedRecipeRef && Array.isArray(savedRecipeRef.versions) && savedRecipeRef.versions.length ? ` (${savedRecipeRef.versions.length})` : ''}</span></button>
            <button type="button" class="cv-hair-btn" id="cvStudioEditBtn">${UI_ICONS.edit}<span>${L('編輯', 'Edit')}</span></button>
          </div>
        </div>

        <div class="cv-acaia-strip">
          <div class="cv-acaia-cell" role="button" tabindex="0" data-cv-tap="dose" title="${L('點選調整粉量', 'Tap to scale dose')}">
            <span class="cv-kicker">${L('粉量', 'DOSE')}</span>
            <div class="cv-acaia-val cv-mono">${esc(r.dose)}<span class="cv-acaia-unit">g</span></div>
          </div>
          <div class="cv-acaia-cell">
            <span class="cv-kicker">${L('萃取水', 'WATER')}</span>
            <div class="cv-acaia-val cv-mono">${Math.round(summary.water * 10) / 10}<span class="cv-acaia-unit">g</span></div>
          </div>
          <div class="cv-acaia-cell" role="button" tabindex="0" data-cv-tap="temp" title="${L('點選調整水溫', 'Tap to adjust temp')}">
            <span class="cv-kicker">${L('水溫', 'TEMP')}</span>
            <div class="cv-acaia-val cv-mono">${esc(r.temp)}<span class="cv-acaia-unit">°C</span></div>
          </div>
          <div class="cv-acaia-cell">
            <span class="cv-kicker">${L('時間', 'TIME')}</span>
            <div class="cv-acaia-val cv-mono">${esc(totalTimeStr)}</div>
          </div>
        </div>

        ${iceCalloutHtml}
        ${tweakedBarHtml}
        ${beanAgingWarnHtml}
        ${lastCupBannerHtml}

        <div class="cv-bean-strip">
          <div style="display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 200px;">
            <span style="font-size:13.5px;font-weight:700;color:var(--ink);">${esc(r.bean || L('尚未指定咖啡豆', 'No coffee bean selected'))}</span>
            <span style="font-size:11.5px;color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;">${esc(beanMetaLine)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <button type="button" class="cv-hair-btn" id="cvStudioBeanBtn" style="padding:4px 9px !important;">${UI_ICONS.bean}<span>${L('換豆', 'Beans')}</span></button>
            <button type="button" class="cv-hair-btn" id="cvStudioGearBtn" style="padding:4px 9px !important;">${UI_ICONS.sliders}<span>${L('換器材', 'Gear')}</span></button>
            <button type="button" class="cv-hair-btn accent" id="cvStudioScanBtn" style="padding:4px 9px !important;">${UI_ICONS.camera}<span>${L('拍豆袋', 'Scan')}</span></button>
          </div>
        </div>

        <div class="cv-scale-bar">
          <div class="cv-dose-group" title="${L('粉水比（熱水與冰一起縮放）', 'Ratio (scales water & ice together)')}">${ratioTabsHtml}</div>
          <button type="button" class="cv-hair-btn" data-cv-dose="custom" style="padding:4px 10px !important;">${UI_ICONS.scale}<span>${L('粉量／成品量', 'Dose / Yield')}</span></button>
        </div>

        <div style="display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="cv-kicker">${L('注水步驟', 'POUR STEPS')} · ${esc(ratioStr)}</span>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;">
              <button type="button" class="cv-hair-btn cv-curve-toggle-btn" id="cvCurveToggleBtn" style="padding:3px 8px !important;font-size:11px !important;">${L('顯示曲線', 'Chart')}</button>
              ${studioGrinderOptionsHtml ? `<select id="cvStudioGrinderSelect" class="cv-grinder-select" aria-label="${L('切換磨豆機換算', 'Switch grinder calibration')}">${studioGrinderOptionsHtml}</select>` : ''}
            </div>
          </div>
          <div class="cv-curve-visual is-mobile-collapsed" id="cvCurveVisualWrap">
            ${buildBlueprintCurveSvg(r, summary)}
            <div class="cv-mono" style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--ink-3);gap:6px;">
              ${axisMarks.map(mTxt => `<span>${esc(mTxt)}</span>`).join('')}
            </div>
          </div>
        </div>

        <div class="cv-steps-grid">${stepsCardsHtml}</div>
      </div>

      <aside class="cv-studio-right">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span class="cv-kicker">${L('沖煮計時', 'TIMER')}</span>
          <span class="cv-mono" style="font-size:11px;color:var(--accent);white-space:nowrap;">${L(`共 ${r.steps.length} 步`, `${r.steps.length} steps`)}</span>
        </div>

        <div style="display:flex;flex-direction:column;align-items:center;padding:8px 0 4px;gap:10px;">
          <div class="cv-gauge-wrap">
            <svg class="cv-gauge-svg" viewBox="0 0 214 214">
              ${CHRONO_TICKS_HTML}
              <circle cx="107" cy="107" r="81" fill="none" stroke="var(--rule)" stroke-width="1.5"/>
              <circle cx="107" cy="107" r="81" fill="none" stroke="var(--accent)" stroke-width="3" stroke-dasharray="${outerCirc}" stroke-dashoffset="${outerOffset}" stroke-linecap="butt" transform="rotate(-90 107 107)"/>
              <circle cx="107" cy="107" r="70" fill="none" stroke="var(--rule)" stroke-width="1" stroke-dasharray="3 3"/>
              <circle cx="107" cy="107" r="70" fill="none" stroke="var(--ink-2)" stroke-width="1.6" stroke-dasharray="${innerCirc}" stroke-dashoffset="${innerOffset}" stroke-linecap="butt" transform="rotate(-90 107 107)"/>
            </svg>
            <div class="cv-gauge-center">
              <div style="color:var(--accent);margin-bottom:2px">${getActionSvg(firstStep.type)}</div>
              <div style="font-size:10px;color:var(--ink-3);letter-spacing:0.06em;">${L('首段時長', 'STEP 1')}</div>
              <div class="cv-mono" style="font-size:32px;font-weight:600;color:var(--ink);line-height:1.05;letter-spacing:-0.03em">${esc(firstTimeStr)}</div>
              <div class="cv-mono" style="font-size:11px;color:var(--ink-2);margin-top:4px">${L('總水', 'Total')} ${Math.round(summary.water)}g</div>
            </div>
          </div>
          <div style="font-size:12px;color:var(--ink-2);text-align:center;">
            ${esc(firstStep.type)}${firstStep.water > 0 ? ` +${firstStep.water}g` : ''}${firstStep.note ? ` · ${esc(firstStep.note)}` : ''}
          </div>
        </div>

        <div class="cv-grind-note">
          <span class="cv-kicker">${L('建議研磨', 'GRIND')}</span>
          <span style="font-size:13px;font-weight:700;color:var(--ink);">${esc(defaultGrind)}</span>
          <span style="font-size:11.5px;color:var(--ink-2);">${esc(calibrationSub)}</span>
          ${zeroOffsetNote ? `<span style="font-size:11px;color:var(--accent);">${L('歸零偏移：', 'Zero offset: ')}${esc(zeroOffsetNote)}</span>` : ''}
          <div class="cv-personal-grind-row">
            <span style="font-size:11px;color:var(--ink-2);white-space:nowrap;">${L('個人讀數', 'My dial')}</span>
            <input type="text" id="cvStudioPersonalGrind" value="${esc(r.grind || '')}" placeholder="${L('例：4.3', 'e.g. 4.3')}" aria-label="${L('個人研磨刻度讀數', 'Personal grind dial setting')}">
          </div>
        </div>

        <div class="cv-studio-cta-wrap" style="margin-top:4px;display:flex;flex-direction:column;gap:8px;padding-top:4px;">
          <button type="button" class="cv-primary-cta" id="cvStudioStartBtn">
            <span class="cv-btn-content">${UI_ICONS.play}<span>${isBrewActive ? L('返回進行中的沖煮計時', 'Return to Active Brew') : L('開始 10 秒預備沖煮', 'Start 10s Prep & Brew')}</span></span>
          </button>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--ink-3);gap:8px;flex-wrap:wrap;">
            <button type="button" id="cvStudioSoundBtn" style="background:none !important;border:0 !important;padding:2px 0 !important;min-height:auto !important;color:var(--ink-2) !important;font-size:11px !important;">
              ${L('提示音：', 'Audio: ')}${soundOn ? L('開', 'ON') : L('關', 'OFF')}
            </button>
            <button type="button" id="cvStudioVoiceBtn" style="background:none !important;border:0 !important;padding:2px 0 !important;min-height:auto !important;color:var(--ink-2) !important;font-size:11px !important;">
              ${L('語音播報：', 'Voice: ')}${(typeof localStorage !== 'undefined' && localStorage.getItem('yiyu-coffee-voice-cue') === '1') ? L('開', 'ON') : L('關', 'OFF')}
            </button>
            <button type="button" id="cvStudioDiagBtn" style="background:none !important;border:0 !important;padding:2px 0 !important;min-height:auto !important;color:var(--ink-2) !important;font-size:11px !important;text-decoration:underline;text-underline-offset:3px;">
              ${L('萃取診斷', 'Diagnose')}
            </button>
          </div>
        </div>
      </aside>
    `;

    // Bind Studio events
    const recSel = document.getElementById('cvStudioRecipeSelect');
    if (recSel) {
      recSel.onchange = () => {
        const realSel = document.getElementById('recipes');
        if (realSel) {
          realSel.value = recSel.value;
          realSel.dispatchEvent(new Event('change'));
        }
      };
    }
    const studioFavBtn = document.getElementById('cvStudioFavBtn');
    if (studioFavBtn) {
      studioFavBtn.onclick = () => {
        const realFav = document.getElementById('fav');
        if (realFav && !realFav.disabled) {
          realFav.click();
          renderStudioView(true);
        } else if (typeof msg === 'function') {
          msg(L('沖煮計時中無法切換星號，請先完成或重設計時', 'Cannot toggle star during active brew'));
        }
      };
    }
    const studioGrinderSel = document.getElementById('cvStudioGrinderSelect');
    if (studioGrinderSel && grinderApi) {
      studioGrinderSel.onchange = () => {
        studioGrinderOverrideId = studioGrinderSel.value;
        studioGrinderOverrideRecipeId = r.id;
        grinderApi.setPreferredGrinderId(studioGrinderSel.value);
        renderStudioView(true);
      };
    }
    const curveToggleBtn = document.getElementById('cvCurveToggleBtn');
    const curveVisualWrap = document.getElementById('cvCurveVisualWrap');
    if (curveToggleBtn && curveVisualWrap) {
      curveToggleBtn.onclick = () => {
        const collapsed = curveVisualWrap.classList.toggle('is-mobile-collapsed');
        curveToggleBtn.textContent = collapsed ? L('顯示曲線', 'Chart') : L('收合曲線', 'Hide');
      };
    }
    const personalGrindInp = document.getElementById('cvStudioPersonalGrind');
    if (personalGrindInp) {
      personalGrindInp.onchange = () => {
        const realGrind = document.getElementById('grind');
        if (realGrind) {
          realGrind.value = personalGrindInp.value.trim();
          realGrind.dispatchEvent(new Event('input', { bubbles: true }));
          realGrind.dispatchEvent(new Event('change', { bubbles: true }));
          studioGrinderOverrideId = null;
          renderStudioView(true);
        }
      };
    }
    const champBtn = document.getElementById('cvStudioChampBtn');
    if (champBtn) {
      champBtn.onclick = () => {
        const realChamp = document.getElementById('openChampionLibraryStudio');
        if (realChamp) realChamp.click();
      };
    }
    const diagBtn = document.getElementById('cvStudioDiagBtn');
    if (diagBtn) {
      diagBtn.onclick = () => {
        if (window.CoffeeDiagnostic && typeof window.CoffeeDiagnostic.openDialog === 'function') {
          window.CoffeeDiagnostic.openDialog({ getRecipe: () => (typeof read === 'function' ? read() : null) });
        }
      };
    }
    const editBtn = document.getElementById('cvStudioEditBtn');
    if (editBtn) {
      editBtn.onclick = () => {
        // P1-1 草稿隔離：從沖煮台進入配方編輯時，若僅有本杯微調，先還原為已存配方本體，避免本杯微調污染配方編輯與草稿
        if (savedRecipeRef && typeof fill === 'function') {
          window.__cvSuppressDraftSave = true;
          try {
            fill(JSON.parse(JSON.stringify(savedRecipeRef)));
          } finally {
            window.__cvSuppressDraftSave = false;
          }
        }
        setStudioEditorExpanded(true);
      };
    }
    const coldBrewBtn = document.getElementById('cvStudioColdBrewBtn');
    if (coldBrewBtn) {
      coldBrewBtn.onclick = () => {
        if (window.CoffeeColdBrew && typeof window.CoffeeColdBrew.openDialog === 'function') {
          window.CoffeeColdBrew.openDialog();
        }
      };
    }
    const versionsBtn = document.getElementById('cvStudioVersionsBtn');
    if (versionsBtn) {
      versionsBtn.onclick = () => openStudioVersionsModal(savedRecipeRef || r);
    }
    const revertBtn = document.getElementById('cvStudioRevertBtn');
    if (revertBtn && savedRecipeRef) {
      revertBtn.onclick = () => {
        if (typeof fill === 'function') {
          fill(JSON.parse(JSON.stringify(savedRecipeRef)));
          if (window.CoffeeRecipeVersions && typeof window.CoffeeRecipeVersions.clearEditDraft === 'function') {
            window.CoffeeRecipeVersions.clearEditDraft(savedRecipeRef.id);
          }
          studioGrinderOverrideId = null;
          renderStudioView(true);
          if (typeof msg === 'function') msg(L('已還原為原本儲存的配方參數', 'Reverted to saved recipe'));
        }
      };
    }
    const saveTweakBtn = document.getElementById('cvStudioSaveTweakBtn');
    if (saveTweakBtn) {
      saveTweakBtn.onclick = () => {
        const realSave = document.getElementById('saveRecipe');
        if (realSave) realSave.click();
        setTimeout(() => renderStudioView(true), 40);
      };
    }
    const beanBtn = document.getElementById('cvStudioBeanBtn');
    if (beanBtn) {
      beanBtn.onclick = () => openStudioBeanModal();
    }
    const gearBtn = document.getElementById('cvStudioGearBtn');
    if (gearBtn) {
      gearBtn.onclick = () => openStudioGearModal();
    }
    studio.querySelectorAll('[data-cv-tap]').forEach(cell => {
      const trigger = () => {
        if (cell.dataset.cvTap === 'dose') openStudioScaleModal(r.dose);
        else if (cell.dataset.cvTap === 'temp') openStudioTempModal(r.temp);
      };
      cell.onclick = trigger;
      cell.onkeydown = e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          trigger();
        }
      };
    });
    const scanBtn = document.getElementById('cvStudioScanBtn');
    if (scanBtn) {
      scanBtn.onclick = () => {
        const realScan = findWorkspaceScanButton();
        if (realScan) realScan.click();
      };
    }
    studio.querySelectorAll('[data-cv-dose]').forEach(btn => {
      btn.onclick = () => {
        const d = btn.dataset.cvDose;
        if (d === 'custom') {
          openStudioScaleModal(r.dose);
          return;
        }
        const scaleDose = document.getElementById('scaleDose');
        const scaleBtn = document.getElementById('scale');
        if (scaleDose && scaleBtn) {
          scaleDose.value = d;
          scaleBtn.click();
          renderStudioView(true);
        }
      };
    });
    studio.querySelectorAll('[data-cv-ratio]').forEach(btn => {
      btn.onclick = () => {
        if (typeof run !== 'undefined' && run) {
          if (typeof msg === 'function') msg(L('沖煮計時中無法調整粉水比', 'Cannot adjust ratio during active brew'));
          return;
        }
        const rv = Number(btn.dataset.cvRatio);
        if (typeof window.CoffeeScaleRecipeByRatio !== 'function' || typeof read !== 'function' || typeof fill !== 'function') return;
        const scaled = window.CoffeeScaleRecipeByRatio(read(), rv);
        if (!scaled) {
          if (typeof msg === 'function') msg(L('縮放後超出範圍', 'Scaled amounts out of range'));
          return;
        }
        if (typeof noUndo === 'function') noUndo();
        fill(scaled);
        if (typeof msg === 'function') msg(L(`已調整粉水比為 1:${rv}（熱水與冰塊已同步縮放）`, `Scaled ratio to 1:${rv} (water & ice scaled together)`));
        renderStudioView(true);
      };
    });
    const startBtn = document.getElementById('cvStudioStartBtn');
    if (startBtn) {
      startBtn.onclick = () => {
        if (typeof run !== 'undefined' && run) {
          const guideTab = document.querySelector('nav button[data-tab="guide"]');
          if (guideTab) guideTab.click();
          return;
        }
        const enterGuide = document.getElementById('coffeeEnterGuide');
        if (enterGuide) enterGuide.click();
        setTimeout(() => {
          const begin = document.getElementById('flowBegin');
          if (begin) begin.click();
        }, 40);
      };
    }
    const soundBtn = document.getElementById('cvStudioSoundBtn');
    if (soundBtn && soundEl) {
      soundBtn.onclick = () => {
        soundEl.checked = !soundEl.checked;
        soundEl.dispatchEvent(new Event('change'));
        renderStudioView(true);
      };
    }
    const voiceBtn = document.getElementById('cvStudioVoiceBtn');
    if (voiceBtn) {
      voiceBtn.onclick = () => {
        try {
          const nextOn = localStorage.getItem('yiyu-coffee-voice-cue') !== '1';
          localStorage.setItem('yiyu-coffee-voice-cue', nextOn ? '1' : '0');
          if (typeof msg === 'function') msg(nextOn ? L('已開啟沖煮語音播報（切換步驟時報目標水量）', 'Voice cue enabled') : L('已關閉沖煮語音播報', 'Voice cue disabled'));
        } catch (e) {}
        renderStudioView(true);
      };
    }
  }

  // =========================================================================
  // 5. 按鈕與圖表強化 (編輯模式下使用)
  // =========================================================================
  function enhanceCompactButtons() {
    const en = isEn();
    const byId = id => document.getElementById(id);

    setBtnIcon(byId('add'), 'plus', en ? 'Pour-over' : '手沖', en ? 'New pour-over' : '新手沖');
    setBtnIcon(byId('aero'), 'plus', en ? 'AeroPress' : '愛樂壓', en ? 'New AeroPress' : '新愛樂壓');
    setBtnIcon(byId('copy'), 'copy', en ? 'Copy' : '複製', en ? 'Copy recipe' : '複製配方');

    const favBtn = byId('fav');
    if (favBtn) {
      const rec = (typeof db !== 'undefined' && typeof selected !== 'undefined' && Array.isArray(db.recipes))
        ? db.recipes.find(x => x.id === selected)
        : null;
      const rawFav = favBtn.textContent || '';
      const isFav = rec ? !!rec.favorite : (rawFav.includes('★') || /Saved|已收藏/i.test(rawFav));
      setBtnIcon(favBtn, isFav ? 'starFilled' : 'star', isFav ? (en ? 'Saved' : '已收藏') : (en ? 'Save' : '收藏'), en ? 'Toggle favorite' : '收藏配方');
    }

    setBtnIcon(byId('openChampionLibraryStudio'), 'trophy', en ? 'Champions' : '專家配方', en ? 'Browse expert recipes' : '挑選名家與世界賽配方');
    setBtnIcon(byId('openChampionLibraryGuide'), 'trophy', en ? 'Champions' : '專家配方', en ? 'Browse expert recipes' : '挑選名家與世界賽配方');
    setBtnIcon(byId('saveRecipe'), 'save', en ? 'Save' : '儲存', en ? 'Save recipe' : '儲存配方');

    const delRec = byId('deleteRecipe');
    if (delRec) {
      delRec.classList.add('cv-icon-danger');
      setBtnIcon(delRec, 'trash', '', en ? 'Delete recipe' : '刪除配方', true);
    }

    setBtnIcon(byId('compare'), 'compare', en ? 'Compare' : '比較', en ? 'Compare two cups' : '比較兩杯');
    const sortBtn = byId('logSortToggle');
    if (sortBtn) {
      if (!sortBtn.querySelector('.cv-btn-content')) {
        const rawSort = sortBtn.textContent || '';
        sortBtn.dataset.cvSortAsc = /舊\s*→\s*新|Oldest/i.test(rawSort) ? '1' : '0';
      }
      const isAsc = sortBtn.dataset.cvSortAsc === '1';
      setBtnIcon(
        sortBtn,
        'sort',
        isAsc ? (en ? 'Oldest' : '舊→新') : (en ? 'Newest' : '新→舊'),
        isAsc ? (en ? 'Sort: Oldest first' : '時間：舊 → 新') : (en ? 'Sort: Newest first' : '時間：新 → 舊')
      );
    }
    setBtnIcon(byId('addCupEntry'), 'plus', en ? 'Log brew' : '補記', en ? 'Log past brew' : '補記沖煮紀錄');

    const flowPrep = byId('flowPrepare');
    if (flowPrep) {
      for (const b of flowPrep.querySelectorAll('button')) {
        if (b.id === 'flowBegin' || b.id === 'openChampionLibraryGuide') continue;
        if (b.classList.contains('ws-scale-prep-btn')) {
          setBtnIcon(b, 'scale', en ? 'Scale water' : '縮放水量', en ? 'Scale water to dose' : '依粉量等比例縮放水量');
          continue;
        }
        const txt = (b.dataset.cvOrigText || b.textContent || '').trim();
        if (!b.dataset.cvOrigText && txt) b.dataset.cvOrigText = txt;
        if (/拍豆袋|Scan coffee/i.test(txt)) setBtnIcon(b, 'camera', en ? 'Scan' : '拍豆袋', en ? 'Scan coffee bag' : '拍豆袋新增');
        else if (/新增咖啡豆|Add coffee/i.test(txt)) setBtnIcon(b, 'plus', en ? 'Add' : '新增豆', en ? 'Add coffee' : '新增咖啡豆');
        else if (/器材|equipment/i.test(txt)) setBtnIcon(b, 'sliders', en ? 'Gear' : '器材', en ? 'Manage / add equipment' : '管理／新增器材');
      }

      const metricIcons = ['scale', 'droplet', 'thermometer', 'clock'];
      flowPrep.querySelectorAll('.flow-metric').forEach((box, idx) => {
        const span = box.querySelector(':scope > span');
        const iconKey = metricIcons[idx];
        if (!span || !iconKey) return;
        const labelTxt = (span.dataset.cvOrigText || span.textContent || '').trim();
        if (!span.dataset.cvOrigText && labelTxt) span.dataset.cvOrigText = labelTxt;
        const mKey = `${iconKey}|${labelTxt}|${en ? 'en' : 'zh'}`;
        if (span.dataset.cvMetricKey === mKey && span.querySelector('svg')) return;
        span.dataset.cvMetricKey = mKey;
        span.classList.add('cv-metric-label');
        span.innerHTML = `${UI_ICONS[iconKey]}<span>${esc(labelTxt)}</span>`;
      });
    }

    const ws = byId('coffeeWorkspace');
    const beanPanel = ws && ws.querySelector(':scope > div:nth-of-type(2)');
    if (beanPanel) {
      for (const b of beanPanel.querySelectorAll('button')) {
        if (b.closest('.cv-card-actions')) continue;
        const txt = (b.dataset.cvOrigText || b.textContent || '').trim();
        if (!b.dataset.cvOrigText && txt) b.dataset.cvOrigText = txt;
        if (/拍豆袋|Scan coffee/i.test(txt)) setBtnIcon(b, 'camera', en ? 'Scan bag' : '拍豆袋新增', en ? 'Scan coffee bag' : '拍豆袋新增');
        else if (/新增咖啡豆|Add coffee/i.test(txt)) setBtnIcon(b, 'plus', en ? 'Add coffee' : '新增咖啡豆', en ? 'Add coffee' : '新增咖啡豆');
      }
    }
  }

  let chartContainer = null;
  let lastChartKey = '';

  function enhanceRecipeStepIcons() {
    const stepsContainer = document.getElementById('steps');
    if (!stepsContainer) return;
    Array.from(stepsContainer.children).forEach((box, i) => {
      const sel = document.getElementById('st' + i);
      const headerRow = box.firstElementChild;
      if (!sel || !headerRow) return;
      let badge = headerRow.querySelector('.cv-step-badge');
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'cv-step-badge';
        badge.setAttribute('aria-hidden', 'true');
        badge.setAttribute('data-coffee-user-text', 'true');
        badge.style.margin = '0 6px';
        badge.style.verticalAlign = 'middle';
        const numSpan = headerRow.querySelector('span');
        if (numSpan) numSpan.after(badge);
        else headerRow.prepend(badge);
      }
      if (badge.dataset.stepType !== sel.value) {
        badge.dataset.stepType = sel.value;
        badge.innerHTML = getActionSvg(sel.value);
      }
    });
  }

  function renderRecipeWaterChart() {
    if (typeof read !== 'function' || typeof m !== 'function') return;
    const stepsContainer = document.getElementById('steps');
    if (!stepsContainer) return;

    enhanceRecipeStepIcons();

    if (!chartContainer) {
      chartContainer = document.createElement('div');
      chartContainer.id = 'cvRecipeChartCard';
      chartContainer.className = 'cv-chart-card';
      chartContainer.setAttribute('data-coffee-user-text', 'true');
      stepsContainer.before(chartContainer);
    }

    let r;
    try { r = read(); } catch (e) { return; }
    if (!r || !Array.isArray(r.steps)) return;

    const summary = m(r);
    const key = JSON.stringify([r.dose, r.temp, r.roast, r.dripper, r.method, r.cold, r.ice, r.steps, document.documentElement.lang]);
    if (key === lastChartKey) return;
    lastChartKey = key;

    const roastCount = roastDotsCount(r.roast);
    let roastDotsHtml = '';
    if (roastCount > 0) {
      for (let i = 1; i <= 5; i++) {
        roastDotsHtml += `<span class="cv-roast-dot ${i <= roastCount ? 'filled' : ''}"></span>`;
      }
    }
    const ratioStr = (r.dose > 0 && summary.water > 0) ? `1:${(summary.water / r.dose).toFixed(1)}` : '—';
    const postParts = [];
    if (summary.postWater > 0) postParts.push(`<span class="cv-spec-item cv-mono">+${summary.postWater}g ${L('後加水', 'Bypass')}</span>`);
    if (summary.postIce > 0) postParts.push(`<span class="cv-spec-item cv-mono">+${summary.postIce}g ${L('冰', 'Ice')}</span>`);

    chartContainer.innerHTML = `
      <div class="cv-chart-header">
        <div class="cv-chart-title">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
          <span>${L('分段注水曲線', 'Pouring Profile')}</span>
        </div>
        <span class="cv-mono" style="font-size:12px;color:var(--ink-2)">${summary.water}g · ${summary.total}s · ${ratioStr}</span>
      </div>
      ${buildBlueprintCurveSvg(r, summary, 440, 148)}
      <div class="cv-specs-line">
        <span class="cv-spec-item">${UI_ICONS.dripper}<span>${esc(r.dripper || r.method || '—')}</span></span>
        <span class="cv-spec-item cv-mono">${esc(r.dose)}g : ${summary.water}g (${ratioStr})</span>
        <span class="cv-spec-item cv-mono">${esc(r.temp)}°C</span>
        ${roastCount > 0 ? `<span class="cv-spec-item"><span class="cv-roast-dots">${roastDotsHtml}</span><span>${esc(r.roast)}</span></span>` : ''}
        ${postParts.join('')}
      </div>
    `;
  }

  // =========================================================================
  // 6. 引導沖煮：60 格機械計時盤
  // =========================================================================
  let brewVisualBox = null;
  let lastGaugeKey = '';
  let gaugeRefs = null;

  function enhanceTimelineIcons() {
    const timeline = document.querySelector('#flowBrewing .flow-timeline [role="list"]');
    if (!timeline) return;
    const activeRecipe = (typeof run !== 'undefined' && run) ? run : null;
    if (!activeRecipe || !Array.isArray(activeRecipe.steps)) return;
    Array.from(timeline.children).forEach((row, idx) => {
      const s = activeRecipe.steps[idx];
      if (!s) return;
      let icon = row.querySelector('.cv-step-badge');
      if (!icon) {
        icon = document.createElement('span');
        icon.className = 'cv-step-badge';
        icon.setAttribute('aria-hidden', 'true');
        icon.setAttribute('data-coffee-user-text', 'true');
        row.append(icon);
      }
      if (icon.dataset.stepType !== s.type) {
        icon.dataset.stepType = s.type;
        icon.innerHTML = getActionSvg(s.type);
      }
    });
  }

  function resolveBrewStepState(activeRecipe, elapsedMs) {
    const stepsList = activeRecipe.steps || [];
    const cursor = activeRecipe.guideCursor;
    if (cursor && Number.isInteger(cursor.i) && cursor.i >= 0 && cursor.i < stepsList.length) {
      return {
        stepIdx: cursor.i,
        stepStartMs: Number.isFinite(cursor.start) ? cursor.start : 0
      };
    }
    let accMs = 0;
    for (let i = 0; i < stepsList.length; i++) {
      const dur = (['後加水（bypass）', '後加冰塊'].includes(stepsList[i].type) ? 0 : (Number(stepsList[i].sec) || 0)) * 1000;
      if (elapsedMs < accMs + dur || i === stepsList.length - 1) {
        return { stepIdx: i, stepStartMs: accMs };
      }
      accMs += dur;
    }
    return { stepIdx: 0, stepStartMs: 0 };
  }

  function setupBrewControls(focus) {
    const startBtn = document.getElementById('start');
    const resetBtn = document.getElementById('resetTimer');
    const nextBtn = document.getElementById('flowNext');
    if (!focus || !startBtn || !resetBtn) return;

    let row = focus.querySelector('.cv-brew-sec-actions');
    if (!row) {
      row = document.createElement('div');
      row.className = 'cv-brew-sec-actions';
      if (nextBtn && nextBtn.parentNode === focus) nextBtn.after(row);
      else focus.append(row);
    }
    if (startBtn.parentNode !== row) row.append(startBtn);
    if (resetBtn.parentNode !== row) row.append(resetBtn);

    if (!resetBtn.dataset.cvHoldBound) {
      resetBtn.dataset.cvHoldBound = '1';
      resetBtn.classList.add('cv-hold-reset');
      let holdTimer = null;
      let holdCompleted = false;
      let pointerDown = false;
      let allowNextClick = false;

      const cancelHold = () => {
        if (holdTimer) {
          clearTimeout(holdTimer);
          holdTimer = null;
        }
        resetBtn.classList.remove('is-holding');
      };

      resetBtn.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        pointerDown = true;
        holdCompleted = false;
        resetBtn.classList.add('is-holding');
        holdTimer = setTimeout(() => {
          holdTimer = null;
          holdCompleted = true;
          pointerDown = false;
          resetBtn.classList.remove('is-holding');
          if (navigator.vibrate) {
            try { navigator.vibrate(25); } catch (err) {}
          }
          allowNextClick = true;
          resetBtn.click();
          allowNextClick = false;
        }, 800);
      });

      resetBtn.addEventListener('pointerup', () => {
        const wasShort = pointerDown && !holdCompleted;
        pointerDown = false;
        cancelHold();
        if (wasShort && typeof msg === 'function') {
          msg(L('請長按約 0.8 秒以重設這杯', 'Hold for 0.8s to reset this brew'));
        }
      });

      resetBtn.addEventListener('pointerleave', () => {
        pointerDown = false;
        cancelHold();
      });

      resetBtn.addEventListener('pointercancel', () => {
        pointerDown = false;
        cancelHold();
      });

      resetBtn.addEventListener('contextmenu', e => {
        e.preventDefault();
      });

      resetBtn.addEventListener('click', e => {
        if (allowNextClick) return;
        // Block accidental single pointer clicks; keyboard Enter/Space (detail === 0) remains accessible
        if (e.detail > 0) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      }, true);
    }
  }

  function renderActiveBrewGauge() {
    const flowBrewing = document.getElementById('flowBrewing');
    if (!flowBrewing || flowBrewing.hidden) return;
    const focus = flowBrewing.querySelector('.flow-focus');
    if (!focus) return;

    setupBrewControls(focus);

    if (!brewVisualBox) {
      brewVisualBox = document.createElement('div');
      brewVisualBox.id = 'cvBrewVisualBox';
      brewVisualBox.className = 'cv-brew-visual';
      brewVisualBox.setAttribute('data-coffee-user-text', 'true');
      const targetEl = focus.querySelector('#flowTarget');
      const addedEl = targetEl && targetEl.nextElementSibling && targetEl.nextElementSibling.tagName === 'P' ? targetEl.nextElementSibling : targetEl;
      if (addedEl) addedEl.after(brewVisualBox);
      else {
        const actionHeading = focus.querySelector('h3');
        if (actionHeading) actionHeading.after(brewVisualBox);
        else focus.prepend(brewVisualBox);
      }
    }

    enhanceTimelineIcons();

    const activeRecipe = (typeof run !== 'undefined' && run) ? run : (typeof read === 'function' ? read() : null);
    if (!activeRecipe || !Array.isArray(activeRecipe.steps) || !activeRecipe.steps.length) return;

    const elapsedMs = (typeof running !== 'undefined' && running)
      ? Math.max(0, Date.now() - startAt)
      : (typeof ms !== 'undefined' ? Math.max(0, ms) : 0);

    const isPostFn = s => (typeof manual === 'function' ? manual(s) : ['後加水（bypass）', '後加冰塊'].includes(s.type));
    const isPourFn = s => (typeof pour === 'function' ? pour(s) : ['悶蒸注水', '注水', '繞圈注水', '中心注水'].includes(s.type));

    const totalSec = Math.max(1, activeRecipe.steps.reduce((acc, s) => acc + (isPostFn(s) ? 0 : (Number(s.sec) || 0)), 0));
    const { stepIdx, stepStartMs } = resolveBrewStepState(activeRecipe, elapsedMs);
    const curStep = activeRecipe.steps[stepIdx] || { type: '注水', sec: 20, water: 0 };
    const isManStep = isPostFn(curStep);
    const stepSec = Math.max(1, Number(curStep.sec) || 1);
    const stepElapsedSec = Math.max(0, (elapsedMs - stepStartMs) / 1000);
    const stepRatio = isManStep ? 1 : Math.min(1, stepElapsedSec / stepSec);
    const totalRatio = Math.min(1, (elapsedMs / 1000) / totalSec);

    let cumWater = 0;
    for (let i = 0; i <= stepIdx; i++) {
      const st = activeRecipe.steps[i];
      if (st && isPourFn(st)) cumWater += Number(st.water) || 0;
    }
    const isPourStep = isPourFn(curStep);
    const flowRate = isPourStep && curStep.sec > 0 ? (curStep.water / curStep.sec).toFixed(1) : '—';

    const outerCirc = 508.94;
    const innerCirc = 439.82;
    const outerOffset = (outerCirc * (1 - stepRatio)).toFixed(1);
    const innerOffset = (innerCirc * (1 - totalRatio)).toFixed(1);

    const leftSec = Math.ceil(stepSec - stepElapsedSec);
    const centerTimeText = isManStep
      ? L('手動', 'Manual')
      : leftSec >= 0
        ? fmt(leftSec * 1000)
        : '+' + fmt(Math.abs(leftSec) * 1000);
    const centerSubText = isManStep
      ? `+${Math.round((Number(curStep.water) || 0) * 10) / 10}g`
      : leftSec >= 0
        ? L('剩餘時間', 'REMAINING')
        : L('已超時', 'OVERRUN');

    const segKey = JSON.stringify([activeRecipe.steps, stepIdx, document.documentElement.lang, isManStep]);
    if (segKey !== lastGaugeKey || !gaugeRefs) {
      lastGaugeKey = segKey;
      const segsHtml = activeRecipe.steps.map((s, idx) => {
        const man = isPostFn(s);
        const wPct = man ? 8 : Math.max(6, Math.round(((Number(s.sec) || 15) / totalSec) * 100));
        const cls = [man ? 'manual' : '', idx < stepIdx ? 'done' : idx === stepIdx ? 'active' : ''].filter(Boolean).join(' ');
        return `<div class="cv-prop-seg ${cls}" style="flex:${wPct}"></div>`;
      }).join('');

      brewVisualBox.innerHTML = `
        <div class="cv-prop-bar">${segsHtml}</div>
        <div class="cv-gauge-wrap">
          <svg class="cv-gauge-svg" viewBox="0 0 214 214">
            ${CHRONO_TICKS_HTML}
            <circle cx="107" cy="107" r="81" fill="none" stroke="var(--rule)" stroke-width="1.5"/>
            <circle id="cvOuterArc" cx="107" cy="107" r="81" fill="none" stroke="var(--accent)" stroke-width="3" stroke-dasharray="${outerCirc}" stroke-dashoffset="${outerOffset}" stroke-linecap="butt" transform="rotate(-90 107 107)"/>
            <circle id="cvPaceDot" cx="107" cy="26" r="5" fill="var(--accent)" stroke="var(--bg)" stroke-width="2" ${isPourStep && !isManStep ? '' : 'style="display:none"'}/>
            <circle cx="107" cy="107" r="70" fill="none" stroke="var(--rule)" stroke-width="1" stroke-dasharray="3 3"/>
            <circle id="cvInnerArc" cx="107" cy="107" r="70" fill="none" stroke="var(--ink-2)" stroke-width="1.6" stroke-dasharray="${innerCirc}" stroke-dashoffset="${innerOffset}" stroke-linecap="butt" transform="rotate(-90 107 107)"/>
          </svg>
          <div class="cv-gauge-center">
            <div style="color:var(--accent);margin-bottom:3px">${getActionSvg(curStep.type)}</div>
            <div id="cvGaugeTime" class="cv-mono" style="font-size:${isManStep ? '24px' : '36px'};font-weight:600;color:var(--ink);line-height:1.05;letter-spacing:-0.03em">${centerTimeText}</div>
            <div id="cvGaugeSub" class="cv-mono" style="font-size:10px;letter-spacing:0.12em;color:var(--ink-2);margin-top:5px">${centerSubText}</div>
          </div>
        </div>
        <div class="cv-telemetry-grid">
          <div class="cv-telemetry-cell">
            <div class="cv-telemetry-label">${L('本段目標', 'Step Add')}</div>
            <div class="cv-telemetry-val">${curStep.water ? `+${curStep.water}` : '0'}<span style="font-size:12px;font-weight:400;color:var(--ink-2)">g</span></div>
          </div>
          <div class="cv-telemetry-cell highlight">
            <div class="cv-telemetry-label">${L('累計萃取水', 'Brew Total')}</div>
            <div class="cv-telemetry-val">${Math.round(cumWater * 10) / 10}<span style="font-size:12px;font-weight:400;color:var(--ink-2)">g</span></div>
          </div>
          <div class="cv-telemetry-cell">
            <div class="cv-telemetry-label">${L('目標流速', 'Flow Rate')}</div>
            <div class="cv-telemetry-val">${flowRate}<span style="font-size:12px;font-weight:400;color:var(--ink-2)">${flowRate === '—' ? '' : 'g/s'}</span></div>
          </div>
        </div>
      `;
      gaugeRefs = {
        outerArc: brewVisualBox.querySelector('#cvOuterArc'),
        innerArc: brewVisualBox.querySelector('#cvInnerArc'),
        paceDot: brewVisualBox.querySelector('#cvPaceDot'),
        timeEl: brewVisualBox.querySelector('#cvGaugeTime'),
        subEl: brewVisualBox.querySelector('#cvGaugeSub')
      };
    } else if (gaugeRefs) {
      if (gaugeRefs.outerArc.getAttribute('stroke-dashoffset') !== outerOffset) {
        gaugeRefs.outerArc.setAttribute('stroke-dashoffset', outerOffset);
      }
      if (gaugeRefs.innerArc.getAttribute('stroke-dashoffset') !== innerOffset) {
        gaugeRefs.innerArc.setAttribute('stroke-dashoffset', innerOffset);
      }
      if (gaugeRefs.timeEl.textContent !== centerTimeText) {
        gaugeRefs.timeEl.textContent = centerTimeText;
      }
      if (gaugeRefs.subEl.textContent !== centerSubText) {
        gaugeRefs.subEl.textContent = centerSubText;
      }
    }
    if (gaugeRefs && gaugeRefs.paceDot) {
      if (isPourStep && !isManStep) {
        const angle = (-Math.PI / 2) + (stepRatio * Math.PI * 2);
        gaugeRefs.paceDot.setAttribute('cx', (107 + 81 * Math.cos(angle)).toFixed(1));
        gaugeRefs.paceDot.setAttribute('cy', (107 + 81 * Math.sin(angle)).toFixed(1));
        gaugeRefs.paceDot.style.display = '';
      } else {
        gaugeRefs.paceDot.style.display = 'none';
      }
    }
  }

  // =========================================================================
  // 7. 手札與豆單總覽（印刷規格列 + 雙欄總覽切換）
  // =========================================================================
  let lastSpecKey = '';
  let overviewActive = window.innerWidth >= 768;

  function ensureJournalHeader() {
    const historySec = document.getElementById('history');
    if (!historySec) return;
    historySec.classList.add('cv-journal-enhanced');

    let headerBox = document.getElementById('cvJournalHeader');
    if (!headerBox) {
      headerBox = document.createElement('section');
      headerBox.id = 'cvJournalHeader';
      headerBox.className = 'cv-journal-header';
      headerBox.setAttribute('data-coffee-user-text', 'true');
      historySec.prepend(headerBox);
    }

    const cups = (typeof db !== 'undefined' && Array.isArray(db.cups)) ? db.cups : [];
    const beansList = (typeof db !== 'undefined' && db.beanCatalog && Array.isArray(db.beanCatalog.items))
      ? db.beanCatalog.items.filter(b => b.active)
      : [];

    const completedCups = cups.filter(c => c && !c.incomplete);
    const ratedCups = completedCups.filter(c => Number.isFinite(Number(c.rating)) && Number(c.rating) >= 1 && Number(c.rating) <= 5);
    const avgRating = ratedCups.length
      ? (ratedCups.reduce((acc, c) => acc + Number(c.rating), 0) / ratedCups.length).toFixed(1)
      : '—';
    const dripCounts = {};
    for (const c of completedCups) {
      const d = (c.recipe && (c.recipe.dripper || c.recipe.method)) || '';
      if (d) dripCounts[d] = (dripCounts[d] || 0) + 1;
    }
    const topDripper = Object.entries(dripCounts).sort((a, b) => b[1] - a[1])[0]?.[0]
      || ((typeof read === 'function' && read().dripper) || 'OREA V4');

    const key = JSON.stringify([cups.length, avgRating, beansList.length, topDripper, document.documentElement.lang]);
    if (key !== lastSpecKey) {
      lastSpecKey = key;
      headerBox.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px;">
          <div>
            <div class="cv-serif" style="font-size:clamp(1.28rem,2.4vw,1.5rem);font-weight:600;color:var(--ink);">${L('我的咖啡', 'My Coffee')}</div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <button type="button" class="cv-hair-btn" id="cvJournalCafeBtn">${UI_ICONS.bean}<span>${L('店家紀錄', 'Café Log')}</span></button>
            <button type="button" class="cv-hair-btn" id="cvJournalReportBtn">${UI_ICONS.clock}<span>${L('月報', 'Report')}</span></button>
            <button type="button" class="cv-hair-btn" id="cvJournalInsightsBtn"><span>${L('洞察', 'Insights')}</span></button>
            <button type="button" class="cv-hair-btn" id="cvJournalPassportBtn"><span>${L('護照', 'Passport')}</span></button>
            <button type="button" class="cv-hair-btn" id="cvJournalCompareBtn">${UI_ICONS.compare}<span>${L('比較', 'Compare')}</span></button>
            <button type="button" class="cv-hair-btn accent" id="cvJournalAddCupBtn">${UI_ICONS.plus}<span>${L('補記', 'Log')}</span></button>
          </div>
        </div>
        <div class="cv-spec-bar cv-mono">
          <span class="cv-spec-stat"><strong>${completedCups.length}</strong>${L('已沖杯數', 'BREWS')}</span>
          <span class="cv-spec-sep">/</span>
          <span class="cv-spec-stat"><strong>${esc(avgRating)}</strong>${L('平均評分', 'AVG RATING')}</span>
          <span class="cv-spec-sep">/</span>
          <span class="cv-spec-stat"><strong>${beansList.length}</strong>${L('喝中豆數', 'ACTIVE BEANS')}</span>
          <span class="cv-spec-sep">/</span>
          <span class="cv-spec-stat"><strong>${esc(topDripper)}</strong>${L('常用濾杯', 'TOP BREWER')}</span>
        </div>
      `;
      const cafeBtn = document.getElementById('cvJournalCafeBtn');
      const repBtn = document.getElementById('cvJournalReportBtn');
      const insBtn = document.getElementById('cvJournalInsightsBtn');
      const passBtn = document.getElementById('cvJournalPassportBtn');
      const cmpBtn = document.getElementById('cvJournalCompareBtn');
      const addCupBtn = document.getElementById('cvJournalAddCupBtn');
      if (cafeBtn) cafeBtn.onclick = () => {
        if (window.CoffeeCafeLog && typeof window.CoffeeCafeLog.openDialog === 'function') {
          window.CoffeeCafeLog.openDialog();
        }
      };
      if (repBtn) repBtn.onclick = () => {
        if (window.CoffeeMonthlyReport && typeof window.CoffeeMonthlyReport.openReport === 'function') {
          window.CoffeeMonthlyReport.openReport();
        }
      };
      if (insBtn) insBtn.onclick = () => {
        if (window.CoffeeInsights && typeof window.CoffeeInsights.openDialog === 'function') {
          window.CoffeeInsights.openDialog();
        }
      };
      if (passBtn) passBtn.onclick = () => {
        if (window.CoffeePassport && typeof window.CoffeePassport.openDialog === 'function') {
          window.CoffeePassport.openDialog();
        }
      };
      if (cmpBtn) cmpBtn.onclick = () => {
        const wsRecTab = Array.from(document.querySelectorAll('#coffeeWorkspace .workspace-tabs button')).find(b => /沖煮紀錄|Brew journal/i.test(b.textContent || ''));
        if (wsRecTab && wsRecTab.getAttribute('aria-pressed') !== 'true' && !overviewActive) wsRecTab.click();
        document.getElementById('compare')?.click();
      };
      if (addCupBtn) addCupBtn.onclick = () => document.getElementById('addCupEntry')?.click();
    }

    // 在 #coffeeWorkspace .workspace-tabs 掛入「全部總覽」按鈕（桌機與平板橫向預設雙欄對照）
    const wsTabs = document.querySelector('#coffeeWorkspace .workspace-tabs');
    if (wsTabs) {
      let ovBtn = document.getElementById('cvWorkspaceOverviewTab');
      if (!ovBtn) {
        ovBtn = document.createElement('button');
        ovBtn.type = 'button';
        ovBtn.id = 'cvWorkspaceOverviewTab';
        ovBtn.setAttribute('data-coffee-user-text', 'true');
        wsTabs.prepend(ovBtn);
        ovBtn.onclick = () => {
          overviewActive = true;
          syncOverviewMode();
        };
        for (const subBtn of wsTabs.querySelectorAll('button:not(#cvWorkspaceOverviewTab)')) {
          subBtn.addEventListener('click', () => {
            overviewActive = false;
            syncOverviewMode(subBtn);
          });
        }
      }
      ovBtn.textContent = L('雙欄總覽', 'Overview');
      ovBtn.hidden = window.innerWidth < 768;
      syncOverviewMode();
    }
  }

  function syncOverviewMode(explicitSubBtn = null) {
    const historySec = document.getElementById('history');
    const ovBtn = document.getElementById('cvWorkspaceOverviewTab');
    const wsTabs = document.querySelector('#coffeeWorkspace .workspace-tabs');
    if (!historySec) return;
    const activeOverview = overviewActive && window.innerWidth >= 768;
    historySec.classList.toggle('cv-overview-active', activeOverview);
    const beanPane = document.querySelector('#coffeeWorkspace > div:nth-of-type(2)');
    const gearPane = document.querySelector('#coffeeWorkspace > div:nth-of-type(3)');
    const recordsPane = document.querySelector('#history > div:last-child');
    if (activeOverview) {
      if (beanPane) beanPane.hidden = false;
      if (gearPane) gearPane.hidden = true;
      if (recordsPane) recordsPane.hidden = false;
    }
    if (ovBtn) {
      ovBtn.setAttribute('aria-pressed', String(activeOverview));
      if (wsTabs) {
        const subBtns = Array.from(wsTabs.querySelectorAll('button:not(#cvWorkspaceOverviewTab)'));
        if (activeOverview) {
          for (const b of subBtns) b.setAttribute('aria-pressed', 'false');
        } else if (explicitSubBtn) {
          for (const b of subBtns) b.setAttribute('aria-pressed', String(b === explicitSubBtn));
        } else if (subBtns.length && !subBtns.some(b => b.getAttribute('aria-pressed') === 'true')) {
          subBtns[0].click();
        }
      }
    }
  }

  // =========================================================================
  // 8. 五角風味雷達圖 ＋ 烘焙產地小卡 ＋ 手札紀錄列
  // =========================================================================
  function buildRadarSvg(cupA, cupB = null, size = 128) {
    const cx = 75, cy = 78, maxR = 50;
    const axes = [
      { key: 'acidity', label: L('酸', 'Acid') },
      { key: 'sweetness', label: L('甜', 'Sweet') },
      { key: 'bitterness', label: L('苦', 'Bitter') },
      { key: 'body', label: L('醇', 'Body') },
      { key: 'rating', label: L('喜好', 'Like') }
    ];

    const getVal = (c, k) => {
      const raw = c && c[k];
      if (raw === null || raw === undefined || raw === '') return 0;
      const v = Number(raw);
      return Number.isFinite(v) && v >= 1 && v <= 5 ? v : 0;
    };

    const pt = (idx, val) => {
      const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / 5;
      const r = (val / 5) * maxR;
      return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
    };

    const rings = [1, 3, 5].map(level => {
      const pts = axes.map((_, i) => pt(i, level)).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="${level === 5 ? 'var(--rule-strong)' : 'var(--rule)'}" stroke-width="1"/>`;
    }).join('');

    const spokes = axes.map((a, i) => {
      const end = pt(i, 5);
      const labelPos = pt(i, 6.45).split(',');
      return `<line x1="${cx}" y1="${cy}" x2="${end.split(',')[0]}" y2="${end.split(',')[1]}" stroke="var(--rule)" stroke-width="1"/>
              <text x="${labelPos[0]}" y="${Number(labelPos[1]) + 3.5}" fill="var(--ink-2)" font-size="10" text-anchor="middle">${a.label}</text>`;
    }).join('');

    const countA = axes.filter(a => getVal(cupA, a.key) > 0).length;
    const polyA = countA >= 3 ? `<polygon points="${axes.map((a, i) => pt(i, getVal(cupA, a.key))).join(' ')}" fill="var(--accent)" fill-opacity="0.18" stroke="var(--accent)" stroke-width="1.8"/>` : '';
    const dotsA = axes.map((a, i) => {
      const val = getVal(cupA, a.key);
      if (val <= 0) return '';
      const [px, py] = pt(i, val).split(',');
      return `<circle cx="${px}" cy="${py}" r="${countA < 3 ? '3.8' : '2.5'}" fill="var(--accent)"/>`;
    }).join('');

    let polyBHtml = '';
    if (cupB) {
      const countB = axes.filter(a => getVal(cupB, a.key) > 0).length;
      const shapeB = countB >= 3 ? `<polygon points="${axes.map((a, i) => pt(i, getVal(cupB, a.key))).join(' ')}" fill="var(--cup-b)" fill-opacity="0.16" stroke="var(--cup-b)" stroke-width="1.6" stroke-dasharray="4 3"/>` : '';
      const dotsB = axes.map((a, i) => {
        const val = getVal(cupB, a.key);
        if (val <= 0) return '';
        const [px, py] = pt(i, val).split(',');
        return `<circle cx="${px}" cy="${py}" r="${countB < 3 ? '3.5' : '2.3'}" fill="var(--cup-b)"/>`;
      }).join('');
      polyBHtml = shapeB + dotsB;
    }

    const sparseNote = (countA < 3 && (!cupB || axes.filter(a => getVal(cupB, a.key) > 0).length < 3))
      ? `<text x="75" y="146" fill="var(--ink-3)" font-size="8.5" text-anchor="middle">${L('維度未滿 3 項，以點標示', '<3 axes rated (points)')}</text>`
      : '';

    return `<svg width="${size}" height="${size}" viewBox="0 0 150 150" style="display:block;margin:0 auto">
      ${rings}${spokes}${polyBHtml}
      ${polyA}
      ${dotsA}
      ${sparseNote}
    </svg>`;
  }

  function buildFlavorBarsHtml(cup) {
    const items = [
      [L('酸感', 'Acidity'), cup.acidity],
      [L('甜感', 'Sweetness'), cup.sweetness],
      [L('苦感', 'Bitterness'), cup.bitterness],
      [L('厚實度', 'Body'), cup.body],
      [L('喜歡程度', 'Enjoyment'), cup.rating]
    ];
    const has4Axis = ['acidity', 'sweetness', 'bitterness', 'body'].some(k => Number.isFinite(Number(cup[k])) && Number(cup[k]) >= 1);
    const barsHtml = items.map(([label, val]) => {
      const num = val !== null && val !== undefined && val !== '' && Number.isFinite(Number(val)) && Number(val) > 0
        ? Math.min(5, Math.round(Number(val)))
        : 0;
      let segs = '';
      for (let i = 1; i <= 5; i++) {
        segs += `<span class="cv-bar-seg ${i <= num ? 'on' : ''}"></span>`;
      }
      return `<div class="cv-bar-row"><span>${label}</span><div class="cv-bar-segments" title="${num || '—'} / 5">${segs}</div></div>`;
    }).join('');

    const unratedNote = has4Axis
      ? ''
      : `<div class="cv-radar-note">${L('四維風味尚未評分（可按編輯紀錄補充）', '4 flavor axes unrated (tap Edit entry to score)')}</div>`;
    return `<div class="cv-bars-list">${barsHtml}${unratedNote}</div>`;
  }

  function enhanceJournalEntries() {
    ensureJournalHeader();
    if (typeof db === 'undefined' || !Array.isArray(db.cups)) return;
    const entriesRoot = document.getElementById('entries');
    if (!entriesRoot) return;
    const searchInput = document.getElementById('search');
    const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
    const list = db.cups.filter(c => JSON.stringify(c).toLowerCase().includes(q));
    const en = isEn();
    const langKey = document.documentElement.lang;

    const existingEmpty = entriesRoot.querySelector('.cv-empty-state');
    if (!list.length) {
      if (!existingEmpty || existingEmpty.dataset.lang !== langKey) {
        if (existingEmpty) existingEmpty.remove();
        const emptyCard = document.createElement('div');
        emptyCard.className = 'cv-empty-state';
        emptyCard.dataset.lang = langKey;
        emptyCard.setAttribute('data-coffee-user-text', 'true');
        emptyCard.textContent = q
          ? L('找不到符合條件的沖煮紀錄。', 'No matching brew entries found.')
          : L('尚未記錄沖煮日記。沖完一杯或點上方「補記」開始累積你的風味庫。', 'No brews logged yet. Finish a brew or tap Log above to start your journal.');
        entriesRoot.append(emptyCard);
      }
      return;
    } else if (existingEmpty) {
      existingEmpty.remove();
    }

    Array.from(entriesRoot.children).forEach((card, idx) => {
      const cup = card.dataset.cupId ? db.cups.find(c => c.id === card.dataset.cupId) : list[idx];
      if (!cup) return;

      let rawInfoP = card.querySelector('p.cv-raw-hidden');
      const smallEl = card.querySelector('small');
      if (!rawInfoP && smallEl && smallEl.nextElementSibling && smallEl.nextElementSibling.tagName === 'P' && !smallEl.nextElementSibling.hasAttribute('data-coffee-user-text')) {
        rawInfoP = smallEl.nextElementSibling;
        rawInfoP.classList.add('cv-raw-hidden');
      }
      let chipsRow = card.querySelector('.cv-cup-chips');
      if (!chipsRow || chipsRow.dataset.lang !== langKey) {
        if (chipsRow) chipsRow.remove();
        chipsRow = document.createElement('div');
        chipsRow.className = 'cv-cup-chips';
        chipsRow.dataset.lang = langKey;
        chipsRow.setAttribute('data-coffee-user-text', 'true');
        const r = cup.recipe || {};
        const sum = typeof m === 'function' ? m(r) : { water: 0 };
        const dur = typeof fmt === 'function' ? fmt((Number(cup.seconds) || 0) * 1000) : `${cup.seconds || 0}s`;
        const specs = [];
        if (r.bean) specs.push(`<span class="cv-cup-inline-spec">${UI_ICONS.bean}<span>${esc(r.bean)}</span></span>`);
        if (r.dripper || r.method) specs.push(`<span class="cv-cup-inline-spec">${UI_ICONS.dripper}<span>${esc(r.dripper || r.method)}</span></span>`);
        const actualW = Number(cup.actualWater);
        const waterDisp = (Number.isFinite(actualW) && actualW > 0 && Math.abs(actualW - Number(sum.water)) > 0.05)
          ? L(`實注 ${actualW}g（計畫 ${sum.water}g）`, `${actualW}g actual (${sum.water}g plan)`)
          : `${esc(sum.water)}g`;
        specs.push(`<span class="cv-cup-inline-spec cv-mono">${esc(r.dose)}g / ${waterDisp}</span>`);
        if (typeof db !== 'undefined' && db.beanCatalog && Array.isArray(db.beanCatalog.items) && r.bean && Number(r.dose) > 0) {
          const bm = db.beanCatalog.items.find(x => x && (x.id === r.beanId || x.bean === r.bean));
          if (bm && Number(bm.bagPrice) > 0 && Number(bm.bagWeight) > 0) {
            const cCost = Math.round((Number(bm.bagPrice) / Number(bm.bagWeight)) * Number(r.dose));
            specs.push(`<span class="cv-cup-inline-spec cv-mono">${cup.incomplete ? L(`約 $${cCost}（未扣豆）`, `~$${cCost} (not deducted)`) : L(`約 $${cCost}`, `~$${cCost}`)}</span>`);
          }
        }
        specs.push(`<span class="cv-cup-inline-spec cv-mono">${esc(r.temp)}°C · ${esc(dur)}</span>`);
        const ratingMeta = [
          Number(cup.rating) > 0 ? `${esc(cup.rating)}/5` : L('未評分', 'Unrated'),
          cup.strength ? esc(cup.strength) : ''
        ].filter(Boolean).join(' · ');
        specs.push(`<span class="cv-cup-inline-spec accent cv-mono">${UI_ICONS.starFilled}<span>${ratingMeta}</span></span>`);
        chipsRow.innerHTML = specs.join('<span style="opacity:0.4">·</span>');
        if (smallEl) smallEl.after(chipsRow);
        else card.prepend(chipsRow);
      }

      let radarBox = card.querySelector('.cv-radar-box');
      if (!radarBox || radarBox.dataset.lang !== langKey) {
        if (radarBox) radarBox.remove();
        radarBox = document.createElement('div');
        radarBox.className = 'cv-radar-box';
        radarBox.dataset.lang = langKey;
        radarBox.setAttribute('data-coffee-user-text', 'true');
        radarBox.innerHTML = buildRadarSvg(cup) + buildFlavorBarsHtml(cup);
        const detailsEl = card.querySelector('details');
        if (detailsEl) detailsEl.before(radarBox);
        else card.append(radarBox);
      }

      let actionRow = card.querySelector('.cv-card-actions');
      if (!actionRow || actionRow.dataset.lang !== langKey) {
        if (!actionRow) {
          actionRow = document.createElement('div');
          actionRow.className = 'cv-card-actions';
          actionRow.setAttribute('data-coffee-user-text', 'true');
        }
        actionRow.dataset.lang = langKey;
        const bar = card.querySelector('.ws-cup-bar');
        const directDel = Array.from(card.children).find(el => el.tagName === 'BUTTON');
        if (bar) {
          for (const b of Array.from(bar.querySelectorAll('button'))) {
            const orig = (b.dataset.cvOrigText || b.textContent || '').trim();
            if (!b.dataset.cvOrigText && orig) b.dataset.cvOrigText = orig;
            if (/補填|Add tasting/i.test(orig)) setBtnIcon(b, 'star', en ? 'Add tasting' : '補填評價', en ? 'Add tasting notes' : '補填品飲評價');
            else if (/品飲|Tasting/i.test(orig)) setBtnIcon(b, 'star', en ? 'Tasting' : '品飲評價', en ? 'Edit tasting notes' : '編輯品飲評價');
            else if (/改參數|Params/i.test(orig)) setBtnIcon(b, 'sliders', en ? 'Params' : '改參數', en ? 'Edit brew parameters' : '修正本次沖煮參數');
            else if (/編輯|Edit/i.test(orig)) setBtnIcon(b, 'edit', en ? 'Edit' : '編輯', en ? 'Edit entry' : '編輯紀錄');
            else if (/分享|Share/i.test(orig)) setBtnIcon(b, 'share', en ? 'Share' : '分享', en ? 'Share card' : '產生分享卡');
            else if (/另存|Save as/i.test(orig)) setBtnIcon(b, 'bookmark', en ? 'Save' : '另存', en ? 'Save as recipe' : '另存為配方');
            actionRow.append(b);
          }
          bar.remove();
        } else {
          for (const b of actionRow.querySelectorAll('button')) {
            const orig = (b.dataset.cvOrigText || '').trim();
            if (/補填|Add tasting/i.test(orig)) setBtnIcon(b, 'star', en ? 'Add tasting' : '補填評價', en ? 'Add tasting notes' : '補填品飲評價');
            else if (/品飲|Tasting/i.test(orig)) setBtnIcon(b, 'star', en ? 'Tasting' : '品飲評價', en ? 'Edit tasting notes' : '編輯品飲評價');
            else if (/改參數|Params/i.test(orig)) setBtnIcon(b, 'sliders', en ? 'Params' : '改參數', en ? 'Edit brew parameters' : '修正本次沖煮參數');
            else if (/編輯|Edit/i.test(orig)) setBtnIcon(b, 'edit', en ? 'Edit' : '編輯', en ? 'Edit entry' : '編輯紀錄');
            else if (/分享|Share/i.test(orig)) setBtnIcon(b, 'share', en ? 'Share' : '分享', en ? 'Share card' : '產生分享卡');
            else if (/另存|Save as/i.test(orig)) setBtnIcon(b, 'bookmark', en ? 'Save' : '另存', en ? 'Save as recipe' : '另存為配方');
            else if (b.classList.contains('cv-icon-danger')) setBtnIcon(b, 'trash', '', en ? 'Delete entry' : '刪除紀錄', true);
          }
        }
        if (directDel) {
          directDel.dataset.cvOrigText = directDel.textContent || '';
          directDel.classList.add('cv-icon-danger');
          setBtnIcon(directDel, 'trash', '', en ? 'Delete entry' : '刪除紀錄', true);
          actionRow.append(directDel);
        }
        card.append(actionRow);
      }
    });
  }

  function enhanceBeanCatalogDots() {
    ensureJournalHeader();
    const ws = document.getElementById('coffeeWorkspace');
    if (!ws || typeof db === 'undefined' || !db.beanCatalog || !Array.isArray(db.beanCatalog.items)) return;
    const beanPanel = ws.querySelector(':scope > div:nth-of-type(2)');
    if (!beanPanel) return;
    const en = isEn();
    const langKey = document.documentElement.lang;

    // 打包豆庫上方按鈕在同一列，不撐滿整個欄位寬度
    let btnWrap = beanPanel.querySelector(':scope > .cv-bean-actions-wrap');
    if (!btnWrap) {
      const topBtns = Array.from(beanPanel.querySelectorAll(':scope > button'));
      if (topBtns.length) {
        btnWrap = document.createElement('div');
        btnWrap.className = 'cv-bean-actions-wrap';
        btnWrap.style.cssText = 'display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:4px;';
        btnWrap.setAttribute('data-coffee-user-text', 'true');
        const btnGroup = document.createElement('div');
        btnGroup.style.cssText = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;';
        for (const b of topBtns) {
          b.style.width = 'auto';
          b.style.margin = '0';
          btnGroup.append(b);
        }
        btnWrap.append(btnGroup);
        beanPanel.prepend(btnWrap);
      }
    }

    const beanBoxes = Array.from(beanPanel.querySelectorAll('.ws-bean-list > article.box, :scope > article.box'));
    const beans = db.beanCatalog.items;
    beanBoxes.forEach((box, idx) => {
      const b = box.dataset.beanId ? beans.find(x => x.id === box.dataset.beanId) : beans[idx];
      if (!b) return;
      box.classList.add('cv-roaster-card');
      box.style.setProperty('--roast-stripe', roastStripeColor(b.roast));

      if (!box.querySelector('.cv-bean-roast-row')) {
        const dots = roastDotsCount(b.roast);
        if (dots > 0) {
          let dotsHtml = '';
          for (let i = 1; i <= 5; i++) dotsHtml += `<span class="cv-roast-dot ${i <= dots ? 'filled' : ''}"></span>`;
          const row = document.createElement('div');
          row.className = 'cv-bean-roast-row cv-specs-line';
          row.style.marginTop = '6px';
          row.style.paddingTop = '6px';
          row.setAttribute('data-coffee-user-text', 'true');
          row.innerHTML = `<span class="cv-spec-item"><span class="cv-roast-dots">${dotsHtml}</span><span>${esc(b.roast)}</span></span>`;
          const metaP = box.querySelector('p');
          if (metaP) metaP.after(row);
        }
      }
      let actionRow = box.querySelector('.cv-card-actions');
      if (!actionRow || actionRow.dataset.lang !== langKey) {
        if (!actionRow) {
          actionRow = document.createElement('div');
          actionRow.className = 'cv-card-actions';
          actionRow.setAttribute('data-coffee-user-text', 'true');
          for (const btn of Array.from(box.querySelectorAll(':scope > button'))) {
            btn.dataset.cvOrigText = (btn.textContent || '').trim();
            actionRow.append(btn);
          }
          box.append(actionRow);
        }
        actionRow.dataset.lang = langKey;
        for (const btn of actionRow.querySelectorAll('button')) {
          const orig = (btn.dataset.cvOrigText || btn.textContent || '').trim();
          if (/編輯|Edit/i.test(orig)) setBtnIcon(btn, 'edit', en ? 'Edit' : '編輯', en ? 'Edit coffee' : '編輯咖啡豆');
          else if (/再喝一包|Brew again|啟用|Activate/i.test(orig)) setBtnIcon(btn, 'unarchive', en ? 'Brew again' : '再喝一包', en ? 'Move back to Active' : '放回喝中清單');
          else if (/喝完了|Finished|封存|Archive/i.test(orig)) setBtnIcon(btn, 'archive', en ? 'Finished' : '喝完了', en ? 'Move to Finished beans' : '移至沖完的咖啡');
        }
      }
    });
  }

  function enhanceComparisonRadar() {
    const comp = document.getElementById('comparison');
    if (!comp || !comp.querySelector('table')) return;
    const oldWrap = comp.querySelector('.cv-compare-radar');
    if (oldWrap) oldWrap.remove();
    if (typeof chosen === 'undefined' || chosen.size !== 2 || typeof db === 'undefined') return;
    const cups = [...chosen].map(id => db.cups.find(c => c.id === id)).filter(Boolean);
    if (cups.length !== 2) return;

    const wrap = document.createElement('div');
    wrap.className = 'cv-chart-card cv-compare-radar';
    wrap.setAttribute('data-coffee-user-text', 'true');
    wrap.style.textAlign = 'center';
    wrap.innerHTML = `
      <div class="cv-chart-title" style="justify-content:center;margin-bottom:8px">
        <span>${L('雙杯五維風味疊圖比較', 'Dual-Cup Flavor Radar Comparison')}</span>
      </div>
      ${buildRadarSvg(cups[0], cups[1], 190)}
      <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px 18px;font-size:12.5px;color:var(--ink-2);margin-top:8px">
        <span style="color:var(--accent)">━━ ${L('第一杯：', 'Cup 1: ')}${esc(cups[0].recipe.name)}</span>
        <span style="color:var(--cup-b)">┅┅ ${L('第二杯：', 'Cup 2: ')}${esc(cups[1].recipe.name)}</span>
      </div>
    `;
    comp.prepend(wrap);
  }

  // =========================================================================
  // 9. 掛載與生命週期綁定
  // =========================================================================
  function initVisualUI() {
    applyTheme(currentTheme, false);
    ensureHeaderLayout();
    ensureSettingsThemeBox();
    updateSyncPill();
    enhanceCompactButtons();
    renderStudioView();
    renderRecipeWaterChart();
    renderActiveBrewGauge();
    enhanceJournalEntries();
    enhanceBeanCatalogDots();

    if (typeof window.logs === 'function' && !window.logs._cvWrapped) {
      const origLogs = window.logs;
      const wrappedLogs = function (...args) {
        const res = origLogs.apply(this, args);
        enhanceCompactButtons();
        enhanceJournalEntries();
        enhanceBeanCatalogDots();
        return res;
      };
      wrappedLogs._cvWrapped = true;
      window.logs = wrappedLogs;
    }

    const compareBtn = document.getElementById('compare');
    if (compareBtn && !compareBtn._cvWrapped) {
      const origCompare = compareBtn.onclick;
      compareBtn.onclick = function (e) {
        if (origCompare) origCompare.call(this, e);
        enhanceComparisonRadar();
      };
      compareBtn._cvWrapped = true;
    }

    let repairingHeader = false;
    const headerBar = document.getElementById('cvHeaderBar');
    if (headerBar) {
      new MutationObserver(() => {
        if (repairingHeader) return;
        const broken = document.getElementById('coffeeAppHeader') ||
          !headerBar.contains(document.querySelector('h1')) ||
          (document.getElementById('coffeeLanguageSwitch') && !headerBar.querySelector('#coffeeLanguageSwitch'));
        if (broken) {
          repairingHeader = true;
          try {
            ensureHeaderLayout();
          } finally {
            queueMicrotask(() => { repairingHeader = false; });
          }
        }
      }).observe(headerBar, { childList: true, subtree: true });
    }

    const wsBeanPanel = document.querySelector('#coffeeWorkspace > div:nth-of-type(2)');
    if (wsBeanPanel) {
      new MutationObserver(() => {
        enhanceCompactButtons();
        enhanceBeanCatalogDots();
      }).observe(wsBeanPanel, { childList: true });
    }

    window.addEventListener('resize', () => {
      const ovBtn = document.getElementById('cvWorkspaceOverviewTab');
      if (ovBtn) ovBtn.hidden = window.innerWidth < 768;
      syncOverviewMode();
    });

    if (typeof window.addEventListener === 'function') {
      window.addEventListener('coffee-grinder-change', () => {
        renderStudioView(true);
      });
      window.addEventListener('coffee-tab-change', e => {
        const d = e && e.detail;
        if (!d) return;
        if (d.raw === 'brew-edit') {
          setStudioEditorExpanded(true, false);
        } else if (d.id === 'brew') {
          setStudioEditorExpanded(false, false);
          renderStudioView(true);
        }
      });
    }
    if (typeof location !== 'undefined' && location.hash === '#brew-edit') {
      setStudioEditorExpanded(true, false);
    }
    if (window.CoffeeRecipeVersions && typeof window.CoffeeRecipeVersions.renderEditDraftBanner === 'function') {
      window.CoffeeRecipeVersions.renderEditDraftBanner();
    }

    let lastLang = document.documentElement.lang;
    new MutationObserver(() => {
      if (document.documentElement.lang !== lastLang) {
        lastLang = document.documentElement.lang;
        updateThemeButton();
        refreshThemePickers();
        if (themeDialog && themeDialog.open) openThemeDialog();
        updateSyncPill();
        enhanceCompactButtons();
        renderStudioView(true);
        renderRecipeWaterChart();
        renderActiveBrewGauge();
        enhanceJournalEntries();
        enhanceBeanCatalogDots();
        if (document.querySelector('#comparison .cv-compare-radar')) enhanceComparisonRadar();
      }
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

    let uiRefreshQueued = false;
    function scheduleVisualSync() {
      if (uiRefreshQueued) return;
      uiRefreshQueued = true;
      requestAnimationFrame(() => {
        uiRefreshQueued = false;
        updateSyncPill();
        enhanceCompactButtons();
        renderStudioView();
        renderRecipeWaterChart();
        renderActiveBrewGauge();
      });
    }
    window.CoffeeScheduleVisualSync = scheduleVisualSync;
    for (const ev of ['input', 'change', 'click']) {
      document.addEventListener(ev, scheduleVisualSync, { passive: true });
    }
    // 僅於沖煮計時中啟用 250ms 高頻重繪，閒置時降至極低耗電心跳
    setInterval(() => {
      const isBrewRunning = (typeof running !== 'undefined' && running);
      if (isBrewRunning) {
        renderActiveBrewGauge();
        renderStudioView();
      }
    }, 250);
    setInterval(() => {
      updateSyncPill();
      if (typeof run !== 'undefined' && run) renderActiveBrewGauge();
    }, 2500);

    document.documentElement.classList.remove('cv-booting');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initVisualUI);
  } else {
    initVisualUI();
  }
})();
