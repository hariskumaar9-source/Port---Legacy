import fs from 'node:fs';
import path from 'node:path';
import * as THREE from '../artifacts/haris-portfolio/node_modules/three/build/three.module.js';

/**
 * Pure-Node glTF 2.0 Binary (.glb) serializer for Three.js Object3D hierarchies.
 */
function exportObjectToGlb(root) {
  root.updateMatrixWorld(true);

  const nodes = [];
  const meshes = [];
  const materials = [];
  const matMap = new Map();
  const accessors = [];
  const bufferViews = [];
  const chunks = [];
  let byteOffset = 0;

  const align4 = (n) => (n + 3) & ~3;

  function pushBuffer(typedArray, target) {
    const raw = Buffer.from(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
    const paddedLen = align4(raw.length);
    const padded = Buffer.alloc(paddedLen);
    raw.copy(padded);
    chunks.push(padded);
    const bvIdx = bufferViews.length;
    const bv = { buffer: 0, byteOffset, byteLength: raw.length };
    if (target) bv.target = target;
    bufferViews.push(bv);
    byteOffset += paddedLen;
    return bvIdx;
  }

  function getMatIndex(mat) {
    if (matMap.has(mat)) return matMap.get(mat);
    const idx = materials.length;
    matMap.set(mat, idx);
    const c = mat.color;
    const gltfMat = {
      name: mat.name || `Mat_${idx}`,
      pbrMetallicRoughness: {
        baseColorFactor: [c.r, c.g, c.b, mat.opacity ?? 1.0],
        metallicFactor: mat.metalness ?? 0.0,
        roughnessFactor: mat.roughness ?? 0.5,
      },
    };
    if (mat.transparent) gltfMat.alphaMode = 'BLEND';
    if (mat.emissive && mat.emissiveIntensity > 0) {
      const e = mat.emissive;
      gltfMat.emissiveFactor = [
        e.r * mat.emissiveIntensity,
        e.g * mat.emissiveIntensity,
        e.b * mat.emissiveIntensity,
      ];
    }
    materials.push(gltfMat);
    return idx;
  }

  function addMesh(meshObj) {
    const geom = meshObj.geometry;
    if (!geom.attributes.normal) geom.computeVertexNormals();
    const pos = geom.attributes.position;
    const norm = geom.attributes.normal;
    const index = geom.index;

    const posArr = new Float32Array(pos.array);
    const normArr = new Float32Array(norm.array);

    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < pos.count; i++) {
      const x = posArr[i * 3];
      const y = posArr[i * 3 + 1];
      const z = posArr[i * 3 + 2];
      if (x < min[0]) min[0] = x;
      if (y < min[1]) min[1] = y;
      if (z < min[2]) min[2] = z;
      if (x > max[0]) max[0] = x;
      if (y > max[1]) max[1] = y;
      if (z > max[2]) max[2] = z;
    }

    const posBv = pushBuffer(posArr, 34962);
    const posAcc = accessors.length;
    accessors.push({ bufferView: posBv, componentType: 5126, count: pos.count, type: 'VEC3', min, max });

    const normBv = pushBuffer(normArr, 34962);
    const normAcc = accessors.length;
    accessors.push({ bufferView: normBv, componentType: 5126, count: norm.count, type: 'VEC3' });

    const primitive = {
      attributes: { POSITION: posAcc, NORMAL: normAcc },
      material: getMatIndex(meshObj.material),
    };

    if (index) {
      const use32 = pos.count > 65535;
      const idxArr = use32 ? new Uint32Array(index.array) : new Uint16Array(index.array);
      const idxBv = pushBuffer(idxArr, 34963);
      const idxAcc = accessors.length;
      accessors.push({
        bufferView: idxBv,
        componentType: use32 ? 5125 : 5123,
        count: index.count,
        type: 'SCALAR',
      });
      primitive.indices = idxAcc;
    }

    const meshIdx = meshes.length;
    meshes.push({ primitives: [primitive] });
    return meshIdx;
  }

  function visit(obj) {
    const nodeIdx = nodes.length;
    const node = {};
    if (obj.name) node.name = obj.name;
    const p = obj.position;
    const q = obj.quaternion;
    const s = obj.scale;
    if (p.x !== 0 || p.y !== 0 || p.z !== 0) node.translation = [p.x, p.y, p.z];
    if (q.x !== 0 || q.y !== 0 || q.z !== 0 || q.w !== 1) node.rotation = [q.x, q.y, q.z, q.w];
    if (s.x !== 1 || s.y !== 1 || s.z !== 1) node.scale = [s.x, s.y, s.z];
    nodes.push(node);

    if (obj.isMesh) node.mesh = addMesh(obj);
    if (obj.children && obj.children.length > 0) {
      node.children = obj.children.map((ch) => visit(ch));
    }
    return nodeIdx;
  }

  const rootIdx = visit(root);
  const binBuf = Buffer.concat(chunks);

  const gltf = {
    asset: { version: '2.0', generator: 'HarisOS Advanced GLB Sculptor' },
    scene: 0,
    scenes: [{ nodes: [rootIdx] }],
    nodes,
    meshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength: binBuf.length }],
  };

  const jsonRaw = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonPaddedLen = align4(jsonRaw.length);
  const jsonChunk = Buffer.alloc(jsonPaddedLen, 0x20);
  jsonRaw.copy(jsonChunk);

  const totalLen = 12 + 8 + jsonChunk.length + 8 + binBuf.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonChunk.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4);

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binBuf.length, 0);
  binHeader.writeUInt32LE(0x004e4942, 4);

  return Buffer.concat([header, jsonHeader, jsonChunk, binHeader, binBuf]);
}

