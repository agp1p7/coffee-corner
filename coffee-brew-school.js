// coffee-brew-school.js
// 新手沖煮教室 v2：日系咖啡雜誌手繪圖解 ＋ ①→②→③ 依序分鏡動畫 ＋ 即時電子秤克數／時間讀數（支援手沖 V60 與愛樂壓反壓法、12 主題、雙語、慢動作、一鍵帶入開沖）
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
          img: './assets/brew-school/po-1.webp?v=1',
          timeZh: '沖前準備',
          timeEn: 'Prep',
          titleZh: '折濾紙、秤 15g 豆並磨成「細二砂」粗細',
          titleEn: 'Fold filter, weigh 15g beans & grind medium-fine',
          descZh: '沿濾紙壓線反折讓它服貼濾杯壁；新手建議先從 1:15 比例（15g 粉配 225g 熱水）開始，研磨像細二砂最容易成功。',
          descEn: 'Fold the paper seam so it hugs the cone. Start with a balanced 1:15 ratio (15g coffee to 225g water) at a fine raw-sugar grind.',
          tipZh: '避雷：磨太細像麵粉會塞住滴不下去（又苦又澀）；磨太粗像粗海鹽會流太快（酸又淡）。',
          tipEn: 'Avoid: Powder-fine grind clogs drawdown (bitter); coarse sea-salt grind rushes through (sour & thin).',
          phases: [
            { labelZh: '沿壓線反折濾紙', labelEn: 'Fold crimped seam', weightStart: 0, weightEnd: 0, secStart: null, secEnd: null, statusZh: '步驟 ① 折濾紙', statusEn: 'Step ① Fold paper' },
            { labelZh: '放入 V60 並貼緊杯壁', labelEn: 'Seat filter in V60', weightStart: 0, weightEnd: 0, secStart: null, secEnd: null, statusZh: '步驟 ② 架上電子秤', statusEn: 'Step ② Set on scale' },
            { labelZh: '秤 15g 豆磨成細二砂', labelEn: 'Weigh & grind 15g', weightStart: 0, weightEnd: 15, secStart: null, secEnd: null, statusZh: '步驟 ③ 秤 15g 粉', statusEn: 'Step ③ Weigh 15g' }
          ]
        },
        {
          id: 'po-2',
          num: '02',
          img: './assets/brew-school/po-2.webp?v=1',
          timeZh: '溫杯潤紙',
          timeEn: 'Rinse',
          titleZh: '熱水繞圈打濕濾紙，記得倒掉潤紙水！',
          titleEn: 'Rinse the filter with hot water — then discard it!',
          descZh: '倒入少量熱水把整張濾紙淋濕，順便溫熱下壺與濾杯；把下壺裡的廢水倒掉後，再倒入咖啡粉輕拍抹平、電子秤歸零。',
          descEn: 'Wet the paper evenly to remove papery taste and preheat your carafe. Empty the rinse water, add grounds, tap level, and tare your scale.',
          tipZh: '避雷：別忘記倒掉下壺潤紙水，否則整杯咖啡會被稀釋變水！',
          tipEn: 'Avoid: Forgetting to dump the rinse water will dilute your entire brew.',
          phases: [
            { labelZh: '細口壺繞圈淋濕濾紙', labelEn: 'Pour water to wet paper', weightStart: null, weightEnd: null, secStart: null, secEnd: null, statusZh: '步驟 ① 繞圈潤紙', statusEn: 'Step ① Rinse filter' },
            { labelZh: '確認濾紙服貼並溫熱下壺', labelEn: 'Paper clings & warms glass', weightStart: null, weightEnd: null, secStart: null, secEnd: null, statusZh: '步驟 ② 溫壺去紙味', statusEn: 'Step ② Preheat carafe' },
            { labelZh: '把下壺廢水全部倒掉再歸零', labelEn: 'Dump rinse water & tare', weightStart: 0, weightEnd: 0, secStart: 0, secEnd: 0, statusZh: '步驟 ③ 務必倒掉廢水', statusEn: 'Step ③ Discard water!' }
          ]
        },
        {
          id: 'po-3',
          num: '03',
          img: './assets/brew-school/po-3.webp?v=1',
          timeZh: '0:00–0:40 · +40g',
          timeEn: '0:00–0:40 · +40g',
          titleZh: '悶蒸喚醒：輕注 40g 熱水，等粉層鼓起排氣',
          titleEn: 'Bloom: Pour 40g gently & let grounds swell and degas',
          descZh: '按下計時，從中心由內而外輕柔注水 40g（約粉量 2.5 倍）把乾粉全部浸濕，接著停水靜置至 0:40，讓二氧化碳排出。',
          descEn: 'Start timer and gently pour 40g (~2.5× dose) to saturate all dry grounds. Pause until 0:40 so trapped CO₂ escapes evenly.',
          tipZh: '觀察重點：新鮮豆子會膨脹成圓拱形並冒出細密泡泡；若出現乾粉塊可輕輕晃一下濾杯。',
          tipEn: 'Look for: Fresh beans puff into a dome with fine bubbles. Give a gentle swirl if dry spots remain.',
          phases: [
            { labelZh: '按計時，中心輕注至 40g', labelEn: 'Start timer, pour to 40g', weightStart: 0, weightEnd: 40, secStart: 0, secEnd: 10, statusZh: '步驟 ① 輕注 40g', statusEn: 'Step ① Pour 40g' },
            { labelZh: '停水靜置，粉層鼓起冒細泡', labelEn: 'Pause as dome puffs CO₂', weightStart: 40, weightEnd: 40, secStart: 10, secEnd: 30, statusZh: '步驟 ② 悶蒸排氣中', statusEn: 'Step ② Degassing bloom' },
            { labelZh: '等至 0:40，準備第一段主注水', labelEn: 'Hold to 0:40, ready to pour', weightStart: 40, weightEnd: 40, secStart: 30, secEnd: 40, statusZh: '步驟 ③ 悶蒸完成', statusEn: 'Step ③ Bloom complete' }
          ]
        },
        {
          id: 'po-4',
          num: '04',
          img: './assets/brew-school/po-4.webp?v=1',
          timeZh: '0:40–1:45 · 至 225g',
          timeEn: '0:40–1:45 · to 225g',
          titleZh: '分段畫圓注水：穩住細水柱，避開濾紙邊緣',
          titleEn: 'Spiral pour: Keep a steady stream inside the center zone',
          descZh: '0:40 開始以穩定細水柱，在中心 50 元硬幣大小緩慢畫「の」字注至 135g；稍待 10 秒水位略降後，再緩慢繞圓補至 225g。',
          descEn: 'At 0:40, pour a calm spiral inside the center zone to 135g. Pause 10s as level drops slightly, then spiral smoothly up to 225g.',
          tipZh: '避雷：千萬別直接對著濾紙白邊沖水！水會沿紙壁繞過咖啡粉直接漏進下壺（旁通效應）。',
          tipEn: 'Avoid: Never pour directly onto the paper wall—water bypasses the coffee bed and makes the cup hollow.',
          phases: [
            { labelZh: '中心畫「の」字注至 135g', labelEn: 'Center spiral pour to 135g', weightStart: 40, weightEnd: 135, secStart: 40, secEnd: 70, statusZh: '步驟 ① 中心繞圓至 135g', statusEn: 'Step ① Spiral to 135g' },
            { labelZh: '切記避開白紙邊，略停 10 秒', labelEn: 'Avoid paper rim, pause 10s', weightStart: 135, weightEnd: 135, secStart: 70, secEnd: 80, statusZh: '步驟 ② 勿沖白紙邊', statusEn: 'Step ② Keep off rim' },
            { labelZh: '溫和中心補水至總重 225g', labelEn: 'Top up smoothly to 225g', weightStart: 135, weightEnd: 225, secStart: 80, secEnd: 105, statusZh: '步驟 ③ 補水至 225g', statusEn: 'Step ③ Finish to 225g' }
          ]
        },
        {
          id: 'po-5',
          num: '05',
          img: './assets/brew-school/po-5.webp?v=1',
          timeZh: '1:45–2:30 · 完成',
          timeEn: '1:45–2:30 · Finish',
          titleZh: '等表面滴完移開濾杯，搖勻下壺再倒杯',
          titleEn: 'Wait for drawdown, remove dripper & swirl carafe',
          descZh: '當濾杯內水位降到接近粉床（約 2:20–2:35）即可移開濾杯；倒杯前輕輕畫圓搖勻下壺，讓前後段濃淡融合一致。',
          descEn: 'Once water drains to the coffee bed (~2:20–2:35), lift the dripper off. Gently swirl the carafe before pouring so layers blend evenly.',
          tipZh: '成功指標：剩下的粉床像平緩的小沙洲、沒有明顯掛壁，喝起來甜感圓潤不澀口！',
          tipEn: 'Success cue: A flat, even coffee bed with minimal grounds stuck high on the walls means balanced extraction.',
          phases: [
            { labelZh: '約 2:30 滴完，移開 V60 濾杯', labelEn: 'Lift dripper around 2:30', weightStart: 225, weightEnd: 225, secStart: 105, secEnd: 150, statusZh: '步驟 ① 滴完移開濾杯', statusEn: 'Step ① Lift dripper' },
            { labelZh: '檢查粉床：平整均勻不掛壁', labelEn: 'Check flat, even coffee bed', weightStart: 225, weightEnd: 225, secStart: 150, secEnd: 150, statusZh: '步驟 ② 確認平整粉床', statusEn: 'Step ② Flat bed check' },
            { labelZh: '輕搖下壺融合濃淡，倒杯享用', labelEn: 'Swirl carafe gently & serve', weightStart: 225, weightEnd: 225, secStart: 150, secEnd: 150, statusZh: '步驟 ③ 搖勻倒杯享用', statusEn: 'Step ③ Swirl & serve' }
          ]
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
          img: './assets/brew-school/ap-1.webp?v=2',
          timeZh: '倒立組裝',
          timeEn: 'Invert',
          titleZh: '活塞朝下倒立站穩，膠圈務必插過刻度「4」',
          titleEn: 'Stand plunger upside-down & seat past mark 4',
          descZh: '將活塞底座穩穩立在桌面，再把外筒倒扣套上去，確認黑色橡膠圈至少插入超過刻度「4」（約 1.5–2 公分），開口朝上準備加粉。',
          descEn: 'Stand the plunger base firmly on the counter and slide the chamber upside-down over it—seat the rubber seal past mark 4 (~1.5–2 cm) so it stays rock-solid.',
          tipZh: '安全第一：插太淺很容易在注水或翻轉時滑開噴濺！一定要確實插超過刻度 4 才穩。',
          tipEn: 'Safety first: Seating too shallow risks slipping during pouring or flipping—always seat past mark 4.',
          phases: [
            { labelZh: '活塞底座平穩立在桌上', labelEn: 'Stand plunger flat on table', weightStart: null, weightEnd: null, secStart: null, secEnd: null, statusZh: '步驟 ① 活塞倒立站穩', statusEn: 'Step ① Stand plunger' },
            { labelZh: '雙手將外筒倒扣下壓套入', labelEn: 'Slide chamber down over seal', weightStart: null, weightEnd: null, secStart: null, secEnd: null, statusZh: '步驟 ② 外筒倒扣套上', statusEn: 'Step ② Slide chamber' },
            { labelZh: '確認黑膠圈插過刻度「4」', labelEn: 'Verify seal sits past mark 4', weightStart: null, weightEnd: null, secStart: null, secEnd: null, statusZh: '步驟 ③ 卡過刻度 4 才穩', statusEn: 'Step ③ Past mark 4!' }
          ]
        },
        {
          id: 'ap-2',
          num: '02',
          img: './assets/brew-school/ap-2.webp?v=2',
          timeZh: '0:00–0:30 · +200g',
          timeEn: '0:00–0:30 · +200g',
          titleZh: '倒粉注滿 200g 熱水（88°C）並輕柔攪拌 5 下',
          titleEn: 'Add 16g coffee, pour 200g (88°C) & stir 5 times',
          descZh: '倒入 16g 中細研磨咖啡粉，按下計時注入 200g、88°C 熱水（留約 1 公分頂部空間），拿攪拌棒前後輕劃 5 下把結塊打散。',
          descEn: 'Add 16g medium-fine grounds, start timer, pour 200g of 88°C water (leaving ~1 cm headroom), and gently stir back-and-forth 5 times.',
          tipZh: '反壓優點：底部完全由活塞密封、一滴都不會提早漏出，每顆粉都能完整浸泡！',
          tipEn: 'Why inverted: Zero premature dripping—the plunger seals the bottom so every grain steeps evenly.',
          phases: [
            { labelZh: '倒入 16g 粉並歸零按計時', labelEn: 'Add 16g coffee & tare scale', weightStart: 0, weightEnd: 0, secStart: 0, secEnd: 0, statusZh: '步驟 ① 加 16g 粉歸零', statusEn: 'Step ① Add 16g & tare' },
            { labelZh: '注滿 200g 熱水（底部零漏水）', labelEn: 'Pour 200g hot water (zero drip)', weightStart: 0, weightEnd: 200, secStart: 0, secEnd: 20, statusZh: '步驟 ② 注水至 200g', statusEn: 'Step ② Pour to 200g' },
            { labelZh: '攪拌棒前後輕劃 5 下打散粉塊', labelEn: 'Stir gently back & forth 5×', weightStart: 200, weightEnd: 200, secStart: 20, secEnd: 30, statusZh: '步驟 ③ 前後輕拌 5 下', statusEn: 'Step ③ Stir 5 times' }
          ]
        },
        {
          id: 'ap-3',
          num: '03',
          img: './assets/brew-school/ap-3.webp?v=2',
          timeZh: '0:30–1:15 · 浸泡',
          timeEn: '0:30–1:15 · Steep',
          titleZh: '靜置浸泡 45 秒，同時潤濕濾蓋裡的圓濾紙',
          titleEn: 'Steep 45s while wetting the filter in the cap',
          descZh: '讓咖啡在筒內安靜浸泡至 1:15；趁這段時間把一張圓濾紙放進黑色濾蓋，用少量熱水淋濕讓濾紙服貼黏住。',
          descEn: 'Let the coffee steep calmly until 1:15. Meanwhile, place a round paper filter in the cap and wet it so it clings tightly.',
          tipZh: '小技巧：先潤濕濾紙不但能去紙味，等一下反扣鎖蓋時濾紙才不會脫落滑開！',
          tipEn: 'Pro tip: Wetting the paper removes papery taste and keeps it stuck inside the cap when you invert it.',
          phases: [
            { labelZh: '左側外筒靜置浸泡 45 秒', labelEn: 'Let coffee steep calmly 45s', weightStart: 200, weightEnd: 200, secStart: 30, secEnd: 50, statusZh: '步驟 ① 靜置浸泡計時', statusEn: 'Step ① Steeping 45s' },
            { labelZh: '圓濾紙放入黑濾蓋並淋熱水', labelEn: 'Wet paper filter inside cap', weightStart: 200, weightEnd: 200, secStart: 50, secEnd: 65, statusZh: '步驟 ② 淋濕濾紙去紙味', statusEn: 'Step ② Wet filter in cap' },
            { labelZh: '濾紙緊黏不脫落，等至 1:15', labelEn: 'Paper clings flat, wait to 1:15', weightStart: 200, weightEnd: 200, secStart: 65, secEnd: 75, statusZh: '步驟 ③ 準備鎖蓋翻轉', statusEn: 'Step ③ Ready to lock cap' }
          ]
        },
        {
          id: 'ap-4',
          num: '04',
          img: './assets/brew-school/ap-4.webp?v=1',
          timeZh: '1:15 · 翻轉',
          timeEn: '1:15 · Flip',
          titleZh: '鎖緊濾蓋、微壓排氣，倒扣杯子一起 180° 翻正',
          titleEn: 'Lock cap, expel air & flip 180° onto your mug',
          descZh: '先將濕濾蓋旋緊卡死；可輕推筒身排掉頂部多餘空氣，接著把馬克杯倒扣在濾蓋上，雙手穩穩夾住杯與活塞一起 180° 翻正落地！',
          descEn: 'Twist the wet filter cap firmly until locked, gently press out excess air, place your mug upside-down on top, grip both tightly, and flip 180° onto the counter.',
          tipZh: '避雷：翻轉時「一手扶穩馬克杯＋外筒、一手托住活塞」，不要只抓外筒以免兩節分離！',
          tipEn: 'Avoid: Grip both mug+chamber and plunger together as one unit when flipping so the seal never pulls apart.',
          phases: [
            { labelZh: '將濕濾蓋旋緊卡死（可微推排氣）', labelEn: 'Twist wet cap tight & expel air', weightStart: 200, weightEnd: 200, secStart: 75, secEnd: 75, statusZh: '步驟 ① 濾蓋鎖死排氣', statusEn: 'Step ① Lock cap tight' },
            { labelZh: '馬克杯倒扣蓋上，雙手上下夾穩', labelEn: 'Invert mug on cap, grip both ends', weightStart: 200, weightEnd: 200, secStart: 75, secEnd: 75, statusZh: '步驟 ② 倒扣杯＋雙手夾穩', statusEn: 'Step ② Grip mug + base' },
            { labelZh: '雙手合抱一口氣 180° 翻正落地', labelEn: 'Flip 180° upright in one motion', weightStart: 200, weightEnd: 200, secStart: 75, secEnd: 75, statusZh: '步驟 ③ 180° 翻正落地', statusEn: 'Step ③ Flip 180° upright' }
          ]
        },
        {
          id: 'ap-5',
          num: '05',
          img: './assets/brew-school/ap-5.webp?v=1',
          timeZh: '1:15–1:45 · 下壓',
          timeEn: '1:15–1:45 · Press',
          titleZh: '雙手穩定下壓 30 秒，聽到「嘶嘶聲」立刻停手！',
          titleEn: 'Press steadily for 30s — stop at the hiss!',
          descZh: '翻正後稍等 3 秒讓咖啡粉沉降，再將雙掌疊放活塞頂部花 25–30 秒勻速壓下；聽到空氣「嘶—」聲時立刻停手。',
          descEn: 'Pause 3s after flipping so grounds settle, then stack palms on the plunger and press smoothly over 25–30s. Stop at the first air hiss.',
          tipZh: '避雷：別硬把最後一段泡沫壓乾，那段最容易擠出苦澀雜味；若覺得濃可補 20–30ml 熱水。',
          tipEn: 'Avoid: Stop right at the hiss to skip harsh bitterness. Add 20–30ml hot water if you prefer a lighter cup.',
          phases: [
            { labelZh: '雙掌交疊活塞頂部，勻速下壓', labelEn: 'Stack palms, press gently down', weightStart: 200, weightEnd: 200, secStart: 75, secEnd: 87, statusZh: '步驟 ① 勻速穩定下壓', statusEn: 'Step ① Steady downward press' },
            { labelZh: '觀察咖啡清澈流入杯中（約 30 秒）', labelEn: 'Steady amber flow (~30s total)', weightStart: 200, weightEnd: 200, secStart: 87, secEnd: 100, statusZh: '步驟 ② 30 秒順暢萃取', statusEn: 'Step ② Smooth extraction' },
            { labelZh: '聽到空氣「嘶嘶聲」立刻停手！', labelEn: 'Hear the hiss? Stop right away!', weightStart: 200, weightEnd: 200, secStart: 100, secEnd: 105, statusZh: '步驟 ③ 嘶嘶聲立刻停手', statusEn: 'Step ③ Stop at the hiss!' }
          ]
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

  function badgePin(x, y, text, opts = {}) {
    const {
      anchor = 'middle',
      danger = false,
      dotX = null,
      dotY = null,
      width = null
    } = opts;
    const isAsciiOnly = !/[^\x00-\x7f]/.test(text);
    const estW = width || Math.max(96, Math.min(280, Math.round(text.length * (isAsciiOnly ? 9.5 : 16.5) + 34)));
    const h = 34;
    const rx = anchor === 'start' ? x : (anchor === 'end' ? x - estW : x - estW / 2);
    const ry = y - h / 2;
    const bg = danger ? 'rgba(180, 40, 32, 0.94)' : 'rgba(26, 22, 18, 0.90)';
    const stroke = danger ? '#FFB4AB' : '#E39A64';
    const dotColor = danger ? '#FFDAD6' : '#F2A365';
    const stem = (dotX !== null && dotY !== null)
      ? `<line x1="${x}" y1="${y}" x2="${dotX}" y2="${dotY}" stroke="${stroke}" stroke-width="2.4" stroke-dasharray="4 3"/>
         <circle cx="${dotX}" cy="${dotY}" r="9" fill="${dotColor}" opacity="0.28" class="bs-anim bs-anim-ring-pulse"/>
         <circle cx="${dotX}" cy="${dotY}" r="4.5" fill="${dotColor}" stroke="#1A1612" stroke-width="1.6"/>`
      : '';
    return `${stem}
      <g class="bs-pin">
        <rect x="${rx}" y="${ry}" width="${estW}" height="${h}" rx="17" fill="${bg}" stroke="${stroke}" stroke-width="1.6"/>
        <circle cx="${rx + 15}" cy="${y}" r="4" fill="${dotColor}"/>
        <text x="${rx + 26}" y="${y + 5}" fill="#FAF6EE" font-size="14.5" font-weight="700" font-family="var(--font-sans, 'Noto Sans TC', sans-serif)">${text}</text>
      </g>`;
  }

  function getStepSvg(stepId, en = false) {
    // 960x540 transparent SVG annotation & directional-motion overlay precisely aligned over each 16:9 editorial illustration.
    // Divided into 3 sequential phase layers (data-phase-idx="0|1|2") so only ONE clear action animates at a time!
    switch (stepId) {
      case 'po-1':
        return `
          <svg viewBox="0 0 960 540" class="bs-overlay-svg" role="img" aria-label="${en ? 'Pour-over prep visual guide' : '手沖準備分鏡標示'}">
            <defs>
              <marker id="bsArr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0,1 L9,5 L0,9 Z" fill="#D96B27"/>
              </marker>
              <marker id="bsArrRed" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0,1 L9,5 L0,9 Z" fill="#D63E32"/>
              </marker>
            </defs>
            <!-- Phase 0: Fold filter seam -->
            <g class="bs-phase-layer" data-phase-idx="0">
              <path d="M352 240 L414 148" stroke="#D96B27" stroke-width="4" stroke-dasharray="8 6" class="bs-anim bs-anim-flow"/>
              <path d="M335 162 Q382 146 408 188" fill="none" stroke="#D96B27" stroke-width="3.5" marker-end="url(#bsArr)" class="bs-anim bs-anim-nudge"/>
              ${badgePin(168, 92, en ? '① Fold seam flat' : '① 沿壓線反折濾紙', { dotX: 378, dotY: 196 })}
            </g>
            <!-- Phase 1: Seat filter in V60 on scale -->
            <g class="bs-phase-layer" data-phase-idx="1">
              <path d="M405 155 Q468 122 505 186" fill="none" stroke="#D96B27" stroke-width="4" stroke-dasharray="8 5" marker-end="url(#bsArr)" class="bs-anim bs-anim-flow"/>
              <ellipse cx="508" cy="212" rx="76" ry="32" fill="none" stroke="#D96B27" stroke-width="3" stroke-dasharray="8 6" class="bs-anim bs-anim-pulse"/>
              ${badgePin(535, 86, en ? '② Place in V60 cone' : '② 放入濾杯貼緊杯壁', { dotX: 508, dotY: 196 })}
            </g>
            <!-- Phase 2: Weigh 15g medium-fine grounds -->
            <g class="bs-phase-layer" data-phase-idx="2">
              <ellipse cx="722" cy="402" rx="78" ry="44" fill="none" stroke="#D96B27" stroke-width="3.2" stroke-dasharray="8 5" class="bs-anim bs-anim-pulse"/>
              ${badgePin(748, 294, en ? '③ 15g · Fine sugar grind' : '③ 秤 15g · 細二砂粗細', { dotX: 722, dotY: 382 })}
            </g>
          </svg>`;

      case 'po-2':
        return `
          <svg viewBox="0 0 960 540" class="bs-overlay-svg" role="img" aria-label="${en ? 'Filter rinse visual guide' : '溫杯潤紙分鏡標示'}">
            <defs>
              <marker id="bsArr2" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0,1 L9,5 L0,9 Z" fill="#D96B27"/>
              </marker>
              <marker id="bsArrRed2" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0,1 L9,5 L0,9 Z" fill="#D63E32"/>
              </marker>
            </defs>
            <!-- Phase 0: Pour hot water in circle -->
            <g class="bs-phase-layer" data-phase-idx="0">
              <path d="M432 158 Q405 182 396 220" fill="none" stroke="#2D8CC9" stroke-width="4.5" stroke-dasharray="9 6" class="bs-anim bs-anim-flow"/>
              <ellipse cx="372" cy="212" rx="76" ry="20" fill="none" stroke="#2D8CC9" stroke-width="3" stroke-dasharray="7 5" class="bs-anim bs-anim-flow"/>
              ${badgePin(205, 118, en ? '① Wet entire filter' : '① 熱水繞圈淋濕濾紙', { dotX: 372, dotY: 205 })}
            </g>
            <!-- Phase 1: Paper clings & warms carafe -->
            <g class="bs-phase-layer" data-phase-idx="1">
              <path d="M372 325 L372 415" stroke="#2D8CC9" stroke-width="3.6" stroke-dasharray="7 6" class="bs-anim bs-anim-flow"/>
              <ellipse cx="372" cy="272" rx="64" ry="52" fill="none" stroke="#D96B27" stroke-width="3" stroke-dasharray="8 5" class="bs-anim bs-anim-pulse"/>
              ${badgePin(178, 272, en ? '② Preheat & remove paper taste' : '② 去紙味兼溫熱下壺', { dotX: 325, dotY: 272 })}
            </g>
            <!-- Phase 2: Discard rinse water! -->
            <g class="bs-phase-layer" data-phase-idx="2">
              <ellipse cx="372" cy="445" rx="88" ry="30" fill="rgba(214,62,50,0.14)" stroke="#D63E32" stroke-width="3.2" stroke-dasharray="8 5" class="bs-anim bs-anim-pulse"/>
              <path d="M466 445 Q525 445 552 406" fill="none" stroke="#D63E32" stroke-width="4" marker-end="url(#bsArrRed2)" class="bs-anim bs-anim-nudge"/>
              ${badgePin(718, 396, en ? '③ Discard rinse water!' : '③ 記得倒掉這壺廢水！', { danger: true, dotX: 454, dotY: 445 })}
            </g>
          </svg>`;

      case 'po-3':
        return `
          <svg viewBox="0 0 960 540" class="bs-overlay-svg" role="img" aria-label="${en ? 'Bloom visual guide' : '悶蒸膨脹分鏡標示'}">
            <!-- Phase 0: Gentle 40g pour -->
            <g class="bs-phase-layer" data-phase-idx="0">
              <path d="M498 118 Q480 144 474 180" fill="none" stroke="#2D8CC9" stroke-width="4.5" stroke-dasharray="9 6" class="bs-anim bs-anim-flow"/>
              ${badgePin(220, 118, en ? '① Pour 40g gently (0:00–0:10)' : '① 中心輕注 40g（0:00–0:10）', { dotX: 476, dotY: 168 })}
            </g>
            <!-- Phase 1: Coffee dome puffs & degasses -->
            <g class="bs-phase-layer" data-phase-idx="1">
              <ellipse cx="462" cy="186" rx="76" ry="28" fill="rgba(217,107,39,0.16)" stroke="#D96B27" stroke-width="3.2" class="bs-anim bs-anim-ring-pulse"/>
              <circle cx="436" cy="168" r="7" fill="none" stroke="#F2A365" stroke-width="2.5" class="bs-anim bs-anim-bubble bs-d1"/>
              <circle cx="468" cy="160" r="9" fill="none" stroke="#F2A365" stroke-width="2.5" class="bs-anim bs-anim-bubble bs-d2"/>
              <circle cx="496" cy="172" r="6" fill="none" stroke="#F2A365" stroke-width="2.5" class="bs-anim bs-anim-bubble bs-d3"/>
              ${badgePin(205, 198, en ? '② Stop water · CO₂ dome swells' : '② 停水靜置 · 粉層鼓起冒泡', { dotX: 400, dotY: 186 })}
            </g>
            <!-- Phase 2: Wait to 0:40, first drops fall -->
            <g class="bs-phase-layer" data-phase-idx="2">
              <circle cx="465" cy="342" r="5" fill="#D96B27" class="bs-anim bs-anim-drip"/>
              <rect x="444" y="454" width="96" height="34" rx="6" fill="none" stroke="#D96B27" stroke-width="3" class="bs-anim bs-anim-pulse"/>
              ${badgePin(742, 434, en ? '③ Hold to 0:40 · 40g on scale' : '③ 等到 0:40 · 秤面停在 40g', { dotX: 540, dotY: 468 })}
            </g>
          </svg>`;

      case 'po-4':
        return `
          <svg viewBox="0 0 960 540" class="bs-overlay-svg" role="img" aria-label="${en ? 'Concentric spiral pour visual guide' : '分段畫圓注水分鏡標示'}">
            <!-- Phase 0: Center spiral to 135g -->
            <g class="bs-phase-layer" data-phase-idx="0">
              <path d="M510 154 Q498 182 496 226" fill="none" stroke="#2D8CC9" stroke-width="4.5" stroke-dasharray="9 6" class="bs-anim bs-anim-flow"/>
              <g transform="translate(496, 224)">
                <path d="M 0 0 C 10 -6, 24 -2, 18 8 C 10 18, -22 14, -26 2 C -30 -10, -4 -20, 22 -14 C 44 -8, 44 14, 18 22"
                      fill="none" stroke="#F2A365" stroke-width="3.6" stroke-linecap="round" stroke-dasharray="220" class="bs-anim bs-anim-spiral"/>
                <circle cx="0" cy="0" r="6" fill="#FF8C3B" stroke="#1A1612" stroke-width="1.8" class="bs-anim bs-anim-orbit"/>
              </g>
              ${badgePin(222, 146, en ? '① Top: center spiral → 135g' : '① 中心畫「の」字注至 135g', { dotX: 464, dotY: 218 })}
            </g>
            <!-- Phase 1: Avoid white paper edge! -->
            <g class="bs-phase-layer" data-phase-idx="1">
              <ellipse cx="496" cy="224" rx="84" ry="34" fill="none" stroke="#D63E32" stroke-width="3.6" stroke-dasharray="10 6" class="bs-anim bs-anim-pulse"/>
              <ellipse cx="496" cy="224" rx="44" ry="18" fill="rgba(217,107,39,0.18)" stroke="#38A169" stroke-width="2.6"/>
              ${badgePin(216, 232, en ? '② Never pour on paper wall!' : '② 紅圈警戒：勿沖白紙邊！', { danger: true, dotX: 416, dotY: 224 })}
            </g>
            <!-- Phase 2: Top up to 225g -->
            <g class="bs-phase-layer" data-phase-idx="2">
              <path d="M494 342 L494 402" stroke="#D96B27" stroke-width="4" stroke-dasharray="7 5" class="bs-anim bs-anim-flow"/>
              <ellipse cx="495" cy="404" rx="64" ry="22" fill="none" stroke="#D96B27" stroke-width="3" class="bs-anim bs-anim-pulse"/>
              ${badgePin(758, 398, en ? '③ Smooth pour to 225g (1:45)' : '③ 繞圓補水至 225g（1:45）', { dotX: 562, dotY: 404 })}
            </g>
          </svg>`;

      case 'po-5':
        return `
          <svg viewBox="0 0 960 540" class="bs-overlay-svg" role="img" aria-label="${en ? 'Flat coffee bed and swirl visual guide' : '平整粉床與搖勻下壺分鏡標示'}">
            <defs>
              <marker id="bsArr5" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0,1 L9,5 L0,9 Z" fill="#D96B27"/>
              </marker>
            </defs>
            <!-- Phase 0: Lift dripper around 2:30 -->
            <g class="bs-phase-layer" data-phase-idx="0">
              <path d="M272 126 L272 82" stroke="#D96B27" stroke-width="4" marker-end="url(#bsArr5)" class="bs-anim bs-anim-nudge-up"/>
              ${badgePin(272, 54, en ? '① Lift dripper at ~2:30' : '① 表面滴完（約 2:30）移開濾杯')}
            </g>
            <!-- Phase 1: Check flat coffee bed -->
            <g class="bs-phase-layer" data-phase-idx="1">
              <ellipse cx="272" cy="222" rx="84" ry="28" fill="rgba(56,161,105,0.18)" stroke="#2F855A" stroke-width="3.5" class="bs-anim bs-anim-pulse"/>
              <line x1="200" y1="222" x2="344" y2="222" stroke="#2F855A" stroke-width="3" stroke-dasharray="6 4"/>
              ${badgePin(268, 466, en ? '② Flat bed = even extraction' : '② 粉床平整不掛壁＝萃取均勻', { dotX: 272, dotY: 248 })}
            </g>
            <!-- Phase 2: Swirl carafe gently & serve -->
            <g class="bs-phase-layer" data-phase-idx="2">
              <path d="M582 292 A 76 30 0 1 1 686 312" fill="none" stroke="#D96B27" stroke-width="4" stroke-dasharray="10 6" marker-end="url(#bsArr5)" class="bs-anim bs-anim-flow"/>
              ${badgePin(678, 88, en ? '③ Swirl carafe to blend & pour' : '③ 輕輕畫圓搖勻再倒杯享用', { dotX: 642, dotY: 280 })}
            </g>
          </svg>`;

      case 'ap-1':
        return `
          <svg viewBox="0 0 960 540" class="bs-overlay-svg" role="img" aria-label="${en ? 'Inverted AeroPress setup visual guide' : '愛樂壓反壓倒立組裝分鏡標示'}">
            <defs>
              <marker id="bsArrAp1" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0,1 L9,5 L0,9 Z" fill="#D96B27"/>
              </marker>
            </defs>
            <!-- Phase 0: Stand plunger firmly on counter -->
            <g class="bs-phase-layer" data-phase-idx="0">
              <ellipse cx="410" cy="456" rx="88" ry="26" fill="rgba(217,107,39,0.16)" stroke="#D96B27" stroke-width="3.2" stroke-dasharray="8 5" class="bs-anim bs-anim-pulse"/>
              ${badgePin(172, 434, en ? '① Stand plunger flat on counter' : '① 活塞底座平穩倒立桌上', { dotX: 334, dotY: 454 })}
            </g>
            <!-- Phase 1: Slide chamber upside-down (hex flange UP) onto seal -->
            <g class="bs-phase-layer" data-phase-idx="1">
              <path d="M294 114 L294 186" stroke="#D96B27" stroke-width="4.2" marker-end="url(#bsArrAp1)" class="bs-anim bs-anim-nudge-down"/>
              <path d="M526 114 L526 186" stroke="#D96B27" stroke-width="4.2" marker-end="url(#bsArrAp1)" class="bs-anim bs-anim-nudge-down"/>
              <ellipse cx="410" cy="96" rx="86" ry="24" fill="none" stroke="#D96B27" stroke-width="3" stroke-dasharray="8 5" class="bs-anim bs-anim-pulse"/>
              ${badgePin(748, 102, en ? '② Hex flange UP · open mouth' : '② 六角底座朝上開口（套入外筒）', { dotX: 496, dotY: 96 })}
            </g>
            <!-- Phase 2: Rubber seal seated past mark 4! -->
            <g class="bs-phase-layer" data-phase-idx="2">
              <line x1="332" y1="274" x2="488" y2="274" stroke="#D63E32" stroke-width="3.6" stroke-dasharray="8 5" class="bs-anim bs-anim-pulse"/>
              <rect x="350" y="246" width="120" height="58" rx="8" fill="rgba(214,62,50,0.14)" stroke="#D63E32" stroke-width="3" class="bs-anim bs-anim-pulse"/>
              ${badgePin(746, 264, en ? '③ Must seat past mark 4 (~2 cm)' : '③ 膠圈務必插過刻度 4 才穩！', { danger: true, dotX: 472, dotY: 274 })}
            </g>
          </svg>`;

      case 'ap-2':
        return `
          <svg viewBox="0 0 960 540" class="bs-overlay-svg" role="img" aria-label="${en ? 'Inverted AeroPress pour and stir visual guide' : '愛樂壓反壓注水與攪拌分鏡標示'}">
            <defs>
              <marker id="bsArrAp2" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0,1 L9,5 L0,9 Z" fill="#D96B27"/>
              </marker>
            </defs>
            <!-- Phase 0: Add 16g grounds & tare on scale -->
            <g class="bs-phase-layer" data-phase-idx="0">
              <ellipse cx="498" cy="172" rx="68" ry="20" fill="rgba(217,107,39,0.16)" stroke="#D96B27" stroke-width="3" class="bs-anim bs-anim-pulse"/>
              <rect x="436" y="458" width="124" height="36" rx="6" fill="none" stroke="#D96B27" stroke-width="3" class="bs-anim bs-anim-pulse"/>
              ${badgePin(204, 152, en ? '① Add 16g grounds & tare' : '① 倒入 16g 粉、電子秤歸零', { dotX: 432, dotY: 172 })}
            </g>
            <!-- Phase 1: Pour 200g hot water (zero drip) -->
            <g class="bs-phase-layer" data-phase-idx="1">
              <path d="M554 110 Q514 134 504 196" fill="none" stroke="#2D8CC9" stroke-width="4.5" stroke-dasharray="9 6" class="bs-anim bs-anim-flow"/>
              <rect x="446" y="294" width="104" height="34" rx="6" fill="rgba(56,161,105,0.18)" stroke="#2F855A" stroke-width="2.8" class="bs-anim bs-anim-pulse"/>
              ${badgePin(766, 312, en ? '② Pour 200g · Zero dripping' : '② 注滿 200g · 底部密封不漏水', { dotX: 552, dotY: 312 })}
            </g>
            <!-- Phase 2: Stir 5 times gently -->
            <g class="bs-phase-layer" data-phase-idx="2">
              <path d="M366 302 Q396 196 462 162" fill="none" stroke="#D96B27" stroke-width="4" stroke-dasharray="8 5" marker-end="url(#bsArrAp2)" class="bs-anim bs-anim-flow"/>
              <path d="M466 144 L530 144" stroke="#D96B27" stroke-width="4" marker-start="url(#bsArrAp2)" marker-end="url(#bsArrAp2)" class="bs-anim bs-anim-stir"/>
              ${badgePin(202, 232, en ? '③ Stir back & forth 5 times' : '③ 攪拌棒前後輕劃 5 下', { dotX: 356, dotY: 332 })}
            </g>
          </svg>`;

      case 'ap-3':
        return `
          <svg viewBox="0 0 960 540" class="bs-overlay-svg" role="img" aria-label="${en ? 'Inverted steep and wet filter visual guide' : '反壓浸泡與濾蓋潤紙分鏡標示'}">
            <!-- Phase 0: Steep 45s calmly on left -->
            <g class="bs-phase-layer" data-phase-idx="0">
              <g transform="translate(122, 195)">
                <circle cx="0" cy="0" r="46" fill="rgba(26,22,18,0.88)" stroke="#E39A64" stroke-width="2.4"/>
                <circle cx="0" cy="0" r="37" fill="none" stroke="#F2A365" stroke-width="4.5" stroke-dasharray="232" stroke-linecap="round" transform="rotate(-90)" class="bs-anim bs-anim-ring-lg"/>
                <text x="0" y="6" text-anchor="middle" fill="#FAF6EE" font-size="18" font-weight="700" font-family="var(--font-mono)">45s</text>
              </g>
              ${badgePin(268, 52, en ? '① Steep calmly for 45s' : '① 外筒靜置浸泡 45 秒', { dotX: 298, dotY: 112 })}
            </g>
            <!-- Phase 1: Wet round paper filter in cap -->
            <g class="bs-phase-layer" data-phase-idx="1">
              <path d="M694 252 Q674 292 666 336" fill="none" stroke="#2D8CC9" stroke-width="4.5" stroke-dasharray="9 6" class="bs-anim bs-anim-flow"/>
              <ellipse cx="662" cy="346" rx="64" ry="30" fill="none" stroke="#2D8CC9" stroke-width="3.2" stroke-dasharray="8 5" class="bs-anim bs-anim-pulse"/>
              ${badgePin(766, 464, en ? '② Wet paper inside black cap' : '② 圓濾紙放進濾蓋淋濕', { dotX: 682, dotY: 370 })}
            </g>
            <!-- Phase 2: Wet paper clings flat so it won't slip on flip -->
            <g class="bs-phase-layer" data-phase-idx="2">
              <ellipse cx="662" cy="346" rx="54" ry="24" fill="rgba(56,161,105,0.22)" stroke="#2F855A" stroke-width="3.5" class="bs-anim bs-anim-pulse"/>
              ${badgePin(532, 476, en ? '③ Wet paper sticks flat for flipping' : '③ 沾濕服貼，等一下倒扣不掉紙！', { dotX: 642, dotY: 368 })}
            </g>
          </svg>`;

      case 'ap-4':
        return `
          <svg viewBox="0 0 960 540" class="bs-overlay-svg" role="img" aria-label="${en ? 'Lock cap, invert mug and flip 180 degrees visual guide' : '鎖蓋倒扣馬克杯 180 度翻轉分鏡標示'}">
            <defs>
              <marker id="bsArrAp4" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,1 L9,5 L0,9 Z" fill="#D96B27"/>
              </marker>
            </defs>
            <!-- Phase 0: Lock filter cap tight & expel excess air -->
            <g class="bs-phase-layer" data-phase-idx="0">
              <ellipse cx="445" cy="212" rx="44" ry="82" transform="rotate(34 445 212)" fill="rgba(217,107,39,0.16)" stroke="#D96B27" stroke-width="3.5" stroke-dasharray="8 5" class="bs-anim bs-anim-pulse"/>
              ${badgePin(676, 98, en ? '① Twist wet cap tight & expel air' : '① 濕濾蓋旋緊卡死・微推排氣', { dotX: 472, dotY: 176 })}
            </g>
            <!-- Phase 1: Invert mug on top & sandwich with both hands -->
            <g class="bs-phase-layer" data-phase-idx="1">
              <circle cx="348" cy="176" r="78" fill="none" stroke="#D96B27" stroke-width="3.2" stroke-dasharray="8 5" class="bs-anim bs-anim-pulse"/>
              <circle cx="622" cy="346" r="76" fill="none" stroke="#D96B27" stroke-width="3.2" stroke-dasharray="8 5" class="bs-anim bs-anim-pulse"/>
              ${badgePin(202, 74, en ? '② Left: grip inverted mug' : '② 左手壓穩倒扣馬克杯', { dotX: 306, dotY: 132 })}
              ${badgePin(768, 464, en ? 'Right: hold chamber + plunger' : '右手一起托穩外筒＋活塞', { dotX: 668, dotY: 382 })}
            </g>
            <!-- Phase 2: Flip 180° upright onto counter in one smooth motion -->
            <g class="bs-phase-layer" data-phase-idx="2">
              <path d="M 272 268 A 195 195 0 0 0 492 462" fill="none" stroke="#D96B27" stroke-width="5.5" stroke-dasharray="14 8" marker-end="url(#bsArrAp4)" class="bs-anim bs-anim-flow"/>
              <path d="M 744 276 A 190 190 0 0 0 568 102" fill="none" stroke="#D96B27" stroke-width="5.5" stroke-dasharray="14 8" marker-end="url(#bsArrAp4)" class="bs-anim bs-anim-flow"/>
              ${badgePin(164, 434, en ? '③ Flip 180° onto counter!' : '③ 雙手夾穩一口氣 180° 翻正！', { dotX: 342, dotY: 404 })}
            </g>
          </svg>`;

      case 'ap-5':
      default:
        return `
          <svg viewBox="0 0 960 540" class="bs-overlay-svg" role="img" aria-label="${en ? 'Steady press and stop at hiss visual guide' : '穩定下壓與嘶嘶聲停手分鏡標示'}">
            <defs>
              <marker id="bsArrAp5" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0,1 L9,5 L0,9 Z" fill="#D96B27"/>
              </marker>
            </defs>
            <!-- Phase 0: Stack palms & press smoothly down -->
            <g class="bs-phase-layer" data-phase-idx="0">
              <path d="M396 132 L396 226" stroke="#D96B27" stroke-width="5" marker-end="url(#bsArrAp5)" class="bs-anim bs-anim-nudge-down"/>
              <path d="M604 132 L604 226" stroke="#D96B27" stroke-width="5" marker-end="url(#bsArrAp5)" class="bs-anim bs-anim-nudge-down"/>
              ${badgePin(216, 152, en ? '① Press gently straight down' : '① 雙掌交疊勻速垂直下壓', { dotX: 422, dotY: 146 })}
            </g>
            <!-- Phase 1: 30s smooth extraction into mug -->
            <g class="bs-phase-layer" data-phase-idx="1">
              <path d="M482 372 L482 436" stroke="#D96B27" stroke-width="4.5" stroke-dasharray="7 5" class="bs-anim bs-anim-flow"/>
              <path d="M518 372 L518 436" stroke="#D96B27" stroke-width="4.5" stroke-dasharray="7 5" class="bs-anim bs-anim-flow"/>
              <ellipse cx="500" cy="434" rx="58" ry="18" fill="none" stroke="#D96B27" stroke-width="3" class="bs-anim bs-anim-pulse"/>
              ${badgePin(760, 424, en ? '② Steady amber stream (~30s)' : '② 花 25–30 秒穩穩壓完', { dotX: 558, dotY: 430 })}
            </g>
            <!-- Phase 2: Stop immediately at the hiss! -->
            <g class="bs-phase-layer" data-phase-idx="2">
              <rect x="444" y="254" width="112" height="44" rx="8" fill="rgba(214,62,50,0.2)" stroke="#D63E32" stroke-width="3.4" class="bs-anim bs-anim-pulse"/>
              ${badgePin(752, 276, en ? '③ Hear the hiss? Stop now!' : '③ 聽到「嘶嘶聲」立刻停手！', { danger: true, dotX: 558, dotY: 276 })}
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
  const fmtClock = sec => {
    const s = Math.max(0, Math.round(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };

  if (!document.getElementById('coffeeBrewSchoolStyle')) {
    const st = document.createElement('style');
    st.id = 'coffeeBrewSchoolStyle';
    st.textContent = `
      dialog#coffeeBrewSchoolDialog {
        width: min(780px, calc(100vw - 20px)) !important;
        max-width: calc(100vw - 20px) !important;
        max-height: min(92vh, 880px);
        overflow: auto;
        padding: 0 20px 20px !important;
        border-radius: 12px !important;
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
        z-index: 5;
        background: var(--bg, #141210);
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        padding: 15px 0 11px;
        border-bottom: 1px solid var(--rule, rgba(255,255,255,.12));
      }
      .bs-head h2 {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 6px;
        margin: 0;
        min-width: 0;
        font-size: clamp(0.95rem, 3.8vw, 1.15rem);
        font-weight: 600;
        line-height: 1.3;
        color: var(--ink);
      }
      .bs-head-title {
        white-space: nowrap;
        display: inline-block;
      }
      .bs-head-sub {
        display: inline-block;
        white-space: nowrap;
        font-size: 0.76em;
        color: var(--ink-2);
        font-weight: 500;
        padding: 1px 7px;
        border-radius: 999px;
        border: 1px solid var(--rule);
        background: var(--surface);
      }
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
        padding: 10px;
        border-radius: 10px;
        border: 1px solid var(--rule-strong);
        background: var(--surface);
      }
      /* Top live scale & timer HUD */
      .bs-hud-bar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 8px;
      }
      .bs-stage-status {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 3px 10px;
        border-radius: 999px;
        border: 1px solid var(--accent-border);
        background: var(--accent-soft);
        font-size: 12px;
        font-weight: 600;
        color: var(--accent);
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
      .bs-scale-readout {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        padding: 3px 10px;
        border-radius: 7px;
        background: var(--surface-2, #1f1c19);
        color: var(--ink, #f3efe8);
        border: 1px solid var(--rule-strong, rgba(239, 234, 225, 0.24));
        font-family: var(--font-mono);
        font-size: 12.5px;
        font-weight: 600;
        letter-spacing: 0.02em;
      }
      .bs-scale-readout span.bs-val-accent { color: var(--accent, #c88a4b); }

      /* Tactile Japanese coffee magazine framed illustration plate */
      .bs-plate {
        position: relative;
        width: 100%;
        aspect-ratio: 16 / 9;
        max-height: min(44dvh, 410px);
        max-width: 100%;
        margin: 0 auto;
        border-radius: 8px;
        overflow: hidden;
        background: #FAF6EE;
        border: 1px solid rgba(28, 25, 21, 0.16);
        box-shadow: inset 0 0 0 1px rgba(255,255,255,0.45);
      }
      @media (min-width: 700px) and (max-height: 780px) {
        .bs-plate {
          width: auto;
          height: min(40dvh, 330px);
        }
      }
      @keyframes bsSlideNext {
        from { opacity: 0; transform: translateX(14px) scale(0.992); }
        to { opacity: 1; transform: translateX(0) scale(1); }
      }
      @keyframes bsSlidePrev {
        from { opacity: 0; transform: translateX(-14px) scale(0.992); }
        to { opacity: 1; transform: translateX(0) scale(1); }
      }
      @keyframes bsFadeIn {
        from { opacity: 0; transform: translateY(6px) scale(0.992); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .bs-enter-next { animation: bsSlideNext 240ms cubic-bezier(0.22, 1, 0.36, 1) both; }
      .bs-enter-prev { animation: bsSlidePrev 240ms cubic-bezier(0.22, 1, 0.36, 1) both; }
      .bs-enter-fade { animation: bsFadeIn 220ms cubic-bezier(0.22, 1, 0.36, 1) both; }
      .bs-plate-img {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        user-select: none;
        -webkit-user-drag: none;
      }
      .bs-overlay-svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        display: block;
        pointer-events: none;
      }
      .bs-phase-layer {
        opacity: 0;
        transform: translateY(5px);
        transition: opacity 260ms ease, transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
      }
      .bs-phase-layer.is-active {
        opacity: 1;
        transform: translateY(0);
      }
      .bs-stage-wrap.is-paused .bs-anim {
        animation-play-state: paused !important;
      }

      /* 3-phase clickable sequence strip (① → ② → ③) */
      .bs-phases-strip {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 6px;
        margin-top: 8px;
      }
      .bs-phase-btn {
        position: relative;
        overflow: hidden;
        margin: 0 !important;
        min-height: 44px !important;
        padding: 6px 8px 9px !important;
        border-radius: 7px !important;
        border: 1px solid var(--rule, rgba(239, 234, 225, 0.14)) !important;
        background: var(--surface-2, #1f1c19) !important;
        color: var(--ink-2, #c8c0b4) !important;
        opacity: 0.78;
        text-align: left;
        font-size: 12px !important;
        line-height: 1.35;
        display: flex;
        align-items: flex-start;
        gap: 5px;
        transition: opacity 0.16s ease, border-color 0.16s ease, background 0.16s ease;
      }
      .bs-phase-btn:hover {
        opacity: 1;
        border-color: var(--rule-strong) !important;
      }
      .bs-phase-btn[aria-current="true"] {
        opacity: 1;
        border: 1.5px solid var(--accent, #c88a4b) !important;
        background: var(--surface, #171513) !important;
        box-shadow: inset 0 0 0 1px var(--accent-border, rgba(200, 138, 75, 0.35));
        color: var(--ink, #f3efe8) !important;
        font-weight: 700 !important;
      }
      .bs-phase-num {
        font-family: var(--font-mono);
        font-weight: 700;
        color: var(--accent);
        flex-shrink: 0;
      }
      .bs-phase-fill {
        position: absolute;
        left: 0;
        bottom: 0;
        height: 3px;
        width: 0%;
        background: var(--accent);
        pointer-events: none;
      }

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
      .bs-faq-item { padding-top: 8px; }
      .bs-faq-q { font-size: 12.5px; font-weight: 700; color: var(--accent); line-height: 1.45; }
      .bs-faq-a { margin-top: 2px; font-size: 12.5px; color: var(--ink-2); line-height: 1.55; }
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

      /* Targeted motion cues (explicit durations + transform-box, zero calc() in shorthand) */
      @keyframes bsFlow { from { stroke-dashoffset: 60; } to { stroke-dashoffset: 0; } }
      @keyframes bsPulse { 0%,100% { opacity: .45; } 50% { opacity: 1; } }
      @keyframes bsRingPulse { 0% { transform: scale(0.7); opacity: .9; } 100% { transform: scale(1.7); opacity: 0; } }
      @keyframes bsNudge { 0%,100% { transform: translate(0, 0); } 50% { transform: translate(6px, 4px); } }
      @keyframes bsNudgeUp { 0%,100% { transform: translateY(4px); } 50% { transform: translateY(-8px); } }
      @keyframes bsNudgeDown { 0%,100% { transform: translateY(-6px); } 50% { transform: translateY(8px); } }
      @keyframes bsBubble { 0% { transform: translateY(8px) scale(.6); opacity: 0; } 45% { opacity: 1; } 100% { transform: translateY(-28px) scale(1.25); opacity: 0; } }
      @keyframes bsDrip { 0% { transform: translateY(0); opacity: 0; } 20% { opacity: 1; } 100% { transform: translateY(44px); opacity: 0; } }
      @keyframes bsSpiral { 0% { stroke-dashoffset: 220; } 80%,100% { stroke-dashoffset: 0; } }
      @keyframes bsOrbit {
        0% { transform: translate(0, 0); }
        16% { transform: translate(16px, -4px); }
        34% { transform: translate(14px, 12px); }
        52% { transform: translate(-22px, 8px); }
        70% { transform: translate(-18px, -14px); }
        86% { transform: translate(28px, -8px); }
        100% { transform: translate(0, 0); }
      }
      @keyframes bsStir { 0%,100% { transform: translateX(-14px); } 50% { transform: translateX(14px); } }
      @keyframes bsRingLg { 0% { stroke-dashoffset: 232; } 100% { stroke-dashoffset: 0; } }
      @keyframes bsLiveDot { 0%,100% { opacity: .35; transform: scale(.85); } 50% { opacity: 1; transform: scale(1.18); } }

      .bs-anim-flow { animation: bsFlow 1.1s linear infinite; }
      .bs-anim-pulse { animation: bsPulse 1.5s ease-in-out infinite; }
      .bs-anim-ring-pulse { transform-box: fill-box; transform-origin: center; animation: bsRingPulse 1.6s ease-out infinite; }
      .bs-anim-nudge { transform-box: fill-box; transform-origin: center; animation: bsNudge 1.4s ease-in-out infinite; }
      .bs-anim-nudge-up { transform-box: fill-box; transform-origin: center; animation: bsNudgeUp 1.3s ease-in-out infinite; }
      .bs-anim-nudge-down { transform-box: fill-box; transform-origin: center; animation: bsNudgeDown 1.3s ease-in-out infinite; }
      .bs-anim-bubble { transform-box: fill-box; transform-origin: center; animation: bsBubble 1.7s ease-out infinite; }
      .bs-anim-drip { transform-box: fill-box; transform-origin: center; animation: bsDrip 1.1s ease-in infinite; }
      .bs-anim-spiral { animation: bsSpiral 2.2s ease-in-out infinite; }
      .bs-anim-orbit { transform-box: fill-box; transform-origin: center; animation: bsOrbit 2.2s linear infinite; }
      .bs-anim-stir { transform-box: fill-box; transform-origin: center; animation: bsStir 1.1s ease-in-out infinite; }
      .bs-anim-ring-lg { animation: bsRingLg 2.4s linear infinite; }
      .bs-anim-live-dot { animation: bsLiveDot 1.3s ease-in-out infinite; }
      .bs-d1 { animation-delay: 0.1s; }
      .bs-d2 { animation-delay: 0.45s; }
      .bs-d3 { animation-delay: 0.8s; }

      .bs-stage-wrap.is-slow .bs-anim-flow { animation-duration: 2.2s; }
      .bs-stage-wrap.is-slow .bs-anim-pulse { animation-duration: 3.0s; }
      .bs-stage-wrap.is-slow .bs-anim-ring-pulse { animation-duration: 3.2s; }
      .bs-stage-wrap.is-slow .bs-anim-nudge { animation-duration: 2.8s; }
      .bs-stage-wrap.is-slow .bs-anim-nudge-up { animation-duration: 2.6s; }
      .bs-stage-wrap.is-slow .bs-anim-nudge-down { animation-duration: 2.6s; }
      .bs-stage-wrap.is-slow .bs-anim-bubble { animation-duration: 3.4s; }
      .bs-stage-wrap.is-slow .bs-anim-drip { animation-duration: 2.2s; }
      .bs-stage-wrap.is-slow .bs-anim-spiral { animation-duration: 4.4s; }
      .bs-stage-wrap.is-slow .bs-anim-orbit { animation-duration: 4.4s; }
      .bs-stage-wrap.is-slow .bs-anim-stir { animation-duration: 2.2s; }
      .bs-stage-wrap.is-slow .bs-anim-ring-lg { animation-duration: 4.8s; }

      @media (max-width: 600px) {
        .bs-course-tabs { grid-template-columns: 1fr; }
        .bs-phases-strip { grid-template-columns: 1fr; }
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
  let navDir = 0;

  // Sequenced storyboard timeline state
  const CYCLE_MS = 7800; // 2.6s per phase (5.2s per phase in 0.5x slow mode)
  let rafId = 0;
  let lastFrameTs = 0;
  let cyclePosMs = 0;
  let activePhaseIdx = -1;
  let domRefs = null;
  const preloaded = new Set();

  function preloadCourseImages(course) {
    if (!course || !Array.isArray(course.steps) || typeof Image === 'undefined') return;
    for (const s of course.steps) {
      if (s.img && !preloaded.has(s.img)) {
        preloaded.add(s.img);
        const im = new Image();
        im.src = s.img;
      }
    }
  }

  function stopTicker() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastFrameTs = 0;
  }

  function applyTimelineVisuals() {
    if (!domRefs || !domRefs.step) return;
    const en = isEn();
    const phases = domRefs.step.phases || [];
    const n = phases.length || 1;
    const progress = (cyclePosMs % CYCLE_MS) / CYCLE_MS;
    const exact = progress * n;
    const pIdx = Math.min(n - 1, Math.floor(exact));
    const localP = Math.max(0, Math.min(1, exact - pIdx));
    const curPhase = phases[pIdx];

    if (pIdx !== activePhaseIdx) {
      activePhaseIdx = pIdx;
      domRefs.layers.forEach(layer => {
        const idx = Number(layer.getAttribute('data-phase-idx'));
        layer.classList.toggle('is-active', idx === pIdx);
      });
      domRefs.phaseBtns.forEach((btn, i) => {
        btn.setAttribute('aria-current', i === pIdx ? 'true' : 'false');
      });
    }

    // Update phase progress fills cleanly (completed=100%, active=0..100%, future=0%)
    domRefs.phaseFills.forEach((fill, i) => {
      if (i < pIdx) fill.style.width = '100%';
      else if (i === pIdx) fill.style.width = `${(localP * 100).toFixed(1)}%`;
      else fill.style.width = '0%';
    });

    // Update status badge text
    if (domRefs.statusText && curPhase) {
      const baseStatus = en ? curPhase.statusEn : curPhase.statusZh;
      domRefs.statusText.textContent = paused
        ? `${L('已暫停', 'Paused')} · ${baseStatus}`
        : (slowMode ? `0.5× · ${baseStatus}` : baseStatus);
    }

    // Update live synchronized digital scale & timer HUD
    if (domRefs.scaleReadout && curPhase) {
      const parts = [];
      if (typeof curPhase.secStart === 'number' && typeof curPhase.secEnd === 'number') {
        const curSec = curPhase.secStart + (curPhase.secEnd - curPhase.secStart) * localP;
        parts.push(`<span><span style="opacity:.65;font-size:11px;font-weight:500;margin-right:4px;">${L('時間', 'TIME')}</span><span class="bs-val-accent">${fmtClock(curSec)}</span></span>`);
      }
      if (typeof curPhase.weightStart === 'number' && typeof curPhase.weightEnd === 'number') {
        const curW = Math.round(curPhase.weightStart + (curPhase.weightEnd - curPhase.weightStart) * localP);
        parts.push(`<span><span style="opacity:.65;font-size:11px;font-weight:500;margin-right:4px;">${L('秤重', 'WT')}</span><span class="bs-val-accent">${curW}g</span></span>`);
      }
      if (!parts.length) {
        parts.push(`<span>${esc(en ? domRefs.step.timeEn : domRefs.step.timeZh)}</span>`);
      }
      domRefs.scaleReadout.innerHTML = parts.join(' <span style="opacity:.45">|</span> ');
    }
  }

  function startTicker() {
    stopTicker();
    if (!dlg || !dlg.open) return;
    applyTimelineVisuals();
    const tick = ts => {
      if (!dlg || !dlg.open) {
        stopTicker();
        return;
      }
      if (!lastFrameTs) lastFrameTs = ts;
      const dt = Math.min(120, Math.max(0, ts - lastFrameTs));
      lastFrameTs = ts;
      if (!paused) {
        cyclePosMs = (cyclePosMs + dt * (slowMode ? 0.5 : 1)) % CYCLE_MS;
        applyTimelineVisuals();
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  function syncPlayButtons() {
    if (!domRefs) return;
    domRefs.stageWrap.classList.toggle('is-paused', paused);
    domRefs.stageWrap.classList.toggle('is-slow', slowMode);
    domRefs.playBtn.textContent = paused ? L('繼續播放', 'Play') : L('暫停', 'Pause');
    domRefs.slowBtn.setAttribute('aria-pressed', String(slowMode));
    domRefs.slowBtn.textContent = slowMode ? L('慢動作：開', 'Slow: ON') : L('0.5× 慢動作', '0.5× Slow');
    applyTimelineVisuals();
  }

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
      if (db.recipes.length >= 500) {
        if (typeof msg === 'function') msg(L('配方已達 500 筆上限，請先整理配方庫', 'Recipe limit (500) reached; please remove an unused recipe first'));
        return;
      }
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
      msg(L(`已載入「${course.recipePreset.name}」，可以直接按開始沖煮。`, `Loaded "${course.titleEn}" starter recipe — ready to brew.`));
    }
  }

  function render() {
    if (!dlg) return;
    stopTicker();
    const en = isEn();
    const course = COURSES[courseId] || COURSES.pourover;
    preloadCourseImages(course);
    const steps = course.steps;
    if (stepIdx < 0) stepIdx = 0;
    if (stepIdx >= steps.length) stepIdx = steps.length - 1;
    const cur = steps[stepIdx];
    cyclePosMs = 0;
    activePhaseIdx = -1;

    dlg.replaceChildren();

    const head = document.createElement('div');
    head.className = 'bs-head';
    head.innerHTML = `<h2><span class="bs-head-title">${L('新手沖煮教室', 'Beginner Brew School')}</span><span class="bs-head-sub">${L('圖解分鏡', 'Guided')}</span></h2>`;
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
        navDir = 0;
        paused = false;
        faqOpen = false;
        render();
      };
      tabs.append(b);
    }
    dlg.append(tabs);

    // Visual stage
    const stageWrap = document.createElement('div');
    stageWrap.className = 'bs-stage-wrap' + (paused ? ' is-paused' : '') + (slowMode ? ' is-slow' : '');

    // Live HUD bar (current phase + synchronized scale/timer)
    const hudBar = document.createElement('div');
    hudBar.className = 'bs-hud-bar';

    const statusBadge = document.createElement('div');
    statusBadge.className = 'bs-stage-status';
    const liveDot = document.createElement('span');
    liveDot.className = 'bs-live-dot bs-anim bs-anim-live-dot';
    liveDot.setAttribute('aria-hidden', 'true');
    const statusText = document.createElement('span');
    statusBadge.append(liveDot, statusText);

    const scaleReadout = document.createElement('div');
    scaleReadout.className = 'bs-scale-readout';
    scaleReadout.setAttribute('aria-live', 'off');

    hudBar.append(statusBadge, scaleReadout);

    // Framed Japanese editorial illustration + precision SVG phase overlay
    const enterCls = navDir > 0 ? 'bs-enter-next' : (navDir < 0 ? 'bs-enter-prev' : 'bs-enter-fade');
    navDir = 0;
    const plate = document.createElement('div');
    plate.className = 'bs-plate ' + enterCls;
    const img = document.createElement('img');
    img.className = 'bs-plate-img';
    img.src = cur.img;
    img.alt = en ? cur.titleEn : cur.titleZh;
    img.loading = 'eager';
    img.decoding = 'async';
    plate.append(img);

    const svgHolder = document.createElement('div');
    svgHolder.style.cssText = 'position:absolute;inset:0;pointer-events:none;';
    svgHolder.innerHTML = getStepSvg(cur.id, en);
    plate.append(svgHolder);

    // Touch swipe left/right on illustration plate to flip steps like magazine pages
    let swStartX = 0, swStartY = 0;
    plate.addEventListener('touchstart', e => {
      if (!e.touches || e.touches.length !== 1) return;
      swStartX = e.touches[0].clientX;
      swStartY = e.touches[0].clientY;
    }, { passive: true });
    plate.addEventListener('touchend', e => {
      if (!e.changedTouches || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - swStartX;
      const dy = e.changedTouches[0].clientY - swStartY;
      if (Math.abs(dx) < 46 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      if (dx < 0 && stepIdx < steps.length - 1) {
        navDir = 1;
        stepIdx++;
        render();
      } else if (dx > 0 && stepIdx > 0) {
        navDir = -1;
        stepIdx--;
        render();
      }
    }, { passive: true });

    // Clickable ① → ② → ③ sequential phase strip
    const phasesStrip = document.createElement('div');
    phasesStrip.className = 'bs-phases-strip';
    const circled = ['①', '②', '③'];
    const phaseBtns = [];
    const phaseFills = [];
    const phases = cur.phases || [];
    phases.forEach((ph, idx) => {
      const pb = document.createElement('button');
      pb.type = 'button';
      pb.className = 'bs-phase-btn';
      pb.setAttribute('aria-current', idx === 0 ? 'true' : 'false');
      const numEl = document.createElement('span');
      numEl.className = 'bs-phase-num';
      numEl.textContent = circled[idx] || String(idx + 1);
      const txtEl = document.createElement('span');
      txtEl.textContent = en ? ph.labelEn : ph.labelZh;
      const fillEl = document.createElement('span');
      fillEl.className = 'bs-phase-fill';
      pb.append(numEl, txtEl, fillEl);
      pb.onclick = () => {
        cyclePosMs = (idx / phases.length) * CYCLE_MS + 10;
        activePhaseIdx = -1;
        applyTimelineVisuals();
      };
      phasesStrip.append(pb);
      phaseBtns.push(pb);
      phaseFills.push(fillEl);
    });

    // Controls row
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
      dbBtn.onclick = () => { navDir = i > stepIdx ? 1 : (i < stepIdx ? -1 : 0); stepIdx = i; render(); };
      dots.append(dbBtn);
    });

    const playGroup = document.createElement('div');
    playGroup.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';
    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.style.cssText = 'margin:0;min-height:32px;padding:3px 10px;font-size:12px;';
    playBtn.onclick = () => { paused = !paused; syncPlayButtons(); };

    const slowBtn = document.createElement('button');
    slowBtn.type = 'button';
    slowBtn.style.cssText = 'margin:0;min-height:32px;padding:3px 10px;font-size:12px;';
    slowBtn.onclick = () => { slowMode = !slowMode; syncPlayButtons(); };

    const replayBtn = document.createElement('button');
    replayBtn.type = 'button';
    replayBtn.style.cssText = 'margin:0;min-height:32px;padding:3px 10px;font-size:12px;';
    replayBtn.textContent = L('重播', 'Replay');
    replayBtn.onclick = () => {
      paused = false;
      cyclePosMs = 0;
      activePhaseIdx = -1;
      syncPlayButtons();
    };

    playGroup.append(playBtn, slowBtn, replayBtn);
    ctrlRow.append(dots, playGroup);

    stageWrap.append(hudBar, plate, phasesStrip, ctrlRow);
    dlg.append(stageWrap);

    domRefs = {
      step: cur,
      stageWrap,
      statusText,
      scaleReadout,
      layers: Array.from(svgHolder.querySelectorAll('.bs-phase-layer')),
      phaseBtns,
      phaseFills,
      playBtn,
      slowBtn
    };
    syncPlayButtons();
    startTicker();

    // Step copy card
    const copyCard = document.createElement('div');
    copyCard.className = 'bs-copy-card ' + enterCls;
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
    prevBtn.onclick = () => { navDir = -1; stepIdx--; render(); };

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.style.cssText = 'margin:0;min-height:40px;padding:6px 12px;font-size:13px;';
    nextBtn.textContent = stepIdx === steps.length - 1 ? L('切換另一種沖法 →', 'Try other method →') : L('下一步 →', 'Next →');
    nextBtn.onclick = () => {
      if (stepIdx < steps.length - 1) { navDir = 1; stepIdx++; }
      else { navDir = 0; courseId = courseId === 'pourover' ? 'aeropress' : 'pourover'; stepIdx = 0; }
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
      dlg.addEventListener('close', stopTicker);
      document.body.append(dlg);
    }
    if (COURSES[initialCourse]) courseId = initialCourse;
    stepIdx = 0;
    paused = false;
    faqOpen = false;
    render();
    if (!dlg.open) dlg.showModal();
    startTicker();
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
        navDir = -1;
        stepIdx--;
        render();
      }
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      const steps = (COURSES[courseId] || COURSES.pourover).steps;
      if (stepIdx < steps.length - 1) {
        navDir = 1;
        stepIdx++;
        render();
      }
    } else if (e.key === ' ' || e.code === 'Space') {
      if (target && target.closest && target.closest('button, summary, a, input, select, textarea')) return;
      e.preventDefault();
      paused = !paused;
      syncPlayButtons();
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
