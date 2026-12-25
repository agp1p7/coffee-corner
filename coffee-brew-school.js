// coffee-brew-school.js
// 新手沖煮教室：手沖（V60）與愛樂壓（AeroPress）互動向量動畫教學（支援 12 主題、雙語、慢動作、一鍵載入新手配方開沖）
(function () {
  'use strict';

  const COURSES = {
    pourover: {
      id: 'pourover',
      titleZh: '手沖入門（V60 錐形）',
      titleEn: 'Pour-Over Basics (V60)',
      badgeZh: '15g 粉 · 225g 水 · 92°C · 約 2:30',
      badgeEn: '15g dose · 225g water · 92°C · ~2:30',
      recipePreset: {
        name: '新手手沖入門｜15g V60 三段法',
        method: '手沖',
        dripper: 'HARIO V60 02',
        shape: '錐形',
        material: '樹脂／塑膠',
        filter: 'V60 02 錐形濾紙',
        dose: 15,
        temp: 92,
        cold: 0,
        ice: 0,
        notes: '【新手入門配方】1:15 平衡比例，中細研磨（約細二砂，C5 Pro 14.2 ～ 1圈3）。中心穩定畫圓注水，避開濾紙邊緣。',
        steps: [
          { type: '悶蒸注水', sec: 10, water: 40, note: '中心繞小圓注水至 40g，讓所有咖啡粉均勻濕潤' },
          { type: '等待／斷水', sec: 30, water: 0, note: '靜待悶蒸排氣，觀察粉層微微鼓起冒泡' },
          { type: '繞圈注水', sec: 30, water: 95, note: '由中心往外緩慢畫「の」字注水至 135g，別沖到濾紙邊' },
          { type: '等待／斷水', sec: 10, water: 0, note: '稍微等水位下降三分之一' },
          { type: '繞圈注水', sec: 25, water: 90, note: '溫和中心繞圓補水至目標 225g' },
          { type: '滴濾／等待完成', sec: 45, water: 0, note: '等表面滴濾完成、移開濾杯並輕搖下壺即可享用' }
        ]
      },
      steps: [
        {
          id: 'po-1',
          num: '01',
          timeZh: '沖前準備',
          timeEn: 'Prep',
          titleZh: '折濾紙、秤 15g 豆並磨成「細二砂」粗細',
          titleEn: 'Fold filter, weigh 15g beans & grind medium-fine',
          descZh: '沿濾紙壓線反折讓它服貼濾杯壁；新手建議先從 1:15 比例（15g 粉配 225g 熱水）開始，研磨像細二砂最容易成功。',
          descEn: 'Fold the paper seam so it hugs the cone. Start with a balanced 1:15 ratio (15g coffee to 225g water) at a table-salt / fine raw sugar grind.',
          tipZh: '避雷：磨太細像麵粉會塞住滴不下去（又苦又澀）；磨太粗像粗海鹽會流太快（酸又淡）。',
          tipEn: 'Avoid: Grinding powder-fine clogs drawdown (bitter); grinding too coarse rushes through (sour & thin).'
        },
        {
          id: 'po-2',
          num: '02',
          timeZh: '溫杯潤紙',
          timeEn: 'Rinse',
          titleZh: '熱水繞圈打濕濾紙，記得倒掉潤紙水！',
          titleEn: 'Rinse the filter with hot water — then discard it!',
          descZh: '倒入少量熱水把整張濾紙淋濕，順便溫熱下壺與濾杯；把下壺裡的廢水倒掉後，再倒入咖啡粉輕拍抹平、電子秤歸零。',
          descEn: 'Wet the paper evenly to remove papery taste and preheat your carafe. Empty the rinse water, add grounds, tap level, and tare your scale.',
          tipZh: '避雷：別忘記倒掉下壺潤紙水，否則整杯咖啡會被稀釋變水！',
          tipEn: 'Avoid: Forgetting to dump the rinse water will dilute your entire brew.'
        },
        {
          id: 'po-3',
          num: '03',
          timeZh: '0:00–0:40 · +40g',
          timeEn: '0:00–0:40 · +40g',
          titleZh: '悶蒸喚醒：輕注 40g 熱水，等粉層鼓起排氣',
          titleEn: 'Bloom: Pour 40g gently & let grounds swell and degas',
          descZh: '按下計時，從中心由內而外輕柔注水 40g（約粉量 2.5 倍）把乾粉全部浸濕，接著停水靜置至 0:40，讓二氧化碳排出。',
          descEn: 'Start timer and gently pour 40g (~2.5× dose) to saturate all dry grounds. Pause until 0:40 so trapped CO₂ escapes evenly.',
          tipZh: '觀察重點：新鮮豆子會膨脹成圓拱形並冒出細密泡泡；若出現乾粉塊可輕輕晃一下濾杯。',
          tipEn: 'Look for: Fresh beans puff into a dome with fine bubbles. Give a gentle swirl if dry spots remain.'
        },
        {
          id: 'po-4',
          num: '04',
          timeZh: '0:40–1:45 · 至 225g',
          timeEn: '0:40–1:45 · to 225g',
          titleZh: '分段畫圓注水：穩住細水柱，避開濾紙邊緣',
          titleEn: 'Spiral pour: Keep a steady stream inside the center zone',
          descZh: '0:40 開始以穩定細水柱，在中心 50 元硬幣大小緩慢畫「の」字注至 135g；稍待 10 秒水位略降後，再緩慢繞圓補至 225g。',
          descEn: 'At 0:40, pour a calm spiral inside the center zone to 135g. Pause 10s as level drops slightly, then spiral smoothly up to 225g.',
          tipZh: '避雷：千萬別直接對著濾紙白邊沖水！水會沿紙壁繞過咖啡粉直接漏進下壺（旁通效應）。',
          tipEn: 'Avoid: Never pour directly onto the paper wall—water bypasses the coffee bed and makes the cup hollow.'
        },
        {
          id: 'po-5',
          num: '05',
          timeZh: '1:45–2:30 · 完成',
          timeEn: '1:45–2:30 · Finish',
          titleZh: '等表面滴完移開濾杯，搖勻下壺再倒杯',
          titleEn: 'Wait for drawdown, remove dripper & swirl carafe',
          descZh: '當濾杯內水位降到接近粉床（約 2:20–2:35）即可移開濾杯；倒杯前輕輕畫圓搖勻下壺，讓前後段濃淡融合一致。',
          descEn: 'Once water drains to the coffee bed (~2:20–2:35), lift the dripper off. Gently swirl the carafe before pouring so layers blend evenly.',
          tipZh: '成功指標：剩下的粉床像平緩的小沙洲、沒有明顯掛壁，喝起來甜感圓潤不澀口！',
          tipEn: 'Success cue: A flat, even coffee bed with minimal grounds stuck high on the walls means balanced extraction.'
        }
      ],
      faqs: [
        {
          qZh: '沒溫控細口壺怎麼辦？',
          qEn: 'No gooseneck or temp-control kettle?',
          aZh: '先把熱水倒進有尖嘴的公道杯或量杯，貼近粉面緩慢細倒即可；水滾開蓋靜置 1 分鐘約降至 92°C。',
          aEn: 'Pour boiled water into a spouted pitcher first and pour slowly near the bed; resting boiled water 1 min uncovered reaches ~92°C.'
        },
        {
          qZh: '沒有電子秤怎麼抓 15g 與 225g？',
          qEn: 'No scale for 15g & 225g?',
          aZh: '1 平大匙咖啡豆約 5g（3 匙 ≈ 15g）；用量杯量 225ml 熱水，悶蒸只要剛剛好把所有乾粉淋濕即可。',
          aEn: '1 level tbsp of beans is ~5g (3 tbsp ≈ 15g); measure 225ml water with a cup and bloom just enough to wet all grounds.'
        },
        {
          qZh: '喝起來太酸或太苦怎麼調整？',
          qEn: 'Too sour or too bitter?',
          aZh: '太酸偏水＝萃取不足，下次磨細一格或升溫 2°C；太苦澀＝過度萃取，磨粗一格、降溫 2°C 或提早移開濾杯。',
          aEn: 'Sour/thin = under-extracted: grind 1 notch finer or +2°C. Bitter/dry = over-extracted: grind coarser, −2°C, or pull cone earlier.'
        }
      ]
    },
    aeropress: {
      id: 'aeropress',
      titleZh: '愛樂壓入門（反壓法）',
      titleEn: 'AeroPress Basics (Inverted)',
      badgeZh: '16g 粉 · 200g 水 · 88°C · 約 1:45',
      badgeEn: '16g dose · 200g water · 88°C · ~1:45',
      recipePreset: {
        name: '新手愛樂壓入門｜16g 反壓法',
        method: '愛樂壓',
        dripper: 'AeroPress',
        shape: '其他／不適用',
        material: '樹脂／塑膠',
        filter: 'AeroPress 原廠圓濾紙',
        dose: 16,
        temp: 88,
        cold: 0,
        ice: 0,
        notes: '【新手愛樂壓反壓法】完全不漏水、浸泡甜感飽滿！活塞務必插過刻度 4 站穩，中細至中研磨（C5 Pro 11–14），88°C 浸泡後倒扣馬克杯 180° 翻正下壓，聽到嘶嘶聲立即停手。',
        steps: [
          { type: '注水', sec: 20, water: 200, note: '倒立組裝（活塞插過刻度 4），倒入 16g 粉並注入 200g 熱水' },
          { type: '攪拌', sec: 10, water: 0, note: '前後輕劃 5 下打散粉塊，讓咖啡粉均勻吃水' },
          { type: '等待／斷水', sec: 45, water: 0, note: '靜置浸泡 45 秒；同時將圓濾紙放入濾蓋淋水沾黏固定' },
          { type: '下壓', sec: 30, water: 0, note: '鎖緊濾蓋、壓出多餘空氣、倒扣馬克杯 180° 翻正，穩壓 30 秒至嘶嘶聲停手' }
        ]
      },
      steps: [
        {
          id: 'ap-1',
          num: '01',
          timeZh: '倒立組裝',
          timeEn: 'Invert',
          titleZh: '活塞朝下倒立站穩，膠圈務必插過刻度「4」',
          titleEn: 'Stand plunger upside-down & seat past mark 4',
          descZh: '將活塞底座穩穩立在桌面，再把外筒倒扣套上去，確認黑色橡膠圈至少插入超過刻度「4」（約 1.5–2 公分），開口朝上準備加粉。',
          descEn: 'Stand the plunger base firmly on the counter and slide the chamber upside-down over it—seat the rubber seal past mark 4 (~1.5–2 cm) so it stays rock-solid.',
          tipZh: '安全第一：插太淺很容易在注水或翻轉時滑開噴濺！一定要確實插超過刻度 4 才穩。',
          tipEn: 'Safety first: Seating too shallow risks slipping during pouring or flipping—always seat past mark 4.'
        },
        {
          id: 'ap-2',
          num: '02',
          timeZh: '0:00–0:30 · +200g',
          timeEn: '0:00–0:30 · +200g',
          titleZh: '倒粉注滿 200g 熱水（88°C）並輕柔攪拌 5 下',
          titleEn: 'Add 16g coffee, pour 200g (88°C) & stir 5 times',
          descZh: '倒入 16g 中細研磨咖啡粉，按下計時注入 200g、88°C 熱水（留約 1 公分頂部空間），拿攪拌棒前後輕劃 5 下把結塊打散。',
          descEn: 'Add 16g medium-fine grounds, start timer, pour 200g of 88°C water (leaving ~1 cm headroom), and gently stir back-and-forth 5 times.',
          tipZh: '反壓優點：底部完全由活塞密封、一滴都不會提早漏出，每顆粉都能完整浸泡！',
          tipEn: 'Why inverted: Zero premature dripping—the plunger seals the bottom so every grain steeps evenly.'
        },
        {
          id: 'ap-3',
          num: '03',
          timeZh: '0:30–1:15 · 浸泡',
          timeEn: '0:30–1:15 · Steep',
          titleZh: '靜置浸泡 45 秒，同時潤濕濾蓋裡的圓濾紙',
          titleEn: 'Steep 45s while wetting the filter in the cap',
          descZh: '讓咖啡在筒內安靜浸泡至 1:15；趁這段時間把一張圓濾紙放進黑色濾蓋，用少量熱水淋濕讓濾紙服貼黏住。',
          descEn: 'Let the coffee steep calmly until 1:15. Meanwhile, place a round paper filter in the cap and wet it so it clings tightly.',
          tipZh: '小技巧：先潤濕濾紙不但能去紙味，等一下反扣鎖蓋時濾紙才不會脫落滑開！',
          tipEn: 'Pro tip: Wetting the paper removes papery taste and keeps it stuck inside the cap when you invert it.'
        },
        {
          id: 'ap-4',
          num: '04',
          timeZh: '1:15 · 翻轉',
          timeEn: '1:15 · Flip',
          titleZh: '鎖緊濾蓋、微壓排氣，倒扣杯子一起 180° 翻正',
          titleEn: 'Lock cap, expel air & flip 180° onto your mug',
          descZh: '先將濕濾蓋旋緊卡死；可輕推筒身排掉頂部多餘空氣，接著把馬克杯倒扣在濾蓋上，雙手穩穩夾住杯與活塞一起 180° 翻正落地！',
          descEn: 'Twist the wet filter cap firmly until locked, gently press out excess air, place your mug upside-down on top, grip both tightly, and flip 180° onto the counter.',
          tipZh: '避雷：翻轉時「一手扶穩馬克杯＋外筒、一手托住活塞」，不要只抓外筒以免兩節分離！',
          tipEn: 'Avoid: Grip both mug+chamber and plunger together as one unit when flipping so the seal never pulls apart.'
        },
        {
          id: 'ap-5',
          num: '05',
          timeZh: '1:15–1:45 · 下壓',
          timeEn: '1:15–1:45 · Press',
          titleZh: '雙手穩定下壓 30 秒，聽到「嘶嘶聲」立刻停手！',
          titleEn: 'Press steadily for 30s — stop at the hiss!',
          descZh: '翻正後稍等 3 秒讓咖啡粉沉降，再將前臂靠上活塞花 25–30 秒勻速壓下；聽到空氣「嘶—」聲時立刻停手。',
          descEn: 'Pause 3s after flipping so grounds settle, then press smoothly over 25–30s. Stop the moment you hear air hissing through the puck.',
          tipZh: '避雷：別硬把最後一段泡沫壓乾，那段最容易擠出苦澀雜味；若覺得濃可補 20–30ml 熱水。',
          tipEn: 'Avoid: Stop right at the hiss to skip harsh bitterness. Add 20–30ml hot water if you prefer a lighter cup.'
        }
      ],
      faqs: [
        {
          qZh: '反壓翻轉怕打翻燙手怎麼辦？',
          qEn: 'Worried about spilling during the flip?',
          aZh: '記住兩個關鍵：① 活塞一定要插過刻度 4；② 鎖緊濾蓋後把馬克杯「直接倒扣在濾蓋上」，雙手上下合抱著一起翻正，超穩不會灑！',
          aEn: 'Two keys: (1) seat plunger past mark 4, and (2) put your mug upside-down right onto the locked cap and flip them together with both hands.'
        },
        {
          qZh: '沒電子秤怎麼抓反壓 16g 與 200g？',
          qEn: 'No scale for inverted 16g & 200g?',
          aZh: '原廠量匙 1 滿平匙約 15–16g 豆；倒立時熱水倒至離頂部開口約 1–1.5 公分處（滿而不溢）大約就是 200g。',
          aEn: 'One full level scoop is ~15–16g beans; fill water to ~1–1.5 cm below the top rim for ~200g.'
        },
        {
          qZh: '壓不動，或喝起來太酸／太苦怎麼辦？',
          qEn: 'Hard to press, or too sour / bitter?',
          aZh: '壓不動＝磨太細，下次調粗 1–2 格（勿硬壓）；太酸可延長浸泡至 60–75 秒，太苦則降溫至 85°C 並在嘶嘶聲時立即停手。',
          aEn: 'Hard to press = too fine (grind coarser next time). Sour = steep 60–75s; bitter = drop to 85°C & stop right at the hiss.'
        }
      ]
    }
  };

  function getStepSvg(stepId, en = false) {
    // Pure vector craft illustrations using theme CSS vars (--ink, --ink-2, --accent, --surface, --rule-strong)
    switch (stepId) {
      case 'po-1':
        return `
          <svg viewBox="0 0 360 220" class="bs-svg" role="img" aria-label="${en ? 'Pour-over prep animation' : '手沖準備動畫'}">
            <g fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <!-- Carafe -->
              <path d="M135 152 L145 198 L215 198 L225 152 Z" fill="var(--surface)" opacity="0.7"/>
              <path d="M222 162 C240 162 242 186 220 188"/>
              <!-- V60 Cone -->
              <path d="M122 86 L166 150 L194 150 L238 86 Z" fill="var(--surface-2)"/>
              <line x1="114" y1="150" x2="246" y2="150"/>
              <!-- Filter paper lowering in -->
              <g class="bs-anim bs-anim-drop-filter">
                <path d="M130 70 L170 144 L190 144 L230 70 Z" fill="var(--bg)" stroke="var(--accent)" stroke-dasharray="4 3"/>
                <line x1="180" y1="70" x2="180" y2="144" stroke="var(--accent)" stroke-width="1.2" opacity="0.6"/>
              </g>
              <!-- Coffee grounds falling into cone -->
              <g fill="var(--accent)" stroke="none">
                <circle cx="174" cy="54" r="2.6" class="bs-anim bs-anim-grain bs-d1"/>
                <circle cx="182" cy="48" r="2.8" class="bs-anim bs-anim-grain bs-d2"/>
                <circle cx="187" cy="56" r="2.4" class="bs-anim bs-anim-grain bs-d3"/>
                <circle cx="178" cy="62" r="2.5" class="bs-anim bs-anim-grain bs-d4"/>
              </g>
              <!-- Grounds bed -->
              <path d="M161 134 Q180 128 199 134 L192 146 L168 146 Z" fill="var(--accent)" opacity="0.82" stroke="none" class="bs-anim bs-anim-level-rise"/>
            </g>
            <!-- Grind scale badge -->
            <g transform="translate(20, 26)">
              <rect x="0" y="0" width="90" height="58" rx="8" fill="var(--surface)" stroke="var(--rule-strong)"/>
              <text x="10" y="20" fill="var(--accent)" font-size="11" font-weight="700" font-family="var(--font-mono)">1 : 15</text>
              <text x="10" y="38" fill="var(--ink)" font-size="10.5">15g / 225g</text>
              <text x="10" y="51" fill="var(--ink-2)" font-size="9.5">92°C · 2:30</text>
            </g>
            <g transform="translate(256, 26)">
              <rect x="0" y="0" width="84" height="58" rx="8" fill="var(--surface)" stroke="var(--rule-strong)"/>
              <text x="10" y="19" fill="var(--ink-2)" font-size="9.5">${en ? 'Fine sugar' : '細二砂粗細'}</text>
              <circle cx="20" cy="36" r="1.4" fill="var(--ink-2)"/><circle cx="28" cy="38" r="1.5" fill="var(--ink-2)"/>
              <circle cx="42" cy="36" r="2.4" fill="var(--accent)"/><circle cx="50" cy="39" r="2.2" fill="var(--accent)"/>
              <circle cx="64" cy="36" r="3.4" fill="var(--ink-2)" opacity="0.5"/>
              <text x="46" y="52" text-anchor="middle" fill="var(--accent)" font-size="9" font-weight="700">${en ? '▲ Ideal' : '▲ 推薦'}</text>
            </g>
          </svg>`;

      case 'po-2':
        return `
          <svg viewBox="0 0 360 220" class="bs-svg" role="img" aria-label="${en ? 'Filter rinse and preheat animation' : '潤濕濾紙與溫壺動畫'}">
            <g fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <!-- Kettle tilting -->
              <g class="bs-anim bs-anim-kettle-tilt" style="transform-origin:272px 58px;">
                <path d="M250 38 L296 38 L302 82 L244 82 Z" fill="var(--surface-2)"/>
                <path d="M244 74 C228 74 222 50 206 50"/>
                <path d="M298 46 C316 46 316 74 300 74"/>
              </g>
              <!-- Rinse water stream -->
              <path d="M204 54 C194 74 188 92 186 108" stroke="var(--accent)" stroke-width="2.8" stroke-dasharray="6 5" class="bs-anim bs-anim-flow"/>
              <!-- V60 + wet filter -->
              <path d="M122 92 L166 152 L194 152 L238 92 Z" fill="var(--surface-2)"/>
              <path d="M132 92 L169 148 L191 148 L228 92 Z" fill="var(--accent)" opacity="0.22" stroke="var(--accent)" class="bs-anim bs-anim-pulse"/>
              <line x1="114" y1="152" x2="246" y2="152"/>
              <!-- Carafe with warm rinse water -->
              <path d="M136 154 L146 198 L214 198 L224 154 Z" fill="var(--surface)"/>
              <path d="M143 176 L146 197 L214 197 L217 176 Z" fill="var(--accent)" opacity="0.42" stroke="none" class="bs-anim bs-anim-level-rise"/>
              <!-- Steam wisps -->
              <path d="M156 80 Q150 68 158 56" stroke="var(--ink-2)" stroke-width="1.6" class="bs-anim bs-anim-steam"/>
              <path d="M178 76 Q172 62 180 50" stroke="var(--ink-2)" stroke-width="1.6" class="bs-anim bs-anim-steam bs-d2"/>
              <!-- Discard arrow cue -->
              <g transform="translate(24, 154)" class="bs-anim bs-anim-pulse">
                <rect x="0" y="0" width="96" height="42" rx="8" fill="var(--danger-soft)" stroke="var(--danger-border)" stroke-width="1.4"/>
                <text x="48" y="18" text-anchor="middle" fill="var(--danger)" font-size="10.5" font-weight="700" stroke="none">${en ? 'Remember to' : '潤完記得'}</text>
                <text x="48" y="33" text-anchor="middle" fill="var(--danger)" font-size="10.5" font-weight="700" stroke="none">${en ? 'dump rinse!' : '倒掉廢水！'}</text>
              </g>
            </g>
          </svg>`;

      case 'po-3':
        return `
          <svg viewBox="0 0 360 220" class="bs-svg" role="img" aria-label="${en ? 'Bloom swelling animation' : '悶蒸膨脹動畫'}">
            <g fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <!-- Kettle -->
              <g class="bs-anim bs-anim-kettle-gentle" style="transform-origin:272px 52px;">
                <path d="M250 32 L296 32 L302 74 L244 74 Z" fill="var(--surface-2)"/>
                <path d="M244 66 C226 66 220 46 202 46"/>
                <path d="M298 40 C316 40 316 66 300 66"/>
              </g>
              <!-- Gentle center pour -->
              <path d="M200 50 C188 72 182 96 180 116" stroke="var(--accent)" stroke-width="2.6" stroke-dasharray="6 4" class="bs-anim bs-anim-flow"/>
              <!-- V60 Cone -->
              <path d="M120 92 L166 154 L194 154 L240 92 Z" fill="var(--surface-2)"/>
              <line x1="112" y1="154" x2="248" y2="154"/>
              <!-- Blooming coffee dome swelling upward -->
              <g class="bs-anim bs-anim-bloom-swell">
                <path d="M148 130 Q180 100 212 130 L194 152 L166 152 Z" fill="var(--accent)" opacity="0.86" stroke="var(--ink)" stroke-width="1.4"/>
              </g>
              <!-- CO2 bubbles rising -->
              <circle cx="168" cy="116" r="3.2" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" class="bs-anim bs-anim-bubble bs-d1"/>
              <circle cx="182" cy="110" r="4" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" class="bs-anim bs-anim-bubble bs-d2"/>
              <circle cx="195" cy="118" r="2.8" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" class="bs-anim bs-anim-bubble bs-d3"/>
              <!-- Carafe with first few drops -->
              <path d="M136 156 L146 200 L214 200 L224 156 Z" fill="var(--surface)"/>
              <circle cx="180" cy="166" r="2.8" fill="var(--accent)" stroke="none" class="bs-anim bs-anim-drip"/>
              <path d="M145 190 L146 199 L214 199 L215 190 Z" fill="var(--accent)" opacity="0.55" stroke="none"/>
            </g>
            <!-- Timer pill -->
            <g transform="translate(22, 34)">
              <rect x="0" y="0" width="90" height="52" rx="8" fill="var(--accent-soft)" stroke="var(--accent-border)"/>
              <text x="45" y="21" text-anchor="middle" fill="var(--accent)" font-size="13" font-weight="700" font-family="var(--font-mono)">+40 g</text>
              <text x="45" y="40" text-anchor="middle" fill="var(--ink)" font-size="10.5">${en ? 'Bloom 30–40s' : '悶蒸 30–40 秒'}</text>
            </g>
          </svg>`;

      case 'po-4':
        return `
          <svg viewBox="0 0 360 220" class="bs-svg" role="img" aria-label="${en ? 'Concentric spiral pour animation' : '中心畫圓注水動畫'}">
            <!-- Left: Top-down spiral guide -->
            <g transform="translate(88, 110)">
              <circle cx="0" cy="0" r="64" fill="var(--surface)" stroke="var(--ink)" stroke-width="2"/>
              <circle cx="0" cy="0" r="54" fill="none" stroke="var(--danger)" stroke-width="1.5" stroke-dasharray="4 4" opacity="0.7"/>
              <text x="0" y="-71" text-anchor="middle" fill="var(--danger)" font-size="9" font-weight="700">${en ? 'Avoid wall' : '勿沖邊緣'}</text>
              <!-- Spiral pour path -->
              <path d="M 0 0 C 8 -8, 18 0, 12 12 C 4 24, -18 20, -22 4 C -26 -14, -4 -30, 16 -24 C 36 -18, 38 14, 22 30 C 4 44, -28 38, -36 16"
                    fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"
                    stroke-dasharray="260" class="bs-anim bs-anim-spiral"/>
              <!-- Moving pour dot -->
              <circle cx="0" cy="0" r="5.5" fill="var(--accent)" stroke="var(--bg)" stroke-width="1.5" class="bs-anim bs-anim-orbit"/>
              <text x="0" y="82" text-anchor="middle" fill="var(--ink-2)" font-size="10">${en ? 'Top: center spiral' : '俯視：中心畫「の」字'}</text>
            </g>
            <!-- Right: Side view water level + steady drip -->
            <g transform="translate(178, 0)" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M98 30 L138 30 L142 66 L94 66 Z" fill="var(--surface-2)"/>
              <path d="M94 58 C78 58 76 42 64 42"/>
              <line x1="62" y1="45" x2="62" y2="108" stroke="var(--accent)" stroke-width="2.8" stroke-dasharray="6 4" class="bs-anim bs-anim-flow"/>
              <!-- V60 -->
              <path d="M16 84 L52 146 L72 146 L108 84 Z" fill="var(--surface-2)"/>
              <!-- Rising slurry -->
              <path d="M30 104 L53 145 L71 145 L94 104 Z" fill="var(--accent)" opacity="0.62" stroke="none" class="bs-anim bs-anim-level-rise"/>
              <line x1="8" y1="146" x2="116" y2="146"/>
              <!-- Carafe filling -->
              <path d="M24 148 L32 196 L92 196 L100 148 Z" fill="var(--surface)"/>
              <line x1="62" y1="148" x2="62" y2="178" stroke="var(--accent)" stroke-width="2.6" stroke-dasharray="5 4" class="bs-anim bs-anim-flow"/>
              <path d="M29 166 L32 195 L92 195 L95 166 Z" fill="var(--accent)" opacity="0.78" stroke="none" class="bs-anim bs-anim-level-rise"/>
              <text x="62" y="212" text-anchor="middle" fill="var(--accent)" font-size="10.5" font-weight="700" stroke="none" font-family="var(--font-mono)">135g → 225g</text>
            </g>
          </svg>`;

      case 'po-5':
        return `
          <svg viewBox="0 0 360 220" class="bs-svg" role="img" aria-label="${en ? 'Flat coffee bed and carafe swirl animation' : '粉床平整與搖勻下壺動畫'}">
            <!-- Left: Flat bed check -->
            <g transform="translate(26, 20)" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round">
              <path d="M16 42 L54 108 L78 108 L116 42 Z" fill="var(--surface-2)"/>
              <path d="M44 90 L88 90 L78 107 L54 107 Z" fill="var(--accent)" opacity="0.88" stroke="none"/>
              <circle cx="66" cy="112" r="2.6" fill="var(--accent)" stroke="none" class="bs-anim bs-anim-drip"/>
              <line x1="36" y1="90" x2="96" y2="90" stroke="var(--success,#67A87D)" stroke-width="2" stroke-dasharray="3 3" class="bs-anim bs-anim-pulse"/>
              <text x="66" y="142" text-anchor="middle" fill="var(--ink)" font-size="11" font-weight="600" stroke="none">${en ? '✓ Flat bed' : '✓ 粉床平整'}</text>
              <text x="66" y="158" text-anchor="middle" fill="var(--ink-2)" font-size="9.5" stroke="none">${en ? 'Even extraction' : '萃取均勻不偏酸澀'}</text>
            </g>
            <!-- Right: Swirling carafe -->
            <g transform="translate(185, 22)" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <g class="bs-anim bs-anim-swirl" style="transform-origin:75px 128px;">
                <path d="M36 92 L24 158 L126 158 L114 92 Z" fill="var(--surface)"/>
                <path d="M29 124 Q75 112 121 124 L125 157 L25 157 Z" fill="var(--accent)" opacity="0.8" stroke="none"/>
                <path d="M116 104 C138 104 140 138 122 142"/>
              </g>
              <!-- Rising aroma -->
              <path d="M56 76 Q48 60 58 44" stroke="var(--accent)" stroke-width="1.9" class="bs-anim bs-anim-steam"/>
              <path d="M76 72 Q68 54 78 38" stroke="var(--accent)" stroke-width="1.9" class="bs-anim bs-anim-steam bs-d2"/>
              <path d="M96 76 Q88 60 98 44" stroke="var(--accent)" stroke-width="1.9" class="bs-anim bs-anim-steam bs-d3"/>
              <text x="75" y="182" text-anchor="middle" fill="var(--ink)" font-size="11" font-weight="600" stroke="none">${en ? 'Swirl & serve' : '輕輕搖勻即可享用'}</text>
            </g>
          </svg>`;

      case 'ap-1':
        return `
          <svg viewBox="0 0 360 220" class="bs-svg" role="img" aria-label="${en ? 'Inverted AeroPress setup animation' : '愛樂壓反壓倒立組裝動畫'}">
            <g fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <!-- Counter line -->
              <line x1="90" y1="196" x2="270" y2="196" stroke="var(--rule-strong)" stroke-width="2"/>
              <!-- Inverted plunger standing on counter -->
              <line x1="142" y1="194" x2="218" y2="194" stroke-width="4"/>
              <rect x="154" y="128" width="52" height="66" rx="2" fill="var(--surface)"/>
              <rect x="150" y="118" width="60" height="12" rx="2" fill="var(--ink)"/>
              <!-- Inverted chamber sliding down past mark 4 -->
              <g class="bs-anim bs-anim-invert-seat">
                <rect x="148" y="42" width="64" height="92" rx="4" fill="var(--surface-2)" opacity="0.92"/>
                <line x1="138" y1="42" x2="222" y2="42" stroke-width="3"/>
                <!-- Inverted numbers (1 at top, 4 at bottom) -->
                <text x="155" y="60" fill="var(--ink-2)" font-size="9" stroke="none" font-family="var(--font-mono)">1</text>
                <text x="155" y="80" fill="var(--ink-2)" font-size="9" stroke="none" font-family="var(--font-mono)">2</text>
                <text x="155" y="100" fill="var(--ink-2)" font-size="9" stroke="none" font-family="var(--font-mono)">3</text>
                <text x="155" y="120" fill="var(--accent)" font-size="9.5" font-weight="700" stroke="none" font-family="var(--font-mono)">4</text>
              </g>
              <!-- Safety depth marker -->
              <line x1="138" y1="122" x2="224" y2="122" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3" class="bs-anim bs-anim-pulse"/>
            </g>
            <g transform="translate(230, 88)">
              <rect x="0" y="0" width="114" height="58" rx="8" fill="var(--accent-soft)" stroke="var(--accent-border)"/>
              <text x="57" y="21" text-anchor="middle" fill="var(--accent)" font-size="11" font-weight="700">${en ? 'Inverted Setup' : '反壓倒立站穩'}</text>
              <text x="57" y="38" text-anchor="middle" fill="var(--ink)" font-size="10">${en ? 'Seat past mark 4' : '膠圈插過刻度 4'}</text>
              <text x="57" y="51" text-anchor="middle" fill="var(--ink-2)" font-size="9.5">${en ? '1.5–2 cm deep' : '深約 1.5–2 公分'}</text>
            </g>
          </svg>`;

      case 'ap-2':
        return `
          <svg viewBox="0 0 360 220" class="bs-svg" role="img" aria-label="${en ? 'Inverted AeroPress pour and stir animation' : '愛樂壓反壓注水與攪拌動畫'}">
            <g fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="90" y1="198" x2="270" y2="198" stroke="var(--rule-strong)"/>
              <!-- Kettle tilting -->
              <g class="bs-anim bs-anim-kettle-tilt" style="transform-origin:274px 44px;">
                <path d="M252 22 L298 22 L304 66 L246 66 Z" fill="var(--surface-2)"/>
                <path d="M246 58 C228 58 220 38 204 38"/>
                <path d="M300 30 C318 30 318 58 302 58"/>
              </g>
              <!-- Water stream into open top -->
              <line x1="194" y1="42" x2="180" y2="96" stroke="var(--accent)" stroke-width="3" stroke-dasharray="6 4" class="bs-anim bs-anim-flow"/>
              <!-- Inverted plunger base -->
              <line x1="142" y1="196" x2="218" y2="196" stroke-width="4"/>
              <rect x="154" y="138" width="52" height="58" rx="2" fill="var(--surface)"/>
              <!-- Inverted chamber filling cleanly (zero drips!) -->
              <rect x="148" y="52" width="64" height="90" rx="4" fill="var(--surface-2)"/>
              <rect x="150" y="64" width="60" height="64" fill="var(--accent)" opacity="0.68" stroke="none" class="bs-anim bs-anim-level-rise"/>
              <rect x="150" y="116" width="60" height="12" fill="var(--ink)" opacity="0.35" stroke="none"/>
              <rect x="150" y="128" width="60" height="11" rx="2" fill="var(--ink)"/>
              <!-- Gentle stir bar -->
              <g class="bs-anim bs-anim-stir" opacity="0.92">
                <line x1="180" y1="22" x2="180" y2="104" stroke="var(--ink)" stroke-width="2.8"/>
                <rect x="171" y="92" width="18" height="14" rx="3" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.6"/>
              </g>
            </g>
            <g transform="translate(18, 48)">
              <rect x="0" y="0" width="106" height="58" rx="8" fill="var(--accent-soft)" stroke="var(--accent-border)"/>
              <text x="53" y="21" text-anchor="middle" fill="var(--accent)" font-size="12" font-weight="700" font-family="var(--font-mono)">200g · 88°C</text>
              <text x="53" y="38" text-anchor="middle" fill="var(--ink)" font-size="10">${en ? 'Zero dripping' : '底部密封不漏水'}</text>
              <text x="53" y="51" text-anchor="middle" fill="var(--ink-2)" font-size="9.5">${en ? 'Stir 5× gently' : '輕劃 5 下攪拌'}</text>
            </g>
          </svg>`;

      case 'ap-3':
        return `
          <svg viewBox="0 0 360 220" class="bs-svg" role="img" aria-label="${en ? 'Inverted steep and wet filter cap animation' : '愛樂壓反壓浸泡與潤濕濾蓋動畫'}">
            <g fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="36" y1="196" x2="324" y2="196" stroke="var(--rule-strong)"/>
              <!-- Left: Inverted chamber steeping calmly -->
              <g transform="translate(-44, 0)">
                <line x1="142" y1="194" x2="218" y2="194" stroke-width="4"/>
                <rect x="154" y="136" width="52" height="58" rx="2" fill="var(--surface)"/>
                <rect x="148" y="56" width="64" height="84" rx="4" fill="var(--surface-2)"/>
                <rect x="150" y="70" width="60" height="58" fill="var(--accent)" opacity="0.68" stroke="none"/>
                <rect x="150" y="128" width="60" height="11" rx="2" fill="var(--ink)"/>
                <!-- Rising steam -->
                <path d="M166 48 Q160 36 168 24" stroke="var(--accent)" stroke-width="1.8" class="bs-anim bs-anim-steam"/>
                <path d="M190 46 Q184 32 192 20" stroke="var(--accent)" stroke-width="1.8" class="bs-anim bs-anim-steam bs-d2"/>
                <text x="180" y="212" text-anchor="middle" fill="var(--ink)" font-size="10.5" font-weight="600" stroke="none">${en ? 'Steep 45s' : '靜置浸泡 45 秒'}</text>
              </g>
              <!-- Center 45s animated timer ring -->
              <g transform="translate(194, 48)">
                <circle cx="0" cy="0" r="22" fill="var(--surface)" stroke="var(--rule-strong)" stroke-width="2"/>
                <circle cx="0" cy="0" r="18" fill="none" stroke="var(--accent)" stroke-width="2.8" stroke-dasharray="114" stroke-linecap="round" transform="rotate(-90)" class="bs-anim bs-anim-ring"/>
                <text x="0" y="4" text-anchor="middle" fill="var(--accent)" font-size="11" font-weight="700" stroke="none" font-family="var(--font-mono)">45s</text>
              </g>
              <!-- Right: Wetting round paper filter inside cap -->
              <g transform="translate(216, 74)">
                <ellipse cx="44" cy="64" rx="34" ry="12" fill="var(--ink)"/>
                <ellipse cx="44" cy="58" rx="28" ry="8" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.8" class="bs-anim bs-anim-pulse"/>
                <!-- Water drops wetting paper -->
                <circle cx="38" cy="24" r="3" fill="var(--accent)" stroke="none" class="bs-anim bs-anim-drip"/>
                <circle cx="50" cy="18" r="2.6" fill="var(--accent)" stroke="none" class="bs-anim bs-anim-drip bs-d2"/>
                <text x="44" y="96" text-anchor="middle" fill="var(--accent)" font-size="10.5" font-weight="700" stroke="none">${en ? 'Wet filter in cap' : '濾蓋淋濕黏牢濾紙'}</text>
                <text x="44" y="112" text-anchor="middle" fill="var(--ink-2)" font-size="9.5" stroke="none">${en ? 'Stays put when flipping' : '倒扣鎖蓋才不掉紙'}</text>
              </g>
            </g>
          </svg>`;

      case 'ap-4':
        return `
          <svg viewBox="0 0 360 220" class="bs-svg" role="img" aria-label="${en ? 'Lock cap, invert mug and flip 180 degrees animation' : '鎖緊濾蓋倒扣杯子 180 度翻正動畫'}">
            <g fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <!-- Flipping assembly (inverted chamber + locked cap + upside-down mug rotating 180 deg) -->
              <g class="bs-anim bs-anim-flip180" style="transform-origin:165px 110px;">
                <!-- Mug placed upside-down on top of cap -->
                <path d="M132 18 L136 64 L194 64 L198 18 Z" fill="var(--surface)"/>
                <path d="M196 26 C212 26 212 52 195 52"/>
                <!-- Locked cap -->
                <rect x="133" y="64" width="64" height="10" rx="2" fill="var(--ink)"/>
                <!-- Chamber with brewed coffee -->
                <rect x="137" y="74" width="56" height="68" rx="4" fill="var(--surface-2)"/>
                <rect x="139" y="82" width="52" height="48" fill="var(--accent)" opacity="0.72" stroke="none"/>
                <!-- Plunger seated firmly -->
                <rect x="139" y="130" width="52" height="10" rx="2" fill="var(--ink)"/>
                <rect x="143" y="140" width="44" height="46" rx="2" fill="var(--surface)"/>
                <line x1="132" y1="186" x2="198" y2="186" stroke-width="3.5"/>
              </g>
              <!-- Curved 180-degree flip arrow -->
              <path d="M74 74 A 62 62 0 0 0 74 148" stroke="var(--accent)" stroke-width="2.6" stroke-dasharray="6 4" class="bs-anim bs-anim-flow"/>
              <path d="M68 142 L74 150 L82 144" stroke="var(--accent)" stroke-width="2.2"/>
              <text x="58" y="114" text-anchor="middle" fill="var(--accent)" font-size="11.5" font-weight="700" stroke="none" font-family="var(--font-mono)">180°</text>
            </g>
            <g transform="translate(230, 56)">
              <rect x="0" y="0" width="116" height="72" rx="8" fill="var(--accent-soft)" stroke="var(--accent-border)"/>
              <text x="58" y="21" text-anchor="middle" fill="var(--accent)" font-size="11" font-weight="700">${en ? 'Lock & Flip' : '鎖蓋倒扣翻正'}</text>
              <text x="58" y="39" text-anchor="middle" fill="var(--ink)" font-size="9.8">${en ? '1. Expel excess air' : '1. 微推排掉空氣'}</text>
              <text x="58" y="54" text-anchor="middle" fill="var(--ink)" font-size="9.8">${en ? '2. Grip mug + base' : '2. 雙手夾穩上下'}</text>
              <text x="58" y="66" text-anchor="middle" fill="var(--ink-2)" font-size="9">${en ? 'Flip in one motion' : '一口氣 180° 翻正'}</text>
            </g>
          </svg>`;

      case 'ap-5':
      default:
        return `
          <svg viewBox="0 0 360 220" class="bs-svg" role="img" aria-label="${en ? 'AeroPress steady press animation' : '愛樂壓穩定下壓動畫'}">
            <g fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <!-- Mug filling -->
              <path d="M138 148 L142 200 L218 200 L222 148 Z" fill="var(--surface)"/>
              <path d="M141 164 L142 199 L218 199 L219 164 Z" fill="var(--accent)" opacity="0.84" stroke="none" class="bs-anim bs-anim-level-rise"/>
              <path d="M221 158 C242 158 242 186 219 186"/>
              <!-- Coffee stream into mug -->
              <line x1="180" y1="148" x2="180" y2="176" stroke="var(--accent)" stroke-width="3.2" stroke-dasharray="6 4" class="bs-anim bs-anim-flow"/>
              <!-- Chamber -->
              <rect x="148" y="64" width="64" height="76" rx="4" fill="var(--surface-2)"/>
              <rect x="144" y="138" width="72" height="10" rx="2" fill="var(--ink)"/>
              <!-- Plunger pressing smoothly down -->
              <g class="bs-anim bs-anim-press-down">
                <rect x="154" y="18" width="52" height="58" rx="2" fill="var(--surface)"/>
                <line x1="140" y1="18" x2="220" y2="18" stroke-width="4"/>
                <rect x="150" y="72" width="60" height="11" rx="2" fill="var(--ink)"/>
                <!-- Downward press arrows -->
                <path d="M124 24 L124 44 M118 38 L124 44 L130 38" stroke="var(--accent)" stroke-width="2.2"/>
                <path d="M236 24 L236 44 M230 38 L236 44 L242 38" stroke="var(--accent)" stroke-width="2.2"/>
              </g>
            </g>
            <!-- Hiss stop cue -->
            <g transform="translate(232, 114)" class="bs-anim bs-anim-pulse">
              <rect x="0" y="0" width="108" height="48" rx="8" fill="var(--danger-soft)" stroke="var(--danger-border)" stroke-width="1.4"/>
              <text x="54" y="20" text-anchor="middle" fill="var(--danger)" font-size="11" font-weight="700">${en ? 'Hear the hiss?' : '聽到「嘶嘶聲」'}</text>
              <text x="54" y="37" text-anchor="middle" fill="var(--danger)" font-size="10.5" font-weight="700">${en ? 'Stop pressing!' : '立刻停手！'}</text>
            </g>
          </svg>`;
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { COURSES, getStepSvg };
  }

  if (typeof document === 'undefined' || window.CoffeeBrewSchool) return;

  const isEn = () => document.documentElement.lang === 'en';
  const L = (zh, en) => (isEn() ? en : zh);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  if (!document.getElementById('coffeeBrewSchoolStyle')) {
    const st = document.createElement('style');
    st.id = 'coffeeBrewSchoolStyle';
    st.textContent = `
      dialog#coffeeBrewSchoolDialog {
        width: min(720px, calc(100vw - 20px)) !important;
        max-width: calc(100vw - 20px) !important;
        max-height: min(90vh, 820px);
        overflow: auto;
        padding: 0 20px 20px !important;
        border-radius: 10px !important;
        background: var(--bg, #141210) !important;
        color: var(--ink, #f4f1ea) !important;
        border: 1px solid var(--rule-strong, #444) !important;
      }
      dialog#coffeeBrewSchoolDialog::backdrop {
        background: var(--backdrop, rgba(0, 0, 0, 0.72));
      }
      .bs-head {
        position: sticky;
        top: 0;
        z-index: 3;
        background: var(--bg, #141210);
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        padding: 16px 0 12px;
        border-bottom: 1px solid var(--rule, rgba(255,255,255,.12));
      }
      .bs-head h2 { margin: 0; font-size: 1.18rem; font-weight: 600; color: var(--ink); }
      .bs-course-tabs {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        margin: 12px 0 8px;
      }
      .bs-course-tab {
        margin: 0 !important;
        min-height: 44px !important;
        padding: 8px 12px !important;
        border-radius: 8px !important;
        border: 1px solid var(--rule-strong) !important;
        background: var(--surface) !important;
        color: var(--ink-2) !important;
        font-size: 13.5px !important;
        font-weight: 600 !important;
        text-align: left;
      }
      .bs-course-tab[aria-pressed="true"] {
        border-color: var(--accent-border) !important;
        background: var(--accent-soft) !important;
        color: var(--accent) !important;
      }
      .bs-course-tab small {
        display: block;
        font-weight: 400;
        font-size: 11px;
        color: var(--ink-2);
        font-family: var(--font-mono);
        margin-top: 2px;
      }
      .bs-stage-wrap {
        position: relative;
        margin: 10px 0;
        padding: 12px;
        border-radius: 10px;
        border: 1px solid var(--rule-strong);
        background: var(--surface);
      }
      .bs-stage-status {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 2px 8px;
        border-radius: 999px;
        border: 1px solid var(--rule);
        background: var(--bg);
        font-size: 11px;
        font-family: var(--font-mono);
        color: var(--ink-2);
        margin-bottom: 4px;
      }
      .bs-live-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--accent);
        display: inline-block;
      }
      .bs-stage-wrap.is-paused .bs-live-dot {
        background: var(--ink-2);
        opacity: 0.45;
      }
      .bs-cycle-track {
        height: 3px;
        border-radius: 999px;
        background: var(--rule);
        overflow: hidden;
        margin-top: 6px;
      }
      .bs-cycle-bar {
        height: 100%;
        width: 100%;
        background: var(--accent);
        transform-origin: left center;
      }
      .bs-svg {
        width: 100%;
        max-height: 240px;
        display: block;
      }
      .bs-stage-wrap.is-paused .bs-anim { animation-play-state: paused !important; }
      .bs-stage-controls {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        margin-top: 8px;
        padding-top: 8px;
        border-top: 1px solid var(--rule);
      }
      .bs-step-dots {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
      }
      .bs-dot {
        margin: 0 !important;
        min-height: 30px !important;
        min-width: 34px !important;
        padding: 2px 8px !important;
        font-size: 12px !important;
        font-family: var(--font-mono);
        border-radius: 6px !important;
      }
      .bs-dot[aria-current="step"],
      .bs-dot[aria-current="step"]:hover,
      .bs-dot[aria-current="step"]:focus,
      .bs-dot[aria-current="step"]:focus-visible {
        background: var(--accent) !important;
        color: var(--accent-ink) !important;
        border-color: var(--accent) !important;
        font-weight: 700 !important;
      }
      .bs-copy-card {
        display: grid;
        gap: 8px;
        padding: 12px 14px;
        border-radius: 8px;
        border: 1px solid var(--rule);
        background: var(--surface);
      }
      .bs-kicker {
        font-family: var(--font-mono);
        font-size: 11.5px;
        color: var(--accent);
        letter-spacing: .06em;
      }
      .bs-step-title { margin: 0; font-size: 1.05rem; font-weight: 700; color: var(--ink); line-height: 1.4; }
      .bs-step-desc { margin: 0; font-size: 13.5px; color: var(--ink); line-height: 1.65; }
      .bs-tip-box {
        padding: 8px 10px;
        border-radius: 6px;
        border-left: 3px solid var(--accent);
        background: var(--accent-soft);
        font-size: 12.5px;
        color: var(--ink);
        line-height: 1.55;
      }
      .bs-faq {
        margin-top: 10px;
        border-radius: 8px;
        border: 1px solid var(--rule);
        background: var(--surface);
      }
      .bs-faq summary {
        margin: 0 !important;
        padding: 9px 12px !important;
        font-size: 13px !important;
        font-weight: 600;
        color: var(--ink);
        line-height: 1.4;
        cursor: pointer;
      }
      .bs-faq-list {
        display: grid;
        gap: 8px;
        padding: 0 12px 12px;
        border-top: 1px solid var(--rule);
      }
      .bs-faq-item {
        padding-top: 8px;
      }
      .bs-faq-q {
        font-size: 12.5px;
        font-weight: 700;
        color: var(--accent);
        line-height: 1.45;
      }
      .bs-faq-a {
        margin-top: 2px;
        font-size: 12.5px;
        color: var(--ink-2);
        line-height: 1.55;
      }
      .bs-foot {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        margin-top: 12px;
      }
      .bs-foot-nav { display: flex; gap: 6px; }
      .bs-try-btn {
        background: var(--accent) !important;
        color: var(--accent-ink) !important;
        border-color: var(--accent) !important;
        font-weight: 700 !important;
        min-height: 42px !important;
        padding: 6px 14px !important;
        margin: 0 !important;
      }

      /* Keyframe craft animations (explicit durations + transform-box for universal browser support) */
      @keyframes bsDropFilter { 0%,100% { transform: translateY(-20px); opacity: .7; } 45%,85% { transform: translateY(0); opacity: 1; } }
      @keyframes bsGrainFall { 0% { transform: translateY(-10px); opacity: 0; } 25% { opacity: 1; } 100% { transform: translateY(76px); opacity: 0; } }
      @keyframes bsKettleTilt { 0%,100% { transform: rotate(0deg); } 22%,78% { transform: rotate(-19deg); } }
      @keyframes bsKettleGentle { 0%,100% { transform: rotate(-5deg); } 50% { transform: rotate(-16deg); } }
      @keyframes bsFlow { from { stroke-dashoffset: 44; } to { stroke-dashoffset: 0; } }
      @keyframes bsPulse { 0%,100% { opacity: .42; } 50% { opacity: 1; } }
      @keyframes bsLevelRise { 0% { transform: scaleY(0.28); } 72%,100% { transform: scaleY(1); } }
      @keyframes bsSteam { 0% { transform: translateY(8px); opacity: 0; } 40% { opacity: .9; } 100% { transform: translateY(-18px); opacity: 0; } }
      @keyframes bsBloomSwell { 0%,100% { transform: scaleY(0.76); } 55% { transform: scaleY(1.22); } }
      @keyframes bsBubble { 0% { transform: translateY(8px) scale(.55); opacity: 0; } 45% { opacity: 1; } 100% { transform: translateY(-22px) scale(1.2); opacity: 0; } }
      @keyframes bsDrip { 0% { transform: translateY(0); opacity: 0; } 22% { opacity: 1; } 100% { transform: translateY(32px); opacity: 0; } }
      @keyframes bsSpiral { 0% { stroke-dashoffset: 260; } 82%,100% { stroke-dashoffset: 0; } }
      @keyframes bsOrbit {
        0% { transform: translate(0, 0); }
        16% { transform: translate(13px, -6px); }
        32% { transform: translate(12px, 14px); }
        48% { transform: translate(-18px, 12px); }
        64% { transform: translate(-18px, -18px); }
        80% { transform: translate(24px, -12px); }
        92% { transform: translate(18px, 26px); }
        100% { transform: translate(0, 0); }
      }
      @keyframes bsSwirl { 0%,100% { transform: rotate(-5deg); } 50% { transform: rotate(5deg); } }
      @keyframes bsInvertSeat { 0%,14% { transform: translateY(-24px); } 52%,100% { transform: translateY(0); } }
      @keyframes bsFlip180 { 0%,16% { transform: rotate(0deg); } 52%,86% { transform: rotate(180deg); } 100% { transform: rotate(180deg); } }
      @keyframes bsStir { 0%,100% { transform: translateX(-16px); } 50% { transform: translateX(16px); } }
      @keyframes bsPressDown { 0%,10% { transform: translateY(0); } 82%,100% { transform: translateY(46px); } }
      @keyframes bsRing { 0% { stroke-dashoffset: 114; } 90%,100% { stroke-dashoffset: 0; } }
      @keyframes bsLiveDot { 0%,100% { opacity: .35; transform: scale(.85); } 50% { opacity: 1; transform: scale(1.15); } }
      @keyframes bsCycleBar { 0% { transform: scaleX(0); } 100% { transform: scaleX(1); } }

      .bs-anim-drop-filter { transform-box: fill-box; transform-origin: center; animation: bsDropFilter 2.6s ease-in-out infinite; }
      .bs-anim-grain { transform-box: fill-box; transform-origin: center; animation: bsGrainFall 1.5s linear infinite; }
      .bs-anim-kettle-tilt { transform-box: view-box; animation: bsKettleTilt 3.0s ease-in-out infinite; }
      .bs-anim-kettle-gentle { transform-box: view-box; animation: bsKettleGentle 2.4s ease-in-out infinite; }
      .bs-anim-flow { animation: bsFlow 0.85s linear infinite; }
      .bs-anim-pulse { animation: bsPulse 1.6s ease-in-out infinite; }
      .bs-anim-level-rise { transform-box: fill-box; transform-origin: bottom center; animation: bsLevelRise 3.2s ease-out infinite; }
      .bs-anim-steam { transform-box: fill-box; transform-origin: center; animation: bsSteam 2.2s ease-out infinite; }
      .bs-anim-bloom-swell { transform-box: fill-box; transform-origin: bottom center; animation: bsBloomSwell 2.6s ease-in-out infinite; }
      .bs-anim-bubble { transform-box: fill-box; transform-origin: center; animation: bsBubble 1.8s ease-out infinite; }
      .bs-anim-drip { transform-box: fill-box; transform-origin: center; animation: bsDrip 1.25s ease-in infinite; }
      .bs-anim-spiral { animation: bsSpiral 3.0s ease-in-out infinite; }
      .bs-anim-orbit { transform-box: fill-box; transform-origin: center; animation: bsOrbit 3.0s linear infinite; }
      .bs-anim-swirl { transform-box: view-box; animation: bsSwirl 2.0s ease-in-out infinite; }
      .bs-anim-invert-seat { transform-box: fill-box; transform-origin: center; animation: bsInvertSeat 2.6s ease-in-out infinite; }
      .bs-anim-flip180 { transform-box: view-box; animation: bsFlip180 3.6s cubic-bezier(0.45, 0, 0.25, 1) infinite; }
      .bs-anim-stir { transform-box: fill-box; transform-origin: center; animation: bsStir 1.4s ease-in-out infinite; }
      .bs-anim-press-down { transform-box: fill-box; transform-origin: center; animation: bsPressDown 3.4s ease-in-out infinite; }
      .bs-anim-ring { animation: bsRing 3.6s linear infinite; }
      .bs-anim-live-dot { animation: bsLiveDot 1.4s ease-in-out infinite; }
      .bs-anim-cycle-bar { animation: bsCycleBar 3.2s linear infinite; }
      .bs-d1 { animation-delay: 0.1s; }
      .bs-d2 { animation-delay: 0.45s; }
      .bs-d3 { animation-delay: 0.8s; }
      .bs-d4 { animation-delay: 1.15s; }

      .bs-stage-wrap.is-slow .bs-anim-drop-filter { animation-duration: 5.2s; }
      .bs-stage-wrap.is-slow .bs-anim-grain { animation-duration: 3.0s; }
      .bs-stage-wrap.is-slow .bs-anim-kettle-tilt { animation-duration: 6.0s; }
      .bs-stage-wrap.is-slow .bs-anim-kettle-gentle { animation-duration: 4.8s; }
      .bs-stage-wrap.is-slow .bs-anim-flow { animation-duration: 1.7s; }
      .bs-stage-wrap.is-slow .bs-anim-pulse { animation-duration: 3.2s; }
      .bs-stage-wrap.is-slow .bs-anim-level-rise { animation-duration: 6.4s; }
      .bs-stage-wrap.is-slow .bs-anim-steam { animation-duration: 4.4s; }
      .bs-stage-wrap.is-slow .bs-anim-bloom-swell { animation-duration: 5.2s; }
      .bs-stage-wrap.is-slow .bs-anim-bubble { animation-duration: 3.6s; }
      .bs-stage-wrap.is-slow .bs-anim-drip { animation-duration: 2.5s; }
      .bs-stage-wrap.is-slow .bs-anim-spiral { animation-duration: 6.0s; }
      .bs-stage-wrap.is-slow .bs-anim-orbit { animation-duration: 6.0s; }
      .bs-stage-wrap.is-slow .bs-anim-swirl { animation-duration: 4.0s; }
      .bs-stage-wrap.is-slow .bs-anim-invert-seat { animation-duration: 5.2s; }
      .bs-stage-wrap.is-slow .bs-anim-flip180 { animation-duration: 7.2s; }
      .bs-stage-wrap.is-slow .bs-anim-stir { animation-duration: 2.8s; }
      .bs-stage-wrap.is-slow .bs-anim-press-down { animation-duration: 6.8s; }
      .bs-stage-wrap.is-slow .bs-anim-ring { animation-duration: 7.2s; }
      .bs-stage-wrap.is-slow .bs-anim-cycle-bar { animation-duration: 6.4s; }

      @media (max-width: 560px) {
        .bs-course-tabs { grid-template-columns: 1fr; }
      }
    `;
    document.head.append(st);
  }

  let dlg = null;
  let courseId = 'pourover';
  let stepIdx = 0;
  let paused = false;
  let slowMode = false;
  let faqOpen = false;

  function loadCourseRecipeIntoStudio(course) {
    if (!course || !course.recipePreset || typeof db === 'undefined' || !Array.isArray(db.recipes)) return;
    if (typeof run !== 'undefined' && run) {
      if (typeof msg === 'function') msg(L('沖煮計時進行中，請先結束或重設計時再載入新配方', 'Finish or reset active timer before loading a recipe'));
      return;
    }
    const existing = db.recipes.find(r => r && r.name === course.recipePreset.name);
    if (existing) {
      // eslint-disable-next-line no-global-assign
      selected = existing.id;
      if (typeof load === 'function') load();
    } else if (typeof sample === 'function' && typeof uid === 'function') {
      const base = sample(course.id === 'aeropress');
      const next = Object.assign(base, JSON.parse(JSON.stringify(course.recipePreset)), { id: uid(), favorite: false });
      if (typeof vr !== 'function' || vr(next)) {
        db.recipes.push(next);
        // eslint-disable-next-line no-global-assign
        selected = next.id;
        if (typeof save === 'function') save();
        if (typeof load === 'function') load();
      }
    }
    if (dlg && dlg.open) dlg.close();
    const brewTab = document.querySelector('nav button[data-tab="brew"]');
    if (brewTab) brewTab.click();
    if (typeof msg === 'function') {
      msg(L(`已載入「${course.recipePreset.name}」，可以直接按開始沖煮！`, `Loaded "${course.titleEn}" starter recipe — ready to brew!`));
    }
  }

  function render() {
    if (!dlg) return;
    const en = isEn();
    const course = COURSES[courseId] || COURSES.pourover;
    const steps = course.steps;
    if (stepIdx < 0) stepIdx = 0;
    if (stepIdx >= steps.length) stepIdx = steps.length - 1;
    const cur = steps[stepIdx];

    dlg.replaceChildren();

    const head = document.createElement('div');
    head.className = 'bs-head';
    head.innerHTML = `<h2>${L('☕ 新手沖煮教室（互動動畫）', '☕ Beginner Brew School (Animated)')}</h2>`;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.style.cssText = 'margin:0;min-height:36px;padding:4px 12px;font-size:13px;white-space:nowrap;flex-shrink:0;';
    closeBtn.textContent = L('關閉', 'Close');
    closeBtn.onclick = () => dlg.close();
    head.append(closeBtn);
    dlg.append(head);

    // Course tabs
    const tabs = document.createElement('div');
    tabs.className = 'bs-course-tabs';
    for (const c of [COURSES.pourover, COURSES.aeropress]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'bs-course-tab';
      b.setAttribute('aria-pressed', String(c.id === courseId));
      b.innerHTML = `${esc(en ? c.titleEn : c.titleZh)}<small>${esc(en ? c.badgeEn : c.badgeZh)}</small>`;
      b.onclick = () => {
        courseId = c.id;
        stepIdx = 0;
        paused = false;
        faqOpen = false;
        render();
      };
      tabs.append(b);
    }
    dlg.append(tabs);

    // Animation stage
    const stageWrap = document.createElement('div');
    stageWrap.className = 'bs-stage-wrap' + (paused ? ' is-paused' : '') + (slowMode ? ' is-slow' : '');

    const statusBadge = document.createElement('div');
    statusBadge.className = 'bs-stage-status';
    const syncStageControls = () => {
      stageWrap.classList.toggle('is-paused', paused);
      stageWrap.classList.toggle('is-slow', slowMode);
      const label = paused
        ? L('已暫停', 'Paused')
        : (slowMode ? L('0.5× 慢動作播放中', 'Playing 0.5× slow') : L('動畫播放中', 'Playing animation'));
      statusBadge.innerHTML = `<span class="bs-live-dot bs-anim bs-anim-live-dot" aria-hidden="true"></span><span>${esc(label)}</span>`;
      if (playBtn) playBtn.textContent = paused ? L('▶ 繼續動畫', '▶ Play') : L('⏸ 暫停動畫', '⏸ Pause');
      if (slowBtn) {
        slowBtn.setAttribute('aria-pressed', String(slowMode));
        slowBtn.textContent = slowMode ? L('🐢 慢動作：開', '🐢 Slow: ON') : L('🐢 慢動作 0.5×', '🐢 Slow 0.5×');
      }
    };

    const svgBox = document.createElement('div');
    svgBox.innerHTML = getStepSvg(cur.id, en);

    const cycleTrack = document.createElement('div');
    cycleTrack.className = 'bs-cycle-track';
    cycleTrack.innerHTML = '<div class="bs-cycle-bar bs-anim bs-anim-cycle-bar"></div>';

    stageWrap.append(statusBadge, svgBox, cycleTrack);

    const ctrlRow = document.createElement('div');
    ctrlRow.className = 'bs-stage-controls';

    const dots = document.createElement('div');
    dots.className = 'bs-step-dots';
    steps.forEach((st, i) => {
      const dbBtn = document.createElement('button');
      dbBtn.type = 'button';
      dbBtn.className = 'bs-dot';
      dbBtn.textContent = st.num;
      if (i === stepIdx) dbBtn.setAttribute('aria-current', 'step');
      dbBtn.onclick = () => { stepIdx = i; render(); };
      dots.append(dbBtn);
    });

    const playGroup = document.createElement('div');
    playGroup.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';
    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.style.cssText = 'margin:0;min-height:32px;padding:3px 10px;font-size:12px;';
    playBtn.onclick = () => { paused = !paused; syncStageControls(); };

    const slowBtn = document.createElement('button');
    slowBtn.type = 'button';
    slowBtn.style.cssText = 'margin:0;min-height:32px;padding:3px 10px;font-size:12px;';
    slowBtn.onclick = () => { slowMode = !slowMode; syncStageControls(); };

    const replayBtn = document.createElement('button');
    replayBtn.type = 'button';
    replayBtn.style.cssText = 'margin:0;min-height:32px;padding:3px 10px;font-size:12px;';
    replayBtn.textContent = L('↺ 重播', '↺ Replay');
    replayBtn.onclick = () => { paused = false; render(); };

    syncStageControls();
    playGroup.append(playBtn, slowBtn, replayBtn);
    ctrlRow.append(dots, playGroup);
    stageWrap.append(ctrlRow);
    dlg.append(stageWrap);

    // Step copy card
    const copyCard = document.createElement('div');
    copyCard.className = 'bs-copy-card';
    copyCard.innerHTML = `
      <div class="bs-kicker">STEP ${cur.num} / 0${steps.length} · ${esc(en ? cur.timeEn : cur.timeZh)}</div>
      <h3 class="bs-step-title">${esc(en ? cur.titleEn : cur.titleZh)}</h3>
      <p class="bs-step-desc">${esc(en ? cur.descEn : cur.descZh)}</p>
      <div class="bs-tip-box">${esc(en ? cur.tipEn : cur.tipZh)}</div>
    `;
    dlg.append(copyCard);

    // Beginner FAQ collapsible block
    const faqs = Array.isArray(course.faqs) ? course.faqs : [];
    if (faqs.length) {
      const faqDetails = document.createElement('details');
      faqDetails.className = 'bs-faq';
      if (faqOpen) faqDetails.open = true;
      faqDetails.ontoggle = () => { faqOpen = faqDetails.open; };

      const summary = document.createElement('summary');
      summary.textContent = L(
        '新手常見疑問（沒溫控壺／沒秤／太酸太苦怎麼辦？）',
        'Beginner FAQ (No gooseneck kettle / scale / too sour or bitter?)'
      );
      faqDetails.append(summary);

      const list = document.createElement('div');
      list.className = 'bs-faq-list';
      for (const item of faqs) {
        const row = document.createElement('div');
        row.className = 'bs-faq-item';
        const q = document.createElement('div');
        q.className = 'bs-faq-q';
        q.textContent = en ? item.qEn : item.qZh;
        const a = document.createElement('div');
        a.className = 'bs-faq-a';
        a.textContent = en ? item.aEn : item.aZh;
        row.append(q, a);
        list.append(row);
      }
      faqDetails.append(list);
      dlg.append(faqDetails);
    }

    // Footer nav + 1-click load starter recipe
    const foot = document.createElement('div');
    foot.className = 'bs-foot';

    const navGrp = document.createElement('div');
    navGrp.className = 'bs-foot-nav';
    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.style.cssText = 'margin:0;min-height:40px;padding:6px 12px;font-size:13px;';
    prevBtn.textContent = L('← 上一步', '← Prev');
    prevBtn.disabled = stepIdx === 0;
    prevBtn.onclick = () => { stepIdx--; render(); };

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.style.cssText = 'margin:0;min-height:40px;padding:6px 12px;font-size:13px;';
    nextBtn.textContent = stepIdx === steps.length - 1 ? L('切換另一種沖法 ↻', 'Try other method ↻') : L('下一步 →', 'Next →');
    nextBtn.onclick = () => {
      if (stepIdx < steps.length - 1) stepIdx++;
      else { courseId = courseId === 'pourover' ? 'aeropress' : 'pourover'; stepIdx = 0; }
      render();
    };
    navGrp.append(prevBtn, nextBtn);

    const tryBtn = document.createElement('button');
    tryBtn.type = 'button';
    tryBtn.className = 'bs-try-btn';
    tryBtn.textContent = L('帶入此新手配方開沖 →', 'Load starter recipe & brew →');
    tryBtn.onclick = () => loadCourseRecipeIntoStudio(course);

    foot.append(navGrp, tryBtn);
    dlg.append(foot);
  }

  function openDialog(initialCourse = 'pourover') {
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'coffeeBrewSchoolDialog';
      dlg.setAttribute('data-coffee-user-text', 'true');
      dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
      document.body.append(dlg);
    }
    if (COURSES[initialCourse]) courseId = initialCourse;
    stepIdx = 0;
    paused = false;
    faqOpen = false;
    render();
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
  }

  document.addEventListener('keydown', e => {
    if (!dlg || !dlg.open) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target;
    if (target && target !== document.body && !dlg.contains(target)) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (stepIdx > 0) {
        stepIdx--;
        render();
      }
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      const steps = (COURSES[courseId] || COURSES.pourover).steps;
      if (stepIdx < steps.length - 1) {
        stepIdx++;
        render();
      }
    } else if (e.key === ' ' || e.code === 'Space') {
      if (target && target.closest && target.closest('button, summary, a, input, select, textarea')) return;
      e.preventDefault();
      paused = !paused;
      render();
    }
  });

  let lastLang = document.documentElement.lang;
  new MutationObserver(() => {
    const next = document.documentElement.lang;
    if (next === lastLang) return;
    lastLang = next;
    if (dlg && dlg.open) render();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  window.CoffeeBrewSchool = {
    COURSES,
    openDialog,
    getStepSvg
  };
})();