function saveGlb(filename, root) {
  const outPath = path.resolve('artifacts/haris-portfolio/public/models', filename);
  const glb = exportObjectToGlb(root);
  fs.writeFileSync(outPath, glb);
  console.log(`Generated ${filename} (${(glb.length / 1024).toFixed(1)} KiB)`);
}

// Deterministic PRNG so sculptures are reproducible
function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 1. Stylized Gnarled Sakura Tree (Curving trunk, 5 sweeping limbs, 3-tier blossom clouds)
function buildSakuraTree() {
  const root = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: 0x272a33, roughness: 0.45, metalness: 0.1 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x2a1d17, roughness: 0.92 });
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x3b2218, roughness: 0.88 });
  const blossomMats = [
    new THREE.MeshStandardMaterial({ color: 0xdb2777, emissive: 0x831843, emissiveIntensity: 0.18, roughness: 0.68 }), // inner shadow
    new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0x9d174d, emissiveIntensity: 0.22, roughness: 0.62 }), // mid pink
    new THREE.MeshStandardMaterial({ color: 0xf9a8d4, emissive: 0xbe185d, emissiveIntensity: 0.2, roughness: 0.58 }),  // bubblegum
    new THREE.MeshStandardMaterial({ color: 0xfce7f3, emissive: 0xf472b6, emissiveIntensity: 0.22, roughness: 0.52 }), // sunlit highlight
  ];

  // Ceramic pot + flared rim + moss/soil mound
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.34, 28), potMat);
  pot.position.y = 0.17;
  const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 12, 28), potMat);
  potRim.rotation.x = Math.PI / 2;
  potRim.position.y = 0.34;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 24), soilMat);
  soil.position.y = 0.33;
  root.add(pot, potRim, soil);

  // Flared root buttresses
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const rCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.42, 0),
      new THREE.Vector3(Math.cos(a) * 0.07, 0.37, Math.sin(a) * 0.07),
      new THREE.Vector3(Math.cos(a) * 0.14, 0.34, Math.sin(a) * 0.14),
    ]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(rCurve, 10, 0.032, 10, false), barkMat));
  }

  // Gnarled S-curved main trunk
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.33, 0),
    new THREE.Vector3(-0.04, 0.62, 0.03),
    new THREE.Vector3(0.06, 0.96, -0.04),
    new THREE.Vector3(-0.02, 1.24, 0.02),
  ]);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 24, 0.056, 14, false), barkMat));

  // Sweeping gnarled limbs + canopy anchors
  const limbs = [
    [new THREE.Vector3(0.02, 1.08, -0.02), new THREE.Vector3(-0.22, 1.28, -0.10), new THREE.Vector3(-0.46, 1.44, -0.14)],
    [new THREE.Vector3(0.01, 1.12, 0.01), new THREE.Vector3(0.24, 1.32, 0.12), new THREE.Vector3(0.48, 1.48, 0.16)],
    [new THREE.Vector3(-0.01, 1.18, 0.02), new THREE.Vector3(-0.10, 1.38, 0.24), new THREE.Vector3(-0.16, 1.54, 0.42)],
    [new THREE.Vector3(0.01, 1.16, -0.01), new THREE.Vector3(0.14, 1.36, -0.22), new THREE.Vector3(0.22, 1.52, -0.40)],
    [new THREE.Vector3(-0.02, 1.22, 0.02), new THREE.Vector3(0.04, 1.48, 0.04), new THREE.Vector3(0.02, 1.68, -0.02)],
  ];

  const rand = mulberry32(2026);
  const canopyCenters = [];
  for (const pts of limbs) {
    const bCurve = new THREE.CatmullRomCurve3(pts);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(bCurve, 16, 0.026, 10, false), barkMat));
    canopyCenters.push(pts[1].clone().lerp(pts[2], 0.55));
    canopyCenters.push(pts[2].clone());

    // Secondary twig fork
    const tip = pts[2];
    const twigEnd = new THREE.Vector3(
      tip.x + (rand() - 0.5) * 0.24,
      tip.y + 0.12 + rand() * 0.1,
      tip.z + (rand() - 0.5) * 0.24
    );
    const twCurve = new THREE.CatmullRomCurve3([pts[1], tip, twigEnd]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(twCurve, 10, 0.014, 8, false), barkMat));
    canopyCenters.push(twigEnd);
  }

  // 3-tier layered sakura blossom cloud clusters
  for (let i = 0; i < 96; i++) {
    const center = canopyCenters[i % canopyCenters.length];
    const ox = center.x + (rand() - 0.5) * 0.30;
    const oy = center.y + (rand() - 0.4) * 0.22;
    const oz = center.z + (rand() - 0.5) * 0.30;
    const r = 0.052 + rand() * 0.068;
    // Higher puffs get brighter sunlit pink; lower/inner get deeper shadow pink
    const tier = oy > 1.62 ? 3 : oy > 1.52 ? 2 : oy > 1.42 ? 1 : 0;
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), blossomMats[tier]);
    puff.scale.set(0.95 + rand() * 0.35, 0.65 + rand() * 0.25, 0.95 + rand() * 0.35);
    puff.position.set(ox, oy, oz);
    root.add(puff);
  }

  saveGlb('sakura_tree.glb', root);
}

