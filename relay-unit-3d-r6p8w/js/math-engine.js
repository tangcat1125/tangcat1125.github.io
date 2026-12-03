/**
 * Taiwan Elementary Unit Conversion Engine (Grades 3–6, 康軒／南一／翰林 108 課綱)
 * Progressive Difficulty: 初階 (Lv.1) -> 中階 (Lv.2) -> 進階 (Lv.3)
 *
 *  - Grade 3 (紙鈔與硬幣換算主力！):
 *      Lv.1 初階: 千元、五百元、兩百元、百元、五十元、十元換成基本硬幣／紙鈔（1張換幾個）
 *      Lv.2 中階: 多張紙鈔換算、200元/500元換50元/10元硬幣
 *      Lv.3 進階: 千元換50元/10元、混合紙鈔加總換硬幣、百元換1元等綜合題
 *  - Grade 4 (長度 km/m/cm/mm、重量 kg/g、容量 L/mL):
 *      Lv.1 初階: 整倍數個位換算 (1km=1000m, 3kg=3000g, 2L=2000mL)
 *      Lv.2 中階: 簡易複名數 (2公里500公尺, 1公升250毫升)
 *      Lv.3 進階: 含零補位與進階複名數互化 (3公斤45公克=3045公克)
 *  - Grade 5 (大面積 km²/公頃/公畝/m²、公噸 t/kg、小數單位換算):
 *      Lv.1 初階: 整倍數公噸↔公斤、公頃↔公畝、舊經驗長度重量暖身
 *      Lv.2 中階: 一位小數單位換算 (1.5公里, 2.4公噸) 與公頃/公畝/平方公尺
 *      Lv.3 進階: 二位小數與跨階面積換算 (0.05平方公里=5公頃, 3.08公斤=3080公克)
 *  - Grade 6 (體積與容積 m³/L/cm³/mL、分數與小數單位綜合換算):
 *      Lv.1 初階: 喚起舊經驗輕鬆暖身（長度／重量／容量整倍數）
 *      Lv.2 中階: 體積與容積互換（1立方公尺=1000公升、公升↔立方公分）
 *      Lv.3 進階: 分數與小數跨單位綜合（3/4公斤=750公克、0.6立方公尺=600公升）
 *
 * Co-crafted by 貓老師 × 筱嵐 (v1.0)
 */

