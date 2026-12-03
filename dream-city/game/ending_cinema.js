/* ============================================================================
 * ending_cinema.js — 電影級結局動畫（壞結局 3 幕＋好結局 2 幕，套回我們的 MP3 音樂）
 * 壞結局：
 *   1. 天空金色召喚陣：上視角拍黑暗夜空，撒旦畫出金色召喚陣，6 隻元素龍降臨
 *   2. 龍群肆虐特寫 × 人偶逃竄景深特寫：
 *      - 6 隻元素龍（火、冰、暗、光、土、木）忠實微體素特寫表情＋招牌特技噴射
 *      - 市民人偶驚恐臉部特寫＋背景景深霧化的巨龍破壞都市
 *   3. 城市變地獄！台北麥塊城淪為熔岩煉獄
 * 好結局：
 *   1. 上帝繼續在雲端蓋被子睡覺（ZZZ），撒旦在旁邊拿紅色轉盤熱線狂打電話
 *   2. 城市照常運作，iPhone 17 Pro「夢幻城脆」照常不斷發文轉傳（毀滅指數沒到！）
 * ============================================================================ */
(function (root) {
  'use strict';

  // Exact palettes from D:\game\flydragon\enemies\dragons\*
  const DRAGONS = [
    {
      id: 'fire', name: '炎龍', skill: '煉獄龍息',
      dk: '#7c141c', main: '#b4202a', lt: '#d63a35',
      belly: '#f0cc88', horn: '#2a2428', hornTip: '#52454c',
      spine: '#e8a838', eye: '#fde047', breathA: '#ff4500', breathB: '#fde047',
      winged: true,
    },
    {
      id: 'ice', name: '冰霜巨龍', skill: '極寒冰息・暴風冰雹',
      dk: '#103363', main: '#246bb3', lt: '#5ba8e8',
      belly: '#dff4ff', horn: '#7dd3fc', hornTip: '#e6f9ff',
      spine: '#38bdf8', eye: '#e0f2fe', breathA: '#0ea5e9', breathB: '#e0f2fe',
      winged: true,
    },
    {
      id: 'dark', name: '深淵暗龍', skill: '深淵黑洞重力漩渦',
      dk: '#12101a', main: '#1e182e', lt: '#31244d',
      belly: '#2c223c', horn: '#161221', hornTip: '#4c1d95',
      spine: '#9333ea', eye: '#e11d48', breathA: '#7c3aed', breathB: '#f43f5e',
      winged: true,
    },
    {
      id: 'light', name: '聖光天龍', skill: '聖光審判箭雨',
      dk: '#cbd5e1', main: '#f8fafc', lt: '#fffbeb',
      belly: '#fde68a', horn: '#fde68a', hornTip: '#fffef5',
      spine: '#fbbf24', eye: '#fef08a', breathA: '#f59e0b', breathB: '#fef9c3',
      winged: true, halo: true,
    },
    {
      id: 'earth', name: '大地岩龍', skill: '地裂岩刺衝擊',
      dk: '#3d3028', main: '#5c4636', lt: '#7c5e46',
      belly: '#a8a29e', horn: '#57534e', hornTip: '#f59e0b',
      spine: '#f59e0b', eye: '#fbbf24', breathA: '#d97706', breathB: '#fde68a',
      winged: false,
    },
    {
      id: 'wood', name: '森靈古龍', skill: '飛葉荊棘風暴',
      dk: '#1e4d38', main: '#2d6a4f', lt: '#52b788',
      belly: '#d8f3dc', horn: '#5c3d28', hornTip: '#f472b6',
      spine: '#f472b6', eye: '#bbf7d0', breathA: '#16a34a', breathB: '#f472b6',
      winged: false, antlers: true,
    },
  ];

  // Crisp blocky voxel brick helper
  function vRect(ctx, x, y, w, h, fill, hi, sh) {
    ctx.fillStyle = fill;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    if (hi) {
      ctx.fillStyle = hi;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.max(2, Math.round(h * 0.16)));
    }
    if (sh) {
      ctx.fillStyle = sh;
      ctx.fillRect(Math.round(x), Math.round(y + h - Math.max(2, h * 0.16)), Math.round(w), Math.max(2, Math.round(h * 0.16)));
    }
  }

  // Draw a crisp Minecraft 8x8 pixel-grid head (shared with Intro Cinema aesthetic!)
  function drawMCHead(ctx, cx, cy, size, grid, palette, facingRight = true) {
    const px = size / 8;
    ctx.save();
    ctx.translate(cx, cy);
    if (!facingRight) ctx.scale(-1, 1);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const ch = grid[r][c];
        if (ch === '.') continue;
        ctx.fillStyle = palette[ch] || '#fff';
        ctx.fillRect(Math.floor(-size / 2 + c * px), Math.floor(-size / 2 + r * px), Math.ceil(px), Math.ceil(px));
      }
    }
    ctx.restore();
  }

  // Draw a full micro-voxel Dragon silhouette/body for sky descent & city rampage
  function drawFlyingVoxelDragon(ctx, x, y, scale, d, t, dir = 1, breathing = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * scale, scale);
    const flap = Math.sin(t * 7.5 + d.name.length) * 26;

    // Back wing
    if (d.winged) {
      ctx.fillStyle = d.dk;
      ctx.beginPath();
      ctx.moveTo(-8, -8);
      ctx.lineTo(-42, -52 + flap * 0.8);
      ctx.lineTo(-68, -22 + flap);
      ctx.lineTo(-24, 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = d.spine;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Segmented tail with dorsal spines
    for (let i = 0; i < 6; i++) {
      const tx = -28 - i * 14;
      const ty = 4 + Math.sin(t * 6 - i * 0.7) * 7;
      const sz = Math.max(6, 16 - i * 1.8);
      vRect(ctx, tx - sz / 2, ty - sz / 2, sz, sz, i % 2 === 0 ? d.main : d.dk, d.lt, null);
      vRect(ctx, tx - 3, ty - sz / 2 - 5, 6, 5, d.spine);
    }

    // Torso & belly plates
    vRect(ctx, -30, -14, 52, 26, d.main, d.lt, d.dk);
    for (let i = 0; i < 4; i++) {
      vRect(ctx, -24 + i * 11, 5, 9, 8, d.belly);
    }
    for (let i = 0; i < 4; i++) {
      vRect(ctx, -24 + i * 12, -21, 7, 8, d.spine);
    }

    // Front wing (articulated bat-wing voxel spars)
    if (d.winged) {
      ctx.fillStyle = d.main;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(-22, -62 - flap);
      ctx.lineTo(-56, -34 - flap * 0.85);
      ctx.lineTo(-14, 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = d.lt;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Supple Neck + Fierce Micro-Voxel Head
    vRect(ctx, 18, -24, 18, 18, d.main, d.lt, d.dk);
    vRect(ctx, 28, -34, 28, 20, d.main, d.lt, d.dk); // upper snout
    vRect(ctx, 30, -14 + (breathing ? 7 : 0), 24, 9, d.dk); // lower jaw
    // Horns / Antlers / Halo
    vRect(ctx, 22, -48, 7, 16, d.horn, d.hornTip);
    vRect(ctx, 30, -45, 6, 12, d.horn, d.hornTip);
    if (d.antlers) {
      vRect(ctx, 18, -54, 12, 8, d.hornTip);
      vRect(ctx, 32, -52, 10, 7, '#fbcfe8');
    }
    if (d.halo) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(36, -50, 18, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Glowing Eye
    ctx.fillStyle = d.eye;
    ctx.shadowColor = d.eye;
    ctx.shadowBlur = 10;
    ctx.fillRect(38, -28, 7, 6);
    ctx.shadowBlur = 0;

    // Elemental Breath Cone
    if (breathing) {
      const grad = ctx.createLinearGradient(52, -14, 210, 26);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.25, d.breathB);
      grad.addColorStop(0.7, d.breathA);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(50, -16);
      ctx.lineTo(215, -44 + Math.sin(t * 25) * 10);
      ctx.lineTo(215, 44 + Math.cos(t * 22) * 10);
      ctx.lineTo(50, -4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // GORGEOUS SCULPTED ANIME-MICRO-VOXEL DRAGON CLOSE-UP (Roaring & Firing Signature Attack!)
  function drawDragonFaceCloseup(ctx, W, H, d, localT, totalDur) {
    const p = Math.min(1, localT / totalDur);
    const shake = p > 0.25 ? (Math.sin(localT * 55) * 5) : 0;
    const shakeY = p > 0.25 ? (Math.cos(localT * 48) * 4) : 0;

    // Dramatic elemental backdrop with atmospheric rim-light
    const bg = ctx.createRadialGradient(W * 0.45, H * 0.48, 30, W * 0.5, H * 0.5, W * 0.8);
    bg.addColorStop(0, d.breathA);
    bg.addColorStop(0.42, d.dk);
    bg.addColorStop(1, '#04020a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Dynamic anime speed lines radiating from the roaring mouth
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 32; i++) {
      const ang = (i / 32) * Math.PI * 2 + localT * 0.45;
      ctx.beginPath();
      ctx.moveTo(W * 0.52 + Math.cos(ang) * 140, H * 0.52 + Math.sin(ang) * 100);
      ctx.lineTo(W * 0.52 + Math.cos(ang) * W, H * 0.52 + Math.sin(ang) * W);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(W * 0.37 + shake, H * 0.54 + shakeY);
    const sc = Math.min(W, H) / 470;
    ctx.scale(sc, sc);

    const jawAngle = Math.min(1, Math.max(0, (p - 0.10) * 2.8)) * 0.46;
    const poly = (pts, fill, stroke = null, lw = 2) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    };

    // 1. FLOATING GOLDEN HALO (Light Dragon)
    if (d.halo) {
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 8;
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 28;
      ctx.beginPath();
      ctx.ellipse(-28, -175, 118, 22, -0.14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. GRACEFUL SCULPTED S-CURVED DRAGON NECK WITH INTERLOCKING SCALES & DORSAL FINS
    // Dorsal crest blades along back of neck
    for (let i = 0; i < 5; i++) {
      const nx = -105 - i * 32, ny = -85 + i * 34;
      poly([[nx, ny], [nx - 42, ny - 44], [nx - 12, ny + 26]], d.spine, d.lt, 2);
    }
    // Contoured armored neck silhouette
    poly([
      [-90, -90], [-195, -20], [-255, 130], [-265, 220],
      [-55, 220], [-28, 85], [15, 10], [-30, -90]
    ], d.dk, '#09090b', 3);
    // Lit outer neck muscle ridge
    poly([
      [-85, -84], [-175, -18], [-225, 120], [-140, 185], [-45, 70], [0, -10]
    ], d.main);
    // Segmented metallic belly plates running down front of throat
    for (let i = 0; i < 6; i++) {
      const py = 24 + i * 31;
      const px = -26 - i * 16;
      poly([[px, py], [px + 54, py - 10], [px + 42, py + 22], [px - 12, py + 26]], i % 2 === 0 ? d.belly : d.lt, d.dk, 2);
    }

    // 3. SLEEK SWEPT-BACK CURVED TWIN HORNS (Continuous Tapered Crystal/Obsidian!)
    // Back horn (darker for depth)
    poly([
      [-55, -100], [-125, -155], [-210, -195], [-138, -132], [-72, -82]
    ], d.dk, '#09090b', 2.5);
    // Front main swept horn with gleaming highlight ridge
    poly([
      [-72, -96], [-152, -148], [-248, -188], [-164, -120], [-88, -72]
    ], d.horn, '#09090b', 3);
    poly([
      [-78, -94], [-152, -144], [-235, -182], [-158, -134]
    ], d.hornTip);
    // Cheek ear-fin / frill spikes
    poly([[-84, -46], [-165, -72], [-112, -26]], d.spine, d.dk, 2);
    poly([[-82, -18], [-154, -22], [-104, 12]], d.lt, d.dk, 2);

    // Branching Blossom Antlers for Wood Dragon
    if (d.antlers) {
      const blossoms = [[-138, -150], [-185, -172], [-228, -182], [-168, -198], [-112, -168]];
      for (const [bx, by] of blossoms) {
        ctx.fillStyle = '#f472b6';
        ctx.beginPath(); ctx.arc(bx, by, 18, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath(); ctx.arc(bx - 4, by - 4, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(bx, by, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 4. ROARING INNER MOUTH & ARTICULATED SCULPTED LOWER JAW
    ctx.save();
    ctx.translate(14, 10);
    ctx.rotate(jawAngle);
    // Dark inner mouth cavity
    poly([[-22, -18], [136, -6], [122, 24], [-18, 22]], '#18050b');
    // Lower jaw armor + chin spike
    poly([[-24, 6], [148, 2], [136, 36], [56, 48], [-18, 38]], d.dk, '#09090b', 3);
    poly([[8, 28], [128, 22], [116, 40], [22, 44]], d.belly);
    // Curved lower ivory fangs!
    for (let i = 0; i < 4; i++) {
      const fx = 28 + i * 27;
      poly([[fx, 8], [fx + 7, -14 - (i === 3 ? 6 : 0)], [fx + 14, 8]], '#f8fafc', '#cbd5e1', 1.5);
    }
    ctx.restore();

    // Soft radial elemental charge glow inside open throat (NO ugly square box!)
    if (p > 0.14) {
      const mGrad = ctx.createRadialGradient(78, 8, 6, 78, 8, 85);
      mGrad.addColorStop(0, '#ffffff');
      mGrad.addColorStop(0.35, d.breathB);
      mGrad.addColorStop(0.7, d.breathA);
      mGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mGrad;
      ctx.beginPath(); ctx.arc(78, 8, 85, 0, Math.PI * 2); ctx.fill();
    }

    // 5. FIERCE ANGULAR SCULPTED UPPER SKULL & SNOUT
    poly([
      [-92, -92], [18, -104], [84, -76], [176, -54], [192, -28],
      [172, 2], [58, 6], [-24, 16], [-86, -10]
    ], d.main, '#09090b', 3.5);
    // Bright top bevel crest along skull & snout bridge
    poly([
      [-84, -88], [16, -99], [80, -72], [170, -50], [160, -38], [72, -56], [8, -76], [-78, -68]
    ], d.lt);
    // Sharp sculpted nose horn crest!
    poly([[148, -58], [182, -88], [176, -46]], d.spine, d.lt, 2);
    // Cheekbone armor plate
    poly([[-76, -24], [22, -20], [6, 12], [-72, 2]], d.dk);
    // Smoking nostril slit
    poly([[146, -34], [164, -38], [160, -28], [144, -26]], '#09090b');

    // Razor-sharp curved upper fangs!
    for (let i = 0; i < 5; i++) {
      const fx = 42 + i * 28;
      const fh = (i === 4 || i === 0) ? 30 : 20;
      poly([[fx, 2], [fx + 8, 2 + fh], [fx + 16, 2]], '#ffffff', '#cbd5e1', 1.5);
    }

    // 6. INTENSE FIERCE GLOWING REPTILIAN DRAGON EYE!
    // Armored angular eye socket
    poly([[-20, -68], [46, -56], [34, -30], [-26, -36]], '#09090b');
    ctx.save();
    ctx.shadowColor = d.eye;
    ctx.shadowBlur = 24;
    poly([[-14, -62], [38, -53], [29, -35], [-19, -40]], d.eye);
    ctx.restore();
    // Fierce vertical slit pupil + bright glint
    poly([[8, -58], [15, -57], [11, -37], [5, -38]], '#09090b');
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, -52, 4.5, 0, Math.PI * 2); ctx.fill();
    // Heavy angry armored brow ridge overhanging eye
    poly([[-34, -76], [56, -56], [48, -46], [-32, -62]], d.dk, d.lt, 1.8);

    // 7. SIGNATURE ULTIMATE ELEMENTAL BREATH BLASTING ACROSS THE SCREEN!
    if (p > 0.20) {
      const bp = Math.min(1, (p - 0.20) * 3.2);
      ctx.save();
      ctx.translate(104, 14);
      const len = bp * 720;
      // Outer plasma corona
      const gOut = ctx.createLinearGradient(0, 0, len, 0);
      gOut.addColorStop(0, d.breathB);
      gOut.addColorStop(0.55, d.breathA);
      gOut.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gOut;
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(len, -175 + Math.sin(localT * 32) * 18);
      ctx.lineTo(len, 175 + Math.cos(localT * 29) * 18);
      ctx.lineTo(0, 32);
      ctx.closePath();
      ctx.fill();

      // Blinding white-hot inner core beam
      const gCore = ctx.createLinearGradient(0, 0, len * 0.85, 0);
      gCore.addColorStop(0, '#ffffff');
      gCore.addColorStop(0.5, d.breathB);
      gCore.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gCore;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(len * 0.88, -68 + Math.cos(localT * 36) * 10);
      ctx.lineTo(len * 0.88, 68 + Math.sin(localT * 34) * 10);
      ctx.lineTo(0, 14);
      ctx.closePath();
      ctx.fill();

      // Element-specific signature particles!
      for (let i = 0; i < 28; i++) {
        const t2 = ((localT * 2.9 + i * 0.11) % 1);
        const px = 20 + t2 * len;
        const py = (Math.sin(i * 4.7 + localT * 11) * 118) * t2;
        const sz = 9 + (i % 4) * 6;
        if (d.id === 'fire') {
          ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#f97316';
          ctx.beginPath(); ctx.arc(px, py, sz * 0.6, 0, Math.PI * 2); ctx.fill();
        } else if (d.id === 'ice') {
          ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#38bdf8';
          poly([[px, py - sz], [px + sz * 1.5, py], [px, py + sz], [px - sz * 0.6, py]], ctx.fillStyle);
        } else if (d.id === 'dark') {
          ctx.fillStyle = '#090412'; ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(px, py, sz * 0.85, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (d.id === 'light') {
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(px, py - 3, sz * 3.8, 6);
        } else if (d.id === 'earth') {
          poly([[px, py - sz], [px + sz, py], [px, py + sz], [px - sz, py]], '#78716c', '#f59e0b', 2);
        } else {
          ctx.fillStyle = i % 2 === 0 ? '#4ade80' : '#f472b6';
          ctx.beginPath(); ctx.ellipse(px, py, sz * 1.1, sz * 0.45, t2 * 4, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }
    ctx.restore();

    // Dramatic Dragon Name & Skill Tag (top-right, cinema style)
    ctx.save();
    ctx.textAlign = 'right';
    ctx.font = '900 34px "Microsoft JhengHei", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = d.breathA;
    ctx.shadowBlur = 18;
    ctx.fillText(`【${d.name}】`, W - 44, 78);
    ctx.font = '800 19px "Microsoft JhengHei", sans-serif';
    ctx.fillStyle = d.breathB;
    ctx.fillText(`⚡ ${d.skill}`, W - 44, 110);
    ctx.restore();
  }

  class EndingCinema {
    constructor(opts = {}) {
      this.active = false;
      this.type = null; // 'bad' | 'good'
      this.t = 0;
      this.stats = null;
      this.doneCardShown = false;
      this.onBadEndingComplete = opts.onBadEndingComplete || null;
      this.realWorld = opts.realWorld || null;
      this.V = opts.V || null;
      this.badCompleted = false;
    }

    start(type, stats) {
      this.active = true;
      this.type = type;
      this.t = 0;
      this.stats = stats || {};
      this.doneCardShown = false;
      this.badCompleted = false;

      // Hide ALL gameplay HUD, tooltips, banners & controls if present (null-safe for standalone ending pages!)
      ['hud', 'minimap-wrap', 'dock', 'threads-phone', 'cam-hint', 'hover-tip'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
      });
      const alertStrip = document.getElementById('alert-strip');
      if (alertStrip) alertStrip.innerHTML = '';
      ['modal-gameover', 'modal-judge', 'modal-satan', 'satan-call', 'pinch-panel'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.remove('open');
      });

      const ov = document.getElementById('ending-overlay');
      const card = document.getElementById('ending-card');
      if (ov) ov.style.display = 'flex';
      if (card) card.classList.remove('show');

      // Play our original composed ending soundtrack (NOT reusing the intro MP3!)
      if (root.DreamCity && root.DreamCity.sfx) {
        root.DreamCity.sfx.playEndingMusic(type);
      }
    }

    stop() {
      this.active = false;
      this.type = null;
      document.getElementById('ending-overlay').style.display = 'none';
      document.getElementById('ending-card').classList.remove('show');
    }

    showEndCard() {
      if (this.doneCardShown) return;
      this.doneCardShown = true;
      const card = document.getElementById('ending-card');
      const title = document.getElementById('end-title');
      const desc = document.getElementById('end-desc');
      const statsEl = document.getElementById('end-stats');
      const btnCont = document.getElementById('btn-end-continue');
      const s = this.stats || {};
      const mins = String(Math.floor((s.elapsed || 0) / 60)).padStart(2, '0');
      const secs = String(Math.floor((s.elapsed || 0) % 60)).padStart(2, '0');

      if (this.type === 'bad') {
        title.textContent = '🔥 BAD END · 台北夢幻城淪為煉獄';
        title.style.color = '#fda4af';
        desc.textContent = `在夢幻城堅守 ${mins}:${secs}，神聖積分 ${s.score || 0} 分。六大元素龍已接管天空！`;
        btnCont.style.display = 'none';
      } else {
        title.textContent = '☁️ GOOD END · 上帝繼續睡，脆繼續吵';
        title.style.color = '#fde68a';
        desc.textContent = `成功撐過 ${mins}:${secs}（毀滅指數未達標），神聖積分 ${s.score || 0} 分！撒旦電話打到手軟。`;
        btnCont.style.display = 'inline-block';
      }

      statsEl.innerHTML = `
        <span>👼 接引 <b>${s.angels || 0}</b></span>
        <span>🐙 移交 <b>${s.hellDelivered || 0}</b></span>
        <span>🕵️ 抓包撒旦 <b>${s.satanBusted || 0}</b></span>
        <span>🔗 活橋保護 <b>${s.bridgesSaved || 0}</b></span>
        <span>✨ 賜運 <b>${s.blessed || 0}</b></span>
      `;
      card.classList.add('show');
    }

    update(dt) {
      if (!this.active) return;
      this.t += dt;
      // Bad ending: Snappy crowd panic (12.6-15.4s) + 3s engulfed fire-jumping (15.4-18.4s) -> Main Screen!
      if (this.type === 'bad' && this.t >= 18.4 && !this.badCompleted) {
        this.badCompleted = true;
        this.stop();
        if (this.onBadEndingComplete) this.onBadEndingComplete();
      }
      if (this.type === 'good' && this.t >= 11.5) this.showEndCard();
    }

    render(ctx, W, H) {
      if (!this.active) return;
      const subEl = document.getElementById('ending-sub');
      if (this.type === 'bad') {
        this.renderBadEnding(ctx, W, H, subEl);
      } else {
        this.renderGoodEnding(ctx, W, H, subEl);
      }
    }

    // =========================================================================
    // BAD ENDING (3 ACTS):
    // 1. Golden Sky Summoning Circle + 6 Dragons (0 - 6.0s)
    // 2. 6 Elemental Dragon Close-ups & Specials (6.0 - 12.6s)
    // 3. Crowd Exaggerated Panic Faces screaming "我還要發thread啊！"
    //    + Flames rising from bottom until EVERYONE jumps in fire for 3s -> Main Screen! (12.6 - 23.2s)
    // =========================================================================
    renderBadEnding(ctx, W, H, subEl) {
      const t = this.t;

      // ACT 1 (0 - 6.0s): Upward sky view — Satan draws Golden Summoning Circle, 6 Dragons descend!
      if (t < 6.0) {
        subEl.textContent = t < 2.8
          ? '撒旦在黑暗夜空畫下巨大的金色召喚陣……'
          : '召喚陣啟動！六大元素巨龍破開雲層，從天而降！';

        // Dark ominous night sky (looking UP!)
        const sky = ctx.createRadialGradient(W * 0.5, H * 0.42, 30, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
        sky.addColorStop(0, '#2a1138');
        sky.addColorStop(0.5, '#12081c');
        sky.addColorStop(1, '#040208');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        for (let i = 0; i < 16; i++) {
          const cx = ((i * 173 + t * 22) % (W + 240)) - 120;
          const cy = 60 + (i % 4) * (H * 0.16);
          ctx.fillStyle = 'rgba(30,14,48,0.52)';
          ctx.fillRect(cx, cy, 180, 48);
        }

        const drawP = Math.min(1, t / 2.5);
        const cx = W * 0.5, cy = H * 0.43;
        const R = Math.min(W, H) * 0.34;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, 0.78);
        ctx.rotate(t * 0.35);
        ctx.strokeStyle = '#fbbf24';
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 24;

        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * drawP);
        ctx.stroke();

        if (drawP > 0.3) {
          const p2 = Math.min(1, (drawP - 0.3) / 0.7);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, R * 0.84, 0, Math.PI * 2 * p2);
          ctx.stroke();

          ctx.lineWidth = 3.5;
          ctx.strokeStyle = '#fde047';
          for (let tri = 0; tri < 2; tri++) {
            ctx.beginPath();
            for (let k = 0; k <= 3; k++) {
              const a = (k / 3) * Math.PI * 2 + (tri * Math.PI / 3);
              const px = Math.cos(a) * R * 0.84 * p2;
              const py = Math.sin(a) * R * 0.84 * p2;
              if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.stroke();
          }

          for (let r = 0; r < 12; r++) {
            const a = (r / 12) * Math.PI * 2;
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(Math.cos(a) * R * 0.91 - 6, Math.sin(a) * R * 0.91 - 6, 12, 12);
          }
        }
        ctx.restore();

        if (t > 2.5) {
          const dt2 = t - 2.5;
          DRAGONS.forEach((d, i) => {
            const ang = (i / 6) * Math.PI * 2 + 0.3;
            const prog = Math.min(1, Math.max(0, (dt2 - i * 0.25) / 1.5));
            if (prog <= 0) return;
            const startX = cx + Math.cos(ang) * R * 0.62;
            const startY = cy + Math.sin(ang) * R * 0.42;
            const endX = W * (0.14 + (i % 3) * 0.36) + Math.sin(t + i) * 20;
            const endY = H * (0.28 + Math.floor(i / 3) * 0.34);
            const x = startX + (endX - startX) * prog;
            const y = startY + (endY - startY) * prog;

            ctx.save();
            ctx.strokeStyle = d.breathB;
            ctx.globalAlpha = (1 - prog) * 0.85;
            ctx.lineWidth = 10;
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.lineTo(x, y);
            ctx.stroke();
            ctx.restore();

            drawFlyingVoxelDragon(ctx, x, y, 0.45 + prog * 0.65, d, t, i % 2 === 0 ? 1 : -1, prog > 0.75);
          });
        }

        ctx.fillStyle = '#090612';
        for (let b = 0; b < 14; b++) {
          const bw = W / 13;
          const bh = 70 + ((b * 47) % 110);
          ctx.fillRect(b * bw - 10, H - bh, bw + 6, bh);
        }
        this.drawSatanCasterSilhouette(ctx, W * 0.5, H - 95, t);
        return;
      }

      // ACT 2 (6.0 - 12.6s): Close-up Showcase of the 6 Dragons' Expressions & Special Attacks!
      if (t < 12.6) {
        const local = t - 6.0; // 6 dragons x 1.1s
        const idx = Math.min(DRAGONS.length - 1, Math.floor(local / 1.1));
        const d = DRAGONS[idx];
        const subT = local - idx * 1.1;
        subEl.textContent = `【${d.name}】咆哮施放「${d.skill}」——整座夢幻城陷入火海與風暴！`;
        drawDragonFaceCloseup(ctx, W, H, d, subT, 1.1);
        return;
      }

      // ACT 3 (12.6 - 18.4s): Snappy & dramatic!
      // 12.6-13.4s (0.8s): Panic crowd screaming "我還要發thread啊！"
      // 13.4-15.4s (2.0s): Flames surge rapidly from bottom to engulf everyone!
      // 15.4-18.4s (3.0s): Everyone jumping in flames for 3 seconds -> back to Main Screen!
      const local = t - 12.6;
      const flameProgress = Math.max(0, Math.min(1.18, (t - 13.4) / 2.0));
      const flameTopY = H * (1.02 - flameProgress);

      if (t < 13.5) {
        subEl.textContent = '市民們滿臉驚恐尖叫：「我還要發thread啊！！！」';
      } else if (t < 15.4) {
        subEl.textContent = '煉獄烈焰從下方猛烈竄升，瞬間吞噬全場！';
      } else {
        subEl.textContent = '所有人都在烈焰中瘋狂跳動哀嚎：「我還要發thread啊！！！」';
      }

      // 1. Blurred Hellscape Background + Rampaging Dragons
      ctx.save();
      ctx.filter = 'blur(6px)';
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#2a040a');
      bg.addColorStop(0.5, '#7f1d1d');
      bg.addColorStop(1, '#ea580c');
      ctx.fillStyle = bg;
      ctx.fillRect(-20, -20, W + 40, H + 40);
      drawFlyingVoxelDragon(ctx, W * 0.22 + local * 30, H * 0.22, 1.25, DRAGONS[0], t, 1, true);
      drawFlyingVoxelDragon(ctx, W * 0.78 - local * 25, H * 0.20, 1.2, DRAGONS[2], t, -1, true);
      ctx.restore();

      // 2. CROWD OF 9 EXAGGERATED PANICKED FACES (Huge Eyes + Huge Screaming Mouths!)
      const crowdDefs = [
        // Back row (5 faces)
        { rx: 0.14, ry: 0.44, sc: 0.82, hair: '#292524', skin: '#fcd5b4', shirt: '#3b82f6', phase: 0.4 },
        { rx: 0.32, ry: 0.41, sc: 0.86, hair: '#78350f', skin: '#fde2c4', shirt: '#22c55e', phase: 1.5 },
        { rx: 0.50, ry: 0.40, sc: 0.90, hair: '#1e1b4b', skin: '#f5cba7', shirt: '#eab308', phase: 2.3 },
        { rx: 0.68, ry: 0.41, sc: 0.86, hair: '#9a3412', skin: '#fcd5b4', shirt: '#a855f7', phase: 3.1 },
        { rx: 0.86, ry: 0.44, sc: 0.82, hair: '#0f172a', skin: '#fde2c4', shirt: '#06b6d4', phase: 4.2 },
        // Front row (4 HUGE close-up faces!)
        { rx: 0.18, ry: 0.67, sc: 1.08, hair: '#3b2416', skin: '#fcd5b4', shirt: '#f97316', phase: 0.9 },
        { rx: 0.40, ry: 0.64, sc: 1.18, hair: '#1c1917', skin: '#fde2c4', shirt: '#ef4444', phase: 2.0 },
        { rx: 0.62, ry: 0.65, sc: 1.16, hair: '#713f12', skin: '#f5cba7', shirt: '#2563eb', phase: 3.6 },
        { rx: 0.83, ry: 0.68, sc: 1.05, hair: '#451a03', skin: '#fcd5b4', shirt: '#16a34a', phase: 5.0 },
      ];

      const baseSize = Math.min(W, H) * 0.21;
      for (const m of crowdDefs) {
        const baseY = H * m.ry;
        const inFire = flameProgress > 0 && (baseY + baseSize * 0.45 >= flameTopY);
        // Frantic jumping & bouncing once engulfed in flames!
        const jumpY = inFire
          ? -Math.abs(Math.sin(t * 19 + m.phase)) * 46 - 8
          : Math.sin(t * 14 + m.phase) * 5;
        const shakeX = Math.sin(t * (inFire ? 42 : 26) + m.phase) * (inFire ? 9 : 4);
        this.drawExaggeratedPanicFace(ctx, W * m.rx + shakeX, baseY + jumpY, baseSize * m.sc, m, t, inFire);
      }

      // 3. Screaming Comic Speech Bubbles ("我還要發thread啊！")
      this.drawComicBubble(ctx, W * 0.50 + Math.sin(t * 18) * 6, H * 0.24, '😱 我還要發thread啊！！！', '#fff', '#dc2626');
      this.drawComicBubble(ctx, W * 0.21 + Math.cos(t * 15) * 5, H * 0.34, '救命！我還沒發thread啊！', '#fef08a', '#b91c1c');
      this.drawComicBubble(ctx, W * 0.79 + Math.sin(t * 16) * 5, H * 0.34, '別燒手機！我還要發thread啊！', '#fef08a', '#b91c1c');

      // 4. RISING MULTI-LAYER PIXEL/VOXEL FLAMES FROM BOTTOM OF SCREEN!
      if (flameProgress > 0) {
        const cols = 34;
        const colW = Math.ceil(W / cols) + 2;
        const layers = [
          { offset: -36, col: 'rgba(220, 38, 38, 0.72)', amp: 38, spd: 11 },
          { offset: 0,   col: 'rgba(249, 115, 22, 0.78)', amp: 32, spd: 14 },
          { offset: 42,  col: 'rgba(250, 204, 21, 0.82)', amp: 24, spd: 18 },
        ];
        for (const ly of layers) {
          ctx.fillStyle = ly.col;
          for (let i = 0; i < cols; i++) {
            const wave = Math.sin(t * ly.spd + i * 0.85) * ly.amp + Math.cos(t * (ly.spd * 0.7) + i * 1.4) * (ly.amp * 0.5);
            const yTop = Math.max(-40, flameTopY + ly.offset + wave);
            ctx.fillRect(i * (W / cols), yTop, colW, H - yTop + 40);
          }
        }
        // Bright flying fire embers
        ctx.fillStyle = '#fef08a';
        for (let e = 0; e < 45; e++) {
          const ex = ((e * 73 + Math.sin(t * 4 + e) * 40) % W + W) % W;
          const ey = H - ((t * (140 + (e % 5) * 35) + e * 51) % (H + 60));
          ctx.fillRect(ex, ey, 6, 6);
        }
      }

      // Smooth fade to black in the last 0.35s before auto-returning to Main Title Screen
      if (t >= 18.05) {
        const a = Math.min(1, (t - 18.05) / 0.35);
        ctx.fillStyle = `rgba(5, 3, 10, ${a})`;
        ctx.fillRect(0, 0, W, H);
      }
    }

    drawExaggeratedPanicFace(ctx, cx, cy, sz, m, t, inFire) {
      ctx.save();
      ctx.translate(cx, cy);
      const half = sz / 2;

      // Shoulders + raised panicking hands clutching a glowing smartphone!
      vRect(ctx, -half * 1.15, half * 0.85, sz * 1.15, sz * 0.65, m.shirt, '#fff', '#111');
      // Left raised hand
      vRect(ctx, -half * 1.25, half * 0.15 + Math.sin(t * 24 + m.phase) * 14, sz * 0.22, sz * 0.52, m.skin);
      // Right hand clutching glowing phone ("我還要發thread啊!")
      const hy = half * 0.05 - Math.sin(t * 24 + m.phase) * 14;
      vRect(ctx, half * 1.0, hy, sz * 0.22, sz * 0.52, m.skin);
      vRect(ctx, half * 0.94, hy - sz * 0.24, sz * 0.28, sz * 0.38, '#18181b', '#3f3f46');
      vRect(ctx, half * 0.98, hy - sz * 0.20, sz * 0.20, sz * 0.30, '#38bdf8');

      // Square Voxel Head Base with dark dramatic outline
      ctx.fillStyle = m.skin;
      ctx.strokeStyle = inFire ? '#fef08a' : '#0f172a';
      ctx.lineWidth = 4;
      ctx.fillRect(-half, -half, sz, sz);
      ctx.strokeRect(-half, -half, sz, sz);

      // Hair block on top
      vRect(ctx, -half, -half, sz, sz * 0.25, m.hair, null, '#000');

      // Raised shocked V-eyebrows
      ctx.fillStyle = m.hair;
      ctx.save();
      ctx.translate(-sz * 0.22, -sz * 0.18); ctx.rotate(-0.32);
      ctx.fillRect(-sz * 0.16, -sz * 0.04, sz * 0.30, sz * 0.07);
      ctx.restore();
      ctx.save();
      ctx.translate(sz * 0.22, -sz * 0.18); ctx.rotate(0.32);
      ctx.fillRect(-sz * 0.14, -sz * 0.04, sz * 0.30, sz * 0.07);
      ctx.restore();

      // HUGE BULGING CARTOON-VOXEL EYES (Extreme Terror!)
      const eyeY = -sz * 0.03;
      const eyeR = sz * 0.16;
      const jitterX = Math.sin(t * 48 + m.phase) * 2.5;
      const jitterY = Math.cos(t * 44 + m.phase) * 2.5;
      for (const side of [-1, 1]) {
        const ex = side * sz * 0.22;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3;
        ctx.fillRect(ex - eyeR, eyeY - eyeR * 1.05, eyeR * 2, eyeR * 2.1);
        ctx.strokeRect(ex - eyeR, eyeY - eyeR * 1.05, eyeR * 2, eyeR * 2.1);
        // Tiny trembling terrified pupil!
        ctx.fillStyle = '#0f172a';
        const pr = sz * 0.055;
        ctx.fillRect(ex - pr + jitterX, eyeY - pr + jitterY, pr * 2, pr * 2);
        // Eye specular tear glint
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(ex - eyeR + 4, eyeY + eyeR * 0.45, sz * 0.07, sz * 0.07);
      }

      // ENORMOUS WIDE-OPEN SCREAMING MOUTH (Animated Teeth + Quivering Tongue!)
      const mOpen = sz * (inFire ? 0.34 : 0.28) + Math.sin(t * 32 + m.phase) * (sz * 0.04);
      const mw = sz * 0.54;
      const my = sz * 0.16;
      ctx.fillStyle = '#450a0a';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.fillRect(-mw / 2, my, mw, mOpen);
      ctx.strokeRect(-mw / 2, my, mw, mOpen);
      // Upper & lower teeth
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-mw / 2 + 3, my + 2, mw - 6, sz * 0.06);
      ctx.fillRect(-mw / 2 + 3, my + mOpen - sz * 0.065, mw - 6, sz * 0.05);
      // Vibrating red tongue inside
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(-mw * 0.28, my + mOpen * 0.46, mw * 0.56, mOpen * 0.34);

      // Flying voxel sweat drops!
      ctx.fillStyle = '#38bdf8';
      const swY = ((t * 95 + m.phase * 25) % 28);
      ctx.fillRect(-half - 10, -sz * 0.18 + swY, 9, 15);
      ctx.fillRect(half + 2, -sz * 0.26 + swY, 9, 15);

      ctx.restore();
    }

    // =========================================================================
    // GOOD ENDING (2 ACTS): God keeps sleeping, Satan keeps calling, City & Threads go on!
    // =========================================================================
    renderGoodEnding(ctx, W, H, subEl) {
      const t = this.t;

      // ACT 1 (0 - 8.5s): Cloud Sea — God keeps sleeping, Satan frantically dials red phone!
      if (t < 8.5) {
        subEl.textContent = t < 4.2
          ? '毀滅指數根本沒到——上帝蓋好雲朵棉被，安心繼續睡大頭覺……'
          : '撒旦在旁邊氣急敗壞狂打紅色熱線：「喂！！上帝！！醒醒啊！！我業績掛蛋了！！」';

        // Warm golden-hour Minecraft cloud sky
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#38bdf8');
        sky.addColorStop(0.65, '#bae6fd');
        sky.addColorStop(1, '#fef3c7');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        // Volumetric Voxel Cloud Sea
        for (let i = 0; i < 12; i++) {
          const cx = ((i * 190 + t * 14) % (W + 260)) - 130;
          const cy = H * 0.62 + (i % 3) * 44;
          vRect(ctx, cx, cy, 220, 64, '#ffffff', '#ffffff', '#dbeafe');
        }

        // LEFT: Sleeping Minecraft 8x8-skin God on fluffy cloud pillow!
        const gx = W * 0.34, gy = H * 0.56;
        vRect(ctx, gx - 120, gy + 24, 240, 62, '#ffffff', '#fff', '#cbd5e1'); // Cloud bed
        vRect(ctx, gx - 95, gy + 4, 155, 50, '#fef3c7', '#fffbeb', '#fde68a'); // Cloud blanket
        // Halo gently floating above sleeping God
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(gx - 68, gy - 58 + Math.sin(t * 2) * 4, 38, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        // Peaceful sleeping God head (eyes closed!)
        const godSleepGrid = [
          'WWWWWWWW',
          'WSSSSSSW',
          'SSKKKKSS',
          'SSCSSCSS',
          'SSSSSSSS',
          'SWWWWWWS',
          'WWWWWWWW',
          '.WWWWWW.',
        ];
        const godPal = { W: '#f8fafc', S: '#fde2c4', K: '#cbd5e1', C: '#475569' };
        drawMCHead(ctx, gx - 68, gy - 12, 74, godSleepGrid, godPal, true);

        // Floating Z Z Z snores
        ctx.save();
        ctx.font = '900 28px "Microsoft JhengHei", sans-serif';
        ctx.fillStyle = '#0284c7';
        for (let z = 0; z < 3; z++) {
          const zp = (t * 0.8 + z * 0.33) % 1;
          ctx.globalAlpha = 1 - zp;
          ctx.fillText('Z', gx - 35 + zp * 48, gy - 56 - zp * 78);
        }
        ctx.restore();

        // RIGHT: Frantic Minecraft Suited Satan furiously calling on the Red Rotary Phone!
        const sx = W * 0.68, sy = H * 0.56;
        const jiggle = Math.sin(t * 36) * 4;
        vRect(ctx, sx - 90, sy + 28, 180, 56, '#f8fafc', '#fff', '#cbd5e1'); // Satan's cloud
        // Dark red suit body
        vRect(ctx, sx - 32, sy - 24, 64, 68, '#1e1b2e', '#312e4a', '#09090b');
        vRect(ctx, sx - 8, sy - 20, 16, 42, '#dc2626'); // red tie
        // Suited Satan head (annoyed / yelling!)
        const satanGrid = [
          'KRRRRRRK',
          'RRRRRRRR',
          'RRYRRYRR',
          'RRRRRRRR',
          'RRKKKKRR',
          'RRKWWKRR',
          'RRRRRRRR',
          '.RRRRRR.',
        ];
        const satanPal = { K: '#18181b', R: '#dc2626', Y: '#fde047', W: '#ffffff' };
        drawMCHead(ctx, sx + jiggle * 0.5, sy - 60, 74, satanGrid, satanPal, false);
        // Little voxel horns
        vRect(ctx, sx - 34, sy - 112, 12, 22, '#27272a');
        vRect(ctx, sx + 22, sy - 112, 12, 22, '#27272a');

        // Red Rotary Phone vibrating violently!
        vRect(ctx, sx - 84 + jiggle, sy - 2, 46, 30, '#dc2626', '#f87171', '#991b1b');
        vRect(ctx, sx - 72 + jiggle, sy + 6, 22, 14, '#fef08a'); // rotary dial
        // Ringing sound waves flying toward sleeping God!
        ctx.save();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 4;
        for (let r = 0; r < 3; r++) {
          const rp = (t * 2.2 + r * 0.33) % 1;
          ctx.globalAlpha = 1 - rp;
          ctx.beginPath();
          ctx.arc(sx - 92, sy - 18, 16 + rp * 95, Math.PI * 0.72, Math.PI * 1.28);
          ctx.stroke();
        }
        ctx.restore();

        const lines = [
          '喂？！上帝！醒醒啊！！',
          '毀滅指數還沒到啦！！',
          '龍都熱身好了不能出動！',
        ];
        const lineIdx = Math.floor(t / 2.8) % lines.length;
        this.drawComicBubble(ctx, sx + 10, sy - 148, `📞 ${lines[lineIdx]}`, '#fff', '#dc2626');
        return;
      }

      // ACT 2 (8.5s+): ACTUAL LIVING 3D 65° VOXEL CITY + Floating iPhone 17 Pro Threads keeps posting!
      subEl.textContent = '城市照常運作，脆上依舊每天吵翻天轉傳——因為毀滅指數沒到，上帝繼續睡！';

      // Bright sunny sky behind our real 3D voxel metropolis
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#7cc0e2');
      sky.addColorStop(1, '#cde8f4');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Render our REAL 3D 65° Minecraft Voxel Metropolis gliding peacefully!
      if (this.realWorld && this.V) {
        const V = this.V;
        const w = this.realWorld;
        const local = t - 8.5;
        const cam = {
          gx: 35.5 + Math.sin(local * 0.14) * 5.5,
          gy: 27.5 + Math.cos(local * 0.11) * 3.5,
          yaw: Math.PI / 4,
          zoom: 0.78,
        };
        ctx.save();
        ctx.translate(W * 0.42, H * 0.54);
        ctx.scale(cam.zoom, cam.zoom);

        const pad = 220;
        const minX = -(W * 0.6) / cam.zoom - pad, maxX = (W * 0.75) / cam.zoom + pad;
        const minY = -(H * 0.6) / cam.zoom - pad, maxY = (H * 0.6) / cam.zoom + pad + 960;

        // Pass 1: Ground tiles
        const groundDraw = [];
        for (let x = 0; x < V.GRID_W; x++) {
          for (let y = 0; y < V.GRID_H; y++) {
            const p = V.project(x, y, 0, cam);
            if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
            groundDraw.push({ x, y, depth: p.depth });
          }
        }
        groundDraw.sort((a, b) => a.depth - b.depth);
        for (const g of groundDraw) V.drawVoxel(ctx, g.x, g.y, 0, w.groundGrid[g.x][g.y], cam, false);

        // Pass 2: Cast shadows
        ctx.fillStyle = 'rgba(22, 38, 62, 0.16)';
        for (const col of w.voxelColumns) {
          const h = w.heightMap[col.gx][col.gy];
          if (h <= 0) continue;
          const p = V.project(col.gx, col.gy, 0, cam);
          if (p.x < minX - 140 || p.x > maxX || p.y < minY - 140 || p.y > maxY) continue;
          const sx = h * 11, sy = h * 5.5;
          ctx.beginPath();
          ctx.moveTo(p.x + V.HW, p.y); ctx.lineTo(p.x + V.HW + sx, p.y + sy);
          ctx.lineTo(p.x + sx, p.y + V.HH + sy); ctx.lineTo(p.x, p.y + V.HH);
          ctx.closePath(); ctx.fill();
        }

        // Pass 3: Depth-sorted 3D buildings (including 48-story Windowless Mega Tower!) + tiny living cars
        const drawList = [];
        for (const col of w.voxelColumns) {
          const p = V.project(col.gx, col.gy, 0, cam);
          if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
          drawList.push({ depth: p.depth, type: 'col', data: col });
        }
        // Moving voxel cars cruising along the boulevards
        const roadYs = [20.4, 34.4, 21.4, 35.4];
        for (let i = 0; i < 14; i++) {
          const ry = roadYs[i % roadYs.length];
          const dir = i % 2 === 0 ? 1 : -1;
          const gx = 8 + (((i * 9.5 + local * 3.8 * dir) % 64) + 64) % 64;
          const p = V.project(gx, ry, 0.12, cam);
          if (p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY) {
            drawList.push({ depth: p.depth + 0.08, type: 'car', x: p.x, y: p.y, col: ['#facc15', '#3b82f6', '#ef4444', '#ffffff', '#22c55e'][i % 5] });
          }
        }
        drawList.sort((a, b) => a.depth - b.depth);
        for (const item of drawList) {
          if (item.type === 'col') {
            for (const blk of item.data.blocks) V.drawVoxel(ctx, item.data.gx, item.data.gy, blk.z, blk.mat, cam, false);
          } else {
            ctx.fillStyle = item.col;
            ctx.fillRect(item.x - 9, item.y - 8, 18, 9);
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(item.x - 6, item.y - 12, 12, 5);
          }
        }
        ctx.restore();
      }

      // Cozy Cloud Vignette (Top-Left): God still sleeping + Satan still ringing!
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(24, 24, 240, 74, 18);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 15px "Microsoft JhengHei", sans-serif';
      ctx.fillText('☁️ 上帝：Zzz…（繼續睡）', 40, 52);
      ctx.fillStyle = '#dc2626';
      ctx.fillText(`📞 撒旦：喂！接電話啊！${'.'.repeat(1 + Math.floor(t * 3) % 3)}`, 40, 80);
      ctx.restore();

      // Floating iPhone 17 Pro on the right: Endless Threads posts scrolling!
      const pw = 290, ph = 420;
      const px = W - pw - 36, py = Math.max(24, H * 0.5 - ph * 0.5 - 30);
      ctx.save();
      ctx.fillStyle = '#18181b';
      ctx.beginPath(); ctx.roundRect(px - 8, py - 8, pw + 16, ph + 16, 36); ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 28); ctx.fill();
      // Dynamic Island
      ctx.fillStyle = '#09090b';
      ctx.beginPath(); ctx.roundRect(px + pw / 2 - 44, py + 10, 88, 20, 10); ctx.fill();
      // Header
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 17px "Microsoft JhengHei", sans-serif';
      ctx.fillText('@ 夢幻城脆 · 照常運轉中', px + 18, py + 56);

      const posts = [
        { u: '咔滋蔥油餅', txt: '聽說營養午餐明天加蛋？先轉再說！', l: 42 },
        { u: '呆萌抹茶糰', txt: '巷口怪車剛剛差點撞到人，拍照上傳！', l: 89 },
        { u: '晃晃珍奶怪', txt: '大家冷靜，我查證過那是假消息啦！', l: 64 },
        { u: '脆皮波霸', txt: '不管啦今天天氣超好，上帝還在睡吧？', l: 112 },
        { u: '軟綿大福', txt: '犬安公園散步中～城市平安就是福✨', l: 77 },
      ];
      const scroll = (t - 8.5) * 32;
      ctx.save();
      ctx.beginPath();
      ctx.rect(px + 10, py + 68, pw - 20, ph - 80);
      ctx.clip();
      for (let i = 0; i < 8; i++) {
        const po = posts[i % posts.length];
        const cardY = py + 76 + ((i * 86 - scroll) % (8 * 86) + 8 * 86) % (8 * 86) - 86;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(px + 14, cardY, pw - 28, 74, 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.font = '800 13px "Microsoft JhengHei", sans-serif';
        ctx.fillText(`@${po.u}`, px + 24, cardY + 22);
        ctx.fillStyle = '#334155';
        ctx.font = '600 12px "Microsoft JhengHei", sans-serif';
        ctx.fillText(po.txt, px + 24, cardY + 42);
        ctx.fillStyle = '#ef4444';
        ctx.font = '700 11px "Microsoft JhengHei", sans-serif';
        const likes = po.l + Math.floor(t * 3 + i * 5);
        ctx.fillText(`👍 ${likes}   ❤️ ${Math.floor(likes * 0.8)}   🔁 ${Math.floor(likes * 0.5)}`, px + 24, cardY + 62);
      }
      ctx.restore();
      ctx.restore();
    }

    drawSatanCasterSilhouette(ctx, cx, cy, t) {
      ctx.save();
      ctx.translate(cx, cy);
      // Glowing crimson-gold rim aura
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 18;
      // Body & raised arms
      vRect(ctx, -22, 0, 44, 58, '#181024');
      vRect(ctx, -50, -34 + Math.sin(t * 6) * 5, 22, 42, '#181024');
      vRect(ctx, 28, -34 - Math.sin(t * 6) * 5, 22, 42, '#181024');
      // Head + horns
      vRect(ctx, -20, -40, 40, 38, '#181024');
      vRect(ctx, -24, -56, 10, 18, '#fbbf24');
      vRect(ctx, 14, -56, 10, 18, '#fbbf24');
      // Glowing yellow eyes
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-10, -26, 7, 6);
      ctx.fillRect(3, -26, 7, 6);
      ctx.restore();
    }

    drawComicBubble(ctx, cx, cy, text, bg, border) {
      ctx.save();
      ctx.font = '900 17px "Microsoft JhengHei", sans-serif';
      const tw = ctx.measureText(text).width + 32;
      const th = 42;
      ctx.fillStyle = bg;
      ctx.strokeStyle = border;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(cx - tw / 2, cy - th / 2, tw, th, 16);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(text, cx, cy + 6);
      ctx.restore();
    }
  }

  root.DreamCity = root.DreamCity || {};
  root.DreamCity.EndingCinema = EndingCinema;
})(window);
