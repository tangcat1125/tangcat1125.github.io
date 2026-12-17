"use strict";

/* =========================================================================
   兒少保護故事：小宇與小晴的七天 — 隱藏製作名單
   Antigravity + Muse (咪咪) + 貓老師 (https://www.facebook.com/kemi.tang)
   ========================================================================= */
const STORY_CREDITS = Object.freeze({
  project: "兒少保護故事：小宇與小晴的七天",
  team: Object.freeze([
    { id: "antigravity", name: "Antigravity", role: "架構師與互動系統實作" },
    { id: "muse", name: "Muse（咪咪）", role: "創意靈感與守護小幫手" },
    { id: "catTeacher", name: "貓老師", role: "課程設計與教學總監", url: "https://www.facebook.com/kemi.tang" }
  ]),
  facebook: "https://www.facebook.com/kemi.tang",
  signature: "Antigravity × Muse(咪咪) × 貓老師"
});

window.__STORY_CREDITS__ = STORY_CREDITS;

(function logHiddenCredits() {
  try {
    console.log(
      "%c🛡️ 兒少保護故事：小宇與小晴的七天 %c\n" +
      "製作團隊：Antigravity ＋ Muse（咪咪）＋ 貓老師\n" +
      "貓老師臉書：https://www.facebook.com/kemi.tang",
      "background:#0e7c86;color:#fff;font-weight:900;padding:4px 10px;border-radius:6px;font-size:13px;",
      "color:#0e7c86;font-weight:700;font-size:12px;line-height:1.8;"
    );
  } catch (e) {}
})();