// 2. Sony Walkman TPS-L2 (Metallic blue + brushed silver, cassette window, orange buttons, A/B jacks)
function buildWalkman() {
  const root = new THREE.Group();
  const blueMetal = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.72, roughness: 0.26 });
  const silverMetal = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.22 });
  const darkWindow = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.2 });
  const orangeBtn = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.36 });
  const whiteSpool = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 });

  // Main blue chassis + silver side frame
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.185, 0.044), blueMetal);
  const silverTrim = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.187, 0.046), silverMetal);
  silverTrim.position.x = -0.053;
  root.add(body, silverTrim);

  // Cassette viewing window + visible spools
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.105, 0.006), silverMetal);
  winFrame.position.set(0.022, 0.01, 0.022);
  const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.094, 0.006), darkWindow);
  winGlass.position.set(0.022, 0.01, 0.024);
  root.add(winFrame, winGlass);

  for (const sy of [-0.016, 0.036]) {
    const tapeReel = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.006, 18), tapeMat);
    tapeReel.rotation.x = Math.PI / 2;
    tapeReel.position.set(0.022, sy, 0.026);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.007, 12), whiteSpool);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(0.022, sy, 0.0265);
    root.add(tapeReel, hub);
  }

  // Iconic orange mechanical buttons (Play, Stop, FF, REW + Hotline)
  [-0.05, -0.02, 0.01, 0.04].forEach((by) => {
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.022, 0.016), orangeBtn);
    btn.position.set(-0.075, by, 0.004);
    root.add(btn);
  });
  const hotline = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.012, 16), orangeBtn);
  hotline.rotation.z = Math.PI / 2;
  hotline.position.set(0.074, 0.055, 0.004);
  root.add(hotline);

  // Top A/B headphone jacks + plugged-in retro orange-foam headphones
  for (const jx of [-0.022, 0.012]) {
    const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.008, 12), silverMetal);
    jack.position.set(jx, 0.095, 0);
    root.add(jack);
  }
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.022, 0.10, 0),
    new THREE.Vector3(-0.04, 0.14, 0.02),
    new THREE.Vector3(-0.11, 0.06, 0.04),
    new THREE.Vector3(-0.14, -0.06, 0.02),
  ]);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 16, 0.003, 6, false), tapeMat));
  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.004, 8, 24, Math.PI), silverMetal);
  headband.position.set(-0.14, -0.02, 0.02);
  headband.rotation.y = Math.PI / 2;
  root.add(headband);
  for (const ez of [-0.045, 0.085]) {
    const foam = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 16), orangeBtn);
    foam.rotation.x = Math.PI / 2;
    foam.position.set(-0.14, -0.055, ez);
    root.add(foam);
  }

  saveGlb('walkman.glb', root);
}

// 3. Classic VHS / VCR Tape (Ribbed grip sides, hinged dust flap, twin geared reel windows, spine & face labels)
function buildVcrTape() {
  const root = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x16171c, roughness: 0.44 });
  const flapMat = new THREE.MeshStandardMaterial({ color: 0x24262e, roughness: 0.36 });
  const labelMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.65 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.45 });
  const blueStripeMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 });
  const spoolMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const tapeRingMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.5 });
  const windowMat = new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.12, metalness: 0.15 });

  const shell = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.036), shellMat);
  const dustFlap = new THREE.Mesh(new THREE.BoxGeometry(0.218, 0.024, 0.039), flapMat);
  dustFlap.position.y = 0.056;
  root.add(shell, dustFlap);

  // Side grip ribs
  for (const sx of [-0.111, 0.111]) {
    for (let r = -2; r <= 2; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.008, 0.032), flapMat);
      rib.position.set(sx, r * 0.016 - 0.01, 0);
      root.add(rib);
    }
  }

  // Twin reel windows with dark magnetic tape rings & white gear hubs (strict Z separation, zero Z-fighting)
  for (const sx of [-0.058, 0.058]) {
    const win = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.004, 24), windowMat);
    win.rotation.x = Math.PI / 2;
    win.position.set(sx, -0.006, 0.0195);
    const tapeRing = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.004, 22), tapeRingMat);
    tapeRing.rotation.x = Math.PI / 2;
    tapeRing.position.set(sx, -0.006, 0.0218);
    const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.004, 16), spoolMat);
    spool.rotation.x = Math.PI / 2;
    spool.position.set(sx, -0.006, 0.024);
    root.add(win, tapeRing, spool);
  }

  // Printed face & spine label with retro color bars (narrowed to clear reel windows & offset cleanly along Z)
  const faceLabel = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.076, 0.003), labelMat);
  faceLabel.position.set(0, -0.008, 0.0205);
  const labelStripe1 = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.012, 0.003), accentMat);
  labelStripe1.position.set(0, 0.021, 0.023);
  const labelStripe2 = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.007, 0.003), blueStripeMat);
  labelStripe2.position.set(0, 0.010, 0.023);
  const spineLabel = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.003, 0.024), labelMat);
  spineLabel.position.set(0, -0.067, 0);
  root.add(faceLabel, labelStripe1, labelStripe2, spineLabel);

  saveGlb('vcr_tape.glb', root);
}

