import fs from 'node:fs';
import path from 'node:path';
import * as THREE from '../artifacts/haris-portfolio/node_modules/three/build/three.module.js';

/**
 * Packs a Three.js Scene containing Virtual Felix into a binary glTF 2.0 (.glb) file
 * with named rig nodes (CatHead, CatEarL, CatEarR, CatLegFL/FR/BL/BR, CatTail)
 * and smooth high-resolution PBR geometry.
 */
function buildFelixScene() {
  const root = new THREE.Group();
  root.name = 'VirtualFelixRoot';

  const blackFur = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.58, metalness: 0.04 });
  const whiteFur = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.64, metalness: 0.02 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.42 });
  const greenEye = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x15803d,
    emissiveIntensity: 0.35,
    roughness: 0.18,
  });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.1 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.38 });
  const bellMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.78, roughness: 0.22 });

  // Seamless sculpted torso + neck + haunches via high-res LatheGeometry (36 segments)
  const torsoPts = [
    new THREE.Vector2(0.001, -0.22),
    new THREE.Vector2(0.065, -0.205),
    new THREE.Vector2(0.098, -0.155),
    new THREE.Vector2(0.108, -0.06),
    new THREE.Vector2(0.104, 0.07),
    new THREE.Vector2(0.114, 0.165),
    new THREE.Vector2(0.088, 0.215),
    new THREE.Vector2(0.001, 0.235),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 36), blackFur);
  torso.rotation.x = Math.PI / 2;
  torso.scale.set(0.96, 1.0, 0.94);
  torso.position.set(0, 0.22, 0);
  root.add(torso);

  // Seamless neck bridge
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.088, 0.12, 28), blackFur);
  neck.position.set(0, 0.275, 0.19);
  neck.rotation.x = 0.42;
  root.add(neck);

  // Tuxedo white chest bib
  const bib = new THREE.Mesh(new THREE.SphereGeometry(0.092, 28, 28), whiteFur);
  bib.scale.set(0.84, 1.08, 0.65);
  bib.position.set(0, 0.205, 0.17);
  root.add(bib);

  // Red collar + gold bell
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.013, 16, 36), collarMat);
  collar.rotation.x = Math.PI / 2.25;
  collar.position.set(0, 0.268, 0.192);
  root.add(collar);

  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.021, 20, 20), bellMat);
  bell.position.set(0, 0.24, 0.268);
  root.add(bell);

  // Named Head Rig
  const catHead = new THREE.Group();
  catHead.name = 'CatHead';
  catHead.position.set(0, 0.338, 0.235);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.12, 36, 36), blackFur);
  skull.scale.set(1.1, 0.96, 0.94);
  catHead.add(skull);

  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.048, 24, 24), whiteFur);
  cheekL.position.set(-0.045, -0.028, 0.068);
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.045;
  catHead.add(cheekL, cheekR);

  const muzL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 20, 20), whiteFur);
  muzL.position.set(-0.019, -0.026, 0.105);
  const muzR = muzL.clone();
  muzR.position.x = 0.019;
  catHead.add(muzL, muzR);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.032, 20, 20), whiteFur);
  chin.position.set(0, -0.052, 0.092);
  catHead.add(chin);

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.004, 12, 24, Math.PI * 0.85), pupilMat);
  smile.rotation.z = Math.PI + 0.24;
  smile.position.set(0, -0.033, 0.114);
  catHead.add(smile);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.014, 18, 18), pinkMat);
  nose.scale.set(1.15, 0.85, 0.85);
  nose.position.set(0, -0.012, 0.12);
  catHead.add(nose);

  // Named Ears
  const earLGroup = new THREE.Group();
  earLGroup.name = 'CatEarL';
  earLGroup.position.set(-0.078, 0.102, -0.005);
  earLGroup.rotation.z = 0.26;
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.088, 24), blackFur);
  const innerEarL = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.052, 18), pinkMat);
  innerEarL.position.set(0.001, -0.004, 0.018);
  earLGroup.add(earL, innerEarL);

  const earRGroup = new THREE.Group();
  earRGroup.name = 'CatEarR';
  earRGroup.position.set(0.078, 0.102, -0.005);
  earRGroup.rotation.z = -0.26;
  const earR = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.088, 24), blackFur);
  const innerEarR = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.052, 18), pinkMat);
  innerEarR.position.set(-0.001, -0.004, 0.018);
  earRGroup.add(earR, innerEarR);
  catHead.add(earLGroup, earRGroup);

  // Expressive Cartoon Felix Eyes
  for (const s of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.029, 24, 24), whiteFur);
    sclera.scale.set(0.92, 1.22, 0.65);
    sclera.position.set(s * 0.044, 0.022, 0.091);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.02, 22, 22), greenEye);
    iris.scale.set(0.92, 1.18, 0.72);
    iris.position.set(s * 0.044, 0.022, 0.101);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 16, 16), pupilMat);
    pupil.scale.set(0.55, 1.28, 0.65);
    pupil.position.set(s * 0.044, 0.022, 0.111);

    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 12, 12), whiteFur);
    spark.position.set(s * 0.044 + 0.006, 0.03, 0.116);

    catHead.add(sclera, iris, pupil, spark);
  }

  // Whiskers
  for (const side of [-1, 1]) {
    [-0.01, -0.022, -0.034].forEach((wy, wi) => {
      const wMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.001, 0.085, 8), whiteFur);
      wMesh.rotation.z = Math.PI / 2 + side * (wi - 1) * 0.12;
      wMesh.position.set(side * 0.068, wy, 0.095);
      catHead.add(wMesh);
    });
  }
  root.add(catHead);

  // 4 Named Leg Rigs with Seamless Spherical Shoulder/Hip Joints & White Tuxedo Paws
  const legSpecs = [
    ['CatLegFL', -0.055, 0.13],
    ['CatLegFR', 0.055, 0.13],
    ['CatLegBL', -0.055, -0.13],
    ['CatLegBR', 0.055, -0.13],
  ];
  for (const [name, lx, lz] of legSpecs) {
    const legGroup = new THREE.Group();
    legGroup.name = name;
    legGroup.position.set(lx, 0.17, lz);

    // Seamless shoulder/hip ball joint embedded inside torso
    const joint = new THREE.Mesh(new THREE.SphereGeometry(0.036, 20, 20), blackFur);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.029, 0.112, 12, 24), blackFur);
    limb.position.y = -0.068;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.033, 20, 20), whiteFur);
    paw.scale.set(1, 0.68, 1.24);
    paw.position.set(0, -0.142, 0.012);

    legGroup.add(joint, limb, paw);
    root.add(legGroup);
  }

  // Smooth S-Curved Tail Pivoting Directly at Base of Spine
  const tailGroup = new THREE.Group();
  tailGroup.name = 'CatTail';
  tailGroup.position.set(0, 0.22, -0.175);
  const tailBase = new THREE.Mesh(new THREE.SphereGeometry(0.032, 18, 18), blackFur);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.09, -0.095),
    new THREE.Vector3(0, 0.20, -0.115),
    new THREE.Vector3(0, 0.27, -0.045),
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 28, 0.026, 18, false), blackFur);
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.028, 18, 18), whiteFur);
  tailTip.position.set(0, 0.27, -0.045);
  tailGroup.add(tailBase, tailMesh, tailTip);
  root.add(tailGroup);

  return root;
}

