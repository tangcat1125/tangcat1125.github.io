/* ============================================================================
 * voxel_engine.js — 純手寫斜 65° 麥塊體素大都會引擎（80×64 大地圖、無 Three.js）
 * 特色：精緻立體玻璃窗戶建築、28 層超高無窗神秘巨塔、25 個紅綠燈路口、360° 旋轉
 * ============================================================================ */
(function (root) {
  'use strict';

  const GRID_W = 80;
  const GRID_H = 64;
  const ISO_SCALE = 34;
  const PITCH_Y = 0.667;
  const HW = 24;
  const HH = 16;
  const BZ = 17;

  // 5 Horizontal & 5 Vertical Major Taipei Boulevards (each 2 voxels wide -> 25 intersections!)
  const H_ROADS = [8, 20, 34, 46, 56];
  const V_ROADS = [10, 22, 36, 52, 66];
  const RIVER_MAX_X = 5;
  const PARK_RECT = { x0: 24, x1: 35, y0: 22, y1: 33 }; // Big Daan Forest Memorial Park
  const TOWER_POS = { gx: 44, gy: 27 };                 // 28-story Windowless Mega Tower!

  function shadeHex(hex, factor, blueTint = 0) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * factor)));
    const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * factor)));
    const b = Math.max(0, Math.min(255, Math.round((n & 255) * factor + blueTint)));
    return `rgb(${r},${g},${b})`;
  }

  function hash2(x, y, seed) {
    let h = Math.imul(x + 374761393, 668265263) ^ Math.imul(y + 1274126177, 2246822519) ^ (seed * 374761);
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  function project(gx, gy, gz, cam) {
    const dx = gx - cam.gx;
    const dy = gy - cam.gy;
    const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
    const rx = dx * c - dy * s;
    const ry = dx * s + dy * c;
    return {
      x: rx * ISO_SCALE,
      y: ry * ISO_SCALE * PITCH_Y - gz * BZ,
      depth: ry,
    };
  }

  function unproject(ix, iy, cam) {
    const rx = ix / ISO_SCALE;
    const ry = iy / (ISO_SCALE * PITCH_Y);
    const c = Math.cos(-cam.yaw), s = Math.sin(-cam.yaw);
    return {
      gx: cam.gx + rx * c - ry * s,
      gy: cam.gy + rx * s + ry * c,
    };
  }

  const VOXEL_SPECS = {
    grass:        { top: '#68b857', side: '#8b6848', grain: 0.12, grassEdge: true },
    grass_lush:   { top: '#58a84b', side: '#7d5c3e', grain: 0.14, grassEdge: true },
    flower_grass: { top: '#64b554', side: '#856445', grain: 0.12, grassEdge: true, flowers: true },
    asphalt:      { top: '#4f5866', side: '#3b434f', grain: 0.08 },
    road_line_x:  { top: '#4f5866', side: '#3b434f', grain: 0.07, stripe: 'x' },
    road_line_y:  { top: '#4f5866', side: '#3b434f', grain: 0.07, stripe: 'y' },
    crosswalk:    { top: '#556070', side: '#3b434f', grain: 0.07, crosswalk: true },
    sidewalk:     { top: '#ddd7c8', side: '#b8b09e', grain: 0.07, tileBorder: true },
    park_path:    { top: '#ede4cc', side: '#c9be9f', grain: 0.08, tileBorder: true },
    water:        { top: '#3aa6dc', side: '#257bb0', grain: 0.08, water: true },
    bridge_red:   { top: '#d94848', side: '#b83232', grain: 0.08 },
    // THE MYSTERIOUS WINDOWLESS MEGA TOWER (Zero windows, sleek monolithic obsidian-slate stone)
    glass_101:    { top: '#9aa8b6', side: '#7d8c9c', grain: 0.04 },
    gold_trim:    { top: '#b8c4d0', side: '#64748b', grain: 0.04 },
    // Normal Taipei Buildings with CRISP, BRIGHT MINECRAFT GLASS WINDOWS!
    concrete:     { top: '#e5e7eb', side: '#d8dde6', grain: 0.06, window: 'modern' },
    cream_wall:   { top: '#f6ebd4', side: '#ecdab8', grain: 0.06, window: 'warm' },
    brick_red:    { top: '#d16d5a', side: '#bd5745', grain: 0.10, brick: true, window: 'warm' },
    office_blue:  { top: '#b2d4ef', side: '#7ab0dc', grain: 0.05, window: 'glass' },
    mint_shop:    { top: '#b8e6cc', side: '#88cfa8', grain: 0.06, window: 'warm' },
    roof_orange:  { top: '#d96b27', side: '#b85418', grain: 0.10, tileBorder: true },
    roof_flat:    { top: '#cfd4dc', side: '#b0b7c2', grain: 0.08, tileBorder: true },
    wood_oak:     { top: '#9c7144', side: '#7d5630', grain: 0.13 },
    leaves_1:     { top: '#4fa846', side: '#3d8f36', grain: 0.18, leaves: true },
    leaves_2:     { top: '#63bf54', side: '#4aa33f', grain: 0.18, leaves: true },
    marble:       { top: '#f1f5f9', side: '#dce3ec', grain: 0.06 },
    mrt_rail:     { top: '#cbd5e1', side: '#94a3b8', grain: 0.06, tileBorder: true },
  };

  const blockAtlas = {};

  function buildVoxelAtlas() {
    if (typeof document === 'undefined') return;
    const cw = HW * 2 + 4, ch = HH * 2 + BZ + 4;
    const ox = HW + 2, oy = HH + 2;
    let seedIdx = 1;

    for (const [key, spec] of Object.entries(VOXEL_SPECS)) {
      const c = document.createElement('canvas');
      c.width = cw; c.height = ch;
      const g = c.getContext('2d');
      const seed = seedIdx++;

      const drawFace = (pts, baseHex, lightMul, blueTint, isTop, isLeft) => {
        g.save();
        g.beginPath();
        g.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
        g.closePath();
        g.fillStyle = shadeHex(baseHex, lightMul, blueTint);
        g.fill();
        g.clip();

        const bilerp = (su, sv) => [
          (1 - su) * (1 - sv) * pts[0][0] + su * (1 - sv) * pts[1][0] + su * sv * pts[2][0] + (1 - su) * sv * pts[3][0],
          (1 - su) * (1 - sv) * pts[0][1] + su * (1 - sv) * pts[1][1] + su * sv * pts[2][1] + (1 - su) * sv * pts[3][1],
        ];
        const fillQuad = (u0, v0, u1, v1, color) => {
          const p0 = bilerp(u0, v0), p1 = bilerp(u1, v0), p2 = bilerp(u1, v1), p3 = bilerp(u0, v1);
          g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.lineTo(p3[0], p3[1]); g.closePath();
          g.fillStyle = color; g.fill();
        };

        // Base 6x6 subtle Minecraft pixel grain
        const N = 6;
        for (let u = 0; u < N; u++) {
          for (let v = 0; v < N; v++) {
            const n = (hash2(u, v, seed + (isTop ? 0 : isLeft ? 100 : 200)) - 0.5) * 2;
            let cellHex = baseHex, mul = lightMul + n * spec.grain;
            if (!isTop && spec.grassEdge && v === 0) { cellHex = spec.top; mul = lightMul + n * 0.08; }
            if (!isTop && spec.brick && (v % 2 === 1 && (u + Math.floor(v / 2)) % 2 === 0)) mul *= 0.88;
            if (isTop && spec.water && (u + v * 2) % 5 === 0) { cellHex = '#93d8f8'; mul = 1.05; }
            if (spec.leaves && n < -0.35) mul *= 0.78;
            fillQuad(u / N, v / N, (u + 1) / N, (v + 1) / N, shadeHex(cellHex, mul, blueTint));
          }
        }

        // CRISP MINECRAFT GLASS WINDOWS on side faces! (2 framed windows per voxel block)
        if (!isTop && spec.window) {
          const frameCol = isLeft ? '#334155' : '#1e293b';
          const paneCol = spec.window === 'warm'
            ? (isLeft ? '#fef08a' : '#eab308')
            : (spec.window === 'glass' ? (isLeft ? '#e0f2fe' : '#38bdf8') : (isLeft ? '#bae6fd' : '#60a5fa'));
          const glintCol = isLeft ? '#ffffff' : '#bae6fd';

          if (spec.window === 'glass') {
            // Wide curtain-wall office window + diagonal glass reflection
            fillQuad(0.08, 0.14, 0.92, 0.86, frameCol);
            fillQuad(0.14, 0.22, 0.86, 0.78, paneCol);
            fillQuad(0.20, 0.24, 0.36, 0.52, glintCol);
            fillQuad(0.46, 0.22, 0.54, 0.78, frameCol); // center mullion
          } else {
            // Two distinct framed windows with sill & sunlit glass highlight!
            const drawWin = (u0, u1) => {
              fillQuad(u0, 0.16, u1, 0.82, frameCol);
              fillQuad(u0 + 0.05, 0.24, u1 - 0.05, 0.72, paneCol);
              fillQuad(u0 + 0.07, 0.26, u0 + 0.15, 0.48, glintCol);
            };
            drawWin(0.10, 0.44);
            drawWin(0.56, 0.90);
          }
        }

        if (isTop && spec.stripe) {
          g.strokeStyle = '#facc15'; g.lineWidth = 2.4; g.beginPath();
          if (spec.stripe === 'x') { g.moveTo(ox - HW * 0.5, oy - HH * 0.5); g.lineTo(ox + HW * 0.5, oy + HH * 0.5); }
          else { g.moveTo(ox + HW * 0.5, oy - HH * 0.5); g.lineTo(ox - HW * 0.5, oy + HH * 0.5); }
          g.stroke();
        }
        if (isTop && spec.crosswalk) {
          g.strokeStyle = 'rgba(255,255,255,0.82)'; g.lineWidth = 2.6;
          for (let k = -0.35; k <= 0.35; k += 0.35) {
            g.beginPath(); g.moveTo(ox + (k - 0.25) * HW, oy + (k + 0.25) * HH); g.lineTo(ox + (k + 0.25) * HW, oy + (k - 0.25) * HH); g.stroke();
          }
        }
        if (isTop && spec.flowers) {
          const cols = ['#f472b6', '#facc15', '#fb7185', '#ffffff'];
          for (let f = 0; f < 5; f++) {
            g.fillStyle = cols[f % cols.length];
            g.fillRect(ox + (hash2(f, 1, seed) - 0.5) * HW * 1.1, oy + (hash2(f, 2, seed) - 0.5) * HH * 1.1, 3, 3);
          }
        }
        if (isTop && spec.tileBorder) { g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 1; g.stroke(); }
        if (isTop) {
          g.strokeStyle = 'rgba(255,252,235,0.22)'; g.lineWidth = 1;
          g.beginPath(); g.moveTo(pts[3][0], pts[3][1]); g.lineTo(pts[0][0], pts[0][1]); g.lineTo(pts[1][0], pts[1][1]); g.stroke();
        }
        g.restore();
      };

      const topPts = [[ox, oy - HH], [ox + HW, oy], [ox, oy + HH], [ox - HW, oy]];
      const leftPts = [[ox - HW, oy], [ox, oy + HH], [ox, oy + HH + BZ], [ox - HW, oy + BZ]];
      const rightPts = [[ox, oy + HH], [ox + HW, oy], [ox + HW, oy + BZ], [ox, oy + HH + BZ]];
      drawFace(leftPts,  spec.side, 0.86, 0,  false, true);
      drawFace(rightPts, spec.side, 0.68, 16, false, false);
      drawFace(topPts,   spec.top,  1.04, -4, true,  false);
      blockAtlas[key] = c;
    }
  }

  function drawVoxel(ctx, gx, gy, gz, mat, cam, isRotating) {
    const p = project(gx, gy, gz, cam);
    if (!isRotating) {
      const sp = blockAtlas[mat];
      if (sp) { ctx.drawImage(sp, p.x - HW - 2, p.y - HH - 2); return; }
    }
    const spec = VOXEL_SPECS[mat] || VOXEL_SPECS.concrete;
    const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
    const ux = c * ISO_SCALE * 0.5, uy = s * ISO_SCALE * PITCH_Y * 0.5;
    const vx = -s * ISO_SCALE * 0.5, vy = c * ISO_SCALE * PITCH_Y * 0.5;
    const c0 = [p.x - ux - vx, p.y - uy - vy];
    const c1 = [p.x + ux - vx, p.y + uy - vy];
    const c2 = [p.x + ux + vx, p.y + uy + vy];
    const c3 = [p.x - ux + vx, p.y - uy + vy];

    // Fast path for ground tiles (gz === 0) while rotating: only draw top diamond for 60 FPS!
    if (gz > 0) {
      const edges = [
        { a: c0, b: c1, y: (c0[1] + c1[1]) / 2, shade: 0.84, tint: 0 },
        { a: c1, b: c2, y: (c1[1] + c2[1]) / 2, shade: 0.70, tint: 14 },
        { a: c2, b: c3, y: (c2[1] + c3[1]) / 2, shade: 0.84, tint: 0 },
        { a: c3, b: c0, y: (c3[1] + c0[1]) / 2, shade: 0.70, tint: 14 },
      ].sort((e1, e2) => e1.y - e2.y);

      for (let i = 2; i < 4; i++) {
        const e = edges[i];
        ctx.fillStyle = shadeHex(spec.side, e.shade, e.tint);
        ctx.beginPath();
        ctx.moveTo(e.a[0], e.a[1]); ctx.lineTo(e.b[0], e.b[1]);
        ctx.lineTo(e.b[0], e.b[1] + BZ); ctx.lineTo(e.a[0], e.a[1] + BZ);
        ctx.closePath(); ctx.fill();
        if (spec.window) {
          const mx = (e.a[0] + e.b[0]) * 0.5, my = (e.a[1] + e.b[1]) * 0.5 + BZ * 0.5;
          ctx.fillStyle = spec.window === 'warm' ? '#fde047' : '#bae6fd';
          ctx.fillRect(mx - 4, my - 3, 8, 6);
        }
      }
    }
    ctx.fillStyle = shadeHex(spec.top, 1.03, -4);
    ctx.beginPath();
    ctx.moveTo(c0[0], c0[1]); ctx.lineTo(c1[0], c1[1]); ctx.lineTo(c2[0], c2[1]); ctx.lineTo(c3[0], c3[1]);
    ctx.closePath(); ctx.fill();
  }

  function isRoadX(x) { return V_ROADS.some(r => x === r || x === r + 1); }
  function isRoadY(y) { return H_ROADS.some(r => y === r || y === r + 1); }

  function buildTaipeiWorld() {
    const groundGrid = Array.from({ length: GRID_W }, () => new Array(GRID_H).fill('sidewalk'));
    const heightMap = Array.from({ length: GRID_W }, () => new Array(GRID_H).fill(0));
    const colMap = new Map();
    const intersections = [];
    const landmarks = [
      { name: '🏢 台杯無窗超巨塔', gx: TOWER_POS.gx, gy: TOWER_POS.gy, gz: 49 },
      { name: '🐕 犬安森林紀念公園', gx: 29.5, gy: 27.5, gz: 1.5 },
      { name: '🚉 台杯車站', gx: 16, gy: 14, gz: 5.5 },
      { name: '🎬 稀門町商圈', gx: 16, gy: 27, gz: 6 },
      { name: '🛍️ 信意商辦區', gx: 59, gy: 27, gz: 9 },
      { name: '🌊 淡定河', gx: 2.5, gy: 28, gz: 0.6 },
    ];

    function setVoxel(gx, gy, gz, mat) {
      if (gx < 0 || gx >= GRID_W || gy < 0 || gy >= GRID_H || gz < 1) return;
      const k = `${gx},${gy}`;
      if (!colMap.has(k)) colMap.set(k, { gx, gy, blocks: [] });
      const col = colMap.get(k);
      const ex = col.blocks.find(b => b.z === gz);
      if (ex) ex.mat = mat; else col.blocks.push({ z: gz, mat });
      if (gz > heightMap[gx][gy]) heightMap[gx][gy] = gz;
    }

    function buildBox(x0, y0, w, h, zStart, zHeight, wallMat, roofMat) {
      for (let x = x0; x < x0 + w; x++) {
        for (let y = y0; y < y0 + h; y++) {
          for (let z = zStart; z < zStart + zHeight; z++) {
            const isEdge = x === x0 || x === x0 + w - 1 || y === y0 || y === y0 + h - 1 || z === zStart + zHeight - 1;
            if (!isEdge) continue;
            setVoxel(x, y, z, (z === zStart + zHeight - 1 && roofMat) ? roofMat : wallMat);
          }
        }
      }
    }

    function buildTree(tx, ty) {
      setVoxel(tx, ty, 1, 'wood_oak');
      setVoxel(tx, ty, 2, 'wood_oak');
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          if (Math.abs(dx) === 1 && Math.abs(dy) === 1) continue;
          setVoxel(tx + dx, ty + dy, 3, (dx + dy) % 2 === 0 ? 'leaves_1' : 'leaves_2');
        }
      }
      setVoxel(tx, ty, 4, 'leaves_2');
    }

    // 1. Expanded 80x64 Ground Terrain
    for (let x = 0; x < GRID_W; x++) {
      for (let y = 0; y < GRID_H; y++) {
        if (x <= RIVER_MAX_X) {
          groundGrid[x][y] = isRoadY(y) ? 'asphalt' : 'water';
          if (isRoadY(y) && H_ROADS.includes(y) && (x === 1 || x === 3 || x === 5)) setVoxel(x, y - 1, 1, 'bridge_red');
          continue;
        }
        if (x === RIVER_MAX_X + 1) { groundGrid[x][y] = isRoadY(y) ? 'asphalt' : 'grass'; continue; }
        const rx = isRoadX(x), ry = isRoadY(y);
        if (rx && ry) groundGrid[x][y] = 'asphalt';
        else if (rx) groundGrid[x][y] = (y % 2 === 0 && !isRoadY(y + 1) && !isRoadY(y - 1)) ? 'road_line_y' : 'asphalt';
        else if (ry) groundGrid[x][y] = (x % 2 === 0 && !isRoadX(x + 1) && !isRoadX(x - 1)) ? 'road_line_x' : 'asphalt';
        else if (x >= PARK_RECT.x0 && x <= PARK_RECT.x1 && y >= PARK_RECT.y0 && y <= PARK_RECT.y1) {
          if (x === 29 || x === 30 || y === 27 || y === 28) groundGrid[x][y] = 'park_path';
          else if (x >= 32 && x <= 34 && y >= 30 && y <= 32) groundGrid[x][y] = 'water';
          else groundGrid[x][y] = ((x + y) % 5 === 0) ? 'flower_grass' : ((x + y) % 2 === 0 ? 'grass' : 'grass_lush');
        } else groundGrid[x][y] = 'sidewalk';
      }
    }

    for (const ry of H_ROADS) {
      for (const rx of V_ROADS) {
        intersections.push({ gx: rx + 0.5, gy: ry + 0.5, phase: ((rx + ry) % 2 === 0) ? 0 : 7, cycle: 14 });
        if (ry - 1 >= 0) { groundGrid[rx][ry - 1] = 'crosswalk'; groundGrid[rx + 1][ry - 1] = 'crosswalk'; }
        if (ry + 2 < GRID_H) { groundGrid[rx][ry + 2] = 'crosswalk'; groundGrid[rx + 1][ry + 2] = 'crosswalk'; }
        if (rx - 1 > RIVER_MAX_X) { groundGrid[rx - 1][ry] = 'crosswalk'; groundGrid[rx - 1][ry + 1] = 'crosswalk'; }
        if (rx + 2 < GRID_W) { groundGrid[rx + 2][ry] = 'crosswalk'; groundGrid[rx + 2][ry + 1] = 'crosswalk'; }
      }
    }

    // Daan Park Voxel Trees
    [[25, 23], [34, 23], [25, 32], [26, 25], [33, 25], [26, 30]].forEach(([tx, ty]) => buildTree(tx, ty));

    // === SKY-PIERCING 48-STORY WINDOWLESS MYSTERIOUS MEGA TOWER (gx: 40..48, gy: 23..31) ===
    buildBox(40, 23, 9, 9, 1, 9, 'glass_101', 'gold_trim');
    buildBox(41, 24, 7, 7, 10, 11, 'glass_101', 'gold_trim');
    buildBox(42, 25, 5, 5, 21, 11, 'glass_101', 'gold_trim');
    buildBox(43, 26, 3, 3, 32, 10, 'glass_101', 'gold_trim');
    for (let z = 42; z <= 47; z++) setVoxel(44, 27, z, 'glass_101');
    setVoxel(44, 27, 48, 'gold_trim');

    // Taipei Main Station
    buildBox(13, 11, 7, 6, 1, 3, 'cream_wall', 'roof_orange');
    buildBox(14, 12, 5, 4, 4, 2, 'roof_orange', 'roof_orange');

    // Civic Blvd Elevated MRT (y = 7)
    for (let x = 0; x < GRID_W; x++) {
      setVoxel(x, 7, 2, 'mrt_rail');
      if (x % 7 === 0 && !isRoadX(x)) setVoxel(x, 7, 1, 'marble');
    }

    // Procedural Metropolis City Blocks (All with crisp glass windows!)
    const xs = [RIVER_MAX_X + 2, ...V_ROADS, GRID_W - 1];
    const ys = [1, ...H_ROADS, GRID_H - 1];
    const wallMats = ['office_blue', 'cream_wall', 'concrete', 'brick_red', 'mint_shop'];

    for (let ix = 0; ix < xs.length - 1; ix++) {
      for (let iy = 0; iy < ys.length - 1; iy++) {
        const x0 = xs[ix] + (ix === 0 ? 0 : 3);
        const x1 = xs[ix + 1] - (ix === xs.length - 2 ? 1 : 1);
        const y0 = ys[iy] + (iy === 0 ? 0 : 3);
        const y1 = ys[iy + 1] - (iy === ys.length - 2 ? 1 : 1);
        const bw = x1 - x0, bh = y1 - y0;
        if (bw < 3 || bh < 3) continue;

        // Skip Daan Park, Windowless Tower block, and Taipei Main Station block
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        if (cx >= PARK_RECT.x0 && cx <= PARK_RECT.x1 && cy >= PARK_RECT.y0 && cy <= PARK_RECT.y1) continue;
        if (cx >= 38 && cx <= 51 && cy >= 21 && cy <= 34) continue;
        if (cx >= 12 && cx <= 21 && cy >= 10 && cy <= 19) continue;

        // Subdivide each large city block into 2x2 distinct windowed buildings!
        const cols = bw >= 8 ? 2 : 1;
        const rows = bh >= 8 ? 2 : 1;
        const cw = Math.floor((bw - (cols - 1)) / cols);
        const ch = Math.floor((bh - (rows - 1)) / rows);

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const bx = x0 + c * (cw + 1);
            const by = y0 + r * (ch + 1);
            const isXimen = (ix === 1 && iy === 2);
            const isXinyi = (ix >= 4 && iy >= 1 && iy <= 3);
            const mat = isXimen ? ((r + c) % 2 === 0 ? 'brick_red' : 'cream_wall')
              : (isXinyi ? ((r + c) % 2 === 0 ? 'office_blue' : 'concrete') : wallMats[(ix * 5 + iy * 3 + r * 2 + c) % wallMats.length]);
            const roof = (mat === 'brick_red' && (r + c) % 2 === 1) ? 'roof_orange' : 'roof_flat';
            const h = isXinyi ? 6 + ((ix + iy + r + c) % 4) : 3 + ((ix * 3 + iy * 2 + r + c * 2) % 4);
            buildBox(bx, by, cw, ch, 1, h, mat, roof);
            if (cw >= 3 && ch >= 3) setVoxel(bx + 1, by + 1, h + 1, h >= 6 ? 'marble' : 'leaves_2');
          }
        }
      }
    }

    const voxelColumns = Array.from(colMap.values());
    for (const col of voxelColumns) col.blocks.sort((a, b) => a.z - b.z);
    return { groundGrid, heightMap, voxelColumns, intersections, landmarks };
  }

  root.DreamCity = root.DreamCity || {};
  root.DreamCity.Voxel = {
    GRID_W, GRID_H, HW, HH, BZ, ISO_SCALE, PITCH_Y,
    H_ROADS, V_ROADS, RIVER_MAX_X, PARK_RECT, TOWER_POS,
    shadeHex, project, unproject, buildVoxelAtlas, drawVoxel, buildTaipeiWorld,
  };
})(typeof window !== 'undefined' ? window : globalThis);
