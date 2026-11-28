/* 可調參數集中處。數值與角色力量／重量表（data/stats.js）分開：這裡只放比賽規則與介面選項。 */
(function (MT) {
  'use strict';
  MT.CONFIG = {
    match: {
      /* 整場時限（秒）：5／8／10 分鐘，0＝不限時。預設 8 分鐘。GM 定案。 */
      timeOptions: [300, 480, 600, 0],
      timeLimitSec: 480
    },
    /* 各題型拉繩倍率：答對後 δx = min(0.45, raw×有效倍率)。不改 CHARACTER_STATS。
       有效倍率 = opMultiplier[題型]；進入「最後衝刺」後再乘 finalRushFactor，然後才封頂。
       衝刺起點依時限：剩餘 finalRushRemainSec（預設 180）秒；時限 ≤300 秒改用
       finalRushRemainSecShort（120）；不限時則從經過 finalRushUnlimitedAfterSec（300）秒起。
       因此 8 分鐘＝經過 300、10 分鐘＝420、5 分鐘＝180、不限時＝300。
       mix 由 0.70 調到 0.78（下一整段）後撞限 ≤5／20。mul_2d 維持 1.25（GM 接受 7／20 撞限），
       不跨到 1.51，以免淨 4 題變成淨 3 題、中位從約 372s 掉到約 152s。 */
    pull: {
      opMultiplier: {
        add_1d: 1.0,
        addsub_2d: 1.6,
        addsub_3d: 1.3,
        addsub_4d: 1.3,
        add_adv: 1.35,
        mul_1d: 1.4,
        mul_2d: 1.25,
        mul_1x3: 1.0,
        mul_adv: 1.25,
        mix: 0.78
      },
      finalRushRemainSec: 180,
      finalRushRemainSecShort: 120,
      finalRushUnlimitedAfterSec: 300,
      finalRushFactor: 1.8
    },
    /* M2.2 連續答對／答錯（使用者：連對八次爆發、雙方爆發拉鋸、連錯八次脫力）。
       有效倍率 = 題型倍率 ×（最後衝刺）×（爆發 1.2）×（脫力 0.2），乘完才套 0.45 單次上限。
       burstStreak／exhaustStreak 設 0 代表關閉該機制（模擬對照用）。 */
    streak: {
      burstStreak: 8,          // 連續答對幾題觸發爆發（觸發後該隊計數歸零）
      burstSec: 4,             // 爆發持續秒數
      burstFactor: 1.2,        // 爆發期間答對的拉力倍率
      burstDrift: 0.04,        // 爆發期間繩子額外往該隊多拉的總量（依 dt 平滑分配）
      clashWobbleAmp: 0.12,    // 拉鋸：繩子畫面左右晃動幅度（公尺，只做視覺，不動 match.x）
      clashWobbleHz: 2.5,      // 拉鋸：晃動頻率
      exhaustStreak: 8,        // 連續答錯（含逾時）幾次觸發脫力
      exhaustFactor: 0.2,      // 脫力時下一次答對的拉力倍率（只作用一題）
      bannerSec: 1.5           // 爆發／拉鋸／脫力橫幅顯示秒數
    },
    /* 物理地面線：所有角色在任何動畫幀的最低世界座標皆不可低於此高度 */
    physics: {
      groundY: 0.016,
      warnPen: 0.03
    },
    /* 答題中進化條件：每答對幾題觸發一次該隊進化選擇，未選幾秒後自動進化 */
    evolve: {
      everyCorrect: 5,
      autoPickSec: 8
    }
  };
})(window.MT = window.MT || {});
