/**
 * Pure Vanilla JS 3D Voxel Software Renderer + Procedural Block Font Renderer
 * ZERO Three.js, ZERO WebGL dependencies, ZERO images — 100% pure JavaScript & Canvas2D!
 * Supports full 3D perspective camera (position, lookAt, FOV), shaded 3D voxel cubes/boxes,
 * 3D spheres/snowballs, 3D particles, and painter's depth sorting.
 *
 * Co-crafted by 貓老師 × 筱嵐 (v1.0)
 */

(function (global) {
  const SG = (global.SnowballGame = global.SnowballGame || {});

  // --- Lightweight 3D Vector Helpers ---
  function v3(x = 0, y = 0, z = 0) {
    return { x, y, z };
  }
  function v3Sub(a, b) {
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
  }
  function v3Cross(a, b) {
    return {
      x: a.y * b.z - a.z * b.y,
      y: a.z * b.x - a.x * b.z,
      z: a.x * b.y - a.y * b.x,
    };
  }
  function v3Dot(a, b) {
    return a.x * b.x + a.y * b.y + a.z * b.z;
  }
  function v3Norm(a) {
    const len = Math.hypot(a.x, a.y, a.z) || 1;
    return { x: a.x / len, y: a.y / len, z: a.z / len };
  }
  function v3Lerp(a, b, t) {
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      z: a.z + (b.z - a.z) * t,
    };
  }

  // Color shade helper (#rrggbb -> rgb string with brightness multiplier)
  const _shadeCache = new Map();
  function shadeHex(hex, mult) {
    const key = hex + '_' + Math.round(mult * 100);
    const cached = _shadeCache.get(key);
    if (cached) return cached;
    const r = Math.min(255, Math.max(0, Math.round(((hex >> 16) & 255) * mult)));
    const g = Math.min(255, Math.max(0, Math.round(((hex >> 8) & 255) * mult)));
    const b = Math.min(255, Math.max(0, Math.round((hex & 255) * mult)));
    const str = `rgb(${r},${g},${b})`;
    _shadeCache.set(key, str);
    return str;
  }

  // 6 box faces with outward normals & vertex indices into the 8 corners
  const BOX_FACES = [
    { idx: [0, 1, 2, 3], n: [0, 0, -1], shade: 0.86 }, // -Z
    { idx: [4, 7, 6, 5], n: [0, 0, 1], shade: 1.00 },  // +Z
    { idx: [0, 4, 5, 1], n: [0, -1, 0], shade: 0.76 }, // -Y
    { idx: [3, 2, 6, 7], n: [0, 1, 0], shade: 1.08 },  // +Y (top)
    { idx: [0, 3, 7, 4], n: [-1, 0, 0], shade: 0.90 }, // -X
    { idx: [1, 5, 6, 2], n: [1, 0, 0], shade: 0.95 },  // +X
  ];

  /**
   * Pure Canvas2D 3D Perspective Engine
   */
  class Pure3DRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = 1280;
      this.height = 720;
      this.camPos = v3(0, 12, 22);
      this.camTarget = v3(0, 2, 0);
      this.fovScale = 760;

      // Camera basis vectors
      this.right = v3(1, 0, 0);
      this.up = v3(0, 1, 0);
      this.forward = v3(0, 0, -1);

      // Draw queue for painter's algorithm sorting
      this.drawList = [];
      this.resize();
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.canvas.style.width = this.width + 'px';
      this.canvas.style.height = this.height + 'px';
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const phoneView = window.matchMedia('(max-width: 780px), (max-height: 520px) and (pointer: coarse)').matches;
      const scale = phoneView ? (this.width < this.height ? 0.64 : 0.91) : 1.12;
      this.fovScale = Math.min(this.width, this.height) * scale;
      this.resetBattleFrame();
    }

    resetBattleFrame() {
      this.projectionScale = this.fovScale;
      this.frameY = this.height / 2;
    }

    fitBattleFrame(top, bottom) {
      if (bottom - top < 90) { this.resetBattleFrame(); return; }
      this.projectionScale = 1;
      this.frameY = 0;
      let xMax = 0, yMin = Infinity, yMax = -Infinity;
      const include = (x, y, z) => {
        const p = this.project(x, y, z);
        if (!p) return;
        xMax = Math.max(xMax, Math.abs(p.sx - this.width / 2));
        yMin = Math.min(yMin, p.sy);
        yMax = Math.max(yMax, p.sy);
      };
      // Fit the feet and bodies of both teams plus the crest of the tallest throw.
      for (const x of [-13.2, 13.2]) {
        for (const y of [-.2, 5.6]) {
          for (const z of [-3.3, 3.3]) include(x, y, z);
        }
      }
      for (const x of [-2, 2]) include(x, 8.9, 1.5);
      if (xMax <= 0 || yMax <= yMin) { this.resetBattleFrame(); return; }
      const inset = Math.max(9, Math.min(26, this.width * .037));
      this.projectionScale = Math.min((this.width / 2 - inset) / xMax, (bottom - top) / (yMax - yMin), this.height * 1.36);
      this.frameY = (top + bottom) / 2 - (yMax + yMin) / 2 * this.projectionScale;
    }

    setCamera(pos, target) {
      this.camPos.x = pos.x;
      this.camPos.y = pos.y;
      this.camPos.z = pos.z;
      this.camTarget.x = target.x;
      this.camTarget.y = target.y;
      this.camTarget.z = target.z;

      this.forward = v3Norm(v3Sub(this.camTarget, this.camPos));
      const worldUp = v3(0, 1, 0);
      this.right = v3Norm(v3Cross(this.forward, worldUp));
      this.up = v3Cross(this.right, this.forward);
    }

    project(wx, wy, wz) {
      const dx = wx - this.camPos.x;
      const dy = wy - this.camPos.y;
      const dz = wz - this.camPos.z;
      const cz = dx * this.forward.x + dy * this.forward.y + dz * this.forward.z;
      if (cz <= 0.35) return null;
      const cx = dx * this.right.x + dy * this.right.y + dz * this.right.z;
      const cy = dx * this.up.x + dy * this.up.y + dz * this.up.z;
      const inv = this.projectionScale / cz;
      return {
        sx: this.width * 0.5 + cx * inv,
        sy: this.frameY - cy * inv,
        z: cz,
        scale: inv,
      };
    }

    beginFrame() {
      this.drawList.length = 0;
      const ctx = this.ctx;
      // Bright cute winter sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, this.height);
      sky.addColorStop(0, '#60c5ff');
      sky.addColorStop(0.46, '#bae6fd');
      sky.addColorStop(0.62, '#e0f2fe');
      sky.addColorStop(1, '#f8fafc');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, this.width, this.height);

      // Cute warm winter sun glow in sky
      const sunX = this.width * 0.78;
      const sunY = this.height * 0.16;
      const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 120);
      sunGrad.addColorStop(0, 'rgba(255, 253, 224, 0.95)');
      sunGrad.addColorStop(0.35, 'rgba(254, 240, 138, 0.45)');
      sunGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 120, 0, Math.PI * 2);
      ctx.fill();
    }

    /**
     * Queue a flat 3D quad (e.g. snowy ground, icy divider)
     */
    addQuad(pts, fillStyle, strokeStyle = null, depthBias = 0) {
      const proj = [];
      let sumZ = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = this.project(pts[i].x, pts[i].y, pts[i].z);
        if (!p) return;
        proj.push(p);
        sumZ += p.z;
      }
      this.drawList.push({
        type: 'poly',
        z: sumZ / pts.length + depthBias,
        pts: proj,
        fill: fillStyle,
        stroke: strokeStyle,
      });
    }

    /**
     * Queue a 3D shaded voxel box (axis-aligned or rotated around Y + optional local X pitch)
     */
    addBox(cx, cy, cz, sx, sy, sz, colorHex, yaw = 0, pitch = 0, strokeAlpha = 0.08) {
      const hx = sx * 0.5;
      const hy = sy * 0.5;
      const hz = sz * 0.5;

      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      const raw = [
        [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz],
        [-hx, -hy, hz],  [hx, -hy, hz],  [hx, hy, hz],  [-hx, hy, hz],
      ];

      const worldPts = new Array(8);
      const projPts = new Array(8);
      for (let i = 0; i < 8; i++) {
        let [lx, ly, lz] = raw[i];
        if (pitch !== 0) {
          const ny = ly * cosP - lz * sinP;
          const nz = ly * sinP + lz * cosP;
          ly = ny;
          lz = nz;
        }
        const wx = cx + lx * cosY + lz * sinY;
        const wy = cy + ly;
        const wz = cz - lx * sinY + lz * cosY;
        worldPts[i] = { x: wx, y: wy, z: wz };
        const p = this.project(wx, wy, wz);
        if (!p) return;
        projPts[i] = p;
      }

      const strokeCol = strokeAlpha > 0 ? `rgba(15,23,42,${strokeAlpha})` : null;

      for (let f = 0; f < 6; f++) {
        const face = BOX_FACES[f];
        const i0 = face.idx[0], i1 = face.idx[1], i2 = face.idx[2], i3 = face.idx[3];
        const p0 = projPts[i0], p1 = projPts[i1], p2 = projPts[i2], p3 = projPts[i3];

        // Screen-space backface culling (2D cross product)
        const cross = (p1.sx - p0.sx) * (p2.sy - p0.sy) - (p1.sy - p0.sy) * (p2.sx - p0.sx);
        if (cross >= 0) continue;

        const avgZ = (p0.z + p1.z + p2.z + p3.z) * 0.25;
        this.drawList.push({
          type: 'poly',
          z: avgZ,
          pts: [p0, p1, p2, p3],
          fill: shadeHex(colorHex, face.shade),
          stroke: strokeCol,
        });
      }
    }

    /**
     * Queue a 3D sphere (used for cute snowballs, buried snow mounds & glowing particles!)
     */
    addSphere(wx, wy, wz, radius, fillColor, highlightColor = '#ffffff', rimColor = null) {
      const p = this.project(wx, wy, wz);
      if (!p) return;
      const sr = Math.max(1.2, radius * p.scale);
      this.drawList.push({
        type: 'sphere',
        z: p.z,
        sx: p.sx,
        sy: p.sy,
        r: sr,
        fill: fillColor,
        hi: highlightColor,
        rim: rimColor,
      });
    }

    /**
     * Queue a 3D ground ring (used for Dragon 10-streak Awakening aura!)
     */
    addGroundRing(cx, cy, cz, radius, strokeColor, lineWidth = 4) {
      const segs = 20;
      const pts = [];
      let sumZ = 0;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const p = this.project(cx + Math.cos(a) * radius, cy, cz + Math.sin(a) * radius);
        if (!p) return;
        pts.push(p);
        sumZ += p.z;
      }
      this.drawList.push({
        type: 'ring',
        z: sumZ / segs,
        pts,
        stroke: strokeColor,
        lineWidth,
      });
    }

    endFrame() {
      // Painter's algorithm: draw farthest objects first
      this.drawList.sort((a, b) => b.z - a.z);
      const ctx = this.ctx;

      for (let i = 0; i < this.drawList.length; i++) {
        const item = this.drawList[i];
        if (item.type === 'poly') {
          const pts = item.pts;
          ctx.beginPath();
          ctx.moveTo(pts[0].sx, pts[0].sy);
          for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j].sx, pts[j].sy);
          ctx.closePath();
          ctx.fillStyle = item.fill;
          ctx.fill();
          if (item.stroke) {
            ctx.strokeStyle = item.stroke;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        } else if (item.type === 'sphere') {
          ctx.beginPath();
          ctx.arc(item.sx, item.sy, item.r, 0, Math.PI * 2);
          ctx.fillStyle = item.fill;
          ctx.fill();
          if (item.rim) {
            ctx.strokeStyle = item.rim;
            ctx.lineWidth = Math.max(1.5, item.r * 0.14);
            ctx.stroke();
          }
          // Cute glossy snow highlight
          if (item.r > 3.5 && item.hi) {
            ctx.beginPath();
            ctx.arc(item.sx - item.r * 0.28, item.sy - item.r * 0.28, item.r * 0.3, 0, Math.PI * 2);
            ctx.fillStyle = item.hi;
            ctx.fill();
          }
        } else if (item.type === 'ring') {
          const pts = item.pts;
          ctx.beginPath();
          ctx.moveTo(pts[0].sx, pts[0].sy);
          for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j].sx, pts[j].sy);
          ctx.closePath();
          ctx.strokeStyle = item.stroke;
          ctx.lineWidth = item.lineWidth;
          ctx.stroke();
        }
      }
    }
  }

  /**
   * Procedural Blocky Voxel Typography Renderer (程式方塊字)
   * Pure Canvas2D code — converts the Chinese title into colorful 3D beveled voxel blocks!
   */
  function renderVoxelBlockTitle(canvas, line1 = '怪獸的數字比大小', line2 = '— 雪球大賽 —') {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    function drawVoxelLine(text, sampleFontSize, blockSize, centerY, palette) {
      const off = document.createElement('canvas');
      const sampleW = Math.ceil(W / blockSize);
      const sampleH = Math.ceil(sampleFontSize * 1.55);
      off.width = sampleW;
      off.height = sampleH;
      const octx = off.getContext('2d');
      octx.clearRect(0, 0, sampleW, sampleH);
      octx.fillStyle = '#ffffff';
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.font = `900 ${sampleFontSize}px "Microsoft JhengHei", "Noto Sans TC", sans-serif`;
      octx.fillText(text, sampleW / 2, sampleH / 2, sampleW - 12);

      const img = octx.getImageData(0, 0, sampleW, sampleH).data;
      const startY = centerY - (sampleH * blockSize) / 2;
      const depth = Math.max(3, Math.floor(blockSize * 0.65));
      let lo = sampleW, hi = -1;
      for (let y = 0; y < sampleH; y++) {
        for (let x = 0; x < sampleW; x++) {
          if (img[(y * sampleW + x) * 4 + 3] >= 115) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
        }
      }
      if (hi < lo) return;
      const shiftX = Math.round((W - ((lo + hi + 1) * blockSize + depth)) / 2);

      for (let y = 0; y < sampleH; y++) {
        for (let x = 0; x < sampleW; x++) {
          const alpha = img[(y * sampleW + x) * 4 + 3];
          if (alpha < 115) continue;
          const px = x * blockSize + shiftX;
          const py = startY + y * blockSize;
          ctx.fillStyle = palette.side;
          ctx.fillRect(px + depth, py + depth, blockSize, blockSize);
          ctx.fillStyle = palette.outline;
          ctx.fillRect(px - 1, py - 1, blockSize + 2, blockSize + 2);
        }
      }

      for (let y = 0; y < sampleH; y++) {
        for (let x = 0; x < sampleW; x++) {
          const idx = (y * sampleW + x) * 4 + 3;
          if (img[idx] < 115) continue;
          const px = x * blockSize + shiftX;
          const py = startY + y * blockSize;
          const topEmpty = y === 0 || img[((y - 1) * sampleW + x) * 4 + 3] < 115;

          const t = x / Math.max(1, sampleW);
          const colIdx = Math.min(palette.fills.length - 1, Math.floor(t * palette.fills.length));
          ctx.fillStyle = topEmpty ? '#ffffff' : palette.fills[colIdx];
          ctx.fillRect(px, py, blockSize - 1, blockSize - 1);

          ctx.fillStyle = topEmpty ? 'rgba(186,230,253,0.9)' : 'rgba(255,255,255,0.42)';
          ctx.fillRect(px, py, Math.max(1, blockSize - 2), Math.max(1, Math.floor(blockSize * 0.28)));
        }
      }
    }

    drawVoxelLine(line1, 18, 6, H * 0.34, {
      fills: ['#38bdf8', '#60a5fa', '#818cf8', '#f472b6', '#fb7185', '#fbbf24', '#34d399', '#38bdf8'],
      side: '#1e1b4b',
      outline: '#0f172a',
    });

    drawVoxelLine(line2, 14, 5, H * 0.77, {
      fills: ['#fde047', '#fbbf24', '#fb923c', '#f472b6', '#38bdf8'],
      side: '#312e81',
      outline: '#0f172a',
    });
  }

  SG.v3 = v3;
  SG.v3Lerp = v3Lerp;
  SG.Pure3DRenderer = Pure3DRenderer;
  SG.renderVoxelBlockTitle = renderVoxelBlockTitle;
})(window);
