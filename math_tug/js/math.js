/* 出題器（純邏輯，不碰 DOM）。題型規則依 PLAN §6。 */
(function (MT) {
  'use strict';

  function makeRng(seed) {
    if (seed == null) {
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        var buf = new Uint32Array(1);
        crypto.getRandomValues(buf);
        seed = buf[0] >>> 0;
      } else {
        seed = ((Math.random() * 4294967296) ^ Date.now()) >>> 0;
      }
    }
    var a = seed >>> 0;
    var f = function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.int = function (lo, hi) { return lo + Math.floor(f() * (hi - lo + 1)); };
    f.pick = function (arr) { return arr[Math.floor(f() * arr.length)]; };
    f.normal = function (mean, sd) {
      var u = 1 - f(), v = f();
      return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    };
    return f;
  }

  var TYPES = ['add_1d', 'addsub_2d', 'addsub_3d', 'addsub_4d', 'add_adv',
               'mul_1d', 'mul_2d', 'mul_1x3', 'mul_adv', 'mix'];
  var KINDS = ['add_1d', 'sub_1d', 'addsub_2d', 'addsub_3d', 'addsub_4d', 'mul_1d', 'mul_2d', 'mul_1x3'];
  var DEDUPE_WINDOW = 80;          // PLAN §6：單場每隊最多記 80 題做字串去重
  var CARRY_P = { 2: 0.5, 3: 0.6, 4: 0.7 };

  /* 場內升等表：min＝該隊累積答對題數門檻（PLAN §6） */
  var LEVELS = {
    add_adv: [
      { min: 0,  pool: ['add_1d'] },
      { min: 4,  pool: ['addsub_2d'] },
      { min: 9,  pool: ['addsub_3d'] },
      { min: 15, pool: ['addsub_4d'] }
    ],
    mul_adv: [
      { min: 0,  pool: ['mul_1d'] },
      { min: 4,  pool: ['mul_2d'] },
      { min: 10, pool: ['mul_1x3'] }
    ],
    mix: [
      { min: 0,  pool: ['add_1d', 'sub_1d', 'mul_1d'] },
      { min: 4,  pool: ['add_1d', 'sub_1d', 'mul_1d', 'addsub_2d', 'mul_2d'] },
      { min: 9,  pool: ['add_1d', 'sub_1d', 'mul_1d', 'addsub_2d', 'mul_2d', 'addsub_3d', 'mul_1x3'] },
      { min: 16, pool: ['add_1d', 'sub_1d', 'mul_1d', 'addsub_2d', 'mul_2d', 'addsub_3d', 'mul_1x3', 'addsub_4d'] }
    ]
  };
  var FIXED = {
    add_1d: ['add_1d'], addsub_2d: ['addsub_2d'], addsub_3d: ['addsub_3d'], addsub_4d: ['addsub_4d'],
    mul_1d: ['mul_1d'], mul_2d: ['mul_2d'], mul_1x3: ['mul_1x3']
  };

  var SYM = { '+': ' + ', '-': ' \u2212 ', '*': ' \u00d7 ' };

  function mk(kind, op, a, b, answer) {
    return { kind: kind, op: op, a: a, b: b, answer: answer, text: a + SYM[op] + b };
  }

  function digitsOf(n, d) {
    var out = [];
    for (var i = 0; i < d; i++) { out.push(n % 10); n = Math.floor(n / 10); }
    return out; // 個位在前
  }

  /* 加法有進位、減法有借位 */
  function hasCarry(a, b, op, d) {
    var da = digitsOf(a, d + 1), db = digitsOf(b, d + 1), c = 0, flag = false;
    for (var i = 0; i < d; i++) {
      if (op === '+') {
        var s = da[i] + db[i] + c;
        c = s >= 10 ? 1 : 0;
      } else {
        var v = da[i] - db[i] - c;
        c = v < 0 ? 1 : 0;
      }
      if (c) flag = true;
    }
    return flag;
  }

  function genAddSub(d, rng) {
    var lo = Math.pow(10, d - 1), hi = Math.pow(10, d) - 1;
    var want = rng() < CARRY_P[d];
    var op = rng() < 0.5 ? '+' : '-';
    var a, b, t, last = null;
    for (var i = 0; i < 600; i++) {
      a = rng.int(lo, hi); b = rng.int(lo, hi);
      if (op === '-') {
        if (a < b) { t = a; a = b; b = t; }
        if (a === b) continue;
      }
      last = [a, b];
      if (hasCarry(a, b, op, d) === want) break;
    }
    a = last[0]; b = last[1];
    var q = mk('addsub_' + d + 'd', op, a, b, op === '+' ? a + b : a - b);
    q.carry = hasCarry(a, b, op, d);
    return q;
  }

  var GEN = {
    // 排除無意義的 +0 / 0+ 與 -0，確保每題都是紮實的心算練習
    add_1d: function (r) { var a = r.int(1, 9), b = r.int(1, 9); return mk('add_1d', '+', a, b, a + b); },
    sub_1d: function (r) { var a = r.int(2, 9), b = r.int(1, a - 1); return mk('sub_1d', '-', a, b, a - b); },
    addsub_2d: function (r) { return genAddSub(2, r); },
    addsub_3d: function (r) { return genAddSub(3, r); },
    addsub_4d: function (r) { return genAddSub(4, r); },
    mul_1d: function (r) {
      // 92% 機率出 2~9 × 2~9，避免過多 ×1 的送分題
      var a = r() < 0.08 ? 1 : r.int(2, 9);
      var b = (a === 1 || r() >= 0.08) ? r.int(2, 9) : 1;
      return mk('mul_1d', '*', a, b, a * b);
    },
    mul_2d: function (r) {       // 一位數 × 兩位數，含整十；不做兩位數 × 兩位數
      var f = r.int(2, 9);
      var n = r() < 0.25 ? r.int(1, 9) * 10 : r.int(10, 99);
      return mk('mul_2d', '*', n, f, n * f);
    },
    mul_1x3: function (r) { var f = r.int(2, 9), n = r.int(100, 999); return mk('mul_1x3', '*', f, n, f * n); }
  };

  /* 小範圍題型的完整清單，用來在去重視窗幾乎用完時保證出得了題 */
  var ALL = {
    add_1d: function () { var o = [], a, b; for (a = 1; a <= 9; a++) for (b = 1; b <= 9; b++) o.push(mk('add_1d', '+', a, b, a + b)); return o; },
    sub_1d: function () { var o = [], a, b; for (a = 2; a <= 9; a++) for (b = 1; b < a; b++) o.push(mk('sub_1d', '-', a, b, a - b)); return o; },
    mul_1d: function () { var o = [], a, b; for (a = 2; a <= 9; a++) for (b = 2; b <= 9; b++) o.push(mk('mul_1d', '*', a, b, a * b)); return o; }
  };

  function levelInfo(type, correctCount) {
    var table = LEVELS[type];
    if (!table) return { level: 1, pool: FIXED[type] };
    var idx = 0;
    for (var i = 0; i < table.length; i++) if (correctCount >= table[i].min) idx = i;
    return { level: idx + 1, pool: table[idx].pool };
  }

  /* 一隊一條題流。recent 只記最近 80 題的算式字串。 */
  function makeStream(type, rng) {
    if (TYPES.indexOf(type) < 0) throw new Error('unknown question type: ' + type);
    var recent = [];
    var lastQ = null;

    function tooSimilar(q) {
      if (!lastQ) return false;
      if (q.text === lastQ.text) return true;
      if (q.op === lastQ.op && (q.op === '+' || q.op === '*') && q.a === lastQ.b && q.b === lastQ.a) return true;
      if (q.answer === lastQ.answer) return true;
      if (q.a === lastQ.a || q.b === lastQ.b) return true;
      return false;
    }

    return {
      type: type,
      recent: recent,
      next: function (correctCount) {
        var info = levelInfo(type, correctCount || 0);
        var q = null, fallback = null, i;
        for (i = 0; i < 80; i++) {
          var kind = rng.pick(info.pool);
          var cand = GEN[kind](rng);
          if (recent.indexOf(cand.text) >= 0) continue;
          if (!fallback) fallback = cand;
          if (!tooSimilar(cand)) { q = cand; break; }
        }
        if (!q) q = fallback;
        if (!q) {
          var cands = [];
          info.pool.forEach(function (k) {
            if (ALL[k]) ALL[k]().forEach(function (c) { if (recent.indexOf(c.text) < 0) cands.push(c); });
          });
          if (cands.length) {
            var diverse = cands.filter(function (c) { return !tooSimilar(c); });
            q = rng.pick(diverse.length ? diverse : cands);
          }
        }
        if (!q) {
          do { q = GEN[rng.pick(info.pool)](rng); } while (lastQ && q.text === lastQ.text);
        }
        q.level = info.level;
        q.type = type;
        recent.push(q.text);
        if (recent.length > DEDUPE_WINDOW) recent.shift();
        lastQ = q;
        return q;
      }
    };
  }

  MT.Math = {
    TYPES: TYPES, KINDS: KINDS, LEVELS: LEVELS, FIXED: FIXED,
    DEDUPE_WINDOW: DEDUPE_WINDOW, CARRY_P: CARRY_P,
    makeRng: makeRng, makeStream: makeStream, levelInfo: levelInfo,
    gen: function (kind, rng) { return GEN[kind](rng); },
    hasCarry: hasCarry
  };
})(window.MT = window.MT || {});
