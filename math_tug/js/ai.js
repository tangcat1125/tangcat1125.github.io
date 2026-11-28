/* 電腦隊（1 組模式）：程式模擬作答，吃和真人同一套出題、計時、拉繩規則。
   程度＝國小三到五年級中等。數值（秒、正確率）依題目種類，皆為預設，可調。 */
(function (MT) {
  'use strict';

  var PROFILE = {
    add_1d:    { mean: 4.0,  sd: 1.2, acc: 0.93 },
    sub_1d:    { mean: 4.5,  sd: 1.3, acc: 0.92 },
    mul_1d:    { mean: 5.0,  sd: 1.5, acc: 0.90 },
    addsub_2d: { mean: 8.5,  sd: 2.5, acc: 0.84 },
    mul_2d:    { mean: 10.0, sd: 3.0, acc: 0.82 },
    addsub_3d: { mean: 13.0, sd: 4.0, acc: 0.78 },
    mul_1x3:   { mean: 14.0, sd: 4.0, acc: 0.75 },
    addsub_4d: { mean: 17.0, sd: 5.0, acc: 0.70 }
  };
  var MIN_THINK = 1.2;

  function create(side, rng, opts) {
    opts = opts || {};
    var speed = opts.speed || 1;          // <1 更快、>1 更慢
    var st = { nextAt: Infinity, attempts: 0, kind: null };

    function prof(kind) { return PROFILE[kind] || PROFILE.addsub_2d; }
    function think(kind) {
      var p = prof(kind);
      return Math.max(MIN_THINK, rng.normal(p.mean, p.sd)) * speed;
    }
    function retry(kind) {
      var p = prof(kind);
      return Math.max(MIN_THINK, rng.normal(p.mean * 0.45, p.sd * 0.4)) * speed;
    }
    function wrongValue(q) {
      var cands = [q.answer + 1, q.answer - 1, q.answer + 10, q.answer - 10, q.answer + 2];
      var v, tries = 0;
      do { v = rng.pick(cands); tries++; } while ((v < 0 || v === q.answer) && tries < 20);
      if (v < 0 || v === q.answer) v = q.answer + 1;
      return v;
    }

    return {
      side: side,
      profile: PROFILE,
      onNewQuestion: function (q, t, match) {
        st.attempts = 0; st.kind = q.kind;
        st.nextAt = t + think(q.kind);
        match.emit({ type: 'ai_thinking', side: side });
      },
      update: function (t, match) {
        if (match.phase !== 'play' || t < st.nextAt) return;
        var team = match.teams[side];
        if (!team.q) return;
        var p = prof(st.kind);
        var acc = st.attempts === 0 ? p.acc : Math.min(0.97, p.acc + 0.12);
        var ok = rng() < acc;
        var v = ok ? team.q.answer : wrongValue(team.q);
        match.emit({ type: ok ? 'ai_correct' : 'ai_wrong', side: side });
        st.nextAt = Infinity;
        if (!ok) { st.attempts++; st.nextAt = t + retry(st.kind); }
        match.submit(side, v);          // 答對會換題並重設 nextAt
      }
    };
  }

  MT.AI = { create: create, PROFILE: PROFILE };
})(window.MT = window.MT || {});