// 4. Retro Audio Cassette Tape (Corner screws, trapezoid head bridge, toothed hubs, retro stripes)
function buildCassetteTape() {
  const root = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x1b1e26, roughness: 0.42 });
  const labelCream = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 });
  const labelOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
  const windowMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.15 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
  const screwMat = new THREE.MeshStandardMaterial({ color: 0xa1a1aa, metalness: 0.8, roughness: 0.25 });

  const shell = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.098, 0.022), shellMat);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.022, 0.026), shellMat);
  bridge.position.y = -0.04;
  root.add(shell, bridge);

  // 4 corner screws
  for (const [sx, sy] of [
    [-0.07, 0.042],
    [0.07, 0.042],
    [-0.07, -0.042],
    [0.07, -0.042],
  ]) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.023, 8), screwMat);
    screw.rotation.x = Math.PI / 2;
    screw.position.set(sx, sy, 0);
    root.add(screw);
  }

  const label = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.056, 0.004), labelCream);
  label.position.set(0, 0.01, 0.011);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.012, 0.005), labelOrange);
  stripe.position.set(0, 0.032, 0.0115);
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.024, 0.006), windowMat);
  win.position.set(0, 0.008, 0.012);
  root.add(label, stripe, win);

  for (const hx of [-0.024, 0.024]) {
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.007, 16), hubMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(hx, 0.008, 0.013);
    root.add(hub);
  }

  saveGlb('cassette_tape.glb', root);
}

// 5. Portable CD Player (Sony Discman) + Standalone Iridescent CD Disc Beside It
function buildCdPlayer() {
  const root = new THREE.Group();
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.78, roughness: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.42 });
  const cdMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, metalness: 0.92, roughness: 0.12 });
  const cdRainbowMat = new THREE.MeshStandardMaterial({ color: 0xf0abfc, metalness: 0.9, roughness: 0.15 });
  const lcdMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.25 });
  const btnMat = new THREE.MeshStandardMaterial({ color: 0xd8ee57, roughness: 0.35 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.102, 0.032, 32), darkMat);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.09, 0.012, 32), silverMat);
  lid.position.y = 0.018;
  const cdDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.004, 28), cdMat);
  cdDisc.position.y = 0.024;
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.007, 16), darkMat);
  spindle.position.y = 0.025;
  const frontLip = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.024, 0.042), silverMat);
  frontLip.position.set(0, -0.002, 0.088);
  const lcd = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.006, 0.016), lcdMat);
  lcd.position.set(-0.022, 0.011, 0.095);
  for (let b = 0; b < 3; b++) {
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.01), btnMat);
    btn.position.set(0.015 + b * 0.016, 0.011, 0.095);
    root.add(btn);
  }
  root.add(base, lid, cdDisc, spindle, frontLip, lcd);

  // Standalone glossy CD disc resting beside the player
  const looseCd = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.003, 32), cdMat);
  looseCd.position.set(0.135, -0.012, 0.03);
  const looseCdRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 6, 28), cdRainbowMat);
  looseCdRing.rotation.x = Math.PI / 2;
  looseCdRing.scale.z = 0.15;
  looseCdRing.position.set(0.135, -0.01, 0.03);
  const looseHole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 16), darkMat);
  looseHole.position.set(0.135, -0.0115, 0.03);
  root.add(looseCd, looseCdRing, looseHole);

  saveGlb('cd_player.glb', root);
}

// 6. Classic Game Boy DMG-01
function buildGameBoy() {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd6d3cd, roughness: 0.52 });
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.4 });
  const lcdMat = new THREE.MeshStandardMaterial({ color: 0x84a94c, roughness: 0.32 });
  const dpadMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45 });
  const magentaMat = new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.35 });
  const ledMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.8 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.19, 0.036), bodyMat);
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.078, 0.006), bezelMat);
  bezel.position.set(0, 0.042, 0.018);
  const lcd = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.056, 0.007), lcdMat);
  lcd.position.set(0.003, 0.042, 0.019);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 10, 10), ledMat);
  led.position.set(-0.039, 0.046, 0.021);
  root.add(body, bezel, lcd, led);

  // D-Pad
  const dpadH = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.011, 0.008), dpadMat);
  dpadH.position.set(-0.03, -0.028, 0.02);
  const dpadV = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.032, 0.008), dpadMat);
  dpadV.position.set(-0.03, -0.028, 0.02);
  root.add(dpadH, dpadV);

  // A/B Magenta Buttons
  const btnB = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.008, 16), magentaMat);
  btnB.rotation.x = Math.PI / 2;
  btnB.position.set(0.022, -0.034, 0.02);
  const btnA = btnB.clone();
  btnA.position.set(0.041, -0.022, 0.02);
  root.add(btnB, btnA);

  // Start/Select pills
  for (const sx of [-0.014, 0.006]) {
    const pill = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.005, 0.006), bezelMat);
    pill.rotation.z = 0.45;
    pill.position.set(sx, -0.066, 0.019);
    root.add(pill);
  }

  saveGlb('game_boy.glb', root);
}

