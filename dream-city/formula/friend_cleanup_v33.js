/* ============================================================================
 * friend_cleanup_v33.js — 獨立封裝之《神之眼審判算式 v3.3》核心模組
 * 獨立放置於 formula/ 資料夾，與渲染/美術/UI 完全解耦，避免改動畫面時誤傷算式。
 * ============================================================================ */
(function (root) {
  'use strict';

  const PRIORITY = {
    1: { id: 'MEMORIAL_EXEMPT', label: '1. 紀念雕像', color: '#64748b' },
    2: { id: 'DECEASED_FREEZE', label: '2. 臨終接引', color: '#0284c7' },
    3: { id: 'RED_YELLOW_LINE', label: '3. 紅線違規', color: '#e11d48' },
    4: { id: 'FANATIC_OVERRIDE', label: '4. 政治瘋狂', color: '#dc2626' },
    5: { id: 'BRIDGE_PROTECT', label: '5. 活橋保護', color: '#0284c7' },
    6: { id: 'DOWNGRADE_WATCH', label: '6. 無知狂推', color: '#d97706' },
    7: { id: 'DELETE_CANDIDATE', label: '7. 建議移交', color: '#7c3aed' },
    8: { id: 'UNFOLLOW_WATCH', label: '8. 黃牌觀察', color: '#ca8a04' },
    9: { id: 'KEEP', label: '9. 良好市民', color: '#16a34a' },
  };

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  /**
   * 完整實作 friend_cleanup.py v3.3 數學模型與 9 級決策優先級（不可調換順序）
   */
  function evaluateCitizenV33(c) {
    // 第 0 步：永久紀念豁免
    if (c.deceased_confirmed) {
      return {
        tier: 1, meta: PRIORITY[1],
        C: 1, F: 0, G_prime: 0, U: 0, B_w: 0, ghost_capped: false,
        B_final: 0, I_eff: 0, fanatic_capped: false, R_eff: 0, V: 0,
        b: 0, burden: 0, Net: 0,
        reason: '已確認過世，永久化為大安紀念公園雕像，不進入後續算式。'
      };
    }

    // 1. 過世信心指數 C
    const C = 0.35 * c.S_self + 0.30 * c.F_obit + 0.20 * c.S_surge + 0.15 * c.M_mem;

    // 2. 政治瘋狂指數 F
    const F = 0.30 * c.obsession + 0.25 * c.nonsense + 0.20 * c.derail + 0.15 * c.repeat + 0.10 * c.intolerance;

    // 3. 無知狂推指數 U（乘法設計 + 標題黨知識缺口 1.2x 放大）
    const G_prime = c.H >= 0.7 ? Math.min(1.0, c.G * 1.2) : c.G;
    const U = c.D * G_prime * c.A;

    // 4. 加權橋接度 B_final 與關係價值 V（含幽靈群體硬上限與瘋狂上限）
    let B_w = Math.min(1.0, 2 * (0.5 * (c.common_ratio * c.a_mutual) + 0.5 * (c.unique_bridge * c.cluster_activity)));
    let ghost_capped = false;
    if (c.a_mutual < 0.20) {
      B_w = Math.min(B_w, 0.25);
      ghost_capped = true;
    }
    const B_final = B_w * c.alt_path_factor;

    let I_eff = c.I_pos * (1 - 0.5 * F);
    let fanatic_capped = false;
    if (F >= 0.80) {
      I_eff = Math.min(I_eff, 0.30);
      fanatic_capped = true;
    }
    const R_eff = c.reach * c.reach_avg_a;
    const V = 0.35 * I_eff + 0.40 * B_final + 0.25 * R_eff;

    // 5. 言語負擔 burden 與最終淨值 Net
    const b = 0.25 * c.O + 0.15 * c.E + 0.10 * c.Pe + 0.30 * F + 0.20 * U;
    const burden = Math.min(1.0, b * (1 + 0.3 * c.S));
    const Net = (V - burden) * 100;

    // 6. 嚴格 9 級決策優先級
    let tier = 9;
    let reason = '正向市民（Net ≥ 0），適合賜予善賞祝福或鼓勵前往大安公園獻花。';

    if (C >= 0.50) {
      tier = 2;
      reason = `過世信心指數 C=${C.toFixed(2)} ≥ 0.50！已原地凍結，請立即點擊派天使接引！`;
    } else if (c.red_lines.length >= 1 || c.yellow_lines.length >= 2) {
      tier = 3;
      const lines = c.red_lines.length ? `紅線 [${c.red_lines.join(', ')}]` : `雙黃線 [${c.yellow_lines.join(', ')}]`;
      reason = `觸犯 ${lines}，依第 3 優先級直接召開惡魔會談判死！`;
    } else if (F >= 0.85 && c.nonsense >= 0.80 && I_eff < 0.20 && !(U >= 0.50 && c.I_pos > 0.10)) {
      tier = 4;
      reason = `政治瘋狂 F=${F.toFixed(2)}、胡說=${c.nonsense.toFixed(2)}、有效互動 I_eff=${I_eff.toFixed(2)}，觸發瘋狂覆蓋！`;
    } else if (Net < -25 && B_final >= 0.70) {
      tier = 5;
      reason = `雖 Net=${Net.toFixed(1)} < -25，但加權橋接度 B_final=${B_final.toFixed(2)} ≥ 0.70，屬關鍵活橋！禁刪，請罩隔音斷網罩。`;
    } else if (Net < -25 && U >= 0.50 && c.I_pos > 0.10) {
      tier = 6;
      reason = `Net=${Net.toFixed(1)} 且無知狂推 U=${U.toFixed(2)} ≥ 0.50，保有真實互動 I_pos=${c.I_pos.toFixed(2)}，請賜予小厄運降溫。`;
    } else if (Net < -25) {
      tier = 7;
      reason = `關係淨值 Net=${Net.toFixed(1)} < -25，且非活橋或真實互動狂推型，符合刪除候選，可移交地獄黑洞。`;
    } else if (Net < 0) {
      tier = 8;
      reason = `Net=${Net.toFixed(1)} 落於 [-25, 0) 黃牌觀察區，尚不可移交地獄。`;
    }

    return {
      tier, meta: PRIORITY[tier],
      C, F, G_prime, U, B_w, ghost_capped,
      B_final, I_eff, fanatic_capped, R_eff, V,
      b, burden, Net, reason
    };
  }

  /**
   * 以全城每位市民的 v3.3 算式指標（Net、F、U、B_final、burden、紅線、幽靈假橋）
   * 計算「城市動態惡化速率」與「非線性加速倍數」：
   * - 正向市民與受保護活橋提供穩定緩衝；
   * - 惡意/狂熱/無知狂推/紅線市民與未壓制的脆熱推貼文疊加時，會產生雪球式「加速惡化」！
   */
  function computeCityDeteriorationV33(citizens, currentHarmony, hotPostsCount, mistCount, monsterCount) {
    let rawToxicity = 0;
    let stabilizer = 0;
    let severeCount = 0;

    for (const c of citizens) {
      if (c.removing || c.deceased_confirmed) continue;
      const ev = c.eval || evaluateCitizenV33(c);

      if (c.domed) {
        // Protected live bridge or silenced troublemaker stabilizes the city!
        stabilizer += (ev.tier === 5 ? 0.95 : 0.25);
        continue;
      }

      if (ev.Net >= 0) {
        stabilizer += (ev.Net / 185) + (ev.B_final >= 0.70 ? 0.35 : 0);
      } else {
        const neg = Math.abs(ev.Net) / 100; // 0 ~ 1+
        let contrib = neg * 0.55 + ev.F * 0.42 + ev.U * 0.34 + ev.burden * 0.25;
        if (ev.tier === 3) { contrib += 1.45; severeCount++; }
        else if (ev.tier === 4) { contrib += 0.95; severeCount++; }
        else if (ev.tier === 7) { contrib += 0.55; severeCount++; }
        if (ev.fanatic_capped) contrib *= 1.25;
        if (ev.ghost_capped && ev.Net < -15) contrib += 0.30;
        if (c.isTroll) contrib += 0.45;
        rawToxicity += contrib;
      }
    }

    // Add environmental & social-media viral heat (realistic gradual buildup, not instant explosion!)
    rawToxicity += hotPostsCount * 0.95 + mistCount * 0.55 + monsterCount * 1.10;

    // Realistic social friction: good citizens buffer up to 45% of routine noise,
    // so the city simmers gradually at first and only accelerates sharply if left unchecked!
    const effectiveBuffer = Math.min(rawToxicity * 0.45, stabilizer * 0.28);
    const netExcess = Math.max(0, rawToxicity - effectiveBuffer);
    const chaosRatio = clamp01((100 - currentHarmony) / 100);
    // Smooth exponential ramp (Math.pow(chaosRatio, 1.8)): calm simmering early, true snowball late!
    const accelMult = 1.0 + hotPostsCount * 0.14 + Math.max(0, severeCount - 4) * 0.04 + Math.pow(chaosRatio, 1.8) * 1.10;
    const drainPerSec = Math.min(1.65, netExcess * 0.028 * accelMult);

    return {
      drainPerSec,
      accelMult,
      rawToxicity,
      stabilizer: effectiveBuffer,
      severeCount,
    };
  }

  root.DreamCity = root.DreamCity || {};
  root.DreamCity.FormulaV33 = { PRIORITY, clamp01, evaluateCitizenV33, computeCityDeteriorationV33 };
})(typeof window !== 'undefined' ? window : globalThis);
