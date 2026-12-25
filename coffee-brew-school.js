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
      titleZh: '愛樂壓入門（正壓法）',
      titleEn: 'AeroPress Basics (Standard)',
      badgeZh: '16g 粉 · 220g 水 · 88°C · 約 1:45',
      badgeEn: '16g dose · 220g water · 88°C · ~1:45',
      recipePreset: {
        name: '新手愛樂壓入門｜16g 標準正壓法',
        method: '愛樂壓',
        dripper: 'AeroPress',
        shape: '其他／不適用',
        material: '樹脂／塑膠',
        filter: 'AeroPress 原廠圓濾紙',
        dose: 16,
        temp: 88,
        cold: 0,
        ice: 0,
        notes: '【新手愛樂壓標準正壓】安全不怕翻車！中細至中研磨（C5 Pro 11–14），88°C 水溫甜感高，套活塞微拉止漏，聽到嘶嘶聲立即停壓。',
        steps: [
          { type: '注水', sec: 20, water: 220, note: '一次注入 220g 熱水（約至刻度 3.5），讓粉全部浸濕' },
          { type: '攪拌', sec: 10, water: 0, note: '用攪拌棒前後輕劃 5 下打散粉塊，別刮到底部濾紙' },
          { type: '等待／斷水', sec: 45, water: 0, note: '套上活塞並微拉 1–2mm 形成真空止漏，靜置浸泡 45 秒' },
          { type: '下壓', sec: 30, water: 0, note: '雙手穩定勻速下壓 30 秒，聽到空氣「嘶嘶聲」就停手！' }
        ]
      },
      steps: [
        {
          id: 'ap-1',
          num: '01',
          timeZh: '組裝潤紙',
          timeEn: 'Assemble',
          titleZh: '放圓濾紙、鎖緊濾蓋，架在穩固馬克杯上',
          titleEn: 'Insert paper filter, lock cap & place on a sturdy mug',
          descZh: '將一張圓濾紙放入黑色濾蓋，確實旋轉鎖緊在外筒底部；淋一點熱水潤濕濾紙並溫杯，再倒掉溫杯水。',
          descEn: 'Place one paper filter in the cap, twist firmly onto the chamber, rinse briefly over a sturdy mug, then discard the rinse water.',
          tipZh: '避雷：新手先練「正壓法」最安全不翻車；杯口記得選厚實穩固、不會滑動的馬克杯。',
          tipEn: 'Avoid: Skip inverted mode at first—standard mode is spill-proof. Always use a thick, stable mug.'
        },
        {
          id: 'ap-2',
          num: '02',
          timeZh: '0:00–0:20 · +220g',
          timeEn: '0:00–0:20 · +220g',
          titleZh: '倒入 16g 粉，一次注滿 220g 熱水（88°C）',
          titleEn: 'Add 16g coffee & pour 220g water (88°C)',
          descZh: '倒入中細研磨咖啡粉輕拍平整，按下計時並一次倒入 220g、88°C 熱水（約至筒身刻度 3.5）。',
          descEn: 'Add 16g medium-fine grounds, start timer, and pour all 220g of 88°C water cleanly up to about mark 3.5.',
          tipZh: '安心提示：剛注完水底部滴幾滴咖啡進杯子是完全正常的，別緊張！',
          tipEn: 'Good to know: A few drips into the mug right after pouring is completely normal.'
        },
        {
          id: 'ap-3',
          num: '03',
          timeZh: '0:20–0:30 · 攪拌',
          timeEn: '0:20–0:30 · Stir',
          titleZh: '前後輕劃 5 下攪拌棒，把粉塊均勻打散',
          titleEn: 'Stir gently back-and-forth 5 times',
          descZh: '拿愛樂壓專用攪拌棒，在筒內前後輕柔來回劃 5 下，讓每一顆咖啡粉都能充分接觸熱水。',
          descEn: 'Use the AeroPress paddle to stir gently back-and-forth ~5 times so all grounds saturate evenly.',
          tipZh: '避雷：輕劃液面中上段即可，不需要死命轉圈或刮到底部濾紙。',
          tipEn: 'Avoid: No aggressive swirling—just gentle strokes without scraping the filter at the bottom.'
        },
        {
          id: 'ap-4',
          num: '04',
          timeZh: '0:30–1:15 · 浸泡',
          timeEn: '0:30–1:15 · Steep',
          titleZh: '套上活塞微拉 2mm 形成真空止漏，靜置 45 秒',
          titleEn: 'Insert plunger & pull up 2mm to vacuum-seal for 45s',
          descZh: '將活塞斜斜插入頂部約 1 公分，接著微微往上拉 1–2mm 建立負壓真空，底部滴漏會立刻停止，安心浸泡到 1:15。',
          descEn: 'Insert the plunger ~1 cm at an angle, straighten, and pull up 2mm to create a vacuum seal—dripping stops immediately while steeping.',
          tipZh: '關鍵小技巧：靠這招真空密封就能享有倒壓的浸泡甜感，又完全零翻倒風險！',
          tipEn: 'Pro trick: The vacuum seal gives full immersion sweetness with zero risk of inverted spills.'
        },
        {
          id: 'ap-5',
          num: '05',
          timeZh: '1:15–1:45 · 下壓',
          timeEn: '1:15–1:45 · Press',
          titleZh: '雙手穩定下壓 30 秒，聽到「嘶嘶聲」就停手！',
          titleEn: 'Press steadily for 30s — stop at the hiss!',
          descZh: '將前臂自然靠上活塞，以穩定溫和的力量花 25–30 秒慢慢壓下；當液體壓完、發出「嘶—」空氣聲時立即停手。',
          descEn: 'Rest your forearms evenly on the plunger and press smoothly over 25–30s. Stop the moment you hear air hissing through the puck.',
          tipZh: '避雷：千萬別硬把最後一段泡沫壓乾，那段最容易擠出雜味與苦澀！',
          tipEn: 'Avoid: Do not force through the hiss—squeezing the dry puck extracts harsh bitterness.'
        }
      ],
      faqs: [
        {
          qZh: '沒細口壺或溫控壺怎麼辦？',
          qEn: 'No gooseneck or temp-control kettle?',
          aZh: '愛樂壓是浸泡式，完全不需細口壺！一般電熱水壺直接倒水即可；水滾開蓋放 2 分鐘約 88–90°C 最甜順。',
          aEn: 'AeroPress is immersion—no gooseneck needed! Any kettle works. Let boiled water sit uncovered ~2 min for ~88–90°C sweetness.'
        },
        {
          qZh: '沒有電子秤怎麼抓 16g 與 220g？',
          qEn: 'No scale for 16g & 220g?',
          aZh: '原廠量匙約 1 滿平匙就是 15–16g 豆；熱水直接倒到外筒身刻度「3」與「4」中間的 3.5 約為 220g。',
          aEn: 'One full level AeroPress scoop is ~15–16g beans; pour water to halfway between marks 3 and 4 (~3.5) for ~220g.'
        },
        {
          qZh: '壓不動，或喝起來太酸／太苦怎麼辦？',
          qEn: 'Hard to press, or too sour / bitter?',
          aZh: '壓不動＝磨太細，下次調粗 1–2 格（勿硬壓）；太酸可延長浸泡至 60 秒或磨細點，太苦則降溫並在嘶嘶聲時立即停手。',
          aEn: 'Hard to press = too fine (grind coarser next time). Sour = steep 60s or grind finer; bitter = lower temp & stop right at the hiss.'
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
              <g class="bs-anim-drop-filter">
                <path d="M130 70 L170 144 L190 144 L230 70 Z" fill="var(--bg)" stroke="var(--accent)" stroke-dasharray="4 3"/>
                <line x1="180" y1="70" x2="180" y2="144" stroke="var(--accent)" stroke-width="1.2" opacity="0.6"/>
              </g>
              <!-- Coffee grounds falling into cone -->
              <g fill="var(--accent)" stroke="none">
                <circle cx="174" cy="54" r="2.2" class="bs-anim-grain bs-d1"/>
                <circle cx="182" cy="48" r="2.5" class="bs-anim-grain bs-d2"/>
                <circle cx="187" cy="56" r="2" class="bs-anim-grain bs-d3"/>
                <circle cx="178" cy="62" r="2.2" class="bs-anim-grain bs-d4"/>
              </g>
              <!-- Grounds bed -->
              <path d="M161 134 Q180 128 199 134 L192 146 L168 146 Z" fill="var(--accent)" opacity="0.78" stroke="none"/>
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
              <g class="bs-anim-kettle-tilt" style="transform-origin:272px 58px;">
                <path d="M250 38 L296 38 L302 82 L244 82 Z" fill="var(--surface-2)"/>
                <path d="M244 74 C228 74 222 50 206 50"/>
                <path d="M298 46 C316 46 316 74 300 74"/>
              </g>
              <!-- Rinse water stream -->
              <path d="M204 54 C194 74 188 92 186 108" stroke="var(--accent)" stroke-width="2.6" stroke-dasharray="6 5" class="bs-anim-flow"/>
              <!-- V60 + wet filter -->
              <path d="M122 92 L166 152 L194 152 L238 92 Z" fill="var(--surface-2)"/>
              <path d="M132 92 L169 148 L191 148 L228 92 Z" fill="var(--accent)" opacity="0.18" stroke="var(--accent)" class="bs-anim-pulse"/>
              <line x1="114" y1="152" x2="246" y2="152"/>
              <!-- Carafe with warm rinse water -->
              <path d="M136 154 L146 198 L214 198 L224 154 Z" fill="var(--surface)"/>
              <path d="M143 182 L146 197 L214 197 L217 182 Z" fill="var(--accent)" opacity="0.32" stroke="none" class="bs-anim-level-rise"/>
              <!-- Steam wisps -->
              <path d="M156 80 Q150 68 158 56" stroke="var(--ink-2)" stroke-width="1.5" class="bs-anim-steam"/>
              <path d="M178 76 Q172 62 180 50" stroke="var(--ink-2)" stroke-width="1.5" class="bs-anim-steam bs-d2"/>
              <!-- Discard arrow cue -->
              <g transform="translate(24, 154)">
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
              <g class="bs-anim-kettle-gentle" style="transform-origin:272px 52px;">
                <path d="M250 32 L296 32 L302 74 L244 74 Z" fill="var(--surface-2)"/>
                <path d="M244 66 C226 66 220 46 202 46"/>
                <path d="M298 40 C316 40 316 66 300 66"/>
              </g>
              <!-- Gentle center pour -->
              <path d="M200 50 C188 72 182 96 180 116" stroke="var(--accent)" stroke-width="2.4" stroke-dasharray="6 4" class="bs-anim-flow"/>
              <!-- V60 Cone -->
              <path d="M120 92 L166 154 L194 154 L240 92 Z" fill="var(--surface-2)"/>
              <line x1="112" y1="154" x2="248" y2="154"/>
              <!-- Blooming coffee dome swelling upward -->
              <g class="bs-anim-bloom-swell" style="transform-origin:180px 148px;">
                <path d="M148 130 Q180 104 212 130 L194 152 L166 152 Z" fill="var(--accent)" opacity="0.82" stroke="var(--ink)" stroke-width="1.4"/>
              </g>
              <!-- CO2 bubbles rising -->
              <circle cx="168" cy="116" r="3" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.4" class="bs-anim-bubble bs-d1"/>
              <circle cx="182" cy="110" r="3.8" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.4" class="bs-anim-bubble bs-d2"/>
              <circle cx="195" cy="118" r="2.6" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.4" class="bs-anim-bubble bs-d3"/>
              <!-- Carafe with first few drops -->
              <path d="M136 156 L146 200 L214 200 L224 156 Z" fill="var(--surface)"/>
              <circle cx="180" cy="166" r="2.6" fill="var(--accent)" stroke="none" class="bs-anim-drip"/>
              <path d="M145 190 L146 199 L214 199 L215 190 Z" fill="var(--accent)" opacity="0.5" stroke="none"/>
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
                    fill="none" stroke="var(--accent)" stroke-width="2.8" stroke-linecap="round"
                    stroke-dasharray="260" class="bs-anim-spiral"/>
              <!-- Moving pour dot -->
              <circle cx="0" cy="0" r="5" fill="var(--accent)" class="bs-anim-orbit"/>
              <text x="0" y="82" text-anchor="middle" fill="var(--ink-2)" font-size="10">${en ? 'Top: center spiral' : '俯視：中心畫「の」字'}</text>
            </g>
            <!-- Right: Side view water level + steady drip -->
            <g transform="translate(178, 0)" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M98 30 L138 30 L142 66 L94 66 Z" fill="var(--surface-2)"/>
              <path d="M94 58 C78 58 76 42 64 42"/>
              <line x1="62" y1="45" x2="62" y2="108" stroke="var(--accent)" stroke-width="2.6" stroke-dasharray="6 4" class="bs-anim-flow"/>
              <!-- V60 -->
              <path d="M16 84 L52 146 L72 146 L108 84 Z" fill="var(--surface-2)"/>
              <!-- Rising slurry -->
              <path d="M30 106 L53 145 L71 145 L94 106 Z" fill="var(--accent)" opacity="0.58" stroke="none" class="bs-anim-level-rise"/>
              <line x1="8" y1="146" x2="116" y2="146"/>
              <!-- Carafe filling -->
              <path d="M24 148 L32 196 L92 196 L100 148 Z" fill="var(--surface)"/>
              <line x1="62" y1="148" x2="62" y2="178" stroke="var(--accent)" stroke-width="2.4" stroke-dasharray="5 4" class="bs-anim-flow"/>
              <path d="M29 170 L32 195 L92 195 L95 170 Z" fill="var(--accent)" opacity="0.72" stroke="none" class="bs-anim-level-rise"/>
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
              <line x1="36" y1="90" x2="96" y2="90" stroke="var(--success,#67A87D)" stroke-width="2" stroke-dasharray="3 3"/>
              <text x="66" y="132" text-anchor="middle" fill="var(--ink)" font-size="11" font-weight="600" stroke="none">${en ? '✓ Flat bed' : '✓ 粉床平整'}</text>
              <text x="66" y="148" text-anchor="middle" fill="var(--ink-2)" font-size="9.5" stroke="none">${en ? 'Even extraction' : '萃取均勻不偏酸澀'}</text>
            </g>
            <!-- Right: Swirling carafe -->
            <g transform="translate(185, 22)" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <g class="bs-anim-swirl" style="transform-origin:75px 128px;">
                <path d="M36 92 L24 158 L126 158 L114 92 Z" fill="var(--surface)"/>
                <path d="M29 124 Q75 114 121 124 L125 157 L25 157 Z" fill="var(--accent)" opacity="0.78" stroke="none"/>
                <path d="M116 104 C138 104 140 138 122 142"/>
              </g>
              <!-- Rising aroma -->
              <path d="M56 76 Q48 60 58 44" stroke="var(--accent)" stroke-width="1.8" class="bs-anim-steam"/>
              <path d="M76 72 Q68 54 78 38" stroke="var(--accent)" stroke-width="1.8" class="bs-anim-steam bs-d2"/>
              <path d="M96 76 Q88 60 98 44" stroke="var(--accent)" stroke-width="1.8" class="bs-anim-steam bs-d3"/>
              <text x="75" y="182" text-anchor="middle" fill="var(--ink)" font-size="11" font-weight="600" stroke="none">${en ? 'Swirl & serve' : '輕輕搖勻即可享用'}</text>
            </g>
          </svg>`;

      case 'ap-1':
        return `
          <svg viewBox="0 0 360 220" class="bs-svg" role="img" aria-label="${en ? 'AeroPress assembly animation' : '愛樂壓正壓組裝動畫'}">
            <g fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <!-- Mug -->
              <path d="M138 144 L142 198 L218 198 L222 144 Z" fill="var(--surface)"/>
              <path d="M221 154 C242 154 242 184 219 184"/>
              <!-- AeroPress chamber -->
              <rect x="148" y="42" width="64" height="90" rx="4" fill="var(--surface-2)"/>
              <line x1="138" y1="132" x2="222" y2="132" stroke-width="3"/>
              <!-- Scale numbers 1-4 -->
              <text x="155" y="62" fill="var(--ink-2)" font-size="9" stroke="none" font-family="var(--font-mono)">4</text>
              <text x="155" y="82" fill="var(--ink-2)" font-size="9" stroke="none" font-family="var(--font-mono)">3</text>
              <text x="155" y="102" fill="var(--ink-2)" font-size="9" stroke="none" font-family="var(--font-mono)">2</text>
              <text x="155" y="122" fill="var(--ink-2)" font-size="9" stroke="none" font-family="var(--font-mono)">1</text>
              <!-- Cap locking on with filter -->
              <g class="bs-anim-cap-lock">
                <rect x="144" y="132" width="72" height="11" rx="3" fill="var(--ink)" stroke="var(--ink)"/>
                <ellipse cx="180" cy="130" rx="28" ry="3.5" fill="var(--accent)" stroke="none"/>
              </g>
              <!-- Rinse drip -->
              <circle cx="180" cy="158" r="2.6" fill="var(--accent)" stroke="none" class="bs-anim-drip"/>
            </g>
            <g transform="translate(22, 36)">
              <rect x="0" y="0" width="96" height="56" rx="8" fill="var(--surface)" stroke="var(--rule-strong)"/>
              <text x="10" y="21" fill="var(--accent)" font-size="11" font-weight="700">${en ? 'Standard' : '正壓法'}</text>
              <text x="10" y="38" fill="var(--ink)" font-size="10">${en ? 'Lock cap tight' : '濾蓋鎖緊在下'}</text>
              <text x="10" y="51" fill="var(--ink-2)" font-size="9.5">${en ? 'Spill-proof' : '最穩不翻車'}</text>
            </g>
          </svg>`;

      case 'ap-2':
        return `
          <svg viewBox="0 0 360 220" class="bs-svg" role="img" aria-label="${en ? 'AeroPress dosing and pouring' : '愛樂壓加粉注水動畫'}">
            <g fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <!-- Kettle -->
              <g class="bs-anim-kettle-tilt" style="transform-origin:272px 46px;">
                <path d="M250 24 L296 24 L302 68 L244 68 Z" fill="var(--surface-2)"/>
                <path d="M244 60 C226 60 218 40 202 40"/>
                <path d="M298 32 C316 32 316 60 300 60"/>
              </g>
              <!-- Water stream -->
              <line x1="192" y1="44" x2="180" y2="118" stroke="var(--accent)" stroke-width="2.8" stroke-dasharray="6 4" class="bs-anim-flow"/>
              <!-- Mug -->
              <path d="M138 148 L142 200 L218 200 L222 148 Z" fill="var(--surface)"/>
              <path d="M221 158 C242 158 242 186 219 186"/>
              <!-- Chamber -->
              <rect x="148" y="48" width="64" height="90" rx="4" fill="var(--surface-2)"/>
              <!-- Rising brew liquid -->
              <rect x="150" y="64" width="60" height="72" fill="var(--accent)" opacity="0.62" stroke="none" class="bs-anim-level-rise"/>
              <!-- Grounds at bottom -->
              <rect x="150" y="122" width="60" height="14" fill="var(--ink)" opacity="0.35" stroke="none"/>
              <rect x="144" y="138" width="72" height="10" rx="2" fill="var(--ink)"/>
              <!-- Normal tiny drip -->
              <circle cx="180" cy="164" r="2.2" fill="var(--accent)" stroke="none" class="bs-anim-drip"/>
            </g>
            <g transform="translate(20, 46)">
              <rect x="0" y="0" width="100" height="54" rx="8" fill="var(--accent-soft)" stroke="var(--accent-border)"/>
              <text x="50" y="21" text-anchor="middle" fill="var(--accent)" font-size="12.5" font-weight="700" font-family="var(--font-mono)">220g · 88°C</text>
              <text x="50" y="40" text-anchor="middle" fill="var(--ink)" font-size="10">${en ? 'To mark ~3.5' : '約至刻度 3.5'}</text>
            </g>
          </svg>`;

      case 'ap-3':
        return `
          <svg viewBox="0 0 360 220" class="bs-svg" role="img" aria-label="${en ? 'AeroPress gentle stirring animation' : '愛樂壓輕柔攪拌動畫'}">
            <g fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <!-- Mug -->
              <path d="M138 148 L142 200 L218 200 L222 148 Z" fill="var(--surface)"/>
              <path d="M221 158 C242 158 242 186 219 186"/>
              <!-- Chamber -->
              <rect x="148" y="54" width="64" height="86" rx="4" fill="var(--surface-2)"/>
              <rect x="150" y="68" width="60" height="70" fill="var(--accent)" opacity="0.58" stroke="none"/>
              <rect x="144" y="138" width="72" height="10" rx="2" fill="var(--ink)"/>
              <!-- Stirrer gliding back and forth -->
              <g class="bs-anim-stir">
                <line x1="180" y1="18" x2="180" y2="112" stroke="var(--ink)" stroke-width="3.5"/>
                <rect x="168" y="96" width="24" height="20" rx="4" fill="var(--bg)" stroke="var(--ink)" stroke-width="2"/>
                <line x1="174" y1="100" x2="174" y2="112" stroke="var(--ink)" stroke-width="1.4"/>
                <line x1="186" y1="100" x2="186" y2="112" stroke="var(--ink)" stroke-width="1.4"/>
              </g>
              <!-- Swirl arrows -->
              <path d="M120 34 L142 34 M126 28 L120 34 L126 40" stroke="var(--accent)" stroke-width="1.8"/>
              <path d="M240 34 L218 34 M234 28 L240 34 L234 40" stroke="var(--accent)" stroke-width="1.8"/>
            </g>
            <text x="180" y="214" text-anchor="middle" fill="var(--ink-2)" font-size="10.5">${en ? '5 gentle back-and-forth strokes' : '前後輕柔劃 5 下打散粉塊（不刮底）'}</text>
          </svg>`;

      case 'ap-4':
        return `
          <svg viewBox="0 0 360 220" class="bs-svg" role="img" aria-label="${en ? 'AeroPress vacuum seal steeping animation' : '愛樂壓真空止漏浸泡動畫'}">
            <g fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <!-- Mug -->
              <path d="M138 152 L142 200 L218 200 L222 152 Z" fill="var(--surface)"/>
              <path d="M221 162 C242 162 242 188 219 188"/>
              <!-- Chamber -->
              <rect x="148" y="64" width="64" height="80" rx="4" fill="var(--surface-2)"/>
              <rect x="150" y="80" width="60" height="62" fill="var(--accent)" opacity="0.65" stroke="none"/>
              <rect x="144" y="142" width="72" height="10" rx="2" fill="var(--ink)"/>
              <!-- Plunger inserting then pulling up 2mm to seal -->
              <g class="bs-anim-vacuum-pull">
                <rect x="154" y="22" width="52" height="44" rx="2" fill="var(--surface)"/>
                <line x1="142" y1="22" x2="218" y2="22" stroke-width="3.5"/>
                <rect x="150" y="64" width="60" height="11" rx="2" fill="var(--ink)"/>
              </g>
              <!-- Vacuum glow indicator -->
              <line x1="146" y1="70" x2="214" y2="70" stroke="var(--accent)" stroke-width="2.5" class="bs-anim-pulse"/>
            </g>
            <g transform="translate(228, 36)">
              <rect x="0" y="0" width="112" height="58" rx="8" fill="var(--accent-soft)" stroke="var(--accent-border)"/>
              <text x="56" y="21" text-anchor="middle" fill="var(--accent)" font-size="11" font-weight="700">${en ? '↑ Pull 2mm' : '↑ 微拉 2mm'}</text>
              <text x="56" y="38" text-anchor="middle" fill="var(--ink)" font-size="10">${en ? 'Vacuum seal' : '真空負壓止漏'}</text>
              <text x="56" y="51" text-anchor="middle" fill="var(--ink-2)" font-size="9.5">${en ? 'Steep 45s' : '靜置浸泡 45 秒'}</text>
            </g>
          </svg>`;

      case 'ap-5':
      default:
        return `
          <svg viewBox="0 0 360 220" class="bs-svg" role="img" aria-label="${en ? 'AeroPress steady press animation' : '愛樂壓穩定下壓動畫'}">
            <g fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <!-- Mug filling -->
              <path d="M138 148 L142 200 L218 200 L222 148 Z" fill="var(--surface)"/>
              <path d="M141 168 L142 199 L218 199 L219 168 Z" fill="var(--accent)" opacity="0.82" stroke="none" class="bs-anim-level-rise"/>
              <path d="M221 158 C242 158 242 186 219 186"/>
              <!-- Coffee stream into mug -->
              <line x1="180" y1="148" x2="180" y2="176" stroke="var(--accent)" stroke-width="3.2" stroke-dasharray="6 4" class="bs-anim-flow"/>
              <!-- Chamber -->
              <rect x="148" y="64" width="64" height="76" rx="4" fill="var(--surface-2)"/>
              <rect x="144" y="138" width="72" height="10" rx="2" fill="var(--ink)"/>
              <!-- Plunger pressing smoothly down -->
              <g class="bs-anim-press-down">
                <rect x="154" y="18" width="52" height="58" rx="2" fill="var(--surface)"/>
                <line x1="140" y1="18" x2="220" y2="18" stroke-width="4"/>
                <rect x="150" y="72" width="60" height="11" rx="2" fill="var(--ink)"/>
                <!-- Downward press arrows -->
                <path d="M124 24 L124 44 M118 38 L124 44 L130 38" stroke="var(--accent)" stroke-width="2"/>
                <path d="M236 24 L236 44 M230 38 L236 44 L242 38" stroke="var(--accent)" stroke-width="2"/>
              </g>
            </g>
            <!-- Hiss stop cue -->
            <g transform="translate(232, 114)" class="bs-anim-pulse">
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
      .bs-svg {
        width: 100%;
        max-height: 240px;
        display: block;
      }
      .bs-stage-wrap.is-paused * { animation-play-state: paused !important; }
      .bs-stage-wrap.is-slow { --bs-speed: 2; }
      .bs-stage-wrap { --bs-speed: 1; }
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
      .bs-dot[aria-current="step"] {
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

      /* Keyframe craft animations */
      @keyframes bsDropFilter { 0%,100% { transform: translateY(-10px); opacity: .75; } 50%,85% { transform: translateY(0); opacity: 1; } }
      @keyframes bsGrainFall { 0% { transform: translateY(-10px); opacity: 0; } 30% { opacity: 1; } 100% { transform: translateY(72px); opacity: 0; } }
      @keyframes bsKettleTilt { 0%,100% { transform: rotate(0deg); } 25%,80% { transform: rotate(-16deg); } }
      @keyframes bsKettleGentle { 0%,100% { transform: rotate(-6deg); } 50% { transform: rotate(-14deg); } }
      @keyframes bsFlow { from { stroke-dashoffset: 40; } to { stroke-dashoffset: 0; } }
      @keyframes bsPulse { 0%,100% { opacity: .45; } 50% { opacity: 1; } }
      @keyframes bsLevelRise { 0% { transform: scaleY(0.35); transform-origin: bottom; } 75%,100% { transform: scaleY(1); transform-origin: bottom; } }
      @keyframes bsSteam { 0% { transform: translateY(6px); opacity: 0; } 40% { opacity: .85; } 100% { transform: translateY(-16px); opacity: 0; } }
      @keyframes bsBloomSwell { 0%,100% { transform: scaleY(0.84); } 55% { transform: scaleY(1.16); } }
      @keyframes bsBubble { 0% { transform: translateY(6px) scale(.6); opacity: 0; } 45% { opacity: 1; } 100% { transform: translateY(-18px) scale(1.15); opacity: 0; } }
      @keyframes bsDrip { 0% { transform: translateY(0); opacity: 0; } 25% { opacity: 1; } 100% { transform: translateY(28px); opacity: 0; } }
      @keyframes bsSpiral { 0% { stroke-dashoffset: 260; } 85%,100% { stroke-dashoffset: 0; } }
      @keyframes bsOrbit {
        0% { transform: translate(0, 0); }
        25% { transform: translate(16px, -6px); }
        50% { transform: translate(-18px, 12px); }
        75% { transform: translate(22px, 16px); }
        100% { transform: translate(0, 0); }
      }
      @keyframes bsSwirl { 0%,100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
      @keyframes bsCapLock { 0%,20% { transform: translateY(10px); } 50%,100% { transform: translateY(0); } }
      @keyframes bsStir { 0%,100% { transform: translateX(-14px); } 50% { transform: translateX(14px); } }
      @keyframes bsVacuumPull { 0% { transform: translateY(-16px); } 45% { transform: translateY(4px); } 75%,100% { transform: translateY(-2px); } }
      @keyframes bsPressDown { 0%,10% { transform: translateY(0); } 85%,100% { transform: translateY(44px); } }

      .bs-anim-drop-filter { animation: bsDropFilter calc(2.8s * var(--bs-speed)) ease-in-out infinite; }
      .bs-anim-grain { animation: bsGrainFall calc(1.6s * var(--bs-speed)) linear infinite; }
      .bs-anim-kettle-tilt { animation: bsKettleTilt calc(3.2s * var(--bs-speed)) ease-in-out infinite; }
      .bs-anim-kettle-gentle { animation: bsKettleGentle calc(2.6s * var(--bs-speed)) ease-in-out infinite; }
      .bs-anim-flow { animation: bsFlow calc(0.9s * var(--bs-speed)) linear infinite; }
      .bs-anim-pulse { animation: bsPulse calc(1.8s * var(--bs-speed)) ease-in-out infinite; }
      .bs-anim-level-rise { animation: bsLevelRise calc(3.4s * var(--bs-speed)) ease-out infinite; }
      .bs-anim-steam { animation: bsSteam calc(2.4s * var(--bs-speed)) ease-out infinite; }
      .bs-anim-bloom-swell { animation: bsBloomSwell calc(2.8s * var(--bs-speed)) ease-in-out infinite; }
      .bs-anim-bubble { animation: bsBubble calc(1.9s * var(--bs-speed)) ease-out infinite; }
      .bs-anim-drip { animation: bsDrip calc(1.3s * var(--bs-speed)) ease-in infinite; }
      .bs-anim-spiral { animation: bsSpiral calc(3.2s * var(--bs-speed)) ease-in-out infinite; }
      .bs-anim-orbit { animation: bsOrbit calc(3.2s * var(--bs-speed)) ease-in-out infinite; }
      .bs-anim-swirl { animation: bsSwirl calc(2.2s * var(--bs-speed)) ease-in-out infinite; }
      .bs-anim-cap-lock { animation: bsCapLock calc(2.6s * var(--bs-speed)) ease-in-out infinite; }
      .bs-anim-stir { animation: bsStir calc(1.5s * var(--bs-speed)) ease-in-out infinite; }
      .bs-anim-vacuum-pull { animation: bsVacuumPull calc(3.0s * var(--bs-speed)) ease-in-out infinite; }
      .bs-anim-press-down { animation: bsPressDown calc(3.6s * var(--bs-speed)) ease-in-out infinite; }
      .bs-d1 { animation-delay: 0.1s; }
      .bs-d2 { animation-delay: 0.45s; }
      .bs-d3 { animation-delay: 0.8s; }
      .bs-d4 { animation-delay: 1.1s; }

      @media (prefers-reduced-motion: reduce) {
        .bs-stage-wrap *, .bs-svg * { animation: none !important; transition: none !important; }
      }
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
    const svgBox = document.createElement('div');
    svgBox.innerHTML = getStepSvg(cur.id, en);
    stageWrap.append(svgBox);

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
    playBtn.textContent = paused ? L('▶ 繼續動畫', '▶ Play') : L('⏸ 暫停動畫', '⏸ Pause');
    playBtn.onclick = () => { paused = !paused; render(); };

    const slowBtn = document.createElement('button');
    slowBtn.type = 'button';
    slowBtn.style.cssText = 'margin:0;min-height:32px;padding:3px 10px;font-size:12px;';
    slowBtn.setAttribute('aria-pressed', String(slowMode));
    slowBtn.textContent = slowMode ? L('🐢 慢動作：開', '🐢 Slow: ON') : L('🐢 慢動作 0.5×', '🐢 Slow 0.5×');
    slowBtn.onclick = () => { slowMode = !slowMode; render(); };

    const replayBtn = document.createElement('button');
    replayBtn.type = 'button';
    replayBtn.style.cssText = 'margin:0;min-height:32px;padding:3px 10px;font-size:12px;';
    replayBtn.textContent = L('↺ 重播', '↺ Replay');
    replayBtn.onclick = () => { paused = false; render(); };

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