// 7. Retro 8MB Memory Card
function buildMemoryCard() {
  const root = new THREE.Group();
  const cardMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42 });
  const labelMat = new THREE.MeshStandardMaterial({ color: 0xd8ee57, roughness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.25 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.112, 0.016), cardMat);
  const ridgeTop = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.018, 0.019), cardMat);
  ridgeTop.position.y = 0.042;
  const label = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.054, 0.004), labelMat);
  label.position.set(0, -0.002, 0.0085);
  const pins = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.008, 0.012), goldMat);
  pins.position.y = -0.056;
  root.add(body, ridgeTop, label, pins);

  saveGlb('memory_card.glb', root);
}

// 8. Modern Upholstered Studio Bed with Real Pinched/Puffed Pillows & Folded Duvet
function makePillowGeometry(w, h, d) {
  const geo = new THREE.BoxGeometry(w, h, d, 24, 12, 18);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = x / (w * 0.5); // -1..1
    const ny = y / (h * 0.5); // -1..1
    const nz = z / (d * 0.5); // -1..1

    // Pinch perimeter seam smoothly & puff center + corners like a real stuffed pillow
    const edgeFalloff = Math.max(0, 1 - nx * nx) * Math.max(0, 1 - nz * nz);
    const cornerFlare = 1 + 0.08 * (nx * nx) * (nz * nz);
    const yScale = 0.22 + 0.95 * Math.pow(edgeFalloff, 0.55);

    pos.setXYZ(
      i,
      x * cornerFlare,
      y * yScale,
      z * cornerFlare
    );
  }
  geo.computeVertexNormals();
  return geo;
}

// 8. Queen-Size Studio Bed Frame with Recessed Waterbed Basin & Pinched Pillows (1.62m x 2.12m frame, 1.52m x 2.03m mattress)
function buildStudioBed() {
  const root = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.56 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.38, metalness: 0.08 });
  const linerMat = new THREE.MeshStandardMaterial({ color: 0x062033, roughness: 0.25, metalness: 0.15 });
  const headboardMat = new THREE.MeshStandardMaterial({ color: 0x262b36, roughness: 0.85 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.74 });
  const accentPillowMat = new THREE.MeshStandardMaterial({ color: 0xd8ee57, roughness: 0.72 });

  // 6 sturdy tapered wooden legs (Queen waterbed support)
  for (const [lx, lz] of [
    [-0.72, -0.96],
    [0.72, -0.96],
    [-0.72, 0],
    [0.72, 0],
    [-0.72, 0.96],
    [0.72, 0.96],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.022, 0.16, 14), woodMat);
    leg.position.set(lx, 0.08, lz);
    root.add(leg);
  }

  // Queen platform wood base (1.62m x 2.12m)
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 2.12), woodMat);
  frame.position.y = 0.22;
  root.add(frame);

  // Recessed dark waterbed basin floor
  const basinFloor = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.06, 2.02), linerMat);
  basinFloor.position.set(0, 0.31, 0.02);
  root.add(basinFloor);

  // 4 padded vinyl perimeter waterbed rails containing the live animated liquid mattress
  const sideRailGeo = new THREE.BoxGeometry(0.06, 0.15, 2.12);
  const footRail = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.15, 0.06), railMat);
  footRail.position.set(0, 0.365, 1.03);
  const headRail = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.15, 0.06), railMat);
  headRail.position.set(0, 0.365, -0.99);
  const leftRail = new THREE.Mesh(sideRailGeo, railMat);
  leftRail.position.set(-0.78, 0.365, 0.02);
  const rightRail = new THREE.Mesh(sideRailGeo, railMat);
  rightRail.position.set(0.78, 0.365, 0.02);
  root.add(footRail, headRail, leftRail, rightRail);

  // Wide Queen upholstered headboard with 9 vertical channel tufts
  const hbFrame = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.90, 0.09), woodMat);
  hbFrame.position.set(0, 0.60, -1.03);
  root.add(hbFrame);
  for (let t = -4; t <= 4; t++) {
    const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.66, 8, 14), headboardMat);
    tuft.position.set(t * 0.172, 0.63, -0.97);
    root.add(tuft);
  }

  // Two Queen pinched/puffed sleeping pillows resting cleanly against the headboard
  const pillowGeo = makePillowGeometry(0.60, 0.16, 0.36);
  for (const px of [-0.36, 0.36]) {
    const p = new THREE.Mesh(pillowGeo, pillowMat);
    p.position.set(px, 0.52, -0.74);
    p.rotation.x = 0.30;
    p.rotation.y = px < 0 ? 0.06 : -0.06;
    root.add(p);
  }

  // Accent throw pillow in front
  const throwGeo = makePillowGeometry(0.40, 0.13, 0.27);
  const throwPillow = new THREE.Mesh(throwGeo, accentPillowMat);
  throwPillow.position.set(0, 0.53, -0.55);
  throwPillow.rotation.x = 0.44;
  throwPillow.rotation.z = -0.04;
  root.add(throwPillow);

  saveGlb('studio_bed.glb', root);
}