/**
 * Minimal pure-Node glTF 2.0 Binary (.glb) serializer for a Three.js Object3D tree.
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

  function align4(n) {
    return (n + 3) & ~3;
  }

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
    const pbr = {
      baseColorFactor: [c.r, c.g, c.b, 1.0],
      metallicFactor: mat.metalness ?? 0.0,
      roughnessFactor: mat.roughness ?? 0.5,
    };
    const gltfMat = {
      name: mat.name || `Mat_${idx}`,
      pbrMetallicRoughness: pbr,
    };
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
    let geom = meshObj.geometry;
    if (!geom.attributes.normal) geom.computeVertexNormals();
    const pos = geom.attributes.position;
    const norm = geom.attributes.normal;
    const index = geom.index;

    const posArr = new Float32Array(pos.array);
    const normArr = new Float32Array(norm.array);

    let min = [Infinity, Infinity, Infinity];
    let max = [-Infinity, -Infinity, -Infinity];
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
    accessors.push({
      bufferView: posBv,
      componentType: 5126,
      count: pos.count,
      type: 'VEC3',
      min,
      max,
    });

    const normBv = pushBuffer(normArr, 34962);
    const normAcc = accessors.length;
    accessors.push({
      bufferView: normBv,
      componentType: 5126,
      count: norm.count,
      type: 'VEC3',
    });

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

    if (obj.isMesh) {
      node.mesh = addMesh(obj);
    }

    if (obj.children && obj.children.length > 0) {
      node.children = obj.children.map((ch) => visit(ch));
    }
    return nodeIdx;
  }

  const rootIdx = visit(root);
  const binBuf = Buffer.concat(chunks);

  const gltf = {
    asset: { version: '2.0', generator: 'HarisOS Felix GLB Builder' },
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
  header.writeUInt32LE(0x46546c67, 0); // 'glTF'
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonChunk.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4); // 'JSON'

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binBuf.length, 0);
  binHeader.writeUInt32LE(0x004e4942, 4); // 'BIN\0'

  return Buffer.concat([header, jsonHeader, jsonChunk, binHeader, binBuf]);
}

const scene = buildFelixScene();
const glb = exportObjectToGlb(scene);
const outPath = path.resolve('artifacts/haris-portfolio/public/models/felix_cat.glb');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, glb);
console.log(`Generated ${outPath} (${(glb.length / 1024).toFixed(1)} KiB)`);
