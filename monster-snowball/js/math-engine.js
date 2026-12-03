/**
 * Taiwan Elementary School Math Comparison Engine (Grades 1–6)
 * Strictly aligned with 康軒 / 南一 / 翰林 (108 課綱) progression:
 *   Grade 1: 100 以內的數（十位與個位位值比較）
 *   Grade 2: 1000 以內的數（百位位值比較）、單位分數初步認識（1/n 比較）
 *   Grade 3: 10000 以內的數、同分母真分數比大小、一位小數比大小（不混比分數與小數）
 *   Grade 4: 一億以內的大數、二位小數比大小、同分母假分數與帶分數（絕不混比分數與小數！）
 *   Grade 5: 三位小數、異分母分數通分比較、分數與小數互換（五下正式進入互換比較）
 *   Grade 6: 帶分數、假分數、真分數與小數全範圍綜合比較
 *
 * Uses exact BigInt/rational comparison to avoid any floating-point errors.
 * Co-crafted by 貓老師 × 筱嵐 (v1.0)
 */

(function (global) {
  const SG = (global.SnowballGame = global.SnowballGame || {});

  const GRADE_CONFIGS = {
    1: {
      label: '一年級',
      viewpoint: '【康軒／南一／翰林 一年級觀點】建立十進位位值概念：比兩位數時，先比「十位」，十位一樣再比「個位」。',
      topics: [
        { id: 'g1_all', label: '一年級綜合（100 以內的數）' },
        { id: 'g1_20', label: '一上：20 以內的數比大小' },
        { id: 'g1_100', label: '一下：100 以內二位數比大小' },
      ],
    },
    2: {
      label: '二年級',
      viewpoint: '【康軒／南一／翰林 二年級觀點】建立百位、十位、個位的位值概念：三位數從最高位「百位 → 十位 → 個位」依序比較大小（不含分數）。',
      topics: [
        { id: 'g2_all', label: '二年級綜合（1000 以內的數）' },
        { id: 'g2_200', label: '二上：200 以內的數比大小' },
        { id: 'g2_1000', label: '二下：1000 以內三位數比大小' },
      ],
    },
    3: {
      label: '三年級',
      viewpoint: '【康軒／南一／翰林 三年級觀點】四位數先比千位；同分母真分數直接比分子；一位小數先比個位再比十分位（分數與小數分開比較）。',
      topics: [
        { id: 'g3_all', label: '三年級綜合（四位數／同分母真分數／一位小數）' },
        { id: 'g3_10000', label: '三上：10000 以內四位數比大小' },
        { id: 'g3_samefrac', label: '三上／三下：同分母真分數比大小' },
        { id: 'g3_dec1', label: '三下：一位小數比大小' },
      ],
    },
    4: {
      label: '四年級',
      viewpoint: '【康軒／南一／翰林 四年級觀點】大數先比位數再由高位比；二位小數比十分位與百分位（破除位數多就大的迷思）；同分母假分數與帶分數互換比較（不混比分數與小數）。',
      topics: [
        { id: 'g4_all', label: '四年級綜合（大數／二位小數／同分母假分數與帶分數）' },
        { id: 'g4_bignum', label: '四上：一億以內大數比大小' },
        { id: 'g4_dec2', label: '四上／四下：二位小數比大小（如 0.5 與 0.48）' },
        { id: 'g4_mixed', label: '四上：同分母真分數、假分數與帶分數比大小' },
      ],
    },
    5: {
      label: '五年級',
      viewpoint: '【康軒／南一／翰林 五年級觀點】運用約分、擴分與通分比較異分母分數；認識千分位（三位小數）；五下正式進入分數與小數互換比大小。',
      topics: [
        { id: 'g5_all', label: '五年級綜合（異分母分數／三位小數／分數小數互換）' },
        { id: 'g5_diff_frac', label: '五上：異分母分數比大小（通分／約分）' },
        { id: 'g5_dec3', label: '五上：多位小數比大小（至千分位）' },
        { id: 'g5_frac_dec', label: '五下：分數與小數互換比大小' },
      ],
    },
    6: {
      label: '六年級',
      viewpoint: '【康軒／南一／翰林 六年級觀點】靈活運用通分、分數小數互換與基準量（與 1 或 1/2 比較），完成真分數、假分數、帶分數與小數的綜合比大小。',
      topics: [
        { id: 'g6_all', label: '六年級綜合（帶分數／假分數／真分數／小數混合）' },
        { id: 'g6_mixed_frac', label: '六上：異分母帶分數與假分數比大小' },
        { id: 'g6_mixed_dec', label: '六下：帶分數、假分數與小數混合比大小' },
      ],
    },
  };

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a || 1;
  }

  function formatIntCommas(n) {
    return n >= 10000 ? n.toLocaleString('en-US') : String(n);
  }

  function makeIntegerValue(n) {
    const str = formatIntCommas(n);
    return {
      num: BigInt(n),
      den: 1n,
      text: str,
      html: `<span class="math-int">${str}</span>`,
    };
  }

  function makeDecimalValue(intVal, scale, places) {
    // Keep exact decimal places (or trim trailing zero only on 2/3 places when appropriate)
    let str = (intVal / scale).toFixed(places);
    if (places >= 2 && str.endsWith('0') && Math.random() < 0.5) {
      str = str.replace(/0+$/, '');
      if (str.endsWith('.')) str += '0';
    }
    const g = gcd(intVal, scale);
    return {
      num: BigInt(intVal / g),
      den: BigInt(scale / g),
      text: str,
      html: `<span class="math-dec">${str}</span>`,
    };
  }

  function makeFractionValue(num, den, asMixed = false) {
    const g = gcd(num, den);
    if (asMixed && num > den && num % den !== 0) {
      const whole = Math.floor(num / den);
      const rem = num % den;
      return {
        num: BigInt(num / g),
        den: BigInt(den / g),
        text: `${whole}又${rem}/${den}`,
        html: `<span class="math-mixed"><span class="math-whole">${whole}</span><span class="math-frac"><span class="frac-top">${rem}</span><span class="frac-bot">${den}</span></span></span>`,
      };
    }
    return {
      num: BigInt(num / g),
      den: BigInt(den / g),
      text: `${num}/${den}`,
      html: `<span class="math-frac"><span class="frac-top">${num}</span><span class="frac-bot">${den}</span></span>`,
    };
  }

  function compareExact(a, b) {
    const left = a.num * b.den;
    const right = b.num * a.den;
    if (left > right) return '>';
    if (left < right) return '<';
    return '=';
  }

  function genIntegerRange(min, max, trickySteps) {
    const roll = Math.random();
    let a, b;
    if (roll < 0.16) {
      a = randInt(min, max);
      b = a;
    } else if (roll < 0.68 && trickySteps && trickySteps.length) {
      a = randInt(min, max);
      const delta = pick(trickySteps);
      b = Math.min(max, Math.max(min, a + delta));
      if (b === a) b = Math.min(max, a + 1);
    } else {
      a = randInt(min, max);
      b = randInt(min, max);
    }
    return [makeIntegerValue(a), makeIntegerValue(b)];
  }

  // --- Grade 1 ---
  function genGrade1(topic) {
    const mode = topic === 'g1_all' ? pick(['g1_20', 'g1_100', 'g1_100']) : topic;
    if (mode === 'g1_20') {
      return genIntegerRange(1, 20, [-1, 1, -2, 2, -10, 10]);
    }
    // 100 以內二位數：常考十位與個位對調（如 37 vs 73）或同十位比個位
    if (Math.random() < 0.35) {
      const t = randInt(1, 9);
      const u = randInt(1, 9);
      if (t !== u) {
        return [makeIntegerValue(t * 10 + u), makeIntegerValue(u * 10 + t)];
      }
    }
    return genIntegerRange(10, 99, [-10, 10, -1, 1, -9, 9]);
  }

  // --- Grade 2 (1000 以內的數，不含分數) ---
  function genGrade2(topic) {
    const mode = topic === 'g2_all' ? pick(['g2_200', 'g2_1000', 'g2_1000']) : topic;
    if (mode === 'g2_200') {
      return genIntegerRange(100, 200, [-10, 10, -1, 1, -20, 20]);
    }
    // 1000 以內三位數：同百位比十位、同十位比個位、位數對調
    return genIntegerRange(100, 999, [-100, 100, -10, 10, -1, 1, -90, 90]);
  }

  // --- Grade 3 (No mixing fractions and decimals!) ---
  function genGrade3(topic) {
    const mode = topic === 'g3_all' ? pick(['g3_10000', 'g3_samefrac', 'g3_dec1']) : topic;
    if (mode === 'g3_10000') {
      return genIntegerRange(1000, 9999, [-1000, 1000, -100, 100, -10, 10, -1, 1]);
    }
    if (mode === 'g3_samefrac') {
      const den = pick([3, 4, 5, 6, 7, 8, 9, 10, 12]);
      const n1 = randInt(1, den - 1);
      const n2 = Math.random() < 0.18 ? n1 : randInt(1, den - 1);
      return [makeFractionValue(n1, den), makeFractionValue(n2, den)];
    }
    // 一位小數比大小（0.1 ~ 19.9）
    const a = randInt(1, 129);
    const b = Math.random() < 0.18 ? a : Math.max(1, a + pick([-10, -2, -1, 1, 2, 10, -9, 9]));
    return [makeDecimalValue(a, 10, 1), makeDecimalValue(b, 10, 1)];
  }

  // --- Grade 4 (Strictly NO mixing fractions vs decimals!) ---
  function genGrade4(topic) {
    const mode = topic === 'g4_all' ? pick(['g4_bignum', 'g4_dec2', 'g4_mixed']) : topic;
    if (mode === 'g4_bignum') {
      // 萬位～千萬位大數比大小
      const mag = pick([10000, 100000, 1000000]);
      const base = randInt(1, 89) * mag + randInt(0, 999) * (mag >= 100000 ? 100 : 10);
      const roll = Math.random();
      let other;
      if (roll < 0.15) other = base;
      else if (roll < 0.55) other = Math.max(10000, base + pick([-mag, mag, -mag / 10, mag / 10]));
      else other = randInt(1, 95) * pick([10000, 100000, 1000000]) + randInt(0, 9999);
      return [makeIntegerValue(Math.round(base)), makeIntegerValue(Math.round(other))];
    }
    if (mode === 'g4_dec2') {
      // 二位小數比大小：特別加入經典迷思題（如 0.5 vs 0.48、2.3 vs 2.29）
      if (Math.random() < 0.52) {
        const whole = randInt(0, 5) * 100;
        const tenth = randInt(1, 9) * 10;
        const a = whole + tenth; // e.g. 0.50 -> 0.5
        const b = a + pick([-2, -1, 1, 2, -5, 5, 0]);
        const left = makeDecimalValue(a, 100, 1);
        const right = makeDecimalValue(Math.max(1, b), 100, 2);
        return Math.random() < 0.5 ? [left, right] : [right, left];
      }
      const a = randInt(1, 999);
      const b = Math.random() < 0.16 ? a : Math.max(1, a + pick([-10, -1, 1, 10, -9, 9]));
      return [makeDecimalValue(a, 100, 2), makeDecimalValue(b, 100, 2)];
    }
    // 同分母真分數、假分數與帶分數互換比大小（如 7/4 vs 1又3/4）
    const den = pick([3, 4, 5, 6, 8, 10]);
    const whole = randInt(1, 3);
    const rem = randInt(1, den - 1);
    const total = whole * den + rem;
    const roll = Math.random();
    if (roll < 0.28) {
      // 假分數 = 帶分數
      const left = makeFractionValue(total, den, false);
      const right = makeFractionValue(total, den, true);
      return Math.random() < 0.5 ? [left, right] : [right, left];
    }
    const total2 = Math.max(1, total + pick([-3, -2, -1, 1, 2, 3]));
    const left = makeFractionValue(total, den, true);
    const right = makeFractionValue(total2, den, Math.random() < 0.4);
    return Math.random() < 0.5 ? [left, right] : [right, left];
  }

  // --- Grade 5 ---
  function genGrade5(topic) {
    const mode = topic === 'g5_all' ? pick(['g5_diff_frac', 'g5_dec3', 'g5_frac_dec']) : topic;
    if (mode === 'g5_dec3') {
      // 三位小數（千分位）比大小，含位數迷思（如 0.45 vs 0.448）
      const whole = randInt(0, 4) * 1000;
      const base = whole + randInt(1, 95) * 10;
      const b = Math.random() < 0.16 ? base : Math.max(1, base + pick([-3, -2, -1, 1, 2, 3, -10, 10]));
      const left = makeDecimalValue(base, 1000, 2);
      const right = makeDecimalValue(b, 1000, 3);
      return Math.random() < 0.5 ? [left, right] : [right, left];
    }
    if (mode === 'g5_diff_frac') {
      // 異分母分數通分／約分比較
      if (Math.random() < 0.24) {
        const d = pick([2, 3, 4, 5, 6, 8]);
        const n = randInt(1, d + 2);
        const m = pick([2, 3, 4]);
        const left = makeFractionValue(n, d);
        const right = makeFractionValue(n * m, d * m);
        return Math.random() < 0.5 ? [left, right] : [right, left];
      }
      const d1 = pick([3, 4, 5, 6, 8, 9, 10, 12]);
      const d2 = pick([3, 4, 5, 6, 8, 9, 10, 12].filter((x) => x !== d1));
      const n1 = randInt(1, d1 - 1);
      const n2 = randInt(1, d2 - 1);
      return [makeFractionValue(n1, d1), makeFractionValue(n2, d2)];
    }
    // 五下：分數與小數互換比大小（分母 2, 4, 5, 8, 10, 20, 25）
    const d = pick([2, 4, 5, 8, 10, 20, 25]);
    const n = randInt(1, d * 2 - 1);
    const exactThousand = Math.round((n / d) * 1000);
    const offset = Math.random() < 0.26 ? 0 : pick([-50, -25, -10, 10, 25, 50]);
    const dec = Math.max(10, exactThousand + offset);
    const left = makeFractionValue(n, d, false);
    const right = makeDecimalValue(dec, 1000, d === 8 ? 3 : 2);
    return Math.random() < 0.5 ? [left, right] : [right, left];
  }

  // --- Grade 6 ---
  function genGrade6(topic) {
    const mode = topic === 'g6_all' ? pick(['g6_mixed_frac', 'g6_mixed_dec']) : topic;
    if (mode === 'g6_mixed_frac') {
      const d1 = pick([3, 4, 5, 6, 8, 9, 10, 12]);
      const d2 = pick([3, 4, 5, 6, 8, 9, 10, 12]);
      const whole = randInt(1, 4);
      const rem1 = randInt(1, d1 - 1);
      const total1 = whole * d1 + rem1;
      if (Math.random() < 0.24) {
        const m = pick([1, 2]);
        const left = makeFractionValue(total1, d1, true);
        const right = makeFractionValue(total1 * m, d1 * m, false);
        return Math.random() < 0.5 ? [left, right] : [right, left];
      }
      const total2 = Math.max(d2 + 1, Math.round((total1 / d1) * d2) + pick([-2, -1, 1, 2]));
      const left = makeFractionValue(total1, d1, true);
      const right = makeFractionValue(total2, d2, Math.random() < 0.5);
      return Math.random() < 0.5 ? [left, right] : [right, left];
    }
    // 帶分數／假分數與小數混合比大小
    const d = pick([2, 4, 5, 8, 10, 20, 25]);
    const whole = randInt(1, 5);
    const rem = randInt(1, d - 1);
    const total = whole * d + rem;
    const exactThousand = Math.round((total / d) * 1000);
    const offset = Math.random() < 0.24 ? 0 : pick([-50, -25, -15, 15, 25, 50]);
    const dec = Math.max(1000, exactThousand + offset);
    const left = makeFractionValue(total, d, Math.random() < 0.65);
    const right = makeDecimalValue(dec, 1000, d === 8 ? 3 : 2);
    return Math.random() < 0.5 ? [left, right] : [right, left];
  }

  function generateQuestion(grade = 1, topicId = null) {
    const g = Math.min(6, Math.max(1, Number(grade) || 1));
    const cfg = GRADE_CONFIGS[g];
    const topic = topicId && cfg.topics.some((t) => t.id === topicId) ? topicId : cfg.topics[0].id;

    let left, right;
    switch (g) {
      case 1: [left, right] = genGrade1(topic); break;
      case 2: [left, right] = genGrade2(topic); break;
      case 3: [left, right] = genGrade3(topic); break;
      case 4: [left, right] = genGrade4(topic); break;
      case 5: [left, right] = genGrade5(topic); break;
      case 6:
      default: [left, right] = genGrade6(topic); break;
    }

    const answer = compareExact(left, right);
    return {
      grade: g,
      topic,
      left,
      right,
      answer,
      plainText: `${left.text} ? ${right.text}`,
    };
  }

  /**
   * Intermediate-level Student AI Proxy (中階學生能力)
   */
  class IntermediateStudentAI {
    constructor(grade = 1) {
      this.grade = grade;
      this.timer = 0;
      this.nextThinkTime = this._rollThinkTime();
      this.lastActionText = 'AI 隊伍正在看題目…';
    }

    setGrade(grade) {
      this.grade = grade;
    }

    _rollThinkTime() {
      const gradeFactor = 1 + (this.grade - 1) * 0.08;
      return (3.8 + Math.random() * 3.6) * gradeFactor;
    }

    reset() {
      this.timer = 0;
      this.nextThinkTime = this._rollThinkTime();
      this.lastActionText = 'AI 隊伍準備中…';
    }

    update(dt, question, slowedFactor = 1.0) {
      this.timer += dt * slowedFactor;
      if (this.timer < this.nextThinkTime) return null;

      this.timer = 0;
      this.nextThinkTime = this._rollThinkTime();

      const baseAcc = question.answer === '=' ? 0.74 : 0.82;
      const isCorrect = Math.random() < baseAcc;
      let chosen = question.answer;
      if (!isCorrect) {
        const wrongs = ['>', '<', '='].filter((s) => s !== question.answer);
        chosen = pick(wrongs);
      }
      this.lastActionText = isCorrect
        ? `AI 答對了！(${question.left.text} ${chosen} ${question.right.text})`
        : `AI 算錯了… (${question.left.text} ${chosen} ${question.right.text})`;
      return { isCorrect, chosen };
    }
  }

  SG.GRADE_CONFIGS = GRADE_CONFIGS;
  SG.generateQuestion = generateQuestion;
  SG.IntermediateStudentAI = IntermediateStudentAI;
})(window);