// 9. Spacious 3-Seater Tufted Cushion Sofa (2.38m L x 1.06m D) with Pinched Cushions, Pillows & Folded Blanket
function buildCushionSofa() {
  const root = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.55 });
  const fabricMat = new THREE.MeshStandardMaterial({ color: 0x262b36, roughness: 0.84 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
  const limePillowMat = new THREE.MeshStandardMaterial({ color: 0xd8ee57, roughness: 0.72 });
  const creamPillowMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.76 });
  const blanketMat = new THREE.MeshStandardMaterial({ color: 0xe7e1d6, roughness: 0.88 });
  const blanketStripeMat = new THREE.MeshStandardMaterial({ color: 0xe97857, roughness: 0.84 });

  // 6 tapered wooden legs for extra-wide 3-seater stability
  for (const [lx, lz] of [
    [-1.08, -0.45],
    [0, -0.45],
    [1.08, -0.45],
    [-1.08, 0.45],
    [0, 0.45],
    [1.08, 0.45],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.02, 0.14, 12), woodMat);
    leg.position.set(lx, 0.07, lz);
    root.add(leg);
  }

  // Wide & deep wood base apron + upholstered deck (2.38m x 1.06m)
  const apron = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.085, 1.06), woodMat);
  apron.position.y = 0.175;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.125, 1.02), fabricMat);
  deck.position.y = 0.255;
  root.add(apron, deck);

  // Rounded padded armrests (left & right — offset depth prevents Z-fighting)
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.44, 1.06), fabricMat);
    arm.position.set(side * 1.09, 0.41, 0);
    const armTop = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.102, 1.068, 18), fabricMat);
    armTop.rotation.x = Math.PI / 2;
    armTop.position.set(side * 1.09, 0.63, 0);
    root.add(arm, armTop);
  }

  // Wide deep back frame
  const backFrame = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.60, 0.18), fabricMat);
  backFrame.position.set(0, 0.54, -0.44);
  root.add(backFrame);

  // Three deep pinched/puffed seat cushions + three backrest cushions
  const seatGeo = makePillowGeometry(0.65, 0.16, 0.84);
  const backGeo = makePillowGeometry(0.64, 0.40, 0.20);
  for (const cx of [-0.66, 0, 0.66]) {
    const seat = new THREE.Mesh(seatGeo, cushionMat);
    seat.position.set(cx, 0.38, 0.06);
    const back = new THREE.Mesh(backGeo, cushionMat);
    back.position.set(cx, 0.60, -0.25);
    back.rotation.x = -0.16;
    root.add(seat, back);
  }

  // Two cozy accent throw pillows
  const throwGeo = makePillowGeometry(0.36, 0.31, 0.13);
  const p1 = new THREE.Mesh(throwGeo, limePillowMat);
  p1.position.set(-0.78, 0.56, -0.04);
  p1.rotation.set(-0.26, 0.40, 0.12);
  const p2 = new THREE.Mesh(throwGeo, creamPillowMat);
  p2.position.set(0.78, 0.56, -0.04);
  p2.rotation.set(-0.26, -0.36, -0.10);
  root.add(p1, p2);

  // Cozy seamless folded throw blanket draped over the left pillow & completely clearing the front seat cushion
  const blanketGrp = new THREE.Group();
  blanketGrp.position.set(-0.68, 0, 0);

  // Side-profile cloth ribbon (x = local Z, y = world Y) extruded cleanly with zero seam lines or Z-fighting
  const outerPts = [
    new THREE.Vector2(-0.22, 0.70), // tucked behind pillow crest
    new THREE.Vector2(-0.08, 0.74), // smoothly over top of pillow
    new THREE.Vector2(0.06, 0.65),  // descending pillow front face
    new THREE.Vector2(0.18, 0.51),  // landing gently onto seat cushion
    new THREE.Vector2(0.36, 0.495), // lying cleanly above cushion top (0.46)
    new THREE.Vector2(0.49, 0.485), // clearing cushion front lip (0.48)
    new THREE.Vector2(0.525, 0.43), // soft waterfall bend in front of cushion
    new THREE.Vector2(0.525, 0.30), // hanging cleanly down in front
  ];
  const innerPts = [
    new THREE.Vector2(0.495, 0.30),
    new THREE.Vector2(0.495, 0.425),
    new THREE.Vector2(0.47, 0.462),
    new THREE.Vector2(0.355, 0.468),
    new THREE.Vector2(0.17, 0.48),
    new THREE.Vector2(0.04, 0.625),
    new THREE.Vector2(-0.085, 0.712),
    new THREE.Vector2(-0.21, 0.672),
  ];

  const blanketShape = new THREE.Shape();
  blanketShape.moveTo(outerPts[0].x, outerPts[0].y);
  for (let i = 1; i < outerPts.length; i++) blanketShape.lineTo(outerPts[i].x, outerPts[i].y);
  for (let i = 0; i < innerPts.length; i++) blanketShape.lineTo(innerPts[i].x, innerPts[i].y);
  blanketShape.closePath();

  const blanketWidth = 0.40;
  const blanketGeo = new THREE.ExtrudeGeometry(blanketShape, {
    depth: blanketWidth,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 16,
  });
  // Map Shape X (depth along sofa Z) -> +Z, and extrude depth -> sofa X centered at 0
  blanketGeo.translate(0, 0, -blanketWidth / 2);
  blanketGeo.rotateY(-Math.PI / 2);
  const blanketMesh = new THREE.Mesh(blanketGeo, blanketMat);
  blanketGrp.add(blanketMesh);

  // Crisp coral woven accent stripe sitting cleanly outside the front hanging apron (no Z-fighting)
  const frontStripe = new THREE.Mesh(
    new THREE.BoxGeometry(blanketWidth + 0.018, 0.026, 0.010),
    blanketStripeMat
  );
  frontStripe.position.set(0, 0.34, 0.533);
  blanketGrp.add(frontStripe);

  // Secondary woven coral stripe on top seat fold
  const seatStripe = new THREE.Mesh(
    new THREE.BoxGeometry(blanketWidth + 0.018, 0.010, 0.032),
    blanketStripeMat
  );
  seatStripe.position.set(0, 0.506, 0.33);
  blanketGrp.add(seatStripe);

  // Soft folded double-layer cuff tucked neatly on the seat front
  const foldCuff = new THREE.Mesh(new THREE.BoxGeometry(blanketWidth + 0.014, 0.026, 0.16), blanketMat);
  foldCuff.position.set(0, 0.514, 0.25);
  const foldRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, blanketWidth + 0.016, 16), blanketMat);
  foldRoll.rotation.z = Math.PI / 2;
  foldRoll.position.set(0, 0.514, 0.33);
  blanketGrp.add(foldCuff, foldRoll);

  root.add(blanketGrp);

  saveGlb('cushion_sofa.glb', root);
}

