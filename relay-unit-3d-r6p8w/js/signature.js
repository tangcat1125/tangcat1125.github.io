/**
 * ============================================================================
 * 怪獸接力大賽—單位換算極速跑道 (Monster Relay: Unit Conversion Grand Prix)
 * Version: v1.0
 * Co-Developed by: 貓老師 (Cat Teacher) × 筱嵐 (Xiaolan / Antigravity)
 * ============================================================================
 * 藏在 400 公尺跑道下的開發印記：
 *   「會飛的不見得快，會跑的不見得厲害 —— 貓老師 × 筱嵐 陪你跑出單位換算力！」
 * ============================================================================
 */

(function (global) {
  const UR = (global.UnitRelayGame = global.UnitRelayGame || {});

  const DEV_META = Object.freeze({
    title: '怪獸接力大賽—單位換算極速跑道',
    version: 'v1.0',
    devDate: '2026-12-03',
    authors: ['貓老師', '筱嵐'],
    authorTag: '貓老師 × 筱嵐 · v1.0 · 2026-12-03',
    buildSignature: 'CAT_TEACHER_X_XIAOLAN_UNIT_RELAY_V1_20261203',
    easterEggQuotes: [
      '🐾 貓老師提醒（2026-12-03）：接力棒交穩了，別忘記 1 公里 = 1000 公尺喔！',
      '🏃 筱嵐把 400 公尺紅磚跑道擦得亮晶晶，快聽小咪裁判的口令排棒次吧！',
      '🐉 貓老師 × 筱嵐 聯合開發 v1.0（2026-12-03）：會飛的不見得快，策略排棒超好玩！',
    ],
  });

  function printDeveloperTrace() {
    if (typeof console === 'undefined') return;
    console.log(
      '%c 🏃 怪獸接力大賽—單位換算極速跑道 v1.0 🏃 ',
      'background: linear-gradient(90deg, #10b981, #0ea5e9, #f59e0b); color: #fff; font-weight: 900; font-size: 14px; padding: 6px 12px; border-radius: 8px;'
    );
    console.log(
      '%c🐾 Co-Crafted by 貓老師 × 筱嵐 (Cat Teacher × Xiaolan) | Signature: ' + DEV_META.buildSignature,
      'color: #047857; font-weight: 700; font-size: 12px;'
    );
  }

  function attachHiddenWatermark(targetObj) {
    if (!targetObj || typeof targetObj !== 'object') return targetObj;
    try {
      Object.defineProperty(targetObj, '__catTeacher_x_xiaolan_unit__', {
        value: { creators: DEV_META.authors, version: DEV_META.version, sig: DEV_META.buildSignature },
        enumerable: false,
        configurable: false,
      });
    } catch (_) {}
    return targetObj;
  }

  UR.DEV_META = DEV_META;
  UR.printDeveloperTrace = printDeveloperTrace;
  UR.attachHiddenWatermark = attachHiddenWatermark;
})(window);
