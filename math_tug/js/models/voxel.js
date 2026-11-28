/* 由 flydragon_src/flydragon/core/voxel.js 剝掉 ES module 後改成經典腳本。 */
(function (MT) {
  'use strict';
  var THREE = window.THREE;

/**
 * Micro-block / Voxel Mesh Builder (MagicaVoxel-grade)
 * - 6-neighbor hidden-face culling
 * - Per-vertex Voxel Ambient Occlusion (AO) with quad diagonal flip
 * - Procedural ABS micro-bevel seam texture with automatic block-size UV tiling
 */

// 6 faces of a unit cube [-0.5, +0.5]^3 with outward normals, CCW quad vertices, UVs, and tangent axes for AO
const FACES = [
  {
    dir: [1, 0, 0], norm: [1, 0, 0],
    uAxis: [0, 0, -1], vAxis: [0, 1, 0],
    verts: [[0.5, -0.5, 0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5]],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    aoSign: [[-1, -1], [1, -1], [1, 1], [-1, 1]],
    shade: 0.98,
  },
  {
    dir: [-1, 0, 0], norm: [-1, 0, 0],
    uAxis: [0, 0, 1], vAxis: [0, 1, 0],
    verts: [[-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, 0.5, -0.5]],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    aoSign: [[-1, -1], [1, -1], [1, 1], [-1, 1]],
    shade: 0.96,
  },
  {
    dir: [0, 1, 0], norm: [0, 1, 0],
    uAxis: [1, 0, 0], vAxis: [0, 0, -1],
    verts: [[-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5]],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    aoSign: [[-1, -1], [1, -1], [1, 1], [-1, 1]],
    shade: 1.03,
  },
  {
    dir: [0, -1, 0], norm: [0, -1, 0],
    uAxis: [1, 0, 0], vAxis: [0, 0, 1],
    verts: [[-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, -0.5, 0.5], [-0.5, -0.5, 0.5]],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    aoSign: [[-1, -1], [1, -1], [1, 1], [-1, 1]],
    shade: 0.88,
  },
  {
    dir: [0, 0, 1], norm: [0, 0, 1],
    uAxis: [1, 0, 0], vAxis: [0, 1, 0],
    verts: [[-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    aoSign: [[-1, -1], [1, -1], [1, 1], [-1, 1]],
    shade: 1.01,
  },
  {
    dir: [0, 0, -1], norm: [0, 0, -1],
    uAxis: [-1, 0, 0], vAxis: [0, 1, 0],
    verts: [[0.5, -0.5, -0.5], [-0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [0.5, 0.5, -0.5]],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    aoSign: [[-1, -1], [1, -1], [1, 1], [-1, 1]],
    shade: 0.94,
  },
];

// Artistic MagicaVoxel-style vertex AO curve (0..3 occluding neighbors)
const AO_CURVE = [1.0, 0.86, 0.72, 0.58];

const _color = new THREE.Color();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _nMat = new THREE.Matrix3();

/**
 * Generates a crisp 64x64 procedural ABS micro-bevel seam tile texture
 * so every voxel face has subtle tactile nano-block edges like a MagicaVoxel render.
 */
let _cachedBevelTex = null;
function getVoxelBevelTexture() {
  if (_cachedBevelTex) return _cachedBevelTex;
  if (typeof document === 'undefined') return null;

  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Clean bright matte tile center
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  // Subtle top-left micro-bevel highlight & bottom-right micro-bevel shade
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2.5, 2.5, size - 5, size - 5);

  // Crisp subtle outer seam groove between adjacent micro-cubes
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.13)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1, 1, size - 2, size - 2);

  // Inner soft bevel transition
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.045)';
  ctx.lineWidth = 2;
  ctx.strokeRect(3.5, 3.5, size - 7, size - 7);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  _cachedBevelTex = tex;
  return tex;
}

function createVoxelMaterials() {
  const bevelMap = getVoxelBevelTexture();
  return {
    matte: new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: bevelMap,
      roughness: 0.72,
      metalness: 0.04,
    }),
    hair: new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: bevelMap,
      color: new THREE.Color(0x4ba387), // Rich teal-mint live tintable hair color!
      roughness: 0.64,
      metalness: 0.06,
    }),
    armor: new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: bevelMap,
      roughness: 0.30,
      metalness: 0.22,
    }),
    dark: new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: bevelMap,
      roughness: 0.42,
      metalness: 0.34,
    }),
    glow: new THREE.MeshBasicMaterial({
      vertexColors: true,
    }),
    tulle: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.45,
      metalness: 0.04,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  };
}

class VoxelBuilder {
  constructor(voxelSize = 0.05) {
    this.v = voxelSize;
    this.buckets = {
      matte: [],
      hair: [],
      armor: [],
      dark: [],
      glow: [],
      tulle: [],
    };
    this.occupied = new Map();
  }