// 10. Audiophile In-Ear Monitor (IEM) Earphones with Braided Cable & Gold 3.5mm Jack
function buildIemEarphones() {
  const root = new THREE.Group();
  const resinShellMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.18, metalness: 0.25 });
  const goldFaceMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.65 });
  const copperCableMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.6, roughness: 0.35 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.22 });

  // Left & Right ergonomic IEM shells + gold faceplates + acoustic nozzles + silicone ear tips
  for (const side of [-1, 1]) {
    const earGrp = new THREE.Group();
    earGrp.position.set(side * 0.042, 0.012, -0.02);
    earGrp.rotation.set(0.2, side * 0.35, side * 0.2);

    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.018, 18, 18), resinShellMat);
    shell.scale.set(1.15, 0.95, 0.85);
    const faceplate = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.005, 16), goldFaceMat);
    faceplate.rotation.x = Math.PI / 2;
    faceplate.position.z = 0.013;
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.006, 0.014, 12), metalMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(-side * 0.004, -0.004, -0.016);
    const eartip = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 14, 14), tipMat);
    eartip.scale.set(1, 1, 1.2);
    eartip.position.set(-side * 0.005, -0.005, -0.024);

    // Over-ear memory hook
    const hookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.015, 0),
      new THREE.Vector3(side * 0.012, 0.032, 0.012),
      new THREE.Vector3(side * 0.018, 0.015, 0.035),
      new THREE.Vector3(side * 0.006, -0.008, 0.055),
    ]);
    const hook = new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 14, 0.0028, 8, false), copperCableMat);
    earGrp.add(shell, faceplate, nozzle, eartip, hook);
    root.add(earGrp);
  }

  // Y-Splitter + coiled braided cable + gold 3.5mm TRS plug (non-overlapping joints, zero Z-fighting)
  const splitter = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.018, 12), metalMat);
  splitter.rotation.x = Math.PI / 2;
  splitter.position.set(0, 0.008, 0.038);
  root.add(splitter);

  const mainCableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.008, 0.050),
    new THREE.Vector3(0.024, 0.008, 0.076),
    new THREE.Vector3(-0.018, 0.008, 0.100),
    new THREE.Vector3(0.010, 0.008, 0.122),
  ]);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(mainCableCurve, 22, 0.0026, 8, false), copperCableMat));

  const plugRelief = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0032, 0.008, 10), tipMat);
  plugRelief.rotation.z = Math.PI / 2;
  plugRelief.position.set(0.016, 0.008, 0.122);
  const plugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.018, 14), metalMat);
  plugBody.rotation.z = Math.PI / 2;
  plugBody.position.set(0.030, 0.008, 0.122);
  const plugPin = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.013, 12), goldFaceMat);
  plugPin.rotation.z = Math.PI / 2;
  plugPin.position.set(0.0465, 0.008, 0.122);
  root.add(plugRelief, plugBody, plugPin);

  saveGlb('iem_earphones.glb', root);
}

