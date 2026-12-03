/* ============================================================================
 * satan_portrait.js — 純麥塊方塊像素風「西裝撒旦」立繪（Voxel Block Style）
 * 所有部位皆由立體方塊與像素格組成，100% 呼應麥塊世界觀！
 * ============================================================================ */
(function (root) {
  'use strict';

  function getSatanSVG(mood = 'smug') {
    const isBusted = mood === 'busted';
    const isDeal = mood === 'deal';

    // Pixelated blocky eyebrows
    const brows = isBusted
      ? `<rect x="52" y="66" width="22" height="6" fill="#18081e"/>
         <rect x="106" y="66" width="22" height="6" fill="#18081e"/>`
      : `<rect x="50" y="64" width="16" height="6" fill="#18081e"/>
         <rect x="64" y="68" width="14" height="6" fill="#18081e"/>
         <rect x="114" y="64" width="16" height="6" fill="#18081e"/>
         <rect x="102" y="68" width="14" height="6" fill="#18081e"/>`;

    // Pixelated blocky mouth + fangs
    const mouth = isBusted
      ? `<rect x="74" y="102" width="32" height="6" fill="#2b0816"/>
         <rect x="78" y="98" width="24" height="4" fill="#2b0816"/>`
      : `<rect x="70" y="100" width="40" height="6" fill="#2b0816"/>
         <rect x="66" y="96" width="6" height="6" fill="#2b0816"/>
         <rect x="108" y="96" width="6" height="6" fill="#2b0816"/>
         <rect x="76" y="104" width="6" height="6" fill="#ffffff"/>
         <rect x="98" y="104" width="6" height="6" fill="#ffffff"/>`;

    const sweat = isBusted
      ? `<rect x="128" y="58" width="8" height="14" fill="#38bdf8"/>
         <rect x="130" y="54" width="4" height="4" fill="#bae6fd"/>`
      : '';

    // Voxel Red Rotary Hotline Phone / Goblet on Deal mood
    const prop = isDeal
      ? `<g transform="translate(128, 118)">
           <rect x="4" y="4" width="26" height="20" fill="#dc2626"/>
           <rect x="26" y="4" width="6" height="20" fill="#991b1b"/>
           <rect x="0" y="-4" width="34" height="8" fill="#ef4444"/>
           <rect x="10" y="8" width="12" height="12" fill="#f8fafc"/>
           <rect x="14" y="12" width="4" height="4" fill="#f59e0b"/>
         </g>`
      : '';

    return `
<svg viewBox="0 0 180 180" width="142" height="142" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" style="display:block;margin:0 auto;filter:drop-shadow(0 8px 18px rgba(139,92,246,0.45));">
  <!-- Blocky Pixel Frame -->
  <rect x="6" y="6" width="168" height="168" fill="#1e0b36" stroke="#f59e0b" stroke-width="6"/>
  <rect x="14" y="14" width="152" height="152" fill="#2e1065"/>
  <!-- Pixel Hellfire Background Blocks -->
  <rect x="22" y="118" width="14" height="40" fill="#4c1d95"/>
  <rect x="144" y="112" width="14" height="46" fill="#4c1d95"/>
  <rect x="36" y="132" width="10" height="26" fill="#6d28d9"/>
  <rect x="134" y="128" width="10" height="30" fill="#6d28d9"/>

  <!-- Voxel Executive Suit Shoulders (Blocky 3D shading) -->
  <rect x="28" y="126" width="110" height="44" fill="#1e1b2e"/>
  <rect x="138" y="126" width="16" height="44" fill="#0f0d1a"/>
  <!-- Crisp Pixel Shirt & Crimson Tie -->
  <rect x="74" y="126" width="32" height="34" fill="#f8fafc"/>
  <rect x="84" y="126" width="12" height="44" fill="#be123c"/>
  <rect x="82" y="142" width="16" height="4" fill="#facc15"/>
  <!-- Suit Lapels -->
  <rect x="64" y="126" width="10" height="34" fill="#312e4a"/>
  <rect x="106" y="126" width="10" height="34" fill="#312e4a"/>

  <!-- Stepped Minecraft Devil Horns (Left & Right) -->
  <rect x="44" y="34" width="14" height="14" fill="#991b1b"/>
  <rect x="34" y="22" width="14" height="14" fill="#7f1d1d"/>
  <rect x="28" y="12" width="10" height="12" fill="#1c1917"/>
  <rect x="36" y="28" width="12" height="4" fill="#facc15"/>

  <rect x="122" y="34" width="14" height="14" fill="#991b1b"/>
  <rect x="132" y="22" width="14" height="14" fill="#7f1d1d"/>
  <rect x="142" y="12" width="10" height="12" fill="#1c1917"/>
  <rect x="132" y="28" width="12" height="4" fill="#facc15"/>

  <!-- Voxel Cube Head (Front Lit + Right Shadow Side!) -->
  <rect x="44" y="42" width="84" height="84" fill="#dc2626"/>
  <rect x="128" y="42" width="14" height="84" fill="#991b1b"/>
  <!-- Pixelated Top Hair Blocks -->
  <rect x="42" y="38" width="88" height="20" fill="#180820"/>
  <rect x="130" y="38" width="14" height="24" fill="#0d0414"/>
  <rect x="52" y="42" width="60" height="6" fill="#4c1d95"/>

  <!-- Blocky Golden Eyes -->
  <rect x="54" y="76" width="22" height="12" fill="#18081e"/>
  <rect x="60" y="78" width="12" height="8" fill="#fbbf24"/>
  <rect x="64" y="78" width="4" height="8" fill="#18081e"/>

  <rect x="104" y="76" width="22" height="12" fill="#18081e"/>
  <rect x="110" y="78" width="12" height="8" fill="#fbbf24"/>
  <rect x="114" y="78" width="4" height="8" fill="#18081e"/>

  <!-- Pixel Square Gold Monocle -->
  <rect x="100" y="72" width="30" height="20" fill="rgba(254,240,138,0.16)" stroke="#facc15" stroke-width="3"/>
  <rect x="128" y="92" width="3" height="28" fill="#facc15"/>

  <!-- Pixel Goatee -->
  <rect x="82" y="114" width="16" height="12" fill="#180820"/>
  ${brows}
  ${mouth}
  ${sweat}
  ${prop}
</svg>`;
  }

  root.DreamCity = root.DreamCity || {};
  root.DreamCity.SatanArt = { getSatanSVG };
})(typeof window !== 'undefined' ? window : globalThis);
