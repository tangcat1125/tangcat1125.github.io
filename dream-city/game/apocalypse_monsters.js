/* ============================================================================
 * apocalypse_monsters.js — 移植自 D:\game\flydragon\enemies 的純 Canvas Voxel 怪物軍團
 * - 地面怪物（2x 市民大小）：藍史萊姆、紅史萊姆、寶箱怪、墳場殭屍、墳場骷髏
 * - 空降巨龍（全場最大 4.5x~5.5x）：火焰龍、暗黑龍、冰龍、光龍、地龍、森龍
 * 當城市和諧度跌破危急線（<= 25%）時，撒旦召喚全怪物空降毀滅城市！
 * ============================================================================ */
(function (root) {
  'use strict';

  function hexStr(n) { return '#' + n.toString(16).padStart(6, '0'); }

  // Exact block layouts ported from D:\game\flydragon\enemies\01..07
  const GROUND_MOBS = {
    slime_blue: {
      label: '藍史萊姆', hp: 2, speed: 1.4, hop: true, scale: 26, color: '#38bdf8',
      blocks: [
        { x: 0, y: 0.34, z: 0, sx: 1.15, sy: 0.68, sz: 1.15, c: 0x38bdf8 },
        { x: 0, y: 0.72, z: 0, sx: 0.88, sy: 0.24, sz: 0.88, c: 0x7dd3fc },
        { x: 0, y: 0.88, z: 0, sx: 0.46, sy: 0.14, sz: 0.46, c: 0xbae6fd },
        { x: -0.24, y: 0.42, z: 0.56, sx: 0.16, sy: 0.20, sz: 0.08, c: 0x0f172a },
        { x:  0.24, y: 0.42, z: 0.56, sx: 0.16, sy: 0.20, sz: 0.08, c: 0x0f172a },
        { x: -0.38, y: 0.30, z: 0.56, sx: 0.14, sy: 0.08, sz: 0.06, c: 0xf472b6 },
        { x:  0.38, y: 0.30, z: 0.56, sx: 0.14, sy: 0.08, sz: 0.06, c: 0xf472b6 },
      ]
    },
    slime_red: {
      label: '紅史萊姆王', hp: 2, speed: 1.35, hop: true, scale: 27, color: '#ef4444',
      blocks: [
        { x: 0, y: 0.38, z: 0, sx: 1.32, sy: 0.76, sz: 1.32, c: 0xef4444 },
        { x: 0, y: 0.80, z: 0, sx: 1.00, sy: 0.28, sz: 1.00, c: 0xfb7185 },
        { x: 0, y: 0.98, z: 0, sx: 0.56, sy: 0.16, sz: 0.56, c: 0xfecdd3 },
        { x: -0.26, y: 0.48, z: 0.66, sx: 0.18, sy: 0.20, sz: 0.08, c: 0x1e1b4b },
        { x:  0.26, y: 0.48, z: 0.66, sx: 0.18, sy: 0.20, sz: 0.08, c: 0x1e1b4b },
        { x: 0, y: 1.16, z: 0, sx: 0.40, sy: 0.20, sz: 0.40, c: 0xfbbf24 },
      ]
    },
    mimic: {
      label: '寶箱怪', hp: 2, speed: 1.65, hop: true, scale: 26, color: '#f59e0b',
      blocks: [
        { x: 0, y: 0.36, z: 0, sx: 1.4, sy: 0.62, sz: 1.0, c: 0x78350f },
        { x: 0, y: 0.68, z: 0.12, sx: 1.24, sy: 0.34, sz: 0.78, c: 0x991b1b },
        { x: 0, y: 0.96, z: -0.15, sx: 1.4, sy: 0.36, sz: 0.96, c: 0x92400e },
        { x: -0.40, y: 0.74, z: 0.48, sx: 0.14, sy: 0.20, sz: 0.10, c: 0xfefce8 },
        { x:  0.00, y: 0.74, z: 0.48, sx: 0.14, sy: 0.20, sz: 0.10, c: 0xfefce8 },
        { x:  0.40, y: 0.74, z: 0.48, sx: 0.14, sy: 0.20, sz: 0.10, c: 0xfefce8 },
        { x: 0, y: 0.54, z: 0.56, sx: 0.42, sy: 0.14, sz: 0.55, c: 0xf43f5e },
      ]
    },
    zombie: {
      label: '墳場殭屍', hp: 2, speed: 1.5, hop: false, scale: 32, color: '#65a30d',
      blocks: [
        { x: -0.18, y: 0.36, z: 0, sx: 0.26, sy: 0.72, sz: 0.28, c: 0x1e3a5f },
        { x:  0.18, y: 0.36, z: 0, sx: 0.26, sy: 0.72, sz: 0.28, c: 0x1e3a5f },
        { x: 0, y: 1.05, z: 0, sx: 0.66, sy: 0.72, sz: 0.36, c: 0x0f766e },
        { x: -0.46, y: 1.18, z: 0.30, sx: 0.22, sy: 0.22, sz: 0.72, c: 0x4d7c0f },
        { x:  0.46, y: 1.18, z: 0.30, sx: 0.22, sy: 0.22, sz: 0.72, c: 0x4d7c0f },
        { x: 0, y: 1.66, z: 0, sx: 0.56, sy: 0.54, sz: 0.54, c: 0x65a30d },
        { x: -0.13, y: 1.70, z: 0.28, sx: 0.12, sy: 0.10, sz: 0.04, c: 0xf43f5e },
        { x:  0.13, y: 1.70, z: 0.28, sx: 0.12, sy: 0.10, sz: 0.04, c: 0xf43f5e },
      ]
    },
    skeleton: {
      label: '墳場骷髏', hp: 2, speed: 1.55, hop: false, scale: 32, color: '#e2e8f0',
      blocks: [
        { x: -0.16, y: 0.38, z: 0, sx: 0.14, sy: 0.76, sz: 0.14, c: 0xe2e8f0 },
        { x:  0.16, y: 0.38, z: 0, sx: 0.14, sy: 0.76, sz: 0.14, c: 0xe2e8f0 },
        { x: 0, y: 1.05, z: 0, sx: 0.50, sy: 0.66, sz: 0.22, c: 0xcbd5e1 },
        { x: 0, y: 1.08, z: 0.12, sx: 0.34, sy: 0.08, sz: 0.06, c: 0x1e293b },
        { x: 0, y: 0.92, z: 0.12, sx: 0.34, sy: 0.08, sz: 0.06, c: 0x1e293b },
        { x: -0.38, y: 1.15, z: 0.25, sx: 0.13, sy: 0.13, sz: 0.66, c: 0xe2e8f0 },
        { x:  0.38, y: 1.15, z: 0.25, sx: 0.13, sy: 0.13, sz: 0.66, c: 0xe2e8f0 },
        { x: 0, y: 1.66, z: 0, sx: 0.52, sy: 0.50, sz: 0.50, c: 0xf8fafc },
        { x: -0.12, y: 1.68, z: 0.26, sx: 0.13, sy: 0.12, sz: 0.05, c: 0x0f172a },
        { x:  0.12, y: 1.68, z: 0.26, sx: 0.13, sy: 0.12, sz: 0.05, c: 0x0f172a },
      ]
    },
  };

  // Six Elemental Sky-Dropping Dragons with EXACT royal palettes from D:\game\flydragon\enemies\dragons
  const DRAGONS = {
    fire:  { label: '🔥 炎龍',     hp: 4, scale: 1.25, dk: '#7c141c', body: '#b4202a', lt: '#d63a35', belly: '#f0cc88', wingBone: '#5c1118', wingMem: '#e04f3e', spine: '#e8a838', horn: '#2a2428', hornTip: '#52454c', eye: '#fde047', breath: '#f97316' },
    dark:  { label: '🕳️ 深淵暗龍', hp: 4, scale: 1.20, dk: '#12101a', body: '#1e182e', lt: '#31244d', belly: '#2c223c', wingBone: '#0d0914', wingMem: '#581c87', spine: '#9333ea', horn: '#161221', hornTip: '#7c3aed', eye: '#e11d48', breath: '#a855f7' },
    ice:   { label: '❄️ 冰霜巨龍', hp: 4, scale: 1.18, dk: '#103363', body: '#246bb3', lt: '#5ba8e8', belly: '#dff4ff', wingBone: '#0e2a54', wingMem: '#7dd3fc', spine: '#38bdf8', horn: '#7dd3fc', hornTip: '#e6f9ff', eye: '#e0f2fe', breath: '#38bdf8' },
    light: { label: '✨ 聖光天龍', hp: 4, scale: 1.20, dk: '#cbd5e1', body: '#f8fafc', lt: '#fffbeb', belly: '#fde68a', wingBone: '#e2e8f0', wingMem: '#fef3c7', spine: '#fbbf24', horn: '#fde68a', hornTip: '#fffef5', eye: '#f59e0b', breath: '#fde047', halo: true },
    earth: { label: '🪨 大地岩龍', hp: 4, scale: 1.15, dk: '#3d3028', body: '#5c4636', lt: '#7c5e46', belly: '#a8a29e', wingBone: '#292524', wingMem: '#92400e', spine: '#f59e0b', horn: '#57534e', hornTip: '#f59e0b', eye: '#fbbf24', breath: '#d97706' },
    wood:  { label: '🌿 森靈古龍', hp: 3, scale: 1.12, dk: '#1e4d38', body: '#2d6a4f', lt: '#52b788', belly: '#d8f3dc', wingBone: '#362417', wingMem: '#74c69d', spine: '#f472b6', horn: '#5c3d28', hornTip: '#f472b6', eye: '#bbf7d0', breath: '#22c55e', antlers: true },
  };

  function spawnApocalypseArmy(nextIdFn) {
    const monsters = [];
    // 1. Air-Drop 4 Giant Dragons (including Fire Dragon + Dark Dragon + 2 random elemental dragons)
    const dragonKeys = ['fire', 'dark', 'ice', 'earth', 'wood', 'light'];
    const chosenDragons = ['fire', 'dark', dragonKeys[2 + Math.floor(Math.random() * 2)], dragonKeys[4 + Math.floor(Math.random() * 2)]];
    chosenDragons.forEach((dk, idx) => {
      const def = DRAGONS[dk];
      const ang = (idx / chosenDragons.length) * Math.PI * 2;
      monsters.push({
        id: nextIdFn(),
        isDragon: true,
        kind: dk,
        label: def.label,
        def,
        hp: def.hp, maxHp: def.hp,
        gx: 25.5 + Math.cos(ang) * 14,
        gy: 23.5 + Math.sin(ang) * 11,
        gz: 14 + idx * 2.5, // Sky-drop from high above!
        targetGz: 4.4 + (idx % 2) * 1.1,
        orbitAngle: ang,
        orbitRadius: 9 + (idx % 3) * 3.5,
        speed: 0.45 + idx * 0.08,
        breathCooldown: 2.5 + idx * 1.1,
        anim: Math.random() * 10,
      });
    });

    // 2. Spawn 10 Giant 2x-Human-Sized Ground Mobs (Slimes, Mimics, Zombies, Skeletons)
    const mobKeys = Object.keys(GROUND_MOBS);
    const spawnSpots = [
      [18, 16], [32, 16], [18, 29], [32, 29], [25, 17],
      [25, 30], [19, 23], [31, 23], [14, 22], [38, 22]
    ];
    spawnSpots.forEach(([gx, gy], idx) => {
      const mk = mobKeys[idx % mobKeys.length];
      const def = GROUND_MOBS[mk];
      monsters.push({
        id: nextIdFn(),
        isDragon: false,
        kind: mk,
        label: def.label,
        def,
        hp: def.hp, maxHp: def.hp,
        gx, gy, gz: 0,
        targetGx: 25.5 + (Math.random() - 0.5) * 14,
        targetGy: 23.5 + (Math.random() - 0.5) * 12,
        anim: Math.random() * 10,
      });
    });

    return monsters;
  }

  // Draw a 2x-Human-Sized Voxel Ground Mob (using exact flydragon block geometry!)
  function drawGroundMob(ctx, m, V, cam) {
    const hopZ = m.def.hop ? Math.abs(Math.sin(m.anim * 5.2)) * 0.65 : 0;
    const gnd = V.project(m.gx, m.gy, 0, cam);
    const p = V.project(m.gx, m.gy, hopZ, cam);

    ctx.save();
    // Big Ground Shadow (2x citizen size!)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.beginPath(); ctx.ellipse(gnd.x + 5, gnd.y + 3, 22, 12, 0, 0, Math.PI * 2); ctx.fill();

    ctx.translate(p.x, p.y);
    const S = m.def.scale;
    const wobble = m.def.hop ? 0 : Math.sin(m.anim * 7) * 0.06;
    ctx.rotate(wobble);

    // Render every voxel block from flydragon's definition (2x human scale!)
    for (const b of m.def.blocks) {
      const bw = b.sx * S, bh = b.sy * S;
      const bx = b.x * S - bw / 2;
      const by = -b.y * S - bh / 2;
      const col = hexStr(b.c);
      // Shaded right extrusion for crisp 3D Minecraft feel
      ctx.fillStyle = V.shadeHex(col, 0.72, 12);
      ctx.fillRect(bx + 4, by - 2, bw, bh);
      // Sunlit front face
      ctx.fillStyle = col;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = 'rgba(15,23,42,0.28)'; ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, bw, bh);
    }

    // Label & HP Bar overhead
    ctx.rotate(-wobble);
    const topY = -S * 2.15;
    ctx.fillStyle = 'rgba(15,23,42,0.75)';
    ctx.fillRect(-20, topY - 8, 40, 5);
    ctx.fillStyle = m.def.color;
    ctx.fillRect(-19, topY - 7, 38 * (m.hp / m.maxHp), 3);

    ctx.font = 'bold 11.5px sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 3.2; ctx.strokeStyle = '#ffffff';
    ctx.strokeText(m.label, 0, topY - 12);
    ctx.fillStyle = '#be123c';
    ctx.fillText(m.label, 0, topY - 12);
    ctx.restore();
  }

  // Helper: 3D beveled micro-voxel cube (top highlight, lit front, shaded side)
  function vCube(ctx, x, y, w, h, d, main, lt, dk) {
    ctx.fillStyle = lt;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + d, y - d * 0.55);
    ctx.lineTo(x + w + d, y - d * 0.55);
    ctx.lineTo(x + w, y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = dk;
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w + d, y - d * 0.55);
    ctx.lineTo(x + w + d, y + h - d * 0.55);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = main;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(15,23,42,0.22)';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x, y, w, h);
  }

  // Helper: Articulated 3-fingered fantasy bat-wing with scalloped translucent membrane!
  function drawArticulatedWing(ctx, sx, sy, sc, flap, def, isBack) {
    const lift = flap * 28 * sc;
    const spread = (isBack ? 0.84 : 1.0) * sc;
    const elbowX = sx - 18 * spread, elbowY = sy - 26 * spread - lift * 0.65;
    const tip1X  = sx - 68 * spread, tip1Y  = sy - 42 * spread - lift * 1.15;
    const tip2X  = sx - 76 * spread, tip2Y  = sy - 10 * spread - lift * 0.85;
    const tip3X  = sx - 52 * spread, tip3Y  = sy + 16 * spread - lift * 0.45;
    const rootX  = sx - 18 * spread, rootY  = sy + 10 * spread;

    ctx.save();
    ctx.fillStyle = isBack ? def.dk : def.wingMem;
    ctx.globalAlpha = isBack ? 0.82 : 0.90;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(tip1X, tip1Y);
    ctx.quadraticCurveTo((tip1X + tip2X) * 0.5 + 10 * spread, (tip1Y + tip2Y) * 0.5, tip2X, tip2Y);
    ctx.quadraticCurveTo((tip2X + tip3X) * 0.5 + 10 * spread, (tip2Y + tip3Y) * 0.5 - 4 * spread, tip3X, tip3Y);
    ctx.quadraticCurveTo((tip3X + rootX) * 0.5 + 6 * spread, (tip3Y + rootY) * 0.5 - 6 * spread, rootX, rootY);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = isBack ? def.dk : def.wingBone;
    ctx.lineWidth = 3.2 * spread;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy); ctx.lineTo(elbowX, elbowY); ctx.lineTo(tip1X, tip1Y);
    ctx.moveTo(elbowX, elbowY); ctx.lineTo(tip2X, tip2Y);
    ctx.moveTo(elbowX, elbowY); ctx.lineTo(tip3X, tip3Y);
    ctx.stroke();

    ctx.fillStyle = def.spine;
    ctx.beginPath();
    ctx.arc(elbowX, elbowY, 3 * spread, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Draw a GORGEOUS Sculpted 3D Micro-Voxel Elemental Fantasy Dragon!
  function drawSkyDragon(ctx, m, V, cam) {
    const gnd = V.project(m.gx, m.gy, 0, cam);
    const p = V.project(m.gx, m.gy, m.gz, cam);
    const def = m.def;
    const sc = def.scale;
    const flap = Math.sin(m.anim * 7.2);
    const dir = Math.cos(m.orbitAngle + Math.PI / 2) >= 0 ? 1 : -1;

    ctx.save();
    const shadowAlpha = Math.max(0.14, 0.40 - m.gz * 0.018);
    ctx.fillStyle = `rgba(15, 23, 42, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(gnd.x + 14, gnd.y + 8, 44 * sc, 21 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(p.x, p.y + flap * 6 * sc);

    // Trailing elemental aura sparkles
    for (let i = 0; i < 4; i++) {
      const pt = (m.anim * 1.6 + i * 0.25) % 1;
      ctx.fillStyle = def.breath;
      ctx.globalAlpha = (1 - pt) * 0.78;
      ctx.fillRect(-dir * (25 + pt * 55) * sc, (Math.sin(m.anim * 5 + i * 2) * 14) * sc, 4 * sc, 4 * sc);
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.scale(dir, 1);

    // 1. Back Articulated Wing
    drawArticulatedWing(ctx, -4 * sc, -10 * sc, sc, flap * 0.9, def, true);

    // 2. Sinuous 6-Segment Sculpted Voxel Tail + Elemental Tail Blade
    for (let i = 6; i >= 1; i--) {
      const ts = Math.max(5, 16 - i * 1.8) * sc;
      const tx = (-22 - i * 10.5) * sc;
      const ty = (2 + Math.sin(m.anim * 6.5 - i * 0.65) * 6 + i * 1.2) * sc;
      vCube(ctx, tx - ts / 2, ty - ts / 2, ts, ts * 0.85, 4 * sc, i % 2 === 0 ? def.body : def.dk, def.lt, def.dk);
      ctx.fillStyle = def.spine;
      ctx.fillRect(tx - 2 * sc, ty - ts / 2 - 5 * sc, 4 * sc, 5 * sc);
      if (i === 6) {
        ctx.fillStyle = def.spine;
        ctx.beginPath();
        ctx.moveTo(tx - ts * 0.3, ty);
        ctx.lineTo(tx - ts * 1.9, ty - 5 * sc);
        ctx.lineTo(tx - ts * 1.3, ty + 6 * sc);
        ctx.closePath(); ctx.fill();
      }
    }

    // 3. Muscular Layered 3D Torso + Segmented Belly Plates + Swept Clawed Legs
    vCube(ctx, -18 * sc, 6 * sc, 10 * sc, 14 * sc, 4 * sc, def.dk, def.body, '#09090b');
    vCube(ctx, 8 * sc, 6 * sc, 10 * sc, 14 * sc, 4 * sc, def.body, def.lt, def.dk);
    ctx.fillStyle = def.belly;
    ctx.fillRect(-19 * sc, 18 * sc, 11 * sc, 4 * sc);
    ctx.fillRect(9 * sc, 18 * sc, 11 * sc, 4 * sc);

    vCube(ctx, -26 * sc, -11 * sc, 24 * sc, 20 * sc, 7 * sc, def.body, def.lt, def.dk);
    vCube(ctx, -6 * sc, -15 * sc, 28 * sc, 24 * sc, 8 * sc, def.body, def.lt, def.dk);
    for (let b = 0; b < 4; b++) {
      ctx.fillStyle = b % 2 === 0 ? def.belly : def.spine;
      ctx.fillRect((-20 + b * 10) * sc, 5 * sc, 8 * sc, 6 * sc);
    }
    for (let s = 0; s < 4; s++) {
      vCube(ctx, (-20 + s * 11) * sc, (-18 - (s === 2 ? 3 : 0)) * sc, 5 * sc, 7 * sc, 3 * sc, def.spine, '#fff', def.dk);
    }

    // 4. Graceful S-Curved Neck
    vCube(ctx, 16 * sc, -22 * sc, 13 * sc, 15 * sc, 5 * sc, def.body, def.lt, def.dk);
    vCube(ctx, 24 * sc, -30 * sc, 12 * sc, 14 * sc, 5 * sc, def.body, def.lt, def.dk);
    ctx.fillStyle = def.belly;
    ctx.fillRect(19 * sc, -10 * sc, 8 * sc, 8 * sc);
    ctx.fillRect(27 * sc, -19 * sc, 7 * sc, 7 * sc);

    // 5. Sculpted Fierce Dragon Head + Swept Horns / Halo / Antlers + Glowing Slit Eye!
    for (let h = 0; h < 3; h++) {
      vCube(ctx, (22 - h * 6) * sc, (-42 - h * 5) * sc, (6 - h) * sc, (7 - h) * sc, 3 * sc, h < 2 ? def.horn : def.hornTip, def.hornTip, '#09090b');
    }
    if (def.antlers) {
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(12 * sc, -54 * sc, 8 * sc, 8 * sc);
      ctx.fillRect(22 * sc, -56 * sc, 7 * sc, 7 * sc);
      ctx.fillStyle = '#fbcfe8';
      ctx.fillRect(15 * sc, -52 * sc, 4 * sc, 4 * sc);
    }
    if (def.halo) {
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 3 * sc;
      ctx.beginPath();
      ctx.ellipse(34 * sc, -50 * sc, 14 * sc, 4.5 * sc, -0.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    vCube(ctx, 27 * sc, -38 * sc, 19 * sc, 14 * sc, 6 * sc, def.body, def.lt, def.dk);
    vCube(ctx, 43 * sc, -34 * sc, 15 * sc, 9 * sc, 5 * sc, def.lt, '#fff', def.body);
    ctx.fillStyle = def.spine;
    ctx.fillRect(52 * sc, -38 * sc, 5 * sc, 5 * sc);
    const jawDrop = (m.breathCooldown < 0.8 ? 4 : 1) * sc;
    vCube(ctx, 36 * sc, -25 * sc + jawDrop, 18 * sc, 6 * sc, 4 * sc, def.dk, def.body, '#09090b');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(46 * sc, -26 * sc, 2.5 * sc, 4 * sc);
    ctx.fillRect(52 * sc, -26 * sc, 2.5 * sc, 4 * sc);
    ctx.save();
    ctx.fillStyle = '#09090b';
    ctx.fillRect(35 * sc, -35 * sc, 8 * sc, 5 * sc);
    ctx.fillStyle = def.eye;
    ctx.shadowColor = def.eye;
    ctx.shadowBlur = 10;
    ctx.fillRect(36 * sc, -34 * sc, 6 * sc, 3.5 * sc);
    ctx.restore();

    // 6. Front Articulated Sweeping Wing
    drawArticulatedWing(ctx, 4 * sc, -6 * sc, sc, -flap, def, false);

    ctx.restore();

    // Boss Nameplate & HP Bar
    const topY = -58 * sc;
    ctx.fillStyle = 'rgba(15,23,42,0.82)';
    ctx.fillRect(-34, topY - 10, 68, 7);
    ctx.fillStyle = def.breath;
    ctx.fillRect(-33, topY - 9, 66 * (m.hp / m.maxHp), 5);

    ctx.font = '900 13px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 3.8; ctx.strokeStyle = '#0f172a';
    ctx.strokeText(m.label, 0, topY - 15);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(m.label, 0, topY - 15);
    ctx.restore();
  }

  root.DreamCity = root.DreamCity || {};
  root.DreamCity.Apocalypse = { GROUND_MOBS, DRAGONS, spawnApocalypseArmy, drawGroundMob, drawSkyDragon };
})(typeof window !== 'undefined' ? window : globalThis);
