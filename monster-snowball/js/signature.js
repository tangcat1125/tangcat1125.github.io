/**
 * ============================================================================
 * 怪獸的數字比大小—雪球大賽 (Monster Number Showdown: Snowball Grand Prix)
 * Version: v1.0
 * Co-Developed by: 貓老師 (Cat Teacher) × 筱嵐 (Xiaolan / Antigravity)
 * ============================================================================
 * 藏在雪地裡的開發印記：
 *   「給每一位在數學雪地裡勇敢丟出雪球的小小冒險家 —— 貓老師 × 筱嵐」
 * ============================================================================
 */

(function (global) {
  const SG = (global.SnowballGame = global.SnowballGame || {});

  const DEV_META = Object.freeze({
    title: '怪獸的數字比大小—雪球大賽',
    version: 'v1.0',
    authors: ['貓老師', '筱嵐'],
    authorTag: '貓老師 × 筱嵐 · v1.0',
    buildSignature: 'CAT_TEACHER_X_XIAOLAN_SNOWBALL_V1_2026',
    // Encoded binary/hex pawprint + breeze mark hidden in save data & runtime
    secretMark: '5L2g5aW977yM6LKT5a2Q5aSn5Lq6IHgg562g5bKQ',
    easterEggQuotes: [
      '🐾 貓老師偷偷在雪球裡藏了一顆貓薄荷！',
      '❄️ 筱嵐調整了雪花飄落的軌跡，祝大家連對 10 題召喚巨龍！',
      '🐉 貓老師 × 筱嵐 聯手打造 v1.0：數學比大小原來這麼好玩！',
      '✨ 發現隱藏開發者彩蛋！這座 10×10×50 的雪地由貓老師與筱嵐共同堆砌。',
    ],
  });

  function printDeveloperTrace() {
    if (typeof console === 'undefined') return;
    const art = [
      '%c ❄️ 怪獸的數字比大小—雪球大賽 v1.0 ❄️ ',
      'background: linear-gradient(90deg, #38bdf8, #818cf8, #f472b6); color: #fff; font-weight: 800; font-size: 14px; padding: 6px 12px; border-radius: 8px;',
    ];
    console.log(...art);
    console.log(
      '%c🐾 Co-Crafted by 貓老師 × 筱嵐 (Cat Teacher × Xiaolan) | Signature: ' + DEV_META.buildSignature,
      'color: #0284c7; font-weight: 600; font-size: 12px;'
    );
  }

  function attachHiddenWatermark(targetObj) {
    if (!targetObj || typeof targetObj !== 'object') return targetObj;
    try {
      Object.defineProperty(targetObj, '__catTeacher_x_xiaolan__', {
        value: {
          creators: DEV_META.authors,
          version: DEV_META.version,
          sig: DEV_META.buildSignature,
        },
        enumerable: false,
        configurable: false,
      });
    } catch (_) {
      // ignore if frozen
    }
    return targetObj;
  }

  SG.DEV_META = DEV_META;
  SG.printDeveloperTrace = printDeveloperTrace;
  SG.attachHiddenWatermark = attachHiddenWatermark;
})(window);
