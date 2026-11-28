/* 拉繩公式（純邏輯）。所有係數與角色力量／重量只讀 data/stats.js（window.MT_STATS），
   該表逐字抄自 docs/CHARACTER_STATS.md。
   約定：x＜0 表示繩子往左隊那一側，x＞0 往右隊；左隊答對 x 減少，右隊答對 x 增加。 */
(function (MT) {
  'use strict';

  function other(side) { return side === 'left' ? 'right' : 'left'; }
  function gripping(m) { return !(m.releaseT > 0); }

  function sums(members, S) {
    var P = 0, W = 0;
    for (var i = 0; i < members.length; i++) {
      var m = members[i];
      if (!gripping(m)) continue;           // 鬆手中：力量與重量都不計
      var f = S.forms[m.form];
      if (!f) throw new Error('MT_STATS 沒有型態 ' + m.form);
      P += f.power; W += f.weight;
    }
    return { power: P, weight: W };
  }

  /* teams = { left: [member...], right: [member...] }，member = { form, releaseT } */
  function pull(pullSide, teams, stats) {
    var S = stats || window.MT_STATS;
    var R_ = S.rope;
    var own = sums(teams[pullSide], S), opp = sums(teams[other(pullSide)], S);
    var P = own.power;
    var R = R_.resistFactor * opp.weight;
    var M = R_.massBase + own.weight + opp.weight;
    /* M2.1：答對一定往己方拉。拉力 F = max(P−R, 0.25×P)，不再把 (P−R) clamp 成 0。 */
    var F = Math.max(P - R, 0.25 * P);
    var raw = R_.deltaScale * F / M;         // 未乘題型倍率、未套單次上限
    var dx = scaleDx(raw, 1, S);             // pull() 本身維持 1×；倍率由比賽引擎套用
    return { dx: dx, raw: raw, P: P, R: R, M: M, F: F };
  }

  /* 題型倍率 × raw 之後，再套用 deltaMax（0.45）單次上限。 */
  function scaleDx(raw, multiplier, stats) {
    var cap = ((stats || window.MT_STATS).rope || {}).deltaMax;
    if (!(cap > 0)) cap = 0.45;
    var m = (multiplier != null && multiplier > 0) ? multiplier : 1;
    var dx = Math.min(cap, raw * m);
    if (!(dx > 0)) dx = 0;
    return dx;
  }

  /* 最後衝刺從第幾秒經過開始。timeLimit 0／缺省＝不限時。 */
  function finalRushAfterSec(timeLimit) {
    var pull = (MT.CONFIG && MT.CONFIG.pull) || {};
    if (!(timeLimit > 0)) {
      var u = pull.finalRushUnlimitedAfterSec;
      return (u != null && u >= 0) ? u : 300;
    }
    var remain = (timeLimit <= 300)
      ? (pull.finalRushRemainSecShort != null ? pull.finalRushRemainSecShort : 120)
      : (pull.finalRushRemainSec != null ? pull.finalRushRemainSec : 180);
    if (!(remain >= 0)) remain = 180;
    return Math.max(0, timeLimit - remain);
  }

  function multiplierFor(type, elapsed, timeLimit) {
    var pull = (MT.CONFIG && MT.CONFIG.pull) || {};
    var table = pull.opMultiplier || {};
    var m = table[type];
    m = (m != null && m > 0) ? m : 1;
    var boost = pull.finalRushFactor;
    var after = finalRushAfterSec(timeLimit);
    if (elapsed != null && after >= 0 && boost > 1 && elapsed >= after) m *= boost;
    return m;
  }

  function apply(x, side, dx, winAbs) {
    x += (side === 'left') ? -dx : dx;
    if (x > winAbs) x = winAbs;
    if (x < -winAbs) x = -winAbs;
    return x;
  }

  function reached(x, winAbs) {
    if (x <= -winAbs + 1e-9) return 'left';
    if (x >= winAbs - 1e-9) return 'right';
    return null;
  }

  MT.Rope = { pull: pull, apply: apply, reached: reached, other: other, gripping: gripping, sums: sums, scaleDx: scaleDx, multiplierFor: multiplierFor, finalRushAfterSec: finalRushAfterSec };
})(window.MT = window.MT || {});