  /**
   * Place a single micro-cube at integer grid coordinates (gx, gy, gz).
   * Participates in 6-neighbor hidden-face culling and per-vertex Voxel AO when scale === 1.0.
   */
  set(gx, gy, gz, color, mat = 'matte', { scale = 1.0, replace = true, jitter = 0 } = {}) {
    const key = `${gx},${gy},${gz}`;
    const entry = {
      gx,
      gy,
      gz,
      isGrid: scale === 1.0,
      x: gx * this.v,
      y: gy * this.v,
      z: gz * this.v,
      sx: this.v * scale,
      sy: this.v * scale,
      sz: this.v * scale,
      rx: 0,
      ry: 0,
      rz: 0,
      color,
      mat,
      jitter,
      key,
    };
    if (replace && this.occupied.has(key)) {
      const prev = this.occupied.get(key);
      prev.dead = true;
    }
    this.occupied.set(key, entry);
    if (!this.buckets[mat]) this.buckets[mat] = [];
    this.buckets[mat].push(entry);
    return this;
  }

  /**
   * Mirror a grid voxel across X (places both +gx and -gx).
   */
  setSym(gx, gy, gz, color, mat = 'matte', opts = {}) {
    this.set(gx, gy, gz, color, mat, opts);
    if (gx !== 0) this.set(-gx, gy, gz, color, mat, opts);
    return this;
  }

  /**
   * Fill an axis-aligned grid box from [x0..x1], [y0..y1], [z0..z1] inclusive.
   */
  fill(x0, y0, z0, x1, y1, z1, color, mat = 'matte', opts = {}) {
    const xa = Math.min(x0, x1), xb = Math.max(x0, x1);
    const ya = Math.min(y0, y1), yb = Math.max(y0, y1);
    const za = Math.min(z0, z1), zb = Math.max(z0, z1);
    for (let x = xa; x <= xb; x++) {
      for (let y = ya; y <= yb; y++) {
        for (let z = za; z <= zb; z++) {
          this.set(x, y, z, color, mat, opts);
        }
      }
    }
    return this;
  }

  /**
   * Place a custom-sized / rotated micro-block in grid units (or world-local units if gridUnits=false).
   */
  block(pos, size, color, mat = 'armor', rot = [0, 0, 0], { gridUnits = true, jitter = 0, uvScale = 1 } = {}) {
    const m = gridUnits ? this.v : 1;
    if (!this.buckets[mat]) this.buckets[mat] = [];
    this.buckets[mat].push({
      isGrid: false,
      x: pos[0] * m,
      y: pos[1] * m,
      z: pos[2] * m,
      sx: size[0] * m,
      sy: size[1] * m,
      sz: size[2] * m,
      rx: rot[0],
      ry: rot[1],
      rz: rot[2],
      color,
      mat,
      jitter,
      uvScale,
    });
    return this;
  }

  /**
   * Build a decorative tilted pink micro-voxel hair cube with a warm luminous square center tile
   * (matching the glossy MagicaVoxel reference aesthetic!).
   */
  addEmblemCube(center, sizeGrid, coreColor, tileColor, rot = [0, 0, 0]) {
    const group = new THREE.Group();
    const s = sizeGrid * this.v;
    group.position.set(center[0] * this.v, center[1] * this.v, center[2] * this.v);
    group.rotation.set(rot[0], rot[1], rot[2]);

    const sub = new VoxelBuilder(this.v);
    // Main glossy faceted pink cube (auto-tiled with micro-block seams!)
    sub.block([0, 0, 0], [sizeGrid, sizeGrid, sizeGrid], coreColor, 'armor', [0, 0, 0], { uvScale: 0.45 });
    // Warm cream-white luminous square center tile embedded on front & back faces
    const tileS = sizeGrid * 0.56;
    const faceZ = sizeGrid * 0.5 + 0.08;
    sub.block([0, 0, faceZ], [tileS, tileS, 0.35], tileColor, 'glow', [0, 0, 0]);
    sub.block([0, 0, -faceZ], [tileS, tileS, 0.35], tileColor, 'glow', [0, 0, 0]);
    return { group, sub, s };
  }