// 11. 1:18 Scale Ferrari F40 Diecast (Pininfarina Rosso Corsa Side-View Profile + Collector Plinth)
function buildFerrariF40() {
  const root = new THREE.Group();
  const rossoMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.22, metalness: 0.28 });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.52, metalness: 0.15 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.08, metalness: 0.65 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: 0xe4e4e7, metalness: 0.85, roughness: 0.2 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.78 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.65 });
  const fogMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde047, emissiveIntensity: 0.35 });
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x141519, roughness: 0.45 });
  const limeTrimMat = new THREE.MeshStandardMaterial({ color: 0xd8ee57, roughness: 0.35 });

  // Black collector plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.02, 0.36), plinthMat);
  plinth.position.y = 0.01;
  const plinthTrim = new THREE.Mesh(new THREE.BoxGeometry(0.884, 0.005, 0.364), limeTrimMat);
  plinthTrim.position.y = 0.018;
  root.add(plinth, plinthTrim);

  // Pininfarina F40 wedge side profile extruded along Z
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-0.39, 0.055);
  bodyShape.lineTo(-0.37, 0.095); // sharp nose
  bodyShape.lineTo(-0.18, 0.135); // sloping hood
  bodyShape.lineTo(-0.04, 0.198); // windshield rake
  bodyShape.lineTo(0.11, 0.202);  // roof line
  bodyShape.lineTo(0.28, 0.152);  // fastback engine deck
  bodyShape.lineTo(0.39, 0.148);  // rear deck
  bodyShape.lineTo(0.39, 0.055);  // rear fascia
  bodyShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.31,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 3,
  });
  bodyGeo.translate(0, 0, -0.155);
  const bodyMesh = new THREE.Mesh(bodyGeo, rossoMat);
  root.add(bodyMesh);

  // Carbon front splitter, side skirts & rear diffuser
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(0.81, 0.016, 0.34), carbonMat);
  splitter.position.set(0, 0.048, 0);
  const rearGrille = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.068, 0.29), carbonMat);
  rearGrille.position.set(0.398, 0.096, 0);
  root.add(splitter, rearGrille);

  // Smoked wraparound cabin glass + louvered rear engine bay
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.014, 0.255), glassMat);
  windshield.position.set(-0.10, 0.168, 0);
  windshield.rotation.z = 0.42;
  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.052, 0.328), glassMat);
  sideWin.position.set(0.03, 0.162, 0);
  const engineGlass = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.016, 0.22), glassMat);
  engineGlass.position.set(0.205, 0.174, 0);
  engineGlass.rotation.z = -0.26;
  root.add(windshield, sideWin, engineGlass);

  // Twin-turbo V8 red valve covers visible under rear deck
  for (const vz of [-0.045, 0.045]) {
    const v8 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.018, 0.048), tailMat);
    v8.position.set(0.20, 0.16, vz);
    root.add(v8);
  }

  // Iconic NACA air ducts on hood and side doors
  for (const side of [-1, 1]) {
    const sideDuct = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.018), carbonMat);
    sideDuct.position.set(0.09, 0.105, side * 0.165);
    const upperVent = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.016, 0.016), carbonMat);
    upperVent.position.set(0.18, 0.145, side * 0.164);
    root.add(sideDuct, upperVent);
  }
  const hoodDuct = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.012, 0.075), carbonMat);
  hoodDuct.position.set(-0.24, 0.122, 0);
  hoodDuct.rotation.z = 0.2;
  root.add(hoodDuct);

  // Signature tall integrated F40 rear wing
  for (const side of [-1, 1]) {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.11, 0.018), rossoMat);
    pylon.position.set(0.35, 0.195, side * 0.155);
    pylon.rotation.z = -0.22;
    root.add(pylon);
  }
  const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.014, 0.34), rossoMat);
  wingBlade.position.set(0.365, 0.245, 0);
  wingBlade.rotation.z = -0.06;
  root.add(wingBlade);

  // Front fog/headlight lenses + 4 circular F40 taillights + triple center exhaust
  for (const lz of [-0.11, 0.11]) {
    const fog = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.056), fogMat);
    fog.position.set(-0.386, 0.082, lz);
    root.add(fog);
  }
  for (const tz of [-0.115, -0.075, 0.075, 0.115]) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.018, 16), tailMat);
    lamp.rotation.z = Math.PI / 2;
    lamp.position.set(0.402, 0.105, tz);
    root.add(lamp);
  }
  for (const ez of [-0.022, 0, 0.022]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.026, 12), alloyMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0.402, 0.058, ez);
    root.add(pipe);
  }

  // 4 Speedline 5-spoke magnesium alloy wheels + Pirelli tires + red brake calipers
  for (const [wx, wz] of [
    [-0.245, -0.155],
    [-0.245, 0.155],
    [0.245, -0.155],
    [0.245, 0.155],
  ]) {
    const wGrp = new THREE.Group();
    wGrp.position.set(wx, 0.068, wz);

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.044, 24), tireMat);
    tire.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.046, 20), alloyMat);
    rim.rotation.x = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.05, 12), carbonMat);
    hub.rotation.x = Math.PI / 2;
    wGrp.add(tire, rim, hub);

    // 5 star spokes
    for (let sp = 0; sp < 5; sp++) {
      const a = (sp / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.034, 0.048), alloyMat);
      spoke.position.set(Math.sin(a) * 0.016, Math.cos(a) * 0.016, 0);
      spoke.rotation.z = -a;
      wGrp.add(spoke);
    }
    root.add(wGrp);
  }

  saveGlb('ferrari_f40.glb', root);
}

buildSakuraTree();
buildWalkman();
buildVcrTape();
buildCassetteTape();
buildCdPlayer();
buildGameBoy();
buildMemoryCard();
buildStudioBed();
buildCushionSofa();
buildIemEarphones();
buildFerrariF40();
