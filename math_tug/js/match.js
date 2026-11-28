/* 比賽引擎（純邏輯，不碰 DOM／WebGL）。時間只靠 update(dt) 推進，方便測試用假時鐘。
   兩隊各有獨立的題流、輸入緩衝與計時；一隊送出不會動到另一隊的緩衝。 */
(function (MT) {
  'use strict';

  var MAX_DIGITS = 6;
  var TEAM_SIZE = 5;

  function createMatch(opts) {
    opts = opts || {};
    var M = {};
    var players = opts.players === 1 ? 1 : 2;
    var seed = (opts.seed == null) ? ((Math.random() * 4294967296) >>> 0) : (opts.seed >>> 0);
    M.opts = {
      players: players,
      type: opts.type || 'add_1d',
      winCells: opts.winCells || 10,
      qLimit: (opts.qLimit == null) ? 20 : opts.qLimit,       // 0＝不限時
      timeLimit: (opts.timeLimit == null)
        ? ((MT.CONFIG && MT.CONFIG.match && MT.CONFIG.match.timeLimitSec) || 0)
        : opts.timeLimit,                                    // 0＝整場不限時；預設見 CONFIG.match.timeLimitSec
      seed: seed,
      aiSpeed: opts.aiSpeed || 1,
      names: opts.names || { left: 'left', right: 'right' }
    };
    M.winAbs = M.opts.winCells * 0.1;                        // 1 格＝0.1；預設 10 格＝±1
    M.t = 0;
    M.finalRush = false;
    M.clash = false;                                         // M2.2：兩隊爆發時間重疊（拉鋸）
    M.x = 0;
    M.minX = 0;                                              // 紀錄整場繩子最偏左的位置（供逆轉獎判定）
    M.maxX = 0;                                              // 紀錄整場繩子最偏右的位置（供逆轉獎判定）
    M.phase = 'ready';                                       // ready → play → over
    M.winner = null;
    M.draw = false;
    M.endReason = null;                                      // 'rope' | 'time_limit'
    M.drawAward = null;
    M.events = [];
    M.log = [];                                              // 依時間排序的事件紀錄

    function makeTeam(side, k) {
      var members = [];
      var forms = (opts.forms && opts.forms[side]) || [];
      for (var i = 0; i < TEAM_SIZE; i++) members.push({ id: i + 1, form: forms[i] || 'slime_blue', releaseT: 0 });
      return {
        side: side, name: M.opts.names[side],
        correct: 0, wrong: 0, timeouts: 0, qno: 0,
        q: null, buffer: '', entries: [],
        stream: MT.Math.makeStream(M.opts.type, MT.Math.makeRng(seed + k)),
        members: members,
        isAI: players === 1 && side === 'right',
        streak: 0, wrongStreak: 0,            // M2.2：連續答對／連續答錯（含逾時）
        burstT: 0, exhausted: false,          // 爆發剩餘秒數；是否脫力中
        bursts: 0, exhausts: 0
      };
    }
    M.teams = { left: makeTeam('left', 1), right: makeTeam('right', 2) };
    M.ai = (players === 1) ? MT.AI.create('right', MT.Math.makeRng(seed + 3), { speed: M.opts.aiSpeed }) : null;

    M.emit = function (ev) { ev.t = M.t; M.events.push(ev); };
    M.drainEvents = function () { var e = M.events; M.events = []; return e; };

    function memberMap() { return { left: M.teams.left.members, right: M.teams.right.members }; }
    function other(side) { return side === 'left' ? 'right' : 'left'; }

    /* ---------- M2.2 連續答對／答錯 ---------- */
    function SC() { return (MT.CONFIG && MT.CONFIG.streak) || {}; }
    function evlog(type, extra) {
      var e = { t: M.t, type: type, elapsed: M.t };
      for (var k in extra) e[k] = extra[k];
      M.log.push(e);
      var ev = { type: type };
      for (var k2 in extra) ev[k2] = extra[k2];
      M.emit(ev);
    }
    function updateClash(by) {
      var now = M.teams.left.burstT > 0 && M.teams.right.burstT > 0;
      if (now && !M.clash) { M.clash = true; evlog('streak_clash', { side: 'both', by: by || null }); }
      else if (!now && M.clash) { M.clash = false; evlog('clash_end', { side: 'both' }); }
    }
    function startBurst(team) {
      var c = SC();
      team.streak = 0;
      team.burstT = c.burstSec > 0 ? c.burstSec : 4;
      team.bursts++;
      evlog('streak_burst', { side: team.side });
      updateClash(team.side);
    }
    function streakCorrect(team) {
      var c = SC();
      team.wrongStreak = 0;
      team.streak++;
      if (c.burstStreak > 0 && team.streak >= c.burstStreak) startBurst(team);
    }
    function streakWrong(team) {              // 答錯或逾時
      var c = SC();
      team.streak = 0;
      if (team.exhausted || !(c.exhaustStreak > 0)) return;
      team.wrongStreak++;
      if (team.wrongStreak >= c.exhaustStreak) {
        team.wrongStreak = 0;
        team.exhausted = true;
        team.exhausts++;
        if (team.burstT > 0) { team.burstT = 0; updateClash(); }   // 脫力時爆發中止
        evlog('streak_exhausted', { side: team.side });
      }
    }
    /* 每個 update 先處理爆發時間與慢拉；兩隊重疊的那一段互相抵消。 */
    function tickStreak(dt) {
      var L = M.teams.left, R = M.teams.right, c = SC();
      var a = Math.min(dt, L.burstT), b = Math.min(dt, R.burstT);
      if (!(a > 0) && !(b > 0)) return null;
      var ov = Math.min(a, b);
      var rate = (c.burstDrift > 0 && c.burstSec > 0) ? c.burstDrift / c.burstSec : 0;
      if (rate > 0) {
        if (a - ov > 0) M.x = MT.Rope.apply(M.x, 'left', rate * (a - ov), M.winAbs);
        if (b - ov > 0) M.x = MT.Rope.apply(M.x, 'right', rate * (b - ov), M.winAbs);
        if (M.x < M.minX) M.minX = M.x;
        if (M.x > M.maxX) M.maxX = M.x;
      }
      var lw = L.burstT > 0, rw = R.burstT > 0;
      L.burstT = Math.max(0, L.burstT - dt); R.burstT = Math.max(0, R.burstT - dt);
      if (lw && L.burstT <= 0) evlog('burst_end', { side: 'left' });
      if (rw && R.burstT <= 0) evlog('burst_end', { side: 'right' });
      updateClash();
      return MT.Rope.reached(M.x, M.winAbs);
    }

    function newQuestion(team) {
      var q = team.stream.next(team.correct);
      team.qno++;
      team.q = {
        no: team.qno, text: q.text, answer: q.answer, kind: q.kind, type: q.type, level: q.level,
        start: M.t, submissions: [], wrongCount: 0
      };
      team.buffer = '';
      M.log.push({ t: M.t, side: team.side, type: 'new', no: team.qno, text: q.text });
      M.emit({ type: 'new_q', side: team.side, no: team.qno });
      if (M.ai && team.side === M.ai.side) M.ai.onNewQuestion(team.q, M.t, M);
    }

    function finalize(team, result, dx) {
      var q = team.q;
      var sec = (result === 'timeout') ? Math.min(M.t - q.start, M.opts.qLimit) : (M.t - q.start);
      var entry = {
        no: q.no, text: q.text, answer: q.answer, kind: q.kind, level: q.level,
        submissions: q.submissions.slice(), wrongCount: q.wrongCount,
        result: result, sec: sec, startedAt: q.start, endedAt: M.t, dx: dx || 0
      };
      team.entries.push(entry);
      return entry;
    }

    M.start = function () {
      if (M.phase !== 'ready') return;
      M.phase = 'play';
      newQuestion(M.teams.left);
      newQuestion(M.teams.right);
    };

    M.submit = function (side, value) {
      if (M.phase !== 'play') return null;
      var team = M.teams[side], q = team.q;
      if (!q) return null;
      q.submissions.push({ v: value, t: M.t - q.start });
      if (value === q.answer) {
        var pr = MT.Rope.pull(side, memberMap());
        var mult = MT.Rope.multiplierFor(M.opts.type, M.t, M.opts.timeLimit);
        var sc = SC();
        var burstF = (team.burstT > 0 && !M.clash && sc.burstFactor > 0) ? sc.burstFactor : 1;   // 拉鋸時 1.2 互相抵消
        var exhF = (team.exhausted && sc.exhaustFactor > 0) ? sc.exhaustFactor : 1;              // 脫力：只作用這一題
        mult = mult * burstF * exhF;
        var dx = MT.Rope.scaleDx(pr.raw, mult);
        team.correct++;
        M.x = MT.Rope.apply(M.x, side, dx, M.winAbs);
        if (M.x < M.minX) M.minX = M.x;
        if (M.x > M.maxX) M.maxX = M.x;
        var entry = finalize(team, 'correct', dx);
        M.log.push({ t: M.t, side: side, type: 'correct', no: q.no, text: q.text, v: value, sec: entry.sec, dx: dx, multiplier: mult,
          burst: burstF !== 1, exhausted: exhF !== 1, clash: M.clash });
        M.emit({ type: 'correct', side: side, dx: dx, x: M.x, no: q.no });
        if (team.exhausted) { team.exhausted = false; evlog('exhaust_recover', { side: side }); }
        streakCorrect(team);
        var w = MT.Rope.reached(M.x, M.winAbs);
        if (w) {
          finishWin(w, 'rope');
          team.buffer = '';
          return { result: 'correct', dx: dx, win: w, multiplier: mult };
        }
        newQuestion(team);
        return { result: 'correct', dx: dx, multiplier: mult };
      }
      q.wrongCount++;
      team.wrong++;
      team.buffer = '';                      // 只清「答錯那一隊」的緩衝；題目與計時都留著
      M.log.push({ t: M.t, side: side, type: 'wrong', no: q.no, text: q.text, v: value });
      M.emit({ type: 'wrong', side: side, no: q.no, v: value });
      streakWrong(team);
      return { result: 'wrong' };
    };

    /* 鍵入：key 為 '0'..'9'、'enter'、'back'。回傳是否被接受。 */
    M.press = function (side, key) {
      if (M.phase !== 'play') return false;
      var team = M.teams[side];
      if (!team || team.isAI) return false;
      if (key === 'enter') {
        if (team.buffer === '') return false;
        M.submit(side, parseInt(team.buffer, 10));
        return true;
      }
      if (key === 'back') { team.buffer = team.buffer.slice(0, -1); return true; }
      if (/^[0-9]$/.test(key)) {
        if (team.buffer.length >= MAX_DIGITS) return false;
        team.buffer += key;
        return true;
      }
      return false;
    };

    /* 讓某位隊員放手（M4 的召喚陣會用；先備好給單元測試） */
    M.release = function (side, memberId, sec) {
      var m = M.teams[side].members[memberId - 1];
      m.releaseT = (sec == null) ? (MT_STATS_LETGO()) : sec;
    };
    function MT_STATS_LETGO() { return window.MT_STATS.rope.letGoSeconds; }

    function awardDraw() {
      var T = window.MT_TEXT || {};
      return (T.certificate && T.certificate.awards && T.certificate.awards.draw) || null;
    }
    function finishWin(side, reason) {
      if (M.phase === 'over') return;
      M.phase = 'over';
      M.winner = side;
      M.draw = false;
      M.endReason = reason || 'rope';
      M.emit({ type: 'win', side: side, reason: M.endReason, x: M.x });
      M.log.push({ t: M.t, side: side, type: 'win', result: 'win', reason: M.endReason, x: M.x, elapsed: M.t });
    }
    function finishDraw() {
      if (M.phase === 'over') return;
      M.phase = 'over';
      M.winner = null;
      M.draw = true;
      M.endReason = 'time_limit';
      M.drawAward = awardDraw();
      M.emit({ type: 'draw', x: M.x, reason: 'time_limit' });
      M.log.push({ t: M.t, type: 'draw', result: 'draw', x: M.x, elapsed: M.t, reason: 'time_limit', award: M.drawAward });
    }
    function endByTime() {
      if (M.x > 1e-9) finishWin('right', 'time_limit');
      else if (M.x < -1e-9) finishWin('left', 'time_limit');
      else finishDraw();
    }

    M.update = function (dt) {
      if (M.phase !== 'play') return;
      M.t += dt;
      if (!M.finalRush && MT.Rope.finalRushAfterSec && M.t >= MT.Rope.finalRushAfterSec(M.opts.timeLimit) - 1e-9) {
        M.finalRush = true;
        M.log.push({ t: M.t, type: 'final_rush' });
        M.emit({ type: 'final_rush' });
      }
      var sw = tickStreak(dt);
      if (sw) { finishWin(sw, 'rope'); return; }       // 慢拉也可能把繩子拉到終點
      var s, i;
      ['left', 'right'].forEach(function (sd) {
        var ms = M.teams[sd].members;
        for (i = 0; i < ms.length; i++) if (ms[i].releaseT > 0) ms[i].releaseT = Math.max(0, ms[i].releaseT - dt);
      });
      if (M.ai) M.ai.update(M.t, M);
      if (M.phase !== 'play') return;
      if (M.opts.qLimit > 0) {
        ['left', 'right'].forEach(function (sd) {
          if (M.phase !== 'play') return;
          var team = M.teams[sd];
          if (team.q && (M.t - team.q.start) >= M.opts.qLimit - 1e-9) {
            var q = team.q;
            team.timeouts++;
            var entry = finalize(team, 'timeout', 0);
            M.log.push({ t: M.t, side: sd, type: 'timeout', no: q.no, text: q.text, sec: entry.sec });
            M.emit({ type: 'timeout', side: sd, no: q.no });
            streakWrong(team);               // 逾時也算答錯
            newQuestion(team);               // 只換這一隊的題
          }
        });
      }
      if (M.phase === 'play' && M.opts.timeLimit > 0 && M.t >= M.opts.timeLimit - 1e-9) endByTime();
    };

    M.remaining = function (side) {
      var team = M.teams[side];
      if (!team.q || M.opts.qLimit <= 0) return Infinity;
      return Math.max(0, M.opts.qLimit - (M.t - team.q.start));
    };
    M.matchRemaining = function () {
      if (!(M.opts.timeLimit > 0)) return Infinity;
      return Math.max(0, M.opts.timeLimit - M.t);
    };

    M.summary = function () {
      var out = {};
      ['left', 'right'].forEach(function (sd) {
        var t = M.teams[sd], secs = [], n;
        t.entries.forEach(function (e) { if (e.result === 'correct') secs.push(e.sec); });
        n = secs.length;
        out[sd] = {
          name: t.name, correct: t.correct, wrong: t.wrong, timeouts: t.timeouts,
          bursts: t.bursts, exhausts: t.exhausts,
          avgSec: n ? secs.reduce(function (a, b) { return a + b; }, 0) / n : 0,
          fastestSec: n ? Math.min.apply(null, secs) : 0
        };
      });
      out.draw = !!M.draw;
      out.winner = M.winner;
      out.reason = M.endReason;
      out.x = M.x;
      out.elapsed = M.t;
      out.award = M.drawAward;
      return out;
    };

    M.wrongEntries = function (side) {
      return M.teams[side].entries.filter(function (e) { return e.wrongCount > 0 || e.result === 'timeout'; });
    };

    return M;
  }

  MT.createMatch = createMatch;
  MT.MATCH_TEAM_SIZE = TEAM_SIZE;
})(window.MT = window.MT || {});
