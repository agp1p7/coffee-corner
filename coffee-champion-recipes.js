(function () {
  'use strict';

  const copy = x => JSON.parse(JSON.stringify(x));
  const round1 = v => Math.max(0.1, Math.round(Number(v) * 10) / 10);
  const newId = () => (typeof uid === 'function' ? uid() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const STEP_TYPES = (typeof CoffeeSteps !== 'undefined' && CoffeeSteps.TYPES)
    ? CoffeeSteps.TYPES
    : ['悶蒸注水', '注水', '等待／斷水', '攪拌／繞圈', '下壓', '開關閥門', '滴濾／等待完成', '繞圈注水', '中心注水', '攪拌', '後加水（bypass）', '後加冰塊'];
  const POUR_SET = new Set([STEP_TYPES[0], STEP_TYPES[1], STEP_TYPES[7], STEP_TYPES[8]]);
  const MANUAL_SET = new Set([STEP_TYPES[10], STEP_TYPES[11]]);

  function splitTotal(total, parts) {
    const raw = [];
    let acc = 0;
    for (let i = 0; i < parts - 1; i++) {
      const val = round1(total / parts);
      raw.push(val);
      acc = Math.round((acc + val) * 10) / 10;
    }
    raw.push(round1(total - acc));
    return raw;
  }

  /**
   * 建構粕谷哲 4:6 法動態步驟
   * @param {number} totalWater 總注水量 (g)
   * @param {'balance'|'sweet'|'bright'} tasteMode 前 40% 甜酸比例
   * @param {'light'|'standard'|'strong'} strengthMode 後 60% 濃淡段數
   * @param {'zh-Hant'|'en'} lang 語系
   */
  function buildTetsu46Steps(totalWater, tasteMode = 'balance', strengthMode = 'standard', lang = 'zh-Hant') {
    const en = lang === 'en';
    const first40 = Math.round(totalWater * 0.4 * 10) / 10;
    const last60 = round1(totalWater - first40);

    let p1Ratio = 0.5;
    if (tasteMode === 'sweet') p1Ratio = 5 / 12;
    else if (tasteMode === 'bright') p1Ratio = 7 / 12;

    const p1 = round1(first40 * p1Ratio);
    const p2 = round1(first40 - p1);

    const partCount = strengthMode === 'light' ? 2 : strengthMode === 'strong' ? 4 : 3;
    const tailPours = splitTotal(last60, partCount);
    const waitSec = strengthMode === 'strong' ? 25 : 30;
    const allPours = [p1, p2, ...tailPours];
    const steps = [];

    let cum = 0;
    allPours.forEach((water, idx) => {
      cum = Math.round((cum + water) * 10) / 10;
      const isLast = idx === allPours.length - 1;
      let type = STEP_TYPES[7]; // 繞圈注水
      let note = '';

      if (idx === 0) {
        type = STEP_TYPES[0]; // 悶蒸注水
        const tasteHint = tasteMode === 'sweet'
          ? (en ? 'First 40% (Sweet focus): lower 1st pour slows early extraction' : '前 40%（偏甜設定）：減少第一段水量，保留更多甜感空間')
          : tasteMode === 'bright'
            ? (en ? 'First 40% (Bright focus): higher 1st pour highlights acidity' : '前 40%（偏酸設定）：提高第一段水量，拉出明亮果酸')
            : (en ? 'First 40% (Balanced 50/50): bloom saturation' : '前 40%（標準平衡 5:5）：均勻浸潤排氣');
        note = tasteHint;
      } else if (idx === 1) {
        note = en
          ? `Second pour to 40% (${cum} g) after full drawdown`
          : `前 40% 完成（累計 ${cum}g），建議待前段流乾後再注水`;
      } else {
        const tailIdx = idx - 1;
        note = en
          ? `Last 60% part ${tailIdx}/${partCount} (cum. ${cum} g)`
          : `後 60% 濃淡調整 第 ${tailIdx}/${partCount} 段（累計 ${cum}g）`;
      }

      steps.push({ type, sec: 15, water, note });
      if (!isLast) {
        steps.push({
          type: STEP_TYPES[2], // 等待／斷水
          sec: waitSec,
          water: 0,
          note: en ? 'Wait until water bed drains completely before next pour' : '等待粉層液面流乾後再進行下一段注水'
        });
      } else {
        steps.push({
          type: STEP_TYPES[6], // 滴濾／等待完成
          sec: 30,
          water: 0,
          note: en ? 'Allow complete drawdown (~3:30 total); coarse grind prevents bitterness' : '等待完全滴濾完成（總時間約 3:30），粗研磨即使拉長時間也不易過萃'
        });
      }
    });

    return steps;
  }

  const CHAMPIONS = [
    {
      id: 'tetsu-46',
      category: 'wbrc',
      barista: '粕谷哲 Tetsu Kasuya',
      baristaEn: 'Tetsu Kasuya',
      title: '4:6 手沖法（酸甜濃淡可調）',
      titleEn: '4:6 Method (Interactive Sweetness & Strength)',
      name: '粕谷哲 Tetsu｜4:6 法',
      badge: '2016 WBrC 世界冠軍',
      badgeEn: '2016 WBrC Champion',
      method: '手沖',
      dripper: 'HARIO V60 02',
      shape: '錐形',
      material: '樹脂／塑膠',
      filter: 'V60 漂白濾紙',
      roast: '淺焙',
      dose: 20,
      temp: 92,
      waterSource: '軟水（約 50–80 ppm）',
      grindGuide: '粗研磨（C5 Pro 刻度 1圈3.2 ～ 1圈6.2）',
      grindGuideEn: 'Coarse (C5 Pro dial 1r 3.2 to 1r 6.2)',
      grindMinUm: 820,
      grindMaxUm: 950,
      grindLevel: '粗研磨',
      grindLevelEn: 'Coarse',
      summary: '世界最知名手沖理論：前 40% 兩段水量比例決定甜度與酸度；後 60% 分割段數決定濃度與醇厚度。每次注水均須等液面流乾再續注。',
      summaryEn: 'Split total water 40% / 60%: the first 40% tunes sweetness vs acidity; the remaining 60% pours adjust body and strength. Wait for drawdown between pours.',
      custom46: true,
      baseTotalWater: 300,
      notes: '【推薦研磨】粗研磨（C5 Pro 轉盤刻度約 1圈3.2 ～ 1圈6.2，從完全鎖死歸零起算，一圈16大格(48響)）。水溫淺焙 92–93°C / 中深焙 83–88°C。關鍵在於每段等待濾杯幾乎流乾再注水。',
      steps: buildTetsu46Steps(300, 'balance', 'standard', 'zh-Hant')
    },
    {
      id: 'tetsu-10-pour',
      category: 'wbrc',
      barista: '粕谷哲 Tetsu Kasuya',
      baristaEn: 'Tetsu Kasuya',
      title: '十段沖煮法（V60 NEO 極粗高溫 10×30g）',
      titleEn: '10-Pour Method / Neo Brew (Extra-Coarse 10×30g)',
      name: '粕谷哲 Tetsu｜十段沖煮法（Neo Brew）',
      badge: '2026 冠軍十週年新法',
      badgeEn: '2026 10-Pour Neo Brew',
      method: '手沖',
      dripper: 'HARIO V60 NEO 02',
      shape: '錐形',
      material: '樹脂／塑膠',
      filter: 'V60 漂白濾紙',
      roast: '淺焙',
      dose: 20,
      temp: 95,
      waterSource: '軟水（約 50–80 ppm）',
      grindGuide: '極粗研磨（C5 Pro 刻度 1圈10.1 ～ 1圈13.2）',
      grindGuideEn: 'Extra-coarse (C5 Pro dial 1r 10.1 to 1r 13.2)',
      grindMinUm: 1100,
      grindMaxUm: 1250,
      grindLevel: '極粗研磨',
      grindLevelEn: 'Extra-coarse',
      summary: '粕谷哲於奪冠十週年公開的「十段沖煮法（Neo Brew）」：以極粗研磨搭配 95–96°C 高溫，將 300g 水拆為 10 次各 30g 高頻少量注水，極大化淺中焙精品豆的糖漿甜感與厚實醇厚度，且低苦澀。',
      summaryEn: 'Tetsu Kasuya’s 10th-anniversary 10-Pour / Neo Brew method: extra-coarse grind + 95–96°C water split into ten 30 g pulses (20 g : 300 g, 1:15) for syrupy sweetness and rich body without bitterness.',
      notes: '【推薦研磨】極粗研磨（類似粗海鹽／粗砂礫顆粒，C5 Pro 刻度約 1圈10.1 ～ 1圈13.2，約 1100–1250 μm；切勿磨太細以免堵水過萃）。20g 粉配 300g、95–96°C 熱水（1:15），共 10 次每次 30g。第 1 注悶蒸 30 秒後每 15 秒續注 30g；若流速稍慢可依實際液面微調，避免長時間積水。',
      steps: [
        { type: '悶蒸注水', sec: 30, water: 30, note: '第 1 注（0:00）：注入 30g 均勻浸潤極粗粉層，悶蒸 30 秒' },
        { type: '繞圈注水', sec: 15, water: 30, note: '第 2 注（0:30）：柔和注入 30g（累計 60g），保持暢通落水' },
        { type: '繞圈注水', sec: 15, water: 30, note: '第 3 注（0:45）：注入 30g（累計 90g）' },
        { type: '繞圈注水', sec: 15, water: 30, note: '第 4 注（1:00）：注入 30g（累計 120g）' },
        { type: '繞圈注水', sec: 15, water: 30, note: '第 5 注（1:15）：注入 30g（累計 150g），避免濾杯長時間積水' },
        { type: '繞圈注水', sec: 15, water: 30, note: '第 6 注（1:30）：注入 30g（累計 180g）' },
        { type: '繞圈注水', sec: 15, water: 30, note: '第 7 注（1:45）：注入 30g（累計 210g）' },
        { type: '繞圈注水', sec: 15, water: 30, note: '第 8 注（2:00）：注入 30g（累計 240g）' },
        { type: '繞圈注水', sec: 15, water: 30, note: '第 9 注（2:15）：注入 30g（累計 270g）' },
        { type: '繞圈注水', sec: 15, water: 30, note: '第 10 注（2:30）：最後一注 30g 收尾（累計 300g）' },
        { type: '滴濾／等待完成', sec: 25, water: 0, note: '待液面自然落水完成（總時間約 3:00–3:15），輕搖分享壺均勻風味' }
      ]
    },
    {
      id: 'tetsu-devil',
      category: 'hybrid',
      barista: '粕谷哲 Tetsu Kasuya',
      baristaEn: 'Tetsu Kasuya',
      title: 'Switch 新・惡魔配方（高低溫浸泡混合法）',
      titleEn: 'Switch Devil Recipe (Hybrid Open/Closed)',
      name: '粕谷哲｜Switch 惡魔配方',
      badge: 'Switch 名家代表作',
      badgeEn: 'Switch Signature',
      method: '浸泡式',
      dripper: 'HARIO Switch',
      shape: '浸泡／閥門式',
      material: '玻璃',
      filter: 'V60 漂白濾紙',
      roast: '淺焙',
      dose: 20,
      temp: 90,
      waterSource: '軟水',
      grindGuide: '中細研磨（C5 Pro 刻度 11.2–15.1）',
      grindGuideEn: 'Medium-fine (C5 Pro dial 11.2–15.1)',
      grindMinUm: 580,
      grindMaxUm: 680,
      grindLevel: '中細研磨',
      grindLevelEn: 'Medium-fine',
      summary: '前段開啟閥門用 90°C 熱萃明亮花果香；1:15 後關閉閥門並降溫至 70°C 溫水浸泡，只溶出大量甜感物質而鎖住單寧苦澀。',
      summaryEn: 'Brew open at 90°C for bright aromatics, then close the valve at 1:15 and steep with 70°C water for explosive sweetness without bitterness.',
      notes: '【雙溫雙段關鍵】前 120g 閥門開啟用 90°C；1:15 關閥後將壺內降溫至 70°C（或備另一壺冷水降溫）再注完 280g。研磨：中細（C5 Pro 刻度 11.2–15.1）。',
      steps: [
        { type: '悶蒸注水', sec: 30, water: 60, note: '【閥門開啟】90°C 熱水繞圈注水 60g，直接滴濾萃取前段香氣' },
        { type: '繞圈注水', sec: 45, water: 60, note: '【閥門保持開啟】90°C 續注 60g（累計 120g）' },
        { type: '開關閥門', sec: 5, water: 0, note: '【關閉閥門】於 1:15 關閉 Switch 閥門，並將手沖壺水溫降至約 70°C' },
        { type: '中心注水', sec: 25, water: 160, note: '【閥門關閉・70°C 溫水】注入 160g 溫水（累計 280g），低溫浸泡釋放甜感並抑制苦澀' },
        { type: '等待／斷水', sec: 25, water: 0, note: '【靜置浸泡】浸泡至 2:10' },
        { type: '開關閥門', sec: 5, water: 0, note: '【開啟閥門】於 2:10 打開閥門放流' },
        { type: '滴濾／等待完成', sec: 45, water: 0, note: '約 3:00 滴濾完成，享受高甜度與乾淨尾韻' }
      ]
    },
    {
      id: 'chad-wang-2017',
      category: 'wbrc',
      barista: '王策 Chad Wang',
      baristaEn: 'Chad Wang',
      title: '中心轉同心圓兩段法',
      titleEn: 'Center-to-Concentric 2-Pour V60',
      name: '王策 Chad｜V60 冠軍兩段法',
      badge: '2017 WBrC 世界冠軍',
      badgeEn: '2017 WBrC Champion',
      method: '手沖',
      dripper: 'HARIO V60 02',
      shape: '錐形',
      material: '陶瓷',
      filter: 'V60 漂白濾紙',
      roast: '淺焙',
      dose: 15,
      temp: 92,
      waterSource: '中偏軟水（70–90 ppm）',
      grindGuide: '中細偏中（C5 Pro 刻度 12.1 ～ 1圈0.2）',
      grindGuideEn: 'Medium-fine (C5 Pro dial 12.1 to 1r 0.2)',
      grindMinUm: 600,
      grindMaxUm: 720,
      grindLevel: '中細偏中',
      grindLevelEn: 'Medium-fine',
      summary: '臺灣第一位 WBrC 世界冠軍經典架構：短悶蒸後直接大水柱兩段式注水，第一段建立萃取效率與甜度，第二段純中心注水維持液位與純淨度。',
      summaryEn: 'Taiwan’s first WBrC Champion approach: short bloom followed by a large concentric main pour and a gentle center finish pour.',
      notes: '【推薦研磨】中細偏中（C5 Pro 刻度約 12.1 ～ 1圈0.2）。重點在第一段先定點中心 2 秒再順暢往外繞圈，第二段則穩住中心硬幣大小不碰觸邊緣。',
      steps: [
        { type: '悶蒸注水', sec: 30, water: 30, note: '由中心向外畫圓注水 30g，確保粉層均勻濕潤排氣' },
        { type: '繞圈注水', sec: 30, water: 130, note: '第一段主注水：中心定點 2 秒後由內向外同心圓穩定大水柱注至 160g' },
        { type: '等待／斷水', sec: 10, water: 0, note: '水位略降、準備銜接第二段' },
        { type: '中心注水', sec: 20, water: 90, note: '第二段注水：集中於中心硬幣大小範圍柔水注至 250g，維持水位並降低後段雜味' },
        { type: '滴濾／等待完成', sec: 35, water: 0, note: '約 2:00–2:05 移開濾杯完成萃取' }
      ]
    },
    {
      id: 'jianing-du-2019',
      category: 'wbrc',
      barista: '杜嘉寧 Jia Ning Du',
      baristaEn: 'Jia Ning Du',
      title: '摺紙濾杯 × 波浪濾紙三段高甜法',
      titleEn: 'ORIGAMI + Wave Filter 3-Pour',
      name: '杜嘉寧｜ORIGAMI 三段法',
      badge: '2019 WBrC 世界冠軍',
      badgeEn: '2019 WBrC Champion',
      method: '手沖',
      dripper: 'ORIGAMI S',
      shape: '錐形',
      material: '陶瓷',
      filter: 'Kalita 155 波浪蛋糕濾紙',
      roast: '淺焙',
      dose: 15,
      temp: 94,
      waterSource: '軟水（40–60 ppm）',
      grindGuide: '中細研磨（C5 Pro 刻度 10.2–14.1）',
      grindGuideEn: 'Medium-fine (C5 Pro dial 10.2–14.1)',
      grindMinUm: 550,
      grindMaxUm: 660,
      grindLevel: '中細研磨',
      grindLevelEn: 'Medium-fine',
      summary: '錐形 Origami 搭配 Kalita 波浪平底濾紙的混搭美學：前高擾動、後柔水與 94°C 高水溫精準萃出飽滿圓潤甜感。',
      summaryEn: 'Paired ORIGAMI brewer with flat-bottom Kalita Wave filter; high-agitation first main pour followed by soft final pour at 94°C.',
      notes: '【推薦器材組合】ORIGAMI S ＋ Kalita 155 蛋糕濾紙（貼合肋條減緩流速）。研磨度 C5 Pro 刻度約 10.2–14.1，總時間約 2:00 收杯。',
      steps: [
        { type: '悶蒸注水', sec: 30, water: 35, note: '較大水柱（約 6–7g/s）快速繞圈注水 35g 悶蒸' },
        { type: '繞圈注水', sec: 25, water: 105, note: '穩定大水柱由中心向外繞圈注水 105g（累計 140g），高擾動提取前中段香氣' },
        { type: '等待／斷水', sec: 15, water: 0, note: '等待水位下降約一半' },
        { type: '繞圈注水', sec: 20, water: 100, note: '小圈柔水注水 100g（累計 240g），帶出高甜感與圓潤口感' },
        { type: '滴濾／等待完成', sec: 30, water: 0, note: '於 2:00 準時移開濾杯收杯' }
      ]
    },
    {
      id: 'matt-winton-2021',
      category: 'wbrc',
      barista: 'Matt Winton',
      baristaEn: 'Matt Winton',
      title: '五段脈衝雙溫高萃取法',
      titleEn: '5-Pour Dual-Temp Pulse V60',
      name: 'Matt Winton｜雙溫五段法',
      badge: '2021 WBrC 世界冠軍',
      badgeEn: '2021 WBrC Champion',
      method: '手沖',
      dripper: 'HARIO V60 02',
      shape: '錐形',
      material: '金屬',
      filter: 'V60 漂白濾紙',
      roast: '淺焙',
      dose: 20,
      temp: 93,
      waterSource: '低礦物質軟水',
      grindGuide: '中偏粗研磨（C5 Pro 刻度 1圈2 ～ 1圈5）',
      grindGuideEn: 'Medium-coarse (C5 Pro dial 1r 2 to 1r 5)',
      grindMinUm: 750,
      grindMaxUm: 880,
      grindLevel: '中偏粗研磨',
      grindLevelEn: 'Medium-coarse',
      summary: '2021 WBrC 官方原版：20g 粉對 300g 水（1:15），以金屬 V60 保溫分成 5 次各 60g 注水，前兩段 93°C 強酸甜萃取，後三段降溫至 88°C 保留乾淨甜韻。',
      summaryEn: 'Official 2021 WBrC 20 g : 300 g (1:15) five 60 g pours in a metal V60: first two pours at 93°C, switching to 88°C for the last three pours.',
      notes: '【雙水溫技巧】20g 粉對 300g 水（1:15）；前兩段合計 120g 使用 93°C，第 3–5 段降溫至 88°C（可預備第二支壺）。研磨偏粗（C5 Pro 刻度約 1圈2 ～ 1圈5），不搖晃不攪拌，靠大水流自然翻攪。',
      steps: [
        { type: '悶蒸注水', sec: 30, water: 60, note: '第 1 段（93°C）：高流速中心轉繞圈注水 60g，讓粉層充分排氣' },
        { type: '繞圈注水', sec: 30, water: 60, note: '第 2 段（93°C）：當液面接近粉床時注水 60g（累計 120g）' },
        { type: '繞圈注水', sec: 30, water: 60, note: '第 3 段（切換 88°C）：注水 60g（累計 180g），柔化後段澀感' },
        { type: '繞圈注水', sec: 30, water: 60, note: '第 4 段（88°C）：注水 60g（累計 240g）' },
        { type: '中心注水', sec: 25, water: 60, note: '第 5 段（88°C）：偏中心柔和注水 60g（累計 300g）' },
        { type: '滴濾／等待完成', sec: 35, water: 0, note: '約 3:00 滴濾完成，展現明亮果酸與果汁感' }
      ]
    },
    {
      id: 'carlos-medina-2023',
      category: 'wbrc',
      barista: 'Carlos Medina',
      baristaEn: 'Carlos Medina',
      title: 'ORIGAMI 五段甜感法',
      titleEn: 'ORIGAMI 5-Pour Sweet Profile',
      name: 'Carlos Medina｜5×50g 甜感法',
      badge: '2023 WBrC 世界冠軍',
      badgeEn: '2023 WBrC Champion',
      method: '手沖',
      dripper: 'ORIGAMI Air S',
      shape: '錐形',
      material: '樹脂／塑膠',
      filter: '錐形濾紙',
      roast: '淺焙',
      dose: 15.5,
      temp: 91,
      waterSource: '調整礦物質軟水（約 60 ppm）',
      grindGuide: '中偏粗研磨（C5 Pro 刻度 1圈0.2 ～ 1圈4）',
      grindGuideEn: 'Medium-coarse (C5 Pro dial 1r 0.2 to 1r 4)',
      grindMinUm: 720,
      grindMaxUm: 840,
      grindLevel: '中偏粗研磨',
      grindLevelEn: 'Medium-coarse',
      summary: '極易複製的高容錯冠軍配方：每 30 秒穩定注入 50g，五段合計 250g（15.5g 粉，約 1:16），呈現清晰果汁甜感與平衡酸質。',
      summaryEn: 'Highly repeatable 5×50 g pouring cadence every 30 s with 15.5 g dose and 91°C water.',
      notes: '【推薦研磨】中偏粗研磨（C5 Pro 刻度約 1圈0.2 ～ 1圈4）。【推薦參數】15.5g 粉搭 250g 水，91°C。每 30 秒（0:00、0:30、1:00、1:30、2:00）穩定注入 50g，最後一注集中中心較柔和。',
      steps: [
        { type: '悶蒸注水', sec: 30, water: 50, note: '第 1 注：由中心向外穩定繞圈注水 50g' },
        { type: '繞圈注水', sec: 30, water: 50, note: '第 2 注：於 0:30 繞圈注水 50g（累計 100g）' },
        { type: '繞圈注水', sec: 30, water: 50, note: '第 3 注：於 1:00 繞圈注水 50g（累計 150g）' },
        { type: '繞圈注水', sec: 30, water: 50, note: '第 4 注：於 1:30 繞圈注水 50g（累計 200g）' },
        { type: '中心注水', sec: 15, water: 50, note: '第 5 注：於 2:00 柔和注水 50g（累計 250g）' },
        { type: '滴濾／等待完成', sec: 30, water: 0, note: '約 2:45 完成滴濾，層次分明且尾韻甘甜' }
      ]
    },
    {
      id: 'martin-wolfl-2024',
      category: 'wbrc',
      barista: 'Martin Wölfl',
      baristaEn: 'Martin Wölfl',
      title: 'OREA 平底四段柔萃法',
      titleEn: 'OREA Flat-Bottom 4-Pour',
      name: 'Martin Wölfl｜OREA 四段法',
      badge: '2024 WBrC 世界冠軍',
      badgeEn: '2024 WBrC Champion',
      method: '手沖',
      dripper: 'OREA V4',
      shape: '平底',
      material: '樹脂／塑膠',
      filter: '平底專用濾紙',
      roast: '淺焙',
      dose: 17,
      temp: 93,
      waterSource: '軟水（40–60 ppm）',
      grindGuide: '中研磨（C5 Pro 刻度 14 ～ 1圈2.1）',
      grindGuideEn: 'Medium (C5 Pro dial 14 to 1r 2.1)',
      grindMinUm: 650,
      grindMaxUm: 760,
      grindLevel: '中研磨',
      grindLevelEn: 'Medium',
      summary: '2024 WBrC 官方原版：17g 粉對 270g 水（93°C），使用 OREA V4 平底濾杯與四段柔水（60/60/50/100g，每 40 秒一段），榨出絲滑包覆感與細緻甜度。',
      summaryEn: 'Official 2024 WBrC OREA V4 recipe: 17 g : 270 g at 93°C across four gentle pours (60 / 60 / 50 / 100 g every 40 s) for silky sweetness.',
      notes: '【推薦器材】OREA V4 平底濾杯（原版搭配 Melodrip 柔水，家中可採貼近水面細柔水流取代）。研磨 C5 Pro 刻度 14 ～ 1圈2.1，水溫 93°C，17g 粉對 270g 水，約 2:25 完成。',
      steps: [
        { type: '悶蒸注水', sec: 40, water: 60, note: '第 1 段（0:00）：柔水繞圈注水 60g，悶蒸至 0:40' },
        { type: '繞圈注水', sec: 40, water: 60, note: '第 2 段（0:40）：穩定柔水繞圈注水 60g（累計 120g）' },
        { type: '繞圈注水', sec: 40, water: 50, note: '第 3 段（1:20）：繞圈柔水注水 50g（累計 170g）' },
        { type: '中心注水', sec: 15, water: 100, note: '第 4 段（2:00）：穩定柔水注水 100g（累計 270g）減少旁路通道' },
        { type: '滴濾／等待完成', sec: 15, water: 0, note: '約 2:25–2:30 完成滴濾，輕晃分享壺均勻後享用' }
      ]
    },
    {
      id: 'berg-wu',
      category: 'masters',
      barista: '吳則霖 Berg Wu（興波咖啡 Simple Kaffa）',
      baristaEn: 'Berg Wu (Simple Kaffa)',
      title: '高低水柱擾動三段法（1:15 高甜感比例）',
      titleEn: 'High/Low Pour Stirring 3-Stage V60',
      name: '吳則霖 Berg Wu｜興波三段法',
      badge: 'WBC 世界冠軍名家',
      badgeEn: 'WBC Champion Master',
      method: '手沖',
      dripper: 'HARIO V60 01',
      shape: '錐形',
      material: '陶瓷',
      filter: 'V60 漂白濾紙',
      roast: '中淺焙',
      dose: 15,
      temp: 91,
      waterSource: '軟水',
      grindGuide: '中細研磨（C5 Pro 刻度 10.2–14.1）',
      grindGuideEn: 'Medium-fine (C5 Pro dial 10.2–14.1)',
      grindMinUm: 550,
      grindMaxUm: 660,
      grindLevel: '中細研磨',
      grindLevelEn: 'Medium-fine',
      summary: '臺灣 WBC 世界冠軍的經典門市手沖邏輯：1:15 緊緻粉水比，前段悶蒸柔和、中段拉高水柱徹底翻攪咖啡粉、後段貼近粉面中心收甜。',
      summaryEn: '1:15 signature Simple Kaffa ratio: gentle bloom, high-pour agitation stage for aroma, and low-pour center finish for sweetness.',
      notes: '【推薦研磨】中細研磨（C5 Pro 刻度約 10.2–14.1）。【水柱高低節奏】第 1 段低柔悶蒸；第 2 段拉高約 10cm 加強攪拌釋放香氣；第 3 段壓低貼近水面在中心注完 225g。',
      steps: [
        { type: '悶蒸注水', sec: 30, water: 30, note: '低水柱柔和繞圈注水 30g 悶蒸' },
        { type: '繞圈注水', sec: 30, water: 110, note: '第二段拉高水柱、加大翻攪力道繞圈注水 110g（累計 140g），激發花果香氣' },
        { type: '等待／斷水', sec: 15, water: 0, note: '等待粉層水位稍降' },
        { type: '中心注水', sec: 25, water: 85, note: '第三段壓低水柱、於中心小圈慢速注水 85g（累計 225g），集中甜感並避免沖刷杯壁苦澀' },
        { type: '滴濾／等待完成', sec: 25, water: 0, note: '約 2:00–2:05 滴濾完成' }
      ]
    },
    {
      id: 'james-hoffmann-v60',
      category: 'masters',
      barista: 'James Hoffmann',
      baristaEn: 'James Hoffmann',
      title: '終極 1 杯份 V60 五段法（A Better 1-Cup V60）',
      titleEn: 'A Better 1-Cup V60 Technique',
      name: 'James Hoffmann｜1杯份V60五段法',
      badge: '全球經典百萬人氣手法',
      badgeEn: 'Global Classic V60',
      method: '手沖',
      dripper: 'HARIO V60 01',
      shape: '錐形',
      material: '樹脂／塑膠',
      filter: 'V60 漂白濾紙',
      roast: '淺焙',
      dose: 15,
      temp: 95,
      waterSource: '軟水',
      grindGuide: '中細研磨（C5 Pro 刻度 10–13）',
      grindGuideEn: 'Medium-fine (C5 Pro dial 10–13)',
      grindMinUm: 520,
      grindMaxUm: 620,
      grindLevel: '中細研磨',
      grindLevelEn: 'Medium-fine',
      summary: '針對小粉量（15g）極易失溫痛點設計的脈衝手法：5 次 50g 短間隔注水維持熱能與水位，搭配悶蒸與收尾兩次溫柔 Swirl（搖晃整平）。',
      summaryEn: 'Engineered for small 15 g doses: 5×50 g timed pulses maintain slurry temperature, plus gentle bloom and drawdown swirls.',
      notes: '【推薦水溫與研磨】淺焙豆直上 95–98°C、極淺可至沸騰；研磨偏細（C5 Pro 刻度 10–13）。每次注水 50g 後停水 10 秒讓溫度維持高點。',
      steps: [
        { type: '悶蒸注水', sec: 15, water: 50, note: '注水 50g 後輕搖濾杯（Swirl）5 秒，確保沒有乾粉結塊' },
        { type: '等待／斷水', sec: 30, water: 0, note: '靜置悶蒸排氣至 0:45' },
        { type: '繞圈注水', sec: 15, water: 50, note: '第 2 段：0:45–1:00 繞圈注水 50g（累計 100g）' },
        { type: '等待／斷水', sec: 10, water: 0, note: '短暫停水 10 秒維持理想液溫與粉床高度' },
        { type: '繞圈注水', sec: 10, water: 50, note: '第 3 段：1:10–1:20 繞圈注水 50g（累計 150g）' },
        { type: '等待／斷水', sec: 10, water: 0, note: '短暫停水 10 秒' },
        { type: '繞圈注水', sec: 10, water: 50, note: '第 4 段：1:30–1:40 繞圈注水 50g（累計 200g）' },
        { type: '等待／斷水', sec: 10, water: 0, note: '短暫停水 10 秒' },
        { type: '繞圈注水', sec: 10, water: 50, note: '第 5 段：1:50–2:00 繞圈注水 50g（累計 250g）' },
        { type: '攪拌', sec: 5, water: 0, note: '輕柔水平搖晃濾杯（Gentle Swirl）5 秒，沖下杯壁咖啡粉並整平粉床' },
        { type: '滴濾／等待完成', sec: 55, water: 0, note: '等待滴濾至約 3:00 完成' }
      ]
    },
    {
      id: 'scott-rao-v60',
      category: 'masters',
      barista: 'Scott Rao',
      baristaEn: 'Scott Rao',
      title: '科學兩段式高萃取 ＋ Rao Spin',
      titleEn: 'Updated V60 Two-Pour + Rao Spin',
      name: 'Scott Rao｜科學V60＋Rao Spin',
      badge: '現代科學手沖先驅',
      badgeEn: 'Scientific Extraction Pioneer',
      method: '手沖',
      dripper: 'HARIO V60 02',
      shape: '錐形',
      material: '樹脂／塑膠',
      filter: 'V60 漂白濾紙',
      roast: '淺焙',
      dose: 20,
      temp: 96,
      waterSource: '軟水（40–70 ppm）',
      grindGuide: '中細研磨（C5 Pro 刻度 11.2 ～ 1圈圈）',
      grindGuideEn: 'Medium-fine (C5 Pro dial 11.2 to 1r)',
      grindMinUm: 580,
      grindMaxUm: 700,
      grindLevel: '中細研磨',
      grindLevelEn: 'Medium-fine',
      summary: '現代手沖「Rao Spin 水平搖晃整平法」與「3 倍粉重悶蒸」發源配方：追求最高且最均勻的粉層萃取率（高水溫、1:17 比例、極低通道效應）。',
      summaryEn: 'High-extraction 1:17 method featuring a 3× dose bloom and the signature horizontal Rao Spin to guarantee a flat bed.',
      notes: '【推薦研磨】中細研磨（C5 Pro 刻度約 11.2 ～ 1圈圈）。【科學要點】粉水比 1:17（20g 對 340g），高溫（95–97°C），3 倍粉量悶蒸必攪拌或搖勻；最後一注完成後順時針溫和 Rao Spin 兩圈整平粉床。',
      steps: [
        { type: '悶蒸注水', sec: 15, water: 60, note: '注入 3 倍粉重（60g）悶蒸水' },
        { type: '攪拌', sec: 30, water: 0, note: '立即輕晃濾杯或以湯匙輕撥讓所有乾粉濕透，悶蒸至 0:45' },
        { type: '繞圈注水', sec: 35, water: 140, note: '第一段主注水至約 60% 水量（累計 200g），完成後輕搖濾杯一次' },
        { type: '等待／斷水', sec: 25, water: 0, note: '等待水位下降至約剩一半' },
        { type: '繞圈注水', sec: 30, water: 140, note: '第二段主注水至 340g（粉水比 1:17）' },
        { type: '攪拌', sec: 5, water: 0, note: '【Rao Spin】雙手輕抓濾杯順時針水平搖晃 2–3 圈，防止粉牆掛壁並整平粉床' },
        { type: '滴濾／等待完成', sec: 55, water: 0, note: '約 3:15 滴濾完成，底部應呈平坦無坑洞粉床' }
      ]
    },
    {
      id: 'japanese-iced-izaki',
      category: 'iced',
      barista: '井崎英典 Hidenori Izaki / 日式急冷流',
      baristaEn: 'Hidenori Izaki / Japanese Flash Brew',
      title: '日式急冷冰手沖（60% 熱萃 ＋ 40% 冰鎮）',
      titleEn: 'Japanese Flash Brew Iced Pour-Over',
      name: '井崎英典｜日式急冷冰手沖',
      badge: 'WBC 世界冠軍急冷法',
      badgeEn: 'World Champion Flash Brew',
      method: '手沖',
      dripper: 'HARIO V60 02',
      shape: '錐形',
      material: '樹脂／塑膠',
      filter: 'V60 漂白濾紙',
      roast: '淺焙',
      dose: 20,
      temp: 92,
      waterSource: '軟水 ＋ 透明實心冰塊 120g',
      grindGuide: '細偏中細（C5 Pro 刻度 9.1–12.1）',
      grindGuideEn: 'Fine-medium (C5 Pro dial 9.1–12.1)',
      grindMinUm: 500,
      grindMaxUm: 600,
      grindLevel: '細偏中細',
      grindLevelEn: 'Fine-medium',
      summary: '正宗急冷冰手沖（非加冰稀釋，而是把冰塊當作總水量 40%！）：磨細一階讓 180g 熱水萃出濃縮芳香咖啡，直接滴落 120g 冰塊瞬間鎖香。',
      summaryEn: '40% of total water weight starts as ice in the server. Grind finer so 180 g hot water extracts full flavor onto 120 g ice.',
      notes: '【下壺先放 120g 冰塊】總水重 300g ＝ 180g 熱水萃取 ＋ 120g 冰塊急冷（40%）。因熱水量較少，研磨度須比熱沖調細約 2 格（C5 Pro 刻度 9.1–12.1）。',
      steps: [
        { type: '悶蒸注水', sec: 40, water: 40, note: '【下壺先放 120g 冰塊】以 92°C 熱水注 40g 悶蒸 40 秒充分排氣' },
        { type: '繞圈注水', sec: 25, water: 50, note: '第 2 段慢速繞圈注水 50g（累計 90g）' },
        { type: '繞圈注水', sec: 25, water: 50, note: '第 3 段繞圈注水 50g（累計 140g）' },
        { type: '中心注水', sec: 20, water: 40, note: '第 4 段中心注水 40g（累計熱萃水 180g）' },
        { type: '滴濾／等待完成', sec: 30, water: 0, note: '熱咖啡直接滴落冰塊瞬間急冷，完整鎖住揮發性花果香氣' },
        { type: '後加冰塊', sec: 0, water: 120, note: '確認下壺 120g 急冷冰塊並輕搖分享壺至冰塊融化冰鎮' }
      ]
    },
    {
      id: 'wac-aeropress-bypass',
      category: 'aeropress',
      barista: 'WAC 世界愛樂壓冠軍經典流派',
      baristaEn: 'WAC World AeroPress Champion Style',
      title: '低溫高粉水濃萃 Bypass 甜感法（含雙層濾紙）',
      titleEn: 'Low-Temp Concentrated Bypass AeroPress',
      name: 'WAC 愛樂壓冠軍｜濃萃Bypass',
      badge: 'WAC 世界愛樂壓冠軍流派',
      badgeEn: 'WAC Champion Bypass',
      method: '愛樂壓',
      dripper: 'AeroPress',
      shape: '其他／不適用',
      material: '樹脂／塑膠',
      filter: 'AeroPress 雙層濾紙',
      roast: '淺焙',
      dose: 18,
      temp: 86,
      waterSource: '低礦物質軟水',
      grindGuide: '中細偏中（C5 Pro 刻度 9.1–12.1）',
      grindGuideEn: 'Medium-fine (C5 Pro dial 9.1–12.1)',
      grindMinUm: 500,
      grindMaxUm: 600,
      grindLevel: '中細偏中',
      grindLevelEn: 'Medium-fine',
      summary: '近年 WAC 世界愛樂壓大賽屢屢奪冠的核心思路：86°C 低水溫 ＋ 僅用 100g 濃萃至 1:30，再透過後加 60g 熱水（Bypass）精準稀釋，口感飽滿甜美不水薄。',
      summaryEn: 'Classic WAC winning formula: brew concentrated with 100 g at 86°C until 1:30, gently press, then bypass with 60 g hot water for rich, syrupy sweetness.',
      notes: '【推薦研磨】中細偏中（C5 Pro 刻度約 9.1–12.1）。【推薦設定】反壓法（Inverted）或搭配防滴控流蓋，雙層濾紙浸濕；18g 粉 ＋ 86°C 水溫 100g 浸泡至 1:30，押出約 70g 濃萃後加入約 50–70g Bypass 熱水（邊加邊試濃淡）。',
      steps: [
        { type: '注水', sec: 15, water: 100, note: '【反壓法或加裝控流蓋】以 86°C 溫水快速注入 100g' },
        { type: '攪拌', sec: 15, water: 0, note: '以攪拌棒前後輕柔攪拌 10–15 下，使粉水均勻接觸' },
        { type: '等待／斷水', sec: 60, water: 0, note: '鎖緊雙層濕潤濾紙與濾蓋，靜置浸泡至 1:30' },
        { type: '下壓', sec: 30, water: 0, note: '翻轉至分享壺上，穩定慢速下壓 30 秒至聽到氣音即停' },
        { type: '後加水（bypass）', sec: 0, water: 60, waterKind: 'hot', note: '【冠軍 Bypass 手法】於濃縮咖啡液中加入約 60g 熱水（可於 50–70g 間依個人濃淡喜好微調）' }
      ]
    },
    {
      id: 'sherry-hsu-2022',
      category: 'wbrc',
      barista: '徐詩媛 Sherry Hsu',
      baristaEn: 'Sherry Hsu',
      title: '平底濾杯雙溫四段法（2022 WBrC 冠軍）',
      titleEn: 'Flat-Bottom Dual-Temp 4-Pour (2022 WBrC Champion)',
      name: '徐詩媛 Sherry｜平底雙溫四段法',
      badge: '2022 WBrC 世界冠軍',
      badgeEn: '2022 WBrC Champion',
      method: '手沖',
      dripper: 'OREA',
      shape: '平底',
      material: '樹脂／塑膠',
      filter: '平底波浪濾紙',
      roast: '淺焙',
      dose: 14,
      temp: 95,
      waterSource: '低礦物質軟水（50–70 ppm）',
      grindGuide: '中偏粗研磨（C5 Pro 刻度 15.1 ～ 1圈3.1）',
      grindGuideEn: 'Medium-coarse (C5 Pro dial 15.1 to 1r 3.1)',
      grindMinUm: 680,
      grindMaxUm: 800,
      grindLevel: '中偏粗研磨',
      grindLevelEn: 'Medium-coarse',
      summary: '臺灣第二位 WBrC 世界冠軍原版：平底濾杯 14g 粉對 200g 水（1:14.3），首段以 70°C 低溫悶蒸 50g 鎖住花果香，後三段以 95°C 各注 50g 帶出飽滿甜感。',
      summaryEn: 'Official 2022 WBrC flat-bottom recipe: 14 g : 200 g (1:14.3) with a 70°C 50 g bloom followed by three 50 g pours at 95°C.',
      notes: '【雙水溫技巧】第 1 段以 70°C 溫水悶蒸 50g，第 2–4 段切換 95°C 熱水每 30 秒各注 50g（合計 200g）。【推薦研磨】中偏粗研磨（C5 Pro 刻度約 15.1 ～ 1圈3.1），搭配平底濾杯（如 OREA / B75 / Kalita Wave）。',
      steps: [
        { type: '悶蒸注水', sec: 30, water: 50, note: '第 1 段（0:00｜70°C 溫水）：繞圈注入 50g 低溫悶蒸鎖香' },
        { type: '繞圈注水', sec: 30, water: 50, note: '第 2 段（0:30｜95°C 熱水）：繞圈注水 50g（累計 100g）' },
        { type: '中心注水', sec: 30, water: 50, note: '第 3 段（1:00｜95°C 熱水）：中心小圈注水 50g（累計 150g）' },
        { type: '中心注水', sec: 20, water: 50, note: '第 4 段（1:30｜95°C 熱水）：中心小圈注水 50g（累計 200g）' },
        { type: '滴濾／等待完成', sec: 30, water: 0, note: '等待完全滴濾完成（總時間約 2:20）' }
      ]
    },
    {
      id: 'patrik-rolf-april',
      category: 'masters',
      barista: 'Patrik Rolf (April Coffee)',
      baristaEn: 'Patrik Rolf (April Coffee)',
      title: 'April 平底兩段中心＋繞圈法（12g 小粉量）',
      titleEn: 'April Flat-Bottom 2-Pour (12 g Dose)',
      name: 'Patrik Rolf｜April 兩段法',
      badge: '北歐名家經典',
      badgeEn: 'Nordic Brewer Classic',
      method: '手沖',
      dripper: 'April',
      shape: '平底',
      material: '樹脂／塑膠',
      filter: 'April 平底專用濾紙',
      roast: '淺焙',
      dose: 12,
      temp: 93,
      waterSource: '軟水（40–60 ppm）',
      grindGuide: '中偏粗研磨（C5 Pro 刻度 1圈0.2 ～ 1圈4）',
      grindGuideEn: 'Medium-coarse (C5 Pro dial 1r 0.2 to 1r 4)',
      grindMinUm: 720,
      grindMaxUm: 840,
      grindLevel: '中偏粗研磨',
      grindLevelEn: 'Medium-coarse',
      summary: '北歐極簡代表配方：12g 粉對 200g 水，拆成兩次 100g 注水（每次先中心 50g 再繞圈 50g），低擾動帶出高甜度與純淨茶感。',
      summaryEn: 'Nordic minimalist 12 g : 200 g recipe using two 100 g pours (each 50 g center + 50 g circle) for high sweetness and clarity.',
      notes: '【推薦研磨】中偏粗研磨（C5 Pro 刻度約 1圈0.2 ～ 1圈4）。每段 100g 皆以「先中心、後繞圈」控制流速，約 2:10–2:20 完成。',
      steps: [
        { type: '中心注水', sec: 10, water: 50, note: '第 1 段前半（0:00）：中心定點注水 50g' },
        { type: '繞圈注水', sec: 25, water: 50, note: '第 1 段後半：接續向外繞圈注水 50g（累計 100g）並等待至 0:35' },
        { type: '中心注水', sec: 10, water: 50, note: '第 2 段前半（0:35）：中心定點注水 50g（累計 150g）' },
        { type: '繞圈注水', sec: 15, water: 50, note: '第 2 段後半：向外繞圈注水 50g（累計 200g）' },
        { type: '滴濾／等待完成', sec: 75, water: 0, note: '等待平底濾杯自然滴濾完成（總時間約 2:15）' }
      ]
    },
    {
      id: 'kalita-wave-3pour',
      category: 'masters',
      barista: 'Kalita 經典平底流派',
      baristaEn: 'Classic Kalita Wave Style',
      title: 'Kalita Wave 185 三段穩定甜感法',
      titleEn: 'Kalita Wave 185 Steady 3-Pour',
      name: 'Kalita Wave｜三段穩定甜感法',
      badge: '經典平底高容錯',
      badgeEn: 'Flat-Bottom Classic',
      method: '手沖',
      dripper: 'Kalita Wave 185',
      shape: '平底',
      material: '金屬',
      filter: 'Kalita 185 波浪蛋糕濾紙',
      roast: '中淺焙',
      dose: 20,
      temp: 92,
      waterSource: '軟水（50–80 ppm）',
      grindGuide: '中研磨（C5 Pro 刻度 14.1 ～ 1圈2.2）',
      grindGuideEn: 'Medium (C5 Pro dial 14.1 to 1r 2.2)',
      grindMinUm: 660,
      grindMaxUm: 780,
      grindLevel: '中研磨',
      grindLevelEn: 'Medium',
      summary: '最適合日常穩定出杯的平底濾杯配方：20g 粉對 320g 水（1:16），利用蛋糕濾紙均勻蓄水特性，展現圓潤焦糖甜與厚實口感。',
      summaryEn: 'Reliable everyday 20 g : 320 g flat-bottom recipe delivering rounded sweetness and balanced body.',
      notes: '【推薦研磨】中研磨（C5 Pro 刻度約 14.1 ～ 1圈2.2）。中淺焙至中焙豆皆適用，注水保持小圈柔和，避免沖塌波浪濾紙壁。',
      steps: [
        { type: '悶蒸注水', sec: 35, water: 50, note: '由中心向外輕柔繞圈注水 50g，悶蒸 35 秒' },
        { type: '繞圈注水', sec: 45, water: 150, note: '第 2 段：小圈穩定注水 150g（累計 200g），維持液面高度' },
        { type: '中心注水', sec: 40, water: 120, note: '第 3 段：中心小圈注水 120g（累計 320g）' },
        { type: '滴濾／等待完成', sec: 40, water: 0, note: '約 2:40 滴濾完成，口感圓潤滑順' }
      ]
    },
    {
      id: 'hoffmann-clever-dripper',
      category: 'hybrid',
      barista: 'James Hoffmann',
      baristaEn: 'James Hoffmann',
      title: '聰明濾杯「先水後粉」零阻塞法',
      titleEn: 'Ultimate Clever Dripper (Water-First)',
      name: 'James Hoffmann｜聰明濾杯先水後粉',
      badge: '零失誤日常神器',
      badgeEn: 'Zero-Fuss Immersion',
      method: '浸泡式',
      dripper: 'Clever 聰明濾杯',
      shape: '浸泡／閥門式',
      material: '樹脂／塑膠',
      filter: '梯形 102 濾紙',
      roast: '中淺焙',
      dose: 15,
      temp: 93,
      waterSource: '軟水',
      grindGuide: '中研磨（C5 Pro 刻度 13.2 ～ 1圈2.1）',
      grindGuideEn: 'Medium (C5 Pro dial 13.2 to 1r 2.1)',
      grindMinUm: 640,
      grindMaxUm: 760,
      grindLevel: '中研磨',
      grindLevelEn: 'Medium',
      summary: '徹底解決聰明濾杯細粉塞紙慢流的經典技巧：先將 250g 熱水倒入濾杯，再倒入 15g 咖啡粉輕攪，流速快又極度乾淨甜美。',
      summaryEn: 'Pour 250 g hot water first, then add 15 g coffee to prevent fines from clogging the filter—fast drawdown and clean sweetness.',
      notes: '【推薦研磨】中研磨（C5 Pro 刻度約 13.2 ～ 1圈2.1）。【水溫建議】中淺焙 93°C（極淺焙可拉至 95–96°C）。【關鍵順序】務必先注水 250g 再倒粉輕拌浸潤；2:00 輕攪破渣、再等 30 秒讓粉沉底後放流。',
      steps: [
        { type: '注水', sec: 15, water: 250, note: '【先水後粉】先濕潤濾紙後，一次倒入 250g 熱水，再倒入 15g 咖啡粉並輕壓使粉全數浸潤' },
        { type: '等待／斷水', sec: 105, water: 0, note: '蓋上蓋子靜置浸泡至 2:00' },
        { type: '攪拌', sec: 10, water: 0, note: '輕柔攪拌破除表面粉層（Crust）' },
        { type: '等待／斷水', sec: 20, water: 0, note: '靜置 20–30 秒讓細粉沉降，避免堵塞濾紙' },
        { type: '滴濾／等待完成', sec: 45, water: 0, note: '放上分享壺開閥放流，約 3:15 完成' }
      ]
    },
    {
      id: 'tetsu-switch-simple',
      category: 'hybrid',
      barista: '粕谷哲 Tetsu Kasuya',
      baristaEn: 'Tetsu Kasuya',
      title: 'HARIO Switch 一鍵沉浸新手懶人法',
      titleEn: 'Simple HARIO Switch Immersion Recipe',
      name: '粕谷哲｜Switch 一鍵沉浸法',
      badge: 'Switch 高容錯入門',
      badgeEn: 'Switch Easy Classic',
      method: '浸泡式',
      dripper: 'HARIO Switch',
      shape: '浸泡／閥門式',
      material: '玻璃',
      filter: 'V60 漂白濾紙',
      roast: '中淺焙',
      dose: 15,
      temp: 93,
      waterSource: '軟水',
      grindGuide: '中細偏中（C5 Pro 刻度 12.1 ～ 1圈0.2）',
      grindGuideEn: 'Medium-fine (C5 Pro dial 12.1 to 1r 0.2)',
      grindMinUm: 600,
      grindMaxUm: 720,
      grindLevel: '中細偏中',
      grindLevelEn: 'Medium-fine',
      summary: '不需要控水技巧也能穩定好喝：開閥悶蒸後直接關閥一次注滿浸泡至 2:00，開閥放流即可得到飽滿均勻的甜感與醇厚感。',
      summaryEn: 'Foolproof Switch workflow: open-valve bloom, close valve and pour to 240 g, steep until 2:00, then release.',
      notes: '【推薦研磨】中細偏中（C5 Pro 刻度約 12.1 ～ 1圈0.2）。無需精細繞圈，關閥浸泡即可確保萃取均勻度。',
      steps: [
        { type: '悶蒸注水', sec: 40, water: 40, note: '【閥門開啟】注入 40g 熱水悶蒸 40 秒' },
        { type: '開關閥門', sec: 5, water: 0, note: '【關閉閥門】按下開關關閉閥門' },
        { type: '繞圈注水', sec: 20, water: 200, note: '【閥門關閉】一次注水 200g（累計 240g）並輕晃使粉水均勻' },
        { type: '等待／斷水', sec: 55, water: 0, note: '靜置浸泡至總時間 2:00' },
        { type: '開關閥門', sec: 5, water: 0, note: '【開啟閥門】打開閥門開始放流' },
        { type: '滴濾／等待完成', sec: 40, water: 0, note: '約 2:45 滴濾完成，甜感飽滿穩定' }
      ]
    },
    {
      id: 'hoffmann-aeropress-classic',
      category: 'aeropress',
      barista: 'James Hoffmann',
      baristaEn: 'James Hoffmann',
      title: '終極愛樂壓正壓經典法（無需反壓）',
      titleEn: 'Ultimate AeroPress Technique (Standard)',
      name: 'James Hoffmann｜終極愛樂壓正壓法',
      badge: '愛樂壓正壓教科書',
      badgeEn: 'AeroPress Standard Classic',
      method: '愛樂壓',
      dripper: 'AeroPress',
      shape: '其他／不適用',
      material: '樹脂／塑膠',
      filter: 'AeroPress 單層濾紙',
      roast: '淺焙',
      dose: 11,
      temp: 93,
      waterSource: '軟水',
      grindGuide: '中細研磨（C5 Pro 刻度 8.1–10.2）',
      grindGuideEn: 'Medium-fine (C5 Pro dial 8.1–10.2)',
      grindMinUm: 450,
      grindMaxUm: 550,
      grindLevel: '中細研磨',
      grindLevelEn: 'Medium-fine',
      summary: '安全穩定的正壓法教科書：11g 粉對 200g 水，注水後立即插上活塞形成負壓防滴漏，浸泡 2 分鐘輕晃沉降後慢壓，極致乾淨順口。',
      summaryEn: 'Safe upright AeroPress classic: 11 g : 200 g, insert plunger to create vacuum seal, steep 2:00, swirl, wait 30 s, and press gently.',
      notes: '【推薦研磨】中細研磨（C5 Pro 刻度約 8.1–10.2）。【水溫建議】極淺焙 95°C、淺焙 92–93°C、中焙 88–90°C、深焙 85°C。正壓法直接插上活塞約 1cm 即可止漏，不需反壓冒險也能萃出飽滿乾淨的單品風味。',
      steps: [
        { type: '注水', sec: 15, water: 200, note: '【正壓法】一次倒入 200g 熱水，立即輕插活塞形成真空防漏' },
        { type: '等待／斷水', sec: 105, water: 0, note: '靜置浸泡至 2:00' },
        { type: '攪拌', sec: 5, water: 0, note: '連同底座輕輕水平搖晃愛樂壓（Swirl），讓浮在表面的粉沉降' },
        { type: '等待／斷水', sec: 25, water: 0, note: '靜置 25–30 秒讓粉床穩定沉底' },
        { type: '下壓', sec: 30, water: 0, note: '溫柔穩定下壓約 30 秒至聽到嘶嘶氣音即停' }
      ]
    },
    {
      id: 'lance-hedrick-121',
      category: 'masters',
      barista: 'Lance Hedrick',
      baristaEn: 'Lance Hedrick',
      title: '1-2-1 零失誤超長悶蒸兩段法',
      titleEn: '1-2-1 Foolproof Long-Bloom 2-Pour V60',
      name: 'Lance Hedrick｜1-2-1 兩段法',
      badge: '新手高容錯神方',
      badgeEn: 'Beginner-Friendly Classic',
      method: '手沖',
      dripper: 'HARIO V60 02',
      shape: '錐形',
      material: '樹脂／塑膠',
      filter: 'V60 漂白濾紙',
      roast: '淺焙',
      dose: 15,
      temp: 93,
      waterSource: '軟水（50–80 ppm）',
      grindGuide: '中偏粗研磨（C5 Pro 刻度 15.1 ～ 1圈3.1）',
      grindGuideEn: 'Medium-coarse (C5 Pro dial 15.1 to 1r 3.1)',
      grindMinUm: 680,
      grindMaxUm: 800,
      grindLevel: '中偏粗研磨',
      grindLevelEn: 'Medium-coarse',
      summary: '只需悶蒸後一次主注水的新手神器：3 倍粉重悶蒸 2 分鐘充分排氣與預萃，接著高流速一氣呵成注至 250g，極低失誤率且乾淨高甜。',
      summaryEn: 'Beginner-friendly single main pour: 3× dose bloom for 2 full minutes, followed by one steady high-flow pour to 250 g.',
      notes: '【推薦研磨】中偏粗研磨（C5 Pro 刻度約 15.1 ～ 1圈3.1）。只需 1 次悶蒸 ＋ 1 次主注水，悶蒸務必等滿 2 分鐘，總時間約 3:15–3:30 完成。',
      steps: [
        { type: '悶蒸注水', sec: 15, water: 45, note: '注入 3 倍粉重（45g）悶蒸水' },
        { type: '攪拌', sec: 5, water: 0, note: '輕柔水平搖晃或輕撥粉層，確保無乾粉結塊' },
        { type: '等待／斷水', sec: 100, water: 0, note: '【關鍵 2 分鐘長悶蒸】靜置至 2:00 充分排氣與均勻浸潤' },
        { type: '繞圈注水', sec: 35, water: 205, note: '於 2:00 以穩定大流速繞圈一次注完至 250g，收尾輕搖濾杯整平' },
        { type: '滴濾／等待完成', sec: 45, water: 0, note: '約 3:15–3:30 滴濾完成，甜感高且乾淨無雜味' }
      ]
    },
    {
      id: 'japanese-dark-roast-84',
      category: 'masters',
      barista: '日式傳統法蘭絨／KONO 流派',
      baristaEn: 'Japanese Low-Temp Dark Roast Style',
      title: '84°C 中深焙焦糖醇厚法（低苦高甜）',
      titleEn: '84°C Silky Dark Roast Pour-Over',
      name: '日式低溫｜中深焙焦糖醇厚法',
      badge: '中深焙專用經典',
      badgeEn: 'Dark Roast Classic',
      method: '手沖',
      dripper: 'HARIO V60 02',
      shape: '錐形',
      material: '陶瓷',
      filter: 'V60 漂白濾紙',
      roast: '中深焙',
      dose: 20,
      temp: 84,
      waterSource: '中軟水（60–100 ppm）',
      grindGuide: '中偏粗研磨（C5 Pro 刻度 1圈0.2 ～ 1圈4）',
      grindGuideEn: 'Medium-coarse (C5 Pro dial 1r 0.2 to 1r 4)',
      grindMinUm: 720,
      grindMaxUm: 840,
      grindLevel: '中偏粗研磨',
      grindLevelEn: 'Medium-coarse',
      summary: '專為中深焙與深焙豆設計：84°C 低水溫 ＋ 1:13 醇厚粉水比 ＋ 中心小圈慢注，榨出黑巧克力與焦糖甜韻，徹底避開焦苦雜澀。',
      summaryEn: 'Tailored for medium-dark & dark roasts: 84°C gentle center pours at 1:13 ratio highlight chocolate sweetness without bitterness.',
      notes: '【推薦研磨】中偏粗研磨（C5 Pro 刻度約 1圈0.2 ～ 1圈4）。水溫控制在 83–85°C，注水維持中心小圈不沖杯壁，見白沫前即可提早移開濾杯。',
      steps: [
        { type: '悶蒸注水', sec: 35, water: 40, note: '84°C 柔和中心小圈注水 40g，讓新鮮深焙豆充分膨脹排氣' },
        { type: '中心注水', sec: 45, water: 110, note: '細水柱中心小圈慢繞注水 110g（累計 150g），不碰觸濾紙邊緣' },
        { type: '等待／斷水', sec: 15, water: 0, note: '稍降液位集中前中段醇厚甜感' },
        { type: '中心注水', sec: 35, water: 110, note: '中心柔水注完 110g（累計 260g），見白沫前收手避免尾段焦苦' },
        { type: '滴濾／等待完成', sec: 20, water: 0, note: '約 2:30 提早移開濾杯，展現絲滑黑巧克力與焦糖尾韻' }
      ]
    },
    {
      id: 'coffee-chronicler-switch',
      category: 'hybrid',
      barista: 'Coffee Chronicler',
      baristaEn: 'Coffee Chronicler',
      title: 'Switch 50/50 單溫雙段萬用神方',
      titleEn: 'Switch 50/50 Single-Temp Hybrid',
      name: 'Coffee Chronicler｜Switch 50/50 法',
      badge: 'Switch 全球人氣首選',
      badgeEn: 'Most Popular Switch',
      method: '浸泡式',
      dripper: 'HARIO Switch',
      shape: '浸泡／閥門式',
      material: '玻璃',
      filter: 'V60 漂白濾紙',
      roast: '淺焙',
      dose: 20,
      temp: 93,
      waterSource: '軟水',
      grindGuide: '中細偏中（C5 Pro 刻度 13 ～ 1圈1.2）',
      grindGuideEn: 'Medium-fine (C5 Pro dial 13 to 1r 1.2)',
      grindMinUm: 620,
      grindMaxUm: 740,
      grindLevel: '中細偏中',
      grindLevelEn: 'Medium-fine',
      summary: '不用準備雙水溫就能兼顧手沖香氣與浸泡甜感：前半段 160g 開閥手沖、0:45 關閥注入後半段 160g 浸泡至 2:00 放流，簡單又極致穩定。',
      summaryEn: 'Single-temp hybrid: pour first 50% (160 g) open, close valve at 0:45 and pour remaining 160 g to steep until 2:00.',
      notes: '【推薦研磨】中細偏中（C5 Pro 刻度約 13 ～ 1圈1.2）。免降溫、免複雜繞圈，適合各類淺中焙單品豆日常穩定出杯。',
      steps: [
        { type: '繞圈注水', sec: 25, water: 160, note: '【閥門開啟】直接以 93°C 穩定繞圈注入一半水量 160g' },
        { type: '等待／斷水', sec: 20, water: 0, note: '【閥門保持開啟】滴濾至 0:45，建立乾淨花果酸香' },
        { type: '開關閥門', sec: 5, water: 0, note: '【關閉閥門】於 0:45 關閉開關' },
        { type: '繞圈注水', sec: 25, water: 160, note: '【閥門關閉】注入剩餘 160g（累計 320g）' },
        { type: '等待／斷水', sec: 45, water: 0, note: '靜置浸泡至總時間 2:00，帶出飽滿甜度與醇厚口感' },
        { type: '開關閥門', sec: 5, water: 0, note: '【開啟閥門】於 2:00 打開開關放流' },
        { type: '滴濾／等待完成', sec: 55, water: 0, note: '約 2:55–3:00 滴濾完成，兼顧乾淨度與高甜度' }
      ]
    },
    {
      id: 'hoffmann-iced-v60',
      category: 'iced',
      barista: 'James Hoffmann',
      baristaEn: 'James Hoffmann',
      title: '40% 冰鎮 V60 日式冰手沖（單杯清爽版）',
      titleEn: 'Iced Filter Coffee (40% Ice Flash Brew)',
      name: 'James Hoffmann｜40% 冰鎮 V60',
      badge: '經典冰手沖入門',
      badgeEn: 'Classic Iced V60',
      method: '手沖',
      dripper: 'HARIO V60 01',
      shape: '錐形',
      material: '樹脂／塑膠',
      filter: 'V60 漂白濾紙',
      roast: '淺焙',
      dose: 15,
      temp: 95,
      waterSource: '軟水 ＋ 實心冰塊 100g',
      grindGuide: '細偏中細（C5 Pro 刻度 9–11.2）',
      grindGuideEn: 'Fine-medium (C5 Pro dial 9–11.2)',
      grindMinUm: 480,
      grindMaxUm: 580,
      grindLevel: '細偏中細',
      grindLevelEn: 'Fine-medium',
      summary: '專為 15g 單人份設計的急冷冰手沖：150g 滾燙熱水一次慢繞萃取，滴落 100g 下壺冰塊瞬間急冷，清澈多汁、酸香明亮。',
      summaryEn: '15 g single-cup flash brew: 150 g hot brew water onto 100 g server ice with bloom swirl and one continuous spiral pour.',
      notes: '【推薦研磨】細偏中細（C5 Pro 刻度約 9–11.2）。下壺先放 100g 冰塊（佔總重 40%），熱萃完成後畫圓搖晃至冰塊融化冰鎮，再倒入裝冰的飲用杯。',
      steps: [
        { type: '悶蒸注水', sec: 15, water: 45, note: '【下壺先放 100g 冰塊】注水 45g 後輕搖濾杯讓咖啡粉完全浸濕' },
        { type: '等待／斷水', sec: 30, water: 0, note: '靜置悶蒸至 0:45 充分排氣' },
        { type: '繞圈注水', sec: 40, water: 105, note: '穩定慢速繞圈一次注完剩餘 105g（累計熱萃水 150g）' },
        { type: '攪拌', sec: 5, water: 0, note: '輕柔水平搖晃濾杯 1–2 圈整平粉床' },
        { type: '滴濾／等待完成', sec: 40, water: 0, note: '約 2:10 完成熱萃滴濾' },
        { type: '後加冰塊', sec: 0, water: 100, note: '確認下壺 100g 急冷冰塊並搖晃分享壺至均勻冰鎮' }
      ]
    },
    {
      id: 'aeropress-espresso-base',
      category: 'aeropress',
      drinkGroup: 'milk',
      drinkIngredients: [
        { name: '冰鮮奶（或冰冷水做冰美式）', nameEn: 'Cold milk (or cold water for Americano)', amount: 150, unit: 'g', note: '依口味調整', noteEn: 'adjust to taste' },
        { name: '冰塊', nameEn: 'Ice cubes', amount: 80, unit: 'g' }
      ],
      barista: '愛樂壓特調濃萃流派',
      baristaEn: 'AeroPress Espresso-Style Concentrate',
      title: '1:5 濃萃基底（冰美式／冰拿鐵萬用）',
      titleEn: '1:5 Concentrated Base (Iced Americano / Latte)',
      name: '愛樂壓｜冰美式・拿鐵濃萃基底',
      badge: '特調濃萃必學',
      badgeEn: 'Iced Latte / Americano Base',
      method: '愛樂壓',
      dripper: 'AeroPress',
      shape: '其他／不適用',
      material: '樹脂／塑膠',
      filter: 'AeroPress 單層濾紙',
      roast: '中深焙',
      dose: 18,
      temp: 85,
      waterSource: '軟水（後段可換成鮮奶做拿鐵）',
      grindGuide: '細研磨（C5 Pro 刻度 5.2–8）',
      grindGuideEn: 'Fine (C5 Pro dial 5.2–8)',
      grindMinUm: 340,
      grindMaxUm: 440,
      grindLevel: '細研磨',
      grindLevelEn: 'Fine',
      summary: '家中沒有義式機也能做出醇厚冰拿鐵或冰美式：18g 細粉搭 85°C 熱水 90g 1:5 濃萃，後加冰水即成冰美式，換成 150ml 冰鮮奶秒變冰拿鐵！',
      summaryEn: '18 g fine coffee with 90 g water at 85°C (1:5 concentrate); dilute with cold water + ice for an iced Americano, or swap water for milk for an iced latte.',
      notes: '【推薦研磨】細研磨（C5 Pro 刻度約 5.2–8）。【水溫建議】中深焙細研磨建議 83–85°C 避開焦苦；若用淺焙豆可微升至 88–90°C。後段 110g 冰水可改換成 150ml 鮮奶／燕麥奶製作拿鐵。',
      steps: [
        { type: '注水', sec: 15, water: 90, note: '【正壓或加裝控流蓋】以 85°C 熱水注入 90g（1:5 高濃度萃取）' },
        { type: '攪拌', sec: 15, water: 0, note: '快速前後攪拌 15 秒充分釋放醇厚感與咖啡油脂' },
        { type: '等待／斷水', sec: 45, water: 0, note: '輕插活塞防漏，靜置浸泡至 1:15' },
        { type: '下壓', sec: 25, water: 0, note: '穩定慢速下壓 25 秒榨出濃郁咖啡液（約 65–70g）' },
        { type: '後加水（bypass）', sec: 0, water: 110, waterKind: 'cold', note: '加入 110g 冰水做冰美式（做冰拿鐵時可改換成 150ml 冰鮮奶）' },
        { type: '後加冰塊', sec: 0, water: 80, note: '加入 80g 冰塊拌勻即可享用' }
      ]
    },
    {
      id: 'aeropress-iced-latte-espresso',
      category: 'aeropress',
      drinkGroup: 'milk',
      drinkIngredients: [
        { name: '冰鮮奶／燕麥奶', nameEn: 'Cold milk or oat milk', amount: 150, unit: 'g' },
        { name: '冰塊', nameEn: 'Ice cubes', amount: 80, unit: 'g' }
      ],
      barista: '愛樂壓義式冰拿鐵經典',
      baristaEn: 'Classic AeroPress Iced Latte',
      title: '經典義式濃郁冰拿鐵（1:4.2 細磨濃萃 ＋ 冰鮮奶）',
      titleEn: 'Rich Espresso-Style AeroPress Iced Latte (1:4.2 Concentrate)',
      name: '愛樂壓冰拿鐵｜義式濃郁版',
      badge: '冰拿鐵首選',
      badgeEn: 'Iced Latte Favorite',
      method: '愛樂壓',
      dripper: 'AeroPress',
      shape: '其他／不適用',
      material: '樹脂／塑膠',
      filter: 'AeroPress 雙層濾紙（或控流蓋／Prismo）',
      roast: '中深焙',
      dose: 18,
      temp: 86,
      waterSource: '軟水 ＋ 冰鮮奶／燕麥奶 150g ＋ 冰塊 80g',
      grindGuide: '細研磨（C5 Pro 刻度 5–7.1）',
      grindGuideEn: 'Fine (C5 Pro dial 5–7.1)',
      grindMinUm: 320,
      grindMaxUm: 420,
      grindLevel: '細研磨',
      grindLevelEn: 'Fine',
      summary: '專為拿鐵設計的極濃基底：18g 中深焙細磨配 75g 熱水（86°C）萃出約 50g 類濃縮咖啡液，直接壓在 80g 冰塊與 150g 冰鮮奶上，奶香與堅果焦糖味超平衡！',
      summaryEn: 'Milk-first iced latte concentrate: 18 g fine roast with 75 g water at 86°C yields a rich ~50 g espresso-like shot over 80 g ice and 150 g cold milk or oat milk.',
      notes: '【推薦研磨】細研磨（C5 Pro 刻度約 5–7.1，約 320–420 μm）。【冰拿鐵比例】下壺或飲用杯先放入 80g 冰塊與 150g 冰鮮奶（或燕麥奶）；使用雙層濾紙、反壓法或 Prismo 控流蓋能提升油脂與厚度，86°C 萃取中深焙豆最滑順不焦苦。',
      steps: [
        { type: '注水', sec: 15, water: 75, note: '【反壓法或加裝控流蓋】以 86°C 熱水快速注入 75g（1:4.2 濃萃比例）' },
        { type: '攪拌', sec: 15, water: 0, note: '用攪拌棒充分前後攪拌 15 秒，鎖住咖啡油脂與濃厚焦糖香' },
        { type: '等待／斷水', sec: 30, water: 0, note: '鎖緊雙層濕濾紙並輕排空氣，浸泡至 1:00 後翻轉' },
        { type: '下壓', sec: 30, water: 0, note: '穩定用力勻速下壓 30 秒榨出約 50g 濃郁咖啡液（直接壓入裝好冰鮮奶的杯中）' },
        { type: '後加冰塊', sec: 0, water: 80, note: '飲用杯預放 80g 冰塊與 150g 冰鮮奶／燕麥奶，與濃萃輕拌均勻即成香濃冰拿鐵' }
      ]
    },
    {
      id: 'hoffmann-aeropress-iced-latte',
      category: 'aeropress',
      drinkGroup: 'milk',
      drinkIngredients: [
        { name: '冰鮮奶／燕麥奶', nameEn: 'Cold milk or oat milk', amount: 160, unit: 'g' },
        { name: '冰塊', nameEn: 'Ice cubes', amount: 70, unit: 'g' }
      ],
      barista: 'James Hoffmann',
      baristaEn: 'James Hoffmann',
      title: 'James Hoffmann 牛奶基底冰拿鐵（1:5 正壓免反轉）',
      titleEn: 'James Hoffmann Espresso-Style Iced Latte (1:5 Upright)',
      name: 'James Hoffmann｜愛樂壓冰拿鐵',
      badge: '名家牛奶特調',
      badgeEn: 'Hoffmann Milk Drink Base',
      method: '愛樂壓',
      dripper: 'AeroPress',
      shape: '其他／不適用',
      material: '樹脂／塑膠',
      filter: 'AeroPress 單層濾紙',
      roast: '中焙',
      dose: 18,
      temp: 92,
      waterSource: '軟水 ＋ 冰鮮奶／燕麥奶 160g ＋ 冰塊 70g',
      grindGuide: '細研磨（C5 Pro 刻度 6–8.1）',
      grindGuideEn: 'Fine (C5 Pro dial 6–8.1)',
      grindMinUm: 360,
      grindMaxUm: 460,
      grindLevel: '細研磨',
      grindLevelEn: 'Fine',
      summary: '改編自 James Hoffmann 免義式機奶咖經典架構：正壓安全免翻轉，18g 中焙細粉搭 90g 92°C 熱水浸泡至 1:30，搭 70g 冰塊與 160g 冰鮮奶清爽香甜。',
      summaryEn: 'Inspired by James Hoffmann’s espresso-style AeroPress base: safe upright 18 g : 90 g brew at 92°C steeped to 1:30, poured over 70 g ice and 160 g cold milk.',
      notes: '【推薦研磨】細研磨（C5 Pro 刻度約 6–8.1，約 360–460 μm）。正壓插蓋免擔心反壓翻倒；中焙豆用 90–92°C 可保留明亮果香與奶甜融合感，中深焙可降溫至 86–88°C。',
      steps: [
        { type: '注水', sec: 15, water: 90, note: '【正壓法】以 92°C 熱水一次倒入 90g（1:5）均勻浸潤粉層' },
        { type: '攪拌', sec: 10, water: 0, note: '前後柔和攪拌 10 秒並立即輕插活塞約 1cm 形成負壓止漏' },
        { type: '等待／斷水', sec: 65, water: 0, note: '靜置浸泡至總時間 1:30 建立足夠濃度與甜感' },
        { type: '下壓', sec: 30, water: 0, note: '1:30 起穩定慢壓 30 秒至輕微氣音（避免過苦雜味，約得 65g 濃萃）' },
        { type: '後加冰塊', sec: 0, water: 70, note: '倒入預放 70g 冰塊與 160g 冰鮮奶／燕麥奶的杯中拌勻享用' }
      ]
    },
    {
      id: 'vietnamese-phin-iced',
      category: 'iced',
      drinkGroup: 'milk',
      drinkIngredients: [
        { name: '煉乳', nameEn: 'Sweetened condensed milk', amount: 25, unit: 'g', note: '減糖可改 12–15g 或不加', noteEn: 'use 12–15g for less sweet or omit' },
        { name: '冰塊', nameEn: 'Ice cubes', amount: 120, unit: 'g' }
      ],
      barista: '越式傳統滴濾流派（Cà Phê Sữa Đá）',
      baristaEn: 'Traditional Vietnamese Phin (Cà Phê Sữa Đá)',
      title: '越式滴濾壺 Phin｜傳統濃萃／煉乳冰咖啡',
      titleEn: 'Traditional Vietnamese Phin Iced Coffee',
      name: '越式滴濾壺 Phin｜煉乳冰咖啡',
      badge: '越式經典滴濾',
      badgeEn: 'Vietnamese Phin Classic',
      method: '越南滴濾壺',
      dripper: '越南滴濾壺 Phin',
      shape: '平底',
      material: '金屬',
      filter: '金屬濾網',
      roast: '深焙',
      dose: 20,
      temp: 94,
      waterSource: '軟水（杯底可先加 20–30g 煉乳）',
      grindGuide: '中細研磨（C5 Pro 刻度 10–13.1）',
      grindGuideEn: 'Medium-fine (C5 Pro dial 10–13.1)',
      grindMinUm: 520,
      grindMaxUm: 630,
      grindLevel: '中細研磨',
      grindLevelEn: 'Medium-fine',
      summary: '完整支援越式滴濾壺 Phin：20g 深焙粉悶蒸後緩慢滴濾 4 分鐘萃出濃郁焦香咖啡液，搭配煉乳與滿杯冰塊，重現道地西貢街頭風味。',
      summaryEn: 'Authentic slow-drip Phin recipe: 20 g dark roast with 90 g hot water over ~4 minutes, served over 120 g ice (with optional condensed milk).',
      notes: '【推薦研磨】中細研磨（C5 Pro 刻度約 10–13.1）。【水溫建議】搭配煉乳建議 92–94°C 萃出濃香；若不加煉乳單喝建議降溫至 86–88°C。壓片輕放即可勿重壓，理想流速為每秒 1–2 滴；杯底可先放入 20–30g 煉乳，滴完拌勻倒冰。',
      steps: [
        { type: '悶蒸注水', sec: 30, water: 20, note: '輕放金屬壓片（勿重壓），注入 20g 熱水悶蒸 30 秒讓粉層密合' },
        { type: '注水', sec: 15, water: 70, note: '緩慢注滿剩餘 70g 熱水（累計 90g）並蓋上壺蓋保溫' },
        { type: '滴濾／等待完成', sec: 240, water: 0, note: '維持每秒 1–2 滴慢速滴濾約 4 分鐘完成（杯底可預先加煉乳）' },
        { type: '後加冰塊', sec: 0, water: 120, note: '移開滴濾壺、拌勻後倒入滿杯約 120g 冰塊即可享用' }
      ]
    },
    {
      id: 'george-peng-2025',
      category: 'wbrc',
      barista: '彭近蘭 George Peng',
      baristaEn: 'George Peng',
      title: '2025 WBrC 冠軍｜Solo 平底雙溫三段法',
      titleEn: '2025 WBrC Champion Solo Flat-Bottom Dual-Temp',
      name: '彭近蘭 George Peng｜2025 WBrC 冠軍',
      badge: '2025 WBrC 世界冠軍',
      badgeEn: '2025 WBrC Champion',
      method: '手沖',
      dripper: 'Solo 平底濾杯',
      shape: '平底',
      material: '陶瓷',
      filter: '平底專用濾紙',
      roast: '淺焙',
      dose: 15,
      temp: 96,
      waterSource: '軟水（低礦物質）',
      grindGuide: '中研磨（C5 Pro 刻度 12.1 ～ 1圈0.2）',
      grindGuideEn: 'Medium (C5 Pro dial 12.1 to 1r 0.2)',
      grindMinUm: 600,
      grindMaxUm: 720,
      grindLevel: '中研磨',
      grindLevelEn: 'Medium-coarse',
      summary: '2025 年雅加達 WBrC 世界冠軍官方路線：15g 粉配 210g 水（1:14）分三段注水，前兩段 96°C 高溫釋放茉莉花香與酸甜，末段切換 80°C 柔水收尾鎖住絲滑甜感。',
      summaryEn: '2025 WBrC winning structure: 15 g : 210 g (1:14) in 3 pours—96°C for the first 110 g to unlock aromatics, then 80°C gentle center pour to finish.',
      notes: '【推薦研磨】中研磨（C5 Pro 刻度約 12.1 ～ 1圈0.2，約 600–720 μm）。【雙溫技巧】準備 96°C 與 80°C 兩壺水；最後 100g 改用 80°C 搭配 Melodrip 或極細柔水流，可大幅減少尾段乾澀感，總時間約 1:50–2:10。',
      steps: [
        { type: '悶蒸注水', sec: 30, water: 30, note: '第 1 段（96°C）：繞圈注水 30g 悶蒸至 0:30' },
        { type: '繞圈注水', sec: 40, water: 80, note: '第 2 段（96°C）：0:30 繞圈注水 80g（累計 110g）' },
        { type: '中心注水', sec: 20, water: 100, note: '第 3 段（切換 80°C）：1:10 起柔和注水 100g（累計 210g）' },
        { type: '滴濾／等待完成', sec: 30, water: 0, note: '約 2:00 完成滴濾，甜美絲滑且花果香奔放' }
      ]
    },
    {
      id: 'emi-fukahori-2018',
      category: 'wbrc',
      barista: 'Emi Fukahori',
      baristaEn: 'Emi Fukahori',
      title: '2018 WBrC 冠軍｜開關閥門三段雙溫混合法',
      titleEn: '2018 WBrC Hybrid Open/Closed Dual-Temp Method',
      name: 'Emi Fukahori｜2018 WBrC 冠軍混合法',
      badge: '2018 WBrC 世界冠軍',
      badgeEn: '2018 WBrC Champion',
      method: '浸泡式',
      dripper: 'GINA / HARIO Switch',
      shape: '浸泡／閥門式',
      material: '玻璃',
      filter: 'V60 漂白濾紙',
      roast: '淺焙',
      dose: 17,
      temp: 95,
      waterSource: '中軟水（約 90–100 ppm）',
      grindGuide: '中粗研磨（C5 Pro 刻度 1圈 ～ 1圈3.2圈 ～ 1圈3.2）',
      grindGuideEn: 'Medium-coarse (C5 Pro dial 1r to 1r 3.2)',
      grindMinUm: 700,
      grindMaxUm: 820,
      grindLevel: '中粗研磨',
      grindLevelEn: 'Medium-coarse',
      summary: '首位以混合閥門濾杯奪下 WBrC 世界冠軍的經典架構：前段 80°C 關閥浸泡引甜、中段 95°C 開閥滴濾開展果酸、尾段再關閥用 80°C 溫水補齊果汁飽滿度。',
      summaryEn: '2018 WBrC breakthrough hybrid routine: 80°C closed steep → 95°C open drip → 80°C closed finish across 17 g : 220 g.',
      notes: '【推薦研磨】中粗研磨（C5 Pro 刻度約 1圈 ～ 1圈3.2圈 ～ 1圈4.1，約 700–820 μm）。原版使用 GINA 閥門濾杯，居家可用 HARIO Switch 完全重現；準備 80°C 與 95°C 兩壺水即可執行。',
      steps: [
        { type: '開關閥門', sec: 5, water: 0, note: '【先關閉閥門】準備進入第一段 80°C 溫水浸泡' },
        { type: '悶蒸注水', sec: 40, water: 50, note: '第 1 段（80°C・關閥）：注入 50g 溫水浸泡鎖住前段甜香' },
        { type: '開關閥門', sec: 5, water: 0, note: '【0:45 開啟閥門】切換至熱水手沖滴濾階段' },
        { type: '繞圈注水', sec: 55, water: 100, note: '第 2 段（95°C・開閥）：穩定繞圈注水 100g（累計 150g）萃出明亮酸質' },
        { type: '開關閥門', sec: 5, water: 0, note: '【1:45 再次關閉閥門】準備最後一段 80°C 浸泡' },
        { type: '中心注水', sec: 40, water: 70, note: '第 3 段（80°C・關閥）：注入 70g 溫水（累計 220g）浸泡增添醇厚果汁感' },
        { type: '開關閥門', sec: 5, water: 0, note: '【2:30 開啟閥門】打開開關放流至完成' },
        { type: '滴濾／等待完成', sec: 25, water: 0, note: '約 2:55 滴濾完成，層次極為豐富' }
      ]
    },
    {
      id: 'matt-perger-v60',
      category: 'masters',
      barista: 'Matt Perger',
      baristaEn: 'Matt Perger',
      title: 'Matt Perger 經典小粉量 V60 高甜攪拌法',
      titleEn: 'Matt Perger Classic 12g V60 Recipe',
      name: 'Matt Perger｜經典 12g V60 法',
      badge: 'WBC 亞軍世界名家',
      badgeEn: 'WBC Legend Classic',
      method: '手沖',
      dripper: 'HARIO V60 01',
      shape: '錐形',
      material: '樹脂／塑膠',
      filter: 'V60 漂白濾紙',
      roast: '淺焙',
      dose: 12,
      temp: 97,
      waterSource: '軟水（40–70 ppm）',
      grindGuide: '中細研磨（C5 Pro 刻度 10–13）',
      grindGuideEn: 'Medium-fine (C5 Pro dial 10–13)',
      grindMinUm: 520,
      grindMaxUm: 620,
      grindLevel: '中細研磨',
      grindLevelEn: 'Medium-fine',
      summary: '風靡全球十年的 12g 單杯經典：97°C 近沸水搭配悶蒸湯匙「十字來回攪拌」，讓極小粉量也能在 2 分 20 秒內達到高均勻度與明亮甜韻。',
      summaryEn: 'Iconic 12 g : 200 g (1:16.7) single-cup V60 method using 97°C water and a thorough back-and-forth bloom stir.',
      notes: '【推薦研磨】中細研磨（C5 Pro 刻度約 10–13，約 520–620 μm）。悶蒸後用湯匙前後左右輕快拌勻取代畫圓繞拌，最後輕拍濾杯（Tap）或輕晃整平粉床，約 2:20 收杯。',
      steps: [
        { type: '悶蒸注水', sec: 10, water: 50, note: '以 97°C 熱水快速注入 50g 浸潤全數咖啡粉' },
        { type: '攪拌', sec: 20, water: 0, note: '用湯匙前後左右攪拌讓乾粉充分濕透並靜置至 0:30' },
        { type: '繞圈注水', sec: 30, water: 50, note: '0:30 由中心向外畫圓注水 50g（累計 100g）' },
        { type: '繞圈注水', sec: 25, water: 100, note: '1:00 穩定繞圈注完最後 100g（累計 200g）' },
        { type: '滴濾／等待完成', sec: 55, water: 0, note: '輕晃或輕拍濾杯整平粉牆，約 2:20 滴濾完成' }
      ]
    },
    {
      id: 'osmotic-flow-kono',
      category: 'masters',
      barista: 'CAFEC 滲透流派 Osmotic Flow',
      baristaEn: 'CAFEC Osmotic Flow Method',
      title: '滲透流手沖法 Osmotic Flow（純中心漢堡隆起）',
      titleEn: 'Osmotic Flow Center-Dome Pour-Over',
      name: '滲透流｜Osmotic Flow 手沖法',
      badge: '日系甘甜經典',
      badgeEn: 'Japanese Osmotic Classic',
      method: '手沖',
      dripper: 'KONO 名門濾杯',
      shape: '錐形',
      material: '樹脂／塑膠',
      filter: 'KONO / CAFEC 中深焙濾紙',
      roast: '中焙',
      dose: 20,
      temp: 88,
      waterSource: '中軟水',
      grindGuide: '中偏粗研磨（C5 Pro 刻度 1圈 ～ 1圈3.2圈 ～ 1圈3.2）',
      grindGuideEn: 'Medium-coarse (C5 Pro dial 1r to 1r 3.2)',
      grindMinUm: 700,
      grindMaxUm: 820,
      grindLevel: '中偏粗研磨',
      grindLevelEn: 'Medium-coarse',
      summary: '日本 CAFEC 推廣的滲透流經典：全程維持中心一圓極慢低水位注水，讓粉層中央自然膨脹成圓頂（漢堡），利用對流僅萃取純淨甘甜而不帶雜澀。',
      summaryEn: 'Traditional Japanese center-only low-water-level method that keeps coffee dome intact and prevents astringency.',
      notes: '【推薦研磨】中偏粗研磨（C5 Pro 刻度約 1圈 ～ 1圈3.2圈 ～ 1圈4.1，約 700–820 μm）。水溫中焙約 88–90°C、深焙可降至 80–83°C；重點是水流絕不沖刷外圍粉牆，緩慢累加至 300g（約 3:30–4:00 完成）。',
      steps: [
        { type: '悶蒸注水', sec: 15, water: 40, note: '於正中心小圓緩慢注入 40g 浸潤中心粉層' },
        { type: '等待／斷水', sec: 30, water: 0, note: '靜待粉層圓頂自然膨脹悶蒸至 0:45' },
        { type: '中心注水', sec: 75, water: 110, note: '極細柔水流於中心 10 元硬幣範圍慢注至 150g（約 2:00）' },
        { type: '中心注水', sec: 70, water: 100, note: '持續中心細水慢注維持粉層膨脹，注至 250g（約 3:10）' },
        { type: '中心注水', sec: 20, water: 50, note: '中心補滿至 300g，外圈泡沫保留不沖散' },
        { type: '滴濾／等待完成', sec: 30, water: 0, note: '約 3:50–4:00 收杯，口感如奶油糖漿般圓潤甘甜' }
      ]
    },
    {
      id: 'kono-drip-dark',
      category: 'masters',
      barista: 'KONO 河野流派',
      baristaEn: 'KONO Classic Point-Drip Style',
      title: 'KONO 名門濾杯點滴悶蒸厚實法（中深焙適配）',
      titleEn: 'KONO Point-Drip Rich Body Method',
      name: 'KONO 名門｜點滴悶蒸三段法',
      badge: '日系醇厚代表',
      badgeEn: 'KONO Japanese Classic',
      method: '手沖',
      dripper: 'KONO 名門濾杯',
      shape: '錐形',
      material: '樹脂／塑膠',
      filter: 'KONO 原廠棉質濾紙',
      roast: '中深焙',
      dose: 18,
      temp: 85,
      waterSource: '中軟水',
      grindGuide: '中研磨（C5 Pro 刻度 14.1 ～ 1圈2.2）',
      grindGuideEn: 'Medium (C5 Pro dial 14.1 to 1r 2.2)',
      grindMinUm: 660,
      grindMaxUm: 780,
      grindLevel: '中研磨',
      grindLevelEn: 'Medium',
      summary: '針對下段無肋條、流速飽滿的 KONO 濾杯設計：先以水滴式慢慢浸透粉心，接續中心小圈緩慢注水至 240g（1:13.3），帶出厚實油脂感與焦糖甜韻。',
      summaryEn: 'Tailored for KONO’s short-ribbed cone: gentle drop-wise center saturation followed by two slow center pours for syrupy body.',
      notes: '【推薦研磨】中研磨（C5 Pro 刻度約 14.1 ～ 1圈2.2，約 660–780 μm）。KONO 下半部貼壁無肋條能延長浸泡感；建議 84–86°C 水溫並保留尾段高泡不放流到底，甘甜圓潤極耐喝。',
      steps: [
        { type: '悶蒸注水', sec: 40, water: 35, note: '以點滴或極細水柱自正中心慢慢滲入 35g 熱水，等粉層膨脹飽滿' },
        { type: '中心注水', sec: 50, water: 105, note: '中心 5 元硬幣大小極慢繞圈注水 105g（累計 140g）' },
        { type: '等待／斷水', sec: 15, water: 0, note: '略微降低液位保留中心濃度' },
        { type: '中心注水', sec: 45, water: 100, note: '持續中心柔水注水 100g（累計 240g）' },
        { type: '滴濾／等待完成', sec: 20, water: 0, note: '見表面泡沫下降至接近粉面即可提前移開濾杯，總時間約 2:50' }
      ]
    },
    {
      id: 'nel-drip-flannel',
      category: 'masters',
      barista: '日本職人法蘭絨流派',
      baristaEn: 'Traditional Japanese Nel Drip (Flannel)',
      title: '法蘭絨手沖 Nel Drip（濃醇絲綢 1:11.8）',
      titleEn: 'Classic Flannel Nel Drip (Velvety Body)',
      name: '日式法蘭絨｜Nel Drip 絲綢醇厚法',
      badge: '職人極致口感',
      badgeEn: 'Artisan Flannel Craft',
      method: '手沖',
      dripper: '法蘭絨濾布 Nel Drip',
      shape: '其他／不適用',
      material: '其他／未填',
      filter: '法蘭絨濾布（絨毛面朝外）',
      roast: '深焙',
      dose: 22,
      temp: 83,
      waterSource: '中軟水（70–100 ppm）',
      grindGuide: '中粗研磨（C5 Pro 刻度 1圈1.2 ～ 1圈4.2）',
      grindGuideEn: 'Medium-coarse (C5 Pro dial 1r 1.2 to 1r 4.2)',
      grindMinUm: 740,
      grindMaxUm: 860,
      grindLevel: '中粗研磨',
      grindLevelEn: 'Medium-coarse',
      summary: '法蘭絨濾布保留極高比例的咖啡油脂與細微膠質，配合 83°C 低水溫與 22g 重粉量緩慢斷水萃取，喝起來如黑巧克力糖漿般絲滑零刺舌。',
      summaryEn: '22 g : 260 g at 83°C through flannel cloth preserves full coffee oils for a syrupy, velvet-like dark roast cup.',
      notes: '【推薦研磨】中粗研磨（C5 Pro 刻度約 1圈1.2 ～ 1圈4.2，約 740–860 μm）。法蘭絨使用前務必以熱水擰乾微濕（不滴水狀態）；第一段先像畫圈寫「の」字讓粉完全濕潤，分四次慢慢萃完。',
      steps: [
        { type: '悶蒸注水', sec: 45, water: 40, note: '83°C 溫水極慢均勻濕潤 22g 深焙粉（約 40g），悶蒸至表面起皺' },
        { type: '中心注水', sec: 45, water: 80, note: '中心畫小圓「の」字慢注 80g（累計 120g）' },
        { type: '等待／斷水', sec: 15, water: 0, note: '略停等水位微降' },
        { type: '中心注水', sec: 45, water: 70, note: '持續柔和中心慢注 70g（累計 190g）' },
        { type: '中心注水', sec: 40, water: 70, note: '最後溫柔注入 70g（累計 260g）' },
        { type: '滴濾／等待完成', sec: 30, water: 0, note: '見液面降至絨布一半即收杯，保留最醇厚焦糖餘韻' }
      ]
    },
    {
      id: 'melitta-trapezoid-3pour',
      category: 'masters',
      barista: 'Melitta / Kalita 扇形梯形流派',
      baristaEn: 'Classic Trapezoid 3-Pour Method',
      title: '梯形（扇形）單孔／三孔濾杯三段均衡法',
      titleEn: 'Trapezoid Dripper Steady 3-Pour',
      name: '梯形濾杯｜單孔・三孔三段均衡法',
      badge: '梯形濾杯必備',
      badgeEn: 'Trapezoid Classic',
      method: '手沖',
      dripper: 'Melitta 梯形濾杯',
      shape: '梯形',
      material: '陶瓷',
      filter: '梯形 102 濾紙',
      roast: '中淺焙',
      dose: 15,
      temp: 91,
      waterSource: '軟水',
      grindGuide: '中研磨（C5 Pro 刻度 12.1 ～ 1圈0.2）',
      grindGuideEn: 'Medium (C5 Pro dial 12.1 to 1r 0.2)',
      grindMinUm: 600,
      grindMaxUm: 720,
      grindLevel: '中研磨',
      grindLevelEn: 'Medium',
      summary: '專為單孔 Melitta 或三孔 Kalita 扇形濾杯設計：利用窄底慢流蓄水構造，採溫和三段注入避免水位過高溢流或尾段塞孔，口感甜潤乾淨。',
      summaryEn: 'Designed for Melitta / Kalita trapezoid drippers: controlled 3-pour cadence prevents clogging while unlocking rounded sweetness.',
      notes: '【推薦研磨】中研磨（C5 Pro 刻度約 12.1 ～ 1圈0.2，約 600–720 μm）。扇形濾紙記得先摺好底部與側邊壓線貼合杯壁；中段保持中低水位不滿杯，約 2:35–2:50 完成。',
      steps: [
        { type: '悶蒸注水', sec: 35, water: 40, note: '順粉層脈絡緩慢注入 40g 熱水悶蒸 35 秒' },
        { type: '繞圈注水', sec: 45, water: 100, note: '第 2 段以小圈穩定注水 100g（累計 140g），水位控制在杯高 2/3 以下' },
        { type: '等待／斷水', sec: 15, water: 0, note: '待水位下降至剩 1/3 再接下一注' },
        { type: '中心注水', sec: 35, water: 100, note: '第 3 段中心偏小圈注完 100g（累計 240g）' },
        { type: '滴濾／等待完成', sec: 35, water: 0, note: '約 2:45 滴濾完成，圓潤平衡且不易過萃' }
      ]
    },
    {
      id: 'tim-wendelboe-v60',
      category: 'masters',
      barista: 'Tim Wendelboe',
      baristaEn: 'Tim Wendelboe',
      title: 'Tim Wendelboe 北歐淺焙一刀流 V60（96°C 高溫清澈法）',
      titleEn: 'Tim Wendelboe Nordic Light-Roast V60',
      name: 'Tim Wendelboe｜北歐一刀流 V60',
      badge: 'WBC 冠軍北歐宗師',
      badgeEn: 'Nordic Light-Roast Master',
      method: '手沖',
      dripper: 'HARIO V60 02',
      shape: '錐形',
      material: '樹脂／塑膠',
      filter: 'V60 漂白濾紙',
      roast: '淺焙',
      dose: 15,
      temp: 96,
      waterSource: '極軟水（20–50 ppm）',
      grindGuide: '中細研磨（C5 Pro 刻度 10.1–14）',
      grindGuideEn: 'Medium-fine (C5 Pro dial 10.1–14)',
      grindMinUm: 540,
      grindMaxUm: 650,
      grindLevel: '中細研磨',
      grindLevelEn: 'Medium-fine',
      summary: '挪威咖啡宗師 Tim Wendelboe 的極簡單次注水邏輯：96°C 高溫搭配 1:16.7，悶蒸後用穩定中低水流一次順暢注完 250g，展現最透明純淨的北歐茶感與花果酸。',
      summaryEn: 'Ultra-clean Nordic light-roast classic: 15 g : 250 g at 96°C with a bloom followed by one continuous gentle pour.',
      notes: '【推薦研磨】中細研磨（C5 Pro 刻度約 10.1–14，約 540–650 μm）。水溫建議極淺焙 96–98°C；注水力道溫和不過度翻攪，最後輕晃濾杯讓表面平順即可。',
      steps: [
        { type: '悶蒸注水', sec: 10, water: 50, note: '96°C 熱水均勻注入 50g 後輕晃濾杯讓乾粉徹底浸濕' },
        { type: '等待／斷水', sec: 25, water: 0, note: '悶蒸至 0:35 完成排氣' },
        { type: '繞圈注水', sec: 75, water: 200, note: '0:35 起以穩定細水流緩慢畫同心圓一次注完 200g（累計 250g）' },
        { type: '攪拌', sec: 5, water: 0, note: '輕柔水平搖晃兩圈讓掛壁粉牆回到粉床' },
        { type: '滴濾／等待完成', sec: 45, water: 0, note: '約 2:40 滴濾完成，花香極為清澈明亮' }
      ]
    },
    {
      id: 'kurasu-kyoto-v60',
      category: 'masters',
      barista: 'Kurasu Kyoto（京都）',
      baristaEn: 'Kurasu Kyoto',
      title: '京都 Kurasu 經典四段 V60（14g 小杯高甜法）',
      titleEn: 'Kurasu Kyoto Everyday 4-Pour V60 (14g)',
      name: '京都 Kurasu｜經典四段 V60 法',
      badge: '京都名店每日出杯',
      badgeEn: 'Kurasu Kyoto Classic',
      method: '手沖',
      dripper: 'HARIO V60 01',
      shape: '錐形',
      material: '陶瓷',
      filter: 'V60 漂白濾紙',
      roast: '淺焙',
      dose: 14,
      temp: 91,
      waterSource: '軟水',
      grindGuide: '中細偏中研磨（C5 Pro 刻度 11–15.1）',
      grindGuideEn: 'Medium-fine (C5 Pro dial 11–15.1)',
      grindMinUm: 560,
      grindMaxUm: 680,
      grindLevel: '中細偏中研磨',
      grindLevelEn: 'Medium-fine',
      summary: '京都 Kurasu 門市長年公開的招牌標準出杯法：14g 粉配 200g 水（1:14.3），以 40/60/50/50g 節奏穩定推進，兼顧日式溫潤甜感與現代淺焙乾淨花果香。',
      summaryEn: 'Kurasu Kyoto’s signature daily recipe: 14 g : 200 g at 91°C across four rhythmic pours (40 / 60 / 50 / 50 g).',
      notes: '【推薦研磨】中細偏中研磨（C5 Pro 刻度約 11–15.1，約 560–680 μm）。每段在水位將見粉床時接續下一注，最後於 2:10–2:20 完成收杯。',
      steps: [
        { type: '悶蒸注水', sec: 40, water: 40, note: '第 1 段（0:00）：注入 40g 悶蒸 40 秒' },
        { type: '繞圈注水', sec: 30, water: 60, note: '第 2 段（0:40）：繞圈注入 60g（累計 100g）' },
        { type: '繞圈注水', sec: 25, water: 50, note: '第 3 段（1:10）：小圈注水 50g（累計 150g）' },
        { type: '中心注水', sec: 20, water: 50, note: '第 4 段（1:35）：中心柔和注完 50g（累計 200g）' },
        { type: '滴濾／等待完成', sec: 25, water: 0, note: '約 2:15–2:20 完成滴濾，滑順甜美零雜味' }
      ]
    },
    {
      id: 'brewing-ceremony-seoul',
      category: 'masters',
      barista: 'Brewing Ceremony（韓國首爾）',
      baristaEn: 'Brewing Ceremony (Seoul)',
      title: '首爾 Brewing Ceremony 柔和四段 V60 NEO（1:18 靜謐儀式）',
      titleEn: 'Brewing Ceremony Seoul 4-Pour V60 NEO (1:18)',
      name: 'Brewing Ceremony｜首爾柔和四段 V60 NEO 法',
      badge: '韓國首爾名店配方',
      badgeEn: 'Seoul Specialty Roaster',
      method: '手沖',
      dripper: 'HARIO V60 NEO 01',
      shape: '錐形',
      material: '樹脂／塑膠',
      filter: 'V60 漂白濾紙',
      roast: '淺焙',
      dose: 15,
      temp: 91,
      waterSource: '軟水',
      grindGuide: '中研磨（C5 Pro 刻度 1圈2）',
      grindGuideEn: 'Medium (C5 Pro dial 1r 2)',
      grindMinUm: 750,
      grindMaxUm: 750,
      grindLevel: '中研磨',
      grindLevelEn: 'Medium',
      summary: '韓國首爾名店 Brewing Ceremony 招牌手沖儀式（How to Brew a Ceremony）：使用 HARIO V60 NEO 01，15g 中研磨粉（C5 Pro 1圈2）配 270g、91°C 熱水（1:18），以 30/55/55/130g 四段柔和繞圈慢注，靜待 3:30–4:00 滴濾完成，呈現細緻清澈的高甜花果調。',
      summaryEn: 'Brewing Ceremony Seoul’s signature "How to Brew a Ceremony" on HARIO V60 NEO 01: 15 g medium coffee (C5 Pro 1r 2) : 270 g water at 91°C (1:18) across four slow, soft circular pours (30 / 55 / 55 / 130 g) finishing around 3:30–4:00.',
      notes: '【推薦研磨】中研磨（C5 Pro 實測刻度 1圈2，約 750 μm）。搭配 HARIO V60 NEO 01 濾杯、15g 粉配 270g 水（1:18，91°C）。核心口訣為「Slow and Soft」，以柔和穩定水流避免過萃，最後自然滴濾至 3:30–4:00 完成。',
      steps: [
        { type: '悶蒸注水', sec: 30, water: 30, note: '第 1 段（0:00）：注入 30g 喚醒咖啡，靜待悶蒸 30 秒' },
        { type: '繞圈注水', sec: 35, water: 55, note: '第 2 段（0:30）：緩慢輕柔繞圈注水 55g（累計 85g），水流勿過強（Slow & Soft）' },
        { type: '繞圈注水', sec: 35, water: 55, note: '第 3 段（1:05）：再次緩慢輕柔繞圈注水 55g（累計 140g），保持柔和穩定水流' },
        { type: '繞圈注水', sec: 50, water: 130, note: '第 4 段（1:40）：最後一次繞圈注水 130g 收尾（累計 270g）' },
        { type: '滴濾／等待完成', sec: 75, water: 0, note: '自然滴濾完成（總時間約 3:30–4:00）— Ceremony Complete!' }
      ]
    },
    {
      id: 'tetsu-46-iced',
      category: 'iced',
      barista: '粕谷哲 Tetsu Kasuya',
      baristaEn: 'Tetsu Kasuya',
      title: '粕谷哲 4:6 急冷冰手沖（60% 熱萃 ＋ 40% 冰鎮）',
      titleEn: 'Tetsu Kasuya Iced 4:6 Flash Brew',
      name: '粕谷哲｜4:6 急冷冰手沖',
      badge: '4:6 法夏季冰沖版',
      badgeEn: 'Iced 4:6 Signature',
      method: '手沖',
      dripper: 'HARIO V60 02',
      shape: '錐形',
      material: '樹脂／塑膠',
      filter: 'V60 漂白濾紙',
      roast: '淺焙',
      dose: 20,
      temp: 92,
      waterSource: '軟水 ＋ 透明實心冰塊 120g',
      grindGuide: '中細研磨（C5 Pro 刻度 10.1–14）',
      grindGuideEn: 'Medium-fine (C5 Pro dial 10.1–14)',
      grindMinUm: 540,
      grindMaxUm: 650,
      grindLevel: '中細研磨',
      grindLevelEn: 'Medium-fine',
      summary: '粕谷哲專為冰手沖調整的 4:6 急冷版：將總水量拆為 180g 熱水五段慢萃與 120g 下壺冰塊急冷，並比熱沖版本大幅調細研磨度以拉高前段甜酸萃取。',
      summaryEn: 'Tetsu Kasuya’s iced adaptation: grind finer than hot 4:6 and split into 180 g hot water across 5 pours onto 120 g ice.',
      notes: '【推薦研磨】中細研磨（C5 Pro 刻度約 10.1–14，約 540–650 μm），需比熱沖 4:6 調細約 3–4 大格以補償熱水量減少。下壺先放 120g 冰塊，最後輕搖冰鎮即成。',
      steps: [
        { type: '悶蒸注水', sec: 15, water: 40, note: '【下壺先放 120g 冰塊】第 1 段（0:00）注 40g 悶蒸' },
        { type: '等待／斷水', sec: 25, water: 0, note: '等粉層流乾至 0:40' },
        { type: '繞圈注水', sec: 15, water: 35, note: '第 2 段（0:40）繞圈注 35g（累計 75g）' },
        { type: '等待／斷水', sec: 20, water: 0, note: '等流乾後接下一段' },
        { type: '繞圈注水', sec: 15, water: 35, note: '第 3 段（1:15）注水 35g（累計 110g）' },
        { type: '等待／斷水', sec: 15, water: 0, note: '等流乾後接下一段' },
        { type: '繞圈注水', sec: 15, water: 35, note: '第 4 段（1:45）注水 35g（累計 145g）' },
        { type: '等待／斷水', sec: 15, water: 0, note: '等流乾後接最後一段' },
        { type: '中心注水', sec: 15, water: 35, note: '第 5 段（2:15）中心注水 35g（累計熱萃水 180g）' },
        { type: '滴濾／等待完成', sec: 25, water: 0, note: '約 2:55 滴濾完成，瞬間鎖香冰鎮' },
        { type: '後加冰塊', sec: 0, water: 120, note: '確認下壺 120g 急冷冰塊並輕搖分享壺均勻冰鎮' }
      ]
    },
    {
      id: 'wac-2024-stanica',
      category: 'aeropress',
      barista: 'George Stanica（羅馬尼亞）',
      baristaEn: 'George Stanica (Romania)',
      title: '2024 WAC 世界冠軍｜兩段分注冷熱雙段 Bypass 法',
      titleEn: '2024 WAC Champion Dual-Pour Split-Bypass Recipe',
      name: '2024 WAC 冠軍｜George Stanica 配方',
      badge: '2024 WAC 世界冠軍',
      badgeEn: '2024 WAC Champion',
      method: '愛樂壓',
      dripper: 'AeroPress',
      shape: '其他／不適用',
      material: '樹脂／塑膠',
      filter: 'AeroPress 單層濾紙',
      roast: '淺焙',
      dose: 18,
      temp: 96,
      waterSource: '調整軟水（約 85–90 ppm）',
      grindGuide: '中粗研磨（C5 Pro 刻度 14.1 ～ 1圈2.2）',
      grindGuideEn: 'Medium-coarse (C5 Pro dial 14.1 to 1r 2.2)',
      grindMinUm: 660,
      grindMaxUm: 780,
      grindLevel: '中粗研磨',
      grindLevelEn: 'Medium-coarse',
      summary: '2024 年里斯本世界愛樂壓大賽冠軍奪冠配方：反壓先以 96°C 柔水 50g 悶蒸 30 秒，再補 50g 十字輕攪後壓出約 78g 濃萃，最後用熱水＋常溫水雙段 Bypass 至 155g。',
      summaryEn: '2024 WAC 1st place (Lisbon): inverted 18 g : 100 g at 96°C with 30 s bloom, NSEW stir, ~78 g press, plus warm & room-temp bypass.',
      notes: '【推薦研磨】中粗研磨（C5 Pro 刻度約 14.1 ～ 1圈2.2，約 660–780 μm）。原版搭配 Melodrip 柔水降擾動；後段分兩次 Bypass（先熱水至 ~130g，再補 25g 常溫 0ppm 水）可兼顧香氣與適口溫度。',
      steps: [
        { type: '悶蒸注水', sec: 10, water: 50, note: '【反壓法】以 96°C 柔水緩慢注入 50g 浸潤' },
        { type: '等待／斷水', sec: 25, water: 0, note: '悶蒸排氣至 0:35' },
        { type: '注水', sec: 10, water: 50, note: '再注入 50g 熱水（累計萃取水 100g）' },
        { type: '攪拌', sec: 10, water: 0, note: '東西南北十字輕柔攪拌 10 秒，接著鎖上濕濾蓋' },
        { type: '等待／斷水', sec: 25, water: 0, note: '靜置浸泡至 1:20，輕排多餘空氣後於 1:35 翻轉' },
        { type: '下壓', sec: 35, water: 0, note: '緩慢勻速下壓至目標濃萃約 76–79g（總時約 2:10）' },
        { type: '後加水（bypass）', sec: 0, water: 55, waterKind: 'hot', note: '加入約 55g 溫熱水稀釋濃萃，可視需要再補約 20–25g 常溫水微調適口溫度' }
      ]
    },
    {
      id: 'wac-2023-wipvasutt',
      category: 'aeropress',
      barista: 'Tay Wipvasutt（泰國）',
      baristaEn: 'Tay Wipvasutt (Thailand)',
      title: '2023 WAC 世界冠軍｜中段二次加粉奇襲法',
      titleEn: '2023 WAC Champion Split-Dose Staggered Recipe',
      name: '2023 WAC 冠軍｜Tay Wipvasutt 配方',
      badge: '2023 WAC 世界冠軍',
      badgeEn: '2023 WAC Champion',
      method: '愛樂壓',
      dripper: 'AeroPress',
      shape: '其他／不適用',
      material: '樹脂／塑膠',
      filter: 'AeroPress 單層濾紙',
      roast: '淺焙',
      dose: 18,
      temp: 89,
      waterSource: '軟水',
      grindGuide: '中偏粗研磨（C5 Pro 刻度 13 ～ 1圈1.2）',
      grindGuideEn: 'Medium-coarse (C5 Pro dial 13 to 1r 1.2)',
      grindMinUm: 620,
      grindMaxUm: 740,
      grindLevel: '中偏粗研磨',
      grindLevelEn: 'Medium-coarse',
      summary: '2023 年墨爾本 WAC 世界冠軍最具話題的創意手法：18g 粉拆成先放 16g、浸泡 45 秒後再倒入最後 2g 乾粉（保留最新鮮花果前調香氣），再押出 Bypass。',
      summaryEn: '2023 WAC winning twist (Melbourne): steep 16 g at 89°C, drop in the final 2 g dry coffee at 0:45 for fresh aromatics, press & bypass.',
      notes: '【推薦研磨】中偏粗研磨（C5 Pro 刻度約 13 ～ 1圈1.2，約 620–740 μm）。記得預先留出 2g 磨好乾粉於 0:45 投入（實作中亦可先在 16g/2g 分裝好，全粉合計 18g），末段 Bypass 至總重約 155g。',
      steps: [
        { type: '注水', sec: 15, water: 100, note: '【反壓法・先放 16g 粉】以 89°C 溫水注入 100g' },
        { type: '等待／斷水', sec: 15, water: 0, note: '浸泡至 0:30' },
        { type: '攪拌', sec: 5, water: 0, note: '0:30 輕拌 5 秒' },
        { type: '等待／斷水', sec: 10, water: 0, note: '0:45 倒入預留的最後 2g 乾粉增加花果前韻' },
        { type: '攪拌', sec: 5, water: 0, note: '0:55 再輕拌 5 秒，鎖濾蓋靜置至 1:35' },
        { type: '等待／斷水', sec: 40, water: 0, note: '排氣並翻轉上壺準備下壓' },
        { type: '下壓', sec: 30, water: 0, note: '穩定慢壓約 30 秒，總萃取液約 100g' },
        { type: '後加水（bypass）', sec: 0, water: 55, waterKind: 'room', note: '加入約 50–55g 溫／常溫水稀釋至總杯量約 155g' }
      ]
    },
    {
      id: 'wac-2022-jibbi-little',
      category: 'aeropress',
      barista: 'Jibbi Little（澳洲）',
      baristaEn: 'Jibbi Little (Australia)',
      title: '2022 WAC 世界冠軍｜高攪拌 94ml 濃萃高甜法',
      titleEn: '2022 WAC Champion High-Agitation 94g Bypass',
      name: '2022 WAC 冠軍｜Jibbi Little 配方',
      badge: '2022 WAC 世界冠軍',
      badgeEn: '2022 WAC Champion',
      method: '愛樂壓',
      dripper: 'AeroPress',
      shape: '其他／不適用',
      material: '樹脂／塑膠',
      filter: 'AeroPress 單層濾紙',
      roast: '淺焙',
      dose: 18,
      temp: 91,
      waterSource: '軟水',
      grindGuide: '中細研磨（C5 Pro 刻度 9.1–12.1）',
      grindGuideEn: 'Medium-fine (C5 Pro dial 9.1–12.1)',
      grindMinUm: 500,
      grindMaxUm: 600,
      grindLevel: '中細研磨',
      grindLevelEn: 'Medium-fine',
      summary: '2022 年溫哥華 WAC 世界冠軍配方：極緊實 18g 對 94g 熱水（約 1:5.2）輕拌 35 下建立超高甜度濃萃，浸泡至 1:40 慢壓後 Bypass 至 150g，爆發飽和果汁甜感。',
      summaryEn: '2022 WAC champion (Vancouver): 18 g : 94 g concentrate at 91°C stirred 35× gently, pressed at 1:40, and hot-bypassed to 150 g.',
      notes: '【推薦研磨】中細研磨（C5 Pro 刻度約 9.1–12.1，約 500–600 μm）。原版有去銀皮與輕篩細粉；一般家用直接中細研磨搭配輕柔均勻攪拌 35 下即可呈現極高甜感與乾淨度。',
      steps: [
        { type: '注水', sec: 15, water: 94, note: '【反壓法】以 91°C 熱水注入 94g' },
        { type: '攪拌', sec: 20, water: 0, note: '以攪拌棒輕柔均勻攪拌約 35 下確保全粉充分萃取' },
        { type: '等待／斷水', sec: 65, water: 0, note: '於 1:20 蓋上濕潤濾蓋並排氣，1:30 翻轉靜置至 1:40' },
        { type: '下壓', sec: 30, water: 0, note: '1:40–2:10 穩定柔和下壓 30 秒榨出飽滿濃萃' },
        { type: '後加水（bypass）', sec: 0, water: 56, waterKind: 'hot', note: '加入熱水至總飲品重約 150g（約加 56–70g 視口味濃淡調整）' }
      ]
    },
    {
      id: 'wac-2021-merikanto',
      category: 'aeropress',
      barista: 'Tuomas Merikanto（芬蘭）',
      baristaEn: 'Tuomas Merikanto (Finland)',
      title: '2021 WAC 世界冠軍｜80°C 低溫免 Bypass 直飲法',
      titleEn: '2021 WAC Champion 80°C No-Bypass Recipe',
      name: '2021 WAC 冠軍｜Tuomas Merikanto 配方',
      badge: '2021 WAC 世界冠軍',
      badgeEn: '2021 WAC Champion',
      method: '愛樂壓',
      dripper: 'AeroPress',
      shape: '其他／不適用',
      material: '樹脂／塑膠',
      filter: 'AeroPress 雙層濾紙',
      roast: '淺焙',
      dose: 18,
      temp: 80,
      waterSource: '軟水',
      grindGuide: '中偏粗研磨（C5 Pro 刻度 13 ～ 1圈1.2）',
      grindGuideEn: 'Medium-coarse (C5 Pro dial 13 to 1r 1.2)',
      grindMinUm: 620,
      grindMaxUm: 740,
      grindLevel: '中偏粗研磨',
      grindLevelEn: 'Medium-coarse',
      summary: '不愛計算 Bypass 稀釋的首選冠軍配方！18g 淺焙豆搭 80°C 低水溫一次注入 200g（雙層濾紙），2 分鐘直出即可飲用，花香與甜味極其乾淨討喜。',
      summaryEn: '2021 WAC champion (no bypass): 18 g : 200 g at a gentle 80°C with double filter papers, steep 1:40 and press in 20 s.',
      notes: '【推薦研磨】中偏粗研磨（C5 Pro 刻度約 13 ～ 1圈1.2，約 620–740 μm）。使用 2 張浸濕濾紙增加澄清度，80°C 低水溫讓這支配方毫無尖酸與苦澀，非常適合淺焙水洗豆日常直飲。',
      steps: [
        { type: '注水', sec: 15, water: 200, note: '【反壓法・雙層濾紙】以 80°C 溫水一次注滿 200g' },
        { type: '攪拌', sec: 5, water: 0, note: '極輕柔點撥消除氣泡即可（勿過度攪拌）' },
        { type: '等待／斷水', sec: 80, water: 0, note: '鎖緊雙層濕濾紙並輕排多餘空氣，浸泡至 1:40' },
        { type: '下壓', sec: 20, water: 0, note: '1:40 翻轉至分享壺上，穩定 20 秒壓完直接享用（免 Bypass）' }
      ]
    },
    {
      id: 'wac-2019-van-bunnik',
      category: 'aeropress',
      barista: 'Wendelien van Bunnik（荷蘭）',
      baristaEn: 'Wendelien van Bunnik (Netherlands)',
      title: '2019 WAC 世界冠軍｜30g 大粉量極速高甜濃萃法',
      titleEn: '2019 WAC Champion 30g High-Dose Fast Press',
      name: '2019 WAC 冠軍｜Wendelien 30g 法',
      badge: '2019 WAC 世界冠軍',
      badgeEn: '2019 WAC Champion',
      method: '愛樂壓',
      dripper: 'AeroPress',
      shape: '其他／不適用',
      material: '樹脂／塑膠',
      filter: 'AeroPress 單層濾紙',
      roast: '淺焙',
      dose: 30,
      temp: 92,
      waterSource: '軟水',
      grindGuide: '中偏粗研磨（C5 Pro 刻度 13.2 ～ 1圈2.1）',
      grindGuideEn: 'Medium-coarse (C5 Pro dial 13.2 to 1r 2.1)',
      grindMinUm: 640,
      grindMaxUm: 760,
      grindLevel: '中偏粗研磨',
      grindLevelEn: 'Medium-coarse',
      summary: 'WAC 史上最著名的「大粉量閃電快沖流」：30g 重粉僅配 100g 水強力攪拌 20 下，第 40 秒即開始壓出約 60g 極致濃香精華，再大比例加入 120g Bypass 水！',
      summaryEn: '2019 WAC icon (London): 30 g : 100 g at 92°C, vigorous 20× stir, flip & press at 0:40, then bypass with 120 g water.',
      notes: '【推薦研磨】中偏粗研磨（C5 Pro 刻度約 13.2 ～ 1圈2.1，約 640–760 μm）。重粉量（30g）配極短萃取時間只搶最香甜的前中段可溶物，再靠 120g 後加水稀釋出果汁甜感，爽朗飽滿。',
      steps: [
        { type: '注水', sec: 10, water: 100, note: '【反壓法】30g 粉快速注入 100g（92°C）熱水' },
        { type: '攪拌', sec: 10, water: 0, note: '強力快速前後攪拌 20 下' },
        { type: '等待／斷水', sec: 20, water: 0, note: '鎖上濕濾蓋並排去空氣，至 0:40 翻轉上壺' },
        { type: '下壓', sec: 20, water: 0, note: '0:40 起穩定將所有液體壓出（約 60g 精華濃萃）' },
        { type: '後加水（bypass）', sec: 0, water: 120, waterKind: 'hot', note: '加入 120g 溫熱水稀釋濃萃即可享用' }
      ]
    },
    {
      id: 'wac-2018-ibarra-garay',
      category: 'aeropress',
      barista: 'Carolina Ibarra Garay（美國）',
      baristaEn: 'Carolina Ibarra Garay (USA)',
      title: '2018 WAC 世界冠軍｜35g 粗磨極濃正壓筷子攪拌法',
      titleEn: '2018 WAC Champion 35g Coarse Upright Method',
      name: '2018 WAC 冠軍｜Carolina 35g 法',
      badge: '2018 WAC 世界冠軍',
      badgeEn: '2018 WAC Champion',
      method: '愛樂壓',
      dripper: 'AeroPress',
      shape: '其他／不適用',
      material: '樹脂／塑膠',
      filter: 'AeroPress 單層濾紙',
      roast: '淺焙',
      dose: 35,
      temp: 85,
      waterSource: '軟水',
      grindGuide: '粗研磨（C5 Pro 刻度 1圈0.2 ～ 1圈4.1）',
      grindGuideEn: 'Coarse (C5 Pro dial 1r 0.2 to 1r 4.1)',
      grindMinUm: 720,
      grindMaxUm: 850,
      grindLevel: '粗研磨',
      grindLevelEn: 'Coarse',
      summary: '2018 年雪梨 WAC 冠軍的標誌性正壓大粉量配方：35g 粗粉在 85°C 下搭配筷子連續攪拌 30 秒快速萃取前段甜香，壓完後補 100g 水稀釋，如蜜桃果茶般醇厚甘美。',
      summaryEn: '2018 WAC champion (Sydney): upright 35 g coarse grind + 100 g water at 85°C, brisk 30 s chopstick stir, press & bypass +100 g.',
      notes: '【推薦研磨】粗研磨（C5 Pro 刻度約 1圈0.2 ～ 1圈4.1，約 720–850 μm）。正壓架在壺上注入 100g 邊攪拌 30 秒，快速壓出約 70g 濃液後補 100g 溫／熱水（總飲用液約 170g）。',
      steps: [
        { type: '注水', sec: 20, water: 100, note: '【正壓法】35g 粗磨粉快速注入 100g（85°C）溫水' },
        { type: '攪拌', sec: 30, water: 0, note: '以木筷或攪拌棒穩速連續攪拌 30 秒充分萃出果膠甜感' },
        { type: '下壓', sec: 30, water: 0, note: '插上活塞穩定緩壓約 30 秒至空氣嘶聲（約 70g 濃液）' },
        { type: '後加水（bypass）', sec: 0, water: 100, waterKind: 'hot', note: '加入約 100g 溫熱水調和至總重約 170g（共 200g 總用水）' }
      ]
    },
    {
      id: 'tim-wendelboe-aeropress',
      category: 'aeropress',
      barista: 'Tim Wendelboe',
      baristaEn: 'Tim Wendelboe',
      title: 'Tim Wendelboe 北歐淺焙 1 分鐘正壓經典法',
      titleEn: 'Tim Wendelboe Nordic 1-Minute Upright AeroPress',
      name: 'Tim Wendelboe｜1 分鐘正壓愛樂壓',
      badge: '北歐正壓代表作',
      badgeEn: 'Nordic Upright Classic',
      method: '愛樂壓',
      dripper: 'AeroPress',
      shape: '其他／不適用',
      material: '樹脂／塑膠',
      filter: 'AeroPress 單層濾紙',
      roast: '淺焙',
      dose: 14,
      temp: 96,
      waterSource: '極軟水',
      grindGuide: '中細研磨（C5 Pro 刻度 9–11.2）',
      grindGuideEn: 'Medium-fine (C5 Pro dial 9–11.2)',
      grindMinUm: 480,
      grindMaxUm: 580,
      grindLevel: '中細研磨',
      grindLevelEn: 'Medium-fine',
      summary: '挪威宗師每天都在喝的超快速正壓法：14g 淺焙粉配 96°C 沸水 200g，攪拌 3 下插蓋浸泡到 1 分鐘，拔蓋再輕拌 3 下直接壓下，乾淨、清爽、1 分半內喝到！',
      summaryEn: 'Tim Wendelboe’s fast daily upright brew: 14 g : 200 g at 96°C, stir 3×, steep 1:00, stir 3× again, and press gently.',
      notes: '【推薦研磨】中細研磨（C5 Pro 刻度約 9–11.2，約 480–580 μm）。正壓免反轉不怕灑，14g 粉水比 1:14.3 帶出清爽茶感與清晰果酸，是辦公室與旅行神方。',
      steps: [
        { type: '注水', sec: 15, water: 200, note: '【正壓法】一次將 200g（96°C）熱水倒入 14g 粉中' },
        { type: '攪拌', sec: 5, water: 0, note: '前後快速攪拌 3 下後立即輕插活塞防漏' },
        { type: '等待／斷水', sec: 40, water: 0, note: '靜置浸泡至總時間 1:00' },
        { type: '攪拌', sec: 5, water: 0, note: '1:00 拔起活塞再前後輕拌 3 下幫助沉降' },
        { type: '下壓', sec: 25, water: 0, note: '重新插上活塞並輕柔均速壓到底（約 1:30 完成）' }
      ]
    },
    {
      id: 'jonathan-gagne-aeropress',
      category: 'aeropress',
      barista: 'Jonathan Gagné（天體物理學家）',
      baristaEn: 'Jonathan Gagné (Coffee Ad Astra)',
      title: 'Gagné 物理極限 10 分鐘長浸泡高甜愛樂壓',
      titleEn: 'Jonathan Gagné 10-Minute Long-Steep AeroPress',
      name: 'Jonathan Gagné｜10 分鐘長浸泡極甜法',
      badge: '咖啡物理學經典',
      badgeEn: 'Coffee Science Classic',
      method: '愛樂壓',
      dripper: 'AeroPress',
      shape: '其他／不適用',
      material: '樹脂／塑膠',
      filter: 'AeroPress 單層濾紙（可搭控流蓋）',
      roast: '淺焙',
      dose: 18,
      temp: 98,
      waterSource: '軟水',
      grindGuide: '中研磨（C5 Pro 刻度 11–15.1）',
      grindGuideEn: 'Medium (C5 Pro dial 11–15.1)',
      grindMinUm: 560,
      grindMaxUm: 680,
      grindLevel: '中研磨',
      grindLevelEn: 'Medium',
      summary: '知名咖啡物理學者 Jonathan Gagné 的科學實驗之作：高水溫正壓插上活塞密封浸泡 9–10 分鐘讓溫差趨緩、自然達成完全均勻高萃取，竟能媲美頂級手沖的清澈與爆表甜度！',
      summaryEn: 'Astrophysicist Jonathan Gagné’s long-steep immersion method: 18 g : 250 g at 98°C steeped 9–10 minutes upright for hand-pour-level clarity & sweetness.',
      notes: '【推薦研磨】中研磨（C5 Pro 刻度約 11–15.1，約 560–680 μm）。原版推薦搭配 Fellow Prismo 控流蓋免預滴漏；若用一般濾蓋，注水攪拌後立即輕插活塞形成負壓即可鎖水 10 分鐘。',
      steps: [
        { type: '注水', sec: 20, water: 250, note: '【正壓法】以近沸 98°C 熱水繞圈注滿 250g' },
        { type: '攪拌', sec: 10, water: 0, note: '前後柔和輕拌避免畫圓旋渦，隨即插上活塞約 1cm 形成真空鎖水' },
        { type: '等待／斷水', sec: 540, water: 0, note: '靜置長浸泡 9 分鐘（總時 9:30），讓細粉沉底且極端均勻萃取' },
        { type: '下壓', sec: 45, water: 0, note: '極緩慢溫柔地花 40–50 秒壓到底，不激起底層細粉，甜感驚人' }
      ]
    },
    {
      id: 'alan-adler-fast-aeropress',
      category: 'aeropress',
      barista: 'Alan Adler（AeroPress 發明人）',
      baristaEn: 'Alan Adler (AeroPress Inventor)',
      title: '發明人 Alan Adler 原版 1 分鐘低酸滑順快壓法',
      titleEn: 'Alan Adler Original 80°C 1-Minute Classic',
      name: 'Alan Adler 原創｜1 分鐘滑順正壓法',
      badge: '發明人原版設定',
      badgeEn: 'Inventor Original',
      method: '愛樂壓',
      dripper: 'AeroPress',
      shape: '其他／不適用',
      material: '樹脂／塑膠',
      filter: 'AeroPress 單層濾紙',
      roast: '中焙',
      dose: 16,
      temp: 82,
      waterSource: '軟水',
      grindGuide: '中細偏細研磨（C5 Pro 刻度 7.1–10）',
      grindGuideEn: 'Fine-medium (C5 Pro dial 7.1–10)',
      grindMinUm: 420,
      grindMaxUm: 520,
      grindLevel: '中細偏細研磨',
      grindLevelEn: 'Fine-medium',
      summary: 'AeroPress 發明人 Alan Adler 親自示範的極速日常飲法：80–85°C 低水溫 ＋ 偏細研磨 ＋ 正壓快攪 15 秒隨即慢壓，低苦低酸且焦糖香甜，不到 1 分鐘完成！',
      summaryEn: 'The inventor’s own 1-minute routine: 16 g fine-medium roast at 82°C, stir 15 s upright, and press immediately in 30 s.',
      notes: '【推薦研磨】中細偏細研磨（C5 Pro 刻度約 7.1–10，約 420–520 μm）。中焙至中深焙尤其適合 80–82°C，淺焙可提高至 85–88°C；不愛酸澀苦味的人必試的極速日常配方。',
      steps: [
        { type: '注水', sec: 15, water: 160, note: '【正壓法】以 82°C 溫水注至刻線約 160g' },
        { type: '攪拌', sec: 15, water: 0, note: '用攪拌棒均勻上下攪拌 10–15 秒' },
        { type: '下壓', sec: 30, water: 0, note: '插上活塞直接均速輕壓約 30 秒至氣音即停，純淨低苦零雜味' }
      ]
    },
    {
      id: "odd-steinar-2015",
      category: "wbrc",
      barista: "Odd-Steinar Tøllefsen",
      baristaEn: "Odd-Steinar Tøllefsen",
      title: "2015 WBrC 冠軍｜挪威 V60 三段純淨法",
      titleEn: "2015 WBrC Champion V60 3-Pour",
      name: "2015 WBrC 冠軍｜Odd-Steinar V60 法",
      badge: "2015 WBrC 世界冠軍",
      badgeEn: "2015 WBrC Champion",
      method: "手沖",
      dripper: "HARIO V60 02",
      shape: "錐形",
      material: "樹脂／塑膠",
      filter: "V60 漂白濾紙",
      roast: "淺焙",
      dose: 20,
      temp: 92,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 10.1–14 · 540–650 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 10.1–14 · 540–650 μm)",
      grindMinUm: 540,
      grindMaxUm: 650,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "2015 世界沖煮冠軍 Odd-Steinar 的經典北歐 V60 架構：20g 粉配 300g 水（1:15），以 60g 悶蒸搭配兩段大水量穩定注水，展現透明乾淨的淺焙花果酸甜。",
      summaryEn: "2015 WBrC champion Odd-Steinar’s clean Nordic V60: 20 g : 300 g at 92°C across three steady pours.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 10.1–14 · 540–650 μm，約 540–650 μm）。20g 粉配 300g 水（1:15，92°C），三段穩定注水在 2:30 左右收尾，乾淨透亮。",
      steps: [
        { type: "悶蒸注水", sec: 35, water: 60, note: "0:00 注入 60g 均勻浸潤並輕晃濾杯，悶蒸 35 秒" },
        { type: "繞圈注水", sec: 45, water: 120, note: "0:35 穩定小圈注水 120g（累計 180g）" },
        { type: "中心注水", sec: 40, water: 120, note: "1:20 柔和中心繞圈注完 120g（累計 300g）" },
        { type: "滴濾／等待完成", sec: 35, water: 0, note: "約 2:30–2:35 完成滴濾，清澈多汁" }
      ]
    },
    {
      id: "stefanos-domatiotis-2014",
      category: "wbrc",
      barista: "Stefanos Domatiotis",
      baristaEn: "Stefanos Domatiotis",
      title: "2014 WBrC 冠軍｜希臘 V60 四段平衡法",
      titleEn: "2014 WBrC Champion V60 4-Pour",
      name: "2014 WBrC 冠軍｜Stefanos V60 四段法",
      badge: "2014 WBrC 世界冠軍",
      badgeEn: "2014 WBrC Champion",
      method: "手沖",
      dripper: "HARIO V60 02",
      shape: "錐形",
      material: "陶瓷",
      filter: "V60 漂白濾紙",
      roast: "淺焙",
      dose: 18,
      temp: 92,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 11–15.1 · 560–680 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 11–15.1 · 560–680 μm)",
      grindMinUm: 560,
      grindMaxUm: 680,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "2014 世界沖煮冠軍 Stefanos 的四段節奏法：18g 粉配 300g 水（1:16.7），以 50/80/90/80g 層層堆疊香氣與甜感。",
      summaryEn: "2014 WBrC champion Stefanos Domatiotis’s 4-pour V60 (18 g : 300 g at 92°C) for layered sweetness.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 11–15.1 · 560–680 μm，約 560–680 μm）。18g 粉配 300g 水（1:16.7，92°C），每段保持穩定流速，約 2:45 收杯。",
      steps: [
        { type: "悶蒸注水", sec: 35, water: 50, note: "0:00 注入 50g 悶蒸 35 秒" },
        { type: "繞圈注水", sec: 35, water: 80, note: "0:35 繞圈注水 80g（累計 130g）" },
        { type: "繞圈注水", sec: 35, water: 90, note: "1:10 繞圈注水 90g（累計 220g）" },
        { type: "中心注水", sec: 30, water: 80, note: "1:45 中心柔和注完 80g（累計 300g）" },
        { type: "滴濾／等待完成", sec: 30, water: 0, note: "約 2:45 完成滴濾，層次圓潤平衡" }
      ]
    },
    {
      id: "erin-mccarthy-2013",
      category: "wbrc",
      barista: "Erin McCarthy",
      baristaEn: "Erin McCarthy",
      title: "2013 WBrC 冠軍｜Kalita 185 圓潤四段法",
      titleEn: "2013 WBrC Champion Kalita 185",
      name: "2013 WBrC 冠軍｜Erin Kalita 185 法",
      badge: "2013 WBrC 世界冠軍",
      badgeEn: "2013 WBrC Champion",
      method: "手沖",
      dripper: "Kalita Wave 185",
      shape: "平底",
      material: "金屬",
      filter: "Kalita 185 蛋糕濾紙",
      roast: "中淺焙",
      dose: 20,
      temp: 93,
      waterSource: "軟水",
      grindGuide: "中研磨（C5 Pro 刻度 C5 Pro 13 ～ 1圈1.2 · 620–740 μm）",
      grindGuideEn: "Medium (C5 Pro dial C5 Pro 13 to 1r 1.2 · 620–740 μm)",
      grindMinUm: 620,
      grindMaxUm: 740,
      grindLevel: "中研磨",
      grindLevelEn: "Medium",
      summary: "2013 WBrC 冠軍 Erin McCarthy 展現平底濾杯極致甜感的四段法：20g 粉配 320g 水（1:16），穩定水位拉出厚實焦糖與水果甜。",
      summaryEn: "2013 WBrC champion Erin McCarthy’s Kalita Wave 185 (20 g : 320 g at 93°C) for rich, sweet clarity.",
      notes: "【推薦研磨】中研磨（C5 Pro 刻度約 C5 Pro 13 ～ 1圈1.2 · 620–740 μm，約 620–740 μm）。20g 粉配 320g 水（1:16，93°C），平底蛋糕濾紙貼杯預熱後分四段平穩注水。",
      steps: [
        { type: "悶蒸注水", sec: 40, water: 50, note: "0:00 注入 50g 悶蒸 40 秒" },
        { type: "繞圈注水", sec: 35, water: 90, note: "0:40 繞圈注水 90g（累計 140g）" },
        { type: "繞圈注水", sec: 35, water: 90, note: "1:15 穩定續注 90g（累計 230g）" },
        { type: "中心注水", sec: 35, water: 90, note: "1:50 柔和注完 90g（累計 320g）" },
        { type: "滴濾／等待完成", sec: 35, water: 0, note: "約 3:00 滴濾完成，甜感飽滿圓潤" }
      ]
    },
    {
      id: "matt-perger-2012",
      category: "wbrc",
      barista: "Matt Perger",
      baristaEn: "Matt Perger",
      title: "2012 WBrC 冠軍｜V60 攪拌高萃法",
      titleEn: "2012 WBrC Champion V60 Stir Method",
      name: "2012 WBrC 冠軍｜Matt Perger 攪拌法",
      badge: "2012 WBrC 世界冠軍",
      badgeEn: "2012 WBrC Champion",
      method: "手沖",
      dripper: "HARIO V60 01",
      shape: "錐形",
      material: "樹脂／塑膠",
      filter: "V60 漂白濾紙",
      roast: "淺焙",
      dose: 15,
      temp: 95,
      waterSource: "軟水",
      grindGuide: "細至中細研磨（C5 Pro 刻度 C5 Pro 9.1–12.1 · 500–600 μm）",
      grindGuideEn: "Fine to medium-fine (C5 Pro dial C5 Pro 9.1–12.1 · 500–600 μm)",
      grindMinUm: 500,
      grindMaxUm: 600,
      grindLevel: "細至中細研磨",
      grindLevelEn: "Fine to medium-fine",
      summary: "Matt Perger 奪冠經典：高溫 95°C 搭配偏細研磨與悶蒸輕攪拌，將淺焙豆的果酸與甜感推到極致高萃取率。",
      summaryEn: "Matt Perger’s 2012 WBrC high-extraction V60: 15 g : 250 g at 95°C with a gentle bloom stir.",
      notes: "【推薦研磨】細至中細研磨（C5 Pro 刻度約 C5 Pro 9.1–12.1 · 500–600 μm，約 500–600 μm）。15g 粉配 250g 水（1:16.7，95°C），悶蒸後輕攪拌確保無乾粉結塊，約 2:25 收尾。",
      steps: [
        { type: "悶蒸注水", sec: 15, water: 50, note: "0:00 95°C 注入 50g" },
        { type: "攪拌", sec: 20, water: 0, note: "以湯匙輕柔十字攪拌 2 下，靜待悶蒸至 0:35" },
        { type: "繞圈注水", sec: 35, water: 100, note: "0:35 穩定繞圈注水 100g（累計 150g）" },
        { type: "中心注水", sec: 35, water: 100, note: "1:10 中心偏小圈注完 100g（累計 250g）" },
        { type: "滴濾／等待完成", sec: 40, water: 0, note: "輕晃濾杯整平粉床，約 2:25 完成滴濾" }
      ]
    },
    {
      id: "elika-liftee-2022",
      category: "wbrc",
      barista: "Elika Liftee（Onyx）",
      baristaEn: "Elika Liftee (Onyx)",
      title: "2022 WBrC 亞軍｜平底三段高甜法",
      titleEn: "2022 WBrC Runner-Up Flat-Bottom 3-Pour",
      name: "2022 WBrC 亞軍｜Elika 平底三段法",
      badge: "2022 WBrC 世界亞軍",
      badgeEn: "2022 WBrC 2nd Place",
      method: "手沖",
      dripper: "Kalita Wave 185",
      shape: "平底",
      material: "陶瓷",
      filter: "Kalita 185 蛋糕濾紙",
      roast: "淺焙",
      dose: 16,
      temp: 93,
      waterSource: "軟水",
      grindGuide: "中細偏中研磨（C5 Pro 刻度 C5 Pro 11.2 ～ 1圈 · 580–700 μm）",
      grindGuideEn: "Medium-fine to medium (C5 Pro dial C5 Pro 11.2 to 1r · 580–700 μm)",
      grindMinUm: 580,
      grindMaxUm: 700,
      grindLevel: "中細偏中研磨",
      grindLevelEn: "Medium-fine to medium",
      summary: "Onyx 明星咖啡師 Elika Liftee 的世界賽平底配方：16g 粉配 250g 水（1:15.6），以三段螺旋與中心交替注水拉出糖漿感與花香。",
      summaryEn: "Elika Liftee’s 2022 WBrC flat-bottom recipe: 16 g : 250 g at 93°C across three focused pours.",
      notes: "【推薦研磨】中細偏中研磨（C5 Pro 刻度約 C5 Pro 11.2 ～ 1圈 · 580–700 μm，約 580–700 μm）。16g 粉配 250g 水（1:15.6，93°C），前段建立香氣、後段中心注水集中甜度。",
      steps: [
        { type: "悶蒸注水", sec: 40, water: 50, note: "0:00 注入 50g 悶蒸 40 秒" },
        { type: "繞圈注水", sec: 35, water: 100, note: "0:40 螺旋繞圈注水 100g（累計 150g）" },
        { type: "中心注水", sec: 35, water: 100, note: "1:15 中心集中注完 100g（累計 250g）" },
        { type: "滴濾／等待完成", sec: 35, water: 0, note: "約 2:25 完成滴濾，甜感集中飽滿" }
      ]
    },
    {
      id: "ryan-wibawa-2024",
      category: "wbrc",
      barista: "Ryan Wibawa",
      baristaEn: "Ryan Wibawa",
      title: "2024 WBrC 季軍｜印尼 V60 三段果汁法",
      titleEn: "2024 WBrC 3rd Place V60 Juicy 3-Pour",
      name: "2024 WBrC 季軍｜Ryan V60 三段法",
      badge: "2024 WBrC 世界季軍",
      badgeEn: "2024 WBrC 3rd Place",
      method: "手沖",
      dripper: "HARIO V60 01",
      shape: "錐形",
      material: "樹脂／塑膠",
      filter: "V60 漂白濾紙",
      roast: "淺焙",
      dose: 15,
      temp: 92,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 11–15.1 · 560–680 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 11–15.1 · 560–680 μm)",
      grindMinUm: 560,
      grindMaxUm: 680,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "2024 WBrC 季軍 Ryan Wibawa 公開的 15g 經典架構：以 50/100/90g 三段穩定注水，凸顯日曬與厭氧豆的明亮果香與滑順尾韻。",
      summaryEn: "2024 WBrC 3rd-place Ryan Wibawa’s 15 g : 240 g V60 (50 / 100 / 90 g at 92°C) for juicy aromatics.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 11–15.1 · 560–680 μm，約 560–680 μm）。15g 粉配 240g 水（1:16，92°C），適合果香型日曬／厭氧處理豆。",
      steps: [
        { type: "悶蒸注水", sec: 40, water: 50, note: "0:00 注入 50g 悶蒸 40 秒" },
        { type: "繞圈注水", sec: 40, water: 100, note: "0:40 穩定繞圈注水 100g（累計 150g）" },
        { type: "中心注水", sec: 35, water: 90, note: "1:20 柔和中心注完 90g（累計 240g）" },
        { type: "滴濾／等待完成", sec: 35, water: 0, note: "約 2:30 滴濾完成，果汁感飽滿" }
      ]
    },
    {
      id: "glitch-tokyo-v60",
      category: "masters",
      barista: "Glitch Coffee Tokyo（東京）",
      baristaEn: "Glitch Coffee Tokyo",
      title: "東京 Glitch｜88°C 極致花果香三段 V60",
      titleEn: "Glitch Coffee Tokyo 88°C Aromatic V60",
      name: "東京 Glitch｜88°C 花果香三段 V60",
      badge: "東京名店招牌法",
      badgeEn: "Tokyo Iconic Roaster",
      method: "手沖",
      dripper: "HARIO V60 01",
      shape: "錐形",
      material: "樹脂／塑膠",
      filter: "V60 漂白濾紙",
      roast: "淺焙",
      dose: 15,
      temp: 88,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 10.1–14 · 540–650 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 10.1–14 · 540–650 μm)",
      grindMinUm: 540,
      grindMaxUm: 650,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "東京神保町名店 Glitch Coffee 的代表性低溫淺焙法：以 88°C 搭配偏細研磨與三段精準注水，放大特殊處理法與藝伎豆的花香甜度而不帶雜澀。",
      summaryEn: "Glitch Coffee Tokyo’s signature 88°C recipe (15 g : 250 g) to highlight delicate florals and sweetness without astringency.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 10.1–14 · 540–650 μm，約 540–650 μm）。15g 粉配 250g 水（1:16.7，88°C），特別適合厭氧、熱衝擊或淺焙藝伎豆。",
      steps: [
        { type: "悶蒸注水", sec: 35, water: 60, note: "0:00 88°C 注入 60g 充分浸潤，悶蒸 35 秒" },
        { type: "繞圈注水", sec: 40, water: 110, note: "0:35 中細水柱繞圈注水 110g（累計 170g）" },
        { type: "中心注水", sec: 35, water: 80, note: "1:15 中心柔和注完 80g（累計 250g）" },
        { type: "滴濾／等待完成", sec: 30, water: 0, note: "約 2:20 完成滴濾，花香奔放、尾韻乾淨" }
      ]
    },
    {
      id: "onyx-v60-everyday",
      category: "masters",
      barista: "Onyx Coffee Lab",
      baristaEn: "Onyx Coffee Lab",
      title: "Onyx 經典四段 V60（25g 分享壺版）",
      titleEn: "Onyx Coffee Lab 25g Carafe V60",
      name: "Onyx｜25g 分享壺四段 V60 法",
      badge: "美國名店標準版",
      badgeEn: "Onyx Signature V60",
      method: "手沖",
      dripper: "HARIO V60 02",
      shape: "錐形",
      material: "陶瓷",
      filter: "V60 漂白濾紙",
      roast: "淺焙",
      dose: 25,
      temp: 93,
      waterSource: "軟水",
      grindGuide: "中細偏中研磨（C5 Pro 刻度 C5 Pro 12.1 ～ 1圈0.2 · 600–720 μm）",
      grindGuideEn: "Medium-fine to medium (C5 Pro dial C5 Pro 12.1 to 1r 0.2 · 600–720 μm)",
      grindMinUm: 600,
      grindMaxUm: 720,
      grindLevel: "中細偏中研磨",
      grindLevelEn: "Medium-fine to medium",
      summary: "Onyx Coffee Lab 官網招牌雙人分享配方：25g 粉配 400g 水（1:16），從中心重注到溫和繞圈，平衡醇厚度與明亮果酸。",
      summaryEn: "Onyx Coffee Lab’s flagship 25 g : 400 g V60 across four structured pours for two balanced cups.",
      notes: "【推薦研磨】中細偏中研磨（C5 Pro 刻度約 C5 Pro 12.1 ～ 1圈0.2 · 600–720 μm，約 600–720 μm）。25g 粉配 400g 水（1:16，93°C），適合雙人分享壺，目標總時間 2:45–3:00。",
      steps: [
        { type: "悶蒸注水", sec: 45, water: 50, note: "0:00 注入 50g 悶蒸 45 秒" },
        { type: "中心注水", sec: 30, water: 100, note: "0:45 中心重注 100g 攪動粉床（累計 150g）" },
        { type: "繞圈注水", sec: 35, water: 125, note: "1:15 穩定繞圈注水 125g（累計 275g）" },
        { type: "繞圈注水", sec: 35, water: 125, note: "1:50 柔和繞圈注完 125g（累計 400g）" },
        { type: "滴濾／等待完成", sec: 35, water: 0, note: "約 3:00 完成滴濾，醇厚均衡" }
      ]
    },
    {
      id: "blue-bottle-dripper",
      category: "masters",
      barista: "Blue Bottle Coffee（藍瓶）",
      baristaEn: "Blue Bottle Coffee",
      title: "藍瓶咖啡｜經典四段扇形／梯形手沖",
      titleEn: "Blue Bottle Classic 4-Pour Dripper",
      name: "藍瓶 Blue Bottle｜經典四段手沖法",
      badge: "藍瓶門市標準",
      badgeEn: "Blue Bottle Standard",
      method: "手沖",
      dripper: "Melitta 梯形濾杯",
      shape: "梯形",
      material: "陶瓷",
      filter: "梯形／平底濾紙",
      roast: "中焙",
      dose: 22,
      temp: 93,
      waterSource: "軟水",
      grindGuide: "中研磨（C5 Pro 刻度 C5 Pro 12.1 ～ 1圈0.2 · 600–720 μm）",
      grindGuideEn: "Medium (C5 Pro dial C5 Pro 12.1 to 1r 0.2 · 600–720 μm)",
      grindMinUm: 600,
      grindMaxUm: 720,
      grindLevel: "中研磨",
      grindLevelEn: "Medium",
      summary: "藍瓶咖啡門市公開的標準四段手沖：22g 粉配 350g 水（1:15.9），前段建立豐富油脂香氣，後段以螺旋細流呈現經典溫潤堅果巧克力甜。",
      summaryEn: "Blue Bottle Coffee’s classic 4-pour method: 22 g : 350 g at 93°C for velvety sweetness and balance.",
      notes: "【推薦研磨】中研磨（C5 Pro 刻度約 C5 Pro 12.1 ～ 1圈0.2 · 600–720 μm，約 600–720 μm）。22g 粉配 350g 水（1:15.9，93°C），使用藍瓶平底濾杯或梯形濾杯皆適用。",
      steps: [
        { type: "悶蒸注水", sec: 45, water: 45, note: "0:00 注入 45g 均勻浸潤，悶蒸 45 秒" },
        { type: "繞圈注水", sec: 35, water: 105, note: "0:45 由內而外螺旋注水 105g（累計 150g）" },
        { type: "繞圈注水", sec: 35, water: 100, note: "1:20 液面略降後續注 100g（累計 250g）" },
        { type: "中心注水", sec: 35, water: 100, note: "1:55 柔和注完最後 100g（累計 350g）" },
        { type: "滴濾／等待完成", sec: 35, water: 0, note: "約 3:05 完成滴濾，滑順香甜" }
      ]
    },
    {
      id: "la-cabra-v60",
      category: "masters",
      barista: "La Cabra（丹麥）",
      baristaEn: "La Cabra (Denmark)",
      title: "丹麥 La Cabra｜96°C 北歐淺焙三段 V60",
      titleEn: "La Cabra 96°C Nordic Light V60",
      name: "丹麥 La Cabra｜96°C 淺焙三段 V60",
      badge: "北歐名店代表",
      badgeEn: "Nordic Light Roaster",
      method: "手沖",
      dripper: "HARIO V60 01",
      shape: "錐形",
      material: "樹脂／塑膠",
      filter: "V60 漂白濾紙",
      roast: "淺焙",
      dose: 15,
      temp: 96,
      waterSource: "極軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 10.1–14 · 540–650 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 10.1–14 · 540–650 μm)",
      grindMinUm: 540,
      grindMaxUm: 650,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "丹麥奧胡斯名店 La Cabra 專為北歐極淺焙設計：96°C 高溫搭配 45g 悶蒸與兩段平緩注水，充分展開細膩白花與核果酸質。",
      summaryEn: "La Cabra’s Nordic light-roast V60: 15 g : 250 g at 96°C across three gentle pours.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 10.1–14 · 540–650 μm，約 540–650 μm）。15g 粉配 250g 水（1:16.7，96°C），適合極淺焙水洗衣索比亞、肯亞或哥倫比亞。",
      steps: [
        { type: "悶蒸注水", sec: 45, water: 45, note: "0:00 96°C 注入 45g 悶蒸 45 秒" },
        { type: "繞圈注水", sec: 40, water: 105, note: "0:45 輕柔繞圈注水 105g（累計 150g）" },
        { type: "繞圈注水", sec: 40, water: 100, note: "1:25 再次輕柔注完 100g（累計 250g）" },
        { type: "滴濾／等待完成", sec: 40, water: 0, note: "約 2:45 滴濾完成，北歐茶感清澈明亮" }
      ]
    },
    {
      id: "sey-coffee-v60",
      category: "masters",
      barista: "SEY Coffee（紐約）",
      baristaEn: "SEY Coffee (NYC)",
      title: "紐約 SEY｜98°C 滾水高萃四段淺焙法",
      titleEn: "SEY Coffee 98°C High-Extraction V60",
      name: "紐約 SEY｜98°C 滾水淺焙四段法",
      badge: "超淺焙高萃標竿",
      badgeEn: "Ultra-Light Benchmark",
      method: "手沖",
      dripper: "HARIO V60 01",
      shape: "錐形",
      material: "樹脂／塑膠",
      filter: "V60 漂白濾紙",
      roast: "淺焙",
      dose: 15,
      temp: 98,
      waterSource: "極軟水",
      grindGuide: "細至中細研磨（C5 Pro 刻度 C5 Pro 9.1–12.1 · 500–600 μm）",
      grindGuideEn: "Fine to medium-fine (C5 Pro dial C5 Pro 9.1–12.1 · 500–600 μm)",
      grindMinUm: 500,
      grindMaxUm: 600,
      grindLevel: "細至中細研磨",
      grindLevelEn: "Fine to medium-fine",
      summary: "紐約布魯克林極淺焙名店 SEY 的高溫拉萃哲學：接近沸騰 98°C 搭配 1:17 高水粉比，完整釋放高密度水洗淺焙豆的細緻甜度。",
      summaryEn: "SEY Coffee’s ultra-light high-temp V60: 15 g : 255 g at 98°C (1:17) for transparent sweetness.",
      notes: "【推薦研磨】細至中細研磨（C5 Pro 刻度約 C5 Pro 9.1–12.1 · 500–600 μm，約 500–600 μm）。15g 粉配 255g 水（1:17，98°C），僅建議用於乾淨度高的淺焙／極淺焙豆。",
      steps: [
        { type: "悶蒸注水", sec: 45, water: 55, note: "0:00 98°C 注入 55g 悶蒸 45 秒並輕晃" },
        { type: "繞圈注水", sec: 35, water: 70, note: "0:45 繞圈注水 70g（累計 125g）" },
        { type: "繞圈注水", sec: 35, water: 65, note: "1:20 繞圈注水 65g（累計 190g）" },
        { type: "中心注水", sec: 35, water: 65, note: "1:55 中心柔和注完 65g（累計 255g）" },
        { type: "滴濾／等待完成", sec: 40, water: 0, note: "約 3:10 完成滴濾，清透甜美無澀感" }
      ]
    },
    {
      id: "cafec-deep27-10g",
      category: "masters",
      barista: "CAFEC 三洋產業",
      baristaEn: "CAFEC Japan",
      title: "CAFEC Deep 27｜10g 極窄角小杯高甜法",
      titleEn: "CAFEC Deep 27 10g Single-Cup",
      name: "CAFEC Deep 27｜10g 單杯高甜法",
      badge: "極窄角專屬配方",
      badgeEn: "Deep 27 Signature",
      method: "手沖",
      dripper: "CAFEC Deep 27",
      shape: "錐形",
      material: "樹脂／塑膠",
      filter: "Abaca 27° 專屬濾紙",
      roast: "淺焙",
      dose: 10,
      temp: 92,
      waterSource: "軟水",
      grindGuide: "細至中細研磨（C5 Pro 刻度 C5 Pro 9–11.2 · 480–580 μm）",
      grindGuideEn: "Fine to medium-fine (C5 Pro dial C5 Pro 9–11.2 · 480–580 μm)",
      grindMinUm: 480,
      grindMaxUm: 580,
      grindLevel: "細至中細研磨",
      grindLevelEn: "Fine to medium-fine",
      summary: "專為 27° 超窄角 Deep 27 濾杯打造：僅需 10g 粉就能堆出深厚粉層，全程小口徑中心脈衝注水，輕鬆沖出濃郁高甜單杯。",
      summaryEn: "Built specifically for the 27° CAFEC Deep 27: deep coffee bed with just 10 g coffee : 160 g water using center pulses.",
      notes: "【推薦研磨】細至中細研磨（C5 Pro 刻度約 C5 Pro 9–11.2 · 480–580 μm，約 480–580 μm）。10g 粉配 160g 水（1:16，92°C），Deep 27 口徑極窄，全程只需小水柱中心定點注水。",
      steps: [
        { type: "悶蒸注水", sec: 30, water: 30, note: "0:00 中心細水柱注入 30g 悶蒸 30 秒" },
        { type: "中心注水", sec: 25, water: 45, note: "0:30 中心定點慢注 45g（累計 75g）" },
        { type: "中心注水", sec: 25, water: 45, note: "0:55 中心定點續注 45g（累計 120g）" },
        { type: "中心注水", sec: 25, water: 40, note: "1:20 中心定點收尾 40g（累計 160g）" },
        { type: "滴濾／等待完成", sec: 35, water: 0, note: "約 2:20 完成滴濾，小粉量也能有厚實甜感" }
      ]
    },
    {
      id: "cafec-flower-osmotic",
      category: "masters",
      barista: "CAFEC 三洋產業",
      baristaEn: "CAFEC Japan",
      title: "CAFEC Flower｜花瓣濾杯 88°C 中深焙甜潤法",
      titleEn: "CAFEC Flower 88°C Sweet Medium-Dark",
      name: "CAFEC 花瓣濾杯｜88°C 中深焙甜潤法",
      badge: "三洋花瓣專屬法",
      badgeEn: "Flower Dripper Method",
      method: "手沖",
      dripper: "CAFEC Flower 花瓣濾杯",
      shape: "錐形",
      material: "樹脂／塑膠",
      filter: "CAFEC Abaca 濾紙",
      roast: "中深焙",
      dose: 15,
      temp: 88,
      waterSource: "軟水",
      grindGuide: "中研磨（C5 Pro 刻度 C5 Pro 13 ～ 1圈1.2 · 620–740 μm）",
      grindGuideEn: "Medium (C5 Pro dial C5 Pro 13 to 1r 1.2 · 620–740 μm)",
      grindMinUm: 620,
      grindMaxUm: 740,
      grindLevel: "中研磨",
      grindLevelEn: "Medium",
      summary: "運用花瓣濾杯立體空氣導流與 Abaca 濾紙的順暢流速，以 88°C 三段柔和注水呈現中深焙的焦糖厚實感與零雜苦尾韻。",
      summaryEn: "Tailored for CAFEC Flower Dripper: 15 g : 225 g at 88°C for syrupy medium-dark sweetness.",
      notes: "【推薦研磨】中研磨（C5 Pro 刻度約 C5 Pro 13 ～ 1圈1.2 · 620–740 μm，約 620–740 μm）。15g 粉配 225g 水（1:15，88°C），中段保持穩定粉層氣室不塌陷。",
      steps: [
        { type: "悶蒸注水", sec: 35, water: 35, note: "0:00 88°C 溫柔注入 35g 悶蒸 35 秒" },
        { type: "中心注水", sec: 40, water: 95, note: "0:35 中心小圓慢注 95g（累計 130g）" },
        { type: "中心注水", sec: 40, water: 95, note: "1:15 維持小圓續注 95g（累計 225g）" },
        { type: "滴濾／等待完成", sec: 30, water: 0, note: "約 2:25 完成滴濾，醇厚回甘" }
      ]
    },
    {
      id: "origami-air-sweet",
      category: "masters",
      barista: "ORIGAMI Japan",
      baristaEn: "ORIGAMI Japan",
      title: "ORIGAMI Air｜波浪濾紙高甜三段法",
      titleEn: "ORIGAMI Air Wave Filter Sweet 3-Pour",
      name: "ORIGAMI Air｜波浪濾紙三段高甜法",
      badge: "摺紙濾杯高甜版",
      badgeEn: "ORIGAMI Wave Method",
      method: "手沖",
      dripper: "ORIGAMI Air S",
      shape: "錐形",
      material: "樹脂／塑膠",
      filter: "Kalita 155 蛋糕濾紙",
      roast: "淺焙",
      dose: 15,
      temp: 92,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 11–15.1 · 560–680 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 11–15.1 · 560–680 μm)",
      grindMinUm: 560,
      grindMaxUm: 680,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "ORIGAMI 20 道深溝槽搭配 Kalita 155 蛋糕濾紙的夢幻組合：兼顧錐形流速與平底均勻甜度，三段輕鬆沖出飽滿果甜。",
      summaryEn: "ORIGAMI Air S paired with a Kalita 155 wave filter (15 g : 240 g at 92°C) for juicy, even sweetness.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 11–15.1 · 560–680 μm，約 560–680 μm）。15g 粉配 240g 水（1:16，92°C），蛋糕濾紙放入摺紙濾杯後先用熱水壓貼溝槽。",
      steps: [
        { type: "悶蒸注水", sec: 35, water: 45, note: "0:00 注入 45g 悶蒸 35 秒" },
        { type: "繞圈注水", sec: 40, water: 105, note: "0:35 繞圈注水 105g（累計 150g）" },
        { type: "中心注水", sec: 35, water: 90, note: "1:15 柔和中心注完 90g（累計 240g）" },
        { type: "滴濾／等待完成", sec: 35, water: 0, note: "約 2:25 完成滴濾，甜感突出" }
      ]
    },
    {
      id: "timemore-b75-fast",
      category: "masters",
      barista: "Timemore 泰摩實驗室",
      baristaEn: "Timemore Coffee Lab",
      title: "Timemore B75｜冰瞳平底極速三段法",
      titleEn: "Timemore B75 Fast Flat-Bottom 3-Pour",
      name: "Timemore B75｜冰瞳平底極速三段法",
      badge: "高流速平底專屬",
      badgeEn: "Fast Flat-Bottom",
      method: "手沖",
      dripper: "Timemore B75 冰瞳平底",
      shape: "平底",
      material: "樹脂／塑膠",
      filter: "Kalita 155 蛋糕濾紙",
      roast: "淺焙",
      dose: 15,
      temp: 92,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 10.1–14 · 540–650 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 10.1–14 · 540–650 μm)",
      grindMinUm: 540,
      grindMaxUm: 650,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "針對泰摩 B75 極快流速優化：比一般平底略調細研磨，以 45/100/95g 三段節奏在 2 分鐘初頭完成高甜乾淨出杯。",
      summaryEn: "Dialed for Timemore B75’s fast drawdown: slightly finer grind with 15 g : 240 g across three brisk pours.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 10.1–14 · 540–650 μm，約 540–650 μm）。15g 粉配 240g 水（1:16，92°C），因 B75 流速極快可略調細，約 2:10–2:20 收杯。",
      steps: [
        { type: "悶蒸注水", sec: 35, water: 45, note: "0:00 注入 45g 悶蒸 35 秒" },
        { type: "繞圈注水", sec: 35, water: 100, note: "0:35 中速繞圈注水 100g（累計 145g）" },
        { type: "繞圈注水", sec: 35, water: 95, note: "1:10 小圈穩定注完 95g（累計 240g）" },
        { type: "滴濾／等待完成", sec: 30, water: 0, note: "約 2:15 完成滴濾，乾淨明亮" }
      ]
    },
    {
      id: "orea-v4-matte",
      category: "masters",
      barista: "Matteo D’Ottavio（OREA）",
      baristaEn: "Matteo D’Ottavio (OREA)",
      title: "OREA V4｜五段均勻高萃平底法",
      titleEn: "OREA V4 5-Pour High-Sweetness Method",
      name: "OREA V4｜五段均勻高萃法",
      badge: "OREA 官方推薦",
      badgeEn: "OREA Community Classic",
      method: "手沖",
      dripper: "OREA V4",
      shape: "平底",
      material: "樹脂／塑膠",
      filter: "OREA / Kalita 155 平底濾紙",
      roast: "淺焙",
      dose: 15,
      temp: 93,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 11–15.1 · 560–680 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 11–15.1 · 560–680 μm)",
      grindMinUm: 560,
      grindMaxUm: 680,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "OREA V4 社群人氣五段均勻脈衝法（5×50g）：穩定低水位多次注水讓淺焙豆呈現極高甜度與果汁飽滿度。",
      summaryEn: "Popular OREA V4 5×50 g pulse method (15 g : 250 g at 93°C) for repeatable high sweetness.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 11–15.1 · 560–680 μm，約 560–680 μm）。15g 粉配 250g 水（1:16.7，93°C），每段固定 50g、間隔 25–30 秒。",
      steps: [
        { type: "悶蒸注水", sec: 35, water: 50, note: "0:00 注入 50g 悶蒸 35 秒" },
        { type: "繞圈注水", sec: 25, water: 50, note: "0:35 繞圈注水 50g（累計 100g）" },
        { type: "繞圈注水", sec: 25, water: 50, note: "1:00 繞圈注水 50g（累計 150g）" },
        { type: "繞圈注水", sec: 25, water: 50, note: "1:25 繞圈注水 50g（累計 200g）" },
        { type: "中心注水", sec: 25, water: 50, note: "1:50 中心注完 50g（累計 250g）" },
        { type: "滴濾／等待完成", sec: 35, water: 0, note: "約 2:50 完成滴濾，果汁甜感飽滿" }
      ]
    },
    {
      id: "hario-mugen-1pour",
      category: "masters",
      barista: "HARIO Japan",
      baristaEn: "HARIO Japan",
      title: "HARIO Mugen｜無限濾杯懶人一刀流",
      titleEn: "HARIO Mugen Single-Pour Method",
      name: "HARIO Mugen｜無限濾杯一刀流",
      badge: "原廠懶人一刀流",
      badgeEn: "Official 1-Pour",
      method: "手沖",
      dripper: "HARIO Mugen 無限濾杯",
      shape: "錐形",
      material: "樹脂／塑膠",
      filter: "V60 02 濾紙",
      roast: "中淺焙",
      dose: 20,
      temp: 92,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 10.1–14 · 540–650 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 10.1–14 · 540–650 μm)",
      grindMinUm: 540,
      grindMaxUm: 650,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "HARIO 無限濾杯原廠招牌一刀流：利用無肋骨慢流速結構，一次不間斷注入 240g 水即可完成，新手零失誤。",
      summaryEn: "HARIO Mugen’s official no-bloom single-pour recipe: 20 g : 240 g poured continuously in 15–20 seconds.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 10.1–14 · 540–650 μm，約 540–650 μm）。20g 粉配 240g 水（1:12 濃郁平衡，92°C），不需悶蒸一次倒完等待落水即可。",
      steps: [
        { type: "繞圈注水", sec: 20, water: 240, note: "0:00 由中心向外一氣呵成繞圈注入 240g" },
        { type: "滴濾／等待完成", sec: 110, water: 0, note: "靜待自然滴濾至約 2:10 完成，醇厚順口" }
      ]
    },
    {
      id: "hario-v60-neo-15g",
      category: "masters",
      barista: "HARIO V60 NEO 實戰法",
      baristaEn: "HARIO V60 NEO Lab",
      title: "HARIO V60 NEO｜15g 高速細肋三段法",
      titleEn: "HARIO V60 NEO 15g Fast-Rib 3-Pour",
      name: "HARIO V60 NEO｜15g 高速細肋三段法",
      badge: "V60 NEO 專屬日常",
      badgeEn: "V60 NEO Everyday",
      method: "手沖",
      dripper: "HARIO V60 NEO 01",
      shape: "錐形",
      material: "樹脂／塑膠",
      filter: "V60 漂白濾紙",
      roast: "淺焙",
      dose: 15,
      temp: 93,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 10–13 · 520–620 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 10–13 · 520–620 μm)",
      grindMinUm: 520,
      grindMaxUm: 620,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "專為新款 72 道細肋 HARIO V60 NEO 設計的日常高效法：略微調細研磨發揮極致順暢排水，2:15 快速沖出鮮明花果香。",
      summaryEn: "Dialed for the 72-rib HARIO V60 NEO 01: slightly finer grind across three clean pours finishing around 2:15.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 10–13 · 520–620 μm，約 520–620 μm）。15g 粉配 240g 水（1:16，93°C），善用 NEO 高流速特性避免細粉淤積。",
      steps: [
        { type: "悶蒸注水", sec: 35, water: 45, note: "0:00 注入 45g 悶蒸 35 秒" },
        { type: "繞圈注水", sec: 35, water: 105, note: "0:35 穩定繞圈注水 105g（累計 150g）" },
        { type: "中心注水", sec: 35, water: 90, note: "1:10 中心偏小圈注完 90g（累計 240g）" },
        { type: "滴濾／等待完成", sec: 30, water: 0, note: "約 2:15 完成滴濾，酸甜乾淨俐落" }
      ]
    },
    {
      id: "chemex-classic-30g",
      category: "masters",
      barista: "Chemex Classic",
      baristaEn: "Chemex Classic",
      title: "Chemex｜30g 雙人份純淨茶感四段法",
      titleEn: "Chemex 30g Clean Carafe 4-Pour",
      name: "Chemex｜30g 雙人純淨四段法",
      badge: "厚濾紙極致純淨",
      badgeEn: "Chemex Carafe",
      method: "手沖",
      dripper: "Chemex 經典手沖壺",
      shape: "錐形",
      material: "玻璃",
      filter: "Chemex 專用厚濾紙",
      roast: "淺焙",
      dose: 30,
      temp: 94,
      waterSource: "軟水",
      grindGuide: "中偏粗研磨（C5 Pro 刻度 C5 Pro 15.1 ～ 1圈3.1 · 680–800 μm）",
      grindGuideEn: "Medium to medium-coarse (C5 Pro dial C5 Pro 15.1 to 1r 3.1 · 680–800 μm)",
      grindMinUm: 680,
      grindMaxUm: 800,
      grindLevel: "中偏粗研磨",
      grindLevelEn: "Medium to medium-coarse",
      summary: "運用 Chemex 特厚濾紙濾除多餘油脂與細粉，30g 粉配 500g 水沖出如高級紅茶般澄澈滑順的雙人份手沖。",
      summaryEn: "Classic 30 g : 500 g Chemex carafe recipe using thick bonded filters for tea-like clarity.",
      notes: "【推薦研磨】中偏粗研磨（C5 Pro 刻度約 C5 Pro 15.1 ～ 1圈3.1 · 680–800 μm，約 680–800 μm）。30g 粉配 500g 水（1:16.7，94°C），厚濾紙三層折面朝向壺嘴避免真空阻塞。",
      steps: [
        { type: "悶蒸注水", sec: 45, water: 60, note: "0:00 注入 60g 充分潤濕，悶蒸 45 秒" },
        { type: "繞圈注水", sec: 45, water: 160, note: "0:45 穩定繞圈注水 160g（累計 220g）" },
        { type: "繞圈注水", sec: 45, water: 150, note: "1:30 續注 150g（累計 370g）" },
        { type: "中心注水", sec: 45, water: 130, note: "2:15 柔和收尾 130g（累計 500g）" },
        { type: "滴濾／等待完成", sec: 60, water: 0, note: "約 4:00 滴濾完成，極致清澈滑順" }
      ]
    },
    {
      id: "stagg-x-fellow",
      category: "masters",
      barista: "Fellow Products",
      baristaEn: "Fellow Products",
      title: "Fellow Stagg X｜雙層平底三段醇厚法",
      titleEn: "Fellow Stagg X Flat-Bottom 3-Pour",
      name: "Fellow Stagg X｜平底三段醇厚法",
      badge: "雙層真空保溫平底",
      badgeEn: "Fellow Official",
      method: "手沖",
      dripper: "Fellow Stagg X / XF",
      shape: "平底",
      material: "金屬",
      filter: "Stagg X 專用波浪濾紙",
      roast: "中淺焙",
      dose: 18,
      temp: 93,
      waterSource: "軟水",
      grindGuide: "中研磨（C5 Pro 刻度 C5 Pro 12.1 ～ 1圈0.2 · 600–720 μm）",
      grindGuideEn: "Medium (C5 Pro dial C5 Pro 12.1 to 1r 0.2 · 600–720 μm)",
      grindMinUm: 600,
      grindMaxUm: 720,
      grindLevel: "中研磨",
      grindLevelEn: "Medium",
      summary: "Fellow 官方 Stagg X 濾杯標準配方：雙層不鏽鋼高度保溫搭配陡壁平底結構，呈現飽滿甜感與綿密口感。",
      summaryEn: "Official Fellow Stagg X recipe (18 g : 288 g at 93°C) leveraging double-wall heat retention.",
      notes: "【推薦研磨】中研磨（C5 Pro 刻度約 C5 Pro 12.1 ～ 1圈0.2 · 600–720 μm，約 600–720 μm）。18g 粉配 288g 水（1:16，93°C），因雙層壁保溫極佳，尾段溫度不降、甜感高。",
      steps: [
        { type: "悶蒸注水", sec: 40, water: 40, note: "0:00 注入 40g 悶蒸 40 秒" },
        { type: "繞圈注水", sec: 40, water: 120, note: "0:40 繞圈注水 120g（累計 160g）" },
        { type: "繞圈注水", sec: 40, water: 128, note: "1:20 穩定注完 128g（累計 288g）" },
        { type: "滴濾／等待完成", sec: 40, water: 0, note: "約 2:40 完成滴濾，醇厚香甜" }
      ]
    },
    {
      id: "star-dripper-m1",
      category: "masters",
      barista: "星芒濾杯實戰派",
      baristaEn: "Star M1 Dripper Method",
      title: "星芒濾杯 M1｜台灣人氣四段花果甜感法",
      titleEn: "Star M1 Dripper 4-Pour Floral",
      name: "星芒濾杯 M1｜四段花果甜感法",
      badge: "台灣人氣陶瓷濾杯",
      badgeEn: "Taiwan Favorite",
      method: "手沖",
      dripper: "星芒濾杯 M1",
      shape: "錐形",
      material: "陶瓷",
      filter: "V60 01 濾紙",
      roast: "淺焙",
      dose: 15,
      temp: 92,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 10.1–14 · 540–650 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 10.1–14 · 540–650 μm)",
      grindMinUm: 540,
      grindMaxUm: 650,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "專為台灣超人氣星芒濾杯 M1 設計：善用放射狀高流速肋骨與優異蓄熱，以四段 40/70/70/60g 展現細膩花果甜香。",
      summaryEn: "Tailored for Taiwan’s popular Star M1 ceramic dripper: 15 g : 240 g across four clean pours.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 10.1–14 · 540–650 μm，約 540–650 μm）。15g 粉配 240g 水（1:16，92°C），預熱濾杯後順著星芒高速排水，約 2:20 收杯。",
      steps: [
        { type: "悶蒸注水", sec: 35, water: 40, note: "0:00 注入 40g 悶蒸 35 秒" },
        { type: "繞圈注水", sec: 30, water: 70, note: "0:35 小圈繞注 70g（累計 110g）" },
        { type: "繞圈注水", sec: 30, water: 70, note: "1:05 續注 70g（累計 180g）" },
        { type: "中心注水", sec: 25, water: 60, note: "1:35 中心柔和注完 60g（累計 240g）" },
        { type: "滴濾／等待完成", sec: 25, water: 0, note: "約 2:25 完成滴濾，清甜透亮" }
      ]
    },
    {
      id: "ct62-dripper-sweet",
      category: "masters",
      barista: "CT62 濾杯設計派",
      baristaEn: "CT62 Dripper Method",
      title: "CT62 濾杯｜前中後平衡三段甜感法",
      titleEn: "CT62 Dripper Balanced 3-Pour",
      name: "CT62 濾杯｜三段平衡甜感法",
      badge: "62° 角度專屬法",
      badgeEn: "CT62 Signature",
      method: "手沖",
      dripper: "CT62 濾杯",
      shape: "錐形",
      material: "陶瓷",
      filter: "V60 01 濾紙",
      roast: "淺焙",
      dose: 15,
      temp: 91,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 11–15.1 · 560–680 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 11–15.1 · 560–680 μm)",
      grindMinUm: 560,
      grindMaxUm: 680,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "運用 CT62 獨特 62 度夾角與雙段肋骨創造的均勻阻力，三段穩定注水就能呈現圓潤甜美、不尖酸的平衡風味。",
      summaryEn: "Designed for CT62’s 62-degree geometry: 15 g : 235 g at 91°C across three smooth pours.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 11–15.1 · 560–680 μm，約 560–680 μm）。15g 粉配 235g 水（1:15.7，91°C），中後段水流保持細柔，約 2:20 完成。",
      steps: [
        { type: "悶蒸注水", sec: 35, water: 40, note: "0:00 注入 40g 悶蒸 35 秒" },
        { type: "繞圈注水", sec: 40, water: 105, note: "0:35 穩定繞圈注水 105g（累計 145g）" },
        { type: "中心注水", sec: 35, water: 90, note: "1:15 中心柔和注完 90g（累計 235g）" },
        { type: "滴濾／等待完成", sec: 30, water: 0, note: "約 2:20 完成滴濾，甜潤平衡" }
      ]
    },
    {
      id: "lance-hedrick-ultimate",
      category: "masters",
      barista: "Lance Hedrick",
      baristaEn: "Lance Hedrick",
      title: "Lance Hedrick｜超長悶蒸極簡兩段 V60",
      titleEn: "Lance Hedrick 2-Min Bloom Ultimate Pour-Over",
      name: "Lance Hedrick｜極簡長悶蒸兩段 V60",
      badge: "高甜容錯神法",
      badgeEn: "Ultra-Forgiving 2-Pour",
      method: "手沖",
      dripper: "HARIO V60 02",
      shape: "錐形",
      material: "樹脂／塑膠",
      filter: "V60 漂白濾紙",
      roast: "淺焙",
      dose: 15,
      temp: 93,
      waterSource: "軟水",
      grindGuide: "中研磨（C5 Pro 刻度 C5 Pro 13.2 ～ 1圈2.1 · 640–760 μm）",
      grindGuideEn: "Medium (C5 Pro dial C5 Pro 13.2 to 1r 2.1 · 640–760 μm)",
      grindMinUm: 640,
      grindMaxUm: 760,
      grindLevel: "中研磨",
      grindLevelEn: "Medium",
      summary: "Lance Hedrick 2024 最新極簡神法：偏粗研磨搭配 1–2 分鐘長悶蒸，接著一次性緩慢倒完剩餘水量，極低細粉堵水風險卻能沖出驚人甜度。",
      summaryEn: "Lance Hedrick’s ultra-forgiving recipe: coarser grind, extended bloom, then one gentle continuous pour to 250 g.",
      notes: "【推薦研磨】中研磨（C5 Pro 刻度約 C5 Pro 13.2 ～ 1圈2.1 · 640–760 μm，約 640–760 μm）。15g 粉配 250g 水（1:16.7，93°C），悶蒸拉長至 1:00–1:30 讓粉層充分預浸，第二段一次溫柔注完。",
      steps: [
        { type: "悶蒸注水", sec: 15, water: 45, note: "0:00 注入 45g 並輕晃濾杯讓所有乾粉濕潤" },
        { type: "等待／斷水", sec: 60, water: 0, note: "拉長悶蒸至 1:15，充分排氣並提高前段甜度" },
        { type: "繞圈注水", sec: 45, water: 205, note: "1:15 低水柱溫柔繞圈一次注完 205g（累計 250g）" },
        { type: "滴濾／等待完成", sec: 45, water: 0, note: "輕晃整平粉床，約 2:45 完成滴濾" }
      ]
    },
    {
      id: "jonathan-gagne-v60",
      category: "masters",
      barista: "Jonathan Gagné（Coffee Ad Astra）",
      baristaEn: "Jonathan Gagné",
      title: "Jonathan Gagné｜物理高萃 V60 兩段法",
      titleEn: "Jonathan Gagné High-Extraction V60",
      name: "Jonathan Gagné｜物理高萃 V60 法",
      badge: "咖啡物理學經典",
      badgeEn: "Coffee Physics Classic",
      method: "手沖",
      dripper: "HARIO V60 02",
      shape: "錐形",
      material: "樹脂／塑膠",
      filter: "V60 漂白濾紙",
      roast: "淺焙",
      dose: 22,
      temp: 96,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 10.1–14 · 540–650 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 10.1–14 · 540–650 μm)",
      grindMinUm: 540,
      grindMaxUm: 650,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "天體物理學家 Jonathan Gagné 的科學 V60 法：96°C 高溫＋1:17 水粉比＋兩段高水位搭配 Rao Spin，追求極致均勻高萃取。",
      summaryEn: "Astrophysicist Jonathan Gagné’s high-extraction V60: 22 g : 374 g at 96°C with controlled swirls.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 10.1–14 · 540–650 μm，約 540–650 μm）。22g 粉配 374g 水（1:17，96°C），兩段主注水後各輕晃一次保持粉床平整。",
      steps: [
        { type: "悶蒸注水", sec: 45, water: 66, note: "0:00 96°C 注入 66g 並輕晃，悶蒸 45 秒" },
        { type: "繞圈注水", sec: 45, water: 154, note: "0:45 穩定注水 154g（累計 220g），完成後輕晃 1 圈" },
        { type: "繞圈注水", sec: 45, water: 154, note: "1:30 續注 154g（累計 374g），完成後輕晃整平" },
        { type: "滴濾／等待完成", sec: 55, water: 0, note: "約 3:10 滴濾完成，高甜度與乾淨酸質兼具" }
      ]
    },
    {
      id: "kalita-155-small",
      category: "masters",
      barista: "Kalita Wave 155 單杯派",
      baristaEn: "Kalita Wave 155 Single-Cup",
      title: "Kalita Wave 155｜12g 小杯飽滿四段法",
      titleEn: "Kalita Wave 155 12g Sweet 4-Pour",
      name: "Kalita 155｜12g 小杯四段法",
      badge: "小粉量平底首選",
      badgeEn: "12g Small Cup",
      method: "手沖",
      dripper: "Kalita Wave 155",
      shape: "平底",
      material: "金屬",
      filter: "Kalita 155 蛋糕濾紙",
      roast: "淺焙",
      dose: 12,
      temp: 92,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 11–15.1 · 560–680 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 11–15.1 · 560–680 μm)",
      grindMinUm: 560,
      grindMaxUm: 680,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "專為想喝小杯或沖高單價競標豆設計：12g 粉配 200g 水（1:16.7），利用 Kalita 155 小底面積維持足夠粉床厚度。",
      summaryEn: "Ideal for small 12 g doses or prized competition beans on a Kalita Wave 155 (12 g : 200 g).",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 11–15.1 · 560–680 μm，約 560–680 μm）。12g 粉配 200g 水（1:16.7，92°C），小水流分四段穩定推進。",
      steps: [
        { type: "悶蒸注水", sec: 35, water: 35, note: "0:00 注入 35g 悶蒸 35 秒" },
        { type: "繞圈注水", sec: 30, water: 60, note: "0:35 小圈注水 60g（累計 95g）" },
        { type: "繞圈注水", sec: 30, water: 55, note: "1:05 續注 55g（累計 150g）" },
        { type: "中心注水", sec: 25, water: 50, note: "1:35 中心柔和注完 50g（累計 200g）" },
        { type: "滴濾／等待完成", sec: 30, water: 0, note: "約 2:30 完成滴濾，小杯一樣香甜飽滿" }
      ]
    },
    {
      id: "kono-light-roast",
      category: "masters",
      barista: "KONO 現代淺焙派",
      baristaEn: "Modern KONO Light Roast",
      title: "KONO 名門｜淺焙微點滴三段果香法",
      titleEn: "KONO MDN-21 Light Roast 3-Pour",
      name: "KONO 名門｜淺焙三段果香法",
      badge: "醇厚版淺焙手沖",
      badgeEn: "Full-Body Light Roast",
      method: "手沖",
      dripper: "KONO 名門濾杯 MDN-21",
      shape: "錐形",
      material: "樹脂／塑膠",
      filter: "KONO 錐形濾紙",
      roast: "淺焙",
      dose: 15,
      temp: 91,
      waterSource: "軟水",
      grindGuide: "中細偏中研磨（C5 Pro 刻度 C5 Pro 11.2 ～ 1圈 · 580–700 μm）",
      grindGuideEn: "Medium-fine to medium (C5 Pro dial C5 Pro 11.2 to 1r · 580–700 μm)",
      grindMinUm: 580,
      grindMaxUm: 700,
      grindLevel: "中細偏中研磨",
      grindLevelEn: "Medium-fine to medium",
      summary: "把傳統 KONO 應用在淺焙精品豆：前段緩慢點滴式潤濕建立甜感，後段穩定拉高水位帶出飽滿醇厚的果醬口感。",
      summaryEn: "Modern light-roast adaptation on KONO MDN-21 (15 g : 240 g at 91°C) for jammy body and sweetness.",
      notes: "【推薦研磨】中細偏中研磨（C5 Pro 刻度約 C5 Pro 11.2 ～ 1圈 · 580–700 μm，約 580–700 μm）。15g 粉配 240g 水（1:16，91°C），利用 KONO 下半部無肋骨貼壁設計增加醇厚度。",
      steps: [
        { type: "悶蒸注水", sec: 40, water: 35, note: "0:00 極細水柱緩慢注入 35g 悶蒸 40 秒" },
        { type: "中心注水", sec: 40, water: 105, note: "0:40 中心小圈慢注 105g（累計 140g）" },
        { type: "繞圈注水", sec: 35, water: 100, note: "1:20 溫和繞圈注完 100g（累計 240g）" },
        { type: "滴濾／等待完成", sec: 35, water: 0, note: "約 2:30 滴濾完成，口感圓潤如糖漿" }
      ]
    },
    {
      id: "wac-2017-paul-ina",
      category: "aeropress",
      barista: "Paulina Miczka",
      baristaEn: "Paulina Miczka",
      title: "2017 WAC 冠軍｜倒壓 35g 極致果甜 Bypass",
      titleEn: "2017 WAC Champion Paulina Miczka",
      name: "2017 WAC 冠軍｜Paulina 倒壓法",
      badge: "2017 WAC 世界冠軍",
      badgeEn: "2017 WAC Champion",
      method: "愛樂壓",
      dripper: "AeroPress 愛樂壓",
      shape: "其他／不適用",
      material: "樹脂／塑膠",
      filter: "AeroPress 紙濾紙",
      roast: "淺焙",
      dose: 35,
      temp: 84,
      waterSource: "軟水",
      grindGuide: "中偏粗研磨（C5 Pro 刻度 C5 Pro 15.1 ～ 1圈3.1 · 680–800 μm）",
      grindGuideEn: "Medium to medium-coarse (C5 Pro dial C5 Pro 15.1 to 1r 3.1 · 680–800 μm)",
      grindMinUm: 680,
      grindMaxUm: 800,
      grindLevel: "中偏粗研磨",
      grindLevelEn: "Medium to medium-coarse",
      summary: "2017 世界愛樂壓冠軍 Paulina Miczka 經典倒壓配方：大粉量低溫短萃出高甜濃縮，再以 220g 熱水稀釋出超乾淨果汁感。",
      summaryEn: "2017 WAC champion Paulina Miczka’s inverted 35 g recipe at 84°C with hot water bypass.",
      notes: "【推薦研磨】中偏粗研磨（C5 Pro 刻度約 C5 Pro 15.1 ～ 1圈3.1 · 680–800 μm，約 680–800 μm）。【倒壓法】35g 粉配 150g、84°C 水，壓濾後依口味補 180–220g 熱水 Bypass。",
      steps: [
        { type: "悶蒸注水", sec: 15, water: 150, note: "【倒壓】0:00 倒入 84°C 水 150g" },
        { type: "攪拌", sec: 20, water: 0, note: "輕柔攪拌至 0:35 後鎖緊濾蓋" },
        { type: "等待／斷水", sec: 30, water: 0, note: "浸泡至 1:05 翻轉置於壺上" },
        { type: "下壓", sec: 30, water: 0, note: "1:05–1:35 穩定緩慢下壓完成濃縮萃取" },
        { type: "後加水（bypass）", sec: 0, water: 200, waterKind: "hot", note: "加入約 200g 84°C 熱水稀釋至理想濃度" }
      ]
    },
    {
      id: "wac-2016-filip-kucharczyk",
      category: "aeropress",
      barista: "Filip Kucharczyk",
      baristaEn: "Filip Kucharczyk",
      title: "2016 WAC 冠軍｜79°C 超低溫香甜正壓法",
      titleEn: "2016 WAC Champion Filip Kucharczyk",
      name: "2016 WAC 冠軍｜Filip 79°C 正壓法",
      badge: "2016 WAC 世界冠軍",
      badgeEn: "2016 WAC Champion",
      method: "愛樂壓",
      dripper: "AeroPress 愛樂壓",
      shape: "其他／不適用",
      material: "樹脂／塑膠",
      filter: "AeroPress 紙濾紙",
      roast: "淺焙",
      dose: 35,
      temp: 79,
      waterSource: "軟水",
      grindGuide: "中研磨（C5 Pro 刻度 C5 Pro 14.1 ～ 1圈2.2 · 660–780 μm）",
      grindGuideEn: "Medium (C5 Pro dial C5 Pro 14.1 to 1r 2.2 · 660–780 μm)",
      grindMinUm: 660,
      grindMaxUm: 780,
      grindLevel: "中研磨",
      grindLevelEn: "Medium",
      summary: "2016 WAC 冠軍 Filip 以 79°C 低溫＋35g 大粉量正壓短萃，避開所有焦苦雜味，只留下極度滑順甜美的果香。",
      summaryEn: "2016 WAC champion Filip Kucharczyk’s 79°C standard-method 35 g concentrate with hot bypass.",
      notes: "【推薦研磨】中研磨（C5 Pro 刻度約 C5 Pro 14.1 ～ 1圈2.2 · 660–780 μm，約 660–780 μm）。【正壓法】35g 粉配 150g、79°C 水，壓完後以 120g 熱水 Bypass。",
      steps: [
        { type: "悶蒸注水", sec: 15, water: 150, note: "【正壓】0:00 快速倒入 79°C 水 150g" },
        { type: "攪拌", sec: 20, water: 0, note: "充分攪拌 20 秒後插上活塞防漏" },
        { type: "等待／斷水", sec: 25, water: 0, note: "靜置浸泡至 1:00" },
        { type: "下壓", sec: 30, water: 0, note: "1:00–1:30 緩慢均勻下壓" },
        { type: "後加水（bypass）", sec: 0, water: 120, waterKind: "hot", note: "補入 120g 溫熱水調整濃度" }
      ]
    },
    {
      id: "wac-2015-lukas-zahradnik",
      category: "aeropress",
      barista: "Lukas Zahradnik",
      baristaEn: "Lukas Zahradnik",
      title: "2015 WAC 冠軍｜79°C 倒壓絲滑直飲法",
      titleEn: "2015 WAC Champion Lukas Zahradnik",
      name: "2015 WAC 冠軍｜Lukas 79°C 倒壓法",
      badge: "2015 WAC 世界冠軍",
      badgeEn: "2015 WAC Champion",
      method: "愛樂壓",
      dripper: "AeroPress 愛樂壓",
      shape: "其他／不適用",
      material: "樹脂／塑膠",
      filter: "AeroPress 紙濾紙",
      roast: "淺焙",
      dose: 20,
      temp: 79,
      waterSource: "軟水",
      grindGuide: "中研磨（C5 Pro 刻度 C5 Pro 13.2 ～ 1圈2.1 · 640–760 μm）",
      grindGuideEn: "Medium (C5 Pro dial C5 Pro 13.2 to 1r 2.1 · 640–760 μm)",
      grindMinUm: 640,
      grindMaxUm: 760,
      grindLevel: "中研磨",
      grindLevelEn: "Medium",
      summary: "免 Bypass 直飲的 2015 世界冠軍配方：20g 粉配 230g、79°C 水倒壓，一次壓出如絲絨般細滑甜美的一整杯。",
      summaryEn: "2015 WAC champion Lukas Zahradnik’s no-bypass 79°C inverted brew (20 g : 230 g).",
      notes: "【推薦研磨】中研磨（C5 Pro 刻度約 C5 Pro 13.2 ～ 1圈2.1 · 640–760 μm，約 640–760 μm）。【倒壓法】20g 粉配 230g、79°C 水，不需額外稀釋，總時間約 1:35。",
      steps: [
        { type: "悶蒸注水", sec: 15, water: 60, note: "【倒壓】0:00 倒入 60g 水並攪拌均勻" },
        { type: "等待／斷水", sec: 20, water: 0, note: "靜置悶蒸至 0:35" },
        { type: "注水", sec: 15, water: 170, note: "0:35 補注 170g（累計 230g）並鎖蓋排氣" },
        { type: "下壓", sec: 45, water: 0, note: "0:50 翻轉後花 45 秒極輕柔下壓完成" }
      ]
    },
    {
      id: "wac-2025-style-low-temp",
      category: "aeropress",
      barista: "WAC 現代賽事派",
      baristaEn: "Modern WAC Style",
      title: "WAC 賽事風格｜80°C 倒壓花香 Bypass",
      titleEn: "Modern WAC 80°C Floral Inverted Bypass",
      name: "愛樂壓賽事風｜80°C 倒壓花香 Bypass",
      badge: "現代賽事主流架構",
      badgeEn: "Modern WAC Bypass",
      method: "愛樂壓",
      dripper: "AeroPress 愛樂壓",
      shape: "其他／不適用",
      material: "樹脂／塑膠",
      filter: "AeroPress 雙濾紙",
      roast: "淺焙",
      dose: 18,
      temp: 80,
      waterSource: "軟水",
      grindGuide: "中研磨（C5 Pro 刻度 C5 Pro 12.1 ～ 1圈0.2 · 600–720 μm）",
      grindGuideEn: "Medium (C5 Pro dial C5 Pro 12.1 to 1r 0.2 · 600–720 μm)",
      grindMinUm: 600,
      grindMaxUm: 720,
      grindLevel: "中研磨",
      grindLevelEn: "Medium",
      summary: "近年世界愛樂壓大賽最熱門的「18g 低溫倒壓＋雙濾紙＋熱水 Bypass」萬用模板，香氣集中且極度乾淨無雜味。",
      summaryEn: "Modern WAC template: 18 g at 80°C inverted through double paper filters + 90 g hot bypass.",
      notes: "【推薦研磨】中研磨（C5 Pro 刻度約 C5 Pro 12.1 ～ 1圈0.2 · 600–720 μm，約 600–720 μm）。【倒壓＋雙濾紙】18g 粉配 120g、80°C 水，壓完補 90g 熱水 Bypass。",
      steps: [
        { type: "悶蒸注水", sec: 15, water: 120, note: "【倒壓】0:00 倒入 80°C 水 120g" },
        { type: "攪拌", sec: 15, water: 0, note: "柔和攪拌 10 圈確保均勻浸潤" },
        { type: "等待／斷水", sec: 45, water: 0, note: "靜置浸泡至 1:15，裝上雙層預濕濾紙蓋" },
        { type: "下壓", sec: 30, water: 0, note: "1:15–1:45 翻轉並緩慢壓濾至嘶聲前停止" },
        { type: "後加水（bypass）", sec: 0, water: 90, waterKind: "hot", note: "加入 90g 80°C 熱水，花果甜感瞬間展開" }
      ]
    },
    {
      id: "aeropress-inverted-daily",
      category: "aeropress",
      barista: "愛樂壓經典倒壓",
      baristaEn: "Everyday Inverted AeroPress",
      title: "愛樂壓倒壓｜15g 日常平衡高甜法",
      titleEn: "Everyday Inverted AeroPress (15g)",
      name: "愛樂壓倒壓｜15g 日常高甜法",
      badge: "零滴漏日常首選",
      badgeEn: "Daily Inverted",
      method: "愛樂壓",
      dripper: "AeroPress 愛樂壓",
      shape: "其他／不適用",
      material: "樹脂／塑膠",
      filter: "AeroPress 紙濾紙",
      roast: "中淺焙",
      dose: 15,
      temp: 91,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 8.1–11 · 460–560 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 8.1–11 · 460–560 μm)",
      grindMinUm: 460,
      grindMaxUm: 560,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "最受歡迎的日常倒壓法：15g 粉配 225g 水（1:15），完全不會提前滴漏，2 分鐘就能沖出飽滿圓潤的好咖啡。",
      summaryEn: "Zero-drip everyday inverted AeroPress: 15 g : 225 g at 91°C finishing in 2 minutes.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 8.1–11 · 460–560 μm，約 460–560 μm）。【倒壓法】15g 粉配 225g 水（1:15，91°C），倒壓時請確保活塞推入至少 1.5 公分避免翻倒。",
      steps: [
        { type: "悶蒸注水", sec: 20, water: 225, note: "【倒壓】0:00 一次倒入 225g 熱水" },
        { type: "攪拌", sec: 10, water: 0, note: "輕攪 5 圈讓粉水均勻混合" },
        { type: "等待／斷水", sec: 60, water: 0, note: "靜置浸泡至 1:30，鎖緊濾蓋並輕壓排出多餘空氣" },
        { type: "下壓", sec: 30, water: 0, note: "1:30–2:00 翻轉至杯上，均勻柔和下壓完成" }
      ]
    },
    {
      id: "aeropress-standard-light",
      category: "aeropress",
      barista: "北歐正壓茶感派",
      baristaEn: "Nordic Standard AeroPress",
      title: "愛樂壓正壓｜北歐淺焙乾淨茶感法",
      titleEn: "Nordic Light-Roast Standard AeroPress",
      name: "愛樂壓正壓｜北歐淺焙茶感法",
      badge: "高水粉比花香版",
      badgeEn: "Nordic Tea-Like",
      method: "愛樂壓",
      dripper: "AeroPress 愛樂壓",
      shape: "其他／不適用",
      material: "樹脂／塑膠",
      filter: "AeroPress 紙濾紙",
      roast: "淺焙",
      dose: 14,
      temp: 94,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 9–11.2 · 480–580 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 9–11.2 · 480–580 μm)",
      grindMinUm: 480,
      grindMaxUm: 580,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "14g 粉配 230g、94°C 高溫正壓法（1:16.4），展現如手沖般明亮清澈的北歐淺焙花果茶感，卻擁有浸泡式的滑順甜度。",
      summaryEn: "High-ratio standard AeroPress (14 g : 230 g at 94°C) delivering crisp, tea-like Nordic clarity.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 9–11.2 · 480–580 μm，約 480–580 μm）。【正壓法】14g 粉配 230g 水（1:16.4，94°C），插活塞防漏後 2:00 輕柔壓濾。",
      steps: [
        { type: "悶蒸注水", sec: 20, water: 230, note: "【正壓】0:00 倒入 230g 94°C 熱水，立即輕插活塞形成真空防漏" },
        { type: "等待／斷水", sec: 85, water: 0, note: "靜置浸泡至 1:45，期間輕輕畫圓搖晃 1 次" },
        { type: "下壓", sec: 35, water: 0, note: "1:45–2:20 極輕柔下壓，聽到嘶聲前停止" }
      ]
    },
    {
      id: "aeropress-dark-roast-smooth",
      category: "aeropress",
      barista: "愛樂壓醇厚派",
      baristaEn: "Smooth Dark AeroPress",
      title: "愛樂壓｜中深焙 82°C 低苦焦糖醇厚法",
      titleEn: "AeroPress 82°C Smooth Medium-Dark",
      name: "愛樂壓｜中深焙 82°C 醇厚法",
      badge: "深焙不苦澀首選",
      badgeEn: "Low-Bitterness Dark",
      method: "愛樂壓",
      dripper: "AeroPress 愛樂壓",
      shape: "其他／不適用",
      material: "樹脂／塑膠",
      filter: "AeroPress 紙濾紙",
      roast: "中深焙",
      dose: 16,
      temp: 82,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 10–13 · 520–620 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 10–13 · 520–620 μm)",
      grindMinUm: 520,
      grindMaxUm: 620,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "專為中深焙與曼巴、義式配方豆設計：82°C 低溫＋1:12.5 濃縮比例短萃，完全鎖住焦苦味，喝出烤榛果與黑巧克力甜感。",
      summaryEn: "Tailored for medium-dark beans: 16 g : 200 g at 82°C for sweet chocolatey body without harshness.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 10–13 · 520–620 μm，約 520–620 μm）。【正壓法】16g 粉配 200g、82°C 溫水，總時間約 1:25，適合中深焙／深焙豆。",
      steps: [
        { type: "悶蒸注水", sec: 15, water: 200, note: "【正壓】0:00 倒入 82°C 水 200g" },
        { type: "攪拌", sec: 10, water: 0, note: "輕柔攪拌 5 秒後插上活塞" },
        { type: "等待／斷水", sec: 35, water: 0, note: "浸泡至 1:00" },
        { type: "下壓", sec: 25, water: 0, note: "1:00–1:25 溫和下壓，尾段嘶聲即停" }
      ]
    },
    {
      id: "aeropress-lance-hedrick",
      category: "aeropress",
      barista: "Lance Hedrick",
      baristaEn: "Lance Hedrick",
      title: "Lance Hedrick｜愛樂壓正壓高甜濃郁法",
      titleEn: "Lance Hedrick Standard High-Sweetness AeroPress",
      name: "Lance Hedrick｜愛樂壓高甜正壓法",
      badge: "人氣高甜正壓",
      badgeEn: "Lance Hedrick AP",
      method: "愛樂壓",
      dripper: "AeroPress 愛樂壓",
      shape: "其他／不適用",
      material: "樹脂／塑膠",
      filter: "AeroPress 紙濾紙",
      roast: "淺焙",
      dose: 15,
      temp: 93,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 9.1–12.1 · 500–600 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 9.1–12.1 · 500–600 μm)",
      grindMinUm: 500,
      grindMaxUm: 600,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "Lance Hedrick 的日常正壓愛樂壓：不需倒壓，利用 30 秒悶蒸攪拌後注滿 250g 靜置浸泡，壓出飽滿又乾淨的層次。",
      summaryEn: "Lance Hedrick’s no-flip standard AeroPress: 15 g : 250 g at 93°C with a bloom swirl and calm press.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 9.1–12.1 · 500–600 μm，約 500–600 μm）。【正壓法】15g 粉配 250g 水（1:16.7，93°C），2:00 開始緩慢下壓。",
      steps: [
        { type: "悶蒸注水", sec: 30, water: 45, note: "【正壓】0:00 倒入 45g 輕攪悶蒸 30 秒" },
        { type: "注水", sec: 15, water: 205, note: "0:30 倒入剩餘 205g（累計 250g）並插活塞防漏" },
        { type: "等待／斷水", sec: 75, water: 0, note: "靜置浸泡至 2:00，輕晃一圈讓粉床下沉" },
        { type: "下壓", sec: 30, water: 0, note: "2:00–2:30 溫柔壓到底完成" }
      ]
    },
    {
      id: "aeropress-scott-rao-spin",
      category: "aeropress",
      barista: "Scott Rao",
      baristaEn: "Scott Rao",
      title: "Scott Rao｜愛樂壓輕晃均勻高萃法",
      titleEn: "Scott Rao Swirl AeroPress",
      name: "Scott Rao｜愛樂壓輕晃高萃法",
      badge: "科學均勻萃取",
      badgeEn: "Rao Swirl AP",
      method: "愛樂壓",
      dripper: "AeroPress 愛樂壓",
      shape: "其他／不適用",
      material: "樹脂／塑膠",
      filter: "AeroPress 紙濾紙",
      roast: "淺焙",
      dose: 16,
      temp: 95,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 8.1–11 · 460–560 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 8.1–11 · 460–560 μm)",
      grindMinUm: 460,
      grindMaxUm: 560,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "Scott Rao 將科學均勻萃取理念帶入愛樂壓：高溫 95°C 搭配前後兩次輕晃（Swirl）取代劇烈攪拌，壓出極致乾淨的高甜杯。",
      summaryEn: "Scott Rao’s high-extraction AeroPress (16 g : 250 g at 95°C) using gentle swirls for an even bed.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 8.1–11 · 460–560 μm，約 460–560 μm）。【正壓法】16g 粉配 250g 水（1:15.6，95°C），1:45 開始緩慢下壓 45 秒。",
      steps: [
        { type: "悶蒸注水", sec: 20, water: 250, note: "【正壓】0:00 一次倒入 250g 95°C 熱水並插上活塞" },
        { type: "攪拌／繞圈", sec: 10, water: 0, note: "溫和搖晃濾筒 3 圈讓粉層均勻浸濕" },
        { type: "等待／斷水", sec: 75, water: 0, note: "靜置浸泡至 1:45，再輕晃 1 圈整平粉床" },
        { type: "下壓", sec: 45, water: 0, note: "1:45–2:30 極緩慢穩定下壓完成" }
      ]
    },
    {
      id: "aeropress-bypass-americano",
      category: "aeropress",
      barista: "愛樂壓美式特調",
      baristaEn: "AeroPress Hot Americano",
      title: "愛樂壓熱美式｜濃萃基底＋熱水 Bypass",
      titleEn: "AeroPress Classic Hot Americano",
      name: "愛樂壓｜濃萃熱美式（Bypass）",
      badge: "居家美式首選",
      badgeEn: "Hot Americano",
      method: "愛樂壓",
      dripper: "AeroPress 愛樂壓",
      shape: "其他／不適用",
      material: "樹脂／塑膠",
      filter: "AeroPress 紙濾紙",
      roast: "中焙",
      dose: 18,
      temp: 92,
      waterSource: "軟水",
      grindGuide: "細研磨（C5 Pro 刻度 C5 Pro 6.2–9 · 380–480 μm）",
      grindGuideEn: "Fine (C5 Pro dial C5 Pro 6.2–9 · 380–480 μm)",
      grindMinUm: 380,
      grindMaxUm: 480,
      grindLevel: "細研磨",
      grindLevelEn: "Fine",
      summary: "在家免義式機就能做出咖啡館等級的熱美式：細研磨短萃出 100g 濃郁基底，再對入 120g 熱水，香氣厚實又順口。",
      summaryEn: "Cafe-style hot Americano on AeroPress: 18 g : 100 g fine concentrate topped with 120 g hot water.",
      notes: "【推薦研磨】細研磨（C5 Pro 刻度約 C5 Pro 6.2–9 · 380–480 μm，約 380–480 μm）。【正壓法】18g 粉配 100g 水萃出濃郁基底，再補 120g 熱水 Bypass。",
      steps: [
        { type: "悶蒸注水", sec: 15, water: 100, note: "【正壓】0:00 倒入 100g 92°C 熱水" },
        { type: "攪拌", sec: 15, water: 0, note: "充分攪拌 15 秒提升濃度，插上活塞" },
        { type: "等待／斷水", sec: 30, water: 0, note: "短浸泡至 1:00" },
        { type: "下壓", sec: 25, water: 0, note: "1:00–1:25 穩定下壓萃出濃縮液" },
        { type: "後加水（bypass）", sec: 0, water: 120, waterKind: "hot", note: "對入 120g 熱水即成香醇熱美式" }
      ]
    },
    {
      id: "aeropress-iced-americano",
      category: "aeropress",
      barista: "愛樂壓冰美式",
      baristaEn: "AeroPress Iced Americano",
      title: "愛樂壓急冷冰美式｜濃萃＋冰塊＋冷水",
      titleEn: "AeroPress Crisp Iced Americano",
      name: "愛樂壓｜急冷冰美式",
      badge: "夏季沁涼冰美式",
      badgeEn: "Iced Americano",
      method: "愛樂壓",
      dripper: "AeroPress 愛樂壓",
      shape: "其他／不適用",
      material: "樹脂／塑膠",
      filter: "AeroPress 紙濾紙",
      roast: "中焙",
      dose: 18,
      temp: 92,
      waterSource: "軟水 ＋ 冰塊 120g",
      grindGuide: "細研磨（C5 Pro 刻度 C5 Pro 6–8.1 · 360–460 μm）",
      grindGuideEn: "Fine (C5 Pro dial C5 Pro 6–8.1 · 360–460 μm)",
      grindMinUm: 360,
      grindMaxUm: 460,
      grindLevel: "細研磨",
      grindLevelEn: "Fine",
      summary: "炎夏最解渴的愛樂壓冰美式：18g 細粉萃出 90g 濃縮液，直接壓在 120g 冰塊上並補 60g 冰水，口感清爽有厚韻。",
      summaryEn: "Crisp iced Americano: press 18 g : 90 g fine concentrate directly onto 120 g ice + 60 g cold water.",
      notes: "【推薦研磨】細研磨（C5 Pro 刻度約 C5 Pro 6–8.1 · 360–460 μm，約 360–460 μm）。【正壓直壓冰塊】18g 粉配 90g 熱水，下杯放 120g 冰塊，壓完補 60g 冷水。",
      steps: [
        { type: "悶蒸注水", sec: 15, water: 90, note: "【正壓】0:00 倒入 90g 92°C 熱水" },
        { type: "攪拌", sec: 15, water: 0, note: "快速攪拌 15 秒後插上活塞" },
        { type: "等待／斷水", sec: 30, water: 0, note: "浸泡至 1:00" },
        { type: "下壓", sec: 25, water: 0, note: "1:00–1:25 直接壓入裝冰塊的杯中" },
        { type: "後加冰塊", sec: 0, water: 120, note: "確認杯內已有 120g 實心冰塊急冷鎖香" },
        { type: "後加水（bypass）", sec: 0, water: 60, waterKind: "cold", note: "補入 60g 冰水拌勻即可享用" }
      ]
    },
    {
      id: "aeropress-oat-latte-base",
      category: "aeropress",
      drinkGroup: "milk",
      drinkIngredients: [
        { name: "燕麥奶（冰或熱）", nameEn: "Oat milk (cold or steamed)", amount: 180, unit: "g" }
      ],
      barista: "愛樂壓燕麥拿鐵",
      baristaEn: "AeroPress Oat Latte Base",
      title: "愛樂壓燕麥拿鐵基底｜20g 焦糖厚實濃萃",
      titleEn: "AeroPress Oat Latte Concentrate (20g)",
      name: "愛樂壓｜燕麥拿鐵焦糖濃萃基底",
      badge: "植物奶特調基底",
      badgeEn: "Oat Latte Base",
      method: "愛樂壓",
      dripper: "AeroPress 愛樂壓",
      shape: "其他／不適用",
      material: "樹脂／塑膠",
      filter: "AeroPress 紙濾紙",
      roast: "中深焙",
      dose: 20,
      temp: 90,
      waterSource: "軟水（另備 180ml 燕麥奶）",
      grindGuide: "極細研磨（C5 Pro 刻度 C5 Pro 5–7.1 · 320–420 μm）",
      grindGuideEn: "Extra-fine (C5 Pro dial C5 Pro 5–7.1 · 320–420 μm)",
      grindMinUm: 320,
      grindMaxUm: 420,
      grindLevel: "極細研磨",
      grindLevelEn: "Extra-fine",
      summary: "專為燕麥奶與拿鐵設計的超濃郁 1:3.25 基底：20g 極細粉配 65g 水，壓出焦糖感十足的濃萃液，加入 180ml 燕麥奶也不會被稀釋。",
      summaryEn: "Rich 20 g : 65 g concentrate built to punch through 180 ml oat milk or dairy milk.",
      notes: "【推薦研磨】極細研磨（C5 Pro 刻度約 C5 Pro 5–7.1 · 320–420 μm，約 320–420 μm）。【正壓濃萃】20g 粉配 65g 水，壓完直接倒入 180ml 冰／熱燕麥奶中即可。",
      steps: [
        { type: "悶蒸注水", sec: 15, water: 65, note: "【正壓】0:00 倒入 65g 90°C 熱水" },
        { type: "攪拌", sec: 20, water: 0, note: "來回攪拌 20 秒徹底釋放濃郁油脂與焦糖香" },
        { type: "等待／斷水", sec: 35, water: 0, note: "插活塞浸泡至 1:10" },
        { type: "下壓", sec: 25, water: 0, note: "1:10–1:35 用力穩定下壓出約 45ml 超濃基底，倒入燕麥奶" }
      ]
    },
    {
      id: "aeropress-japanese-iced",
      category: "aeropress",
      barista: "愛樂壓急冷派",
      baristaEn: "AeroPress Flash Brew",
      title: "愛樂壓日式急冷冰咖啡｜直壓冰鎮法",
      titleEn: "AeroPress Japanese Flash-Brew Iced",
      name: "愛樂壓｜日式急冷冰咖啡",
      badge: "淺焙冰沖神技",
      badgeEn: "AP Flash Brew",
      method: "愛樂壓",
      dripper: "AeroPress 愛樂壓",
      shape: "其他／不適用",
      material: "樹脂／塑膠",
      filter: "AeroPress 紙濾紙",
      roast: "淺焙",
      dose: 18,
      temp: 93,
      waterSource: "軟水 ＋ 冰塊 120g",
      grindGuide: "細至中細研磨（C5 Pro 刻度 C5 Pro 7.1–10 · 420–520 μm）",
      grindGuideEn: "Fine to medium-fine (C5 Pro dial C5 Pro 7.1–10 · 420–520 μm)",
      grindMinUm: 420,
      grindMaxUm: 520,
      grindLevel: "細至中細研磨",
      grindLevelEn: "Fine to medium-fine",
      summary: "把日式急冷手沖搬到愛樂壓：18g 淺焙豆用 150g 熱水高萃，直接壓在 120g 冰塊上瞬間降溫，花果酸香比冷泡鮮活十倍。",
      summaryEn: "Flash-brewed AeroPress: 18 g : 150 g hot brew pressed straight over 120 g ice for vibrant aromatics.",
      notes: "【推薦研磨】細至中細研磨（C5 Pro 刻度約 C5 Pro 7.1–10 · 420–520 μm，約 420–520 μm）。【正壓急冷】18g 粉配 150g 熱水，下壺預放 120g 冰塊（總液量約 270g）。",
      steps: [
        { type: "悶蒸注水", sec: 15, water: 150, note: "【正壓】0:00 倒入 150g 93°C 熱水" },
        { type: "攪拌", sec: 10, water: 0, note: "輕攪 5 圈後插上活塞防漏" },
        { type: "等待／斷水", sec: 65, water: 0, note: "浸泡至 1:30" },
        { type: "下壓", sec: 30, water: 0, note: "1:30–2:00 緩慢壓入裝滿冰塊的分享壺中" },
        { type: "後加冰塊", sec: 0, water: 120, note: "搖晃壺身讓 120g 冰塊充分降溫鎖住花果香" }
      ]
    },
    {
      id: "aeropress-double-filter",
      category: "aeropress",
      barista: "愛樂壓清澈派",
      baristaEn: "Double-Filter AeroPress",
      title: "愛樂壓雙濾紙｜極致清澈花果茶感法",
      titleEn: "AeroPress Double-Filter Ultra-Clean",
      name: "愛樂壓｜雙濾紙清澈茶感法",
      badge: "零細粉極淨口感",
      badgeEn: "Double Paper Clean",
      method: "愛樂壓",
      dripper: "AeroPress 愛樂壓",
      shape: "其他／不適用",
      material: "樹脂／塑膠",
      filter: "AeroPress 雙層紙濾紙",
      roast: "淺焙",
      dose: 15,
      temp: 92,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 8.1–11 · 460–560 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 8.1–11 · 460–560 μm)",
      grindMinUm: 460,
      grindMaxUm: 560,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "疊加 2 張紙濾紙過濾掉所有微細粉與多餘油脂，搭配 1:16 清爽比例，壓出如 Chemex 般透明清澈的藝伎／水洗風味。",
      summaryEn: "Two stacked paper filters remove oils and fines (15 g : 240 g at 92°C) for crystal-clear florals.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 8.1–11 · 460–560 μm，約 460–560 μm）。【正壓＋雙濾紙】15g 粉配 240g 水（1:16，92°C），下壓時力道放輕避免沖破濾紙邊緣。",
      steps: [
        { type: "悶蒸注水", sec: 20, water: 240, note: "【正壓雙濾紙】0:00 倒入 240g 熱水並插上活塞" },
        { type: "等待／斷水", sec: 85, water: 0, note: "靜置浸泡至 1:45，輕晃 1 次讓粉層下沉" },
        { type: "下壓", sec: 40, water: 0, note: "1:45–2:25 極輕柔緩慢下壓，展現透明茶感" }
      ]
    },
    {
      id: "aeropress-metal-filter",
      category: "aeropress",
      barista: "愛樂壓金屬濾網派",
      baristaEn: "Metal Filter AeroPress",
      title: "愛樂壓金屬濾網｜保留油脂飽滿口感法",
      titleEn: "AeroPress Metal Filter Full-Body",
      name: "愛樂壓｜金屬濾網醇厚法",
      badge: "豐富油脂綿密版",
      badgeEn: "Metal Filter Body",
      method: "愛樂壓",
      dripper: "AeroPress 愛樂壓",
      shape: "其他／不適用",
      material: "樹脂／塑膠",
      filter: "不鏽鋼金屬濾網",
      roast: "中焙",
      dose: 16,
      temp: 90,
      waterSource: "軟水",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 10–13 · 520–620 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 10–13 · 520–620 μm)",
      grindMinUm: 520,
      grindMaxUm: 620,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "搭配不鏽鋼金屬濾網保留完整咖啡油脂，研磨略調粗避免細粉穿網，喝出像法壓壺般厚實卻更乾淨的奶油口感。",
      summaryEn: "Using a stainless metal filter (16 g : 220 g at 90°C) retains natural coffee oils for rich, creamy body.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 10–13 · 520–620 μm，約 520–620 μm）。【倒壓＋金屬濾網】16g 粉配 220g 水（1:13.8，90°C），壓到底前留 1 公分減少細粉。",
      steps: [
        { type: "悶蒸注水", sec: 15, water: 220, note: "【倒壓】0:00 倒入 220g 90°C 熱水" },
        { type: "攪拌", sec: 10, water: 0, note: "輕攪 5 下後鎖上金屬濾網蓋" },
        { type: "等待／斷水", sec: 55, water: 0, note: "浸泡至 1:20 翻轉至杯上" },
        { type: "下壓", sec: 30, water: 0, note: "1:20–1:50 溫和下壓，聽到嘶聲即停" }
      ]
    },
    {
      id: "aeropress-2min-cold-brew",
      category: "aeropress",
      barista: "AeroPress 官方快萃冷泡",
      baristaEn: "AeroPress Official Cold Brew",
      title: "愛樂壓 2 分鐘快萃冷泡｜常溫攪拌冰鎮",
      titleEn: "AeroPress 2-Minute Rapid Cold Brew",
      name: "愛樂壓｜2 分鐘快萃冷泡",
      badge: "原廠 2 分鐘冷泡",
      badgeEn: "2-Min Cold Brew",
      method: "愛樂壓",
      dripper: "AeroPress 愛樂壓",
      shape: "其他／不適用",
      material: "樹脂／塑膠",
      filter: "AeroPress 紙濾紙",
      roast: "中焙",
      dose: 20,
      temp: 25,
      waterSource: "常溫過濾水 ＋ 冰塊 100g",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 8–10.1 · 440–540 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 8–10.1 · 440–540 μm)",
      grindMinUm: 440,
      grindMaxUm: 540,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "AeroPress 原廠人氣絕活：免等 12 小時！用常溫水持續攪拌 1 分鐘快速萃出零酸澀冷泡濃縮，加冰塊與冷水 2 分鐘立刻開喝。",
      summaryEn: "Official 2-minute AeroPress cold brew: briskly stir 20 g coffee in 100 g room-temp water, press over ice.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 8–10.1 · 440–540 μm，約 440–540 μm）。【正壓常溫快萃】20g 粉配 100g 常溫水持續攪拌 60 秒，壓入冰塊杯再補冷水。",
      steps: [
        { type: "悶蒸注水", sec: 15, water: 100, note: "【正壓】0:00 倒入 100g 常溫過濾水" },
        { type: "攪拌", sec: 60, water: 0, note: "持續均勻攪拌整整 60 秒加速冷萃" },
        { type: "下壓", sec: 30, water: 0, note: "1:15–1:45 穩定下壓萃出冷泡濃縮液" },
        { type: "後加冰塊", sec: 0, water: 100, note: "加入 100g 冰塊（可再視喜好補 80g 冰水或鮮奶）" }
      ]
    },
    {
      id: "switch-full-immersion",
      category: "hybrid",
      barista: "HARIO Switch 懶人派",
      baristaEn: "HARIO Switch Immersion",
      title: "HARIO Switch｜純浸泡 3 分鐘零失敗高甜法",
      titleEn: "HARIO Switch 3-Min Full Immersion",
      name: "HARIO Switch｜純浸泡 3 分鐘法",
      badge: "零技巧極致穩定",
      badgeEn: "Foolproof Immersion",
      method: "浸泡式",
      dripper: "HARIO Switch 02",
      shape: "浸泡／閥門式",
      material: "玻璃",
      filter: "V60 02 濾紙",
      roast: "淺焙",
      dose: 15,
      temp: 93,
      waterSource: "軟水",
      grindGuide: "中研磨（C5 Pro 刻度 C5 Pro 13 ～ 1圈1.2 · 620–740 μm）",
      grindGuideEn: "Medium (C5 Pro dial C5 Pro 13 to 1r 1.2 · 620–740 μm)",
      grindMinUm: 620,
      grindMaxUm: 740,
      grindLevel: "中研磨",
      grindLevelEn: "Medium",
      summary: "完全不吃控水技巧的 Switch 純浸泡法：關閥一次倒滿 240g 水浸泡至 2:15 開閥放流，每一杯都極度穩定香甜。",
      summaryEn: "Zero-technique full immersion on HARIO Switch: close valve, pour 240 g, steep to 2:15, then release.",
      notes: "【推薦研磨】中研磨（C5 Pro 刻度約 C5 Pro 13 ～ 1圈1.2 · 620–740 μm，約 620–740 μm）。15g 粉配 240g 水（1:16，93°C），2:15 開啟閥門，約 3:00 完成放流。",
      steps: [
        { type: "開關閥門", sec: 5, water: 0, note: "【關閉閥門】先確認 Switch 閥門為關閉狀態" },
        { type: "注水", sec: 20, water: 240, note: "【閥門關閉】0:05 一次倒入 240g 93°C 熱水並輕攪 2 下" },
        { type: "等待／斷水", sec: 110, water: 0, note: "【閥門關閉】靜置浸泡至 2:15" },
        { type: "開關閥門", sec: 5, water: 0, note: "【開啟閥門】2:15 打開閥門開始放流" },
        { type: "滴濾／等待完成", sec: 45, water: 0, note: "約 3:00 放流完成，溫潤甜美零失誤" }
      ]
    },
    {
      id: "switch-water-first",
      category: "hybrid",
      barista: "HARIO Switch 防堵派",
      baristaEn: "Water-First Switch",
      title: "HARIO Switch｜先水後粉防堵快速放流法",
      titleEn: "HARIO Switch Water-First Fast Drawdown",
      name: "HARIO Switch｜先水後粉防堵法",
      badge: "防細粉堵水神技",
      badgeEn: "Anti-Clog Switch",
      method: "浸泡式",
      dripper: "HARIO Switch 02",
      shape: "浸泡／閥門式",
      material: "玻璃",
      filter: "V60 02 濾紙",
      roast: "淺焙",
      dose: 15,
      temp: 93,
      waterSource: "軟水",
      grindGuide: "中研磨（C5 Pro 刻度 C5 Pro 12.1 ～ 1圈0.2 · 600–720 μm）",
      grindGuideEn: "Medium (C5 Pro dial C5 Pro 12.1 to 1r 0.2 · 600–720 μm)",
      grindMinUm: 600,
      grindMaxUm: 720,
      grindLevel: "中研磨",
      grindLevelEn: "Medium",
      summary: "遇到高細粉衣索比亞豆怕塞濾紙？關閥先倒 240g 熱水再倒咖啡粉輕壓浸濕，開閥放流速度比先粉後水快一倍且更乾淨！",
      summaryEn: "Water-first Switch method prevents fines from clogging the filter—faster drawdown and cleaner cups.",
      notes: "【推薦研磨】中研磨（C5 Pro 刻度約 C5 Pro 12.1 ～ 1圈0.2 · 600–720 μm，約 600–720 μm）。15g 粉配 240g 水（1:16，93°C），先關閥倒水再倒粉輕壓沉粉，2:00 開閥。",
      steps: [
        { type: "開關閥門", sec: 5, water: 0, note: "【關閉閥門】先關閉 Switch 閥門" },
        { type: "注水", sec: 15, water: 240, note: "【先水後粉】先倒入 240g 93°C 熱水，再倒入 15g 咖啡粉" },
        { type: "攪拌", sec: 10, water: 0, note: "以湯匙輕壓水面咖啡粉使其完全浸濕" },
        { type: "等待／斷水", sec: 90, water: 0, note: "【閥門關閉】靜置浸泡至 2:00" },
        { type: "開關閥門", sec: 5, water: 0, note: "【開啟閥門】2:00 開啟閥門快速放流" },
        { type: "滴濾／等待完成", sec: 35, water: 0, note: "約 2:40 順暢放流完成，乾淨零澀感" }
      ]
    },
    {
      id: "switch-dual-valve-3stage",
      category: "hybrid",
      barista: "HARIO Switch 混合派",
      baristaEn: "3-Stage Hybrid Switch",
      title: "HARIO Switch｜開→關→開三段層次混合法",
      titleEn: "HARIO Switch Open-Close-Open 3-Stage",
      name: "HARIO Switch｜開關開三段層次法",
      badge: "酸甜厚度全兼顧",
      badgeEn: "3-Stage Hybrid",
      method: "浸泡式",
      dripper: "HARIO Switch 02",
      shape: "浸泡／閥門式",
      material: "玻璃",
      filter: "V60 02 濾紙",
      roast: "淺焙",
      dose: 16,
      temp: 92,
      waterSource: "軟水",
      grindGuide: "中研磨（C5 Pro 刻度 C5 Pro 12.1 ～ 1圈0.2 · 600–720 μm）",
      grindGuideEn: "Medium (C5 Pro dial C5 Pro 12.1 to 1r 0.2 · 600–720 μm)",
      grindMinUm: 600,
      grindMaxUm: 720,
      grindLevel: "中研磨",
      grindLevelEn: "Medium",
      summary: "前段開閥悶蒸排氣、中段關閥浸泡鎖住飽滿甜度、尾段開閥手沖拉出明亮清爽尾韻，一壺喝到三段立體層次。",
      summaryEn: "Open-valve bloom, closed-valve immersion mid-phase, and open-valve finish (16 g : 256 g at 92°C).",
      notes: "【推薦研磨】中研磨（C5 Pro 刻度約 C5 Pro 12.1 ～ 1圈0.2 · 600–720 μm，約 600–720 μm）。16g 粉配 256g 水（1:16，92°C），中段浸泡 40 秒後開閥補尾水。",
      steps: [
        { type: "悶蒸注水", sec: 35, water: 46, note: "【閥門開啟】0:00 注入 46g 悶蒸 35 秒" },
        { type: "開關閥門", sec: 5, water: 0, note: "【關閉閥門】0:35 關閉閥門準備中段浸泡" },
        { type: "繞圈注水", sec: 20, water: 110, note: "【閥門關閉】0:40 注入 110g（累計 156g）" },
        { type: "等待／斷水", sec: 35, water: 0, note: "【閥門關閉】浸泡至 1:35 累積甜感" },
        { type: "開關閥門", sec: 5, water: 0, note: "【開啟閥門】1:35 開啟閥門放流" },
        { type: "中心注水", sec: 30, water: 100, note: "【閥門開啟】1:40 中心柔和注完 100g（累計 256g）" },
        { type: "滴濾／等待完成", sec: 35, water: 0, note: "約 2:45 完成滴濾，層次分明" }
      ]
    },
    {
      id: "switch-ole-kristian",
      category: "hybrid",
      barista: "Ole Kristian",
      baristaEn: "Ole Kristian",
      title: "Ole Kristian｜Switch 雙段溫控高甜法",
      titleEn: "Ole Kristian Switch Dual-Phase",
      name: "Ole Kristian｜Switch 雙段高甜法",
      badge: "北歐 Switch 名方",
      badgeEn: "Nordic Switch",
      method: "浸泡式",
      dripper: "HARIO Switch 02",
      shape: "浸泡／閥門式",
      material: "玻璃",
      filter: "V60 02 濾紙",
      roast: "淺焙",
      dose: 18,
      temp: 93,
      waterSource: "軟水",
      grindGuide: "中研磨（C5 Pro 刻度 C5 Pro 13 ～ 1圈1.2 · 620–740 μm）",
      grindGuideEn: "Medium (C5 Pro dial C5 Pro 13 to 1r 1.2 · 620–740 μm)",
      grindMinUm: 620,
      grindMaxUm: 740,
      grindLevel: "中研磨",
      grindLevelEn: "Medium",
      summary: "先關閥悶蒸 45 秒徹底鎖香排氣，再開閥滴濾中段、最後再關閥浸泡收尾，將北歐淺焙豆的甜度與果酸平衡到極致。",
      summaryEn: "Closed-valve bloom followed by open pour and brief immersion finish (18 g : 280 g at 93°C).",
      notes: "【推薦研磨】中研磨（C5 Pro 刻度約 C5 Pro 13 ～ 1圈1.2 · 620–740 μm，約 620–740 μm）。18g 粉配 280g 水（1:15.6，93°C），開關閥門節奏清晰，約 2:55 收杯。",
      steps: [
        { type: "開關閥門", sec: 5, water: 0, note: "【關閉閥門】先關閉閥門準備鎖香悶蒸" },
        { type: "悶蒸注水", sec: 40, water: 60, note: "【閥門關閉】注入 60g 浸泡式悶蒸 40 秒" },
        { type: "開關閥門", sec: 5, water: 0, note: "【開啟閥門】0:45 打開閥門放流悶蒸液" },
        { type: "繞圈注水", sec: 35, water: 120, note: "【閥門開啟】0:50 繞圈注水 120g（累計 180g）" },
        { type: "開關閥門", sec: 5, water: 0, note: "【關閉閥門】1:25 再次關閉閥門" },
        { type: "中心注水", sec: 20, water: 100, note: "【閥門關閉】1:30 注入最後 100g（累計 280g）" },
        { type: "等待／斷水", sec: 25, water: 0, note: "浸泡 25 秒至 2:15" },
        { type: "開關閥門", sec: 5, water: 0, note: "【開啟閥門】2:15 開啟閥門放流" },
        { type: "滴濾／等待完成", sec: 35, water: 0, note: "約 2:55 完成滴濾，香甜圓潤" }
      ]
    },
    {
      id: "clever-classic-steep",
      category: "hybrid",
      barista: "Clever 聰明濾杯經典",
      baristaEn: "Classic Clever Dripper",
      title: "Clever 聰明濾杯｜先粉後水經典 2:30 法",
      titleEn: "Clever Dripper Classic 2:30 Steep",
      name: "聰明濾杯｜經典 2:30 浸泡法",
      badge: "辦公室必備神杯",
      badgeEn: "Office Classic",
      method: "浸泡式",
      dripper: "Clever 聰明濾杯",
      shape: "浸泡／閥門式",
      material: "樹脂／塑膠",
      filter: "102 梯形濾紙",
      roast: "中焙",
      dose: 18,
      temp: 93,
      waterSource: "軟水",
      grindGuide: "中研磨（C5 Pro 刻度 C5 Pro 13.2 ～ 1圈2.1 · 640–760 μm）",
      grindGuideEn: "Medium (C5 Pro dial C5 Pro 13.2 to 1r 2.1 · 640–760 μm)",
      grindMinUm: 640,
      grindMaxUm: 760,
      grindLevel: "中研磨",
      grindLevelEn: "Medium",
      summary: "聰明濾杯最經典的 18g 辦公室／居家萬用法：倒滿 288g 蓋上杯蓋悶泡 2 分鐘，放上馬克杯自動開閥濾出零雜味好咖啡。",
      summaryEn: "Classic Clever Dripper recipe: 18 g : 288 g at 93°C, steep covered for 2 minutes, then place on mug to release.",
      notes: "【推薦研磨】中研磨（C5 Pro 刻度約 C5 Pro 13.2 ～ 1圈2.1 · 640–760 μm，約 640–760 μm）。18g 粉配 288g 水（1:16，93°C），放上分享壺或馬克杯即自動開啟底部閥門。",
      steps: [
        { type: "注水", sec: 20, water: 288, note: "0:00 一次倒入 288g 93°C 熱水，輕攪 2 下蓋上杯蓋" },
        { type: "等待／斷水", sec: 100, water: 0, note: "靜置浸泡至 2:00（1:30 可輕破渣一次）" },
        { type: "開關閥門", sec: 5, water: 0, note: "【開啟閥門】2:00 將聰明濾杯放上杯子開啟底部閥門" },
        { type: "滴濾／等待完成", sec: 45, water: 0, note: "約 2:50 放流完成，乾淨甜美" }
      ]
    },
    {
      id: "french-press-hoffmann",
      category: "hybrid",
      barista: "James Hoffmann",
      baristaEn: "James Hoffmann",
      title: "法式濾壓壺｜James Hoffmann 靜置零渣法",
      titleEn: "James Hoffmann Ultimate French Press",
      name: "James Hoffmann｜法壓壺零渣法",
      badge: "法壓壺天花板",
      badgeEn: "Ultimate French Press",
      method: "浸泡式",
      dripper: "法式濾壓壺 French Press",
      shape: "浸泡／閥門式",
      material: "玻璃",
      filter: "法壓壺金屬濾網",
      roast: "中淺焙",
      dose: 20,
      temp: 95,
      waterSource: "軟水",
      grindGuide: "中偏粗研磨（C5 Pro 刻度 C5 Pro 15.1 ～ 1圈3.1 · 680–800 μm）",
      grindGuideEn: "Medium to medium-coarse (C5 Pro dial C5 Pro 15.1 to 1r 3.1 · 680–800 μm)",
      grindMinUm: 680,
      grindMaxUm: 800,
      grindLevel: "中偏粗研磨",
      grindLevelEn: "Medium to medium-coarse",
      summary: "顛覆法壓壺總是一堆泥渣的印象：4 分鐘破渣撈泡後再靜置 5 分鐘讓細粉自然沉底，濾網只壓到液面即可倒出超乾淨醇厚咖啡！",
      summaryEn: "James Hoffmann’s iconic French Press method: 4-min steep, crust break & skim, 5-min settle, pour without plunging deep.",
      notes: "【推薦研磨】中偏粗研磨（C5 Pro 刻度約 C5 Pro 15.1 ～ 1圈3.1 · 680–800 μm，約 680–800 μm）。20g 粉配 330g 水（1:16.5，95°C），濾網只需停在液面正上方當濾網即可，不要壓到底部。",
      steps: [
        { type: "注水", sec: 20, water: 330, note: "0:00 倒入 330g 95°C 熱水充分浸潤" },
        { type: "等待／斷水", sec: 220, water: 0, note: "靜置浸泡至 4:00" },
        { type: "攪拌", sec: 20, water: 0, note: "4:00 用湯匙輕破表面咖啡渣，並撈除浮沫與表面粗渣" },
        { type: "等待／斷水", sec: 300, water: 0, note: "4:20–9:20 蓋上濾蓋靜置 5 分鐘讓細粉完全沉澱至壺底" },
        { type: "下壓", sec: 15, water: 0, note: "僅將濾網輕壓至剛好接觸液面即可，緩慢倒出零渣醇厚咖啡" }
      ]
    },
    {
      id: "switch-iced-flash",
      category: "iced",
      barista: "HARIO Switch 冰沖派",
      baristaEn: "Switch Iced Flash Brew",
      title: "HARIO Switch｜浸泡急冷冰手沖（高甜版）",
      titleEn: "HARIO Switch Immersion Iced Flash Brew",
      name: "HARIO Switch｜浸泡急冷冰手沖",
      badge: "濃甜不水冰手沖",
      badgeEn: "Sweet Iced Switch",
      method: "浸泡式",
      dripper: "HARIO Switch 02",
      shape: "浸泡／閥門式",
      material: "玻璃",
      filter: "V60 02 濾紙",
      roast: "淺焙",
      dose: 18,
      temp: 93,
      waterSource: "軟水 ＋ 冰塊 120g",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 10.1–14 · 540–650 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 10.1–14 · 540–650 μm)",
      grindMinUm: 540,
      grindMaxUm: 650,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "解決冰手沖容易太淡的痛點：利用 Switch 關閥浸泡拉高萃取濃度，再一口氣放流至 120g 冰塊上急冷鎖香，冰涼又飽滿！",
      summaryEn: "Full-bodied iced pour-over on HARIO Switch: steep 18 g : 160 g hot, release over 120 g ice.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 10.1–14 · 540–650 μm，約 540–650 μm）。18g 粉配 160g 熱水＋120g 下壺冰塊（總液量 280g），浸泡鎖甜不怕冰塊稀釋。",
      steps: [
        { type: "開關閥門", sec: 5, water: 0, note: "【關閉閥門】下壺先放 120g 冰塊，關閉 Switch 閥門" },
        { type: "悶蒸注水", sec: 35, water: 50, note: "【閥門關閉】0:05 注入 50g 悶蒸 35 秒" },
        { type: "繞圈注水", sec: 20, water: 110, note: "【閥門關閉】0:40 續注 110g（累計 160g）並輕攪 2 下" },
        { type: "等待／斷水", sec: 45, water: 0, note: "【閥門關閉】浸泡至 1:45 拉高甜感與濃度" },
        { type: "開關閥門", sec: 5, water: 0, note: "【開啟閥門】1:45 開啟閥門讓濃郁熱萃液直落冰塊" },
        { type: "滴濾／等待完成", sec: 40, water: 0, note: "約 2:30 放流完成，搖晃壺身瞬間冰鎮" },
        { type: "後加冰塊", sec: 0, water: 120, note: "確認下壺 120g 冰塊已充分冷卻咖啡液" }
      ]
    },
    {
      id: "v60-neo-iced-flash",
      category: "iced",
      barista: "HARIO V60 NEO 冰沖派",
      baristaEn: "V60 NEO Flash Brew",
      title: "HARIO V60 NEO｜15g 極速急冷花果冰沖",
      titleEn: "HARIO V60 NEO 15g Crisp Iced Brew",
      name: "HARIO V60 NEO｜15g 急冷冰手沖",
      badge: "V60 NEO 夏季冰沖",
      badgeEn: "V60 NEO Iced",
      method: "手沖",
      dripper: "HARIO V60 NEO 01",
      shape: "錐形",
      material: "樹脂／塑膠",
      filter: "V60 漂白濾紙",
      roast: "淺焙",
      dose: 15,
      temp: 93,
      waterSource: "軟水 ＋ 冰塊 100g",
      grindGuide: "細至中細研磨（C5 Pro 刻度 C5 Pro 9–11.2 · 480–580 μm）",
      grindGuideEn: "Fine to medium-fine (C5 Pro dial C5 Pro 9–11.2 · 480–580 μm)",
      grindMinUm: 480,
      grindMaxUm: 580,
      grindLevel: "細至中細研磨",
      grindLevelEn: "Fine to medium-fine",
      summary: "專為 V60 NEO 01 打造的單人冰手沖：15g 細粉配 150g 熱水三段精準萃取，滴落 100g 冰塊瞬間綻放清爽柑橘與白花香。",
      summaryEn: "Single-serve iced flash brew on V60 NEO 01: 15 g : 150 g hot poured onto 100 g ice.",
      notes: "【推薦研磨】細至中細研磨（C5 Pro 刻度約 C5 Pro 9–11.2 · 480–580 μm，約 480–580 μm）。15g 粉配 150g 熱水＋100g 下壺冰塊（總液量 250g，1:16.7）。",
      steps: [
        { type: "悶蒸注水", sec: 35, water: 40, note: "【下壺先放 100g 冰塊】0:00 注入 40g 悶蒸 35 秒" },
        { type: "繞圈注水", sec: 30, water: 60, note: "0:35 小圈繞注 60g（累計 100g）" },
        { type: "中心注水", sec: 25, water: 50, note: "1:05 中心慢注 50g（累計 150g）" },
        { type: "滴濾／等待完成", sec: 30, water: 0, note: "約 2:00 完成滴濾，搖勻冰鎮" },
        { type: "後加冰塊", sec: 0, water: 100, note: "確認下壺 100g 冰塊鎖住花果香氣" }
      ]
    },
    {
      id: "orea-iced-flash",
      category: "iced",
      barista: "OREA Iced Method",
      baristaEn: "OREA Flash Brew",
      title: "OREA V4｜平底急冷果汁感冰手沖",
      titleEn: "OREA V4 Juicy Flat-Bottom Iced",
      name: "OREA V4｜平底急冷果汁冰沖",
      badge: "平底冰手沖推薦",
      badgeEn: "Flat-Bottom Iced",
      method: "手沖",
      dripper: "OREA V4",
      shape: "平底",
      material: "樹脂／塑膠",
      filter: "OREA / Kalita 155 平底濾紙",
      roast: "淺焙",
      dose: 16,
      temp: 93,
      waterSource: "軟水 ＋ 冰塊 105g",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 10–13 · 520–620 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 10–13 · 520–620 μm)",
      grindMinUm: 520,
      grindMaxUm: 620,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "平底濾杯沖冰手沖特別有優勢：均勻萃取讓 155g 熱水帶出極高甜度，搭配 105g 冰塊喝起來就像冰鎮水果茶。",
      summaryEn: "Flat-bottom iced flash brew on OREA V4: 16 g : 155 g hot over 105 g ice for sweet, juicy refreshment.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 10–13 · 520–620 μm，約 520–620 μm）。16g 粉配 155g 熱水＋105g 冰塊（總液量 260g），四段小脈衝注水。",
      steps: [
        { type: "悶蒸注水", sec: 35, water: 40, note: "【下壺先放 105g 冰塊】0:00 注入 40g 悶蒸 35 秒" },
        { type: "繞圈注水", sec: 25, water: 40, note: "0:35 繞圈注水 40g（累計 80g）" },
        { type: "繞圈注水", sec: 25, water: 40, note: "1:00 繞圈注水 40g（累計 120g）" },
        { type: "中心注水", sec: 20, water: 35, note: "1:25 中心注完 35g（累計 155g）" },
        { type: "滴濾／等待完成", sec: 30, water: 0, note: "約 2:15 完成滴濾，搖晃降溫" },
        { type: "後加冰塊", sec: 0, water: 105, note: "下壺 105g 冰塊急冷鎖香" }
      ]
    },
    {
      id: "kurasu-iced-v60",
      category: "iced",
      barista: "Kurasu Kyoto（京都）",
      baristaEn: "Kurasu Kyoto",
      title: "京都 Kurasu｜日式清爽急冷冰手沖",
      titleEn: "Kurasu Kyoto Crisp Iced V60",
      name: "京都 Kurasu｜日式急冷冰手沖",
      badge: "京都門市夏季版",
      badgeEn: "Kurasu Summer Iced",
      method: "手沖",
      dripper: "HARIO V60 01",
      shape: "錐形",
      material: "陶瓷",
      filter: "V60 漂白濾紙",
      roast: "淺焙",
      dose: 16,
      temp: 92,
      waterSource: "軟水 ＋ 冰塊 100g",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 9.1–12.1 · 500–600 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 9.1–12.1 · 500–600 μm)",
      grindMinUm: 500,
      grindMaxUm: 600,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "京都 Kurasu 夏季門市公開的單杯急冷配方：16g 粉以 140g 熱水三段精準萃取，滴入 100g 冰塊後乾淨爽口、甜韻悠長。",
      summaryEn: "Kurasu Kyoto’s summer iced V60: 16 g : 140 g hot across three clean pours onto 100 g ice.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 9.1–12.1 · 500–600 μm，約 500–600 μm）。16g 粉配 140g 熱水＋100g 冰塊（總液量 240g，1:15）。",
      steps: [
        { type: "悶蒸注水", sec: 35, water: 40, note: "【下壺先放 100g 冰塊】0:00 注入 40g 悶蒸 35 秒" },
        { type: "繞圈注水", sec: 30, water: 50, note: "0:35 繞圈注水 50g（累計 90g）" },
        { type: "中心注水", sec: 30, water: 50, note: "1:05 中心柔和注完 50g（累計 140g）" },
        { type: "滴濾／等待完成", sec: 30, water: 0, note: "約 2:05 滴濾完成，搖勻即飲" },
        { type: "後加冰塊", sec: 0, water: 100, note: "確認下壺 100g 冰塊充分冰鎮" }
      ]
    },
    {
      id: "phin-black-iced",
      category: "iced",
      barista: "越式經典黑冰咖啡",
      baristaEn: "Vietnamese Cà Phê Đá",
      title: "越式滴濾壺 Phin｜純黑冰咖啡（Cà Phê Đá）",
      titleEn: "Vietnamese Phin Iced Black (Ca Phe Da)",
      name: "越式 Phin｜純黑冰咖啡（Cà Phê Đá）",
      badge: "西貢街頭純黑版",
      badgeEn: "Saigon Black Iced",
      method: "越南滴濾壺",
      dripper: "越南滴濾壺 Phin",
      shape: "平底",
      material: "金屬",
      filter: "金屬壓片濾網",
      roast: "深焙",
      dose: 20,
      temp: 94,
      waterSource: "軟水 ＋ 冰塊 120g",
      grindGuide: "中細研磨（C5 Pro 刻度 C5 Pro 9.1–12.1 · 500–600 μm）",
      grindGuideEn: "Medium-fine (C5 Pro dial C5 Pro 9.1–12.1 · 500–600 μm)",
      grindMinUm: 500,
      grindMaxUm: 600,
      grindLevel: "中細研磨",
      grindLevelEn: "Medium-fine",
      summary: "不加煉乳的西貢街頭純黑冰咖啡：20g 中深～深焙粉緩慢滴濾 4 分鐘萃出濃郁黑巧克力精華，倒入滿滿冰塊杯裡提神又醇香。",
      summaryEn: "Unsweetened Saigon iced black coffee (Cà Phê Đá): slow 4-min Phin drip poured over 120 g ice.",
      notes: "【推薦研磨】中細研磨（C5 Pro 刻度約 C5 Pro 9.1–12.1 · 500–600 μm，約 500–600 μm）。20g 粉配 90g 熱水，滴濾速率約每秒 1 滴，總時間 4–5 分鐘後倒入冰塊杯。",
      steps: [
        { type: "悶蒸注水", sec: 40, water: 25, note: "0:00 輕放壓片，倒入 25g 94°C 熱水悶蒸 40 秒" },
        { type: "注水", sec: 15, water: 65, note: "0:40 補滿 65g（累計 90g）並蓋上壺蓋保溫" },
        { type: "滴濾／等待完成", sec: 220, water: 0, note: "靜待緩慢滴濾約 4:30 完成濃郁萃取" },
        { type: "後加冰塊", sec: 0, water: 120, note: "將濃郁咖啡液倒入裝滿 120g 冰塊的杯中拌勻" }
      ]
    },
      {
        "id": "drink-espresso-tonic-aeropress",
        "category": "drinks",
        "drinkGroup": "fruit",
        "source": "AeroPress Official (aeropress.com)",
        "barista": "AeroPress 官方",
        "baristaEn": "AeroPress Official",
        "title": "經典通寧氣泡冰咖啡（Espresso Tonic）",
        "titleEn": "Classic Espresso Tonic (AeroPress Official)",
        "name": "AeroPress｜通寧氣泡冰咖啡",
        "badge": "官方氣泡特調",
        "badgeEn": "Official Tonic Drink",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 雙層濾紙（建議控流蓋）",
        "roast": "中焙",
        "dose": 18,
        "temp": 95,
        "waterSource": "軟水 ＋ 冰鎮通寧水 120g ＋ 柑橘角",
        "grindGuide": "細研磨（C5 Pro 刻度 5–7.1）",
        "grindGuideEn": "Fine (C5 Pro dial 5–7.1)",
        "grindMinUm": 320,
        "grindMaxUm": 420,
        "grindLevel": "細研磨",
        "grindLevelEn": "Fine",
        "summary": "AeroPress 官方通寧咖啡：18g 細粉配 54g 95°C 熱水（1:3）搭配雙層濾紙與控流蓋萃出濃郁基底，緩慢浮於冰塊與通寧水上，可依喜好擠入萊姆、檸檬、柳橙或葡萄柚角。",
        "summaryEn": "Official AeroPress Espresso Tonic: 18 g fine roast with 54 g water at 95°C (1:3), floated gently over chilled tonic water and ice with a lime, lemon, orange, or grapefruit twist.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 5–7.1，約 320–420 μm）。原食譜搭 10–12 oz 通寧水；居家 300ml 杯建議先抓 120–150g 通寧水最平衡。淺中焙果香豆搭奎寧微苦最清爽，避免深焙焦苦堆疊。倒咖啡液時沿湯匙背面緩慢導流可做出分層。【資料來源】AeroPress Official (aeropress.com)",
        "drinkIngredients": [
          {
            "name": "冰鎮通寧水",
            "nameEn": "Chilled tonic water",
            "amount": 120,
            "unit": "g",
            "note": "可依杯型增至 150g",
            "noteEn": "up to 150g for taller glasses"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 100,
            "unit": "g"
          },
          {
            "name": "萊姆／檸檬／柳橙角",
            "nameEn": "Lime, lemon, or orange wedge",
            "amount": 0,
            "unit": "",
            "note": "1 角輕擠提香",
            "noteEn": "1 wedge, gently squeezed"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 10,
            "water": 54,
            "note": "【控流蓋＋雙層濾紙】倒入 54g 95°C 熱水（1:3 極濃比例）"
          },
          {
            "type": "攪拌",
            "sec": 10,
            "water": 0,
            "note": "快速攪拌 10 下確保粉層完全濕潤"
          },
          {
            "type": "等待／斷水",
            "sec": 35,
            "water": 0,
            "note": "靜置浸泡至總時間 0:45 建立醇厚度"
          },
          {
            "type": "下壓",
            "sec": 20,
            "water": 0,
            "note": "穩定壓入小量杯取得濃郁咖啡液（約 35g）"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 100,
            "note": "高杯裝滿 100g 冰塊與 120g 冰通寧水，沿湯匙背緩緩浮上咖啡液與柑橘角"
          }
        ]
      },
      {
        "id": "drink-sicilian-lemon-aeropress",
        "category": "drinks",
        "drinkGroup": "fruit",
        "source": "順風咖啡 / 樹人咖啡 / InsingerKaffee",
        "barista": "順風咖啡 / 樹人咖啡",
        "baristaEn": "Shunfeng Coffee / Treeman TW",
        "title": "經典西西里檸檬冰咖啡（愛樂壓濃萃）",
        "titleEn": "Sicilian Lemon Iced Coffee (AeroPress Concentrate)",
        "name": "愛樂壓｜西西里檸檬冰咖啡",
        "badge": "台灣咖啡館經典",
        "badgeEn": "Sicilian Lemon Classic",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "中淺焙",
        "dose": 18,
        "temp": 89,
        "waterSource": "軟水 ＋ 新鮮檸檬汁 20g ＋ 糖漿 20g",
        "grindGuide": "細研磨（C5 Pro 刻度 5.2–8.1）",
        "grindGuideEn": "Fine (C5 Pro dial 5.2–8.1)",
        "grindMinUm": 350,
        "grindMaxUm": 450,
        "grindLevel": "細研磨",
        "grindLevelEn": "Fine",
        "summary": "台灣實測經典黃金三角比例：18g 柑橘調中淺焙細磨搭配 75g 89°C 熱水反壓出類濃縮液，結合 20g 現榨檸檬汁與 20g 糖漿（減糖可改 10–12g），酸甜清爽不稀水。",
        "summaryEn": "Taiwanese café favorite built for no-espresso setups: 18 g fine roast with 75 g water at 89°C pressed over 20 g fresh lemon juice, 20 g simple syrup (reduce to 10–12 g for less sweet), and ice.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 5.2–8.1，約 350–450 μm）。榨檸檬時切忌用力擠壓外皮，避免精油過多產生苦澀感。糖漿可用蜂蜜替換；追求微糖建議減為 10–12g。可把冰水換成 80–100g 氣泡水升級氣泡版。【資料來源】順風咖啡 / 樹人咖啡 / InsingerKaffee",
        "drinkIngredients": [
          {
            "name": "新鮮檸檬汁（綠／黃各半尤佳）",
            "nameEn": "Fresh lemon juice",
            "amount": 20,
            "unit": "g"
          },
          {
            "name": "糖漿（1:1）或蜂蜜",
            "nameEn": "Simple syrup or honey",
            "amount": 15,
            "unit": "g",
            "note": "標準 20g／減糖 10g",
            "noteEn": "20g classic / 10g light sweet"
          },
          {
            "name": "冰水（或無糖氣泡水）",
            "nameEn": "Cold water (or sparkling water)",
            "amount": 60,
            "unit": "g"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 100,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 10,
            "water": 75,
            "note": "【反壓法】以 89°C 熱水倒入 75g（1:4.2 濃萃）"
          },
          {
            "type": "攪拌",
            "sec": 20,
            "water": 0,
            "note": "充分攪拌 20 秒釋放明亮柑橘果酸與甜感"
          },
          {
            "type": "等待／斷水",
            "sec": 20,
            "water": 0,
            "note": "鎖緊濕濾紙蓋並排氣準備翻轉"
          },
          {
            "type": "下壓",
            "sec": 25,
            "water": 0,
            "note": "翻轉均勻下壓出約 45–50g 濃郁咖啡液"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 100,
            "note": "杯底先拌勻 20g 檸檬汁＋15g 糖漿，填滿 100g 冰塊與冰水後緩倒咖啡液分層"
          }
        ]
      },
      {
        "id": "drink-sicilian-lemon-pourover",
        "category": "drinks",
        "drinkGroup": "fruit",
        "source": "順風咖啡 / GirlStyle 台灣",
        "barista": "順風咖啡",
        "baristaEn": "Shunfeng Coffee",
        "title": "西西里檸檬氣泡冰咖啡（手沖急冷高濃度）",
        "titleEn": "Sparkling Sicilian Lemon Coffee (Flash Pour-Over)",
        "name": "手沖急冷｜西西里檸檬氣泡咖啡",
        "badge": "超商人氣升級版",
        "badgeEn": "Sparkling Sicilian",
        "method": "手沖",
        "dripper": "HARIO V60 02",
        "shape": "錐形",
        "material": "樹脂／塑膠",
        "filter": "V60 漂白濾紙",
        "roast": "淺焙",
        "dose": 22,
        "temp": 92,
        "waterSource": "軟水 ＋ 檸檬汁 20g ＋ 氣泡水 100g",
        "grindGuide": "中細研磨（C5 Pro 刻度 9–11.2）",
        "grindGuideEn": "Medium-fine (C5 Pro dial 9–11.2)",
        "grindMinUm": 480,
        "grindMaxUm": 580,
        "grindLevel": "中細研磨",
        "grindLevelEn": "Medium-fine",
        "summary": "免愛樂壓、免義式機也能做出濃郁西西里氣泡：採 22g 粉對 120g 熱水的高粉水比直滴 100g 冰塊鎖香，再與 20g 檸檬汁、15g 糖漿與 100g 無糖氣泡水層層結合。",
        "summaryEn": "Flash-chilled concentrated pour-over Sicilian fizz: 22 g bright washed coffee brewed with 120 g water over 100 g ice, layered with 20 g lemon juice, syrup, and 100 g sparkling water.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 9–11.2，約 480–580 μm）。切勿用 1:15 一般手沖比例做西西里，否則加檸檬與氣泡會稀如檸檬水。推薦水洗衣索比亞，花香柑橘與檸檬最合拍。糖漿採微糖 15g，無糖愛好者可減至 5–10g。【資料來源】順風咖啡 / GirlStyle 台灣",
        "drinkIngredients": [
          {
            "name": "新鮮檸檬汁",
            "nameEn": "Fresh lemon juice",
            "amount": 20,
            "unit": "g"
          },
          {
            "name": "糖漿（1:1）或蜂蜜",
            "nameEn": "Simple syrup or honey",
            "amount": 15,
            "unit": "g",
            "note": "經典 20g／微糖 10g",
            "noteEn": "20g classic / 10g light sweet"
          },
          {
            "name": "冰鎮無糖氣泡水",
            "nameEn": "Chilled sparkling water",
            "amount": 100,
            "unit": "g"
          },
          {
            "name": "冰塊（急冷下壺用）",
            "nameEn": "Ice cubes (for flash chill)",
            "amount": 100,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "悶蒸注水",
            "sec": 30,
            "water": 35,
            "note": "【下壺預放 100g 冰塊】0:00 注入 35g 92°C 熱水悶蒸"
          },
          {
            "type": "繞圈注水",
            "sec": 20,
            "water": 45,
            "note": "0:30 柔和繞圈注水 45g（累計 80g）"
          },
          {
            "type": "等待／斷水",
            "sec": 10,
            "water": 0,
            "note": "略等粉床下降約一半"
          },
          {
            "type": "中心注水",
            "sec": 20,
            "water": 40,
            "note": "1:00 注入最後 40g（累計 120g）"
          },
          {
            "type": "滴濾／等待完成",
            "sec": 35,
            "water": 0,
            "note": "約 1:45–1:55 完成急冷濃萃"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 100,
            "note": "另杯拌勻 20g 檸檬汁＋15g 糖漿，倒 100g 冰氣泡水與急冷咖啡液 120g 即成"
          }
        ]
      },
      {
        "id": "drink-lemon-iced-aeropress",
        "category": "drinks",
        "drinkGroup": "fruit",
        "source": "AeroPress Official (aeropress.com)",
        "barista": "AeroPress 官方",
        "baristaEn": "AeroPress Official",
        "title": "鮮檸檬皮屑急冷冰愛樂壓（Lemon Iced AeroPress）",
        "titleEn": "Lemon Iced AeroPress (Official)",
        "name": "AeroPress｜鮮檸檬急冷冰萃",
        "badge": "官方無糖果香",
        "badgeEn": "Official Citrus Brew",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 雙層濾紙",
        "roast": "淺焙",
        "dose": 20,
        "temp": 99,
        "waterSource": "軟水 ＋ 新鮮檸檬片與皮屑 ＋ 冰塊 100g",
        "grindGuide": "中細研磨（C5 Pro 刻度 8.1–10.2）",
        "grindGuideEn": "Medium-fine (C5 Pro dial 8.1–10.2)",
        "grindMinUm": 450,
        "grindMaxUm": 550,
        "grindLevel": "中細研磨",
        "grindLevelEn": "Medium-fine",
        "summary": "AeroPress 官方零糖鮮萃配方：把半顆檸檬皮屑直接撒在咖啡粉上、濾紙上方鋪一片薄檸檬片，用 99°C 熱水萃出並直壓在 100g 冰塊上，柑橘精油香氣極為乾淨立體。",
        "summaryEn": "Official AeroPress Lemon Iced brew: zest half a lemon onto the grounds and place a thin lemon slice on the paper filter, then press a 20 g : 200 g brew directly over 100 g ice.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 8.1–10.2，約 450–550 μm）。本款不加糖即可呈現明亮清爽的天然檸檬香氣。刨檸檬皮屑時只取黃／綠表皮，避開白色中果皮以免苦澀。推薦搭配肯亞或水洗衣索比亞淺焙豆。【資料來源】AeroPress Official (aeropress.com)",
        "drinkIngredients": [
          {
            "name": "冰塊（建議大冰塊）",
            "nameEn": "Ice cubes (large cube preferred)",
            "amount": 100,
            "unit": "g"
          },
          {
            "name": "新鮮檸檬薄片",
            "nameEn": "Thin fresh lemon slice",
            "amount": 0,
            "unit": "",
            "note": "1 片墊在濾紙上",
            "noteEn": "1 slice placed on filter"
          },
          {
            "name": "新鮮檸檬皮屑",
            "nameEn": "Fresh lemon zest",
            "amount": 0,
            "unit": "",
            "note": "半顆撒在粉面",
            "noteEn": "zest of ½ lemon on grounds"
          }
        ],
        "steps": [
          {
            "type": "悶蒸注水",
            "sec": 15,
            "water": 60,
            "note": "濾蓋鋪濕濾紙＋薄檸檬片；粉面撒檸檬皮屑，0:00 倒入 60g 99°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 10,
            "water": 0,
            "note": "輕柔攪拌 10 下帶出柑橘精油香氣"
          },
          {
            "type": "注水",
            "sec": 15,
            "water": 140,
            "note": "續注 140g 熱水（累計 200g）"
          },
          {
            "type": "等待／斷水",
            "sec": 50,
            "water": 0,
            "note": "插活塞防漏，浸泡至 1:30"
          },
          {
            "type": "下壓",
            "sec": 30,
            "water": 0,
            "note": "穩定慢壓直入預放 100g 冰塊的分享壺中"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 100,
            "note": "確認壺內 100g 冰塊充分降溫，輕搖即可享用"
          }
        ]
      },
      {
        "id": "drink-coffee-lemonade-aeropress",
        "category": "drinks",
        "drinkGroup": "fruit",
        "source": "AeroPress Official (aeropress.com)",
        "barista": "AeroPress 官方",
        "baristaEn": "AeroPress Official",
        "title": "經典咖啡檸檬水（Coffee Lemonade）",
        "titleEn": "AeroPress Coffee Lemonade (Official)",
        "name": "AeroPress｜咖啡檸檬水",
        "badge": "官方夏日特調",
        "badgeEn": "Official Summer Drink",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "中淺焙",
        "dose": 18,
        "temp": 93,
        "waterSource": "軟水 ＋ 現榨檸檬汁 60g ＋ 糖 25g",
        "grindGuide": "中細研磨（C5 Pro 刻度 8.1–10.2）",
        "grindGuideEn": "Medium-fine (C5 Pro dial 8.1–10.2)",
        "grindMinUm": 450,
        "grindMaxUm": 550,
        "grindLevel": "中細研磨",
        "grindLevelEn": "Medium-fine",
        "summary": "AeroPress 官方版咖啡檸檬水：18g 粉配 160g 93°C 熱水浸泡 2 分鐘緩壓出醇厚基底，倒入由 60g 新鮮檸檬汁、25g 糖與 60g 溫水調成的冰鎮檸檬汁分層飲用。",
        "summaryEn": "Official AeroPress Coffee Lemonade: 18 g : 160 g steeped 2 min and pressed slowly over homemade lemonade (60 g lemon juice, 25 g sugar dissolved in 60 g warm water) and ice.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 8.1–10.2，約 450–550 μm）。原食譜為歐美經典酸甜比（60g 檸檬汁＋25g 糖），偏好台灣微糖口感可將砂糖調整為 15g，或改用蜂蜜水。略放涼 2–3 分鐘再倒上冰檸檬汁，分層更漂亮且冰塊不易融化。【資料來源】AeroPress Official (aeropress.com)",
        "drinkIngredients": [
          {
            "name": "新鮮檸檬汁",
            "nameEn": "Fresh lemon juice",
            "amount": 60,
            "unit": "g"
          },
          {
            "name": "砂糖（微糖可改 15g）",
            "nameEn": "Sugar (15g for lighter sweetness)",
            "amount": 25,
            "unit": "g"
          },
          {
            "name": "溫水（融糖用）",
            "nameEn": "Warm water (to dissolve sugar)",
            "amount": 60,
            "unit": "g"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 120,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 15,
            "water": 160,
            "note": "0:00 注入 160g 93°C 熱水浸潤咖啡粉"
          },
          {
            "type": "攪拌",
            "sec": 10,
            "water": 0,
            "note": "柔和攪拌 10 秒確保無結塊"
          },
          {
            "type": "等待／斷水",
            "sec": 95,
            "water": 0,
            "note": "靜置浸泡滿 2:00 累積完整甜感"
          },
          {
            "type": "下壓",
            "sec": 45,
            "water": 0,
            "note": "緩慢下壓 45 秒取得醇厚咖啡液，略放涼備用"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 120,
            "note": "高杯放 120g 冰塊與調好的檸檬糖水，緩倒咖啡液分層後拌勻"
          }
        ]
      },
      {
        "id": "drink-orange-iced-aeropress",
        "category": "drinks",
        "drinkGroup": "fruit",
        "source": "Pull & Pour Coffee / AeroPrecipe",
        "barista": "Pull & Pour Coffee",
        "baristaEn": "Pull & Pour Coffee",
        "title": "鮮橙片急冷冰愛樂壓（Orange Iced AeroPress）",
        "titleEn": "Orange-Infused Iced AeroPress",
        "name": "Pull & Pour｜橙片急冷冰愛樂壓",
        "badge": "柑橘精油急冷",
        "badgeEn": "Citrus-Infused Iced",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "淺焙",
        "dose": 20,
        "temp": 92,
        "waterSource": "軟水 ＋ 鮮橙片 ＋ 冰塊 130g",
        "grindGuide": "中細研磨（C5 Pro 刻度 8.1–10.2）",
        "grindGuideEn": "Medium-fine (C5 Pro dial 8.1–10.2)",
        "grindMinUm": 450,
        "grindMaxUm": 550,
        "grindLevel": "中細研磨",
        "grindLevelEn": "Medium-fine",
        "summary": "在濕濾紙上墊一片薄柳橙片，讓熱萃咖啡穿過橙片帶著淡淡柑橘皮油香直壓冰塊；最後再擠 1–2 茶匙鮮榨橙汁提味，無須加糖就清甜迷人。",
        "summaryEn": "Place a thin fresh orange slice directly over the paper filter, brew 20 g : 150 g in two pours, and press onto 130 g ice; finish with a small squeeze of fresh orange juice.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 8.1–10.2，約 450–550 μm）。原食譜建議搭配淺中焙果香豆，50g 悶蒸攪拌 10 次後於 0:30 補注 100g，1:30 起緩壓至裝冰塊杯中。適合不愛重甜的柑橘咖啡入門者。【資料來源】Pull & Pour Coffee / AeroPrecipe",
        "drinkIngredients": [
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 130,
            "unit": "g"
          },
          {
            "name": "新鮮柳橙汁（提味用）",
            "nameEn": "Fresh orange juice (splash)",
            "amount": 10,
            "unit": "g",
            "note": "約 1–2 茶匙，可依口味增減",
            "noteEn": "1–2 tsp to taste"
          },
          {
            "name": "柳橙薄片",
            "nameEn": "Thin orange slice",
            "amount": 0,
            "unit": "",
            "note": "1 片墊濾紙上＋裝飾",
            "noteEn": "1 slice on filter + garnish"
          }
        ],
        "steps": [
          {
            "type": "悶蒸注水",
            "sec": 10,
            "water": 50,
            "note": "濾紙上放薄柳橙片，0:00 倒入 50g 92°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 10,
            "water": 0,
            "note": "快速攪拌 10 下"
          },
          {
            "type": "等待／斷水",
            "sec": 10,
            "water": 0,
            "note": "靜置悶蒸至 0:30"
          },
          {
            "type": "注水",
            "sec": 15,
            "water": 100,
            "note": "0:30 續注 100g（累計 150g）並輕拌勻"
          },
          {
            "type": "等待／斷水",
            "sec": 45,
            "water": 0,
            "note": "插活塞靜置浸泡至 1:30"
          },
          {
            "type": "下壓",
            "sec": 30,
            "water": 0,
            "note": "1:30 起緩壓直入裝有 130g 冰塊的玻璃杯"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 130,
            "note": "拌入 10g 新鮮柳橙汁與橙片裝飾即成"
          }
        ]
      },
      {
        "id": "drink-orange-freshpresso",
        "category": "drinks",
        "drinkGroup": "fruit",
        "source": "The Barn Berlin / Brewcasso",
        "barista": "The Barn Berlin",
        "baristaEn": "The Barn Berlin",
        "title": "鮮榨柳橙冰美式（Orange Freshpresso）",
        "titleEn": "Iced Orange Americano (Orange Freshpresso)",
        "name": "The Barn｜鮮榨柳橙冰美式",
        "badge": "人氣果汁美式",
        "badgeEn": "Orange Americano",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "中淺焙",
        "dose": 18,
        "temp": 92,
        "waterSource": "軟水 ＋ 冰鮮榨柳橙汁 140g ＋ 冰塊 100g",
        "grindGuide": "細研磨（C5 Pro 刻度 6–8.1）",
        "grindGuideEn": "Fine (C5 Pro dial 6–8.1)",
        "grindMinUm": 360,
        "grindMaxUm": 460,
        "grindLevel": "細研磨",
        "grindLevelEn": "Fine",
        "summary": "歐洲精品館爆紅的橘子冰美式居家版：18g 中淺焙配 100g 水壓出飽滿濃萃，緩慢倒在 140g 冰鎮 100% 鮮榨柳橙汁與冰塊上，免加糖就擁有自然甜酸層次。",
        "summaryEn": "Crisp café-style Orange Americano without espresso gear: press an 18 g : 100 g AeroPress concentrate slowly over 140 g chilled 100% fresh orange juice and ice.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 6–8.1，約 360–460 μm）。建議使用無加糖鮮榨或 NFC 柳橙汁（濃縮還原汁偏甜易蓋掉咖啡花香）。倒咖啡液時沿湯匙背導流可呈現金黃與深棕的絕美雙層漸層。【資料來源】The Barn Berlin / Brewcasso",
        "drinkIngredients": [
          {
            "name": "冰鎮 100% 鮮榨柳橙汁",
            "nameEn": "Chilled fresh orange juice",
            "amount": 140,
            "unit": "g"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 100,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 12,
            "water": 100,
            "note": "【反壓法或控流蓋】倒入 100g 92°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 15,
            "water": 0,
            "note": "前後攪拌 15 秒充分萃取柑橘與焦糖甜"
          },
          {
            "type": "等待／斷水",
            "sec": 33,
            "water": 0,
            "note": "浸泡至 1:00 準備下壓"
          },
          {
            "type": "下壓",
            "sec": 30,
            "water": 0,
            "note": "穩定慢壓取得約 70g 濃萃，略放涼 1 分鐘"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 100,
            "note": "高杯裝 100g 冰塊與 140g 冰柳橙汁，沿匙背緩倒咖啡液分層"
          }
        ]
      },
      {
        "id": "drink-grapefruit-tonic-aeropress",
        "category": "drinks",
        "drinkGroup": "fruit",
        "source": "r/AeroPress / The Double Strainer",
        "barista": "The Double Strainer / r/AeroPress",
        "baristaEn": "The Double Strainer / r/AeroPress",
        "title": "葡萄柚蜂蜜通寧氣泡咖啡",
        "titleEn": "Pink Grapefruit Honey Espresso Tonic",
        "name": "愛樂壓｜葡萄柚蜂蜜通寧",
        "badge": "苦甜氣泡調飲",
        "badgeEn": "Grapefruit Tonic",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "淺焙",
        "dose": 20,
        "temp": 92,
        "waterSource": "軟水 ＋ 粉紅葡萄柚汁 56g ＋ 蜂蜜糖漿 15g ＋ 通寧水 180g",
        "grindGuide": "細研磨（C5 Pro 刻度 5.2–8.1）",
        "grindGuideEn": "Fine (C5 Pro dial 5.2–8.1)",
        "grindMinUm": 350,
        "grindMaxUm": 450,
        "grindLevel": "細研磨",
        "grindLevelEn": "Fine",
        "summary": "20g 果香淺焙配 56g 熱水反壓浸泡 2 分鐘取得極濃精華，搭配 56g 新鮮葡萄柚汁、15g 蜂蜜糖漿與冰鎮通寧水，微苦葡萄柚與奎寧層次極為迷人。",
        "summaryEn": "20 g bright light roast inverted with 56 g water for 2 minutes, floated over 56 g pink grapefruit juice, 15 g honey syrup, ice, and 180 g chilled tonic water.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 5.2–8.1，約 350–450 μm）。葡萄柚本身帶微苦，蜂蜜糖漿 15g 能漂亮圓潤化酸苦感；偏好俐落微甜可減至 8–10g。可另搭一小枝迷迭香輕拍釋放木質草本香。【資料來源】r/AeroPress / The Double Strainer",
        "drinkIngredients": [
          {
            "name": "新鮮粉紅葡萄柚汁",
            "nameEn": "Fresh pink grapefruit juice",
            "amount": 56,
            "unit": "g"
          },
          {
            "name": "蜂蜜糖漿（2:1 蜂蜜：水）",
            "nameEn": "Honey simple syrup",
            "amount": 15,
            "unit": "g",
            "note": "減糖可改 8g",
            "noteEn": "use 8g for less sweet"
          },
          {
            "name": "冰鎮通寧水",
            "nameEn": "Chilled tonic water",
            "amount": 180,
            "unit": "g"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 100,
            "unit": "g"
          },
          {
            "name": "迷迭香／葡萄柚皮",
            "nameEn": "Rosemary / grapefruit peel",
            "amount": 0,
            "unit": "",
            "note": "選填裝飾",
            "noteEn": "optional garnish"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 15,
            "water": 56,
            "note": "【反壓法】倒入 56g 92°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 15,
            "water": 0,
            "note": "用力攪拌 15 秒避免粉塊乾結"
          },
          {
            "type": "等待／斷水",
            "sec": 90,
            "water": 0,
            "note": "蓋濾紙蓋浸泡至總時間 2:00"
          },
          {
            "type": "下壓",
            "sec": 30,
            "water": 0,
            "note": "翻轉用力下壓 30 秒榨出極濃咖啡液"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 100,
            "note": "高杯依序放 100g 冰塊、56g 葡萄柚汁、15g 蜂蜜糖漿與 180g 通寧水，最後浮上咖啡液"
          }
        ]
      },
      {
        "id": "drink-elderflower-tonic",
        "category": "drinks",
        "drinkGroup": "fruit",
        "source": "Morgan Drinks Coffee / Syra Coffee",
        "barista": "Morgan Drinks Coffee",
        "baristaEn": "Morgan Drinks Coffee",
        "title": "接骨木花通寧氣泡咖啡",
        "titleEn": "Elderflower Espresso Tonic",
        "name": "愛樂壓｜接骨木花通寧咖啡",
        "badge": "花香派氣泡特調",
        "badgeEn": "Floral Tonic Mocktail",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 雙層濾紙",
        "roast": "淺焙",
        "dose": 18,
        "temp": 93,
        "waterSource": "軟水 ＋ 接骨木花糖漿 12g ＋ 通寧水 150g",
        "grindGuide": "細研磨（C5 Pro 刻度 5.2–8.1）",
        "grindGuideEn": "Fine (C5 Pro dial 5.2–8.1)",
        "grindMinUm": 350,
        "grindMaxUm": 450,
        "grindLevel": "細研磨",
        "grindLevelEn": "Fine",
        "summary": "靈感來自咖啡師圈廣受歡迎的接骨木花湯力：花香型水洗淺焙豆用愛樂壓 1:3.3 濃萃，搭 12g 接骨木花濃縮糖漿與 150g 冰通寧水，喝起來宛如高級無酒精香檳調飲。",
        "summaryEn": "Floral café mocktail inspired by Morgan Drinks Coffee & Syra: 18 g : 60 g bright floral AeroPress concentrate floated over 12 g elderflower cordial, ice, and 150 g chilled tonic.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 5.2–8.1，約 350–450 μm）。亦可用市售接骨木花風味通寧水（150g）直接省略糖漿，更清爽低糖。推薦搭水洗衣索比亞耶加雪菲，白花香與接骨木花完美疊加。【資料來源】Morgan Drinks Coffee / Syra Coffee",
        "drinkIngredients": [
          {
            "name": "接骨木花濃縮糖漿",
            "nameEn": "Elderflower cordial / syrup",
            "amount": 12,
            "unit": "g",
            "note": "用花香通寧水可省略",
            "noteEn": "omit if using elderflower tonic"
          },
          {
            "name": "冰鎮通寧水",
            "nameEn": "Chilled tonic water",
            "amount": 150,
            "unit": "g"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 100,
            "unit": "g"
          },
          {
            "name": "萊姆薄片",
            "nameEn": "Lime wheel",
            "amount": 0,
            "unit": "",
            "note": "1 片裝飾",
            "noteEn": "1 wheel for garnish"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 12,
            "water": 60,
            "note": "【反壓法或控流蓋】倒入 60g 93°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 12,
            "water": 0,
            "note": "快速攪拌 12 秒喚醒白花與柑橘香氣"
          },
          {
            "type": "等待／斷水",
            "sec": 36,
            "water": 0,
            "note": "浸泡至 1:00"
          },
          {
            "type": "下壓",
            "sec": 25,
            "water": 0,
            "note": "穩定壓出約 40g 濃郁咖啡液並略降溫"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 100,
            "note": "杯內先加 12g 接骨木花糖漿、100g 冰塊與 150g 通寧水，最後緩倒咖啡液"
          }
        ]
      },
      {
        "id": "drink-yuzu-iced-v60",
        "category": "drinks",
        "drinkGroup": "fruit",
        "source": "順風咖啡 / yozcoffee.com",
        "barista": "順風咖啡 / Yoz Coffee",
        "baristaEn": "Shunfeng / Yoz Coffee",
        "title": "黃金蜂蜜柚子冰手沖（V60 高濃度）",
        "titleEn": "Iced Honey Yuzu Pour-Over (V60)",
        "name": "V60 手沖｜蜂蜜柚子氣泡冰咖啡",
        "badge": "日韓人氣柑橘",
        "badgeEn": "Yuzu Citrus Iced",
        "method": "手沖",
        "dripper": "HARIO V60 02",
        "shape": "錐形",
        "material": "樹脂／塑膠",
        "filter": "V60 漂白濾紙",
        "roast": "淺焙",
        "dose": 20,
        "temp": 92,
        "waterSource": "軟水 ＋ 韓國柚子茶醬 28g ＋ 氣泡水 120g",
        "grindGuide": "中細研磨（C5 Pro 刻度 9–11.2）",
        "grindGuideEn": "Medium-fine (C5 Pro dial 9–11.2)",
        "grindMinUm": 480,
        "grindMaxUm": 580,
        "grindLevel": "中細研磨",
        "grindLevelEn": "Medium-fine",
        "summary": "以 1:8 緊湊手沖萃出乾淨明亮的果酸基底（20g 粉配 160g 水），直接注入預拌好的 28g 韓國柚子醬、120g 冰氣泡水與 120g 冰塊杯中，柑橘果皮與花香層次超療癒。",
        "summaryEn": "Concentrated 1:8 V60 brew (20 g : 160 g at 92°C) poured over 28 g Korean yuzu jam, 120 g chilled sparkling (or cold) water, and 120 g ice.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 9–11.2，約 480–580 μm）。原食譜柚子醬為 25–30g；偏好低糖可減至 18–20g，或改用純柚子汁 20g＋蜂蜜 10g。氣泡水亦可換成冰開水變清爽柚子冰美式。【資料來源】順風咖啡 / yozcoffee.com",
        "drinkIngredients": [
          {
            "name": "韓國／日本柚子茶醬",
            "nameEn": "Yuzu tea jam / marmalade",
            "amount": 28,
            "unit": "g",
            "note": "減糖可改 18–20g",
            "noteEn": "use 18–20g for less sweet"
          },
          {
            "name": "冰氣泡水（或冰開水）",
            "nameEn": "Chilled sparkling or cold water",
            "amount": 120,
            "unit": "g"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 120,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "悶蒸注水",
            "sec": 30,
            "water": 40,
            "note": "0:00 注入 40g 92°C 熱水均勻悶蒸 30 秒"
          },
          {
            "type": "繞圈注水",
            "sec": 30,
            "water": 60,
            "note": "0:30 緩慢螺旋注水至 100g"
          },
          {
            "type": "等待／斷水",
            "sec": 15,
            "water": 0,
            "note": "略等液面下降約 1/2"
          },
          {
            "type": "繞圈注水",
            "sec": 30,
            "water": 60,
            "note": "1:15 注完最後 60g（累計 160g）"
          },
          {
            "type": "滴濾／等待完成",
            "sec": 45,
            "water": 0,
            "note": "約 2:30 滴濾完成，獲得乾淨濃萃"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 120,
            "note": "杯底放入 28g 柚子醬、120g 冰塊與 120g 冰氣泡水，倒入咖啡液拌勻"
          }
        ]
      },
      {
        "id": "drink-passionfruit-mazagran",
        "category": "drinks",
        "drinkGroup": "fruit",
        "source": "Nespresso / 飛利浦台灣 / iCook",
        "barista": "飛利浦台灣 / Mazagran 經典",
        "baristaEn": "Philips TW / Classic Mazagran",
        "title": "熱帶百香果瑪札格蘭冰咖啡",
        "titleEn": "Tropical Passion Fruit Mazagran",
        "name": "愛樂壓｜百香果氣泡冰咖啡",
        "badge": "熱帶果酸系",
        "badgeEn": "Tropical Fizz",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "淺焙",
        "dose": 18,
        "temp": 92,
        "waterSource": "軟水 ＋ 新鮮百香果肉 45g ＋ 氣泡水 60g",
        "grindGuide": "細研磨（C5 Pro 刻度 6.2–9）",
        "grindGuideEn": "Fine (C5 Pro dial 6.2–9)",
        "grindMinUm": 380,
        "grindMaxUm": 480,
        "grindLevel": "細研磨",
        "grindLevelEn": "Fine",
        "summary": "把葡萄牙經典檸檬冰咖啡 Mazagran 升級成熱帶百香果版本：約 2 顆新鮮百香果肉（45g）搭微糖蜂蜜 12g、60g 冰氣泡水與愛樂壓濃萃，酸甜爆汁又開胃。",
        "summaryEn": "A tropical fusion take on classic Mazagran: 45 g fresh passion fruit pulp (~2 fruits), 12 g honey/syrup, 60 g sparkling water, and ice topped with an 18 g : 80 g AeroPress concentrate.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 6.2–9，約 380–480 μm）。不喜歡咬百香果籽者可先過濾留汁。若百香果偏酸可將蜂蜜增至 15–18g；偏好清爽原味則可降至 5–8g。建議搭配日曬或蜜處理中淺焙豆。【資料來源】Nespresso / 飛利浦台灣 / iCook",
        "drinkIngredients": [
          {
            "name": "新鮮百香果肉（約 2 顆）",
            "nameEn": "Fresh passion fruit pulp (~2 fruits)",
            "amount": 45,
            "unit": "g"
          },
          {
            "name": "蜂蜜或糖漿",
            "nameEn": "Honey or simple syrup",
            "amount": 12,
            "unit": "g",
            "note": "依果酸微調 8–15g",
            "noteEn": "adjust 8–15g to fruit tartness"
          },
          {
            "name": "冰氣泡水／通寧水",
            "nameEn": "Chilled sparkling or tonic water",
            "amount": 60,
            "unit": "g"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 120,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 12,
            "water": 80,
            "note": "【反壓法或控流蓋】倒入 80g 92°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 15,
            "water": 0,
            "note": "快速攪拌 15 秒釋放熱帶水果酯類香氣"
          },
          {
            "type": "等待／斷水",
            "sec": 33,
            "water": 0,
            "note": "浸泡至 1:00"
          },
          {
            "type": "下壓",
            "sec": 25,
            "water": 0,
            "note": "穩定壓出約 55g 濃萃咖啡液，略放涼"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 120,
            "note": "杯底拌勻 45g 百香果肉＋12g 蜂蜜，加 120g 冰塊、60g 氣泡水後緩倒咖啡液"
          }
        ]
      },
      {
        "id": "drink-coconut-water-aeropress",
        "category": "drinks",
        "drinkGroup": "fruit",
        "source": "AeroPrecipe (aeroprecipe.com)",
        "barista": "AeroPrecipe 社群",
        "baristaEn": "AeroPrecipe Community",
        "title": "清爽椰子水冰愛樂壓（CocoSpresso）",
        "titleEn": "Coconut Water Iced AeroPress",
        "name": "AeroPress｜椰子水冰美式",
        "badge": "天然零加糖",
        "badgeEn": "Naturally Sweet",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "中焙",
        "dose": 16,
        "temp": 92,
        "waterSource": "軟水 ＋ 冰鎮純椰子水 150g ＋ 冰塊 100g",
        "grindGuide": "中細研磨（C5 Pro 刻度 8.1–10.2）",
        "grindGuideEn": "Medium-fine (C5 Pro dial 8.1–10.2)",
        "grindMinUm": 450,
        "grindMaxUm": 550,
        "grindLevel": "中細研磨",
        "grindLevelEn": "Medium-fine",
        "summary": "來自 AeroPrecipe 的經典清爽配方：16g 粉以 70g 熱水快速攪拌 15 下即壓出濃萃，倒入 150g 冰鎮天然椰子水與 100g 冰塊中，完全不需加糖就清甜解渴。",
        "summaryEn": "Crisp AeroPrecipe favorite: brew 16 g coffee with 70 g hot water, stir 15 times, press immediately, and combine with 150 g chilled pure coconut water and 100 g ice.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 8.1–10.2，約 450–550 μm）。務必選用「100% 純椰子水（透明無奶感）」而非椰奶。搭配帶紅莓或可可調性的中焙豆口感最佳。快速正壓流程總計不用 1 分鐘即可出杯。【資料來源】AeroPrecipe (aeroprecipe.com)",
        "drinkIngredients": [
          {
            "name": "冰鎮 100% 純椰子水",
            "nameEn": "Chilled pure coconut water",
            "amount": 150,
            "unit": "g"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 100,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 10,
            "water": 70,
            "note": "【正壓法】10 秒內快速倒入 70g 92°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 15,
            "water": 0,
            "note": "快速攪拌 15 下確保均勻萃取"
          },
          {
            "type": "下壓",
            "sec": 20,
            "water": 0,
            "note": "立即插活塞並緩壓至杯中（約得 50g 濃萃）"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 100,
            "note": "倒入預放 150g 冰椰子水與 100g 冰塊的玻璃杯中拌勻即飲"
          }
        ]
      },
      {
        "id": "drink-white-peach-fizz",
        "category": "drinks",
        "drinkGroup": "fruit",
        "source": "Foodpros TW / Caffeine Supply / 下廚房",
        "barista": "Foodpros / Caffeine Supply",
        "baristaEn": "Foodpros / Caffeine Supply",
        "title": "白桃氣泡冰美式（AeroPress 濃萃）",
        "titleEn": "White Peach Sparkling Coffee (AeroPress)",
        "name": "愛樂壓｜白桃氣泡冰美式",
        "badge": "花果香氣泡系",
        "badgeEn": "White Peach Fizz",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "淺焙",
        "dose": 18,
        "temp": 90,
        "waterSource": "軟水 ＋ 白桃果露 18g ＋ 氣泡水 130g",
        "grindGuide": "中細研磨（C5 Pro 刻度 8.1–10.2）",
        "grindGuideEn": "Medium-fine (C5 Pro dial 8.1–10.2)",
        "grindMinUm": 450,
        "grindMaxUm": 550,
        "grindLevel": "中細研磨",
        "grindLevelEn": "Medium-fine",
        "summary": "以 18g 淺焙果香豆搭 90g 90°C 熱水萃出乾淨濃萃，緩慢浮於 18g 白桃果露／果泥、100g 冰塊與 130g 強氣泡水上方，蜜桃香氣柔和甜美、層次討喜。",
        "summaryEn": "Clean floral 18 g : 90 g AeroPress concentrate layered over 18 g white peach syrup or puree, 100 g ice, and 130 g chilled high-carbonation sparkling water.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 8.1–10.2，約 450–550 μm）。原比例為 15–20g 果露／果泥，微糖建議抓 12–15g。推薦搭配哥倫比亞或衣索比亞桃子調性淺焙豆，並先讓咖啡液降溫再倒入以免氣泡快速消散。【資料來源】Foodpros TW / Caffeine Supply / 下廚房",
        "drinkIngredients": [
          {
            "name": "白桃果露或白桃果泥",
            "nameEn": "White peach syrup or puree",
            "amount": 18,
            "unit": "g",
            "note": "微糖可減至 12g",
            "noteEn": "reduce to 12g for lighter sweet"
          },
          {
            "name": "冰鎮無糖氣泡水",
            "nameEn": "Chilled sparkling water",
            "amount": 130,
            "unit": "g"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 100,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 12,
            "water": 90,
            "note": "【反壓法或控流蓋】倒入 90g 90°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 12,
            "water": 0,
            "note": "輕快攪拌 12 秒帶出花香與甜感"
          },
          {
            "type": "等待／斷水",
            "sec": 36,
            "water": 0,
            "note": "浸泡至 1:00"
          },
          {
            "type": "下壓",
            "sec": 30,
            "water": 0,
            "note": "穩定壓出約 65g 濃萃咖啡液，略降溫"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 100,
            "note": "高杯依序放 18g 白桃果露、100g 冰塊、130g 氣泡水，最後浮倒咖啡液"
          }
        ]
      },
      {
        "id": "drink-apple-sparkle-coffee",
        "category": "drinks",
        "drinkGroup": "fruit",
        "source": "木質調手沖實測（2:2:1 水果氣泡比例）",
        "barista": "水果氣泡手沖實測",
        "baristaEn": "Sparkling Pour-Over Guide",
        "title": "青森蘋果氣泡冰手沖（2:2:1 黃金比例）",
        "titleEn": "Sparkling Apple Iced Pour-Over (2:2:1 Ratio)",
        "name": "手沖｜蘋果氣泡冰咖啡",
        "badge": "清爽 2:2:1 比例",
        "badgeEn": "Crisp Apple Fizz",
        "method": "手沖",
        "dripper": "HARIO V60 02",
        "shape": "錐形",
        "material": "樹脂／塑膠",
        "filter": "V60 漂白濾紙",
        "roast": "淺焙",
        "dose": 20,
        "temp": 92,
        "waterSource": "軟水 ＋ 100% 蘋果汁 100g ＋ 氣泡水 100g",
        "grindGuide": "中細研磨（C5 Pro 刻度 9–11.2）",
        "grindGuideEn": "Medium-fine (C5 Pro dial 9–11.2)",
        "grindMinUm": 480,
        "grindMaxUm": 580,
        "grindLevel": "中細研磨",
        "grindLevelEn": "Medium-fine",
        "summary": "遵循台灣咖啡玩家常用的果汁：氣泡水：咖啡＝2:2:1 黃金比例，20g 淺焙粉以 150g 熱水高濃度萃取，取冰鎮咖啡液 60g 浮在 100g 蘋果汁與 100g 氣泡水上。",
        "summaryEn": "Balanced 2:2:1 juice-to-fizz-to-coffee ratio: brew 20 g light roast with 150 g water, chill, and float ~60 g concentrate over 100 g 100% apple juice, 100 g sparkling water, and ice.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 9–11.2，約 480–580 μm）。原食譜果汁：氣泡水：咖啡＝100g：100g：50–60g；剩餘的濃萃手沖可直接加冰享用第二杯或依人數放大。蘋果汁本身有天然甜味，無需再額外加糖。【資料來源】木質調手沖實測（2:2:1 水果氣泡比例）",
        "drinkIngredients": [
          {
            "name": "100% 無糖蘋果汁（青森尤佳）",
            "nameEn": "100% apple juice (unsweetened)",
            "amount": 100,
            "unit": "g"
          },
          {
            "name": "冰鎮無糖氣泡水",
            "nameEn": "Chilled sparkling water",
            "amount": 100,
            "unit": "g"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 90,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "悶蒸注水",
            "sec": 30,
            "water": 40,
            "note": "0:00 注入 40g 92°C 熱水悶蒸 30 秒"
          },
          {
            "type": "繞圈注水",
            "sec": 25,
            "water": 55,
            "note": "0:30 緩慢繞圈注水 55g（累計 95g）"
          },
          {
            "type": "中心注水",
            "sec": 25,
            "water": 55,
            "note": "0:55 補注 55g（累計 150g）"
          },
          {
            "type": "滴濾／等待完成",
            "sec": 40,
            "water": 0,
            "note": "滴濾完成後先冰鎮冷卻（約得 120g 濃萃，單杯用 55–60g）"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 90,
            "note": "杯內放 90g 冰塊、100g 蘋果汁與 100g 氣泡水，緩倒 55–60g 冰咖啡分層"
          }
        ]
      },
      {
        "id": "drink-guava-sparkle-coffee",
        "category": "drinks",
        "drinkGroup": "fruit",
        "source": "iKuk / JoyInKitchen 台灣果咖實測",
        "barista": "iKuk / JoyInKitchen",
        "baristaEn": "iKuk / JoyInKitchen",
        "title": "紅心芭樂氣泡咖啡（愛樂壓濃萃）",
        "titleEn": "Pink Guava Sparkling Coffee (AeroPress)",
        "name": "愛樂壓｜紅心芭樂氣泡咖啡",
        "badge": "台味熱帶果咖",
        "badgeEn": "Taiwanese Guava Fizz",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "淺焙",
        "dose": 20,
        "temp": 90,
        "waterSource": "軟水 ＋ 芭樂汁 100g ＋ 氣泡水 75g",
        "grindGuide": "中細研磨（C5 Pro 刻度 8.1–10.2）",
        "grindGuideEn": "Medium-fine (C5 Pro dial 8.1–10.2)",
        "grindMinUm": 450,
        "grindMaxUm": 550,
        "grindLevel": "中細研磨",
        "grindLevelEn": "Medium-fine",
        "summary": "台灣咖啡館夏季必點芭樂咖啡：20g 中細粉配 100g 水濃萃，搭 100g 紅心／白芭樂汁與 75g 氣泡水（2:1.5:1 比例），果膠稠度遇氣泡會產生綿密奶泡般層次！",
        "summaryEn": "Taiwanese summer hit: 2:1.5:1 ratio of guava juice (100 g), sparkling water (75 g), and cooled AeroPress concentrate (50–70 g from a 20 g : 100 g brew) over ice.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 8.1–10.2，約 450–550 μm）。市售芭樂汁多已帶甜味可不加糖；若使用現打過濾芭樂泥，建議加 5–8g 蜂蜜提香。倒氣泡水時緩慢滑入杯壁可鎖住最綿密的氣泡頂層。【資料來源】iKuk / JoyInKitchen 台灣果咖實測",
        "drinkIngredients": [
          {
            "name": "紅心芭樂汁或白芭樂汁",
            "nameEn": "Pink or white guava juice",
            "amount": 100,
            "unit": "g"
          },
          {
            "name": "冰鎮無糖氣泡水",
            "nameEn": "Chilled sparkling water",
            "amount": 75,
            "unit": "g"
          },
          {
            "name": "蜂蜜（市售甜汁可省略）",
            "nameEn": "Honey (omit if juice is sweetened)",
            "amount": 5,
            "unit": "g",
            "note": "選填",
            "noteEn": "optional"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 90,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 12,
            "water": 100,
            "note": "【正壓或反壓】倒入 100g 90°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 12,
            "water": 0,
            "note": "快速攪拌 12 秒釋放明亮果酸"
          },
          {
            "type": "等待／斷水",
            "sec": 36,
            "water": 0,
            "note": "靜置浸泡至 1:00"
          },
          {
            "type": "下壓",
            "sec": 25,
            "water": 0,
            "note": "下壓得約 70g 濃萃，放涼後單杯取約 50g 使用"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 90,
            "note": "杯內放 90g 冰塊、100g 芭樂汁與 75g 氣泡水，緩淋咖啡液產生綿密泡沫"
          }
        ]
      },
      {
        "id": "drink-hot-kumquat-honey-lemon",
        "category": "drinks",
        "drinkGroup": "fruit",
        "source": "順風咖啡 / Felala / 台灣柑橘手沖實測",
        "barista": "順風咖啡 / Felala",
        "baristaEn": "Shunfeng / Felala",
        "title": "熱蜂蜜金桔檸檬手沖",
        "titleEn": "Hot Honey Kumquat Lemon Pour-Over",
        "name": "手沖熱飲｜蜂蜜金桔檸檬咖啡",
        "badge": "秋冬暖胃果香",
        "badgeEn": "Hot Citrus Brew",
        "method": "手沖",
        "dripper": "HARIO V60 02",
        "shape": "錐形",
        "material": "陶瓷",
        "filter": "V60 漂白濾紙",
        "roast": "中淺焙",
        "dose": 18,
        "temp": 91,
        "waterSource": "軟水 ＋ 蜂蜜 15g ＋ 金桔汁 10g ＋ 檸檬汁 5g",
        "grindGuide": "中細研磨（C5 Pro 刻度 9–11.2）",
        "grindGuideEn": "Medium-fine (C5 Pro dial 9–11.2)",
        "grindMinUm": 480,
        "grindMaxUm": 580,
        "grindLevel": "中細研磨",
        "grindLevelEn": "Medium-fine",
        "summary": "專為秋冬設計的溫暖果咖：刻意以 18g 粉配 150g 熱水拉高濃度，注入杯底 15g 蜂蜜、10g 現榨金桔汁與 5g 檸檬汁，最後依濃淡補入約 90g 熱水，溫潤酸甜不鎖喉。",
        "summaryEn": "Warming winter citrus pour-over: concentrated 18 g : 150 g brew poured onto 15 g honey, 10 g fresh kumquat juice, and 5 g lemon juice, finished with 90 g hot bypass water.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 9–11.2，約 480–580 μm）。避免深焙焦苦豆碰熱檸檬酸產生藥水感，務必挑柑橘或花香調中淺焙豆；榨金桔／檸檬切勿重擠外皮精油。蜂蜜減糖可改 8–10g。【資料來源】順風咖啡 / Felala / 台灣柑橘手沖實測",
        "drinkIngredients": [
          {
            "name": "蜂蜜（龍眼蜜或百花蜜）",
            "nameEn": "Honey",
            "amount": 15,
            "unit": "g",
            "note": "減糖可改 8–10g",
            "noteEn": "use 8–10g for lighter sweet"
          },
          {
            "name": "新鮮金桔汁",
            "nameEn": "Fresh kumquat juice",
            "amount": 10,
            "unit": "g"
          },
          {
            "name": "新鮮檸檬汁",
            "nameEn": "Fresh lemon juice",
            "amount": 5,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "悶蒸注水",
            "sec": 30,
            "water": 30,
            "note": "杯底預放 15g 蜂蜜、10g 金桔汁與 5g 檸檬汁；0:00 悶蒸 30g"
          },
          {
            "type": "繞圈注水",
            "sec": 25,
            "water": 60,
            "note": "0:30 繞圈注水 60g（累計 90g）"
          },
          {
            "type": "中心注水",
            "sec": 25,
            "water": 60,
            "note": "0:55 補注 60g（累計 150g）"
          },
          {
            "type": "滴濾／等待完成",
            "sec": 30,
            "water": 0,
            "note": "約 1:50 完成高濃度熱萃取，拌勻融化蜂蜜"
          },
          {
            "type": "後加水（bypass）",
            "sec": 0,
            "water": 90,
            "waterKind": "hot",
            "note": "補入約 90g 熱開水調整濃淡與溫度即成"
          }
        ]
      },
      {
        "id": "drink-hot-spiced-orange-cinnamon",
        "category": "drinks",
        "drinkGroup": "fruit",
        "source": "Safar Coffee / Lifehacker",
        "barista": "Safar Coffee / Lifehacker",
        "baristaEn": "Safar Coffee / Lifehacker",
        "title": "熱香料柳橙肉桂手沖",
        "titleEn": "Hot Spiced Orange & Cinnamon Pour-Over",
        "name": "手沖熱飲｜香料柳橙肉桂",
        "badge": "秋冬香料熱沖",
        "badgeEn": "Spiced Hot Pour-Over",
        "method": "手沖",
        "dripper": "HARIO V60 02",
        "shape": "錐形",
        "material": "陶瓷",
        "filter": "V60 漂白濾紙",
        "roast": "中焙",
        "dose": 18,
        "temp": 92,
        "waterSource": "軟水 ＋ 新鮮柳橙皮屑 2g ＋ 肉桂粉 0.5g",
        "grindGuide": "中細研磨（C5 Pro 刻度 9–11.2）",
        "grindGuideEn": "Medium-fine (C5 Pro dial 9–11.2)",
        "grindMinUm": 480,
        "grindMaxUm": 580,
        "grindLevel": "中細研磨",
        "grindLevelEn": "Medium-fine",
        "summary": "不直接往杯裡混進厚重糖漿：將 2g 鮮刨柳橙皮屑與 ¼ 茶匙（約 0.5g）肉桂粉直接鋪在粉層一起手沖（18g : 280g），濾出澄澈暖心的橙香肉桂咖啡。",
        "summaryEn": "Clean aromatic hot brew from Safar Coffee & Lifehacker: scatter 2 g fresh orange zest and 0.5 g cinnamon directly onto the 18 g coffee bed and pour over 280 g water at 92°C.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 9–11.2，約 480–580 μm）。刨橙皮時務必避開白色中果皮避免苦味；亦可用小段肉桂棒放分享壺取代肉桂粉讓尾韻更乾淨。原食譜可選加 1–2 茶匙楓糖漿或紅糖提升甜點圓潤感。【資料來源】Safar Coffee / Lifehacker",
        "drinkIngredients": [
          {
            "name": "新鮮柳橙皮屑",
            "nameEn": "Fresh orange zest",
            "amount": 2,
            "unit": "g",
            "note": "避開白色苦皮",
            "noteEn": "avoid white pith"
          },
          {
            "name": "肉桂粉（或肉桂棒 1 支）",
            "nameEn": "Ground cinnamon (¼ tsp)",
            "amount": 0.5,
            "unit": "g"
          },
          {
            "name": "楓糖漿／紅糖（選填）",
            "nameEn": "Maple syrup / brown sugar (optional)",
            "amount": 8,
            "unit": "g",
            "note": "無糖喝法可省略",
            "noteEn": "omit for unsweetened"
          }
        ],
        "steps": [
          {
            "type": "悶蒸注水",
            "sec": 45,
            "water": 50,
            "note": "粉面均勻鋪 2g 鮮橙皮屑與 0.5g 肉桂粉；0:00 悶蒸 50g 並輕晃"
          },
          {
            "type": "繞圈注水",
            "sec": 45,
            "water": 110,
            "note": "0:45 穩定螺旋注水至 160g"
          },
          {
            "type": "繞圈注水",
            "sec": 45,
            "water": 120,
            "note": "1:30 柔和分注或連續注完至 280g"
          },
          {
            "type": "滴濾／等待完成",
            "sec": 45,
            "water": 0,
            "note": "約 3:00 滴濾完成，晃勻即可熱飲（可加少許楓糖提甜）"
          }
        ]
      },
      {
        "id": "drink-hot-honey-ginger-aeropress",
        "category": "drinks",
        "drinkGroup": "fruit",
        "source": "Dispatch Coffee / Nespresso / 順風咖啡",
        "barista": "Dispatch Coffee",
        "baristaEn": "Dispatch Coffee",
        "title": "熱蜂蜜生薑愛樂壓",
        "titleEn": "Hot Honey Ginger AeroPress",
        "name": "愛樂壓熱飲｜蜂蜜生薑咖啡",
        "badge": "驅寒辛香暖飲",
        "badgeEn": "Warming Ginger Brew",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "中焙",
        "dose": 18,
        "temp": 88,
        "waterSource": "軟水 ＋ 鮮薑末 8g ＋ 蜂蜜 15g",
        "grindGuide": "中細研磨（C5 Pro 刻度 8.1–10.2）",
        "grindGuideEn": "Medium-fine (C5 Pro dial 8.1–10.2)",
        "grindMinUm": 450,
        "grindMaxUm": 550,
        "grindLevel": "中細研磨",
        "grindLevelEn": "Medium-fine",
        "summary": "以 8g 細切嫩薑／薑末與 18g 巧克力堅果調中焙豆一同在愛樂壓浸泡萃取，直接壓在 15g 蜂蜜杯底融化，溫辣生薑尾韻與溫甜蜂蜜超適合寒流早晨。",
        "summaryEn": "Cozy warming brew: steep 8 g finely grated fresh ginger alongside 18 g medium roast in an inverted AeroPress (180 g at 88°C), pressed straight over 15 g honey.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 8.1–10.2，約 450–550 μm）。薑味辛辣度可依喜好在 5–10g 間微調。建議選用焦糖、堅果或可可調性中焙豆，避開高酸淺焙以免辛酸打架。蜂蜜可改減至 8–10g。【資料來源】Dispatch Coffee / Nespresso / 順風咖啡",
        "drinkIngredients": [
          {
            "name": "新鮮嫩薑末／薑片",
            "nameEn": "Fresh ginger (grated or thin slices)",
            "amount": 8,
            "unit": "g",
            "note": "微辣可改 5g",
            "noteEn": "use 5g for milder spice"
          },
          {
            "name": "蜂蜜",
            "nameEn": "Honey",
            "amount": 15,
            "unit": "g",
            "note": "減糖可改 8–10g",
            "noteEn": "use 8–10g for less sweet"
          }
        ],
        "steps": [
          {
            "type": "悶蒸注水",
            "sec": 10,
            "water": 50,
            "note": "【反壓法】放入 18g 粉＋8g 薑末，倒入 50g 88°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 10,
            "water": 0,
            "note": "快速攪拌 10 秒充分濕潤咖啡與生薑"
          },
          {
            "type": "注水",
            "sec": 15,
            "water": 130,
            "note": "補注 130g 熱水（累計 180g）"
          },
          {
            "type": "等待／斷水",
            "sec": 55,
            "water": 0,
            "note": "鎖緊濕濾紙蓋靜置浸泡至 1:30"
          },
          {
            "type": "下壓",
            "sec": 30,
            "water": 0,
            "note": "翻轉緩壓直入預放 15g 蜂蜜的馬克杯中，拌勻即飲"
          }
        ]
      },
      {
        "id": "drink-brown-sugar-vanilla-oat-latte",
        "category": "drinks",
        "drinkGroup": "milk",
        "source": "AeroPress Official (aeropress.com)",
        "barista": "AeroPress 官方",
        "baristaEn": "AeroPress Official",
        "title": "黑糖香草燕麥冰拿鐵",
        "titleEn": "Brown Sugar Vanilla Iced Oat Latte (Official)",
        "name": "AeroPress｜黑糖香草燕麥冰拿鐵",
        "badge": "官方人氣植物奶",
        "badgeEn": "Official Oat Latte",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "中深焙",
        "dose": 18,
        "temp": 96,
        "waterSource": "軟水 ＋ 燕麥奶 180g ＋ 黑糖 12g ＋ 香草精",
        "grindGuide": "細研磨（C5 Pro 刻度 5.2–8.1）",
        "grindGuideEn": "Fine (C5 Pro dial 5.2–8.1)",
        "grindMinUm": 350,
        "grindMaxUm": 450,
        "grindLevel": "細研磨",
        "grindLevelEn": "Fine",
        "summary": "AeroPress 官方食譜：18g 細粉配 100g 96°C 熱水直接壓在 1 大匙黑糖（約 12g）與 ½ 茶匙香草精上趁熱融化，再倒入 ¾ 杯（約 180g）冰燕麥奶與冰塊，焦糖香氣滿溢。",
        "summaryEn": "Official AeroPress recipe: press 18 g fine roast with 100 g water at 96°C directly over 12 g packed brown sugar and 2.5 g vanilla extract, then top with 180 g oat milk and ice.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 5.2–8.1，約 350–450 μm）。趁咖啡液溫熱先將黑糖徹底拌融，再加冰塊與燕麥奶才不會沉底。偏好微糖可將黑糖調整為 6–8g；建議選咖啡師版（Barista Edition）燕麥奶口感最滑順。【資料來源】AeroPress Official (aeropress.com)",
        "drinkIngredients": [
          {
            "name": "燕麥奶（咖啡師版佳）",
            "nameEn": "Oat milk (barista edition)",
            "amount": 180,
            "unit": "g"
          },
          {
            "name": "黑糖（1 大匙，微糖減半）",
            "nameEn": "Packed brown sugar (1 Tbsp)",
            "amount": 12,
            "unit": "g",
            "note": "減糖可改 6–8g",
            "noteEn": "use 6–8g for less sweet"
          },
          {
            "name": "香草精（約 ½ 茶匙）",
            "nameEn": "Vanilla extract (½ tsp)",
            "amount": 2.5,
            "unit": "g"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 100,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 12,
            "water": 100,
            "note": "【控流蓋或反壓法】倒入 100g 96°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 15,
            "water": 0,
            "note": "攪拌 15 秒建立濃厚焦糖醇厚度"
          },
          {
            "type": "等待／斷水",
            "sec": 33,
            "water": 0,
            "note": "靜置浸泡至 1:00"
          },
          {
            "type": "下壓",
            "sec": 30,
            "water": 0,
            "note": "直壓入預放 12g 黑糖＋2.5g 香草精的杯中拌融"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 100,
            "note": "填滿 100g 冰塊並倒入 180g 冰燕麥奶拌勻享用"
          }
        ]
      },
      {
        "id": "drink-pistachio-honey-iced-latte",
        "category": "drinks",
        "drinkGroup": "milk",
        "source": "AeroPress Official (aeropress.com)",
        "barista": "AeroPress 官方",
        "baristaEn": "AeroPress Official",
        "title": "開心果蜂蜜奶蓋冰拿鐵",
        "titleEn": "Pistachio Honey Iced Latte (Official)",
        "name": "AeroPress｜開心果蜂蜜冰拿鐵",
        "badge": "官方堅果奶蓋系",
        "badgeEn": "Official Nut Latte",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "中焙",
        "dose": 18,
        "temp": 96,
        "waterSource": "軟水 ＋ 鮮奶 180g ＋ 蜂蜜 15g ＋ 開心果奶蓋",
        "grindGuide": "細研磨（C5 Pro 刻度 5.2–8.1）",
        "grindGuideEn": "Fine (C5 Pro dial 5.2–8.1)",
        "grindMinUm": 350,
        "grindMaxUm": 450,
        "grindLevel": "細研磨",
        "grindLevelEn": "Fine",
        "summary": "AeroPress 官方話題特調：18g 細粉配 100g 水濃萃，搭 180g 蜂蜜香草鮮奶與頂層 30g（2 大匙）打發開心果鮮奶油，堅果香與溫潤奶甜讓人驚豔。",
        "summaryEn": "Official AeroPress café treat: 18 g : 100 g concentrate at 96°C over 180 g milk sweetened with honey & vanilla paste, crowned with 30 g whipped pistachio cream.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 5.2–8.1，約 350–450 μm）。原食譜蜂蜜 1 大匙（約 20g），此處微調為 15g 平衡甜度，亦可減至 8–10g。開心果奶蓋可用開心果醬混合鮮奶油打發，或直接取用無糖開心果醬抹杯壁代替。【資料來源】AeroPress Official (aeropress.com)",
        "drinkIngredients": [
          {
            "name": "冰鮮奶（或植物奶）",
            "nameEn": "Cold milk of choice",
            "amount": 180,
            "unit": "g"
          },
          {
            "name": "蜂蜜（減糖可改 10g）",
            "nameEn": "Honey",
            "amount": 15,
            "unit": "g",
            "note": "官方 1 大匙約 20g",
            "noteEn": "official 1 Tbsp (~20g)"
          },
          {
            "name": "開心果奶蓋（2 大匙）",
            "nameEn": "Pistachio cream (2 Tbsp)",
            "amount": 30,
            "unit": "g"
          },
          {
            "name": "香草醬（選填）",
            "nameEn": "Vanilla paste (optional)",
            "amount": 3,
            "unit": "g"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 90,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 12,
            "water": 100,
            "note": "【控流蓋或反壓法】倒入 100g 96°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 15,
            "water": 0,
            "note": "攪拌 15 秒充分萃取堅果甜感"
          },
          {
            "type": "等待／斷水",
            "sec": 33,
            "water": 0,
            "note": "浸泡至 1:00"
          },
          {
            "type": "下壓",
            "sec": 30,
            "water": 0,
            "note": "壓出約 70g 濃萃並趁溫拌融蜂蜜與香草醬"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 90,
            "note": "杯內放 90g 冰塊＋180g 鮮奶，倒入咖啡液後頂層鋪上 30g 開心果奶蓋"
          }
        ]
      },
      {
        "id": "drink-honey-lavender-iced-coffee",
        "category": "drinks",
        "drinkGroup": "milk",
        "source": "AeroPress Official (aeropress.com)",
        "barista": "AeroPress 官方",
        "baristaEn": "AeroPress Official",
        "title": "蜂蜜薰衣草牛奶冰咖啡",
        "titleEn": "Honey Lavender Iced Coffee (Official)",
        "name": "AeroPress｜蜂蜜薰衣草冰咖啡",
        "badge": "官方花香牛奶飲",
        "badgeEn": "Official Floral Milk",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "中淺焙",
        "dose": 20,
        "temp": 99,
        "waterSource": "軟水 ＋ 鮮奶 100g ＋ 蜂蜜薰衣草糖漿 18g",
        "grindGuide": "中細研磨（C5 Pro 刻度 8.1–10.2）",
        "grindGuideEn": "Medium-fine (C5 Pro dial 8.1–10.2)",
        "grindMinUm": 450,
        "grindMaxUm": 550,
        "grindLevel": "中細研磨",
        "grindLevelEn": "Medium-fine",
        "summary": "AeroPress 官方花香奶咖：20g 中細粉以兩段各 100g 的 99°C 熱水萃取，急冷直壓在 100g 冰塊上，最後加入 100g 鮮奶與 1–2 大匙蜂蜜薰衣草糖漿，優雅舒壓。",
        "summaryEn": "Official AeroPress recipe: 20 g medium-fine coffee with two 100 g pours at 99°C, pressed onto 100 g ice and finished with 100 g milk and 18 g honey lavender syrup.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 8.1–10.2，約 450–550 μm）。本款口感比拿鐵更輕盈、咖啡感更明顯（咖啡液多於牛奶）。微糖建議將蜂蜜薰衣草糖漿減至 10–12g。若無薰衣草糖漿可用一般蜂蜜＋少許食用級乾燥薰衣草泡製。【資料來源】AeroPress Official (aeropress.com)",
        "drinkIngredients": [
          {
            "name": "冰鮮奶（或燕麥奶）",
            "nameEn": "Cold milk (or oat milk)",
            "amount": 100,
            "unit": "g"
          },
          {
            "name": "蜂蜜薰衣草糖漿（1–2 大匙）",
            "nameEn": "Honey lavender syrup",
            "amount": 18,
            "unit": "g",
            "note": "減糖可改 10–12g",
            "noteEn": "use 10–12g for less sweet"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 100,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "悶蒸注水",
            "sec": 20,
            "water": 100,
            "note": "0:00 倒入第一段 100g 99°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 10,
            "water": 0,
            "note": "輕柔攪拌 10 下"
          },
          {
            "type": "注水",
            "sec": 15,
            "water": 100,
            "note": "續注第二段 100g 熱水（累計 200g）"
          },
          {
            "type": "等待／斷水",
            "sec": 45,
            "water": 0,
            "note": "插活塞防漏，浸泡至 1:30"
          },
          {
            "type": "下壓",
            "sec": 30,
            "water": 0,
            "note": "穩定壓入裝有 100g 冰塊的壺中降溫"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 100,
            "note": "拌入 18g 蜂蜜薰衣草糖漿與 100g 冰鮮奶即完成"
          }
        ]
      },
      {
        "id": "drink-raw-coconut-latte-aeropress",
        "category": "drinks",
        "drinkGroup": "milk",
        "source": "順風咖啡 / 孔雀咖啡 / Cafe Belt",
        "barista": "順風咖啡 / 孔雀咖啡",
        "baristaEn": "Shunfeng / Peacocks TW",
        "title": "生椰冰拿鐵（愛樂壓 1:3:1 黃金比例）",
        "titleEn": "Iced Raw Coconut Latte (AeroPress)",
        "name": "愛樂壓｜生椰冰拿鐵",
        "badge": "人氣椰乳特調",
        "badgeEn": "Raw Coconut Hit",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 雙層濾紙",
        "roast": "中深焙",
        "dose": 18,
        "temp": 90,
        "waterSource": "軟水 ＋ 冰厚椰乳 140g ＋ 鮮奶 40g",
        "grindGuide": "細研磨（C5 Pro 刻度 5–7.1）",
        "grindGuideEn": "Fine (C5 Pro dial 5–7.1)",
        "grindMinUm": 320,
        "grindMaxUm": 420,
        "grindLevel": "細研磨",
        "grindLevelEn": "Fine",
        "summary": "還原人氣咖啡館生椰拿鐵：18g 中深焙細粉配 70g 熱水反壓出約 45–50g 濃萃，搭 140g 調飲用厚椰乳與 40g 鮮奶（1:3:1 黃金比例），免加糖就濃滑甜香。",
        "summaryEn": "Popular café-style Iced Coconut Latte at home: 18 g : 70 g inverted AeroPress concentrate floated over 140 g chilled barista coconut milk, 40 g cold milk, and ice.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 5–7.1，約 320–420 μm）。務必選用調飲用「厚椰乳」（如菲諾），而非料理用濃稠椰漿。厚椰乳本身帶微甜與油脂感通常不必再加糖；純素者可將 40g 鮮奶全改為厚椰乳（共 180g）。【資料來源】順風咖啡 / 孔雀咖啡 / Cafe Belt",
        "drinkIngredients": [
          {
            "name": "冰厚椰乳（調飲用）",
            "nameEn": "Chilled thick coconut milk (beverage)",
            "amount": 140,
            "unit": "g"
          },
          {
            "name": "冰全脂鮮奶（純素可改椰乳）",
            "nameEn": "Cold whole milk (or more coconut milk)",
            "amount": 40,
            "unit": "g"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 100,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 10,
            "water": 70,
            "note": "【反壓法】倒入 70g 90°C 熱水（1:3.9 極濃比例）"
          },
          {
            "type": "攪拌",
            "sec": 15,
            "water": 0,
            "note": "快速攪拌 15 秒充分萃取可可堅果香氣"
          },
          {
            "type": "等待／斷水",
            "sec": 35,
            "water": 0,
            "note": "鎖緊雙層濕濾紙浸泡至 1:00"
          },
          {
            "type": "下壓",
            "sec": 25,
            "water": 0,
            "note": "穩定壓出約 45–50g 濃厚咖啡液"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 100,
            "note": "高杯裝 100g 冰塊、140g 厚椰乳與 40g 鮮奶，緩倒咖啡液做出黑白分層"
          }
        ]
      },
      {
        "id": "drink-raw-coconut-latte-pourover",
        "category": "drinks",
        "drinkGroup": "milk",
        "source": "順風咖啡 / 樹人咖啡",
        "barista": "順風咖啡 / 樹人咖啡",
        "baristaEn": "Shunfeng / Treeman TW",
        "title": "生椰冰拿鐵（手沖 1:6.5 極限濃萃）",
        "titleEn": "Iced Raw Coconut Latte (Concentrated Pour-Over)",
        "name": "手沖濃萃｜生椰冰拿鐵",
        "badge": "免愛樂壓奶咖",
        "badgeEn": "Pour-Over Coconut Latte",
        "method": "手沖",
        "dripper": "HARIO V60 02",
        "shape": "錐形",
        "material": "樹脂／塑膠",
        "filter": "V60 漂白濾紙",
        "roast": "中深焙",
        "dose": 20,
        "temp": 90,
        "waterSource": "軟水 ＋ 冰厚椰乳 140g ＋ 冰塊 90g",
        "grindGuide": "中細研磨（C5 Pro 刻度 8.1–10.2）",
        "grindGuideEn": "Medium-fine (C5 Pro dial 8.1–10.2)",
        "grindMinUm": 450,
        "grindMaxUm": 550,
        "grindLevel": "中細研磨",
        "grindLevelEn": "Medium-fine",
        "summary": "手邊只有手沖濾杯也能做生椰拿鐵：將 20g 中深焙粉的總注水量縮緊在 130g（1:6.5），萃出約 90–100g 厚實咖啡精華再結合 140g 冰厚椰乳，不會淡如椰子水咖啡。",
        "summaryEn": "No AeroPress needed: pull a tight 1:6.5 V60 concentrate (20 g : 130 g at 90°C) yielding ~95 g rich coffee, then layer over 140 g chilled thick coconut milk and 90 g ice.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 8.1–10.2，約 450–550 μm）。一般 1:15 手沖加椰乳會水掉，必須採增粉減水策略並略調細研磨。推薦堅果、巧克力調性中深焙配方豆。厚椰乳已帶甜度，嗜甜者可自行補 5–8g 糖漿。【資料來源】順風咖啡 / 樹人咖啡",
        "drinkIngredients": [
          {
            "name": "冰厚椰乳（調飲用）",
            "nameEn": "Chilled thick coconut milk",
            "amount": 140,
            "unit": "g"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 90,
            "unit": "g"
          },
          {
            "name": "糖漿（選填，厚椰乳已微甜）",
            "nameEn": "Simple syrup (optional)",
            "amount": 0,
            "unit": "",
            "note": "嗜甜加 5–8g",
            "noteEn": "5–8g if desired"
          }
        ],
        "steps": [
          {
            "type": "悶蒸注水",
            "sec": 30,
            "water": 30,
            "note": "0:00 注入 30g 90°C 熱水悶蒸 30 秒"
          },
          {
            "type": "繞圈注水",
            "sec": 25,
            "water": 50,
            "note": "0:30 小水流慢繞注水 50g（累計 80g）"
          },
          {
            "type": "等待／斷水",
            "sec": 15,
            "water": 0,
            "note": "略等液面下降集中風味"
          },
          {
            "type": "中心注水",
            "sec": 25,
            "water": 50,
            "note": "1:10 小水流注完 50g（累計 130g）"
          },
          {
            "type": "滴濾／等待完成",
            "sec": 35,
            "water": 0,
            "note": "濾出約 95g 濃厚咖啡液，略降溫"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 90,
            "note": "杯內放 90g 冰塊與 140g 冰厚椰乳，緩倒咖啡液分層享用"
          }
        ]
      },
      {
        "id": "drink-dirty-coffee-aeropress",
        "category": "drinks",
        "drinkGroup": "milk",
        "source": "1Zpresso / 順風咖啡 / 咖啡誌",
        "barista": "1Zpresso / 順風咖啡",
        "baristaEn": "1Zpresso / Shunfeng Coffee",
        "title": "冰火髒髒咖啡 Dirty（愛樂壓無冰分層）",
        "titleEn": "Dirty Coffee (AeroPress No-Ice Layered)",
        "name": "愛樂壓｜髒髒咖啡 Dirty",
        "badge": "冰火雙層口感",
        "badgeEn": "Layered Hot-Cold Milk",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 雙層濾紙（建議控流蓋）",
        "roast": "深焙",
        "dose": 18,
        "temp": 90,
        "waterSource": "軟水 ＋ 極冰全脂鮮奶 150g（絕不加冰塊）",
        "grindGuide": "細研磨（C5 Pro 刻度 4.2–7）",
        "grindGuideEn": "Fine (C5 Pro dial 4.2–7)",
        "grindMinUm": 300,
        "grindMaxUm": 400,
        "grindLevel": "細研磨",
        "grindLevelEn": "Fine",
        "summary": "重現咖啡館爆紅 Dirty 的冰火驚艷感：玻璃杯預先冷凍並倒入 150g 4°C 全脂鮮奶，愛樂壓極濃萃 18g : 50g 透過湯匙背輕緩浮於奶面，絕不加冰、不攪拌，大口直飲！",
        "summaryEn": "Layered hot-over-cold Dirty Coffee without an espresso machine: float a tight 18 g : 50 g AeroPress shot gently over the back of a spoon onto 150 g ice-cold milk in a chilled glass—no ice, no straw.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 4.2–7，約 300–400 μm）。三大成功關鍵：① 杯子先冷凍 5–10 分鐘；② 牛奶越冰越濃（冰博客或高乳脂全脂鮮乳最佳）；③ 咖啡液務必貼湯匙背極慢導流。飲用時不要用吸管或攪拌，直接就口享受前苦熱、後冰甜的轉場。【資料來源】1Zpresso / 順風咖啡 / 咖啡誌",
        "drinkIngredients": [
          {
            "name": "4°C 極冰全脂鮮奶（或冰博客）",
            "nameEn": "Ice-cold full-fat milk (4°C)",
            "amount": 150,
            "unit": "g",
            "note": "杯子先冷凍 5–10 分鐘",
            "noteEn": "chill glass in freezer 5–10 min"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 10,
            "water": 50,
            "note": "【反壓法或控流蓋＋雙層濾紙】倒入 50g 90°C 熱水（1:2.8 極濃比例）"
          },
          {
            "type": "攪拌",
            "sec": 15,
            "water": 0,
            "note": "強力攪拌 15 秒榨出最大厚度與香氣"
          },
          {
            "type": "等待／斷水",
            "sec": 25,
            "water": 0,
            "note": "靜置至 0:50"
          },
          {
            "type": "下壓",
            "sec": 25,
            "water": 0,
            "note": "壓出約 35g 極濃咖啡液，貼湯匙背極慢浮於冷凍杯內 150g 冰鮮奶上方（無冰塊！）"
          }
        ]
      },
      {
        "id": "drink-iced-caramel-macchiato-aeropress",
        "category": "drinks",
        "drinkGroup": "milk",
        "source": "JetBean Coffee / Feast & West",
        "barista": "JetBean Coffee",
        "baristaEn": "JetBean Coffee",
        "title": "焦糖瑪奇朵冰拿鐵（AeroPress 版）",
        "titleEn": "Iced Caramel Macchiato (AeroPress)",
        "name": "愛樂壓｜焦糖瑪奇朵冰拿鐵",
        "badge": "甜點系漸層奶咖",
        "badgeEn": "Caramel Macchiato",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "中深焙",
        "dose": 18,
        "temp": 93,
        "waterSource": "軟水 ＋ 冰鮮奶 160g ＋ 香草糖漿 15g ＋ 焦糖醬 20g",
        "grindGuide": "細研磨（C5 Pro 刻度 5.2–8.1）",
        "grindGuideEn": "Fine (C5 Pro dial 5.2–8.1)",
        "grindMinUm": 350,
        "grindMaxUm": 450,
        "grindLevel": "細研磨",
        "grindLevelEn": "Fine",
        "summary": "經典連鎖咖啡館焦糖瑪奇朵比例：杯壁先淋焦糖醬，底層以 15g 香草糖漿拌勻 160g 冰鮮奶與冰塊，再將 18g : 70g 愛樂壓濃萃緩倒頂層並淋上格紋焦糖。",
        "summaryEn": "Café-style layered Iced Caramel Macchiato: 15 g vanilla syrup + 160 g cold milk + ice, topped with an 18 g : 70 g AeroPress concentrate and a 20 g caramel sauce drizzle.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 5.2–8.1，約 350–450 μm）。原食譜焦糖醬 1–2 大匙（15–30g），偏好微甜可減至 10g 香草糖漿＋10g 焦糖醬。咖啡液略放涼 1 分鐘再浮倒，分層更鮮明且冰塊不易融化。【資料來源】JetBean Coffee / Feast & West",
        "drinkIngredients": [
          {
            "name": "冰鮮奶（或燕麥奶）",
            "nameEn": "Cold milk of choice",
            "amount": 160,
            "unit": "g"
          },
          {
            "name": "香草糖漿（1 大匙）",
            "nameEn": "Vanilla syrup (1 Tbsp)",
            "amount": 15,
            "unit": "g",
            "note": "減糖可改 8–10g",
            "noteEn": "use 8–10g for less sweet"
          },
          {
            "name": "焦糖淋醬（杯壁＋頂層）",
            "nameEn": "Caramel sauce (cup + drizzle)",
            "amount": 20,
            "unit": "g",
            "note": "微甜減至 10g",
            "noteEn": "10g for lighter sweet"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 100,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 12,
            "water": 70,
            "note": "【反壓法】倒入 70g 93°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 15,
            "water": 0,
            "note": "快速攪拌 15 秒釋放濃厚焦香"
          },
          {
            "type": "等待／斷水",
            "sec": 33,
            "water": 0,
            "note": "浸泡至 1:00"
          },
          {
            "type": "下壓",
            "sec": 30,
            "water": 0,
            "note": "壓出約 50g 濃萃略降溫備用"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 100,
            "note": "杯壁淋焦糖，拌 15g 香草糖漿＋160g 鮮奶＋100g 冰塊，浮倒咖啡液並淋焦糖格紋"
          }
        ]
      },
      {
        "id": "drink-vanilla-almond-latte-aeropress",
        "category": "drinks",
        "drinkGroup": "milk",
        "source": "AeroPress / Perfect Daily Grind",
        "barista": "Perfect Daily Grind / AeroPress",
        "baristaEn": "Perfect Daily Grind / AeroPress",
        "title": "香草杏仁奶冰拿鐵",
        "titleEn": "Vanilla Almond Milk Iced Latte",
        "name": "愛樂壓｜香草杏仁奶冰拿鐵",
        "badge": "低卡堅果植物奶",
        "badgeEn": "Almond Milk Latte",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "中焙",
        "dose": 18,
        "temp": 93,
        "waterSource": "軟水 ＋ 杏仁奶 160g ＋ 香草糖漿 15g",
        "grindGuide": "細研磨（C5 Pro 刻度 6.2–9）",
        "grindGuideEn": "Fine (C5 Pro dial 6.2–9)",
        "grindMinUm": 380,
        "grindMaxUm": 480,
        "grindLevel": "細研磨",
        "grindLevelEn": "Fine",
        "summary": "比一般鮮奶拿鐵更輕盈無負擔的堅果植物奶特調：18g 中焙細粉搭 95g 熱水反壓攪拌浸泡出飽滿基底，直接壓進 15g 香草糖漿、160g 冰杏仁奶與 90g 冰塊中。",
        "summaryEn": "Light nutty plant-milk latte: 18 g fine roast with 95 g water at 93°C pressed directly over 15 g vanilla syrup, 160 g cold almond milk, and 90 g ice.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 6.2–9，約 380–480 μm）。建議使用「無糖杏仁奶」再自行控制香草糖漿甜度（減糖可改 8g，或搭微甜香草杏仁奶並省略糖漿）。杏仁奶質地較輕薄，反壓充分攪拌 30 秒更能撐住咖啡厚度。【資料來源】AeroPress / Perfect Daily Grind",
        "drinkIngredients": [
          {
            "name": "無糖冰杏仁奶",
            "nameEn": "Unsweetened cold almond milk",
            "amount": 160,
            "unit": "g"
          },
          {
            "name": "香草糖漿（減糖可改 8g）",
            "nameEn": "Vanilla syrup",
            "amount": 15,
            "unit": "g",
            "note": "用香草杏仁奶可省略",
            "noteEn": "omit if milk is sweetened"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 90,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 12,
            "water": 95,
            "note": "【反壓法】倒入 95g 93°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 30,
            "water": 0,
            "note": "持續攪拌 30 秒補足杏仁奶較輕盈的口感"
          },
          {
            "type": "等待／斷水",
            "sec": 18,
            "water": 0,
            "note": "蓋上濕濾紙蓋準備翻轉"
          },
          {
            "type": "下壓",
            "sec": 25,
            "water": 0,
            "note": "直接緩壓進裝有冰塊與香草杏仁奶的杯中"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 90,
            "note": "確認杯內 90g 冰塊、160g 杏仁奶與 15g 香草糖漿均勻融合"
          }
        ]
      },
      {
        "id": "drink-soy-latte-iced",
        "category": "drinks",
        "drinkGroup": "milk",
        "source": "豆漿俱樂部 soyclub.com.tw / urchois",
        "barista": "豆漿俱樂部",
        "baristaEn": "Soyclub Taiwan",
        "title": "無糖濃豆乳冰拿鐵（防結塊版本）",
        "titleEn": "Unsweetened Iced Soy Latte (No-Curdle)",
        "name": "愛樂壓｜無糖豆乳冰拿鐵",
        "badge": "清爽高蛋白豆乳",
        "badgeEn": "Iced Soy Latte",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "中深焙",
        "dose": 18,
        "temp": 88,
        "waterSource": "軟水 ＋ 無糖濃豆漿 160g ＋ 冰塊 90g",
        "grindGuide": "細研磨（C5 Pro 刻度 5.2–8.1）",
        "grindGuideEn": "Fine (C5 Pro dial 5.2–8.1)",
        "grindMinUm": 350,
        "grindMaxUm": 450,
        "grindLevel": "細研磨",
        "grindLevelEn": "Fine",
        "summary": "台灣實測 1:6 黃金比例：以中深焙低酸豆萃出 18g : 70g 濃郁咖啡液，務必「先倒冰豆乳與冰塊、再緩倒咖啡液」，有效防止豆漿蛋白質遇熱酸結塊成豆花狀。",
        "summaryEn": "Clean, protein-rich iced soy latte using a low-acid medium-dark roast (18 g : 70 g at 88°C), poured slowly over 160 g cold unsweetened thick soy milk and ice to prevent curdling.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 5.2–8.1，約 350–450 μm）。三大不結塊祕訣：① 挑中深焙低酸堅果調咖啡豆；② 先冰豆漿後咖啡液（切勿熱咖啡直接沖進冷豆漿底部）；③ 選用無糖濃豆漿或全豆豆乳香氣最醇厚。嗜甜可加 5–8g 黑糖或蜂蜜。【資料來源】豆漿俱樂部 soyclub.com.tw / urchois",
        "drinkIngredients": [
          {
            "name": "冰無糖濃豆漿／全豆豆乳",
            "nameEn": "Cold unsweetened thick soy milk",
            "amount": 160,
            "unit": "g"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 90,
            "unit": "g"
          },
          {
            "name": "黑糖／蜂蜜（選填）",
            "nameEn": "Brown sugar / honey (optional)",
            "amount": 0,
            "unit": "",
            "note": "嗜甜加 5–8g",
            "noteEn": "5–8g if desired"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 10,
            "water": 70,
            "note": "【反壓法】倒入 70g 88°C 熱水降低酸感"
          },
          {
            "type": "攪拌",
            "sec": 15,
            "water": 0,
            "note": "攪拌 15 秒充分萃取堅果可可香"
          },
          {
            "type": "等待／斷水",
            "sec": 35,
            "water": 0,
            "note": "靜置浸泡至 1:00"
          },
          {
            "type": "下壓",
            "sec": 25,
            "water": 0,
            "note": "壓出約 50g 濃萃，略放涼 1 分鐘"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 90,
            "note": "【先奶後咖防結塊】杯內先放 90g 冰塊與 160g 冰豆漿，沿杯壁緩倒咖啡液"
          }
        ]
      },
      {
        "id": "drink-spanish-latte-iced",
        "category": "drinks",
        "drinkGroup": "milk",
        "source": "AeroPrecipe / The Coffee Twins / Manual Coffee Brewing",
        "barista": "The Coffee Twins / AeroPrecipe",
        "baristaEn": "The Coffee Twins / AeroPrecipe",
        "title": "西班牙煉乳冰拿鐵（Iced Spanish Latte）",
        "titleEn": "Iced Spanish Latte (Condensed Milk)",
        "name": "愛樂壓｜西班牙煉乳冰拿鐵",
        "badge": "絲滑煉乳甜香",
        "badgeEn": "Spanish Latte",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "中深焙",
        "dose": 18,
        "temp": 92,
        "waterSource": "軟水 ＋ 煉乳 25g ＋ 冰全脂鮮奶 130g",
        "grindGuide": "細研磨（C5 Pro 刻度 5.2–8.1）",
        "grindGuideEn": "Fine (C5 Pro dial 5.2–8.1)",
        "grindMinUm": 350,
        "grindMaxUm": 450,
        "grindLevel": "細研磨",
        "grindLevelEn": "Fine",
        "summary": "比一般拿鐵更圓潤濃甜、又不像純越式咖啡強烈：杯底先秤 25g 煉乳，壓入 18g : 75g 愛樂壓熱濃萃趁熱拌勻，最後加滿 100g 冰塊與 130g 冰全脂鮮奶。",
        "summaryEn": "Velvety café classic: press an 18 g : 75 g AeroPress concentrate directly onto 25 g sweetened condensed milk, stir smooth, then top with 100 g ice and 130 g cold whole milk.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 5.2–8.1，約 350–450 μm）。省略 130g 鮮奶即變成經典濃縮甜點「Café Bombón」！減糖版可將煉乳調降至 12–15g。推薦搭配深烘焙或義式配方豆與煉乳最平衡。【資料來源】AeroPrecipe / The Coffee Twins / Manual Coffee Brewing",
        "drinkIngredients": [
          {
            "name": "甜煉乳（減糖可改 12–15g）",
            "nameEn": "Sweetened condensed milk",
            "amount": 25,
            "unit": "g",
            "note": "減糖改 12–15g",
            "noteEn": "use 12–15g for lighter sweet"
          },
          {
            "name": "冰全脂鮮奶",
            "nameEn": "Cold whole milk",
            "amount": 130,
            "unit": "g",
            "note": "省略即為 Café Bombón",
            "noteEn": "omit for Café Bombón"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 100,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 12,
            "water": 75,
            "note": "【反壓法】倒入 75g 92°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 15,
            "water": 0,
            "note": "快速攪拌 15 秒"
          },
          {
            "type": "等待／斷水",
            "sec": 48,
            "water": 0,
            "note": "浸泡至總時間 1:15 建立醇厚甜感"
          },
          {
            "type": "下壓",
            "sec": 30,
            "water": 0,
            "note": "直壓入預放 25g 煉乳的杯中，趁熱徹底拌融"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 100,
            "note": "填滿 100g 冰塊並緩倒 130g 冰鮮奶即成"
          }
        ]
      },
      {
        "id": "drink-vietnamese-coconut-coffee",
        "category": "drinks",
        "drinkGroup": "milk",
        "source": "Hanoi Drip / VietnameseIced.coffee",
        "barista": "Hanoi Drip / VietnameseIced",
        "baristaEn": "Hanoi Drip / VietnameseIced",
        "title": "越式椰奶煉乳冰咖啡（Cà Phê Cốt Dừa）",
        "titleEn": "Vietnamese Coconut Coffee (Ca Phe Dua)",
        "name": "越式 Phin｜椰奶煉乳冰咖啡",
        "badge": "河內街頭人氣飲",
        "badgeEn": "Hanoi Coconut Coffee",
        "method": "越南滴濾壺",
        "dripper": "越南滴濾壺 Phin",
        "shape": "平底",
        "material": "金屬",
        "filter": "金屬濾網",
        "roast": "深焙",
        "dose": 20,
        "temp": 94,
        "waterSource": "軟水 ＋ 全脂罐裝椰奶 110g ＋ 煉乳 35g ＋ 冰塊 100g",
        "grindGuide": "中細研磨（C5 Pro 刻度 10–13.2）",
        "grindGuideEn": "Medium-fine (C5 Pro dial 10–13.2)",
        "grindMinUm": 520,
        "grindMaxUm": 640,
        "grindLevel": "中細研磨",
        "grindLevelEn": "Medium-fine",
        "summary": "重現越南河內名店 Cộng Cà Phê 經典冰沙版椰奶咖啡：Phin 慢滴 20g 深焙羅布斯塔／重焙豆，將 110g 全脂椰奶、35g 煉乳與 100g 冰塊打成綿密椰奶冰沙，再緩淋黑咖啡。",
        "summaryEn": "Iconic Hanoi café treat: slow-drip 20 g dark roast with 95 g water in a Phin filter, then float over a blended slush of 110 g canned full-fat coconut milk, 35 g condensed milk, and 100 g ice.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 10–13.2，約 520–640 μm）。本款需使用全脂「罐裝椰奶／椰漿」才有冰沙奶昔厚度，減糖者可將煉乳減為 20g。無果汁機也可改直接冰塊搖勻倒入。先啜飲分層感受濃苦與椰甜對比，再攪拌享受！【資料來源】Hanoi Drip / VietnameseIced.coffee",
        "drinkIngredients": [
          {
            "name": "全脂罐裝椰奶／椰漿",
            "nameEn": "Full-fat canned coconut milk",
            "amount": 110,
            "unit": "g"
          },
          {
            "name": "甜煉乳（減糖可改 20g）",
            "nameEn": "Sweetened condensed milk",
            "amount": 35,
            "unit": "g",
            "note": "經典偏甜 35g／微甜 20g",
            "noteEn": "35g classic / 20g lighter"
          },
          {
            "name": "冰塊（打冰沙用）",
            "nameEn": "Ice cubes (for slush)",
            "amount": 100,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "悶蒸注水",
            "sec": 35,
            "water": 30,
            "note": "輕放金屬壓片，0:00 倒入 30g 94°C 熱水悶蒸"
          },
          {
            "type": "注水",
            "sec": 15,
            "water": 65,
            "note": "0:35 補滿 65g 熱水（累計 95g）並蓋蓋保溫"
          },
          {
            "type": "滴濾／等待完成",
            "sec": 240,
            "water": 0,
            "note": "慢滴約 4–5 分鐘完成；同時把椰奶、煉乳與冰塊打成綿密冰沙"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 100,
            "note": "椰奶冰沙先盛入玻璃杯，緩淋 Phin 深焙黑咖啡做出大理石分層"
          }
        ]
      },
      {
        "id": "drink-iced-cafe-au-lait-switch",
        "category": "drinks",
        "drinkGroup": "milk",
        "source": "矩陣咖啡 / Cup-Timer / ReShock Coffee",
        "barista": "HARIO Switch 浸泡流派",
        "baristaEn": "HARIO Switch Immersion",
        "title": "冰咖啡歐蕾（HARIO Switch 浸泡濃萃）",
        "titleEn": "Iced Café au Lait (HARIO Switch)",
        "name": "Switch 浸泡｜冰咖啡歐蕾",
        "badge": "溫潤高體脂奶咖",
        "badgeEn": "Switch Iced au Lait",
        "method": "浸泡式",
        "dripper": "HARIO Switch",
        "shape": "浸泡／閥門式",
        "material": "玻璃",
        "filter": "V60 漂白濾紙",
        "roast": "中深焙",
        "dose": 20,
        "temp": 93,
        "waterSource": "軟水 ＋ 冰全脂鮮奶 160g ＋ 冰塊 90g",
        "grindGuide": "中研磨（C5 Pro 刻度 12.1 ～ 1圈0.2）",
        "grindGuideEn": "Medium (C5 Pro dial 12.1 to 1r 0.2)",
        "grindMinUm": 600,
        "grindMaxUm": 720,
        "grindLevel": "中研磨",
        "grindLevelEn": "Medium",
        "summary": "利用 HARIO Switch 關閥全浸泡 2 分鐘，採緊繃的 1:7.5 粉水比（20g : 150g）萃出圓潤厚實的甜感基底，搭 160g 冰鮮奶與 90g 冰塊清爽順口不水。",
        "summaryEn": "Rich immersion-brewed iced Café au Lait: close the Switch valve for a tight 20 g : 150 g (1:7.5) 2-minute steep at 93°C, release, and pour over 160 g cold milk and 90 g ice.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 12.1 ～ 1圈0.2，約 600–720 μm）。浸泡式能提升 Body 與甜感，比傳統快流 V60 更能撐起牛奶的厚重質地。無糖即很好喝，亦適合搭配燕麥奶或加入少許黑糖漿。【資料來源】矩陣咖啡 / Cup-Timer / ReShock Coffee",
        "drinkIngredients": [
          {
            "name": "冰全脂鮮奶（或燕麥奶）",
            "nameEn": "Cold whole milk (or oat milk)",
            "amount": 160,
            "unit": "g"
          },
          {
            "name": "冰塊",
            "nameEn": "Ice cubes",
            "amount": 90,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "開關閥門",
            "sec": 5,
            "water": 0,
            "note": "關閉 Switch 閥門"
          },
          {
            "type": "注水",
            "sec": 20,
            "water": 150,
            "note": "0:05 一次注入 150g 93°C 熱水（1:7.5 濃萃）"
          },
          {
            "type": "攪拌",
            "sec": 10,
            "water": 0,
            "note": "輕柔攪拌確保咖啡粉全數浸潤無乾團"
          },
          {
            "type": "等待／斷水",
            "sec": 90,
            "water": 0,
            "note": "關閥全浸泡至總時間約 2:00"
          },
          {
            "type": "開關閥門",
            "sec": 5,
            "water": 0,
            "note": "開啟閥門放流"
          },
          {
            "type": "滴濾／等待完成",
            "sec": 40,
            "water": 0,
            "note": "約 2:45 滴濾完成，獲得約 115g 濃萃咖啡液"
          },
          {
            "type": "後加冰塊",
            "sec": 0,
            "water": 90,
            "note": "高杯放 90g 冰塊與 160g 冰鮮奶，緩倒濃萃咖啡液享用"
          }
        ]
      },
      {
        "id": "drink-hoffmann-hot-latte-aeropress",
        "category": "drinks",
        "drinkGroup": "milk",
        "source": "James Hoffmann / AeroPrecipe / The Roasters Pack",
        "barista": "James Hoffmann",
        "baristaEn": "James Hoffmann",
        "title": "熱經典鮮奶拿鐵（免義式機 1:5 濃萃）",
        "titleEn": "Hot Café Latte (James Hoffmann 1:5 AeroPress)",
        "name": "James Hoffmann｜熱愛樂壓拿鐵",
        "badge": "名家熱奶咖經典",
        "badgeEn": "Hoffmann Hot Latte",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "中深焙",
        "dose": 18,
        "temp": 98,
        "waterSource": "軟水 ＋ 溫熱全脂鮮奶 170g（60°C）",
        "grindGuide": "細研磨（C5 Pro 刻度 5.2–8.1）",
        "grindGuideEn": "Fine (C5 Pro dial 5.2–8.1)",
        "grindMinUm": 350,
        "grindMaxUm": 450,
        "grindLevel": "細研磨",
        "grindLevelEn": "Fine",
        "summary": "改編自 James Hoffmann 免義式機奶咖經典比例：18g 細粉反壓配 90g 近沸水強力攪拌浸泡 90 秒，搖勻壓出約 65g 濃萃，融合 170g 溫熱奶泡鮮奶香甜厚實。",
        "summaryEn": "James Hoffmann’s espresso-style hot milk drink: 18 g fine roast inverted with 90 g water at 98°C, stirred well, steeped 90s, swirled, pressed, and combined with 170 g steamed milk.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 5.2–8.1，約 350–450 μm）。原食譜牛奶量建議 150–200g（約 60°C 溫熱，勿超過 65°C 以免奶甜流失）；家中沒有蒸氣棒可用法壓壺上下抽打 20 秒或手持打奶泡器製作絲滑微奶泡。【資料來源】James Hoffmann / AeroPrecipe / The Roasters Pack",
        "drinkIngredients": [
          {
            "name": "溫熱全脂鮮奶（約 60°C）",
            "nameEn": "Steamed/warm whole milk (~60°C)",
            "amount": 170,
            "unit": "g",
            "note": "150–200g 依杯型調整",
            "noteEn": "adjust 150–200g to cup size"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 12,
            "water": 90,
            "note": "【反壓法】倒入 90g 98°C 近沸水（1:5）"
          },
          {
            "type": "攪拌",
            "sec": 15,
            "water": 0,
            "note": "用力攪拌 15 秒確保無任何乾粉結塊"
          },
          {
            "type": "等待／斷水",
            "sec": 63,
            "water": 0,
            "note": "蓋濾紙蓋浸泡滿 1:30"
          },
          {
            "type": "下壓",
            "sec": 30,
            "water": 0,
            "note": "翻轉輕搖均勻後慢壓至氣音，榨出約 65g 濃萃倒入溫熱奶泡 170g"
          }
        ]
      },
      {
        "id": "drink-cappuccino-aeropress",
        "category": "drinks",
        "drinkGroup": "milk",
        "source": "AeroPrecipe (aeroprecipe.com)",
        "barista": "AeroPrecipe 社群",
        "baristaEn": "AeroPrecipe Community",
        "title": "熱卡布奇諾（手壓綿密厚奶泡版）",
        "titleEn": "Hot AeroPress Cappuccino",
        "name": "愛樂壓｜熱卡布奇諾",
        "badge": "綿密厚奶泡經典",
        "badgeEn": "Thick Foam Cappuccino",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "中焙",
        "dose": 22,
        "temp": 94,
        "waterSource": "軟水 ＋ 溫熱全脂鮮奶 125g（乳脂 ≥ 3.7%）",
        "grindGuide": "細研磨（C5 Pro 刻度 5.2–8.1）",
        "grindGuideEn": "Fine (C5 Pro dial 5.2–8.1)",
        "grindMinUm": 350,
        "grindMaxUm": 450,
        "grindLevel": "細研磨",
        "grindLevelEn": "Fine",
        "summary": "重現經典卡布的豐厚咖啡感與雲朵奶泡：使用高粉量 22g 配 90g 94°C 熱水反壓攪拌 45 秒榨出飽滿基底，融合 125g 打發至體積兩倍大的全脂厚奶泡。",
        "summaryEn": "Bold home cappuccino from AeroPrecipe: 22 g coffee inverted with 90 g water at 94°C, stirred 45s and pressed, topped with 125 g whole milk frothed to double volume.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 5.2–8.1，約 350–450 μm）。乳脂含量 3.7% 以上的全脂鮮奶打出來的厚奶泡最綿密耐久。法壓壺抽打牛奶約 30–40 秒即可達到接近卡布奇諾的豐盈泡沫厚度。【資料來源】AeroPrecipe (aeroprecipe.com)",
        "drinkIngredients": [
          {
            "name": "溫熱全脂鮮奶（乳脂 ≥ 3.7%）",
            "nameEn": "Warm whole milk (≥3.7% fat)",
            "amount": 125,
            "unit": "g",
            "note": "打發至體積約 2 倍",
            "noteEn": "froth until doubled in volume"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 12,
            "water": 90,
            "note": "【反壓法】倒入 90g 94°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 45,
            "water": 0,
            "note": "持續攪拌 45 秒拉高萃取強度與厚實感"
          },
          {
            "type": "等待／斷水",
            "sec": 15,
            "water": 0,
            "note": "鎖緊濕濾紙蓋並排氣翻轉"
          },
          {
            "type": "下壓",
            "sec": 28,
            "water": 0,
            "note": "穩定壓出約 55g 濃萃，倒入 125g 打發兩倍大的熱厚奶泡"
          }
        ]
      },
      {
        "id": "drink-flat-white-aeropress",
        "category": "drinks",
        "drinkGroup": "milk",
        "source": "AeroPrecipe (aeroprecipe.com)",
        "barista": "AeroPrecipe 社群",
        "baristaEn": "AeroPrecipe Community",
        "title": "熱澳白 Flat White（愛樂壓雙份濃萃）",
        "titleEn": "Hot AeroPress Flat White",
        "name": "愛樂壓｜熱澳白 Flat White",
        "badge": "紐澳絲滑濃奶咖",
        "badgeEn": "Silky Flat White",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 雙層濾紙",
        "roast": "中深焙",
        "dose": 18,
        "temp": 94,
        "waterSource": "軟水 ＋ 溫熱全脂鮮奶 100g（60°C）",
        "grindGuide": "細研磨（C5 Pro 刻度 5–7.1）",
        "grindGuideEn": "Fine (C5 Pro dial 5–7.1)",
        "grindMinUm": 320,
        "grindMaxUm": 420,
        "grindLevel": "細研磨",
        "grindLevelEn": "Fine",
        "summary": "強調咖啡主角地位的澳式奶咖：以 18g 粉配 70g 水壓出約 50g 高濃度基底，搭配比例精準的 100g（1:2）60°C 細薄絲滑微奶泡，口感飽滿集中。",
        "summaryEn": "Coffee-forward Flat White ratio (1:2): brew an 18 g : 70 g concentrate yielding ~50 g rich coffee, finished with 100 g velvety microfoamed whole milk at 60°C.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 5–7.1，約 320–420 μm）。和卡布／拿鐵最大差別在於「薄奶泡＋小杯高濃度（約 150ml 總量）」。加熱牛奶控制在 58–62°C 乳糖甜感最高，搭配法壓壺輕打 10–15 下即可形成薄微泡。【資料來源】AeroPrecipe (aeroprecipe.com)",
        "drinkIngredients": [
          {
            "name": "溫熱全脂鮮奶（60°C 薄奶泡）",
            "nameEn": "Warm whole milk (60°C microfoam)",
            "amount": 100,
            "unit": "g"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 10,
            "water": 70,
            "note": "【反壓法或控流蓋】倒入 70g 94°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 20,
            "water": 0,
            "note": "攪拌 20 秒最大化醇厚咖啡感"
          },
          {
            "type": "等待／斷水",
            "sec": 30,
            "water": 0,
            "note": "浸泡至 1:00"
          },
          {
            "type": "下壓",
            "sec": 25,
            "water": 0,
            "note": "穩定壓出約 50g 濃萃，融合 100g 60°C 薄奶泡全脂鮮奶"
          }
        ]
      },
      {
        "id": "drink-brown-sugar-hot-latte",
        "category": "drinks",
        "drinkGroup": "milk",
        "source": "茶維亞 teavoya.com.tw / 成真咖啡",
        "barista": "茶維亞 / 成真咖啡",
        "baristaEn": "Teavoya / ComeTrue Coffee",
        "title": "熱黑糖鮮奶拿鐵（愛樂壓）",
        "titleEn": "Hot Brown Sugar Latte (AeroPress)",
        "name": "愛樂壓熱飲｜黑糖鮮奶拿鐵",
        "badge": "暖甜黑糖奶咖",
        "badgeEn": "Hot Brown Sugar Latte",
        "method": "愛樂壓",
        "dripper": "AeroPress",
        "shape": "其他／不適用",
        "material": "樹脂／塑膠",
        "filter": "AeroPress 單層濾紙",
        "roast": "中深焙",
        "dose": 16,
        "temp": 88,
        "waterSource": "軟水 ＋ 熱全脂鮮奶 180g ＋ 黑糖粉 12g",
        "grindGuide": "細研磨（C5 Pro 刻度 5.2–8.1）",
        "grindGuideEn": "Fine (C5 Pro dial 5.2–8.1)",
        "grindMinUm": 350,
        "grindMaxUm": 450,
        "grindLevel": "細研磨",
        "grindLevelEn": "Fine",
        "summary": "台灣咖啡館秋冬經典口訣「15–16g 粉配 100g 水＋12g 黑糖＋180g 熱牛奶」：熱濃萃直接壓在杯底黑糖粉上化開，倒入 60°C 熱奶泡並於表面薄撒黑糖。",
        "summaryEn": "Taiwanese café classic hot latte: press a 16 g : 100 g concentrate at 88°C directly over 12 g brown sugar, top with 180 g steamed whole milk, and dust the foam with brown sugar.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 5.2–8.1，約 350–450 μm）。若換成 12g 龍眼蜜即變成「熱蜂蜜鮮奶拿鐵」，同樣趁熱先融化再加奶。偏好微糖可將黑糖調整為 6–8g，或省略頂層黑糖粉裝飾。【資料來源】茶維亞 teavoya.com.tw / 成真咖啡",
        "drinkIngredients": [
          {
            "name": "熱全脂鮮奶（60°C）",
            "nameEn": "Hot whole milk (~60°C)",
            "amount": 180,
            "unit": "g"
          },
          {
            "name": "黑糖粉（減糖可改 6–8g）",
            "nameEn": "Brown sugar",
            "amount": 12,
            "unit": "g",
            "note": "可改蜂蜜做蜂蜜拿鐵",
            "noteEn": "swap for honey if desired"
          }
        ],
        "steps": [
          {
            "type": "注水",
            "sec": 12,
            "water": 100,
            "note": "【反壓法】倒入 100g 88°C 熱水"
          },
          {
            "type": "攪拌",
            "sec": 15,
            "water": 0,
            "note": "攪拌 15 秒帶出堅果可可圓潤感"
          },
          {
            "type": "等待／斷水",
            "sec": 33,
            "water": 0,
            "note": "靜置浸泡至 1:00"
          },
          {
            "type": "下壓",
            "sec": 25,
            "water": 0,
            "note": "壓入預放 12g 黑糖粉的溫杯中拌融，再倒入 180g 熱鮮奶／奶泡"
          }
        ]
      },
      {
        "id": "drink-vietnamese-egg-coffee-hot",
        "category": "drinks",
        "drinkGroup": "milk",
        "source": "Tara’s Multicultural Table / 矩陣咖啡 / iCook",
        "barista": "河內傳統蛋咖啡",
        "baristaEn": "Hanoi Egg Coffee Classic",
        "title": "越式蛋咖啡（熱・Cà Phê Trứng）",
        "titleEn": "Hot Vietnamese Egg Coffee (Ca Phe Trung)",
        "name": "越式 Phin｜熱蛋咖啡",
        "badge": "液體提拉米蘇",
        "badgeEn": "Vietnamese Egg Coffee",
        "method": "越南滴濾壺",
        "dripper": "越南滴濾壺 Phin",
        "shape": "平底",
        "material": "金屬",
        "filter": "金屬濾網",
        "roast": "深焙",
        "dose": 15,
        "temp": 95,
        "waterSource": "軟水 ＋ 蛋黃 1 顆 ＋ 煉乳 40g ＋ 香草精",
        "grindGuide": "中細研磨（C5 Pro 刻度 10.2–15.1）",
        "grindGuideEn": "Medium-fine (C5 Pro dial 10.2–15.1)",
        "grindMinUm": 550,
        "grindMaxUm": 680,
        "grindLevel": "中細研磨",
        "grindLevelEn": "Medium-fine",
        "summary": "重現河內百年老店傳奇「液體提拉米蘇」：Phin 滴濾 15g 深焙粉（15g 悶蒸＋65g 續注），頂層鋪上以 1 顆殺菌蛋黃、40g 煉乳與香草精打發 3–5 分鐘的雲朵蛋奶霜。",
        "summaryEn": "Legendary Hanoi “liquid tiramisu”: slow-drip 15 g dark roast with 80 g hot water in a Phin filter, crowned with a glossy whipped custard of 1 pasteurized egg yolk, 40 g condensed milk, and vanilla.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 10.2–15.1，約 550–680 μm）。務必選用新鮮「生食級／巴氏殺菌蛋」製作蛋奶霜，亦可用 70°C 溫水隔水打發增添安心感與綿密度。減糖可將煉乳調整至 25–30g。表面可薄撒無糖可可粉提香。【資料來源】Tara’s Multicultural Table / 矩陣咖啡 / iCook",
        "drinkIngredients": [
          {
            "name": "生食級／殺菌蛋黃（1 顆）",
            "nameEn": "Pasteurized egg yolk (1 large)",
            "amount": 16,
            "unit": "g"
          },
          {
            "name": "甜煉乳（打發蛋霜用）",
            "nameEn": "Sweetened condensed milk",
            "amount": 40,
            "unit": "g",
            "note": "減糖可改 25–30g",
            "noteEn": "use 25–30g for lighter sweet"
          },
          {
            "name": "香草精（約 ½ 茶匙）",
            "nameEn": "Vanilla extract (½ tsp)",
            "amount": 2.5,
            "unit": "g"
          },
          {
            "name": "無糖可可粉（裝飾）",
            "nameEn": "Cocoa powder (dusting)",
            "amount": 0,
            "unit": "",
            "note": "少許撒表面",
            "noteEn": "light dusting"
          }
        ],
        "steps": [
          {
            "type": "悶蒸注水",
            "sec": 60,
            "water": 15,
            "note": "輕放金屬壓片，倒入 15g 95°C 熱水悶蒸 1 分鐘"
          },
          {
            "type": "注水",
            "sec": 15,
            "water": 65,
            "note": "補注 65g 熱水（累計 80g）並蓋上壺蓋"
          },
          {
            "type": "滴濾／等待完成",
            "sec": 240,
            "water": 0,
            "note": "慢滴約 4–5 分鐘；同時把蛋黃 16g＋煉乳 40g＋香草精 2.5g 高速打發至淡黃濃稠緞帶狀"
          },
          {
            "type": "攪拌",
            "sec": 30,
            "water": 0,
            "note": "將厚蛋奶霜輕輕勺浮於熱咖啡表面，薄撒無糖可可粉即可享用"
          }
        ]
      },
      {
        "id": "drink-hot-cafe-au-lait-switch",
        "category": "drinks",
        "drinkGroup": "milk",
        "source": "Rethink Cafe / Good Switch Coffee",
        "barista": "Rethink Cafe / Good Switch",
        "baristaEn": "Rethink Cafe / Good Switch",
        "title": "法式熱咖啡歐蕾（HARIO Switch 1:13）",
        "titleEn": "Hot French Café au Lait (HARIO Switch)",
        "name": "Switch 浸泡｜法式熱歐蕾",
        "badge": "溫潤經典歐蕾",
        "badgeEn": "Classic Hot au Lait",
        "method": "浸泡式",
        "dripper": "HARIO Switch",
        "shape": "浸泡／閥門式",
        "material": "玻璃",
        "filter": "V60 漂白濾紙",
        "roast": "中深焙",
        "dose": 20,
        "temp": 93,
        "waterSource": "軟水 ＋ 溫熱全脂鮮奶 200g（1:1 比例）",
        "grindGuide": "中研磨（C5 Pro 刻度 12.1 ～ 1圈0.2）",
        "grindGuideEn": "Medium (C5 Pro dial 12.1 to 1r 0.2)",
        "grindMinUm": 600,
        "grindMaxUm": 720,
        "grindLevel": "中研磨",
        "grindLevelEn": "Medium",
        "summary": "遵循法式歐蕾「1:1 濃咖啡配熱牛奶」傳統：HARIO Switch 關閥採 1:13 比例（20g : 260g）全浸泡 90 秒後放流取得約 215g 飽滿咖啡液，與 200g 熱牛奶溫柔融合。",
        "summaryEn": "Traditional 1:1 French Café au Lait brewed on HARIO Switch: close the valve for a 20 g : 260 g (1:13) 90-second steep at 93°C, draw down (~215 g yield), and mix with 200 g hot milk.",
        "notes": "【推薦研磨】undefined（C5 Pro 刻度約 12.1 ～ 1圈0.2，約 600–720 μm）。傳統法式歐蕾不需厚奶泡，只需溫熱至 60°C 滑順牛奶直接倒入馬克杯／大碗享用；Switch 的浸泡萃取能帶來溫厚圓潤的堅果焦糖甜，早晨配可頌絕佳。【資料來源】Rethink Cafe / Good Switch Coffee",
        "drinkIngredients": [
          {
            "name": "溫熱全脂鮮奶（60°C）",
            "nameEn": "Hot whole milk (~60°C)",
            "amount": 200,
            "unit": "g",
            "note": "傳統 1:1 等比例",
            "noteEn": "traditional 1:1 ratio with coffee"
          }
        ],
        "steps": [
          {
            "type": "開關閥門",
            "sec": 5,
            "water": 0,
            "note": "關閉 Switch 閥門"
          },
          {
            "type": "悶蒸注水",
            "sec": 25,
            "water": 60,
            "note": "0:05 倒入 60g 93°C 熱水並輕拌均勻悶蒸"
          },
          {
            "type": "注水",
            "sec": 20,
            "water": 200,
            "note": "0:30 補注 200g 熱水（累計 260g）"
          },
          {
            "type": "等待／斷水",
            "sec": 40,
            "water": 0,
            "note": "關閥靜置浸泡至總時間 1:30"
          },
          {
            "type": "開關閥門",
            "sec": 5,
            "water": 0,
            "note": "打開閥門放流"
          },
          {
            "type": "滴濾／等待完成",
            "sec": 40,
            "water": 0,
            "note": "約 2:15 濾完（約得 215g 咖啡液），與 200g 熱牛奶等比調和即成"
          }
        ]
      }
  ];

  function recipeSums(r) {
    let brewWater = 0;
    let totalSec = 0;
    let postWater = 0;
    let postIce = 0;
    let pours = 0;
    for (const s of r.steps) {
      if (MANUAL_SET.has(s.type)) {
        if (s.type === STEP_TYPES[11]) postIce += Number(s.water) || 0;
        else postWater += Number(s.water) || 0;
      } else {
        totalSec += Number(s.sec) || 0;
        if (POUR_SET.has(s.type)) {
          brewWater += Number(s.water) || 0;
          pours++;
        }
      }
    }
    brewWater = Math.round(brewWater * 10) / 10;
    postWater = Math.round(postWater * 10) / 10;
    postIce = Math.round(postIce * 10) / 10;
    const totalInput = Math.round((brewWater + postWater + postIce) * 10) / 10;
    return { brewWater, totalSec, postWater, postIce, pours, totalInput };
  }

  function fmtScaledNum(val, factor) {
    const n = Math.round(Number(val) * factor * 10) / 10;
    return Number.isInteger(n) ? String(n) : String(n);
  }

  function scaleGramText(text, factor) {
    if (typeof text !== 'string' || !text || !Number.isFinite(factor) || Math.abs(factor - 1) < 1e-6) return text;
    return text.replace(
      /(\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)+|\d+(?:\.\d+)?\s*[–\-~～]\s*\d+(?:\.\d+)?|\d+(?:\.\d+)?)(\s*g)(?![A-Za-z/／])/g,
      (match, nums, unit) => nums.replace(/\d+(?:\.\d+)?/g, n => fmtScaledNum(n, factor)) + unit
    );
  }

  function scaleRecipeToDose(recipe, targetDose) {
    if (!targetDose || !Number.isFinite(targetDose) || targetDose <= 0) return recipe;
    const nextDose = Math.min(200, Math.max(0.1, Math.round(targetDose * 10) / 10));
    const factor = nextDose / recipe.dose;
    if (Math.abs(factor - 1) < 1e-6) return recipe;

    const scaled = copy(recipe);
    scaled.dose = nextDose;
    if (typeof scaled.notes === 'string' && scaled.notes) {
      scaled.notes = scaleGramText(scaled.notes, factor).slice(0, 3000);
    }
    scaled.steps = scaled.steps.map(s => {
      const next = { ...s };
      if (POUR_SET.has(next.type) || MANUAL_SET.has(next.type)) {
        next.water = Math.min(3000, round1(next.water * factor));
      }
      if (typeof next.note === 'string' && next.note) {
        next.note = scaleGramText(next.note, factor).slice(0, 1000);
      }
      return next;
    });
    return scaled;
  }

  function buildRecipeFromTemplate(tpl, options = {}) {
    const lang = options.lang || 'zh-Hant';
    const targetDose = (options.targetDose && Number.isFinite(Number(options.targetDose)))
      ? Math.min(200, Math.max(0.1, round1(Number(options.targetDose))))
      : tpl.dose;

    const tasteMode = options.tasteMode || 'balance';
    const strengthMode = options.strengthMode || 'standard';
    const factor = targetDose / tpl.dose;
    const isDoseScaled = Math.abs(factor - 1) > 1e-6;

    let steps = copy(tpl.steps);
    if (tpl.custom46) {
      const totalWater = Math.min(10000, round1(tpl.baseTotalWater * factor));
      steps = buildTetsu46Steps(totalWater, tasteMode, strengthMode, lang);
    } else if (isDoseScaled) {
      steps = steps.map(s => {
        const next = { ...s };
        if (POUR_SET.has(next.type) || MANUAL_SET.has(next.type)) {
          next.water = Math.min(3000, round1(next.water * factor));
        }
        if (typeof next.note === 'string' && next.note) {
          next.note = scaleGramText(next.note, factor).slice(0, 1000);
        }
        return next;
      });
    }

    let suffix = '';
    if (tpl.custom46) {
      const tMap = lang === 'en'
        ? { balance: 'Balanced', sweet: 'Sweet', bright: 'Bright' }
        : { balance: '平衡', sweet: '偏甜', bright: '偏酸' };
      const sMap = lang === 'en'
        ? { light: 'Light', standard: 'Std', strong: 'Strong' }
        : { light: '清爽', standard: '標準', strong: '濃郁' };
      suffix = ` (${tMap[tasteMode]}·${sMap[strengthMode]})`;
    }

    const scaledNotes = isDoseScaled ? scaleGramText(String(tpl.notes || ''), factor) : String(tpl.notes || '');

    const r = {
      id: newId(),
      favorite: false,
      name: (tpl.name + suffix).slice(0, 300),
      method: tpl.method,
      dripper: tpl.dripper,
      shape: tpl.shape,
      material: tpl.material,
      filter: tpl.filter || '',
      grinder: '',
      grind: '',
      grindGuide: tpl.grindGuide || '',
      grindGuideEn: tpl.grindGuideEn || '',
      grindMinUm: tpl.grindMinUm,
      grindMaxUm: tpl.grindMaxUm,
      grindLevel: tpl.grindLevel || '',
      grindLevelEn: tpl.grindLevelEn || '',
      dose: targetDose,
      temp: tpl.temp,
      waterSource: tpl.waterSource || '',
      cold: 0,
      ice: 0,
      bean: '',
      roaster: '',
      origin: '',
      process: '',
      roast: tpl.roast || '未填',
      roastDate: '',
      openDate: '',
      notes: scaledNotes.slice(0, 3000),
      steps
    };
    return r;
  }

  const isDrinkRecipe = c => Boolean(c && (c.category === 'drinks' || c.drinkGroup));

  function scaleDrinkIngredients(tpl, targetDose) {
    if (!tpl || !Array.isArray(tpl.drinkIngredients) || !tpl.drinkIngredients.length) return [];
    const baseDose = Number(tpl.dose) || 1;
    const nextDose = (targetDose && Number.isFinite(Number(targetDose)) && Number(targetDose) > 0) ? Number(targetDose) : baseDose;
    const factor = nextDose / baseDose;
    return tpl.drinkIngredients.map(item => {
      const rawAmt = Number(item.amount);
      const hasAmount = Number.isFinite(rawAmt) && rawAmt > 0;
      const scaledAmount = hasAmount ? Math.round(rawAmt * factor * 10) / 10 : 0;
      return {
        ...item,
        amount: scaledAmount
      };
    });
  }

  if (typeof window !== 'undefined') {
    window.CoffeeScaleGramText = scaleGramText;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CHAMPIONS, buildTetsu46Steps, buildRecipeFromTemplate, scaleRecipeToDose, scaleGramText, recipeSums, isDrinkRecipe, scaleDrinkIngredients };
  }

  if (typeof document === 'undefined' || document.getElementById('coffeeChampionDialog')) return;

  const isEn = () => document.documentElement.lang === 'en';
  const L = (zh, en) => (isEn() ? en : zh);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  // Inject OLED Monochrome Styles matching Scheme C
  if (!document.getElementById('coffeeChampionStyle')) {
    const style = document.createElement('style');
    style.id = 'coffeeChampionStyle';
    style.textContent = String.raw`
      .champ-trigger-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        background: rgba(226, 168, 99, 0.13) !important;
        border: 1.5px solid rgba(226, 168, 99, 0.42) !important;
        color: #f3cfa0 !important;
        font-weight: 600 !important;
        border-radius: 13px !important;
        padding: 9px 14px !important;
        min-height: 44px;
        transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;
      }
      .champ-trigger-btn:hover {
        background: linear-gradient(135deg, #e7b26f, #d3944b) !important;
        color: #140e09 !important;
        border-color: #e7b26f !important;
        box-shadow: 0 4px 16px rgba(226, 168, 99, 0.25);
      }
      #openChampionLibraryGuide {
        display: flex;
        width: 100%;
        margin: 10px 0 16px !important;
      }
      #coffeeChampionDialog {
        box-sizing: border-box;
        width: min(920px, calc(100% - 24px)) !important;
        max-width: calc(100% - 24px) !important;
        max-height: 90vh;
        background: linear-gradient(180deg, #181411 0%, #110e0c 100%) !important;
        border: 1px solid rgba(245, 222, 195, 0.16) !important;
        border-radius: 20px !important;
        padding: 18px !important;
        color: #f5efe6 !important;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.78);
      }
      .champ-head {
        display: flex;
        flex-wrap: nowrap;
        justify-content: space-between;
        align-items: flex-start;
        gap: 10px;
        margin-bottom: 12px;
        padding-bottom: 10px;
        border-bottom: 1px solid rgba(245, 222, 195, 0.1);
      }
      .champ-head > div {
        min-width: 0;
        flex: 1 1 auto;
      }
      .champ-head > button {
        flex-shrink: 0;
        margin: 0 !important;
        padding: 6px 12px !important;
        min-height: 36px !important;
        font-size: 13.5px !important;
        white-space: nowrap;
      }
      .champ-head h2 {
        margin: 0;
        font-size: 1.25rem;
        color: #f5efe6;
      }
      .champ-controls {
        display: grid;
        gap: 12px;
        margin-bottom: 16px;
      }
      .champ-cats, .champ-dose-bar, .champ-pills {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .champ-pill {
        margin: 0 !important;
        min-height: 36px !important;
        padding: 5px 12px !important;
        font-size: 13.5px !important;
        border-radius: 999px !important;
        background: #211b17 !important;
        border: 1px solid rgba(245, 222, 195, 0.14) !important;
        color: #d6cbbd !important;
      }
      .champ-pill[aria-pressed="true"] {
        background: linear-gradient(135deg, #e7b26f, #d3944b) !important;
        color: #140e09 !important;
        border-color: #e7b26f !important;
        font-weight: 700 !important;
        box-shadow: 0 2px 10px rgba(226, 168, 99, 0.22);
      }
      .champ-dose-wrap {
        background: #1c1714;
        border: 1px solid rgba(245, 222, 195, 0.12);
        border-radius: 14px;
        padding: 10px 14px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .champ-dose-custom {
        width: 88px !important;
        min-height: 36px !important;
        padding: 4px 10px !important;
        font-size: 14px !important;
        font-family: 'JetBrains Mono', monospace;
      }
      .champ-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
      }
      @media (max-width: 720px) {
        .champ-grid {
          grid-template-columns: 1fr;
        }
      }
      @media (max-width: 599px) {
        #coffeeChampionDialog {
          padding: 14px !important;
          border-radius: 16px !important;
        }
        .champ-head {
          margin-bottom: 10px;
          padding-bottom: 8px;
        }
        .champ-head h2 {
          font-size: 1.12rem;
        }
        .champ-head p {
          display: none;
        }
        .champ-controls {
          gap: 8px;
          margin-bottom: 12px;
        }
        .champ-cats {
          flex-wrap: nowrap;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          padding-bottom: 4px;
        }
        .champ-cats .champ-pill {
          flex-shrink: 0;
          white-space: nowrap;
          min-height: 34px !important;
          padding: 4px 10px !important;
          font-size: 13px !important;
        }
        .champ-dose-wrap {
          padding: 8px 10px;
          gap: 6px;
        }
        .champ-card {
          padding: 14px;
        }
      }
      .champ-card {
        background: #1f1a17;
        border: 1px solid rgba(245, 222, 195, 0.12);
        border-radius: 16px;
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .champ-card-top {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 6px;
      }
      .champ-badge {
        display: inline-block;
        font-size: 12px;
        padding: 3px 10px;
        border-radius: 999px;
        background: linear-gradient(135deg, #e7b26f, #d3944b);
        color: #140e09;
        font-weight: 700;
      }
      .champ-barista {
        font-size: 13px;
        color: #b5a899;
      }
      .champ-title {
        margin: 0;
        font-size: 1.08rem;
        color: #f5efe6;
        font-weight: 600;
      }
      .champ-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .champ-chip {
        font-size: 12px;
        padding: 3px 8px;
        border-radius: 8px;
        background: rgba(245, 222, 195, 0.06);
        border: 1px solid rgba(245, 222, 195, 0.12);
        color: #e6dccf;
        font-family: 'JetBrains Mono', 'Noto Sans TC', monospace;
      }
      .champ-chip.scaled {
        background: rgba(226, 168, 99, 0.16);
        border-color: rgba(226, 168, 99, 0.42);
        color: #f7d8af;
      }
      .champ-desc {
        margin: 0;
        font-size: 13.5px;
        line-height: 1.55;
        color: #cfc5b8;
      }
      .champ-46-box {
        background: #171310;
        border: 1px solid rgba(245, 222, 195, 0.14);
        border-radius: 12px;
        padding: 10px;
        display: grid;
        gap: 8px;
      }
      .champ-46-row {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .champ-46-label {
        font-size: 12px;
        color: #b5a899;
      }
      .champ-steps-details {
        background: #171310;
        border: 1px solid rgba(245, 222, 195, 0.1);
        border-radius: 12px;
        padding: 8px 12px;
      }
      .champ-steps-details summary {
        font-size: 13.5px !important;
        margin: 0 !important;
        color: #e6dccf;
      }
      .champ-step-list {
        margin: 8px 0 0;
        padding-left: 18px;
        font-size: 13px;
        line-height: 1.6;
        color: #cfc5b8;
      }
      .champ-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: auto;
        padding-top: 6px;
      }
      .champ-btn-primary {
        flex: 1 1 100%;
        margin: 0 !important;
        background: linear-gradient(135deg, #e7b26f, #d3944b) !important;
        color: #140e09 !important;
        border-color: #e7b26f !important;
        font-weight: 700 !important;
      }
      .champ-btn-sec {
        flex: 1 1 calc(50% - 4px);
        margin: 0 !important;
        font-size: 13.5px !important;
      }
      .champ-card-clickable {
        cursor: pointer;
        transition: border-color 0.16s ease, background 0.16s ease, transform 0.12s ease;
      }
      .champ-card-clickable:hover,
      .champ-card-clickable:focus-visible {
        border-color: rgba(226, 168, 99, 0.45) !important;
        background: #251f1b;
        outline: none;
      }
      .champ-desc-clamp {
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .champ-card-cue {
        margin-top: auto;
        padding-top: 4px;
        font-size: 13px;
        font-weight: 600;
        color: #e2a863;
        text-align: right;
      }
      .champ-detail {
        display: grid;
        gap: 14px;
      }
      .champ-detail-nav {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding-bottom: 10px;
        border-bottom: 1px solid rgba(245, 222, 195, 0.1);
      }
      .champ-detail-nav button {
        margin: 0 !important;
        min-height: 38px !important;
        padding: 6px 12px !important;
        font-size: 13.5px !important;
      }
      .champ-metrics {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
      }
      .champ-metric {
        background: #1f1a17;
        border: 1px solid rgba(245, 222, 195, 0.12);
        border-radius: 12px;
        padding: 10px 8px;
        text-align: center;
      }
      .champ-metric span {
        display: block;
        font-size: 12px;
        color: #b5a899;
      }
      .champ-metric strong {
        display: block;
        margin-top: 4px;
        font-size: 18px;
        font-family: 'JetBrains Mono', monospace;
        color: #f3cfa0;
      }
      @media (max-width: 520px) {
        .champ-metrics {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .champ-detail-box {
        background: #1a1512;
        border: 1px solid rgba(245, 222, 195, 0.11);
        border-radius: 14px;
        padding: 12px 14px;
      }
      .champ-detail-box h4 {
        margin: 0 0 8px;
        font-size: 14.5px;
        color: #f3cfa0;
      }
      .champ-detail-steps {
        margin: 0;
        padding: 0;
        list-style: none;
        display: grid;
        gap: 8px;
      }
      .champ-detail-step {
        background: #231d19;
        border: 1px solid rgba(245, 222, 195, 0.08);
        border-radius: 10px;
        padding: 10px 12px;
        font-size: 13.5px;
        line-height: 1.55;
      }
      .champ-detail-step-head {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 6px;
        font-weight: 600;
        color: #f5efe6;
        margin-bottom: 3px;
      }
      .champ-detail-step-time {
        font-family: 'JetBrains Mono', monospace;
        font-size: 12.5px;
        color: #e2a863;
      }
      .champ-detail-step-note {
        color: #d6cbbd;
        font-size: 13px;
      }
      .champ-filter-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }
      .champ-search-input {
        flex: 1 1 220px;
        min-height: 38px !important;
        padding: 6px 12px !important;
        font-size: 13.5px !important;
        border-radius: 10px !important;
      }
      .champ-grinder-select {
        flex: 0 1 260px;
        min-height: 38px !important;
        padding: 6px 10px !important;
        font-size: 13.5px !important;
        border-radius: 10px !important;
      }
      .champ-drippers {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .champ-count-note {
        font-size: 12.5px;
        color: #b5a899;
        margin: 0;
      }
      .champ-empty {
        grid-column: 1 / -1;
        text-align: center;
        padding: 28px 14px;
        border-radius: 14px;
        border: 1px dashed rgba(245, 222, 195, 0.22);
        color: #b5a899;
        font-size: 14px;
      }
      .champ-detail-head-row {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
      }
      .champ-detail-head-row h4 {
        margin: 0 !important;
      }
      .champ-select-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      @media (max-width: 520px) {
        .champ-select-row {
          grid-template-columns: 1fr;
        }
      }
      .champ-select-row select {
        width: 100% !important;
        max-width: none !important;
      }
      .champ-count-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .champ-reset-filter {
        margin: 0 !important;
        min-height: 28px !important;
        padding: 2px 10px !important;
        font-size: 12px !important;
      }
      .champ-star-btn {
        display: inline-flex !important;
        align-items: center;
        justify-content: center;
        gap: 4px;
        min-width: 34px !important;
        min-height: 34px !important;
        padding: 4px 8px !important;
        margin: 0 0 0 auto !important;
        border-radius: 6px !important;
        background: transparent !important;
        border: 1px solid var(--rule, rgba(245, 222, 195, 0.16)) !important;
        color: var(--ink-2, #b5a899) !important;
        font-size: 12.5px !important;
        line-height: 1 !important;
        cursor: pointer;
        flex-shrink: 0;
        transition: transform 140ms cubic-bezier(0.23, 1, 0.32, 1), color 150ms ease, border-color 150ms ease, background-color 150ms ease;
      }
      .champ-star-btn:active {
        transform: scale(0.92);
      }
      .champ-star-btn[aria-pressed="true"] {
        color: var(--accent, #e2a863) !important;
        border-color: var(--accent-border, rgba(226, 168, 99, 0.5)) !important;
        background: var(--accent-soft, rgba(226, 168, 99, 0.14)) !important;
        font-weight: 600;
      }
      .champ-star-btn svg {
        width: 15px;
        height: 15px;
        display: block;
        flex-shrink: 0;
      }
      .champ-subcats {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        padding: 6px 0 2px;
        border-top: 1px solid rgba(245, 222, 195, 0.1);
      }
      .champ-subcats .champ-pill {
        min-height: 30px !important;
        padding: 3px 11px !important;
        font-size: 12.5px !important;
      }
      .champ-ing-list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 6px;
      }
      .champ-ing-item {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 10px;
        padding: 6px 10px;
        border-radius: 8px;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(245, 222, 195, 0.1);
        font-size: 13px;
      }
      .champ-ing-name {
        color: #f4efe8;
      }
      .champ-ing-note {
        color: #b5a899;
        font-size: 11.5px;
        margin-left: 6px;
      }
      .champ-ing-amt {
        color: var(--accent, #e2a863);
        font-weight: 600;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .champ-source-line {
        margin: 8px 0 0;
        font-size: 12px;
        color: #9e9386;
      }
    `;
    document.head.append(style);
  }

  const CHAMP_FAV_KEY = 'yiyu-coffee-champ-favorites';
  function loadChampFavs() {
    try {
      const raw = localStorage.getItem(CHAMP_FAV_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr.filter(x => typeof x === 'string') : []);
    } catch (e) {
      return new Set();
    }
  }
  const champFavs = loadChampFavs();
  function saveChampFavs() {
    try { localStorage.setItem(CHAMP_FAV_KEY, JSON.stringify([...champFavs])); } catch (e) {}
  }
  function isChampFav(id) {
    return champFavs.has(id);
  }
  function toggleChampFav(id) {
    if (champFavs.has(id)) champFavs.delete(id);
    else champFavs.add(id);
    saveChampFavs();
    return champFavs.has(id);
  }
  const STAR_OUTLINE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
  const STAR_FILLED_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

  let activeCategory = 'all';
  let activeDrinkGroup = 'all';
  let activeDripper = 'all';
  let activeDoseBand = 'all';
  let searchQuery = '';
  let champPageLimit = 36;
  let activeRecipeId = null;
  let listScrollTop = 0;
  let targetDose = null;
  let tetsuTaste = 'balance';
  let tetsuStrength = 'standard';

  const dialog = document.createElement('dialog');
  dialog.id = 'coffeeChampionDialog';
  dialog.setAttribute('data-coffee-user-text', 'true');
  document.body.append(dialog);

  const isIcedRecipe = c => c.category === 'iced' || /冰|iced/i.test(`${c.title} ${c.titleEn}`);
  const isSwitchRecipe = c => /switch/i.test(`${c.dripper || ''} ${c.title || ''} ${c.titleEn || ''}`);
  const catCount = id => (
    id === 'all' ? CHAMPIONS.length
      : id === 'favorites' ? CHAMPIONS.filter(c => isChampFav(c.id)).length
        : id === 'switch' ? CHAMPIONS.filter(isSwitchRecipe).length
          : id === 'iced' ? CHAMPIONS.filter(isIcedRecipe).length
            : id === 'drinks' ? CHAMPIONS.filter(isDrinkRecipe).length
              : CHAMPIONS.filter(c => c.category === id).length
  );
  function getCats() {
    return [
      { id: 'all', zh: `全部 (${catCount('all')})`, en: `All (${catCount('all')})` },
      { id: 'favorites', zh: `★ 常用 (${catCount('favorites')})`, en: `★ Favorites (${catCount('favorites')})` },
      { id: 'wbrc', zh: `世界冠軍 (${catCount('wbrc')})`, en: `WBrC (${catCount('wbrc')})` },
      { id: 'masters', zh: `名家經典 (${catCount('masters')})`, en: `Masters (${catCount('masters')})` },
      { id: 'switch', zh: `Switch (${catCount('switch')})`, en: `Switch (${catCount('switch')})` },
      { id: 'iced', zh: `冰沖／冰飲 (${catCount('iced')})`, en: `Iced (${catCount('iced')})` },
      { id: 'drinks', zh: `咖啡調飲 (${catCount('drinks')})`, en: `Drinks (${catCount('drinks')})` }
    ];
  }

  function ownedDrippers() {
    try {
      const items = (typeof db !== 'undefined' && db && db.equipment && Array.isArray(db.equipment.items)) ? db.equipment.items : [];
      return items.filter(x => x.type === 'dripper' && x.active !== false);
    } catch (e) {
      return [];
    }
  }

  function matchMyDrippers(c) {
    const owned = ownedDrippers();
    if (!owned.length) return true;
    return owned.some(eq => {
      const hay = `${eq.name || ''} ${eq.brand || ''} ${eq.model || ''}`.toLowerCase();
      if (/aeropress|愛樂壓/i.test(hay)) return c.method === '愛樂壓';
      if (/phin|越式|越南/i.test(hay)) return c.method === '越南滴濾壺';
      if (/switch|clever|聰明/i.test(hay) || eq.shape === '浸泡／閥門式') return c.method === '浸泡式';
      if (/kono|melitta|nel|法蘭絨|pegasus|101|102/i.test(hay) || eq.shape === '梯形') return /kono|nel|法蘭絨|melitta/i.test(c.dripper) || c.shape === '梯形';
      if (/orea|kalita|april|b75|stagg|solo/i.test(hay) || eq.shape === '平底') return /orea|kalita|april|solo/i.test(c.dripper) || c.shape === '平底';
      if (/v60|origami|deep 27|flower|星芒|ct62|driver|chemex|mugen|suiren|睡蓮/i.test(hay) || eq.shape === '錐形') return /v60|origami/i.test(c.dripper);
      return false;
    });
  }

  const DRIPPERS = [
    { id: 'all', group: 'top', zh: '全部器具', en: 'All brewers', match: () => true },
    { id: 'mine', group: 'top', zh: '★ 只看我的器具', en: '★ My brewers only', match: matchMyDrippers },
    { id: 'brand-hario', group: 'brand', zh: 'HARIO（V60 / NEO / 睡蓮 / Switch / Mugen）', en: 'HARIO (V60 / NEO / Suiren / Switch / Mugen)', match: c => /hario|v60|switch|mugen|neo|suiren|睡蓮/i.test(c.dripper) },
    { id: 'brand-switch', group: 'brand', zh: 'HARIO Switch 浸漬濾杯', en: 'HARIO Switch', match: isSwitchRecipe },
    { id: 'brand-cafec', group: 'brand', zh: 'CAFEC（花瓣 / Deep 27）', en: 'CAFEC (Flower / Deep 27)', match: c => /cafec|flower|deep 27/i.test(c.dripper) },
    { id: 'brand-kalita', group: 'brand', zh: 'Kalita（Wave 155 / 185）', en: 'Kalita (Wave 155 / 185)', match: c => /kalita/i.test(c.dripper) },
    { id: 'brand-origami', group: 'brand', zh: 'ORIGAMI 摺紙濾杯', en: 'ORIGAMI Dripper', match: c => /origami/i.test(c.dripper) },
    { id: 'brand-orea', group: 'brand', zh: 'OREA', en: 'OREA', match: c => /orea/i.test(c.dripper) },
    { id: 'brand-april', group: 'brand', zh: 'April', en: 'April', match: c => /april/i.test(c.dripper) },
    { id: 'brand-timemore', group: 'brand', zh: 'TIMEMORE 泰摩（B75 / 冰瞳）', en: 'TIMEMORE (B75 / Crystal Eye)', match: c => /timemore|b75/i.test(c.dripper) },
    { id: 'brand-kono', group: 'brand', zh: 'KONO 名門濾杯', en: 'KONO', match: c => /kono/i.test(c.dripper) },
    { id: 'brand-aeropress', group: 'brand', zh: 'AeroPress 愛樂壓', en: 'AeroPress', match: c => c.method === '愛樂壓' || /aeropress/i.test(c.dripper) },
    { id: 'brand-other', group: 'brand', zh: '其他品牌（Clever / Chemex / 法壓 / Phin）', en: 'Other (Clever / Chemex / Press / Phin)', match: c => /clever|chemex|melitta|nel|法蘭絨|法壓|french press|phin|stagg|fellow|solo|星芒|ct62/i.test(c.dripper) || c.method === '越南滴濾壺' },
    { id: 'v60', group: 'style', zh: '錐形濾杯（通用）', en: 'Conical (all)', match: c => /v60|origami|deep 27|flower|星芒|ct62|mugen|chemex/i.test(c.dripper) || c.shape === '錐形' },
    { id: 'flat', group: 'style', zh: '平底濾杯（通用）', en: 'Flat-Bottom (all)', match: c => /orea|kalita|april|solo|b75|stagg/i.test(c.dripper) || c.shape === '平底' },
    { id: 'switch', group: 'style', zh: '浸泡／閥門式', en: 'Immersion / Valve', match: c => c.method === '浸泡式' },
    { id: 'classic', group: 'style', zh: '梯形／法蘭絨', en: 'Trapezoid / Nel', match: c => /kono|nel|法蘭絨|melitta/i.test(c.dripper) || c.shape === '梯形' },
    { id: 'aeropress', group: 'style', zh: '愛樂壓', en: 'AeroPress', match: c => c.method === '愛樂壓' },
    { id: 'phin', group: 'style', zh: '越式滴濾壺 Phin', en: 'Phin', match: c => c.method === '越南滴濾壺' }
  ];

  function grinderGuideLine(tpl, en, compact) {
    const api = typeof window !== 'undefined' ? window.CoffeeGrinderGuide : null;
    if (api) return api.formatGrindGuide(tpl, { lang: en ? 'en' : 'zh-Hant', compact });
    return en ? tpl.grindGuideEn : tpl.grindGuide;
  }

  function makeGrinderSelect(id, en, onSelect) {
    const api = typeof window !== 'undefined' ? window.CoffeeGrinderGuide : null;
    if (!api) return null;
    const sel = document.createElement('select');
    sel.id = id;
    sel.className = 'champ-grinder-select';
    sel.setAttribute('aria-label', en ? 'Select grinder for calibration' : '選擇換算磨豆機');
    const currentId = api.getPreferredGrinderId();
    for (const g of api.GRINDERS) {
      const opt = document.createElement('option');
      opt.value = g.id;
      opt.textContent = (en ? 'Grinder: ' : '磨豆機：') + g.name;
      if (g.id === currentId) opt.selected = true;
      sel.append(opt);
    }
    sel.onchange = () => {
      api.setPreferredGrinderId(sel.value);
      if (typeof onSelect === 'function') onSelect();
    };
    return sel;
  }

  function filteredRecipes() {
    const dripperRule = DRIPPERS.find(d => d.id === activeDripper) || DRIPPERS[0];
    const qRaw = searchQuery.trim().toLowerCase();
    const qNorm = qRaw.replace(/46/g, '4:6').replace(/10段/g, '十段');
    return CHAMPIONS.filter(c => {
      if (activeCategory === 'favorites' && !isChampFav(c.id)) return false;
      if (activeCategory === 'switch' && !isSwitchRecipe(c)) return false;
      if (activeCategory === 'iced' && !isIcedRecipe(c)) return false;
      if (activeCategory === 'drinks') {
        if (!isDrinkRecipe(c)) return false;
        if (activeDrinkGroup !== 'all' && c.drinkGroup !== activeDrinkGroup) return false;
      } else if (activeCategory !== 'all' && activeCategory !== 'favorites' && activeCategory !== 'switch' && activeCategory !== 'iced' && c.category !== activeCategory) {
        return false;
      }
      if (!dripperRule.match(c)) return false;
      if (!qRaw) return true;
      const ingText = Array.isArray(c.drinkIngredients) ? c.drinkIngredients.map(i => `${i.name || ''} ${i.nameEn || ''}`).join(' ') : '';
      const hay = [c.name, c.title, c.titleEn, c.barista, c.baristaEn, c.dripper, c.filter, c.method, c.shape, c.roast, c.grindLevel, c.waterSource, c.summary, c.summaryEn, c.notes, c.badge, c.badgeEn, c.source || '', ingText].join(' ').toLowerCase();
      return hay.includes(qRaw) || (qNorm !== qRaw && hay.includes(qNorm));
    }).sort((a, b) => Number(isChampFav(b.id)) - Number(isChampFav(a.id)));
  }

  function stageDraftRecipe(r) {
    if (typeof run !== 'undefined' && run) {
      if (typeof msg === 'function') msg(L('請先重設計時', 'Reset the timer first'));
      return false;
    }
    const addBtn = document.getElementById('add');
    if (!addBtn || typeof window.sample !== 'function') {
      return false;
    }
    const origSample = window.sample;
    window.sample = () => copy(r);
    try {
      addBtn.click();
    } finally {
      window.sample = origSample;
    }
    // If recipe-draft-fix reused an existing 'pour' draft slot, push r into the form & draft map:
    const nameInput = document.getElementById('name');
    const doseEl = document.getElementById('dose');
    const recipesSel = document.getElementById('recipes');
    const stepBoxCount = document.querySelectorAll('#steps > .box').length;
    const firstWater = Number(document.getElementById('sw0')?.value);
    const expectedFirstWater = r.steps[0] ? Number(r.steps[0].water) : NaN;
    const tempEl = document.getElementById('temp');
    const notesEl = document.getElementById('notes');
    if (
      nameInput &&
      recipesSel &&
      typeof fill === 'function' &&
      (
        nameInput.value !== r.name ||
        (doseEl && Number(doseEl.value) !== r.dose) ||
        (tempEl && Number(tempEl.value) !== r.temp) ||
        (notesEl && notesEl.value !== r.notes) ||
        stepBoxCount !== r.steps.length ||
        firstWater !== expectedFirstWater
      )
    ) {
      const targetId = typeof selected !== 'undefined' ? selected : recipesSel.value;
      const nextDraft = copy(r);
      nextDraft.id = targetId;
      fill(nextDraft);
      if (typeof recipesSel.onchange === 'function') {
        recipesSel.onchange({ target: { value: targetId } });
      }
    }
    if (typeof render === 'function') {
      try { render(); } catch (e) {}
    }
    return true;
  }

  function brewNow(r) {
    if (!stageDraftRecipe(r)) return;
    dialog.close();
    const enterGuide = document.getElementById('coffeeEnterGuide');
    if (enterGuide) {
      enterGuide.click();
    } else {
      const guideTab = document.querySelector('nav button[data-tab="guide"]');
      if (guideTab) guideTab.click();
    }
    if (typeof msg === 'function') {
      msg(L(`已帶入「${r.name}」至引導沖煮，按下開始即可計時`, `Loaded "${r.name}" into Guided Brewing`));
    }
  }

  function loadToStudio(r) {
    if (!stageDraftRecipe(r)) return;
    dialog.close();
    const brewTab = document.querySelector('nav button[data-tab="brew"]');
    if (brewTab) brewTab.click();
    const panel = document.getElementById('coffeeRecipePanel');
    if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (typeof msg === 'function') {
      msg(L(`已載入「${r.name}」至沖煮台，可微調參數或點「編輯」另存配方`, `Loaded "${r.name}" into Brew Studio`));
    }
  }

  function saveToMyRecipes(r) {
    if (typeof db === 'undefined' || !Array.isArray(db.recipes)) return;
    if (db.recipes.length >= 500) {
      if (typeof msg === 'function') msg(L('配方已達上限', 'Recipe limit reached'));
      return;
    }
    const item = copy(r);
    const baseName = item.name;
    let uniqueName = baseName;
    let idx = 2;
    while (db.recipes.some(x => x.name === uniqueName)) {
      uniqueName = `${baseName.slice(0, 280)}（${idx++}）`;
    }
    item.name = uniqueName;
    if (typeof vr === 'function' && !vr(item)) {
      if (typeof msg === 'function') msg(L('配方格式驗證未通過', 'Recipe failed validation'));
      return;
    }
    db.recipes.push(item);
    if (typeof selected !== 'undefined') selected = item.id;
    const ok = typeof save === 'function' ? save() : true;
    if (typeof load === 'function') load();
    dialog.close();
    if (typeof msg === 'function') {
      msg(ok
        ? L(`已存入我的配方：${item.name}`, `Saved to your recipes: ${item.name}`)
        : L('目前僅暫存於記憶體，請備份', 'Saved in memory only; back up data'));
    }
  }

  function fmtSec(sec) {
    const s = Math.max(0, Math.round(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${String(rem).padStart(2, '0')}`;
  }

  function renderDetailView(tpl, en) {
    const built = buildRecipeFromTemplate(tpl, {
      lang: en ? 'en' : 'zh-Hant',
      targetDose,
      tasteMode: tetsuTaste,
      strengthMode: tetsuStrength
    });
    const sums = recipeSums(built);
    const isScaled = Math.abs(built.dose - tpl.dose) > 1e-6;
    const ratio = built.dose > 0 ? (sums.brewWater / built.dose).toFixed(1) : '—';

    const wrap = document.createElement('div');
    wrap.className = 'champ-detail';

    // Top Nav: Back to List + Close
    const nav = document.createElement('div');
    nav.className = 'champ-detail-nav';
    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.textContent = en ? '← Back to recipes' : '← 返回配方清單';
    backBtn.onclick = () => {
      activeRecipeId = null;
      targetDose = null;
      renderDialogContent();
      dialog.scrollTop = listScrollTop;
    };
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = en ? 'Close' : '關閉';
    closeBtn.onclick = () => dialog.close();
    const detailStarBtn = document.createElement('button');
    detailStarBtn.type = 'button';
    detailStarBtn.className = 'champ-star-btn';
    const starredDetail = isChampFav(tpl.id);
    detailStarBtn.setAttribute('aria-pressed', String(starredDetail));
    detailStarBtn.setAttribute('aria-label', starredDetail ? (en ? 'Remove from favorites' : '取消常用星號') : (en ? 'Add to favorites' : '加入常用星號'));
    detailStarBtn.innerHTML = `${starredDetail ? STAR_FILLED_SVG : STAR_OUTLINE_SVG}<span>${starredDetail ? (en ? 'Starred' : '已設常用') : (en ? 'Star' : '設為常用')}</span>`;
    detailStarBtn.onclick = () => {
      const nowStar = toggleChampFav(tpl.id);
      if (typeof msg === 'function') msg(nowStar ? L('已加入常用配方 ★', 'Added to favorites ★') : L('已取消常用配方', 'Removed from favorites'));
      renderDialogContent();
    };
    nav.append(backBtn, detailStarBtn, closeBtn);
    wrap.append(nav);

    // Header: Badge + Barista + Title + Summary
    const top = document.createElement('div');
    top.className = 'champ-card-top';
    top.innerHTML = `
      <span class="champ-badge">${esc(en ? tpl.badgeEn : tpl.badge)}</span>
      <span class="champ-barista">${esc(en ? tpl.baristaEn : tpl.barista)}</span>
    `;
    const h2 = document.createElement('h2');
    h2.style.margin = '0';
    h2.style.fontSize = '1.3rem';
    h2.textContent = en ? tpl.titleEn : tpl.title;
    const summaryP = document.createElement('p');
    summaryP.className = 'champ-desc';
    const rawSummary = en ? tpl.summaryEn : tpl.summary;
    summaryP.textContent = isScaled ? scaleGramText(rawSummary, built.dose / tpl.dose) : rawSummary;
    wrap.append(top, h2, summaryP);

    // 4-tile Core Metrics Grid
    const metrics = document.createElement('div');
    metrics.className = 'champ-metrics';
    for (const [k, v] of [
      [en ? 'Coffee' : '粉量', `${built.dose} g`],
      [en ? `Water (1:${ratio})` : `萃取水 (1:${ratio})`, `${sums.brewWater} g`],
      [en ? 'Temp' : '水溫', `${built.temp}°C`],
      [en ? 'Time' : '預計時間', fmtSec(sums.totalSec)]
    ]) {
      const box = document.createElement('div');
      box.className = 'champ-metric';
      box.innerHTML = `<span>${esc(k)}</span><strong>${esc(v)}</strong>`;
      metrics.append(box);
    }
    wrap.append(metrics);

    // Gear & Grind Card
    const gearBox = document.createElement('div');
    gearBox.className = 'champ-detail-box';
    const gearHead = document.createElement('div');
    gearHead.className = 'champ-detail-head-row';
    const gearTitle = document.createElement('h4');
    gearTitle.textContent = en ? 'Equipment & Recommended Grind' : '器材與推薦研磨';
    gearHead.append(gearTitle);
    const detailGrinderSel = makeGrinderSelect('champDetailGrinderSelect', en, () => renderDialogContent());
    if (detailGrinderSel) gearHead.append(detailGrinderSel);
    const gearMeta = document.createElement('div');
    gearMeta.className = 'champ-meta';
    const gearChips = [
      `<span class="champ-chip">${esc(built.dripper)}</span>`,
      built.filter ? `<span class="champ-chip">${esc(built.filter)}</span>` : '',
      built.roast && built.roast !== '未填' ? `<span class="champ-chip">${esc(built.roast)}</span>` : '',
      `<span class="champ-chip scaled">${esc(grinderGuideLine(tpl, en, false))}</span>`
    ].filter(Boolean);
    if (sums.postIce > 0) gearChips.push(`<span class="champ-chip scaled">+${sums.postIce}g ${en ? 'Ice' : '冰塊'}</span>`);
    if (sums.postWater > 0) gearChips.push(`<span class="champ-chip scaled">+${sums.postWater}g Bypass</span>`);
    if (isScaled) gearChips.push(`<span class="champ-chip scaled">${en ? `Scaled from ${tpl.dose}g` : `原 ${tpl.dose}g 已換算`}</span>`);
    gearMeta.innerHTML = gearChips.join('');
    gearBox.append(gearHead, gearMeta);
    if (tpl.source) {
      const srcP = document.createElement('p');
      srcP.className = 'champ-source-line';
      srcP.textContent = (en ? 'Source: ' : '資料來源：') + tpl.source;
      gearBox.append(srcP);
    }
    wrap.append(gearBox);

    // Drink Ingredients Card (auto-scaled with targetDose)
    const scaledIngs = scaleDrinkIngredients(tpl, built.dose);
    if (scaledIngs.length > 0) {
      const ingBox = document.createElement('div');
      ingBox.className = 'champ-detail-box';
      const ingTitle = document.createElement('h4');
      ingTitle.textContent = en
        ? `Drink Ingredients${isScaled ? ` (scaled to ${built.dose}g)` : ''}`
        : `調飲材料清單${isScaled ? `（已隨 ${built.dose}g 粉量換算）` : '（隨目標粉量自動換算）'}`;
      const ingUl = document.createElement('ul');
      ingUl.className = 'champ-ing-list';
      for (const item of scaledIngs) {
        const li = document.createElement('li');
        li.className = 'champ-ing-item';
        const nameText = en ? (item.nameEn || item.name) : item.name;
        const noteText = en ? (item.noteEn || item.note || '') : (item.note || '');
        const amtText = item.amount > 0
          ? `${item.amount}${item.unit || 'g'}`
          : (noteText || (en ? 'to taste' : '適量'));
        const showSubNote = item.amount > 0 && noteText;
        li.innerHTML = `<span class="champ-ing-name">${esc(nameText)}${showSubNote ? `<span class="champ-ing-note">(${esc(noteText)})</span>` : ''}</span><span class="champ-ing-amt">${esc(amtText)}</span>`;
        ingUl.append(li);
      }
      ingBox.append(ingTitle, ingUl);
      wrap.append(ingBox);
    }

    // Dose Scaler
    const doseWrap = document.createElement('div');
    doseWrap.className = 'champ-dose-wrap';
    const doseLabel = document.createElement('span');
    doseLabel.style.fontSize = '13.5px';
    doseLabel.style.color = '#e4e4e7';
    doseLabel.textContent = en ? 'Scale Coffee Dose:' : '目標粉量（自動換算水量）：';
    const doseBar = document.createElement('div');
    doseBar.className = 'champ-dose-bar';
    const dosePresets = [null, ...[12, 15, 18, 20, 25].filter(v => Math.abs(v - Number(tpl.dose)) > 1e-6)];
    for (const val of dosePresets) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'champ-pill';
      b.setAttribute('aria-pressed', String(targetDose === val));
      b.textContent = val === null ? (en ? `Original (${tpl.dose}g)` : `原配方 (${tpl.dose}g)`) : `${val}g`;
      b.onclick = () => {
        targetDose = val;
        renderDialogContent();
      };
      doseBar.append(b);
    }
    const customInput = document.createElement('input');
    customInput.type = 'number';
    customInput.min = '5';
    customInput.max = '100';
    customInput.step = '0.5';
    customInput.placeholder = en ? 'Custom g' : '自訂 g';
    customInput.className = 'champ-dose-custom';
    customInput.value = targetDose && ![12, 15, 18, 20, 25].includes(targetDose) ? String(targetDose) : '';
    customInput.onchange = () => {
      const v = Number(customInput.value);
      targetDose = Number.isFinite(v) && v >= 5 && v <= 100 ? v : null;
      renderDialogContent();
    };
    doseBar.append(customInput);
    doseWrap.append(doseLabel, doseBar);
    wrap.append(doseWrap);

    // Tetsu 4:6 Customizer Controls
    if (tpl.custom46) {
      const box46 = document.createElement('div');
      box46.className = 'champ-46-box';
      const r1 = document.createElement('div');
      r1.className = 'champ-46-row';
      const l1 = document.createElement('span');
      l1.className = 'champ-46-label';
      l1.textContent = en ? 'First 40% (Acidity / Sweetness balance):' : '前 40% 兩段比例（決定甜酸走向）：';
      const p1 = document.createElement('div');
      p1.className = 'champ-pills';
      for (const [id, zhLabel, enLabel] of [
        ['balance', '標準平衡 (5:5)', 'Balanced (5:5)'],
        ['sweet', '偏甜飽滿 (5:7)', 'Sweeter (5:7)'],
        ['bright', '偏酸明亮 (7:5)', 'Brighter (7:5)']
      ]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'champ-pill';
        b.setAttribute('aria-pressed', String(tetsuTaste === id));
        b.textContent = en ? enLabel : zhLabel;
        b.onclick = () => {
          tetsuTaste = id;
          renderDialogContent();
        };
        p1.append(b);
      }
      r1.append(l1, p1);

      const r2 = document.createElement('div');
      r2.className = 'champ-46-row';
      const l2 = document.createElement('span');
      l2.className = 'champ-46-label';
      l2.textContent = en ? 'Remaining 60% (Strength / Body pours):' : '後 60% 注水段數（決定濃度厚薄）：';
      const p2 = document.createElement('div');
      p2.className = 'champ-pills';
      for (const [id, zhLabel, enLabel] of [
        ['light', '清爽 (2段)', 'Light (2 pours)'],
        ['standard', '標準 (3段)', 'Standard (3 pours)'],
        ['strong', '濃郁 (4段)', 'Strong (4 pours)']
      ]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'champ-pill';
        b.setAttribute('aria-pressed', String(tetsuStrength === id));
        b.textContent = en ? enLabel : zhLabel;
        b.onclick = () => {
          tetsuStrength = id;
          renderDialogContent();
        };
        p2.append(b);
      }
      r2.append(l2, p2);
      box46.append(r1, r2);
      wrap.append(box46);
    }

    // Brewing Tips
    if (built.notes) {
      const notesBox = document.createElement('div');
      notesBox.className = 'champ-detail-box';
      notesBox.innerHTML = `<h4>${en ? 'Brewing Notes & Tips' : '沖煮要點'}</h4><p class="champ-desc" style="margin:0">${esc(built.notes)}</p>`;
      wrap.append(notesBox);
    }

    // Expanded Full Step Timeline
    const stepsBox = document.createElement('div');
    stepsBox.className = 'champ-detail-box';
    const stepsTitle = document.createElement('h4');
    stepsTitle.textContent = en
      ? `Brewing Steps (${built.steps.length} steps · ${sums.pours} pours · ${sums.brewWater}g)`
      : `完整沖煮步驟（共 ${built.steps.length} 段 · ${sums.pours} 段注水 · ${sums.brewWater}g）`;
    const ul = document.createElement('ol');
    ul.className = 'champ-detail-steps';
    let cum = 0;
    let elapsed = 0;
    built.steps.forEach((st, idx) => {
      const li = document.createElement('li');
      li.className = 'champ-detail-step';
      const isManual = MANUAL_SET.has(st.type);
      if (POUR_SET.has(st.type)) cum = Math.round((cum + st.water) * 10) / 10;
      const timeLabel = isManual ? (en ? 'Manual' : '手動確認') : `${fmtSec(elapsed)} (${st.sec}s)`;
      const amtLabel = isManual
        ? `+${st.water}g`
        : POUR_SET.has(st.type)
          ? `+${st.water}g → ${cum}g`
          : '';
      if (!isManual) elapsed += st.sec;
      const stepTypeLabel = (() => {
        if (st.type === '開關閥門') {
          const n = String(st.note || '');
          if (/關閥|關閉|close/i.test(n)) return en ? 'Close valve' : '關閉閥門';
          if (/開閥|開啟|打開|放流|open|release/i.test(n)) return en ? 'Open valve' : '開啟閥門';
        }
        return st.type;
      })();
      li.innerHTML = `
        <div class="champ-detail-step-head">
          <span>${idx + 1}. ${esc(stepTypeLabel)}${amtLabel ? ' · ' + esc(amtLabel) : ''}</span>
          <span class="champ-detail-step-time">${esc(timeLabel)}</span>
        </div>
        ${st.note ? `<div class="champ-detail-step-note">${esc(st.note)}</div>` : ''}
      `;
      ul.append(li);
    });
    stepsBox.append(stepsTitle, ul);
    wrap.append(stepsBox);

    // Bottom Actions
    const actions = document.createElement('div');
    actions.className = 'champ-actions';
    const btnBrew = document.createElement('button');
    btnBrew.type = 'button';
    btnBrew.className = 'champ-btn-primary';
    btnBrew.textContent = en ? 'Brew Now →' : '直接帶入沖煮 →';
    btnBrew.onclick = () => brewNow(built);

    const btnStudio = document.createElement('button');
    btnStudio.type = 'button';
    btnStudio.className = 'champ-btn-sec';
    btnStudio.textContent = en ? 'Load into Studio' : '載入工作室微調';
    btnStudio.onclick = () => loadToStudio(built);

    const btnSave = document.createElement('button');
    btnSave.type = 'button';
    btnSave.className = 'champ-btn-sec';
    btnSave.textContent = en ? '＋ Save to My Recipes' : '＋ 存入我的配方';
    btnSave.onclick = () => saveToMyRecipes(built);

    actions.append(btnBrew, btnStudio, btnSave);
    wrap.append(actions);

    dialog.append(wrap);
  }

  function renderDialogContent() {
    const en = isEn();
    dialog.replaceChildren();

    if (activeRecipeId) {
      const tpl = CHAMPIONS.find(c => c.id === activeRecipeId);
      if (tpl) {
        renderDetailView(tpl, en);
        return;
      }
      activeRecipeId = null;
    }

    const head = document.createElement('div');
    head.className = 'champ-head';
    head.innerHTML = `
      <div>
        <h2>${en ? 'Master & Champion Recipes' : '名家與世界賽配方總覽'}</h2>
        <p class="hint" style="margin:4px 0 0">${en
          ? 'Tap any recipe to view full overview, scale dose, inspect steps, and start brewing.'
          : '點選任一配方查看完整概覽、換算粉量、檢視步驟並一鍵帶入沖煮。'}</p>
      </div>
    `;
    const headActs = document.createElement('div');
    headActs.style.cssText = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;';
    const importBtn = document.createElement('button');
    importBtn.type = 'button';
    importBtn.textContent = en ? 'Import link / code' : '匯入連結／代碼';
    importBtn.style.margin = '0';
    importBtn.onclick = () => {
      dialog.close();
      if (window.CoffeeRecipeShare && typeof window.CoffeeRecipeShare.openPasteImport === 'function') {
        window.CoffeeRecipeShare.openPasteImport();
      }
    };
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = en ? 'Close' : '關閉';
    closeBtn.style.margin = '0';
    closeBtn.onclick = () => dialog.close();
    headActs.append(importBtn, closeBtn);
    head.append(headActs);
    dialog.append(head);

    const controls = document.createElement('div');
    controls.className = 'champ-controls';

    const filterRow = document.createElement('div');
    filterRow.className = 'champ-filter-row';
    const searchInput = document.createElement('input');
    searchInput.id = 'champSearchInput';
    searchInput.type = 'search';
    searchInput.className = 'champ-search-input';
    searchInput.value = searchQuery;
    searchInput.placeholder = en ? 'Search recipes, champions, drippers (e.g. 4:6, V60, Seoul)…' : '搜尋配方、冠軍、濾杯（如 4:6、十段、首爾、冰拿鐵）…';
    searchInput.setAttribute('aria-label', searchInput.placeholder);
    filterRow.append(searchInput);
    controls.append(filterRow);

    const selectRow = document.createElement('div');
    selectRow.className = 'champ-select-row';

    const dripperSel = document.createElement('select');
    dripperSel.id = 'champDripperSelect';
    dripperSel.className = 'champ-grinder-select';
    dripperSel.setAttribute('aria-label', en ? 'Filter by brewer' : '依器具篩選配方');
    const hasOwnedDrippers = ownedDrippers().length > 0;
    if (activeDripper === 'mine' && !hasOwnedDrippers) activeDripper = 'all';
    const addDripperOpt = (parent, d, prefix) => {
      if (d.id === 'mine' && !hasOwnedDrippers) return;
      const cnt = CHAMPIONS.filter(c => d.match(c)).length;
      if (d.group !== 'top' && cnt === 0) return;
      const opt = document.createElement('option');
      opt.value = d.id;
      opt.textContent = (prefix ? (en ? 'Brewer: ' : '器具：') : '') + (en ? d.en : d.zh) + ` (${cnt})`;
      if (d.id === activeDripper) opt.selected = true;
      parent.append(opt);
    };
    for (const d of DRIPPERS.filter(x => x.group === 'top')) addDripperOpt(dripperSel, d, true);
    const brandGroup = document.createElement('optgroup');
    brandGroup.label = en ? 'By brand' : '依濾杯品牌';
    for (const d of DRIPPERS.filter(x => x.group === 'brand')) addDripperOpt(brandGroup, d, false);
    if (brandGroup.children.length) dripperSel.append(brandGroup);
    const styleGroup = document.createElement('optgroup');
    styleGroup.label = en ? 'By brew style' : '依沖煮類型';
    for (const d of DRIPPERS.filter(x => x.group === 'style')) addDripperOpt(styleGroup, d, false);
    if (styleGroup.children.length) dripperSel.append(styleGroup);
    dripperSel.onchange = () => {
      activeDripper = dripperSel.value;
      renderCardsGrid();
    };
    selectRow.append(dripperSel);

    const doseSel = document.createElement('select');
    doseSel.id = 'champDoseSelect';
    doseSel.className = 'champ-grinder-select';
    doseSel.setAttribute('aria-label', en ? 'Filter by dose' : '依粉量篩選');
    for (const [val, zh, enLbl] of [
      ['all', '粉量：全部', 'Dose: All'],
      ['small', '≤ 15g（小杯）', '≤ 15g (Small)'],
      ['medium', '16–20g（標準）', '16–20g (Standard)'],
      ['large', '> 20g（大壺／分享）', '> 20g (Large)']
    ]) {
      const o = document.createElement('option');
      o.value = val;
      o.textContent = en ? enLbl : zh;
      if (val === activeDoseBand) o.selected = true;
      doseSel.append(o);
    }
    doseSel.onchange = () => {
      activeDoseBand = doseSel.value;
      champPageLimit = 36;
      renderCardsGrid();
    };
    selectRow.append(doseSel);

    const grinderSel = makeGrinderSelect('champGrinderSelect', en, () => renderCardsGrid());
    if (grinderSel) selectRow.append(grinderSel);
    controls.append(selectRow);

    const catRow = document.createElement('div');
    catRow.className = 'champ-cats';
    for (const c of getCats()) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'champ-pill';
      btn.setAttribute('aria-pressed', String(activeCategory === c.id));
      btn.textContent = en ? c.en : c.zh;
      btn.onclick = () => {
        activeCategory = c.id;
        if (c.id !== 'drinks') activeDrinkGroup = 'all';
        champPageLimit = c.id === 'drinks' ? 48 : 36;
        renderDialogContent();
      };
      catRow.append(btn);
    }
    controls.append(catRow);

    if (activeCategory === 'drinks') {
      const drinksAll = CHAMPIONS.filter(isDrinkRecipe);
      const fruitCnt = drinksAll.filter(c => c.drinkGroup === 'fruit').length;
      const milkCnt = drinksAll.filter(c => c.drinkGroup === 'milk').length;
      const subRow = document.createElement('div');
      subRow.className = 'champ-subcats';
      subRow.setAttribute('role', 'group');
      subRow.setAttribute('aria-label', en ? 'Drink type filter' : '調飲類型子篩選');
      for (const [id, zhLbl, enLbl] of [
        ['all', `全部調飲 (${drinksAll.length})`, `All drinks (${drinksAll.length})`],
        ['fruit', `果香氣泡 (${fruitCnt})`, `Fruit & sparkling (${fruitCnt})`],
        ['milk', `奶類與植物奶 (${milkCnt})`, `Milk & plant-milk (${milkCnt})`]
      ]) {
        const sb = document.createElement('button');
        sb.type = 'button';
        sb.className = 'champ-pill';
        sb.setAttribute('aria-pressed', String(activeDrinkGroup === id));
        sb.textContent = en ? enLbl : zhLbl;
        sb.onclick = () => {
          activeDrinkGroup = id;
          renderDialogContent();
        };
        subRow.append(sb);
      }
      controls.append(subRow);
    }

    const countRow = document.createElement('div');
    countRow.className = 'champ-count-row';
    const countNote = document.createElement('p');
    countNote.className = 'champ-count-note';
    const resetFilterBtn = document.createElement('button');
    resetFilterBtn.type = 'button';
    resetFilterBtn.className = 'champ-reset-filter';
    resetFilterBtn.textContent = en ? 'Reset filters' : '清除篩選';
    resetFilterBtn.onclick = () => {
      activeCategory = 'all';
      activeDrinkGroup = 'all';
      activeDripper = 'all';
      activeDoseBand = 'all';
      searchQuery = '';
      champPageLimit = 36;
      renderDialogContent();
    };
    countRow.append(countNote, resetFilterBtn);
    controls.append(countRow);
    dialog.append(controls);

    const grid = document.createElement('div');
    grid.className = 'champ-grid';
    dialog.append(grid);

    function renderCardsGrid() {
      const items = filteredRecipes().filter(tpl => {
        if (activeDoseBand === 'small') return Number(tpl.dose) <= 15;
        if (activeDoseBand === 'medium') return Number(tpl.dose) > 15 && Number(tpl.dose) <= 20;
        if (activeDoseBand === 'large') return Number(tpl.dose) > 20;
        return true;
      });
      const isFiltered = !(activeCategory === 'all' && activeDrinkGroup === 'all' && activeDripper === 'all' && activeDoseBand === 'all' && !searchQuery.trim());
      resetFilterBtn.hidden = !isFiltered;
      grid.replaceChildren();

      const qLower = searchQuery.trim().toLowerCase();
      const showColdBrewCards = Boolean(
        window.CoffeeColdBrew && Array.isArray(window.CoffeeColdBrew.COLD_BREW_PRESETS) && (
          activeCategory === 'iced' ||
          /冷泡|冷萃|cold\s*brew|immersion|浸泡|12\s*小|長時/.test(qLower)
        )
      );
      const cbList = showColdBrewCards
        ? window.CoffeeColdBrew.COLD_BREW_PRESETS.filter(cb => {
            if (activeDoseBand === 'small') return Number(cb.dose) <= 15;
            if (activeDoseBand === 'medium') return Number(cb.dose) > 15 && Number(cb.dose) <= 20;
            if (activeDoseBand === 'large') return Number(cb.dose) > 20;
            return true;
          })
        : [];
      const visibleItems = items.slice(0, champPageLimit);
      const totalMatched = cbList.length + items.length;
      const shownCount = cbList.length + visibleItems.length;
      if (shownCount < totalMatched) {
        countNote.textContent = en
          ? `Showing ${shownCount} / ${totalMatched} recipes`
          : `已顯示 ${shownCount} / 共 ${totalMatched} 筆`;
      } else if (isFiltered) {
        countNote.textContent = en
          ? `${totalMatched} matching recipes`
          : `符合 ${totalMatched} 筆`;
      } else {
        countNote.textContent = en
          ? `Showing ${shownCount} / ${totalMatched} recipes`
          : `已顯示 ${shownCount} / 共 ${totalMatched} 筆`;
      }

      if (cbList.length) {
        for (const cb of cbList) {
          const cbCard = document.createElement('article');
          cbCard.className = 'champ-card';
          cbCard.style.borderColor = 'var(--accent-border)';
          const top = document.createElement('div');
          top.className = 'champ-card-top';
          top.innerHTML = `<span class="champ-badge">${esc(en ? cb.badgeEn : cb.badgeZh)}</span><span class="champ-barista">${en ? 'Long Steep Immersion' : '長時低溫浸泡'}</span>`;
          const h3 = document.createElement('h3');
          h3.className = 'champ-title';
          h3.textContent = en ? cb.titleEn : cb.titleZh;
          const meta = document.createElement('div');
          meta.className = 'champ-meta';
          meta.innerHTML = `<span class="champ-chip">${cb.dose}g : ${cb.water}g (1:${(cb.water / cb.dose).toFixed(0)})</span><span class="champ-chip">${cb.hours} ${en ? 'hours' : '小時'}</span><span class="champ-chip">${esc(en ? cb.grindEn : cb.grindZh)}</span>`;
          const desc = document.createElement('p');
          desc.className = 'champ-desc';
          desc.textContent = en ? cb.summaryEn : cb.summaryZh;
          const startCb = document.createElement('button');
          startCb.type = 'button';
          startCb.className = 'champ-btn-pri';
          startCb.style.marginTop = '6px';
          startCb.textContent = en ? `Start ${cb.hours}h Cold Brew Steep →` : `開始 ${cb.hours} 小時冷泡浸泡 →`;
          startCb.onclick = () => {
            dialog.close();
            window.CoffeeColdBrew.openDialog(cb);
          };
          cbCard.append(top, h3, meta, desc, startCb);
          grid.append(cbCard);
        }
      }

      if (!items.length && !cbList.length) {
        const empty = document.createElement('div');
        empty.className = 'champ-empty';
        empty.textContent = activeCategory === 'favorites'
          ? (en ? 'No starred recipes yet. Tap the ★ star on any recipe to pin it here.' : '尚未標記常用配方，點選任一配方右上角的 ☆ 星號即可加入常用清單。')
          : (en ? 'No recipes match the current search and filters.' : '沒有符合搜尋或篩選條件的配方，試著清空關鍵字或切換全部器具。');
        grid.append(empty);
        return;
      }

      for (const tpl of visibleItems) {
        const built = buildRecipeFromTemplate(tpl, { lang: en ? 'en' : 'zh-Hant' });
        const sums = recipeSums(built);
        const ratio = built.dose > 0 ? (sums.brewWater / built.dose).toFixed(1) : '—';

        const card = document.createElement('article');
        card.className = 'champ-card champ-card-clickable';

        const openDetail = () => {
          listScrollTop = dialog.scrollTop;
          activeRecipeId = tpl.id;
          targetDose = null;
          renderDialogContent();
          dialog.scrollTop = 0;
        };
        card.onclick = e => {
          if (e.target && e.target.closest('button')) return;
          openDetail();
        };

        const top = document.createElement('div');
        top.className = 'champ-card-top';
        top.innerHTML = `
          <span class="champ-badge">${esc(en ? tpl.badgeEn : tpl.badge)}</span>
          <span class="champ-barista">${esc(en ? tpl.baristaEn : tpl.barista)}</span>
        `;
        const starBtn = document.createElement('button');
        starBtn.type = 'button';
        starBtn.className = 'champ-star-btn';
        const starred = isChampFav(tpl.id);
        starBtn.setAttribute('aria-pressed', String(starred));
        starBtn.setAttribute('aria-label', starred ? (en ? 'Remove from favorites' : '取消常用星號') : (en ? 'Add to favorites' : '設為常用配方'));
        starBtn.title = starBtn.getAttribute('aria-label');
        starBtn.innerHTML = starred ? STAR_FILLED_SVG : STAR_OUTLINE_SVG;
        starBtn.onclick = e => {
          e.stopPropagation();
          toggleChampFav(tpl.id);
          const scrollY = dialog.scrollTop;
          renderDialogContent();
          dialog.scrollTop = scrollY;
        };
        top.append(starBtn);
        card.append(top);

        const h3 = document.createElement('h3');
        h3.className = 'champ-title';
        const titleBtn = document.createElement('button');
        titleBtn.type = 'button';
        titleBtn.style.cssText = 'background:none !important;border:0 !important;padding:0 !important;margin:0 !important;min-height:auto !important;color:inherit !important;font:inherit !important;text-align:left !important;width:100% !important;box-shadow:none !important;';
        titleBtn.textContent = en ? tpl.titleEn : tpl.title;
        titleBtn.onclick = openDetail;
        h3.append(titleBtn);
        card.append(h3);

        const meta = document.createElement('div');
        meta.className = 'champ-meta';
        const chips = [
          `<span class="champ-chip">${esc(built.dripper)}</span>`,
          `<span class="champ-chip">${built.dose}g : ${sums.brewWater}g (1:${ratio})</span>`,
          `<span class="champ-chip">${built.temp}°C</span>`,
          `<span class="champ-chip">${fmtSec(sums.totalSec)}</span>`,
          `<span class="champ-chip">${esc(grinderGuideLine(tpl, en, true))}</span>`
        ];
        if (sums.postIce > 0) chips.push(`<span class="champ-chip scaled">+${sums.postIce}g ${en ? 'Ice' : '冰塊'}</span>`);
        if (sums.postWater > 0) chips.push(`<span class="champ-chip scaled">+${sums.postWater}g Bypass</span>`);
        meta.innerHTML = chips.join('');
        card.append(meta);

        const desc = document.createElement('p');
        desc.className = 'champ-desc champ-desc-clamp';
        desc.textContent = en ? tpl.summaryEn : tpl.summary;
        card.append(desc);

        const cue = document.createElement('div');
        cue.className = 'champ-card-cue';
        cue.textContent = en ? 'View overview & steps →' : '查看概覽與步驟 →';
        card.append(cue);

        grid.append(card);
      }
      if (items.length > champPageLimit) {
        const moreBtn = document.createElement('button');
        moreBtn.type = 'button';
        moreBtn.className = 'champ-reset-filter';
        moreBtn.style.cssText = 'grid-column:1/-1;width:100%;min-height:44px;margin-top:4px;';
        const rem = items.length - champPageLimit;
        moreBtn.textContent = en ? `Show more recipes (${rem} left)` : `載入更多配方（還有 ${rem} 支）`;
        moreBtn.onclick = () => {
          champPageLimit += 36;
          renderCardsGrid();
        };
        grid.append(moreBtn);
      }
    }

    searchInput.oninput = () => {
      searchQuery = searchInput.value;
      renderCardsGrid();
    };

    renderCardsGrid();
  }

  function openChampionDialog() {
    activeRecipeId = null;
    targetDose = null;
    listScrollTop = 0;
    renderDialogContent();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }

  function mountTriggers() {
    // 1. Recipe Studio trigger button
    const aeroBtn = document.getElementById('aero');
    if (aeroBtn && !document.getElementById('openChampionLibraryStudio')) {
      const studioBtn = document.createElement('button');
      studioBtn.id = 'openChampionLibraryStudio';
      studioBtn.type = 'button';
      studioBtn.className = 'champ-trigger-btn';
      studioBtn.setAttribute('data-coffee-user-text', 'true');
      studioBtn.textContent = L('名家／世界賽配方庫', 'Master & Champion Recipes');
      studioBtn.onclick = openChampionDialog;
      aeroBtn.after(studioBtn);
    }

    // 2. Guided Brewing preparation panel trigger button
    const flowPrepare = document.getElementById('flowPrepare');
    if (flowPrepare && !document.getElementById('openChampionLibraryGuide')) {
      const guideBtn = document.createElement('button');
      guideBtn.id = 'openChampionLibraryGuide';
      guideBtn.type = 'button';
      guideBtn.className = 'champ-trigger-btn';
      guideBtn.setAttribute('data-coffee-user-text', 'true');
      guideBtn.textContent = L('載入名家／冠軍配方', 'Champion Recipes');
      guideBtn.onclick = openChampionDialog;
      const beginBtn = document.getElementById('flowBegin');
      if (beginBtn) beginBtn.after(guideBtn);
      else flowPrepare.append(guideBtn);
    }
  }

  function refreshTriggerLabels() {
    const sBtn = document.getElementById('openChampionLibraryStudio');
    if (sBtn) sBtn.textContent = L('名家／世界賽配方庫', 'Master & Champion Recipes');
    const gBtn = document.getElementById('openChampionLibraryGuide');
    if (gBtn) gBtn.textContent = L('載入名家／冠軍配方', 'Champion Recipes');
  }

  mountTriggers();

  let lastLang = document.documentElement.lang;
  new MutationObserver(() => {
    const nextLang = document.documentElement.lang;
    if (nextLang === lastLang) return;
    lastLang = nextLang;
    refreshTriggerLabels();
    if (dialog.open) renderDialogContent();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('coffee-grinder-change', () => {
      if (dialog.open) renderDialogContent();
    });
  }
})();
