/**
 * Pure Vanilla JS 3D Voxel Monster Characters (ZERO Three.js!)
 *   - Blue Slime (藍色史萊姆)
 *   - Red Slime (紅色史萊姆)
 *   - Dragon (龍系 — Left: Frost Azure Dragon, Right: Coral Flame Dragon)
 *
 * Co-crafted by 貓老師 × 筱嵐 (v1.0)
 */

(function (global) {
  const SG = (global.SnowballGame = global.SnowballGame || {});
  const { v3 } = SG;

  function localToWorld(origin, yaw, pitch, lx, ly, lz) {
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    let ny = ly * cosP - lz * sinP;
    let nz = ly * sinP + lz * cosP;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    return {
      x: origin.x + lx * cosY + nz * sinY,
      y: origin.y + ny,
      z: origin.z - lx * sinY + nz * cosY,
    };
  }

  class MonsterCharacter {
    constructor(type, side, homePos) {
      this.type = type;
      this.side = side;
      this.homePos = { x: homePos.x, y: homePos.y, z: homePos.z };
      this.pos = { x: homePos.x, y: homePos.y, z: homePos.z };

      // Face opponent (+X for left team, -X for right team)
      this.baseYaw = side === 'left' ? Math.PI / 2 : -Math.PI / 2;

      if (type === 'blueSlime') {
        this.height = 1.7;
        this.slowSnowHeight = 1.65;
        this.burySnowHeight = 3.2;
        this.palette = {
          main: 0x38bdf8,
          dark: 0x0284c7,
          light: 0xbae6fd,
          cheek: 0xf9a8d4,
          crest: 0xe0f2fe,
        };
      } else if (type === 'redSlime') {
        this.height = 1.85;
        this.slowSnowHeight = 1.8;
        this.burySnowHeight = 3.5;
        this.palette = {
          main: 0xfb7185,
          dark: 0xe11d48,
          light: 0xfecdd3,
          cheek: 0xfde047,
          crest: 0xfef08a,
        };
      } else {
        this.height = 3.5;
        this.slowSnowHeight = 3.4;
        this.burySnowHeight = 5.4;
        this.palette =
          side === 'left'
            ? {
                main: 0x3b82f6,
                dark: 0x1d4ed8,
                light: 0x93c5fd,
                belly: 0xe0f2fe,
                spine: 0xfde047,
                horn: 0x7dd3fc,
                hornTip: 0xffffff,
                wing: 0x60a5fa,
                aura: '#38bdf8',
              }
            : {
                main: 0xf97316,
                dark: 0xc2410c,
                light: 0xfdba74,
                belly: 0xffedd5,
                spine: 0xfef08a,
                horn: 0xfde047,
                hornTip: 0xffffff,
                wing: 0xfb7185,
                aura: '#facc15',
              };
      }

      this.phase = Math.random() * Math.PI * 2;
      this.slowed = false;
      this.buried = false;
      this.awakened = false;
      this.awakenTimer = 0;
      this.throwAnim = 0;
      this.saluteAmount = 0;
      this.roarAmount = 0;
      this.currentSnowHeight = 0;
      this.hopOffsetZ = 0;
      this.hopOffsetX = 0;
      this.stretch = 1.0;
      this.wingFlap = 0;
    }

    getMouthWorldPosition() {
      const ly = this.type === 'dragon' ? 3.1 : 1.15;
      const lz = this.type === 'dragon' ? 1.55 : 0.85;
      return localToWorld(this.pos, this.baseYaw, 0, 0, ly, lz);
    }

    triggerThrow() {
      this.throwAnim = 1.0;
    }

    triggerAwaken(duration = 9.0) {
      this.awakened = true;
      this.awakenTimer = duration;
      this.buried = false;
      this.slowed = false;
      this.roarAmount = 1.0;
    }

    updateSnowState(localSnowHeight) {
      this.currentSnowHeight = localSnowHeight;
      if (this.awakened && this.type === 'dragon') {
        this.buried = false;
        this.slowed = false;
        return;
      }
      this.buried = localSnowHeight >= this.burySnowHeight;
      this.slowed = !this.buried && localSnowHeight >= this.slowSnowHeight;
    }

    getSpeedFactor() {
      if (this.buried) return 0;
      if (this.awakened) return 1.35;
      if (this.slowed) return 0.4;
      return 1.0;
    }

    update(dt, time, allowBattleHop = false) {
      if (this.awakenTimer > 0) {
        this.awakenTimer -= dt;
        if (this.awakenTimer <= 0) this.awakened = false;
      }

      const speed = this.getSpeedFactor();
      this.throwAnim = Math.max(0, this.throwAnim - dt * 3.4);
      this.roarAmount = Math.max(0, this.roarAmount - dt * 0.7);

      const sinkY = this.buried
        ? -this.height * 0.55
        : this.slowed
        ? -Math.min(0.65, (this.currentSnowHeight - this.slowSnowHeight) * 0.35)
        : 0;

      if (allowBattleHop && !this.buried) {
        const hopRate = (this.type === 'dragon' ? 1.45 : 2.35) * speed;
        this.hopOffsetZ = Math.sin(time * hopRate + this.phase) * (this.type === 'dragon' ? 0.9 : 1.35);
        const forwardDir = this.side === 'left' ? 1 : -1;
        const lunge = Math.sin(this.throwAnim * Math.PI) * 1.15;
        this.hopOffsetX = forwardDir * (Math.abs(Math.sin(time * hopRate * 0.7 + this.phase)) * 0.55 + lunge);
      } else {
        this.hopOffsetZ *= 0.88;
        this.hopOffsetX *= 0.88;
      }

      const bounceY = this.buried
        ? 0
        : Math.abs(Math.sin(time * (this.type === 'dragon' ? 2.4 : 4.2) * Math.max(0.35, speed) + this.phase)) *
          (this.type === 'dragon' ? 0.18 : 0.38) *
          speed;

      this.pos.x = this.homePos.x + this.hopOffsetX;
      this.pos.y = this.homePos.y + Math.max(0, this.currentSnowHeight * 0.18) + sinkY + bounceY;
      this.pos.z = this.homePos.z + this.hopOffsetZ;

      this.stretch = this.buried ? 0.85 : 1 + Math.sin(time * 4.2 * Math.max(0.35, speed) + this.phase) * 0.08;
      const flapSpeed = this.awakened ? 9.5 : 4.5 * Math.max(0.3, speed);
      this.wingFlap = this.buried ? 0.1 : Math.sin(time * flapSpeed + this.phase) * (this.awakened ? 0.55 : 0.25);
    }

    draw(renderer, time) {
      const yaw = this.baseYaw;
      const bowPitch = this.saluteAmount * 0.5 + Math.sin(this.throwAnim * Math.PI) * 0.24;
      const p = this.palette;

      const part = (lx, ly, lz, sx, sy, sz, col, extraPitch = 0) => {
        const wp = localToWorld(this.pos, yaw, bowPitch, lx, ly, lz);
        renderer.addBox(wp.x, wp.y, wp.z, sx, sy, sz, col, yaw, bowPitch + extraPitch, 0.1);
      };

      if (this.type === 'blueSlime' || this.type === 'redSlime') {
        const sy = this.stretch;
        const sxz = 1 / Math.sqrt(sy);

        // Chubby layered voxel slime body
        part(0, 0.42 * sy, 0, 1.55 * sxz, 0.72 * sy, 1.5 * sxz, p.dark);
        part(0, 0.92 * sy, 0, 1.48 * sxz, 0.78 * sy, 1.42 * sxz, p.main);
        part(0, 1.38 * sy, 0, 1.12 * sxz, 0.34 * sy, 1.08 * sxz, p.light);
        // Cute top tuft droplet
        part(0, 1.62 * sy, 0, 0.36 * sxz, 0.26 * sy, 0.36 * sxz, p.crest);
        // Cute stubby side arms
        part(-0.88 * sxz, 0.72 * sy, 0.12, 0.26, 0.32, 0.32, p.main);
        part(0.88 * sxz, 0.72 * sy, 0.12, 0.26, 0.32, 0.32, p.main);

        // Big glossy eyes + sparkle + rosy cheeks + tiny smile on +Z front face
        const fz = 0.76 * sxz;
        part(-0.34, 0.96 * sy, fz, 0.26, 0.34, 0.1, 0x111827);
        part(0.34, 0.96 * sy, fz, 0.26, 0.34, 0.1, 0x111827);
        part(-0.4, 1.06 * sy, fz + 0.04, 0.1, 0.1, 0.08, 0xffffff);
        part(0.28, 1.06 * sy, fz + 0.04, 0.1, 0.1, 0.08, 0xffffff);
        part(-0.56, 0.72 * sy, fz, 0.2, 0.14, 0.08, p.cheek);
        part(0.56, 0.72 * sy, fz, 0.2, 0.14, 0.08, p.cheek);
        part(0, 0.66 * sy, fz, 0.24, 0.1, 0.08, 0x1f2937);
      } else {
        // --- Cute Articulated Voxel Dragon ---
        if (this.awakened) {
          const r = 1.9 + Math.sin(time * 6) * 0.22;
          renderer.addGroundRing(this.pos.x, this.pos.y + 0.15, this.pos.z, r, p.aura, 4);
        }

        // 4 sturdy legs + claws
        for (const lx of [-0.62, 0.62]) {
          for (const lz of [-0.52, 0.48]) {
            part(lx, 0.42, lz, 0.44, 0.84, 0.44, p.dark);
            part(lx, 0.12, lz + 0.2, 0.42, 0.24, 0.3, 0xf8fafc);
          }
        }
        // Chubby dragon torso + cute belly + dorsal spines
        part(0, 1.25, 0, 1.55, 1.35, 1.85, p.main);
        part(0, 1.12, 0.68, 1.05, 1.05, 0.65, p.belly);
        part(0, 2.02, -0.15, 0.34, 0.32, 1.2, p.spine);

        // Curved voxel tail extending to -Z
        part(0, 0.95, -1.25, 0.72, 0.68, 0.85, p.main);
        part(0, 1.15, -1.95, 0.48, 0.48, 0.75, p.dark);
        part(0, 1.38, -2.5, 0.32, 0.32, 0.55, p.spine);

        // Flapping wings
        const wy = 1.75 + this.wingFlap * 0.75;
        part(-1.32, wy, -0.15, 1.25, 0.26, 0.95, p.wing);
        part(1.32, wy, -0.15, 1.25, 0.26, 0.95, p.wing);
        part(-1.85, wy + this.wingFlap * 0.35, -0.25, 0.65, 0.2, 0.72, p.light);
        part(1.85, wy + this.wingFlap * 0.35, -0.25, 0.65, 0.2, 0.72, p.light);

        // Articulated Neck + Head (tilts UP when roaring / dragon breath!)
        const roarPitch = -this.roarAmount * 0.68;
        const neckOrigin = localToWorld(this.pos, yaw, bowPitch, 0, 1.85, 0.75);
        const headPart = (hx, hy, hz, sx, sy, sz, col) => {
          const wp = localToWorld(neckOrigin, yaw, bowPitch + roarPitch, hx, hy, hz);
          renderer.addBox(wp.x, wp.y, wp.z, sx, sy, sz, col, yaw, bowPitch + roarPitch, 0.1);
        };
        headPart(0, 0.35, 0, 0.75, 0.8, 0.72, p.main);
        headPart(0, 1.05, 0.15, 1.28, 1.02, 1.12, p.main);
        headPart(0, 1.56, 0.1, 0.9, 0.2, 0.85, p.light);
        // Cute snout
        headPart(0, 0.85, 0.95, 0.94, 0.64, 0.8, p.main);
        headPart(-0.24, 1.06, 1.34, 0.16, 0.14, 0.12, p.dark);
        headPart(0.24, 1.06, 1.34, 0.16, 0.14, 0.12, p.dark);
        // Expressive eyes
        headPart(-0.62, 1.16, 0.45, 0.14, 0.34, 0.34, 0x0f172a);
        headPart(0.62, 1.16, 0.45, 0.14, 0.34, 0.34, 0x0f172a);
        headPart(-0.66, 1.24, 0.56, 0.1, 0.12, 0.12, 0xffffff);
        headPart(0.66, 1.24, 0.56, 0.1, 0.12, 0.12, 0xffffff);
        // Swept horns + golden crown crest
        headPart(-0.46, 1.78, -0.25, 0.24, 0.62, 0.24, p.horn);
        headPart(0.46, 1.78, -0.25, 0.24, 0.62, 0.24, p.horn);
        headPart(-0.56, 2.15, -0.45, 0.18, 0.34, 0.18, p.hornTip);
        headPart(0.56, 2.15, -0.45, 0.18, 0.34, 0.18, p.hornTip);
        headPart(0, 1.72, 0.1, 0.32, 0.32, 0.32, p.spine);
      }

      // Cute snow burial mound when completely buried!
      if (this.buried) {
        const mr = this.type === 'dragon' ? 1.7 : 1.1;
        renderer.addSphere(
          this.pos.x,
          this.homePos.y + mr * 0.65,
          this.pos.z,
          mr,
          'rgba(240, 249, 255, 0.94)',
          '#ffffff',
          '#bae6fd'
        );
      }
    }
  }

  SG.MonsterCharacter = MonsterCharacter;
})(window);
