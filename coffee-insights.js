// coffee-insights.js
// 個人味覺指紋、買豆避雷指南、萃取甜蜜點探索器、新豆首沖本地建議與喝完復盤手記
(function () {
  'use strict';

  const ROAST_EN_MAP = {
    '淺焙': 'Light',
    '中淺焙': 'Medium-light',
    '中焙': 'Medium',
    '中深焙': 'Medium-dark',
    '深焙': 'Dark',
    '未填': '',
    'Not specified': ''
  };

  function displayRoast(val, en) {
    const s = String(val || '').trim();
    if (!s || s === '未填' || s === 'Not specified') return '';
    return en ? (ROAST_EN_MAP[s] || s) : s;
  }

  function completedCups(cups) {
    return (Array.isArray(cups) ? cups : []).filter(c => c && !c.incomplete && c.recipe);
  }

  function cupWater(c) {
    if (Number.isFinite(Number(c.actualWater)) && Number(c.actualWater) > 0) return Number(c.actualWater);
    const steps = Array.isArray(c.recipe && c.recipe.steps) ? c.recipe.steps : [];
    return steps.reduce((sum, s) => {
      if (!s) return sum;
      if (['悶蒸注水', '注水', '繞圈注水', '中心注水'].includes(s.type)) return sum + (Number(s.water) || 0);
      return sum;
    }, 0);
  }

  function cupTargetSec(c) {
    const steps = Array.isArray(c.recipe && c.recipe.steps) ? c.recipe.steps : [];
    return steps.reduce((sum, s) => {
      if (!s || ['後加水（bypass）', '後加冰塊'].includes(s.type)) return sum;
      return sum + (Number(s.sec) || 0);
    }, 0);
  }

  function cupBeanAgeDays(c) {
    const rd = c && c.recipe && c.recipe.roastDate;
    if (!rd || !c.date) return null;
    const tRoast = Date.parse(rd + 'T00:00:00');
    const tBrew = Date.parse(c.date);
    if (!Number.isFinite(tRoast) || !Number.isFinite(tBrew)) return null;
    const d = Math.floor((tBrew - tRoast) / 86400000);
    return d >= 0 && d <= 365 ? d : null;
  }

  function extractTokens(text) {
    return String(text || '')
      .replace(/\[(熱|溫|涼|Hot|Warm|Cool)\]/gi, ' ')
      .split(/[、,，。;；\n\/｜|]+/)
      .map(s => s.trim())
      .filter(s => s.length >= 2 && s.length <= 16);
  }

  function rankFeature(cups, extractor) {
    const map = new Map();
    for (const c of cups) {
      const val = String(extractor(c) || '').trim();
      if (!val || val === '未填') continue;
      const rt = Number(c.rating);
      const entry = map.get(val) || { name: val, count: 0, ratedCount: 0, rSum: 0, highCount: 0, lowCount: 0 };
      entry.count++;
      if (Number.isFinite(rt) && rt >= 1 && rt <= 5) {
        entry.ratedCount++;
        entry.rSum += rt;
        if (rt >= 4) entry.highCount++;
        if (rt <= 2) entry.lowCount++;
      }
      map.set(val, entry);
    }
    return [...map.values()]
      .map(e => ({ ...e, avg: e.ratedCount ? Math.round((e.rSum / e.ratedCount) * 100) / 100 : null }))
      .sort((a, b) => (b.highCount - a.highCount) || ((b.avg || 0) - (a.avg || 0)) || (b.count - a.count));
  }

  function computeTasteFingerprint(cups, lang) {
    const en = lang === 'en';
    const valid = completedCups(cups);
    const rated = valid.filter(c => Number.isFinite(Number(c.rating)) && Number(c.rating) >= 1);
    const high = rated.filter(c => Number(c.rating) >= 4);
    const low = rated.filter(c => Number(c.rating) <= 2);

    const roasts = rankFeature(valid, c => c.recipe.roast);
    const processes = rankFeature(valid, c => c.recipe.process);
    const origins = rankFeature(valid, c => String(c.recipe.origin || '').split(/[・·\s\/／\-]+/)[0]);
    const drippers = rankFeature(valid, c => c.recipe.dripper || c.recipe.method);

    const flavorFreq = new Map();
    for (const c of (high.length ? high : valid)) {
      for (const tok of extractTokens(c.taste)) {
        flavorFreq.set(tok, (flavorFreq.get(tok) || 0) + 1);
      }
    }
    const topFlavors = [...flavorFreq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({ name, count }));

    const avgAxes = {};
    for (const k of ['acidity', 'sweetness', 'bitterness', 'body']) {
      const vals = (high.length ? high : valid).map(c => Number(c[k])).filter(v => Number.isFinite(v) && v >= 1 && v <= 5);
      avgAxes[k] = vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : null;
    }

    const buyPrefer = [];
    if (roasts[0] && (roasts[0].avg === null || roasts[0].avg >= 3.5)) buyPrefer.push(displayRoast(roasts[0].name, en));
    if (processes[0] && (processes[0].avg === null || processes[0].avg >= 3.5)) buyPrefer.push(processes[0].name);
    if (origins[0] && (origins[0].avg === null || origins[0].avg >= 3.5)) buyPrefer.push(origins[0].name);

    const avoidList = [];
    for (const group of [roasts, processes, origins]) {
      const bad = group.find(x => x.ratedCount >= 2 && x.avg !== null && x.avg <= 2.6);
      if (bad) {
        const label = group === roasts ? displayRoast(bad.name, en) : bad.name;
        avoidList.push(en ? `${label} (avg ${bad.avg}★)` : `${bad.name}（均分 ${bad.avg}★）`);
      }
    }

    // Persona label (unlocks cleanly alongside 2+ cup scatter & sweet-spot insights)
    let personaZh = '日常探索型沖煮者';
    let personaEn = 'Everyday Explorer';
    if (valid.length >= 2) {
      if ((avgAxes.acidity || 0) >= 3.8 || /淺焙/.test(roasts[0]?.name || '')) {
        personaZh = '清亮花果・淺焙鑑賞家';
        personaEn = 'Bright Floral & Light-Roast Purist';
      } else if ((avgAxes.sweetness || 0) >= 4.0) {
        personaZh = '圓潤甜感・平衡派職人';
        personaEn = 'Sweetness & Balance Seeker';
      } else if ((avgAxes.body || 0) >= 3.8 || /深焙|中深焙/.test(roasts[0]?.name || '')) {
        personaZh = '醇厚焦糖・經典厚實派';
        personaEn = 'Rich Body & Classic Roast Lover';
      } else if (/日曬|厭氧/.test(processes[0]?.name || '')) {
        personaZh = '奔放發酵・熱帶果酒派';
        personaEn = 'Bold Natural & Ferment Explorer';
      }
    }

    return {
      totalCups: valid.length,
      ratedCups: rated.length,
      highCups: high.length,
      lowCups: low.length,
      roasts: roasts.slice(0, 5).map(r => ({ ...r, name: displayRoast(r.name, en) })),
      processes: processes.slice(0, 5),
      origins: origins.slice(0, 6),
      drippers: drippers.slice(0, 5),
      topFlavors,
      avgAxes,
      buyPrefer,
      avoidList,
      personaZh,
      personaEn
    };
  }

  function computeSweetSpots(cups) {
    const valid = completedCups(cups);
    const points = [];
    for (const c of valid) {
      const r = c.recipe;
      const w = cupWater(c);
      const ratio = r.dose > 0 && w > 0 ? Math.round((w / r.dose) * 10) / 10 : null;
      const target = cupTargetSec(c);
      const deltaSec = target > 0 && Number.isFinite(Number(c.seconds)) ? Math.round(Number(c.seconds) - target) : null;
      const ageDays = cupBeanAgeDays(c);
      points.push({
        id: c.id,
        bean: r.bean || r.name,
        temp: Number.isFinite(Number(r.temp)) ? Number(r.temp) : null,
        ratio,
        deltaSec,
        ageDays,
        rating: Number.isFinite(Number(c.rating)) ? Number(c.rating) : null,
        sweetness: Number.isFinite(Number(c.sweetness)) ? Number(c.sweetness) : null,
        acidity: Number.isFinite(Number(c.acidity)) ? Number(c.acidity) : null,
        bitterness: Number.isFinite(Number(c.bitterness)) ? Number(c.bitterness) : null
      });
    }

    function sweetRange(field) {
      const hi = points.filter(p => p[field] !== null && p.rating !== null && p.rating >= 4).map(p => p[field]).sort((a, b) => a - b);
      if (hi.length < 2) return null;
      const loIdx = Math.floor(hi.length * 0.15);
      const hiIdx = Math.min(hi.length - 1, Math.ceil(hi.length * 0.85) - 1);
      const med = hi[Math.floor(hi.length / 2)];
      return { min: hi[loIdx], max: hi[hiIdx], median: med, count: hi.length };
    }

    return {
      points,
      temp: sweetRange('temp'),
      ratio: sweetRange('ratio'),
      deltaSec: sweetRange('deltaSec'),
      ageDays: sweetRange('ageDays')
    };
  }

  // Local-first "New Bean First-Brew Starter" recommendation (zero AI fluff)
  function recommendForNewBean(bean, cups, lang) {
    if (!bean || !bean.bean) return null;
    const valid = completedCups(cups);
    // Only suggest for beans with 0 prior brews
    const alreadyBrewed = valid.some(c => (c.recipe.beanId && c.recipe.beanId === bean.id) || (c.recipe.bean && c.recipe.bean === bean.bean));
    if (alreadyBrewed) return null;

    const scored = [];
    for (const c of valid) {
      const rt = Number(c.rating);
      if (!Number.isFinite(rt) || rt < 4) continue;
      let score = 0;
      if (bean.roast && bean.roast !== '未填' && c.recipe.roast === bean.roast) score += 3;
      if (bean.process && c.recipe.process && c.recipe.process.includes(bean.process.slice(0, 2))) score += 2;
      if (bean.origin && c.recipe.origin) {
        const o1 = bean.origin.split(/[・·\s\/／\-]+/)[0];
        if (o1 && c.recipe.origin.includes(o1)) score += 3;
      }
      if (score >= 3) scored.push({ c, score });
    }
    if (!scored.length) return null;
    scored.sort((a, b) => b.score - a.score || (Number(b.c.rating) - Number(a.c.rating)));
    const top = scored.slice(0, 5).map(x => x.c);
    const avgTemp = Math.round(top.reduce((s, c) => s + (Number(c.recipe.temp) || 92), 0) / top.length);
    const ratios = top.map(c => c.recipe.dose > 0 ? cupWater(c) / c.recipe.dose : 15).filter(x => x > 5 && x < 25);
    const avgRatio = ratios.length ? (ratios.reduce((a, b) => a + b, 0) / ratios.length).toFixed(1) : '15.0';
    const avgSec = Math.round(top.reduce((s, c) => s + (Number(c.seconds) || 150), 0) / top.length);
    const mm = Math.floor(avgSec / 60), ss = String(avgSec % 60).padStart(2, '0');
    const en = lang === 'en';
    const rawRoast = top[0] && top[0].recipe && top[0].recipe.roast && top[0].recipe.roast !== '未填' ? top[0].recipe.roast : '';
    const matchedRoast = displayRoast(rawRoast, en);
    const sameProcess = bean.process && top.every(c => c.recipe.process && c.recipe.process.includes(bean.process.slice(0, 2)));
    const matchedProcess = sameProcess ? bean.process : (top.length === 1 && top[0].recipe.process ? top[0].recipe.process : '');
    const tag = [matchedRoast, matchedProcess].filter(Boolean).join(' ') || (en ? 'similar beans' : '同類豆');
    return {
      matchCount: top.length,
      avgTemp,
      avgRatio: Number(avgRatio),
      avgSec,
      text: en
        ? `First-brew hint from ${top.length} high-rated ${tag} cup(s): try ${avgTemp}°C · 1:${avgRatio} · ~${mm}:${ss}`
        : `首沖參考（依過去 ${top.length} 杯高分${tag}）：建議 ${avgTemp}°C · 1:${avgRatio} · 目標約 ${mm}:${ss}`
    };
  }

  // Calm 2–3 sentence finish-bean editorial summary (works 100% locally)
  function buildBeanReflection(bean, cups, lang) {
    const en = lang === 'en';
    const valid = completedCups(cups).filter(c =>
      (c.recipe.beanId && bean && c.recipe.beanId === bean.id) ||
      (bean && bean.bean && c.recipe.bean === bean.bean)
    );
    if (!valid.length) {
      return en
        ? `Finished ${bean ? bean.bean : 'this coffee'}. No completed brew records linked yet.`
        : `這包「${bean ? bean.bean : '咖啡豆'}」已喝完，尚無關聯的完整沖煮紀錄。`;
    }
    const rated = valid.filter(c => Number.isFinite(Number(c.rating)) && Number(c.rating) >= 1);
    const avg = rated.length ? (rated.reduce((s, c) => s + Number(c.rating), 0) / rated.length).toFixed(1) : null;
    const best = rated.length ? [...rated].sort((a, b) => Number(b.rating) - Number(a.rating))[0] : valid[0];
    const bw = cupWater(best);
    const bestRatio = best.recipe.dose > 0 && bw > 0 ? `1:${(bw / best.recipe.dose).toFixed(1)}` : '';
    const freq = new Map();
    valid.forEach(c => extractTokens(c.taste).forEach(t => freq.set(t, (freq.get(t) || 0) + 1)));
    const notes = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
    const lastNext = valid.find(c => c.next && c.next.trim())?.next?.trim() || '';

    if (en) {
      const s1 = `Brewed ${valid.length} cup${valid.length > 1 ? 's' : ''} of ${bean.bean}${avg ? ` (avg ${avg}★)` : ''}.`;
      const s2 = `Best balance came with ${best.recipe.dripper || best.recipe.method} at ${best.recipe.temp}°C${bestRatio ? ` (${bestRatio})` : ''}${notes.length ? `, highlighting ${notes.join(', ')}` : ''}.`;
      const s3 = lastNext ? `Note for next bag: ${lastNext}.` : '';
      return [s1, s2, s3].filter(Boolean).join(' ');
    }
    const s1 = `這包「${bean.bean}」一共沖了 ${valid.length} 杯${avg ? `，平均 ${avg}★` : ''}。`;
    const s2 = `表現最好的一杯是用 ${best.recipe.dripper || best.recipe.method}、${best.recipe.temp}°C${bestRatio ? `（${bestRatio}）` : ''}${notes.length ? `，常出現的風味是「${notes.join('、')}」` : ''}。`;
    const s3 = lastNext ? `下次再買同款可記住：${lastNext}。` : '';
    return [s1, s2, s3].filter(Boolean).join('');
  }

  // Per-bean dial-in memory: best cup (highest rating, tie-breaker most recent) & latest cup
  function computeBeanBestSpec(cups, beanId, beanName) {
    const bid = String(beanId || '').trim();
    const bname = String(beanName || '').trim();
    if (!bid && !bname) return null;
    const matched = completedCups(cups).filter(c => {
      const r = c.recipe;
      if (bid && r.beanId) return r.beanId === bid;
      if (bname && typeof r.bean === 'string' && r.bean.trim() === bname) return true;
      return false;
    });
    if (!matched.length) return null;

    const toMs = c => {
      const t = Date.parse(c.date);
      return Number.isFinite(t) ? t : 0;
    };
    const toRating = c => {
      const n = Number(c.rating);
      return Number.isFinite(n) && n >= 1 && n <= 5 ? n : -1;
    };

    const indexed = matched.map((c, idx) => ({ c, idx, ms: toMs(c), r: toRating(c) }));
    const byRecent = [...indexed].sort((a, b) => (b.ms - a.ms) || (a.idx - b.idx));
    const latestCup = byRecent[0].c;

    const byBest = [...indexed].sort((a, b) => (b.r - a.r) || (b.ms - a.ms) || (a.idx - b.idx));
    const bestCup = byBest[0].c;

    const br = bestCup.recipe || {};
    const bw = cupWater(bestCup);
    const bestRatio = Number(br.dose) > 0 && bw > 0 ? Math.round((bw / Number(br.dose)) * 10) / 10 : null;
    const bestTemp = Number.isFinite(Number(br.temp)) ? Number(br.temp) : null;
    const bestGrind = String(br.grind || '').trim();
    const bestRating = toRating(bestCup) >= 1 ? toRating(bestCup) : null;
    const bestRecipeName = String(br.name || '').trim();
    const bestDripper = String(br.dripper || br.method || '').trim();
    const latestNext = String(latestCup.next || '').trim();

    return {
      count: matched.length,
      bestCup,
      bestTemp,
      bestGrind,
      bestRatio,
      bestRating,
      bestRecipeName,
      bestDripper,
      latestCup,
      latestNext
    };
  }

  function parseGrindDialToClicks(grinder, rawText) {
    if (!grinder) return NaN;
    const s = String(rawText || '').trim();
    if (!s) return NaN;
    switch (grinder.format) {
      case 'timemore-c5': {
        const norm = s.replace(/^一(?=[圈r])/i, '1').replace(/^二(?=[圈r])/i, '2').replace(/^三(?=[圈r])/i, '3');
        let rot = 0;
        let rest = norm;
        const rm = norm.match(/^(\d+)[\s\u00A0]*[圈r](?:[\s\u00A0]*\+[\s\u00A0]*|[\s\u00A0]+|(?=\d))?(.*)$/i);
        if (rm) {
          rot = Number(rm[1]) || 0;
          rest = (rm[2] || '').trim();
          if (!rest) return rot * 48;
        }
        const dm = rest.match(/^(\d+)(?:\.(\d+))?/);
        if (!dm) return rot > 0 ? rot * 48 : NaN;
        const major = Number(dm[1]);
        const subRaw = dm[2];
        if (subRaw === undefined) return rot * 48 + major * 3;
        if (subRaw === '5') return rot * 48 + Math.round((major + 0.5) * 3);
        const sub = Math.min(2, Math.max(0, Number(subRaw)));
        return rot * 48 + major * 3 + sub;
      }
      case '1z-xultra': {
        const m = s.match(/(\d+)\.(\d+)\.(\d+)/);
        if (m) return Number(m[1]) * 60 + Number(m[2]) * 10 + Number(m[3]);
        const num = s.match(/(\d+(?:\.\d+)?)/);
        return num ? Number(num[1]) : NaN;
      }
      case '1z-qair': {
        const m = s.match(/(\d+)\.(\d+)\.(\d+)/);
        if (m) return Number(m[1]) * 30 + Number(m[2]) * 3 + Number(m[3]);
        const num = s.match(/(\d+(?:\.\d+)?)/);
        return num ? Number(num[1]) : NaN;
      }
      case '1z-decimal': {
        const m = s.match(/(\d+(?:\.\d+)?)/);
        if (!m) return NaN;
        const v = Number(m[1]);
        if (!Number.isFinite(v)) return NaN;
        return m[1].includes('.') || v <= 15 ? Math.round(v * 10) : v;
      }
      case 'ode': {
        const m = s.match(/(\d+)(?:\.(\d+))?/);
        if (!m) return NaN;
        const major = Number(m[1]);
        const sub = m[2] !== undefined ? Math.min(2, Math.max(0, Number(m[2]))) : 0;
        return (major - 1) * 3 + sub;
      }
      case 'half': {
        const m = s.match(/(\d+(?:\.\d+)?)/);
        return m ? Number(m[1]) * 2 : NaN;
      }
      default: {
        const m = s.match(/(\d+(?:\.\d+)?)/);
        return m ? Number(m[1]) : NaN;
      }
    }
  }

  // Personal grinder sweet-spot bias vs CoffeeGrinderGuide default recommendation
  function computePersonalGrindBias(cups, grinderId, grinderGuideApi) {
    const guide = grinderGuideApi || (typeof window !== 'undefined' ? window.CoffeeGrinderGuide : null);
    if (!guide || typeof guide.getGrinder !== 'function' || typeof guide.inferMicronRange !== 'function' || typeof guide.convertMicronsToDial !== 'function') {
      return null;
    }
    const knownGrinders = Array.isArray(guide.GRINDERS) ? guide.GRINDERS : [];
    const resolveTargetId = raw => {
      const s = String(raw || '').trim();
      if (!s) return null;
      if (knownGrinders.some(g => g.id === s)) return s;
      if (typeof guide.matchGrinderByName === 'function') return guide.matchGrinderByName(s);
      return null;
    };

    const highWithGrind = completedCups(cups).filter(c => {
      const rt = Number(c.rating);
      return Number.isFinite(rt) && rt >= 4 && c.recipe && String(c.recipe.grind || '').trim() !== '';
    });
    if (highWithGrind.length < 3) return null;

    let targetId = resolveTargetId(grinderId);
    if (!targetId) {
      const freq = new Map();
      for (const c of highWithGrind) {
        const gid = resolveTargetId(c.recipe.grinder);
        if (gid) freq.set(gid, (freq.get(gid) || 0) + 1);
      }
      let bestId = null, bestCnt = 0;
      for (const [gid, cnt] of freq) {
        if (cnt > bestCnt) { bestId = gid; bestCnt = cnt; }
      }
      targetId = bestId;
    }
    if (!targetId) return null;

    const grinder = guide.getGrinder(targetId);
    if (!grinder || grinder.id !== targetId) return null;

    const deltas = [];
    for (const c of highWithGrind) {
      const cupGid = resolveTargetId(c.recipe.grinder);
      if (cupGid !== targetId) continue;
      const actual = parseGrindDialToClicks(grinder, c.recipe.grind);
      if (!Number.isFinite(actual)) continue;
      const inferred = guide.inferMicronRange(c.recipe);
      if (!inferred) continue;
      const conv = guide.convertMicronsToDial(targetId, inferred.minUm, inferred.maxUm, 'en');
      const loVal = parseGrindDialToClicks(grinder, conv.lo);
      const hiVal = parseGrindDialToClicks(grinder, conv.hi);
      if (!Number.isFinite(loVal) || !Number.isFinite(hiVal)) continue;
      const mid = (loVal + hiVal) / 2;
      deltas.push(actual - mid);
    }
    if (deltas.length < 3) return null;

    const avgRaw = deltas.reduce((s, x) => s + x, 0) / deltas.length;
    const avgDeltaClicks = Math.round(avgRaw * 10) / 10;
    const absDelta = Math.abs(avgDeltaClicks);
    let direction = 'match';
    if (avgDeltaClicks <= -0.8) direction = 'finer';
    else if (avgDeltaClicks >= 0.8) direction = 'coarser';

    const gName = grinder.shortName || grinder.name || targetId;
    const count = deltas.length;
    let textZh, textEn;
    if (direction === 'finer') {
      textZh = `依你的 ${count} 杯高分紀錄，${gName} 通常比系統建議細約 ${absDelta} 格`;
      textEn = `Based on ${count} high-rated cups, your ${gName} sweet spot runs ~${absDelta} clicks finer than default`;
    } else if (direction === 'coarser') {
      textZh = `依你的 ${count} 杯高分紀錄，${gName} 通常比系統建議粗約 ${absDelta} 格`;
      textEn = `Based on ${count} high-rated cups, your ${gName} sweet spot runs ~${absDelta} clicks coarser than default`;
    } else {
      textZh = `依你的 ${count} 杯高分紀錄，${gName} 甜蜜點與系統建議刻度高度吻合`;
      textEn = `Based on ${count} high-rated cups, your ${gName} sweet spot closely matches the default guide`;
    }

    return {
      count,
      grinderId: targetId,
      grinderName: gName,
      direction,
      avgDeltaClicks,
      textZh,
      textEn
    };
  }

  function renderScatterSvg(points, xKey, yKey, opts) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const W = 440, H = 190, padL = 38, padR = 16, padT = 16, padB = 28;
    const usable = points.filter(p => p[xKey] !== null && p[yKey] !== null);
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.style.cssText = 'width:100%;height:auto;display:block;border-radius:8px;background:var(--bg,#111);border:1px solid var(--rule,rgba(255,255,255,.1));';

    if (usable.length < 2) {
      const txt = document.createElementNS(svgNS, 'text');
      txt.setAttribute('x', String(W / 2));
      txt.setAttribute('y', String(H / 2));
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('fill', 'var(--ink-2,#aaa)');
      txt.setAttribute('font-size', '12');
      txt.textContent = opts.emptyText || '資料不足（需至少 2 筆含評分紀錄）';
      svg.appendChild(txt);
      return svg;
    }

    const xs = usable.map(p => p[xKey]);
    let minX = Math.min(...xs), maxX = Math.max(...xs);
    if (minX === maxX) { minX -= 1; maxX += 1; }
    const xPad = (maxX - minX) * 0.1;
    minX -= xPad; maxX += xPad;

    const minY = 0.8, maxY = 5.2;
    const mapX = v => padL + ((v - minX) / (maxX - minX)) * (W - padL - padR);
    const mapY = v => H - padB - ((v - minY) / (maxY - minY)) * (H - padT - padB);

    // Sweet spot vertical band
    if (opts.sweet && opts.sweet.min !== undefined && opts.sweet.max !== undefined) {
      const x1 = mapX(opts.sweet.min);
      const x2 = Math.max(x1 + 8, mapX(opts.sweet.max));
      const band = document.createElementNS(svgNS, 'rect');
      band.setAttribute('x', x1.toFixed(1));
      band.setAttribute('y', String(padT));
      band.setAttribute('width', (x2 - x1).toFixed(1));
      band.setAttribute('height', String(H - padT - padB));
      band.setAttribute('fill', 'var(--accent,#d98a4e)');
      band.setAttribute('fill-opacity', '0.16');
      svg.appendChild(band);
    }

    // Horizontal grid lines (1..5)
    for (let y = 1; y <= 5; y++) {
      const py = mapY(y);
      const ln = document.createElementNS(svgNS, 'line');
      ln.setAttribute('x1', String(padL));
      ln.setAttribute('x2', String(W - padR));
      ln.setAttribute('y1', py.toFixed(1));
      ln.setAttribute('y2', py.toFixed(1));
      ln.setAttribute('stroke', 'var(--rule,rgba(255,255,255,.1))');
      ln.setAttribute('stroke-dasharray', y === 4 ? '3,3' : '');
      svg.appendChild(ln);

      const t = document.createElementNS(svgNS, 'text');
      t.setAttribute('x', String(padL - 8));
      t.setAttribute('y', (py + 4).toFixed(1));
      t.setAttribute('text-anchor', 'end');
      t.setAttribute('fill', 'var(--ink-2,#aaa)');
      t.setAttribute('font-size', '10');
      t.textContent = String(y);
      svg.appendChild(t);
    }

    // X axis min / mid / max labels
    [minX + xPad, (minX + maxX) / 2, maxX - xPad].forEach(val => {
      const px = mapX(val);
      const t = document.createElementNS(svgNS, 'text');
      t.setAttribute('x', px.toFixed(1));
      t.setAttribute('y', String(H - 8));
      t.setAttribute('text-anchor', 'middle');
      t.setAttribute('fill', 'var(--ink-2,#aaa)');
      t.setAttribute('font-size', '10');
      t.textContent = opts.fmtX ? opts.fmtX(val) : String(Math.round(val * 10) / 10);
      svg.appendChild(t);
    });

    // Scatter points
    usable.forEach(p => {
      const c = document.createElementNS(svgNS, 'circle');
      c.setAttribute('cx', mapX(p[xKey]).toFixed(1));
      c.setAttribute('cy', mapY(p[yKey]).toFixed(1));
      c.setAttribute('r', p.rating >= 4 ? '5.2' : '4');
      c.setAttribute('fill', p.rating >= 4 ? 'var(--accent,#d98a4e)' : 'var(--ink-2,#888)');
      c.setAttribute('fill-opacity', p.rating >= 4 ? '0.92' : '0.6');
      const title = document.createElementNS(svgNS, 'title');
      title.textContent = `${p.bean}: ${opts.fmtX ? opts.fmtX(p[xKey]) : p[xKey]} → ${p[yKey]}/5`;
      c.appendChild(title);
      svg.appendChild(c);
    });

    return svg;
  }

  let dlg = null;

  function openDialog() {
    if (typeof document === 'undefined') return;
    const isEn = () => document.documentElement.lang === 'en';
    const L = (zh, en) => (isEn() ? en : zh);
    const E = (tag, txt) => { const el = document.createElement(tag); if (txt !== undefined) el.textContent = txt; return el; };

    if (!dlg) {
      dlg = E('dialog');
      dlg.id = 'coffeeInsightsDialog';
      dlg.className = 'workspace-dialog';
      dlg.setAttribute('data-coffee-user-text', 'true');
      dlg.style.maxWidth = '680px';
      dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
      document.body.append(dlg);
    }

    const cups = typeof db !== 'undefined' && Array.isArray(db.cups) ? db.cups : [];
    const fp = computeTasteFingerprint(cups, isEn() ? 'en' : 'zh-Hant');
    const ss = computeSweetSpots(cups);

    let activeAxis = 'temp';
    let activeY = 'rating';

    function renderModal() {
      dlg.replaceChildren();
      const head = E('div');
      head.className = 'cv-quick-head';
      const title = E('h3', L('味覺指紋與甜蜜點實驗室', 'Taste Fingerprint & Sweet-Spot Lab'));
      const closeBtn = E('button', L('關閉', 'Close'));
      closeBtn.type = 'button';
      closeBtn.onclick = () => dlg.close();
      head.append(title, closeBtn);
      dlg.append(head);

      // 1. Persona & Buy/Avoid Guide
      const card1 = E('section');
      card1.className = 'box';
      card1.append(E('h4', L(`你的咖啡輪廓：${fp.personaZh}`, `Your Palate: ${fp.personaEn}`)));
      const meta = E('p', L(
        `分析自 ${fp.totalCups} 杯完整沖煮（含 ${fp.ratedCups} 杯評分、${fp.highCups} 杯 4★ 以上高分）`,
        `Analyzed from ${fp.totalCups} completed brews (${fp.ratedCups} rated, ${fp.highCups} high-rated ≥4★)`
      ));
      meta.className = 'hint';
      card1.append(meta);

      if (fp.buyPrefer.length) {
        const pBuy = E('p', L(`✓ 買豆優先檢核：${fp.buyPrefer.join(' · ')}`, `✓ Buy more of: ${fp.buyPrefer.join(' · ')}`));
        pBuy.style.fontWeight = '600';
        card1.append(pBuy);
      }
      if (fp.avoidList.length) {
        const pAvoid = E('p', L(`⚠ 較常低分特徵（可避雷或調整參數）：${fp.avoidList.join('、')}`, `⚠ Lower-rated patterns to watch: ${fp.avoidList.join(', ')}`));
        pAvoid.className = 'hint';
        card1.append(pAvoid);
      }
      if (fp.topFlavors.length) {
        const fLine = E('p', L('高分常見風味：', 'Top high-score notes: ') + fp.topFlavors.map(f => `${f.name} (${f.count})`).join(' · '));
        card1.append(fLine);
      }
      const grindBias = computePersonalGrindBias(cups, null, window.CoffeeGrinderGuide);
      if (grindBias) {
        const gLine = E('p', '⚙️ ' + L(grindBias.textZh, grindBias.textEn));
        gLine.className = 'hint';
        card1.append(gLine);
      }
      if (fp.totalCups < 2) {
        const need = E('p', L('再累積滿 2 杯即可顯示散佈圖與完整洞察。', 'Log at least 2 cups to unlock scatter plots and full taste insights.'));
        need.className = 'hint';
        card1.append(need);
      }
      dlg.append(card1);

      // 2. Sweet-Spot Correlation Lab
      const card2 = E('section');
      card2.className = 'box';
      card2.append(E('h4', L('萃取甜蜜點探索器', 'Extraction Sweet-Spot Explorer')));

      const controls = E('div');
      controls.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 10px;';
      const xOpts = [
        { id: 'temp', zh: '水溫 °C', en: 'Temp °C', fmt: v => `${Math.round(v)}°C` },
        { id: 'ratio', zh: '粉水比', en: 'Ratio', fmt: v => `1:${v.toFixed(1)}` },
        { id: 'deltaSec', zh: '時間偏差(秒)', en: 'Time Δ(s)', fmt: v => `${v >= 0 ? '+' : ''}${Math.round(v)}s` },
        { id: 'ageDays', zh: '豆齡(天)', en: 'Bean age(d)', fmt: v => `${Math.round(v)}d` }
      ];
      xOpts.forEach(o => {
        const b = E('button', L(o.zh, o.en));
        b.type = 'button';
        b.className = 'cv-chip' + (activeAxis === o.id ? ' is-active' : '');
        b.onclick = () => { activeAxis = o.id; renderModal(); };
        controls.append(b);
      });

      const ySel = E('select');
      ySel.style.cssText = 'width:auto;margin-left:auto;min-height:36px;padding:4px 10px;font-size:13px;';
      [
        ['rating', L('Y軸：整體評分', 'Y: Rating')],
        ['sweetness', L('Y軸：甜感', 'Y: Sweetness')],
        ['acidity', L('Y軸：酸感', 'Y: Acidity')],
        ['bitterness', L('Y軸：苦感', 'Y: Bitterness')]
      ].forEach(([v, t]) => {
        const op = E('option', t); op.value = v; ySel.append(op);
      });
      ySel.value = activeY;
      ySel.onchange = () => { activeY = ySel.value; renderModal(); };
      controls.append(ySel);
      card2.append(controls);

      const curX = xOpts.find(o => o.id === activeAxis) || xOpts[0];
      const sweetInfo = ss[activeAxis];
      const svg = renderScatterSvg(ss.points, activeAxis, activeY, {
        sweet: activeY === 'rating' ? sweetInfo : null,
        fmtX: curX.fmt,
        emptyText: L('此維度尚無足夠含評分資料（需至少 2 筆）', 'Need at least 2 rated brews for this chart')
      });
      card2.append(svg);

      const sweetP = E('p');
      sweetP.className = 'hint';
      sweetP.style.marginTop = '8px';
      sweetP.textContent = sweetInfo
        ? L(
            `🎯 個人甜蜜區間（依 ${sweetInfo.count} 杯 4★ 以上）：${curX.fmt(sweetInfo.min)} ～ ${curX.fmt(sweetInfo.max)}（中位數 ${curX.fmt(sweetInfo.median)}）`,
            `🎯 Your sweet spot (${sweetInfo.count} cups ≥4★): ${curX.fmt(sweetInfo.min)} – ${curX.fmt(sweetInfo.max)} (median ${curX.fmt(sweetInfo.median)})`
          )
        : L('累積至少 2 杯 4★ 以上紀錄後，將自動標出你的高分甜蜜區間。', 'Log at least 2 cups rated 4★+ to highlight your sweet-spot band.');
      card2.append(sweetP);
      dlg.append(card2);

      // 3. Cross-links to Passport & Wrapped
      const foot = E('div');
      foot.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:8px;';
      const lazy = window.CoffeeLazy && typeof window.CoffeeLazy.ensure === 'function' ? window.CoffeeLazy : null;
      if ((window.CoffeePassport && typeof window.CoffeePassport.openDialog === 'function') || lazy) {
        const pb = E('button', L('🗺️ 世界產區護照', '🗺️ Origin Passport'));
        pb.type = 'button';
        pb.onclick = async () => {
          dlg.close();
          try {
            if (lazy) await lazy.ensure('passport');
            if (window.CoffeePassport && typeof window.CoffeePassport.openDialog === 'function') window.CoffeePassport.openDialog();
          } catch (e) {}
        };
        foot.append(pb);
      }
      if ((window.CoffeeWrapped && typeof window.CoffeeWrapped.openDialog === 'function') || lazy) {
        const wb = E('button', L('✨ 年度咖啡回顧', '✨ Annual Wrapped'));
        wb.type = 'button';
        wb.onclick = async () => {
          dlg.close();
          try {
            if (lazy) await lazy.ensure(['wrapped', 'passport']);
            if (window.CoffeeWrapped && typeof window.CoffeeWrapped.openDialog === 'function') window.CoffeeWrapped.openDialog();
          } catch (e) {}
        };
        foot.append(wb);
      }
      dlg.append(foot);
    }

    renderModal();
    if (!dlg.open) dlg.showModal();
  }

  const api = {
    computeTasteFingerprint,
    computeSweetSpots,
    recommendForNewBean,
    buildBeanReflection,
    computeBeanBestSpec,
    computePersonalGrindBias,
    openDialog
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined') {
    window.CoffeeInsights = api;
  }
})();
