// coffee-visual-ui.js
// 一隅・咖啡角｜雙主題器物手札系統：Sumi Dark (深夜吧台) × Washi Light (和紙手札)
// 非破壞式結構升級：對齊美術樣張排版骨架，100% 保留既有資料模型、雲端同步、測試與核心邏輯

(function () {
  'use strict';

  function parseRecommendedGrindMidpoint(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return '';

    const parseC5Clicks = token => {
      const m = String(token || '').trim().match(/^(?:(\d+)\s*([圈r])\s*)?(\d+)(?:\.(\d))?$/i);
      if (!m) return null;
      const rot = m[1] !== undefined ? Number(m[1]) : 0;
      const num = Number(m[3]);
      const sub = m[4] !== undefined ? Math.min(2, Math.max(0, Number(m[4]))) : 0;
      return { clicks: rot * 48 + num * 3 + sub };
    };
    const fmtC5Clicks = (clicks, useEn) => {
      const c = Math.max(0, Math.floor(clicks));
      const r = Math.floor(c / 48);
      const rem = c % 48;
      const n = Math.floor(rem / 3);
      const s = rem % 3;
      const sep = useEn ? 'r ' : '圈';
      return `${r > 0 ? r + sep : ''}${n}${s ? '.' + s : ''}`;
    };

    // 1. Rotation range (at least one side has 圈 or r), e.g. "1圈3.2 ～ 1圈6.2", "14.2 ～ 1圈5.2", "1r 3.2 to 1r 6.2"
    const rotRangeRe = /(\d+\s*[圈r]\s*\d+(?:\.\d)?|\d+(?:\.\d)?)\s*(?:[～~\-–—]|to)\s*(\d+\s*[圈r]\s*\d+(?:\.\d)?|\d+(?:\.\d)?)/i;
    const rotMatch = text.match(rotRangeRe);
    if (rotMatch && (/[圈r]/i.test(rotMatch[1]) || /[圈r]/i.test(rotMatch[2]))) {
      const a = parseC5Clicks(rotMatch[1]);
      const b = parseC5Clicks(rotMatch[2]);
      if (a && b) {
        const useEn = /r/i.test(rotMatch[1]) || /r/i.test(rotMatch[2]);
        return fmtC5Clicks(Math.floor((a.clicks + b.clicks) / 2), useEn);
      }
    }

    // 2. Three-part dot range (1Zpresso X-Ultra / Q Air), e.g. "1.5.0–1.7.0"
    const dot3RangeRe = /(\d+)\.(\d+)\.(\d+)\s*(?:[～~\-–—]|to)\s*(\d+)\.(\d+)\.(\d+)/i;
    const dot3Match = text.match(dot3RangeRe);
    if (dot3Match) {
      const r1 = Number(dot3Match[1]), n1 = Number(dot3Match[2]), s1 = Number(dot3Match[3]);
      const r2 = Number(dot3Match[4]), n2 = Number(dot3Match[5]), s2 = Number(dot3Match[6]);
      const isQAir = /q\s*air|q2/i.test(text) || ((n1 >= 6 || n2 >= 6) && s1 <= 2 && s2 <= 2);
      const perRot = isQAir ? 30 : 60;
      const perNum = isQAir ? 3 : 10;
      const mid = Math.floor((r1 * perRot + n1 * perNum + s1 + r2 * perRot + n2 * perNum + s2) / 2);
      return `${Math.floor(mid / perRot)}.${Math.floor((mid % perRot) / perNum)}.${mid % perNum}`;
    }

    // 3. Decimal or integer range, e.g. "4.2–5.0", "18–22"
    const numRangeRe = /(?<![A-Za-z])(\d+(?:\.\d+)?)\s*(?:[～~\-–—]|to)\s*(\d+(?:\.\d+)?)(?![A-Za-z])/i;
    const numMatch = text.match(numRangeRe);
    if (numMatch) {
      const loStr = numMatch[1];
      const hiStr = numMatch[2];
      const lo = Number(loStr);
      const hi = Number(hiStr);
      if (Number.isFinite(lo) && Number.isFinite(hi)) {
        const hasDec = loStr.includes('.') || hiStr.includes('.');
        const mid = (lo + hi) / 2;
        if (hasDec) {
          const decLen = Math.min(2, Math.max(
            loStr.includes('.') ? loStr.split('.')[1].length : 0,
            hiStr.includes('.') ? hiStr.split('.')[1].length : 0
          ));
          const factor = Math.pow(10, decLen);
          const rounded = Math.round(mid * factor) / factor;
          return Number.isInteger(rounded) ? `${rounded}.0` : String(rounded);
        }
        return String(Math.round(mid));
      }
    }

    // 4. Single dial value fallback
    const singleRot = text.match(/(\d+\s*[圈r]\s*\d+(?:\.\d)?)/i);
    if (singleRot) return singleRot[1].replace(/\s+/g, singleRot[1].includes('圈') ? '' : ' ').trim();
    const singleDot3 = text.match(/(\d+\.\d+\.\d+)/);
    if (singleDot3) return singleDot3[1];
    const singleNum = text.match(/(?:刻度|dial|clicks?)\s*(\d+(?:\.\d+)?)/i);
    if (singleNum) return singleNum[1];
    return '';
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { parseRecommendedGrindMidpoint };
  }
  if (typeof window !== 'undefined') {
    window.CoffeeParseGrindMidpoint = parseRecommendedGrindMidpoint;
  }

  if (typeof document === 'undefined' || document.getElementById('coffeeVisualUILoaded')) return;

  const marker = document.createElement('meta');
  marker.id = 'coffeeVisualUILoaded';
  document.head.append(marker);

  const THEME_KEY = 'yiyu-coffee-theme';
  const CLASSIC_BADGE_KEY = 'yiyu-coffee-classic-badges';
  const hasClassicBadges = () => {
    try { return localStorage.getItem(CLASSIC_BADGE_KEY) === '1'; } catch (_) { return false; }
  };
  const THEME_LIST = [
    // 6 Flagship Themes
    { id: 'sumi', tier: 'flagship', mode: 'dark', zh: '深夜吧台', en: 'Sumi Dark', descZh: '炭墨深色 · 琥珀金', descEn: 'Charcoal dark · warm amber', bg: '#11100F', surface: '#171513', ink: '#EFEAE1', accent: '#C88A4B' },
    { id: 'washi', tier: 'flagship', mode: 'light', zh: '和紙手札', en: 'Washi Light', descZh: '溫潤米紙 · 陶土棕', descEn: 'Warm paper · terracotta', bg: '#F3EEE4', surface: '#EBE4D6', ink: '#1D1A17', accent: '#A6542B' },
    { id: 'ocean', tier: 'flagship', mode: 'dark', zh: '遠洋夜海', en: 'Ocean Mist', descZh: '深海靜謐 · 霧藍光澤', descEn: 'Midnight slate · misty blue', bg: '#0E151D', surface: '#141E29', ink: '#E6EFF6', accent: '#6EB2D4' },
    { id: 'matcha', tier: 'flagship', mode: 'light', zh: '宇治抹茶', en: 'Matcha Paper', descZh: '宇治淺紙 · 焙茶深綠', descEn: 'Matcha paper · tea green', bg: '#EFF3EC', surface: '#E3EAE0', ink: '#1B241C', accent: '#47734B' },
    { id: 'cocoa', tier: 'flagship', mode: 'dark', zh: '深焙可可', en: 'Cocoa Roast', descZh: '深焙可可 · 暖杏蜜桃', descEn: 'Roasted cocoa · soft peach', bg: '#271C19', surface: '#55423D', ink: '#FFFFFE', accent: '#FFC0AD', secondary: '#FFF3EC' },
    { id: 'sakura', tier: 'flagship', mode: 'light', zh: '櫻花拿鐵', en: 'Sakura Latte', descZh: '柔霧櫻粉 · 莓果玫瑰', descEn: 'Soft sakura · berry rose', bg: '#FBF1F3', surface: '#F4E4E8', ink: '#2B1A20', accent: '#B84A6E' },
    // 6 Secondary Themes
    { id: 'nightrose', tier: 'more', mode: 'dark', zh: '夜櫻星藍', en: 'Night Rose', descZh: '靜謐靛藍 · 柔粉玫瑰', descEn: 'Deep indigo · soft rose', bg: '#232946', surface: '#2C3357', ink: '#FFFFFE', accent: '#EEBBC3', secondary: '#B8C1EC' },
    { id: 'mocha', tier: 'more', mode: 'light', zh: '摩卡奶油', en: 'Mocha Cream', descZh: '奶油柔黃 · 摩卡慕斯', descEn: 'Butter cream · mocha mousse', bg: '#EFEDB6', surface: '#F6F5D4', ink: '#36251D', accent: '#A47864' },
    { id: 'dusk', tier: 'more', mode: 'light', zh: '暮色蜜桃', en: 'Peach Dusk', descZh: '粉瓷暖杏 · 暮藍蜜桃', descEn: 'Blush cream · peach & slate', bg: '#FFF2EF', surface: '#FFDBB6', ink: '#262D42', accent: '#5D688A', secondary: '#F7A5A5' },
    { id: 'mint', tier: 'more', mode: 'light', zh: '薄荷朱紅', en: 'Mint Pop', descZh: '薄荷青底 · 朱紅按鈕 · 深焙線條', descEn: 'Mint aqua · crimson accent · espresso lines', bg: '#A8DBD9', surface: '#C4E8E6', ink: '#2E1503', accent: '#FF0000' },
    { id: 'current', tier: 'more', mode: 'light', zh: '暖陽柑橘', en: 'Sunlit Citrus', descZh: '明亮陽光橘 · 黑白高對比海報框', descEn: 'Bright citrus orange · crisp monochrome frames', bg: '#FF6B1A', surface: '#FFFFFF', ink: '#111418', accent: '#FF6B1A', secondary: '#0D5BB5' },
    { id: 'encore', tier: 'more', mode: 'dark', zh: '午夜深藍', en: 'Midnight Indigo', descZh: '深海午夜藍 · 暖金點綴 · 沉靜夜讀', descEn: 'Deep midnight indigo · warm gold accents', bg: '#091B4C', surface: '#102868', ink: '#FFFFFF', accent: '#FFD600', secondary: '#38BDF8' }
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
    fontLink.href = 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600;700&family=Noto+Serif+TC:wght@500;600&display=swap';
    document.head.append(fontLink);
  }

  if (!document.querySelector('link[href*="coffee-visual-ui.css"]')) {
    const cssLink = document.createElement('link');
    cssLink.id = 'coffeeSchemeCOledStyle';
    cssLink.rel = 'stylesheet';
    cssLink.href = './coffee-visual-ui.css?v=26';
    document.head.append(cssLink);
  }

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

  const ROAST_EN = {
    '淺焙': 'Light',
    '中淺焙': 'Medium-light',
    '中焙': 'Medium',
    '中深焙': 'Medium-dark',
    '深焙': 'Dark'
  };
  const STRENGTH_EN = {
    '剛好': 'Just right',
    '太淡': 'Too weak',
    '太濃': 'Too strong'
  };
  const fmtRoast = v => (isEn() ? (ROAST_EN[v] || v) : v);
  const fmtStrength = v => (isEn() ? (STRENGTH_EN[v] || v) : v);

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

  function buildThemeCardButton(t, en) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cv-theme-card';
    btn.setAttribute('aria-pressed', String(currentTheme === t.id));
    btn.setAttribute('data-coffee-user-text', 'true');
    const modeBadge = t.mode === 'light' ? (en ? 'Light' : '淺色') : (en ? 'Dark' : '深色');
    const checkMark = currentTheme === t.id ? ' ✓' : '';
    const showBadge = hasClassicBadges() && (t.id === 'current' || t.id === 'encore');
    btn.innerHTML = `
      <span class="cv-theme-preview" style="background:${t.bg}" aria-hidden="true">
        <span class="cv-theme-preview-bar" style="background:${t.surface}"></span>
        ${showBadge ? `<span class="cv-theme-preview-logo">${getBrandLogoSvg(t.id)}</span>` : ''}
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
    return btn;
  }

  function renderThemeSwatchGrid(container) {
    if (!container) return;
    const en = isEn();
    const prevMore = container.querySelector('details.cv-theme-more');
    const wasMoreOpen = prevMore ? prevMore.open : false;
    container.replaceChildren();

    const flagshipList = THEME_LIST.filter(t => t.tier === 'flagship');
    const moreList = THEME_LIST.filter(t => t.tier !== 'flagship');

    const flagLabel = document.createElement('div');
    flagLabel.className = 'cv-theme-section-label';
    flagLabel.textContent = en ? 'FLAGSHIP THEMES (6)' : '旗艦精選主題（6 款）';
    container.append(flagLabel);

    for (const t of flagshipList) {
      container.append(buildThemeCardButton(t, en));
    }

    if (moreList.length) {
      const moreDetails = document.createElement('details');
      moreDetails.className = 'cv-theme-more';
      const activeInMore = moreList.some(t => t.id === currentTheme);
      if (wasMoreOpen || activeInMore) moreDetails.open = true;

      const summary = document.createElement('summary');
      summary.textContent = en ? `More Themes (${moreList.length})` : `更多主題（${moreList.length} 款）`;
      const moreGrid = document.createElement('div');
      moreGrid.className = 'cv-theme-more-grid';
      for (const t of moreList) {
        moreGrid.append(buildThemeCardButton(t, en));
      }
      moreDetails.append(summary, moreGrid);
      container.append(moreDetails);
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
    ensureSettingsGroupedCards();
  }

  function ensureSettingsGroupedCards() {
    const settingsSec = document.getElementById('settings');
    if (!settingsSec) return;

    // 1. Backup & Export Card (#cvSettingsBackupCard)
    let backupCard = document.getElementById('cvSettingsBackupCard');
    if (!backupCard) {
      backupCard = document.createElement('article');
      backupCard.id = 'cvSettingsBackupCard';
      backupCard.className = 'box cv-settings-group-card';
      backupCard.setAttribute('data-coffee-user-text', 'true');
      const bTitle = document.createElement('h3');
      bTitle.id = 'cvSettingsBackupTitle';
      const bRow = document.createElement('div');
      bRow.className = 'cv-settings-btn-row';
      backupCard.append(bTitle, bRow);

      const themeBox = document.getElementById('cvSettingsThemeBox');
      const cloudBox = document.getElementById('cloudSyncBox');
      if (themeBox && themeBox.parentElement === settingsSec) themeBox.after(backupCard);
      else if (cloudBox && cloudBox.parentElement === settingsSec) cloudBox.after(backupCard);
      else settingsSec.append(backupCard);
    }
    const backupTitle = document.getElementById('cvSettingsBackupTitle');
    if (backupTitle) backupTitle.textContent = L('資料備份與匯出', 'Backup & Export');
    const bRow = backupCard.querySelector('.cv-settings-btn-row');
    const uploadEl = document.getElementById('upload');
    const backupHint = uploadEl && uploadEl.nextElementSibling && uploadEl.nextElementSibling.tagName === 'P' && uploadEl.nextElementSibling.parentElement === settingsSec
      ? uploadEl.nextElementSibling
      : null;
    for (const id of ['exportJSON', 'exportCSV', 'importJSON']) {
      const btn = document.getElementById(id);
      if (btn && bRow && btn.parentElement !== bRow) bRow.append(btn);
    }
    if (uploadEl && uploadEl.parentElement !== backupCard) backupCard.append(uploadEl);
    if (backupHint && backupHint.parentElement !== backupCard) backupCard.append(backupHint);

    // 2. Preferences & Help Card (#cvSettingsPrefsCard)
    let prefsCard = document.getElementById('cvSettingsPrefsCard');
    if (!prefsCard) {
      prefsCard = document.createElement('article');
      prefsCard.id = 'cvSettingsPrefsCard';
      prefsCard.className = 'box cv-settings-group-card';
      prefsCard.setAttribute('data-coffee-user-text', 'true');
      const pTitle = document.createElement('h3');
      pTitle.id = 'cvSettingsPrefsTitle';
      prefsCard.append(pTitle);
      backupCard.after(prefsCard);
    }
    const prefsTitle = document.getElementById('cvSettingsPrefsTitle');
    if (prefsTitle) prefsTitle.textContent = L('沖煮偏好與說明', 'Preferences & Help');

    const soundEl = document.getElementById('sound');
    const soundLbl = soundEl ? soundEl.closest('label') : null;
    if (soundLbl && soundLbl.parentElement === settingsSec) prefsCard.append(soundLbl);

    const wakeBtn = document.getElementById('wake');
    if (wakeBtn && wakeBtn.parentElement === settingsSec) prefsCard.append(wakeBtn);

    const wakeInfo = document.getElementById('wakeInfo');
    if (wakeInfo && wakeInfo.parentElement === settingsSec) prefsCard.append(wakeInfo);

    const directDetails = Array.from(settingsSec.children).find(el => el.tagName === 'DETAILS');
    if (directDetails) prefsCard.append(directDetails);

    const whatsNewBtn = document.getElementById('openWhatsNewBtn');
    if (whatsNewBtn && whatsNewBtn.parentElement === settingsSec) prefsCard.append(whatsNewBtn);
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
    if (hasClassicBadges() && themeId === 'current') {
      return `<svg viewBox="0 0 24 24" fill="none"><rect x="1" y="1" width="22" height="22" rx="5" fill="#FF6214" stroke="#111418" stroke-width="1.4"/><path d="M4.8 10.5C6.2 7.2 9.4 6.6 12 9.1C14.6 11.6 17.8 11 19.2 7.7" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/><path d="M16.4 7.3L19.6 7.1L19.4 10.3" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M19.2 13.5C17.8 16.8 14.6 17.4 12 14.9C9.4 12.4 6.2 13 4.8 16.3" stroke="#111418" stroke-width="2.2" stroke-linecap="round"/><path d="M7.6 16.7L4.4 16.9L4.6 13.7" stroke="#111418" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }
    if (hasClassicBadges() && themeId === 'encore') {
      return `<svg viewBox="0 0 24 24" fill="none"><rect x="1" y="1" width="22" height="22" rx="5" fill="#0B1E4A" stroke="#38BDF8" stroke-width="1.2"/><rect x="9.6" y="2.8" width="3.4" height="18.4" rx="1.7" transform="rotate(-18 11.3 12)" fill="#FFD400"/><rect x="11" y="2.8" width="3.4" height="18.4" rx="1.7" transform="rotate(18 12.7 12)" fill="#38BDF8"/><rect x="9.6" y="2.8" width="3.4" height="18.4" rx="1.7" transform="rotate(-18 11.3 12)" fill="#FFD400" fill-opacity="0.72"/></svg>`;
    }
    return `<svg viewBox="0 0 24 24" fill="none"><path d="M3.2 8.2V3.2H8.2" stroke="var(--ink)" stroke-width="1.5" stroke-linecap="square"/><path d="M20.8 15.8V20.8H15.8" stroke="var(--ink)" stroke-width="1.5" stroke-linecap="square"/><path d="M6.8 6.5H17.2L13.5 13.5H10.5L6.8 6.5Z" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/><path d="M9.4 6.7L11.2 13.3M14.6 6.7L12.8 13.3" stroke="var(--ink)" stroke-opacity="0.38" stroke-width="1"/><path d="M9.2 15H14.8" stroke="var(--ink)" stroke-width="1.4" stroke-linecap="round"/><path d="M12 16.5C12 16.5 14 18.4 14 19.6A2 2 0 1 1 10 19.6C10 18.4 12 16.5 12 16.5Z" fill="var(--accent)"/></svg>`;
  }

  function updateBrandLogo(force = false) {
    const logo = document.querySelector('#cvHeaderBar .cv-brand-logo');
    if (!logo) return;
    const key = `${currentTheme}|${hasClassicBadges() ? '1' : '0'}`;
    if (!force && logo.dataset.logoTheme === key) return;
    logo.dataset.logoTheme = key;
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
    const syncPillBtn = document.getElementById('cvHeaderSyncPill');
    if (syncPillBtn) {
      const syncTitle = nextDotClass.includes('online')
        ? L('雲端同步正常', 'Cloud sync active')
        : L('目前僅存本機，清除瀏覽器快取會遺失資料；點此登入 Google 同步', 'Saved locally only — clearing browser cache will erase data. Tap to sign in.');
      syncPillBtn.title = syncTitle;
      syncPillBtn.setAttribute('aria-label', `${nextText} · ${syncTitle}`);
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
  let cvBeanComponentsState = null;
  let cvAbMetaState = null;
  let pendingRemindTimer = null;

  function getBeanRestBadge(b) {
    if (!b || !b.roastDate) return null;
    let info = null;
    if (typeof window !== 'undefined' && typeof window.CoffeeBeanRestInfo === 'function') {
      info = window.CoffeeBeanRestInfo(b);
    } else {
      const rt = Date.parse(b.roastDate + 'T00:00:00');
      if (Number.isFinite(rt)) {
        const days = Math.floor((Date.now() - rt) / 86400000);
        if (days >= 0) {
          const roast = String(b.roast || '');
          const minRest = /淺/.test(roast) ? 7 : /中深|深/.test(roast) ? 3 : 5;
          const maxPeak = /深/.test(roast) ? 18 : 35;
          const tone = days < minRest ? 'rest' : days <= maxPeak ? 'peak' : days > 45 ? 'old' : 'rest';
          info = { days, tag: '', tone };
        }
      }
    }
    if (!info || !Number.isFinite(info.days)) return null;
    const roast = String(b.roast || '');
    const minRest = /淺/.test(roast) ? 7 : /中深|深/.test(roast) ? 3 : 5;
    if (info.days < minRest) {
      return {
        phase: 'resting',
        days: info.days,
        text: L(`養豆第 ${info.days} 天 · 建議悶蒸 45s`, `Resting day ${info.days} · 45s bloom`)
      };
    }
    if (info.tone === 'peak') {
      return {
        phase: 'peak',
        days: info.days,
        text: L(`適飲巔峰期 · 烘後 ${info.days} 天`, `Peak window · ${info.days}d off roast`)
      };
    }
    if (info.tone === 'old' || info.days > 45) {
      return {
        phase: 'aged',
        days: info.days,
        text: L(`老豆提醒 · 已烘 ${info.days} 天（風味可能衰退）`, `Aged bean · ${info.days}d off roast`)
      };
    }
    return {
      phase: 'past-peak',
      days: info.days,
      text: L(`烘後 ${info.days} 天 · ${info.tag || '風味漸緩'}`, `${info.days}d off roast · ${info.tag || 'Past peak'}`)
    };
  }

  function getRecentPendingCups() {
    if (typeof db === 'undefined' || !Array.isArray(db.cups)) return [];
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    return db.cups.filter(c => {
      if (!c || c.incomplete) return false;
      const isPending = Boolean(c.tastingPending) || String(c.taste || '').includes('[待補評]');
      if (!isPending) return false;
      const hasRating = Number.isFinite(Number(c.rating)) && Number(c.rating) >= 1;
      if (hasRating) return false;
      const t = Date.parse(c.date);
      return Number.isFinite(t) && t >= cutoff;
    });
  }

  function readActiveAbExperiment() {
    if (typeof window !== 'undefined' && window.CoffeeExperiments && typeof window.CoffeeExperiments.getActiveExperiment === 'function') {
      return window.CoffeeExperiments.getActiveExperiment();
    }
    try {
      const raw = localStorage.getItem('yiyu-coffee-ab-exp-v1');
      if (!raw) return null;
      const obj = JSON.parse(raw);
      return (obj && obj.id && obj.variable) ? obj : null;
    } catch (e) {
      return null;
    }
  }

  function ensureEditorStickyBar() {
    const form = document.getElementById('form');
    if (!form) return;
    let stickyBar = document.getElementById('cvEditorStickyBar');
    if (!stickyBar) {
      stickyBar = document.createElement('div');
      stickyBar.id = 'cvEditorStickyBar';
      stickyBar.className = 'cv-editor-sticky-bar';
      stickyBar.setAttribute('data-coffee-user-text', 'true');

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.id = 'cvEditorCancelBtn';
      cancelBtn.className = 'cv-hair-btn';
      cancelBtn.onclick = () => {
        const backBtn = document.getElementById('cvBackToStudioBtn');
        if (backBtn) backBtn.click();
        else {
          setStudioEditorExpanded(false, false);
          renderStudioView(true);
        }
      };

      const saveBtn = document.getElementById('saveRecipe');
      if (saveBtn && saveBtn.parentElement === form) {
        saveBtn.before(stickyBar);
        stickyBar.append(cancelBtn, saveBtn);
      } else {
        form.append(stickyBar);
        stickyBar.append(cancelBtn);
      }
    }
    const cancelBtn = document.getElementById('cvEditorCancelBtn');
    if (cancelBtn) cancelBtn.textContent = L('取消編輯', 'Cancel');
  }

  function setStudioEditorExpanded(expanded, pushState = true) {
    const brewSection = document.getElementById('brew');
    if (!brewSection) return;
    brewSection.classList.toggle('cv-editor-collapsed', !expanded);
    brewSection.classList.toggle('cv-editor-open', Boolean(expanded));
    if (expanded) {
      ensureBackToStudioBar();
      ensureEditorStickyBar();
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
    const cups = (typeof db !== 'undefined' && Array.isArray(db.cups)) ? db.cups : [];
    const savedRec = (typeof db !== 'undefined' && Array.isArray(db.recipes))
      ? (db.recipes.find(x => x && x.id === (typeof selected !== 'undefined' ? selected : '')) || db.recipes[0])
      : null;
    const curDose = (savedRec && Number(savedRec.dose) > 0) ? Number(savedRec.dose) : 15;
    dlg.replaceChildren();

    const head = document.createElement('div');
    head.className = 'cv-quick-head';
    head.innerHTML = `<h3>${en ? 'Select Coffee Bean' : '快速切換咖啡豆'}</h3>`;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = en ? 'Close' : '關閉';
    closeBtn.onclick = () => dlg.close();
    head.append(closeBtn);

    const searchInp = document.createElement('input');
    searchInp.type = 'search';
    searchInp.className = 'cv-bean-modal-search';
    searchInp.placeholder = en ? 'Search bean, roaster, origin, flavor…' : '搜尋豆名、烘豆商、產地或風味…';

    const activeBeans = catalog.filter(b => b && b.active);
    const finishedBeans = catalog.filter(b => b && !b.active).sort((a, b) => String(b.finishedDate || '').localeCompare(String(a.finishedDate || '')));
    const currentVal = beanSel ? beanSel.value : '';
    let tab = (finishedBeans.some(b => b.id === currentVal) && !activeBeans.some(b => b.id === currentVal)) ? 'finished' : 'active';

    const tabBar = document.createElement('div');
    tabBar.className = 'cv-bean-modal-tabs';
    const mkTab = (id, labelText) => {
      const bt = document.createElement('button');
      bt.type = 'button';
      bt.textContent = labelText;
      bt.setAttribute('aria-pressed', String(tab === id));
      bt.onclick = () => {
        tab = id;
        Array.from(tabBar.children).forEach((el, idx) => el.setAttribute('aria-pressed', String((idx === 0 ? 'active' : 'finished') === tab)));
        renderList();
      };
      return bt;
    };
    tabBar.append(
      mkTab('active', en ? `Active (${activeBeans.length})` : `喝中 (${activeBeans.length})`),
      mkTab('finished', en ? `Finished (${finishedBeans.length})` : `沖完的咖啡 (${finishedBeans.length})`)
    );

    const list = document.createElement('div');
    list.className = 'cv-quick-list';

    function selectBeanValue(val) {
      cvBeanComponentsState = null;
      if (!beanSel) return;
      if (!Array.from(beanSel.options).some(o => o.value === val)) {
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = val;
        beanSel.append(opt);
      }
      beanSel.value = val;
      beanSel.dispatchEvent(new Event('change'));
      renderStudioView(true);
      dlg.close();
    }

    function renderList() {
      list.replaceChildren();
      const q = searchInp.value.trim().toLowerCase();
      if (!q && tab === 'active') {
        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'cv-quick-item' + (!currentVal ? ' active' : '');
        clearBtn.innerHTML = `<strong>${en ? 'Not specified' : '暫不指定咖啡豆'}</strong>`;
        clearBtn.onclick = () => selectBeanValue('');
        list.append(clearBtn);
      }

      const pool = q ? catalog : (tab === 'finished' ? finishedBeans : activeBeans);
      const filtered = pool.filter(b => {
        if (!q) return true;
        return `${b.bean || ''} ${b.roaster || ''} ${b.origin || ''} ${b.process || ''} ${b.roast || ''} ${b.beanFlavor || ''}`.toLowerCase().includes(q);
      });

      if (!filtered.length) {
        const empty = document.createElement('p');
        empty.className = 'hint';
        empty.style.margin = '8px 0';
        empty.textContent = q
          ? (en ? 'No matching beans found.' : '找不到符合關鍵字的咖啡豆。')
          : tab === 'finished'
            ? (en ? 'No finished beans yet.' : '目前沒有沖完的封存豆。')
            : (en ? 'No active beans yet. Add or scan a coffee bag below.' : '目前沒有喝中咖啡豆，點下方立即新增或拍豆袋。');
        list.append(empty);
        return;
      }

      for (const b of filtered) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cv-quick-item' + (b.id === currentVal ? ' active' : '');

        const usedGrams = cups
          .filter(c => c && !c.incomplete && c.recipe && (c.recipe.beanId ? c.recipe.beanId === b.id : (c.recipe.bean && c.recipe.bean === b.bean && b.active)))
          .reduce((s, c) => s + (Number(c.recipe.dose) || 0), 0);
        const bw = Number(b.bagWeight), bp = Number(b.bagPrice);
        const stockTag = (Number.isFinite(bw) && bw > 0)
          ? (en ? `${Math.max(0, Math.round((bw - usedGrams) * 10) / 10)}g/${bw}g left` : `剩 ${Math.max(0, Math.round((bw - usedGrams) * 10) / 10)}g / ${bw}g`)
          : '';
        const costTag = (Number.isFinite(bw) && bw > 0 && Number.isFinite(bp) && bp > 0)
          ? (en ? `~$${Math.round((bp / bw) * curDose)}/cup` : `約 $${Math.round((bp / bw) * curDose)}/杯`)
          : '';
        const sub = [
          !b.active ? (en ? 'Archived' : '已封存') : '',
          stockTag,
          costTag,
          b.roaster,
          b.roast && b.roast !== '未填' ? fmtRoast(b.roast) : '',
          b.process,
          b.beanFlavor
        ].filter(Boolean).join(' · ');

        let restBadgeHtml = '';
        let isAged = false;
        if (b.active && b.roastDate) {
          const restBadge = getBeanRestBadge(b);
          if (restBadge) {
            if (restBadge.phase === 'aged') {
              isAged = true;
              restBadgeHtml = `<span style="display:block;margin-top:6px;padding:6px 10px;border-radius:6px;background:var(--danger-soft);border:1.5px solid var(--danger-border);color:var(--danger);font-weight:800;font-size:13.5px;line-height:1.4;">${esc(restBadge.text)}</span>`;
            } else if (restBadge.phase === 'resting' || restBadge.phase === 'peak') {
              restBadgeHtml = `<span class="cv-rest-pill is-${restBadge.phase}" style="margin-top:4px;">${esc(restBadge.text)}</span>`;
            }
          }
        }
        if (isAged) btn.style.borderColor = 'var(--danger-border)';
        const dateSuffix = b.roastDate ? ` · ${b.roastDate}` : '';
        btn.innerHTML = `<strong${isAged ? ' style="font-size:15px;font-weight:800;"' : ''}>${esc(b.bean + dateSuffix)}</strong>${restBadgeHtml}${sub ? `<span>${esc(sub)}</span>` : ''}`;
        btn.onclick = () => selectBeanValue(b.id);
        list.append(btn);
      }
    }

    searchInp.oninput = renderList;
    renderList();

    // Frankenbrew 2-Bean Blend Mode (雙豆拼配／尾豆混沖)
    const blendSection = document.createElement('div');
    blendSection.className = 'cv-blend-section';
    const blendToggle = document.createElement('button');
    blendToggle.type = 'button';
    blendToggle.id = 'cvBlendToggleBtn';
    blendToggle.className = 'cv-hair-btn';
    blendToggle.style.width = '100%';
    blendToggle.setAttribute('aria-expanded', 'false');
    blendToggle.textContent = en ? '2-Bean Blend' : '雙豆拼配（尾豆混沖）';

    const blendPanel = document.createElement('div');
    blendPanel.id = 'cvBlendPanel';
    blendPanel.className = 'cv-blend-panel';
    blendPanel.hidden = true;

    const blendPool = activeBeans.length ? activeBeans : catalog;
    if (blendPool.length >= 2) {
      const mkBeanSelect = (defaultIdx) => {
        const s = document.createElement('select');
        blendPool.forEach((b, i) => {
          const o = document.createElement('option');
          o.value = b.id;
          o.textContent = b.bean;
          if (i === defaultIdx) o.selected = true;
          s.append(o);
        });
        return s;
      };
      const defaultIdxA = Math.max(0, blendPool.findIndex(b => b.id === currentVal));
      const defaultIdxB = defaultIdxA === 0 ? 1 : 0;
      const selA = mkBeanSelect(defaultIdxA);
      const selB = mkBeanSelect(defaultIdxB);
      const gramA = document.createElement('input');
      gramA.type = 'number'; gramA.min = '0.5'; gramA.max = '150'; gramA.step = '0.5';
      gramA.value = String(Math.round((curDose / 2) * 2) / 2);
      const gramB = document.createElement('input');
      gramB.type = 'number'; gramB.min = '0.5'; gramB.max = '150'; gramB.step = '0.5';
      gramB.value = String(Math.max(0.5, Math.round((curDose - Number(gramA.value)) * 2) / 2));

      const rowA = document.createElement('div');
      rowA.className = 'cv-blend-row';
      const lblA = document.createElement('label');
      lblA.textContent = en ? 'Bean A' : '豆子 A';
      lblA.append(selA);
      const lblGA = document.createElement('label');
      lblGA.textContent = en ? 'Grams (g)' : '克數 (g)';
      lblGA.append(gramA);
      rowA.append(lblA, lblGA);

      const rowB = document.createElement('div');
      rowB.className = 'cv-blend-row';
      const lblB = document.createElement('label');
      lblB.textContent = en ? 'Bean B' : '豆子 B';
      lblB.append(selB);
      const lblGB = document.createElement('label');
      lblGB.textContent = en ? 'Grams (g)' : '克數 (g)';
      lblGB.append(gramB);
      rowB.append(lblB, lblGB);

      const blendSum = document.createElement('p');
      blendSum.className = 'hint';
      blendSum.style.margin = '4px 0';
      const applyBlendBtn = document.createElement('button');
      applyBlendBtn.type = 'button';
      applyBlendBtn.id = 'cvApplyBlendBtn';
      applyBlendBtn.className = 'cv-primary-cta';
      applyBlendBtn.style.minHeight = '40px';

      const syncBlendSum = () => {
        const total = Math.round(((Number(gramA.value) || 0) + (Number(gramB.value) || 0)) * 10) / 10;
        blendSum.textContent = en
          ? `Total dose: ${total}g (water & ice scale proportionally; stock deducts per bean)`
          : `總粉量：${total}g（將自動等比縮放水量與冰塊，沖煮後依克數分別扣豆庫存）`;
        applyBlendBtn.textContent = en ? `Apply 2-Bean Blend (${total}g)` : `套用雙豆拼配（${total}g）`;
      };
      gramA.oninput = syncBlendSum;
      gramB.oninput = syncBlendSum;
      syncBlendSum();

      applyBlendBtn.onclick = () => {
        const bA = blendPool.find(x => x.id === selA.value);
        const bB = blendPool.find(x => x.id === selB.value);
        const gA = Math.round((Number(gramA.value) || 0) * 10) / 10;
        const gB = Math.round((Number(gramB.value) || 0) * 10) / 10;
        const totalG = Math.round((gA + gB) * 10) / 10;
        if (!bA || !bB || gA <= 0 || gB <= 0 || totalG <= 0 || totalG > 200) {
          if (typeof msg === 'function') msg(en ? 'Check both beans and gram amounts (0.5–200g total)' : '請確認兩款豆子與克數（總重需在 0.5–200g 之間）');
          return;
        }
        if (typeof read !== 'function' || typeof fill !== 'function') return;
        const cur = read();
        const f = cur.dose > 0 ? totalG / cur.dose : 1;
        const next = JSON.parse(JSON.stringify(cur));
        next.dose = totalG;
        next.steps.forEach(s => {
          s.water = Math.round((Number(s.water) || 0) * f * 10) / 10;
          if (typeof window.CoffeeScaleGramText === 'function' && s.note) {
            s.note = window.CoffeeScaleGramText(s.note, f).slice(0, 1000);
          }
        });
        next.cold = Math.round((Number(next.cold) || 0) * f * 10) / 10;
        next.ice = Math.round((Number(next.ice) || 0) * f * 10) / 10;
        if (typeof window.CoffeeScaleGramText === 'function' && next.notes) {
          next.notes = window.CoffeeScaleGramText(next.notes, f).slice(0, 3000);
        }
        next.bean = `${bA.bean} ＋ ${bB.bean}`;
        next.beanId = '';
        next.beanSnapshot = null;
        next.roaster = '';
        next.origin = '';
        next.process = '';
        next.roast = bA.roast && bA.roast !== '未填' ? bA.roast : (bB.roast || '未填');
        next.roastDate = '';
        next.openDate = '';
        next.beanComponents = [
          { beanId: bA.id, bean: bA.bean, grams: gA },
          { beanId: bB.id, bean: bB.bean, grams: gB }
        ];
        if (typeof vr === 'function' && !vr(next)) {
          if (typeof msg === 'function') msg(en ? 'Scaled recipe out of range' : '縮放後參數超出範圍');
          return;
        }
        cvBeanComponentsState = { beanName: next.bean, components: next.beanComponents };
        if (typeof noUndo === 'function') noUndo();
        fill(next);
        renderStudioView(true);
        dlg.close();
        if (typeof msg === 'function') msg(en ? `Applied 2-bean blend: ${next.bean} (${totalG}g)` : `已套用雙豆拼配：${next.bean}（共 ${totalG}g）`);
      };

      blendPanel.append(rowA, rowB, blendSum, applyBlendBtn);
    } else {
      const needMsg = document.createElement('p');
      needMsg.className = 'hint';
      needMsg.style.margin = '6px 0';
      needMsg.textContent = en ? 'Add at least 2 beans to your catalog to mix a 2-bean blend.' : '豆庫至少需有 2 款咖啡豆才可使用雙豆拼配。';
      blendPanel.append(needMsg);
    }

    blendToggle.onclick = () => {
      const nextOpen = blendPanel.hidden;
      blendPanel.hidden = !nextOpen;
      blendToggle.setAttribute('aria-expanded', String(nextOpen));
    };
    blendSection.append(blendToggle, blendPanel);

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

    dlg.append(head, searchInp, tabBar, list, blendSection);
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
    input.min = '15';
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
      if (Number.isFinite(v) && v >= 15 && v <= 100) applyTemp(v);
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

  function applyStudioGrinderSelection(grinderIdOrEqId, isEquipmentId = false) {
    const grinderApi = typeof window !== 'undefined' ? window.CoffeeGrinderGuide : null;
    const realEqSel = document.getElementById('equipment-grinder');
    const realGrinderInp = document.getElementById('grinder');
    const curGrindVal = document.getElementById('grind') ? document.getElementById('grind').value : '';

    if (isEquipmentId && realEqSel) {
      realEqSel.value = grinderIdOrEqId;
      realEqSel.dispatchEvent(new Event('change'));
      // Preserve existing grind text if user didn't intend to clear it on studio switch
      const grindEl = document.getElementById('grind');
      if (grindEl && !grindEl.value && curGrindVal) {
        grindEl.value = curGrindVal;
        grindEl.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const eqItem = (typeof db !== 'undefined' && db.equipment && Array.isArray(db.equipment.items))
        ? db.equipment.items.find(x => x && x.id === grinderIdOrEqId)
        : null;
      if (grinderApi && eqItem) {
        const matched = grinderApi.matchGrinderByName([eqItem.brand, eqItem.model, eqItem.name].filter(Boolean).join(' '));
        if (matched) {
          studioGrinderOverrideId = matched;
          grinderApi.setPreferredGrinderId(matched);
        } else {
          studioGrinderOverrideId = null;
        }
      } else {
        studioGrinderOverrideId = null;
      }
      renderStudioView(true);
      return;
    }

    if (grinderApi && grinderIdOrEqId) {
      const g = grinderApi.getGrinder(grinderIdOrEqId);
      studioGrinderOverrideId = g.id;
      grinderApi.setPreferredGrinderId(g.id);
      if (window.CoffeeEquipment && typeof window.CoffeeEquipment.selectGrinder === 'function') {
        window.CoffeeEquipment.selectGrinder(g);
      } else if (realGrinderInp) {
        realGrinderInp.value = g.name;
        realGrinderInp.dispatchEvent(new Event('input', { bubbles: true }));
        realGrinderInp.dispatchEvent(new Event('change', { bubbles: true }));
      }
      renderStudioView(true);
    }
  }

  function openStudioGearModal() {
    const dlg = getQuickDialog();
    const en = isEn();
    const grinderApi = typeof window !== 'undefined' ? window.CoffeeGrinderGuide : null;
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

    // 1. Dripper selector
    const realDripper = document.getElementById('equipment-dripper');
    if (realDripper) {
      const lbl = document.createElement('label');
      lbl.textContent = en ? 'Dripper / brewer' : '濾杯／沖煮器具';
      const sel = document.createElement('select');
      for (const opt of Array.from(realDripper.options)) {
        const o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.textContent;
        if (opt.selected) o.selected = true;
        sel.append(o);
      }
      sel.onchange = () => {
        realDripper.value = sel.value;
        realDripper.dispatchEvent(new Event('change'));
        renderStudioView(true);
      };
      lbl.append(sel);
      body.append(lbl);
    }

    // 2. Grinder selector (My Equipment + all 30 built-in calibrated grinders)
    const realGrinderEq = document.getElementById('equipment-grinder');
    const lblG = document.createElement('label');
    lblG.textContent = en ? 'Grinder (auto-calibrates dial)' : '磨豆機（自動換算建議刻度）';
    const selG = document.createElement('select');
    const curRec = typeof read === 'function' ? read() : {};
    const curResolvedId = studioGrinderOverrideId || (grinderApi ? grinderApi.resolveGrinderId(curRec) : '');

    if (realGrinderEq && realGrinderEq.options.length > 1) {
      const myGrp = document.createElement('optgroup');
      myGrp.label = en ? 'My Equipment' : '我的器材';
      for (const opt of Array.from(realGrinderEq.options)) {
        if (!opt.value) continue;
        const o = document.createElement('option');
        o.value = 'eq:' + opt.value;
        o.textContent = opt.textContent;
        if (opt.selected && !studioGrinderOverrideId) o.selected = true;
        myGrp.append(o);
      }
      if (myGrp.children.length) selG.append(myGrp);
    }

    if (grinderApi && Array.isArray(grinderApi.GRINDERS)) {
      const allGrp = document.createElement('optgroup');
      allGrp.label = en ? 'All 30 Calibrated Grinders' : '全部 30 款內建磨豆機（即時換算）';
      for (const g of grinderApi.GRINDERS) {
        const o = document.createElement('option');
        o.value = 'guide:' + g.id;
        o.textContent = g.name;
        if (g.id === curResolvedId && !selG.querySelector('option[selected]')) o.selected = true;
        allGrp.append(o);
      }
      selG.append(allGrp);
    }

    selG.onchange = () => {
      const v = selG.value;
      if (v.startsWith('eq:')) applyStudioGrinderSelection(v.slice(3), true);
      else if (v.startsWith('guide:')) applyStudioGrinderSelection(v.slice(6), false);
    };
    lblG.append(selG);
    body.append(lblG);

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
  let studioCurveExpanded = typeof window !== 'undefined' ? (window.innerWidth >= 900 && window.innerHeight >= 860) : false;
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('coffee-coldbrew-change', () => renderStudioView(true));
    window.addEventListener('coffee-ab-experiment-change', () => renderStudioView(true));
    let lastBleConnected = false;
    window.addEventListener('coffee-ble-weight', e => {
      const conn = Boolean(e && e.detail && e.detail.connected);
      if (conn !== lastBleConnected) {
        lastBleConnected = conn;
        renderStudioView(true);
      }
    });
  }
  const STUDIO_STEP_EN = {
    '悶蒸注水': 'Bloom pour',
    '注水': 'Pour',
    '繞圈注水': 'Circle pour',
    '中心注水': 'Center pour',
    '等待／斷水': 'Wait / pause',
    '攪拌／繞圈': 'Stir / swirl',
    '攪拌': 'Stir',
    '下壓': 'Press',
    '開關閥門': 'Valve',
    '滴濾／等待完成': 'Drawdown / finish',
    '後加水（bypass）': 'Bypass water',
    '後加冰塊': 'Add ice'
  };
  const STUDIO_METHOD_EN = {
    '手沖': 'POUR-OVER',
    '愛樂壓': 'AEROPRESS',
    '浸泡式': 'IMMERSION',
    '越南滴濾壺': 'PHIN',
    '其他': 'OTHER'
  };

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
    const activeCbNow = (window.CoffeeColdBrew && typeof window.CoffeeColdBrew.getActive === 'function')
      ? window.CoffeeColdBrew.getActive()
      : null;
    const coldBrewKey = activeCbNow ? `${activeCbNow.startedAt}:${Math.ceil(window.CoffeeColdBrew.remainingMs(activeCbNow) / 60000)}` : '';

    const cupCountKey = (typeof db !== 'undefined' && Array.isArray(db.cups)) ? db.cups.length : 0;
    const recentPendingCups = getRecentPendingCups();
    const pendingKey = recentPendingCups.map(c => c.id).join(',');
    const activeAbExp = readActiveAbExperiment();
    const abExpKey = activeAbExp ? `${activeAbExp.id}:${activeAbExp.cupAId || ''}:${activeAbExp.cupBId || ''}:${activeAbExp.revealed ? 1 : 0}` : '';
    const bleState = (window.CoffeeBleScale && typeof window.CoffeeBleScale.getState === 'function') ? window.CoffeeBleScale.getState() : null;
    const bleKey = bleState && bleState.connected ? `1:${bleState.deviceName || ''}` : '0';
    const key = JSON.stringify([
      r.id, r.name, r.method, r.dripper, r.shape, r.filter, r.waterSource, r.grinder, r.grind,
      r.dose, r.temp, r.cold, r.ice, r.beanId || '', r.bean, r.roaster, r.roast, r.process, r.beanFlavor,
      r.beanComponents || null, r.steps, recipeIds, beanKey, cupCountKey, pendingKey, abExpKey, bleKey,
      soundOn, syncTxt, activeGrinderPref, isBrewActive, coldBrewKey, studioCurveExpanded, document.documentElement.lang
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
        return en ? (STUDIO_STEP_EN[s.type] || s.type) : s.type;
      })();
      return `
        <div class="cv-step-cell ${idx === 0 ? 'active' : ''}">
          <div class="cv-step-cell-head">
            <span class="cv-step-cell-name" style="color:${idx === 0 ? 'var(--accent)' : 'var(--ink)'};">${numStr} · ${esc(displayType)}</span>
            <span class="cv-mono cv-step-cell-meta" style="color:${idx === 0 ? 'var(--accent)' : 'var(--ink-2)'};font-weight:${idx === 0 ? 600 : 500};">${esc(deltaStr)}</span>
          </div>
          <span class="cv-step-cell-note">${subText}</span>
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
    const defaultGrind = grinderApi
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
    const grindSplitMatch = String(defaultGrind || '').match(/^([^（(]+?)\s*[（(](.+)[）)]$/);
    const grindMainText = grindSplitMatch ? grindSplitMatch[1].trim() : defaultGrind;
    const grindDetailText = grindSplitMatch ? grindSplitMatch[2].trim() : '';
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

    const catalogItems = (typeof db !== 'undefined' && db.beanCatalog && Array.isArray(db.beanCatalog.items))
      ? db.beanCatalog.items
      : [];
    const activeBeanItem = (r.beanId ? catalogItems.find(x => x && x.id === r.beanId) : null)
      || (r.bean ? (catalogItems.find(x => x && x.active && x.bean === r.bean) || catalogItems.find(x => x && x.bean === r.bean)) : null);
    let beanStockText = '';
    let beanAgingWarnHtml = '';
    let beanRestPillHtml = '';
    let clearBagBtnHtml = '';
    let remG = null;
    if (activeBeanItem) {
      const bw = Number(activeBeanItem.bagWeight);
      const bp = Number(activeBeanItem.bagPrice);
      if (Number.isFinite(bw) && bw > 0) {
        const usedG = (Array.isArray(db.cups) ? db.cups : []).reduce((acc, c) => {
          if (!c || c.incomplete || !c.recipe) return acc;
          if (Array.isArray(c.recipe.beanComponents) && c.recipe.beanComponents.length) {
            return acc + c.recipe.beanComponents.reduce((s, comp) => (
              comp && ((comp.beanId && comp.beanId === activeBeanItem.id) || (!comp.beanId && comp.bean === activeBeanItem.bean))
                ? s + (Number(comp.grams) || 0) : s
            ), 0);
          }
          return ((c.recipe.beanId && c.recipe.beanId === activeBeanItem.id) || (!c.recipe.beanId && c.recipe.bean === activeBeanItem.bean && activeBeanItem.active))
            ? acc + (Number(c.recipe.dose) || 0)
            : acc;
        }, 0);
        remG = Math.max(0, Math.round((bw - usedG) * 10) / 10);
        beanStockText = L(`剩約 ${remG}g / ${bw}g`, `~${remG}g / ${bw}g left`);
        if (Number.isFinite(bp) && bp > 0 && Number(r.dose) > 0) {
          const cupCost = Math.round((bp / bw) * Number(r.dose));
          beanStockText += L(` · 本杯約 $${cupCost}`, ` · ~$${cupCost}/cup`);
        }
        if (remG > 0 && remG <= Math.max(22, Number(r.dose) * 1.25) && Math.abs(remG - Number(r.dose)) >= 0.3) {
          clearBagBtnHtml = `<button type="button" class="cv-hair-btn accent cv-clear-bag-chip" id="cvStudioClearBagBtn" data-rem-g="${remG}">${L(`清袋沖煮 · 用剩餘 ${remG}g 等比縮放`, `Clear bag · scale to remaining ${remG}g`)}</button>`;
        }
      }
      const restBadge = getBeanRestBadge(activeBeanItem);
      if (restBadge) {
        if (restBadge.phase === 'aged') {
          beanAgingWarnHtml = `<div class="cv-last-cup-callout" style="border-color:var(--danger-border);background:var(--danger-soft);">${L(`新鮮度提醒：「${activeBeanItem.bean}」已烘 ${restBadge.days} 天（超過 45 天），風味可能偏淡或老化，可考慮微調高粉量或縮短比例。`, `Freshness note: "${activeBeanItem.bean}" is ${restBadge.days}d off roast (>45d); flavor may be fading.`)}</div>`;
        } else if (restBadge.phase === 'resting' || restBadge.phase === 'peak') {
          beanRestPillHtml = `<span class="cv-rest-pill is-${restBadge.phase}">${esc(restBadge.text)}</span>`;
        }
      }
    }
    const blendDetailLine = Array.isArray(r.beanComponents) && r.beanComponents.length
      ? r.beanComponents.map(x => `${x.bean} ${x.grams}g`).join(' ＋ ')
      : '';
    const beanMetaLine = [blendDetailLine, beanStockText, r.roast && r.roast !== '未填' ? fmtRoast(r.roast) : '', r.process, r.roaster, r.beanFlavor].filter(Boolean).join(' · ')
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
      <div class="cv-last-cup-callout cv-tweaked-callout">
        <span>${L('已微調本杯參數（尚未覆蓋原配方）', 'Tweaked for this brew (saved recipe unchanged)')}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="cv-hair-btn" id="cvStudioRevertBtn" style="padding:3px 9px !important;font-size:11.5px !important;">${L('還原原配方', 'Revert')}</button>
          <button type="button" class="cv-hair-btn accent" id="cvStudioSaveTweakBtn" style="padding:3px 9px !important;font-size:11.5px !important;">${L('存回配方', 'Save')}</button>
        </div>
      </div>
    ` : '';

    // Pending Tasting (待補評) slim top banner
    const pendingTastingBannerHtml = recentPendingCups.length ? `
      <div class="cv-pending-tasting-banner" id="cvPendingTastingBanner" role="status">
        <span>${L(`有 ${recentPendingCups.length} 杯剛沖好的咖啡待補評`, `${recentPendingCups.length} recent brew${recentPendingCups.length > 1 ? 's' : ''} awaiting tasting notes`)}</span>
        <div class="cv-pending-banner-acts">
          <button type="button" class="cv-hair-btn" id="cvPendingRemindBtn">${L('5 分鐘提醒', '5m reminder')}</button>
          <button type="button" class="cv-hair-btn accent" id="cvPendingRateNowBtn">${L('立即補評', 'Rate now')}</button>
        </div>
      </div>
    ` : '';

    // Active A/B Experiment status chip
    const activeAbExpHtml = activeAbExp ? `
      <div class="cv-last-cup-callout cv-ab-exp-banner" id="cvActiveAbExpBanner">
        <span>${L('A/B 實驗進行中', 'A/B Experiment Active')}${activeAbExp.blind && !activeAbExp.revealed ? L('（盲測隱藏中）', ' (Blind)') : ` · ${esc(activeAbExp.labelA)} vs ${esc(activeAbExp.labelB)}`}</span>
        <button type="button" class="cv-hair-btn accent" id="cvStudioAbExpManageBtn" style="padding:3px 9px !important;font-size:11.5px !important;">${L('檢視 / 結束', 'View / End')}</button>
      </div>
    ` : '';

    // Per-bean dial-in memory (#cvBeanBestSpecBar)
    const beanBestSpec = (activeBeanItem || r.bean) && window.CoffeeInsights && typeof window.CoffeeInsights.computeBeanBestSpec === 'function'
      ? window.CoffeeInsights.computeBeanBestSpec((typeof db !== 'undefined' && Array.isArray(db.cups)) ? db.cups : [], activeBeanItem ? activeBeanItem.id : '', r.bean)
      : null;
    const beanBestSpecHtml = (beanBestSpec && beanBestSpec.bestCup) ? (() => {
      const parts = [
        beanBestSpec.bestTemp !== null ? `${beanBestSpec.bestTemp}°C` : '',
        beanBestSpec.bestGrind || '',
        beanBestSpec.bestRatio !== null ? `1:${beanBestSpec.bestRatio}` : ''
      ].filter(Boolean).join(' · ');
      const ratingPart = beanBestSpec.bestRating ? `（★${beanBestSpec.bestRating}）` : '';
      return `
        <div class="cv-bean-best-bar" id="cvBeanBestSpecBar">
          <span>★ ${L('本豆最佳：', 'Bean best: ')}${esc(parts)}${esc(ratingPart)}</span>
          <button type="button" class="cv-hair-btn accent" id="cvApplyBeanBestBtn" style="padding:3px 9px !important;font-size:11.5px !important;">${L('一鍵套用', 'Apply')}</button>
        </div>
      `;
    })() : '';

    // Upgraded lastCupMatch: prioritize selected beanId/bean FIRST, never leak another bean's next-tweak
    const hasSelectedBean = Boolean((r.beanId && String(r.beanId).trim()) || (r.bean && String(r.bean).trim()));
    const lastCupMatch = (typeof db !== 'undefined' && Array.isArray(db.cups))
      ? (hasSelectedBean
          ? db.cups.find(c => c && !c.incomplete && c.recipe && (
              (r.beanId && c.recipe.beanId && c.recipe.beanId === r.beanId) ||
              (!r.beanId && r.bean && c.recipe.bean === r.bean) ||
              (r.beanId && !c.recipe.beanId && r.bean && c.recipe.bean === r.bean)
            ))
          : db.cups.find(c => c && !c.incomplete && c.recipe && (r.name && c.recipe.name === r.name)))
      : null;
    let lastCupBannerHtml = '';
    if (lastCupMatch && (String(lastCupMatch.next || '').trim() || lastCupMatch.strength === '太淡' || lastCupMatch.strength === '太濃')) {
      const lm = typeof m === 'function' ? m(lastCupMatch.recipe) : { water: 0, totalInput: 0, postIce: 0, postWater: 0 };
      const lRatio = lastCupMatch.recipe.dose > 0 ? `1:${(((lm.postIce > 0 || lm.postWater > 0) ? lm.totalInput : lm.water) / lastCupMatch.recipe.dose).toFixed(1)}` : '';
      const lMeta = [lRatio, lastCupMatch.strength ? fmtStrength(lastCupMatch.strength) : ''].filter(Boolean).join(' · ');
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

    const personalGrindBias = (typeof db !== 'undefined' && Array.isArray(db.cups) && window.CoffeeInsights && typeof window.CoffeeInsights.computePersonalGrindBias === 'function')
      ? window.CoffeeInsights.computePersonalGrindBias(db.cups, resolvedGrinderId, grinderApi)
      : null;
    const grindBiasHtml = personalGrindBias
      ? `<span class="cv-grind-bias-note">${esc(L(personalGrindBias.textZh, personalGrindBias.textEn))}</span>`
      : '';

    const doses = [15, 17, 20];
    const doseTabsHtml = doses.map(d => {
      const isAct = Math.abs(Number(r.dose) - d) < 0.05;
      return `<button type="button" class="cv-dose-tab ${isAct ? 'active' : ''}" data-cv-dose="${d}">${d}g</button>`;
    }).join('') + `<button type="button" class="cv-dose-tab" data-cv-dose="custom">${L('縮放', 'Scale')}</button>`;

    const extraLineParts = [];
    if (r.filter) extraLineParts.push(r.filter);
    if (r.waterSource) extraLineParts.push(r.waterSource);
    if (summary.postWater > 0) extraLineParts.push(`+${summary.postWater}g ${L('後加水', 'Bypass')}`);
    if (summary.postIce > 0) extraLineParts.push(`+${summary.postIce}g ${L('冰', 'Ice')}`);
    const calibrationSub = [r.dripper || r.method, ...extraLineParts].filter(Boolean).join(' · ');

    const hasPostAddition = summary.postIce > 0 || summary.postWater > 0;
    const activeRatioVal = r.dose > 0 ? (hasPostAddition ? summary.totalInput : summary.water) / r.dose : 0;
    const ratioTabsHtml = [14, 15, 16, 17, 18].map(rv => {
      const isAct = Math.abs(activeRatioVal - rv) < 0.35;
      return `<button type="button" class="cv-dose-tab ${isAct ? 'active' : ''}" aria-pressed="${isAct}" data-cv-ratio="${rv}">1:${rv}</button>`;
    }).join('');
    const iceCalloutHtml = summary.postIce > 0 ? `
      <div class="cv-ice-callout">
        <strong>${L(`下壺先放 ${Math.round(summary.postIce * 10) / 10} g 冰塊`, `Put ${Math.round(summary.postIce * 10) / 10} g ice in carafe first`)}</strong>
        <span>${L('冰量會隨粉量與粉水比同步等比縮放，直接對冰萃取', 'Ice scales proportionally with dose & ratio')}</span>
      </div>` : '';

    const activeColdBrew = (window.CoffeeColdBrew && typeof window.CoffeeColdBrew.getActive === 'function')
      ? window.CoffeeColdBrew.getActive()
      : null;
    const coldBrewBadgeText = activeColdBrew
      ? L(
          `冷泡中・${window.CoffeeColdBrew.formatRemaining(window.CoffeeColdBrew.remainingMs(activeColdBrew), false).replace('浸泡完成，可以過濾了！', '可過濾！')}`,
          `Cold Brew · ${window.CoffeeColdBrew.formatRemaining(window.CoffeeColdBrew.remainingMs(activeColdBrew), true)}`
        )
      : L('冷泡計時', 'Cold Brew');

    const newBeanStarterHtml = (() => {
      if (!r.bean || !window.CoffeeInsights || typeof window.CoffeeInsights.recommendForNewBean !== 'function') return '';
      const beansAll = (typeof db !== 'undefined' && db.beanCatalog && Array.isArray(db.beanCatalog.items)) ? db.beanCatalog.items : [];
      const curBean = beansAll.find(b => b && ((r.beanId && b.id === r.beanId) || b.bean === r.bean));
      if (!curBean) return '';
      const rec = window.CoffeeInsights.recommendForNewBean(curBean, (typeof db !== 'undefined' && Array.isArray(db.cups)) ? db.cups : [], document.documentElement.lang);
      return rec && rec.text ? `<div class="cv-starter-hint">${esc(rec.text)}</div>` : '';
    })();

    const filterWaterActive = Boolean((r.filter && r.filter.trim()) || (r.waterSource && r.waterSource.trim()));
    const filterWaterText = filterWaterActive
      ? [r.filter, r.waterSource].filter(Boolean).join(' · ')
      : L('濾紙／水質', 'Filter & Water');
    const hasToolsDot = Boolean(activeColdBrew || activeAbExp || (bleState && bleState.connected));

    const buildGrindNoteHtml = (variant) => {
      const isMob = variant === 'mobile';
      const selId = isMob ? 'cvStudioGrinderSelectMobile' : 'cvStudioGrinderSelect';
      const downId = isMob ? 'cvGrindStepDown' : 'cvStudioGrindFiner';
      const upId = isMob ? 'cvGrindStepUp' : 'cvStudioGrindCoarser';
      const inpId = isMob ? 'cvStudioPersonalGrindMobile' : 'cvStudioPersonalGrind';
      const cls = isMob ? 'cv-grind-note cv-grind-mobile-top' : 'cv-grind-note cv-grind-desktop-card';
      return `
        <div class="${cls}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="cv-kicker">${L('建議研磨', 'GRIND')}</span>
            ${studioGrinderOptionsHtml ? `<select id="${selId}" class="cv-grinder-select" aria-label="${L('切換磨豆機', 'Switch grinder')}" style="max-width:190px;min-height:30px;padding:2px 8px;font-size:12px;">${studioGrinderOptionsHtml}</select>` : ''}
          </div>
          <span class="cv-grind-main">${esc(grindMainText)}</span>
          ${grindDetailText ? `<span class="cv-grind-detail">${esc(grindDetailText)}</span>` : ''}
          <span class="cv-grind-sub">${esc(calibrationSub)}</span>
          ${zeroOffsetNote ? `<span style="font-size:11.5px;color:var(--accent);">${L('歸零偏移：', 'Zero offset: ')}${esc(zeroOffsetNote)}</span>` : ''}
          ${grindBiasHtml}
          <div class="cv-personal-grind-row">
            <span style="font-size:11px;color:var(--ink-2);white-space:nowrap;">${L('個人讀數', 'My dial')}</span>
            <div class="cv-grind-stepper-row">
              <button type="button" class="cv-grind-step-btn" id="${downId}" data-cv-grind-step="-1" title="${L('調細 1 格', '1 click finer')}" aria-label="${L('調細 1 格', '1 click finer')}">−</button>
              <input type="text" id="${inpId}" class="cv-personal-grind-input" value="${esc(r.grind || '')}" placeholder="${L('例：1圈2 / 4.3', 'e.g. 1r 2 / 4.3')}" aria-label="${L('個人研磨刻度讀數', 'Personal grind dial setting')}">
              <button type="button" class="cv-grind-step-btn" id="${upId}" data-cv-grind-step="1" title="${L('調粗 1 格', '1 click coarser')}" aria-label="${L('調粗 1 格', '1 click coarser')}">＋</button>
            </div>
          </div>
        </div>
      `;
    };

    studio.innerHTML = `
      <div class="cv-studio-left">
        ${pendingTastingBannerHtml}
        <div class="cv-studio-head">
          <div style="min-width:0;flex:1 1 220px;">
            <div class="cv-kicker">${esc(en ? (STUDIO_METHOD_EN[r.method] || r.method || 'POUR-OVER') : (r.method || '手沖'))} · ${esc(r.dripper || r.shape || '—')}</div>
            <div class="cv-studio-title cv-serif">${esc(r.name)}</div>
          </div>
          <div class="cv-studio-tools">
            <select id="cvStudioRecipeSelect" aria-label="${L('切換配方', 'Switch recipe')}">${recipeOptionsHtml}</select>
            <button type="button" class="cv-hair-btn ${r.favorite ? 'accent' : ''}" id="cvStudioFavBtn" aria-pressed="${r.favorite ? 'true' : 'false'}" title="${r.favorite ? L('取消常用星號', 'Remove favorite star') : L('設為常用配方 ★', 'Star as favorite')}" aria-label="${r.favorite ? L('取消常用星號', 'Remove favorite star') : L('設為常用配方 ★', 'Star as favorite')}">${r.favorite ? UI_ICONS.starFilled : UI_ICONS.star}</button>
            <button type="button" class="cv-hair-btn accent" id="cvStudioChampBtn">${UI_ICONS.trophy}<span>${L('專家配方', 'Champions')}</span></button>
            <button type="button" class="cv-hair-btn" id="cvStudioEditBtn">${UI_ICONS.edit}<span>${L('編輯', 'Edit')}</span></button>
            <div class="cv-studio-more-wrap">
              <button type="button" class="cv-hair-btn ${hasToolsDot ? 'accent' : ''}" id="cvStudioMoreBtn" aria-haspopup="menu" aria-expanded="false" aria-controls="cvStudioToolsMenu" title="${L('更多沖煮工具', 'More brew tools')}"><span>⋯ ${L('工具', 'Tools')}</span>${hasToolsDot ? '<span class="cv-studio-more-dot" aria-hidden="true"></span>' : ''}</button>
              <div class="cv-studio-more-menu" id="cvStudioToolsMenu" role="menu" hidden>
                <button type="button" class="cv-hair-btn" id="cvStudioSchoolBtn" role="menuitem"><span>${L('沖煮教室', 'Brew School')}</span></button>
                <button type="button" class="cv-hair-btn ${activeColdBrew ? 'accent' : ''}" id="cvStudioColdBrewBtn" role="menuitem"><span>${esc(coldBrewBadgeText)}</span></button>
                <button type="button" class="cv-hair-btn ${activeAbExp ? 'accent' : ''}" id="cvStudioExpBtn" role="menuitem"><span>${L('A/B 對照沖煮', 'A/B Brew Comparison')}</span></button>
                <button type="button" class="cv-hair-btn ${bleState && bleState.connected ? 'accent' : ''}" id="cvStudioBleBtn" role="menuitem"><span>${bleState && bleState.connected ? esc(L(`智慧秤：${bleState.deviceName}`, `Scale: ${bleState.deviceName}`)) : L('藍牙智慧電子秤', 'BLE Smart Scale')}</span></button>
                <button type="button" class="cv-hair-btn" id="cvStudioVersionsBtn" role="menuitem"><span>${L('版本歷史', 'Versions')}${savedRecipeRef && Array.isArray(savedRecipeRef.versions) && savedRecipeRef.versions.length ? ` (${savedRecipeRef.versions.length})` : ''}</span></button>
                <button type="button" class="cv-hair-btn" id="cvStudioDiagTopBtn" role="menuitem"><span>${L('萃取診斷', 'Diagnose')}</span></button>
              </div>
            </div>
          </div>
        </div>

        <div class="cv-acaia-strip">
          <div class="cv-acaia-cell cv-acaia-editable" role="button" tabindex="0" data-cv-tap="dose" title="${L('點選調整粉量', 'Tap to scale dose')}">
            <span class="cv-kicker">${L('粉量', 'DOSE')}<span class="cv-acaia-edit-mark" aria-hidden="true">${UI_ICONS.edit}</span></span>
            <div class="cv-acaia-val cv-mono">${esc(r.dose)}<span class="cv-acaia-unit">g</span></div>
          </div>
          <div class="cv-acaia-cell">
            <span class="cv-kicker">${L('萃取水', 'WATER')}</span>
            <div class="cv-acaia-val cv-mono">${Math.round(summary.water * 10) / 10}<span class="cv-acaia-unit">g</span></div>
            ${hasPostAddition && r.dose > 0 ? `<span class="cv-acaia-sub cv-mono">${L(`總比 1:${(summary.totalInput / r.dose).toFixed(1)} · 熱萃 1:${(summary.water / r.dose).toFixed(1)}`, `Total 1:${(summary.totalInput / r.dose).toFixed(1)} · Brew 1:${(summary.water / r.dose).toFixed(1)}`)}</span>` : ''}
          </div>
          <div class="cv-acaia-cell cv-acaia-editable" role="button" tabindex="0" data-cv-tap="temp" title="${L('點選調整水溫', 'Tap to adjust temp')}">
            <span class="cv-kicker">${L('水溫', 'TEMP')}<span class="cv-acaia-edit-mark" aria-hidden="true">${UI_ICONS.edit}</span></span>
            <div class="cv-acaia-val cv-mono">${esc(r.temp)}<span class="cv-acaia-unit">°C</span></div>
          </div>
          <div class="cv-acaia-cell">
            <span class="cv-kicker">${L('時間', 'TIME')}</span>
            <div class="cv-acaia-val cv-mono">${esc(totalTimeStr)}</div>
          </div>
        </div>

        ${iceCalloutHtml}
        ${activeAbExpHtml}
        ${tweakedBarHtml}
        ${beanAgingWarnHtml}
        ${beanBestSpecHtml}
        ${lastCupBannerHtml}

        <div class="cv-bean-strip">
          <div style="display:flex;flex-direction:column;gap:3px;min-width:0;flex:1 1 200px;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span style="font-size:13.5px;font-weight:700;color:var(--ink);">${esc(r.bean || L('尚未指定咖啡豆', 'No coffee bean selected'))}</span>
              ${beanRestPillHtml}
            </div>
            <span style="font-size:11.5px;color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;">${esc(beanMetaLine)}</span>
            ${clearBagBtnHtml}
            ${newBeanStarterHtml}
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <button type="button" class="cv-hair-btn" id="cvStudioBeanBtn" style="padding:4px 9px !important;">${UI_ICONS.bean}<span>${L('換豆', 'Beans')}</span></button>
            <button type="button" class="cv-hair-btn" id="cvStudioGearBtn" style="padding:4px 9px !important;">${UI_ICONS.sliders}<span>${L('換器材', 'Gear')}</span></button>
            <button type="button" class="cv-hair-btn ${filterWaterActive ? 'accent' : ''} cv-fw-pill" id="cvStudioFilterWaterBtn" title="${esc(filterWaterText)}" style="padding:4px 9px !important;">${UI_ICONS.droplet}<span>${esc(filterWaterText)}</span></button>
            <button type="button" class="cv-hair-btn accent" id="cvStudioScanBtn" style="padding:4px 9px !important;">${UI_ICONS.camera}<span>${L('拍豆袋', 'Scan')}</span></button>
          </div>
        </div>

        <div class="cv-scale-bar">
          <div class="cv-dose-group" title="${L('粉水比（熱水與冰一起縮放）', 'Ratio (scales water & ice together)')}">${ratioTabsHtml}</div>
          <button type="button" class="cv-hair-btn" data-cv-dose="custom" style="padding:4px 10px !important;">${UI_ICONS.scale}<span>${L('粉量／成品量', 'Dose / Yield')}</span></button>
        </div>

        ${buildGrindNoteHtml('mobile')}

        <div class="cv-steps-section">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="cv-kicker">${L('注水步驟', 'POUR STEPS')} · ${esc(ratioStr)}</span>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;">
              <button type="button" class="cv-hair-btn cv-curve-toggle-btn" id="cvCurveToggleBtn" aria-expanded="${studioCurveExpanded}" style="padding:3px 9px !important;font-size:11.5px !important;">${studioCurveExpanded ? L('收合曲線', 'Hide') : L('顯示曲線', 'Chart')}</button>
            </div>
          </div>
          <div class="cv-curve-visual ${studioCurveExpanded ? '' : 'is-collapsed'}" id="cvCurveVisualWrap">
            ${buildBlueprintCurveSvg(r, summary)}
            <div class="cv-mono" style="display:flex;justify-content:space-between;font-size:11px;color:var(--ink-3);gap:6px;">
              ${axisMarks.map(mTxt => `<span>${esc(mTxt)}</span>`).join('')}
            </div>
          </div>
          <div class="cv-steps-grid">${stepsCardsHtml}</div>
        </div>
      </div>

      <aside class="cv-studio-right">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span class="cv-kicker">${L('沖煮計時', 'TIMER')}</span>
          <span class="cv-mono" style="font-size:11.5px;color:var(--accent);white-space:nowrap;">${L(`共 ${r.steps.length} 步`, `${r.steps.length} steps`)}</span>
        </div>

        <div class="cv-studio-gauge-block">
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
              <div class="cv-gauge-kicker">${L('首段時長', 'STEP 1')}</div>
              <div class="cv-mono cv-gauge-time">${esc(firstTimeStr)}</div>
              <div class="cv-mono cv-gauge-sub">${L('總水', 'Total')} ${Math.round(summary.water)}g</div>
            </div>
          </div>
          <div class="cv-gauge-caption">
            ${esc(en ? (STUDIO_STEP_EN[firstStep.type] || firstStep.type) : firstStep.type)}${firstStep.water > 0 ? ` +${firstStep.water}g` : ''}${firstStep.note ? ` · ${esc(firstStep.note)}` : ''}
          </div>
        </div>

        ${buildGrindNoteHtml('desktop')}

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
          const prevVersions = savedRecipeRef && Array.isArray(savedRecipeRef.versions)
            ? JSON.parse(JSON.stringify(savedRecipeRef.versions))
            : null;
          realFav.click();
          if (prevVersions && typeof db !== 'undefined' && Array.isArray(db.recipes)) {
            const cur = db.recipes.find(x => x && x.id === r.id);
            if (cur && !Array.isArray(cur.versions)) {
              cur.versions = prevVersions;
              if (typeof save === 'function') save();
            }
          }
          renderStudioView(true);
        } else if (typeof msg === 'function') {
          msg(L('沖煮計時中無法切換星號，請先完成或重設計時', 'Cannot toggle star during active brew'));
        }
      };
    }
    studio.querySelectorAll('.cv-grinder-select').forEach(sel => {
      if (!grinderApi) return;
      sel.onchange = () => {
        studioGrinderOverrideRecipeId = r.id;
        applyStudioGrinderSelection(sel.value, false);
      };
    });
    const curveToggleBtn = document.getElementById('cvCurveToggleBtn');
    const curveVisualWrap = document.getElementById('cvCurveVisualWrap');
    if (curveToggleBtn && curveVisualWrap) {
      curveToggleBtn.onclick = () => {
        studioCurveExpanded = !studioCurveExpanded;
        curveVisualWrap.classList.toggle('is-collapsed', !studioCurveExpanded);
        curveVisualWrap.classList.remove('is-mobile-collapsed');
        curveToggleBtn.setAttribute('aria-expanded', String(studioCurveExpanded));
        curveToggleBtn.textContent = studioCurveExpanded ? L('收合曲線', 'Hide') : L('顯示曲線', 'Chart');
      };
    }
    const personalGrindInputs = Array.from(studio.querySelectorAll('.cv-personal-grind-input'));
    const syncPersonalGrindValue = (nextVal) => {
      const realGrind = document.getElementById('grind');
      personalGrindInputs.forEach(inp => { inp.value = nextVal; });
      if (realGrind) {
        realGrind.value = nextVal;
        realGrind.dispatchEvent(new Event('input', { bubbles: true }));
        realGrind.dispatchEvent(new Event('change', { bubbles: true }));
      }
      renderStudioView(true);
    };
    const stepPersonalGrind = delta => {
      const realGrind = document.getElementById('grind');
      if (!realGrind) return;
      const cur = (personalGrindInputs.find(inp => inp.value.trim())?.value || realGrind.value || '').trim();
      const seed = cur || parseRecommendedGrindMidpoint(grindMainText);
      const next = typeof window.CoffeeStepGrindText === 'function'
        ? window.CoffeeStepGrindText(seed, delta, { grinderId: resolvedGrinderId })
        : seed;
      syncPersonalGrindValue(next);
    };
    studio.querySelectorAll('[data-cv-grind-step]').forEach(btn => {
      btn.onmousedown = e => e.preventDefault();
      btn.onclick = () => stepPersonalGrind(Number(btn.dataset.cvGrindStep) || 0);
    });
    personalGrindInputs.forEach(inp => {
      inp.onchange = () => syncPersonalGrindValue(inp.value.trim());
    });

    // Pending Tasting Banner actions
    const pendingRemindBtn = document.getElementById('cvPendingRemindBtn');
    if (pendingRemindBtn) {
      pendingRemindBtn.onclick = () => {
        if (pendingRemindTimer) clearTimeout(pendingRemindTimer);
        if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
          try { Notification.requestPermission().catch(() => {}); } catch (e) {}
        }
        if (typeof msg === 'function') msg(L('已設定 5 分鐘後提醒補評', '5-minute tasting reminder scheduled'));
        pendingRemindTimer = setTimeout(() => {
          pendingRemindTimer = null;
          const bodyTxt = L('咖啡放溫了，現在適合補填品飲評價。', 'Your brew has cooled — a good moment to add tasting notes.');
          if (typeof msg === 'function') msg(bodyTxt);
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            try { new Notification(L('一隅・咖啡角｜品飲補評提醒', 'Coffee Corner | Tasting Reminder'), { body: bodyTxt }); } catch (e) {}
          }
        }, 5 * 60 * 1000);
      };
    }
    const pendingRateNowBtn = document.getElementById('cvPendingRateNowBtn');
    if (pendingRateNowBtn && recentPendingCups.length) {
      pendingRateNowBtn.onclick = () => {
        const targetCup = recentPendingCups[0];
        const histNavBtn = document.querySelector('nav button[data-tab="history"]');
        if (histNavBtn) histNavBtn.click();
        setTimeout(() => {
          const recTab = Array.from(document.querySelectorAll('#coffeeWorkspace .workspace-tabs button')).find(b => /沖煮紀錄|Brew journal/i.test(b.textContent || ''));
          if (recTab && recTab.getAttribute('aria-pressed') !== 'true' && !overviewActive) recTab.click();
          if (typeof logs === 'function') logs();
          setTimeout(() => {
            const card = document.querySelector(`#entries article[data-cup-id="${targetCup.id}"]`);
            const editBtn = card && (card.querySelector('.ws-pending-edit') || Array.from(card.querySelectorAll('button')).find(b => /補填|Add tasting|品飲|Tasting/i.test(b.dataset.cvOrigText || b.textContent || '')));
            if (editBtn) editBtn.click();
            else if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 60);
        }, 60);
      };
    }

    // Per-bean best spec 1-tap apply
    const applyBestBtn = document.getElementById('cvApplyBeanBestBtn');
    if (applyBestBtn && beanBestSpec && beanBestSpec.bestCup) {
      applyBestBtn.onclick = () => {
        if (typeof run !== 'undefined' && run) {
          if (typeof msg === 'function') msg(L('沖煮計時中無法套用參數', 'Cannot apply parameters during active brew'));
          return;
        }
        if (typeof read !== 'function' || typeof fill !== 'function') return;
        let nextRec = read();
        if (beanBestSpec.bestRatio && typeof window.CoffeeScaleRecipeByRatio === 'function') {
          const scaled = window.CoffeeScaleRecipeByRatio(nextRec, beanBestSpec.bestRatio);
          if (scaled) nextRec = scaled;
        }
        if (beanBestSpec.bestTemp !== null && Number.isFinite(Number(beanBestSpec.bestTemp))) {
          nextRec.temp = Number(beanBestSpec.bestTemp);
        }
        if (beanBestSpec.bestGrind) {
          nextRec.grind = beanBestSpec.bestGrind;
        }
        if (typeof noUndo === 'function') noUndo();
        fill(nextRec);
        renderStudioView(true);
        if (typeof msg === 'function') msg(L('已一鍵套用本豆最佳水溫、研磨與粉水比', 'Applied best temp, grind & ratio for this bean'));
      };
    }

    // Tail-of-bag Clear-Bag 1-tap scale
    const clearBagBtn = document.getElementById('cvStudioClearBagBtn');
    if (clearBagBtn) {
      clearBagBtn.onclick = () => {
        if (typeof run !== 'undefined' && run) {
          if (typeof msg === 'function') msg(L('沖煮計時中無法縮放粉量', 'Cannot scale dose during active brew'));
          return;
        }
        const targetDose = Number(clearBagBtn.dataset.remG);
        const scaleDose = document.getElementById('scaleDose');
        const scaleBtn = document.getElementById('scale');
        if (scaleDose && scaleBtn && Number.isFinite(targetDose) && targetDose > 0) {
          scaleDose.value = String(targetDose);
          scaleBtn.click();
          renderStudioView(true);
        }
      };
    }

    // Filter / Water quick pill
    const fwBtn = document.getElementById('cvStudioFilterWaterBtn');
    if (fwBtn) {
      fwBtn.onclick = async () => {
        try {
          if (!window.CoffeeExperiments && window.CoffeeLazy && typeof window.CoffeeLazy.load === 'function') {
            await window.CoffeeLazy.load('experiments');
          }
          if (window.CoffeeExperiments && typeof window.CoffeeExperiments.openFilterWaterModal === 'function') {
            window.CoffeeExperiments.openFilterWaterModal(read(), payload => {
              const fEl = document.getElementById('filter');
              const wEl = document.getElementById('waterSource');
              if (fEl) {
                fEl.value = payload.filter || '';
                fEl.dispatchEvent(new Event('input', { bubbles: true }));
                fEl.dispatchEvent(new Event('change', { bubbles: true }));
              }
              if (wEl) {
                wEl.value = payload.waterSource || '';
                wEl.dispatchEvent(new Event('input', { bubbles: true }));
                wEl.dispatchEvent(new Event('change', { bubbles: true }));
              }
              renderStudioView(true);
              if (typeof msg === 'function') msg(L('已套用濾紙與水質設定', 'Applied filter & water settings'));
            });
          }
        } catch (err) {
          if (typeof msg === 'function') msg(L('載入濾紙／水質設定失敗，請重試', 'Failed to load filter & water module'));
        }
      };
    }

    // A/B Blind Experiment launcher
    const openAbExpHandler = async () => {
      closeToolsMenu();
      try {
        if (!window.CoffeeExperiments && window.CoffeeLazy && typeof window.CoffeeLazy.load === 'function') {
          await window.CoffeeLazy.load('experiments');
        }
        if (window.CoffeeExperiments && typeof window.CoffeeExperiments.openExperimentModal === 'function') {
          window.CoffeeExperiments.openExperimentModal(read(), (variantRec, meta) => {
            if (typeof run !== 'undefined' && run) {
              if (typeof msg === 'function') msg(L('請先結束或重設進行中的沖煮', 'Reset or finish the active brew first'));
              return;
            }
            if (typeof fill === 'function') {
              cvAbMetaState = { _abSlot: variantRec._abSlot, _abExpId: variantRec._abExpId || '' };
              fill(variantRec);
              renderStudioView(true);
              const label = meta && meta.display ? meta.display.title : L('實驗配方', 'Experiment cup');
              if (typeof msg === 'function') msg(L(`已載入「${label}」，按下開始沖煮即可記錄`, `Loaded "${label}". Start brewing to log!`));
            }
          });
        }
      } catch (err) {
        if (typeof msg === 'function') msg(L('載入 A/B 實驗室失敗，請重試', 'Failed to load A/B Experiment Lab'));
      }
    };
    const expBtn = document.getElementById('cvStudioExpBtn');
    const abManageBtn = document.getElementById('cvStudioAbExpManageBtn');
    if (expBtn) expBtn.onclick = openAbExpHandler;
    if (abManageBtn) abManageBtn.onclick = openAbExpHandler;

    // BLE Smart Scale launcher
    const bleBtn = document.getElementById('cvStudioBleBtn');
    if (bleBtn) {
      bleBtn.onclick = async () => {
        closeToolsMenu();
        try {
          if (!window.CoffeeBleScale && window.CoffeeLazy && typeof window.CoffeeLazy.load === 'function') {
            await window.CoffeeLazy.load('bleScale');
          }
          if (window.CoffeeBleScale && typeof window.CoffeeBleScale.openDialog === 'function') {
            window.CoffeeBleScale.openDialog();
          }
        } catch (err) {
          if (typeof msg === 'function') msg(L('載入藍牙智慧秤模組失敗，請重試', 'Failed to load BLE Scale module'));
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
    const moreBtn = document.getElementById('cvStudioMoreBtn');
    const toolsMenu = document.getElementById('cvStudioToolsMenu');
    const closeToolsMenu = () => {
      if (toolsMenu) toolsMenu.hidden = true;
      if (moreBtn) moreBtn.setAttribute('aria-expanded', 'false');
    };
    if (moreBtn && toolsMenu) {
      moreBtn.onclick = e => {
        e.stopPropagation();
        const willOpen = toolsMenu.hidden;
        toolsMenu.hidden = !willOpen;
        moreBtn.setAttribute('aria-expanded', String(willOpen));
        if (willOpen) {
          const btnRect = moreBtn.getBoundingClientRect();
          const vw = window.innerWidth || 390;
          const pad = 12;
          const menuW = Math.min(toolsMenu.offsetWidth || 210, Math.max(160, vw - pad * 2));
          if (btnRect.right - menuW >= pad && btnRect.right <= vw - pad) {
            toolsMenu.style.right = '0';
            toolsMenu.style.left = 'auto';
            toolsMenu.style.transformOrigin = 'top right';
          } else if (btnRect.left + menuW <= vw - pad && btnRect.left >= pad) {
            toolsMenu.style.left = '0';
            toolsMenu.style.right = 'auto';
            toolsMenu.style.transformOrigin = 'top left';
          } else {
            const clampedLeft = Math.max(pad, Math.min(vw - pad - menuW, btnRect.left));
            toolsMenu.style.left = `${Math.round(clampedLeft - btnRect.left)}px`;
            toolsMenu.style.right = 'auto';
            toolsMenu.style.transformOrigin = 'top center';
          }
        }
      };
    }
    const openDiagHandler = () => {
      closeToolsMenu();
      if (window.CoffeeDiagnostic && typeof window.CoffeeDiagnostic.openDialog === 'function') {
        window.CoffeeDiagnostic.openDialog({ getRecipe: () => (typeof read === 'function' ? read() : null) });
      }
    };
    const diagBtn = document.getElementById('cvStudioDiagBtn');
    const diagTopBtn = document.getElementById('cvStudioDiagTopBtn');
    if (diagBtn) diagBtn.onclick = openDiagHandler;
    if (diagTopBtn) diagTopBtn.onclick = openDiagHandler;
    const editBtn = document.getElementById('cvStudioEditBtn');
    if (editBtn) {
      editBtn.onclick = () => {
        closeToolsMenu();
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
    const schoolBtn = document.getElementById('cvStudioSchoolBtn');
    if (schoolBtn) {
      schoolBtn.onclick = () => {
        closeToolsMenu();
        if (window.CoffeeBrewSchool && typeof window.CoffeeBrewSchool.openDialog === 'function') {
          window.CoffeeBrewSchool.openDialog(r && r.method === '愛樂壓' ? 'aeropress' : 'pourover');
        }
      };
    }
    const coldBrewBtn = document.getElementById('cvStudioColdBrewBtn');
    if (coldBrewBtn) {
      coldBrewBtn.onclick = () => {
        closeToolsMenu();
        if (!window.CoffeeColdBrew) return;
        const curCb = typeof window.CoffeeColdBrew.getActive === 'function' ? window.CoffeeColdBrew.getActive() : null;
        if (curCb && typeof window.CoffeeColdBrew.openFinishDialog === 'function') {
          const w = document.getElementById('cvColdBrewBannerBrew');
          if (w) w.scrollIntoView({ behavior: 'smooth', block: 'center' });
          else window.CoffeeColdBrew.openFinishDialog(curCb);
        } else if (typeof window.CoffeeColdBrew.openDialog === 'function') {
          window.CoffeeColdBrew.openDialog();
        }
      };
    }
    const versionsBtn = document.getElementById('cvStudioVersionsBtn');
    if (versionsBtn) {
      versionsBtn.onclick = () => {
        closeToolsMenu();
        openStudioVersionsModal(savedRecipeRef || r);
      };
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
        ${roastCount > 0 ? `<span class="cv-spec-item"><span class="cv-roast-dots">${roastDotsHtml}</span><span>${esc(fmtRoast(r.roast))}</span></span>` : ''}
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

  function syncGuideStageUi() {
    const guide = document.getElementById('guide');
    if (!guide) return;
    const hint = guide.querySelector(':scope > p.hint');
    if (!hint) return;
    const isDone = (typeof done !== 'undefined' && Boolean(done));
    const reviewPanel = document.getElementById('coffeeReviewPanel');
    hint.hidden = isDone || Boolean(reviewPanel && !reviewPanel.hidden);
  }

  function renderActiveBrewGauge() {
    syncGuideStageUi();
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
      const paceEl = focus.querySelector('#flowPaceGuide');
      const targetEl = focus.querySelector('#flowTarget');
      const addedEl = targetEl && targetEl.nextElementSibling && targetEl.nextElementSibling.tagName === 'P' ? targetEl.nextElementSibling : targetEl;
      if (paceEl) paceEl.after(brewVisualBox);
      else if (addedEl) addedEl.after(brewVisualBox);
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
      const prevStepChanged = lastGaugeKey && lastGaugeKey !== segKey;
      lastGaugeKey = segKey;
      if (prevStepChanged) {
        for (const el of [focus.querySelector('#flowTarget'), focus.querySelector('h3')]) {
          if (!el) continue;
          el.classList.remove('cv-step-change-pulse');
          void el.offsetWidth;
          el.classList.add('cv-step-change-pulse');
        }
      }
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

    const cafeCount = (typeof db !== 'undefined' && Array.isArray(db.cafeLogs)) ? db.cafeLogs.length : 0;
    const passportSummary = (window.CoffeePassport && typeof window.CoffeePassport.computePassport === 'function' && typeof db !== 'undefined')
      ? window.CoffeePassport.computePassport(db).summary
      : null;
    const passportSub = passportSummary
      ? L(`產區 ${passportSummary.unlockedOrigins}/${passportSummary.totalOrigins} · 印章 ${passportSummary.totalUnlocked}`, `${passportSummary.unlockedOrigins}/${passportSummary.totalOrigins} origins`)
      : L('世界產區集章冊', 'Origin stamps');
    const reportSub = L(`${completedCups.length} 沖＋${cafeCount} 外喝`, `${completedCups.length} home + ${cafeCount} café`);
    const insightsSub = completedCups.length >= 2 ? L('味覺指紋・甜蜜點', 'Palate & sweet spot') : L('累積 2 杯解鎖', '2+ brews to plot');
    const wrappedSub = L('6 頁 9:16 故事卡', '6-slide 9:16 story');

    const key = JSON.stringify([cups.length, cafeCount, avgRating, beansList.length, topDripper, passportSub, document.documentElement.lang]);
    if (key !== lastSpecKey) {
      lastSpecKey = key;
      headerBox.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px;">
          <div>
            <div class="cv-serif" style="font-size:clamp(1.28rem,2.4vw,1.5rem);font-weight:600;color:var(--ink);">${L('我的咖啡', 'My Coffee')}</div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <button type="button" class="cv-hair-btn" id="cvJournalCafeBtn">${UI_ICONS.bean}<span>${L('店家紀錄', 'Café Log')}</span></button>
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
        <div class="cv-explore-strip" role="region" aria-label="${L('分析與回顧工具', 'Insights and recap tools')}">
          <button type="button" class="cv-explore-card" id="cvJournalReportBtn">
            <span class="cv-explore-card-title">${L('咖啡月報', 'Monthly Report')}</span>
            <span class="cv-explore-card-sub">${esc(reportSub)}</span>
          </button>
          <button type="button" class="cv-explore-card" id="cvJournalInsightsBtn">
            <span class="cv-explore-card-title">${L('味覺洞察', 'Taste Insights')}</span>
            <span class="cv-explore-card-sub">${esc(insightsSub)}</span>
          </button>
          <button type="button" class="cv-explore-card" id="cvJournalPassportBtn">
            <span class="cv-explore-card-title">${L('產區護照', 'Origin Passport')}</span>
            <span class="cv-explore-card-sub">${esc(passportSub)}</span>
          </button>
          <button type="button" class="cv-explore-card" id="cvJournalWrappedBtn">
            <span class="cv-explore-card-title">${L('年度回顧', 'Annual Wrapped')}</span>
            <span class="cv-explore-card-sub">${esc(wrappedSub)}</span>
          </button>
        </div>
      `;
      const cafeBtn = document.getElementById('cvJournalCafeBtn');
      const repBtn = document.getElementById('cvJournalReportBtn');
      const insBtn = document.getElementById('cvJournalInsightsBtn');
      const passBtn = document.getElementById('cvJournalPassportBtn');
      const wrapBtn = document.getElementById('cvJournalWrappedBtn');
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
      if (passBtn) passBtn.onclick = async () => {
        try {
          if (!window.CoffeePassport && window.CoffeeLazy && typeof window.CoffeeLazy.load === 'function') {
            await window.CoffeeLazy.load('passport');
            ensureJournalHeader();
          }
          if (window.CoffeePassport && typeof window.CoffeePassport.openDialog === 'function') {
            window.CoffeePassport.openDialog();
          }
        } catch (err) {
          if (typeof msg === 'function') msg(L('載入產區護照失敗，請檢查連線後重試', 'Failed to load Origin Passport'));
        }
      };
      if (wrapBtn) wrapBtn.onclick = async () => {
        try {
          if (window.CoffeeLazy && typeof window.CoffeeLazy.ensure === 'function') {
            await window.CoffeeLazy.ensure(['wrapped', 'passport']);
            ensureJournalHeader();
          } else if (!window.CoffeeWrapped && window.CoffeeLazy && typeof window.CoffeeLazy.load === 'function') {
            await window.CoffeeLazy.load('wrapped');
          }
          if (window.CoffeeWrapped && typeof window.CoffeeWrapped.openDialog === 'function') {
            window.CoffeeWrapped.openDialog();
          }
        } catch (err) {
          if (typeof msg === 'function') msg(L('載入年度回顧失敗，請檢查連線後重試', 'Failed to load Annual Wrapped'));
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
          }, true);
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
    } else if (explicitSubBtn && wsTabs) {
      const subBtns = Array.from(wsTabs.querySelectorAll('button:not(#cvWorkspaceOverviewTab)'));
      const idx = subBtns.indexOf(explicitSubBtn);
      if (idx === 0) {
        if (beanPane) beanPane.hidden = false;
        if (gearPane) gearPane.hidden = true;
        if (recordsPane) recordsPane.hidden = true;
      } else if (idx === 1) {
        if (beanPane) beanPane.hidden = true;
        if (gearPane) gearPane.hidden = false;
        if (recordsPane) recordsPane.hidden = true;
      } else if (idx === 2) {
        if (beanPane) beanPane.hidden = true;
        if (gearPane) gearPane.hidden = true;
        if (recordsPane) recordsPane.hidden = false;
      }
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
    const cx = 75, cy = 74, maxR = 48;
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

    const hasSparseNote = countA < 3 && (!cupB || axes.filter(a => getVal(cupB, a.key) > 0).length < 3);
    const sparseNote = hasSparseNote
      ? `<text x="75" y="156" fill="var(--ink-3)" font-size="8.5" text-anchor="middle">${L('維度未滿 3 項，以點標示', '<3 axes rated (points)')}</text>`
      : '';
    const vbH = hasSparseNote ? 164 : 150;
    const svgH = hasSparseNote ? Math.round((size * vbH) / 150) : size;

    return `<svg width="${size}" height="${svgH}" viewBox="0 0 150 ${vbH}" style="display:block;margin:0 auto">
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
      if (!existingEmpty || existingEmpty.dataset.lang !== langKey || existingEmpty.dataset.hasQ !== (q ? '1' : '0')) {
        if (existingEmpty) existingEmpty.remove();
        const emptyCard = document.createElement('div');
        emptyCard.className = 'cv-empty-state cv-empty-editorial';
        emptyCard.dataset.lang = langKey;
        emptyCard.dataset.hasQ = q ? '1' : '0';
        emptyCard.setAttribute('data-coffee-user-text', 'true');
        const kickerTxt = q ? 'SEARCH' : 'BREW JOURNAL';
        const titleTxt = q
          ? L('找不到相符紀錄', 'No matching entries')
          : L('尚未記錄沖煮日記', 'Your brew journal is empty');
        const msgTxt = q
          ? L('調整關鍵字或篩選條件後再試。', 'Try adjusting your search terms or filters.')
          : L('完成一次引導沖煮，或點下方「補記一杯」開始累積你的風味庫。', 'Finish a brew or tap Log a brew below to start your journal.');
        emptyCard.innerHTML = `
          <span class="cv-empty-kicker">${esc(kickerTxt)}</span>
          <span class="cv-empty-rule" aria-hidden="true"></span>
          <div class="cv-empty-title cv-serif">${esc(titleTxt)}</div>
          <div class="cv-empty-text">${esc(msgTxt)}</div>
          ${!q ? `<button type="button" class="cv-empty-cta" id="cvEmptyJournalCta">${L('＋ 補記一杯', '＋ Log a brew')}</button>` : ''}
        `;
        const ctaBtn = emptyCard.querySelector('#cvEmptyJournalCta');
        if (ctaBtn) ctaBtn.onclick = () => document.getElementById('addCupEntry')?.click();
        entriesRoot.append(emptyCard);
      }
      return;
    } else if (existingEmpty) {
      existingEmpty.remove();
    }

    Array.from(entriesRoot.children).filter(el => el && el.tagName === 'ARTICLE').forEach((card, idx) => {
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
        if (r.dripper || r.method) {
          const methodDisp = r.dripper || (en ? ({ '手沖': 'Pour-over', '愛樂壓': 'AeroPress', '浸泡式': 'Immersion', '越南滴濾壺': 'Vietnamese phin', '其他': 'Other' }[r.method] || r.method) : r.method);
          specs.push(`<span class="cv-cup-inline-spec">${UI_ICONS.dripper}<span>${esc(methodDisp)}</span></span>`);
        }
        const actualW = Number(cup.actualWater);
        const waterDisp = (Number.isFinite(actualW) && actualW > 0 && Math.abs(actualW - Number(sum.water)) > 0.05)
          ? L(`實注 ${actualW}g（計畫 ${sum.water}g）`, `${actualW}g actual (${sum.water}g plan)`)
          : `${esc(sum.water)}g`;
        specs.push(`<span class="cv-cup-inline-spec cv-mono">${esc(r.dose)}g / ${waterDisp}</span>`);
        if (typeof db !== 'undefined' && db.beanCatalog && Array.isArray(db.beanCatalog.items) && r.bean && Number(r.dose) > 0) {
          const bm = (r.beanId ? db.beanCatalog.items.find(x => x && x.id === r.beanId) : null)
            || db.beanCatalog.items.find(x => x && x.active && x.bean === r.bean)
            || db.beanCatalog.items.find(x => x && x.bean === r.bean);
          if (bm && Number(bm.bagPrice) > 0 && Number(bm.bagWeight) > 0) {
            const cCost = Math.round((Number(bm.bagPrice) / Number(bm.bagWeight)) * Number(r.dose));
            specs.push(`<span class="cv-cup-inline-spec cv-mono">${cup.incomplete ? L(`約 $${cCost}（未扣豆）`, `~$${cCost} (not deducted)`) : L(`約 $${cCost}`, `~$${cCost}`)}</span>`);
          }
        }
        const tempDur = [Number.isFinite(Number(r.temp)) ? `${esc(r.temp)}°C` : '', esc(dur)].filter(Boolean).join(' · ');
        if (tempDur) specs.push(`<span class="cv-cup-inline-spec cv-mono">${tempDur}</span>`);
        const strengthDisp = cup.strength ? fmtStrength(cup.strength) : '';
        const ratingMeta = [
          Number(cup.rating) > 0 ? `${esc(cup.rating)}/5` : L('未評分', 'Unrated'),
          strengthDisp ? esc(strengthDisp) : ''
        ].filter(Boolean).join(' · ');
        specs.push(`<span class="cv-cup-inline-spec accent cv-mono">${UI_ICONS.starFilled}<span>${ratingMeta}</span></span>`);
        chipsRow.innerHTML = specs.join('');
        if (smallEl) smallEl.after(chipsRow);
        else card.prepend(chipsRow);
      }

      if (!cup.taste && rawInfoP && rawInfoP.nextElementSibling && rawInfoP.nextElementSibling.tagName === 'P') {
        const emptyTasteP = rawInfoP.nextElementSibling;
        const expectedEmptyTaste = L('未填風味', 'No tasting notes');
        if (emptyTasteP.textContent === '未填風味' || emptyTasteP.textContent === 'No tasting notes') {
          if (emptyTasteP.textContent !== expectedEmptyTaste) emptyTasteP.textContent = expectedEmptyTaste;
        }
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
        // 1-Tap Same-Bean Diff button (when a prior completed cup of the same bean exists)
        const oldDiffBtn = actionRow.querySelector('.cv-diff-compare-btn');
        if (oldDiffBtn) oldDiffBtn.remove();
        const cupBeanId = cup.recipe && cup.recipe.beanId ? String(cup.recipe.beanId).trim() : '';
        const cupBeanName = cup.recipe && cup.recipe.bean ? String(cup.recipe.bean).trim() : '';
        if (cupBeanId || cupBeanName) {
          const cupMs = Date.parse(cup.date) || 0;
          const cupIdx = db.cups.indexOf(cup);
          const priorSameBean = db.cups
            .map((other, oIdx) => ({ other, oIdx, ms: Date.parse(other && other.date) || 0 }))
            .filter(({ other, oIdx, ms }) => {
              if (!other || other.id === cup.id || other.incomplete || !other.recipe) return false;
              const match = cupBeanId
                ? (other.recipe.beanId === cupBeanId || (!other.recipe.beanId && cupBeanName && String(other.recipe.bean || '').trim() === cupBeanName))
                : (String(other.recipe.bean || '').trim() === cupBeanName);
              if (!match) return false;
              return ms < cupMs || (ms === cupMs && oIdx > cupIdx);
            })
            .sort((a, b) => (b.ms - a.ms) || (a.oIdx - b.oIdx));
          const prevCup = priorSameBean[0] ? priorSameBean[0].other : null;
          if (prevCup) {
            const diffBtn = document.createElement('button');
            diffBtn.type = 'button';
            diffBtn.className = 'cv-diff-compare-btn';
            diffBtn.dataset.cvOrigText = '差異對照';
            setBtnIcon(diffBtn, 'compare', en ? 'Diff' : '差異對照', en ? 'Compare with previous brew of this bean' : '與同豆上一杯差異對照');
            diffBtn.onclick = async () => {
              try {
                if (!window.CoffeeExperiments && window.CoffeeLazy && typeof window.CoffeeLazy.load === 'function') {
                  await window.CoffeeLazy.load('experiments');
                }
                if (window.CoffeeExperiments && typeof window.CoffeeExperiments.openCupDiffDialog === 'function') {
                  window.CoffeeExperiments.openCupDiffDialog(prevCup, cup);
                }
              } catch (err) {
                if (typeof msg === 'function') msg(L('載入差異對照工具失敗，請重試', 'Failed to load diff tool'));
              }
            };
            const delInRow = actionRow.querySelector('.cv-icon-danger');
            if (delInRow) delInRow.before(diffBtn);
            else actionRow.append(diffBtn);
          }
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

    const beanEmpty = beanPanel.querySelector('.ws-bean-empty');
    if (beanEmpty && (!beanEmpty.querySelector('.cv-empty-editorial-inner') || beanEmpty.dataset.cvEditorialLang !== langKey)) {
      beanEmpty.classList.remove('cv-has-art');
      beanEmpty.classList.add('cv-empty-editorial');
      beanEmpty.dataset.cvEditorialLang = langKey;
      const origText = (beanEmpty.dataset.cvOrigEmptyText || beanEmpty.textContent || '').trim();
      beanEmpty.dataset.cvOrigEmptyText = origText;
      beanEmpty.replaceChildren();
      const inner = document.createElement('div');
      inner.className = 'cv-empty-editorial-inner';
      const kicker = document.createElement('span');
      kicker.className = 'cv-empty-kicker';
      kicker.textContent = 'BEAN CATALOG';
      const rule = document.createElement('span');
      rule.className = 'cv-empty-rule';
      rule.setAttribute('aria-hidden', 'true');
      const title = document.createElement('div');
      title.className = 'cv-empty-title cv-serif';
      title.textContent = L('尚無咖啡豆紀錄', 'No coffee beans yet');
      const txtDiv = document.createElement('div');
      txtDiv.className = 'cv-empty-text';
      txtDiv.textContent = origText || L('新增手邊的咖啡豆或拍豆袋辨識，追蹤養豆天數與剩餘克數。', 'Add a bean or scan a bag to track resting days and remaining weight.');
      const addCta = document.createElement('button');
      addCta.type = 'button';
      addCta.className = 'cv-empty-cta';
      addCta.setAttribute('data-coffee-user-text', 'true');
      addCta.textContent = L('＋ 新增咖啡豆', '＋ Add coffee bean');
      addCta.onclick = () => {
        const firstAdd = beanPanel.querySelector('.cv-bean-actions-wrap button, :scope > button');
        if (firstAdd) firstAdd.click();
      };
      inner.append(kicker, rule, title, txtDiv, addCta);
      beanEmpty.append(inner);
    }

    const beanBoxes = Array.from(beanPanel.querySelectorAll('.ws-bean-list > article.box, :scope > article.box'));
    const beans = db.beanCatalog.items;
    beanBoxes.forEach((box, idx) => {
      const b = box.dataset.beanId ? beans.find(x => x.id === box.dataset.beanId) : beans[idx];
      if (!b) return;
      box.classList.add('cv-roaster-card');
      box.style.setProperty('--roast-stripe', roastStripeColor(b.roast));

      let roastRow = box.querySelector('.cv-bean-roast-row');
      if (!roastRow || roastRow.dataset.lang !== langKey || roastRow.dataset.roast !== (b.roast || '')) {
        if (roastRow) roastRow.remove();
        const dots = roastDotsCount(b.roast);
        if (dots > 0) {
          let dotsHtml = '';
          for (let i = 1; i <= 5; i++) dotsHtml += `<span class="cv-roast-dot ${i <= dots ? 'filled' : ''}"></span>`;
          const row = document.createElement('div');
          row.className = 'cv-bean-roast-row cv-specs-line';
          row.dataset.lang = langKey;
          row.dataset.roast = b.roast || '';
          row.style.marginTop = '6px';
          row.style.paddingTop = '6px';
          row.setAttribute('data-coffee-user-text', 'true');
          row.innerHTML = `<span class="cv-spec-item"><span class="cv-roast-dots">${dotsHtml}</span><span>${esc(fmtRoast(b.roast))}</span></span>`;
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
    // Preserve Frankenbrew beanComponents & A/B slot metadata across read()/fill()
    if (typeof window.read === 'function' && !window.read._cvV4Wrapped) {
      const origRead = window.read;
      const wrappedRead = function (...args) {
        const r = origRead.apply(this, args);
        if (r && cvBeanComponentsState && r.bean === cvBeanComponentsState.beanName && Array.isArray(cvBeanComponentsState.components) && cvBeanComponentsState.components.length) {
          r.beanComponents = JSON.parse(JSON.stringify(cvBeanComponentsState.components));
        }
        if (r && cvAbMetaState && cvAbMetaState._abSlot) {
          r._abSlot = cvAbMetaState._abSlot;
          if (cvAbMetaState._abExpId) r._abExpId = cvAbMetaState._abExpId;
        }
        return r;
      };
      wrappedRead._cvV4Wrapped = true;
      window.read = wrappedRead;
    }
    if (typeof window.fill === 'function' && !window.fill._cvV4Wrapped) {
      const origFill = window.fill;
      const wrappedFill = function (r, ...rest) {
        if (r && Array.isArray(r.beanComponents) && r.beanComponents.length) {
          cvBeanComponentsState = {
            beanName: String(r.bean || ''),
            components: JSON.parse(JSON.stringify(r.beanComponents))
          };
        } else {
          cvBeanComponentsState = null;
        }
        if (r && r._abSlot) {
          cvAbMetaState = { _abSlot: r._abSlot, _abExpId: r._abExpId || '' };
        } else {
          cvAbMetaState = null;
        }
        return origFill.call(this, r, ...rest);
      };
      wrappedFill._cvV4Wrapped = true;
      window.fill = wrappedFill;
    }

    applyTheme(currentTheme, false);
    ensureHeaderLayout();
    ensureSettingsThemeBox();
    ensureSettingsGroupedCards();
    setTimeout(ensureSettingsGroupedCards, 750);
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
        const compEl = document.getElementById('comparison');
        if (compEl && compEl.children.length && typeof compEl.scrollIntoView === 'function') {
          compEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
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

    const SWIPE_TABS = ['brew', 'history', 'settings'];
    let lastMainTabId = (() => {
      const h = (typeof location !== 'undefined' ? location.hash.slice(1) : '');
      return SWIPE_TABS.includes(h) ? h : 'brew';
    })();

    function applyTabDirectionClass(nextTabId) {
      const prevIdx = SWIPE_TABS.indexOf(lastMainTabId);
      const nextIdx = SWIPE_TABS.indexOf(nextTabId);
      if (nextIdx !== -1) lastMainTabId = nextTabId;
      if (prevIdx === -1 || nextIdx === -1 || prevIdx === nextIdx) return;
      const targetSec = document.getElementById(nextTabId);
      if (!targetSec) return;
      const cls = nextIdx > prevIdx ? 'cv-swipe-from-right' : 'cv-swipe-from-left';
      targetSec.classList.remove('cv-swipe-from-right', 'cv-swipe-from-left');
      void targetSec.offsetWidth;
      targetSec.classList.add(cls);
      setTimeout(() => targetSec.classList.remove('cv-swipe-from-right', 'cv-swipe-from-left'), 320);
    }

    function setupSwipeNavigation() {
      const mainEl = document.querySelector('main');
      if (!mainEl || mainEl.dataset.cvSwipeBound) return;
      mainEl.dataset.cvSwipeBound = '1';

      let startX = 0;
      let startY = 0;
      let startTime = 0;
      let lockedAxis = null; // 'x' | 'y' | null
      let activeSec = null;
      let curIdx = -1;
      let lastDx = 0;

      const isBlockedTarget = el => {
        if (!el || !el.closest) return true;
        if (el.closest('input, textarea, select, [contenteditable="true"], .scroll, table, dialog, .cv-dose-group')) return true;
        let node = el;
        while (node && node !== mainEl && node !== document.body) {
          if (node.scrollWidth > node.clientWidth + 6) {
            const ov = getComputedStyle(node).overflowX;
            if (ov === 'auto' || ov === 'scroll') return true;
          }
          node = node.parentElement;
        }
        return false;
      };

      const resetDrag = (animateBack = true) => {
        if (!activeSec) return;
        const sec = activeSec;
        if (animateBack && sec.style.transform) {
          sec.style.transition = 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)';
          sec.style.transform = '';
          setTimeout(() => { sec.style.transition = ''; }, 210);
        } else {
          sec.style.transition = '';
          sec.style.transform = '';
        }
        activeSec = null;
        lockedAxis = null;
        lastDx = 0;
      };

      mainEl.addEventListener('touchstart', e => {
        if (!e.touches || e.touches.length !== 1) { resetDrag(false); return; }
        if (document.querySelector('dialog[open]')) return;
        const guideSec = document.getElementById('guide');
        if (guideSec && !guideSec.hidden) return; // 沖煮計時中禁止手勢切頁，避免誤觸
        if (isBlockedTarget(e.target)) return;

        const visibleTab = SWIPE_TABS.find(id => {
          const s = document.getElementById(id);
          return s && !s.hidden;
        });
        if (!visibleTab) return;
        // 編輯配方表單展開時避免誤滑打斷輸入
        if (visibleTab === 'brew') {
          const brewSec = document.getElementById('brew');
          if (brewSec && !brewSec.classList.contains('cv-editor-collapsed')) return;
        }

        curIdx = SWIPE_TABS.indexOf(visibleTab);
        activeSec = document.getElementById(visibleTab);
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        startTime = Date.now();
        lockedAxis = null;
        lastDx = 0;
      }, { passive: true });

      mainEl.addEventListener('touchmove', e => {
        if (!activeSec || !e.touches || e.touches.length !== 1) return;
        const dx = e.touches[0].clientX - startX;
        const dy = e.touches[0].clientY - startY;
        if (!lockedAxis) {
          if (Math.abs(dx) < 14 && Math.abs(dy) < 14) return;
          if (Math.abs(dx) > Math.abs(dy) * 1.4) {
            lockedAxis = 'x';
          } else {
            lockedAxis = 'y';
            resetDrag(false);
            return;
          }
        }
        if (lockedAxis !== 'x') return;
        lastDx = dx;
        const goingNext = dx < 0;
        const hasTarget = goingNext ? curIdx < SWIPE_TABS.length - 1 : curIdx > 0;
        const factor = hasTarget ? 0.26 : 0.08;
        const cap = hasTarget ? 48 : 16;
        const shift = Math.max(-cap, Math.min(cap, dx * factor));
        activeSec.style.transition = 'none';
        activeSec.style.transform = `translateX(${shift.toFixed(1)}px)`;
      }, { passive: true });

      mainEl.addEventListener('touchend', () => {
        if (!activeSec || lockedAxis !== 'x') { resetDrag(false); return; }
        const elapsed = Math.max(1, Date.now() - startTime);
        const velocity = Math.abs(lastDx) / elapsed;
        const triggered = Math.abs(lastDx) >= 64 || (Math.abs(lastDx) >= 42 && velocity >= 0.42);
        const targetIdx = lastDx < 0 ? curIdx + 1 : curIdx - 1;
        if (triggered && targetIdx >= 0 && targetIdx < SWIPE_TABS.length) {
          const nextTab = SWIPE_TABS[targetIdx];
          resetDrag(false);
          const btn = document.querySelector(`nav button[data-tab="${nextTab}"]`);
          if (btn) {
            if (navigator.vibrate) {
              try { navigator.vibrate(10); } catch (err) {}
            }
            btn.click();
          }
        } else {
          resetDrag(true);
        }
      }, { passive: true });

      mainEl.addEventListener('touchcancel', () => resetDrag(true), { passive: true });
    }
    setupSwipeNavigation();

    // =========================================================================
    // Share Card 3-Style Segmented Picker (Classic / Receipt / Note)
    // Coordinates cleanly with coffee-workspace.js via window.__cvShareCardStyle
    // and window.__cvRedrawShareCard (zero monkey-patching of CoffeeCardB/CoffeeQR).
    // =========================================================================
    if (!window.__cvShareCardStyle) window.__cvShareCardStyle = 'classic';

    function enhanceShareCardModal() {
      const dialogs = document.querySelectorAll('dialog.workspace-dialog');
      for (const dlg of dialogs) {
        const canvas = dlg.querySelector('canvas');
        const fmtSel = Array.from(dlg.querySelectorAll('select')).find(s => s.querySelector('option[value="square"]') && s.querySelector('option[value="story"]'));
        if (!canvas || !fmtSel) continue;
        const controlsHost = fmtSel.closest('div');
        if (!controlsHost) continue;

        dlg.classList.add('cv-share-dialog');

        // Organize desktop 2-column layout (.cv-share-modal-body: controls left, canvas right)
        if (!dlg.querySelector('.cv-share-modal-body')) {
          const bodyWrap = document.createElement('div');
          bodyWrap.className = 'cv-share-modal-body';
          const leftCol = document.createElement('div');
          leftCol.className = 'cv-share-modal-controls';
          const rightCol = document.createElement('div');
          rightCol.className = 'cv-share-modal-preview';
          const actWrap = document.createElement('div');
          actWrap.className = 'cv-share-modal-actions';

          const directChildren = Array.from(dlg.children);
          const heading = directChildren.find(el => el.tagName === 'H2');
          for (const ch of directChildren) {
            if (ch === heading) continue;
            if (ch === canvas) {
              rightCol.append(ch);
            } else if (ch.tagName === 'BUTTON') {
              actWrap.append(ch);
            } else {
              leftCol.append(ch);
            }
          }
          if (actWrap.children.length) leftCol.append(actWrap);
          bodyWrap.append(leftCol, rightCol);
          dlg.append(bodyWrap);
        }

        const themeSel = Array.from(controlsHost.querySelectorAll('select')).find(
          s => s !== fmtSel && s.querySelector('option[value="sumi"]')
        );
        const syncThemeSelectState = (styleId) => {
          if (!themeSel) return;
          const isClassic = styleId === 'classic';
          themeSel.disabled = !isClassic;
          const themeLbl = themeSel.closest('label');
          if (themeLbl) {
            themeLbl.classList.toggle('cv-share-theme-disabled', !isClassic);
            themeLbl.title = isClassic ? '' : L('僅「經典」版面套用 12 色卡片風格', '12-theme palette applies to Classic layout only');
          }
        };

        let wrap = dlg.querySelector('#cvShareCardStyleWrap');
        const langKey = document.documentElement.lang;
        const curStyle = window.__cvShareCardStyle || 'classic';
        if (!wrap || wrap.dataset.lang !== langKey) {
          if (wrap) wrap.remove();
          wrap = document.createElement('div');
          wrap.id = 'cvShareCardStyleWrap';
          wrap.className = 'cv-card-style-wrap';
          wrap.dataset.lang = langKey;
          wrap.setAttribute('data-coffee-user-text', 'true');

          const lbl = document.createElement('span');
          lbl.className = 'cv-card-style-label';
          lbl.textContent = L('分享卡版面風格', 'Card template');

          const seg = document.createElement('div');
          seg.id = 'cvShareCardStyleSeg';
          seg.className = 'cv-card-style-seg';
          seg.setAttribute('role', 'group');
          seg.setAttribute('aria-label', L('分享卡版面風格', 'Card template'));

          const styleItems = [
            ['classic', '經典', 'Classic'],
            ['receipt', '熱感收據', 'Receipt'],
            ['note', '手寫小卡', 'Note']
          ];
          for (const [id, zh, enLbl] of styleItems) {
            const b = document.createElement('button');
            b.type = 'button';
            b.dataset.cardStyle = id;
            b.setAttribute('aria-pressed', String(curStyle === id));
            b.textContent = L(zh, enLbl);
            b.onclick = () => {
              window.__cvShareCardStyle = id;
              seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.cardStyle === id)));
              syncThemeSelectState(id);
              if (typeof window.__cvRedrawShareCard === 'function') {
                window.__cvRedrawShareCard();
              } else {
                fmtSel.dispatchEvent(new Event('input', { bubbles: true }));
              }
            };
            seg.append(b);
          }

          wrap.append(lbl, seg);
          controlsHost.prepend(wrap);
        } else {
          wrap.querySelectorAll('button[data-card-style]').forEach(x => {
            x.setAttribute('aria-pressed', String(x.dataset.cardStyle === curStyle));
          });
        }
        syncThemeSelectState(curStyle);
      }
    }
    enhanceShareCardModal();

    // Close Studio ⋯ Tools popover on outside click or Escape
    document.addEventListener('click', e => {
      const toolsMenu = document.getElementById('cvStudioToolsMenu');
      const moreBtn = document.getElementById('cvStudioMoreBtn');
      if (!toolsMenu || toolsMenu.hidden) return;
      if (toolsMenu.contains(e.target) || (moreBtn && moreBtn.contains(e.target))) return;
      toolsMenu.hidden = true;
      if (moreBtn) moreBtn.setAttribute('aria-expanded', 'false');
    });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      const toolsMenu = document.getElementById('cvStudioToolsMenu');
      const moreBtn = document.getElementById('cvStudioMoreBtn');
      if (toolsMenu && !toolsMenu.hidden) {
        toolsMenu.hidden = true;
        if (moreBtn) {
          moreBtn.setAttribute('aria-expanded', 'false');
          moreBtn.focus();
        }
      }
    });

    // Optional subtle Easter-egg: 5 rapid taps on footer toggles classic badges
    const footerEl = document.getElementById('storageStatus');
    if (footerEl && !footerEl.dataset.cvTapBound) {
      footerEl.dataset.cvTapBound = '1';
      let tapCount = 0;
      let tapTimer = 0;
      footerEl.addEventListener('click', () => {
        tapCount += 1;
        clearTimeout(tapTimer);
        tapTimer = setTimeout(() => { tapCount = 0; }, 1400);
        if (tapCount >= 5) {
          tapCount = 0;
          const next = !hasClassicBadges();
          try {
            if (next) localStorage.setItem(CLASSIC_BADGE_KEY, '1');
            else localStorage.removeItem(CLASSIC_BADGE_KEY);
          } catch (_) {}
          updateBrandLogo(true);
          refreshThemePickers();
          if (typeof msg === 'function') {
            msg(next ? L('已開啟經典主題徽章', 'Classic theme badges enabled') : L('已切換回預設咖啡徽章', 'Restored default coffee emblem'));
          }
        }
      });
    }

    if (typeof window.addEventListener === 'function') {
      window.addEventListener('coffee-grinder-change', () => {
        renderStudioView(true);
      });
      window.addEventListener('coffee-tab-change', e => {
        const d = e && e.detail;
        if (!d) return;
        if (SWIPE_TABS.includes(d.id)) {
          applyTabDirectionClass(d.id);
        }
        if (d.raw === 'brew-edit') {
          setStudioEditorExpanded(true, false);
        } else if (d.id === 'brew') {
          setStudioEditorExpanded(false, false);
          renderStudioView(true);
        } else if (d.id === 'settings') {
          ensureSettingsGroupedCards();
        } else if (d.id === 'history') {
          // Idle-prefetch Origin Passport summary when visiting My Coffee
          if (!window.CoffeePassport && window.CoffeeLazy && typeof window.CoffeeLazy.load === 'function') {
            setTimeout(() => {
              window.CoffeeLazy.load('passport').then(() => ensureJournalHeader()).catch(() => {});
            }, 300);
          }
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
        ensureSettingsGroupedCards();
        ensureEditorStickyBar();
        if (themeDialog && themeDialog.open) openThemeDialog();
        updateSyncPill();
        enhanceCompactButtons();
        renderStudioView(true);
        renderRecipeWaterChart();
        renderActiveBrewGauge();
        enhanceJournalEntries();
        enhanceBeanCatalogDots();
        enhanceShareCardModal();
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
        enhanceShareCardModal();
      });
    }
    window.CoffeeScheduleVisualSync = scheduleVisualSync;
    for (const ev of ['input', 'change', 'click']) {
      document.addEventListener(ev, scheduleVisualSync, { passive: true });
    }
    // 僅於沖煮計時中啟用 250ms 高頻重繪，閒置或背景分頁時停止輪詢耗電
    setInterval(() => {
      if (document.hidden) return;
      if (typeof run !== 'undefined' && run && typeof running !== 'undefined' && running) {
        renderActiveBrewGauge();
        renderStudioView();
      }
    }, 250);
    setInterval(() => {
      if (!document.hidden) {
        updateSyncPill();
        if (typeof run !== 'undefined' && run) renderActiveBrewGauge();
      }
    }, 2500);

    document.documentElement.classList.remove('cv-booting');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initVisualUI);
  } else {
    initVisualUI();
  }
})();
