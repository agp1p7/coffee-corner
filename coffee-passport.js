// coffee-passport.js
// 「世界產區咖啡護照」和紙集章冊：自動依豆庫／沖煮日記／店家紀錄解鎖產區（含台灣）、處理法、器具與跑店印章，並支援匯出集章圖卡 PNG
(function () {
  'use strict';

  const ORIGIN_STAMPS = [
    { id: 'ethiopia', zh: '衣索比亞', en: 'Ethiopia', code: 'ETH', region: '非洲', re: /衣索比亞|衣索匹亞|耶加雪菲|古吉|西達摩|ethiopia|yirgacheffe|guji|sidam/i },
    { id: 'kenya', zh: '肯亞', en: 'Kenya', code: 'KEN', region: '非洲', re: /肯亞|肯尼亞|kenya|nyeri|kirinyaga/i },
    { id: 'rwanda', zh: '盧安達', en: 'Rwanda', code: 'RWA', region: '非洲', re: /盧安達|盧旺達|rwanda/i },
    { id: 'burundi', zh: '蒲隆地', en: 'Burundi', code: 'BDI', region: '非洲', re: /蒲隆地|布隆迪|burundi/i },
    { id: 'colombia', zh: '哥倫比亞', en: 'Colombia', code: 'COL', region: '南美', re: /哥倫比亞|薇拉|考卡|托利馬|colombia|huila|cauca|tolima|quindio/i },
    { id: 'panama', zh: '巴拿馬', en: 'Panama', code: 'PAN', region: '中美', re: /巴拿馬|波奎特|翡翠|panama|boquete|esmeralda|volcan/i },
    { id: 'costarica', zh: '哥斯大黎加', en: 'Costa Rica', code: 'CRI', region: '中美', re: /哥斯大黎加|塔拉珠|costa\s*rica|tarrazu/i },
    { id: 'guatemala', zh: '瓜地馬拉', en: 'Guatemala', code: 'GTM', region: '中美', re: /瓜地馬拉|安提瓜|薇薇特南果|guatemala|antigua|huehue/i },
    { id: 'brazil', zh: '巴西', en: 'Brazil', code: 'BRA', region: '南美', re: /巴西|摩吉安娜|喜拉朵|brazil|mogiana|cerrado/i },
    { id: 'honduras', zh: '宏都拉斯', en: 'Honduras', code: 'HND', region: '中美', re: /宏都拉斯|honduras/i },
    { id: 'elsalvador', zh: '薩爾瓦多', en: 'El Salvador', code: 'SLV', region: '中美', re: /薩爾瓦多|el\s*salvador/i },
    { id: 'nicaragua', zh: '尼加拉瓜', en: 'Nicaragua', code: 'NIC', region: '中美', re: /尼加拉瓜|nicaragua/i },
    { id: 'peru', zh: '秘魯', en: 'Peru', code: 'PER', region: '南美', re: /秘魯|祕魯|peru/i },
    { id: 'ecuador', zh: '厄瓜多', en: 'Ecuador', code: 'ECU', region: '南美', re: /厄瓜多|ecuador/i },
    { id: 'bolivia', zh: '玻利維亞', en: 'Bolivia', code: 'BOL', region: '南美', re: /玻利維亞|bolivia/i },
    { id: 'mexico', zh: '墨西哥', en: 'Mexico', code: 'MEX', region: '中美', re: /墨西哥|mexico|chiapas/i },
    { id: 'indonesia', zh: '印尼', en: 'Indonesia', code: 'IDN', region: '亞洲', re: /印尼|曼特寧|蘇門答臘|爪哇|indonesia|sumatra|mandheling|java/i },
    { id: 'yemen', zh: '葉門', en: 'Yemen', code: 'YEM', region: '中東', re: /葉門|摩卡|yemen/i },
    { id: 'taiwan', zh: '台灣', en: 'Taiwan', code: 'TWN', region: '亞洲', re: /台灣|臺灣|阿里山|古坑|屏東|南投|嘉義|taiwan|alishan/i },
    { id: 'yunnan', zh: '雲南', en: 'Yunnan', code: 'YUN', region: '亞洲', re: /雲南|云南|保山|普洱|yunnan/i }
  ];

  const PROCESS_STAMPS = [
    { id: 'washed', zh: '水洗', en: 'Washed', code: 'WSH', re: /水洗|washed/i },
    { id: 'natural', zh: '日曬', en: 'Natural', code: 'NAT', re: /日曬|日晒|natural/i },
    { id: 'honey', zh: '蜜處理', en: 'Honey', code: 'HNY', re: /蜜處理|紅蜜|黑蜜|黃蜜|白蜜|honey/i },
    { id: 'anaerobic', zh: '厭氧發酵', en: 'Anaerobic', code: 'ANR', re: /厭氧|厌氧|anaerobic|二氧化碳|碳浸|carbonic/i },
    { id: 'experimental', zh: '特殊／浸漬', en: 'Experimental', code: 'EXP', re: /酒桶|威士忌|蘭姆|酵素|熱衝擊|thermal|infused|co-ferment|特殊/i },
    { id: 'wethulled', zh: '濕刨法', en: 'Wet-Hulled', code: 'WTH', re: /濕刨|湿刨|giling\s*basah|wet[\s-]*hull/i }
  ];

  const BREWER_STAMPS = [
    { id: 'v60', zh: 'V60 錐形', en: 'V60 Cone', code: 'V60', re: /v60|suiren|睡蓮|mugen|kono|cafec/i },
    { id: 'switch', zh: '浸濾閥門', en: 'Switch / Clever', code: 'SWT', re: /switch|clever|聰明/i },
    { id: 'flat', zh: '平底濾杯', en: 'Flat-Bottom', code: 'FLT', re: /orea|kalita|april|b75|平底/i },
    { id: 'origami', zh: '摺紙濾杯', en: 'Origami', code: 'ORG', re: /origami|摺紙/i },
    { id: 'aeropress', zh: '愛樂壓', en: 'AeroPress', code: 'APR', re: /aeropress|愛樂壓/i },
    { id: 'cold', zh: '冷泡／冰萃', en: 'Cold Brew', code: 'CLD', re: /冷泡|冰萃|冰滴|急冷|cold\s*brew|iced/i },
    { id: 'phin', zh: '法壓／滴濾壺', en: 'Press / Phin', code: 'PRS', re: /法壓|浸泡|phin|越南|french\s*press/i },
    { id: 'flannel', zh: '法蘭絨', en: 'Nel Drip', code: 'NEL', re: /法蘭絨|nel/i }
  ];

  function formatLocalDate(dateInput) {
    const dt = dateInput ? new Date(dateInput) : new Date();
    if (!Number.isFinite(dt.getTime())) return String(dateInput || '').slice(0, 10);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }

  function computePassport(data) {
    const src = data || {};
    const beans = Array.isArray(src.beanCatalog && src.beanCatalog.items) ? src.beanCatalog.items : [];
    const cups = (Array.isArray(src.cups) ? src.cups : []).filter(c => c && !c.incomplete && c.recipe);
    const cafeLogs = Array.isArray(src.cafeLogs) ? src.cafeLogs : [];

    const originRecords = ORIGIN_STAMPS.map(st => ({ ...st, unlocked: false, count: 0, bestRating: 0 }));
    const processRecords = PROCESS_STAMPS.map(st => ({ ...st, unlocked: false, count: 0, bestRating: 0 }));
    const brewerRecords = BREWER_STAMPS.map(st => ({ ...st, unlocked: false, count: 0, bestRating: 0 }));

    function matchInto(list, text, rating, incrementCount = true) {
      if (!text) return;
      for (const item of list) {
        if (item.re.test(text)) {
          item.unlocked = true;
          if (incrementCount) item.count++;
          if (rating > item.bestRating) item.bestRating = rating;
        }
      }
    }

    for (const b of beans) {
      const originHay = `${b.origin || ''} ${b.bean || ''}`;
      matchInto(originRecords, originHay, 0, false);
      matchInto(processRecords, `${b.process || ''} ${b.bean || ''}`, 0, false);
    }

    for (const c of cups) {
      const r = c.recipe;
      const rt = Number(c.rating) || 0;
      matchInto(originRecords, `${r.origin || ''} ${r.bean || ''}`, rt);
      matchInto(processRecords, `${r.process || ''} ${r.bean || ''}`, rt);
      matchInto(brewerRecords, `${r.dripper || ''} ${r.method || ''} ${r.shape || ''} ${r.name || ''}`, rt);
    }

    const shopMap = new Map();
    for (const cl of cafeLogs) {
      if (!cl) continue;
      const rt = Number(cl.rating) || 0;
      matchInto(originRecords, `${cl.origin || ''} ${cl.roaster || ''} ${cl.drink || ''} ${cl.notes || ''}`, rt);
      const shop = String(cl.shop || '').trim();
      if (shop) {
        const cur = shopMap.get(shop) || { name: shop, count: 0, bestRating: 0 };
        cur.count++;
        if (rt > cur.bestRating) cur.bestRating = rt;
        shopMap.set(shop, cur);
      }
    }

    const shops = [...shopMap.values()].sort((a, b) => b.count - a.count);
    const unlockedOrigins = originRecords.filter(x => x.unlocked).length;
    const unlockedProcesses = processRecords.filter(x => x.unlocked).length;
    const unlockedBrewers = brewerRecords.filter(x => x.unlocked).length;
    const totalUnlocked = unlockedOrigins + unlockedProcesses + unlockedBrewers;
    const totalCatalog = originRecords.length + processRecords.length + brewerRecords.length;

    return {
      origins: originRecords,
      processes: processRecords,
      brewers: brewerRecords,
      shops,
      summary: {
        unlockedOrigins,
        totalOrigins: originRecords.length,
        unlockedProcesses,
        totalProcesses: processRecords.length,
        unlockedBrewers,
        totalBrewers: brewerRecords.length,
        uniqueShops: shops.length,
        totalUnlocked,
        totalCatalog,
        pct: totalCatalog ? Math.round((totalUnlocked / totalCatalog) * 100) : 0
      }
    };
  }

  function renderStampCanvas(passport, isEn) {
    const canvas = document.createElement('canvas');
    const W = 1080, H = 1350;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Warm washi paper editorial palette
    ctx.fillStyle = '#F3EEE4';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#B8A894';
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, W - 96, H - 96);

    ctx.fillStyle = '#1C1915';
    ctx.font = '600 44px "Noto Serif TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
    ctx.fillText(isEn ? 'COFFEE ORIGIN PASSPORT' : '一隅・世界產區咖啡護照', 96, 138);

    ctx.fillStyle = '#8F5B3C';
    ctx.font = '600 26px "JetBrains Mono","Noto Sans TC",sans-serif';
    const s = passport.summary;
    ctx.fillText(
      isEn
        ? `STAMPS ${s.totalUnlocked}/${s.totalCatalog} (${s.pct}%) · ORIGINS ${s.unlockedOrigins}/${s.totalOrigins} · CAFÉS ${s.uniqueShops}`
        : `集章進度 ${s.totalUnlocked}/${s.totalCatalog}（${s.pct}%）· 產區 ${s.unlockedOrigins}/${s.totalOrigins} · 跑店 ${s.uniqueShops} 間`,
      96, 192
    );

    ctx.strokeStyle = '#D1C4B2';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(96, 224); ctx.lineTo(W - 96, 224); ctx.stroke();

    // Draw Origin Stamps Grid (4 cols x 5 rows)
    const cols = 4, cellW = 212, cellH = 162, gapX = 16, gapY = 16, startX = 96, startY = 264;
    passport.origins.forEach((o, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const x = startX + col * (cellW + gapX);
      const y = startY + row * (cellH + gapY);

      ctx.save();
      ctx.fillStyle = o.unlocked ? '#FFFDF8' : '#EBE4D8';
      ctx.strokeStyle = o.unlocked ? '#A65B3A' : '#C9BFA9';
      ctx.lineWidth = o.unlocked ? 3 : 1.5;
      if (!o.unlocked) ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x, y, cellW, cellH, 14) : ctx.rect(x, y, cellW, cellH);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = o.unlocked ? '#A65B3A' : '#9B9184';
      ctx.font = '700 28px "JetBrains Mono",monospace';
      ctx.fillText(o.code, x + 18, y + 48);

      ctx.fillStyle = o.unlocked ? '#1C1915' : '#8E8477';
      ctx.font = '600 24px "Noto Sans TC",sans-serif';
      ctx.fillText(isEn ? o.en : o.zh, x + 18, y + 92);

      ctx.fillStyle = o.unlocked ? '#6B5D51' : '#ABA296';
      ctx.font = '500 18px "JetBrains Mono","Noto Sans TC",sans-serif';
      ctx.fillText(
        o.unlocked
          ? (o.count > 0
              ? (isEn ? `${o.count}×${o.bestRating ? ' ★' + o.bestRating : ''}` : `已集章 · ${o.count} 次${o.bestRating ? ' ★' + o.bestRating : ''}`)
              : (isEn ? 'In catalog' : '已收錄'))
          : (isEn ? 'UNEXPLORED' : '尚未解鎖'),
        x + 18, y + 134
      );
    });

    // Footer
    ctx.strokeStyle = '#D1C4B2';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(96, H - 126); ctx.lineTo(W - 96, H - 126); ctx.stroke();
    ctx.fillStyle = '#6B5D51';
    ctx.font = '500 22px "JetBrains Mono","Noto Sans TC",sans-serif';
    ctx.fillText(isEn ? 'COLLECTED IN COFFEE CORNER' : '一隅・咖啡角 集章留念', 96, H - 82);
    ctx.textAlign = 'right';
    ctx.fillText(formatLocalDate(), W - 96, H - 82);
    ctx.textAlign = 'left';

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
      dlg.id = 'coffeePassportDialog';
      dlg.className = 'workspace-dialog';
      dlg.setAttribute('data-coffee-user-text', 'true');
      dlg.style.maxWidth = '720px';
      dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
      document.body.append(dlg);
    }

    const passport = computePassport(typeof db !== 'undefined' ? db : {});
    const s = passport.summary;
    dlg.replaceChildren();

    const head = E('div');
    head.className = 'cv-quick-head';
    head.append(E('h3', L('世界產區咖啡護照', 'Coffee Origin Passport')));
    const closeBtn = E('button', L('關閉', 'Close'));
    closeBtn.type = 'button';
    closeBtn.onclick = () => dlg.close();
    head.append(closeBtn);
    dlg.append(head);

    const intro = E('p', L(
      `已解鎖 ${s.totalUnlocked} / ${s.totalCatalog} 枚印章（${s.pct}%）· 產區 ${s.unlockedOrigins}/${s.totalOrigins} · 處理法 ${s.unlockedProcesses}/${s.totalProcesses} · 器具 ${s.unlockedBrewers}/${s.totalBrewers} · 跑店 ${s.uniqueShops} 間`,
      `Unlocked ${s.totalUnlocked}/${s.totalCatalog} stamps (${s.pct}%) · Origins ${s.unlockedOrigins}/${s.totalOrigins} · Processes ${s.unlockedProcesses}/${s.totalProcesses} · Brewers ${s.unlockedBrewers}/${s.totalBrewers} · Cafés ${s.uniqueShops}`
    ));
    intro.className = 'hint';
    dlg.append(intro);

    function renderGrid(titleText, list) {
      const sec = E('section');
      sec.style.marginTop = '12px';
      sec.append(E('h4', titleText));
      const grid = E('div');
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(122px,1fr));gap:8px;margin-top:8px;';
      list.forEach(item => {
        const card = E('div');
        card.style.cssText = item.unlocked
          ? 'padding:10px;border-radius:10px;border:1.5px solid var(--accent,#d98a4e);background:var(--accent-soft,rgba(217,138,78,.12));display:flex;flex-direction:column;gap:3px;'
          : 'padding:10px;border-radius:10px;border:1px dashed var(--rule-strong,rgba(255,255,255,.18));opacity:.52;display:flex;flex-direction:column;gap:3px;';
        const code = E('strong', item.code);
        code.style.cssText = 'font-family:"JetBrains Mono",monospace;font-size:12px;letter-spacing:.08em;color:var(--accent,#d98a4e);';
        const name = E('span', L(item.zh, item.en));
        name.style.fontWeight = '600';
        const sub = E('small', item.unlocked
          ? (item.count > 0
              ? L(`✓ ${item.count} 次${item.bestRating ? ' · ★' + item.bestRating : ''}`, `✓ ${item.count}×${item.bestRating ? ' · ★' + item.bestRating : ''}`)
              : L('✓ 已收錄', '✓ In catalog'))
          : L('未解鎖', 'Locked'));
        card.append(code, name, sub);
        grid.append(card);
      });
      sec.append(grid);
      dlg.append(sec);
    }

    renderGrid(L('世界咖啡產區（含台灣）', 'World Origins (incl. Taiwan)'), passport.origins);
    renderGrid(L('處理法印記', 'Processing Methods'), passport.processes);
    renderGrid(L('沖煮器具徽章', 'Brewer Badges'), passport.brewers);

    if (passport.shops.length) {
      const shopSec = E('section');
      shopSec.style.marginTop = '12px';
      shopSec.append(E('h4', L(`跑店足跡（${passport.shops.length} 間）`, `Café Check-ins (${passport.shops.length})`)));
      const row = E('div');
      row.className = 'cv-chips-list';
      row.style.marginTop = '6px';
      passport.shops.slice(0, 20).forEach(sh => {
        const pill = E('span', `${sh.name} (${sh.count})`);
        pill.className = 'cv-chip is-active';
        pill.style.cursor = 'default';
        row.append(pill);
      });
      shopSec.append(row);
      dlg.append(shopSec);
    }

    const actions = E('div');
    actions.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap;';
    const dlBtn = E('button', L('下載護照集章圖卡 PNG', 'Download Passport PNG'));
    dlBtn.type = 'button';
    dlBtn.onclick = () => {
      const canvas = renderStampCanvas(passport, isEn());
      if (!canvas) return;
      canvas.toBlob(blob => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `coffee-passport-${formatLocalDate()}.png`;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        if (typeof msg === 'function') msg(L('已下載咖啡護照集章圖卡', 'Passport PNG downloaded'));
      }, 'image/png');
    };
    actions.append(dlBtn);
    dlg.append(actions);

    if (!dlg.open) dlg.showModal();
  }

  const api = {
    ORIGIN_STAMPS,
    PROCESS_STAMPS,
    BREWER_STAMPS,
    computePassport,
    openDialog
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined') {
    window.CoffeePassport = api;
  }
})();
