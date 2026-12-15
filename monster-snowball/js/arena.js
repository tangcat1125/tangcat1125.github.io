/**
 * Pure Vanilla JS Winter Wonderland Snowball Arena (ZERO Three.js!)
 * - Two frameless 10 × 10 × 50 (L × W × H) snow bases (Left & Right)
 * - Open snowfield with cute icy creek & festive flags divider
 * - Snow-dusted voxel pine/conifer trees (針葉樹)
 * - Dynamic snow accumulation blocks, 3D snowball projectiles (1, 2, 4, 10 block tiers),
 *   snow-splat bursts, dragon skyward breath jets & ambient falling snowflakes!
 *
 * Co-crafted by 貓老師 × 筱嵐 (v1.0)
 */

(function (global) {
  const SG = (global.SnowballGame = global.SnowballGame || {});
  const { v3, v3Lerp } = SG;

  const BASE_SIZE = 10;
  const BASE_MAX_HEIGHT = 50;
  const LEFT_BASE_CENTER_X = -8.5;
  const RIGHT_BASE_CENTER_X = 8.5;

  class SnowBaseGrid {
    constructor(centerX, accentHex) {
      this.centerX = centerX;
      this.accentHex = accentHex;
      this.heights = new Float32Array(BASE_SIZE * BASE_SIZE);
      this.reset();
    }

    reset() {
      this.heights.fill(0.08);
    }

    addSnowAtWorld(wx, wz, amount, radius = 1.6) {
      const localX = wx - (this.centerX - BASE_SIZE / 2 + 0.5);
      const localZ = wz - (-BASE_SIZE / 2 + 0.5);
      for (let ix = 0; ix < BASE_SIZE; ix++) {
        for (let iz = 0; iz < BASE_SIZE; iz++) {
          const dist = Math.hypot(ix - localX, iz - localZ);
          if (dist <= radius) {
            const falloff = 1 - (dist / (radius + 0.4)) * 0.65;
            const idx = ix * BASE_SIZE + iz;
            this.heights[idx] = Math.min(BASE_MAX_HEIGHT, this.heights[idx] + amount * falloff);
          }
        }
      }
    }

    clearSnowAroundWorld(wx, wz, amount, radius = 3.2) {
      const localX = wx - (this.centerX - BASE_SIZE / 2 + 0.5);
      const localZ = wz - (-BASE_SIZE / 2 + 0.5);
      for (let ix = 0; ix < BASE_SIZE; ix++) {
        for (let iz = 0; iz < BASE_SIZE; iz++) {
          const dist = Math.hypot(ix - localX, iz - localZ);
          if (dist <= radius) {
            const idx = ix * BASE_SIZE + iz;
            this.heights[idx] = Math.max(0.08, this.heights[idx] - amount);
          }
        }
      }
    }

    getHeightAtWorld(wx, wz) {
      const ix = Math.min(BASE_SIZE - 1, Math.max(0, Math.round(wx - (this.centerX - BASE_SIZE / 2 + 0.5))));
      const iz = Math.min(BASE_SIZE - 1, Math.max(0, Math.round(wz - (-BASE_SIZE / 2 + 0.5))));
      return this.heights[ix * BASE_SIZE + iz];
    }

    getAverageHeight() {
      let sum = 0;
      for (let i = 0; i < this.heights.length; i++) sum += this.heights[i];
      return sum / this.heights.length;
    }

    getMaxHeight() {
      let m = 0;
      for (let i = 0; i < this.heights.length; i++) if (this.heights[i] > m) m = this.heights[i];
      return m;
    }

    draw(renderer) {
      const x0 = this.centerX - BASE_SIZE / 2;
      const x1 = this.centerX + BASE_SIZE / 2;
      const z0 = -BASE_SIZE / 2;
      const z1 = BASE_SIZE / 2;

      // Frameless 10×10 snow pad (NO enclosing walls!)
      renderer.addQuad(
        [v3(x0, -0.02, z0), v3(x1, -0.02, z0), v3(x1, -0.02, z1), v3(x0, -0.02, z1)],
        '#e0f2fe',
        'rgba(125, 211, 252, 0.55)',
        3.5
      );

      // Cute corner marker pegs
      for (const cx of [x0, x1]) {
        for (const cz of [z0, z1]) {
          renderer.addBox(cx, 0.14, cz, 0.42, 0.28, 0.42, this.accentHex, 0, 0, 0.15);
        }
      }

      // Dynamic stacked 10×10 snow blocks (renders cells with visible snow height)
      for (let ix = 0; ix < BASE_SIZE; ix++) {
        for (let iz = 0; iz < BASE_SIZE; iz++) {
          const h = this.heights[ix * BASE_SIZE + iz];
          if (h <= 0.12) continue;
          const visualH = Math.min(9.5, h * 0.42);
          const wx = x0 + 0.5 + ix;
          const wz = z0 + 0.5 + iz;
          const colHex = h > 5 ? 0xdbeafe : h > 2 ? 0xf0f9ff : 0xffffff;
          renderer.addBox(wx, visualH * 0.5, wz, 0.96, visualH, 0.96, colHex, 0, 0, 0.06);
        }
      }
    }
  }

  class SnowArena {
    constructor() {
      this.leftBase = new SnowBaseGrid(LEFT_BASE_CENTER_X, 0x38bdf8);
      this.rightBase = new SnowBaseGrid(RIGHT_BASE_CENTER_X, 0xfb7185);
      this.snowballs = [];
      this.particles = [];

      // Cute voxel pine/conifer trees (針葉樹) surrounding the winter snowfield
      this.trees = [
        [-17, -9, 1.15], [-19, -2, 0.95], [-18, 6, 1.2], [-15, 11, 0.9],
        [-10, -11, 1.1], [-4, -12, 1.3], [4, -12, 1.2], [10, -11, 1.05],
        [17, -9, 1.2], [19, -1, 1.0], [18, 7, 1.15], [15, 11, 0.95],
        [-12, 12, 1.0], [12, 12, 1.05], [-7, -16, 1.4], [8, -16, 1.3], [0, -18, 1.45],
      ];

      // Ambient falling snowflakes
      this.flakes = [];
      for (let i = 0; i < 140; i++) {
        this.flakes.push({
          x: (Math.random() - 0.5) * 46,
          y: Math.random() * 20 + 0.5,
          z: (Math.random() - 0.5) * 34,
          r: 0.09 + Math.random() * 0.08,
          spd: 1.2 + Math.random() * 1.1,
        });
      }
    }

    spawnSnowball(start, target, targetSide, blockSize = 1, onImpact = null) {
      const radiusMap = { 1: 0.28, 2: 0.52, 4: 0.88, 10: 1.6 };
      const flightTime = blockSize >= 10 ? 1.15 : blockSize >= 4 ? 0.88 : 0.72;
      const arcHeight = blockSize >= 10 ? 6.8 : blockSize >= 4 ? 4.6 : 3.2;

      this.snowballs.push({
        start: { x: start.x, y: start.y, z: start.z },
        target: { x: target.x, y: target.y, z: target.z },
        pos: { x: start.x, y: start.y, z: start.z },
        targetSide,
        blockSize,
        radius: radiusMap[blockSize] || 0.3,
        t: 0,
        flightTime,
        arcHeight,
        onImpact,
      });
    }

    spawnSnowBurst(pos, count = 14, colorHex = 0xffffff, speed = 5.5) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = (0.35 + Math.random() * 0.85) * speed;
        this.particles.push({
          x: pos.x,
          y: pos.y,
          z: pos.z,
          vx: Math.cos(angle) * spd,
          vy: (0.45 + Math.random() * 0.9) * speed,
          vz: Math.sin(angle) * spd,
          life: 0.6 + Math.random() * 0.45,
          maxLife: 1.05,
          gravity: 11,
          size: 0.26,
          colorHex,
        });
      }
    }

    spawnDragonBreathJet(origin, colorHex = 0x38bdf8, count = 8) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: origin.x,
          y: origin.y,
          z: origin.z,
          vx: (Math.random() - 0.5) * 2.8,
          vy: 8.5 + Math.random() * 6.5,
          vz: (Math.random() - 0.5) * 2.8,
          life: 0.75 + Math.random() * 0.45,
          maxLife: 1.2,
          gravity: 1.4,
          size: 0.34,
          colorHex,
        });
      }
    }

    clearProjectiles() {
      this.snowballs.length = 0;
    }

    resetSnow() {
      this.leftBase.reset();
      this.rightBase.reset();
      this.clearProjectiles();
      this.particles.length = 0;
    }

    update(dt, time) {
      for (let i = 0; i < this.flakes.length; i++) {
        const f = this.flakes[i];
        f.y -= dt * f.spd;
        f.x += Math.sin(time * 0.9 + i) * dt * 0.35;
        if (f.y < 0.2) f.y = 20;
      }

      for (let i = this.snowballs.length - 1; i >= 0; i--) {
        const s = this.snowballs[i];
        s.t += dt / s.flightTime;
        if (s.t >= 1) {
          if (s.targetSide) {
            const base = s.targetSide === 'left' ? this.leftBase : this.rightBase;
            const snowAddMap = { 1: 0.16, 2: 0.85, 4: 1.95, 10: 5.2 };
            const radMap = { 1: 1.2, 2: 2.0, 4: 3.0, 10: 5.2 };
            base.addSnowAtWorld(
              s.target.x,
              s.target.z,
              snowAddMap[s.blockSize] || 0.2,
              radMap[s.blockSize] || 1.4
            );
          }
          this.spawnSnowBurst(
            s.target,
            s.blockSize >= 10 ? 28 : s.blockSize >= 4 ? 16 : 8,
            s.blockSize >= 10 ? 0x38bdf8 : 0xffffff,
            s.blockSize >= 10 ? 8.2 : 4.8
          );
          if (s.onImpact) s.onImpact(s);
          this.snowballs.splice(i, 1);
        } else {
          const lerped = v3Lerp(s.start, s.target, s.t);
          s.pos.x = lerped.x;
          s.pos.y = lerped.y + Math.sin(s.t * Math.PI) * s.arcHeight;
          s.pos.z = lerped.z;
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        } else {
          p.vy -= p.gravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
        }
      }
    }

    // The original 3D trajectory, with a colored rim and a short fading wake.
    drawSnowballFlights(renderer) {
      const ctx = renderer.ctx;
      ctx.save();
      for (const s of this.snowballs) {
        const head = renderer.project(s.pos.x, s.pos.y, s.pos.z);
        if (!head) continue;
        const r = Math.max(Math.min(renderer.width, renderer.height) >= 560 ? 8.5 : 5, s.radius * head.scale);
        const cold = s.targetSide ? s.targetSide === 'right' : s.start.x < s.target.x;
        const stroke = cold ? '#075985' : '#9f1239';
        for (let i = 4; i >= 1; i--) {
          const t = s.t - i * .035;
          if (t < 0) continue;
          const q = v3Lerp(s.start, s.target, t);
          const p = renderer.project(q.x, q.y + Math.sin(Math.PI * t) * s.arcHeight, q.z);
          if (!p) continue;
          ctx.globalAlpha = (5 - i) * .11;
          ctx.fillStyle = stroke;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, Math.max(2, r * (.57 - i * .08)), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = stroke;
        ctx.lineWidth = Math.max(2, Math.min(5, r * .23));
        ctx.beginPath();
        ctx.arc(head.sx, head.sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = cold ? '#bae6fd' : '#fecdd3';
        ctx.beginPath();
        ctx.arc(head.sx + r * .13, head.sy + r * .16, r * .40, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    draw(renderer, showFlightOverlay = false) {
      // Subdivided snowy ground tiles so close-up shots never clip the ground plane!
      const gxCols = 6;
      const gzRows = 4;
      const gx0 = -36, gx1 = 36, gz0 = -26, gz1 = 24;
      const dx = (gx1 - gx0) / gxCols;
      const dz = (gz1 - gz0) / gzRows;
      for (let ix = 0; ix < gxCols; ix++) {
        for (let iz = 0; iz < gzRows; iz++) {
          const xA = gx0 + ix * dx;
          const xB = xA + dx;
          const zA = gz0 + iz * dz;
          const zB = zA + dz;
          renderer.addQuad(
            [v3(xA, -0.06, zA), v3(xB, -0.06, zA), v3(xB, -0.06, zB), v3(xA, -0.06, zB)],
            (ix + iz) % 2 === 0 ? '#f1f5f9' : '#f8fafc',
            null,
            8.0
          );
        }
      }

      // Center icy creek divider
      renderer.addQuad(
        [v3(-0.75, -0.01, -6.2), v3(0.75, -0.01, -6.2), v3(0.75, -0.01, 6.2), v3(-0.75, -0.01, 6.2)],
        '#7dd3fc',
        '#38bdf8',
        2.0
      );

      // Festive winter flags at divider ends
      for (const fz of [-6.0, 6.0]) {
        renderer.addBox(0, 1.15, fz, 0.16, 2.3, 0.16, 0xfef08a, 0, 0, 0.12);
        renderer.addBox(0, 2.0, fz + (fz < 0 ? -0.45 : 0.45), 0.12, 0.65, 0.9, fz < 0 ? 0x38bdf8 : 0xf472b6, 0, 0, 0.12);
      }

      // Left & Right 10×10×50 snow bases
      this.leftBase.draw(renderer);
      this.rightBase.draw(renderer);

      // Cute layered voxel pine trees (針葉樹) with snow caps
      for (let i = 0; i < this.trees.length; i++) {
        const [tx, tz, sc] = this.trees[i];
        renderer.addBox(tx, 0.55 * sc, tz, 0.58 * sc, 1.1 * sc, 0.58 * sc, 0x78350f, 0, 0, 0.12);
        renderer.addBox(tx, 1.45 * sc, tz, 2.2 * sc, 0.95 * sc, 2.2 * sc, 0x15803d, 0, 0, 0.08);
        renderer.addBox(tx, 1.98 * sc, tz, 2.05 * sc, 0.2 * sc, 2.05 * sc, 0xf0f9ff, 0, 0, 0.05);
        renderer.addBox(tx, 2.45 * sc, tz, 1.6 * sc, 0.85 * sc, 1.6 * sc, 0x166534, 0, 0, 0.08);
        renderer.addBox(tx, 2.94 * sc, tz, 1.48 * sc, 0.2 * sc, 1.48 * sc, 0xf8fafc, 0, 0, 0.05);
        renderer.addBox(tx, 3.35 * sc, tz, 0.95 * sc, 0.72 * sc, 0.95 * sc, 0x15803d, 0, 0, 0.08);
        renderer.addBox(tx, 3.82 * sc, tz, 0.52 * sc, 0.3 * sc, 0.52 * sc, 0xffffff, 0, 0, 0.05);
      }

      // Flying snowballs
      for (let i = 0; !showFlightOverlay && i < this.snowballs.length; i++) {
        const s = this.snowballs[i];
        const fill =
          s.blockSize >= 10 ? '#e0f2fe' : s.blockSize >= 4 ? '#fff1f2' : '#ffffff';
        const rim =
          s.blockSize >= 10 ? '#38bdf8' : s.blockSize >= 4 ? '#fb7185' : '#bae6fd';
        renderer.addSphere(s.pos.x, s.pos.y, s.pos.z, s.radius, fill, '#ffffff', rim);
      }

      // Voxel burst & dragon breath particles
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const sz = Math.max(0.08, p.size * (p.life / p.maxLife));
        renderer.addBox(p.x, p.y, p.z, sz, sz, sz, p.colorHex, 0, 0, 0);
      }

      // Ambient snowflakes
      for (let i = 0; i < this.flakes.length; i++) {
        const f = this.flakes[i];
        renderer.addSphere(f.x, f.y, f.z, f.r, 'rgba(255,255,255,0.88)', null, null);
      }
    }
  }

  SG.BASE_SIZE = BASE_SIZE;
  SG.BASE_MAX_HEIGHT = BASE_MAX_HEIGHT;
  SG.SnowArena = SnowArena;
})(window);
