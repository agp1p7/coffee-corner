(function () {
  'use strict';

  const STORAGE_KEY = 'yiyu-coffee-grinder-pref';
  const DEFAULT_ID = 'timemore-c5-pro';
  const MICRON_ANCHORS = [400, 550, 650, 750, 850, 950, 1050];

  const GRINDERS = [
    {
      id: 'timemore-c5-pro',
      name: 'Timemore C5 Pro',
      shortName: 'C5 Pro',
      brand: 'Timemore',
      kind: 'hand',
      zeroZh: '鎖死歸零 · 一圈48響(0–15)',
      zeroEn: 'Burr-lock zero · 48 clicks/rot (0–15)',
      unitZh: '圈數與大格.小格（0–15，每大格3響）',
      unitEn: 'rot + dial (0–15, 3 clicks/num)',
      aliases: ['timemore c5 pro', 'c5 pro', 'chestnut c5', '泰摩 c5', 'c5'],
      anchors: [21, 32, 42, 54, 61, 68, 75],
      format: 'timemore-c5'
    },
    {
      id: 'timemore-c5-esp-pro',
      name: 'Timemore C5 ESP Pro',
      shortName: 'C5 ESP Pro',
      brand: 'Timemore',
      kind: 'hand',
      zeroZh: '鎖死歸零 · 約15μm/響',
      zeroEn: 'Burr-lock zero · ~15μm/click',
      unitZh: '響數 (clicks)',
      unitEn: 'Clicks',
      aliases: ['timemore c5 esp pro', 'c5 esp pro', 'c5 esp', 'c5esp'],
      anchors: [35, 50, 62, 74, 86, 98, 110],
      format: 'clicks'
    },
    {
      id: 'timemore-c3',
      name: 'Timemore C3 / C3 Pro',
      shortName: 'Timemore C3',
      brand: 'Timemore',
      kind: 'hand',
      zeroZh: '鎖死歸零 · 從0數響',
      zeroEn: 'Burr-lock zero · count clicks',
      unitZh: '格數 (clicks)',
      unitEn: 'Clicks',
      aliases: ['timemore c3', 'c3 pro', '泰摩 c3', '栗子 c3'],
      anchors: [11, 14, 16, 18, 20, 22, 24],
      format: 'clicks'
    },
    {
      id: 'comandante-c40',
      name: 'Comandante C40 MK4',
      shortName: 'C40',
      brand: 'Comandante',
      kind: 'hand',
      zeroZh: '手柄不垂落歸零 · 標準軸',
      zeroEn: 'Handle-stop zero · std axle',
      unitZh: '格數 (clicks)',
      unitEn: 'Clicks',
      aliases: ['comandante c40', 'comandante', 'c40', '司令官'],
      anchors: [13, 18, 22, 25, 28, 32, 35],
      format: 'clicks'
    },
    {
      id: '1zpresso-zp6',
      name: '1Zpresso ZP6 Special',
      shortName: '1Z ZP6',
      brand: '1Zpresso',
      kind: 'hand',
      zeroZh: '鎖死歸零 · 0.0起算 · 約22μm/格',
      zeroEn: 'Burr-lock zero · 0.0 start · ~22μm/click',
      unitZh: '刻度 (號.小格，一圈90格)',
      unitEn: 'Dial (num.click, 90/rot)',
      aliases: ['1zpresso zp6', 'zp6 special', 'zp6', '1z zp6'],
      anchors: [31, 38, 43, 48, 53, 58, 63],
      format: '1z-decimal'
    },
    {
      id: '1zpresso-k-ultra',
      name: '1Zpresso K-Ultra',
      shortName: '1Z K-Ultra',
      brand: '1Zpresso',
      kind: 'hand',
      zeroZh: '鎖死歸零 · 每大格10響',
      zeroEn: 'Burr-lock zero · 10 clicks/num',
      unitZh: '刻度 (號.小格)',
      unitEn: 'Dial (num.click)',
      aliases: ['1zpresso k-ultra', 'k-ultra', 'k ultra', 'kultra', '1z k'],
      anchors: [46, 58, 68, 76, 84, 92, 100],
      format: '1z-decimal'
    },
    {
      id: '1zpresso-x-ultra',
      name: '1Zpresso X-Ultra',
      shortName: '1Z X-Ultra',
      brand: '1Zpresso',
      kind: 'hand',
      zeroZh: '鎖死歸零 · 圈.號.小格',
      zeroEn: 'Burr-lock zero · rot.num.click',
      unitZh: '圈.號.小格 (每圈60響)',
      unitEn: 'rot.num.click (60/rot)',
      aliases: ['1zpresso x-ultra', 'x-ultra', 'x ultra', 'xultra', '1z x'],
      anchors: [76, 98, 114, 128, 140, 152, 164],
      format: '1z-xultra'
    },
    {
      id: '1zpresso-q-air',
      name: '1Zpresso Q Air / Q2',
      shortName: '1Z Q Air',
      brand: '1Zpresso',
      kind: 'hand',
      zeroZh: '鎖死歸零 · 每圈30響',
      zeroEn: 'Burr-lock zero · 30 clicks/rot',
      unitZh: '圈.號.小格 (每圈30響)',
      unitEn: 'rot.num.sub (30/rot)',
      aliases: ['1zpresso q air', 'q air', 'qair', 'q2 s', 'q2', '1z q'],
      anchors: [36, 46, 54, 62, 70, 78, 86],
      format: '1z-qair'
    },
    {
      id: 'kingrinder-k6',
      name: 'KINGrinder K6',
      shortName: 'KINGrinder K6',
      brand: 'KINGrinder',
      kind: 'hand',
      zeroZh: '鎖死歸零 · 總響數',
      zeroEn: 'Burr-lock zero · total clicks',
      unitZh: '總響數 (clicks)',
      unitEn: 'Total clicks',
      aliases: ['kingrinder k6', 'kingrinder', 'k6'],
      anchors: [56, 72, 83, 93, 103, 113, 123],
      format: 'clicks'
    },
    {
      id: 'fellow-ode-gen2',
      name: 'Fellow Ode Gen 2',
      shortName: 'Ode Gen 2',
      brand: 'Fellow',
      kind: 'electric',
      zeroZh: '原廠Gen 2刀盤 · 1–11刻度',
      zeroEn: 'Stock Gen 2 burrs · dial 1–11',
      unitZh: '轉盤刻度 (1–11)',
      unitEn: 'Dial (1–11)',
      aliases: ['fellow ode gen 2', 'ode gen 2', 'ode gen2', 'ode 2', 'fellow ode', 'ode'],
      anchors: [4, 8, 11, 14, 17, 20, 23],
      maxVal: 30,
      format: 'ode'
    },
    {
      id: 'baratza-encore-esp',
      name: 'Baratza Encore ESP',
      shortName: 'Encore ESP',
      brand: 'Baratza',
      kind: 'electric',
      zeroZh: '1–40刻度 · 21起為手沖段',
      zeroEn: 'Dial 1–40 · filter from 21',
      unitZh: '轉盤刻度 (1–40)',
      unitEn: 'Dial (1–40)',
      aliases: ['baratza encore esp', 'encore esp'],
      anchors: [18, 21, 24, 26, 29, 31, 34],
      maxVal: 40,
      format: 'int'
    },
    {
      id: 'feima-600n',
      name: '小飛馬 600N / 楊家 600N',
      shortName: '小飛馬 600N',
      brand: 'Yang-Chia',
      kind: 'electric',
      zeroZh: '刀盤輕觸歸0 · 1–8刻度',
      zeroEn: 'Burr-touch zero · dial 1–8',
      unitZh: '轉盤刻度 (1–8)',
      unitEn: 'Dial (1–8)',
      aliases: ['小飛馬 600n', '楊家 600n', 'feima 600n', '600n', '小飛馬', '楊家', 'feima'],
      anchors: [2.0, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5],
      maxVal: 8,
      format: 'half'
    },
    {
      id: 'feima-610n',
      name: '小飛馬 610N 鬼齒',
      shortName: '小飛馬 610N',
      brand: 'Yang-Chia',
      kind: 'electric',
      zeroZh: '鬼齒刀盤 · 1–8刻度',
      zeroEn: 'Ghost burr · dial 1–8',
      unitZh: '轉盤刻度 (1–8)',
      unitEn: 'Dial (1–8)',
      aliases: ['小飛馬 610n', '楊家 610n', 'feima 610n', '610n'],
      anchors: [1.5, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0],
      maxVal: 8,
      format: 'half'
    },
    {
      id: 'feima-cm300au',
      name: '小飛鷹 CM-300AU',
      shortName: '小飛鷹 300AU',
      brand: 'Yang-Chia',
      kind: 'electric',
      zeroZh: '平刀歸零 · 1–8刻度',
      zeroEn: 'Flat burr · dial 1–8',
      unitZh: '轉盤刻度 (1–8)',
      unitEn: 'Dial (1–8)',
      aliases: ['小飛鷹 cm-300au', 'cm-300au', 'cm300au', '小飛鷹'],
      anchors: [2.0, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5],
      maxVal: 8,
      format: 'half'
    },
    {
      id: 'fuji-r220',
      name: '小富士 R-220 鬼齒',
      shortName: '小富士 R-220',
      brand: 'Fuji Royal',
      kind: 'electric',
      zeroZh: '鬼齒刀盤 · 1–10刻度',
      zeroEn: 'Ghost burr · dial 1–10',
      unitZh: '轉盤刻度 (1–10)',
      unitEn: 'Dial (1–10)',
      aliases: ['小富士 r-220', 'fuji royal r-220', 'r-220', 'r220', '小富士'],
      anchors: [2.5, 3.5, 4.0, 4.5, 5.0, 5.5, 6.5],
      maxVal: 10,
      format: 'half'
    },
    {
      id: 'df64-gen2',
      name: 'DF54 / DF64 Gen 2',
      shortName: 'DF54 / DF64',
      brand: 'Turin / DF',
      kind: 'electric',
      zeroZh: '平刀歸零 · 0–90刻度',
      zeroEn: 'Flat burr zero · dial 0–90',
      unitZh: '轉盤刻度 (0–90)',
      unitEn: 'Dial (0–90)',
      aliases: ['df64 gen 2', 'df64', 'df54', 'turin df'],
      anchors: [32, 44, 52, 60, 68, 76, 84],
      maxVal: 90,
      format: 'int'
    },
    {
      id: 'timemore-c3s',
      name: 'Timemore C3S / C3 ESP',
      shortName: 'Timemore C3S',
      brand: 'Timemore',
      kind: 'hand',
      zeroZh: '鎖死歸零 · 從0數響',
      zeroEn: 'Burr-lock zero · count clicks',
      unitZh: '格數 (clicks)',
      unitEn: 'Clicks',
      aliases: ['timemore c3s', 'c3s', 'c3 esp', '泰摩 c3s'],
      anchors: [12, 15, 17, 19, 21, 23, 25],
      format: 'clicks'
    },
    {
      id: 'timemore-c2',
      name: 'Timemore C2 / C2 Max',
      shortName: 'Timemore C2',
      brand: 'Timemore',
      kind: 'hand',
      zeroZh: '鎖死歸零 · 從0數響',
      zeroEn: 'Burr-lock zero · count clicks',
      unitZh: '格數 (clicks)',
      unitEn: 'Clicks',
      aliases: ['timemore c2', 'c2 max', 'c2', '泰摩 c2'],
      anchors: [13, 17, 19, 21, 23, 25, 27],
      format: 'clicks'
    },
    {
      id: 'timemore-s3',
      name: 'Timemore S3',
      shortName: 'Timemore S3',
      brand: 'Timemore',
      kind: 'hand',
      zeroZh: '外調環歸零 · 0–9刻度',
      zeroEn: 'External dial 0–9',
      unitZh: '刻度 (0–9)',
      unitEn: 'Dial (0–9)',
      aliases: ['timemore s3', 'chestnut s3', '泰摩 s3', 's3'],
      anchors: [3.5, 4.8, 5.5, 6.2, 6.9, 7.6, 8.3],
      maxVal: 9,
      format: 'half'
    },
    {
      id: 'timemore-sculptor',
      name: 'Timemore Sculptor 064S / 078',
      shortName: 'Sculptor 064S/078',
      brand: 'Timemore',
      kind: 'electric',
      zeroZh: '平刀歸零 · 0–16刻度',
      zeroEn: 'Flat burr · dial 0–16',
      unitZh: '刻度 (0–16)',
      unitEn: 'Dial (0–16)',
      aliases: ['timemore sculptor', 'sculptor 064s', 'sculptor 078', 'sculptor', '064s', '078'],
      anchors: [5.5, 7.5, 9.0, 10.5, 12.0, 13.5, 15.0],
      maxVal: 16,
      format: 'half'
    },
    {
      id: 'comandante-c40-red',
      name: 'Comandante C40 Red Clix',
      shortName: 'C40 Red Clix',
      brand: 'Comandante',
      kind: 'hand',
      zeroZh: '細牙軸歸零 · 2倍精細格數',
      zeroEn: 'Red Clix axle · 2x clicks',
      unitZh: '格數 (Red Clix)',
      unitEn: 'Red Clix',
      aliases: ['comandante c40 red clix', 'c40 red clix', 'red clix'],
      anchors: [26, 36, 44, 50, 56, 64, 70],
      format: 'clicks'
    },
    {
      id: '1zpresso-k-max',
      name: '1Zpresso K-Max / K-Plus',
      shortName: '1Z K-Max',
      brand: '1Zpresso',
      kind: 'hand',
      zeroZh: '鎖死歸零 · 每大格10響',
      zeroEn: 'Burr-lock zero · 10 clicks/num',
      unitZh: '刻度 (號.小格)',
      unitEn: 'Dial (num.click)',
      aliases: ['1zpresso k-max', 'k-max', 'k-plus', 'k max', 'k plus'],
      anchors: [48, 60, 70, 78, 86, 94, 102],
      format: '1z-decimal'
    },
    {
      id: '1zpresso-x-pro',
      name: '1Zpresso X-Pro',
      shortName: '1Z X-Pro',
      brand: '1Zpresso',
      kind: 'hand',
      zeroZh: '鎖死歸零 · 圈.號.小格',
      zeroEn: 'Burr-lock zero · rot.num.click',
      unitZh: '圈.號.小格 (每圈60響)',
      unitEn: 'rot.num.click (60/rot)',
      aliases: ['1zpresso x-pro', 'x-pro', 'x pro'],
      anchors: [76, 98, 114, 128, 140, 152, 164],
      format: '1z-xultra'
    },
    {
      id: '1zpresso-j-ultra',
      name: '1Zpresso J-Ultra / J-Max',
      shortName: '1Z J-Ultra',
      brand: '1Zpresso',
      kind: 'hand',
      zeroZh: '鎖死歸零 · 每圈90響(8μm/格)',
      zeroEn: 'Burr-lock zero · 90 clicks/rot',
      unitZh: '總響數 (clicks)',
      unitEn: 'Clicks',
      aliases: ['1zpresso j-ultra', 'j-ultra', 'j-max', 'j ultra', 'j max'],
      anchors: [140, 190, 225, 255, 285, 315, 345],
      format: 'clicks'
    },
    {
      id: 'kingrinder-k4',
      name: 'KINGrinder K4',
      shortName: 'KINGrinder K4',
      brand: 'KINGrinder',
      kind: 'hand',
      zeroZh: '鎖死歸零 · 總響數',
      zeroEn: 'Burr-lock zero · total clicks',
      unitZh: '總響數 (clicks)',
      unitEn: 'Total clicks',
      aliases: ['kingrinder k4', 'k4'],
      anchors: [58, 74, 86, 96, 106, 116, 126],
      format: 'clicks'
    },
    {
      id: 'kingrinder-k2',
      name: 'KINGrinder K2 / P2',
      shortName: 'KINGrinder K2/P2',
      brand: 'KINGrinder',
      kind: 'hand',
      zeroZh: '鎖死歸零 · 總響數',
      zeroEn: 'Burr-lock zero · total clicks',
      unitZh: '總響數 (clicks)',
      unitEn: 'Total clicks',
      aliases: ['kingrinder k2', 'kingrinder p2', 'k2 / p2', 'p2', 'k2'],
      anchors: [50, 64, 74, 84, 94, 104, 114],
      format: 'clicks'
    },
    {
      id: 'fellow-ode-gen1',
      name: 'Fellow Ode Gen 1',
      shortName: 'Ode Gen 1',
      brand: 'Fellow',
      kind: 'electric',
      zeroZh: '一代原廠刀盤 · 1–11刻度',
      zeroEn: 'Stock Gen 1 burrs · dial 1–11',
      unitZh: '轉盤刻度 (1–11)',
      unitEn: 'Dial (1–11)',
      aliases: ['fellow ode gen 1', 'ode gen 1', 'ode gen1', 'ode 1'],
      anchors: [1, 3, 5, 8, 11, 15, 19],
      maxVal: 30,
      format: 'ode'
    },
    {
      id: 'fellow-opus',
      name: 'Fellow Opus',
      shortName: 'Fellow Opus',
      brand: 'Fellow',
      kind: 'electric',
      zeroZh: '1–11刻度 · 內環微調',
      zeroEn: 'Dial 1–11 · inner micro ring',
      unitZh: '刻度 (1–11)',
      unitEn: 'Dial (1–11)',
      aliases: ['fellow opus', 'opus'],
      anchors: [4.0, 5.5, 6.5, 7.5, 8.5, 9.5, 10.5],
      maxVal: 11,
      format: 'half'
    },
    {
      id: 'baratza-encore',
      name: 'Baratza Encore',
      shortName: 'Baratza Encore',
      brand: 'Baratza',
      kind: 'electric',
      zeroZh: '1–40刻度 · 原廠M3/M2刀盤',
      zeroEn: 'Dial 1–40 · standard Encore',
      unitZh: '轉盤刻度 (1–40)',
      unitEn: 'Dial (1–40)',
      aliases: ['baratza encore', 'encore'],
      anchors: [10, 14, 17, 20, 23, 26, 29],
      maxVal: 40,
      format: 'int'
    },
    {
      id: 'niche-zero',
      name: 'Niche Zero',
      shortName: 'Niche Zero',
      brand: 'Niche',
      kind: 'electric',
      zeroZh: '原廠校準點歸零 · 0–50刻度',
      zeroEn: 'Calibrated zero · dial 0–50',
      unitZh: '轉盤刻度 (0–50)',
      unitEn: 'Dial (0–50)',
      aliases: ['niche zero', 'niche'],
      anchors: [24, 31, 37, 42, 47, 52, 57],
      format: 'int'
    }
  ];

  const GRINDER_MAP = Object.fromEntries(GRINDERS.map(g => [g.id, g]));

  // Sort aliases longest-first so "C5 ESP Pro" matches before "C5 Pro".
  const ALIAS_ENTRIES = [];
  for (const g of GRINDERS) {
    for (const alias of g.aliases) {
      ALIAS_ENTRIES.push({ id: g.id, alias: alias.toLowerCase() });
    }
  }
  ALIAS_ENTRIES.sort((a, b) => b.alias.length - a.alias.length);

  function getGrinder(id) {
    return GRINDER_MAP[id] || GRINDER_MAP[DEFAULT_ID];
  }

  function getPreferredGrinderId() {
    try {
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved && GRINDER_MAP[saved]) return saved;
      }
    } catch (e) {}
    return DEFAULT_ID;
  }

  function setPreferredGrinderId(id) {
    const validId = GRINDER_MAP[id] ? id : DEFAULT_ID;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, validId);
      }
    } catch (e) {}
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('coffee-grinder-change', { detail: { id: validId } }));
      } catch (e) {}
    }
    return validId;
  }

  function matchGrinderByName(name) {
    const raw = String(name || '').trim().toLowerCase();
    if (!raw) return null;
    for (const entry of ALIAS_ENTRIES) {
      if (raw.includes(entry.alias)) return entry.id;
    }
    return null;
  }

  function resolveGrinderId(recipe) {
    if (recipe && recipe.grinder) {
      const matched = matchGrinderByName(recipe.grinder);
      if (matched) return matched;
    }
    return getPreferredGrinderId();
  }

  function interpolatePiecewise(x, xs, ys) {
    if (x <= xs[0]) {
      const slope = (ys[1] - ys[0]) / (xs[1] - xs[0]);
      return ys[0] + (x - xs[0]) * slope;
    }
    const last = xs.length - 1;
    if (x >= xs[last]) {
      const slope = (ys[last] - ys[last - 1]) / (xs[last] - xs[last - 1]);
      return ys[last] + (x - xs[last]) * slope;
    }
    for (let i = 0; i < last; i++) {
      if (x >= xs[i] && x <= xs[i + 1]) {
        const t = (x - xs[i]) / (xs[i + 1] - xs[i]);
        return ys[i] + t * (ys[i + 1] - ys[i]);
      }
    }
    return ys[0];
  }

  function parseC5DialToClicks(str) {
    const s = String(str || '').trim().replace(/^一(?=[圈r])/i, '1').replace(/^二(?=[圈r])/i, '2').replace(/^三(?=[圈r])/i, '3');
    let rot = 0;
    let rest = s;
    const rotMatch = s.match(/^(\d+)[\s\u00A0]*[圈r](?:[\s\u00A0]*\+[\s\u00A0]*|[\s\u00A0]+|(?=\d))?(.*)$/i);
    if (rotMatch) {
      rot = Number(rotMatch[1]) || 0;
      rest = (rotMatch[2] || '').trim();
      if (!rest) return rot * 48;
    }
    const parts = rest.split('.');
    const major = Number(parts[0]);
    if (!Number.isFinite(major)) return rot > 0 ? rot * 48 : NaN;
    const base = rot * 48;
    if (parts.length === 1) return base + major * 3;
    const minor = Number(parts[1]);
    if (!Number.isFinite(minor)) return base + major * 3;
    if (parts[1] === '5') return base + Math.round((major + 0.5) * 3);
    return base + major * 3 + Math.min(2, Math.max(0, Math.round(minor)));
  }

  function inferMicronRange(recipe) {
    const r = recipe || {};
    const explicitMin = Number(r.grindMinUm);
    const explicitMax = Number(r.grindMaxUm);
    if (Number.isFinite(explicitMin) && Number.isFinite(explicitMax) && explicitMin > 100 && explicitMax >= explicitMin) {
      return {
        minUm: Math.round(explicitMin),
        maxUm: Math.round(explicitMax),
        level: r.grindLevel || '',
        levelEn: r.grindLevelEn || ''
      };
    }

    const guideBlob = [r.grindGuide, r.grindGuideEn, r.notes].filter(Boolean).join(' ');
    const umMatch = guideBlob.match(/(\d{3,4})\s*[–\-~]\s*(\d{3,4})\s*μm/i);
    if (umMatch) {
      const u1 = Math.max(300, Math.min(1250, Number(umMatch[1])));
      const u2 = Math.max(u1 + 20, Math.min(1300, Number(umMatch[2])));
      return { minUm: u1, maxUm: u2, level: r.grindLevel || '', levelEn: r.grindLevelEn || '' };
    }
    const tok = '(?:[0-9一二三]+(?:[圈r](?:[\\s\\u00A0]*\\+?[\\s\\u00A0]*\\d+(?:\\.\\d+)?)?|\\.\\d+)?)';
    const c5Match = guideBlob.match(new RegExp(`C5 Pro[^0-9一二三]*(${tok})\\s*(?:[–\\-~～]|\\bto\\b)\\s*(${tok})`, 'i'));
    if (c5Match) {
      const c1 = parseC5DialToClicks(c5Match[1]);
      const c2 = parseC5DialToClicks(c5Match[2]);
      if (Number.isFinite(c1) && Number.isFinite(c2)) {
        const c5Anchors = GRINDER_MAP['timemore-c5-pro'].anchors;
        const u1 = Math.max(300, Math.min(1250, Math.round(interpolatePiecewise(c1, c5Anchors, MICRON_ANCHORS) / 10) * 10));
        const u2 = Math.max(u1 + 20, Math.min(1300, Math.round(interpolatePiecewise(c2, c5Anchors, MICRON_ANCHORS) / 10) * 10));
        return {
          minUm: u1,
          maxUm: u2,
          level: r.grindLevel || '',
          levelEn: r.grindLevelEn || ''
        };
      }
    }

    if (r.method === '愛樂壓') return { minUm: 450, maxUm: 580, level: '中細研磨', levelEn: 'Medium-fine' };
    if (r.method === '浸泡式') return { minUm: 620, maxUm: 760, level: '中研磨', levelEn: 'Medium' };
    if (r.method === '越南滴濾壺') return { minUm: 520, maxUm: 630, level: '中細研磨', levelEn: 'Medium-fine' };
    if (r.method === '手沖' && r.shape === '平底') return { minUm: 600, maxUm: 740, level: '中研磨', levelEn: 'Medium' };
    if (r.method === '手沖') return { minUm: 550, maxUm: 680, level: '中細至中研磨', levelEn: 'Medium-fine to medium' };
    return { minUm: 580, maxUm: 720, level: '中研磨', levelEn: 'Medium' };
  }

  function formatSingleDial(grinder, rawValue, lang) {
    const maxVal = Number.isFinite(grinder.maxVal) ? grinder.maxVal : Infinity;
    const val = Math.min(maxVal, Math.max(0, rawValue));
    switch (grinder.format) {
      case 'timemore-c5': {
        const clicks = Math.max(3, Math.round(val));
        if (clicks < 48) {
          const major = Math.floor(clicks / 3);
          const sub = clicks % 3;
          return sub === 0 ? String(major) : `${major}.${sub}`;
        }
        const rot = Math.floor(clicks / 48);
        const rem = clicks % 48;
        const major = Math.floor(rem / 3);
        const sub = rem % 3;
        const unit = lang === 'en' ? 'r' : '圈';
        if (rem === 0) return `${rot}${unit}`;
        const dial = sub === 0 ? String(major) : `${major}.${sub}`;
        return lang === 'en' ? `${rot}${unit}\u00A0${dial}` : `${rot}${unit}${dial}`;
      }
      case 'clicks':
        return String(Math.max(1, Math.round(val)));
      case 'int':
        return String(Math.max(1, Math.round(val)));
      case 'half': {
        const rounded = Math.max(1, Math.round(val * 2) / 2);
        return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
      }
      case 'ode': {
        const steps = Math.max(0, Math.round(val));
        const major = 1 + Math.floor(steps / 3);
        const sub = steps % 3;
        return sub === 0 ? String(major) : `${major}.${sub}`;
      }
      case '1z-decimal': {
        const clicks = Math.max(1, Math.round(val));
        return (clicks / 10).toFixed(1);
      }
      case '1z-xultra': {
        const clicks = Math.max(1, Math.round(val));
        const rot = Math.floor(clicks / 60);
        const rem = clicks % 60;
        const num = Math.floor(rem / 10);
        const sub = rem % 10;
        return `${rot}.${num}.${sub}`;
      }
      case '1z-qair': {
        const clicks = Math.max(1, Math.round(val));
        const rot = Math.floor(clicks / 30);
        const rem = clicks % 30;
        const num = Math.floor(rem / 3);
        const sub = rem % 3;
        return `${rot}.${num}.${sub}`;
      }
      default:
        return String(Math.round(val));
    }
  }

  function parseZeroOffsetRaw(grinder, offsetNote) {
    const raw = String(offsetNote || '').trim();
    if (!raw) return 0;
    const m = raw.match(/([+-]?\d+(?:\.\d+)?)/);
    if (!m) return 0;
    const num = Number(m[1]);
    if (!Number.isFinite(num) || num === 0) return 0;
    if (grinder.format === '1z-decimal') return Math.round(num * 10);
    if (grinder.format === 'ode') return Math.round(num * 3);
    return num;
  }

  function findEquipmentZeroOffset(grinderId, recipe) {
    if (recipe && recipe.equipmentSnapshot && recipe.equipmentSnapshot.grinder && recipe.equipmentSnapshot.grinder.zeroOffset) {
      return String(recipe.equipmentSnapshot.grinder.zeroOffset).trim();
    }
    if (typeof db !== 'undefined' && db && db.equipment && Array.isArray(db.equipment.items)) {
      const items = db.equipment.items.filter(x => x && x.type === 'grinder' && x.zeroOffset);
      const exact = items.find(x => matchGrinderByName([x.brand, x.model, x.name].filter(Boolean).join(' ')) === grinderId);
      if (exact) return String(exact.zeroOffset).trim();
    }
    return '';
  }

  function convertMicronsToDial(grinderId, minUm, maxUm, lang, zeroOffsetNote) {
    const grinder = getGrinder(grinderId);
    const offsetDelta = parseZeroOffsetRaw(grinder, zeroOffsetNote);
    const loRaw = interpolatePiecewise(minUm, MICRON_ANCHORS, grinder.anchors) + offsetDelta;
    const hiRaw = interpolatePiecewise(maxUm, MICRON_ANCHORS, grinder.anchors) + offsetDelta;
    const lo = formatSingleDial(grinder, loRaw, lang);
    const hi = formatSingleDial(grinder, Math.max(loRaw, hiRaw), lang);
    const unitSuffix = grinder.format === 'clicks' ? (lang === 'en' ? ' clicks' : ' 格') : '';
    const hasRot = grinder.format === 'timemore-c5' && /[圈r]/i.test(lo + hi);
    const sep = hasRot ? (lang === 'en' ? ' to ' : ' ～ ') : '–';
    const rangeText = lo === hi ? `${lo}${unitSuffix}` : `${lo}${sep}${hi}${unitSuffix}`;
    return {
      grinder,
      lo,
      hi,
      rangeText,
      offsetApplied: offsetDelta !== 0 ? String(zeroOffsetNote || '').trim() : '',
      minUm: Math.round(minUm),
      maxUm: Math.round(maxUm)
    };
  }

  function extractLevel(recipe, inferred, en) {
    const sanitize = raw => {
      const part = String(raw || '').split('·')[0].trim();
      return /刻度|dial|\d\s*μm/i.test(part) ? '' : part;
    };
    if (en) {
      if (recipe && recipe.grindLevelEn) return sanitize(recipe.grindLevelEn);
      if (inferred.levelEn) return sanitize(inferred.levelEn);
      const g = String((recipe && recipe.grindGuideEn) || '');
      const m = g.match(/^([^(]+)/);
      return m ? sanitize(m[1]) : '';
    }
    if (recipe && recipe.grindLevel) return sanitize(recipe.grindLevel);
    if (inferred.level) return sanitize(inferred.level);
    const g = String((recipe && recipe.grindGuide) || '');
    const m = g.match(/^([^（(]+)/);
    return m ? sanitize(m[1]) : '';
  }

  function formatGrindGuide(recipe, opts) {
    const o = opts || {};
    const en = o.lang === 'en';
    const grinderId = o.grinderId || resolveGrinderId(recipe);
    const inferred = inferMicronRange(recipe);
    const offsetNote = o.zeroOffset !== undefined ? o.zeroOffset : findEquipmentZeroOffset(grinderId, recipe);
    const conv = convertMicronsToDial(grinderId, inferred.minUm, inferred.maxUm, o.lang || 'zh-Hant', offsetNote);
    const offsetTag = conv.offsetApplied ? (en ? ` [incl. offset ${conv.offsetApplied}]` : `（含歸零偏移 ${conv.offsetApplied}）`) : '';
    if (o.compact) {
      return `${conv.grinder.shortName} ${conv.rangeText}${conv.offsetApplied ? ' *' : ''} · ${conv.minUm}–${conv.maxUm} μm`;
    }
    const level = o.includeLevel === false ? '' : extractLevel(recipe, inferred, en);
    const levelPrefix = level ? `${level} · ` : '';
    if (en) {
      return `${levelPrefix}${conv.grinder.name} dial ${conv.rangeText}${offsetTag} (~${conv.minUm}–${conv.maxUm} μm · ${conv.grinder.zeroEn})`;
    }
    return `${levelPrefix}${conv.grinder.name} 刻度 ${conv.rangeText}${offsetTag}（約 ${conv.minUm}–${conv.maxUm} μm · ${conv.grinder.zeroZh}）`;
  }

  const api = {
    STORAGE_KEY,
    DEFAULT_ID,
    MICRON_ANCHORS,
    GRINDERS,
    getGrinder,
    getPreferredGrinderId,
    setPreferredGrinderId,
    matchGrinderByName,
    resolveGrinderId,
    inferMicronRange,
    parseZeroOffsetRaw,
    convertMicronsToDial,
    formatGrindGuide
  };

  if (typeof window !== 'undefined') {
    window.CoffeeGrinderGuide = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