(function (global) {
  const UR = (global.UnitRelayGame = global.UnitRelayGame || {});

  const GRADE_CONFIGS = {
    3: {
      label: '三年級',
      viewpoint: '【三年級・紙鈔與硬幣換算】從千元、五百、兩百、百元、五十、十元與一元硬幣的兌換建立十進位與倍數概念（初階→中階→進階）。',
      topics: [
        { id: 'g3_money_all', label: '三年級主力：紙鈔與硬幣綜合兌換' },
        { id: 'g3_money_10', label: '百元／兩百／五十元換 10 元與 1 元硬幣' },
        { id: 'g3_money_1000', label: '千元／五百元換百元與五十元' },
      ],
    },
    4: {
      label: '四年級',
      viewpoint: '【四年級・長度／重量／容量】熟練 1000 進位（km↔m、kg↔g、L↔mL）與 100 進位（m↔cm），由整倍數逐步進入複名數與補零題。',
      topics: [
        { id: 'g4_all', label: '四年級綜合（長度＋重量＋容量）' },
        { id: 'g4_len', label: '長度換算（公里／公尺／公分／毫米）' },
        { id: 'g4_weight_vol', label: '重量與容量換算（公斤／公克、公升／毫升）' },
      ],
    },
    5: {
      label: '五年級',
      viewpoint: '【五年級・公噸、大面積與小數換算】掌握公噸↔公斤（×1000）、平方公里／公頃／公畝／平方公尺（每階 ×100）與小數點移位換算。',
      topics: [
        { id: 'g5_all', label: '五年級綜合（公噸＋大面積＋小數換算）' },
        { id: 'g5_area', label: '大面積換算（平方公里／公頃／公畝／平方公尺）' },
        { id: 'g5_ton_dec', label: '公噸與小數單位換算' },
      ],
    },
    6: {
      label: '六年級',
      viewpoint: '【六年級・舊經驗暖身→體積容積與分數小數綜合】初階先喚醒舊經驗輕鬆衝刺，中階進入立方公尺／公升／立方公分，進階挑戰分數小數跨單位！',
      topics: [
        { id: 'g6_all', label: '六年級綜合（舊經驗→體積容積→分數小數）' },
        { id: 'g6_vol', label: '體積與容積換算（m³／公升／cm³／毫升）' },
        { id: 'g6_frac_dec', label: '分數與小數綜合單位換算' },
      ],
    },
  };

  function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function buildQ(prompt, ans, distractors, hint, formula) {
    const uniq = [ans];
    for (const d of distractors) {
      if (d && !uniq.includes(d)) uniq.push(d);
      if (uniq.length === 4) break;
    }
    let k = 1;
    while (uniq.length < 4) { uniq.push(`${k * 10} 個`); k++; }
    const options = shuffle(uniq);
    return { prompt, options, correctIndex: options.indexOf(ans), correctLabel: ans, hint, formulaScaffold: formula };
  }

  // === Grade 3: Money Bills & Coins (千元、五百、兩百、百元、五十、十元、一元!) ===
  function genGrade3Money(stage, topic) {
    if (stage === 1) {
      // 初階：1 張大鈔或硬幣換成單一硬幣／鈔票
      const easy = [
        [10, 1, '1 個 10 元硬幣可以換成幾個 1 元？', '個 1 元'],
        [50, 10, '1 個 50 元硬幣可以換成幾個 10 元？', '個 10 元'],
        [50, 5, '1 個 50 元硬幣可以換成幾個 5 元？', '個 5 元'],
        [100, 10, '1 張 100 元紙鈔可以換成幾個 10 元？', '個 10 元'],
        [100, 50, '1 張 100 元紙鈔可以換成幾個 50 元？', '個 50 元'],
        [200, 100, '1 張 200 元紙鈔可以換成幾張 100 元？', '張 100 元'],
        [500, 100, '1 張 500 元紙鈔可以換成幾張 100 元？', '張 100 元'],
        [1000, 100, '1 張 1000 元紙鈔可以換成幾張 100 元？', '張 100 元'],
        [1000, 500, '1 張 1000 元紙鈔可以換成幾張 500 元？', '張 500 元'],
        [1000, 200, '1 張 1000 元紙鈔可以換成幾張 200 元？', '張 200 元'],
      ];
      const filtered = topic === 'g3_money_1000' ? easy.filter((e) => e[0] >= 500) : topic === 'g3_money_10' ? easy.filter((e) => e[0] <= 200) : easy;
      const [big, small, prompt, unit] = pick(filtered);
      const ansNum = big / small;
      return buildQ(
        prompt,
        `${ansNum} ${unit}`,
        [`${ansNum * 2} ${unit}`, `${Math.max(1, Math.round(ansNum / 2))} ${unit}`, `${ansNum + 5} ${unit}`, `${ansNum * 10} ${unit}`],
        `💡 小指引：想想看 ${big} 元裡面有幾個 ${small} 元？（用 ${big} ÷ ${small}）`,
        `🧮 輔助算式：${big} ÷ ${small} = ${ansNum}（${unit}）`
      );
    }

    if (stage === 2) {
      // 中階：多張紙鈔換硬幣，或 200/500 換 50/10 元
      const mid = [
        [200, 50, '1 張 200 元紙鈔可以換成幾個 50 元？', '個 50 元'],
        [200, 10, '1 張 200 元紙鈔可以換成幾個 10 元？', '個 10 元'],
        [500, 50, '1 張 500 元紙鈔可以換成幾個 50 元？', '個 50 元'],
        [100, 1, '1 張 100 元紙鈔可以換成幾個 1 元？', '個 1 元'],
        [300, 10, '3 張 100 元紙鈔可以換成幾個 10 元？', '個 10 元'],
        [400, 50, '2 張 200 元紙鈔可以換成幾個 50 元？', '個 50 元'],
        [250, 50, '5 個 50 元硬幣合起來是幾元？', '元', true],
        [150, 10, '1 張 100 元和 1 個 50 元可以換幾個 10 元？', '個 10 元'],
        [600, 100, '3 張 200 元紙鈔可以換成幾張 100 元？', '張 100 元'],
        [1000, 50, '1 張 1000 元紙鈔可以換成幾個 50 元？', '個 50 元'],
      ];
      const [big, small, prompt, unit, isSum] = pick(mid);
      const ansNum = isSum ? big : big / small;
      return buildQ(
        prompt,
        `${ansNum} ${unit}`,
        [`${ansNum + 5} ${unit}`, `${Math.max(2, ansNum - 5)} ${unit}`, `${ansNum * 2} ${unit}`, `${Math.max(1, Math.round(ansNum / 2))} ${unit}`],
        isSum ? `💡 小指引：5 個 50 元就是 50 × 5！` : `💡 小指引：先算出總共幾元（${big} 元），再除以 ${small} 元！`,
        isSum ? `🧮 輔助算式：50 × 5 = 250（元）` : `🧮 輔助算式：${big} ÷ ${small} = ${ansNum}（${unit}）`
      );
    }

    // 進階：千元換 10 元／500 換 10 元／多張混合換硬幣
    const hard = [
      [500, 10, '1 張 500 元紙鈔可以換成幾個 10 元？', '個 10 元'],
      [1000, 10, '1 張 1000 元紙鈔可以換成幾個 10 元？', '個 10 元'],
      [1000, 1, '1 張 1000 元紙鈔可以換成幾個 1 元？', '個 1 元'],
      [700, 50, '1 張 500 元和 1 張 200 元，共可換幾個 50 元？', '個 50 元'],
      [800, 10, '1 張 500 元和 3 張 100 元，共可換幾個 10 元？', '個 10 元'],
      [1500, 100, '1 張 1000 元和 1 張 500 元，共可換幾張 100 元？', '張 100 元'],
      [1200, 200, '1 張 1000 元和 2 張 100 元，共可換幾張 200 元？', '張 200 元'],
      [450, 50, '2 張 200 元和 5 個 10 元，共可換幾個 50 元？', '個 50 元'],
    ];
    const [big, small, prompt, unit] = pick(hard);
    const ansNum = big / small;
    return buildQ(
      prompt,
      `${ansNum} ${unit}`,
      [`${ansNum + 10} ${unit}`, `${Math.max(2, ansNum - 10)} ${unit}`, `${ansNum * 2} ${unit}`, `${Math.max(1, Math.round(ansNum / 2))} ${unit}`],
      `💡 小指引：先把全部金額加起來是 ${big} 元，再算 ${big} ÷ ${small}！`,
      `🧮 輔助算式：${big} ÷ ${small} = ${ansNum}（${unit}）`
    );
  }

  // === Grade 4: Length (km/m/cm/mm), Weight (kg/g), Volume (L/mL) ===
  function genGrade4Units(stage, topic) {
    const families =
      topic === 'g4_len'
        ? [
            { big: '公里', small: '公尺', factor: 1000 },
            { big: '公尺', small: '公分', factor: 100 },
            { big: '公分', small: '毫米', factor: 10 },
          ]
        : topic === 'g4_weight_vol'
        ? [
            { big: '公斤', small: '公克', factor: 1000 },
            { big: '公升', small: '毫升', factor: 1000 },
          ]
        : [
            { big: '公里', small: '公尺', factor: 1000 },
            { big: '公尺', small: '公分', factor: 100 },
            { big: '公斤', small: '公克', factor: 1000 },
            { big: '公升', small: '毫升', factor: 1000 },
          ];
    const f = pick(families);

    if (stage === 1) {
      const n = randInt(1, 9);
      const tot = n * f.factor;
      const rev = Math.random() < 0.35;
      if (!rev) {
        return buildQ(
          `${n} ${f.big} ＝ (　　) ${f.small}`,
          `${tot} ${f.small}`,
          [`${n * 10} ${f.small}`, `${n * 100} ${f.small}`, `${tot * 10} ${f.small}`, `${tot + f.factor} ${f.small}`],
          `💡 小指引：1 ${f.big} = ${f.factor} ${f.small}，把 ${n} × ${f.factor}！`,
          `🧮 輔助算式：${n} × ${f.factor} = ${tot}（${f.small}）`
        );
      }
      return buildQ(
        `${tot} ${f.small} ＝ (　　) ${f.big}`,
        `${n} ${f.big}`,
        [`${n * 10} ${f.big}`, `${n + 1} ${f.big}`, `${Math.max(1, n - 1)} ${f.big}`, `${n * 100} ${f.big}`],
        `💡 小指引：每 ${f.factor} ${f.small}換成 1 ${f.big}，把末尾的 0 去掉！`,
        `🧮 輔助算式：${tot} ÷ ${f.factor} = ${n}（${f.big}）`
      );
    }

    if (stage === 2) {
      const n = randInt(1, 5);
      const rem = f.factor === 1000 ? pick([200, 250, 300, 400, 500, 600, 750, 800]) : f.factor === 100 ? pick([10, 20, 30, 50, 75, 80]) : randInt(2, 8);
      const tot = n * f.factor + rem;
      return buildQ(
        `${n} ${f.big} ${rem} ${f.small} ＝ (　　) ${f.small}`,
        `${tot} ${f.small}`,
        [`${tot + f.factor} ${f.small}`, `${n * 100 + rem} ${f.small}`, `${tot - 10} ${f.small}`, `${tot + 100} ${f.small}`],
        `💡 小指引：先把 ${n} ${f.big}換成 ${n * f.factor} ${f.small}，再加上 ${rem} ${f.small}！`,
        `🧮 輔助算式：${n} × ${f.factor} + ${rem} = ${tot}（${f.small}）`
      );
    }

    // 進階：含零補位（例如 3 公斤 45 公克 = 3045 公克）或反向複名數
    const n = randInt(2, 8);
    const rem = f.factor === 1000 ? pick([5, 8, 15, 25, 45, 60, 80, 95]) : f.factor === 100 ? randInt(2, 9) : randInt(1, 9);
    const tot = n * f.factor + rem;
    if (Math.random() < 0.5) {
      return buildQ(
        `${n} ${f.big} ${rem} ${f.small} ＝ (　　) ${f.small}`,
        `${tot} ${f.small}`,
        [`${Number(`${n}${rem}`)} ${f.small}`, `${n * f.factor + rem * 10} ${f.small}`, `${tot + 100} ${f.small}`, `${tot + 10} ${f.small}`],
        `💡 小指引：小心補 0！1 ${f.big} = ${f.factor} ${f.small}，${n * f.factor} + ${rem} 要對齊位值！`,
        `🧮 輔助算式：${n} × ${f.factor} + ${rem} = ${tot}（${f.small}）`
      );
    }
    return buildQ(
      `${tot} ${f.small} ＝ (　　)`,
      `${n} ${f.big} ${rem} ${f.small}`,
      [`${n} ${f.big} ${rem * 10} ${f.small}`, `${n + 1} ${f.big} ${rem} ${f.small}`, `${n * 10} ${f.big} ${rem} ${f.small}`, `${n} ${f.big} ${rem + 10} ${f.small}`],
      `💡 小指引：用 ${tot} 除以 ${f.factor}，商是 ${f.big}、餘數是 ${f.small}！`,
      `🧮 輔助算式：${tot} ÷ ${f.factor} = ${n} … 餘 ${rem} → ${n} ${f.big} ${rem} ${f.small}`
    );
  }

  // === Grade 5: Tons, Large Area (km²/公頃/公畝/m²), Decimal Conversions ===
  function genGrade5Units(stage, topic) {
    if (stage === 1) {
      const pairs =
        topic === 'g5_area'
          ? [
              { big: '公頃', small: '公畝', factor: 100 },
              { big: '公畝', small: '平方公尺', factor: 100 },
              { big: '平方公里', small: '公頃', factor: 100 },
            ]
          : [
              { big: '公噸', small: '公斤', factor: 1000 },
              { big: '公頃', small: '公畝', factor: 100 },
              { big: '公里', small: '公尺', factor: 1000 },
            ];
      const f = pick(pairs);
      const n = randInt(1, 9);
      const tot = n * f.factor;
      return buildQ(
        `${n} ${f.big} ＝ (　　) ${f.small}`,
        `${tot} ${f.small}`,
        [`${n * 10} ${f.small}`, `${tot * 10} ${f.small}`, `${Math.max(10, tot / 10)} ${f.small}`, `${tot + f.factor} ${f.small}`],
        `💡 小指引：1 ${f.big} = ${f.factor} ${f.small}，直接乘以 ${f.factor}！`,
        `🧮 輔助算式：${n} × ${f.factor} = ${tot}（${f.small}）`
      );
    }

    if (stage === 2) {
      const decSpecs =
        topic === 'g5_area'
          ? [
              { val: 1.5, big: '公頃', small: '公畝', factor: 100 },
              { val: 2.5, big: '公畝', small: '平方公尺', factor: 100 },
              { val: 0.5, big: '平方公里', small: '公頃', factor: 100 },
              { val: 3.2, big: '公頃', small: '公畝', factor: 100 },
            ]
          : [
              { val: 1.5, big: '公噸', small: '公斤', factor: 1000 },
              { val: 2.4, big: '公里', small: '公尺', factor: 1000 },
              { val: 0.8, big: '公斤', small: '公克', factor: 1000 },
              { val: 3.5, big: '公升', small: '毫升', factor: 1000 },
              { val: 2.5, big: '公頃', small: '公畝', factor: 100 },
            ];
      const sp = pick(decSpecs);
      const ans = Math.round(sp.val * sp.factor);
      return buildQ(
        `${sp.val} ${sp.big} ＝ (　　) ${sp.small}`,
        `${ans} ${sp.small}`,
        [`${ans / 10} ${sp.small}`, `${ans * 10} ${sp.small}`, `${ans + sp.factor} ${sp.small}`, `${Math.max(5, ans - 50)} ${sp.small}`],
        `💡 小指引：大單位換小單位要「乘以 ${sp.factor}」，小數點往右移 ${sp.factor === 1000 ? 3 : 2} 位！`,
        `🧮 輔助算式：${sp.val} × ${sp.factor} = ${ans}（${sp.small}）`
      );
    }

    const hardSpecs = [
      { val: 0.05, big: '平方公里', small: '公頃', factor: 100 },
      { val: 0.35, big: '公頃', small: '平方公尺', factor: 10000 },
      { val: 3.08, big: '公斤', small: '公克', factor: 1000 },
      { val: 2.05, big: '公噸', small: '公斤', factor: 1000 },
      { val: 1.25, big: '公頃', small: '公畝', factor: 100 },
      { val: 4.06, big: '公里', small: '公尺', factor: 1000 },
    ];
    const sp = pick(hardSpecs);
    const ans = Math.round(sp.val * sp.factor);
    return buildQ(
      `${sp.val} ${sp.big} ＝ (　　) ${sp.small}`,
      `${ans} ${sp.small}`,
      [`${ans * 10} ${sp.small}`, `${ans / 10} ${sp.small}`, `${ans + 100} ${sp.small}`, `${Math.max(1, ans - 50)} ${sp.small}`],
      `💡 小指引：1 ${sp.big} = ${sp.factor} ${sp.small}，注意小數點往右移位時空位要補 0！`,
      `🧮 輔助算式：${sp.val} × ${sp.factor} = ${ans}（${sp.small}）`
    );
  }

  // === Grade 6: Old Experience Warmup -> Volume/Capacity (m³/L/cm³) -> Fraction/Decimal Mix ===
  function genGrade6Units(stage, topic) {
    if (stage === 1) {
      // 舊經驗輕鬆暖身
      return genGrade4Units(1, 'g4_all');
    }
    if (stage === 2) {
      const volSpecs = [
        { val: 1, big: '立方公尺', small: '公升', factor: 1000 },
        { val: 3, big: '立方公尺', small: '公升', factor: 1000 },
        { val: 2.5, big: '公升', small: '立方公分', factor: 1000 },
        { val: 1.5, big: '立方公尺', small: '公升', factor: 1000 },
        { val: 4, big: '公升', small: '立方公分', factor: 1000 },
        { val: 0.5, big: '立方公尺', small: '公升', factor: 1000 },
      ];
      const sp = pick(volSpecs);
      const ans = Math.round(sp.val * sp.factor);
      return buildQ(
        `${sp.val} ${sp.big} ＝ (　　) ${sp.small}`,
        `${ans} ${sp.small}`,
        [`${ans / 10} ${sp.small}`, `${ans * 10} ${sp.small}`, `${ans + 500} ${sp.small}`, `${Math.max(10, ans - 100)} ${sp.small}`],
        `💡 小指引：記住容積關鍵：1 立方公尺 = 1000 公升，1 公升 = 1000 立方公分！`,
        `🧮 輔助算式：${sp.val} × ${sp.factor} = ${ans}（${sp.small}）`
      );
    }

    const hardMix = [
      { prompt: '3/4 公斤 ＝ (　　) 公克', ans: '750 公克', dist: ['75 公克', '340 公克', '250 公克'], hint: '💡 小指引：1 公斤 = 1000 公克，1000 ÷ 4 × 3！', formula: '🧮 輔助算式：1000 × 3/4 = 250 × 3 = 750（公克）' },
      { prompt: '2/5 公里 ＝ (　　) 公尺', ans: '400 公尺', dist: ['250 公尺', '200 公尺', '40 公尺'], hint: '💡 小指引：1 公里 = 1000 公尺，先算 1000 ÷ 5 再 × 2！', formula: '🧮 輔助算式：1000 × 2/5 = 200 × 2 = 400（公尺）' },
      { prompt: '0.6 立方公尺 ＝ (　　) 公升', ans: '600 公升', dist: ['60 公升', '6000 公升', '6 公升'], hint: '💡 小指引：1 立方公尺 = 1000 公升，0.6 × 1000！', formula: '🧮 輔助算式：0.6 × 1000 = 600（公升）' },
      { prompt: '1又1/4 公升 ＝ (　　) 毫升', ans: '1250 毫升', dist: ['1140 毫升', '125 毫升', '1500 毫升'], hint: '💡 小指引：1 公升 = 1000 毫升，1/4 公升 = 250 毫升！', formula: '🧮 輔助算式：1000 + 250 = 1250（毫升）' },
      { prompt: '3/8 公斤 ＝ (　　) 公克', ans: '375 公克', dist: ['380 公克', '325 公克', '750 公克'], hint: '💡 小指引：1000 ÷ 8 = 125，再乘以 3！', formula: '🧮 輔助算式：125 × 3 = 375（公克）' },
      { prompt: '2.05 立方公尺 ＝ (　　) 公升', ans: '2050 公升', dist: ['250 公升', '205 公升', '2500 公升'], hint: '💡 小指引：1 立方公尺 = 1000 公升，小數點往右移 3 位！', formula: '🧮 輔助算式：2.05 × 1000 = 2050（公升）' },
    ];
    const item = pick(hardMix);
    return buildQ(item.prompt, item.ans, item.dist, item.hint, item.formula);
  }

  function getStageInfo(exp) {
    if (exp < 4) return { stage: 1, badge: '🌱 初階暖身' };
    if (exp < 8) return { stage: 2, badge: '🌿 中階進階' };
    return { stage: 3, badge: '🔥 進階挑戰' };
  }

  const recentPrompts = [];
  const MAX_RECENT = 35;

  function generateQuestion(grade = 3, topicId = null, progressCount = 0) {
    const g = Math.min(6, Math.max(3, Number(grade) || 3));
    const cfg = GRADE_CONFIGS[g];
    const topic = topicId && cfg.topics.some((t) => t.id === topicId) ? topicId : cfg.topics[0].id;
    const st = getStageInfo(progressCount);

    let q = null;
    for (let i = 0; i < 25; i++) {
      let cand;
      if (g === 3) cand = genGrade3Money(st.stage, topic);
      else if (g === 4) cand = genGrade4Units(st.stage, topic);
      else if (g === 5) cand = genGrade5Units(st.stage, topic);
      else cand = genGrade6Units(st.stage, topic);
      if (!recentPrompts.includes(cand.prompt)) { q = cand; break; }
      q = cand;
    }
    recentPrompts.push(q.prompt);
    if (recentPrompts.length > MAX_RECENT) recentPrompts.shift();
    return { grade: g, topic, stage: st.stage, diffBadge: st.badge, ...q };
  }

  class IntermediateStudentAI {
    constructor(grade = 3) {
      this.grade = grade;
      this.timer = 0;
      this.nextThink = this._roll();
      this.lastActionText = 'AI 隊伍全力奔跑中…';
    }
    setGrade(g) { this.grade = g; }
    _roll() { return 5.5 + Math.random() * 4.5 + (this.grade - 3) * 0.4; }
    reset() { this.timer = 0; this.nextThink = this._roll(); this.lastActionText = 'AI 隊伍暖身起跑中…'; }
    update(dt, q) {
      this.timer += dt;
      if (this.timer < this.nextThink) return null;
      this.timer = 0;
      this.nextThink = this._roll();
      const ok = Math.random() < 0.8;
      const chosenIdx = ok ? q.correctIndex : pick([0, 1, 2, 3].filter((i) => i !== q.correctIndex));
      this.lastActionText = ok ? `AI 答對加速！（${q.options[chosenIdx]}）` : `AI 算錯了…（選了 ${q.options[chosenIdx]}）`;
      return { isCorrect: ok, chosenIdx };
    }
  }

  UR.GRADE_CONFIGS = GRADE_CONFIGS;
  UR.generateQuestion = generateQuestion;
  UR.IntermediateStudentAI = IntermediateStudentAI;
})(window);
