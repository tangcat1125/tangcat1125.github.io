// Auto-packed 100% Original High-Detail Micro-Voxel Models from C:\game\flydragon
(function(global){
  const THREE = global.THREE;
  const OM = (global.OriginalModels = {});
  // === core/voxel.js ===
  const CoreVoxel = (function(){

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

    return { createVoxelMaterials, VoxelBuilder };
  })();
  // === allies/xiaomi/character.js ===
  OM.createXiaoMiFine = (function(){
    const { createVoxelMaterials, VoxelBuilder } = CoreVoxel;
/**
 * 小咪精緻版 (XiaoMi Fine Voxel-Fabric Edition) — 100% Pure Micro-Voxel + Soft Draped Fabric Feel
 * 特色：
 * - 回歸純正可愛 MagicaVoxel 微體素顆粒美學（圓潤萌系臉型、立體深邃眼窩與 3D 翹睫毛）
 * - 專屬織紋布料材質（MeshPhysicalMaterial 絨布柔光 sheen ＋ 64×64 細緻斜紋布料貼圖）
 * - 真實布料垂墜皺褶（谷底加深陰影、褶峰柔亮高光）：泡泡袖、荷葉邊領、立體多層波浪百褶裙、蕾絲花邊裙襬、飄逸大蝴蝶結緞帶
 */


const PALETTE = {
  skin: 0xfce1d3,
  skinShadow: 0xefc3b0,
  blush: 0xf9a8ab,
  blushSoft: 0xfccbc4,
  mouth: 0xc97080,
  mouthDark: 0x872945,
  tongue: 0xf47a96,
  lash: 0x2c1626,
  brow: 0x6e6e6e,
  sclera: 0xfffafb,
  scleraShade: 0xede2ec,
  irisDark: 0x5c123c,
  irisMid: 0xe62c80,
  irisBright: 0xff64ae,
  irisLight: 0xffb0d8,
  pupil: 0x350922,
  whitePure: 0xffffff,

  // Neutral luminance hair (tinted live by materials.hair.color!)
  hairMain: 0xd8d8d8,
  hairMid: 0xb6b6b6,
  hairShade: 0x868686,
  hairLight: 0xffffff,

  // Medieval Crimson & Gold Lionheart Knight Plate Palette (鍛銀鋼甲、古金滾邊、皇家緋紅戰袍、深棕皮革、紅寶石)
  clothWhite: 0xdce2ea,     // 鍛銀鋼板甲
  clothFold: 0xb8c2d0,      // 鋼甲陰影面
  clothDeep: 0x8e99aa,      // 鋼甲深折影
  clothPink: 0xd4a438,      // 中古世紀古金鍛邊與徽章
  clothPinkFold: 0x9e7320,  // 古金暗面
  clothPinkLight: 0x8f1d2c, // 皇家緋紅戰袍布料
  clothDark: 0x5c1824,      // 緋紅深呢絨／鎖子甲底層
  clothDarkFold: 0x3b1e16,  // 深棕戰術皮革與暗鎖子甲
  goldTrim: 0xe6b84c,       // 亮古金飾邊
  rubyGem: 0xc81e3a,        // 皇家紅寶石
};

const V = 0.052;
const VH = V * 0.5;   // Crisp micro-voxel head
const VB = V * 0.44;  // Fine fabric-draped body voxels

/**
 * Procedural 64×64 Woven Textile Twill Fabric Texture (gives micro-voxels real cotton/silk cloth grain!)
 */
function createWovenFabricTexture() {
  if (typeof document === 'undefined') return null;
  const s = 64;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f2f2f5';
  ctx.fillRect(0, 0, s, s);

  // Subtle diagonal woven textile threads + soft micro-bevel border
  for (let y = 0; y < s; y += 2) {
    for (let x = 0; x < s; x += 2) {
      const twill = ((x + y) % 8 === 0) ? 14 : (((x - y + 64) % 8 === 0) ? -10 : 0);
      const v = Math.min(255, Math.max(210, 240 + twill));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  ctx.strokeStyle = 'rgba(70, 60, 95, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, s - 2, s - 2);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createFineVoxelFabricMaterials() {
  const mats = createVoxelMaterials();
  const clothMap = createWovenFabricTexture();

  // Authentic Medieval Knight Plate, Chainmail, Brass-Gold Trim & Crimson Wool Tabard Materials (零科幻霓虹!)
  mats.armor = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    map: clothMap,
    roughness: 0.28,
    metalness: 0.72,
    clearcoat: 0.42,
    clearcoatRoughness: 0.25,
  });
  mats.dark = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    map: clothMap,
    roughness: 0.54,
    metalness: 0.36,
    clearcoat: 0.12,
    sheen: 0.40,
    sheenColor: new THREE.Color(0x9f3a4a),
  });
  // Repurposed 'neon' slot -> Burnished Medieval Gold / Brass Trim (metallic gold, NO sci-fi glow!)
  mats.neon = new THREE.MeshStandardMaterial({
    vertexColors: true,
    color: 0xf4cf6b,
    emissive: 0x3a2400,
    emissiveIntensity: 0.12,
    roughness: 0.24,
    metalness: 0.85,
  });
  // Repurposed 'neonCore' slot -> Polished Royal Ruby Gem Inlay
  mats.neonCore = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    color: 0xdc2626,
    emissive: 0x5c0a14,
    emissiveIntensity: 0.28,
    roughness: 0.12,
    metalness: 0.15,
    clearcoat: 0.90,
  });
  // Repurposed 'tulle' slot -> Medieval Crimson Under-Tabard Cloth (matte woven fabric!)
  mats.tulle = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    map: clothMap,
    roughness: 0.78,
    metalness: 0.04,
    sheen: 0.55,
    sheenColor: new THREE.Color(0xc85a6a),
    side: THREE.DoubleSide,
  });
  mats.hair.color.set('#46a892');
  return mats;
}

function addSculptedTube(builder, {
  yStart, yEnd, rxFn, rzFn,
  frontZFn = null, backZFn = null,
  cxFn = () => 0, czFn = () => 0,
  colorFn, matFn = () => 'matte', jitter = 0,
}) {
  const yMin = Math.min(yStart, yEnd);
  const yMax = Math.max(yStart, yEnd);
  let maxR = 0;
  for (let y = yMin; y <= yMax; y++) {
    const rzF = frontZFn ? frontZFn(y) : rzFn(y);
    const rzB = backZFn ? backZFn(y) : rzFn(y);
    maxR = Math.max(maxR, rxFn(y), rzF, rzB);
  }
  const rLim = Math.ceil(maxR) + 2;

  const inside = (x, y, z) => {
    if (y < yMin || y > yMax) return false;
    const rx = rxFn(y);
    const dz = z - czFn(y);
    const rz = dz >= 0 ? (frontZFn ? frontZFn(y) : rzFn(y)) : (backZFn ? backZFn(y) : rzFn(y));
    if (rx <= 0.05 || rz <= 0.05) return false;
    const dx = (x - cxFn(y)) / rx;
    const ndz = dz / rz;
    return dx * dx + ndz * ndz <= 1.0;
  };

  for (let y = yMin; y <= yMax; y++) {
    const cx = Math.round(cxFn(y)), cz = Math.round(czFn(y));
    for (let x = cx - rLim; x <= cx + rLim; x++) {
      for (let z = cz - rLim; z <= cz + rLim; z++) {
        if (!inside(x, y, z)) continue;
        const surf =
          !inside(x + 1, y, z) || !inside(x - 1, y, z) ||
          !inside(x, y + 1, z) || !inside(x, y - 1, z) ||
          !inside(x, y, z + 1) || !inside(x, y, z - 1);
        if (!surf) continue;
        builder.set(x, y, z, colorFn(x, y, z), matFn(x, y, z), { jitter });
      }
    }
  }
}

/**
 * 2x Ultra-Fine Nano-Voxel Anime Head (VF = V * 0.25 -> 74 nano-blocks across the face!)
 * - 4x surface resolution eliminates chunky jawline stair-stepping completely
 * - Smooth full cheek-to-chin arc matching reference white curves + forward anatomical side-profile chin
 * - 24×18 high-definition recessed voxel eyes with 3D eyelashes & smooth curved voxel lips
 */
function buildVoxelHead(materials) {
  const headPivot = new THREE.Group();
  const headCenter = new THREE.Group();
  headCenter.position.set(0, 7.15 * V, -0.55 * V); // Slightly shifted back so the doll head balances squarely over the spine!
  headPivot.add(headCenter);

  const VF = V * 0.25;      // Base fine grid for eyes & mouth
  const SUB = 1.75;         // 1.75x nano-subdivision for face skin (~130 voxels wide -> ultra-smooth front/side cheek transition!)
  const VF_SKIN = VF / SUB;
  const b = new VoxelBuilder(VF_SKIN);

  // === REFINED BLUE-LINE ANIME SKULL & JAWLINE SDF ===
  // 1) Sleek, softly contoured anime front profile (no protruding muzzle, smooth transition from side to front)
  // 2) Graceful upward-sweeping mandible line from tucked chin tip (y=-27.5, z=+24.5) to ear base (y=-18.5, z=0)
  const frontProfileZ = (y) => {
    if (y >= 8) {
      const t = (y - 8) / 33.0;
      return 31.2 * Math.sqrt(Math.max(0, 1 - t * t * 0.88));
    }
    if (y >= -13) {
      const t = (8 - y) / 21.0;
      return 31.2 - Math.sin(t * Math.PI) * 0.7;
    }
    if (y >= -30.2) {
      const t = (-13 - y) / 17.2; // 0 at y=-13 -> 1 at cute chin tip y=-30.2
      const baseFace = 31.0 - t * t * 6.5;
      const upperLip = Math.exp(-Math.pow((y + 19.2) / 1.7, 2)) * 1.05;
      const lowerLip = Math.exp(-Math.pow((y + 22.0) / 1.6, 2)) * 0.78;
      const chinSoft = Math.exp(-Math.pow((y + 27.6) / 2.4, 2)) * 1.35; // Delicate cute anime chin tip
      return baseFace + upperLip + lowerLip + chinSoft;
    }
    return 0;
  };

  // Clean Continuous Sky-Blue Anime Jawline + Sculpted Dark-Blue Underside Plane:
  // One smooth unbroken curve from the chin tip (z=+24.5, y=-29.6) -> mid-jaw -> gonial corner (z=-5, y=-22.6) -> up to ear!
  const jawFloorY = (x, z) => {
    const xNorm = THREE.MathUtils.clamp(Math.abs(x) / 31.0, 0, 1);
    if (z >= -5.0) {
      const zNorm = THREE.MathUtils.clamp((24.5 - z) / 29.5, 0, 1);
      // Smooth continuous sky-blue sweep (no concave notch under chin, fuller rounded cheek-to-jaw transition!)
      return -29.6 + Math.pow(zNorm, 0.92) * 6.8 + Math.pow(xNorm, 2.3) * 3.6;
    }
    const backT = THREE.MathUtils.clamp((-5.0 - z) / 14.0, 0, 1);
    return -22.8 + backT * backT * 10.2 + Math.pow(xNorm, 2.3) * 3.6;
  };

  const headInside = (x, y, z) => {
    if (y < -30.2 || y > 40.0) return false;
    if (y < jawFloorY(x, z)) return false;

    let rx;
    if (y >= -12) {
      const yn = (y - 4.0) / 37.5;
      if (yn * yn >= 1) return false;
      rx = 35.8 * Math.pow(1 - yn * yn, 0.46);
    } else {
      // Plump rounded maiden cheeks from y=-12..-22 (t^2.35 keeps cheeks full!), then curving smoothly to cute little chin!
      const t = (-12 - y) / 18.6;
      if (t >= 1) return false;
      rx = 34.4 * Math.pow(Math.max(0, 1 - Math.pow(t, 2.35) * 0.94), 0.56);
    }
    if (rx < 2.6) return false;

    let rz;
    if (z >= 0) {
      rz = frontProfileZ(y);
      if (y >= -16 && y <= -7) {
        rz += Math.exp(-Math.pow(x / 2.8, 2)) * Math.exp(-Math.pow((y + 12.6) / 2.4, 2)) * 3.1;
      }
      // Extra soft maiden apple-cheek fullness so cheeks stay round & lush down past the blush!
      if (y >= -25 && y <= -10) {
        const cxSwell = Math.exp(-Math.pow((Math.abs(x) - 19.5) / 8.5, 2));
        const cySwell = Math.exp(-Math.pow((y + 17.5) / 5.5, 2));
        rz += cxSwell * cySwell * 2.15;
      }
    } else {
      const yn = (y - 5.5) / 36.5;
      if (yn * yn >= 1) return false;
      rz = 36.0 * Math.pow(Math.max(0, 1 - yn * yn), 0.48);
      if (y < -12) {
        const t = (-12 - y) / 18.6;
        rz *= Math.sqrt(Math.max(0.18, 1 - t * t * 0.72));
      }
    }
    if (rz < 2.6) return false;
    const nx = Math.abs(x) / rx;
    const nz = Math.abs(z) / rz;
    return Math.pow(nx, 2.05) + Math.pow(nz, 2.05) <= 1.0;
  };

  // Compute standard frontZ map (for VF-grid eyes/mouth/brows)
  const frontZ = new Map();
  const keyXY = (x, y) => `${x},${y}`;
  for (let x = -40; x <= 40; x++) {
    for (let y = -35; y <= 41; y++) {
      let maxZ = -999;
      for (let z = -40; z <= 40; z++) {
        if (headInside(x, y, z) && z > maxZ) maxZ = z;
      }
      if (maxZ > -999) frontZ.set(keyXY(x, y), maxZ);
    }
  }

  // Ultra-fine 1.75x subdivided flat Uint8Array occupancy grid for velvety-smooth anime face contour!
  const S_X0 = -66, S_X1 = 66, S_Y0 = -52, S_Y1 = 71, S_Z0 = -66, S_Z1 = 66;
  const SX = S_X1 - S_X0 + 1, SY = S_Y1 - S_Y0 + 1, SZ = S_Z1 - S_Z0 + 1;
  const occ = new Uint8Array(SX * SY * SZ);
  const gIdx = (x, y, z) => (x - S_X0) + SX * ((y - S_Y0) + SY * (z - S_Z0));
  const hasOcc = (x, y, z) => (x >= S_X0 && x <= S_X1 && y >= S_Y0 && y <= S_Y1 && z >= S_Z0 && z <= S_Z1) ? occ[gIdx(x, y, z)] : 0;

  const fineFrontZ = new Map();
  for (let x = S_X0; x <= S_X1; x++) {
    for (let y = S_Y0; y <= S_Y1; y++) {
      let maxZ = -999;
      for (let z = S_Z0; z <= S_Z1; z++) {
        if (headInside(x / SUB, y / SUB, z / SUB)) {
          occ[gIdx(x, y, z)] = 1;
          if (z > maxZ) maxZ = z;
        }
      }
      if (maxZ > -999) fineFrontZ.set(keyXY(x, y), maxZ);
    }
  }

  // 2x HD Eye socket: |x| in [8..31], y in [-14..3]
  const isEyeSocket = (x, y) => Math.abs(x) >= 7.6 && Math.abs(x) <= 31.4 && y >= -14.4 && y <= 3.4;
  // 2x HD Mouth socket: |x| in [0..6], y in [-25..-18]
  const isMouthSocket = (x, y) => Math.abs(x) <= 6.4 && y >= -25.4 && y <= -17.6;

  for (let x = S_X0; x <= S_X1; x++) {
    for (let y = S_Y0; y <= S_Y1; y++) {
      for (let z = S_Z0; z <= S_Z1; z++) {
        if (!occ[gIdx(x, y, z)]) continue;
        if (
          hasOcc(x + 1, y, z) && hasOcc(x - 1, y, z) &&
          hasOcc(x, y + 1, z) && hasOcc(x, y - 1, z) &&
          hasOcc(x, y, z + 1) && hasOcc(x, y, z - 1)
        ) continue;

        const fx = x / SUB, fy = y / SUB;
        const fz = fineFrontZ.get(keyXY(x, y));
        if (z >= fz - 1 && (isEyeSocket(fx, fy) || isMouthSocket(fx, fy))) {
          if (z === fz) b.set(x, y, z - 3, PALETTE.skinShadow, 'matte');
          continue;
        }

        let col = PALETTE.skin;
        const ax = Math.abs(fx);
        // Sculpted dark-blue underside shadow plane right along the lower jaw floor (enhances 3D mandible volume!)
        if (!hasOcc(x, y - 1, z) && fy < -18.0 && fy <= jawFloorY(fx, z / SUB) + 1.4) {
          col = PALETTE.skinShadow;
        }
        if (z === fz && fy >= -19.5 && fy <= -14.8 && ax >= 18.5 && ax <= 29.0) {
          const d = Math.hypot((ax - 23.5) / 5.2, (fy + 17.0) / 2.4);
          if (d < 0.65) col = PALETTE.blush;
          else if (d < 1.05) col = PALETTE.blushSoft;
        }
        b.set(x, y, z, col, 'matte', { jitter: 0 });
      }
    }
  }

  // Subtle nano-fine anime nose tip shadow
  const nfz = fineFrontZ.get(keyXY(0, Math.round(-14 * SUB))) ?? Math.round(33 * SUB);
  b.set(0, Math.round(-14 * SUB), nfz + 1, PALETTE.skinShadow, 'matte');

  // --- 2x HD 24x18 Recessed Voxel Anime Eyes (doubled from 12x9 with smoother curves!) ---
  const EYE_MAPS_12 = {
    open: [
      '..LLLLLLLL..',
      '.LLQDDDDQLL.',
      'LWWWHHDDDWWL',
      'SWWWHHPPDDWW',
      'SWWMMPPPPMWW',
      'SWWMBBBBBMWW',
      'SWWWBIIHBMWW',
      '.SWWWIIIWWWS',
      '..SSSSSSSS..',
    ],
    half: [
      'SSSSSSSSSSSS',
      'SSSSSSSSSSSS',
      '.LLLLLLLLLL.',
      'LWWWMMPPPWWL',
      'SWWMBBBBBMWW',
      'SWWWBIIHBMWW',
      '.SWWWIIIWWWS',
      '..SSSSSSSS..',
      'SSSSSSSSSSSS',
    ],
    closed: [
      'SSSSSSSSSSSS',
      'SSSSSSSSSSSS',
      'SSSSSSSSSSSS',
      'LSFFFFFFFFSL',
      '.LLLLLLLLLL.',
      '..LLSSSSLL..',
      'SSSSSSSSSSSS',
      'SSSSSSSSSSSS',
      'SSSSSSSSSSSS',
    ],
    happy: [
      'SSSSSSSSSSSS',
      'SSSSSSSSSSSS',
      '...LLLLLL...',
      '.LLSSSSSSLL.',
      'LLSSSSSSSSLL',
      'SSSSSSSSSSSS',
      'SSSSSSSSSSSS',
      'SSSSSSSSSSSS',
      'SSSSSSSSSSSS',
    ],
    angry: [
      'SSSSSSSSSSSS',
      'LLLLSSSSSSSS',
      'SLLLLLLSSSSS',
      'QQLLLLLLLLLL',
      'WQDDPPHHDDQW',
      'WWMMPPPPMMWW',
      'WWBBBBBBBBWW',
      'SSQIIIIIIQSS',
      'SSSSSSSSSSSS',
    ],
    cry: [
      'SSSSSSSSSSSS',
      'SSSSLLLLLLSS',
      'SSLLLLLLLLLL',
      'QQLDDPPHHLLQ',
      'WWDDPPPPPDDW',
      'WWMMHHHHMMWW',
      'WWHHIIIIHHWW',
      'SSHHHHHHHHSS',
      'SSSSSSSSSSSS',
    ],
  };
  // Upsample 12x9 cleanly to 24x18 with smooth rounded corners
  const upsampleEye = (rows12) => {
    const out = [];
    for (let r = 0; r < rows12.length; r++) {
      let doubled = '';
      for (let c = 0; c < rows12[r].length; c++) doubled += rows12[r][c] + rows12[r][c];
      out.push(doubled, doubled);
    }
    return out;
  };
  const EYE_MAPS = {};
  for (const [k, v] of Object.entries(EYE_MAPS_12)) EYE_MAPS[k] = upsampleEye(v);

  const CHAR_STYLE = {
    S: [PALETTE.skin, 'matte'], '.': [PALETTE.skin, 'matte'], F: [PALETTE.skinShadow, 'matte'],
    W: [PALETTE.sclera, 'matte'], Q: [PALETTE.scleraShade, 'matte'], L: [PALETTE.lash, 'matte'],
    D: [PALETTE.irisDark, 'matte'], P: [PALETTE.pupil, 'matte'], M: [PALETTE.irisMid, 'matte'],
    B: [PALETTE.irisBright, 'matte'], I: [PALETTE.irisLight, 'glow'], H: [PALETTE.whitePure, 'glow'],
  };

  const eyeGroups = {};
  const buildEye = (name, rowsL, rowsR) => {
    const eb = new VoxelBuilder(VF);
    for (const side of [-1, 1]) {
      const rows = side < 0 ? rowsL : rowsR;
      for (let r = 0; r < rows.length; r++) {
        const y = 3 - r;
        for (let dx = 0; dx < rows[r].length; dx++) {
          const ch = rows[r][dx];
          const x = side * (8 + dx);
          const fz = frontZ.get(keyXY(x, y)) ?? 31;
          const [col, mat] = CHAR_STYLE[ch];
          if (ch === 'L') {
            eb.set(x, y, fz - 1, col, mat);
            eb.set(x, y, fz, col, mat);
            eb.block([x, y, fz + 0.9], [1.1, 1.1, 1.1], col, mat);
          } else if (ch === 'S' || ch === '.' || ch === 'F') {
            eb.set(x, y, fz, col, mat);
            eb.set(x, y, fz - 1, col, mat);
          } else {
            eb.set(x, y, fz - 1, col, mat);
          }
        }
      }
      if (rows === EYE_MAPS.open) {
        const wz = frontZ.get(keyXY(side * 30, 1)) ?? 26;
        eb.block([side * 32.0, 1.2, wz + 0.9], [4.2, 2.0, 1.6], PALETTE.lash, 'matte', [0, side * 0.24, side * 0.34]);
      }
    }
    const g = eb.build(materials, `eye_${name}`);
    g.visible = name === 'open';
    headCenter.add(g);
    eyeGroups[name] = g;
  };
  buildEye('open', EYE_MAPS.open, EYE_MAPS.open);
  buildEye('half', EYE_MAPS.half, EYE_MAPS.half);
  buildEye('closed', EYE_MAPS.closed, EYE_MAPS.closed);
  buildEye('happy', EYE_MAPS.happy, EYE_MAPS.happy);
  buildEye('angry', EYE_MAPS.angry, EYE_MAPS.angry);
  buildEye('cry', EYE_MAPS.cry, EYE_MAPS.cry);
  buildEye('wink', EYE_MAPS.happy, EYE_MAPS.open);

  // 2x Fine Curved Voxel Mouths (13x8 — warm rosy anime lips, berry interior & soft pink tongue, NO glaring white tooth bar!)
  const MOUTH_MAPS = {
    smile: [
      'SSSSSSSSSSSSS',
      'SSSSSSSSSSSSS',
      'SSSMSSSSSMSSS',
      'SSSSMMMMMSSSS',
      'SSSSSSSSSSSSS',
      'SSSSSSSSSSSSS',
      'SSSSSSSSSSSSS',
      'SSSSSSSSSSSSS',
    ],
    happy: [
      'SSSSSSSSSSSSS',
      'SSSMMMMMMMSSS',
      'SSMMCCCCCMS..',
      'SSMCQQQQQCMS.',
      'SSSMQQQQQMSSS',
      'SSSSMMMMMSSSS',
      'SSSSSSSSSSSSS',
      'SSSSSSSSSSSSS',
    ],
    open: [
      'SSSSSSSSSSSSS',
      'SSSSMMMMMSSSS',
      'SSSMCCCCCMSSS',
      'SSMCQQQQQCMSS',
      'SSSMQQQQQMSSS',
      'SSSSMMMMMSSSS',
      'SSSSSSSSSSSSS',
      'SSSSSSSSSSSSS',
    ],
    angry: [
      'SSSSSSSSSSSSS',
      'SSSSSSSSSSSSS',
      'SSSSMMMMMSSSS',
      'SSSMCCCCCMSSS',
      'SSMCQQQQQCMSS',
      'SSMMSSSSSMMSS',
      'SSSSSSSSSSSSS',
      'SSSSSSSSSSSSS',
    ],
    cry: [
      'SSSSSSSSSSSSS',
      'SSSSMMMMMSSSS',
      'SSSMCCCCCMSSS',
      'SSMCCCCCCCMS.',
      'SSMCQQQQQCMS.',
      'SSMMSSSSSMMSS',
      'SSSSSSSSSSSSS',
      'SSSSSSSSSSSSS',
    ],
  };
  const M_STYLE = {
    S: [PALETTE.skin, 'matte'], '.': [PALETTE.skin, 'matte'], M: [PALETTE.mouth, 'matte'],
    W: [PALETTE.mouth, 'matte'], C: [PALETTE.mouthDark, 'matte'], Q: [PALETTE.tongue, 'matte'],
  };
  const mouthGroups = {};
  for (const [mName, rows] of Object.entries(MOUTH_MAPS)) {
    const mb = new VoxelBuilder(VF);
    for (let r = 0; r < rows.length; r++) {
      const y = -18 - r;
      for (let c = 0; c < rows[r].length; c++) {
        const x = c - 6;
        const ch = rows[r][c];
        const fz = frontZ.get(keyXY(x, y)) ?? 31;
        const [col, mat] = M_STYLE[ch];
        if (ch === 'C' || ch === 'Q') {
          // Slightly recessed warm interior & tongue so lips have natural 3D depth
          mb.set(x, y, fz - 1, col, mat);
        } else {
          mb.set(x, y, fz, col, mat);
          if (ch !== 'S' && ch !== '.') mb.set(x, y, fz - 1, col, mat);
        }
      }
    }
    const mg = mb.build(materials, `mouth_${mName}`);
    mg.visible = mName === 'smile';
    headCenter.add(mg);
    mouthGroups[mName] = mg;
  }

  // Slim 2x Fine Eyebrows (placed on VF_SKIN grid)
  for (const side of [-1, 1]) {
    for (let dx = 0; dx < 20; dx++) {
      const fx = side * (12 + dx / SUB);
      const fy = 7.6 + Math.sin((dx / 19) * Math.PI) * 1.6;
      const sx = Math.round(fx * SUB), sy = Math.round(fy * SUB);
      const fz = fineFrontZ.get(keyXY(sx, sy)) ?? Math.round(31 * SUB);
      b.set(sx, sy, fz + 1, PALETTE.brow, 'hair');
      b.set(sx, sy + 1, fz + 1, PALETTE.brow, 'hair');
    }
  }

  headCenter.add(b.build(materials, 'fineFaceSkin'));

  // Hair shell + layered bangs + soft cloth ribbons (kept at crisp VH so hair stays light & stylish!)
  const hb = new VoxelBuilder(VH);
  for (let x = -22; x <= 22; x++) {
    for (let y = -15; y <= 23; y++) {
      for (let z = -22; z <= 21; z++) {
        // Only extend below y=-12 on the BACK occipital skull (closing the hollow underside around the nape!)
        if (y < -12 && z > -2) continue;
        const yn = (y - 3.0) / 20.5;
        if (yn * yn >= 1) continue;
        // Gently taper the front forehead cap inward so crown flows seamlessly into airy bangs (ZERO overhang cliff!)
        const frontSlim = (z > 4 && y >= 8 && y <= 16) ? (1.0 - Math.sin(((y - 8) / 8) * Math.PI) * 0.085) : 1.0;
        const r = 21.4 * Math.pow(1 - yn * yn, 0.47) * frontSlim;
        const dOut = (x * x + z * z) / (r * r);
        const innerCut = (y < -11 && z < -2) ? 5.2 : (r - 2.4);
        const dIn = (x * x + z * z) / (innerCut * innerCut);
        if (dOut > 1.0 || dIn < 0.90) continue;
        if (z > 2) {
          const bangCut = 11.5 + Math.sin(x * 0.45) * 0.6 - (Math.abs(x) > 13 ? (Math.abs(x) - 13) * 2.2 : 0);
          if (y < bangCut && Math.abs(x) < 16) continue;
        }
        // Smooth anime hair strand shading + soft crown angel-ring highlight (eliminates harsh dark back-of-head patch!)
        const ang = Math.atan2(x, z);
        const strandStreak = Math.sin(ang * 14) > 0.45;
        const isHaloRing = y >= 11 && y <= 14 && (z > -16 || Math.abs(x) > 8);
        const col = isHaloRing
          ? PALETTE.hairLight
          : (y < -9 ? PALETTE.hairMid : (strandStreak ? PALETTE.hairMid : PALETTE.hairMain));
        hb.set(x, y, z, col, 'hair', { jitter: 0.01 });
      }
    }
  }
  // Remove old rigid single-voxel side strands (replaced below by articulated multi-layer Sideburns & Airy Bangs!)
  // Graceful S-curved Ahoge (呆毛)
  for (let s = 0; s <= 13; s++) {
    const t = s / 13;
    const ax = Math.round(Math.sin(t * Math.PI * 1.15) * 4.5 + t * 2.2);
    const ay = Math.round(21.5 + Math.sin(t * Math.PI * 0.78) * 7.8);
    const az = Math.round(1.5 - t * 3.0);
    hb.set(ax, ay, az, t > 0.45 ? PALETTE.hairLight : PALETTE.hairMain, 'hair');
    if (s < 10) hb.set(ax, ay - 1, az, PALETTE.hairMid, 'hair');
  }

  // Medieval Gold & Ruby Knight Circlet Tiara (中古世紀赤金紅寶石騎士頭冠 — 移除科幻耳機與漂浮方塊!)
  for (let a = -7; a <= 7; a++) {
    const ang = (a / 7) * 1.15;
    const cx = Math.round(Math.sin(ang) * 20.5);
    const cz = Math.round(Math.cos(ang) * 19.2);
    const cy = Math.round(14.5 + (1 - Math.abs(a) / 7) * 2.4);
    hb.block([cx, cy, cz], [2.4, 1.8, 1.8], PALETTE.goldTrim, 'neon');
  }
  // Center Crown Peak + Royal Ruby Gem
  hb.block([0, 18.2, 19.6], [3.6, 3.6, 1.8], PALETTE.goldTrim, 'neon', [0, 0, Math.PI * 0.25]);
  hb.block([0, 18.0, 20.4], [1.8, 2.0, 1.2], PALETTE.rubyGem, 'neonCore', [0, 0, Math.PI * 0.25]);
  headCenter.add(hb.build(materials, 'voxelHairCap'));

  // Empty placeholder pivots (no sci-fi floating cubes for medieval armor!)
  const haloL = new THREE.Group();
  const haloR = new THREE.Group();

  // High-Density 14-Segment Tapered Cyber-Voxel Twin-Tails with Glowing Pink Pixel Bands!
  const makeTwinTail = (side) => {
    const piv = new THREE.Group();
    piv.position.set(side * 19.0 * VH, 13.0 * VH, -4.5 * VH);
    const tb = new VoxelBuilder(VH * 0.96);
    const totalSteps = 54;
    for (let s = 0; s <= totalSteps; s++) {
      const t = s / totalSteps;
      const cx = side * (3.2 + Math.sin(t * Math.PI * 0.78) * 8.5 + t * 3.8);
      const cy = -s * 0.98;
      const cz = -1.8 - Math.sin(t * Math.PI) * 3.8;
      const isBand = s > 3 && (s % 5 === 0);
      const rad = Math.max(1.2, (4.8 * Math.sin(Math.min(1, t * 2.8) * Math.PI * 0.5)) * (1 - t * 0.62)) * (isBand ? 0.86 : 1.04);
      const rI = Math.ceil(rad);
      for (let ox = -rI; ox <= rI; ox++) {
        for (let oz = -rI; oz <= rI; oz++) {
          const d = Math.hypot(ox, oz);
          if (d <= rad && d >= rad - 1.55) {
            if (isBand) {
              const isGlow = (Math.abs(ox) <= 1 || oz > 0) && (s % 10 === 0);
              tb.set(Math.round(cx + ox), Math.round(cy), Math.round(cz + oz), isGlow ? PALETTE.clothPink : PALETTE.clothDark, isGlow ? 'neon' : 'dark');
            } else {
              const col = (t > 0.16 && t < 0.28) ? PALETTE.hairLight : (t > 0.76 ? PALETTE.hairLight : (s % 3 === 0 ? PALETTE.hairMid : PALETTE.hairMain));
              tb.set(Math.round(cx + ox), Math.round(cy), Math.round(cz + oz), col, 'hair');
            }
          }
        }
      }
    }
    piv.add(tb.build(materials, `voxelTwinTail_${side > 0 ? 'R' : 'L'}`));
    headCenter.add(piv);
    return piv;
  };
  const ponyL = makeTwinTail(-1);
  const ponyR = makeTwinTail(1);

  // True Human Occipital Nape Hairline Wisps (直接從後腦杓髮際線、緊貼後頸與耳後連貫垂落，絕不懸空脫節!)
  const backHairStrands = [];
  const wispSpecs = [
    { ang: -1.18, len: 9,  w: 2.0, curl: -0.35 },
    { ang: -0.88, len: 11, w: 2.3, curl: -0.25 },
    { ang: -0.58, len: 13, w: 2.5, curl: -0.15 },
    { ang: -0.28, len: 14, w: 2.7, curl: -0.06 },
    { ang:  0.00, len: 15, w: 2.8, curl:  0.00 },
    { ang:  0.28, len: 14, w: 2.7, curl:  0.06 },
    { ang:  0.58, len: 13, w: 2.5, curl:  0.15 },
    { ang:  0.88, len: 11, w: 2.3, curl:  0.25 },
    { ang:  1.18, len: 9,  w: 2.0, curl:  0.35 },
  ];
  for (let wi = 0; wi < wispSpecs.length; wi++) {
    const sp = wispSpecs[wi];
    const piv = new THREE.Group();
    // Anchored directly along the real human nape hairline (r=9.8 around the back of the neck, embedded inside the occipital cap!)
    const rNape = 9.8;
    piv.position.set(Math.sin(sp.ang) * rNape * VH, -12.0 * VH, (-Math.cos(sp.ang) * rNape - 0.8) * VH);
    const wb = new VoxelBuilder(VH * 0.85);
    // Start at s = -3 so the root embeds seamlessly UP into the occipital skull hair with zero gap!
    for (let s = -3; s < sp.len; s++) {
      const t = Math.max(0, s) / Math.max(1, sp.len - 1);
      const halfW = Math.max(0, Math.round(sp.w * (1 - t * 0.92)));
      const y = -s;
      const z = Math.round(-t * 2.4 - Math.sin(t * Math.PI) * 0.6);
      const xShift = Math.round(sp.curl * t * 1.8);
      for (let ox = -halfW; ox <= halfW; ox++) {
        const col = t > 0.72 ? PALETTE.hairLight : (t < 0.25 ? PALETTE.hairMid : PALETTE.hairMain);
        wb.set(xShift + ox, y, z, col, 'hair');
        if (halfW >= 1 && Math.abs(ox) < halfW) wb.set(xShift + ox, y, z + 1, PALETTE.hairMid, 'hair');
      }
    }
    piv.add(wb.build(materials, `backHairWisp_${wi}`));
    headCenter.add(piv);
    backHairStrands.push({ piv, phase: wi * 0.72, baseAngle: sp.ang });
  }

  // === 1. Lush Airy Anime Bangs Anchored Directly on the Forehead Hairline (緊貼額頭髮際線、自然 C 字弧度微內捲!) ===
  const bangStrands = [];
  const bangSpecs = [
    { x: -13.6, len: 18, w: 2.1, curveX: -0.6, zFore: 12.2 },
    { x: -10.8, len: 16, w: 1.9, curveX: -0.4, zFore: 13.8 },
    { x:  -8.0, len: 15, w: 1.8, curveX: -0.25, zFore: 14.8 },
    { x:  -5.2, len: 14, w: 1.7, curveX: -0.12, zFore: 15.4 },
    { x:  -2.6, len: 15, w: 1.8, curveX: -0.04, zFore: 15.8 },
    { x:   0.0, len: 16, w: 1.9, curveX:  0.04, zFore: 16.0 },
    { x:   2.6, len: 15, w: 1.8, curveX:  0.08, zFore: 15.8 },
    { x:   5.2, len: 14, w: 1.7, curveX:  0.16, zFore: 15.4 },
    { x:   8.0, len: 15, w: 1.8, curveX:  0.30, zFore: 14.8 },
    { x:  10.8, len: 16, w: 1.9, curveX:  0.45, zFore: 13.8 },
    { x:  13.6, len: 18, w: 2.1, curveX:  0.65, zFore: 12.2 },
  ];
  for (let bi = 0; bi < bangSpecs.length; bi++) {
    const sp = bangSpecs[bi];
    const piv = new THREE.Group();
    // Root seated flush on forehead -> puffs DRAMATICALLY forward in a fluffy airy C-arch -> curls softly back toward brows!
    piv.position.set(sp.x * VH, 13.0 * VH, (sp.zFore + 1.0) * VH);
    const bb = new VoxelBuilder(VH * 0.72);
    let prevZ = 0;
    for (let s = -3; s < sp.len; s++) {
      const t = Math.max(0, s) / Math.max(1, sp.len - 1);
      const halfW = Math.max(0, Math.round(sp.w * (1 - t * 0.85)));
      const y = -s;
      // Big fluffy airy C-curl arch: starts at forehead (0), puffs out (+3.8!), then curls softly back in toward eyelashes!
      const z = s < 0 ? 0 : Math.round(Math.sin(Math.pow(t, 0.82) * Math.PI) * 3.8 + t * 0.4);
      const xShift = Math.round(sp.curveX * t * 1.5);
      const thickZ = t < 0.72 ? 2 : 1;
      const zMin = Math.min(prevZ, z), zMax = Math.max(prevZ, z);
      for (let zStep = zMin; zStep <= zMax; zStep++) {
        for (let ox = -halfW; ox <= halfW; ox++) {
          for (let oz = 0; oz < thickZ; oz++) {
            const col = (t > 0.25 && t < 0.52 && oz === 0) ? PALETTE.hairLight
              : (t > 0.78 ? PALETTE.hairLight : (oz === 0 ? PALETTE.hairMain : PALETTE.hairMid));
            bb.set(xShift + ox, y, zStep - oz, col, 'hair');
          }
        }
      }
      prevZ = z;
    }
    piv.add(bb.build(materials, `airyBang_${bi}`));
    headCenter.add(piv);
    bangStrands.push({ piv, phase: bi * 0.6 });
  }

  // === 2. Lush 3-Layer Sculpted Anime Sideburns (豐厚立體三層鬢毛 — 完整包覆修飾臉頰＋柔順羽狀髮尾!) ===
  const sideburnStrands = [];
  for (const side of [-1, 1]) {
    for (const layer of [
      { id: 'front', x: 16.0, z: 12.2, y: 10.5, len: 25, w: 2.2, swayMul: 0.95 },
      { id: 'mid',   x: 17.8, z:  8.8, y: 11.0, len: 31, w: 2.5, swayMul: 1.15 },
      { id: 'back',  x: 19.0, z:  4.8, y: 10.5, len: 28, w: 2.4, swayMul: 1.30 },
    ]) {
      const piv = new THREE.Group();
      piv.position.set(side * layer.x * VH, layer.y * VH, layer.z * VH);
      const sb = new VoxelBuilder(VH * 0.78);
      for (let s = -2; s < layer.len; s++) {
        const t = Math.max(0, s) / Math.max(1, layer.len - 1);
        const halfW = Math.max(0, Math.round(layer.w * (1 - t * 0.85)));
        const x = Math.round(-side * Math.sin(t * Math.PI * 0.85) * 1.8);
        const y = -s;
        const z = Math.round(Math.sin(t * Math.PI * 0.80) * 1.8 - t * 0.6);
        const thickZ = t < 0.75 ? 2 : 1;
        for (let ox = -halfW; ox <= halfW; ox++) {
          for (let oz = 0; oz < thickZ; oz++) {
            const col = t > 0.74 ? PALETTE.hairLight : (oz === 0 ? PALETTE.hairMain : PALETTE.hairMid);
            sb.set(x + ox, y, z - oz, col, 'hair');
          }
        }
      }
      piv.add(sb.build(materials, `sideburn_${layer.id}_${side > 0 ? 'R' : 'L'}`));
      headCenter.add(piv);
      sideburnStrands.push({ piv, side, swayMul: layer.swayMul, phase: (side > 0 ? 1.2 : 0) + (layer.id === 'mid' ? 0.5 : (layer.id === 'back' ? 1.0 : 0)) });
    }
  }

  // === 3. Alternate Hairstyles: Ultra-Lush Bouncy High Ponytail (超豐厚瀑布感高馬尾!) ===
  const highPony = new THREE.Group();
  highPony.position.set(0, 14.5 * VH, -17.8 * VH);
  {
    const hpb = new VoxelBuilder(VH * 0.92);
    // Cute cyber-idol hair scrunchie / glowing ribbon cuff at the ponytail root
    hpb.block([0, 1.0, 0.8], [6.4, 3.8, 4.2], PALETTE.clothPink, 'neon');
    hpb.block([0, 1.0, 0.8], [7.2, 2.2, 3.2], PALETTE.clothWhite, 'armor');
    // Small twin ribbon tails draping softly from the scrunchie
    for (const side of [-1, 1]) {
      for (let rs = 0; rs < 12; rs++) {
        const rt = rs / 11;
        hpb.set(Math.round(side * (3.0 + rt * 4.5)), Math.round(-rs * 0.85), Math.round(-1.2 - rt * 3.5), PALETTE.clothPink, 'neon');
        hpb.set(Math.round(side * (3.0 + rt * 4.5)), Math.round(-rs * 0.85 - 1), Math.round(-1.2 - rt * 3.5), PALETTE.clothPinkLight, 'armor');
      }
    }

    // 1) Main Voluminous Elliptical Waterfall Core (swells wide & thick out of the hair-tie!)
    const totalSteps = 64;
    for (let s = 0; s <= totalSteps; s++) {
      const t = s / totalSteps;
      // Bouncy high arc up out of the tie, then smooth silky cascade past the waist
      const cy = Math.sin(Math.min(1, t * 2.4) * Math.PI * 0.5) * 4.2 - s * 0.94;
      const cz = -1.8 - Math.sin(Math.pow(t, 0.72) * Math.PI * 0.75) * 11.2 - t * 4.2;
      // Lush fan shape: narrow at tie, swells wide & thick through mid-ponytail, soft tapered tips!
      const swell = Math.sin(Math.min(1, t * 2.5) * Math.PI * 0.5);
      const tipFade = t < 0.70 ? (1.0 - t * 0.16) : Math.max(0.14, 0.89 - (t - 0.70) * 2.5);
      const rx = Math.max(1.6, (2.8 + swell * 7.6) * tipFade);
      const rz = Math.max(1.4, (2.6 + swell * 4.8) * tipFade);
      const rXI = Math.ceil(rx), rZI = Math.ceil(rz);
      for (let ox = -rXI; ox <= rXI; ox++) {
        for (let oz = -rZI; oz <= rZI; oz++) {
          const norm = Math.hypot(ox / rx, oz / rz);
          // Hollow-shell optimization (outer 2.2 voxels thick) for crisp volume & fast rendering
          if (norm <= 1.0 && norm >= Math.max(0, 1.0 - 2.3 / Math.max(rx, rz))) {
            const ang = Math.atan2(ox, oz);
            const flute = Math.sin(ang * 8 + t * 4.5);
            const isSheen = (t > 0.16 && t < 0.28 && oz < 0) || (t > 0.52 && t < 0.60 && oz < 0);
            const col = (isSheen || t > 0.82)
              ? PALETTE.hairLight
              : (oz > 0 ? PALETTE.hairDeep : (flute > 0.35 ? PALETTE.hairMid : PALETTE.hairMain));
            hpb.set(ox, Math.round(cy), Math.round(cz + oz), col, 'hair');
          }
        }
      }
    }

    // 2) 6 Layered Outer Flowing Waterfall Locks (breaks up silhouette into lush silky anime strands!)
    const ponyLocks = [
      { dx: -1.0, dz:  0.15, flareX: -9.8, flareZ: -7.5, len: 56, w: 2.8, thick: 3 },
      { dx: -0.55, dz: -0.25, flareX: -6.2, flareZ: -12.8, len: 62, w: 3.1, thick: 3 },
      { dx:  0.0, dz: -0.55, flareX:  0.0, flareZ: -14.6, len: 66, w: 3.3, thick: 3 },
      { dx:  0.55, dz: -0.25, flareX:  6.2, flareZ: -12.8, len: 62, w: 3.1, thick: 3 },
      { dx:  1.0, dz:  0.15, flareX:  9.8, flareZ: -7.5, len: 56, w: 2.8, thick: 3 },
      { dx:  0.0, dz:  0.45, flareX:  0.0, flareZ: -5.5, len: 50, w: 3.6, thick: 3 }, // Inner under-volume lock
    ];
    for (let li = 0; li < ponyLocks.length; li++) {
      const lk = ponyLocks[li];
      for (let s = 2; s < lk.len; s++) {
        const t = s / (lk.len - 1);
        const swell = Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5);
        const cx = Math.round(lk.dx * 2.4 + lk.flareX * swell * (1 - t * 0.18) + Math.sin(t * Math.PI * 2 + li) * 0.9);
        const cy = Math.round(Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5) * 4.8 - s * 0.96);
        const cz = Math.round(-1.5 + lk.flareZ * swell - t * 3.8);
        const halfW = Math.max(1, Math.round(lk.w * (t < 0.72 ? 1.0 : Math.max(0.2, 1.0 - (t - 0.72) * 2.8))));
        const halfT = t < 0.76 ? 1 : 0;
        for (let ox = -halfW; ox <= halfW; ox++) {
          for (let oz = -halfT; oz <= halfT; oz++) {
            const isSheen = (t > 0.20 && t < 0.30 && oz <= 0);
            const col = (isSheen || t > 0.84)
              ? PALETTE.hairLight
              : (oz > 0 ? PALETTE.hairDeep : ((s + li) % 5 === 0 ? PALETTE.hairMid : PALETTE.hairMain));
            hpb.set(cx + ox, cy, cz + oz, col, 'hair');
          }
        }
      }
    }

    highPony.add(hpb.build(materials, 'highCyberPonytail'));
  }
  highPony.visible = false;
  headCenter.add(highPony);

  // === 3B. Lush, Voluminous, Multi-Layered Princess Long Straight Hair (豐厚柔順多層次公主長直髮!) ===
  const longHairGroup = new THREE.Group();
  const longHairStrands = [];

  // Layer 1: Outer Silky Curtain (13 wide overlapping strands wrapping seamlessly from behind-ear to behind-ear!)
  for (let li = -6; li <= 6; li++) {
    const u = li / 6; // -1 .. +1
    const ang = u * 1.44; // Wide wrap around entire back & sides of skull
    const piv = new THREE.Group();
    const rOut = 19.6 - Math.abs(u) * 0.8;
    piv.position.set(
      Math.sin(ang) * rOut * VH,
      (-1.5 - Math.abs(u) * 2.0) * VH,
      (-Math.cos(ang) * rOut - 1.2) * VH
    );
    const lb = new VoxelBuilder(VH * 0.90);
    const len = Math.round(56 - Math.abs(u) * 8); // Flowing past waist / upper skirt!
    const sinA = Math.sin(ang);
    const cosA = Math.cos(ang);
    for (let s = -6; s < len; s++) {
      const t = Math.max(0, s) / Math.max(1, len - 1);
      // Full width down to 78% length, then soft feathered princess taper at the very tips
      const taper = t < 0.76 ? (1.0 - t * 0.14) : Math.max(0.18, 0.89 - (t - 0.76) * 3.1);
      const halfW = Math.max(1, Math.round(3.4 * taper));
      // Thick 3D hair volume (3-4 voxels deep from side profile!)
      const thickD = t < 0.72 ? 3 : (t < 0.90 ? 2 : 1);
      // Smooth outward S-drape over upper back & flared skirt so it never clips and looks silky!
      const flareOut = t * 5.8 + Math.sin(t * Math.PI * 0.92) * 2.8;
      const xOff = Math.round(sinA * flareOut * 0.52);
      const zOff = Math.round(-cosA * flareOut * 0.85);
      for (let ox = -halfW; ox <= halfW; ox++) {
        for (let od = 0; od < thickD; od++) {
          const px = xOff + Math.round(ox * cosA - od * sinA * 0.7);
          const pz = zOff + Math.round(ox * sinA + od * cosA * 0.85);
          // Luminous anime angel-ring sheen band + subtle vertical strand highlights
          const isSheen = (t > 0.20 && t < 0.31 && od === 0);
          const isTip = t > 0.84;
          const col = (isSheen || isTip)
            ? PALETTE.hairLight
            : (od >= 2 ? PALETTE.hairDeep : (od === 1 || ((s + li) % 6 === 0) ? PALETTE.hairMid : PALETTE.hairMain));
          lb.set(px, -s, pz, col, 'hair');
        }
      }
    }
    piv.add(lb.build(materials, `longHairOuter_${li}`));
    longHairGroup.add(piv);
    longHairStrands.push({ piv, phase: (li + 6) * 0.42 });
  }

  // Layer 2: Inner Volume Under-Curtain (9 thick deep-volume strands eliminating any thin side-profile!)
  for (let li = -4; li <= 4; li++) {
    const u = li / 4;
    const ang = u * 1.18;
    const piv = new THREE.Group();
    const rIn = 14.8;
    piv.position.set(
      Math.sin(ang) * rIn * VH,
      -6.5 * VH,
      (-Math.cos(ang) * rIn - 0.8) * VH
    );
    const lb = new VoxelBuilder(VH * 0.90);
    const len = Math.round(48 - Math.abs(u) * 6);
    const sinA = Math.sin(ang);
    const cosA = Math.cos(ang);
    for (let s = -5; s < len; s++) {
      const t = Math.max(0, s) / Math.max(1, len - 1);
      const taper = t < 0.72 ? 1.0 : Math.max(0.22, 1.0 - (t - 0.72) * 2.8);
      const halfW = Math.max(1, Math.round(3.1 * taper));
      const thickD = t < 0.75 ? 3 : 2;
      const flareOut = t * 5.2 + Math.sin(t * Math.PI * 0.85) * 2.0;
      const xOff = Math.round(sinA * flareOut * 0.48);
      const zOff = Math.round(-cosA * flareOut * 0.82);
      for (let ox = -halfW; ox <= halfW; ox++) {
        for (let od = 0; od < thickD; od++) {
          const px = xOff + Math.round(ox * cosA - od * sinA * 0.65);
          const pz = zOff + Math.round(ox * sinA + od * cosA * 0.85);
          const col = od === 0 ? PALETTE.hairMid : PALETTE.hairDeep;
          lb.set(px, -s, pz, col, 'hair');
        }
      }
    }
    piv.add(lb.build(materials, `longHairInner_${li}`));
    longHairGroup.add(piv);
    longHairStrands.push({ piv, phase: (li + 4) * 0.55 + 0.35 });
  }

  // Layer 3: Lush Front-Shoulder Princess Locks (兩側垂肩厚實長髮 — 正面與側面都柔順飽滿!)
  for (const side of [-1, 1]) {
    for (const lock of [
      { id: 'front', x: 17.6, y: -3.0, z: 2.2,  len: 42, w: 2.5, zDrift: 1.8 },
      { id: 'mid',   x: 19.2, y: -2.5, z: -2.8, len: 47, w: 2.8, zDrift: -0.6 },
    ]) {
      const piv = new THREE.Group();
      piv.position.set(side * lock.x * VH, lock.y * VH, lock.z * VH);
      const sb = new VoxelBuilder(VH * 0.88);
      for (let s = -5; s < lock.len; s++) {
        const t = Math.max(0, s) / Math.max(1, lock.len - 1);
        const taper = t < 0.74 ? (1.0 - t * 0.16) : Math.max(0.2, 0.88 - (t - 0.74) * 2.8);
        const halfW = Math.max(1, Math.round(lock.w * taper));
        const thickZ = t < 0.74 ? 3 : 2;
        // Gently drape outward over shoulders then softly inward at the tips
        const xOff = Math.round(side * (Math.sin(t * Math.PI * 0.85) * 2.2 - t * 0.9));
        const zOff = Math.round(lock.zDrift * t + Math.sin(t * Math.PI) * 1.1);
        for (let ox = -halfW; ox <= halfW; ox++) {
          for (let oz = 0; oz < thickZ; oz++) {
            const isSheen = (t > 0.24 && t < 0.35 && oz === 0);
            const col = (isSheen || t > 0.82)
              ? PALETTE.hairLight
              : (oz === 0 ? PALETTE.hairMain : (oz === 1 ? PALETTE.hairMid : PALETTE.hairDeep));
            sb.set(xOff + ox, -s, zOff - oz, col, 'hair');
          }
        }
      }
      piv.add(sb.build(materials, `longHairShoulder_${lock.id}_${side > 0 ? 'R' : 'L'}`));
      longHairGroup.add(piv);
      longHairStrands.push({ piv, phase: (side > 0 ? 1.8 : 0.4) + (lock.id === 'mid' ? 0.6 : 0) });
    }
  }
  longHairGroup.visible = false;
  headCenter.add(longHairGroup);

  return {
    headPivot, headCenter, eyeGroups, mouthGroups,
    ponyL, ponyR, highPony, longHairGroup, longHairStrands,
    haloL, haloR, backHairStrands, bangStrands, sideburnStrands,
  };
}

/**
 * Soft Draped Micro-Voxel Fabric Dress & Hourglass Idol Body
 * (真實布料皺褶、泡泡袖、荷葉邊領、立體波浪百褶裙、蕾絲花邊、飄逸大蝴蝶結緞帶!)
 */
function buildVoxelFabricBody(materials) {
  const pelvisPivot = new THREE.Group();
  const chestPivot = new THREE.Group();
  chestPivot.position.set(0, 2.2 * V, 0); // Higher, cuter high-waisted idol torso!
  chestPivot.scale.set(1.0, 0.86, 1.0);   // Compact petite torso & arms (no stretched waist!)
  pelvisPivot.add(chestPivot);

  // --- 0. Authentic 16-18yo Female 3-Joint S-Curve Spine Chain (Pelvis -> Lumbar L3 -> Mid-Thoracic T8 -> Upper-Thoracic T2 -> Neck/Clavicles!) ---
  // Replaces the old straight vertical spine with a true ergonomic S-curve!
  const spine1Pivot = new THREE.Group(); // 藍點 1: 下腰椎 (Lumbar lordosis — curves FORWARD +Z)
  spine1Pivot.position.set(0, 6.2 * VB, 1.3 * VB);
  chestPivot.add(spine1Pivot);

  const spine2Pivot = new THREE.Group(); // 藍點 2: 中胸椎 (Mid-thoracic — sweeps smoothly BACK -Z)
  spine2Pivot.position.set(0, 6.6 * VB, -1.9 * VB);
  spine1Pivot.add(spine2Pivot);

  const spine3Pivot = new THREE.Group(); // 藍點 3: 上胸椎 (Upper-thoracic — holds clavicles & cervical neck!)
  spine3Pivot.position.set(0, 6.2 * VB, -0.5 * VB);
  spine2Pivot.add(spine3Pivot);

  // --- 1. Ultra-Fine Sculpted Upper Body (1.4x finer VB_U = VB * 0.72 -> ~2x smoother feminine torso & seamless shoulders!) ---
  const BSUB = 1.4;
  const VB_U = VB / BSUB;
  const tb = new VoxelBuilder(VB_U);
  addSculptedTube(tb, {
    yStart: 0,
    yEnd: Math.round(31 * BSUB), // Slender neck rising cleanly to dark-red marker inside skull base
    rxFn: (ys) => {
      const y = ys / BSUB;
      if (y < 6)  return (7.8 - (y / 6) * 2.6) * BSUB;
      if (y < 12) return (5.2 + ((y - 6) / 6) * 2.4) * BSUB;
      if (y < 20) return (7.6 + Math.sin(((y - 12) / 8) * Math.PI) * 1.15) * BSUB;
      if (y < 23.0) {
        const u = (y - 20) / 3.0;
        return (7.6 * (1 - u * u) + 2.35 * (u * u)) * BSUB;
      }
      // Golden-ratio slender doll neck (2.35)
      return (2.35 + (y > 26.5 ? (y - 26.5) * 0.40 : 0)) * BSUB;
    },
    rzFn: (ys) => 4.6 * BSUB,
    czFn: (ys) => {
      const y = ys / BSUB;
      if (y < 9) {
        const u = y / 9;
        return (-1.6 + (u * u * (3 - 2 * u)) * 2.8) * BSUB;
      }
      if (y < 18) {
        const u = (y - 9) / 9;
        return (1.2 - (u * u * (3 - 2 * u)) * 2.4) * BSUB;
      }
      const u = Math.min(1, (y - 18) / 9);
      return (-1.2 + (u * u * (3 - 2 * u)) * 0.9) * BSUB;
    },
    frontZFn: (ys) => {
      const y = ys / BSUB;
      if (y >= 23.0) return (2.35 + (y > 26.5 ? (y - 26.5) * 0.40 : 0)) * BSUB;
      if (y >= 20.5) return (2.35 + ((23.0 - y) / 2.5) * 2.1) * BSUB;
      // Soft natural feminine bust & gentle ribcage/tummy curve
      const bustCurve = Math.exp(-Math.pow((y - 15.8) / 3.1, 2)) * 4.2;
      const ribTummy  = 4.8 - Math.exp(-Math.pow((y - 10.2) / 3.2, 2)) * 0.35;
      return (ribTummy + bustCurve) * BSUB;
    },
    backZFn: (ys) => {
      const y = ys / BSUB;
      if (y >= 23.0) return (2.35 + (y > 26.5 ? (y - 26.5) * 0.45 : 0)) * BSUB;
      if (y >= 20) return (2.35 + ((23.0 - y) / 3.0) * 1.9) * BSUB;
      // Sleek, subtle, graceful back S-curve (NO hunchback!)
      const gluteCurve    = Math.exp(-Math.pow((y - 1.5) / 3.4, 2)) * 2.5;
      const shoulderBlade = Math.exp(-Math.pow((y - 16.8) / 3.6, 2)) * 0.75;
      const lumbarHollow  = -Math.exp(-Math.pow((y - 9.8) / 2.8, 2)) * 0.85;
      return (4.1 + gluteCurve + shoulderBlade + lumbarHollow) * BSUB;
    },
    colorFn: (xs, ys, zs) => {
      const x = xs / BSUB, y = ys / BSUB, z = zs / BSUB;
      if (y >= 21.8) return (y >= 22.4 && y <= 23.6) ? PALETTE.clothDark : PALETTE.skin;
      if (y >= 18.8 && Math.abs(x) < (y - 17.5) * 1.7 && z > 0) return PALETTE.skin;
      if (y >= 14.2 && y <= 17.2 && Math.abs(x) <= 2.1 && z > 2) return PALETTE.clothPink;
      if (y >= 7.8 && y <= 9.2) return (Math.abs(x) <= 2.2 && z > 1) ? PALETTE.clothPink : PALETTE.clothDark;
      if (y >= 11.2 && y <= 19.0 && Math.abs(x) <= 4.8 && z > 1) return PALETTE.clothWhite;
      return PALETTE.clothDark;
    },
    matFn: (xs, ys, zs) => {
      const x = xs / BSUB, y = ys / BSUB, z = zs / BSUB;
      if (y >= 21.8) return (y >= 22.4 && y <= 23.6) ? 'dark' : 'matte';
      if (y >= 18.8 && Math.abs(x) < (y - 17.5) * 1.7 && z > 0) return 'matte';
      if (y >= 14.2 && y <= 17.2 && Math.abs(x) <= 2.1 && z > 2) return 'neon';
      if (y >= 7.8 && y <= 9.2 && Math.abs(x) <= 2.2 && z > 1) return 'neon';
      if (y >= 11.2 && y <= 19.0 && Math.abs(x) <= 4.8 && z > 1) return 'armor';
      return 'dark';
    },
  });

  // Medieval Lionheart Knight Cuirass, Steel Gorget, Leather & Gold Buckle Belt!
  tb.block([0, 22.8 * BSUB, 2.3 * BSUB], [5.4 * BSUB, 1.6 * BSUB, 2.6 * BSUB], PALETTE.clothWhite, 'armor'); // Steel gorget collar
  tb.block([0, 22.8 * BSUB, 3.2 * BSUB], [2.2 * BSUB, 1.3 * BSUB, 0.9 * BSUB], PALETTE.goldTrim, 'neon');
  // Sculpted Steel Breastplate with Gold Heraldic Cross & Ruby Centerpiece
  tb.block([0, 15.8 * BSUB, 6.9 * BSUB], [7.8 * BSUB, 5.2 * BSUB, 1.5 * BSUB], PALETTE.clothWhite, 'armor');
  tb.block([0, 15.8 * BSUB, 7.5 * BSUB], [1.4 * BSUB, 4.4 * BSUB, 0.7 * BSUB], PALETTE.goldTrim, 'neon');
  tb.block([0, 16.4 * BSUB, 7.5 * BSUB], [4.6 * BSUB, 1.2 * BSUB, 0.7 * BSUB], PALETTE.goldTrim, 'neon');
  tb.block([0, 16.4 * BSUB, 7.9 * BSUB], [1.6 * BSUB, 1.6 * BSUB, 0.7 * BSUB], PALETTE.rubyGem, 'neonCore', [0, 0, Math.PI * 0.25]);
  // Medieval Brown Leather Sword-Belt with Forged Gold Buckle
  tb.block([0, 8.4 * BSUB, 5.1 * BSUB], [9.6 * BSUB, 2.0 * BSUB, 1.5 * BSUB], PALETTE.clothDarkFold, 'dark');
  tb.block([0, 8.4 * BSUB, 5.7 * BSUB], [3.0 * BSUB, 2.2 * BSUB, 0.9 * BSUB], PALETTE.goldTrim, 'neon');
  tb.block([0, 8.4 * BSUB, 6.0 * BSUB], [1.2 * BSUB, 1.2 * BSUB, 0.6 * BSUB], PALETTE.rubyGem, 'neonCore');

  chestPivot.add(tb.build(materials, 'fabricBodice'));

  // Medieval Royal Crimson Knight Short Cape with Gold Trim (皇家緋紅騎士披風 — 隨動作飄揚!)
  const backBowPivot = new THREE.Group();
  backBowPivot.position.set(0, 19.2 * VB, -4.6 * VB);
  chestPivot.add(backBowPivot);
  const rbb = new VoxelBuilder(VB);
  // Twin Gold Cape Clasps on Shoulders
  rbb.block([-4.5, 0.4, 0.6], [2.0, 2.0, 1.2], PALETTE.goldTrim, 'neon');
  rbb.block([ 4.5, 0.4, 0.6], [2.0, 2.0, 1.2], PALETTE.goldTrim, 'neon');
  for (let row = 0; row < 22; row++) {
    const t = row / 21;
    const halfW = Math.round(5.2 + t * 5.8);
    const y = -row;
    const z = Math.round(-1.2 - t * 5.6 - Math.sin(t * Math.PI) * 1.2);
    for (let x = -halfW; x <= halfW; x++) {
      const isTrim = (row >= 20 || Math.abs(x) >= halfW - 1);
      const waveZ = Math.round(Math.sin((x / Math.max(1, halfW)) * Math.PI * 2.5) * (0.4 + t * 0.9));
      rbb.set(x, y, z + waveZ, isTrim ? PALETTE.goldTrim : PALETTE.clothPinkLight, isTrim ? 'neon' : 'tulle');
    }
  }
  backBowPivot.add(rbb.build(materials, 'fabricBackBow'));

  // --- 2. Medieval Armored Plate Tassets over Royal Crimson Battle Skirt (中古世紀分片板甲裙甲＋緋紅戰裙!) ---
  const skirtPivot = new THREE.Group();
  skirtPivot.position.set(0, 3.4 * V, -0.8 * VB);
  skirtPivot.rotation.x = 0.08;
  pelvisPivot.add(skirtPivot);

  const skb = new VoxelBuilder(VB);
  for (let y = 0; y >= -16; y--) {
    const t = -y / 16;
    const baseRx = 6.6 + Math.pow(t, 0.92) * 7.4;
    const baseRz = 5.4 + Math.pow(t, 0.92) * 6.8;
    const steps = 64;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wave = Math.sin(a * 8);
      const foldAmp = 0.25 + t * 1.10;
      const rX = baseRx + wave * foldAmp;
      const rZ = baseRz + wave * foldAmp;
      const px = Math.round(Math.cos(a) * rX);
      const pz = Math.round(Math.sin(a) * rZ);

      // Upper 65%: Forged Steel Armored Tasset Plates (8 overlapping plates) with Gold Bottom Trim
      // Lower 35%: Royal Crimson Battle Surcoat Skirt peeking cleanly beneath the steel tassets!
      const isTassetPlate = (y >= -10) && (Math.abs(Math.sin(a * 4)) > 0.20);
      let col, matName;
      if (isTassetPlate) {
        if (y === -10 || y === 0) { col = PALETTE.goldTrim; matName = 'neon'; }
        else { col = wave > 0.1 ? PALETTE.clothWhite : PALETTE.clothFold; matName = 'armor'; }
      } else if (y <= -15) {
        col = PALETTE.goldTrim; matName = 'neon';
      } else {
        col = wave > 0.15 ? PALETTE.clothPinkLight : PALETTE.clothDark;
        matName = 'tulle';
      }
      skb.set(px, y, pz, col, matName);
    }
  }
  skirtPivot.add(skb.build(materials, 'fabricSkirt'));

  // --- 3. Articulated Clavicles (鎖骨) -> Deltoid Shoulders -> Upper Arm -> Distinct Elbow -> Forearm -> Wrist -> 5-Finger Hand! ---
  const buildFabricArm = (side) => {
    // Independent clavicle pivot mounted onto Upper-Thoracic Spine3 (follows the 3-joint S-curve spine!)
    const clav = new THREE.Group();
    clav.position.set(side * 2.4 * VB, 2.4 * VB, 1.2 * VB); // World-rel y=21.4*VB, z=+0.1*VB
    spine3Pivot.add(clav);

    const clb = new VoxelBuilder(VB);
    for (let cx = 0; cx <= 8; cx++) {
      const t = cx / 8;
      const x = side * cx;
      const y = Math.round(-t * 1.0);
      const z = Math.round(1.0 - t * 1.6);
      clb.set(x, y, z, t < 0.72 ? PALETTE.skin : PALETTE.skinShadow, 'matte');
      clb.set(x, y - 1, z, PALETTE.skin, 'matte');
      clb.set(x, y, z - 1, PALETTE.skinShadow, 'matte');
    }
    clav.add(clb.build(materials, `clavicle_${side > 0 ? 'R' : 'L'}`));

    // Shoulder / Upper Arm pivot tucked naturally into the sloping shoulder line (no detached ball bulge!)
    const arm = new THREE.Group();
    arm.position.set(side * 7.2 * VB, -1.6 * VB, -0.4 * VB);
    clav.add(arm);

    // Sleek, slim, downward-sloping sleeve & upper arm (matches sky-blue shoulder contour — zero ball bulge!)
    const ab = new VoxelBuilder(VB_U);
    addSculptedTube(ab, {
      yStart: Math.round(1.3 * BSUB), yEnd: Math.round(-12 * BSUB),
      rxFn: (ys) => {
        const y = ys / BSUB;
        if (y > 0) return 1.95 * Math.sqrt(Math.max(0, 1 - (y / 1.55) * (y / 1.55))) * BSUB;
        if (y >= -4.2) return (2.05 - (-y / 4.2) * 0.22) * BSUB; // Smooth slim taper (no spherical puff!)
        return (1.82 - ((-y - 4.2) / 7.8) * 0.30) * BSUB;
      },
      rzFn: (ys) => {
        const y = ys / BSUB;
        if (y > 0) return 1.95 * Math.sqrt(Math.max(0, 1 - (y / 1.55) * (y / 1.55))) * BSUB;
        if (y >= -4.2) return (2.05 - (-y / 4.2) * 0.22) * BSUB;
        return (1.82 - ((-y - 4.2) / 7.8) * 0.30) * BSUB;
      },
      colorFn: (xs, ys, zs) => {
        const x = xs / BSUB, y = ys / BSUB, z = zs / BSUB;
        if (y >= -4.8 && y <= -4.1) return PALETTE.clothPink;
        if (y > -4.1) return PALETTE.clothWhite;
        if (z > 1.1 && Math.abs(x) < 0.9) return PALETTE.clothPink;
        return (Math.abs(y + 8.0) < 0.5 || Math.abs(y + 11.0) < 0.5) ? PALETTE.clothDark : PALETTE.clothWhite;
      },
      matFn: (xs, ys, zs) => {
        const x = xs / BSUB, y = ys / BSUB, z = zs / BSUB;
        if ((y >= -4.8 && y <= -4.1) || (y <= -5.2 && z > 1.1 && Math.abs(x) < 0.9)) return 'neon';
        if (Math.abs(y + 8.0) < 0.5 || Math.abs(y + 11.0) < 0.5) return 'dark';
        return 'armor';
      },
    });
    // Flame Valkyrie Layered Winged Pauldrons (烈焰雙層戰甲肩甲!)
    ab.block([side * 1.4 * BSUB, 0.6 * BSUB, 0], [4.6 * BSUB, 2.4 * BSUB, 4.8 * BSUB], PALETTE.clothWhite, 'armor', [0, 0, -side * 0.28]);
    ab.block([side * 2.2 * BSUB, 1.6 * BSUB, 0], [4.2 * BSUB, 1.5 * BSUB, 4.2 * BSUB], PALETTE.clothDark, 'dark', [0, 0, -side * 0.42]);
    ab.block([side * 2.6 * BSUB, 2.1 * BSUB, 0], [3.4 * BSUB, 0.9 * BSUB, 2.4 * BSUB], PALETTE.goldTrim, 'armor', [0, 0, -side * 0.48]);
    ab.block([side * 2.1 * BSUB, -1.2 * BSUB, 0], [3.6 * BSUB, 2.0 * BSUB, 4.0 * BSUB], PALETTE.clothPink, 'neon', [0, 0, -side * 0.16]);
    arm.add(ab.build(materials, `fabricArmU_${side > 0 ? 'R' : 'L'}`));

    // Distinct Articulated Cyber Elbow Joint (ultra-fine VB_U grid!)
    const elbow = new THREE.Group();
    elbow.position.set(0, -12.2 * VB, 0);
    arm.add(elbow);

    const eb = new VoxelBuilder(VB_U);
    addSculptedTube(eb, {
      yStart: Math.round(1.0 * BSUB), yEnd: Math.round(-11 * BSUB),
      rxFn: (ys) => {
        const y = ys / BSUB;
        if (y >= 0) return 1.80 * BSUB;
        if (y <= -8.2 && y >= -10.2) return 2.25 * BSUB;
        return (1.68 - (-y / 11) * 0.32) * BSUB;
      },
      rzFn: (ys) => {
        const y = ys / BSUB;
        if (y >= 0) return 1.80 * BSUB;
        if (y <= -8.2 && y >= -10.2) return 2.25 * BSUB;
        return (1.68 - (-y / 11) * 0.32) * BSUB;
      },
      colorFn: (xs, ys, zs) => {
        const x = xs / BSUB, y = ys / BSUB, z = zs / BSUB;
        if (y >= -0.3) return z > 0.7 ? PALETTE.clothPink : PALETTE.clothDark;
        if (y <= -8.2 && y >= -10.2) return y >= -8.8 ? PALETTE.clothPink : PALETTE.clothWhite;
        if (z > 1.0 && Math.abs(x) < 0.85) return PALETTE.clothPink;
        return PALETTE.clothWhite;
      },
      matFn: (xs, ys, zs) => {
        const x = xs / BSUB, y = ys / BSUB, z = zs / BSUB;
        if ((y >= -0.3 && z > 0.7) || (y <= -8.2 && y >= -8.8) || (y < -0.3 && y > -8.2 && z > 1.0 && Math.abs(x) < 0.85)) return 'neon';
        if (y >= -0.3) return 'dark';
        return 'armor';
      },
    });
    // Blazing Martial Gauntlet Vambrace + Fiery Knuckle Shield (烈焰拳套護腕!)
    eb.block([side * 1.6 * BSUB, -6.4 * BSUB, 0.4 * BSUB], [1.8 * BSUB, 5.6 * BSUB, 3.6 * BSUB], PALETTE.clothDark, 'dark');
    eb.block([side * 2.1 * BSUB, -6.2 * BSUB, 0.5 * BSUB], [1.0 * BSUB, 4.6 * BSUB, 2.2 * BSUB], PALETTE.goldTrim, 'armor');
    eb.block([0, -9.2 * BSUB, 1.8 * BSUB], [3.8 * BSUB, 2.2 * BSUB, 1.4 * BSUB], PALETTE.clothPink, 'neon');
    elbow.add(eb.build(materials, `fabricArmL_${side > 0 ? 'R' : 'L'}`));

    // Articulated Wrist + Sculpted Palm + 5 Independent Fingers (手腕＋手掌＋五指!)
    const wrist = new THREE.Group();
    wrist.position.set(0, -11.4 * VB, 0);
    elbow.add(wrist);

    const VF_H = VB * 0.52; // Fine nano-voxel scale for palm & 5 delicate fingers!
    const hb = new VoxelBuilder(VF_H);
    hb.block([0, -1.8, 0], [4.2, 3.6, 1.9], PALETTE.skin, 'matte');
    hb.block([0, -0.3, 0], [3.6, 1.0, 1.8], PALETTE.skinShadow, 'matte');
    wrist.add(hb.build(materials, `handPalm_${side > 0 ? 'R' : 'L'}`));

    const fingers = [];
    const fSpecs = [
      { x: -1.55, len: 2.8 }, // Index
      { x: -0.52, len: 3.2 }, // Middle
      { x:  0.52, len: 3.0 }, // Ring
      { x:  1.52, len: 2.3 }, // Pinky
    ];
    for (let fi = 0; fi < fSpecs.length; fi++) {
      const sp = fSpecs[fi];
      const fBase = new THREE.Group();
      fBase.position.set(side * sp.x * VF_H, -3.5 * VF_H, 0);
      const fb1 = new VoxelBuilder(VF_H);
      fb1.block([0, -sp.len * 0.28, 0], [0.85, sp.len * 0.56, 0.85], PALETTE.skin, 'matte');
      fBase.add(fb1.build(materials, `fBase_${fi}`));

      const fTip = new THREE.Group();
      fTip.position.set(0, -sp.len * 0.56 * VF_H, 0);
      const fb2 = new VoxelBuilder(VF_H);
      fb2.block([0, -sp.len * 0.25, 0], [0.76, sp.len * 0.50, 0.76], PALETTE.skin, 'matte');
      fTip.add(fb2.build(materials, `fTip_${fi}`));
      fBase.add(fTip);
      wrist.add(fBase);
      fingers.push({ base: fBase, tip: fTip });
    }
    // Opposable Thumb
    const thumb = new THREE.Group();
    thumb.position.set(-side * 2.1 * VF_H, -1.6 * VF_H, 0.6 * VF_H);
    thumb.rotation.z = side * 0.55;
    const thb = new VoxelBuilder(VF_H);
    thb.block([0, -1.1, 0], [0.92, 2.2, 0.92], PALETTE.skin, 'matte');
    thumb.add(thb.build(materials, 'thumb'));
    wrist.add(thumb);

    return { clav, arm, elbow, wrist, fingers, thumb };
  };
  const armL = buildFabricArm(-1);
  const armR = buildFabricArm(1);

  // --- 4. Articulated 16-18yo Female Pelvis & S-Curve Legs (Hip sockets sit slightly forward of sacrum!) ---
  const buildFabricLeg = (side) => {
    const leg = new THREE.Group();
    leg.position.set(side * 5.6 * VB, 1.4 * V, 1.1 * VB);
    pelvisPivot.add(leg);

    const ub = new VoxelBuilder(VB);
    addSculptedTube(ub, {
      yStart: 0, yEnd: -17, // Cute petite anime idol thigh length (with fuller curve & Q-angle!)
      rxFn: (y) => 4.25 - (-y / 17) * 1.60 + Math.sin((-y / 17) * Math.PI) * 0.45,
      rzFn: (y) => 4.20 - (-y / 17) * 1.50 + Math.sin((-y / 17) * Math.PI) * 0.42,
      cxFn: (y) => -side * (-y / 17) * 1.25,
      czFn: (y) => (-y / 17) * 1.8,
      // True Just-Above-the-Knee Socks (襪口只在膝蓋上方一點點: y=-15/-16!)
      colorFn: (x, y) => {
        if (y > -15) return PALETTE.skin;          // Wide, clear bare thigh from skirt hem almost all the way to the knee!
        if (y === -15) return PALETTE.clothPink;   // Glowing pink top sock cuff just above the knee
        if (y === -16) return PALETTE.clothWhite;  // Crisp white stripe right above knee cap
        return PALETTE.clothDark;                  // Sleek dark over-the-knee sock
      },
      matFn: (x, y) => {
        if (y > -15) return 'matte';
        if (y === -15) return 'neon';
        if (y === -16) return 'armor';
        return 'dark';
      },
    });
    leg.add(ub.build(materials, `fabricThigh_${side > 0 ? 'R' : 'L'}`));

    // Distinct Articulated Cyber Knee Armor Joint (aligned cleanly to femur Q-angle!)
    const knee = new THREE.Group();
    knee.position.set(-side * 1.25 * VB, -17.6 * VB, 1.8 * VB);
    leg.add(knee);

    const lb = new VoxelBuilder(VB);
    addSculptedTube(lb, {
      yStart: 1, yEnd: -16, // Cute agile calf + cyber high-top boot length!
      rxFn: (y) => {
        if (y >= -1) return 2.65;
        const t = (-y - 1) / 15;
        const calf = Math.exp(-Math.pow((t - 0.34) / 0.24, 2)) * 0.88;
        const bootFlare = y <= -10.5 ? 0.50 : 0;
        return 2.45 - t * 0.62 + calf + bootFlare;
      },
      rzFn: (y) => {
        if (y >= -1) return 2.70;
        const t = (-y - 1) / 15;
        const calf = Math.exp(-Math.pow((t - 0.34) / 0.24, 2)) * 0.90;
        const bootFlare = y <= -10.5 ? 0.56 : 0;
        return 2.50 - t * 0.62 + calf + bootFlare;
      },
      cxFn: (y) => {
        if (y >= -1) return 0;
        const t = (-y - 1) / 15;
        return side * (Math.sin(t * Math.PI) * 0.62 + t * 0.30);
      },
      czFn: (y) => {
        if (y >= -1) return 0.25;
        const t = (-y - 1) / 15;
        return -t * 1.9 - Math.sin(t * Math.PI) * 0.58;
      },
      colorFn: (x, y, z) => {
        if (y >= -1 && y <= 1) return z > 1.2 ? PALETTE.clothDark : PALETTE.clothDarkFold;
        if (y === -11) return PALETTE.clothPink;
        if (y < -11) return PALETTE.clothWhite;
        return PALETTE.clothDark;
      },
      matFn: (x, y) => (y === -11 ? 'neon' : (y < -11 ? 'armor' : 'dark')),
    });
    // Flame Valkyrie Knee Shield & Gold-Trimmed Shin Greave (赤金護膝與烈焰脛甲!)
    lb.block([0, 0.4, 2.8], [3.0, 2.6, 1.4], PALETTE.goldTrim, 'armor');
    lb.block([0, 0.4, 3.3], [1.6, 1.5, 0.8], PALETTE.clothPink, 'neon');
    lb.block([0, -7.2, 2.7], [3.0, 6.2, 1.2], PALETTE.clothWhite, 'armor');
    lb.block([side * 2.6, -5.5, 0.4], [1.2, 6.5, 2.2], PALETTE.clothDark, 'dark');
    lb.block([side * 2.9, -2.5, 0.4], [0.9, 2.2, 1.6], PALETTE.goldTrim, 'armor');
    knee.add(lb.build(materials, `fabricShin_${side > 0 ? 'R' : 'L'}`));

    // Articulated Ankle + 2-Segment Cyber High-Top Boot
    const ankle = new THREE.Group();
    ankle.position.set(side * 0.30 * VB, -16.4 * VB, -1.9 * VB);
    knee.add(ankle);

    const heelB = new VoxelBuilder(VB);
    // Heel & mid-boot block (y = 0..-5)
    heelB.block([0, -1.8, 0.2], [4.6, 3.6, 4.8], PALETTE.clothWhite, 'armor');
    heelB.block([0, -4.1, 0.2], [4.9, 1.3, 5.2], PALETTE.clothDarkFold, 'dark');
    ankle.add(heelB.build(materials, `bootHeel_${side > 0 ? 'R' : 'L'}`));

    // Exact biomechanical heel-bottom contact probe (y = -4.75 * VB)
    const heelProbe = new THREE.Object3D();
    heelProbe.position.set(0, -4.75 * VB, -1.8 * VB);
    ankle.add(heelProbe);

    const toe = new THREE.Group();
    toe.position.set(0, -3.2 * VB, 2.6 * VB);
    const toeB = new VoxelBuilder(VB);
    // Articulated forefoot & rounded toe cap (bends naturally when walking or standing on tiptoe!)
    toeB.block([0, 0.4, 1.7], [4.5, 2.4, 3.8], PALETTE.clothWhite, 'armor');
    toeB.block([0, 1.2, 0.8], [3.6, 1.0, 1.6], PALETTE.clothPink, 'armor'); // Cute lace-up bow strap
    toeB.block([0, -0.9, 1.8], [4.8, 1.3, 4.1], PALETTE.clothDarkFold, 'dark');
    toe.add(toeB.build(materials, `bootToe_${side > 0 ? 'R' : 'L'}`));

    // Exact biomechanical forefoot/toe-bottom contact probe (y = -1.55 * VB)
    const toeProbe = new THREE.Object3D();
    toeProbe.position.set(0, -1.55 * VB, 3.2 * VB);
    toe.add(toeProbe);
    ankle.add(toe);

    return { leg, knee, ankle, toe, heelProbe, toeProbe };
  };
  const legL = buildFabricLeg(-1);
  const legR = buildFabricLeg(1);

  return { pelvisPivot, chestPivot, spine1Pivot, spine2Pivot, spine3Pivot, skirtPivot, backBowPivot, armL, armR, legL, legR };
}

function createXiaoMiFine() {
  const materials = createFineVoxelFabricMaterials();
  const root = new THREE.Group();
  root.name = 'XiaoMi_FineVoxelFabric';

  const body = new THREE.Group();
  root.add(body);

  const rig = buildVoxelFabricBody(materials);
  const HIP_Y = 39.5 * VB - 1.4 * V; // Cute petite idol leg height so boots sit cleanly on floor y=0!
  rig.pelvisPivot.position.set(0, HIP_Y, -0.6 * VB); // Sacrum sits slightly posterior to ankle plumb-line!
  body.add(rig.pelvisPivot);

  const head = buildVoxelHead(materials);
  head.headPivot.position.set(0, 4.2 * VB, 0.6 * VB);
  // Counter-scale Y by 1/0.86 so head stays 100% round & cute (scale 0.92) above the compact petite torso!
  head.headPivot.scale.set(0.92, 0.92 / 0.86, 0.92);
  rig.spine3Pivot.add(head.headPivot);

  root.scale.setScalar(1.32);

  let currentEye = 'open';
  function setEyeState(st) {
    if (st === currentEye) return;
    for (const [k, g] of Object.entries(head.eyeGroups)) g.visible = k === st;
    currentEye = st;
  }
  let currentMouth = 'smile';
  function setMouthState(st) {
    if (st === currentMouth) return;
    for (const [k, g] of Object.entries(head.mouthGroups)) g.visible = k === st;
    currentMouth = st;
  }

  function setExpr(mood) {
    if (mood === 'happy') {
      setEyeState('happy');
      setMouthState('happy');
    } else if (mood === 'angry') {
      setEyeState('angry');
      setMouthState('angry');
    } else if (mood === 'cry') {
      setEyeState('cry');
      setMouthState('cry');
    } else {
      setEyeState('open');
      setMouthState('smile');
    }
  }

  let currentHairStyle = 'twintails';
  function setHairStyle(style) {
    currentHairStyle = style;
    head.ponyL.visible = (style === 'twintails');
    head.ponyR.visible = (style === 'twintails');
    head.highPony.visible = (style === 'ponytail');
    head.longHairGroup.visible = (style === 'long');
    // In long-hair mode, hide short nape wisps since long strands flow from the nape
    for (const st of head.backHairStrands) st.piv.visible = (style !== 'long');
  }

  // === Real-Time Single / Dual / Tri-Color & Flowing Iridescent Hair Color Engine ===
  // Preserves all original anime strand shading & angel-ring highlights while re-tinting every hair mesh!
  const hairMeshCache = [];
  head.headCenter.updateMatrixWorld(true);
  const invHeadMat = new THREE.Matrix4().copy(head.headCenter.matrixWorld).invert();
  const _hv = new THREE.Vector3();
  const baseMainCol = new THREE.Color(PALETTE.hairMain);
  const baseMainLum = Math.max(0.08, 0.299 * baseMainCol.r + 0.587 * baseMainCol.g + 0.114 * baseMainCol.b);

  head.headCenter.traverse((obj) => {
    if (!obj.isMesh || obj.material !== materials.hair) return;
    const geo = obj.geometry;
    const posAttr = geo.attributes.position;
    const colAttr = geo.attributes.color;
    if (!posAttr || !colAttr) return;
    const count = posAttr.count;
    const shade = new Float32Array(count);
    const gradT = new Float32Array(count);
    const toHead = new THREE.Matrix4().multiplyMatrices(invHeadMat, obj.matrixWorld);
    for (let i = 0; i < count; i++) {
      const r = colAttr.getX(i), g = colAttr.getY(i), b = colAttr.getZ(i);
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      shade[i] = THREE.MathUtils.clamp(lum / baseMainLum, 0.42, 1.55);
      _hv.set(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i)).applyMatrix4(toHead);
      // Map headCenter Y (+0.62 crown -> -1.25 long hair tips) + subtle X balayage variation into [0..1]
      const rawT = (0.58 - _hv.y) / 1.72 + Math.sin(_hv.x * 9.0) * 0.04;
      gradT[i] = THREE.MathUtils.clamp(rawT, 0, 1);
    }
    hairMeshCache.push({ colAttr, shade, gradT, count });
  });

  const hairColorState = {
    mode: 'single', // 'single' | 'dual' | 'tri'
    c1: new THREE.Color(PALETTE.hairMain),
    c2: new THREE.Color('#ff6eb4'),
    c3: new THREE.Color('#7c5cff'),
    flow: false,
  };
  const _hcTmp = new THREE.Color();
  const _hc1 = new THREE.Color();
  const _hc2 = new THREE.Color();
  const _hc3 = new THREE.Color();

  function applyHairVertexColors(phaseShift = 0) {
    const mode = hairColorState.mode;
    _hc1.copy(hairColorState.c1);
    _hc2.copy(hairColorState.c2);
    _hc3.copy(hairColorState.c3);
    if (hairColorState.flow && phaseShift !== 0) {
      const shiftH = (phaseShift * 0.09) % 1.0;
      _hc1.offsetHSL(shiftH, 0, 0);
      _hc2.offsetHSL(shiftH, 0, 0);
      _hc3.offsetHSL(shiftH, 0, 0);
    }
    for (const item of hairMeshCache) {
      const { colAttr, shade, gradT, count } = item;
      const arr = colAttr.array;
      for (let i = 0; i < count; i++) {
        let t = gradT[i];
        if (hairColorState.flow && mode !== 'single') {
          t = 0.5 + 0.5 * Math.sin((t * Math.PI * 1.35 - phaseShift * 1.4));
        }
        if (mode === 'single') {
          _hcTmp.copy(_hc1);
        } else if (mode === 'dual') {
          const u = THREE.MathUtils.smoothstep(t, 0.12, 0.85);
          _hcTmp.copy(_hc1).lerp(_hc2, u);
        } else {
          if (t < 0.5) {
            _hcTmp.copy(_hc1).lerp(_hc2, THREE.MathUtils.smoothstep(t * 2, 0.05, 0.95));
          } else {
            _hcTmp.copy(_hc2).lerp(_hc3, THREE.MathUtils.smoothstep((t - 0.5) * 2, 0.05, 0.95));
          }
        }
        const sh = shade[i];
        const o = i * 3;
        arr[o]     = Math.min(1, _hcTmp.r * sh);
        arr[o + 1] = Math.min(1, _hcTmp.g * sh);
        arr[o + 2] = Math.min(1, _hcTmp.b * sh);
      }
      colAttr.needsUpdate = true;
    }
  }

  function setHairColorConfig(cfg = {}) {
    if (cfg.mode) hairColorState.mode = cfg.mode;
    if (cfg.c1) hairColorState.c1.set(cfg.c1);
    if (cfg.c2) hairColorState.c2.set(cfg.c2);
    if (cfg.c3) hairColorState.c3.set(cfg.c3);
    if (typeof cfg.flow === 'boolean') hairColorState.flow = cfg.flow;
    applyHairVertexColors(0);
  }

  return {
    root,
    body,
    ...rig,
    ...head,
    setEyeState,
    setMouthState,
    setExpr,
    setHairStyle,
    getHairStyle: () => currentHairStyle,
    setHairColor: (hex) => setHairColorConfig({ mode: 'single', c1: hex }),
    setHairColorConfig,
    updateHairColorFlow: (elapsed) => { if (hairColorState.flow) applyHairVertexColors(elapsed); },
  };
}

    return createXiaoMiFine;
  })();
  // === allies/block_tiger/character.js ===
  OM.createBlockTiger = (function(){
/*
 * Fine Micro-Voxel Block Tiger + Articulated 2-Bone Analytical Quadruped IK & Red Anatomical Skeleton
 * - High-detail micro-voxel tiger (voxel size S = 0.022m) with baked vertex-color tiger stripes,
 *   flush-on-surface fierce amber eyes with eyeliner & catchlights, triangular nose, articulated jaw,
 *   fluffy white cheek/chest ruffs, rounded black-rimmed ears, and hanging J-curve striped tail
 * - Built on our exact 5-joint feline forelimb & Z-hindlimb 2-Bone Analytical IK skeleton
 * - X-Ray Skeleton mode: voxel shell turns translucent revealing red joints, bones, ribcage & pelvis
 * MIT License — Copyright (c) 2026 Maksymilian Dendura
 */

const S = 0.022; // Fine micro-voxel unit (2.2cm per voxel -> crisp sculptural block tiger!)

// === 1. Fast Merged Vertex-Colored Micro-Voxel Mesh Builder (1 Draw Call per Body Part!) ===
class VoxelBuilder {
  constructor() {
    this.map = new Map();
  }
  set(x, y, z, hex) {
    const ix = Math.round(x), iy = Math.round(y), iz = Math.round(z);
    this.map.set(`${ix},${iy},${iz}`, hex);
  }
  del(x, y, z) {
    this.map.delete(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`);
  }
  has(x, y, z) {
    return this.map.has(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`);
  }
  fillEllipsoid(cx, cy, cz, rx, ry, rz, colorFn) {
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    const z0 = Math.floor(cz - rz), z1 = Math.ceil(cz + rz);
    for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / rx;
      for (let y = y0; y <= y1; y++) {
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy > 1.05) continue;
        for (let z = z0; z <= z1; z++) {
          const dz = (z - cz) / rz;
          if (dx * dx + dy * dy + dz * dz <= 1.0) {
            const col = typeof colorFn === 'function' ? colorFn(x, y, z, dx, dy, dz) : colorFn;
            if (col !== null && col !== undefined) this.set(x, y, z, col);
          }
        }
      }
    }
  }
  fillCapsule(ax, ay, az, bx, by, bz, rx, rz, colorFn) {
    const vx = bx - ax, vy = by - ay, vz = bz - az;
    const len2 = vx * vx + vy * vy + vz * vz || 1;
    const rMax = Math.max(rx, rz);
    const x0 = Math.floor(Math.min(ax, bx) - rMax - 1), x1 = Math.ceil(Math.max(ax, bx) + rMax + 1);
    const y0 = Math.floor(Math.min(ay, by) - rMax - 1), y1 = Math.ceil(Math.max(ay, by) + rMax + 1);
    const z0 = Math.floor(Math.min(az, bz) - rMax - 1), z1 = Math.ceil(Math.max(az, bz) + rMax + 1);
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        for (let z = z0; z <= z1; z++) {
          const t = THREE.MathUtils.clamp(((x - ax) * vx + (y - ay) * vy + (z - az) * vz) / len2, 0, 1);
          const px = ax + vx * t, py = ay + vy * t, pz = az + vz * t;
          const dx = (x - px) / rx;
          const dy = (y - py) / rMax;
          const dz = (z - pz) / rz;
          if (dx * dx + dy * dy + dz * dz <= 1.0) {
            const col = typeof colorFn === 'function' ? colorFn(x, y, z, t) : colorFn;
            if (col !== null && col !== undefined) this.set(x, y, z, col);
          }
        }
      }
    }
  }
  buildMesh(material, voxelSize = S) {
    const positions = [];
    const normals = [];
    const colors = [];
    const indices = [];
    const col = new THREE.Color();

    // Face definitions: dir [dx,dy,dz], 4 corners in CCW order looking from outside
    const faces = [
      { d: [ 1, 0, 0], c: [[1,0,1],[1,0,0],[1,1,0],[1,1,1]] },
      { d: [-1, 0, 0], c: [[0,0,0],[0,0,1],[0,1,1],[0,1,0]] },
      { d: [ 0, 1, 0], c: [[0,1,1],[1,1,1],[1,1,0],[0,1,0]] },
      { d: [ 0,-1, 0], c: [[0,0,0],[1,0,0],[1,0,1],[0,0,1]] },
      { d: [ 0, 0, 1], c: [[0,0,1],[1,0,1],[1,1,1],[0,1,1]] },
      { d: [ 0, 0,-1], c: [[1,0,0],[0,0,0],[0,1,0],[1,1,0]] },
    ];

    let vCount = 0;
    for (const [key, hex] of this.map.entries()) {
      const [ix, iy, iz] = key.split(',').map(Number);
      col.setHex(hex);
      for (const f of faces) {
        const [dx, dy, dz] = f.d;
        if (this.has(ix + dx, iy + dy, iz + dz)) continue; // internal face culling!
        for (const [cx, cy, cz] of f.c) {
          positions.push((ix + cx - 0.5) * voxelSize, (iy + cy - 0.5) * voxelSize, (iz + cz - 0.5) * voxelSize);
          normals.push(dx, dy, dz);
          colors.push(col.r, col.g, col.b);
        }
        indices.push(vCount, vCount + 1, vCount + 2, vCount, vCount + 2, vCount + 3);
        vCount += 4;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);

    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

// Tiger Voxel Color Palette
const C_ORANGE_DK = 0xc95e12;
const C_ORANGE    = 0xea8422;
const C_ORANGE_LT = 0xf4a03a;
const C_CREAM     = 0xfff4e4;
const C_CREAM_SH  = 0xeddcc4;
const C_STRIPE    = 0x1c120d;
const C_NOSE      = 0xd85c54;
const C_NOSE_DK   = 0x3b1a18;
const C_EAR_IN    = 0xf2a7ae;
const C_EAR_DEEP  = 0xc9707d;
const C_EYE_GOLD  = 0xffb319;
const C_EYE_PUPIL = 0x0d0907;
const C_WHITE     = 0xffffff;
const C_TONGUE    = 0xf06b82;
const C_MOUTH_IN  = 0x45141e;

// Procedural organic tiger stripe color function on torso/limbs
function tigerTorsoColor(x, y, z, dx, dy, dz) {
  if (dy < -0.52) return dy < -0.72 ? C_CREAM : C_CREAM_SH;
  // Wavy vertical tiger stripes wrapping from dorsal ridge downward
  const wave = Math.sin(z * 0.62 + Math.abs(x) * 0.14 + Math.sin(y * 0.35) * 0.9);
  if (dy > 0.78 && Math.abs(dx) < 0.18) return C_STRIPE; // dorsal ridge line
  if (wave > 0.62 && dy > -0.45) return C_STRIPE;
  if (dy > 0.45) return C_ORANGE_DK;
  return dy > -0.20 ? C_ORANGE : C_ORANGE_LT;
}

function tigerLimbColor(x, y, z, t) {
  const band = Math.sin(y * 0.85 + Math.sin(z * 0.35) * 0.55);
  if (band > 0.56) return C_STRIPE;
  return C_ORANGE;
}

// === 2. Main Fine Micro-Voxel Block Tiger Factory ===
function createBlockTiger() {
  const root = new THREE.Group();
  root.name = 'BlockTigerRoot';

  const voxelMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.04,
  });

  const shellMeshes = [];
  const addShell = (parent, mesh) => {
    parent.add(mesh);
    shellMeshes.push(mesh);
    return mesh;
  };

  // === 3. Internal Red Articulated Skeleton Overlay (Matches Bezier Tiger Studio!) ===
  const skelGroup = new THREE.Group();
  skelGroup.name = 'RedSkeletonOverlay';
  skelGroup.visible = false;
  root.add(skelGroup);

  const jointMat     = new THREE.MeshBasicMaterial({ color: 0xff1a3c, depthTest: false, transparent: true, opacity: 0.98 });
  const jointCoreMat = new THREE.MeshBasicMaterial({ color: 0xffc2cb, depthTest: false, transparent: true, opacity: 0.95 });
  const boneMat      = new THREE.MeshBasicMaterial({ color: 0xff2848, depthTest: false, transparent: true, opacity: 0.92 });
  const ribMat       = new THREE.MeshBasicMaterial({ color: 0xff3b5c, transparent: true, opacity: 0.45, depthTest: false });

  const jointNodes = [];
  const boneLinks = [];
  const jointGeo = new THREE.SphereGeometry(1, 14, 12);
  const boneGeo  = new THREE.CylinderGeometry(0.017, 0.017, 1, 8);

  function registerJoint(pivot, label, radius = 0.042) {
    const g = new THREE.Group();
    const o = new THREE.Mesh(jointGeo, jointMat);
    o.scale.setScalar(radius); o.renderOrder = 999;
    const c = new THREE.Mesh(jointGeo, jointCoreMat);
    c.scale.setScalar(radius * 0.42); c.renderOrder = 1000;
    g.add(o, c);
    skelGroup.add(g);
    jointNodes.push({ pivot, label, radius, mesh: g });
    return pivot;
  }
  function registerBone(aPivot, bPivot) {
    const m = new THREE.Mesh(boneGeo, boneMat);
    m.renderOrder = 998;
    skelGroup.add(m);
    boneLinks.push({ aPivot, bPivot, mesh: m });
  }

  // === 4. Articulated Quadruped Skeleton Hierarchy ===
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.72, 0.0);
  root.add(bodyPivot);

  const midSpine = new THREE.Group();
  bodyPivot.add(midSpine);
  registerJoint(midSpine, '中腰椎', 0.044);

  // 4-Segment Liquid-Cat Flexible Lumbar Spine (rearLumbar <- midSpine -> midLumbar -> frontLumbar -> chest!)
  const midLumbar = new THREE.Group();
  midLumbar.position.set(0, 0.013, 0.14);
  midSpine.add(midLumbar);
  registerJoint(midLumbar, '前中腰椎', 0.043);
  registerBone(midSpine, midLumbar);

  const frontLumbar = new THREE.Group();
  frontLumbar.position.set(0, 0.013, 0.14);
  midLumbar.add(frontLumbar);
  registerJoint(frontLumbar, '前腰椎', 0.044);
  registerBone(midLumbar, frontLumbar);

  // Chest / Thoracic Girdle (total resting offset from midSpine = (0, 0.04, 0.42))
  const chest = new THREE.Group();
  chest.position.set(0, 0.014, 0.14);
  frontLumbar.add(chest);
  registerJoint(chest, '胸椎', 0.050);
  registerBone(frontLumbar, chest);

  // Rear Lumbar -> Pelvis / Hip Girdle (total resting offset from midSpine = (0, 0.02, -0.40))
  const rearLumbar = new THREE.Group();
  rearLumbar.position.set(0, 0.01, -0.20);
  midSpine.add(rearLumbar);
  registerJoint(rearLumbar, '後腰椎', 0.044);
  registerBone(midSpine, rearLumbar);

  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.01, -0.20);
  rearLumbar.add(pelvis);
  registerJoint(pelvis, '骨盆', 0.048);
  registerBone(rearLumbar, pelvis);

  // Neck & Head
  const neckBase = new THREE.Group();
  neckBase.position.set(0, 0.03, 0.24);
  chest.add(neckBase);
  registerJoint(neckBase, '頸根', 0.044);
  registerBone(chest, neckBase);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.05, 0.20);
  neckBase.add(headPivot);
  registerJoint(headPivot, '頭骨', 0.048);
  registerBone(neckBase, headPivot);

  const snoutTip = new THREE.Group();
  snoutTip.position.set(0, -0.04, 0.34);
  headPivot.add(snoutTip);
  registerJoint(snoutTip, '吻端', 0.030);
  registerBone(headPivot, snoutTip);

  // === 5. MICRO-VOXEL TORSO (Overlapping Chest + Lumbar Waist + Pelvis -> Zero Gaps!) ===
  // A. Powerful Barrel Chest + Fluffy White Chest Ruff
  {
    const vb = new VoxelBuilder();
    vb.fillEllipsoid(0, -1, 1, 12.2, 12.6, 13.5, (x, y, z, dx, dy, dz) => {
      // Fluffy white chest mane on front-lower sternum
      if (z > 9 && y < 4 && Math.abs(x) < 7.5) return C_CREAM;
      if (z > 11 && y < 6 && Math.abs(x) < 5.5) return C_CREAM;
      return tigerTorsoColor(x, y, z, dx, dy, dz);
    });
    // Muscular withers crest on upper back
    vb.fillEllipsoid(0, 9.5, -1, 8.5, 4.5, 9.0, tigerTorsoColor);
    addShell(chest, vb.buildMesh(voxelMat));
  }

  // B. Ultra-Fine Micro-Voxel 4-Segment Supple Lumbar Waist (S_FINE = 0.0145m — 3.5x finer voxel density for silky liquid-cat bending!)
  const S_FINE = 0.0145;
  const FINE_K = S / S_FINE; // ~1.517x finer linear resolution!
  {
    const fineTorsoColor = (x, y, z, dx, dy, dz) => tigerTorsoColor(x / FINE_K, y / FINE_K, z / FINE_K, dx, dy, dz);
    const buildFineWaistSeg = (rx, ry, rz) => {
      const vb = new VoxelBuilder();
      vb.fillEllipsoid(0, 0.3 * FINE_K, 0, rx * FINE_K, ry * FINE_K, rz * FINE_K, fineTorsoColor);
      return vb.buildMesh(voxelMat, S_FINE);
    };
    addShell(rearLumbar,  buildFineWaistSeg(9.8,  10.3, 8.6));
    addShell(midSpine,    buildFineWaistSeg(8.9,  9.7,  8.4));
    addShell(midLumbar,   buildFineWaistSeg(9.1,  10.0, 8.0));
    addShell(frontLumbar, buildFineWaistSeg(10.2, 10.9, 8.2));
  }

  // C. Ultra-Fine Broad Muscular Pelvis / Haunches
  {
    const fineTorsoColor = (x, y, z, dx, dy, dz) => tigerTorsoColor(x / FINE_K, y / FINE_K, z / FINE_K, dx, dy, dz);
    const vb = new VoxelBuilder();
    vb.fillEllipsoid(0, -0.5 * FINE_K, -1 * FINE_K, 11.6 * FINE_K, 11.2 * FINE_K, 12.2 * FINE_K, fineTorsoColor);
    addShell(pelvis, vb.buildMesh(voxelMat, S_FINE));
  }

  // D. Ultra-Fine Thick Powerful Horizontal Tiger Neck
  {
    const vb = new VoxelBuilder();
    vb.fillCapsule(0, 0, -3 * FINE_K, 0, 2 * FINE_K, 10 * FINE_K, 8.4 * FINE_K, 8.6 * FINE_K, (x, y, z, t) => {
      const fy = y / FINE_K, fz = z / FINE_K, fx = x / FINE_K;
      if (fy < -4.2) return C_CREAM;
      const stripe = Math.sin(fz * 0.72 + Math.abs(fx) * 0.15);
      return stripe > 0.55 ? C_STRIPE : (fy > 4 ? C_ORANGE_DK : C_ORANGE);
    });
    addShell(neckBase, vb.buildMesh(voxelMat, S_FINE));
  }

  // Procedural 512x512 Authentic Panthera Tiger Eye Texture (Matches Real Tiger Close-Up: Full-Eye Luminous Golden-Chartreuse Iris, NO White Sclera Border, Dynamic Round Tiger Pupil & Smooth Canvas Blink!)
  const baseEyeCv = document.createElement('canvas');
  baseEyeCv.width = 512; baseEyeCv.height = 512;
  {
    const ctx = baseEyeCv.getContext('2d');
    const cx = 256, cy = 256;

    // 1. Deep jet-black tiger eye rim (real tigers show NO white sclera around the iris!)
    ctx.fillStyle = '#0d0907';
    ctx.fillRect(0, 0, 512, 512);

    // 2. Luminous pale golden-amber / yellow-jade full-eye tiger iris
    const irisGrad = ctx.createRadialGradient(cx, cy, 45, cx, cy, 232);
    irisGrad.addColorStop(0.00, '#cfc26c');
    irisGrad.addColorStop(0.42, '#e6dc86'); // bright pale golden-yellow-green heart!
    irisGrad.addColorStop(0.78, '#c2ad4e');
    irisGrad.addColorStop(0.92, '#4a3d18');
    irisGrad.addColorStop(1.00, '#0f0a06'); // crisp dark limbal ring
    ctx.fillStyle = irisGrad;
    ctx.beginPath(); ctx.arc(cx, cy, 232, 0, Math.PI * 2); ctx.fill();

    // 3. Delicate organic radial tiger iris fibers & subtle golden flecks
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const len0 = 56 + (i % 5) * 6;
      const len1 = 216 - (i % 3) * 8;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 250, 195, 0.36)' : (i % 3 === 1 ? 'rgba(110, 96, 36, 0.28)' : 'rgba(175, 165, 82, 0.25)');
      ctx.lineWidth = i % 4 === 0 ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * len0, Math.sin(a) * len0);
      ctx.lineTo(Math.cos(a) * len1, Math.sin(a) * len1);
      ctx.stroke();
    }
    ctx.restore();

    // 4. Soft upper brow shadow for authentic deep-set feline realism
    const topSh = ctx.createLinearGradient(0, 20, 0, 205);
    topSh.addColorStop(0, 'rgba(12, 8, 5, 0.62)');
    topSh.addColorStop(0.55, 'rgba(12, 8, 5, 0.18)');
    topSh.addColorStop(1, 'rgba(12, 8, 5, 0)');
    ctx.fillStyle = topSh;
    ctx.beginPath(); ctx.arc(cx, cy, 234, 0, Math.PI * 2); ctx.fill();
  }

  const liveEyeCv = document.createElement('canvas');
  liveEyeCv.width = 512; liveEyeCv.height = 512;
  const liveEyeCtx = liveEyeCv.getContext('2d');
  const cuteEyeTex = new THREE.CanvasTexture(liveEyeCv);
  cuteEyeTex.colorSpace = THREE.SRGBColorSpace;
  let lastPaintedLid = -1;
  let lastPaintedPupil = -1;

  function paintLiveEye(lidClose, pupilScale = 1.0) {
    const c = THREE.MathUtils.clamp(lidClose, 0, 1);
    const ps = THREE.MathUtils.clamp(pupilScale, 0.58, 1.48);
    if (Math.abs(c - lastPaintedLid) < 0.008 && Math.abs(ps - lastPaintedPupil) < 0.012) return;
    lastPaintedLid = c;
    lastPaintedPupil = ps;

    const cx = 256, cy = 256;
    liveEyeCtx.drawImage(baseEyeCv, 0, 0);

    // Authentic PERFECTLY ROUND Panthera tiger pupil with living attention dilation/contraction!
    const pR = 72 * ps;
    const ringGrad = liveEyeCtx.createRadialGradient(cx, cy, pR * 0.85, cx, cy, pR * 1.38);
    ringGrad.addColorStop(0, 'rgba(42, 34, 14, 0.72)');
    ringGrad.addColorStop(1, 'rgba(42, 34, 14, 0)');
    liveEyeCtx.fillStyle = ringGrad;
    liveEyeCtx.beginPath(); liveEyeCtx.arc(cx, cy, pR * 1.38, 0, Math.PI * 2); liveEyeCtx.fill();

    // Deep velvety pupil interior with subtle tapetum lucidum warmth
    const pFill = liveEyeCtx.createRadialGradient(cx, cy + pR * 0.35, pR * 0.08, cx, cy, pR);
    pFill.addColorStop(0.0, '#1c1810');
    pFill.addColorStop(0.45, '#080706');
    pFill.addColorStop(1.0, '#030202');
    liveEyeCtx.fillStyle = pFill;
    liveEyeCtx.beginPath(); liveEyeCtx.arc(cx, cy, pR, 0, Math.PI * 2); liveEyeCtx.fill();

    // ✨ SOUL LIGHT at the bottom of the pupil (luminous warm golden-white crescent + inner soul spark -> brings the tiger's soul alive!)
    const soulY = cy + pR * 0.56;
    const soulGlow = liveEyeCtx.createRadialGradient(cx, soulY, 2, cx, soulY, pR * 0.62);
    soulGlow.addColorStop(0.00, 'rgba(255, 252, 225, 0.92)');
    soulGlow.addColorStop(0.32, 'rgba(255, 224, 118, 0.62)');
    soulGlow.addColorStop(0.70, 'rgba(220, 195, 78, 0.18)');
    soulGlow.addColorStop(1.00, 'rgba(220, 195, 78, 0)');
    liveEyeCtx.fillStyle = soulGlow;
    liveEyeCtx.beginPath(); liveEyeCtx.arc(cx, cy, pR * 0.96, 0, Math.PI * 2); liveEyeCtx.fill();

    // Crisp bright soul-spark dot right at the lower rim of the pupil
    liveEyeCtx.fillStyle = 'rgba(255, 254, 240, 0.95)';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx + 4, cy + pR * 0.62, Math.max(8, pR * 0.22), Math.max(5, pR * 0.12), 0.12, 0, Math.PI * 2); liveEyeCtx.fill();

    // Natural glossy sky-window reflection & crisp upper catchlight!
    liveEyeCtx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx - 50, cy - 66, 30, 19, -0.35, 0, Math.PI * 2); liveEyeCtx.fill();
    liveEyeCtx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    liveEyeCtx.beginPath(); liveEyeCtx.arc(cx + 48, cy + 52, 11, 0, Math.PI * 2); liveEyeCtx.fill();
    liveEyeCtx.fillStyle = 'rgba(240, 248, 255, 0.30)';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx + 12, cy - 108, 44, 12, 0.15, 0, Math.PI * 2); liveEyeCtx.fill();

    if (c > 0.01) {
      const upperY = c * 348;
      const lowerY = 512 - c * 176;
      const archLift = 42 * (1 - c * 0.65);

      const shGrad = liveEyeCtx.createLinearGradient(0, upperY - 10, 0, upperY + 52);
      shGrad.addColorStop(0, 'rgba(28, 12, 5, 0.52)');
      shGrad.addColorStop(1, 'rgba(28, 12, 5, 0)');
      liveEyeCtx.fillStyle = shGrad;
      liveEyeCtx.fillRect(0, upperY - 10, 512, 62);

      const lidGrad = liveEyeCtx.createLinearGradient(0, 0, 0, Math.max(10, upperY));
      lidGrad.addColorStop(0, '#c95e12');
      lidGrad.addColorStop(0.85, '#ea8422');
      lidGrad.addColorStop(1, '#d97218');
      liveEyeCtx.fillStyle = lidGrad;
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(0, 0);
      liveEyeCtx.lineTo(512, 0);
      liveEyeCtx.lineTo(512, upperY + archLift * 0.35);
      liveEyeCtx.quadraticCurveTo(256, upperY - archLift, 0, upperY + archLift * 0.35);
      liveEyeCtx.closePath();
      liveEyeCtx.fill();

      liveEyeCtx.fillStyle = '#f2b878';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(0, 512);
      liveEyeCtx.lineTo(512, 512);
      liveEyeCtx.lineTo(512, lowerY - 14 * c);
      liveEyeCtx.quadraticCurveTo(256, lowerY + 26 * (1 - c * 0.5), 0, lowerY - 14 * c);
      liveEyeCtx.closePath();
      liveEyeCtx.fill();

      liveEyeCtx.strokeStyle = '#1c120d';
      liveEyeCtx.lineWidth = 14;
      liveEyeCtx.lineCap = 'round';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(16, upperY + archLift * 0.32);
      liveEyeCtx.quadraticCurveTo(256, upperY - archLift, 496, upperY + archLift * 0.32);
      liveEyeCtx.stroke();
    }
    cuteEyeTex.needsUpdate = true;
  }
  paintLiveEye(0, 1.0);

  const cuteEyeMat = new THREE.MeshStandardMaterial({
    map: cuteEyeTex,
    roughness: 0.08,
    metalness: 0.05,
  });

  // === 6. CRISP MICRO-VOXEL TIGER HEAD (Living Blinking Eyes, Glance Pupils, Continuous Stripes, Openable Jaw!) ===
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.095, 0.11);
  headPivot.add(jawPivot);
  const eyeLidMeshes = [];
  const eyePupilGroups = [];
  {
    const vb = new VoxelBuilder();

    // 1) Broad Regal Tiger Cranium with Continuous Baked Surface Stripes (ZERO polka-dots!)
    vb.fillEllipsoid(0, 2, 1, 11.2, 9.8, 10.6, (x, y, z, dx, dy, dz) => {
      const ax = Math.abs(x);
      if (y < -2.8 && ax > 3.5) return C_CREAM;
      if (ax > 5.5 && z > -2 && z < 10) {
        const curveY = y - (10 - z) * 0.14;
        if (Math.abs(curveY - 4.8) < 0.75 || Math.abs(curveY - 1.6) < 0.75 || Math.abs(curveY + 1.5) < 0.70) {
          return C_STRIPE;
        }
      }
      if (dy > 0.68 && z >= 2 && z <= 10) {
        if (ax <= 0.6 && z >= 3 && z <= 9) return C_STRIPE;
        if (ax <= 4.2 && (Math.abs(z - 9) < 0.7 || Math.abs(z - 6) < 0.7 || Math.abs(z - 3) < 0.7)) return C_STRIPE;
      }
      if (dy > 0.58) return C_ORANGE_DK;
      return C_ORANGE;
    });

    // 2) Smooth Noble Tapered Snout Bridge protruding forward cleanly to z = +15
    vb.fillEllipsoid(0, -0.8, 10.2, 5.2, 4.4, 5.8, (x, y, z) => {
      if (y < -1.8 && z > 10) return C_CREAM;
      return C_ORANGE_LT;
    });

    // 3) Plump White Whisker Pads + Subtle Whisker Dots + Wide White Cheek Ruffs
    for (const s of [-1, 1]) {
      vb.fillEllipsoid(s * 3.0, -3.0, 12.2, 3.4, 2.5, 3.4, C_CREAM);
      vb.set(s * 5, -2, 14, C_STRIPE);
      vb.set(s * 4, -3, 15, C_STRIPE);
      vb.set(s * 5, -4, 14, C_STRIPE);

      vb.fillEllipsoid(s * 10.2, -3.0, 0.5, 3.4, 4.8, 4.4, (x, y, z) => {
        if (Math.abs(y + 1.5) < 0.65 && z > 1 && z < 4) return C_STRIPE;
        return C_CREAM;
      });
      vb.fillEllipsoid(s * 8.8, -5.8, 0.0, 3.4, 2.8, 3.6, C_CREAM);

      // 4) RECESSED FRONT-HEMISPHERE GLOSSY 3D CUTE FELINE EYES (Carved Deep Voxel Socket + Front-Half Only Glossy Dome -> ZERO Goldfish Bulge & ZERO Back-Half Poke!)
      const ez = 11;
      for (let ex = 3; ex <= 7; ex++) vb.set(s * ex, 0, ez, C_CREAM); // soft cream under-eye highlight
      vb.set(s * 3, 6, ez, C_CREAM); vb.set(s * 4, 6, ez, C_CREAM); vb.set(s * 5, 6, ez, C_CREAM);
      for (let ex = 3; ex <= 7; ex++) vb.set(s * ex, 5, ez, C_STRIPE); // soft upper lash frame
      vb.set(s * 2, 4, ez, C_STRIPE);
      vb.set(s * 8, 4, ez, C_STRIPE);
      vb.set(s * 8, 3, ez, C_STRIPE);
      for (let ex = 3; ex <= 7; ex++) vb.set(s * ex, 1, ez, C_STRIPE); // lower rim
      vb.set(s * 2, 3, ez, C_STRIPE);
      vb.set(s * 2, 2, ez, C_STRIPE);
      // Carve a deep recessed dark socket cavity so the 3D eyeball nests flush INSIDE the tiger's face!
      for (let ex = 3; ex <= 7; ex++) {
        for (let ey = 2; ey <= 4; ey++) {
          vb.del(s * ex, ey, ez);
          vb.set(s * ex, ey, ez - 1, C_STRIPE);
        }
      }

      // Recessed 3D Eye Socket (nested deep inside cranium so cornea barely curves past the brow!)
      const eyeSocket = new THREE.Group();
      eyeSocket.position.set(s * 4.9 * S, 3.0 * S, (ez - 0.55) * S);
      eyeSocket.rotation.y = s * 0.24;
      headPivot.add(eyeSocket);

      const eyeBall = new THREE.Group();
      eyeSocket.add(eyeBall);

      // Single Sleek Front-Hemisphere Eyeball with Planar-Front UVs mapped to the 512x512 Pixar Eye Texture (ZERO Z-fighting!)
      const eyeGeo = new THREE.SphereGeometry(0.050, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.50);
      eyeGeo.rotateX(Math.PI * 0.5); // orient hemisphere pole toward +Z (front only!)
      const posAttr = eyeGeo.attributes.position;
      const uvAttr = eyeGeo.attributes.uv;
      for (let vi = 0; vi < posAttr.count; vi++) {
        const vx = posAttr.getX(vi) / 0.050;
        const vy = posAttr.getY(vi) / 0.050;
        uvAttr.setXY(vi, 0.5 + vx * 0.48, 0.5 + vy * 0.48);
      }
      uvAttr.needsUpdate = true;
      const eyeMesh = new THREE.Mesh(eyeGeo, cuteEyeMat);
      eyeMesh.scale.set(1.04, 0.96, 0.44);
      addShell(eyeBall, eyeMesh);

      eyePupilGroups.push({ group: eyeBall });

      // Eyelids are painted directly onto cuteEyeTex for 100% flush, natural curved feline blinking!

      // 5) Rounded Black-Rimmed Tiger Ears (Pink inner hollow + White back spot!)
      vb.fillEllipsoid(s * 8.4, 10.6, -0.5, 3.4, 3.6, 2.0, (x, y, z) => {
        if (z < -1.1) {
          if (Math.hypot(x - s * 8.4, y - 10.8) < 1.5) return C_CREAM;
          return C_STRIPE;
        }
        if (z > 0.5 && Math.hypot(x - s * 8.4, y - 10.2) < 2.0) {
          return Math.hypot(x - s * 8.4, y - 10.0) < 1.2 ? C_EAR_DEEP : C_EAR_IN;
        }
        if (y > 12.8) return C_STRIPE;
        return C_ORANGE;
      });
    }

    // 6) Sculpted Triangular Tiger Nose (Terracotta-Pink + Dark Nostrils + Vertical Philtrum!)
    for (let x = -2; x <= 2; x++) vb.set(x, -1, 16, C_NOSE);
    for (let x = -1; x <= 1; x++) vb.set(x, -2, 16, C_NOSE);
    vb.set(0, -3, 16, C_NOSE_DK);
    vb.set(-2, -2, 16, C_NOSE_DK);
    vb.set( 2, -2, 16, C_NOSE_DK);
    vb.set(0, -4, 15, C_STRIPE);

    // 7) Smooth Painted Interior Mouth Cavity (NO chunky blocks inside mouth — rich red upper palate, throat & lower jaw bed!)
    addShell(headPivot, vb.buildMesh(voxelMat));

    const mouthRedMat  = new THREE.MeshStandardMaterial({ color: 0xa81f33, roughness: 0.55, metalness: 0.02 });
    const mouthDeepMat = new THREE.MeshStandardMaterial({ color: 0x6b1020, roughness: 0.65, metalness: 0.02 });
    const gumPinkMat   = new THREE.MeshStandardMaterial({ color: 0xd9465c, roughness: 0.45, metalness: 0.03 });
    const toothMat     = new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.20, metalness: 0.05 });

    // Smooth painted red upper palate + deep crimson throat dome
    const upperPalate = new THREE.Mesh(new THREE.SphereGeometry(0.086, 20, 14), mouthRedMat);
    upperPalate.scale.set(0.95, 0.42, 1.05);
    upperPalate.position.set(0, -0.098, 0.215);
    addShell(headPivot, upperPalate);

    const throatBack = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), mouthDeepMat);
    throatBack.scale.set(0.90, 0.72, 0.75);
    throatBack.position.set(0, -0.112, 0.155);
    addShell(headPivot, throatBack);

    // Cute Smooth 3D Upper Fangs + 4 Tiny Front Incisors (clearly visible against the red mouth!)
    for (const s of [-1, 1]) {
      const upperFang = new THREE.Mesh(new THREE.ConeGeometry(0.0115, 0.034, 10), toothMat);
      upperFang.rotation.x = Math.PI;
      upperFang.position.set(s * 0.048, -0.118, 0.278);
      addShell(headPivot, upperFang);
    }
    for (const ix of [-0.026, -0.009, 0.009, 0.026]) {
      const incisor = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 8), toothMat);
      incisor.scale.set(0.85, 1.18, 0.72);
      incisor.position.set(ix, -0.108, 0.288);
      addShell(headPivot, incisor);
    }

    // Articulated Lower Jaw (Clean cream chin exterior + smooth painted RED lower mouth bed!)
    const jvb = new VoxelBuilder();
    jvb.fillEllipsoid(0, -1.2, 4.5, 3.8, 1.8, 4.8, (x, y, z) => {
      if (y >= -0.2 && Math.abs(x) < 3.0 && z > 0.5 && z < 8.0) return 0xa81f33;
      return C_CREAM;
    });
    addShell(jawPivot, jvb.buildMesh(voxelMat));

    // Smooth painted red lower jaw interior floor & rose gum rim (matches upper palate!)
    const lowerMouthBed = new THREE.Mesh(new THREE.SphereGeometry(0.078, 20, 14), mouthRedMat);
    lowerMouthBed.scale.set(0.92, 0.32, 1.18);
    lowerMouthBed.position.set(0, 0.004, 0.102);
    addShell(jawPivot, lowerMouthBed);

    const lowerGumRim = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.010, 8, 18, Math.PI), gumPinkMat);
    lowerGumRim.rotation.x = Math.PI * 0.5;
    lowerGumRim.position.set(0, 0.010, 0.125);
    addShell(jawPivot, lowerGumRim);

    // Cute Lower Fangs + 4 Tiny Lower Incisors seated cleanly IN FRONT of the pink tongue!
    for (const s of [-1, 1]) {
      const lowerFang = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.028, 10), toothMat);
      lowerFang.position.set(s * 0.044, 0.024, 0.162);
      addShell(jawPivot, lowerFang);
    }
    for (const ix of [-0.024, -0.008, 0.008, 0.024]) {
      const lInc = new THREE.Mesh(new THREE.SphereGeometry(0.0076, 10, 8), toothMat);
      lInc.scale.set(0.85, 1.12, 0.70);
      lInc.position.set(ix, 0.020, 0.172);
      addShell(jawPivot, lInc);
    }
  }

  // Cute Glossy Rounded 3D Pink Cat Tongue (rests neatly behind the lower teeth, extends out when licking!)
  const tonguePivot = new THREE.Group();
  tonguePivot.position.set(0, 0.018, 0.082);
  jawPivot.add(tonguePivot);
  {
    const tongueMat = new THREE.MeshStandardMaterial({ color: 0xf46b84, roughness: 0.26, metalness: 0.04 });
    const tBody = new THREE.Mesh(new THREE.SphereGeometry(0.042, 18, 12), tongueMat);
    tBody.scale.set(0.84, 0.30, 1.28);
    tBody.position.set(0, 0, 0.018);
    addShell(tonguePivot, tBody);

    const tTip = new THREE.Mesh(new THREE.SphereGeometry(0.030, 16, 12), tongueMat);
    tTip.scale.set(0.88, 0.24, 0.96);
    tTip.position.set(0, 0.002, 0.056);
    addShell(tonguePivot, tTip);
  }
  tonguePivot.visible = false;

  // === 7. 5-JOINT FELINE FORELEGS (Backward-Slanted Scapula -> Shoulder -> Elbow -> Wrist -> PawPad -> ToeTip!) ===
  function buildForeleg(sideSign, tag) {
    const scapula = new THREE.Group();
    scapula.position.set(sideSign * 0.175, 0.145, -0.05);
    chest.add(scapula);
    registerJoint(scapula, `${tag}肩胛`, 0.036);
    registerBone(chest, scapula);

    const shoulder = new THREE.Group();
    shoulder.position.set(sideSign * 0.065, -0.175, 0.18);
    scapula.add(shoulder);
    registerJoint(shoulder, `${tag}肩`, 0.040);
    registerBone(scapula, shoulder);

    // Muscular Voxel Upper Arm (Humerus: sweeps back & down from shoulder to elbow!)
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 2, 0, sideSign * 1.1, -11.5, -6.8, 5.2, 5.8, tigerLimbColor);
      addShell(shoulder, vb.buildMesh(voxelMat));
    }

    const elbow = new THREE.Group();
    elbow.position.set(sideSign * 0.025, -0.25, -0.15);
    shoulder.add(elbow);
    registerJoint(elbow, `${tag}肘`, 0.036);
    registerBone(shoulder, elbow);

    // Sleek Voxel Forearm (Radius/Ulna: down & slightly forward to wrist)
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 1, 0, -sideSign * 1.3, -14.2, 3.2, 3.9, 4.2, tigerLimbColor);
      addShell(elbow, vb.buildMesh(voxelMat));
    }

    const wrist = new THREE.Group();
    wrist.position.set(-sideSign * 0.030, -0.31, 0.07);
    elbow.add(wrist);
    registerJoint(wrist, `${tag}腕`, 0.032);
    registerBone(elbow, wrist);

    // Voxel Metacarpal bridge
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 0.5, 0, 0, -5.8, 2.7, 3.1, 3.2, (x, y, z, t) => (t > 0.5 ? C_CREAM : C_ORANGE_LT));
      addShell(wrist, vb.buildMesh(voxelMat));
    }

    const pawPad = new THREE.Group();
    pawPad.position.set(0, -0.13, 0.06);
    wrist.add(pawPad);
    registerJoint(pawPad, `${tag}前掌心`, 0.028);
    registerBone(wrist, pawPad);

    const toeTip = new THREE.Group();
    toeTip.position.set(0, -0.01, 0.12);
    pawPad.add(toeTip);
    registerJoint(toeTip, `${tag}前趾`, 0.022);
    registerBone(pawPad, toeTip);

    // Broad Voxel Front Paw with 3 Sculpted Toes!
    {
      const vb = new VoxelBuilder();
      vb.fillEllipsoid(0, 0, 1.5, 4.1, 2.5, 4.8, C_CREAM);
      for (const tx of [-2.4, 0, 2.4]) {
        vb.fillEllipsoid(tx, -0.4, 5.2, 1.5, 1.6, 2.0, C_CREAM);
        vb.set(tx, -1, 7, C_STRIPE); // tiny dark claw tip accent
      }
      addShell(pawPad, vb.buildMesh(voxelMat));
    }

    return { scapula, shoulder, elbow, wrist, pawPad, toeTip, baseScapX: sideSign * 0.175 };
  }

  // === 8. 5-JOINT Z-SHAPED HINDLEGS (Hip -> Knee -> Hock -> PawPad -> ToeTip!) ===
  function buildHindleg(sideSign, tag) {
    const hip = new THREE.Group();
    hip.position.set(sideSign * 0.245, 0.02, -0.02);
    pelvis.add(hip);
    registerJoint(hip, `${tag}髖`, 0.042);
    registerBone(pelvis, hip);

    // Thick Muscular Voxel Thigh (Femur: angles forward-down to knee)
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 2, 0, sideSign * 1.7, -11.8, 5.4, 5.4, 6.8, tigerLimbColor);
      addShell(hip, vb.buildMesh(voxelMat));
    }

    const knee = new THREE.Group();
    knee.position.set(sideSign * 0.038, -0.26, 0.12);
    hip.add(knee);
    registerJoint(knee, `${tag}膝`, 0.036);
    registerBone(hip, knee);

    // Voxel Shin (Tibia: sweeps backward-down to hock)
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 1, 0, -sideSign * 1.9, -11.4, -7.2, 3.8, 4.4, tigerLimbColor);
      addShell(knee, vb.buildMesh(voxelMat));
    }

    const hock = new THREE.Group();
    hock.position.set(-sideSign * 0.042, -0.25, -0.16);
    knee.add(hock);
    registerJoint(hock, `${tag}飛節(踝)`, 0.034);
    registerBone(knee, hock);

    // Voxel Metatarsal (Hock down-forward to hind pawPad)
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 1, 0, 0, -10.0, 3.6, 3.0, 3.3, (x, y, z, t) => (t > 0.72 ? C_CREAM : tigerLimbColor(x, y, z, t)));
      addShell(hock, vb.buildMesh(voxelMat));
    }

    const pawPad = new THREE.Group();
    pawPad.position.set(0, -0.22, 0.08);
    hock.add(pawPad);
    registerJoint(pawPad, `${tag}後掌心`, 0.028);
    registerBone(hock, pawPad);

    const toeTip = new THREE.Group();
    toeTip.position.set(0, -0.01, 0.12);
    pawPad.add(toeTip);
    registerJoint(toeTip, `${tag}後趾`, 0.022);
    registerBone(pawPad, toeTip);

    // Broad Voxel Hind Paw with 3 Toes
    {
      const vb = new VoxelBuilder();
      vb.fillEllipsoid(0, 0, 1.5, 3.9, 2.4, 5.0, C_CREAM);
      for (const tx of [-2.2, 0, 2.2]) {
        vb.fillEllipsoid(tx, -0.4, 5.2, 1.4, 1.5, 2.0, C_CREAM);
        vb.set(tx, -1, 7, C_STRIPE);
      }
      addShell(pawPad, vb.buildMesh(voxelMat));
    }

    return { hip, knee, hock, pawPad, toeTip };
  }

  const legFL = buildForeleg( 1, '左前');
  const legFR = buildForeleg(-1, '右前');
  const legHL = buildHindleg( 1, '左後');
  const legHR = buildHindleg(-1, '右後');

  // === 9. 4-SEGMENT ARTICULATED HANGING J-CURVE VOXEL TAIL ===
  const tailSegs = [];
  let tailParent = pelvis;
  const tailOffsets = [
    [0, -0.02, -0.18],
    [0, -0.18, -0.16],
    [0, -0.22, -0.11],
    [0, -0.17, -0.12],
  ];
  const tailSegVecs = [
    [0, -8.2, -7.2],
    [0, -9.2, -6.2],
    [0, -6.4, -7.2],
    [0, -2.2, -8.4],
  ];
  for (let i = 0; i < 4; i++) {
    const tp = new THREE.Group();
    tp.position.set(...tailOffsets[i]);
    tailParent.add(tp);
    registerJoint(tp, `尾${i + 1}`, 0.026 - i * 0.002);
    registerBone(tailParent, tp);

    const vb = new VoxelBuilder();
    const [vx, vy, vz] = tailSegVecs[i];
    const r = 3.1 - i * 0.25;
    vb.fillCapsule(0, 0, 0, vx, vy, vz, r, r, (x, y, z, t) => {
      if (i === 3 && t > 0.35) return C_STRIPE; // solid black J-hook tail tip!
      return ((Math.floor(t * 3.5) + i) % 2 === 0) ? C_ORANGE : C_STRIPE;
    });
    addShell(tp, vb.buildMesh(voxelMat));

    tailSegs.push(tp);
    tailParent = tp;
  }
  const tailTip = new THREE.Group();
  tailTip.position.set(0, -0.048, -0.185);
  tailParent.add(tailTip);
  registerJoint(tailTip, '尾端', 0.020);
  registerBone(tailParent, tailTip);

  // === 10. Anatomical Red Ribcage & Pelvic Arch (visible in X-Ray mode!) ===
  const skelRibGroup = new THREE.Group();
  skelRibGroup.visible = false;
  chest.add(skelRibGroup);
  for (let ri = 0; ri < 7; ri++) {
    const u = ri / 6;
    const rz = THREE.MathUtils.lerp(0.18, -0.34, u);
    const rx = THREE.MathUtils.lerp(0.19, 0.22, Math.sin(u * Math.PI)) * (1 - u * 0.18);
    const ry = THREE.MathUtils.lerp(0.20, 0.23, Math.sin(u * Math.PI)) * (1 - u * 0.16);
    for (const s of [-1, 1]) {
      const ribC = new THREE.CubicBezierCurve3(
        new THREE.Vector3(0, 0.04, rz),
        new THREE.Vector3(s * rx, 0.02, rz - 0.04),
        new THREE.Vector3(s * rx * 0.92, -ry * 0.85, rz - 0.06),
        new THREE.Vector3(s * rx * 0.25, -ry * 1.05, rz - 0.02)
      );
      const rm = new THREE.Mesh(new THREE.TubeGeometry(ribC, 10, 0.007, 5, false), ribMat);
      rm.renderOrder = 997;
      skelRibGroup.add(rm);
    }
  }
  const skelPelvisGroup = new THREE.Group();
  skelPelvisGroup.visible = false;
  pelvis.add(skelPelvisGroup);
  for (const s of [-1, 1]) {
    const pelC = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0.04, 0.08),
      new THREE.Vector3(s * 0.22, 0.02, -0.02),
      new THREE.Vector3(s * 0.14, -0.06, -0.14)
    );
    const pm = new THREE.Mesh(new THREE.TubeGeometry(pelC, 8, 0.009, 5, false), ribMat);
    pm.renderOrder = 997;
    skelPelvisGroup.add(pm);
  }

  // === 11. X-Ray Skeleton Visibility Controller ===
  let xrayEnabled = false;
  let shellOpacity = 1.0;

  function applyShellVisuals() {
    const effOpacity = xrayEnabled ? Math.min(shellOpacity, 0.16) : shellOpacity;
    const isTrans = effOpacity < 0.99;
    voxelMat.transparent = isTrans;
    voxelMat.opacity = effOpacity;
    voxelMat.depthWrite = !isTrans;
    voxelMat.needsUpdate = true;
    for (const mesh of shellMeshes) {
      mesh.visible = effOpacity > 0.01;
      mesh.castShadow = !isTrans;
    }
    skelGroup.visible = xrayEnabled;
    skelRibGroup.visible = xrayEnabled;
    skelPelvisGroup.visible = xrayEnabled;
  }

  function setSkeletonXRay(enabled, customOpacity = null) {
    xrayEnabled = Boolean(enabled);
    if (customOpacity !== null) shellOpacity = THREE.MathUtils.clamp(customOpacity, 0, 1);
    else shellOpacity = xrayEnabled ? 0.14 : 1.0;
    applyShellVisuals();
  }
  function setShellOpacity(op) {
    shellOpacity = THREE.MathUtils.clamp(op, 0, 1);
    applyShellVisuals();
  }

  const _invRoot = new THREE.Matrix4();
  const _pA = new THREE.Vector3();
  const _pB = new THREE.Vector3();
  const _mid = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _quat = new THREE.Quaternion();
  const localPos = (pivot, out = new THREE.Vector3()) => pivot.getWorldPosition(out).applyMatrix4(_invRoot);

  function syncSkeletonOverlay() {
    if (!skelGroup.visible) return;
    root.updateMatrixWorld(true);
    _invRoot.copy(root.matrixWorld).invert();
    for (const j of jointNodes) {
      localPos(j.pivot, _pA);
      j.mesh.position.copy(_pA);
    }
    for (const b of boneLinks) {
      localPos(b.aPivot, _pA);
      localPos(b.bPivot, _pB);
      _mid.addVectors(_pA, _pB).multiplyScalar(0.5);
      _dir.subVectors(_pB, _pA);
      const len = _dir.length();
      b.mesh.position.copy(_mid);
      b.mesh.scale.set(1, Math.max(0.001, len), 1);
      if (len > 0.0001) {
        _dir.divideScalar(len);
        _quat.setFromUnitVectors(_up, _dir);
        b.mesh.quaternion.copy(_quat);
      }
    }
  }

  // === 12. EXACT 2-BONE ANALYTICAL QUADRUPED IK + C1-CONTINUOUS PAW-ROLL GAIT ENGINE ===
  const FL_L1 = Math.hypot(0.25, 0.15), FL_A1_REST = Math.atan2(-0.15, 0.25);
  const FL_L2 = Math.hypot(0.31, 0.07), FL_A2_REST = Math.atan2(0.07, 0.31);
  const HL_L1 = Math.hypot(0.26, 0.12), HL_A1_REST = Math.atan2(0.12, 0.26);
  const HL_L2 = Math.hypot(0.25, 0.16), HL_A2_REST = Math.atan2(-0.16, 0.25);
  const PAW_PAD_H = 0.054;

  function evalFootCycle(phaseRad, stanceFrac, strideLen, stepH) {
    const u = (((phaseRad / (Math.PI * 2)) % 1) + 1) % 1;
    if (u < stanceFrac) {
      const s = u / stanceFrac;
      return { dz: THREE.MathUtils.lerp(strideLen * 0.5, -strideLen * 0.5, s), dy: 0, lift: 0, stanceU: s };
    }
    const sw = (u - stanceFrac) / (1 - stanceFrac);
    const se = sw * sw * (3 - 2 * sw);
    const lift = Math.sin(sw * Math.PI);
    return { dz: THREE.MathUtils.lerp(-strideLen * 0.5, strideLen * 0.5, se), dy: lift * stepH, lift, stanceU: -1 };
  }

  function solveForelegIK(leg, targetPawY, targetPawZ, lift, stanceU) {
    const scapRise = (lift === 0 && stanceU >= 0) ? Math.sin(stanceU * Math.PI) * 0.032 : 0;
    leg.scapula.position.set(leg.baseScapX, 0.145 + scapRise, -0.05);
    leg.scapula.rotation.x = THREE.MathUtils.clamp(-(targetPawZ - 0.44) * 0.24, -0.18, 0.18);
    leg.scapula.rotation.z = 0;

    root.updateMatrixWorld(true);
    _invRoot.copy(root.matrixWorld).invert();
    localPos(leg.shoulder, _pA);

    const wristTargetY = targetPawY + 0.125 + lift * 0.025;
    const wristTargetZ = targetPawZ - 0.055 - lift * 0.035;
    const dy = wristTargetY - _pA.y;
    const dz = wristTargetZ - _pA.z;
    const D = THREE.MathUtils.clamp(Math.hypot(dy, dz), Math.abs(FL_L1 - FL_L2) + 0.04, FL_L1 + FL_L2 - 0.015);

    const targetAng = Math.atan2(dz, -dy);
    const angA = Math.acos(THREE.MathUtils.clamp((FL_L1 * FL_L1 + D * D - FL_L2 * FL_L2) / (2 * FL_L1 * D), -1, 1));
    const angB = Math.acos(THREE.MathUtils.clamp((FL_L1 * FL_L1 + FL_L2 * FL_L2 - D * D) / (2 * FL_L1 * FL_L2), -1, 1));

    const a1 = targetAng - angA;
    const a2 = a1 + (Math.PI - angB);
    const parentPitch = bodyPivot.rotation.x + midSpine.rotation.x + midLumbar.rotation.x + frontLumbar.rotation.x + chest.rotation.x + leg.scapula.rotation.x;
    leg.shoulder.rotation.x = -(a1 - FL_A1_REST) - parentPitch;
    leg.elbow.rotation.x = -(a2 - a1) + (FL_A2_REST - FL_A1_REST);

    const forearmWorldPitch = parentPitch + leg.shoulder.rotation.x + leg.elbow.rotation.x;
    const liftSmooth = lift * lift * (3 - 2 * lift);
    const desiredWristWorld = THREE.MathUtils.lerp(-0.06, 0.42, liftSmooth);
    leg.wrist.rotation.x = desiredWristWorld - forearmWorldPitch;
    const wristWorldPitch = forearmWorldPitch + leg.wrist.rotation.x;
    leg.pawPad.rotation.x = THREE.MathUtils.lerp(-wristWorldPitch, 0.34, liftSmooth);
  }

  function solveHindlegIK(leg, targetPawY, targetPawZ, lift, stanceU) {
    root.updateMatrixWorld(true);
    _invRoot.copy(root.matrixWorld).invert();
    localPos(leg.hip, _pA);

    const hockTargetY = targetPawY + 0.215 + lift * 0.03;
    const hockTargetZ = targetPawZ - 0.095 - lift * 0.04;
    const dy = hockTargetY - _pA.y;
    const dz = hockTargetZ - _pA.z;
    const D = THREE.MathUtils.clamp(Math.hypot(dy, dz), Math.abs(HL_L1 - HL_L2) + 0.04, HL_L1 + HL_L2 - 0.015);

    const targetAng = Math.atan2(dz, -dy);
    const angA = Math.acos(THREE.MathUtils.clamp((HL_L1 * HL_L1 + D * D - HL_L2 * HL_L2) / (2 * HL_L1 * D), -1, 1));
    const angB = Math.acos(THREE.MathUtils.clamp((HL_L1 * HL_L1 + HL_L2 * HL_L2 - D * D) / (2 * HL_L1 * HL_L2), -1, 1));

    const a1 = targetAng + angA;
    const a2 = a1 - (Math.PI - angB);
    const parentPitch = bodyPivot.rotation.x + midSpine.rotation.x + rearLumbar.rotation.x + pelvis.rotation.x;
    leg.hip.rotation.x = -(a1 - HL_A1_REST) - parentPitch;
    leg.knee.rotation.x = -(a2 - a1) + (HL_A2_REST - HL_A1_REST);

    const shinWorldPitch = parentPitch + leg.hip.rotation.x + leg.knee.rotation.x;
    const liftSmooth = lift * lift * (3 - 2 * lift);
    const desiredHockWorld = THREE.MathUtils.lerp(0.04, -0.34, liftSmooth);
    leg.hock.rotation.x = desiredHockWorld - shinWorldPitch;
    const hockWorldPitch = shinWorldPitch + leg.hock.rotation.x;
    leg.pawPad.rotation.x = THREE.MathUtils.lerp(-hockWorldPitch, 0.30, liftSmooth);
  }

  // Living Animal State: Random Big-Cat Yawn + Natural Irregular Blinking + Eye Glances + Ribcage Breathing!
  let nextYawnAt = 6.5;
  let yawnStartAt = -99;
  const YAWN_DUR = 2.7;
  let nextBlinkAt = 2.4;
  let blinkStartAt = -99;

  function animate(t, mode = 'stalk') {
    bodyPivot.position.set(0, 0.72, 0);
    bodyPivot.rotation.set(0, 0, 0);
    midSpine.rotation.set(0, 0, 0);
    rearLumbar.rotation.set(0, 0, 0);
    midLumbar.rotation.set(0, 0, 0);
    frontLumbar.rotation.set(0, 0, 0);
    chest.rotation.set(0, 0, 0);
    pelvis.rotation.set(0, 0, 0);
    neckBase.rotation.set(0, 0, 0);
    headPivot.rotation.set(0, 0, 0);
    jawPivot.rotation.set(0, 0, 0);
    chest.scale.set(1, 1, 1);
    frontLumbar.scale.set(1, 1, 1);
    midLumbar.scale.set(1, 1, 1);
    rearLumbar.scale.set(1, 1, 1);
    midSpine.scale.set(1, 1, 1);

    for (const l of [legFL, legFR]) {
      l.scapula.position.set(l.baseScapX, 0.145, -0.05);
      l.scapula.rotation.set(0, 0, 0);
      l.shoulder.rotation.set(0, 0, 0);
      l.elbow.rotation.set(0, 0, 0);
      l.wrist.rotation.set(0, 0, 0);
      l.pawPad.rotation.set(0, 0, 0);
    }
    for (const l of [legHL, legHR]) {
      l.hip.rotation.set(0, 0, 0);
      l.knee.rotation.set(0, 0, 0);
      l.hock.rotation.set(0, 0, 0);
      l.pawPad.rotation.set(0, 0, 0);
    }
    tonguePivot.visible = false;
    tonguePivot.position.set(0, 0.008, 0.095);
    tonguePivot.rotation.set(0, 0, 0);
    tonguePivot.scale.set(1, 1, 1);
    let groomSquint = 0;

    const levelForePawFlat = (l, extra = 0) => {
      const cum = bodyPivot.rotation.x + midSpine.rotation.x + midLumbar.rotation.x + frontLumbar.rotation.x + chest.rotation.x
        + l.scapula.rotation.x + l.shoulder.rotation.x + l.elbow.rotation.x + l.wrist.rotation.x;
      l.pawPad.rotation.x = -cum + extra;
    };
    const levelHindPawFlat = (l, extra = 0) => {
      const cum = bodyPivot.rotation.x + midSpine.rotation.x + rearLumbar.rotation.x + pelvis.rotation.x
        + l.hip.rotation.x + l.knee.rotation.x + l.hock.rotation.x;
      l.pawPad.rotation.x = -cum + extra;
    };

    // Align front paw base directly beneath shoulder (z ≈ 0.54) so foreleg IK NEVER hits max-reach clamping!
    const FRONT_BASE_Z = 0.54;
    const HIND_BASE_Z  = -0.44;
    let usedIK = false;

    if (mode === 'idle') {
      usedIK = true;
      const breath = Math.sin(t * 2.0);
      bodyPivot.position.y = 0.72 + breath * 0.010;
      chest.rotation.x = breath * 0.018;
      neckBase.rotation.set(-0.06 + breath * 0.015, Math.sin(t * 0.65) * 0.16, 0);
      headPivot.rotation.set(0.06, Math.sin(t * 0.65 + 0.3) * 0.10, Math.sin(t * 0.5) * 0.04);
      jawPivot.rotation.x = 0.04 + Math.max(0, breath) * 0.03;

      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.04, 0, 0.5);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.04, 0, 0.5);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z - 0.03, 0, 0.5);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z + 0.03, 0, 0.5);

      tailSegs.forEach((tp, i) => {
        // Positive X rotation lifts tail PROUDLY UP & BACK behind the rump (never tucked between legs!)
        tp.rotation.set(i === 0 ? 0.35 : (i === 3 ? 0.25 : 0.08), Math.sin(t * 1.9 - i * 0.7) * (0.12 + i * 0.06), 0);
      });
    } else if (mode === 'stalk') {
      // 🐅 True Low-Slung Belly-Close-To-Ground Predator Stalk (Reference Image #2!)
      usedIK = true;
      const w = t * 2.9;
      bodyPivot.position.y = 0.52 + Math.sin(w * 2) * 0.008; // deep low crouch hugging the ground!
      bodyPivot.rotation.z = Math.sin(w) * 0.025;
      chest.rotation.y = Math.sin(w) * 0.09;
      pelvis.rotation.y = -Math.sin(w) * 0.10;
      chest.rotation.x = 0.05;
      neckBase.rotation.set(0.06, -Math.sin(w) * 0.06, 0);
      headPivot.rotation.set(-0.10, -Math.sin(w) * 0.04, 0);

      const fl = evalFootCycle(w, 0.66, 0.42, 0.08);
      const fr = evalFootCycle(w + Math.PI, 0.66, 0.42, 0.08);
      const hl = evalFootCycle(w + Math.PI * 0.5, 0.66, 0.42, 0.08);
      const hr = evalFootCycle(w + Math.PI * 1.5, 0.66, 0.42, 0.08);

      solveForelegIK(legFL, PAW_PAD_H + fl.dy, FRONT_BASE_Z + 0.06 + fl.dz, fl.lift, fl.stanceU);
      solveForelegIK(legFR, PAW_PAD_H + fr.dy, FRONT_BASE_Z + 0.06 + fr.dz, fr.lift, fr.stanceU);
      solveHindlegIK(legHL, PAW_PAD_H + hl.dy, HIND_BASE_Z - 0.04 + hl.dz, hl.lift, hl.stanceU);
      solveHindlegIK(legHR, PAW_PAD_H + hr.dy, HIND_BASE_Z - 0.04 + hr.dz, hr.lift, hr.stanceU);

      // Tail held low & streaming straight OUT behind for stalk balance (never tucked under!)
      tailSegs.forEach((tp, i) => {
        tp.rotation.set(i === 0 ? 0.58 : (i === 1 ? 0.22 : 0.12), Math.sin(w * 0.85 - i * 0.8) * (0.14 + i * 0.07), 0);
      });
    } else if (mode === 'trot') {
      usedIK = true;
      const w = t * 5.6;
      const springY = Math.abs(Math.sin(w)) * 0.042;
      bodyPivot.position.y = 0.72 + springY;
      chest.rotation.y = Math.sin(w) * 0.05;
      pelvis.rotation.y = -Math.sin(w) * 0.05;
      neckBase.rotation.set(-0.05 + Math.cos(w * 2) * 0.022, 0, 0);
      headPivot.rotation.set(0.05 - Math.cos(w * 2) * 0.022, 0, 0);

      const fl = evalFootCycle(w, 0.52, 0.48, 0.15);
      const fr = evalFootCycle(w + Math.PI, 0.52, 0.48, 0.15);
      const hr = evalFootCycle(w, 0.52, 0.48, 0.14);
      const hl = evalFootCycle(w + Math.PI, 0.52, 0.48, 0.14);

      solveForelegIK(legFL, PAW_PAD_H + fl.dy, FRONT_BASE_Z + fl.dz, fl.lift, fl.stanceU);
      solveForelegIK(legFR, PAW_PAD_H + fr.dy, FRONT_BASE_Z + fr.dz, fr.lift, fr.stanceU);
      solveHindlegIK(legHL, PAW_PAD_H + hl.dy, HIND_BASE_Z + hl.dz, hl.lift, hl.stanceU);
      solveHindlegIK(legHR, PAW_PAD_H + hr.dy, HIND_BASE_Z + hr.dz, hr.lift, hr.stanceU);

      // Tail streams proudly back & slightly up during trot!
      tailSegs.forEach((tp, i) => {
        tp.rotation.set(i === 0 ? 0.78 : (i === 1 ? 0.24 : 0.12), Math.sin(w - i * 0.55) * 0.12, 0);
      });
    } else if (mode === 'gallop') {
      // ⚡ 4-Phase Real Tiger Rotary Gallop (Img 1: Tight Cross-Under Gather -> Imgs 2&3: Asymmetric Power Drive -> Img 4: Horizontal Missile Stretch!)
      const u = ((t * 1.35) % 1 + 1) % 1; // 1.35 full strides per second
      // Seamless cyclic keyframes (index 0 === index 4 for 100% smooth wrap-around!)
      const gKeys = [
        // u,    by,   bz,    brx,   crx,   prx,   nrx,   hrx,   jaw,  flSh,  flEl,  flWr,  frSh,  frEl,  frWr,  hlHp,  hlKn,  hlHk,  hrHp,  hrKn,  hrHk,  t0
        [0.00, 0.70, -0.06,  0.14,  0.24, -0.28, -0.14,  0.04, 0.22,  0.62, -0.78,  0.42,  0.36, -1.02,  0.56, -0.82,  0.92, -0.68, -0.58,  1.05, -0.78, 0.72], // Img 1: Coiled Gather
        [0.25, 0.78,  0.04, -0.18, -0.08,  0.10,  0.06,  0.06, 0.34, -0.78, -0.14,  0.22,  0.14, -0.72,  0.38,  0.42, -0.08,  0.28,  0.72, -0.22,  0.42, 0.92], // Imgs 2&3: Asymmetric Reach
        [0.52, 0.92,  0.16,  0.02, -0.12,  0.14,  0.08, -0.02, 0.28, -0.94, -0.12,  0.18, -0.76, -0.16,  0.22,  1.02, -0.34,  0.56,  0.84, -0.26,  0.48, 1.18], // Img 4: Horizontal Missile!
        [0.78, 0.72,  0.02,  0.22,  0.14, -0.14, -0.10,  0.06, 0.16,  0.30, -0.48,  0.24, -0.12, -0.34,  0.18, -0.32,  0.68, -0.42, -0.08,  0.48, -0.24, 0.85], // Front-Strike Transition
        [1.00, 0.70, -0.06,  0.14,  0.24, -0.28, -0.14,  0.04, 0.22,  0.62, -0.78,  0.42,  0.36, -1.02,  0.56, -0.82,  0.92, -0.68, -0.58,  1.05, -0.78, 0.72], // Wrap to Img 1
      ];
      let k0 = gKeys[0], k1 = gKeys[1];
      for (let i = 0; i < gKeys.length - 1; i++) {
        if (u >= gKeys[i][0] && u <= gKeys[i + 1][0]) { k0 = gKeys[i]; k1 = gKeys[i + 1]; break; }
      }
      const segU = THREE.MathUtils.clamp((u - k0[0]) / Math.max(0.001, k1[0] - k0[0]), 0, 1);
      const e = segU * segU * (3 - 2 * segU);
      const G = (idx) => THREE.MathUtils.lerp(k0[idx], k1[idx], e);

      bodyPivot.position.set(0, G(1), G(2));
      bodyPivot.rotation.x = G(3);
      chest.rotation.x = G(4);
      pelvis.rotation.x = G(5);
      neckBase.rotation.x = G(6);
      headPivot.rotation.x = G(7);
      jawPivot.rotation.x = G(8);

      legFL.scapula.rotation.x = G(9) * 0.22; legFL.shoulder.rotation.x = G(9);  legFL.elbow.rotation.x = G(10); legFL.wrist.rotation.x = G(11); legFL.pawPad.rotation.x = 0.25;
      legFR.scapula.rotation.x = G(12) * 0.22; legFR.shoulder.rotation.x = G(12); legFR.elbow.rotation.x = G(13); legFR.wrist.rotation.x = G(14); legFR.pawPad.rotation.x = 0.25;
      legHL.hip.rotation.x = G(15); legHL.knee.rotation.x = G(16); legHL.hock.rotation.x = G(17); legHL.pawPad.rotation.x = 0.28;
      legHR.hip.rotation.x = G(18); legHR.knee.rotation.x = G(19); legHR.hock.rotation.x = G(20); legHR.pawPad.rotation.x = 0.28;

      tailSegs.forEach((tp, i) => {
        tp.rotation.set(i === 0 ? G(21) : 0.16, Math.sin(u * Math.PI * 2 - i * 0.6) * 0.08, 0);
      });
    } else if (mode === 'flip') {
      // 🌀 Authentic Marey (1894) Falling-Cat Righting Reflex & Arch-Back Landing!
      // Phase 1 (0.00–0.18): IK-locked coiled takeoff crouch
      // Phase 2 (0.18–0.70): High leap + two-stage longitudinal spine twist (front half leads, rear half whips around)
      // Phase 3 (0.70–1.00): Marey bottom-row landing (front-first touchdown -> high dorsal arch shock absorption -> all-4 IK spring cushion -> proud tail-up recovery!)
      const cyc = (t % 4.2) / 4.2;
      if (cyc < 0.18) {
        // Phase 1: IK-Locked Predator Launch Crouch (100% anatomical, zero joint inversion)
        const p = cyc / 0.18;
        const e = p * p * (3 - 2 * p);
        usedIK = true;
        bodyPivot.position.set(0, THREE.MathUtils.lerp(0.72, 0.56, e), -0.06 * e);
        bodyPivot.rotation.set(0.14 * e, 0, 0);
        chest.rotation.set(0.08 * e, 0, 0);
        pelvis.rotation.set(-0.06 * e, 0, 0);
        neckBase.rotation.set(-0.14 * e, 0, 0);
        headPivot.rotation.set(-0.08 * e, 0, 0);
        solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.04 * e, 0, 0.5);
        solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z + 0.04 * e, 0, 0.5);
        solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z - 0.04 * e, 0, 0.5);
        solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z - 0.04 * e, 0, 0.5);
        tailSegs.forEach((tp, i) => { tp.rotation.set(i === 0 ? 0.62 : 0.14, Math.sin(t * 9 - i * 0.6) * 0.14, 0); });
      } else if (cyc < 0.70) {
        // Phase 2: High Leap + Two-Stage Longitudinal Spine Twist (Marey Top Row!)
        const p = (cyc - 0.18) / 0.52; // 0..1 across airborne flight
        const arc = Math.sin(p * Math.PI);
        // Descend smoothly to y = 0.90 at p = 1.0 (ready for Marey front-first touchdown!)
        const baseY = THREE.MathUtils.lerp(0.58, 0.90, p * p * (3 - 2 * p));
        bodyPivot.position.set(0, baseY + arc * 1.18, -0.06 + Math.sin(p * Math.PI * 0.75) * 0.48);

        // Two-phase longitudinal Z-axis twist:
        // Front half (chest+head) twists 0 -> 2*PI EARLIER (u: 0.05 -> 0.68)
        // Rear half (pelvis) twists 0 -> 2*PI LATER (u: 0.24 -> 0.86) -> authentic cat-righting phase lag!
        const fU = THREE.MathUtils.clamp((p - 0.05) / 0.63, 0, 1);
        const rU = THREE.MathUtils.clamp((p - 0.24) / 0.62, 0, 1);
        const frontTwist = (fU * fU * (3 - 2 * fU)) * (Math.PI * 2);
        const rearTwist  = (rU * rU * (3 - 2 * rU)) * (Math.PI * 2);
        const twistLag   = frontTwist - rearTwist;

        const prepLand   = THREE.MathUtils.smoothstep(p, 0.72, 1.0);
        const midFlex    = Math.sin(p * Math.PI) * (1 - prepLand);

        // Pitch: nose up on launch, transitioning to Marey pre-landing downward reach
        bodyPivot.rotation.set(THREE.MathUtils.lerp(-0.42, 0.08, p * p * (3 - 2 * p)), 0, rearTwist);
        // Spine transitions smoothly across all 4 lumbar joints into Marey's PARACHUTE DORSAL ARCH!
        midLumbar.rotation.set(-0.04 * midFlex + 0.07 * prepLand, Math.sin(twistLag * 0.5) * 0.10, twistLag * 0.28);
        frontLumbar.rotation.set(-0.05 * midFlex + 0.08 * prepLand, Math.sin(twistLag * 0.5) * 0.12, twistLag * 0.34);
        chest.rotation.set(-0.09 * midFlex + 0.13 * prepLand, Math.sin(twistLag * 0.5) * 0.14, twistLag * 0.38);
        rearLumbar.rotation.set(0.08 * midFlex - 0.12 * prepLand, -Math.sin(twistLag * 0.5) * 0.10, 0);
        pelvis.rotation.set(0.12 * midFlex - 0.16 * prepLand, -Math.sin(twistLag * 0.5) * 0.14, 0);
        neckBase.rotation.set(0.10 * midFlex - 0.20 * prepLand, Math.sin(twistLag * 0.5) * 0.22, twistLag * 0.22);
        headPivot.rotation.set(0.06 * (1 - prepLand), 0, 0);
        jawPivot.rotation.x = 0.26 * arc * (1 - prepLand * 0.7);

        // Conservation of angular momentum limb choreography (100% anatomical elbows <= 0!)
        const frontTuck  = Math.sin(THREE.MathUtils.clamp((p - 0.04) / 0.44, 0, 1) * Math.PI);
        const rearTuck   = Math.sin(THREE.MathUtils.clamp((p - 0.34) / 0.46, 0, 1) * Math.PI);

        for (const l of [legFL, legFR]) {
          // Tuck tight during frontLead, then extend DOWN & slightly forward for Marey front-first touchdown!
          l.shoulder.rotation.x = THREE.MathUtils.lerp(-0.34, 0.62, frontTuck) * (1 - prepLand) + (-0.22) * prepLand;
          l.elbow.rotation.x    = THREE.MathUtils.lerp(-0.16, -1.42, frontTuck) * (1 - prepLand) + (-0.14) * prepLand;
          l.wrist.rotation.x    = THREE.MathUtils.lerp(0.12, 0.58, frontTuck) * (1 - prepLand) + (0.14) * prepLand;
          l.pawPad.rotation.x   = 0.28 * frontTuck + 0.08 * prepLand;
        }
        for (const l of [legHL, legHR]) {
          l.hip.rotation.x    = THREE.MathUtils.lerp(0.62, -0.88, rearTuck) * (1 - prepLand) + (-0.14) * prepLand;
          l.knee.rotation.x   = THREE.MathUtils.lerp(-0.18, 1.38, rearTuck) * (1 - prepLand) + (0.34) * prepLand;
          l.hock.rotation.x   = THREE.MathUtils.lerp(0.42, -0.96, rearTuck) * (1 - prepLand) + (-0.24) * prepLand;
          l.pawPad.rotation.x = 0.26 * rearTuck + 0.08 * prepLand;
        }
        // Tail spins as a biological gyroscope, then aligns behind for landing
        tailSegs.forEach((tp, i) => {
          const baseTailX = THREE.MathUtils.lerp(i === 0 ? 1.05 : 0.22, i === 0 ? 0.55 : 0.14, prepLand);
          tp.rotation.set(baseTailX, -Math.sin(p * Math.PI * 2 - i * 0.4) * 0.48 * (1 - prepLand), -twistLag * 0.25);
        });
      } else {
        // Phase 3: Iconic Marey (1894) Bottom-Row Cat Landing Sequence (100% Analytical 2-Bone IK — ZERO Fracture!)
        // - p: 0.00 -> 0.22: Front paws touch down FIRST while hind legs are still descending
        // - p: 0.22 -> 0.58: High DORSAL ARCH (拱背緩衝) + springy elastic dip (y: 0.90 -> 0.60) + scapula shock slide
        // - p: 0.58 -> 1.00: Tail whips STRAIGHT UP like a flagpole, spine relaxes into proud feline stance!
        const p = (cyc - 0.70) / 0.30;
        const frontContact = THREE.MathUtils.smoothstep(p, 0.00, 0.18); // Front paws plant FIRST!
        const hindContact  = THREE.MathUtils.smoothstep(p, 0.12, 0.36); // Hind paws plant a split-second later!
        const impactDip    = Math.sin(THREE.MathUtils.clamp((p - 0.08) / 0.56, 0, 1) * Math.PI); // Smooth spring dip
        const relax        = THREE.MathUtils.smoothstep(p, 0.58, 1.0);
        // Marey high dorsal arch peaks during touchdown & spring absorption, then relaxes smoothly
        const archAmt      = THREE.MathUtils.lerp(0.65, 1.0, impactDip) * (1 - relax);

        // Height: descends from 0.90 -> spring cushion 0.60 -> proud recovery 0.72
        const descendY = THREE.MathUtils.lerp(0.90, 0.72, frontContact);
        const bodyY = descendY - impactDip * 0.12;
        const bodyZ = THREE.MathUtils.lerp(0.28, 0.00, THREE.MathUtils.smoothstep(p, 0.0, 0.85));

        bodyPivot.position.set(0, bodyY, bodyZ);
        // Subtle nose-down on front-first impact, leveling out as hind paws plant
        bodyPivot.rotation.set(0.08 * (1 - hindContact) + 0.04 * impactDip * (1 - relax), 0, 0);
        // ICONIC MAREY DORSAL ARCH (chest pitches +, pelvis pitches - -> back arches HIGH upward like a leaf spring!)
        chest.rotation.set(0.36 * archAmt, 0, 0);
        pelvis.rotation.set(-0.38 * archAmt, 0, 0);
        // Head stays level & alert looking forward while spine arches!
        neckBase.rotation.set(-0.30 * archAmt, 0, 0);
        headPivot.rotation.set(-0.06 * archAmt, 0, 0);
        jawPivot.rotation.x = 0.06;

        // Scapulae slide UP slightly on front-paw impact to absorb vertical shock like a real feline!
        for (const l of [legFL, legFR]) {
          l.scapula.position.y = 0.145 + impactDip * 0.042;
        }

        // Exact 2-Bone Analytical IK for all 4 legs -> front reaches & plants FIRST, hind follows & plants!
        const flAirLift = (1 - frontContact) * 0.14;
        const frAirLift = (1 - THREE.MathUtils.smoothstep(p, 0.03, 0.21)) * 0.16;
        const hlAirLift = (1 - hindContact) * 0.22;
        const hrAirLift = (1 - THREE.MathUtils.smoothstep(p, 0.16, 0.40)) * 0.26;

        const frontReachZ = FRONT_BASE_Z + 0.10 * (1 - relax);
        const hindReachZ  = HIND_BASE_Z - 0.06 * (1 - relax);

        solveForelegIK(legFL, PAW_PAD_H + flAirLift, frontReachZ, flAirLift * 2.5, 0.5);
        solveForelegIK(legFR, PAW_PAD_H + frAirLift, frontReachZ - 0.03 * (1 - relax), frAirLift * 2.5, 0.5);
        solveHindlegIK(legHL, PAW_PAD_H + hlAirLift, hindReachZ, hlAirLift * 2.2, 0.5);
        solveHindlegIK(legHR, PAW_PAD_H + hrAirLift, hindReachZ + 0.03 * (1 - relax), hrAirLift * 2.2, 0.5);

        // Engage 2-point ground lock once all 4 paws have touched down (p >= 0.36)
        if (p >= 0.36) usedIK = true;

        // Marey Frames 17-19: Tail whips PROUDLY STRAIGHT UP like a flagpole on landing & holds high during recovery!
        const tailWhip = THREE.MathUtils.smoothstep(p, 0.22, 0.72);
        const tailBase = THREE.MathUtils.lerp(0.55, 1.38, tailWhip) - 0.28 * THREE.MathUtils.smoothstep(p, 0.85, 1.0);
        tailSegs.forEach((tp, i) => {
          const segPitch = i === 0 ? tailBase : (i === 1 ? 0.28 * tailWhip : 0.16 * tailWhip);
          tp.rotation.set(segPitch, Math.sin(t * 2.4 - i * 0.6) * 0.07, 0);
        });
      }
    } else if (mode === 'pounce') {
      // 🦁 Authentic Feline Pounce Sequence (Directly modeled on Reference Images #1 & #2 Frames ⑦ -> ⑩ -> ⑬ -> ①/⑯ -> ④!)
      // Zero joint inversion, IK-locked crouch & front-first arch-back touchdown!
      const cyc = (t % 3.4) / 3.4;
      if (cyc < 0.28) {
        // Stage 1 (Frame ⑦): Deep Coiled Gather with High Arched Back + Subtle Predator Wiggle (2-Bone IK!)
        const p = cyc / 0.28;
        const e = p * p * (3 - 2 * p);
        const wiggle = Math.sin(p * Math.PI * 5) * 0.065 * Math.sin(p * Math.PI);
        usedIK = true;
        bodyPivot.position.set(0, THREE.MathUtils.lerp(0.72, 0.56, e), -0.06 * e);
        bodyPivot.rotation.set(0.14 * e, 0, 0);
        chest.rotation.set(0.24 * e, 0, 0);
        pelvis.rotation.set(-0.26 * e, wiggle, 0);
        neckBase.rotation.set(-0.26 * e, -wiggle * 0.4, 0);
        headPivot.rotation.set(-0.08 * e, 0, 0);
        jawPivot.rotation.x = 0.08 * e;
        solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.02 * e, 0, 0.5);
        solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.02 * e, 0, 0.5);
        solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z + 0.12 * e, 0, 0.5);
        solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z + 0.08 * e, 0, 0.5);
        tailSegs.forEach((tp, i) => {
          tp.rotation.set(i === 0 ? THREE.MathUtils.lerp(0.55, 1.05, e) : 0.16, Math.sin(t * 8.5 - i * 0.6) * 0.16, 0);
        });
      } else if (cyc < 0.64) {
        // Stage 2 (Frames ⑩ -> ⑬): Explosive Hind-Leg Launch -> Full Horizontal Predator Pounce Stretch!
        const p = (cyc - 0.28) / 0.36; // 0..1 airborne leap
        const launch = THREE.MathUtils.smoothstep(p, 0.0, 0.42);
        const reach  = THREE.MathUtils.smoothstep(p, 0.30, 0.85);
        const arc    = Math.sin(p * Math.PI);
        bodyPivot.position.set(0, 0.62 + arc * 0.56, THREE.MathUtils.lerp(-0.06, 0.48, p * p * (3 - 2 * p)));
        bodyPivot.rotation.set(THREE.MathUtils.lerp(-0.36, 0.16, p), 0, 0);
        chest.rotation.set(THREE.MathUtils.lerp(0.10, -0.14, launch) + 0.28 * THREE.MathUtils.smoothstep(p, 0.72, 1.0), 0, 0);
        pelvis.rotation.set(THREE.MathUtils.lerp(-0.10, 0.18, launch) - 0.30 * THREE.MathUtils.smoothstep(p, 0.72, 1.0), 0, 0);
        neckBase.rotation.set(THREE.MathUtils.lerp(0.18, -0.10, reach), 0, 0);
        headPivot.rotation.set(THREE.MathUtils.lerp(0.14, 0.04, reach), 0, 0);
        jawPivot.rotation.x = 0.42 * arc;

        // Frame ⑩: front paws tucked neatly up under chest (+shoulder, -elbow), then Frame ⑬: reach FAR forward!
        for (const [l, off] of [[legFL, 0.04], [legFR, -0.04]]) {
          l.shoulder.rotation.x = THREE.MathUtils.lerp(0.28, -0.82, reach) + off;
          l.elbow.rotation.x    = THREE.MathUtils.lerp(-1.02, -0.14, reach);
          l.wrist.rotation.x    = THREE.MathUtils.lerp(0.42, 0.22, reach);
          l.pawPad.rotation.x   = 0.28 * arc;
        }
        // Hind legs thrust powerfully straight back in Frame ⑬, then begin tucking for Frame ①/⑯
        const hindTuck = THREE.MathUtils.smoothstep(p, 0.76, 1.0);
        for (const [l, off] of [[legHL, -0.04], [legHR, 0.04]]) {
          l.hip.rotation.x    = THREE.MathUtils.lerp(0.74, 0.94, reach) * (1 - hindTuck) + (-0.28) * hindTuck + off;
          l.knee.rotation.x   = THREE.MathUtils.lerp(-0.16, -0.26, reach) * (1 - hindTuck) + (0.68) * hindTuck;
          l.hock.rotation.x   = THREE.MathUtils.lerp(0.44, 0.52, reach) * (1 - hindTuck) + (-0.48) * hindTuck;
          l.pawPad.rotation.x = 0.28 * arc;
        }
        tailSegs.forEach((tp, i) => {
          tp.rotation.set(i === 0 ? THREE.MathUtils.lerp(0.95, 1.24, arc) : 0.16, Math.sin(t * 5 - i * 0.6) * 0.06, 0);
        });
      } else {
        // Stage 3 (Frames ①/⑯ -> ④ -> Stand): Front-First Touchdown with Rump High -> Pull-Through Arch -> Smooth IK Recovery!
        const p = (cyc - 0.64) / 0.36;
        const frontPlant = THREE.MathUtils.smoothstep(p, 0.0, 0.18);
        const hindPlant  = THREE.MathUtils.smoothstep(p, 0.16, 0.44);
        const dip        = Math.sin(THREE.MathUtils.clamp((p - 0.06) / 0.56, 0, 1) * Math.PI);
        const relax      = THREE.MathUtils.smoothstep(p, 0.58, 1.0);
        const archAmt    = THREE.MathUtils.lerp(0.60, 1.0, dip) * (1 - relax);

        bodyPivot.position.set(0, THREE.MathUtils.lerp(0.84, 0.72, frontPlant) - dip * 0.10, THREE.MathUtils.lerp(0.46, 0.0, THREE.MathUtils.smoothstep(p, 0.0, 0.92)));
        bodyPivot.rotation.set(0.18 * (1 - hindPlant) + 0.04 * dip * (1 - relax), 0, 0);
        chest.rotation.set(0.32 * archAmt, 0, 0);
        pelvis.rotation.set(-0.34 * archAmt, 0, 0);
        neckBase.rotation.set(-0.26 * archAmt, 0, 0);
        headPivot.rotation.set(-0.06 * archAmt, 0, 0);
        jawPivot.rotation.x = 0.06;

        for (const l of [legFL, legFR]) l.scapula.position.y = 0.145 + dip * 0.036;

        const flLift = (1 - frontPlant) * 0.10;
        const frLift = (1 - THREE.MathUtils.smoothstep(p, 0.03, 0.21)) * 0.12;
        const hlLift = (1 - hindPlant) * 0.26;
        const hrLift = (1 - THREE.MathUtils.smoothstep(p, 0.20, 0.48)) * 0.30;

        solveForelegIK(legFL, PAW_PAD_H + flLift, FRONT_BASE_Z + 0.16 * (1 - relax), flLift * 2.5, 0.5);
        solveForelegIK(legFR, PAW_PAD_H + frLift, FRONT_BASE_Z + 0.12 * (1 - relax), frLift * 2.5, 0.5);
        solveHindlegIK(legHL, PAW_PAD_H + hlLift, HIND_BASE_Z + 0.06 * (1 - relax), hlLift * 2.0, 0.5);
        solveHindlegIK(legHR, PAW_PAD_H + hrLift, HIND_BASE_Z + 0.02 * (1 - relax), hrLift * 2.0, 0.5);
        if (p >= 0.46) usedIK = true;

        tailSegs.forEach((tp, i) => {
          tp.rotation.set(i === 0 ? THREE.MathUtils.lerp(0.75, 1.15, dip) * (1 - relax) + 0.55 * relax : 0.16, Math.sin(t * 2.5 - i * 0.6) * 0.08, 0);
        });
      }
    } else if (mode === 'stand') {
      // 🐻 Upright Rear-Up Stand & High Boxing Swipes (Front limbs raised HIGH like pink sketch + Tail lifted OUT BEHIND for balance!)
      const sway = Math.sin(t * 2.2);
      const swipeL = Math.max(0, Math.sin(t * 4.2));
      const swipeR = Math.max(0, -Math.sin(t * 4.2));
      bodyPivot.position.set(0, 1.06 + Math.sin(t * 4.4) * 0.02, -0.10);
      bodyPivot.rotation.set(-1.16 + sway * 0.04, sway * 0.10, sway * 0.04);
      chest.rotation.set(0.14, (swipeL - swipeR) * 0.18, 0);
      pelvis.rotation.x = 0.20;
      neckBase.rotation.set(0.62, -sway * 0.08, 0);
      headPivot.rotation.set(0.42, 0, 0);
      jawPivot.rotation.x = 0.34 + (swipeL + swipeR) * 0.24;

      // Front limbs raised HIGH UP in front of chest/head (anatomical elbows <= 0 pointing down/back!)
      legFL.shoulder.rotation.set(-0.34 - swipeL * 0.42, 0, 0.20);
      legFL.elbow.rotation.set(-0.92 + swipeL * 0.56, 0, 0);
      legFL.wrist.rotation.set(0.32, 0, 0);
      legFL.pawPad.rotation.set(0.28, 0, 0);

      legFR.shoulder.rotation.set(-0.34 - swipeR * 0.42, 0, -0.20);
      legFR.elbow.rotation.set(-0.92 + swipeR * 0.56, 0, 0);
      legFR.wrist.rotation.set(0.32, 0, 0);
      legFR.pawPad.rotation.set(0.28, 0, 0);

      for (const [l, side] of [[legHL, 1], [legHR, -1]]) {
        l.hip.rotation.x = 0.72 + side * sway * 0.04;
        l.knee.rotation.x = 0.48;
        l.hock.rotation.x = -0.34;
        levelHindPawFlat(l);
      }
      // Tail lifts PROUDLY OUT BEHIND & UPWARD as an upright balance rudder (NEVER tucked between hind legs!)
      tailSegs.forEach((tp, i) => {
        tp.rotation.set(i === 0 ? 1.18 : (i === 1 ? 0.35 : 0.22), Math.sin(t * 2.8 - i * 0.6) * 0.12, 0);
      });
    } else if (mode === 'stretch') {
      // 🐱 Deep Cat Morning Stretch (Reference Image #5 left: chest dips low, paws stretched WAY forward, tail high question-mark!)
      usedIK = true;
      const sway = Math.sin(t * 1.4);
      bodyPivot.position.y = 0.56 + sway * 0.015;
      bodyPivot.rotation.x = 0.48;
      chest.rotation.x = -0.22;
      pelvis.rotation.x = -0.14;
      neckBase.rotation.set(-0.32, sway * 0.08, 0);
      headPivot.rotation.set(-0.20, 0, 0);
      jawPivot.rotation.x = 0.28 * (0.5 + 0.5 * Math.sin(t * 1.4));

      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.36, 0, 0.5);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z + 0.32, 0, 0.5);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z - 0.08, 0, 0.5);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z - 0.04, 0, 0.5);

      tailSegs.forEach((tp, i) => {
        tp.rotation.set(i === 0 ? 1.24 : (i === 1 ? 0.28 : 0.16), Math.sin(t * 1.8 - i * 0.6) * 0.10, 0);
      });
    } else if (mode === 'lookback') {
      // 👀 Graceful Turning-Back Look (Reference Image #3 「振り向く / TURNING BACK」 — 100% IK-locked paws, S-curve spine & high question-mark tail!)
      usedIK = true;
      const cyc = (t % 7.6) / 7.6;
      // Smoothly alternates looking over Left shoulder -> Center -> Right shoulder with poised gaze holds
      let lookDir = 0;
      if (cyc < 0.35) {
        lookDir = THREE.MathUtils.smoothstep(cyc, 0.04, 0.20) * (1 - THREE.MathUtils.smoothstep(cyc, 0.28, 0.35));
      } else if (cyc >= 0.48 && cyc < 0.88) {
        lookDir = -THREE.MathUtils.smoothstep(cyc, 0.50, 0.66) * (1 - THREE.MathUtils.smoothstep(cyc, 0.78, 0.88));
      }
      const breath = Math.sin(t * 1.8);
      bodyPivot.position.set(-lookDir * 0.035, 0.72 + breath * 0.008, 0);
      bodyPivot.rotation.set(-0.02, lookDir * 0.06, -lookDir * 0.03);
      rearLumbar.rotation.set(0.01, -lookDir * 0.10, 0);
      midSpine.rotation.set(0.01, lookDir * 0.14, 0);
      midLumbar.rotation.set(0, lookDir * 0.18, -lookDir * 0.015);
      frontLumbar.rotation.set(0, lookDir * 0.20, -lookDir * 0.015);
      chest.rotation.set(-0.03, lookDir * 0.24, -lookDir * 0.02);
      pelvis.rotation.set(0.02, -lookDir * 0.12, 0);
      // Neck & head turn gracefully over the shoulder (~120° total) with regal feline tilt!
      neckBase.rotation.set(-0.14, lookDir * 0.52, lookDir * 0.08);
      headPivot.rotation.set(0.10, lookDir * 0.42, -lookDir * 0.14);
      jawPivot.rotation.x = 0.02;

      // Graceful staggered stance paws (100% glued to floor via 2-Bone IK!)
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.08, 0, 0.5);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.05, 0, 0.5);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z - 0.04, 0, 0.5);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z + 0.05, 0, 0.5);

      // Iconic high graceful S-curve / question-mark tail swaying opposite the gaze!
      tailSegs.forEach((tp, i) => {
        const pitch = i === 0 ? 1.18 : (i === 1 ? 0.30 : (i === 2 ? -0.14 : -0.22));
        const yaw = -lookDir * (0.28 + i * 0.10) + Math.sin(t * 1.9 - i * 0.65) * 0.14;
        tp.rotation.set(pitch, yaw, 0);
      });
    } else if (mode === 'groom') {
      // 👅 Continuous Grounded Big-Cat Grooming Routine (Seated on rump + 2-Bone IK on ALL planted front legs + Tail Floor Guard -> ZERO Floating, ZERO Clipping!)
      const cyc = (t % 14.0) / 14.0;
      const lickWave = Math.sin(t * 7.8);
      const lickUp = 0.5 + 0.5 * lickWave;
      const lickBob = lickWave * 0.075;
      groomSquint = 0.72 + 0.14 * Math.sin(t * 2.1);

      // Base seated posture (rump & folded hind legs sit solidly on the floor!)
      bodyPivot.position.set(0, 0.50, -0.04);
      bodyPivot.rotation.set(-0.48, 0, 0);
      chest.rotation.set(0.14, 0, 0);
      pelvis.rotation.set(0.24, 0, 0);
      jawPivot.rotation.x = 0.10 + lickUp * 0.14;

      tonguePivot.visible = !xrayEnabled;
      tonguePivot.position.set(0, 0.018 + lickUp * 0.014, 0.108 + lickUp * 0.036);
      tonguePivot.rotation.set(0.10 - lickUp * 0.34, 0, 0);
      tonguePivot.scale.set(0.95, 0.90, 0.72 + lickUp * 0.38);

      // Seated folded hind legs (both rest flat on floor by default)
      for (const [l, side] of [[legHL, 1], [legHR, -1]]) {
        l.hip.rotation.set(-0.84, 0, side * 0.18);
        l.knee.rotation.set(1.42, 0, 0);
        l.hock.rotation.set(-1.08, 0, 0);
        levelHindPawFlat(l);
      }

      if (cyc < 0.25) {
        // Stage 1 (Photo #1): Seated, RIGHT front leg IK-glued to floor, LEFT front paw held horizontally IN FRONT of tongue!
        const p = cyc / 0.25;
        const w = THREE.MathUtils.smoothstep(p, 0.0, 0.16) * (1 - THREE.MathUtils.smoothstep(p, 0.84, 1.0));
        midLumbar.rotation.set(0.05 * w, 0.04 * w, 0);
        frontLumbar.rotation.set(0.06 * w, 0.05 * w, 0);
        chest.rotation.set(0.16, 0.06 * w, 0);
        neckBase.rotation.set(0.22 + 0.10 * w, 0.08 * w, -0.06 * w);
        headPivot.rotation.set(0.14 + 0.10 * w + lickBob * w, 0.06 * w, -0.14 * w);

        // Anchor seated height to right hind paw FIRST, then solve planted right front leg via 2-Bone IK!
        root.updateMatrixWorld(true);
        legHR.pawPad.getWorldPosition(_pA);
        bodyPivot.position.y -= (_pA.y - PAW_PAD_H);
        solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.12, 0, 0.5);

        // Lift left front paw cleanly IN FRONT of mouth (elbow outside cheek!)
        legFL.scapula.position.y = THREE.MathUtils.lerp(0.145, 0.205, w);
        legFL.scapula.rotation.set(-0.22 * w, 0, 0);
        legFL.shoulder.rotation.set(THREE.MathUtils.lerp(0.32, -0.72, w), 0, 0.18 * w);
        legFL.elbow.rotation.set(THREE.MathUtils.lerp(-0.18, -0.52 + lickUp * 0.10, w), -0.34 * w, 0);
        legFL.wrist.rotation.set(THREE.MathUtils.lerp(0.06, 0.34, w), 0, -0.18 * w);
        legFL.pawPad.rotation.set(0.22 * w, 0, 0);
      } else if (cyc < 0.48) {
        // Stage 2 (Photo #2): Wet-Paw Face Wash along OUTSIDE of cheek/eye while right front & hind legs stay IK-grounded!
        const p = (cyc - 0.25) / 0.23;
        const w = THREE.MathUtils.smoothstep(p, 0.0, 0.16) * (1 - THREE.MathUtils.smoothstep(p, 0.84, 1.0));
        const washWave = Math.sin(p * Math.PI * 4.0);
        midLumbar.rotation.set(0.04 * w, 0.06 * w, 0);
        frontLumbar.rotation.set(0.05 * w, 0.08 * w, 0);
        chest.rotation.set(0.16, 0.10 * w, 0);
        neckBase.rotation.set(0.18 + 0.08 * w, 0.14 * w, -0.10 * w);
        headPivot.rotation.set(0.14 + washWave * 0.06 * w, 0.14 * w, -0.26 * w + washWave * 0.06 * w);

        root.updateMatrixWorld(true);
        legHR.pawPad.getWorldPosition(_pA);
        bodyPivot.position.y -= (_pA.y - PAW_PAD_H);
        solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.12, 0, 0.5);

        legFL.scapula.position.y = THREE.MathUtils.lerp(0.145, 0.22, w);
        legFL.scapula.rotation.set(-0.28 * w, 0, 0);
        legFL.shoulder.rotation.set(THREE.MathUtils.lerp(0.32, -0.88 + washWave * 0.26, w), 0, 0.26 * w);
        legFL.elbow.rotation.set(THREE.MathUtils.lerp(-0.18, -0.76 + washWave * 0.18, w), -0.22 * w, 0);
        legFL.wrist.rotation.set(THREE.MathUtils.lerp(0.06, 0.42, w), 0, -0.12 * w);
        legFL.pawPad.rotation.set(0.26 * w, 0, 0);
      } else if (cyc < 0.74) {
        // Stage 3 (Photo #3): Deep Curled Liquid-Cat Flank/Chest Groom — BOTH front legs IK-glued flat on floor, rump grounded!
        const p = (cyc - 0.48) / 0.26;
        const w = THREE.MathUtils.smoothstep(p, 0.0, 0.18) * (1 - THREE.MathUtils.smoothstep(p, 0.82, 1.0));
        bodyPivot.position.set(0, THREE.MathUtils.lerp(0.50, 0.42, w), -0.04);
        bodyPivot.rotation.set(-0.48 + 0.20 * w, -0.18 * w, -0.06 * w);
        rearLumbar.rotation.set(0.06 * w, -0.24 * w, 0);
        midSpine.rotation.set(0.08 * w, 0.30 * w, -0.04 * w);
        midLumbar.rotation.set(0.10 * w, 0.38 * w, -0.04 * w);
        frontLumbar.rotation.set(0.12 * w, 0.42 * w, -0.04 * w);
        chest.rotation.set(0.18 + 0.08 * w, 0.46 * w, 0);
        neckBase.rotation.set(0.20 + 0.16 * w, 0.62 * w, 0.10 * w);
        headPivot.rotation.set(0.18 + 0.18 * w + lickBob * w, 0.36 * w, -0.14 * w);

        root.updateMatrixWorld(true);
        legHR.pawPad.getWorldPosition(_pA);
        bodyPivot.position.y -= (_pA.y - PAW_PAD_H);
        solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z - 0.10, 0, 0.5);
        solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.14, 0, 0.5);
      } else {
        // Stage 4 (Photo #4): Iconic "Cello Pose" — BOTH front legs IK-glued flat, rump grounded, LEFT hind leg splayed OUT & SKY-HIGH (ZERO back clipping!)
        const p = (cyc - 0.74) / 0.26;
        const w = THREE.MathUtils.smoothstep(p, 0.0, 0.20) * (1 - THREE.MathUtils.smoothstep(p, 0.80, 1.0));
        bodyPivot.rotation.set(-0.50 - 0.06 * w, 0, -0.08 * w);
        rearLumbar.rotation.set(-0.04 * w, -0.12 * w, 0);
        midSpine.rotation.set(0.08 * w, 0.14 * w, 0);
        midLumbar.rotation.set(0.10 * w, 0.18 * w, 0);
        frontLumbar.rotation.set(0.12 * w, 0.20 * w, 0);
        chest.rotation.set(0.14 + 0.18 * w, 0.20 * w, 0);
        neckBase.rotation.set(0.20 + 0.22 * w, 0.26 * w, 0.08 * w);
        headPivot.rotation.set(0.18 + 0.20 * w + lickBob * w, 0.16 * w, -0.08 * w);

        // Anchor rump/right hind paw on floor FIRST, then IK-glue BOTH front legs flat to floor!
        root.updateMatrixWorld(true);
        legHR.pawPad.getWorldPosition(_pA);
        bodyPivot.position.y -= (_pA.y - PAW_PAD_H);
        solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z - 0.10, 0, 0.5);
        solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.12, 0, 0.5);

        // Hoist Left Hind Leg OUTWARD (+0.95 Z) & UPWARD (-1.35 X) cleanly OUTSIDE the ribs toward the sky (Photo #4)!
        legHL.hip.rotation.set(THREE.MathUtils.lerp(-0.84, -1.35, w), 0.24 * w, THREE.MathUtils.lerp(0.18, 0.96, w));
        legHL.knee.rotation.set(THREE.MathUtils.lerp(1.42, 0.18, w), 0, 0);
        legHL.hock.rotation.set(THREE.MathUtils.lerp(-1.08, -0.12, w), 0, 0);
        legHL.pawPad.rotation.set(0.16 * w, 0, 0);
      }

      // Tail curls horizontally & slightly UPWARD beside the haunches (NEVER poking into the floor!)
      tailSegs.forEach((tp, i) => {
        tp.rotation.set(i === 0 ? 1.08 : (i === 1 ? 0.26 : 0.14), -0.52 - i * 0.22 + Math.sin(t * 1.6 - i * 0.5) * 0.06, 0);
      });
    } else if (mode === 'lie') {
      // 😴 Authentic Sphinx/Lying Tiger: Chest, elbows, forearms & folded hind legs ALL rest peacefully flat on the ground!
      const breath = Math.sin(t * 1.8);
      bodyPivot.position.set(0, 0.28 + breath * 0.006, 0);
      bodyPivot.rotation.x = -0.02;
      chest.rotation.x = 0.03;
      neckBase.rotation.set(-0.18, Math.sin(t * 0.6) * 0.18, 0);
      headPivot.rotation.set(0.16, Math.sin(t * 0.6 + 0.2) * 0.10, 0.03);

      for (const l of [legFL, legFR]) {
        l.shoulder.rotation.x = 0.16;
        l.elbow.rotation.x = -1.42;
        l.wrist.rotation.x = -0.08;
        levelForePawFlat(l);
      }
      // Hind legs: thighs splay slightly outward & folded hind paws rest 100% FLAT on the floor!
      for (const [l, side] of [[legHL, 1], [legHR, -1]]) {
        l.hip.rotation.set(-0.82, 0, side * 0.14);
        l.knee.rotation.x = 1.48;
        l.hock.rotation.x = -1.16;
        levelHindPawFlat(l);
      }
      // Tail sweeps OUTWARD & horizontally curled along the ground beside the haunches (positive X!)
      tailSegs.forEach((tp, i) => {
        tp.rotation.set(i === 0 ? 0.68 : 0.14, 0.45 + i * 0.20 + Math.sin(t * 1.6 - i * 0.5) * 0.05, 0);
      });
    } else if (mode === 'sit') {
      // 🪑 Adorable Randomized Sitting State Machine (Iconic "Uncle/Buddha Slouch Sit" + Curious Head-Tilt + Lucky-Cat Paw Wave + Sleepy Head-Nod + Quick Chest Lick!)
      const SLOT_DUR = 5.2;
      const slotIdx = Math.floor(t / SLOT_DUR);
      const slotU = (t % SLOT_DUR) / SLOT_DUR; // 0..1 within current random action
      // Deterministic pseudo-random choice per slot (starts with Buddha Slouch Sit on slot 0 so you see it right away!)
      const pickAction = (idx) => (idx === 0 ? 0 : Math.floor((Math.sin(idx * 12.9898 + 4.1414) * 43758.5453 % 1 + 1) % 1 * 5));
      const act = pickAction(slotIdx);
      const blend = THREE.MathUtils.smoothstep(slotU, 0.0, 0.16) * (1 - THREE.MathUtils.smoothstep(slotU, 0.84, 1.0));
      const breath = Math.sin(t * 2.0);
      const sideSign = (slotIdx % 2 === 0) ? 1 : -1;

      // Default cozy seated base (rump & folded hind legs on floor)
      bodyPivot.position.set(0, 0.50 + breath * 0.006, -0.04);
      bodyPivot.rotation.set(-0.48, 0, 0);
      chest.rotation.set(0.14, 0, 0);
      pelvis.rotation.set(0.24, 0, 0);
      neckBase.rotation.set(0.20, Math.sin(t * 0.8) * 0.12, 0);
      headPivot.rotation.set(0.10, Math.sin(t * 0.8 + 0.3) * 0.08, 0);
      jawPivot.rotation.x = 0.04;

      // Default seated hind legs
      for (const [l, s] of [[legHL, 1], [legHR, -1]]) {
        l.hip.rotation.set(-0.82, 0, s * 0.18);
        l.knee.rotation.set(1.38, 0, 0);
        l.hock.rotation.set(-1.02, 0, 0);
        levelHindPawFlat(l);
      }

      if (act === 0) {
        // 🧘 Action 0: ICONIC "UNCLE / BUDDHA SLOUCH SIT" (對照照片: 大叔佛系盤腿大肚坐 — 後腿大八字張開露白肚皮、微駝背慵懶看人!)
        bodyPivot.position.set(0, THREE.MathUtils.lerp(0.50, 0.42, blend) + breath * 0.006, -0.04);
        bodyPivot.rotation.set(THREE.MathUtils.lerp(-0.48, -0.78, blend), 0, -0.08 * blend);
        rearLumbar.rotation.set(0.10 * blend, 0, 0);
        midSpine.rotation.set(0.14 * blend, 0, 0);
        midLumbar.rotation.set(0.16 * blend, 0, 0);
        frontLumbar.rotation.set(0.14 * blend, 0, 0);
        chest.rotation.set(0.14 + 0.14 * blend, 0.06 * Math.sin(t * 0.9) * blend, 0);
        pelvis.rotation.set(0.24 + 0.18 * blend, 0, 0);
        neckBase.rotation.set(0.18 + 0.08 * blend, Math.sin(t * 0.7) * 0.14, 0);
        headPivot.rotation.set(0.08, Math.sin(t * 0.7 + 0.2) * 0.08, 0.08 * Math.sin(t * 0.5) * blend);

        // Splay BOTH hind legs wide FORWARD & OUTWARD showing off the fluffy white belly (just like the photo!)
        // Right hind leg splayed low forward; Left hind leg slightly propped up & cute!
        legHR.hip.rotation.set(THREE.MathUtils.lerp(-0.82, -1.08, blend), -0.18 * blend, THREE.MathUtils.lerp(-0.18, -0.58, blend));
        legHR.knee.rotation.set(THREE.MathUtils.lerp(1.38, 0.52, blend), 0, 0);
        legHR.hock.rotation.set(THREE.MathUtils.lerp(-1.02, -0.22, blend), 0, 0);
        legHR.pawPad.rotation.set(0.35 * blend, 0, 0);

        legHL.hip.rotation.set(THREE.MathUtils.lerp(-0.82, -1.28, blend), 0.22 * blend, THREE.MathUtils.lerp(0.18, 0.52, blend));
        legHL.knee.rotation.set(THREE.MathUtils.lerp(1.38, 0.88, blend), 0, 0);
        legHL.hock.rotation.set(THREE.MathUtils.lerp(-1.02, -0.32, blend), 0, 0);
        legHL.pawPad.rotation.set(0.45 * blend, 0, 0);

        // Anchor rump/hind paw on floor, then brace BOTH front paws out beside/between thighs via 2-Bone IK!
        root.updateMatrixWorld(true);
        legHR.pawPad.getWorldPosition(_pA);
        bodyPivot.position.y -= (_pA.y - PAW_PAD_H);
        solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.14, 0, 0.5);
        solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z - 0.10, 0, 0.5);
        legFR.shoulder.rotation.z = -0.24 * blend; // casual wide arm brace like the photo!
        legFL.shoulder.rotation.z = 0.08 * blend;
      } else if (act === 1) {
        // 🥺 Action 1: Curious Cute Head-Tilt (歪頭殺 — 好奇盯著你看!)
        const tilt = sideSign * 0.34 * blend;
        midLumbar.rotation.set(0, sideSign * 0.06 * blend, 0);
        chest.rotation.set(0.14, sideSign * 0.08 * blend, 0);
        neckBase.rotation.set(0.16, sideSign * 0.18 * blend, tilt * 0.35);
        headPivot.rotation.set(0.06, sideSign * 0.12 * blend, tilt);

        root.updateMatrixWorld(true);
        legHR.pawPad.getWorldPosition(_pA);
        bodyPivot.position.y -= (_pA.y - PAW_PAD_H);
        solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z - 0.10, 0, 0.5);
        solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.10, 0, 0.5);
      } else if (act === 2) {
        // 👋 Action 2: Lucky-Cat Paw Wave (招財虎揮揮白肉球!)
        const wave = Math.sin(slotU * Math.PI * 6.0) * blend;
        const wLeg = sideSign > 0 ? legFL : legFR;
        const sLeg = sideSign > 0 ? legFR : legFL;
        chest.rotation.set(0.12, -sideSign * 0.10 * blend, 0);
        neckBase.rotation.set(0.18, sideSign * 0.10 * blend, 0);
        headPivot.rotation.set(0.08, sideSign * 0.08 * blend, -sideSign * 0.16 * blend + wave * 0.06);

        root.updateMatrixWorld(true);
        legHR.pawPad.getWorldPosition(_pA);
        bodyPivot.position.y -= (_pA.y - PAW_PAD_H);
        solveForelegIK(sLeg, PAW_PAD_H, FRONT_BASE_Z - 0.10, 0, 0.5);

        wLeg.scapula.position.y = THREE.MathUtils.lerp(0.145, 0.20, blend);
        wLeg.shoulder.rotation.set(THREE.MathUtils.lerp(0.32, -0.68 + wave * 0.16, blend), 0, sideSign * 0.16 * blend);
        wLeg.elbow.rotation.set(THREE.MathUtils.lerp(-0.14, -0.58 + wave * 0.24, blend), 0, 0);
        wLeg.wrist.rotation.set(0.38 * blend + wave * 0.28, 0, 0);
        wLeg.pawPad.rotation.set(0.25 * blend, 0, 0);
      } else if (act === 3) {
        // 😪 Action 3: Sleepy Head-Nod (佛系點頭打瞌睡 -> 突然驚醒眨眨眼!)
        const nodPhase = THREE.MathUtils.clamp((slotU - 0.12) / 0.62, 0, 1);
        const droop = nodPhase < 0.78 ? Math.pow(nodPhase / 0.78, 1.3) : Math.max(0, 1 - (nodPhase - 0.78) / 0.12);
        const wakeJerk = (nodPhase > 0.76 && nodPhase < 0.90) ? Math.sin(((nodPhase - 0.76) / 0.14) * Math.PI) : 0;
        groomSquint = Math.max(groomSquint, droop * 0.88 * blend);
        midLumbar.rotation.set(0.08 * droop * blend, 0, 0);
        frontLumbar.rotation.set(0.10 * droop * blend, 0, 0);
        neckBase.rotation.set(0.20 + 0.28 * droop * blend - 0.16 * wakeJerk, 0, 0);
        headPivot.rotation.set(0.10 + 0.30 * droop * blend - 0.18 * wakeJerk, 0, 0.08 * droop * blend);

        root.updateMatrixWorld(true);
        legHR.pawPad.getWorldPosition(_pA);
        bodyPivot.position.y -= (_pA.y - PAW_PAD_H);
        solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z - 0.10, 0, 0.5);
        solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.10, 0, 0.5);
      } else {
        // 👅 Action 4: Quick Satisfied Chest-Mane Lick (坐著順口舔兩下蓬鬆白胸毛!)
        const lickUp = 0.5 + 0.5 * Math.sin(t * 7.5);
        groomSquint = Math.max(groomSquint, 0.72 * blend);
        frontLumbar.rotation.set(0.10 * blend, 0, 0);
        chest.rotation.set(0.14 + 0.10 * blend, 0, 0);
        neckBase.rotation.set(0.20 + 0.32 * blend, 0, 0);
        headPivot.rotation.set(0.10 + 0.28 * blend + (lickUp - 0.5) * 0.12 * blend, 0, 0);
        jawPivot.rotation.x = 0.08 + lickUp * 0.14 * blend;
        tonguePivot.visible = blend > 0.2 && !xrayEnabled;
        tonguePivot.position.set(0, 0.018 + lickUp * 0.012, 0.105 + lickUp * 0.035);
        tonguePivot.rotation.set(0.10 - lickUp * 0.32, 0, 0);
        tonguePivot.scale.set(0.95, 0.90, 0.70 + lickUp * 0.36);

        root.updateMatrixWorld(true);
        legHR.pawPad.getWorldPosition(_pA);
        bodyPivot.position.y -= (_pA.y - PAW_PAD_H);
        solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z - 0.10, 0, 0.5);
        solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.10, 0, 0.5);
      }

      tailSegs.forEach((tp, i) => {
        tp.rotation.set(i === 0 ? 1.05 : 0.20, 0.48 + i * 0.22 + Math.sin(t * 1.8 - i * 0.6) * 0.08, 0);
      });
    } else if (mode === 'roar') {
      usedIK = true;
      const pulse = Math.sin(t * 3.2);
      const roarAmt = 0.5 + 0.5 * pulse;
      bodyPivot.position.y = 0.72 + roarAmt * 0.03;
      chest.rotation.x = -0.08 * roarAmt;
      neckBase.rotation.set(-0.20 * roarAmt, Math.sin(t * 1.6) * 0.08, 0);
      headPivot.rotation.set(-0.14 * roarAmt, 0, Math.sin(t * 14.0) * 0.022 * roarAmt);
      jawPivot.rotation.x = 0.18 + roarAmt * 0.62;

      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.10 * roarAmt, 0, 0.5);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.04 * roarAmt, 0, 0.5);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z - 0.04 * roarAmt, 0, 0.5);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z, 0, 0.5);

      // Lashing raised tiger tail during roar (positive X!)
      tailSegs.forEach((tp, i) => {
        tp.rotation.set(i === 0 ? 0.85 : 0.18, Math.sin(t * 5.8 - i * 0.7) * (0.24 + i * 0.08), 0);
      });
    }

    // === Living Tiger Overlay: Smooth Ribcage Breathing + Random Big-Cat Yawn + Natural Blink & Eye Glances! ===
    // 1) Calm Deep Feline Ribcage Breathing (always visible & organic, never jittery!)
    const breathRate = (mode === 'gallop' || mode === 'trot') ? 3.2 : 1.85;
    const breathWave = Math.pow(0.5 + 0.5 * Math.sin(t * breathRate), 1.35);
    const breathAmp = (mode === 'idle' || mode === 'lie' || mode === 'sit') ? 1.0 : 0.65;
    chest.scale.set(1 + breathWave * 0.036 * breathAmp, 1 + breathWave * 0.042 * breathAmp, 1 + breathWave * 0.014 * breathAmp);
    midSpine.scale.set(1 + breathWave * 0.024 * breathAmp, 1 + breathWave * 0.030 * breathAmp, 1);

    // 2) Random Authentic Big-Cat Yawn (every ~9-14s in calm modes: wide jaw open, head tilt back, peaceful eye squint!)
    const canYawn = (mode === 'idle' || mode === 'lie' || mode === 'sit' || mode === 'stalk' || mode === 'stretch');
    if (canYawn && t >= nextYawnAt && (t - yawnStartAt) > YAWN_DUR) {
      yawnStartAt = t;
      const pseudoRnd = (Math.sin(t * 17.3) * 0.5 + 0.5);
      nextYawnAt = t + YAWN_DUR + 7.5 + pseudoRnd * 6.5;
    }
    let yawnAmt = 0;
    if (canYawn && t >= yawnStartAt && t < yawnStartAt + YAWN_DUR) {
      const yp = (t - yawnStartAt) / YAWN_DUR; // 0..1
      if (yp < 0.32) {
        const u = yp / 0.32;
        yawnAmt = u * u * (3 - 2 * u); // smooth wide open
      } else if (yp < 0.70) {
        yawnAmt = 1.0 + Math.sin((yp - 0.32) * 28.0) * 0.03; // peak hold with subtle natural jaw tremble!
      } else {
        const u = (yp - 0.70) / 0.30;
        yawnAmt = 1 - u * u * (3 - 2 * u); // satisfied snap-shut!
      }
      jawPivot.rotation.x = Math.max(jawPivot.rotation.x, yawnAmt * 0.76);
      headPivot.rotation.x -= yawnAmt * 0.16;
      neckBase.rotation.x -= yawnAmt * 0.08;
      // Deep inhale puff during peak yawn!
      chest.scale.x += yawnAmt * 0.035;
      chest.scale.y += yawnAmt * 0.042;
    }

    // Show the cute rounded 3D pink tongue naturally whenever the mouth opens (roar, yawn, pounce, groom, sit lick)!
    if (jawPivot.rotation.x > 0.14 && !xrayEnabled) {
      tonguePivot.visible = true;
    }

    // 3) Natural Irregular Blinking + Living Eye Glances (eliminates dead-fish stare!)
    if (t >= nextBlinkAt) {
      blinkStartAt = t;
      const pseudoRnd = (Math.sin(t * 29.7) * 0.5 + 0.5);
      // Occasional cute double-blink (20% chance) or normal 2.4-4.8s interval!
      nextBlinkAt = t + (pseudoRnd < 0.22 ? 0.38 : (2.4 + pseudoRnd * 2.4));
    }
    let blinkAmt = 0;
    const bt = t - blinkStartAt;
    if (bt >= 0 && bt < 0.20) {
      blinkAmt = Math.sin((bt / 0.20) * Math.PI);
    }
    const lidClose = Math.max(blinkAmt, yawnAmt * 0.88, groomSquint);
    // Living Attention Pupil Dilation/Contraction (dynamically breathes & dilates as the tiger focuses on new targets!)
    const basePupil = (mode === 'stalk' || mode === 'roar' || mode === 'gallop') ? 0.80
      : ((mode === 'sit' || mode === 'groom' || mode === 'lookback' || mode === 'pounce') ? 1.16 : 0.96);
    const attentionPulse = Math.sin(t * 0.92) * 0.16 + Math.sin(t * 2.15 + 0.8) * 0.08;
    const glanceFocusBoost = Math.abs(Math.cos(t * 0.75)) * 0.10; // subtly dilates as eyes lock onto a new spot!
    const pupilScale = basePupil + attentionPulse + glanceFocusBoost;
    paintLiveEye(lidClose, pupilScale);
    // Organic 3D spherical eyeball glances (smoothly rotates the glossy eyeballs left/right/up/down!)
    const glanceYaw   = Math.sin(t * 0.75) * 0.22 + Math.sin(t * 1.9) * 0.08;
    const glancePitch = Math.sin(t * 0.52 + 1.1) * 0.11;
    for (const pg of eyePupilGroups) {
      pg.group.rotation.y = glanceYaw;
      pg.group.rotation.x = glancePitch;
    }

    // Exact Post-Pose Ground Lock (guarantees BOTH front & hind stance paws sit flush on y = 0.000 — ZERO floating!)
    root.updateMatrixWorld(true);
    const getLegMinY = (l) => {
      l.pawPad.getWorldPosition(_pA);
      let m = _pA.y - PAW_PAD_H;
      l.toeTip.getWorldPosition(_pA);
      if (_pA.y - 0.032 < m) m = _pA.y - 0.032;
      return m;
    };
    if (usedIK || mode === 'lie') {
      const minFrontY = Math.min(getLegMinY(legFL), getLegMinY(legFR));
      const minHindY  = Math.min(getLegMinY(legHL), getLegMinY(legHR));
      // Micro spine-pitch + height lock so neither front nor hind support paws can ever hover!
      const pitchFix = THREE.MathUtils.clamp((minFrontY - minHindY) / 0.88, -0.14, 0.14);
      bodyPivot.rotation.x += pitchFix;
      root.updateMatrixWorld(true);
      const postMinY = Math.min(getLegMinY(legFL), getLegMinY(legFR), getLegMinY(legHL), getLegMinY(legHR));
      bodyPivot.position.y -= postMinY;
    } else if (mode === 'stand') {
      const minHindY = Math.min(getLegMinY(legHL), getLegMinY(legHR));
      bodyPivot.position.y -= minHindY;
    } else if (mode === 'groom' || mode === 'sit') {
      // Right hind paw is anchored on y = 0 and planted front legs solved via 2-Bone IK!
      const minHindY = getLegMinY(legHR);
      if (Math.abs(minHindY) > 0.002) {
        bodyPivot.position.y -= minHindY;
        root.updateMatrixWorld(true);
      }
      const minPlanted = Math.min(getLegMinY(legHR), getLegMinY(legFR));
      if (minPlanted < -0.003) bodyPivot.position.y -= minPlanted;
    } else {
      const minPawY = Math.min(getLegMinY(legFL), getLegMinY(legFR), getLegMinY(legHL), getLegMinY(legHR));
      if (mode === 'pounce' || mode === 'gallop' || mode === 'flip') {
        if (minPawY < 0) bodyPivot.position.y -= minPawY;
      } else {
        bodyPivot.position.y -= minPawY;
      }
    }

    // Natural Multi-Harmonic Living Feline Tail Motion (organic lazy wave + expressive tip flick, never mechanical!)
    if (mode !== 'flip') {
      const tailCalm = (mode === 'gallop' || mode === 'roar') ? 0.55 : 1.0;
      for (let i = 0; i < tailSegs.length; i++) {
        const w1 = Math.sin(t * 1.12 + 1.3 - i * 0.62) * (0.055 + i * 0.032) * tailCalm;
        const w2 = Math.sin(t * 2.45 - i * 0.85) * (i >= 2 ? 0.085 : 0.025) * tailCalm; // playful feline tip flick!
        const vRipple = Math.cos(t * 1.35 - i * 0.70) * (0.035 + i * 0.015) * tailCalm;
        tailSegs[i].rotation.y += w1 + w2;
        tailSegs[i].rotation.x += vRipple;
      }
    }

    // Smooth Base-Distributed Tail Floor Guard (lifts smoothly from tail root outward + clamps distal bends -> ZERO 90° kinks & ZERO floor penetration!)
    const tailCheckNodes = [...tailSegs, tailTip];
    const TAIL_MIN_Y = 0.078;
    root.updateMatrixWorld(true);
    for (let pass = 0; pass < 6; pass++) {
      let maxPen = 0;
      for (let i = 1; i < tailCheckNodes.length; i++) {
        tailCheckNodes[i].getWorldPosition(_pA);
        if (_pA.y < TAIL_MIN_Y) {
          const pen = TAIL_MIN_Y - _pA.y;
          if (pen > maxPen) maxPen = pen;
        }
      }
      if (maxPen <= 0.001) break;
      // Distribute lift smoothly across the whole tail chain (root takes the most -> silky curve, NEVER kinks the tip!)
      const lift = maxPen * 1.45;
      tailSegs[0].rotation.x += lift * 0.56;
      tailSegs[1].rotation.x += lift * 0.24;
      tailSegs[2].rotation.x += lift * 0.13;
      tailSegs[3].rotation.x += lift * 0.07;
      for (let k = 1; k < tailSegs.length; k++) {
        tailSegs[k].rotation.x = THREE.MathUtils.clamp(tailSegs[k].rotation.x, -0.38, 0.42);
      }
      root.updateMatrixWorld(true);
    }

    syncSkeletonOverlay();
  }

  return {
    root,
    joints: {
      bodyPivot, midSpine, rearLumbar, midLumbar, frontLumbar, chest, pelvis,
      neckBase, headPivot, jawPivot, legFL, legFR, legHL, legHR, tailSegs,
    },
    setSkeletonXRay,
    setShellOpacity,
    animate,
    syncSkeletonOverlay,
  };
}

    return createBlockTiger;
  })();
  // === enemies/dragons/ice_dragon/dragon.js ===
  OM.createBlockIceDragon = (function(){
// === Fine Micro-Voxel Block Ice Dragon (Slender Glacial Wyrm + Cryo-Beam & Ice Hailstorm + Ground Ocean Summoning Circle & Sea-Monster Legion!) ===

const S = 0.022;      // Standard micro-voxel size (2.2 cm)
const S_FINE = 0.015; // Ultra-fine micro-voxel size for supple spine, neck & wing arms
const FINE_K = S / S_FINE;

class VoxelBuilder {
  constructor() {
    this.map = new Map();
  }
  set(x, y, z, hex) {
    this.map.set(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`, hex);
  }
  del(x, y, z) {
    this.map.delete(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`);
  }
  has(x, y, z) {
    return this.map.has(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`);
  }
  fillEllipsoid(cx, cy, cz, rx, ry, rz, colorFn) {
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    const z0 = Math.floor(cz - rz), z1 = Math.ceil(cz + rz);
    for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / rx;
      for (let y = y0; y <= y1; y++) {
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy > 1.05) continue;
        for (let z = z0; z <= z1; z++) {
          const dz = (z - cz) / rz;
          if (dx * dx + dy * dy + dz * dz <= 1.0) {
            const col = typeof colorFn === 'function' ? colorFn(x, y, z, dx, dy, dz) : colorFn;
            if (col !== null && col !== undefined) this.set(x, y, z, col);
          }
        }
      }
    }
  }
  fillCapsule(ax, ay, az, bx, by, bz, rx, rz, colorFn) {
    const vx = bx - ax, vy = by - ay, vz = bz - az;
    const len2 = vx * vx + vy * vy + vz * vz || 1;
    const rMax = Math.max(rx, rz);
    const x0 = Math.floor(Math.min(ax, bx) - rMax - 1), x1 = Math.ceil(Math.max(ax, bx) + rMax + 1);
    const y0 = Math.floor(Math.min(ay, by) - rMax - 1), y1 = Math.ceil(Math.max(ay, by) + rMax + 1);
    const z0 = Math.floor(Math.min(az, bz) - rMax - 1), z1 = Math.ceil(Math.max(az, bz) + rMax + 1);
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        for (let z = z0; z <= z1; z++) {
          const t = THREE.MathUtils.clamp(((x - ax) * vx + (y - ay) * vy + (z - az) * vz) / len2, 0, 1);
          const px = ax + vx * t, py = ay + vy * t, pz = az + vz * t;
          const d = Math.hypot((x - px) / rx, (y - py) / rMax, (z - pz) / rz);
          if (d <= 1.0) {
            const col = typeof colorFn === 'function' ? colorFn(x, y, z, t) : colorFn;
            if (col !== null && col !== undefined) this.set(x, y, z, col);
          }
        }
      }
    }
  }
  buildMesh(material, voxelSize = S) {
    const positions = [];
    const normals = [];
    const colors = [];
    const indices = [];
    const col = new THREE.Color();
    const faces = [
      { d: [ 1, 0, 0], c: [[1,0,1],[1,0,0],[1,1,0],[1,1,1]] },
      { d: [-1, 0, 0], c: [[0,0,0],[0,0,1],[0,1,1],[0,1,0]] },
      { d: [ 0, 1, 0], c: [[0,1,1],[1,1,1],[1,1,0],[0,1,0]] },
      { d: [ 0,-1, 0], c: [[0,0,0],[1,0,0],[1,0,1],[0,0,1]] },
      { d: [ 0, 0, 1], c: [[0,0,1],[1,0,1],[1,1,1],[0,1,1]] },
      { d: [ 0, 0,-1], c: [[1,0,0],[0,0,0],[0,1,0],[1,1,0]] },
    ];
    let vCount = 0;
    for (const [key, hex] of this.map.entries()) {
      const [ix, iy, iz] = key.split(',').map(Number);
      col.setHex(hex);
      for (const f of faces) {
        const [dx, dy, dz] = f.d;
        if (this.has(ix + dx, iy + dy, iz + dz)) continue;
        for (const [cx, cy, cz] of f.c) {
          positions.push((ix + cx - 0.5) * voxelSize, (iy + cy - 0.5) * voxelSize, (iz + cz - 0.5) * voxelSize);
          normals.push(dx, dy, dz);
          colors.push(col.r, col.g, col.b);
        }
        indices.push(vCount, vCount + 1, vCount + 2, vCount, vCount + 2, vCount + 3);
        vCount += 4;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

// Glacial Sapphire & Frost-Crystal Ice Dragon Palette (Cool, Aloof, Aristocratic Frost Wyrm!)
const C_SCALE_DK  = 0x103363;
const C_SCALE     = 0x246bb3;
const C_SCALE_LT  = 0x5ba8e8;
const C_BELLY     = 0xdff4ff;
const C_BELLY_SH  = 0x9fd0ee;
const C_HORN      = 0x7dd3fc;
const C_HORN_TIP  = 0xe6f9ff;
const C_GOLD_SP   = 0x38bdf8;
const C_CLAW      = 0xecfaff;
const C_WING_BONE = 0x0e2a54;

function dragonTorsoColor(x, y, z, dx, dy, dz) {
  if (dy < -0.45) {
    // Segmented frost-silver belly plates!
    return (Math.floor(z * 0.45) % 2 === 0) ? C_BELLY : C_BELLY_SH;
  }
  if (dy > 0.80 && Math.abs(dx) < 0.22) return C_GOLD_SP; // frost-crystal dorsal ridge
  const scalePattern = ((Math.floor(x * 0.7) + Math.floor(z * 0.7)) % 3 === 0);
  if (dy > 0.40) return scalePattern ? C_SCALE_DK : C_SCALE;
  return scalePattern ? C_SCALE : C_SCALE_LT;
}

function dragonLimbColor(x, y, z, t) {
  const band = Math.sin(y * 0.8 + z * 0.4);
  if (band > 0.62) return C_SCALE_DK;
  return t > 0.5 ? C_SCALE : C_SCALE_LT;
}

function createBlockIceDragon() {
  const root = new THREE.Group();
  root.name = 'BlockIceDragonRoot';

  const voxelMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.42,
    metalness: 0.22,
  });

  const shellMeshes = [];
  const shellMaterials = [voxelMat];
  function addShell(parent, obj) {
    parent.add(obj);
    obj.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        shellMeshes.push(child);
        if (child.material && !shellMaterials.includes(child.material)) {
          shellMaterials.push(child.material);
        }
      }
    });
    return obj;
  }

  // === 1. Internal Red Articulated Fantasy Dragon Skeleton Overlay ===
  const skelGroup = new THREE.Group();
  skelGroup.name = 'DragonRedSkeletonOverlay';
  skelGroup.visible = false;
  root.add(skelGroup);

  const jointMat     = new THREE.MeshBasicMaterial({ color: 0xff1a3c, depthTest: false, transparent: true, opacity: 0.98 });
  const jointCoreMat = new THREE.MeshBasicMaterial({ color: 0xffc2cb, depthTest: false, transparent: true, opacity: 0.95 });
  const boneMat      = new THREE.MeshBasicMaterial({ color: 0xff2848, depthTest: false, transparent: true, opacity: 0.92 });
  const wingBoneMat  = new THREE.MeshBasicMaterial({ color: 0xff6b2b, depthTest: false, transparent: true, opacity: 0.95 });
  const ribMat       = new THREE.MeshBasicMaterial({ color: 0xff3b5c, transparent: true, opacity: 0.45, depthTest: false });

  const jointNodes = [];
  const boneLinks = [];
  const jointGeo = new THREE.SphereGeometry(1, 14, 12);
  const boneGeo  = new THREE.CylinderGeometry(0.016, 0.016, 1, 8);

  function registerJoint(pivot, label, radius = 0.040) {
    const g = new THREE.Group();
    const o = new THREE.Mesh(jointGeo, jointMat);
    o.scale.setScalar(radius); o.renderOrder = 999;
    const c = new THREE.Mesh(jointGeo, jointCoreMat);
    c.scale.setScalar(radius * 0.42); c.renderOrder = 1000;
    g.add(o, c);
    skelGroup.add(g);
    jointNodes.push({ pivot, label, radius, mesh: g });
    return pivot;
  }
  function registerBone(aPivot, bPivot, isWing = false) {
    const m = new THREE.Mesh(boneGeo, isWing ? wingBoneMat : boneMat);
    m.renderOrder = 998;
    skelGroup.add(m);
    boneLinks.push({ aPivot, bPivot, mesh: m });
  }

  // === 2. Medieval European Dragon Spine Hierarchy (6-Segment Supple Spine + 4-Segment Goose-Style S-Neck + 6-Segment Tail!) ===
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.80, 0.0);
  root.add(bodyPivot);

  const midSpine = new THREE.Group();
  bodyPivot.add(midSpine);
  registerJoint(midSpine, '中腰椎', 0.044);

  // Forward 3-Segment Sleek Elongated Thoracic-Lumbar Chain (midSpine -> lumbarFront1 -> lumbarFront2 -> chest)
  const lumbarFront1 = new THREE.Group();
  lumbarFront1.position.set(0, 0.012, 0.16);
  midSpine.add(lumbarFront1);
  registerJoint(lumbarFront1, '前腰椎1', 0.040);
  registerBone(midSpine, lumbarFront1);

  const lumbarFront2 = new THREE.Group();
  lumbarFront2.position.set(0, 0.014, 0.16);
  lumbarFront1.add(lumbarFront2);
  registerJoint(lumbarFront2, '前腰椎2', 0.042);
  registerBone(lumbarFront1, lumbarFront2);

  const chest = new THREE.Group();
  chest.position.set(0, 0.018, 0.18);
  lumbarFront2.add(chest);
  registerJoint(chest, '胸椎(雙肩帶)', 0.048);
  registerBone(lumbarFront2, chest);

  // Rearward 2-Segment Sleek Lumbar-Sacral Chain (midSpine -> lumbarRear1 -> lumbarRear2 -> pelvis)
  const lumbarRear1 = new THREE.Group();
  lumbarRear1.position.set(0, 0.008, -0.16);
  midSpine.add(lumbarRear1);
  registerJoint(lumbarRear1, '後腰椎1', 0.040);
  registerBone(midSpine, lumbarRear1);

  const lumbarRear2 = new THREE.Group();
  lumbarRear2.position.set(0, 0.008, -0.16);
  lumbarRear1.add(lumbarRear2);
  registerJoint(lumbarRear2, '後腰椎2', 0.041);
  registerBone(lumbarRear1, lumbarRear2);

  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.008, -0.18);
  lumbarRear2.add(pelvis);
  registerJoint(pelvis, '骨盆', 0.046);
  registerBone(lumbarRear2, pelvis);

  // 4-Segment Slender Aristocratic Frost-Swan Neck (longer & sleeker than Fire Dragon!)
  const neck1 = new THREE.Group();
  neck1.position.set(0, 0.08, 0.24);
  chest.add(neck1);
  registerJoint(neck1, '頸椎1(根)', 0.038);
  registerBone(chest, neck1);

  const neck2 = new THREE.Group();
  neck2.position.set(0, 0.15, 0.16);
  neck1.add(neck2);
  registerJoint(neck2, '頸椎2(下彎)', 0.035);
  registerBone(neck1, neck2);

  const neck3 = new THREE.Group();
  neck3.position.set(0, 0.17, 0.12);
  neck2.add(neck3);
  registerJoint(neck3, '頸椎3(上弓)', 0.032);
  registerBone(neck2, neck3);

  const neck4 = new THREE.Group();
  neck4.position.set(0, 0.12, 0.16);
  neck3.add(neck4);
  registerJoint(neck4, '頸椎4(寰樞)', 0.030);
  registerBone(neck3, neck4);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.05, 0.16);
  neck4.add(headPivot);
  registerJoint(headPivot, '冰龍頭骨', 0.042);
  registerBone(neck4, headPivot);

  const snoutTip = new THREE.Group();
  snoutTip.position.set(0, -0.02, 0.40);
  headPivot.add(snoutTip);
  registerJoint(snoutTip, '龍吻', 0.028);
  registerBone(headPivot, snoutTip);

  // Ribcage & Pelvic X-Ray Arches
  const skelRibGroup = new THREE.Group();
  chest.add(skelRibGroup);
  skelRibGroup.visible = false;
  for (let i = 0; i < 6; i++) {
    const z = 0.14 - i * 0.08;
    const rX = 0.22 - Math.abs(i - 2) * 0.02;
    const rY = 0.24 - Math.abs(i - 2) * 0.02;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1, 0.032, 6, 18), ribMat);
    rib.scale.set(rX, rY, 1);
    rib.position.set(0, -0.02, z);
    rib.renderOrder = 995;
    skelRibGroup.add(rib);
  }

  // === 3. Sleek, Slender, Lithe Glacial Ice Dragon Torso (Streamlined Chest + Slim Supple Waist + Athletic Pelvis!) ===
  const fineTorsoCol = (x, y, z, dx, dy, dz) => dragonTorsoColor(x / FINE_K, y / FINE_K, z / FINE_K, dx, dy, dz);
  // Streamlined Glacial Chest with Crystalline Ice-Spike Dorsal Ridge
  {
    const vb = new VoxelBuilder();
    vb.fillEllipsoid(0, -1.4 * FINE_K, 1.5 * FINE_K, 11.2 * FINE_K, 12.0 * FINE_K, 15.8 * FINE_K, fineTorsoCol);
    vb.fillEllipsoid(0, -3.2 * FINE_K, 8.2 * FINE_K, 8.2 * FINE_K, 8.4 * FINE_K, 9.2 * FINE_K, (x, y, z, dx, dy, dz) => {
      if (dy < 0.15) return (Math.floor((y / FINE_K) * 0.45) % 2 === 0) ? C_BELLY : C_BELLY_SH;
      return fineTorsoCol(x, y, z, dx, dy, dz);
    });
    for (let sz = -6; sz <= 6; sz += 6) {
      vb.fillCapsule(0, 10.5 * FINE_K, sz * FINE_K, 0, 16.5 * FINE_K, (sz - 3.5) * FINE_K, 1.3 * FINE_K, 1.8 * FINE_K, C_HORN);
    }
    addShell(chest, vb.buildMesh(voxelMat, S_FINE));
  }
  // 5 Slender, Supple Elongated Lumbar Segments (distinctly sleeker & longer than Fire Dragon!)
  {
    const buildWaistSeg = (rx, ry, rz, hasSpike) => {
      const vb = new VoxelBuilder();
      vb.fillEllipsoid(0, -0.3 * FINE_K, 0, rx * FINE_K, ry * FINE_K, rz * FINE_K, fineTorsoCol);
      if (hasSpike) {
        vb.fillCapsule(0, (ry - 1.0) * FINE_K, 0, 0, (ry + 4.8) * FINE_K, -3.2 * FINE_K, 1.15 * FINE_K, 1.6 * FINE_K, C_GOLD_SP);
      }
      return vb.buildMesh(voxelMat, S_FINE);
    };
    addShell(lumbarRear2,  buildWaistSeg(9.8,  9.8, 9.2, true));
    addShell(lumbarRear1,  buildWaistSeg(8.8,  8.8, 9.0, true));
    addShell(midSpine,     buildWaistSeg(8.2,  8.2, 9.0, true));
    addShell(lumbarFront1, buildWaistSeg(9.0,  9.2, 9.2, true));
    addShell(lumbarFront2, buildWaistSeg(10.2, 10.4, 9.4, true));
  }
  // Sleek Athletic Pelvis
  {
    const vb = new VoxelBuilder();
    vb.fillEllipsoid(0, -0.8 * FINE_K, -1.0 * FINE_K, 11.4 * FINE_K, 10.8 * FINE_K, 14.4 * FINE_K, fineTorsoCol);
    vb.fillCapsule(0, 9.6 * FINE_K, 0, 0, 15.2 * FINE_K, -3.2 * FINE_K, 1.3 * FINE_K, 1.7 * FINE_K, C_HORN);
    addShell(pelvis, vb.buildMesh(voxelMat, S_FINE));
  }
  // 4-Segment Slender Frost-Swan Neck (longer, slimmer, sharp ice-crystal crest!)
  {
    const neckCol = (x, y, z, t) => {
      const fy = y / FINE_K;
      if (fy < -1.8) return (Math.floor((z / FINE_K) * 0.55) % 2 === 0) ? C_BELLY : C_BELLY_SH;
      return C_SCALE;
    };
    const buildNeckSeg = (dx, dy, dz, r, spikeH) => {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 0, -1.8 * FINE_K, dx * FINE_K, dy * FINE_K, dz * FINE_K, r * FINE_K, (r + 0.3) * FINE_K, neckCol);
      vb.fillCapsule(0, (dy * 0.5 + r * 0.8) * FINE_K, (dz * 0.4) * FINE_K, 0, (dy * 0.5 + r + spikeH) * FINE_K, (dz * 0.4 - 3.4) * FINE_K, 0.95 * FINE_K, 1.3 * FINE_K, C_HORN);
      return vb.buildMesh(voxelMat, S_FINE);
    };
    addShell(neck1, buildNeckSeg(0, 7.2, 7.6, 5.4, 4.8));
    addShell(neck2, buildNeckSeg(0, 8.0, 5.8, 4.6, 4.4));
    addShell(neck3, buildNeckSeg(0, 5.6, 7.2, 4.0, 3.8));
    addShell(neck4, buildNeckSeg(0, 2.6, 7.6, 3.5, 3.2));
  }

  // === 4. Living 512x512 Piercing Glacial-Cyan Ice Dragon Eye (Cold Arctic Iris + Sharp Slit Pupil + Diamond Soul Spark + Canvas Blink!) ===
  const baseEyeCv = document.createElement('canvas');
  baseEyeCv.width = 512; baseEyeCv.height = 512;
  {
    const ctx = baseEyeCv.getContext('2d');
    const cx = 256, cy = 256;
    ctx.fillStyle = '#040a14';
    ctx.fillRect(0, 0, 512, 512);
    const irisGrad = ctx.createRadialGradient(cx, cy, 38, cx, cy, 232);
    irisGrad.addColorStop(0.00, '#f0fdff');
    irisGrad.addColorStop(0.38, '#7dd3fc');
    irisGrad.addColorStop(0.75, '#0284c7');
    irisGrad.addColorStop(0.93, '#0c2d5c');
    irisGrad.addColorStop(1.00, '#040a14');
    ctx.fillStyle = irisGrad;
    ctx.beginPath(); ctx.arc(cx, cy, 232, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 88; i++) {
      const a = (i / 88) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(224, 248, 255, 0.42)' : 'rgba(8, 35, 78, 0.30)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 52, Math.sin(a) * 52);
      ctx.lineTo(Math.cos(a) * 218, Math.sin(a) * 218);
      ctx.stroke();
    }
    ctx.restore();
    const topSh = ctx.createLinearGradient(0, 20, 0, 210);
    topSh.addColorStop(0, 'rgba(4, 14, 30, 0.65)');
    topSh.addColorStop(1, 'rgba(4, 14, 30, 0)');
    ctx.fillStyle = topSh;
    ctx.beginPath(); ctx.arc(cx, cy, 234, 0, Math.PI * 2); ctx.fill();
  }
  const liveEyeCv = document.createElement('canvas');
  liveEyeCv.width = 512; liveEyeCv.height = 512;
  const liveEyeCtx = liveEyeCv.getContext('2d');
  const dragonEyeTex = new THREE.CanvasTexture(liveEyeCv);
  dragonEyeTex.colorSpace = THREE.SRGBColorSpace;
  let lastLid = -1, lastPupil = -1;

  function paintDragonEye(lidClose, pupilDilate = 0.50) {
    const c = THREE.MathUtils.clamp(lidClose, 0, 1);
    const pd = THREE.MathUtils.clamp(pupilDilate, 0.22, 1.05);
    if (Math.abs(c - lastLid) < 0.008 && Math.abs(pd - lastPupil) < 0.015) return;
    lastLid = c; lastPupil = pd;
    const cx = 256, cy = 256;
    liveEyeCtx.drawImage(baseEyeCv, 0, 0);

    // Cold, sharp glacial slit pupil (aloof frost predator!)
    const pRx = 24 + pd * 44;
    const pRy = 118 + pd * 14;
    liveEyeCtx.fillStyle = '#030812';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx, cy, pRx, pRy, 0, 0, Math.PI * 2); liveEyeCtx.fill();

    // Diamond-Ice Soul Spark at bottom of pupil!
    const sy = cy + pRy * 0.52;
    const sGlow = liveEyeCtx.createRadialGradient(cx, sy, 2, cx, sy, pRx * 0.95);
    sGlow.addColorStop(0, 'rgba(240, 253, 255, 0.95)');
    sGlow.addColorStop(0.45, 'rgba(125, 211, 252, 0.55)');
    sGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    liveEyeCtx.fillStyle = sGlow;
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx, cy, pRx * 0.95, pRy * 0.95, 0, 0, Math.PI * 2); liveEyeCtx.fill();
    liveEyeCtx.fillStyle = '#f8feff';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx, sy + 6, Math.max(5, pRx * 0.24), 7, 0, 0, Math.PI * 2); liveEyeCtx.fill();

    // Upper crisp ice specular catchlight
    liveEyeCtx.fillStyle = 'rgba(255,255,255,0.92)';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx - 48, cy - 66, 26, 16, -0.35, 0, Math.PI * 2); liveEyeCtx.fill();

    if (c > 0.01) {
      const upperY = c * 350;
      const lowerY = 512 - c * 172;
      const arch = 34 * (1 - c * 0.65);
      liveEyeCtx.fillStyle = '#1d5696';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(0, 0); liveEyeCtx.lineTo(512, 0); liveEyeCtx.lineTo(512, upperY + arch * 0.35);
      liveEyeCtx.quadraticCurveTo(256, upperY - arch, 0, upperY + arch * 0.35);
      liveEyeCtx.closePath(); liveEyeCtx.fill();
      liveEyeCtx.fillStyle = '#103363';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(0, 512); liveEyeCtx.lineTo(512, 512); liveEyeCtx.lineTo(512, lowerY - 12 * c);
      liveEyeCtx.quadraticCurveTo(256, lowerY + 22 * (1 - c * 0.5), 0, lowerY - 12 * c);
      liveEyeCtx.closePath(); liveEyeCtx.fill();
      liveEyeCtx.strokeStyle = '#061529';
      liveEyeCtx.lineWidth = 12; liveEyeCtx.lineCap = 'round';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(16, upperY + arch * 0.32);
      liveEyeCtx.quadraticCurveTo(256, upperY - arch, 496, upperY + arch * 0.32);
      liveEyeCtx.stroke();
    }
    dragonEyeTex.needsUpdate = true;
  }
  paintDragonEye(0, 0.48);

  const dragonEyeMat = new THREE.MeshStandardMaterial({ map: dragonEyeTex, roughness: 0.08, metalness: 0.08 });

  // === 5. Sculpted Micro-Voxel Dragon Head, Sweeping Horns, Cheek Frills, Red Mouth & Animated Fire Breath! ===
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.075, 0.10);
  headPivot.add(jawPivot);
  registerJoint(jawPivot, '下顎', 0.028);
  registerBone(headPivot, jawPivot);

  const eyeBalls = [];
  const browPivots = [];
  const hornPivots = [];
  {
    // Fierce Sculpted Medieval European Dragon Upper Snout, Armored Brow & Tapered Mandible!
    const vb = new VoxelBuilder();
    // Broad armored dragon cranium + fierce forward-angled brow ridges
    vb.fillEllipsoid(0, 1.5, 0, 8.0, 7.0, 8.2, (x, y, z) => (y > 5.5 ? C_SCALE_DK : C_SCALE));
    // Sleek tapered medieval dragon snout (narrows cleanly toward the front instead of a blunt box!)
    vb.fillCapsule(0, -0.2, 4, 0, -1.0, 12, 4.7, 4.3, (x, y, z) => (y > 2.0 ? C_SCALE_DK : C_SCALE));
    vb.fillCapsule(0, -0.8, 11, 0, -1.4, 17.5, 3.4, 3.3, (x, y, z, t) => (y > 1.2 ? C_SCALE_DK : (t > 0.7 ? C_SCALE_LT : C_SCALE)));
    // Sculpted nostrils & swept-back nasal horn crest
    vb.fillEllipsoid(-2.1, 0.5, 16.5, 1.2, 1.2, 1.4, C_SCALE_DK);
    vb.fillEllipsoid( 2.1, 0.5, 16.5, 1.2, 1.2, 1.4, C_SCALE_DK);
    vb.set(-2, 0, 18, C_HORN); vb.set(2, 0, 18, C_HORN);
    vb.fillCapsule(0, 1.6, 15.5, 0, 5.4, 12.2, 1.1, 1.3, C_HORN); // fierce swept obsidian nasal horn!

    // Fierce brow ridges & cheek frill spikes (matching user's sketch!)
    for (const s of [-1, 1]) {
      vb.fillCapsule(s * 3.4, 5.0, 6.5, s * 6.8, 6.6, -1.0, 1.8, 1.9, C_SCALE_DK);
      // Swept-back obsidian brow hornlets
      vb.fillCapsule(s * 6.2, 6.2, -0.5, s * 8.4, 8.0, -5.5, 1.1, 1.1, C_HORN);
      // Cheek frill spikes fanning back
      vb.fillCapsule(s * 6.5, 0.5, -2, s * 11.4, 2.8, -8.5, 1.4, 1.7, C_GOLD_SP);
      vb.fillCapsule(s * 6.2, -2.5, -1, s * 10.8, -2.8, -7.5, 1.3, 1.5, C_GOLD_SP);
      // Carve deep eye socket
      for (let ez = 4; ez <= 8; ez++) {
        for (let ey = 0; ey <= 3; ey++) vb.del(s * 6, ey, ez);
      }
      // Recessed 3D glossy dragon eyeball
      const eyeSocket = new THREE.Group();
      eyeSocket.position.set(s * 5.6 * S, 1.8 * S, 6.2 * S);
      eyeSocket.rotation.y = s * 0.78;
      headPivot.add(eyeSocket);
      const eb = new THREE.Group();
      eyeSocket.add(eb);
      const eyeGeo = new THREE.SphereGeometry(0.044, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.50);
      eyeGeo.rotateX(Math.PI * 0.5);
      const pa = eyeGeo.attributes.position, ua = eyeGeo.attributes.uv;
      for (let vi = 0; vi < pa.count; vi++) ua.setXY(vi, 0.5 + (pa.getX(vi) / 0.044) * 0.48, 0.5 + (pa.getY(vi) / 0.044) * 0.48);
      ua.needsUpdate = true;
      const eMesh = new THREE.Mesh(eyeGeo, dragonEyeMat);
      eMesh.scale.set(1.06, 0.94, 0.44);
      addShell(eb, eMesh);
      eyeBalls.push(eb);

      // Sleeker, Thinner, Cold Aristocratic Scaly Eyebrow (較細長冷峻的冰鱗眉骨!)
      const browPivot = new THREE.Group();
      browPivot.position.set(s * 5.7 * S, 3.5 * S, 6.4 * S);
      headPivot.add(browPivot);
      const bvb = new VoxelBuilder();
      bvb.fillCapsule(s * 0.1 * FINE_K, -0.4 * FINE_K,  3.5 * FINE_K, s * 0.8 * FINE_K, 0.5 * FINE_K,  0.2 * FINE_K, 0.85 * FINE_K, 0.95 * FINE_K, C_SCALE_DK);
      bvb.fillCapsule(s * 0.8 * FINE_K,  0.5 * FINE_K,  0.3 * FINE_K, s * 1.1 * FINE_K, 1.3 * FINE_K, -3.2 * FINE_K, 0.92 * FINE_K, 1.02 * FINE_K, C_HORN);
      bvb.fillCapsule(s * 1.1 * FINE_K,  1.2 * FINE_K, -3.0 * FINE_K, s * 1.6 * FINE_K, 2.3 * FINE_K, -6.2 * FINE_K, 0.72 * FINE_K, 0.85 * FINE_K, C_HORN_TIP);
      addShell(browPivot, bvb.buildMesh(voxelMat, S_FINE));
      browPivots.push({ pivot: browPivot, side: s });

      // Articulated Sweeping Dragon Horns (matches the red bone lines in the user's sketch!)
      const hPivot = new THREE.Group();
      hPivot.position.set(s * 0.11, 0.15, -0.05);
      headPivot.add(hPivot);
      registerJoint(hPivot, `${s > 0 ? '左' : '右'}角根`, 0.024);
      registerBone(headPivot, hPivot);
      const hTip = new THREE.Group();
      hTip.position.set(s * 0.14, 0.16, -0.34);
      hPivot.add(hTip);
      registerJoint(hTip, `${s > 0 ? '左' : '右'}角尖`, 0.018);
      registerBone(hPivot, hTip);
      const hvb = new VoxelBuilder();
      hvb.fillCapsule(0, 0, 0, s * 3.5, 4.5, -8.5, 2.2, 2.2, (x, y, z, t) => (t > 0.65 ? C_HORN_TIP : C_HORN));
      hvb.fillCapsule(s * 3.5, 4.5, -8.5, s * 6.5, 7.2, -16.0, 1.3, 1.3, C_HORN_TIP);
      addShell(hPivot, hvb.buildMesh(voxelMat));
      hornPivots.push(hPivot);
    }
    addShell(headPivot, vb.buildMesh(voxelMat));

    // Smooth Painted Crimson Mouth Cavity + Prominent Sharp White Dragon Fangs!
    const mouthRedMat = new THREE.MeshStandardMaterial({ color: 0x991b2b, roughness: 0.50 });
    const toothMat    = new THREE.MeshStandardMaterial({ color: 0xfffef8, roughness: 0.20 });
    const upperPalate = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), mouthRedMat);
    upperPalate.scale.set(0.86, 0.34, 1.52);
    upperPalate.position.set(0, -0.076, 0.25);
    addShell(headPivot, upperPalate);

    for (const s of [-1, 1]) {
      for (const [fz, len, fx] of [[0.345, 0.044, 0.052], [0.285, 0.030, 0.058], [0.225, 0.024, 0.060]]) {
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.010, len, 8), toothMat);
        fang.rotation.x = Math.PI;
        fang.position.set(s * fx, -0.098, fz);
        addShell(headPivot, fang);
      }
    }

    // Majestic Tapered Medieval European Dragon Lower Jaw (Ultra-Fine S_FINE V-taper + Armored Chin-Beard Spikes — ZERO boxy puppet chin!)
    const jvb = new VoxelBuilder();
    // Muscular jaw hinge tapering smoothly into a sharp, noble upturned chin point
    jvb.fillCapsule(0, -0.6 * FINE_K, 0, 0, -1.0 * FINE_K, 7.5 * FINE_K, 4.0 * FINE_K, 3.2 * FINE_K, (x, y, z) => (y / FINE_K > 0.2 ? 0x991b2b : (y / FINE_K < -2.0 ? C_BELLY_SH : C_SCALE_DK)));
    jvb.fillCapsule(0, -1.0 * FINE_K, 7.0 * FINE_K, 0, -0.3 * FINE_K, 12.6 * FINE_K, 2.5 * FINE_K, 2.2 * FINE_K, (x, y, z) => (y / FINE_K > 0.2 ? 0x991b2b : (y / FINE_K < -1.8 ? C_BELLY : C_SCALE)));
    // Swept-back medieval dragon chin-beard obsidian/gold spikes along the lower jaw!
    jvb.fillCapsule(0, -2.0 * FINE_K, 11.2 * FINE_K, 0, -4.6 * FINE_K, 8.2 * FINE_K, 1.1 * FINE_K, 1.3 * FINE_K, C_HORN);
    for (const s of [-1, 1]) {
      jvb.fillCapsule(s * 2.2 * FINE_K, -1.8 * FINE_K, 8.2 * FINE_K, s * 3.8 * FINE_K, -4.4 * FINE_K, 4.5 * FINE_K, 1.0 * FINE_K, 1.2 * FINE_K, C_HORN);
      jvb.fillCapsule(s * 3.4 * FINE_K, -1.6 * FINE_K, 3.8 * FINE_K, s * 5.2 * FINE_K, -3.6 * FINE_K, -0.5 * FINE_K, 1.1 * FINE_K, 1.3 * FINE_K, C_GOLD_SP);
    }
    addShell(jawPivot, jvb.buildMesh(voxelMat, S_FINE));

    const lowerBed = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), mouthRedMat);
    lowerBed.scale.set(0.82, 0.26, 1.55);
    lowerBed.position.set(0, 0.005, 0.14);
    addShell(jawPivot, lowerBed);
    for (const s of [-1, 1]) {
      for (const [fz, len, fx] of [[0.245, 0.036, 0.042], [0.185, 0.026, 0.048], [0.130, 0.020, 0.050]]) {
        const lf = new THREE.Mesh(new THREE.ConeGeometry(0.009, len, 8), toothMat);
        lf.position.set(s * fx, 0.022, fz);
        addShell(jawPivot, lf);
      }
    }
  }

  // Animated Dragon Tongue
  const tonguePivot = new THREE.Group();
  tonguePivot.position.set(0, 0.018, 0.11);
  jawPivot.add(tonguePivot);
  {
    const tMat = new THREE.MeshStandardMaterial({ color: 0xe64860, roughness: 0.28 });
    const tMesh = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 10), tMat);
    tMesh.scale.set(0.75, 0.24, 1.85);
    tMesh.position.set(0, 0, 0.045);
    addShell(tonguePivot, tMesh);
  }

  // ❄️ Live 3D Cryo-Laser Breath + Sub-Zero Blizzard Mist + 48 Spinning 3D Ice-Hailstorm Projectiles!
  const fireGroup = new THREE.Group();
  // Positioned deep inside the open throat cavity & angled cleanly between upper and lower fangs (ZERO snout/nose burn!)
  fireGroup.position.set(0, -0.145, 0.25);
  fireGroup.rotation.x = 0.22;
  headPivot.add(fireGroup);

  const fireLight = new THREE.PointLight(0x38bdf8, 0, 9.0);
  fireLight.position.set(0, 0.05, 0.95);
  fireGroup.add(fireLight);

  // Glacial Cryo-Laser Beam Core Texture (blinding ice-white -> electric cyan -> arctic blue fade!)
  function makeIonJetTexture() {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 256;
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 256, 0, 0);
    g.addColorStop(0.00, 'rgba(245, 254, 255, 0.98)');
    g.addColorStop(0.26, 'rgba(140, 232, 255, 0.88)');
    g.addColorStop(0.60, 'rgba(38, 178, 250, 0.46)');
    g.addColorStop(0.88, 'rgba(14, 110, 210, 0.12)');
    g.addColorStop(1.00, 'rgba(8, 60, 140, 0.00)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 18; i++) {
      const x = (i / 18) * 128;
      const sg = ctx.createLinearGradient(x, 256, x, 10);
      sg.addColorStop(0.0, 'rgba(255, 255, 255, 0.55)');
      sg.addColorStop(0.6, 'rgba(165, 238, 255, 0.24)');
      sg.addColorStop(1.0, 'rgba(56, 189, 248, 0.0)');
      ctx.fillStyle = sg;
      ctx.fillRect(x, 0, 3 + (i % 3), 256);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Procedural Sub-Zero Frost Mist & Blizzard Plume Texture
  function makeFirePuffTexture(isSmoke = false) {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const ctx = cv.getContext('2d');
    const blobs = isSmoke
      ? [[64, 64, 48, 0.48], [44, 54, 34, 0.38], [82, 58, 32, 0.38], [58, 82, 34, 0.34], [72, 42, 30, 0.34]]
      : [[64, 64, 38, 0.92], [48, 52, 28, 0.70], [80, 56, 26, 0.68], [56, 80, 26, 0.62], [76, 78, 22, 0.56], [62, 38, 22, 0.56], [38, 70, 20, 0.50]];
    for (const [bx, by, br, a] of blobs) {
      const rg = ctx.createRadialGradient(bx, by, 1, bx, by, br);
      if (isSmoke) {
        rg.addColorStop(0.0, `rgba(180, 230, 255, ${a})`);
        rg.addColorStop(0.55, `rgba(100, 175, 230, ${a * 0.52})`);
        rg.addColorStop(1.0, 'rgba(40, 100, 180, 0)');
      } else {
        rg.addColorStop(0.00, `rgba(248, 254, 255, ${a})`);
        rg.addColorStop(0.30, `rgba(145, 230, 255, ${a * 0.85})`);
        rg.addColorStop(0.65, `rgba(38, 172, 248, ${a * 0.45})`);
        rg.addColorStop(1.00, 'rgba(10, 80, 175, 0)');
      }
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const ionJetTex = makeIonJetTexture();
  const firePuffTex = makeFirePuffTexture(false);
  const fireSmokeTex = makeFirePuffTexture(true);

  // Stage 1: Piercing Glacial Cryo-Laser Beam Core (tight at mouth -> expands cleanly outward!)
  const makeIonJetCone = (rMouth, rFar, len, hex, opacity) => {
    const geo = new THREE.CylinderGeometry(rFar, rMouth, len, 16, 1, true);
    geo.rotateX(Math.PI * 0.5);
    geo.translate(0, 0, len * 0.5);
    const mat = new THREE.MeshBasicMaterial({
      map: ionJetTex, color: hex, transparent: true, opacity, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(geo, mat);
    fireGroup.add(m);
    return m;
  };
  const flameCore = makeIonJetCone(0.026, 0.14, 1.85, 0xf0fdff, 0.96);
  const flameMid  = makeIonJetCone(0.044, 0.28, 2.35, 0x38bdf8, 0.58);

  // Stage 2: 80 Swirling Sub-Zero Frost Mist Sprites + 16 Cold Fog Haze + 32 Ice-Dust Sparkles
  const firePlumes = [];
  for (let i = 0; i < 80; i++) {
    const mat = new THREE.SpriteMaterial({
      map: firePuffTex, color: 0xffffff, transparent: true, opacity: 0.82,
      depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    fireGroup.add(sp);
    firePlumes.push({
      sprite: sp, kind: 'flame', seed: i / 80,
      ang: i * 2.39996,
      radMul: 0.28 + ((i * 37) % 10) * 0.085,
      rotSpd: (i % 2 === 0 ? 1 : -1) * (1.8 + (i % 5) * 0.6),
      turbFreq: 2.5 + (i % 6) * 0.7,
    });
  }
  for (let i = 0; i < 16; i++) {
    const mat = new THREE.SpriteMaterial({
      map: fireSmokeTex, color: 0xbae6fd, transparent: true, opacity: 0.36,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    fireGroup.add(sp);
    firePlumes.push({
      sprite: sp, kind: 'smoke', seed: i / 16,
      ang: i * 2.39996 + 0.5,
      radMul: 0.65 + (i % 5) * 0.12,
      rotSpd: (i % 2 === 0 ? 0.9 : -0.9),
      turbFreq: 1.8 + (i % 4) * 0.5,
    });
  }
  for (let i = 0; i < 32; i++) {
    const mat = new THREE.SpriteMaterial({
      map: firePuffTex, color: 0xe0f8ff, transparent: true, opacity: 0.95,
      depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    fireGroup.add(sp);
    firePlumes.push({
      sprite: sp, kind: 'spark', seed: i / 32,
      ang: i * 2.39996 + 1.2,
      radMul: 0.55 + (i % 7) * 0.14,
      rotSpd: 0,
      turbFreq: 3.5 + (i % 5) * 0.8,
    });
  }

  // Stage 3: 48 High-Velocity Spinning 3D Ice-Hailstorm Projectiles (飛射出去的冰雹與冰錐攻擊!)
  const hailGeo = new THREE.OctahedronGeometry(0.068, 0);
  const hailMat = new THREE.MeshStandardMaterial({
    color: 0xdff8ff, emissive: 0x38bdf8, emissiveIntensity: 0.55,
    roughness: 0.10, metalness: 0.35, transparent: true, opacity: 0.92,
  });
  const hailShards = Array.from({ length: 48 }, (_, i) => {
    const m = new THREE.Mesh(hailGeo, hailMat);
    fireGroup.add(m);
    const isSpear = i % 2 === 0;
    return {
      mesh: m,
      seed: i / 48,
      ang: i * 2.39996 + 0.3,
      spreadMul: 0.38 + ((i * 29) % 11) * 0.11,
      spd: 2.1 + (i % 6) * 0.25,
      spinX: (i % 2 === 0 ? 1 : -1) * (6 + (i % 5) * 2),
      spinY: (i % 3 === 0 ? 1 : -1) * (5 + (i % 4) * 2),
      sx: isSpear ? 0.62 : 1.05,
      sy: isSpear ? 0.62 : 0.95,
      sz: isSpear ? 2.35 : 1.15,
    };
  });

  const _fireColorHot  = new THREE.Color(0xf0fdff);
  const _fireColorMid  = new THREE.Color(0x38bdf8);
  const _fireColorCool = new THREE.Color(0x0369a1);
  fireGroup.visible = false;

  // === 6. 2 MAJESTIC GLACIAL CRYSTAL-VEINED BAT-DRAGON WINGS ===
  function makeWingMembraneTexture() {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    const ctx = cv.getContext('2d');
    // Backlit Arctic Glacial Cyan-Sapphire Crystal Membrane!
    const g = ctx.createRadialGradient(240, 220, 30, 256, 256, 360);
    g.addColorStop(0.00, '#9ee7ff');
    g.addColorStop(0.42, '#2d8bd8');
    g.addColorStop(0.78, '#0f3b7a');
    g.addColorStop(1.00, '#071b3d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    // Frosted crystalline veins & chill-web fractures
    ctx.strokeStyle = 'rgba(8, 28, 64, 0.34)';
    for (let i = 0; i < 28; i++) {
      ctx.lineWidth = 1.5 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(0, (i / 28) * 512);
      ctx.quadraticCurveTo(256, (i / 28) * 512 + Math.sin(i * 1.7) * 36, 512, (i / 28) * 512 + Math.cos(i) * 24);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(210, 248, 255, 0.28)';
    for (let i = 0; i < 18; i++) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo((i / 18) * 512, 0);
      ctx.quadraticCurveTo((i / 18) * 512 + Math.sin(i) * 28, 256, (i / 18) * 512, 512);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const wingMembraneMat = new THREE.MeshStandardMaterial({
    map: makeWingMembraneTexture(),
    emissive: 0x0d5285,
    emissiveIntensity: 0.48,
    roughness: 0.32,
    metalness: 0.16,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.88,
  });
  shellMaterials.push(wingMembraneMat);

  function buildDragonWing(sideSign, tag) {
    // Mounted high on dorsal chest (secondary wing girdle — ZERO collision with foreleg shoulders!)
    const wingRoot = new THREE.Group();
    wingRoot.position.set(sideSign * 0.16, 0.19, -0.04);
    chest.add(wingRoot);
    registerJoint(wingRoot, `${tag}翼肩帶`, 0.036);
    registerBone(chest, wingRoot, true);

    const wingShoulder = new THREE.Group();
    wingRoot.add(wingShoulder);

    const wingElbow = new THREE.Group();
    wingElbow.position.set(sideSign * 0.46, 0.16, -0.20);
    wingShoulder.add(wingElbow);
    registerJoint(wingElbow, `${tag}翼肘`, 0.034);
    registerBone(wingRoot, wingElbow, true);

    const wingWrist = new THREE.Group();
    wingWrist.position.set(sideSign * 0.62, 0.22, 0.16);
    wingElbow.add(wingWrist);
    registerJoint(wingWrist, `${tag}翼腕`, 0.036);
    registerBone(wingElbow, wingWrist, true);

    // Muscular Wing-Shoulder Root Pad (fuses the wing root seamlessly into the dragon's upper back!)
    const vbRoot = new VoxelBuilder();
    vbRoot.fillEllipsoid(0, 0, 0, 4.0, 3.8, 4.6, C_SCALE_DK);
    addShell(wingRoot, vbRoot.buildMesh(voxelMat, S_FINE));

    // Voxel Wing Arm Bones (Thick muscular upper arm + sleek armored forearm!)
    const vbArm = new VoxelBuilder();
    vbArm.fillCapsule(0, 0, 0, sideSign * 0.46 / S_FINE, 0.16 / S_FINE, -0.20 / S_FINE, 3.2, 3.2, C_WING_BONE);
    addShell(wingShoulder, vbArm.buildMesh(voxelMat, S_FINE));

    const vbFore = new VoxelBuilder();
    vbFore.fillCapsule(0, 0, 0, sideSign * 0.62 / S_FINE, 0.22 / S_FINE, 0.16 / S_FINE, 2.5, 2.5, C_WING_BONE);
    addShell(wingElbow, vbFore.buildMesh(voxelMat, S_FINE));

    // Fierce Multi-Clawed Wing-Wrist Hand (2 curved ivory/obsidian wing claws at the apex — matching Reference Images #2 & #3!)
    const wClawMat = new THREE.MeshStandardMaterial({ color: C_CLAW, roughness: 0.30 });
    const mainWristClaw = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.145, 8), wClawMat);
    mainWristClaw.rotation.set(0.65, 0, -sideSign * 0.22);
    mainWristClaw.position.set(sideSign * 0.02, 0.07, 0.07);
    addShell(wingWrist, mainWristClaw);

    const subWristClaw = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.095, 8), wClawMat);
    subWristClaw.rotation.set(0.95, 0, -sideSign * 0.10);
    subWristClaw.position.set(sideSign * -0.01, 0.03, 0.09);
    addShell(wingWrist, subWristClaw);

    // 4 Gracefully Curved Scythe-Like Wing Fingers (sweeping majestic medieval wingspan!)
    const fingerSpecs = [
      { mid: [sideSign * 0.52,  0.10,  0.04], tip: [sideSign * 1.04,  0.02, -0.18], hasClaw: true  }, // Finger 0: Long sweeping scythe leading edge!
      { mid: [sideSign * 0.44,  0.02, -0.18], tip: [sideSign * 0.84, -0.08, -0.52], hasClaw: true  }, // Finger 1
      { mid: [sideSign * 0.28, -0.04, -0.34], tip: [sideSign * 0.52, -0.14, -0.74], hasClaw: false }, // Finger 2
      { mid: [sideSign * 0.10, -0.08, -0.36], tip: [sideSign * 0.14, -0.16, -0.72], hasClaw: false }, // Finger 3: Inner trailing spar
    ];
    const fingers = [];
    const fingerTips = [];
    let finger0Mid = null;
    fingerSpecs.forEach((spec, fi) => {
      const fp = new THREE.Group();
      wingWrist.add(fp);
      const tip = new THREE.Group();
      tip.position.set(...spec.tip);
      fp.add(tip);
      if (fi === 0) {
        finger0Mid = new THREE.Group();
        finger0Mid.position.set(...spec.mid);
        fp.add(finger0Mid);
      }
      registerJoint(tip, `${tag}翼指${fi + 1}`, 0.018);
      registerBone(wingWrist, tip, true);
      // 2-segment curved wing finger spar (gives authentic bowed dragon-wing silhouette!)
      const fvb = new VoxelBuilder();
      const r1 = 1.65 - fi * 0.14, r2 = 1.15 - fi * 0.10;
      fvb.fillCapsule(0, 0, 0, spec.mid[0] / S_FINE, spec.mid[1] / S_FINE, spec.mid[2] / S_FINE, r1, r1, C_WING_BONE);
      fvb.fillCapsule(spec.mid[0] / S_FINE, spec.mid[1] / S_FINE, spec.mid[2] / S_FINE, spec.tip[0] / S_FINE, spec.tip[1] / S_FINE, spec.tip[2] / S_FINE, r2, r2, C_WING_BONE);
      addShell(fp, fvb.buildMesh(voxelMat, S_FINE));
      if (spec.hasClaw) {
        const tipClaw = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.075, 6), wClawMat);
        tipClaw.rotation.set(-0.35, 0, -sideSign * 1.15);
        tipClaw.position.set(sideSign * 0.025, -0.01, -0.02);
        addShell(tip, tipClaw);
      }
      fingers.push(fp);
      fingerTips.push(tip);
    });

    // Body anchors along the flank & hip so the wing membrane stays 100% fused to the body with ZERO gap!
    const flankAnchor = new THREE.Group();
    flankAnchor.position.set(sideSign * 0.19, 0.06, -0.02);
    midSpine.add(flankAnchor);
    const hipFlankAnchor = new THREE.Group();
    hipFlankAnchor.position.set(sideSign * 0.19, 0.04, -0.04);
    pelvis.add(hipFlankAnchor);

    // Live Deforming Full Scalloped Bat-Wing Membrane Mesh (100% Continuous, ZERO Gaps Anywhere!):
    // 4 scalloped concave bays × 4 sub-triangles (16) + leading finger0 arch cap (1) + propatagium (1) + wrist-inner-elbow (1) + shoulder-flank-hip body web (2) = 21 smooth UV-mapped triangles!
    const TRI_COUNT = 21;
    const memGeo = new THREE.BufferGeometry();
    const memPos = new Float32Array(TRI_COUNT * 3 * 3);
    const memUV  = new Float32Array(TRI_COUNT * 3 * 2);
    memGeo.setAttribute('position', new THREE.BufferAttribute(memPos, 3));
    memGeo.setAttribute('uv', new THREE.BufferAttribute(memUV, 2));
    const memMesh = new THREE.Mesh(memGeo, wingMembraneMat);
    memMesh.frustumCulled = false;
    memMesh.castShadow = true;
    memMesh.receiveShadow = true;
    root.add(memMesh);
    shellMeshes.push(memMesh);

    return { sideSign, wingRoot, wingShoulder, wingElbow, wingWrist, fingers, fingerTips, finger0Mid, flankAnchor, hipFlankAnchor, memGeo, memPos, memUV };
  }

  const wingL = buildDragonWing( 1, '左');
  const wingR = buildDragonWing(-1, '右');

  // === 7. 4 MUSCULAR REPTILIAN CLAWED LIMBS (5-Joint Forelegs & Z-Hindlegs with Menacing Long Articulated Eagle Talons!) ===
  const clawMat     = new THREE.MeshStandardMaterial({ color: C_CLAW, roughness: 0.24, metalness: 0.12 });
  const clawBaseMat = new THREE.MeshStandardMaterial({ color: C_HORN, roughness: 0.38, metalness: 0.08 });

  function addSplayedClaws(pawPad, scale = 1.0) {
    // Sculpted compact reptilian metacarpal/heel knuckle pad (lets the long splayed eagle digits dominate!)
    const vb = new VoxelBuilder();
    vb.fillEllipsoid(0, 0.2 * FINE_K, 0.4 * FINE_K, 3.6 * scale * FINE_K, 2.2 * scale * FINE_K, 3.4 * scale * FINE_K, C_SCALE_DK);

    // 3 Long Articulated Forward Eagle-Raptor Digits (widely splayed, arched phalanges + hooked razor talons!)
    const frontDigits = [
      { yaw:  0.46, len1: 0.105, len2: 0.082, r: 1.55, clawLen: 0.125, xOff: -0.044 }, // Inner grasping toe
      { yaw:  0.00, len1: 0.125, len2: 0.095, r: 1.72, clawLen: 0.145, xOff:  0.000 }, // Longest central killing talon!
      { yaw: -0.46, len1: 0.105, len2: 0.082, r: 1.55, clawLen: 0.125, xOff:  0.044 }, // Outer grasping toe
    ];
    for (const d of frontDigits) {
      const sx = Math.sin(d.yaw), cz = Math.cos(d.yaw);
      const l1 = d.len1 * scale, l2 = d.len2 * scale;
      // Knuckle 0 -> Arched Mid-Knuckle 1 -> Distal Tip 2 (classic arched raptor/eagle toe silhouette!)
      const p0x = d.xOff * scale, p0y = 0.004 * scale, p0z = 0.032 * scale;
      const p1x = p0x + sx * l1,  p1y = 0.016 * scale, p1z = p0z + cz * l1;
      const p2x = p1x + sx * l2,  p2y = -0.018 * scale, p2z = p1z + cz * l2;

      vb.fillCapsule(p0x / S_FINE, p0y / S_FINE, p0z / S_FINE, p1x / S_FINE, p1y / S_FINE, p1z / S_FINE, d.r * scale, d.r * scale, C_SCALE_DK);
      vb.fillCapsule(p1x / S_FINE, p1y / S_FINE, p1z / S_FINE, p2x / S_FINE, p2y / S_FINE, p2z / S_FINE, (d.r * 0.84) * scale, (d.r * 0.84) * scale, C_SCALE);

      // 2-Part Hooked Eagle Talon (dark obsidian base sheath + curved downward-hooking ivory/bone blade!)
      const talonGroup = new THREE.Group();
      talonGroup.position.set(p2x, p2y, p2z);
      talonGroup.rotation.y = d.yaw;
      pawPad.add(talonGroup);

      const baseCone = new THREE.Mesh(new THREE.ConeGeometry(0.020 * scale, d.clawLen * 0.56 * scale, 8), clawBaseMat);
      baseCone.rotation.x = Math.PI * 0.42;
      baseCone.position.set(0, -0.002 * scale, d.clawLen * 0.24 * scale);
      addShell(talonGroup, baseCone);

      const hookTip = new THREE.Mesh(new THREE.ConeGeometry(0.015 * scale, d.clawLen * 0.72 * scale, 8), clawMat);
      hookTip.rotation.x = Math.PI * 0.62; // sharp downward eagle-talon hook!
      hookTip.position.set(0, -0.018 * scale, d.clawLen * 0.52 * scale);
      addShell(talonGroup, hookTip);
    }

    // 1 Long Opposable Rear Eagle Hallux (Back Grasping Talon for predatory grip!)
    const hl1 = 0.092 * scale, hl2 = 0.068 * scale;
    const h0y = 0.006 * scale, h0z = -0.032 * scale;
    const h1y = 0.014 * scale, h1z = h0z - hl1;
    const h2y = -0.014 * scale, h2z = h1z - hl2;
    vb.fillCapsule(0, h0y / S_FINE, h0z / S_FINE, 0, h1y / S_FINE, h1z / S_FINE, 1.50 * scale, 1.50 * scale, C_SCALE_DK);
    vb.fillCapsule(0, h1y / S_FINE, h1z / S_FINE, 0, h2y / S_FINE, h2z / S_FINE, 1.25 * scale, 1.25 * scale, C_SCALE);

    const rearTalon = new THREE.Group();
    rearTalon.position.set(0, h2y, h2z);
    pawPad.add(rearTalon);
    const rBase = new THREE.Mesh(new THREE.ConeGeometry(0.018 * scale, 0.064 * scale, 8), clawBaseMat);
    rBase.rotation.x = -Math.PI * 0.44;
    rBase.position.set(0, -0.002 * scale, -0.026 * scale);
    addShell(rearTalon, rBase);
    const rTip = new THREE.Mesh(new THREE.ConeGeometry(0.013 * scale, 0.082 * scale, 8), clawMat);
    rTip.rotation.x = -Math.PI * 0.64; // hooked downward rear raptor claw!
    rTip.position.set(0, -0.018 * scale, -0.056 * scale);
    addShell(rearTalon, rTip);

    addShell(pawPad, vb.buildMesh(voxelMat, S_FINE));
  }

  function buildForeleg(sideSign, tag) {
    const scapula = new THREE.Group();
    scapula.position.set(sideSign * 0.22, 0.12, -0.02);
    chest.add(scapula);
    registerJoint(scapula, `${tag}肩胛`, 0.036);
    registerBone(chest, scapula);

    const shoulder = new THREE.Group();
    shoulder.position.set(sideSign * 0.07, -0.17, 0.16);
    scapula.add(shoulder);
    registerJoint(shoulder, `${tag}肩`, 0.042);
    registerBone(scapula, shoulder);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 2, 0, sideSign * 1.1, -11.5, -6.5, 5.6, 6.0, dragonLimbColor);
      addShell(shoulder, vb.buildMesh(voxelMat));
    }

    const elbow = new THREE.Group();
    elbow.position.set(sideSign * 0.025, -0.25, -0.14);
    shoulder.add(elbow);
    registerJoint(elbow, `${tag}肘`, 0.036);
    registerBone(shoulder, elbow);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 1, 0, -sideSign * 1.1, -13.8, 3.0, 4.2, 4.4, dragonLimbColor);
      addShell(elbow, vb.buildMesh(voxelMat));
    }

    const wrist = new THREE.Group();
    wrist.position.set(-sideSign * 0.025, -0.31, 0.07);
    elbow.add(wrist);
    registerJoint(wrist, `${tag}腕`, 0.032);
    registerBone(elbow, wrist);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 0, 0, 0, -5.8, 2.5, 3.3, 3.5, C_SCALE_DK);
      addShell(wrist, vb.buildMesh(voxelMat));
    }

    const pawPad = new THREE.Group();
    pawPad.position.set(0, -0.13, 0.06);
    wrist.add(pawPad);
    registerJoint(pawPad, `${tag}前爪掌`, 0.028);
    registerBone(wrist, pawPad);
    addSplayedClaws(pawPad, 1.15);

    const toeTip = new THREE.Group();
    toeTip.position.set(0, -0.02, 0.24);
    pawPad.add(toeTip);
    registerJoint(toeTip, `${tag}前爪尖`, 0.020);
    registerBone(pawPad, toeTip);

    return { scapula, shoulder, elbow, wrist, pawPad, toeTip, baseScapX: sideSign * 0.22 };
  }

  function buildHindleg(sideSign, tag) {
    const hip = new THREE.Group();
    hip.position.set(sideSign * 0.28, 0.02, -0.02);
    pelvis.add(hip);
    registerJoint(hip, `${tag}髖`, 0.044);
    registerBone(pelvis, hip);
    {
      // HUGE Muscular Medieval Dragon Thigh / Haunch Drumstick (matches BOTH side & top-down white sketches!)
      const vb = new VoxelBuilder();
      vb.fillEllipsoid(sideSign * 1.2, -3.5, 1.5, 7.6, 9.8, 9.6, dragonLimbColor);
      vb.fillCapsule(0, 2, 0, sideSign * 1.6, -11.8, 5.8, 6.8, 7.8, dragonLimbColor);
      addShell(hip, vb.buildMesh(voxelMat));
    }

    const knee = new THREE.Group();
    knee.position.set(sideSign * 0.038, -0.26, 0.13);
    hip.add(knee);
    registerJoint(knee, `${tag}膝`, 0.038);
    registerBone(hip, knee);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 1, 0, -sideSign * 1.8, -11.4, -7.8, 5.0, 5.4, dragonLimbColor);
      addShell(knee, vb.buildMesh(voxelMat));
    }

    const hock = new THREE.Group();
    hock.position.set(-sideSign * 0.040, -0.25, -0.18);
    knee.add(hock);
    registerJoint(hock, `${tag}飛節`, 0.036);
    registerBone(knee, hock);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 1, 0, 0, -10.0, 3.8, 3.8, 4.1, C_SCALE_DK);
      addShell(hock, vb.buildMesh(voxelMat));
    }

    const pawPad = new THREE.Group();
    pawPad.position.set(0, -0.22, 0.09);
    hock.add(pawPad);
    registerJoint(pawPad, `${tag}後爪掌`, 0.030);
    registerBone(hock, pawPad);
    addSplayedClaws(pawPad, 1.25);

    const toeTip = new THREE.Group();
    toeTip.position.set(0, -0.02, 0.26);
    pawPad.add(toeTip);
    registerJoint(toeTip, `${tag}後爪尖`, 0.020);
    registerBone(pawPad, toeTip);

    return { hip, knee, hock, pawPad, toeTip };
  }

  const legFL = buildForeleg( 1, '左前');
  const legFR = buildForeleg(-1, '右前');
  const legHL = buildHindleg( 1, '左後');
  const legHR = buildHindleg(-1, '右後');

  // === 8. 8-SEGMENT MASSIVE THICK & LONG WHIPPING DRAGON TAIL WITH DORSAL SPINES & SCYTHE BLADE TIP! ===
  const tailSegs = [];
  let tailParent = pelvis;
  const tailOffsets = [
    [0,  0.02, -0.22],
    [0, -0.02, -0.29],
    [0, -0.03, -0.29],
    [0, -0.02, -0.28],
    [0,  0.00, -0.27],
    [0,  0.02, -0.26],
    [0,  0.04, -0.25],
    [0,  0.05, -0.24],
  ];
  const tailRadii = [8.4, 7.2, 6.1, 5.1, 4.2, 3.3, 2.5, 1.8];
  for (let i = 0; i < 8; i++) {
    const tp = new THREE.Group();
    tp.position.set(...tailOffsets[i]);
    tailParent.add(tp);
    registerJoint(tp, `龍尾${i + 1}`, 0.034 - i * 0.0025);
    registerBone(tailParent, tp);
    const vb = new VoxelBuilder();
    const r = tailRadii[i] * FINE_K;
    const capLen = (i < 4 ? -14.2 : -13.2) * FINE_K;
    vb.fillCapsule(0, 0, 0, 0, -0.4 * FINE_K, capLen, r, r * 1.06, (x, y, z, t) => {
      if (y / FINE_K < -tailRadii[i] * 0.42) return C_BELLY_SH;
      if (Math.abs(Math.floor(z / (4.5 * FINE_K))) % 2 === 0 && y > 0) return C_SCALE_DK;
      return C_SCALE;
    });
    // Prominent Dorsal Golden Tail Spines
    const spH = (3.8 - i * 0.22) * FINE_K;
    vb.fillCapsule(0, r * 0.84, -4.5 * FINE_K, 0, r * 0.84 + spH, -7.8 * FINE_K, 1.25 * FINE_K, 1.55 * FINE_K, C_GOLD_SP);
    if (i < 4) {
      vb.fillCapsule(0, r * 0.82, -10.0 * FINE_K, 0, r * 0.82 + spH * 0.85, -12.8 * FINE_K, 1.1 * FINE_K, 1.35 * FINE_K, C_GOLD_SP);
    }
    // Fierce Curved Scythe / Spade Dragon Tail Weapon Blade on the last segment!
    if (i === 7) {
      vb.fillEllipsoid(0, 1.2 * FINE_K, -14.5 * FINE_K, 6.4 * FINE_K, 1.6 * FINE_K, 7.2 * FINE_K, (x, y, z) => (Math.abs(x) > 3.5 * FINE_K ? C_GOLD_SP : C_SCALE_DK));
      // Swept upturned obsidian scythe tip (matches the ferocious curling tip in the sketch!)
      vb.fillCapsule(0, 1.4 * FINE_K, -18.5 * FINE_K, 0, 6.2 * FINE_K, -24.0 * FINE_K, 1.6 * FINE_K, 1.9 * FINE_K, C_HORN);
    }
    addShell(tp, vb.buildMesh(voxelMat, S_FINE));
    tailSegs.push(tp);
    tailParent = tp;
  }
  const tailTip = new THREE.Group();
  tailTip.position.set(0, 0.08, -0.34);
  tailParent.add(tailTip);
  registerJoint(tailTip, '尾刃', 0.022);
  registerBone(tailParent, tailTip);

  // === 8B. 🌊 GROUND OCEANIC SUMMONING CIRCLE + SWIRLING WAVE VORTEX + LIVE SHIMMERING STORMY OCEAN + SEA-MONSTER LEGION (Sharks, Octopuses, Swordfish, Flying Fish!) ===
  const summonGroup = new THREE.Group();
  summonGroup.visible = false;
  root.add(summonGroup);

  function makeSummonCircleTexture(isInner = false) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    const ctx = cv.getContext('2d');
    const cx = 256, cy = 256;

    const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, 248);
    if (isInner) {
      bg.addColorStop(0.00, 'rgba(230, 252, 255, 0.85)');
      bg.addColorStop(0.30, 'rgba(56, 189, 248, 0.55)');
      bg.addColorStop(0.72, 'rgba(3, 105, 161, 0.22)');
      bg.addColorStop(1.00, 'rgba(8, 47, 73, 0.0)');
    } else {
      bg.addColorStop(0.00, 'rgba(14, 165, 233, 0.12)');
      bg.addColorStop(0.70, 'rgba(2, 132, 199, 0.28)');
      bg.addColorStop(0.92, 'rgba(125, 211, 252, 0.50)');
      bg.addColorStop(1.00, 'rgba(8, 47, 73, 0.0)');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = isInner ? '#e0f8ff' : '#38bdf8';
    ctx.shadowColor = '#0ea5e9';
    ctx.shadowBlur = 16;

    if (!isInner) {
      for (const [r, lw] of [[236, 6], [220, 3], [174, 4]]) {
        ctx.lineWidth = lw;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      }
      // 6-pointed frost-crystal & tidal star
      ctx.lineWidth = 4.5;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * 218, cy + Math.sin(a) * 218);
        ctx.stroke();
      }
      ctx.fillStyle = '#e0f8ff';
      ctx.font = 'bold 24px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const runes = ['❄','ᛉ','ᛚ','ᚹ','❄','ᛟ','ᛇ','ᛃ','❄','ᛞ','ᛒ','ᛏ','❄','ᛊ','ᛈ','ᚾ','❄','ᚺ','ᚷ','ᚱ'];
      for (let i = 0; i < runes.length; i++) {
        const a = (i / runes.length) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * 198, cy + Math.sin(a) * 198);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillText(runes[i], 0, 0);
        ctx.restore();
      }
    } else {
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, 134, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 82, 0, Math.PI * 2); ctx.stroke();
      for (const rot of [0, Math.PI]) {
        ctx.beginPath();
        for (let i = 0; i <= 3; i++) {
          const a = rot + (i * Math.PI * 2) / 3;
          const x = cx + Math.cos(a) * 134, y = cy + Math.sin(a) * 134;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Horizontal Ground Summoning Circle (lies right on the ground under & around the Ice Dragon!)
  const circlePivot = new THREE.Group();
  circlePivot.position.set(0, 0.05, 0.25);
  circlePivot.rotation.x = -Math.PI * 0.5;
  summonGroup.add(circlePivot);

  const outerCircleMat = new THREE.MeshBasicMaterial({
    map: makeSummonCircleTexture(false), transparent: true, opacity: 0.95,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const innerCircleMat = new THREE.MeshBasicMaterial({
    map: makeSummonCircleTexture(true), transparent: true, opacity: 0.92,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const outerCircleMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), outerCircleMat);
  const innerCircleMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), innerCircleMat);
  innerCircleMesh.position.z = 0.03;
  circlePivot.add(outerCircleMesh, innerCircleMesh);

  const summonLight = new THREE.PointLight(0x38bdf8, 0, 14.0);
  summonLight.position.set(0, 1.4, 0.4);
  summonGroup.add(summonLight);

  // Rotating Swirling 3D Ocean Wave Vortex Rings (spin around the ground summoning circle!)
  const vortexGroup = new THREE.Group();
  vortexGroup.position.set(0, 0.02, 0.25);
  summonGroup.add(vortexGroup);
  const vortexRings = [];
  for (let i = 0; i < 4; i++) {
    const r = 1.65 + i * 0.68;
    const h = 0.55 + i * 0.22;
    const vGeo = new THREE.CylinderGeometry(r * 1.18, r * 0.92, h, 36, 4, true);
    const vPos = vGeo.attributes.position;
    for (let vi = 0; vi < vPos.count; vi++) {
      const vx = vPos.getX(vi), vy = vPos.getY(vi), vz = vPos.getZ(vi);
      const ang = Math.atan2(vz, vx);
      const crest = Math.sin(ang * 5 + i * 1.4) * 0.16 * ((vy + h * 0.5) / h);
      vPos.setY(vi, vy + crest);
    }
    vGeo.computeVertexNormals();
    const vMat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0x0ea5e9 : 0x7dd3fc,
      emissive: 0x0369a1, emissiveIntensity: 0.55,
      roughness: 0.14, metalness: 0.42,
      transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false,
    });
    const vm = new THREE.Mesh(vGeo, vMat);
    vm.position.y = h * 0.45;
    vortexGroup.add(vm);
    vortexRings.push({ mesh: vm, mat: vMat, spd: (i % 2 === 0 ? 1 : -1) * (1.8 - i * 0.22) });
  }

  // Live-Deforming Churning Stormy Ocean Floor (Real-time multi-wave vertex displacement + dynamic shimmering specular wave glints!)
  const oceanGeo = new THREE.PlaneGeometry(24, 24, 52, 52);
  oceanGeo.rotateX(-Math.PI * 0.5);
  const oceanBaseXZ = new Float32Array(oceanGeo.attributes.position.count * 2);
  {
    const p = oceanGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      oceanBaseXZ[i * 2]     = p.getX(i);
      oceanBaseXZ[i * 2 + 1] = p.getZ(i);
    }
  }
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x084b83,
    emissive: 0x052d56,
    emissiveIntensity: 0.50,
    roughness: 0.10, // crisp shimmering moonlight & aurora specular glints on every wave crest!
    metalness: 0.62,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.y = 0.04;
  oceanMesh.receiveShadow = true;
  summonGroup.add(oceanMesh);

  // === Build 4 Shared-Geometry Aquatic Sea-Monster Species (Sharks, Octopuses, Swordfish, Flying Fish!) ===
  const seaGeos = (() => {
    const S_SEA = 0.022;

    // 1. 🦈 SHARK (Sleek predator body + dorsal fin + articulated tail + snapping jaw!)
    const shBody = new VoxelBuilder();
    shBody.fillCapsule(0, 0, -10, 0, 0.4, 12, 3.6, 3.8, (x, y) => (y < -0.6 ? 0xe2eef8 : (y > 2.0 ? 0x1e3a5f : 0x3b6998)));
    shBody.fillCapsule(0, 0.8, 10, 0, 0.2, 17, 2.4, 2.2, (x, y) => (y < 0 ? 0xe2eef8 : 0x3b6998)); // pointed snout
    shBody.fillCapsule(0, 3.2, 1, 0, 10.5, -4, 1.0, 2.4, 0x1e3a5f); // iconic shark dorsal fin!
    for (const s of [-1, 1]) shBody.fillCapsule(s * 3.0, -1.0, 4, s * 10.5, -3.2, -1, 1.0, 2.6, 0x2a527a); // pectoral fins
    shBody.set(-2, 1, 13, 0x0b0f19); shBody.set(2, 1, 13, 0x0b0f19);
    const shJaw = new VoxelBuilder();
    shJaw.fillCapsule(0, -0.5, 0, 0, -1.0, 6.5, 1.8, 1.4, 0xe2eef8);
    shJaw.set(-1, 0.2, 5.5, 0xffffff); shJaw.set(1, 0.2, 5.5, 0xffffff);
    const shTail = new VoxelBuilder();
    shTail.fillCapsule(0, 0, 0, 0, 0, -11, 1.8, 2.0, 0x3b6998);
    shTail.fillCapsule(0, 0, -10, 0, 7.8, -16, 0.9, 2.2, 0x1e3a5f);
    shTail.fillCapsule(0, 0, -10, 0, -5.5, -14.5, 0.9, 1.8, 0x2a527a);

    // 2. 🐙 OCTOPUS (Bulbous crimson-violet mantle + glowing eyes + 6 writhing tentacles!)
    const ocBody = new VoxelBuilder();
    ocBody.fillEllipsoid(0, 5.5, 0, 5.2, 6.5, 5.6, (x, y) => (y > 8 ? 0x6b21a8 : 0x9333ea));
    ocBody.fillEllipsoid(0, 1.2, 0, 4.4, 3.0, 4.4, 0x7e22ce);
    ocBody.set(-3, 2, 4, 0xfef08a); ocBody.set(3, 2, 4, 0xfef08a);
    const ocTent = new VoxelBuilder();
    ocTent.fillCapsule(0, 0, 0, 0, -2.5, 11, 1.35, 1.35, (x, y) => (y < -0.5 ? 0xe9d5ff : 0x9333ea));
    ocTent.fillCapsule(0, -2.5, 11, 0, 1.5, 20, 0.85, 0.85, 0xa855f7);

    // 3. 🗡️ SWORDFISH (Metallic cobalt-silver spearhead body + long razor bill-sword + tall sail fin!)
    const swBody = new VoxelBuilder();
    swBody.fillCapsule(0, 0, -11, 0, 0.2, 10, 2.6, 2.8, (x, y) => (y < -0.5 ? 0xe0f2fe : (y > 1.4 ? 0x0c4a6e : 0x0284c7)));
    swBody.fillCapsule(0, 0.5, 10, 0, 0.5, 29, 0.65, 0.75, 0xe0f8ff); // LONG RAZOR SWORD BILL!
    swBody.fillCapsule(0, 2.6, 3, 0, 9.8, -3, 0.75, 2.8, 0x0369a1);   // tall sickle dorsal fin
    for (const s of [-1, 1]) swBody.fillCapsule(s * 2.2, -0.8, 3, s * 7.5, -2.4, -2, 0.7, 1.8, 0x0284c7);
    const swTail = new VoxelBuilder();
    swTail.fillCapsule(0, 0, 0, 0, 0, -8, 1.2, 1.4, 0x0284c7);
    swTail.fillCapsule(0, 0, -7, 0, 6.2, -12, 0.7, 1.6, 0x0c4a6e);
    swTail.fillCapsule(0, 0, -7, 0, -6.2, -12, 0.7, 1.6, 0x0c4a6e);

    // 4. 🐟 FLYING FISH (Iridescent cyan-silver torpedo + wide translucent glider wings!)
    const ffBody = new VoxelBuilder();
    ffBody.fillCapsule(0, 0, -6, 0, 0, 7, 1.7, 1.9, (x, y) => (y < -0.4 ? 0xf0f9ff : 0x38bdf8));
    ffBody.fillCapsule(0, 0, -6, 0, 3.2, -10, 0.5, 1.2, 0x0284c7);
    ffBody.fillCapsule(0, 0, -6, 0, -4.0, -11, 0.5, 1.2, 0x0284c7);
    const makeFfWing = (s) => {
      const wv = new VoxelBuilder();
      wv.fillCapsule(0, 0, 1, s * 11, 0.6, -2, 0.55, 2.6, 0xbae6fd);
      return wv.buildMesh(voxelMat, S_SEA).geometry;
    };

    return {
      shark: { body: shBody.buildMesh(voxelMat, S_SEA).geometry, jaw: shJaw.buildMesh(voxelMat, S_SEA).geometry, tail: shTail.buildMesh(voxelMat, S_SEA).geometry },
      octopus: { body: ocBody.buildMesh(voxelMat, S_SEA).geometry, tent: ocTent.buildMesh(voxelMat, S_SEA).geometry },
      swordfish: { body: swBody.buildMesh(voxelMat, S_SEA).geometry, tail: swTail.buildMesh(voxelMat, S_SEA).geometry },
      flyingfish: { body: ffBody.buildMesh(voxelMat, S_SEA).geometry, wingL: makeFfWing(1), wingR: makeFfWing(-1) },
    };
  })();

  function buildSeaCreature(kind) {
    const g = new THREE.Group();
    if (kind === 'shark') {
      g.add(new THREE.Mesh(seaGeos.shark.body, voxelMat));
      const jaw = new THREE.Group(); jaw.position.set(0, -0.04, 0.22); jaw.add(new THREE.Mesh(seaGeos.shark.jaw, voxelMat)); g.add(jaw);
      const tail = new THREE.Group(); tail.position.set(0, 0, -0.22); tail.add(new THREE.Mesh(seaGeos.shark.tail, voxelMat)); g.add(tail);
      return { group: g, kind, jaw, tail };
    }
    if (kind === 'octopus') {
      g.add(new THREE.Mesh(seaGeos.octopus.body, voxelMat));
      const tentacles = [];
      for (let k = 0; k < 6; k++) {
        const tp = new THREE.Group();
        const a = (k / 6) * Math.PI * 2;
        tp.position.set(Math.sin(a) * 0.08, 0.02, Math.cos(a) * 0.08);
        tp.rotation.y = a;
        tp.add(new THREE.Mesh(seaGeos.octopus.tent, voxelMat));
        g.add(tp);
        tentacles.push(tp);
      }
      return { group: g, kind, tentacles };
    }
    if (kind === 'swordfish') {
      g.add(new THREE.Mesh(seaGeos.swordfish.body, voxelMat));
      const tail = new THREE.Group(); tail.position.set(0, 0, -0.24); tail.add(new THREE.Mesh(seaGeos.swordfish.tail, voxelMat)); g.add(tail);
      return { group: g, kind, tail };
    }
    // flyingfish
    g.add(new THREE.Mesh(seaGeos.flyingfish.body, voxelMat));
    const wingL = new THREE.Group(); wingL.position.set( 0.04, 0.02, 0.04); wingL.add(new THREE.Mesh(seaGeos.flyingfish.wingL, voxelMat)); g.add(wingL);
    const wingR = new THREE.Group(); wingR.position.set(-0.04, 0.02, 0.04); wingR.add(new THREE.Mesh(seaGeos.flyingfish.wingR, voxelMat)); g.add(wingR);
    return { group: g, kind: 'flyingfish', wingL, wingR };
  }

  // 28 Aquatic Sea Monsters (Sharks, Octopuses, Swordfish, Flying Fish schools!)
  const seaKinds = [
    'shark', 'shark', 'shark', 'shark', 'shark', 'shark',
    'octopus', 'octopus', 'octopus', 'octopus', 'octopus',
    'swordfish', 'swordfish', 'swordfish', 'swordfish', 'swordfish', 'swordfish',
    'flyingfish', 'flyingfish', 'flyingfish', 'flyingfish', 'flyingfish', 'flyingfish', 'flyingfish', 'flyingfish', 'flyingfish', 'flyingfish', 'flyingfish',
  ];
  let lastSummonRollT = 999;
  const seaHorde = seaKinds.map((kind) => {
    const c = buildSeaCreature(kind);
    c.group.visible = false;
    summonGroup.add(c.group);
    return { ...c, spec: {} };
  });

  function rollSeaSwarm() {
    for (let i = 0; i < seaHorde.length; i++) {
      const c = seaHorde[i];
      const side = (i % 2 === 0 ? 1 : -1);
      c.spec = {
        side,
        x0: side * (1.2 + Math.random() * 4.2),
        z0: -4.2 + Math.random() * 5.0,
        radius: 2.2 + Math.random() * 3.2,
        ang0: Math.random() * Math.PI * 2,
        delay: (i / seaHorde.length) * 4.8 + Math.random() * 0.4,
        sc: c.kind === 'flyingfish' ? (0.68 + Math.random() * 0.25) : (0.95 + Math.random() * 0.40),
        spd: 0.85 + Math.random() * 0.45,
        ph: Math.random() * Math.PI * 2,
      };
    }
  }
  rollSeaSwarm();

  // === 9. X-Ray Transparency & Live Membrane + Skeleton Sync ===
  let xrayEnabled = false;
  let shellOpacity = 1.0;

  function applyShellVisuals() {
    const effOp = xrayEnabled ? Math.min(shellOpacity, 0.16) : shellOpacity;
    const isTrans = effOp < 0.99;
    for (const m of shellMaterials) {
      m.transparent = isTrans || m === wingMembraneMat;
      m.opacity = (m === wingMembraneMat) ? Math.min(0.88, effOp) : effOp;
      m.depthWrite = !isTrans && m !== wingMembraneMat;
      m.needsUpdate = true;
    }
    for (const mesh of shellMeshes) {
      mesh.visible = effOp > 0.01;
      mesh.castShadow = !isTrans;
    }
    skelGroup.visible = xrayEnabled;
    skelRibGroup.visible = xrayEnabled;
  }
  function setSkeletonXRay(enabled, customOp = null) {
    xrayEnabled = Boolean(enabled);
    shellOpacity = customOp !== null ? THREE.MathUtils.clamp(customOp, 0, 1) : (xrayEnabled ? 0.14 : 1.0);
    applyShellVisuals();
  }
  function setShellOpacity(op) {
    shellOpacity = THREE.MathUtils.clamp(op, 0, 1);
    applyShellVisuals();
  }

  const _invRoot = new THREE.Matrix4();
  const _pA = new THREE.Vector3();
  const _pB = new THREE.Vector3();
  const _mid = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _quat = new THREE.Quaternion();
  const _wPts = Array.from({ length: 10 }, () => new THREE.Vector3());
  const _scMid = new THREE.Vector3();
  const _scP0  = new THREE.Vector3();
  const _scP1  = new THREE.Vector3();

  const localPos = (pivot, out = new THREE.Vector3()) => pivot.getWorldPosition(out).applyMatrix4(_invRoot);

  function updateWingMembrane(w) {
    // 0: wrist, 1..4: fingerTips[0..3], 5: elbow, 6: flankAnchor, 7: wingRoot, 8: hipFlankAnchor, 9: finger0Mid
    localPos(w.wingWrist, _wPts[0]);
    for (let i = 0; i < 4; i++) localPos(w.fingerTips[i], _wPts[i + 1]);
    localPos(w.wingElbow, _wPts[5]);
    localPos(w.flankAnchor, _wPts[6]);
    localPos(w.wingRoot, _wPts[7]);
    localPos(w.hipFlankAnchor, _wPts[8]);
    localPos(w.finger0Mid, _wPts[9]);

    let pk = 0, uk = 0;
    const pushTri = (a, b, c, ua, va, ub, vb, uc, vc) => {
      w.memPos[pk++] = a.x; w.memPos[pk++] = a.y; w.memPos[pk++] = a.z;
      w.memPos[pk++] = b.x; w.memPos[pk++] = b.y; w.memPos[pk++] = b.z;
      w.memPos[pk++] = c.x; w.memPos[pk++] = c.y; w.memPos[pk++] = c.z;
      w.memUV[uk++] = ua; w.memUV[uk++] = va;
      w.memUV[uk++] = ub; w.memUV[uk++] = vb;
      w.memUV[uk++] = uc; w.memUV[uk++] = vc;
    };

    // Helper: 4-subdivision scalloped concave bat-wing bay (pulls midpoint inward toward apex for authentic dragon wing arch!)
    const pushScallopedBay = (apex, tipA, tipB, curveDepth = 0.24) => {
      _scMid.addVectors(tipA, tipB).multiplyScalar(0.5).lerp(apex, curveDepth);
      const steps = 4;
      for (let i = 0; i < steps; i++) {
        const t0 = i / steps, t1 = (i + 1) / steps;
        const q = (t, out) => {
          const it = 1 - t;
          out.set(
            it * it * tipA.x + 2 * it * t * _scMid.x + t * t * tipB.x,
            it * it * tipA.y + 2 * it * t * _scMid.y + t * t * tipB.y,
            it * it * tipA.z + 2 * it * t * _scMid.z + t * t * tipB.z
          );
        };
        q(t0, _scP0); q(t1, _scP1);
        pushTri(apex, _scP0, _scP1, 0.5, 0.05, t0, 0.95, t1, 0.95);
      }
    };

    // 4 Iconic Lush Scalloped Concave Dragon Wing Bays (16 triangles — fuller membrane!)
    pushScallopedBay(_wPts[0], _wPts[1], _wPts[2], 0.18); // Bay 1: finger0 -> finger1
    pushScallopedBay(_wPts[0], _wPts[2], _wPts[3], 0.18); // Bay 2: finger1 -> finger2
    pushScallopedBay(_wPts[0], _wPts[3], _wPts[4], 0.16); // Bay 3: finger2 -> finger3
    pushScallopedBay(_wPts[5], _wPts[4], _wPts[8], 0.20); // Bay 4: finger3 -> hipFlank (full lush trailing bay!)

    // Inner Seamless Propatagium, Bowed Leading-Edge Arch & Complete Body-Fused Web (5 triangles -> 100% FULL, ZERO GAPS!)
    pushTri(_wPts[0], _wPts[9], _wPts[1], 0.1, 0.05, 0.55, 0.05, 0.95, 0.15); // seals bowed leading-edge finger0 crescent!
    pushTri(_wPts[7], _wPts[0], _wPts[5], 0.1, 0.1, 0.9, 0.1, 0.5, 0.6);      // leading-edge propatagium (shoulder -> wrist -> elbow)
    pushTri(_wPts[0], _wPts[4], _wPts[5], 0.5, 0.1, 0.8, 0.8, 0.2, 0.7);      // wrist -> inner finger -> elbow
    pushTri(_wPts[7], _wPts[5], _wPts[6], 0.1, 0.2, 0.7, 0.5, 0.2, 0.7);      // shoulder -> elbow -> mid-flank
    pushTri(_wPts[5], _wPts[6], _wPts[8], 0.7, 0.5, 0.2, 0.7, 0.1, 0.95);     // elbow -> mid-flank -> hip-flank (closes waist gap 100%!)

    w.memGeo.attributes.position.needsUpdate = true;
    w.memGeo.attributes.uv.needsUpdate = true;
    w.memGeo.computeVertexNormals();
  }

  function syncSkeletonOverlay() {
    root.updateMatrixWorld(true);
    _invRoot.copy(root.matrixWorld).invert();
    updateWingMembrane(wingL);
    updateWingMembrane(wingR);

    if (!skelGroup.visible) return;
    for (const j of jointNodes) {
      localPos(j.pivot, _pA);
      j.mesh.position.copy(_pA);
    }
    for (const b of boneLinks) {
      localPos(b.aPivot, _pA);
      localPos(b.bPivot, _pB);
      _dir.subVectors(_pB, _pA);
      const len = _dir.length();
      if (len < 1e-4) { b.mesh.visible = false; continue; }
      b.mesh.visible = true;
      _mid.addVectors(_pA, _pB).multiplyScalar(0.5);
      b.mesh.position.copy(_mid);
      b.mesh.scale.set(1, len, 1);
      _quat.setFromUnitVectors(_up, _dir.normalize());
      b.mesh.quaternion.copy(_quat);
    }
  }

  // === 10. 2-Bone Analytical Quadruped IK (Same Zero-Fracture Engine as Block Tiger!) ===
  const FL_L1 = Math.hypot(-0.25, -0.14);
  const FL_L2 = Math.hypot(-0.31,  0.07);
  const FL_A1_REST = Math.atan2(-0.14, 0.25);
  const FL_A2_REST = Math.atan2( 0.07, 0.31);
  const HL_L1 = Math.hypot(-0.26,  0.12);
  const HL_L2 = Math.hypot(-0.25, -0.16);
  const HL_A1_REST = Math.atan2( 0.12, 0.26);
  const HL_A2_REST = Math.atan2(-0.16, 0.25);
  const PAW_PAD_H = 0.068;

  function solveForelegIK(leg, targetPawY, targetPawZ, lift) {
    root.updateMatrixWorld(true);
    _invRoot.copy(root.matrixWorld).invert();
    localPos(leg.shoulder, _pA);
    const wristTargetY = targetPawY + 0.130 + lift * 0.04;
    const wristTargetZ = targetPawZ - 0.058;
    const dy = wristTargetY - _pA.y;
    const dz = wristTargetZ - _pA.z;
    const D = THREE.MathUtils.clamp(Math.hypot(dy, dz), Math.abs(FL_L1 - FL_L2) + 0.04, FL_L1 + FL_L2 - 0.015);
    const targetAng = Math.atan2(dz, -dy);
    const angA = Math.acos(THREE.MathUtils.clamp((FL_L1 * FL_L1 + D * D - FL_L2 * FL_L2) / (2 * FL_L1 * D), -1, 1));
    const angB = Math.acos(THREE.MathUtils.clamp((FL_L1 * FL_L1 + FL_L2 * FL_L2 - D * D) / (2 * FL_L1 * FL_L2), -1, 1));
    const a1 = targetAng - angA;
    const a2 = a1 + (Math.PI - angB);
    const parentPitch = bodyPivot.rotation.x + midSpine.rotation.x + lumbarFront1.rotation.x + lumbarFront2.rotation.x + chest.rotation.x + leg.scapula.rotation.x;
    leg.shoulder.rotation.x = -(a1 - FL_A1_REST) - parentPitch;
    leg.elbow.rotation.x = -(a2 - a1) + (FL_A2_REST - FL_A1_REST);
    const forearmWorldPitch = parentPitch + leg.shoulder.rotation.x + leg.elbow.rotation.x;
    const ls = lift * lift * (3 - 2 * lift);
    const desiredWristWorld = THREE.MathUtils.lerp(-0.06, 0.40, ls);
    leg.wrist.rotation.x = desiredWristWorld - forearmWorldPitch;
    const wristWorldPitch = forearmWorldPitch + leg.wrist.rotation.x;
    leg.pawPad.rotation.x = THREE.MathUtils.lerp(-wristWorldPitch, 0.30, ls);
  }

  function solveHindlegIK(leg, targetPawY, targetPawZ, lift) {
    root.updateMatrixWorld(true);
    _invRoot.copy(root.matrixWorld).invert();
    localPos(leg.hip, _pA);
    const hockTargetY = targetPawY + 0.215 + lift * 0.03;
    const hockTargetZ = targetPawZ - 0.095 - lift * 0.04;
    const dy = hockTargetY - _pA.y;
    const dz = hockTargetZ - _pA.z;
    const D = THREE.MathUtils.clamp(Math.hypot(dy, dz), Math.abs(HL_L1 - HL_L2) + 0.04, HL_L1 + HL_L2 - 0.015);
    const targetAng = Math.atan2(dz, -dy);
    const angA = Math.acos(THREE.MathUtils.clamp((HL_L1 * HL_L1 + D * D - HL_L2 * HL_L2) / (2 * HL_L1 * D), -1, 1));
    const angB = Math.acos(THREE.MathUtils.clamp((HL_L1 * HL_L1 + HL_L2 * HL_L2 - D * D) / (2 * HL_L1 * HL_L2), -1, 1));
    const a1 = targetAng + angA;
    const a2 = a1 - (Math.PI - angB);
    const parentPitch = bodyPivot.rotation.x + midSpine.rotation.x + lumbarRear1.rotation.x + lumbarRear2.rotation.x + pelvis.rotation.x;
    leg.hip.rotation.x = -(a1 - HL_A1_REST) - parentPitch;
    leg.knee.rotation.x = -(a2 - a1) + (HL_A2_REST - HL_A1_REST);
    const shinWorldPitch = parentPitch + leg.hip.rotation.x + leg.knee.rotation.x;
    const ls = lift * lift * (3 - 2 * lift);
    const desiredHockWorld = THREE.MathUtils.lerp(0.04, -0.34, ls);
    leg.hock.rotation.x = desiredHockWorld - shinWorldPitch;
    const hockWorldPitch = shinWorldPitch + leg.hock.rotation.x;
    leg.pawPad.rotation.x = THREE.MathUtils.lerp(-hockWorldPitch, 0.28, ls);
  }

  // Helper: Three-Headed Dragon / Regal Perched Wing Fold + Golden-Eagle Flight Wingbeat!
  // - Spread (fold = 0): Full majestic scalloped wingspan with figure-8 downstroke & eagle tip flex!
  // - Folded (fold = 1): Iconic Three-Headed Dragon Perched Fold — each wing stays STRICTLY on its own side
  //   (ZERO left-right overlap, ZERO flat accordion self-crossing!):
  //   upper arm angles outward-up-back (+0.50 Y, +0.24 Z), forearm rises steeply to a high proud wrist peak
  //   (-0.40 Y, +0.68 Z), and all 4 fingers fan gracefully backward & downward (+0.74 Y, -0.82 Z) like a royal mantle!
  function poseWing(w, { flap = 0, sweep = 0, fold = 0, wristBend = 0, tipLag = 0, eagleSpread = 0 }) {
    const s = w.sideSign;
    w.wingShoulder.rotation.set(
      THREE.MathUtils.lerp(0.08 + sweep * 0.25, -0.10, fold),
      s * THREE.MathUtils.lerp(sweep, 0.50, fold),       // Stays cleanly outward-back on its own side (ZERO spine crossing!)
      s * THREE.MathUtils.lerp(flap, 0.24, fold)         // Lifts shoulder cleanly above upper back
    );
    w.wingElbow.rotation.set(
      0,
      s * THREE.MathUtils.lerp(-0.14 + sweep * 0.30 + wristBend * 0.45, -0.40, fold), // Gentle outward counter-turn (NO self-overlap!)
      s * THREE.MathUtils.lerp(flap * 0.34 + tipLag * 0.35, 0.68, fold)               // High proud raised dragon wing-wrist arch!
    );
    w.wingWrist.rotation.set(
      THREE.MathUtils.lerp(-0.12 * Math.max(0, -flap), -0.16, fold),
      s * THREE.MathUtils.lerp(wristBend, 0.74, fold),   // Fans fingers cleanly backward & outward behind the wrist!
      s * THREE.MathUtils.lerp(flap * 0.28 + tipLag * 0.55 + eagleSpread * 0.22, -0.82, fold) // Sweeps wing tips gracefully downward like a cape!
    );
    w.fingers.forEach((fp, i) => {
      const fanSpread = (1 - fold) * (eagleSpread * 0.14 * (2 - i));
      const foldPack  = fold * (0.08 * i); // keeps scalloped membrane bays visible & lush instead of crushed together!
      fp.rotation.set(
        0,
        s * (foldPack + fanSpread),
        s * ((flap * 0.14 + tipLag * (0.28 + i * 0.08) + eagleSpread * 0.18) * (1 - fold))
      );
    });
  }

  // Helper: Goose / Swan S-Curve Cervical Spine + Gyroscopic Head Stabilization!
  // Applies an organic S-wave across neck1->neck2->neck3->neck4 while keeping headPivot smoothly stabilized!
  function poseGooseNeck({ basePitch = -0.22, sCurve = 0.28, yaw = 0, wavePhase = 0, waveAmp = 0.06, stretch = 0, headLevel = 0.85, headTilt = 0 }) {
    const ext = 1 - THREE.MathUtils.clamp(stretch, 0, 1); // stretch = 1 straightens S-curve like a striking goose/fire blast!
    const w1 = Math.sin(wavePhase) * waveAmp;
    const w2 = Math.sin(wavePhase - 0.7) * waveAmp;
    const w3 = Math.sin(wavePhase - 1.4) * waveAmp;
    const w4 = Math.sin(wavePhase - 2.1) * waveAmp;

    // Classic Goose S-curve: lower neck sweeps forward-up (-), mid-upper arches back (+), crown pitches forward (-)
    neck1.rotation.set(basePitch * ext + w1, yaw * 0.22, 0);
    neck2.rotation.set(-sCurve * 0.85 * ext + w2, yaw * 0.28, 0);
    neck3.rotation.set( sCurve * 1.15 * ext + w3, yaw * 0.28, 0);
    neck4.rotation.set( sCurve * 0.55 * ext + w4, yaw * 0.22, 0);

    // Gyroscopic goose head stabilization: counter-rotates against body+neck pitch so head stays regal & level!
    const totalNeckPitch = bodyPivot.rotation.x + midSpine.rotation.x + lumbarFront1.rotation.x + lumbarFront2.rotation.x + chest.rotation.x
      + neck1.rotation.x + neck2.rotation.x + neck3.rotation.x + neck4.rotation.x;
    headPivot.rotation.set(-totalNeckPitch * headLevel, yaw * 0.18, headTilt);
  }

  // Living Blink State
  let nextBlinkAt = 2.6, blinkStartAt = -99;

  // === 11. 11 Medieval European Dragon Motion Modes ===
  function animate(t, mode = 'idle') {
    bodyPivot.position.set(0, 0.80, 0);
    bodyPivot.rotation.set(0, 0, 0);
    midSpine.rotation.set(0, 0, 0);
    lumbarRear1.rotation.set(0, 0, 0);
    lumbarRear2.rotation.set(0, 0, 0);
    lumbarFront1.rotation.set(0, 0, 0);
    lumbarFront2.rotation.set(0, 0, 0);
    chest.rotation.set(0, 0, 0);
    pelvis.rotation.set(0, 0, 0);
    neck1.rotation.set(0, 0, 0);
    neck2.rotation.set(0, 0, 0);
    neck3.rotation.set(0, 0, 0);
    neck4.rotation.set(0, 0, 0);
    headPivot.rotation.set(0, 0, 0);
    jawPivot.rotation.set(0, 0, 0);
    chest.scale.set(1, 1, 1);
    midSpine.scale.set(1, 1, 1);

    for (const l of [legFL, legFR]) {
      l.scapula.position.set(l.baseScapX, 0.12, -0.02);
      l.scapula.rotation.set(0, 0, 0);
      l.shoulder.rotation.set(0, 0, 0);
      l.elbow.rotation.set(0, 0, 0);
      l.wrist.rotation.set(0, 0, 0);
      l.pawPad.rotation.set(0, 0, 0);
    }
    for (const l of [legHL, legHR]) {
      l.hip.rotation.set(0, 0, 0);
      l.knee.rotation.set(0, 0, 0);
      l.hock.rotation.set(0, 0, 0);
      l.pawPad.rotation.set(0, 0, 0);
    }
    fireGroup.visible = false;
    tonguePivot.visible = false;
    summonGroup.visible = false;
    summonLight.intensity = 0;

    const FRONT_BASE_Z = 0.62;
    const HIND_BASE_Z  = -0.46;
    let usedIK = false;
    let airborne = false;
    let forceLidClose = 0;
    let fireIntensity = 0;

    const levelForeFlat = (l) => {
      const cum = bodyPivot.rotation.x + midSpine.rotation.x + lumbarFront1.rotation.x + lumbarFront2.rotation.x + chest.rotation.x
        + l.scapula.rotation.x + l.shoulder.rotation.x + l.elbow.rotation.x + l.wrist.rotation.x;
      l.pawPad.rotation.x = -cum;
    };
    const levelHindFlat = (l) => {
      const cum = bodyPivot.rotation.x + midSpine.rotation.x + lumbarRear1.rotation.x + lumbarRear2.rotation.x + pelvis.rotation.x
        + l.hip.rotation.x + l.knee.rotation.x + l.hock.rotation.x;
      l.pawPad.rotation.x = -cum;
    };

    if (mode === 'idle') {
      usedIK = true;
      const b = Math.sin(t * 1.85);
      bodyPivot.position.y = 0.80 + b * 0.015;
      poseGooseNeck({
        basePitch: -0.18, sCurve: 0.34,
        yaw: Math.sin(t * 0.55) * 0.42 + Math.sin(t * 1.25) * 0.12,
        wavePhase: t * 1.85, waveAmp: 0.035, stretch: 0, headLevel: 0.90,
        headTilt: Math.sin(t * 0.55) * 0.08,
      });
      jawPivot.rotation.x = 0.04 + Math.max(0, b) * 0.04;
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.04, 0);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z, 0);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z + 0.04, 0);
      poseWing(wingL, { fold: 0.78, flap: 0.15 + b * 0.04 });
      poseWing(wingR, { fold: 0.78, flap: 0.15 + b * 0.04 });
      // Menacing slow-whipping S-curled dragon tail (sweeps heavy base, lashes curled blade tip!)
      tailSegs.forEach((tp, i) => {
        const curlPitch = i === 0 ? -0.10 : (i < 3 ? 0.05 : 0.16 + (i - 3) * 0.035);
        const whipYaw = Math.sin(t * 1.9 - i * 0.46) * (0.14 + i * 0.052);
        tp.rotation.set(curlPitch + Math.sin(t * 1.9 - i * 0.5) * 0.03, whipYaw, 0);
      });
    } else if (mode === 'walk') {
      usedIK = true;
      const w = t * 4.0;
      const step = (ph) => {
        const u = ((ph / (Math.PI * 2)) % 1 + 1) % 1;
        const swing = u < 0.35;
        const su = swing ? u / 0.35 : (u - 0.35) / 0.65;
        const lift = swing ? Math.sin(su * Math.PI) : 0;
        const dz = swing ? THREE.MathUtils.lerp(-0.22, 0.22, su * su * (3 - 2 * su)) : THREE.MathUtils.lerp(0.22, -0.22, su);
        return { dy: lift * 0.16, dz, lift };
      };
      const fl = step(w), hr = step(w + 0.25), fr = step(w + Math.PI), hl = step(w + Math.PI + 0.25);
      bodyPivot.position.set(Math.sin(w) * 0.03, 0.78 + Math.abs(Math.sin(w)) * 0.03, 0);
      // 6-segment reptilian lateral spine undulation!
      lumbarRear2.rotation.y  = Math.sin(w + 0.5) * 0.07;
      lumbarRear1.rotation.y  = Math.sin(w + 0.2) * 0.07;
      midSpine.rotation.y     = Math.sin(w) * 0.07;
      lumbarFront1.rotation.y = Math.sin(w - 0.3) * 0.07;
      lumbarFront2.rotation.y = Math.sin(w - 0.6) * 0.07;
      chest.rotation.set(0.04, -Math.sin(w) * 0.07, Math.sin(w) * 0.04);
      pelvis.rotation.set(0, Math.sin(w) * 0.09, -Math.sin(w) * 0.04);
      // Iconic Goose-Stride Head Bob & Level Stabilization!
      poseGooseNeck({
        basePitch: -0.14, sCurve: 0.36 + Math.sin(w * 2) * 0.06,
        yaw: -Math.sin(w) * 0.14, wavePhase: w * 2, waveAmp: 0.045, stretch: 0.12, headLevel: 0.94,
      });
      solveForelegIK(legFL, PAW_PAD_H + fl.dy, FRONT_BASE_Z + fl.dz, fl.lift);
      solveForelegIK(legFR, PAW_PAD_H + fr.dy, FRONT_BASE_Z + fr.dz, fr.lift);
      solveHindlegIK(legHL, PAW_PAD_H + hl.dy, HIND_BASE_Z + hl.dz, hl.lift);
      solveHindlegIK(legHR, PAW_PAD_H + hr.dy, HIND_BASE_Z + hr.dz, hr.lift);
      poseWing(wingL, { fold: 0.72, flap: 0.18 + Math.sin(w) * 0.06 });
      poseWing(wingR, { fold: 0.72, flap: 0.18 - Math.sin(w) * 0.06 });
      tailSegs.forEach((tp, i) => {
        const curlPitch = i === 0 ? -0.06 : (i < 3 ? 0.04 : 0.14 + (i - 3) * 0.03);
        tp.rotation.set(curlPitch, Math.sin(w - i * 0.52) * (0.18 + i * 0.055), 0);
      });
    } else if (mode === 'takeoff') {
      // 🛫 Continuous Takeoff into Endless Flight (NEVER snaps back or interrupts after liftoff!)
      if (t < 1.05) {
        usedIK = true;
        const p = Math.max(0, t) / 1.05;
        const e = p * p * (3 - 2 * p);
        bodyPivot.position.set(0, THREE.MathUtils.lerp(0.80, 0.58, e), -0.06 * e);
        bodyPivot.rotation.x = 0.18 * e;
        poseGooseNeck({ basePitch: -0.25, sCurve: 0.42 * e + 0.20, stretch: 0, headLevel: 0.90 });
        solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.05 * e, 0);
        solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z + 0.05 * e, 0);
        solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z, 0);
        solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z, 0);
        // Eagle launch: wings unfurl FULL & sweep high overhead!
        poseWing(wingL, { fold: 1 - e, flap: THREE.MathUtils.lerp(0.2, 0.92, e), sweep: 0.22 * e, eagleSpread: e });
        poseWing(wingR, { fold: 1 - e, flap: THREE.MathUtils.lerp(0.2, 0.92, e), sweep: 0.22 * e, eagleSpread: e });
        tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.18 : 0.06, Math.sin(t * 3 - i * 0.5) * 0.08, 0));
      } else {
        airborne = true;
        const tAir = t - 1.05;
        const climb  = THREE.MathUtils.smoothstep(tAir, 0, 2.2);
        const cruise = THREE.MathUtils.smoothstep(tAir, 1.8, 3.0);
        const w = tAir * 4.8;
        const beat = Math.sin(w), lead = Math.cos(w);
        const upCup = Math.max(0, beat);
        const baseY = THREE.MathUtils.lerp(0.66, 1.58, climb);
        bodyPivot.position.set(0, baseY - beat * THREE.MathUtils.lerp(0.18, 0.24, cruise), 0.18 * (1 - cruise));
        bodyPivot.rotation.set(
          THREE.MathUtils.lerp(-0.42, -0.06, cruise) + lead * 0.09,
          0,
          Math.sin(tAir * 1.1) * 0.06 * cruise
        );
        lumbarFront2.rotation.x = lead * 0.05;
        lumbarFront1.rotation.x = -lead * 0.04;
        lumbarRear1.rotation.x  = -lead * 0.05;
        poseGooseNeck({
          basePitch: 0.04, sCurve: THREE.MathUtils.lerp(0.18, 0.14, cruise),
          yaw: Math.sin(tAir * 0.85) * 0.14 * cruise,
          wavePhase: w, waveAmp: 0.035, stretch: THREE.MathUtils.lerp(0.65, 0.78, cruise), headLevel: 0.86,
        });
        jawPivot.rotation.x = 0.24 * (1 - cruise);
        poseWing(wingL, { fold: upCup * 0.24, flap: beat * 0.90, sweep: lead * 0.36, wristBend: -upCup * 0.68, tipLag: -lead * 0.62, eagleSpread: 1 - upCup * 0.8 });
        poseWing(wingR, { fold: upCup * 0.24, flap: beat * 0.90, sweep: lead * 0.36, wristBend: -upCup * 0.68, tipLag: -lead * 0.62, eagleSpread: 1 - upCup * 0.8 });
        for (const l of [legFL, legFR]) {
          l.shoulder.rotation.x = THREE.MathUtils.lerp(0.58, 0.74, cruise);
          l.elbow.rotation.x    = THREE.MathUtils.lerp(-1.02, -1.20, cruise);
          l.wrist.rotation.x    = THREE.MathUtils.lerp(0.38, 0.46, cruise);
        }
        for (const l of [legHL, legHR]) {
          l.hip.rotation.x  = THREE.MathUtils.lerp(0.48, 0.80, cruise);
          l.knee.rotation.x = THREE.MathUtils.lerp(0.45, 0.36, cruise);
          l.hock.rotation.x = THREE.MathUtils.lerp(-0.35, -0.32, cruise);
        }
        tailSegs.forEach((tp, i) => tp.rotation.set(-0.04 + Math.sin(w - i * 0.52) * 0.09, Math.sin(tAir * 1.5 - i * 0.5) * 0.12, 0));
      }
    } else if (mode === 'fly') {
      // 🪽 Wild-Goose / Golden-Eagle Aerodynamic Figure-8 Wingbeat + Long Stretched Goose Flight Neck!
      airborne = true;
      const w = t * 4.8;
      const beat = Math.sin(w);      // +1 = upstroke apex, -1 = downstroke bottom
      const lead = Math.cos(w);      // +1 = sweeping forward into power downstroke!
      const upCup = Math.max(0, beat);
      bodyPivot.position.set(0, 1.58 - beat * 0.24, 0);
      bodyPivot.rotation.set(-0.06 + lead * 0.09, 0, Math.sin(t * 1.1) * 0.06);
      // 6-segment aerial spine flex with wingbeats!
      lumbarFront2.rotation.x = lead * 0.05;
      lumbarFront1.rotation.x = -lead * 0.04;
      lumbarRear1.rotation.x  = -lead * 0.05;
      // Like a flying wild goose (大雁): neck extends sleek & forward with subtle traveling stabilization wave!
      poseGooseNeck({
        basePitch: 0.04, sCurve: 0.14, yaw: Math.sin(t * 0.85) * 0.14,
        wavePhase: w, waveAmp: 0.032, stretch: 0.78, headLevel: 0.88,
      });
      // Eagle/Goose Figure-8 Wingbeat:
      // Downstroke (lead > 0, beat falling): full wide spread + wingtip upward air-flex (-lead)
      // Upstroke (beat > 0): wrist & elbow cup inward (-upCup * 0.68) to slice air resistance!
      poseWing(wingL, { fold: upCup * 0.24, flap: beat * 0.90, sweep: lead * 0.36, wristBend: -upCup * 0.68, tipLag: -lead * 0.62, eagleSpread: 1 - upCup * 0.8 });
      poseWing(wingR, { fold: upCup * 0.24, flap: beat * 0.90, sweep: lead * 0.36, wristBend: -upCup * 0.68, tipLag: -lead * 0.62, eagleSpread: 1 - upCup * 0.8 });
      for (const l of [legFL, legFR]) { l.shoulder.rotation.x = 0.74; l.elbow.rotation.x = -1.20; l.wrist.rotation.x = 0.46; }
      for (const l of [legHL, legHR]) { l.hip.rotation.x = 0.80; l.knee.rotation.x = 0.36; l.hock.rotation.x = -0.32; }
      tailSegs.forEach((tp, i) => tp.rotation.set(-0.04 + Math.sin(w - i * 0.55) * 0.09, Math.sin(t * 1.5 - i * 0.5) * 0.12, 0));
    } else if (mode === 'glide') {
      // 🦅 Golden-Eagle Thermal Soaring Glide (Dihedral V-wings + Splayed Wingtip Fingers + Goose Scanning Neck!)
      airborne = true;
      const bank = Math.sin(t * 0.90);
      bodyPivot.position.set(bank * 0.26, 1.64 + Math.sin(t * 1.5) * 0.09, 0);
      bodyPivot.rotation.set(0.05, bank * 0.15, -bank * 0.34);
      lumbarFront1.rotation.y = -bank * 0.08;
      lumbarRear1.rotation.y  = bank * 0.08;
      poseGooseNeck({
        basePitch: 0.04, sCurve: 0.18, yaw: -bank * 0.38,
        wavePhase: t * 1.5, waveAmp: 0.02, stretch: 0.65, headLevel: 0.92, headTilt: bank * 0.18,
      });
      const ripple = Math.sin(t * 3.6) * 0.045;
      poseWing(wingL, { fold: 0, flap: 0.18 + ripple, sweep: -0.08, tipLag: 0.16, eagleSpread: 1.0 });
      poseWing(wingR, { fold: 0, flap: 0.18 - ripple, sweep: -0.08, tipLag: 0.16, eagleSpread: 1.0 });
      for (const l of [legFL, legFR]) { l.shoulder.rotation.x = 0.78; l.elbow.rotation.x = -1.24; l.wrist.rotation.x = 0.48; }
      for (const l of [legHL, legHR]) { l.hip.rotation.x = 0.86; l.knee.rotation.x = 0.32; l.hock.rotation.x = -0.28; }
      tailSegs.forEach((tp, i) => tp.rotation.set(0.02, -bank * (0.14 + i * 0.05) + Math.sin(t * 1.8 - i * 0.5) * 0.06, 0));
    } else if (mode === 'land') {
      // 🛬 Continuous Dive-Flare Touchdown into Grounded Idle (NEVER teleports back up into the sky!)
      if (t < 1.95) {
        airborne = true;
        const p = Math.max(0, t) / 1.95;
        const flare = THREE.MathUtils.smoothstep(p, 0.30, 1.0);
        bodyPivot.position.set(0, THREE.MathUtils.lerp(1.68, 0.92, p * p), THREE.MathUtils.lerp(-0.32, 0.10, p));
        bodyPivot.rotation.x = THREE.MathUtils.lerp(0.24, -0.44, flare);
        poseGooseNeck({ basePitch: -0.10, sCurve: 0.32 * flare + 0.15, stretch: 0.4 * (1 - flare), headLevel: 0.92 });
        // Eagle landing airbrake flare: wings cup forward & spread wide!
        poseWing(wingL, { fold: 0, flap: THREE.MathUtils.lerp(0.2, 0.72, flare), sweep: 0.52 * flare, eagleSpread: 1.0 });
        poseWing(wingR, { fold: 0, flap: THREE.MathUtils.lerp(0.2, 0.72, flare), sweep: 0.52 * flare, eagleSpread: 1.0 });
        for (const l of [legFL, legFR]) { l.shoulder.rotation.x = THREE.MathUtils.lerp(0.4, -0.45, flare); l.elbow.rotation.x = -0.35; }
        for (const l of [legHL, legHR]) { l.hip.rotation.x = THREE.MathUtils.lerp(0.5, -0.42, flare); l.knee.rotation.x = 0.65; l.hock.rotation.x = -0.42; }
        tailSegs.forEach((tp, i) => tp.rotation.set(0.10 * flare, Math.sin(t * 3 - i * 0.5) * 0.08, 0));
      } else {
        usedIK = true;
        const tGnd = t - 1.95;
        const dip = Math.sin(THREE.MathUtils.clamp(tGnd / 0.85, 0, 1) * Math.PI);
        const foldP = THREE.MathUtils.smoothstep(tGnd, 0.25, 1.35);
        const b = Math.sin(tGnd * 1.85);
        bodyPivot.position.set(0, 0.80 - dip * 0.18 + b * 0.012 * foldP, THREE.MathUtils.lerp(0.10, 0, THREE.MathUtils.smoothstep(tGnd, 0, 0.95)));
        bodyPivot.rotation.x = 0.12 * dip;
        lumbarFront2.rotation.x = 0.10 * dip;
        chest.rotation.x = 0.10 * dip;
        poseGooseNeck({ basePitch: -0.20, sCurve: 0.36, yaw: Math.sin(tGnd * 0.55) * 0.28 * foldP, stretch: 0, headLevel: 0.90 });
        solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.08 * (1 - foldP), 0);
        solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z + 0.06 * (1 - foldP), 0);
        solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z, 0);
        solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z, 0);
        poseWing(wingL, { fold: THREE.MathUtils.lerp(0.05, 0.78, foldP), flap: THREE.MathUtils.lerp(0.58, 0.15 + b * 0.04, foldP) });
        poseWing(wingR, { fold: THREE.MathUtils.lerp(0.05, 0.78, foldP), flap: THREE.MathUtils.lerp(0.58, 0.15 + b * 0.04, foldP) });
        tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? -0.06 : 0.10, Math.sin(t * 2 - i * 0.5) * (0.12 + i * 0.04), 0));
      }
    } else if (mode === 'breath') {
      // 🔥 Sustained Devastating Dragon Fire Breath: Quick 1.1s S-coil inhale -> 7.0 FULL SECONDS of continuous roaring wildfire!
      usedIK = true;
      const cyc = (t % 9.0) / 9.0;
      const inhale = THREE.MathUtils.smoothstep(cyc, 0.0, 0.09) * (1 - THREE.MathUtils.smoothstep(cyc, 0.10, 0.14));
      const blast  = THREE.MathUtils.smoothstep(cyc, 0.11, 0.16) * (1 - THREE.MathUtils.smoothstep(cyc, 0.88, 0.96));
      fireIntensity = blast;
      bodyPivot.position.set(0, 0.78 + inhale * 0.08 - blast * 0.05, -0.06 * inhale + 0.08 * blast);
      bodyPivot.rotation.x = -0.14 * inhale + 0.08 * blast;
      chest.scale.set(1 + inhale * 0.12 + blast * 0.04, 1 + inhale * 0.12 + blast * 0.04, 1 + inhale * 0.06);
      // Coils tight S-curve on inhale, then STRIKES forward sweeping smoothly side-to-side during the 7-second inferno!
      poseGooseNeck({
        basePitch: -0.34 * inhale + 0.16 * blast,
        sCurve: 0.52 * inhale + 0.18 * (1 - blast),
        yaw: Math.sin(t * 1.35) * 0.48 * blast,
        stretch: blast * 0.85,
        headLevel: 0.85,
        headTilt: Math.sin(t * 18) * 0.025 * blast,
      });
      jawPivot.rotation.x = 0.08 + blast * 0.72;
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.08 * blast, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z + 0.06 * blast, 0);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z - 0.06 * blast, 0);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z - 0.04 * blast, 0);
      poseWing(wingL, { fold: THREE.MathUtils.lerp(0.65, 0.06, inhale + blast * 0.85), flap: 0.45 * (inhale + blast), eagleSpread: blast });
      poseWing(wingR, { fold: THREE.MathUtils.lerp(0.65, 0.06, inhale + blast * 0.85), flap: 0.45 * (inhale + blast), eagleSpread: blast });
      tailSegs.forEach((tp, i) => {
        const curlPitch = i === 0 ? -0.04 : (i < 3 ? 0.08 : 0.18 + (i - 3) * 0.03);
        tp.rotation.set(curlPitch, Math.sin(t * 5.6 - i * 0.55) * (0.16 + blast * 0.14 + i * 0.045), 0);
      });
    } else if (mode === 'roar') {
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.0);
      fireIntensity = 0.45 + pulse * 0.45; // Roaring Frost-Beam + Flying Ice-Hailstorm!
      bodyPivot.position.set(0, 1.14 + pulse * 0.04, -0.10);
      bodyPivot.rotation.set(-0.96 - pulse * 0.08, Math.sin(t * 1.4) * 0.08, 0);
      lumbarFront1.rotation.x = 0.08; lumbarFront2.rotation.x = 0.10;
      poseGooseNeck({
        basePitch: 0.20, sCurve: 0.30, yaw: Math.sin(t * 1.4) * 0.18,
        stretch: pulse * 0.45, headLevel: 0.65, headTilt: Math.sin(t * 16) * 0.025 * pulse,
      });
      jawPivot.rotation.x = 0.22 + pulse * 0.58;
      for (const [l, side] of [[legFL, 1], [legFR, -1]]) {
        l.shoulder.rotation.set(-0.42 - pulse * 0.25, 0, side * 0.28);
        l.elbow.rotation.set(-0.78 + pulse * 0.35, 0, 0);
        l.wrist.rotation.set(0.35, 0, 0);
      }
      for (const l of [legHL, legHR]) {
        l.hip.rotation.x = 0.65; l.knee.rotation.x = 0.52; l.hock.rotation.x = -0.38; levelHindFlat(l);
      }
      poseWing(wingL, { fold: 0.02, flap: 0.40 + pulse * 0.28, sweep: -0.10, eagleSpread: 1.0 });
      poseWing(wingR, { fold: 0.02, flap: 0.40 + pulse * 0.28, sweep: -0.10, eagleSpread: 1.0 });
      tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.42 : (i < 4 ? 0.10 : 0.18), Math.sin(t * 4.8 - i * 0.52) * (0.16 + i * 0.055), 0));
    } else if (mode === 'perch') {
      const b = Math.sin(t * 1.7);
      bodyPivot.position.set(0, 0.56 + b * 0.008, -0.05);
      bodyPivot.rotation.set(-0.46, 0, 0);
      lumbarFront1.rotation.x = 0.08; lumbarFront2.rotation.x = 0.10;
      chest.rotation.x = 0.12;
      pelvis.rotation.x = 0.24;
      poseGooseNeck({
        basePitch: -0.05, sCurve: 0.38, yaw: Math.sin(t * 0.55) * 0.52,
        wavePhase: t * 1.7, waveAmp: 0.025, stretch: 0, headLevel: 0.92,
      });
      for (const [l, side] of [[legHL, 1], [legHR, -1]]) {
        l.hip.rotation.set(-0.82, 0, side * 0.18); l.knee.rotation.x = 1.40; l.hock.rotation.x = -1.04; levelHindFlat(l);
      }
      root.updateMatrixWorld(true);
      legHR.pawPad.getWorldPosition(_pA);
      bodyPivot.position.y -= (_pA.y - PAW_PAD_H);
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z - 0.14, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.14, 0);
      poseWing(wingL, { fold: 0.88, flap: 0.08 + b * 0.03 });
      poseWing(wingR, { fold: 0.88, flap: 0.08 + b * 0.03 });
      tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.36 : 0.08, 0.32 + i * 0.16 + Math.sin(t * 1.2 - i * 0.5) * 0.06, 0));
    } else if (mode === 'sleep') {
      const b = Math.sin(t * 1.1);
      forceLidClose = 1.0;
      bodyPivot.position.set(0, 0.28 + b * 0.008, 0);
      bodyPivot.rotation.set(-0.04, 0, 0);
      // 6-segment spine curls gracefully like a sleeping medieval wyrm!
      lumbarRear2.rotation.y = 0.14; lumbarRear1.rotation.y = 0.18;
      midSpine.rotation.y = 0.20; lumbarFront1.rotation.y = 0.20; lumbarFront2.rotation.y = 0.20; chest.rotation.y = 0.18;
      neck1.rotation.set(0.24, 0.32, 0); neck2.rotation.set(0.22, 0.32, 0);
      neck3.rotation.set(0.18, 0.28, 0); neck4.rotation.set(0.14, 0.22, 0);
      headPivot.rotation.set(0.08, 0.18, -0.20);
      for (const l of [legFL, legFR]) { l.shoulder.rotation.x = 0.18; l.elbow.rotation.x = -1.42; l.wrist.rotation.x = -0.06; levelForeFlat(l); }
      for (const [l, side] of [[legHL, 1], [legHR, -1]]) { l.hip.rotation.set(-0.84, 0, side * 0.18); l.knee.rotation.x = 1.48; l.hock.rotation.x = -1.16; levelHindFlat(l); }
      poseWing(wingL, { fold: 0.94, flap: -0.08 + b * 0.02 });
      poseWing(wingR, { fold: 0.94, flap: -0.08 + b * 0.02 });
      tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.16 : 0.04, 0.42 + i * 0.22, 0));
    } else if (mode === 'groom') {
      // ✨ Swan-Neck Wing Preening: 6-segment spine + 4-segment goose neck curves gracefully around to preen the extended wing!
      usedIK = true;
      const lick = Math.sin(t * 6.5);
      forceLidClose = 0.65;
      bodyPivot.position.set(0, 0.76, 0);
      lumbarRear1.rotation.y = -0.10; midSpine.rotation.y = 0.18;
      lumbarFront1.rotation.y = 0.22; lumbarFront2.rotation.y = 0.24; chest.rotation.y = 0.26;
      neck1.rotation.set(0.10, 0.42, 0.06);
      neck2.rotation.set(0.16, 0.44, 0.06);
      neck3.rotation.set(0.20, 0.42, 0.06);
      neck4.rotation.set(0.20, 0.36, 0.04);
      headPivot.rotation.set(0.22 + lick * 0.08, 0.22, -0.14);
      jawPivot.rotation.x = 0.14 + (0.5 + 0.5 * lick) * 0.16;
      tonguePivot.visible = !xrayEnabled;
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.04, 0);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z, 0);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z + 0.04, 0);
      poseWing(wingL, { fold: 0.24, flap: 0.10 + lick * 0.04, sweep: 0.22 });
      poseWing(wingR, { fold: 0.82, flap: 0.14 });
      tailSegs.forEach((tp, i) => tp.rotation.set(0.14, -0.25 - i * 0.08 + Math.sin(t * 1.5 - i * 0.5) * 0.08, 0));
    } else if (mode === 'summon') {
      // 🌊 GROUND OCEAN SUMMONING CIRCLE -> ROTATING WAVE VORTEX -> CHURNING SHIMMERING OCEAN -> SHARKS, OCTOPUSES, SWORDFISH & FLYING FISH!
      if (t < lastSummonRollT - 0.5) rollSeaSwarm();
      lastSummonRollT = t;
      summonGroup.visible = true;

      const circleOpen = THREE.MathUtils.smoothstep(t, 0.05, 1.10);
      const circleEnd  = 1 - THREE.MathUtils.smoothstep(t, 6.85, 7.65); // disappears once all 28 sea creatures have emerged!
      const circleVis  = circleOpen * circleEnd;
      const vortexAmt  = THREE.MathUtils.smoothstep(t, 0.65, 1.85) * circleEnd;
      const oceanAmt   = THREE.MathUtils.smoothstep(t, 1.25, 2.65);
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.8);

      // Cool, aloof Ice Dragon hovers majestically right above the churning ocean waves as it commands the sea legion!
      airborne = true;
      const hoverY = THREE.MathUtils.lerp(0.84, 1.38, oceanAmt) + Math.sin(t * 2.6) * 0.08;
      bodyPivot.position.set(0, hoverY, 0);
      bodyPivot.rotation.set(-0.26 * oceanAmt, Math.sin(t * 0.8) * 0.06, 0);
      poseGooseNeck({
        basePitch: -0.14, sCurve: 0.34, yaw: Math.sin(t * 0.75) * 0.24,
        wavePhase: t * 2.6, waveAmp: 0.025, stretch: 0.15, headLevel: 0.92,
      });
      jawPivot.rotation.x = 0.12 + pulse * 0.24;
      fireIntensity = THREE.MathUtils.smoothstep(t, 0.4, 1.2) * (1 - THREE.MathUtils.smoothstep(t, 2.2, 3.0)) * 0.45;

      const wBeat = Math.sin(t * 3.8);
      poseWing(wingL, { fold: 0.06, flap: 0.32 + wBeat * 0.34, sweep: -0.08, eagleSpread: 1.0 });
      poseWing(wingR, { fold: 0.06, flap: 0.32 + wBeat * 0.34, sweep: -0.08, eagleSpread: 1.0 });
      for (const l of [legFL, legFR]) { l.shoulder.rotation.x = 0.48; l.elbow.rotation.x = -0.88; l.wrist.rotation.x = 0.34; }
      for (const l of [legHL, legHR]) { l.hip.rotation.x = 0.52; l.knee.rotation.x = 0.42; l.hock.rotation.x = -0.30; }
      tailSegs.forEach((tp, i) => tp.rotation.set(0.06 + Math.sin(t * 3.2 - i * 0.45) * 0.08, Math.sin(t * 2.0 - i * 0.5) * (0.14 + i * 0.04), 0));

      // 1. Horizontal Ground Summoning Circle (vanishes cleanly once all 28 sea monsters have emerged!)
      circlePivot.visible = circleVis > 0.01;
      circlePivot.scale.setScalar(Math.max(0.001, circleOpen * (1.0 + Math.sin(t * 3.0) * 0.04 + (1 - circleEnd) * 0.22)));
      outerCircleMesh.rotation.z = t * 0.95;
      innerCircleMesh.rotation.z = -t * 1.55;
      outerCircleMat.opacity = circleVis * 0.88;
      innerCircleMat.opacity = circleVis * 0.85;
      summonLight.intensity = circleVis * (4.2 + pulse * 2.2);

      // 2. Rotating Swirling Ocean Wave Vortex Rings
      vortexGroup.visible = vortexAmt > 0.01;
      for (const vr of vortexRings) {
        vr.mesh.rotation.y += 0.025 * vr.spd;
        vr.mesh.scale.set(0.85 + vortexAmt * 0.30, Math.max(0.05, vortexAmt), 0.85 + vortexAmt * 0.30);
        vr.mat.opacity = vortexAmt * 0.52;
      }

      // 3. Live-Deforming Churning Stormy Ocean Floor (Real-time Gerstner-style wave crests + dynamic shimmering wave glints!)
      oceanMesh.visible = oceanAmt > 0.01;
      oceanMat.opacity = oceanAmt * 0.90;
      if (oceanAmt > 0.01) {
        const p = oceanGeo.attributes.position;
        const amp = oceanAmt * 0.28;
        for (let i = 0; i < p.count; i++) {
          const bx = oceanBaseXZ[i * 2];
          const bz = oceanBaseXZ[i * 2 + 1];
          const dist = Math.hypot(bx, bz - 0.25);
          const swirlPhase = Math.atan2(bz - 0.25, bx) * 2.0;
          const y = (
            Math.sin(bx * 0.85 + t * 3.4) * 0.48 +
            Math.cos(bz * 0.78 - t * 2.9) * 0.42 +
            Math.sin((bx + bz) * 1.35 + t * 4.4) * 0.26 +
            Math.sin(dist * 1.6 - t * 4.6 + swirlPhase) * 0.30
          ) * amp;
          p.setY(i, y);
        }
        p.needsUpdate = true;
        oceanGeo.computeVertexNormals(); // recomputes real-time specular reflection normals -> natural shimmering wave glints!
      }

      // 4. 28 Aquatic Sea Monsters (Sharks, Octopuses, Swordfish & Flying Fish Schools surging out of the stormy waves!)
      const seaT = t - 1.55;
      for (const c of seaHorde) {
        const sp = c.spec;
        const lt = seaT - sp.delay;
        if (lt <= 0) { c.group.visible = false; continue; }
        c.group.visible = true;

        if (c.kind === 'shark') {
          // 🦈 Shark breaches & surges forward through the churning waves, snapping its jaws!
          const cyc = (lt * 0.34 * sp.spd) % 1.0;
          const z = THREE.MathUtils.lerp(-5.8, 7.6, cyc);
          const breach = Math.sin(cyc * Math.PI * 2.0 + sp.ph);
          const x = sp.x0 + Math.sin(cyc * Math.PI * 2 + sp.ph) * 0.65;
          const y = 0.08 + Math.max(-0.18, breach * 0.58);
          c.group.position.set(x, y, z);
          c.group.rotation.set(-Math.cos(cyc * Math.PI * 2.0 + sp.ph) * 0.34, Math.cos(cyc * Math.PI * 2 + sp.ph) * 0.16, 0);
          c.group.scale.setScalar(sp.sc * THREE.MathUtils.smoothstep(cyc, 0, 0.08) * (1 - THREE.MathUtils.smoothstep(cyc, 0.90, 1.0)));
          c.tail.rotation.y = Math.sin(t * 11.5 * sp.spd + sp.ph) * 0.45;
          c.jaw.rotation.x = 0.12 + Math.max(0, breach) * 0.58;
        } else if (c.kind === 'octopus') {
          // 🐙 Giant Octopus rises out of the swirling surf, lashing its 6 writhing tentacles!
          const rise = THREE.MathUtils.smoothstep(lt, 0, 0.9);
          const bob = Math.sin(t * 2.4 * sp.spd + sp.ph);
          const orbitAng = sp.ang0 + lt * 0.35 * sp.side;
          c.group.position.set(Math.cos(orbitAng) * sp.radius, 0.14 + rise * 0.38 + bob * 0.16, 0.4 + Math.sin(orbitAng) * sp.radius);
          c.group.rotation.set(bob * 0.14, orbitAng + Math.PI * 0.5, Math.cos(t * 2.0 + sp.ph) * 0.12);
          c.group.scale.setScalar(sp.sc * Math.max(0.01, rise));
          c.tentacles.forEach((tp, k) => {
            tp.rotation.x = 0.35 + Math.sin(t * 6.2 + k * 1.1 + sp.ph) * 0.55;
            tp.rotation.z = Math.cos(t * 5.4 + k * 0.9 + sp.ph) * 0.32;
          });
        } else if (c.kind === 'swordfish') {
          // 🗡️ Swordfish leaps high in ballistic spear-arcs over the churning waves!
          const cyc = (lt * 0.42 * sp.spd) % 1.0;
          const z = THREE.MathUtils.lerp(-5.2, 8.2, cyc);
          const arc = Math.sin(cyc * Math.PI);
          const x = sp.x0 * 0.95 + Math.sin(cyc * Math.PI * 1.5 + sp.ph) * 0.55;
          const y = -0.10 + arc * 1.95;
          c.group.position.set(x, y, z);
          c.group.rotation.set(-Math.cos(cyc * Math.PI) * 0.65, 0, Math.sin(t * 6 + sp.ph) * 0.18);
          c.group.scale.setScalar(sp.sc * THREE.MathUtils.smoothstep(cyc, 0, 0.06) * (1 - THREE.MathUtils.smoothstep(cyc, 0.92, 1.0)));
          c.tail.rotation.y = Math.sin(t * 16.0 + sp.ph) * 0.48;
        } else {
          // 🐟 Flying Fish skims & glides in fast shimmering schools above the wave crests!
          const cyc = (lt * 0.52 * sp.spd) % 1.0;
          const z = THREE.MathUtils.lerp(-4.8, 8.4, cyc);
          const glide = Math.sin(cyc * Math.PI);
          const x = sp.x0 * 1.15 + Math.sin(cyc * Math.PI * 2.5 + sp.ph) * 0.95;
          const y = 0.22 + glide * 1.35 + Math.sin(t * 9.0 + sp.ph) * 0.12;
          c.group.position.set(x, y, z);
          c.group.rotation.set(-Math.cos(cyc * Math.PI) * 0.28, Math.cos(cyc * Math.PI * 2.5 + sp.ph) * 0.25, -Math.sin(cyc * Math.PI * 2.5 + sp.ph) * 0.32);
          c.group.scale.setScalar(sp.sc * THREE.MathUtils.smoothstep(cyc, 0, 0.08) * (1 - THREE.MathUtils.smoothstep(cyc, 0.90, 1.0)));
          const buzz = Math.sin(t * 22.0 + sp.ph) * 0.28;
          c.wingL.rotation.z = 0.15 + buzz;
          c.wingR.rotation.z = -0.15 - buzz;
        }
      }
    }

    // Living Breathing & Fire Breath Particle Update
    const bWave = 0.5 + 0.5 * Math.sin(t * (airborne ? 4.0 : 1.9));
    chest.scale.x += bWave * 0.032;
    chest.scale.y += bWave * 0.038;
    if (jawPivot.rotation.x > 0.16 && !xrayEnabled) tonguePivot.visible = true;

    if (fireIntensity > 0.05 && !xrayEnabled) {
      fireGroup.visible = true;
      // Dynamically bisect the exact open mouth angle between upper snout & lower jaw (NEVER shoots out of nose!)
      fireGroup.position.set(0, -0.148 - jawPivot.rotation.x * 0.025, 0.24);
      fireGroup.rotation.x = jawPivot.rotation.x * 0.45;
      const flicker = 0.90 + Math.sin(t * 42) * 0.10 + Math.cos(t * 27) * 0.07;
      fireLight.intensity = fireIntensity * 5.8 * flicker;

      // Stage 1: Pressurized Ion/Magic Plasma Jet Core right out of the open throat!
      const reach = fireIntensity * (1.05 + Math.sin(t * 31) * 0.08);
      flameCore.scale.set(0.95 * flicker * fireIntensity, 0.95 * flicker * fireIntensity, reach);
      flameMid.scale.set(1.08 * flicker * fireIntensity, 1.08 * flicker * fireIntensity, reach * 1.12);

      // Stage 2: Wide, Devastating Expanding Turbulent Atmospheric Combustion Wildfire Plume + Smoke Haze + Sparks!
      for (const fp of firePlumes) {
        const speed = fp.kind === 'spark' ? 2.4 : (fp.kind === 'smoke' ? 1.45 : 1.95);
        const u = (t * speed + fp.seed) % 1.0;
        const maxDist = (fp.kind === 'spark' ? 4.8 : (fp.kind === 'smoke' ? 4.5 : 4.35)) * fireIntensity;
        const dist = 0.06 + u * maxDist;

        // Wide exponential expansion matching user's yellow flame cone sketch!
        const spread = (0.04 + Math.pow(u, 1.24) * (fp.kind === 'spark' ? 1.25 : (fp.kind === 'smoke' ? 1.15 : 0.92))) * fp.radMul * fireIntensity;
        const swirl = fp.ang + u * 3.2 + Math.sin(t * fp.turbFreq + fp.ang) * 0.55;
        const turbX = Math.sin(u * 9.0 - t * 6.0 + fp.ang) * 0.10 * u;
        const turbY = Math.cos(u * 8.0 - t * 5.5 + fp.ang) * 0.10 * u;
        // Thermal buoyancy lifts billowing combustion flames & smoke upward as they expand!
        const buoyancy = Math.pow(u, 1.6) * (fp.kind === 'smoke' ? 0.56 : 0.24) * fireIntensity;

        fp.sprite.position.set(
          Math.cos(swirl) * spread + turbX,
          Math.sin(swirl) * spread * 0.90 + turbY + buoyancy,
          dist
        );

        if (fp.kind === 'flame') {
          // Billowing puff expands dramatically from tight plasma (0.16m) -> huge raging wildfire inferno (0.98m)!
          const sz = (0.15 + Math.pow(u, 0.82) * 0.85) * (0.85 + 0.25 * Math.sin(t * 14 + fp.ang)) * fireIntensity;
          fp.sprite.scale.set(sz, sz, 1);
          fp.sprite.material.rotation = fp.ang + t * fp.rotSpd;
          // Temperature gradient: white-hot ion mouth -> blazing orange combustion -> crimson outer tongues!
          if (u < 0.30) {
            fp.sprite.material.color.lerpColors(_fireColorHot, _fireColorMid, u / 0.30);
          } else {
            fp.sprite.material.color.lerpColors(_fireColorMid, _fireColorCool, (u - 0.30) / 0.70);
          }
          const fadeIn = Math.min(1, u / 0.08);
          const fadeOut = Math.pow(1 - u, 1.10);
          fp.sprite.material.opacity = fadeIn * fadeOut * 0.78;
        } else if (fp.kind === 'smoke') {
          const sz = (0.32 + u * 1.15) * fireIntensity;
          fp.sprite.scale.set(sz, sz, 1);
          fp.sprite.material.rotation = fp.ang + t * fp.rotSpd;
          const fadeIn = THREE.MathUtils.smoothstep(u, 0.20, 0.45);
          const fadeOut = 1 - THREE.MathUtils.smoothstep(u, 0.65, 1.0);
          fp.sprite.material.opacity = fadeIn * fadeOut * 0.34;
        } else {
          // Bright flying ice-dust sparkles around the cryo beam
          const sz = (0.05 + (1 - u) * 0.05) * fireIntensity;
          fp.sprite.scale.set(sz, sz, 1);
          fp.sprite.material.opacity = (1 - u) * 0.95;
        }
      }

      // Stage 3: 48 High-Velocity Spinning 3D Ice-Hailstorm Projectiles shooting out alongside the Cryo-Beam!
      for (const hs of hailShards) {
        const u = (t * hs.spd + hs.seed) % 1.0;
        const dist = 0.18 + u * 5.6 * fireIntensity;
        const spread = (0.05 + Math.pow(u, 1.15) * 1.35) * hs.spreadMul * fireIntensity;
        const gravDrop = -0.35 * u * u;
        hs.mesh.position.set(Math.cos(hs.ang) * spread, Math.sin(hs.ang) * spread * 0.85 + gravDrop, dist);
        hs.mesh.rotation.set(t * hs.spinX + hs.ang, t * hs.spinY, hs.ang);
        const sc = (0.45 + Math.sin(u * Math.PI) * 0.85) * fireIntensity;
        hs.mesh.scale.set(hs.sx * sc, hs.sy * sc, hs.sz * sc);
      }
    } else {
      fireLight.intensity = 0;
    }

    // Living Blinking + Dynamic Attention Reptilian Pupil + Eye Saccades!
    if (t >= nextBlinkAt) {
      blinkStartAt = t;
      nextBlinkAt = t + 2.6 + ((Math.sin(t * 23.1) * 0.5 + 0.5) * 2.8);
    }
    const bt = t - blinkStartAt;
    const blinkAmt = (bt >= 0 && bt < 0.20) ? Math.sin((bt / 0.20) * Math.PI) : 0;
    const lidClose = Math.max(blinkAmt, forceLidClose);
    const baseDilate = (mode === 'breath' || mode === 'roar' || mode === 'fly') ? 0.32 : ((mode === 'perch' || mode === 'groom') ? 0.85 : 0.60);
    paintDragonEye(lidClose, baseDilate + Math.sin(t * 0.95) * 0.16 + Math.sin(t * 2.1) * 0.07);
    const gYaw = Math.sin(t * 0.72) * 0.18;
    const gPitch = Math.sin(t * 0.52 + 1.0) * 0.09;
    for (const eb of eyeBalls) { eb.rotation.y = gYaw; eb.rotation.x = gPitch; }
    // Expressive scaly eyebrow furrow (fierce predatory scowl during breath/roar/summon!)
    const angryBrow = (mode === 'breath' || mode === 'roar' || mode === 'summon') ? 0.24 : (mode === 'sleep' ? -0.06 : 0.10);
    for (const bp of browPivots) {
      bp.pivot.rotation.set(angryBrow, 0, -bp.side * angryBrow * 0.65);
    }

    // Post-Pose Ground Lock (ZERO Floating & ZERO Sinking for grounded modes!)
    root.updateMatrixWorld(true);
    const getLegMinY = (l) => {
      l.pawPad.getWorldPosition(_pA);
      let m = _pA.y - PAW_PAD_H;
      l.toeTip.getWorldPosition(_pA);
      if (_pA.y - 0.032 < m) m = _pA.y - 0.032;
      return m;
    };
    if (!airborne) {
      if (usedIK || mode === 'sleep') {
        const minF = Math.min(getLegMinY(legFL), getLegMinY(legFR));
        const minH = Math.min(getLegMinY(legHL), getLegMinY(legHR));
        const pFix = THREE.MathUtils.clamp((minF - minH) / 1.0, -0.14, 0.14);
        bodyPivot.rotation.x += pFix;
        root.updateMatrixWorld(true);
        bodyPivot.position.y -= Math.min(getLegMinY(legFL), getLegMinY(legFR), getLegMinY(legHL), getLegMinY(legHR));
      } else if (mode === 'roar' || mode === 'perch' || mode === 'summon') {
        bodyPivot.position.y -= Math.min(getLegMinY(legHL), getLegMinY(legHR));
      }
    }

      // Smooth Base-Distributed Tail Floor Guard (ZERO tail floor penetration, ZERO 90° kinks across all 8 segments!)
      const tailNodes = [...tailSegs, tailTip];
      root.updateMatrixWorld(true);
      for (let pass = 0; pass < 6; pass++) {
        let maxPen = 0;
        for (let i = 1; i < tailNodes.length; i++) {
          tailNodes[i].getWorldPosition(_pA);
          if (_pA.y < 0.095) maxPen = Math.max(maxPen, 0.095 - _pA.y);
        }
        if (maxPen <= 0.001) break;
        const lift = maxPen * 0.95;
        for (let k = 0; k < tailSegs.length; k++) {
          tailSegs[k].rotation.x += lift * (k === 0 ? 0.36 : (0.64 / (tailSegs.length - 1)));
          if (k > 0) tailSegs[k].rotation.x = THREE.MathUtils.clamp(tailSegs[k].rotation.x, -0.35, 0.42);
        }
        root.updateMatrixWorld(true);
      }

    syncSkeletonOverlay();
  }

  return {
    root,
    joints: {
      bodyPivot, midSpine, lumbarRear1, lumbarRear2, lumbarFront1, lumbarFront2, chest, pelvis,
      neck1, neck2, neck3, neck4, headPivot, jawPivot,
      wingL, wingR, legFL, legFR, legHL, legHR, tailSegs, hornPivots,
    },
    setSkeletonXRay,
    setShellOpacity,
    animate,
    syncSkeletonOverlay,
  };
}

    return createBlockIceDragon;
  })();
  // === enemies/dragons/fire_dragon/dragon.js ===
  OM.createBlockDragon = (function(){
// === Fine Micro-Voxel Block Dragon + Hexapod Fantasy Skeleton (4 Clawed IK Limbs + 2 Articulated Bat Wings + 4-Segment Spine + 6-Segment Tail + Fire Breath) ===

const S = 0.022;      // Standard micro-voxel size (2.2 cm)
const S_FINE = 0.015; // Ultra-fine micro-voxel size for supple spine, neck & wing arms
const FINE_K = S / S_FINE;

class VoxelBuilder {
  constructor() {
    this.map = new Map();
  }
  set(x, y, z, hex) {
    this.map.set(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`, hex);
  }
  del(x, y, z) {
    this.map.delete(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`);
  }
  has(x, y, z) {
    return this.map.has(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`);
  }
  fillEllipsoid(cx, cy, cz, rx, ry, rz, colorFn) {
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    const z0 = Math.floor(cz - rz), z1 = Math.ceil(cz + rz);
    for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / rx;
      for (let y = y0; y <= y1; y++) {
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy > 1.05) continue;
        for (let z = z0; z <= z1; z++) {
          const dz = (z - cz) / rz;
          if (dx * dx + dy * dy + dz * dz <= 1.0) {
            const col = typeof colorFn === 'function' ? colorFn(x, y, z, dx, dy, dz) : colorFn;
            if (col !== null && col !== undefined) this.set(x, y, z, col);
          }
        }
      }
    }
  }
  fillCapsule(ax, ay, az, bx, by, bz, rx, rz, colorFn) {
    const vx = bx - ax, vy = by - ay, vz = bz - az;
    const len2 = vx * vx + vy * vy + vz * vz || 1;
    const rMax = Math.max(rx, rz);
    const x0 = Math.floor(Math.min(ax, bx) - rMax - 1), x1 = Math.ceil(Math.max(ax, bx) + rMax + 1);
    const y0 = Math.floor(Math.min(ay, by) - rMax - 1), y1 = Math.ceil(Math.max(ay, by) + rMax + 1);
    const z0 = Math.floor(Math.min(az, bz) - rMax - 1), z1 = Math.ceil(Math.max(az, bz) + rMax + 1);
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        for (let z = z0; z <= z1; z++) {
          const t = THREE.MathUtils.clamp(((x - ax) * vx + (y - ay) * vy + (z - az) * vz) / len2, 0, 1);
          const px = ax + vx * t, py = ay + vy * t, pz = az + vz * t;
          const d = Math.hypot((x - px) / rx, (y - py) / rMax, (z - pz) / rz);
          if (d <= 1.0) {
            const col = typeof colorFn === 'function' ? colorFn(x, y, z, t) : colorFn;
            if (col !== null && col !== undefined) this.set(x, y, z, col);
          }
        }
      }
    }
  }
  buildMesh(material, voxelSize = S) {
    const positions = [];
    const normals = [];
    const colors = [];
    const indices = [];
    const col = new THREE.Color();
    const faces = [
      { d: [ 1, 0, 0], c: [[1,0,1],[1,0,0],[1,1,0],[1,1,1]] },
      { d: [-1, 0, 0], c: [[0,0,0],[0,0,1],[0,1,1],[0,1,0]] },
      { d: [ 0, 1, 0], c: [[0,1,1],[1,1,1],[1,1,0],[0,1,0]] },
      { d: [ 0,-1, 0], c: [[0,0,0],[1,0,0],[1,0,1],[0,0,1]] },
      { d: [ 0, 0, 1], c: [[0,0,1],[1,0,1],[1,1,1],[0,1,1]] },
      { d: [ 0, 0,-1], c: [[1,0,0],[0,0,0],[0,1,0],[1,1,0]] },
    ];
    let vCount = 0;
    for (const [key, hex] of this.map.entries()) {
      const [ix, iy, iz] = key.split(',').map(Number);
      col.setHex(hex);
      for (const f of faces) {
        const [dx, dy, dz] = f.d;
        if (this.has(ix + dx, iy + dy, iz + dz)) continue;
        for (const [cx, cy, cz] of f.c) {
          positions.push((ix + cx - 0.5) * voxelSize, (iy + cy - 0.5) * voxelSize, (iz + cz - 0.5) * voxelSize);
          normals.push(dx, dy, dz);
          colors.push(col.r, col.g, col.b);
        }
        indices.push(vCount, vCount + 1, vCount + 2, vCount, vCount + 2, vCount + 3);
        vCount += 4;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

// Royal Crimson & Gilded Obsidian Dragon Palette
const C_SCALE_DK  = 0x7c141c;
const C_SCALE     = 0xb4202a;
const C_SCALE_LT  = 0xd63a35;
const C_BELLY     = 0xf0cc88;
const C_BELLY_SH  = 0xd4a559;
const C_HORN      = 0x2a2428;
const C_HORN_TIP  = 0x52454c;
const C_GOLD_SP   = 0xe8a838;
const C_CLAW      = 0xefe9de;
const C_WING_BONE = 0x5c1118;

function dragonTorsoColor(x, y, z, dx, dy, dz) {
  if (dy < -0.45) {
    // Segmented golden-amber dragon belly plates!
    return (Math.floor(z * 0.45) % 2 === 0) ? C_BELLY : C_BELLY_SH;
  }
  if (dy > 0.80 && Math.abs(dx) < 0.22) return C_GOLD_SP; // golden dorsal spine ridge
  const scalePattern = ((Math.floor(x * 0.7) + Math.floor(z * 0.7)) % 3 === 0);
  if (dy > 0.40) return scalePattern ? C_SCALE_DK : C_SCALE;
  return scalePattern ? C_SCALE : C_SCALE_LT;
}

function dragonLimbColor(x, y, z, t) {
  const band = Math.sin(y * 0.8 + z * 0.4);
  if (band > 0.62) return C_SCALE_DK;
  return t > 0.5 ? C_SCALE : C_SCALE_LT;
}

function createBlockDragon() {
  const root = new THREE.Group();
  root.name = 'BlockDragonRoot';

  const voxelMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.62,
    metalness: 0.10,
  });

  const shellMeshes = [];
  const shellMaterials = [voxelMat];
  function addShell(parent, obj) {
    parent.add(obj);
    obj.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        shellMeshes.push(child);
        if (child.material && !shellMaterials.includes(child.material)) {
          shellMaterials.push(child.material);
        }
      }
    });
    return obj;
  }

  // === 1. Internal Red Articulated Fantasy Dragon Skeleton Overlay ===
  const skelGroup = new THREE.Group();
  skelGroup.name = 'DragonRedSkeletonOverlay';
  skelGroup.visible = false;
  root.add(skelGroup);

  const jointMat     = new THREE.MeshBasicMaterial({ color: 0xff1a3c, depthTest: false, transparent: true, opacity: 0.98 });
  const jointCoreMat = new THREE.MeshBasicMaterial({ color: 0xffc2cb, depthTest: false, transparent: true, opacity: 0.95 });
  const boneMat      = new THREE.MeshBasicMaterial({ color: 0xff2848, depthTest: false, transparent: true, opacity: 0.92 });
  const wingBoneMat  = new THREE.MeshBasicMaterial({ color: 0xff6b2b, depthTest: false, transparent: true, opacity: 0.95 });
  const ribMat       = new THREE.MeshBasicMaterial({ color: 0xff3b5c, transparent: true, opacity: 0.45, depthTest: false });

  const jointNodes = [];
  const boneLinks = [];
  const jointGeo = new THREE.SphereGeometry(1, 14, 12);
  const boneGeo  = new THREE.CylinderGeometry(0.016, 0.016, 1, 8);

  function registerJoint(pivot, label, radius = 0.040) {
    const g = new THREE.Group();
    const o = new THREE.Mesh(jointGeo, jointMat);
    o.scale.setScalar(radius); o.renderOrder = 999;
    const c = new THREE.Mesh(jointGeo, jointCoreMat);
    c.scale.setScalar(radius * 0.42); c.renderOrder = 1000;
    g.add(o, c);
    skelGroup.add(g);
    jointNodes.push({ pivot, label, radius, mesh: g });
    return pivot;
  }
  function registerBone(aPivot, bPivot, isWing = false) {
    const m = new THREE.Mesh(boneGeo, isWing ? wingBoneMat : boneMat);
    m.renderOrder = 998;
    skelGroup.add(m);
    boneLinks.push({ aPivot, bPivot, mesh: m });
  }

  // === 2. Medieval European Dragon Spine Hierarchy (6-Segment Supple Spine + 4-Segment Goose-Style S-Neck + 6-Segment Tail!) ===
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.80, 0.0);
  root.add(bodyPivot);

  const midSpine = new THREE.Group();
  bodyPivot.add(midSpine);
  registerJoint(midSpine, '中腰椎', 0.044);

  // Forward 3-Segment Thoracic-Lumbar Chain (midSpine -> lumbarFront1 -> lumbarFront2 -> chest)
  const lumbarFront1 = new THREE.Group();
  lumbarFront1.position.set(0, 0.012, 0.14);
  midSpine.add(lumbarFront1);
  registerJoint(lumbarFront1, '前腰椎1', 0.042);
  registerBone(midSpine, lumbarFront1);

  const lumbarFront2 = new THREE.Group();
  lumbarFront2.position.set(0, 0.014, 0.14);
  lumbarFront1.add(lumbarFront2);
  registerJoint(lumbarFront2, '前腰椎2', 0.044);
  registerBone(lumbarFront1, lumbarFront2);

  const chest = new THREE.Group();
  chest.position.set(0, 0.018, 0.16);
  lumbarFront2.add(chest);
  registerJoint(chest, '胸椎(雙肩帶)', 0.052);
  registerBone(lumbarFront2, chest);

  // Rearward 2-Segment Lumbar-Sacral Chain (midSpine -> lumbarRear1 -> lumbarRear2 -> pelvis)
  const lumbarRear1 = new THREE.Group();
  lumbarRear1.position.set(0, 0.008, -0.14);
  midSpine.add(lumbarRear1);
  registerJoint(lumbarRear1, '後腰椎1', 0.042);
  registerBone(midSpine, lumbarRear1);

  const lumbarRear2 = new THREE.Group();
  lumbarRear2.position.set(0, 0.008, -0.14);
  lumbarRear1.add(lumbarRear2);
  registerJoint(lumbarRear2, '後腰椎2', 0.043);
  registerBone(lumbarRear1, lumbarRear2);

  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.008, -0.16);
  lumbarRear2.add(pelvis);
  registerJoint(pelvis, '骨盆', 0.050);
  registerBone(lumbarRear2, pelvis);

  // 4-Segment Goose/Swan-Inspired S-Curved Medieval Dragon Neck (neck1 -> neck2 -> neck3 -> neck4 -> headPivot!)
  const neck1 = new THREE.Group();
  neck1.position.set(0, 0.07, 0.22);
  chest.add(neck1);
  registerJoint(neck1, '頸椎1(根)', 0.042);
  registerBone(chest, neck1);

  const neck2 = new THREE.Group();
  neck2.position.set(0, 0.13, 0.15);
  neck1.add(neck2);
  registerJoint(neck2, '頸椎2(下彎)', 0.039);
  registerBone(neck1, neck2);

  const neck3 = new THREE.Group();
  neck3.position.set(0, 0.15, 0.11);
  neck2.add(neck3);
  registerJoint(neck3, '頸椎3(上弓)', 0.036);
  registerBone(neck2, neck3);

  const neck4 = new THREE.Group();
  neck4.position.set(0, 0.10, 0.14);
  neck3.add(neck4);
  registerJoint(neck4, '頸椎4(寰樞)', 0.034);
  registerBone(neck3, neck4);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.04, 0.15);
  neck4.add(headPivot);
  registerJoint(headPivot, '魔龍頭骨', 0.046);
  registerBone(neck4, headPivot);

  const snoutTip = new THREE.Group();
  snoutTip.position.set(0, -0.02, 0.40);
  headPivot.add(snoutTip);
  registerJoint(snoutTip, '龍吻', 0.028);
  registerBone(headPivot, snoutTip);

  // Ribcage & Pelvic X-Ray Arches
  const skelRibGroup = new THREE.Group();
  chest.add(skelRibGroup);
  skelRibGroup.visible = false;
  for (let i = 0; i < 6; i++) {
    const z = 0.14 - i * 0.08;
    const rX = 0.22 - Math.abs(i - 2) * 0.02;
    const rY = 0.24 - Math.abs(i - 2) * 0.02;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1, 0.032, 6, 18), ribMat);
    rib.scale.set(rX, rY, 1);
    rib.position.set(0, -0.02, z);
    rib.renderOrder = 995;
    skelRibGroup.add(rib);
  }

  // === 3. Thick Muscular Medieval Dragon Torso (Deep Proud Barrel Chest + Substantial Waist + Broad Muscular Haunches!) ===
  const fineTorsoCol = (x, y, z, dx, dy, dz) => dragonTorsoColor(x / FINE_K, y / FINE_K, z / FINE_K, dx, dy, dz);
  // Deep, Broad, Proud Armored Barrel Chest (matches Side & Top-Down white overpaint!)
  {
    const vb = new VoxelBuilder();
    vb.fillEllipsoid(0, -1.8 * FINE_K, 1.5 * FINE_K, 14.2 * FINE_K, 14.8 * FINE_K, 15.2 * FINE_K, fineTorsoCol);
    // Protruding front breastbone keel (gives that heroic deep-chested medieval dragon silhouette!)
    vb.fillEllipsoid(0, -4.2 * FINE_K, 8.5 * FINE_K, 10.5 * FINE_K, 10.6 * FINE_K, 9.5 * FINE_K, (x, y, z, dx, dy, dz) => {
      if (dy < 0.15) return (Math.floor((y / FINE_K) * 0.45) % 2 === 0) ? C_BELLY : C_BELLY_SH;
      return fineTorsoCol(x, y, z, dx, dy, dz);
    });
    for (let sz = -6; sz <= 6; sz += 6) {
      vb.fillCapsule(0, 12.5 * FINE_K, sz * FINE_K, 0, 17.5 * FINE_K, (sz - 3) * FINE_K, 1.8 * FINE_K, 2.2 * FINE_K, C_GOLD_SP);
    }
    addShell(chest, vb.buildMesh(voxelMat, S_FINE));
  }
  // 5 Thick Supple Micro-Voxel Lumbar Segments (substantial dragon body with athletic ventral tuck!)
  {
    const buildWaistSeg = (rx, ry, rz, hasSpike) => {
      const vb = new VoxelBuilder();
      vb.fillEllipsoid(0, -0.4 * FINE_K, 0, rx * FINE_K, ry * FINE_K, rz * FINE_K, fineTorsoCol);
      if (hasSpike) {
        vb.fillCapsule(0, (ry - 1.2) * FINE_K, 0, 0, (ry + 4.4) * FINE_K, -2.8 * FINE_K, 1.5 * FINE_K, 2.0 * FINE_K, C_GOLD_SP);
      }
      return vb.buildMesh(voxelMat, S_FINE);
    };
    addShell(lumbarRear2,  buildWaistSeg(12.4, 12.2, 8.2, true));
    addShell(lumbarRear1,  buildWaistSeg(11.4, 11.4, 8.0, true));
    addShell(midSpine,     buildWaistSeg(10.8, 10.8, 8.0, true));
    addShell(lumbarFront1, buildWaistSeg(11.5, 11.6, 8.2, true));
    addShell(lumbarFront2, buildWaistSeg(12.8, 13.0, 8.4, true));
  }
  // Broad Muscular Pelvis / Haunches (matches Top-Down wide-haunch silhouette!)
  {
    const vb = new VoxelBuilder();
    vb.fillEllipsoid(0, -1.0 * FINE_K, -1.0 * FINE_K, 14.2 * FINE_K, 13.2 * FINE_K, 14.2 * FINE_K, fineTorsoCol);
    vb.fillCapsule(0, 11.5 * FINE_K, 0, 0, 16.5 * FINE_K, -3 * FINE_K, 1.6 * FINE_K, 2.1 * FINE_K, C_GOLD_SP);
    addShell(pelvis, vb.buildMesh(voxelMat, S_FINE));
  }
  // 4-Segment Goose/Swan-Curved Medieval Dragon Neck (tapered armored rings + golden throat plates + serrated crest!)
  {
    const neckCol = (x, y, z, t) => {
      const fy = y / FINE_K;
      if (fy < -2.2) return (Math.floor((z / FINE_K) * 0.55) % 2 === 0) ? C_BELLY : C_BELLY_SH;
      return C_SCALE;
    };
    const buildNeckSeg = (dx, dy, dz, r, spikeH) => {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 0, -1.8 * FINE_K, dx * FINE_K, dy * FINE_K, dz * FINE_K, r * FINE_K, (r + 0.4) * FINE_K, neckCol);
      vb.fillCapsule(0, (dy * 0.5 + r * 0.8) * FINE_K, (dz * 0.4) * FINE_K, 0, (dy * 0.5 + r + spikeH) * FINE_K, (dz * 0.4 - 3.0) * FINE_K, 1.2 * FINE_K, 1.5 * FINE_K, C_GOLD_SP);
      return vb.buildMesh(voxelMat, S_FINE);
    };
    addShell(neck1, buildNeckSeg(0, 6.2, 7.2, 6.8, 4.4));
    addShell(neck2, buildNeckSeg(0, 7.0, 5.4, 5.8, 4.0));
    addShell(neck3, buildNeckSeg(0, 4.8, 6.6, 5.0, 3.6));
    addShell(neck4, buildNeckSeg(0, 2.2, 7.2, 4.4, 3.0));
  }

  // === 4. Living 512x512 Dragon Eye Texture (Glowing Amber-Ember Reptilian Iris + Dynamic Slit/Round Pupil + Soul Spark + Canvas Blink!) ===
  const baseEyeCv = document.createElement('canvas');
  baseEyeCv.width = 512; baseEyeCv.height = 512;
  {
    const ctx = baseEyeCv.getContext('2d');
    const cx = 256, cy = 256;
    ctx.fillStyle = '#0d0706';
    ctx.fillRect(0, 0, 512, 512);
    const irisGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 232);
    irisGrad.addColorStop(0.00, '#fff275');
    irisGrad.addColorStop(0.45, '#ffaa1d');
    irisGrad.addColorStop(0.80, '#d9480f');
    irisGrad.addColorStop(0.94, '#591208');
    irisGrad.addColorStop(1.00, '#120504');
    ctx.fillStyle = irisGrad;
    ctx.beginPath(); ctx.arc(cx, cy, 232, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 88; i++) {
      const a = (i / 88) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 245, 160, 0.35)' : 'rgba(130, 20, 6, 0.28)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 55, Math.sin(a) * 55);
      ctx.lineTo(Math.cos(a) * 218, Math.sin(a) * 218);
      ctx.stroke();
    }
    ctx.restore();
    const topSh = ctx.createLinearGradient(0, 20, 0, 205);
    topSh.addColorStop(0, 'rgba(15, 4, 3, 0.60)');
    topSh.addColorStop(1, 'rgba(15, 4, 3, 0)');
    ctx.fillStyle = topSh;
    ctx.beginPath(); ctx.arc(cx, cy, 234, 0, Math.PI * 2); ctx.fill();
  }
  const liveEyeCv = document.createElement('canvas');
  liveEyeCv.width = 512; liveEyeCv.height = 512;
  const liveEyeCtx = liveEyeCv.getContext('2d');
  const dragonEyeTex = new THREE.CanvasTexture(liveEyeCv);
  dragonEyeTex.colorSpace = THREE.SRGBColorSpace;
  let lastLid = -1, lastPupil = -1;

  function paintDragonEye(lidClose, pupilDilate = 0.65) {
    const c = THREE.MathUtils.clamp(lidClose, 0, 1);
    const pd = THREE.MathUtils.clamp(pupilDilate, 0.25, 1.15);
    if (Math.abs(c - lastLid) < 0.008 && Math.abs(pd - lastPupil) < 0.015) return;
    lastLid = c; lastPupil = pd;
    const cx = 256, cy = 256;
    liveEyeCtx.drawImage(baseEyeCv, 0, 0);

    // Dynamic Reptilian-to-Cute Dragon Pupil (sharp vertical ember slit when fierce, widens rounder when relaxed!)
    const pRx = 34 + pd * 58;
    const pRy = 112 + pd * 16;
    liveEyeCtx.fillStyle = '#060303';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx, cy, pRx, pRy, 0, 0, Math.PI * 2); liveEyeCtx.fill();

    // Soul Spark at bottom of pupil!
    const sy = cy + pRy * 0.52;
    const sGlow = liveEyeCtx.createRadialGradient(cx, sy, 2, cx, sy, pRx * 0.9);
    sGlow.addColorStop(0, 'rgba(255, 250, 210, 0.92)');
    sGlow.addColorStop(0.45, 'rgba(255, 196, 70, 0.52)');
    sGlow.addColorStop(1, 'rgba(255, 160, 40, 0)');
    liveEyeCtx.fillStyle = sGlow;
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx, cy, pRx * 0.95, pRy * 0.95, 0, 0, Math.PI * 2); liveEyeCtx.fill();
    liveEyeCtx.fillStyle = '#fffef0';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx, sy + 6, Math.max(6, pRx * 0.25), 7, 0, 0, Math.PI * 2); liveEyeCtx.fill();

    // Upper specular catchlight
    liveEyeCtx.fillStyle = 'rgba(255,255,255,0.90)';
    liveEyeCtx.beginPath(); liveEyeCtx.ellipse(cx - 48, cy - 66, 28, 18, -0.35, 0, Math.PI * 2); liveEyeCtx.fill();

    if (c > 0.01) {
      const upperY = c * 350;
      const lowerY = 512 - c * 172;
      const arch = 38 * (1 - c * 0.65);
      liveEyeCtx.fillStyle = '#9e1b24';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(0, 0); liveEyeCtx.lineTo(512, 0); liveEyeCtx.lineTo(512, upperY + arch * 0.35);
      liveEyeCtx.quadraticCurveTo(256, upperY - arch, 0, upperY + arch * 0.35);
      liveEyeCtx.closePath(); liveEyeCtx.fill();
      liveEyeCtx.fillStyle = '#7c141c';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(0, 512); liveEyeCtx.lineTo(512, 512); liveEyeCtx.lineTo(512, lowerY - 12 * c);
      liveEyeCtx.quadraticCurveTo(256, lowerY + 22 * (1 - c * 0.5), 0, lowerY - 12 * c);
      liveEyeCtx.closePath(); liveEyeCtx.fill();
      liveEyeCtx.strokeStyle = '#1a0a0c';
      liveEyeCtx.lineWidth = 14; liveEyeCtx.lineCap = 'round';
      liveEyeCtx.beginPath();
      liveEyeCtx.moveTo(16, upperY + arch * 0.32);
      liveEyeCtx.quadraticCurveTo(256, upperY - arch, 496, upperY + arch * 0.32);
      liveEyeCtx.stroke();
    }
    dragonEyeTex.needsUpdate = true;
  }
  paintDragonEye(0, 0.65);

  const dragonEyeMat = new THREE.MeshStandardMaterial({ map: dragonEyeTex, roughness: 0.08, metalness: 0.08 });

  // === 5. Sculpted Micro-Voxel Dragon Head, Sweeping Horns, Cheek Frills, Red Mouth & Animated Fire Breath! ===
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.075, 0.10);
  headPivot.add(jawPivot);
  registerJoint(jawPivot, '下顎', 0.028);
  registerBone(headPivot, jawPivot);

  const eyeBalls = [];
  const browPivots = [];
  const hornPivots = [];
  {
    // Fierce Sculpted Medieval European Dragon Upper Snout, Armored Brow & Tapered Mandible!
    const vb = new VoxelBuilder();
    // Broad armored dragon cranium + fierce forward-angled brow ridges
    vb.fillEllipsoid(0, 1.5, 0, 8.0, 7.0, 8.2, (x, y, z) => (y > 5.5 ? C_SCALE_DK : C_SCALE));
    // Sleek tapered medieval dragon snout (narrows cleanly toward the front instead of a blunt box!)
    vb.fillCapsule(0, -0.2, 4, 0, -1.0, 12, 4.7, 4.3, (x, y, z) => (y > 2.0 ? C_SCALE_DK : C_SCALE));
    vb.fillCapsule(0, -0.8, 11, 0, -1.4, 17.5, 3.4, 3.3, (x, y, z, t) => (y > 1.2 ? C_SCALE_DK : (t > 0.7 ? C_SCALE_LT : C_SCALE)));
    // Sculpted nostrils & swept-back nasal horn crest
    vb.fillEllipsoid(-2.1, 0.5, 16.5, 1.2, 1.2, 1.4, C_SCALE_DK);
    vb.fillEllipsoid( 2.1, 0.5, 16.5, 1.2, 1.2, 1.4, C_SCALE_DK);
    vb.set(-2, 0, 18, C_HORN); vb.set(2, 0, 18, C_HORN);
    vb.fillCapsule(0, 1.6, 15.5, 0, 5.4, 12.2, 1.1, 1.3, C_HORN); // fierce swept obsidian nasal horn!

    // Fierce brow ridges & cheek frill spikes (matching user's sketch!)
    for (const s of [-1, 1]) {
      vb.fillCapsule(s * 3.4, 5.0, 6.5, s * 6.8, 6.6, -1.0, 1.8, 1.9, C_SCALE_DK);
      // Swept-back obsidian brow hornlets
      vb.fillCapsule(s * 6.2, 6.2, -0.5, s * 8.4, 8.0, -5.5, 1.1, 1.1, C_HORN);
      // Cheek frill spikes fanning back
      vb.fillCapsule(s * 6.5, 0.5, -2, s * 11.4, 2.8, -8.5, 1.4, 1.7, C_GOLD_SP);
      vb.fillCapsule(s * 6.2, -2.5, -1, s * 10.8, -2.8, -7.5, 1.3, 1.5, C_GOLD_SP);
      // Carve deep eye socket
      for (let ez = 4; ez <= 8; ez++) {
        for (let ey = 0; ey <= 3; ey++) vb.del(s * 6, ey, ez);
      }
      // Recessed 3D glossy dragon eyeball
      const eyeSocket = new THREE.Group();
      eyeSocket.position.set(s * 5.6 * S, 1.8 * S, 6.2 * S);
      eyeSocket.rotation.y = s * 0.78;
      headPivot.add(eyeSocket);
      const eb = new THREE.Group();
      eyeSocket.add(eb);
      const eyeGeo = new THREE.SphereGeometry(0.044, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.50);
      eyeGeo.rotateX(Math.PI * 0.5);
      const pa = eyeGeo.attributes.position, ua = eyeGeo.attributes.uv;
      for (let vi = 0; vi < pa.count; vi++) ua.setXY(vi, 0.5 + (pa.getX(vi) / 0.044) * 0.48, 0.5 + (pa.getY(vi) / 0.044) * 0.48);
      ua.needsUpdate = true;
      const eMesh = new THREE.Mesh(eyeGeo, dragonEyeMat);
      eMesh.scale.set(1.06, 0.94, 0.44);
      addShell(eb, eMesh);
      eyeBalls.push(eb);

      // Fierce Sculpted Overlapping Scaly Eyebrow (鱗片眉骨) overhanging the eye — dynamically furrows on roar/breath/summon!
      const browPivot = new THREE.Group();
      browPivot.position.set(s * 5.8 * S, 3.6 * S, 6.4 * S);
      headPivot.add(browPivot);
      const bvb = new VoxelBuilder();
      // Overlapping dark-crimson & obsidian armored scale plates curving sharply down toward the snout bridge
      bvb.fillCapsule(s * 0.2 * FINE_K, -0.5 * FINE_K,  3.2 * FINE_K, s * 1.0 * FINE_K, 0.6 * FINE_K,  0.2 * FINE_K, 1.35 * FINE_K, 1.45 * FINE_K, C_SCALE_DK);
      bvb.fillCapsule(s * 1.0 * FINE_K,  0.6 * FINE_K,  0.4 * FINE_K, s * 1.3 * FINE_K, 1.4 * FINE_K, -2.8 * FINE_K, 1.45 * FINE_K, 1.55 * FINE_K, (x, y) => (y > 1.0 * FINE_K ? C_HORN : C_SCALE_DK));
      bvb.fillCapsule(s * 1.2 * FINE_K,  1.2 * FINE_K, -2.4 * FINE_K, s * 1.8 * FINE_K, 2.2 * FINE_K, -5.2 * FINE_K, 1.15 * FINE_K, 1.25 * FINE_K, C_GOLD_SP);
      addShell(browPivot, bvb.buildMesh(voxelMat, S_FINE));
      browPivots.push({ pivot: browPivot, side: s });

      // Articulated Sweeping Dragon Horns (matches the red bone lines in the user's sketch!)
      const hPivot = new THREE.Group();
      hPivot.position.set(s * 0.11, 0.15, -0.05);
      headPivot.add(hPivot);
      registerJoint(hPivot, `${s > 0 ? '左' : '右'}角根`, 0.024);
      registerBone(headPivot, hPivot);
      const hTip = new THREE.Group();
      hTip.position.set(s * 0.14, 0.16, -0.34);
      hPivot.add(hTip);
      registerJoint(hTip, `${s > 0 ? '左' : '右'}角尖`, 0.018);
      registerBone(hPivot, hTip);
      const hvb = new VoxelBuilder();
      hvb.fillCapsule(0, 0, 0, s * 3.5, 4.5, -8.5, 2.2, 2.2, (x, y, z, t) => (t > 0.65 ? C_HORN_TIP : C_HORN));
      hvb.fillCapsule(s * 3.5, 4.5, -8.5, s * 6.5, 7.2, -16.0, 1.3, 1.3, C_HORN_TIP);
      addShell(hPivot, hvb.buildMesh(voxelMat));
      hornPivots.push(hPivot);
    }
    addShell(headPivot, vb.buildMesh(voxelMat));

    // Smooth Painted Crimson Mouth Cavity + Prominent Sharp White Dragon Fangs!
    const mouthRedMat = new THREE.MeshStandardMaterial({ color: 0x991b2b, roughness: 0.50 });
    const toothMat    = new THREE.MeshStandardMaterial({ color: 0xfffef8, roughness: 0.20 });
    const upperPalate = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), mouthRedMat);
    upperPalate.scale.set(0.86, 0.34, 1.52);
    upperPalate.position.set(0, -0.076, 0.25);
    addShell(headPivot, upperPalate);

    for (const s of [-1, 1]) {
      for (const [fz, len, fx] of [[0.345, 0.044, 0.052], [0.285, 0.030, 0.058], [0.225, 0.024, 0.060]]) {
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.010, len, 8), toothMat);
        fang.rotation.x = Math.PI;
        fang.position.set(s * fx, -0.098, fz);
        addShell(headPivot, fang);
      }
    }

    // Majestic Tapered Medieval European Dragon Lower Jaw (Ultra-Fine S_FINE V-taper + Armored Chin-Beard Spikes — ZERO boxy puppet chin!)
    const jvb = new VoxelBuilder();
    // Muscular jaw hinge tapering smoothly into a sharp, noble upturned chin point
    jvb.fillCapsule(0, -0.6 * FINE_K, 0, 0, -1.0 * FINE_K, 7.5 * FINE_K, 4.0 * FINE_K, 3.2 * FINE_K, (x, y, z) => (y / FINE_K > 0.2 ? 0x991b2b : (y / FINE_K < -2.0 ? C_BELLY_SH : C_SCALE_DK)));
    jvb.fillCapsule(0, -1.0 * FINE_K, 7.0 * FINE_K, 0, -0.3 * FINE_K, 12.6 * FINE_K, 2.5 * FINE_K, 2.2 * FINE_K, (x, y, z) => (y / FINE_K > 0.2 ? 0x991b2b : (y / FINE_K < -1.8 ? C_BELLY : C_SCALE)));
    // Swept-back medieval dragon chin-beard obsidian/gold spikes along the lower jaw!
    jvb.fillCapsule(0, -2.0 * FINE_K, 11.2 * FINE_K, 0, -4.6 * FINE_K, 8.2 * FINE_K, 1.1 * FINE_K, 1.3 * FINE_K, C_HORN);
    for (const s of [-1, 1]) {
      jvb.fillCapsule(s * 2.2 * FINE_K, -1.8 * FINE_K, 8.2 * FINE_K, s * 3.8 * FINE_K, -4.4 * FINE_K, 4.5 * FINE_K, 1.0 * FINE_K, 1.2 * FINE_K, C_HORN);
      jvb.fillCapsule(s * 3.4 * FINE_K, -1.6 * FINE_K, 3.8 * FINE_K, s * 5.2 * FINE_K, -3.6 * FINE_K, -0.5 * FINE_K, 1.1 * FINE_K, 1.3 * FINE_K, C_GOLD_SP);
    }
    addShell(jawPivot, jvb.buildMesh(voxelMat, S_FINE));

    const lowerBed = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), mouthRedMat);
    lowerBed.scale.set(0.82, 0.26, 1.55);
    lowerBed.position.set(0, 0.005, 0.14);
    addShell(jawPivot, lowerBed);
    for (const s of [-1, 1]) {
      for (const [fz, len, fx] of [[0.245, 0.036, 0.042], [0.185, 0.026, 0.048], [0.130, 0.020, 0.050]]) {
        const lf = new THREE.Mesh(new THREE.ConeGeometry(0.009, len, 8), toothMat);
        lf.position.set(s * fx, 0.022, fz);
        addShell(jawPivot, lf);
      }
    }
  }

  // Animated Dragon Tongue
  const tonguePivot = new THREE.Group();
  tonguePivot.position.set(0, 0.018, 0.11);
  jawPivot.add(tonguePivot);
  {
    const tMat = new THREE.MeshStandardMaterial({ color: 0xe64860, roughness: 0.28 });
    const tMesh = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 10), tMat);
    tMesh.scale.set(0.75, 0.24, 1.85);
    tMesh.position.set(0, 0, 0.045);
    addShell(tonguePivot, tMesh);
  }

  // 🔥 Live 3D Two-Stage Dragon Breath:
  // Stage 1 (Mouth Exit): Tight High-Velocity Pressurized Magic/Ion Plasma Jet Core (narrow at mouth -> expands outward, soft feathered alpha!)
  // Stage 2 (Mid-to-Far): Expanding Turbulent Atmospheric Combustion Wildfire Plume + Rising Heat-Smoke Haze + Ember Sparks!
  const fireGroup = new THREE.Group();
  // Positioned deep inside the open throat cavity & angled cleanly between upper and lower fangs (ZERO snout/nose burn!)
  fireGroup.position.set(0, -0.145, 0.25);
  fireGroup.rotation.x = 0.22;
  headPivot.add(fireGroup);

  const fireLight = new THREE.PointLight(0xff7a22, 0, 8.0);
  fireLight.position.set(0, 0.05, 0.85);
  fireGroup.add(fireLight);

  // Soft longitudinal feathered plasma-jet texture (bright white-gold at mouth -> smoothly dissolves into turbulent flames with ZERO hard ring!)
  function makeIonJetTexture() {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 256;
    const ctx = cv.getContext('2d');
    // Note: CylinderGeometry after rotateX(+PI/2) maps v=0 -> -Z (mouth), v=1 -> +Z (far end) -> canvas y=256 is mouth, y=0 is far end
    const g = ctx.createLinearGradient(0, 256, 0, 0);
    g.addColorStop(0.00, 'rgba(255, 255, 240, 0.95)');
    g.addColorStop(0.22, 'rgba(255, 232, 145, 0.85)');
    g.addColorStop(0.55, 'rgba(255, 136, 30, 0.42)');
    g.addColorStop(0.85, 'rgba(220, 48, 12, 0.10)');
    g.addColorStop(1.00, 'rgba(180, 20, 0, 0.00)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 256);
    // Subtle high-velocity plasma striations
    for (let i = 0; i < 18; i++) {
      const x = (i / 18) * 128;
      const sg = ctx.createLinearGradient(x, 256, x, 20);
      sg.addColorStop(0.0, 'rgba(255, 255, 255, 0.45)');
      sg.addColorStop(0.6, 'rgba(255, 190, 80, 0.18)');
      sg.addColorStop(1.0, 'rgba(255, 90, 10, 0.0)');
      ctx.fillStyle = sg;
      ctx.fillRect(x, 0, 3 + (i % 3), 256);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Procedural Ragged Turbulent Wildfire Puff Texture (organic fiery billows, ZERO hard geometric circles!)
  function makeFirePuffTexture(isSmoke = false) {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const ctx = cv.getContext('2d');
    const blobs = isSmoke
      ? [[64, 64, 48, 0.55], [44, 54, 34, 0.45], [82, 58, 32, 0.45], [58, 82, 34, 0.40], [72, 42, 30, 0.40]]
      : [[64, 64, 38, 0.95], [48, 52, 28, 0.72], [80, 56, 26, 0.70], [56, 80, 26, 0.65], [76, 78, 22, 0.60], [62, 38, 22, 0.60], [38, 70, 20, 0.52]];
    for (const [bx, by, br, a] of blobs) {
      const rg = ctx.createRadialGradient(bx, by, 1, bx, by, br);
      if (isSmoke) {
        rg.addColorStop(0.0, `rgba(65, 36, 24, ${a})`);
        rg.addColorStop(0.55, `rgba(38, 22, 18, ${a * 0.55})`);
        rg.addColorStop(1.0, 'rgba(20, 12, 12, 0)');
      } else {
        rg.addColorStop(0.00, `rgba(255, 255, 230, ${a})`);
        rg.addColorStop(0.28, `rgba(255, 210, 88, ${a * 0.85})`);
        rg.addColorStop(0.62, `rgba(255, 96, 18, ${a * 0.45})`);
        rg.addColorStop(1.00, 'rgba(180, 18, 0, 0)');
      }
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const ionJetTex = makeIonJetTexture();
  const firePuffTex = makeFirePuffTexture(false);
  const fireSmokeTex = makeFirePuffTexture(true);

  // Stage 1: Tight Ion/Magic Plasma Jet Core (rMouth SMALL -> rFar WIDER, expanding outward from mouth!)
  const makeIonJetCone = (rMouth, rFar, len, hex, opacity) => {
    const geo = new THREE.CylinderGeometry(rFar, rMouth, len, 16, 1, true);
    geo.rotateX(Math.PI * 0.5);
    geo.translate(0, 0, len * 0.5);
    const mat = new THREE.MeshBasicMaterial({
      map: ionJetTex, color: hex, transparent: true, opacity, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(geo, mat);
    fireGroup.add(m);
    return m;
  };
  const flameCore = makeIonJetCone(0.028, 0.13, 0.95, 0xfff8d6, 0.92);
  const flameMid  = makeIonJetCone(0.044, 0.24, 1.35, 0xff9424, 0.55);

  // Stage 2: 92 Expanding Turbulent Billowing Wildfire Sprites + 18 Rising Smoke-Haze Sprites + 36 Glowing Ember Sparks!
  const firePlumes = [];
  for (let i = 0; i < 92; i++) {
    const mat = new THREE.SpriteMaterial({
      map: firePuffTex, color: 0xffffff, transparent: true, opacity: 0.85,
      depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    fireGroup.add(sp);
    firePlumes.push({
      sprite: sp, kind: 'flame', seed: i / 92,
      ang: i * 2.39996,
      radMul: 0.30 + ((i * 37) % 10) * 0.085,
      rotSpd: (i % 2 === 0 ? 1 : -1) * (1.8 + (i % 5) * 0.6),
      turbFreq: 2.5 + (i % 6) * 0.7,
    });
  }
  for (let i = 0; i < 18; i++) {
    const mat = new THREE.SpriteMaterial({
      map: fireSmokeTex, color: 0x4a2a1e, transparent: true, opacity: 0.42,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    fireGroup.add(sp);
    firePlumes.push({
      sprite: sp, kind: 'smoke', seed: i / 18,
      ang: i * 2.39996 + 0.5,
      radMul: 0.65 + (i % 5) * 0.12,
      rotSpd: (i % 2 === 0 ? 0.9 : -0.9),
      turbFreq: 1.8 + (i % 4) * 0.5,
    });
  }
  for (let i = 0; i < 36; i++) {
    const mat = new THREE.SpriteMaterial({
      map: firePuffTex, color: 0xfff0a0, transparent: true, opacity: 0.95,
      depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    fireGroup.add(sp);
    firePlumes.push({
      sprite: sp, kind: 'spark', seed: i / 36,
      ang: i * 2.39996 + 1.2,
      radMul: 0.55 + (i % 7) * 0.14,
      rotSpd: 0,
      turbFreq: 3.5 + (i % 5) * 0.8,
    });
  }
  const _fireColorHot  = new THREE.Color(0xfffbe0);
  const _fireColorMid  = new THREE.Color(0xff8c1a);
  const _fireColorCool = new THREE.Color(0xc81e0a);
  fireGroup.visible = false;

  // === 6. 2 MAJESTIC MEDIEVAL BAT-DRAGON WINGS (Scalloped Concave Trailing Edges + Backlit Veined Leather Texture + Multi-Clawed Wing-Wrist + Curved Scythe Fingers!) ===
  function makeWingMembraneTexture() {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    const ctx = cv.getContext('2d');
    // Fiery backlit amber-crimson leather gradient (glowing warm orange-red near center, deep dark crimson near bones/edges!)
    const g = ctx.createRadialGradient(240, 220, 30, 256, 256, 360);
    g.addColorStop(0.00, '#e85d1a');
    g.addColorStop(0.45, '#b82418');
    g.addColorStop(0.80, '#6e1014');
    g.addColorStop(1.00, '#36080c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    // Subtle leathery stretch creases & organic dark wing veins
    ctx.strokeStyle = 'rgba(42, 6, 8, 0.32)';
    for (let i = 0; i < 28; i++) {
      ctx.lineWidth = 1.5 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(0, (i / 28) * 512);
      ctx.quadraticCurveTo(256, (i / 28) * 512 + Math.sin(i * 1.7) * 36, 512, (i / 28) * 512 + Math.cos(i) * 24);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 180, 90, 0.16)';
    for (let i = 0; i < 16; i++) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo((i / 16) * 512, 0);
      ctx.quadraticCurveTo((i / 16) * 512 + Math.sin(i) * 28, 256, (i / 16) * 512, 512);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const wingMembraneMat = new THREE.MeshStandardMaterial({
    map: makeWingMembraneTexture(),
    emissive: 0x6b1808,
    emissiveIntensity: 0.42,
    roughness: 0.48,
    metalness: 0.06,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.90,
  });
  shellMaterials.push(wingMembraneMat);

  function buildDragonWing(sideSign, tag) {
    // Mounted high on dorsal chest (secondary wing girdle — ZERO collision with foreleg shoulders!)
    const wingRoot = new THREE.Group();
    wingRoot.position.set(sideSign * 0.16, 0.19, -0.04);
    chest.add(wingRoot);
    registerJoint(wingRoot, `${tag}翼肩帶`, 0.036);
    registerBone(chest, wingRoot, true);

    const wingShoulder = new THREE.Group();
    wingRoot.add(wingShoulder);

    const wingElbow = new THREE.Group();
    wingElbow.position.set(sideSign * 0.46, 0.16, -0.20);
    wingShoulder.add(wingElbow);
    registerJoint(wingElbow, `${tag}翼肘`, 0.034);
    registerBone(wingRoot, wingElbow, true);

    const wingWrist = new THREE.Group();
    wingWrist.position.set(sideSign * 0.62, 0.22, 0.16);
    wingElbow.add(wingWrist);
    registerJoint(wingWrist, `${tag}翼腕`, 0.036);
    registerBone(wingElbow, wingWrist, true);

    // Muscular Wing-Shoulder Root Pad (fuses the wing root seamlessly into the dragon's upper back!)
    const vbRoot = new VoxelBuilder();
    vbRoot.fillEllipsoid(0, 0, 0, 4.0, 3.8, 4.6, C_SCALE_DK);
    addShell(wingRoot, vbRoot.buildMesh(voxelMat, S_FINE));

    // Voxel Wing Arm Bones (Thick muscular upper arm + sleek armored forearm!)
    const vbArm = new VoxelBuilder();
    vbArm.fillCapsule(0, 0, 0, sideSign * 0.46 / S_FINE, 0.16 / S_FINE, -0.20 / S_FINE, 3.2, 3.2, C_WING_BONE);
    addShell(wingShoulder, vbArm.buildMesh(voxelMat, S_FINE));

    const vbFore = new VoxelBuilder();
    vbFore.fillCapsule(0, 0, 0, sideSign * 0.62 / S_FINE, 0.22 / S_FINE, 0.16 / S_FINE, 2.5, 2.5, C_WING_BONE);
    addShell(wingElbow, vbFore.buildMesh(voxelMat, S_FINE));

    // Fierce Multi-Clawed Wing-Wrist Hand (2 curved ivory/obsidian wing claws at the apex — matching Reference Images #2 & #3!)
    const wClawMat = new THREE.MeshStandardMaterial({ color: C_CLAW, roughness: 0.30 });
    const mainWristClaw = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.145, 8), wClawMat);
    mainWristClaw.rotation.set(0.65, 0, -sideSign * 0.22);
    mainWristClaw.position.set(sideSign * 0.02, 0.07, 0.07);
    addShell(wingWrist, mainWristClaw);

    const subWristClaw = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.095, 8), wClawMat);
    subWristClaw.rotation.set(0.95, 0, -sideSign * 0.10);
    subWristClaw.position.set(sideSign * -0.01, 0.03, 0.09);
    addShell(wingWrist, subWristClaw);

    // 4 Gracefully Curved Scythe-Like Wing Fingers (sweeping majestic medieval wingspan!)
    const fingerSpecs = [
      { mid: [sideSign * 0.52,  0.10,  0.04], tip: [sideSign * 1.04,  0.02, -0.18], hasClaw: true  }, // Finger 0: Long sweeping scythe leading edge!
      { mid: [sideSign * 0.44,  0.02, -0.18], tip: [sideSign * 0.84, -0.08, -0.52], hasClaw: true  }, // Finger 1
      { mid: [sideSign * 0.28, -0.04, -0.34], tip: [sideSign * 0.52, -0.14, -0.74], hasClaw: false }, // Finger 2
      { mid: [sideSign * 0.10, -0.08, -0.36], tip: [sideSign * 0.14, -0.16, -0.72], hasClaw: false }, // Finger 3: Inner trailing spar
    ];
    const fingers = [];
    const fingerTips = [];
    let finger0Mid = null;
    fingerSpecs.forEach((spec, fi) => {
      const fp = new THREE.Group();
      wingWrist.add(fp);
      const tip = new THREE.Group();
      tip.position.set(...spec.tip);
      fp.add(tip);
      if (fi === 0) {
        finger0Mid = new THREE.Group();
        finger0Mid.position.set(...spec.mid);
        fp.add(finger0Mid);
      }
      registerJoint(tip, `${tag}翼指${fi + 1}`, 0.018);
      registerBone(wingWrist, tip, true);
      // 2-segment curved wing finger spar (gives authentic bowed dragon-wing silhouette!)
      const fvb = new VoxelBuilder();
      const r1 = 1.65 - fi * 0.14, r2 = 1.15 - fi * 0.10;
      fvb.fillCapsule(0, 0, 0, spec.mid[0] / S_FINE, spec.mid[1] / S_FINE, spec.mid[2] / S_FINE, r1, r1, C_WING_BONE);
      fvb.fillCapsule(spec.mid[0] / S_FINE, spec.mid[1] / S_FINE, spec.mid[2] / S_FINE, spec.tip[0] / S_FINE, spec.tip[1] / S_FINE, spec.tip[2] / S_FINE, r2, r2, C_WING_BONE);
      addShell(fp, fvb.buildMesh(voxelMat, S_FINE));
      if (spec.hasClaw) {
        const tipClaw = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.075, 6), wClawMat);
        tipClaw.rotation.set(-0.35, 0, -sideSign * 1.15);
        tipClaw.position.set(sideSign * 0.025, -0.01, -0.02);
        addShell(tip, tipClaw);
      }
      fingers.push(fp);
      fingerTips.push(tip);
    });

    // Body anchors along the flank & hip so the wing membrane stays 100% fused to the body with ZERO gap!
    const flankAnchor = new THREE.Group();
    flankAnchor.position.set(sideSign * 0.19, 0.06, -0.02);
    midSpine.add(flankAnchor);
    const hipFlankAnchor = new THREE.Group();
    hipFlankAnchor.position.set(sideSign * 0.19, 0.04, -0.04);
    pelvis.add(hipFlankAnchor);

    // Live Deforming Full Scalloped Bat-Wing Membrane Mesh (100% Continuous, ZERO Gaps Anywhere!):
    // 4 scalloped concave bays × 4 sub-triangles (16) + leading finger0 arch cap (1) + propatagium (1) + wrist-inner-elbow (1) + shoulder-flank-hip body web (2) = 21 smooth UV-mapped triangles!
    const TRI_COUNT = 21;
    const memGeo = new THREE.BufferGeometry();
    const memPos = new Float32Array(TRI_COUNT * 3 * 3);
    const memUV  = new Float32Array(TRI_COUNT * 3 * 2);
    memGeo.setAttribute('position', new THREE.BufferAttribute(memPos, 3));
    memGeo.setAttribute('uv', new THREE.BufferAttribute(memUV, 2));
    const memMesh = new THREE.Mesh(memGeo, wingMembraneMat);
    memMesh.frustumCulled = false;
    memMesh.castShadow = true;
    memMesh.receiveShadow = true;
    root.add(memMesh);
    shellMeshes.push(memMesh);

    return { sideSign, wingRoot, wingShoulder, wingElbow, wingWrist, fingers, fingerTips, finger0Mid, flankAnchor, hipFlankAnchor, memGeo, memPos, memUV };
  }

  const wingL = buildDragonWing( 1, '左');
  const wingR = buildDragonWing(-1, '右');

  // === 7. 4 MUSCULAR REPTILIAN CLAWED LIMBS (5-Joint Forelegs & Z-Hindlegs with Menacing Long Articulated Eagle Talons!) ===
  const clawMat     = new THREE.MeshStandardMaterial({ color: C_CLAW, roughness: 0.24, metalness: 0.12 });
  const clawBaseMat = new THREE.MeshStandardMaterial({ color: C_HORN, roughness: 0.38, metalness: 0.08 });

  function addSplayedClaws(pawPad, scale = 1.0) {
    // Sculpted compact reptilian metacarpal/heel knuckle pad (lets the long splayed eagle digits dominate!)
    const vb = new VoxelBuilder();
    vb.fillEllipsoid(0, 0.2 * FINE_K, 0.4 * FINE_K, 3.6 * scale * FINE_K, 2.2 * scale * FINE_K, 3.4 * scale * FINE_K, C_SCALE_DK);

    // 3 Long Articulated Forward Eagle-Raptor Digits (widely splayed, arched phalanges + hooked razor talons!)
    const frontDigits = [
      { yaw:  0.46, len1: 0.105, len2: 0.082, r: 1.55, clawLen: 0.125, xOff: -0.044 }, // Inner grasping toe
      { yaw:  0.00, len1: 0.125, len2: 0.095, r: 1.72, clawLen: 0.145, xOff:  0.000 }, // Longest central killing talon!
      { yaw: -0.46, len1: 0.105, len2: 0.082, r: 1.55, clawLen: 0.125, xOff:  0.044 }, // Outer grasping toe
    ];
    for (const d of frontDigits) {
      const sx = Math.sin(d.yaw), cz = Math.cos(d.yaw);
      const l1 = d.len1 * scale, l2 = d.len2 * scale;
      // Knuckle 0 -> Arched Mid-Knuckle 1 -> Distal Tip 2 (classic arched raptor/eagle toe silhouette!)
      const p0x = d.xOff * scale, p0y = 0.004 * scale, p0z = 0.032 * scale;
      const p1x = p0x + sx * l1,  p1y = 0.016 * scale, p1z = p0z + cz * l1;
      const p2x = p1x + sx * l2,  p2y = -0.018 * scale, p2z = p1z + cz * l2;

      vb.fillCapsule(p0x / S_FINE, p0y / S_FINE, p0z / S_FINE, p1x / S_FINE, p1y / S_FINE, p1z / S_FINE, d.r * scale, d.r * scale, C_SCALE_DK);
      vb.fillCapsule(p1x / S_FINE, p1y / S_FINE, p1z / S_FINE, p2x / S_FINE, p2y / S_FINE, p2z / S_FINE, (d.r * 0.84) * scale, (d.r * 0.84) * scale, C_SCALE);

      // 2-Part Hooked Eagle Talon (dark obsidian base sheath + curved downward-hooking ivory/bone blade!)
      const talonGroup = new THREE.Group();
      talonGroup.position.set(p2x, p2y, p2z);
      talonGroup.rotation.y = d.yaw;
      pawPad.add(talonGroup);

      const baseCone = new THREE.Mesh(new THREE.ConeGeometry(0.020 * scale, d.clawLen * 0.56 * scale, 8), clawBaseMat);
      baseCone.rotation.x = Math.PI * 0.42;
      baseCone.position.set(0, -0.002 * scale, d.clawLen * 0.24 * scale);
      addShell(talonGroup, baseCone);

      const hookTip = new THREE.Mesh(new THREE.ConeGeometry(0.015 * scale, d.clawLen * 0.72 * scale, 8), clawMat);
      hookTip.rotation.x = Math.PI * 0.62; // sharp downward eagle-talon hook!
      hookTip.position.set(0, -0.018 * scale, d.clawLen * 0.52 * scale);
      addShell(talonGroup, hookTip);
    }

    // 1 Long Opposable Rear Eagle Hallux (Back Grasping Talon for predatory grip!)
    const hl1 = 0.092 * scale, hl2 = 0.068 * scale;
    const h0y = 0.006 * scale, h0z = -0.032 * scale;
    const h1y = 0.014 * scale, h1z = h0z - hl1;
    const h2y = -0.014 * scale, h2z = h1z - hl2;
    vb.fillCapsule(0, h0y / S_FINE, h0z / S_FINE, 0, h1y / S_FINE, h1z / S_FINE, 1.50 * scale, 1.50 * scale, C_SCALE_DK);
    vb.fillCapsule(0, h1y / S_FINE, h1z / S_FINE, 0, h2y / S_FINE, h2z / S_FINE, 1.25 * scale, 1.25 * scale, C_SCALE);

    const rearTalon = new THREE.Group();
    rearTalon.position.set(0, h2y, h2z);
    pawPad.add(rearTalon);
    const rBase = new THREE.Mesh(new THREE.ConeGeometry(0.018 * scale, 0.064 * scale, 8), clawBaseMat);
    rBase.rotation.x = -Math.PI * 0.44;
    rBase.position.set(0, -0.002 * scale, -0.026 * scale);
    addShell(rearTalon, rBase);
    const rTip = new THREE.Mesh(new THREE.ConeGeometry(0.013 * scale, 0.082 * scale, 8), clawMat);
    rTip.rotation.x = -Math.PI * 0.64; // hooked downward rear raptor claw!
    rTip.position.set(0, -0.018 * scale, -0.056 * scale);
    addShell(rearTalon, rTip);

    addShell(pawPad, vb.buildMesh(voxelMat, S_FINE));
  }

  function buildForeleg(sideSign, tag) {
    const scapula = new THREE.Group();
    scapula.position.set(sideSign * 0.22, 0.12, -0.02);
    chest.add(scapula);
    registerJoint(scapula, `${tag}肩胛`, 0.036);
    registerBone(chest, scapula);

    const shoulder = new THREE.Group();
    shoulder.position.set(sideSign * 0.07, -0.17, 0.16);
    scapula.add(shoulder);
    registerJoint(shoulder, `${tag}肩`, 0.042);
    registerBone(scapula, shoulder);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 2, 0, sideSign * 1.1, -11.5, -6.5, 5.6, 6.0, dragonLimbColor);
      addShell(shoulder, vb.buildMesh(voxelMat));
    }

    const elbow = new THREE.Group();
    elbow.position.set(sideSign * 0.025, -0.25, -0.14);
    shoulder.add(elbow);
    registerJoint(elbow, `${tag}肘`, 0.036);
    registerBone(shoulder, elbow);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 1, 0, -sideSign * 1.1, -13.8, 3.0, 4.2, 4.4, dragonLimbColor);
      addShell(elbow, vb.buildMesh(voxelMat));
    }

    const wrist = new THREE.Group();
    wrist.position.set(-sideSign * 0.025, -0.31, 0.07);
    elbow.add(wrist);
    registerJoint(wrist, `${tag}腕`, 0.032);
    registerBone(elbow, wrist);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 0, 0, 0, -5.8, 2.5, 3.3, 3.5, C_SCALE_DK);
      addShell(wrist, vb.buildMesh(voxelMat));
    }

    const pawPad = new THREE.Group();
    pawPad.position.set(0, -0.13, 0.06);
    wrist.add(pawPad);
    registerJoint(pawPad, `${tag}前爪掌`, 0.028);
    registerBone(wrist, pawPad);
    addSplayedClaws(pawPad, 1.15);

    const toeTip = new THREE.Group();
    toeTip.position.set(0, -0.02, 0.24);
    pawPad.add(toeTip);
    registerJoint(toeTip, `${tag}前爪尖`, 0.020);
    registerBone(pawPad, toeTip);

    return { scapula, shoulder, elbow, wrist, pawPad, toeTip, baseScapX: sideSign * 0.22 };
  }

  function buildHindleg(sideSign, tag) {
    const hip = new THREE.Group();
    hip.position.set(sideSign * 0.28, 0.02, -0.02);
    pelvis.add(hip);
    registerJoint(hip, `${tag}髖`, 0.044);
    registerBone(pelvis, hip);
    {
      // HUGE Muscular Medieval Dragon Thigh / Haunch Drumstick (matches BOTH side & top-down white sketches!)
      const vb = new VoxelBuilder();
      vb.fillEllipsoid(sideSign * 1.2, -3.5, 1.5, 7.6, 9.8, 9.6, dragonLimbColor);
      vb.fillCapsule(0, 2, 0, sideSign * 1.6, -11.8, 5.8, 6.8, 7.8, dragonLimbColor);
      addShell(hip, vb.buildMesh(voxelMat));
    }

    const knee = new THREE.Group();
    knee.position.set(sideSign * 0.038, -0.26, 0.13);
    hip.add(knee);
    registerJoint(knee, `${tag}膝`, 0.038);
    registerBone(hip, knee);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 1, 0, -sideSign * 1.8, -11.4, -7.8, 5.0, 5.4, dragonLimbColor);
      addShell(knee, vb.buildMesh(voxelMat));
    }

    const hock = new THREE.Group();
    hock.position.set(-sideSign * 0.040, -0.25, -0.18);
    knee.add(hock);
    registerJoint(hock, `${tag}飛節`, 0.036);
    registerBone(knee, hock);
    {
      const vb = new VoxelBuilder();
      vb.fillCapsule(0, 1, 0, 0, -10.0, 3.8, 3.8, 4.1, C_SCALE_DK);
      addShell(hock, vb.buildMesh(voxelMat));
    }

    const pawPad = new THREE.Group();
    pawPad.position.set(0, -0.22, 0.09);
    hock.add(pawPad);
    registerJoint(pawPad, `${tag}後爪掌`, 0.030);
    registerBone(hock, pawPad);
    addSplayedClaws(pawPad, 1.25);

    const toeTip = new THREE.Group();
    toeTip.position.set(0, -0.02, 0.26);
    pawPad.add(toeTip);
    registerJoint(toeTip, `${tag}後爪尖`, 0.020);
    registerBone(pawPad, toeTip);

    return { hip, knee, hock, pawPad, toeTip };
  }

  const legFL = buildForeleg( 1, '左前');
  const legFR = buildForeleg(-1, '右前');
  const legHL = buildHindleg( 1, '左後');
  const legHR = buildHindleg(-1, '右後');

  // === 8. 8-SEGMENT MASSIVE THICK & LONG WHIPPING DRAGON TAIL WITH DORSAL SPINES & SCYTHE BLADE TIP! ===
  const tailSegs = [];
  let tailParent = pelvis;
  const tailOffsets = [
    [0,  0.02, -0.22],
    [0, -0.02, -0.29],
    [0, -0.03, -0.29],
    [0, -0.02, -0.28],
    [0,  0.00, -0.27],
    [0,  0.02, -0.26],
    [0,  0.04, -0.25],
    [0,  0.05, -0.24],
  ];
  const tailRadii = [8.4, 7.2, 6.1, 5.1, 4.2, 3.3, 2.5, 1.8];
  for (let i = 0; i < 8; i++) {
    const tp = new THREE.Group();
    tp.position.set(...tailOffsets[i]);
    tailParent.add(tp);
    registerJoint(tp, `龍尾${i + 1}`, 0.034 - i * 0.0025);
    registerBone(tailParent, tp);
    const vb = new VoxelBuilder();
    const r = tailRadii[i] * FINE_K;
    const capLen = (i < 4 ? -14.2 : -13.2) * FINE_K;
    vb.fillCapsule(0, 0, 0, 0, -0.4 * FINE_K, capLen, r, r * 1.06, (x, y, z, t) => {
      if (y / FINE_K < -tailRadii[i] * 0.42) return C_BELLY_SH;
      if (Math.abs(Math.floor(z / (4.5 * FINE_K))) % 2 === 0 && y > 0) return C_SCALE_DK;
      return C_SCALE;
    });
    // Prominent Dorsal Golden Tail Spines
    const spH = (3.8 - i * 0.22) * FINE_K;
    vb.fillCapsule(0, r * 0.84, -4.5 * FINE_K, 0, r * 0.84 + spH, -7.8 * FINE_K, 1.25 * FINE_K, 1.55 * FINE_K, C_GOLD_SP);
    if (i < 4) {
      vb.fillCapsule(0, r * 0.82, -10.0 * FINE_K, 0, r * 0.82 + spH * 0.85, -12.8 * FINE_K, 1.1 * FINE_K, 1.35 * FINE_K, C_GOLD_SP);
    }
    // Fierce Curved Scythe / Spade Dragon Tail Weapon Blade on the last segment!
    if (i === 7) {
      vb.fillEllipsoid(0, 1.2 * FINE_K, -14.5 * FINE_K, 6.4 * FINE_K, 1.6 * FINE_K, 7.2 * FINE_K, (x, y, z) => (Math.abs(x) > 3.5 * FINE_K ? C_GOLD_SP : C_SCALE_DK));
      // Swept upturned obsidian scythe tip (matches the ferocious curling tip in the sketch!)
      vb.fillCapsule(0, 1.4 * FINE_K, -18.5 * FINE_K, 0, 6.2 * FINE_K, -24.0 * FINE_K, 1.6 * FINE_K, 1.9 * FINE_K, C_HORN);
    }
    addShell(tp, vb.buildMesh(voxelMat, S_FINE));
    tailSegs.push(tp);
    tailParent = tp;
  }
  const tailTip = new THREE.Group();
  tailTip.position.set(0, 0.08, -0.34);
  tailParent.add(tailTip);
  registerJoint(tailTip, '尾刃', 0.022);
  registerBone(tailParent, tailTip);

  // === 8B. 🔮 CRIMSON SUMMONING MAGIC CIRCLE & CHARGING BIPEDAL GREEN WYVERN LEGION ===
  const summonGroup = new THREE.Group();
  summonGroup.visible = false;
  root.add(summonGroup);

  function makeSummonCircleTexture(isInner = false) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    const ctx = cv.getContext('2d');
    const cx = 256, cy = 256;

    // Glowing crimson arcane backdrop aura
    const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, 248);
    if (isInner) {
      bg.addColorStop(0.00, 'rgba(255, 220, 140, 0.85)');
      bg.addColorStop(0.28, 'rgba(255, 60, 40, 0.55)');
      bg.addColorStop(0.70, 'rgba(180, 10, 28, 0.20)');
      bg.addColorStop(1.00, 'rgba(120, 0, 15, 0.0)');
    } else {
      bg.addColorStop(0.00, 'rgba(255, 30, 30, 0.10)');
      bg.addColorStop(0.72, 'rgba(220, 20, 45, 0.25)');
      bg.addColorStop(0.92, 'rgba(255, 65, 50, 0.45)');
      bg.addColorStop(1.00, 'rgba(140, 0, 18, 0.0)');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = isInner ? '#ff9e64' : '#ff2e44';
    ctx.shadowColor = '#ff1a2e';
    ctx.shadowBlur = 14;

    if (!isInner) {
      // Outer double arcane rings
      for (const [r, lw] of [[236, 6], [220, 3], [176, 4]]) {
        ctx.lineWidth = lw;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      }
      // 8-pointed demonic summoning star (two rotated squares)
      ctx.lineWidth = 4.5;
      for (const rot of [0, Math.PI / 4]) {
        ctx.beginPath();
        for (let i = 0; i <= 4; i++) {
          const a = rot + (i * Math.PI) / 2;
          const x = cx + Math.cos(a) * 176, y = cy + Math.sin(a) * 176;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // Draconic arcane rune glyphs between outer rings
      ctx.fillStyle = '#ffd0b0';
      ctx.font = 'bold 24px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const runes = ['ᚠ','ᚢ','ᚦ','ᚨ','ᚱ','ᚲ','ᚷ','ᚹ','ᚺ','ᚾ','ᛁ','ᛃ','ᛇ','ᛈ','ᛉ','ᛊ','ᛏ','ᛒ','ᛖ','ᛗ','ᛚ','ᛜ','ᛞ','ᛟ'];
      for (let i = 0; i < runes.length; i++) {
        const a = (i / runes.length) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * 198, cy + Math.sin(a) * 198);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillText(runes[i], 0, 0);
        ctx.restore();
      }
    } else {
      // Inner counter-rotating hexagram & core sigil
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, 134, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 84, 0, Math.PI * 2); ctx.stroke();
      for (const rot of [0, Math.PI]) {
        ctx.beginPath();
        for (let i = 0; i <= 3; i++) {
          const a = rot + (i * Math.PI * 2) / 3;
          const x = cx + Math.cos(a) * 134, y = cy + Math.sin(a) * 134;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const circlePivot = new THREE.Group();
  circlePivot.position.set(0, 1.90, -1.75); // Giant vertical crimson summoning portal behind the Flame Dragon's back!
  summonGroup.add(circlePivot);

  const outerCircleMat = new THREE.MeshBasicMaterial({
    map: makeSummonCircleTexture(false), transparent: true, opacity: 0.95,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const innerCircleMat = new THREE.MeshBasicMaterial({
    map: makeSummonCircleTexture(true), transparent: true, opacity: 0.92,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const outerCircleMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), outerCircleMat);
  const innerCircleMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), innerCircleMat);
  innerCircleMesh.position.z = 0.04;
  circlePivot.add(outerCircleMesh, innerCircleMesh);

  const summonLight = new THREE.PointLight(0xff1e38, 0, 10.0);
  summonLight.position.set(0, 1.95, -1.4);
  summonGroup.add(summonLight);

  // Build Shared Geometries ONCE for 30 Articulated Bipedal Green Wyverns (20-30 randomized per summon, 60fps zero-lag!)
  const wyvernMemMat = new THREE.MeshStandardMaterial({
    color: 0x84cc16, emissive: 0x365314, emissiveIntensity: 0.45,
    roughness: 0.46, side: THREE.DoubleSide, transparent: true, opacity: 0.88,
  });

  const wyvernGeos = (() => {
    const C_G_MAIN = 0x1e8e3e, C_G_DK = 0x115e2a, C_G_BEL = 0xbef264, C_G_SP = 0xfacc15, C_G_EYE = 0xff3b30;
    const S_W = 0.022;

    // 1. Torso & muscular neck base
    const bvb = new VoxelBuilder();
    bvb.fillCapsule(0, 0, -5, 0, 0.8, 6, 3.2, 3.6, (x, y) => (y < -1.2 ? C_G_BEL : (y > 2.2 ? C_G_DK : C_G_MAIN)));
    bvb.fillCapsule(0, 1.2, 5.5, 0, 2.8, 12.0, 2.0, 2.1, (x, y) => (y < 1.2 ? C_G_BEL : C_G_MAIN));
    for (let sz = -4; sz <= 5; sz += 3) bvb.fillCapsule(0, 3.2, sz, 0, 5.0, sz - 1.2, 0.7, 0.8, C_G_SP);

    // 2. Articulated Fierce Horned Head (so wyverns can lunge & shake head while biting!)
    const hvb = new VoxelBuilder();
    hvb.fillEllipsoid(0, 0.4, 2.0, 2.6, 2.1, 3.4, C_G_MAIN);
    hvb.fillCapsule(0, 0.0, 4.0, 0, -0.3, 7.6, 1.6, 1.4, C_G_DK); // snout
    hvb.set(-2, 0.5, 3.5, C_G_EYE); hvb.set(2, 0.5, 3.5, C_G_EYE);
    hvb.set(-1, -1.2, 6.8, C_CLAW); hvb.set(1, -1.2, 6.8, C_CLAW); // upper fangs
    hvb.fillCapsule(-1.8, 1.8, 0.5, -3.6, 4.4, -3.5, 0.8, 0.8, C_G_SP);
    hvb.fillCapsule( 1.8, 1.8, 0.5,  3.6, 4.4, -3.5, 0.8, 0.8, C_G_SP);

    // 3. Articulated Snapping Lower Jaw (for ferocious ripping & biting!)
    const jvb = new VoxelBuilder();
    jvb.fillCapsule(0, -0.4, 0, 0, -0.7, 6.4, 1.35, 1.1, C_G_BEL);
    jvb.set(-1, 0.3, 5.6, C_CLAW); jvb.set(1, 0.3, 5.6, C_CLAW); // lower fangs

    // 4. Bipedal Clawed Hindlegs (L & R)
    const makeLegGeo = (s) => {
      const lvb = new VoxelBuilder();
      lvb.fillCapsule(0, 0, 0, s * 1.2, -5.5, 2.2, 2.2, 2.4, C_G_MAIN);
      lvb.fillCapsule(s * 1.2, -5.5, 2.2, s * 0.8, -10.0, -2.5, 1.4, 1.6, C_G_DK);
      lvb.fillCapsule(s * 0.8, -10.0, -2.5, s * 0.8, -13.5, 1.5, 1.1, 1.2, C_G_DK);
      // Long eagle talons for slashing & landing!
      lvb.fillCapsule(s * 0.8, -13.5, 1.5, s * 0.8, -14.2, 6.2, 0.75, 0.75, C_CLAW);
      lvb.fillCapsule(s * 0.8, -13.5, 1.5, s * 2.8, -14.2, 5.0, 0.65, 0.65, C_CLAW);
      lvb.fillCapsule(s * 0.8, -13.5, 1.5, s * -1.2, -14.2, 5.0, 0.65, 0.65, C_CLAW);
      lvb.fillCapsule(s * 0.8, -13.5, 1.5, s * 0.8, -14.0, -2.2, 0.6, 0.6, C_CLAW);
      return lvb.buildMesh(voxelMat, S_W).geometry;
    };

    // 5. Sweeping Bat-Wings (L & R bone + membrane)
    const makeWingGeos = (s) => {
      const wvb = new VoxelBuilder();
      wvb.fillCapsule(0, 0, 0, s * 10, 4, -2, 1.2, 1.2, C_G_DK);
      wvb.fillCapsule(s * 10, 4, -2, s * 22, 6, 2, 1.0, 1.0, C_G_DK);
      wvb.fillCapsule(s * 22, 6, 2, s * 34, 2, -6, 0.8, 0.8, C_G_DK);
      wvb.fillCapsule(s * 22, 6, 2, s * 24, -1, -15, 0.7, 0.7, C_G_DK);
      const mGeo = new THREE.BufferGeometry();
      const verts = new Float32Array([
        0, 0, -0.02,   s * 0.48, 0.13, 0.04,   s * 0.75, 0.04, -0.13,
        0, 0, -0.02,   s * 0.75, 0.04, -0.13,  s * 0.53, -0.02, -0.33,
        0, 0, -0.02,   s * 0.53, -0.02, -0.33, 0, -0.02, -0.22,
      ]);
      mGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      mGeo.computeVertexNormals();
      return { bone: wvb.buildMesh(voxelMat, S_W).geometry, mem: mGeo };
    };

    // 6. Whipping Tail
    const tvb = new VoxelBuilder();
    tvb.fillCapsule(0, 0, 0, 0, -0.5, -18, 2.0, 1.5, (x, y) => (y < -0.8 ? C_G_BEL : C_G_MAIN));
    tvb.fillEllipsoid(0, 0, -20, 3.2, 0.9, 3.6, C_G_SP);

    return {
      body: bvb.buildMesh(voxelMat, S_W).geometry,
      head: hvb.buildMesh(voxelMat, S_W).geometry,
      jaw:  jvb.buildMesh(voxelMat, S_W).geometry,
      legL: makeLegGeo( 1), legR: makeLegGeo(-1),
      wingL: makeWingGeos( 1), wingR: makeWingGeos(-1),
      tail: tvb.buildMesh(voxelMat, S_W).geometry,
    };
  })();

  function buildGreenWyvern() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(wyvernGeos.body, voxelMat));

    const head = new THREE.Group();
    head.position.set(0, 0.058, 0.27);
    head.add(new THREE.Mesh(wyvernGeos.head, voxelMat));
    g.add(head);

    const jaw = new THREE.Group();
    jaw.position.set(0, -0.026, 0.04);
    jaw.add(new THREE.Mesh(wyvernGeos.jaw, voxelMat));
    head.add(jaw);

    const legL = new THREE.Group(); legL.position.set( 0.085, -0.04, -0.05); legL.add(new THREE.Mesh(wyvernGeos.legL, voxelMat)); g.add(legL);
    const legR = new THREE.Group(); legR.position.set(-0.085, -0.04, -0.05); legR.add(new THREE.Mesh(wyvernGeos.legR, voxelMat)); g.add(legR);

    const wingL = new THREE.Group(); wingL.position.set( 0.08, 0.05, 0.04);
    wingL.add(new THREE.Mesh(wyvernGeos.wingL.bone, voxelMat), new THREE.Mesh(wyvernGeos.wingL.mem, wyvernMemMat));
    g.add(wingL);

    const wingR = new THREE.Group(); wingR.position.set(-0.08, 0.05, 0.04);
    wingR.add(new THREE.Mesh(wyvernGeos.wingR.bone, voxelMat), new THREE.Mesh(wyvernGeos.wingR.mem, wyvernMemMat));
    g.add(wingR);

    const tail = new THREE.Group(); tail.position.set(0, 0.0, -0.14); tail.add(new THREE.Mesh(wyvernGeos.tail, voxelMat)); g.add(tail);

    return { group: g, head, jaw, wingL, wingR, legL, legR, tail };
  }

  const MAX_WYVERNS = 30;
  let activeWyvernCount = 24;
  let lastSummonRollT = 999;
  const wyvernHorde = Array.from({ length: MAX_WYVERNS }, () => {
    const w = buildGreenWyvern();
    w.group.visible = false;
    summonGroup.add(w.group);
    return { ...w, spec: {} };
  });

  function rollWyvernSwarm() {
    // Randomly summon 20 to 30 Bipedal Green Wyverns with mixed AI behaviors: aerial flyers, diving strikers, and ground landing rip-and-bite attackers!
    activeWyvernCount = 20 + Math.floor(Math.random() * 11); // 20..30 inclusive!
    const behaviors = ['fly_attack', 'swoop_strike', 'land_bite'];
    for (let i = 0; i < MAX_WYVERNS; i++) {
      const side = (i % 2 === 0 ? 1 : -1);
      const role = behaviors[Math.floor(Math.random() * behaviors.length)];
      const laneX = side * (0.95 + Math.random() * 2.55);
      wyvernHorde[i].spec = {
        active: i < activeWyvernCount,
        role,
        side,
        startX: side * (0.35 + Math.random() * 1.15),
        startY: 1.05 + Math.random() * 1.65,
        laneX,
        cruiseY: 1.45 + Math.random() * 1.95,
        landZ: 1.45 + Math.random() * 2.65, // where ground attackers touch down to rip & bite!
        delay: (i / Math.max(20, activeWyvernCount)) * 6.4 + Math.random() * 0.35, // staggered stream across the long summoning portal!
        sc: 0.78 + Math.random() * 0.28,
        ph: Math.random() * Math.PI * 2,
        spd: 0.85 + Math.random() * 0.35,
      };
    }
  }
  rollWyvernSwarm();

  // === 9. X-Ray Transparency & Live Membrane + Skeleton Sync ===
  let xrayEnabled = false;
  let shellOpacity = 1.0;

  function applyShellVisuals() {
    const effOp = xrayEnabled ? Math.min(shellOpacity, 0.16) : shellOpacity;
    const isTrans = effOp < 0.99;
    for (const m of shellMaterials) {
      m.transparent = isTrans || m === wingMembraneMat;
      m.opacity = (m === wingMembraneMat) ? Math.min(0.88, effOp) : effOp;
      m.depthWrite = !isTrans && m !== wingMembraneMat;
      m.needsUpdate = true;
    }
    for (const mesh of shellMeshes) {
      mesh.visible = effOp > 0.01;
      mesh.castShadow = !isTrans;
    }
    skelGroup.visible = xrayEnabled;
    skelRibGroup.visible = xrayEnabled;
  }
  function setSkeletonXRay(enabled, customOp = null) {
    xrayEnabled = Boolean(enabled);
    shellOpacity = customOp !== null ? THREE.MathUtils.clamp(customOp, 0, 1) : (xrayEnabled ? 0.14 : 1.0);
    applyShellVisuals();
  }
  function setShellOpacity(op) {
    shellOpacity = THREE.MathUtils.clamp(op, 0, 1);
    applyShellVisuals();
  }

  const _invRoot = new THREE.Matrix4();
  const _pA = new THREE.Vector3();
  const _pB = new THREE.Vector3();
  const _mid = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _quat = new THREE.Quaternion();
  const _wPts = Array.from({ length: 10 }, () => new THREE.Vector3());
  const _scMid = new THREE.Vector3();
  const _scP0  = new THREE.Vector3();
  const _scP1  = new THREE.Vector3();

  const localPos = (pivot, out = new THREE.Vector3()) => pivot.getWorldPosition(out).applyMatrix4(_invRoot);

  function updateWingMembrane(w) {
    // 0: wrist, 1..4: fingerTips[0..3], 5: elbow, 6: flankAnchor, 7: wingRoot, 8: hipFlankAnchor, 9: finger0Mid
    localPos(w.wingWrist, _wPts[0]);
    for (let i = 0; i < 4; i++) localPos(w.fingerTips[i], _wPts[i + 1]);
    localPos(w.wingElbow, _wPts[5]);
    localPos(w.flankAnchor, _wPts[6]);
    localPos(w.wingRoot, _wPts[7]);
    localPos(w.hipFlankAnchor, _wPts[8]);
    localPos(w.finger0Mid, _wPts[9]);

    let pk = 0, uk = 0;
    const pushTri = (a, b, c, ua, va, ub, vb, uc, vc) => {
      w.memPos[pk++] = a.x; w.memPos[pk++] = a.y; w.memPos[pk++] = a.z;
      w.memPos[pk++] = b.x; w.memPos[pk++] = b.y; w.memPos[pk++] = b.z;
      w.memPos[pk++] = c.x; w.memPos[pk++] = c.y; w.memPos[pk++] = c.z;
      w.memUV[uk++] = ua; w.memUV[uk++] = va;
      w.memUV[uk++] = ub; w.memUV[uk++] = vb;
      w.memUV[uk++] = uc; w.memUV[uk++] = vc;
    };

    // Helper: 4-subdivision scalloped concave bat-wing bay (pulls midpoint inward toward apex for authentic dragon wing arch!)
    const pushScallopedBay = (apex, tipA, tipB, curveDepth = 0.24) => {
      _scMid.addVectors(tipA, tipB).multiplyScalar(0.5).lerp(apex, curveDepth);
      const steps = 4;
      for (let i = 0; i < steps; i++) {
        const t0 = i / steps, t1 = (i + 1) / steps;
        const q = (t, out) => {
          const it = 1 - t;
          out.set(
            it * it * tipA.x + 2 * it * t * _scMid.x + t * t * tipB.x,
            it * it * tipA.y + 2 * it * t * _scMid.y + t * t * tipB.y,
            it * it * tipA.z + 2 * it * t * _scMid.z + t * t * tipB.z
          );
        };
        q(t0, _scP0); q(t1, _scP1);
        pushTri(apex, _scP0, _scP1, 0.5, 0.05, t0, 0.95, t1, 0.95);
      }
    };

    // 4 Iconic Lush Scalloped Concave Dragon Wing Bays (16 triangles — fuller membrane!)
    pushScallopedBay(_wPts[0], _wPts[1], _wPts[2], 0.18); // Bay 1: finger0 -> finger1
    pushScallopedBay(_wPts[0], _wPts[2], _wPts[3], 0.18); // Bay 2: finger1 -> finger2
    pushScallopedBay(_wPts[0], _wPts[3], _wPts[4], 0.16); // Bay 3: finger2 -> finger3
    pushScallopedBay(_wPts[5], _wPts[4], _wPts[8], 0.20); // Bay 4: finger3 -> hipFlank (full lush trailing bay!)

    // Inner Seamless Propatagium, Bowed Leading-Edge Arch & Complete Body-Fused Web (5 triangles -> 100% FULL, ZERO GAPS!)
    pushTri(_wPts[0], _wPts[9], _wPts[1], 0.1, 0.05, 0.55, 0.05, 0.95, 0.15); // seals bowed leading-edge finger0 crescent!
    pushTri(_wPts[7], _wPts[0], _wPts[5], 0.1, 0.1, 0.9, 0.1, 0.5, 0.6);      // leading-edge propatagium (shoulder -> wrist -> elbow)
    pushTri(_wPts[0], _wPts[4], _wPts[5], 0.5, 0.1, 0.8, 0.8, 0.2, 0.7);      // wrist -> inner finger -> elbow
    pushTri(_wPts[7], _wPts[5], _wPts[6], 0.1, 0.2, 0.7, 0.5, 0.2, 0.7);      // shoulder -> elbow -> mid-flank
    pushTri(_wPts[5], _wPts[6], _wPts[8], 0.7, 0.5, 0.2, 0.7, 0.1, 0.95);     // elbow -> mid-flank -> hip-flank (closes waist gap 100%!)

    w.memGeo.attributes.position.needsUpdate = true;
    w.memGeo.attributes.uv.needsUpdate = true;
    w.memGeo.computeVertexNormals();
  }

  function syncSkeletonOverlay() {
    root.updateMatrixWorld(true);
    _invRoot.copy(root.matrixWorld).invert();
    updateWingMembrane(wingL);
    updateWingMembrane(wingR);

    if (!skelGroup.visible) return;
    for (const j of jointNodes) {
      localPos(j.pivot, _pA);
      j.mesh.position.copy(_pA);
    }
    for (const b of boneLinks) {
      localPos(b.aPivot, _pA);
      localPos(b.bPivot, _pB);
      _dir.subVectors(_pB, _pA);
      const len = _dir.length();
      if (len < 1e-4) { b.mesh.visible = false; continue; }
      b.mesh.visible = true;
      _mid.addVectors(_pA, _pB).multiplyScalar(0.5);
      b.mesh.position.copy(_mid);
      b.mesh.scale.set(1, len, 1);
      _quat.setFromUnitVectors(_up, _dir.normalize());
      b.mesh.quaternion.copy(_quat);
    }
  }

  // === 10. 2-Bone Analytical Quadruped IK (Same Zero-Fracture Engine as Block Tiger!) ===
  const FL_L1 = Math.hypot(-0.25, -0.14);
  const FL_L2 = Math.hypot(-0.31,  0.07);
  const FL_A1_REST = Math.atan2(-0.14, 0.25);
  const FL_A2_REST = Math.atan2( 0.07, 0.31);
  const HL_L1 = Math.hypot(-0.26,  0.12);
  const HL_L2 = Math.hypot(-0.25, -0.16);
  const HL_A1_REST = Math.atan2( 0.12, 0.26);
  const HL_A2_REST = Math.atan2(-0.16, 0.25);
  const PAW_PAD_H = 0.068;

  function solveForelegIK(leg, targetPawY, targetPawZ, lift) {
    root.updateMatrixWorld(true);
    _invRoot.copy(root.matrixWorld).invert();
    localPos(leg.shoulder, _pA);
    const wristTargetY = targetPawY + 0.130 + lift * 0.04;
    const wristTargetZ = targetPawZ - 0.058;
    const dy = wristTargetY - _pA.y;
    const dz = wristTargetZ - _pA.z;
    const D = THREE.MathUtils.clamp(Math.hypot(dy, dz), Math.abs(FL_L1 - FL_L2) + 0.04, FL_L1 + FL_L2 - 0.015);
    const targetAng = Math.atan2(dz, -dy);
    const angA = Math.acos(THREE.MathUtils.clamp((FL_L1 * FL_L1 + D * D - FL_L2 * FL_L2) / (2 * FL_L1 * D), -1, 1));
    const angB = Math.acos(THREE.MathUtils.clamp((FL_L1 * FL_L1 + FL_L2 * FL_L2 - D * D) / (2 * FL_L1 * FL_L2), -1, 1));
    const a1 = targetAng - angA;
    const a2 = a1 + (Math.PI - angB);
    const parentPitch = bodyPivot.rotation.x + midSpine.rotation.x + lumbarFront1.rotation.x + lumbarFront2.rotation.x + chest.rotation.x + leg.scapula.rotation.x;
    leg.shoulder.rotation.x = -(a1 - FL_A1_REST) - parentPitch;
    leg.elbow.rotation.x = -(a2 - a1) + (FL_A2_REST - FL_A1_REST);
    const forearmWorldPitch = parentPitch + leg.shoulder.rotation.x + leg.elbow.rotation.x;
    const ls = lift * lift * (3 - 2 * lift);
    const desiredWristWorld = THREE.MathUtils.lerp(-0.06, 0.40, ls);
    leg.wrist.rotation.x = desiredWristWorld - forearmWorldPitch;
    const wristWorldPitch = forearmWorldPitch + leg.wrist.rotation.x;
    leg.pawPad.rotation.x = THREE.MathUtils.lerp(-wristWorldPitch, 0.30, ls);
  }

  function solveHindlegIK(leg, targetPawY, targetPawZ, lift) {
    root.updateMatrixWorld(true);
    _invRoot.copy(root.matrixWorld).invert();
    localPos(leg.hip, _pA);
    const hockTargetY = targetPawY + 0.215 + lift * 0.03;
    const hockTargetZ = targetPawZ - 0.095 - lift * 0.04;
    const dy = hockTargetY - _pA.y;
    const dz = hockTargetZ - _pA.z;
    const D = THREE.MathUtils.clamp(Math.hypot(dy, dz), Math.abs(HL_L1 - HL_L2) + 0.04, HL_L1 + HL_L2 - 0.015);
    const targetAng = Math.atan2(dz, -dy);
    const angA = Math.acos(THREE.MathUtils.clamp((HL_L1 * HL_L1 + D * D - HL_L2 * HL_L2) / (2 * HL_L1 * D), -1, 1));
    const angB = Math.acos(THREE.MathUtils.clamp((HL_L1 * HL_L1 + HL_L2 * HL_L2 - D * D) / (2 * HL_L1 * HL_L2), -1, 1));
    const a1 = targetAng + angA;
    const a2 = a1 - (Math.PI - angB);
    const parentPitch = bodyPivot.rotation.x + midSpine.rotation.x + lumbarRear1.rotation.x + lumbarRear2.rotation.x + pelvis.rotation.x;
    leg.hip.rotation.x = -(a1 - HL_A1_REST) - parentPitch;
    leg.knee.rotation.x = -(a2 - a1) + (HL_A2_REST - HL_A1_REST);
    const shinWorldPitch = parentPitch + leg.hip.rotation.x + leg.knee.rotation.x;
    const ls = lift * lift * (3 - 2 * lift);
    const desiredHockWorld = THREE.MathUtils.lerp(0.04, -0.34, ls);
    leg.hock.rotation.x = desiredHockWorld - shinWorldPitch;
    const hockWorldPitch = shinWorldPitch + leg.hock.rotation.x;
    leg.pawPad.rotation.x = THREE.MathUtils.lerp(-hockWorldPitch, 0.28, ls);
  }

  // Helper: Three-Headed Dragon / Regal Perched Wing Fold + Golden-Eagle Flight Wingbeat!
  // - Spread (fold = 0): Full majestic scalloped wingspan with figure-8 downstroke & eagle tip flex!
  // - Folded (fold = 1): Iconic Three-Headed Dragon Perched Fold — each wing stays STRICTLY on its own side
  //   (ZERO left-right overlap, ZERO flat accordion self-crossing!):
  //   upper arm angles outward-up-back (+0.50 Y, +0.24 Z), forearm rises steeply to a high proud wrist peak
  //   (-0.40 Y, +0.68 Z), and all 4 fingers fan gracefully backward & downward (+0.74 Y, -0.82 Z) like a royal mantle!
  function poseWing(w, { flap = 0, sweep = 0, fold = 0, wristBend = 0, tipLag = 0, eagleSpread = 0 }) {
    const s = w.sideSign;
    w.wingShoulder.rotation.set(
      THREE.MathUtils.lerp(0.08 + sweep * 0.25, -0.10, fold),
      s * THREE.MathUtils.lerp(sweep, 0.50, fold),       // Stays cleanly outward-back on its own side (ZERO spine crossing!)
      s * THREE.MathUtils.lerp(flap, 0.24, fold)         // Lifts shoulder cleanly above upper back
    );
    w.wingElbow.rotation.set(
      0,
      s * THREE.MathUtils.lerp(-0.14 + sweep * 0.30 + wristBend * 0.45, -0.40, fold), // Gentle outward counter-turn (NO self-overlap!)
      s * THREE.MathUtils.lerp(flap * 0.34 + tipLag * 0.35, 0.68, fold)               // High proud raised dragon wing-wrist arch!
    );
    w.wingWrist.rotation.set(
      THREE.MathUtils.lerp(-0.12 * Math.max(0, -flap), -0.16, fold),
      s * THREE.MathUtils.lerp(wristBend, 0.74, fold),   // Fans fingers cleanly backward & outward behind the wrist!
      s * THREE.MathUtils.lerp(flap * 0.28 + tipLag * 0.55 + eagleSpread * 0.22, -0.82, fold) // Sweeps wing tips gracefully downward like a cape!
    );
    w.fingers.forEach((fp, i) => {
      const fanSpread = (1 - fold) * (eagleSpread * 0.14 * (2 - i));
      const foldPack  = fold * (0.08 * i); // keeps scalloped membrane bays visible & lush instead of crushed together!
      fp.rotation.set(
        0,
        s * (foldPack + fanSpread),
        s * ((flap * 0.14 + tipLag * (0.28 + i * 0.08) + eagleSpread * 0.18) * (1 - fold))
      );
    });
  }

  // Helper: Goose / Swan S-Curve Cervical Spine + Gyroscopic Head Stabilization!
  // Applies an organic S-wave across neck1->neck2->neck3->neck4 while keeping headPivot smoothly stabilized!
  function poseGooseNeck({ basePitch = -0.22, sCurve = 0.28, yaw = 0, wavePhase = 0, waveAmp = 0.06, stretch = 0, headLevel = 0.85, headTilt = 0 }) {
    const ext = 1 - THREE.MathUtils.clamp(stretch, 0, 1); // stretch = 1 straightens S-curve like a striking goose/fire blast!
    const w1 = Math.sin(wavePhase) * waveAmp;
    const w2 = Math.sin(wavePhase - 0.7) * waveAmp;
    const w3 = Math.sin(wavePhase - 1.4) * waveAmp;
    const w4 = Math.sin(wavePhase - 2.1) * waveAmp;

    // Classic Goose S-curve: lower neck sweeps forward-up (-), mid-upper arches back (+), crown pitches forward (-)
    neck1.rotation.set(basePitch * ext + w1, yaw * 0.22, 0);
    neck2.rotation.set(-sCurve * 0.85 * ext + w2, yaw * 0.28, 0);
    neck3.rotation.set( sCurve * 1.15 * ext + w3, yaw * 0.28, 0);
    neck4.rotation.set( sCurve * 0.55 * ext + w4, yaw * 0.22, 0);

    // Gyroscopic goose head stabilization: counter-rotates against body+neck pitch so head stays regal & level!
    const totalNeckPitch = bodyPivot.rotation.x + midSpine.rotation.x + lumbarFront1.rotation.x + lumbarFront2.rotation.x + chest.rotation.x
      + neck1.rotation.x + neck2.rotation.x + neck3.rotation.x + neck4.rotation.x;
    headPivot.rotation.set(-totalNeckPitch * headLevel, yaw * 0.18, headTilt);
  }

  // Living Blink State
  let nextBlinkAt = 2.6, blinkStartAt = -99;

  // === 11. 11 Medieval European Dragon Motion Modes ===
  function animate(t, mode = 'idle') {
    bodyPivot.position.set(0, 0.80, 0);
    bodyPivot.rotation.set(0, 0, 0);
    midSpine.rotation.set(0, 0, 0);
    lumbarRear1.rotation.set(0, 0, 0);
    lumbarRear2.rotation.set(0, 0, 0);
    lumbarFront1.rotation.set(0, 0, 0);
    lumbarFront2.rotation.set(0, 0, 0);
    chest.rotation.set(0, 0, 0);
    pelvis.rotation.set(0, 0, 0);
    neck1.rotation.set(0, 0, 0);
    neck2.rotation.set(0, 0, 0);
    neck3.rotation.set(0, 0, 0);
    neck4.rotation.set(0, 0, 0);
    headPivot.rotation.set(0, 0, 0);
    jawPivot.rotation.set(0, 0, 0);
    chest.scale.set(1, 1, 1);
    midSpine.scale.set(1, 1, 1);

    for (const l of [legFL, legFR]) {
      l.scapula.position.set(l.baseScapX, 0.12, -0.02);
      l.scapula.rotation.set(0, 0, 0);
      l.shoulder.rotation.set(0, 0, 0);
      l.elbow.rotation.set(0, 0, 0);
      l.wrist.rotation.set(0, 0, 0);
      l.pawPad.rotation.set(0, 0, 0);
    }
    for (const l of [legHL, legHR]) {
      l.hip.rotation.set(0, 0, 0);
      l.knee.rotation.set(0, 0, 0);
      l.hock.rotation.set(0, 0, 0);
      l.pawPad.rotation.set(0, 0, 0);
    }
    fireGroup.visible = false;
    tonguePivot.visible = false;
    summonGroup.visible = false;
    summonLight.intensity = 0;

    const FRONT_BASE_Z = 0.62;
    const HIND_BASE_Z  = -0.46;
    let usedIK = false;
    let airborne = false;
    let forceLidClose = 0;
    let fireIntensity = 0;

    const levelForeFlat = (l) => {
      const cum = bodyPivot.rotation.x + midSpine.rotation.x + lumbarFront1.rotation.x + lumbarFront2.rotation.x + chest.rotation.x
        + l.scapula.rotation.x + l.shoulder.rotation.x + l.elbow.rotation.x + l.wrist.rotation.x;
      l.pawPad.rotation.x = -cum;
    };
    const levelHindFlat = (l) => {
      const cum = bodyPivot.rotation.x + midSpine.rotation.x + lumbarRear1.rotation.x + lumbarRear2.rotation.x + pelvis.rotation.x
        + l.hip.rotation.x + l.knee.rotation.x + l.hock.rotation.x;
      l.pawPad.rotation.x = -cum;
    };

    if (mode === 'idle') {
      usedIK = true;
      const b = Math.sin(t * 1.85);
      bodyPivot.position.y = 0.80 + b * 0.015;
      poseGooseNeck({
        basePitch: -0.18, sCurve: 0.34,
        yaw: Math.sin(t * 0.55) * 0.42 + Math.sin(t * 1.25) * 0.12,
        wavePhase: t * 1.85, waveAmp: 0.035, stretch: 0, headLevel: 0.90,
        headTilt: Math.sin(t * 0.55) * 0.08,
      });
      jawPivot.rotation.x = 0.04 + Math.max(0, b) * 0.04;
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.04, 0);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z, 0);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z + 0.04, 0);
      poseWing(wingL, { fold: 0.78, flap: 0.15 + b * 0.04 });
      poseWing(wingR, { fold: 0.78, flap: 0.15 + b * 0.04 });
      // Menacing slow-whipping S-curled dragon tail (sweeps heavy base, lashes curled blade tip!)
      tailSegs.forEach((tp, i) => {
        const curlPitch = i === 0 ? -0.10 : (i < 3 ? 0.05 : 0.16 + (i - 3) * 0.035);
        const whipYaw = Math.sin(t * 1.9 - i * 0.46) * (0.14 + i * 0.052);
        tp.rotation.set(curlPitch + Math.sin(t * 1.9 - i * 0.5) * 0.03, whipYaw, 0);
      });
    } else if (mode === 'walk') {
      usedIK = true;
      const w = t * 4.0;
      const step = (ph) => {
        const u = ((ph / (Math.PI * 2)) % 1 + 1) % 1;
        const swing = u < 0.35;
        const su = swing ? u / 0.35 : (u - 0.35) / 0.65;
        const lift = swing ? Math.sin(su * Math.PI) : 0;
        const dz = swing ? THREE.MathUtils.lerp(-0.22, 0.22, su * su * (3 - 2 * su)) : THREE.MathUtils.lerp(0.22, -0.22, su);
        return { dy: lift * 0.16, dz, lift };
      };
      const fl = step(w), hr = step(w + 0.25), fr = step(w + Math.PI), hl = step(w + Math.PI + 0.25);
      bodyPivot.position.set(Math.sin(w) * 0.03, 0.78 + Math.abs(Math.sin(w)) * 0.03, 0);
      // 6-segment reptilian lateral spine undulation!
      lumbarRear2.rotation.y  = Math.sin(w + 0.5) * 0.07;
      lumbarRear1.rotation.y  = Math.sin(w + 0.2) * 0.07;
      midSpine.rotation.y     = Math.sin(w) * 0.07;
      lumbarFront1.rotation.y = Math.sin(w - 0.3) * 0.07;
      lumbarFront2.rotation.y = Math.sin(w - 0.6) * 0.07;
      chest.rotation.set(0.04, -Math.sin(w) * 0.07, Math.sin(w) * 0.04);
      pelvis.rotation.set(0, Math.sin(w) * 0.09, -Math.sin(w) * 0.04);
      // Iconic Goose-Stride Head Bob & Level Stabilization!
      poseGooseNeck({
        basePitch: -0.14, sCurve: 0.36 + Math.sin(w * 2) * 0.06,
        yaw: -Math.sin(w) * 0.14, wavePhase: w * 2, waveAmp: 0.045, stretch: 0.12, headLevel: 0.94,
      });
      solveForelegIK(legFL, PAW_PAD_H + fl.dy, FRONT_BASE_Z + fl.dz, fl.lift);
      solveForelegIK(legFR, PAW_PAD_H + fr.dy, FRONT_BASE_Z + fr.dz, fr.lift);
      solveHindlegIK(legHL, PAW_PAD_H + hl.dy, HIND_BASE_Z + hl.dz, hl.lift);
      solveHindlegIK(legHR, PAW_PAD_H + hr.dy, HIND_BASE_Z + hr.dz, hr.lift);
      poseWing(wingL, { fold: 0.72, flap: 0.18 + Math.sin(w) * 0.06 });
      poseWing(wingR, { fold: 0.72, flap: 0.18 - Math.sin(w) * 0.06 });
      tailSegs.forEach((tp, i) => {
        const curlPitch = i === 0 ? -0.06 : (i < 3 ? 0.04 : 0.14 + (i - 3) * 0.03);
        tp.rotation.set(curlPitch, Math.sin(w - i * 0.52) * (0.18 + i * 0.055), 0);
      });
    } else if (mode === 'takeoff') {
      // 🛫 Continuous Takeoff into Endless Flight (NEVER snaps back or interrupts after liftoff!)
      if (t < 1.05) {
        usedIK = true;
        const p = Math.max(0, t) / 1.05;
        const e = p * p * (3 - 2 * p);
        bodyPivot.position.set(0, THREE.MathUtils.lerp(0.80, 0.58, e), -0.06 * e);
        bodyPivot.rotation.x = 0.18 * e;
        poseGooseNeck({ basePitch: -0.25, sCurve: 0.42 * e + 0.20, stretch: 0, headLevel: 0.90 });
        solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.05 * e, 0);
        solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z + 0.05 * e, 0);
        solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z, 0);
        solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z, 0);
        // Eagle launch: wings unfurl FULL & sweep high overhead!
        poseWing(wingL, { fold: 1 - e, flap: THREE.MathUtils.lerp(0.2, 0.92, e), sweep: 0.22 * e, eagleSpread: e });
        poseWing(wingR, { fold: 1 - e, flap: THREE.MathUtils.lerp(0.2, 0.92, e), sweep: 0.22 * e, eagleSpread: e });
        tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.18 : 0.06, Math.sin(t * 3 - i * 0.5) * 0.08, 0));
      } else {
        airborne = true;
        const tAir = t - 1.05;
        const climb  = THREE.MathUtils.smoothstep(tAir, 0, 2.2);
        const cruise = THREE.MathUtils.smoothstep(tAir, 1.8, 3.0);
        const w = tAir * 4.8;
        const beat = Math.sin(w), lead = Math.cos(w);
        const upCup = Math.max(0, beat);
        const baseY = THREE.MathUtils.lerp(0.66, 1.58, climb);
        bodyPivot.position.set(0, baseY - beat * THREE.MathUtils.lerp(0.18, 0.24, cruise), 0.18 * (1 - cruise));
        bodyPivot.rotation.set(
          THREE.MathUtils.lerp(-0.42, -0.06, cruise) + lead * 0.09,
          0,
          Math.sin(tAir * 1.1) * 0.06 * cruise
        );
        lumbarFront2.rotation.x = lead * 0.05;
        lumbarFront1.rotation.x = -lead * 0.04;
        lumbarRear1.rotation.x  = -lead * 0.05;
        poseGooseNeck({
          basePitch: 0.04, sCurve: THREE.MathUtils.lerp(0.18, 0.14, cruise),
          yaw: Math.sin(tAir * 0.85) * 0.14 * cruise,
          wavePhase: w, waveAmp: 0.035, stretch: THREE.MathUtils.lerp(0.65, 0.78, cruise), headLevel: 0.86,
        });
        jawPivot.rotation.x = 0.24 * (1 - cruise);
        poseWing(wingL, { fold: upCup * 0.24, flap: beat * 0.90, sweep: lead * 0.36, wristBend: -upCup * 0.68, tipLag: -lead * 0.62, eagleSpread: 1 - upCup * 0.8 });
        poseWing(wingR, { fold: upCup * 0.24, flap: beat * 0.90, sweep: lead * 0.36, wristBend: -upCup * 0.68, tipLag: -lead * 0.62, eagleSpread: 1 - upCup * 0.8 });
        for (const l of [legFL, legFR]) {
          l.shoulder.rotation.x = THREE.MathUtils.lerp(0.58, 0.74, cruise);
          l.elbow.rotation.x    = THREE.MathUtils.lerp(-1.02, -1.20, cruise);
          l.wrist.rotation.x    = THREE.MathUtils.lerp(0.38, 0.46, cruise);
        }
        for (const l of [legHL, legHR]) {
          l.hip.rotation.x  = THREE.MathUtils.lerp(0.48, 0.80, cruise);
          l.knee.rotation.x = THREE.MathUtils.lerp(0.45, 0.36, cruise);
          l.hock.rotation.x = THREE.MathUtils.lerp(-0.35, -0.32, cruise);
        }
        tailSegs.forEach((tp, i) => tp.rotation.set(-0.04 + Math.sin(w - i * 0.52) * 0.09, Math.sin(tAir * 1.5 - i * 0.5) * 0.12, 0));
      }
    } else if (mode === 'fly') {
      // 🪽 Wild-Goose / Golden-Eagle Aerodynamic Figure-8 Wingbeat + Long Stretched Goose Flight Neck!
      airborne = true;
      const w = t * 4.8;
      const beat = Math.sin(w);      // +1 = upstroke apex, -1 = downstroke bottom
      const lead = Math.cos(w);      // +1 = sweeping forward into power downstroke!
      const upCup = Math.max(0, beat);
      bodyPivot.position.set(0, 1.58 - beat * 0.24, 0);
      bodyPivot.rotation.set(-0.06 + lead * 0.09, 0, Math.sin(t * 1.1) * 0.06);
      // 6-segment aerial spine flex with wingbeats!
      lumbarFront2.rotation.x = lead * 0.05;
      lumbarFront1.rotation.x = -lead * 0.04;
      lumbarRear1.rotation.x  = -lead * 0.05;
      // Like a flying wild goose (大雁): neck extends sleek & forward with subtle traveling stabilization wave!
      poseGooseNeck({
        basePitch: 0.04, sCurve: 0.14, yaw: Math.sin(t * 0.85) * 0.14,
        wavePhase: w, waveAmp: 0.032, stretch: 0.78, headLevel: 0.88,
      });
      // Eagle/Goose Figure-8 Wingbeat:
      // Downstroke (lead > 0, beat falling): full wide spread + wingtip upward air-flex (-lead)
      // Upstroke (beat > 0): wrist & elbow cup inward (-upCup * 0.68) to slice air resistance!
      poseWing(wingL, { fold: upCup * 0.24, flap: beat * 0.90, sweep: lead * 0.36, wristBend: -upCup * 0.68, tipLag: -lead * 0.62, eagleSpread: 1 - upCup * 0.8 });
      poseWing(wingR, { fold: upCup * 0.24, flap: beat * 0.90, sweep: lead * 0.36, wristBend: -upCup * 0.68, tipLag: -lead * 0.62, eagleSpread: 1 - upCup * 0.8 });
      for (const l of [legFL, legFR]) { l.shoulder.rotation.x = 0.74; l.elbow.rotation.x = -1.20; l.wrist.rotation.x = 0.46; }
      for (const l of [legHL, legHR]) { l.hip.rotation.x = 0.80; l.knee.rotation.x = 0.36; l.hock.rotation.x = -0.32; }
      tailSegs.forEach((tp, i) => tp.rotation.set(-0.04 + Math.sin(w - i * 0.55) * 0.09, Math.sin(t * 1.5 - i * 0.5) * 0.12, 0));
    } else if (mode === 'glide') {
      // 🦅 Golden-Eagle Thermal Soaring Glide (Dihedral V-wings + Splayed Wingtip Fingers + Goose Scanning Neck!)
      airborne = true;
      const bank = Math.sin(t * 0.90);
      bodyPivot.position.set(bank * 0.26, 1.64 + Math.sin(t * 1.5) * 0.09, 0);
      bodyPivot.rotation.set(0.05, bank * 0.15, -bank * 0.34);
      lumbarFront1.rotation.y = -bank * 0.08;
      lumbarRear1.rotation.y  = bank * 0.08;
      poseGooseNeck({
        basePitch: 0.04, sCurve: 0.18, yaw: -bank * 0.38,
        wavePhase: t * 1.5, waveAmp: 0.02, stretch: 0.65, headLevel: 0.92, headTilt: bank * 0.18,
      });
      const ripple = Math.sin(t * 3.6) * 0.045;
      poseWing(wingL, { fold: 0, flap: 0.18 + ripple, sweep: -0.08, tipLag: 0.16, eagleSpread: 1.0 });
      poseWing(wingR, { fold: 0, flap: 0.18 - ripple, sweep: -0.08, tipLag: 0.16, eagleSpread: 1.0 });
      for (const l of [legFL, legFR]) { l.shoulder.rotation.x = 0.78; l.elbow.rotation.x = -1.24; l.wrist.rotation.x = 0.48; }
      for (const l of [legHL, legHR]) { l.hip.rotation.x = 0.86; l.knee.rotation.x = 0.32; l.hock.rotation.x = -0.28; }
      tailSegs.forEach((tp, i) => tp.rotation.set(0.02, -bank * (0.14 + i * 0.05) + Math.sin(t * 1.8 - i * 0.5) * 0.06, 0));
    } else if (mode === 'land') {
      // 🛬 Continuous Dive-Flare Touchdown into Grounded Idle (NEVER teleports back up into the sky!)
      if (t < 1.95) {
        airborne = true;
        const p = Math.max(0, t) / 1.95;
        const flare = THREE.MathUtils.smoothstep(p, 0.30, 1.0);
        bodyPivot.position.set(0, THREE.MathUtils.lerp(1.68, 0.92, p * p), THREE.MathUtils.lerp(-0.32, 0.10, p));
        bodyPivot.rotation.x = THREE.MathUtils.lerp(0.24, -0.44, flare);
        poseGooseNeck({ basePitch: -0.10, sCurve: 0.32 * flare + 0.15, stretch: 0.4 * (1 - flare), headLevel: 0.92 });
        // Eagle landing airbrake flare: wings cup forward & spread wide!
        poseWing(wingL, { fold: 0, flap: THREE.MathUtils.lerp(0.2, 0.72, flare), sweep: 0.52 * flare, eagleSpread: 1.0 });
        poseWing(wingR, { fold: 0, flap: THREE.MathUtils.lerp(0.2, 0.72, flare), sweep: 0.52 * flare, eagleSpread: 1.0 });
        for (const l of [legFL, legFR]) { l.shoulder.rotation.x = THREE.MathUtils.lerp(0.4, -0.45, flare); l.elbow.rotation.x = -0.35; }
        for (const l of [legHL, legHR]) { l.hip.rotation.x = THREE.MathUtils.lerp(0.5, -0.42, flare); l.knee.rotation.x = 0.65; l.hock.rotation.x = -0.42; }
        tailSegs.forEach((tp, i) => tp.rotation.set(0.10 * flare, Math.sin(t * 3 - i * 0.5) * 0.08, 0));
      } else {
        usedIK = true;
        const tGnd = t - 1.95;
        const dip = Math.sin(THREE.MathUtils.clamp(tGnd / 0.85, 0, 1) * Math.PI);
        const foldP = THREE.MathUtils.smoothstep(tGnd, 0.25, 1.35);
        const b = Math.sin(tGnd * 1.85);
        bodyPivot.position.set(0, 0.80 - dip * 0.18 + b * 0.012 * foldP, THREE.MathUtils.lerp(0.10, 0, THREE.MathUtils.smoothstep(tGnd, 0, 0.95)));
        bodyPivot.rotation.x = 0.12 * dip;
        lumbarFront2.rotation.x = 0.10 * dip;
        chest.rotation.x = 0.10 * dip;
        poseGooseNeck({ basePitch: -0.20, sCurve: 0.36, yaw: Math.sin(tGnd * 0.55) * 0.28 * foldP, stretch: 0, headLevel: 0.90 });
        solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.08 * (1 - foldP), 0);
        solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z + 0.06 * (1 - foldP), 0);
        solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z, 0);
        solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z, 0);
        poseWing(wingL, { fold: THREE.MathUtils.lerp(0.05, 0.78, foldP), flap: THREE.MathUtils.lerp(0.58, 0.15 + b * 0.04, foldP) });
        poseWing(wingR, { fold: THREE.MathUtils.lerp(0.05, 0.78, foldP), flap: THREE.MathUtils.lerp(0.58, 0.15 + b * 0.04, foldP) });
        tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? -0.06 : 0.10, Math.sin(t * 2 - i * 0.5) * (0.12 + i * 0.04), 0));
      }
    } else if (mode === 'breath') {
      // 🔥 Sustained Devastating Dragon Fire Breath: Quick 1.1s S-coil inhale -> 7.0 FULL SECONDS of continuous roaring wildfire!
      usedIK = true;
      const cyc = (t % 9.0) / 9.0;
      const inhale = THREE.MathUtils.smoothstep(cyc, 0.0, 0.09) * (1 - THREE.MathUtils.smoothstep(cyc, 0.10, 0.14));
      const blast  = THREE.MathUtils.smoothstep(cyc, 0.11, 0.16) * (1 - THREE.MathUtils.smoothstep(cyc, 0.88, 0.96));
      fireIntensity = blast;
      bodyPivot.position.set(0, 0.78 + inhale * 0.08 - blast * 0.05, -0.06 * inhale + 0.08 * blast);
      bodyPivot.rotation.x = -0.14 * inhale + 0.08 * blast;
      chest.scale.set(1 + inhale * 0.12 + blast * 0.04, 1 + inhale * 0.12 + blast * 0.04, 1 + inhale * 0.06);
      // Coils tight S-curve on inhale, then STRIKES forward sweeping smoothly side-to-side during the 7-second inferno!
      poseGooseNeck({
        basePitch: -0.34 * inhale + 0.16 * blast,
        sCurve: 0.52 * inhale + 0.18 * (1 - blast),
        yaw: Math.sin(t * 1.35) * 0.48 * blast,
        stretch: blast * 0.85,
        headLevel: 0.85,
        headTilt: Math.sin(t * 18) * 0.025 * blast,
      });
      jawPivot.rotation.x = 0.08 + blast * 0.72;
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z + 0.08 * blast, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z + 0.06 * blast, 0);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z - 0.06 * blast, 0);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z - 0.04 * blast, 0);
      poseWing(wingL, { fold: THREE.MathUtils.lerp(0.65, 0.06, inhale + blast * 0.85), flap: 0.45 * (inhale + blast), eagleSpread: blast });
      poseWing(wingR, { fold: THREE.MathUtils.lerp(0.65, 0.06, inhale + blast * 0.85), flap: 0.45 * (inhale + blast), eagleSpread: blast });
      tailSegs.forEach((tp, i) => {
        const curlPitch = i === 0 ? -0.04 : (i < 3 ? 0.08 : 0.18 + (i - 3) * 0.03);
        tp.rotation.set(curlPitch, Math.sin(t * 5.6 - i * 0.55) * (0.16 + blast * 0.14 + i * 0.045), 0);
      });
    } else if (mode === 'roar') {
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.0);
      fireIntensity = pulse * 0.35;
      bodyPivot.position.set(0, 1.14 + pulse * 0.04, -0.10);
      bodyPivot.rotation.set(-0.96 - pulse * 0.08, Math.sin(t * 1.4) * 0.08, 0);
      lumbarFront1.rotation.x = 0.08; lumbarFront2.rotation.x = 0.10;
      poseGooseNeck({
        basePitch: 0.20, sCurve: 0.30, yaw: Math.sin(t * 1.4) * 0.18,
        stretch: pulse * 0.45, headLevel: 0.65, headTilt: Math.sin(t * 16) * 0.025 * pulse,
      });
      jawPivot.rotation.x = 0.22 + pulse * 0.58;
      for (const [l, side] of [[legFL, 1], [legFR, -1]]) {
        l.shoulder.rotation.set(-0.42 - pulse * 0.25, 0, side * 0.28);
        l.elbow.rotation.set(-0.78 + pulse * 0.35, 0, 0);
        l.wrist.rotation.set(0.35, 0, 0);
      }
      for (const l of [legHL, legHR]) {
        l.hip.rotation.x = 0.65; l.knee.rotation.x = 0.52; l.hock.rotation.x = -0.38; levelHindFlat(l);
      }
      poseWing(wingL, { fold: 0.02, flap: 0.40 + pulse * 0.28, sweep: -0.10, eagleSpread: 1.0 });
      poseWing(wingR, { fold: 0.02, flap: 0.40 + pulse * 0.28, sweep: -0.10, eagleSpread: 1.0 });
      tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.42 : (i < 4 ? 0.10 : 0.18), Math.sin(t * 4.8 - i * 0.52) * (0.16 + i * 0.055), 0));
    } else if (mode === 'perch') {
      const b = Math.sin(t * 1.7);
      bodyPivot.position.set(0, 0.56 + b * 0.008, -0.05);
      bodyPivot.rotation.set(-0.46, 0, 0);
      lumbarFront1.rotation.x = 0.08; lumbarFront2.rotation.x = 0.10;
      chest.rotation.x = 0.12;
      pelvis.rotation.x = 0.24;
      poseGooseNeck({
        basePitch: -0.05, sCurve: 0.38, yaw: Math.sin(t * 0.55) * 0.52,
        wavePhase: t * 1.7, waveAmp: 0.025, stretch: 0, headLevel: 0.92,
      });
      for (const [l, side] of [[legHL, 1], [legHR, -1]]) {
        l.hip.rotation.set(-0.82, 0, side * 0.18); l.knee.rotation.x = 1.40; l.hock.rotation.x = -1.04; levelHindFlat(l);
      }
      root.updateMatrixWorld(true);
      legHR.pawPad.getWorldPosition(_pA);
      bodyPivot.position.y -= (_pA.y - PAW_PAD_H);
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z - 0.14, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.14, 0);
      poseWing(wingL, { fold: 0.88, flap: 0.08 + b * 0.03 });
      poseWing(wingR, { fold: 0.88, flap: 0.08 + b * 0.03 });
      tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.36 : 0.08, 0.32 + i * 0.16 + Math.sin(t * 1.2 - i * 0.5) * 0.06, 0));
    } else if (mode === 'sleep') {
      const b = Math.sin(t * 1.1);
      forceLidClose = 1.0;
      bodyPivot.position.set(0, 0.28 + b * 0.008, 0);
      bodyPivot.rotation.set(-0.04, 0, 0);
      // 6-segment spine curls gracefully like a sleeping medieval wyrm!
      lumbarRear2.rotation.y = 0.14; lumbarRear1.rotation.y = 0.18;
      midSpine.rotation.y = 0.20; lumbarFront1.rotation.y = 0.20; lumbarFront2.rotation.y = 0.20; chest.rotation.y = 0.18;
      neck1.rotation.set(0.24, 0.32, 0); neck2.rotation.set(0.22, 0.32, 0);
      neck3.rotation.set(0.18, 0.28, 0); neck4.rotation.set(0.14, 0.22, 0);
      headPivot.rotation.set(0.08, 0.18, -0.20);
      for (const l of [legFL, legFR]) { l.shoulder.rotation.x = 0.18; l.elbow.rotation.x = -1.42; l.wrist.rotation.x = -0.06; levelForeFlat(l); }
      for (const [l, side] of [[legHL, 1], [legHR, -1]]) { l.hip.rotation.set(-0.84, 0, side * 0.18); l.knee.rotation.x = 1.48; l.hock.rotation.x = -1.16; levelHindFlat(l); }
      poseWing(wingL, { fold: 0.94, flap: -0.08 + b * 0.02 });
      poseWing(wingR, { fold: 0.94, flap: -0.08 + b * 0.02 });
      tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.16 : 0.04, 0.42 + i * 0.22, 0));
    } else if (mode === 'groom') {
      // ✨ Swan-Neck Wing Preening: 6-segment spine + 4-segment goose neck curves gracefully around to preen the extended wing!
      usedIK = true;
      const lick = Math.sin(t * 6.5);
      forceLidClose = 0.65;
      bodyPivot.position.set(0, 0.76, 0);
      lumbarRear1.rotation.y = -0.10; midSpine.rotation.y = 0.18;
      lumbarFront1.rotation.y = 0.22; lumbarFront2.rotation.y = 0.24; chest.rotation.y = 0.26;
      neck1.rotation.set(0.10, 0.42, 0.06);
      neck2.rotation.set(0.16, 0.44, 0.06);
      neck3.rotation.set(0.20, 0.42, 0.06);
      neck4.rotation.set(0.20, 0.36, 0.04);
      headPivot.rotation.set(0.22 + lick * 0.08, 0.22, -0.14);
      jawPivot.rotation.x = 0.14 + (0.5 + 0.5 * lick) * 0.16;
      tonguePivot.visible = !xrayEnabled;
      solveForelegIK(legFL, PAW_PAD_H, FRONT_BASE_Z, 0);
      solveForelegIK(legFR, PAW_PAD_H, FRONT_BASE_Z - 0.04, 0);
      solveHindlegIK(legHL, PAW_PAD_H, HIND_BASE_Z, 0);
      solveHindlegIK(legHR, PAW_PAD_H, HIND_BASE_Z + 0.04, 0);
      poseWing(wingL, { fold: 0.24, flap: 0.10 + lick * 0.04, sweep: 0.22 });
      poseWing(wingR, { fold: 0.82, flap: 0.14 });
      tailSegs.forEach((tp, i) => tp.rotation.set(0.14, -0.25 - i * 0.08 + Math.sin(t * 1.5 - i * 0.5) * 0.08, 0));
    } else if (mode === 'summon') {
      // 🔮 Extended Crimson Summoning Portal (9.6s!) -> 20 to 30 Randomized Bipedal Green Wyverns:
      //    Aerial Flyers, Diving Claw/Bite Strikers, AND Ground-Landing Rip-and-Bite Predators!
      if (t < lastSummonRollT - 0.5) rollWyvernSwarm();
      lastSummonRollT = t;
      summonGroup.visible = true;

      const portalOpen = THREE.MathUtils.smoothstep(t, 0.08, 1.05);
      const portalFade = 1 - THREE.MathUtils.smoothstep(t, 8.80, 9.65);
      const castHold = portalOpen * portalFade;
      const surgeFlash = Math.exp(-Math.pow((t - 1.55) / 0.25, 2)) + Math.exp(-Math.pow((t - 8.75) / 0.28, 2)) * 0.9;
      const rearAmt = THREE.MathUtils.smoothstep(t, 0.0, 0.65) * (1 - THREE.MathUtils.smoothstep(t, 8.8, 9.8) * 0.55);
      const pulse = 0.5 + 0.5 * Math.sin(t * 4.8);

      // Flame Dragon commands the prolonged Red Summoning Portal behind its back!
      bodyPivot.position.set(0, THREE.MathUtils.lerp(0.80, 1.12, rearAmt) + pulse * 0.025, -0.08 * rearAmt);
      bodyPivot.rotation.set(THREE.MathUtils.lerp(0.0, -0.80, rearAmt), Math.sin(t * 1.05) * 0.07, 0);
      lumbarFront1.rotation.x = 0.08 * rearAmt;
      lumbarFront2.rotation.x = 0.10 * rearAmt;
      poseGooseNeck({
        basePitch: THREE.MathUtils.lerp(-0.18, 0.15, rearAmt),
        sCurve: 0.30, yaw: Math.sin(t * 1.1) * 0.22,
        stretch: 0.32 * castHold, headLevel: 0.72,
      });
      jawPivot.rotation.x = 0.16 + castHold * (0.34 + pulse * 0.20) + surgeFlash * 0.22;
      fireIntensity = surgeFlash * 0.42;

      for (const [l, side] of [[legFL, 1], [legFR, -1]]) {
        l.shoulder.rotation.set(THREE.MathUtils.lerp(0.0, -0.42 - pulse * 0.14, rearAmt), 0, side * 0.34 * rearAmt);
        l.elbow.rotation.set(THREE.MathUtils.lerp(-0.2, -0.76, rearAmt), 0, 0);
        l.wrist.rotation.set(0.32 * rearAmt, 0, 0);
      }
      for (const l of [legHL, legHR]) {
        l.hip.rotation.x = 0.58 * rearAmt; l.knee.rotation.x = 0.48 * rearAmt; l.hock.rotation.x = -0.34 * rearAmt; levelHindFlat(l);
      }
      poseWing(wingL, { fold: THREE.MathUtils.lerp(0.45, 0.04, rearAmt), flap: 0.30 + pulse * 0.18, sweep: -0.18, eagleSpread: 1.0 });
      poseWing(wingR, { fold: THREE.MathUtils.lerp(0.45, 0.04, rearAmt), flap: 0.30 + pulse * 0.18, sweep: -0.18, eagleSpread: 1.0 });
      tailSegs.forEach((tp, i) => tp.rotation.set(i === 0 ? 0.36 : 0.10, Math.sin(t * 3.8 - i * 0.5) * (0.14 + i * 0.045), 0));

      // Giant Rotating Red Summoning Portal (stays open & pulsing for ~9 seconds while 20-30 Green Wyverns pour out!)
      const cScale = portalOpen * (1.0 + Math.sin(t * 3.5) * 0.04 + surgeFlash * 0.18 + (1 - portalFade) * 0.32);
      circlePivot.visible = portalFade > 0.01;
      circlePivot.scale.setScalar(Math.max(0.001, cScale));
      outerCircleMesh.rotation.z = t * 1.05;
      innerCircleMesh.rotation.z = -t * 1.75;
      outerCircleMat.opacity = portalFade * (0.86 + surgeFlash * 0.14);
      innerCircleMat.opacity = portalFade * (0.82 + surgeFlash * 0.18);
      summonLight.intensity = portalFade * (4.8 + surgeFlash * 5.5);

      // Stream 20-30 Randomized Bipedal Green Wyverns out of the Red Portal starting at t = 1.45s!
      const streamT = t - 1.45;
      for (const w of wyvernHorde) {
        const sp = w.spec;
        if (!sp.active) { w.group.visible = false; continue; }
        const lt = streamT - sp.delay;
        if (lt <= 0) { w.group.visible = false; continue; }

        w.group.visible = true;
        const flap = Math.sin(t * 11.5 * sp.spd + sp.ph);
        const popIn = THREE.MathUtils.smoothstep(lt, 0.0, 0.30);

        if (sp.role === 'land_bite') {
          // 🦖 GROUND-LANDING RIP & BITE ATTACKER: Swoops out of portal -> lands on floor -> sprints/lunges & tears with jaws!
          const swoopDur = 1.35 / sp.spd;
          if (lt < swoopDur) {
            const p = lt / swoopDur;
            const e = p * p * (3 - 2 * p);
            const x = THREE.MathUtils.lerp(sp.startX, sp.laneX, e);
            const y = THREE.MathUtils.lerp(sp.startY, 0.34 * sp.sc, e) + Math.sin(p * Math.PI) * 0.45;
            const z = THREE.MathUtils.lerp(-1.95, sp.landZ, e);
            w.group.position.set(x, y, z);
            w.group.rotation.set(THREE.MathUtils.lerp(0.24, -0.18, p), Math.atan2(sp.laneX - sp.startX, sp.landZ + 1.95) * (1 - p), -sp.side * 0.22 * (1 - p));
            w.group.scale.setScalar(sp.sc * Math.max(0.01, popIn));
            w.wingL.rotation.set(0.12, -0.18, flap * 0.72);
            w.wingR.rotation.set(0.12,  0.18, -flap * 0.72);
            w.legL.rotation.x = THREE.MathUtils.lerp(0.55, -0.35, p);
            w.legR.rotation.x = THREE.MathUtils.lerp(0.55, -0.25, p);
            w.head.rotation.set(0.12, 0, 0);
            w.jaw.rotation.x = 0.25 + Math.max(0, flap) * 0.25;
            w.tail.rotation.set(-0.08, Math.sin(t * 7 + sp.ph) * 0.22, 0);
          } else {
            // Landed on the ground! Lunges forward on 2 bipedal legs & ferociously snaps/tears at prey!
            const gt = lt - swoopDur;
            const biteCycle = (gt * 3.8 * sp.spd + sp.ph) % (Math.PI * 2);
            const lunge = Math.max(0, Math.sin(biteCycle));
            const tearShake = Math.sin(gt * 24 + sp.ph) * 0.22 * lunge;
            const stride = Math.sin(gt * 8.5 * sp.spd + sp.ph);
            const advanceZ = Math.min(3.8, gt * 0.65 * sp.spd);
            const fadeOut = 1 - THREE.MathUtils.smoothstep(gt, 5.2, 6.2);
            w.group.visible = fadeOut > 0.02;
            w.group.position.set(
              sp.laneX + Math.sin(gt * 2.2 + sp.ph) * 0.18,
              0.33 * sp.sc + Math.abs(stride) * 0.04,
              sp.landZ + advanceZ + lunge * 0.22
            );
            w.group.rotation.set(0.14 + lunge * 0.26, Math.sin(gt * 1.8 + sp.ph) * 0.24, tearShake * 0.35);
            w.group.scale.setScalar(sp.sc * Math.max(0.01, fadeOut));
            // Wings flared aggressively back & up while ripping/biting on the ground!
            w.wingL.rotation.set(-0.20, 0.68, 0.52 + lunge * 0.24);
            w.wingR.rotation.set(-0.20, -0.68, -0.52 - lunge * 0.24);
            // Bipedal charging/stalking legs
            w.legL.rotation.x = stride * 0.42;
            w.legR.rotation.x = -stride * 0.42;
            // Ferocious biting & head-thrashing tear!
            w.head.rotation.set(0.28 * lunge, tearShake, tearShake * 0.8);
            w.jaw.rotation.x = 0.15 + Math.pow(Math.abs(Math.sin(gt * 11.0 + sp.ph)), 0.7) * 0.78;
            w.tail.rotation.set(0.18, Math.sin(gt * 9.5 + sp.ph) * 0.38, 0);
          }
        } else if (sp.role === 'swoop_strike') {
          // 🦅 DIVING MID-AIR CLAW & BITE STRIKER: Bursts out -> dives low to slash & snap -> climbs away!
          const dur = 3.2 / sp.spd;
          const p = Math.min(1.05, lt / dur);
          const fadeOut = 1 - THREE.MathUtils.smoothstep(p, 0.86, 1.02);
          w.group.visible = fadeOut > 0.02;
          const diveCurve = Math.sin(p * Math.PI); // lowest right at p=0.5 (attack apex!)
          const x = THREE.MathUtils.lerp(sp.startX, sp.laneX * 1.15, p) + Math.sin(p * Math.PI * 2 + sp.ph) * 0.45;
          const y = THREE.MathUtils.lerp(sp.startY + 0.4, 2.2, p) - diveCurve * 1.15;
          const z = THREE.MathUtils.lerp(-2.1, 9.2, p);
          const strikeWindow = Math.exp(-Math.pow((p - 0.5) / 0.18, 2));
          w.group.position.set(x, Math.max(0.45, y), z);
          w.group.rotation.set(0.32 * Math.cos(p * Math.PI), sp.side * 0.16 * Math.cos(p * Math.PI), -sp.side * 0.34 * diveCurve);
          w.group.scale.setScalar(sp.sc * Math.max(0.01, popIn * fadeOut));
          w.wingL.rotation.set(0.14, -0.12, flap * 0.78);
          w.wingR.rotation.set(0.14,  0.12, -flap * 0.78);
          // Eagle talons rake forward aggressively during the dive strike!
          w.legL.rotation.x = THREE.MathUtils.lerp(0.55, -0.85, strikeWindow);
          w.legR.rotation.x = THREE.MathUtils.lerp(0.55, -0.75, strikeWindow);
          w.head.rotation.set(0.22 * strikeWindow, Math.sin(t * 14 + sp.ph) * 0.14 * strikeWindow, 0);
          w.jaw.rotation.x = 0.18 + strikeWindow * 0.72;
          w.tail.rotation.set(-0.06 + flap * 0.12, Math.sin(t * 8.5 + sp.ph) * 0.28, 0);
        } else {
          // 🐉 HIGH-SPEED AERIAL WEAVING FLYER: Roars out of portal weaving & banking across the sky!
          const dur = 3.6 / sp.spd;
          const p = Math.min(1.05, lt / dur);
          const fadeOut = 1 - THREE.MathUtils.smoothstep(p, 0.85, 1.02);
          w.group.visible = fadeOut > 0.02;
          const weave = Math.sin(p * Math.PI * 2.4 + sp.ph);
          const x = THREE.MathUtils.lerp(sp.startX, sp.laneX * 1.35, p) + weave * 0.65;
          const y = THREE.MathUtils.lerp(sp.startY, sp.cruiseY, Math.min(1, p * 1.6)) + Math.cos(p * Math.PI * 2 + sp.ph) * 0.35 - flap * 0.10;
          const z = THREE.MathUtils.lerp(-2.2, 9.8, p);
          w.group.position.set(x, y, z);
          w.group.rotation.set(0.08 - Math.sin(p * Math.PI) * 0.14, weave * 0.22, -weave * 0.38);
          w.group.scale.setScalar(sp.sc * Math.max(0.01, popIn * fadeOut));
          w.wingL.rotation.set(0.08, -0.15, flap * 0.74);
          w.wingR.rotation.set(0.08,  0.15, -flap * 0.74);
          w.legL.rotation.x = 0.48 + flap * 0.25;
          w.legR.rotation.x = 0.48 - flap * 0.25;
          w.head.rotation.set(0.06, weave * 0.18, 0);
          w.jaw.rotation.x = 0.14 + Math.max(0, Math.sin(t * 6.0 + sp.ph)) * 0.45;
          w.tail.rotation.set(-0.08 + flap * 0.14, Math.sin(t * 8.0 + sp.ph) * 0.30, 0);
        }
      }
    }

    // Living Breathing & Fire Breath Particle Update
    const bWave = 0.5 + 0.5 * Math.sin(t * (airborne ? 4.0 : 1.9));
    chest.scale.x += bWave * 0.032;
    chest.scale.y += bWave * 0.038;
    if (jawPivot.rotation.x > 0.16 && !xrayEnabled) tonguePivot.visible = true;

    if (fireIntensity > 0.05 && !xrayEnabled) {
      fireGroup.visible = true;
      // Dynamically bisect the exact open mouth angle between upper snout & lower jaw (NEVER shoots out of nose!)
      fireGroup.position.set(0, -0.148 - jawPivot.rotation.x * 0.025, 0.24);
      fireGroup.rotation.x = jawPivot.rotation.x * 0.45;
      const flicker = 0.90 + Math.sin(t * 42) * 0.10 + Math.cos(t * 27) * 0.07;
      fireLight.intensity = fireIntensity * 5.8 * flicker;

      // Stage 1: Pressurized Ion/Magic Plasma Jet Core right out of the open throat!
      const reach = fireIntensity * (1.05 + Math.sin(t * 31) * 0.08);
      flameCore.scale.set(0.95 * flicker * fireIntensity, 0.95 * flicker * fireIntensity, reach);
      flameMid.scale.set(1.08 * flicker * fireIntensity, 1.08 * flicker * fireIntensity, reach * 1.12);

      // Stage 2: Wide, Devastating Expanding Turbulent Atmospheric Combustion Wildfire Plume + Smoke Haze + Sparks!
      for (const fp of firePlumes) {
        const speed = fp.kind === 'spark' ? 2.4 : (fp.kind === 'smoke' ? 1.45 : 1.95);
        const u = (t * speed + fp.seed) % 1.0;
        const maxDist = (fp.kind === 'spark' ? 4.8 : (fp.kind === 'smoke' ? 4.5 : 4.35)) * fireIntensity;
        const dist = 0.06 + u * maxDist;

        // Wide exponential expansion matching user's yellow flame cone sketch!
        const spread = (0.04 + Math.pow(u, 1.24) * (fp.kind === 'spark' ? 1.25 : (fp.kind === 'smoke' ? 1.15 : 0.92))) * fp.radMul * fireIntensity;
        const swirl = fp.ang + u * 3.2 + Math.sin(t * fp.turbFreq + fp.ang) * 0.55;
        const turbX = Math.sin(u * 9.0 - t * 6.0 + fp.ang) * 0.10 * u;
        const turbY = Math.cos(u * 8.0 - t * 5.5 + fp.ang) * 0.10 * u;
        // Thermal buoyancy lifts billowing combustion flames & smoke upward as they expand!
        const buoyancy = Math.pow(u, 1.6) * (fp.kind === 'smoke' ? 0.56 : 0.24) * fireIntensity;

        fp.sprite.position.set(
          Math.cos(swirl) * spread + turbX,
          Math.sin(swirl) * spread * 0.90 + turbY + buoyancy,
          dist
        );

        if (fp.kind === 'flame') {
          // Billowing puff expands dramatically from tight plasma (0.16m) -> huge raging wildfire inferno (0.98m)!
          const sz = (0.15 + Math.pow(u, 0.82) * 0.85) * (0.85 + 0.25 * Math.sin(t * 14 + fp.ang)) * fireIntensity;
          fp.sprite.scale.set(sz, sz, 1);
          fp.sprite.material.rotation = fp.ang + t * fp.rotSpd;
          // Temperature gradient: white-hot ion mouth -> blazing orange combustion -> crimson outer tongues!
          if (u < 0.30) {
            fp.sprite.material.color.lerpColors(_fireColorHot, _fireColorMid, u / 0.30);
          } else {
            fp.sprite.material.color.lerpColors(_fireColorMid, _fireColorCool, (u - 0.30) / 0.70);
          }
          const fadeIn = Math.min(1, u / 0.08);
          const fadeOut = Math.pow(1 - u, 1.10);
          fp.sprite.material.opacity = fadeIn * fadeOut * 0.78;
        } else if (fp.kind === 'smoke') {
          const sz = (0.32 + u * 1.15) * fireIntensity;
          fp.sprite.scale.set(sz, sz, 1);
          fp.sprite.material.rotation = fp.ang + t * fp.rotSpd;
          const fadeIn = THREE.MathUtils.smoothstep(u, 0.20, 0.45);
          const fadeOut = 1 - THREE.MathUtils.smoothstep(u, 0.65, 1.0);
          fp.sprite.material.opacity = fadeIn * fadeOut * 0.34;
        } else {
          // Bright flying ember sparks around the expanding inferno
          const sz = (0.05 + (1 - u) * 0.05) * fireIntensity;
          fp.sprite.scale.set(sz, sz, 1);
          fp.sprite.material.opacity = (1 - u) * 0.95;
        }
      }
    } else {
      fireLight.intensity = 0;
    }

    // Living Blinking + Dynamic Attention Reptilian Pupil + Eye Saccades!
    if (t >= nextBlinkAt) {
      blinkStartAt = t;
      nextBlinkAt = t + 2.6 + ((Math.sin(t * 23.1) * 0.5 + 0.5) * 2.8);
    }
    const bt = t - blinkStartAt;
    const blinkAmt = (bt >= 0 && bt < 0.20) ? Math.sin((bt / 0.20) * Math.PI) : 0;
    const lidClose = Math.max(blinkAmt, forceLidClose);
    const baseDilate = (mode === 'breath' || mode === 'roar' || mode === 'fly') ? 0.32 : ((mode === 'perch' || mode === 'groom') ? 0.85 : 0.60);
    paintDragonEye(lidClose, baseDilate + Math.sin(t * 0.95) * 0.16 + Math.sin(t * 2.1) * 0.07);
    const gYaw = Math.sin(t * 0.72) * 0.18;
    const gPitch = Math.sin(t * 0.52 + 1.0) * 0.09;
    for (const eb of eyeBalls) { eb.rotation.y = gYaw; eb.rotation.x = gPitch; }
    // Expressive scaly eyebrow furrow (fierce predatory scowl during breath/roar/summon!)
    const angryBrow = (mode === 'breath' || mode === 'roar' || mode === 'summon') ? 0.24 : (mode === 'sleep' ? -0.06 : 0.10);
    for (const bp of browPivots) {
      bp.pivot.rotation.set(angryBrow, 0, -bp.side * angryBrow * 0.65);
    }

    // Post-Pose Ground Lock (ZERO Floating & ZERO Sinking for grounded modes!)
    root.updateMatrixWorld(true);
    const getLegMinY = (l) => {
      l.pawPad.getWorldPosition(_pA);
      let m = _pA.y - PAW_PAD_H;
      l.toeTip.getWorldPosition(_pA);
      if (_pA.y - 0.032 < m) m = _pA.y - 0.032;
      return m;
    };
    if (!airborne) {
      if (usedIK || mode === 'sleep') {
        const minF = Math.min(getLegMinY(legFL), getLegMinY(legFR));
        const minH = Math.min(getLegMinY(legHL), getLegMinY(legHR));
        const pFix = THREE.MathUtils.clamp((minF - minH) / 1.0, -0.14, 0.14);
        bodyPivot.rotation.x += pFix;
        root.updateMatrixWorld(true);
        bodyPivot.position.y -= Math.min(getLegMinY(legFL), getLegMinY(legFR), getLegMinY(legHL), getLegMinY(legHR));
      } else if (mode === 'roar' || mode === 'perch' || mode === 'summon') {
        bodyPivot.position.y -= Math.min(getLegMinY(legHL), getLegMinY(legHR));
      }
    }

      // Smooth Base-Distributed Tail Floor Guard (ZERO tail floor penetration, ZERO 90° kinks across all 8 segments!)
      const tailNodes = [...tailSegs, tailTip];
      root.updateMatrixWorld(true);
      for (let pass = 0; pass < 6; pass++) {
        let maxPen = 0;
        for (let i = 1; i < tailNodes.length; i++) {
          tailNodes[i].getWorldPosition(_pA);
          if (_pA.y < 0.095) maxPen = Math.max(maxPen, 0.095 - _pA.y);
        }
        if (maxPen <= 0.001) break;
        const lift = maxPen * 0.95;
        for (let k = 0; k < tailSegs.length; k++) {
          tailSegs[k].rotation.x += lift * (k === 0 ? 0.36 : (0.64 / (tailSegs.length - 1)));
          if (k > 0) tailSegs[k].rotation.x = THREE.MathUtils.clamp(tailSegs[k].rotation.x, -0.35, 0.42);
        }
        root.updateMatrixWorld(true);
      }

    syncSkeletonOverlay();
  }

  return {
    root,
    joints: {
      bodyPivot, midSpine, lumbarRear1, lumbarRear2, lumbarFront1, lumbarFront2, chest, pelvis,
      neck1, neck2, neck3, neck4, headPivot, jawPivot,
      wingL, wingR, legFL, legFR, legHL, legHR, tailSegs, hornPivots,
    },
    setSkeletonXRay,
    setShellOpacity,
    animate,
    syncSkeletonOverlay,
  };
}

    return createBlockDragon;
  })();
  // === enemies/_shared/mob-builder.js + 01/02/06/07 ===
  OM.ENEMY_REGISTRY = (function(){
// === 敵方怪物共用高密度微體素雕刻工具 (enemies/_shared/mob-builder.js) ===

function makeVoxelMobGeo(blocks) {
  const positions = [], normals = [], colors = [], indices = [];
  const col = new THREE.Color();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const bp = box.attributes.position, bn = box.attributes.normal, bi = box.index;
  let vOff = 0;
  for (const b of blocks) {
    col.setHex(b.c);
    for (let i = 0; i < bp.count; i++) {
      positions.push(bp.getX(i) * b.sx + b.x, bp.getY(i) * b.sy + b.y, bp.getZ(i) * b.sz + b.z);
      normals.push(bn.getX(i), bn.getY(i), bn.getZ(i));
      colors.push(col.r, col.g, col.b);
    }
    for (let i = 0; i < bi.count; i++) indices.push(bi.getX(i) + vOff);
    vOff += bp.count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  return geo;
}

// === High-Density Micro-Voxel Sculptor (同方塊老虎等級：橢球／膠囊／曲面雕刻＋內部隱藏面剔除!) ===
class MicroVoxelSculptor {
  constructor() { this.map = new Map(); }
  set(x, y, z, hex) { this.map.set(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`, hex); }
  del(x, y, z) { this.map.delete(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`); }
  has(x, y, z) { return this.map.has(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`); }
  fillBox(x0, y0, z0, x1, y1, z1, colorFn) {
    const xa = Math.round(Math.min(x0, x1)), xb = Math.round(Math.max(x0, x1));
    const ya = Math.round(Math.min(y0, y1)), yb = Math.round(Math.max(y0, y1));
    const za = Math.round(Math.min(z0, z1)), zb = Math.round(Math.max(z0, z1));
    for (let x = xa; x <= xb; x++)
      for (let y = ya; y <= yb; y++)
        for (let z = za; z <= zb; z++) {
          const c = typeof colorFn === 'function' ? colorFn(x, y, z) : colorFn;
          if (c !== null && c !== undefined) this.set(x, y, z, c);
        }
  }
  fillEllipsoid(cx, cy, cz, rx, ry, rz, colorFn) {
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    const z0 = Math.floor(cz - rz), z1 = Math.ceil(cz + rz);
    for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / rx;
      for (let y = y0; y <= y1; y++) {
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy > 1.04) continue;
        for (let z = z0; z <= z1; z++) {
          const dz = (z - cz) / rz;
          if (dx * dx + dy * dy + dz * dz <= 1.0) {
            const c = typeof colorFn === 'function' ? colorFn(x, y, z, dx, dy, dz) : colorFn;
            if (c !== null && c !== undefined) this.set(x, y, z, c);
          }
        }
      }
    }
  }
  fillCapsule(ax, ay, az, bx, by, bz, r0, r1, colorFn) {
    const vx = bx - ax, vy = by - ay, vz = bz - az;
    const len2 = vx * vx + vy * vy + vz * vz || 1;
    const rMax = Math.max(r0, r1) + 1;
    const x0 = Math.floor(Math.min(ax, bx) - rMax), x1 = Math.ceil(Math.max(ax, bx) + rMax);
    const y0 = Math.floor(Math.min(ay, by) - rMax), y1 = Math.ceil(Math.max(ay, by) + rMax);
    const z0 = Math.floor(Math.min(az, bz) - rMax), z1 = Math.ceil(Math.max(az, bz) + rMax);
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        for (let z = z0; z <= z1; z++) {
          const t = THREE.MathUtils.clamp(((x - ax) * vx + (y - ay) * vy + (z - az) * vz) / len2, 0, 1);
          const px = ax + vx * t, py = ay + vy * t, pz = az + vz * t;
          const r = r0 + (r1 - r0) * t;
          if (r <= 0.1) continue;
          const d2 = (x - px) * (x - px) + (y - py) * (y - py) + (z - pz) * (z - pz);
          if (d2 <= r * r) {
            const c = typeof colorFn === 'function' ? colorFn(x, y, z, t) : colorFn;
            if (c !== null && c !== undefined) this.set(x, y, z, c);
          }
        }
      }
    }
  }
  buildGeo(voxelSize = 0.04) {
    const positions = [], normals = [], colors = [], indices = [];
    const col = new THREE.Color();
    const faces = [
      { d: [ 1, 0, 0], c: [[1,0,1],[1,0,0],[1,1,0],[1,1,1]] },
      { d: [-1, 0, 0], c: [[0,0,0],[0,0,1],[0,1,1],[0,1,0]] },
      { d: [ 0, 1, 0], c: [[0,1,1],[1,1,1],[1,1,0],[0,1,0]] },
      { d: [ 0,-1, 0], c: [[0,0,0],[1,0,0],[1,0,1],[0,0,1]] },
      { d: [ 0, 0, 1], c: [[0,0,1],[1,0,1],[1,1,1],[0,1,1]] },
      { d: [ 0, 0,-1], c: [[1,0,0],[0,0,0],[0,1,0],[1,1,0]] },
    ];
    let vCount = 0;
    for (const [key, hex] of this.map.entries()) {
      const [ix, iy, iz] = key.split(',').map(Number);
      col.setHex(hex);
      for (const f of faces) {
        const [dx, dy, dz] = f.d;
        if (this.has(ix + dx, iy + dy, iz + dz)) continue;
        for (const [cx, cy, cz] of f.c) {
          positions.push((ix + cx - 0.5) * voxelSize, (iy + cy - 0.5) * voxelSize, (iz + cz - 0.5) * voxelSize);
          normals.push(dx, dy, dz);
          colors.push(col.r, col.g, col.b);
        }
        indices.push(vCount, vCount + 1, vCount + 2, vCount, vCount + 2, vCount + 3);
        vCount += 4;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    return geo;
  }
}

const ENEMY_MATS = {
  voxel:     new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.12 }),
  metal:     new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.65 }),
  slimeBlue: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.14, metalness: 0.08, clearcoat: 0.9, transparent: true, opacity: 0.90 }),
  slimeRed:  new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.14, metalness: 0.08, clearcoat: 0.9, transparent: true, opacity: 0.92 }),
};

const ENEMY_REGISTRY = {};
const DRAGON_REGISTRY = {};

// === 01 藍史萊姆 高密度微體素水滴精雕版（圓潤果凍曲面＋立體大眼高光＋Q彈小手腳！） ===


const SB_BODY = (() => {
  const b = new MicroVoxelSculptor();
  b.fillEllipsoid(0, 8, 0, 12.5, 9.2, 12.5, (x, y, z, dx, dy) => (dy > 0.55 ? 0xbae6fd : (dy > 0.1 ? 0x7dd3fc : 0x38bdf8)));
  b.fillEllipsoid(0, 17, 0, 4.2, 3.8, 4.2, 0xbae6fd); // Cute droplet tip
  for (const s of [-1, 1]) {
    b.fillBox(s * 3.5, 8.5, 11.4, s * 5.8, 11.5, 12.4, 0x0f172a);
    b.set(s * 4.2, 11.0, 12.6, 0xffffff);
    b.fillBox(s * 6.5, 6.8, 10.6, s * 8.4, 7.8, 11.4, 0xf472b6);
  }
  return b.buildGeo(0.044);
})();
const SB_LIMB = (() => { const b = new MicroVoxelSculptor(); b.fillEllipsoid(0, 0, 0, 3.2, 2.4, 3.8, 0x38bdf8); return b.buildGeo(0.044); })();

ENEMY_REGISTRY.slime_blue = {
  id: 'slime_blue',
  label: '藍史萊姆',
  hp: 1, atk: 3, xp: 1, speed: 2.0, flyY: 0, radius: 1.0,
  isUndead: false, canBeGiant: true, hopAnim: true, barCol: '#38bdf8',
  createMesh() {
    const group = new THREE.Group();
    const m = new THREE.Mesh(SB_BODY, ENEMY_MATS.slimeBlue); m.castShadow = true; group.add(m);
    const armL = new THREE.Mesh(SB_LIMB, ENEMY_MATS.slimeBlue); armL.position.set(-0.58, 0.42, 0.14); group.add(armL);
    const armR = new THREE.Mesh(SB_LIMB, ENEMY_MATS.slimeBlue); armR.position.set( 0.58, 0.42, 0.14); group.add(armR);
    const legL = new THREE.Mesh(SB_LIMB, ENEMY_MATS.slimeBlue); legL.position.set(-0.30, 0.10, 0.12); group.add(legL);
    const legR = new THREE.Mesh(SB_LIMB, ENEMY_MATS.slimeBlue); legR.position.set( 0.30, 0.10, 0.12); group.add(legR);
    return { group, armL, armR, legL, legR };
  },
};

// === 02 紅史萊姆 高密度微體素王者精雕版（圓潤紅果凍＋黃金寶石王冠＋Q彈小手腳！） ===


const SR_BODY = (() => {
  const b = new MicroVoxelSculptor();
  b.fillEllipsoid(0, 9, 0, 14.0, 10.2, 14.0, (x, y, z, dx, dy) => (dy > 0.55 ? 0xfecdd3 : (dy > 0.1 ? 0xfb7185 : 0xef4444)));
  // Sculpted Royal Gold Crown!
  b.fillEllipsoid(0, 19.5, 0, 6.2, 2.2, 6.2, 0xfbbf24);
  for (const [cx, cz] of [[0, 4.5], [4.5, 0], [-4.5, 0], [0, -4.5]]) b.fillCapsule(cx, 20, cz, cx, 23.5, cz, 1.4, 0.6, 0xfde047);
  for (const s of [-1, 1]) {
    b.fillBox(s * 4.0, 9.5, 12.8, s * 6.5, 12.5, 13.8, 0x1e1b4b);
    b.set(s * 4.8, 12.0, 14.0, 0xfde047);
  }
  return b.buildGeo(0.044);
})();
const SR_LIMB = (() => { const b = new MicroVoxelSculptor(); b.fillEllipsoid(0, 0, 0, 3.6, 2.6, 4.2, 0xef4444); return b.buildGeo(0.044); })();

ENEMY_REGISTRY.slime_red = {
  id: 'slime_red',
  label: '紅史萊姆',
  hp: 3, atk: 5, xp: 2, speed: 2.1, flyY: 0, radius: 1.0,
  isUndead: false, canBeGiant: true, hopAnim: true, barCol: '#f43f5e',
  dropsWeapon: ['dagger', 'staff'],
  createMesh() {
    const group = new THREE.Group();
    const m = new THREE.Mesh(SR_BODY, ENEMY_MATS.slimeRed); m.castShadow = true; group.add(m);
    const armL = new THREE.Mesh(SR_LIMB, ENEMY_MATS.slimeRed); armL.position.set(-0.66, 0.46, 0.16); group.add(armL);
    const armR = new THREE.Mesh(SR_LIMB, ENEMY_MATS.slimeRed); armR.position.set( 0.66, 0.46, 0.16); group.add(armR);
    const legL = new THREE.Mesh(SR_LIMB, ENEMY_MATS.slimeRed); legL.position.set(-0.34, 0.12, 0.14); group.add(legL);
    const legR = new THREE.Mesh(SR_LIMB, ENEMY_MATS.slimeRed); legR.position.set( 0.34, 0.12, 0.14); group.add(legR);
    return { group, armL, armR, legL, legR };
  },
};

// === 06 墳場殭屍 高密度微體素精雕版（真實肩/肘/腕/胯/膝/踝關節＋破損盔甲＋發光死靈眼！） ===


const Z_COL = { skin: 0x65a30d, skinDk: 0x3f6212, shirt: 0x0f766e, armor: 0x475569, pants: 0x1e3a5f, boot: 0x1e293b, eye: 0xf43f5e, mouth: 0x3b0764 };
const SZ = 0.036;

const Z_TORSO = (() => {
  const b = new MicroVoxelSculptor();
  b.fillCapsule(0, 0, 0, 0, 14, 0, 5.2, 6.4, (x, y, z) => (y > 5 && y < 12 && z > 1 ? Z_COL.armor : Z_COL.shirt));
  return b.buildGeo(SZ);
})();
const Z_HEAD = (() => {
  const b = new MicroVoxelSculptor();
  b.fillEllipsoid(0, 5.5, 0, 6.2, 6.4, 6.2, (x, y, z) => (y < 2 && z > 3 ? Z_COL.mouth : (y > 9 ? Z_COL.skinDk : Z_COL.skin)));
  for (const s of [-1, 1]) b.fillBox(s * 2.0, 6.0, 5.5, s * 3.8, 7.2, 6.4, Z_COL.eye);
  return b.buildGeo(SZ);
})();
const Z_UARM = (() => { const b = new MicroVoxelSculptor(); b.fillCapsule(0, 0, 0, 0, -7, 0, 2.2, 1.9, Z_COL.skin); return b.buildGeo(SZ); })();
const Z_FARM = (() => { const b = new MicroVoxelSculptor(); b.fillCapsule(0, 0, 0, 0, -7.5, 0.5, 1.9, 1.6, Z_COL.skinDk); return b.buildGeo(SZ); })();
const Z_THIGH = (() => { const b = new MicroVoxelSculptor(); b.fillCapsule(0, 0, 0, 0, -8.5, 0, 2.6, 2.2, Z_COL.pants); return b.buildGeo(SZ); })();
const Z_SHIN = (() => { const b = new MicroVoxelSculptor(); b.fillCapsule(0, 0, 0, 0, -8.5, 0, 2.1, 1.9, (x, y) => (y < -5 ? Z_COL.boot : Z_COL.pants)); return b.buildGeo(SZ); })();

ENEMY_REGISTRY.zombie = {
  id: 'zombie',
  label: '墳場殭屍',
  hp: 2, atk: 5, xp: 5, speed: 2.5, flyY: 0, radius: 1.0,
  isUndead: true, canBeGiant: true, hopAnim: false, barCol: '#a855f7',
  createMesh() {
    const group = new THREE.Group();
    const torso = new THREE.Mesh(Z_TORSO, ENEMY_MATS.voxel); torso.position.y = 0.72; torso.castShadow = true; group.add(torso);
    const head = new THREE.Mesh(Z_HEAD, ENEMY_MATS.voxel); head.position.set(0, 1.28, 0.04); head.castShadow = true; group.add(head);
    const makeArm = (s) => {
      const arm = new THREE.Group(); arm.position.set(s * 0.28, 1.18, 0);
      arm.add(new THREE.Mesh(Z_UARM, ENEMY_MATS.voxel));
      const elbow = new THREE.Group(); elbow.position.set(0, -0.26, 0);
      elbow.add(new THREE.Mesh(Z_FARM, ENEMY_MATS.voxel));
      arm.add(elbow); group.add(arm); return { arm, elbow };
    };
    const makeLeg = (s) => {
      const leg = new THREE.Group(); leg.position.set(s * 0.14, 0.70, 0);
      leg.add(new THREE.Mesh(Z_THIGH, ENEMY_MATS.voxel));
      const knee = new THREE.Group(); knee.position.set(0, -0.32, 0);
      knee.add(new THREE.Mesh(Z_SHIN, ENEMY_MATS.voxel));
      leg.add(knee); group.add(leg); return { leg, knee };
    };
    const aL = makeArm(-1), aR = makeArm(1), lL = makeLeg(-1), lR = makeLeg(1);
    return { group, armL: aL.arm, elbowL: aL.elbow, armR: aR.arm, elbowR: aR.elbow, legL: lL.leg, kneeL: lL.knee, legR: lR.leg, kneeR: lR.knee };
  },
};

// === 07 墳場骷髏 高密度微體素精雕版（真實肋骨胸腔、肩肘腕骨節、胯膝踝腿骨＋騎士骨劍與圓盾！） ===


const K_COL = { bone: 0xf1f5f9, boneSh: 0xcbd5e1, eye: 0x0f172a, steel: 0x94a3b8, gold: 0xd97706, shield: 0x334155 };
const SK = 0.036;

const K_TORSO = (() => {
  const b = new MicroVoxelSculptor();
  b.fillCapsule(0, 0, -1, 0, 14, -1, 1.8, 1.8, K_COL.boneSh); // Spine
  for (const ry of [5, 8, 11]) b.fillEllipsoid(0, ry, 0, 5.4, 1.0, 3.6, K_COL.bone); // Sculpted ribs!
  b.fillEllipsoid(0, 1, 0, 4.6, 2.2, 3.2, K_COL.boneSh); // Pelvis
  return b.buildGeo(SK);
})();
const K_HEAD = (() => {
  const b = new MicroVoxelSculptor();
  b.fillEllipsoid(0, 6.0, 0, 5.8, 5.8, 5.8, K_COL.bone);
  b.fillBox(-3, 0, 1, 3, 3, 5, K_COL.boneSh); // Jaw
  for (const s of [-1, 1]) b.fillBox(s * 1.8, 5.5, 5.0, s * 3.8, 7.2, 6.2, K_COL.eye);
  return b.buildGeo(SK);
})();
const K_BONE_SEG = (() => { const b = new MicroVoxelSculptor(); b.fillCapsule(0, 0, 0, 0, -8.0, 0, 1.4, 1.3, K_COL.bone); b.fillEllipsoid(0, 0, 0, 1.9, 1.6, 1.9, K_COL.boneSh); return b.buildGeo(SK); })();
const K_SWORD = (() => {
  const b = new MicroVoxelSculptor();
  b.fillCapsule(0, -2, 0, 0, 18, 0, 1.2, 0.4, K_COL.steel);
  b.fillBox(-3.5, 2, -0.8, 3.5, 3, 0.8, K_COL.gold);
  return b.buildGeo(SK);
})();
const K_SHIELD = (() => {
  const b = new MicroVoxelSculptor();
  b.fillEllipsoid(0, 0, 0, 5.5, 6.2, 1.2, (x, y) => (Math.hypot(x, y) > 4.4 ? K_COL.gold : K_COL.shield));
  return b.buildGeo(SK);
})();

ENEMY_REGISTRY.skeleton = {
  id: 'skeleton',
  label: '墳場骷髏',
  hp: 2, atk: 5, xp: 5, speed: 2.6, flyY: 0, radius: 1.0,
  isUndead: true, canBeGiant: true, hopAnim: false, barCol: '#e2e8f0',
  createMesh() {
    const group = new THREE.Group();
    const torso = new THREE.Mesh(K_TORSO, ENEMY_MATS.voxel); torso.position.y = 0.72; torso.castShadow = true; group.add(torso);
    const head = new THREE.Mesh(K_HEAD, ENEMY_MATS.voxel); head.position.set(0, 1.28, 0); head.castShadow = true; group.add(head);
    const makeArm = (s) => {
      const arm = new THREE.Group(); arm.position.set(s * 0.25, 1.18, 0);
      arm.add(new THREE.Mesh(K_BONE_SEG, ENEMY_MATS.voxel));
      const elbow = new THREE.Group(); elbow.position.set(0, -0.28, 0);
      elbow.add(new THREE.Mesh(K_BONE_SEG, ENEMY_MATS.voxel));
      if (s > 0) { const sw = new THREE.Mesh(K_SWORD, ENEMY_MATS.metal); sw.position.set(0, -0.28, 0.04); sw.rotation.x = 1.2; elbow.add(sw); }
      else { const sh = new THREE.Mesh(K_SHIELD, ENEMY_MATS.metal); sh.position.set(-0.08, -0.22, 0.08); elbow.add(sh); }
      arm.add(elbow); group.add(arm); return { arm, elbow };
    };
    const makeLeg = (s) => {
      const leg = new THREE.Group(); leg.position.set(s * 0.14, 0.70, 0);
      leg.add(new THREE.Mesh(K_BONE_SEG, ENEMY_MATS.voxel));
      const knee = new THREE.Group(); knee.position.set(0, -0.30, 0);
      knee.add(new THREE.Mesh(K_BONE_SEG, ENEMY_MATS.voxel));
      leg.add(knee); group.add(leg); return { leg, knee };
    };
    const aL = makeArm(-1), aR = makeArm(1), lL = makeLeg(-1), lR = makeLeg(1);
    return { group, armL: aL.arm, elbowL: aL.elbow, armR: aR.arm, elbowR: aR.elbow, legL: lL.leg, kneeL: lL.knee, legR: lR.leg, kneeR: lR.knee };
  },
};

    return ENEMY_REGISTRY;
  })();
})(window);