  /**
   * Compile all collected blocks into a THREE.Group of merged BufferGeometry meshes,
   * culling hidden interior faces, baking per-vertex Voxel AO, and emitting micro-bevel UVs.
   */
  build(materials, name = 'voxelGroup') {
    const group = new THREE.Group();
    group.name = name;

    const hasSolidNeighbor = (gx, gy, gz) => {
      const n = this.occupied.get(`${gx},${gy},${gz}`);
      return Boolean(n && !n.dead && n.isGrid);
    };

    const invV = 1 / Math.max(1e-5, this.v);

    for (const [matKey, list] of Object.entries(this.buckets)) {
      const alive = list.filter(b => !b.dead);
      if (alive.length === 0) continue;

      const isGlow = matKey === 'glow' || matKey === 'neon' || matKey === 'neonCore';
      const posArr = [];
      const normArr = [];
      const uvArr = [];
      const colArr = [];
      const idxArr = [];
      let vertCount = 0;

      for (let bIdx = 0; bIdx < alive.length; bIdx++) {
        const b = alive[bIdx];
        _color.set(b.color);
        if (b.jitter > 0) {
          const hash = Math.sin(b.x * 127.1 + b.y * 311.7 + b.z * 74.7) * 43758.5453;
          const frac = (hash - Math.floor(hash)) * 2 - 1;
          _color.offsetHSL(0, 0, frac * b.jitter);
        }

        const rotated = b.rx !== 0 || b.ry !== 0 || b.rz !== 0;
        if (rotated) {
          _euler.set(b.rx, b.ry, b.rz);
          _quat.setFromEuler(_euler);
          _pos.set(b.x, b.y, b.z);
          _scale.set(b.sx, b.sy, b.sz);
          _mat4.compose(_pos, _quat, _scale);
          _nMat.getNormalMatrix(_mat4);
        }

        const uvMul = b.uvScale ?? 1;

        for (let f = 0; f < 6; f++) {
          const face = FACES[f];
          const [dx, dy, dz] = face.dir;

          // Cull interior faces shared with an adjacent flush grid voxel
          if (b.isGrid && hasSolidNeighbor(b.gx + dx, b.gy + dy, b.gz + dz)) {
            continue;
          }

          let nx = face.norm[0], ny = face.norm[1], nz = face.norm[2];
          if (rotated) {
            _n.set(nx, ny, nz).applyMatrix3(_nMat).normalize();
            nx = _n.x; ny = _n.y; nz = _n.z;
          }

          // Compute UV repeat count along face U and V axes so multi-unit blocks show crisp micro-block seams
          const [ux, uy, uz] = face.uAxis;
          const [vx, vy, vz] = face.vAxis;
          let uTile = 1;
          let vTile = 1;
          if (!b.isGrid) {
            const uLen = Math.abs(ux) * b.sx + Math.abs(uy) * b.sy + Math.abs(uz) * b.sz;
            const vLen = Math.abs(vx) * b.sx + Math.abs(vy) * b.sy + Math.abs(vz) * b.sz;
            uTile = Math.max(1, Math.round(uLen * invV * uvMul));
            vTile = Math.max(1, Math.round(vLen * invV * uvMul));
          }

          const base = vertCount;
          const faceShade = isGlow ? 1.0 : face.shade;
          const aoVals = [1, 1, 1, 1];

          for (let k = 0; k < 4; k++) {
            const fv = face.verts[k];
            if (rotated) {
              _v.set(fv[0], fv[1], fv[2]).applyMatrix4(_mat4);
              posArr.push(_v.x, _v.y, _v.z);
            } else {
              posArr.push(fv[0] * b.sx + b.x, fv[1] * b.sy + b.y, fv[2] * b.sz + b.z);
            }
            normArr.push(nx, ny, nz);
            uvArr.push(face.uvs[k][0] * uTile, face.uvs[k][1] * vTile);

            // Per-vertex Voxel Ambient Occlusion for integer-grid voxels
            let ao = 1.0;
            if (b.isGrid && !isGlow) {
              const [su, sv] = face.aoSign[k];
              const ox = b.gx + dx;
              const oy = b.gy + dy;
              const oz = b.gz + dz;
              const s1 = hasSolidNeighbor(ox + ux * su, oy + uy * su, oz + uz * su) ? 1 : 0;
              const s2 = hasSolidNeighbor(ox + vx * sv, oy + vy * sv, oz + vz * sv) ? 1 : 0;
              const cn = (s1 && s2)
                ? 1
                : (hasSolidNeighbor(ox + ux * su + vx * sv, oy + uy * su + vy * sv, oz + uz * su + vz * sv) ? 1 : 0);
              const occ = (s1 && s2) ? 3 : (s1 + s2 + cn);
              ao = AO_CURVE[occ];
            }
            aoVals[k] = ao;

            const shade = ao * faceShade;
            colArr.push(
              Math.min(1, _color.r * shade),
              Math.min(1, _color.g * shade),
              Math.min(1, _color.b * shade)
            );
            vertCount++;
          }

          // Flip quad diagonal when needed to avoid AO interpolation banding
          if (aoVals[0] + aoVals[2] < aoVals[1] + aoVals[3]) {
            idxArr.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
          } else {
            idxArr.push(base, base + 1, base + 2, base, base + 2, base + 3);
          }
        }
      }

      if (idxArr.length === 0) continue;

      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
      geom.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
      geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
      geom.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
      geom.setIndex(idxArr);
      geom.computeBoundingSphere();

      const mesh = new THREE.Mesh(geom, materials[matKey]);
      mesh.name = `${name}_${matKey}`;
      group.add(mesh);
    }

    return group;
  }
}

  MT.Models = MT.Models || {};
  MT.Models.VoxelBuilder = VoxelBuilder;
  MT.Models.createVoxelMaterials = createVoxelMaterials;
})(window.MT = window.MT || {});
