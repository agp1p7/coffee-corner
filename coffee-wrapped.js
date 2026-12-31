// coffee-wrapped.js
// 「年度咖啡回顧（Annual Coffee Wrapped）」6–7 頁 9:16 互動故事卡與 IG Story PNG 匯出
(function () {
  'use strict';

  function extractLocalYear(dateStr) {
    if (!dateStr) return '';
    const dt = new Date(dateStr);
    return Number.isFinite(dt.getTime()) ? String(dt.getFullYear()) : String(dateStr).slice(0, 4);
  }

  function buildBeanLookup(beans) {
    const beanById = new Map();
    const beanByName = new Map();
    for (const b of (Array.isArray(beans) ? beans : [])) {
      if (!b || typeof b !== 'object') continue;
      if (b.id) beanById.set(b.id, b);
      const name = String(b.bean || '').trim();
      if (!name) continue;
      const prev = beanByName.get(name);
      const isActive = b.active !== false && !b.archived;
      const prevActive = prev && (prev.active !== false && !prev.archived);
      if (!prev || (isActive && !prevActive)) beanByName.set(name, b);
    }
    return r => {
      if (!r) return null;
      if (r.beanId && beanById.has(r.beanId)) return beanById.get(r.beanId);
      const name = String(r.bean || '').trim();
      return name ? (beanByName.get(name) || null) : null;
    };
  }

  function getAvailableYears(cups, cafeLogs) {
    const set = new Set();
    for (const c of (Array.isArray(cups) ? cups : [])) {
      if (c && c.date) {
        const y = extractLocalYear(c.date);
        if (/^\d{4}$/.test(y)) set.add(y);
      }
    }
    for (const cl of (Array.isArray(cafeLogs) ? cafeLogs : [])) {
      if (cl && cl.date) {
        const y = extractLocalYear(cl.date);
        if (/^\d{4}$/.test(y)) set.add(y);
      }
    }
    return [...set].sort((a, b) => b.localeCompare(a));
  }

  function computeWrapped(data, yearKey) {
    const src = data || {};
    const allCups = (Array.isArray(src.cups) ? src.cups : []).filter(c => c && !c.incomplete && c.recipe);
    const allCafe = Array.isArray(src.cafeLogs) ? src.cafeLogs : [];
    const beans = Array.isArray(src.beanCatalog && src.beanCatalog.items) ? src.beanCatalog.items : [];
    const lookupBean = buildBeanLookup(beans);

    const matchYear = dt => !yearKey || yearKey === 'all' || extractLocalYear(dt) === String(yearKey);
    const cups = allCups.filter(c => matchYear(c.date));
    const cafeLogs = allCafe.filter(cl => matchYear(cl.date));

    let totalDose = 0, homeSpend = 0, ratedSum = 0, ratedCount = 0;
    const beanCounts = new Map(), roasterCounts = new Map(), dripperCounts = new Map(), flavorCounts = new Map();
    let bestCup = null;

    for (const c of cups) {
      const r = c.recipe;
      const dose = Number(r.dose) || 0;
      totalDose += dose;
      const rt = Number(c.rating);
      if (Number.isFinite(rt) && rt >= 1 && rt <= 5) {
        ratedSum += rt;
        ratedCount++;
        if (!bestCup || rt > (Number(bestCup.rating) || 0)) bestCup = c;
      }
      if (r.bean) beanCounts.set(r.bean, (beanCounts.get(r.bean) || 0) + 1);
      if (r.roaster) roasterCounts.set(r.roaster, (roasterCounts.get(r.roaster) || 0) + 1);
      const dr = r.dripper || r.method;
      if (dr) dripperCounts.set(dr, (dripperCounts.get(dr) || 0) + 1);

      // Estimate cup cost from bean catalog (beanId first, then active bag by name)
      const matchedBean = lookupBean(r);
      if (matchedBean && Number(matchedBean.bagPrice) > 0 && Number(matchedBean.bagWeight) > 0 && dose > 0) {
        homeSpend += (Number(matchedBean.bagPrice) / Number(matchedBean.bagWeight)) * dose;
      }

      String(c.taste || '')
        .replace(/\[(熱|溫|涼|Hot|Warm|Cool)\]/gi, ' ')
        .split(/[、,，。;；\n\/｜|]+/)
        .map(s => s.trim())
        .filter(s => s.length >= 2 && s.length <= 14)
        .forEach(tok => flavorCounts.set(tok, (flavorCounts.get(tok) || 0) + 1));
    }

    const cafeSpend = cafeLogs.reduce((s, cl) => s + (Number(cl.price) || 0), 0);
    const homeSpendRounded = Math.round(homeSpend);
    const totalSpend = Math.round(homeSpend + cafeSpend);
    const estCafeCostIfBought = cups.length * 160;
    const savedVsCafe = Math.max(0, Math.round(estCafeCostIfBought - homeSpendRounded));

    const topOf = map => {
      const arr = [...map.entries()].sort((a, b) => b[1] - a[1]);
      return arr.length ? { name: arr[0][0], count: arr[0][1] } : null;
    };

    const topFlavors = [...flavorCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, count]) => ({ name, count }));

    // Optional persona from CoffeeInsights if available
    let personaZh = '日常探索型沖煮者';
    let personaEn = 'Everyday Explorer';
    if (typeof window !== 'undefined' && window.CoffeeInsights && typeof window.CoffeeInsights.computeTasteFingerprint === 'function') {
      const fp = window.CoffeeInsights.computeTasteFingerprint(cups);
      personaZh = fp.personaZh;
      personaEn = fp.personaEn;
    }

    let passportSummary = null;
    if (typeof window !== 'undefined' && window.CoffeePassport && typeof window.CoffeePassport.computePassport === 'function') {
      passportSummary = window.CoffeePassport.computePassport({ beanCatalog: { items: beans }, cups, cafeLogs }).summary;
    }

    return {
      yearKey: yearKey || 'all',
      homeCups: cups.length,
      cafeCups: cafeLogs.length,
      totalCups: cups.length + cafeLogs.length,
      totalDose: Math.round(totalDose),
      bagsEquivalent: Math.round((totalDose / 227) * 10) / 10,
      avgRating: ratedCount ? Math.round((ratedSum / ratedCount) * 10) / 10 : null,
      topBean: topOf(beanCounts),
      topRoaster: topOf(roasterCounts),
      topDripper: topOf(dripperCounts),
      topFlavors,
      bestCup,
      homeSpend: homeSpendRounded,
      cafeSpend: Math.round(cafeSpend),
      totalSpend,
      savedVsCafe,
      personaZh,
      personaEn,
      passportSummary
    };
  }

  function buildSlides(w, isEn) {
    const yrLabel = w.yearKey === 'all' ? (isEn ? 'ALL-TIME' : '累積總回顧') : `${w.yearKey}`;
    const slides = [
      {
        eyebrow: `${yrLabel} · ${isEn ? 'COFFEE WRAPPED' : '年度咖啡回顧'}`,
        big: `${w.totalCups}`,
        unit: isEn ? 'CUPS ENJOYED' : '杯好咖啡',
        headline: isEn
          ? `${w.homeCups} home brews · ${w.cafeCups} café visits`
          : `自宅手沖 ${w.homeCups} 杯 · 跑店外喝 ${w.cafeCups} 杯`,
        foot: isEn
          ? `Total ${w.totalDose} g roasted coffee (≈ ${w.bagsEquivalent} standard bags)`
          : `共萃取 ${w.totalDose} g 咖啡豆（約 ${w.bagsEquivalent} 包半磅豆）`
      },
      {
        eyebrow: isEn ? 'YOUR PALATE PERSONA' : '你的咖啡靈魂輪廓',
        big: isEn ? w.personaEn : w.personaZh,
        unit: w.avgRating ? `${w.avgRating} ★ ${isEn ? 'AVG RATING' : '平均喜愛度'}` : '',
        headline: w.topFlavors.length
          ? (isEn ? 'Signature notes: ' : '最常遇見的風味：') + w.topFlavors.map(f => f.name).join(' · ')
          : (isEn ? 'Keep tasting to unlock your top flavor notes' : '持續記錄風味筆記，解鎖你的專屬風味詞'),
        foot: isEn ? 'Calculated from your completed brew journal' : '依你親手沖煮與評分的日記整理而成'
      },
      {
        eyebrow: isEn ? 'MOST-LOVED BEAN & ROASTER' : '今年最常相伴的豆子',
        big: w.topBean ? w.topBean.name : '—',
        unit: w.topBean ? (isEn ? `${w.topBean.count} BREWS` : `共沖了 ${w.topBean.count} 杯`) : '',
        headline: w.topRoaster
          ? (isEn ? `Top roaster: ${w.topRoaster.name} (${w.topRoaster.count} brews)` : `最常回購烘豆商：${w.topRoaster.name}（${w.topRoaster.count} 杯）`)
          : (isEn ? 'Explore more roasters to find your go-to' : '填寫烘豆商欄位即可統計最常喝的店家'),
        foot: w.topDripper
          ? (isEn ? `Most-used brewer: ${w.topDripper.name} (${w.topDripper.count}×)` : `最信賴的器具：${w.topDripper.name}（${w.topDripper.count} 次）`)
          : ''
      },
      {
        eyebrow: isEn ? 'CUP OF THE YEAR' : '年度最高分神杯',
        big: w.bestCup ? (w.bestCup.recipe.bean || w.bestCup.recipe.name) : '—',
        unit: w.bestCup ? `★ ${w.bestCup.rating} / 5` : '',
        headline: w.bestCup
          ? `${w.bestCup.recipe.dripper || w.bestCup.recipe.method} · ${w.bestCup.recipe.dose}g · ${w.bestCup.recipe.temp}°C`
          : (isEn ? 'Rate your brews to crown your Cup of the Year' : '為沖煮評分後即可選出年度代表作'),
        foot: w.bestCup && w.bestCup.taste ? `「${w.bestCup.taste.slice(0, 48)}」` : ''
      },
      {
        eyebrow: isEn ? 'COFFEE LEDGER' : '自宅 vs 跑店咖啡帳本',
        big: w.savedVsCafe > 0 ? `NT$${w.savedVsCafe.toLocaleString()}` : `NT$${w.totalSpend.toLocaleString()}`,
        unit: w.savedVsCafe > 0 ? (isEn ? 'EST. SAVED BY BREWING HOME' : '對比全外喝估計省下') : (isEn ? 'RECORDED COFFEE SPEND' : '已記錄咖啡支出'),
        headline: isEn
          ? `Home beans ~$${w.homeSpend} · Café visits $${w.cafeSpend}`
          : `自宅豆費約 $${w.homeSpend} · 店家外喝 $${w.cafeSpend}`,
        foot: isEn ? 'Estimated against NT$160/cup specialty café average' : '以精品咖啡廳均價 NT$160／杯估算對照'
      },
      {
        eyebrow: isEn ? 'ORIGIN PASSPORT' : '世界咖啡集章足跡',
        big: w.passportSummary ? `${w.passportSummary.unlockedOrigins} / ${w.passportSummary.totalOrigins}` : '—',
        unit: isEn ? 'ORIGINS EXPLORED' : '個世界產區已解鎖',
        headline: w.passportSummary
          ? (isEn
              ? `${w.passportSummary.totalUnlocked} total stamps · ${w.passportSummary.uniqueShops} café(s) visited`
              : `共收集 ${w.passportSummary.totalUnlocked} 枚印章 · 走訪 ${w.passportSummary.uniqueShops} 間咖啡店`)
          : '',
        foot: isEn ? 'Thank you for every unhurried cup — Coffee Corner' : '感謝每一杯安靜沖煮的片刻 — 一隅・咖啡角'
      }
    ];
    return slides;
  }

  function renderStoryCanvas(slide, idx, total) {
    const canvas = document.createElement('canvas');
    const W = 1080, H = 1920;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const palettes = [
      { bg: '#161412', card: '#211D19', accent: '#E09A5E', ink: '#F5EFE6', ink2: '#B5A99B' },
      { bg: '#18212B', card: '#222E3C', accent: '#7EC4CF', ink: '#EFF6FA', ink2: '#9CB2C4' },
      { bg: '#271C19', card: '#352622', accent: '#FFC0AD', ink: '#FFF3EC', ink2: '#D8B7AA' },
      { bg: '#232946', card: '#2F3659', accent: '#EEBBC3', ink: '#FFFFFE', ink2: '#B8C1EC' },
      { bg: '#1A241C', card: '#243227', accent: '#A8D5BA', ink: '#F0F5F1', ink2: '#A2B8A7' },
      { bg: '#F3EEE4', card: '#FFFDF8', accent: '#9B5B3A', ink: '#1C1915', ink2: '#6B5D51' }
    ];
    const p = palettes[idx % palettes.length];

    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = p.card;
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(72, 120, W - 144, H - 240, 36) : ctx.rect(72, 120, W - 144, H - 240);
    ctx.fill();
    ctx.stroke();

    // Progress bars at top
    const barGap = 12;
    const barW = (W - 224 - barGap * (total - 1)) / total;
    for (let i = 0; i < total; i++) {
      ctx.fillStyle = i <= idx ? p.accent : p.ink2;
      ctx.globalAlpha = i <= idx ? 1 : 0.28;
      ctx.fillRect(112 + i * (barW + barGap), 172, barW, 8);
    }
    ctx.globalAlpha = 1;

    // Eyebrow
    ctx.fillStyle = p.accent;
    ctx.font = '600 32px "JetBrains Mono","Noto Sans TC",sans-serif';
    ctx.fillText(slide.eyebrow, 128, 320);

    // Wrapped big headline
    ctx.fillStyle = p.ink;
    let bigSize = slide.big.length > 12 ? 64 : slide.big.length > 6 ? 88 : 136;
    ctx.font = `700 ${bigSize}px "Noto Serif TC", "PingFang TC", "Microsoft JhengHei", sans-serif`;
    const bigLines = [];
    let cur = '';
    for (const ch of String(slide.big || '')) {
      if (cur && ctx.measureText(cur + ch).width > W - 256) { bigLines.push(cur); cur = ch; }
      else cur += ch;
    }
    if (cur) bigLines.push(cur);
    let y = 520;
    bigLines.slice(0, 4).forEach(ln => { ctx.fillText(ln, 128, y); y += Math.round(bigSize * 1.25); });

    if (slide.unit) {
      ctx.fillStyle = p.accent;
      ctx.font = '600 36px "JetBrains Mono","Noto Sans TC",sans-serif';
      ctx.fillText(slide.unit, 128, y + 32);
      y += 100;
    }

    // Divider
    ctx.strokeStyle = p.ink2;
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(128, y + 36); ctx.lineTo(W - 128, y + 36); ctx.stroke();
    ctx.globalAlpha = 1;

    // Headline & Foot wrapped
    const drawWrapped = (text, startY, font, color) => {
      if (!text) return startY;
      ctx.fillStyle = color;
      ctx.font = font;
      let line = '', yy = startY;
      for (const ch of String(text)) {
        if (line && ctx.measureText(line + ch).width > W - 256) { ctx.fillText(line, 128, yy); line = ch; yy += 56; }
        else line += ch;
      }
      if (line) { ctx.fillText(line, 128, yy); yy += 56; }
      return yy;
    };

    const nextY = drawWrapped(slide.headline, y + 112, '500 38px "Noto Sans TC",sans-serif', p.ink);
    drawWrapped(slide.foot, nextY + 32, '400 30px "Noto Sans TC",sans-serif', p.ink2);

    // Brand footer
    ctx.fillStyle = p.ink2;
    ctx.font = '500 28px "JetBrains Mono","Noto Sans TC",sans-serif';
    ctx.fillText('一隅・咖啡角  COFFEE CORNER', 128, H - 180);
    return canvas;
  }

  let dlg = null;

  function openDialog() {
    if (typeof document === 'undefined') return;
    const isEn = () => document.documentElement.lang === 'en';
    const L = (zh, en) => (isEn() ? en : zh);
    const E = (t, s) => { const x = document.createElement(t); if (s !== undefined) x.textContent = s; return x; };

    if (!dlg) {
      dlg = E('dialog');
      dlg.id = 'coffeeWrappedDialog';
      dlg.className = 'workspace-dialog';
      dlg.setAttribute('data-coffee-user-text', 'true');
      dlg.style.maxWidth = '480px';
      dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
      document.body.append(dlg);
    }

    const cups = typeof db !== 'undefined' && Array.isArray(db.cups) ? db.cups : [];
    const cafeLogs = typeof db !== 'undefined' && Array.isArray(db.cafeLogs) ? db.cafeLogs : [];
    const years = getAvailableYears(cups, cafeLogs);
    let selectedYear = years[0] || 'all';
    let slideIdx = 0;

    function draw() {
      const w = computeWrapped(typeof db !== 'undefined' ? db : {}, selectedYear);
      const slides = buildSlides(w, isEn());
      if (slideIdx >= slides.length) slideIdx = slides.length - 1;
      if (slideIdx < 0) slideIdx = 0;
      const cur = slides[slideIdx];

      dlg.replaceChildren();
      const head = E('div');
      head.className = 'cv-quick-head';
      head.append(E('h3', L('年度咖啡回顧', 'Annual Coffee Wrapped')));
      const yrSel = E('select');
      yrSel.style.cssText = 'width:auto;min-height:36px;padding:4px 10px;font-size:13px;';
      const allOpt = E('option', L('全部累積', 'All time')); allOpt.value = 'all'; yrSel.append(allOpt);
      years.forEach(y => { const op = E('option', `${y}`); op.value = y; yrSel.append(op); });
      yrSel.value = selectedYear;
      yrSel.onchange = () => { selectedYear = yrSel.value; slideIdx = 0; draw(); };
      const closeBtn = E('button', L('關閉', 'Close'));
      closeBtn.type = 'button';
      closeBtn.onclick = () => dlg.close();
      head.append(yrSel, closeBtn);
      dlg.append(head);

      // Progress dots
      const prog = E('div');
      prog.style.cssText = 'display:flex;gap:6px;margin:10px 0 12px;';
      slides.forEach((_, i) => {
        const bar = E('button');
        bar.type = 'button';
        bar.setAttribute('aria-label', `${i + 1}/${slides.length}`);
        bar.style.cssText = `flex:1;height:6px;min-height:6px;padding:0;margin:0;border:none;border-radius:4px;background:${i <= slideIdx ? 'var(--accent,#d98a4e)' : 'var(--rule-strong,rgba(255,255,255,.2))'};cursor:pointer;`;
        bar.onclick = () => { slideIdx = i; draw(); };
        prog.append(bar);
      });
      dlg.append(prog);

      // Story preview card
      const card = E('div');
      card.style.cssText = 'padding:28px 22px;border-radius:14px;border:1.5px solid var(--accent-border,rgba(217,138,78,.4));background:var(--bg,#12100e);min-height:300px;display:flex;flex-direction:column;justify-content:space-between;gap:16px;';
      const ey = E('div', cur.eyebrow);
      ey.style.cssText = 'font-family:"JetBrains Mono",monospace;font-size:12px;letter-spacing:.1em;color:var(--accent,#d98a4e);';
      const big = E('div', cur.big);
      big.style.cssText = 'font-size:clamp(1.7rem,5vw,2.6rem);font-weight:700;line-height:1.25;color:var(--ink,#f4f1ea);overflow-wrap:anywhere;';
      const unit = E('div', cur.unit);
      unit.style.cssText = 'font-family:"JetBrains Mono",monospace;font-size:13px;color:var(--accent,#d98a4e);';
      const hl = E('p', cur.headline);
      hl.style.cssText = 'margin:8px 0 0;font-size:15px;color:var(--ink,#f4f1ea);';
      const ft = E('p', cur.foot);
      ft.className = 'hint';
      ft.style.margin = '4px 0 0';
      const topGrp = E('div');
      topGrp.append(ey, big);
      if (cur.unit) topGrp.append(unit);
      const botGrp = E('div');
      botGrp.append(hl);
      if (cur.foot) botGrp.append(ft);
      card.append(topGrp, botGrp);
      dlg.append(card);

      // Controls
      const navRow = E('div');
      navRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px;flex-wrap:wrap;';
      const prevBtn = E('button', L('← 上一頁', '← Prev'));
      prevBtn.type = 'button';
      prevBtn.disabled = slideIdx === 0;
      prevBtn.onclick = () => { slideIdx--; draw(); };

      const dlBtn = E('button', L('下載 9:16 限動圖卡', 'Download 9:16 Story PNG'));
      dlBtn.type = 'button';
      dlBtn.onclick = () => {
        const canvas = renderStoryCanvas(cur, slideIdx, slides.length);
        if (!canvas) return;
        canvas.toBlob(blob => {
          if (!blob) return;
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `coffee-wrapped-${selectedYear}-p${slideIdx + 1}.png`;
          document.body.append(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 10000);
          if (typeof msg === 'function') msg(L('已下載年度回顧限動圖卡', 'Wrapped Story PNG downloaded'));
        }, 'image/png');
      };

      const nextBtn = E('button', L('下一頁 →', 'Next →'));
      nextBtn.type = 'button';
      nextBtn.disabled = slideIdx === slides.length - 1;
      nextBtn.onclick = () => { slideIdx++; draw(); };

      navRow.append(prevBtn, dlBtn, nextBtn);
      dlg.append(navRow);
    }

    draw();
    if (!dlg.open) dlg.showModal();
  }

  const api = {
    getAvailableYears,
    computeWrapped,
    buildSlides,
    openDialog
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined') {
    window.CoffeeWrapped = api;
  }
})();
