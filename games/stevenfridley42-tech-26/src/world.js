// ワールド：地形・生態系ごとの景色・巣・タコツボ・海面・光・粒子
import {
  THREE, V3, SURFACE, HALF, DAY_LEN, UP, clamp, lerp, smooth, rand, vnoise, fbm, seeded,
  scene, camera, hemi, sun, fogCol, U, addCaustics, P, S, paint,
} from './core.js';

// ================= 地形の高さと生態系 =================
function rockW(x, z) { return smooth(0.55, 0.66, fbm(x * 0.005 - 60, z * 0.005 + 33, 4)); }
export function groundH(x, z) {
  const warp = (fbm(x * 0.003 + 7, z * 0.003 - 3, 3) - 0.5) * 220;
  const dropX = x + warp;
  let h = lerp(-2, -72, smooth(230, 430, dropX));                       // 東は深場へ落ちる
  const plateau = smooth(0.5, 0.66, fbm(x * 0.0035 - 20, z * 0.0035 + 11, 3));
  h += plateau * 17 * (1 - smooth(150, 300, dropX));                     // 浅いサンゴ礁の台地
  h += (fbm(x * 0.012 + 10, z * 0.012 - 4, 4) - 0.5) * 16;               // 丘
  const rk = rockW(x, z);
  h += rk * (1 - Math.abs(vnoise(x * 0.05, z * 0.05) * 2 - 1)) * 6;      // 岩場のごつごつ
  h += (vnoise(x * 0.17, z * 0.17) - 0.5) * 0.7;
  const t = Math.abs((x * 0.6 + z * 0.8) - 140 + Math.sin(x * 0.01) * 40); // 海溝
  h -= Math.max(0, 1 - t / 32) * 22;
  const edge = Math.max(Math.abs(x), Math.abs(z));
  if (edge > 600) h += Math.pow(edge - 600, 1.3) * 1.3;                  // 世界の端は崖
  return Math.min(h, SURFACE - 5);
}
export function biome(x, z, h = groundH(x, z)) {
  const deep = smooth(-28, -55, h);
  const reef = smooth(6, 14, h) * (1 - deep);
  const kelp = smooth(0.55, 0.63, fbm(x * 0.006 + 40, z * 0.006 - 17, 4)) * smooth(-24, -10, h) * (1 - reef * 0.85);
  const rock = rockW(x, z) * (1 - deep * 0.5);
  const grass = smooth(0.5, 0.6, fbm(x * 0.01 + 5, z * 0.01 + 90, 3)) * (1 - kelp) * (1 - rock) * smooth(-18, -6, h) * (1 - reef * 0.6);
  const sand = clamp(1 - deep - reef - kelp - rock - grass, 0, 1);
  return { deep, reef, kelp, rock, grass, sand };
}
export function biomeName(x, z) {
  const b = biome(x, z);
  const list = [['深場', b.deep], ['サンゴ礁', b.reef], ['海藻の森', b.kelp], ['岩場', b.rock], ['藻場', b.grass], ['砂地', b.sand * 0.8]];
  list.sort((a, b2) => b2[1] - a[1]);
  return list[0][0];
}
const SAND = new THREE.Color(0.62, 0.55, 0.41), CORALSAND = new THREE.Color(0.72, 0.66, 0.55), MUD = new THREE.Color(0.25, 0.25, 0.24);
const ALGAE = new THREE.Color(0.3, 0.38, 0.22), STONE = new THREE.Color(0.4, 0.38, 0.36);
export function groundColor(x, z, out, h = groundH(x, z)) {
  const b = biome(x, z, h);
  const n = fbm(x * 0.07 + 3, z * 0.07 - 7, 3);
  out.copy(SAND).lerp(CORALSAND, b.reef).lerp(STONE, b.rock * 0.7).lerp(ALGAE, b.grass * 0.7 + b.kelp * 0.35).lerp(MUD, b.deep * 0.85);
  out.multiplyScalar(0.82 + n * 0.36);
  return out;
}

// ================= 共有の形と材質 =================
function swayMat(amp, opts = {}) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide, vertexColors: true, ...opts });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
  float hh = clamp(position.y, 0.0, 1.0);
  vec3 ip = vec3(instanceMatrix[3]);
  float ph = ip.x * 0.31 + ip.z * 0.17;
  transformed.x += sin(uTime * 1.1 + ph + hh * 2.2) * ${amp.toFixed(3)} * hh * hh;
  transformed.z += cos(uTime * 0.8 + ph + hh * 1.7) * ${(amp * 0.8).toFixed(3)} * hh * hh;`);
  };
  return mat;
}
const MAT = {
  rock: addCaustics(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 0.9, { grain: 3.5 }),
  kelp: swayMat(0.9, { roughness: 0.6 }),
  grass: swayMat(0.25),
  anemone: swayMat(0.12, { roughness: 0.5 }),
  fan: swayMat(0.08, { roughness: 0.7 }),
  coral: addCaustics(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), 0.7, { grain: 6 }),
  deco: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
  den: addCaustics(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), 0.8, { grain: 3 }),
  pot: addCaustics(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), 0.7),
  terrain: addCaustics(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }), 1.15, { grain: 2.5, ripples: 0.22 }),
};

const GEO = {};
{
  // 岩（5種類）：でこぼこ＋上に藻、下は暗く
  GEO.rocks = [];
  for (let k = 0; k < 5; k++) {
    const g = new THREE.IcosahedronGeometry(1, 3);
    const pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const v = new V3().fromBufferAttribute(pa, i);
      const n = vnoise(v.x * 1.7 + k * 9 + v.y * 0.9, v.z * 1.7 - k * 4 + v.y * 1.3) * 0.7 + vnoise(v.x * 5 + k, v.z * 5 - v.y * 3) * 0.3;
      v.multiplyScalar(0.78 + n * 0.4);
      if (v.y < -0.2) v.y = -0.2 + (v.y + 0.2) * 0.4; // 底は平たく
      pa.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    paint(g, (v, c) => {
      const top = smooth(0.1, 0.8, v.y);
      c.setRGB(0.5, 0.47, 0.43).lerp(new THREE.Color(0.34, 0.42, 0.24), top * smooth(0.45, 0.6, vnoise(v.x * 3 + k, v.z * 3)));
      c.multiplyScalar(lerp(0.55, 1, smooth(-0.3, 0.4, v.y)));
    });
    GEO.rocks.push(g);
  }
  // 海藻（ケルプ）
  const kelp = new THREE.PlaneGeometry(0.55, 1, 1, 16);
  kelp.translate(0, 0.5, 0);
  { const pa = kelp.attributes.position; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); pa.setX(i, pa.getX(i) * (0.4 + Math.sin(y * 40) * 0.15 + 0.6 * Math.sin(Math.PI * Math.min(1, y * 1.2)))); } }
  paint(kelp, (v, c) => c.setRGB(0.32, 0.36, 0.12).lerp(new THREE.Color(0.62, 0.55, 0.2), v.y));
  GEO.kelp = kelp;
  const grass = new THREE.PlaneGeometry(0.07, 1, 1, 4);
  grass.translate(0, 0.5, 0);
  { const pa = grass.attributes.position; for (let i = 0; i < pa.count; i++) pa.setX(i, pa.getX(i) * (1 - pa.getY(i) * 0.8)); }
  paint(grass, (v, c) => c.setRGB(0.22, 0.38, 0.16).lerp(new THREE.Color(0.45, 0.6, 0.25), v.y));
  GEO.grass = grass;
  // 脳サンゴ
  const brain = new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  { const pa = brain.attributes.position; for (let i = 0; i < pa.count; i++) { const v = new V3().fromBufferAttribute(pa, i); const gr = Math.sin(v.x * 14 + Math.sin(v.z * 9) * 2) * 0.035; v.multiplyScalar(1 + gr); pa.setXYZ(i, v.x, v.y * 0.75, v.z); } brain.computeVertexNormals(); }
  paint(brain, (v, c) => c.setScalar(0.75 + Math.sin(v.x * 14 + Math.sin(v.z * 9) * 2) * 0.2));
  // 枝サンゴ
  const branchParts = [];
  const rng = seeded(7);
  function branch(p, dir, len, r, depth) {
    const g = new THREE.CylinderGeometry(r * 0.7, r, len, 6);
    g.translate(0, len / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
    g.applyQuaternion(q); g.translate(p.x, p.y, p.z);
    branchParts.push(g);
    const end = p.clone().addScaledVector(dir, len);
    if (depth > 0) for (let i = 0; i < 2; i++) {
      const nd = dir.clone().add(new V3(rng() - 0.5, 0.2, rng() - 0.5).multiplyScalar(1.1)).normalize();
      branch(end, nd, len * 0.75, r * 0.72, depth - 1);
    }
  }
  for (let i = 0; i < 4; i++) branch(new V3(0, 0, 0), new V3(rng() - 0.5, 1, rng() - 0.5).normalize(), 0.5, 0.07, 3);
  const staghorn = mergeSimple(branchParts);
  paint(staghorn, (v, c) => c.setScalar(0.7 + v.y * 0.25));
  // テーブルサンゴ
  const table = mergeSimple([
    new THREE.CylinderGeometry(0.08, 0.12, 0.6, 6).translate(0, 0.3, 0),
    new THREE.CylinderGeometry(0.9, 0.7, 0.08, 18).translate(0, 0.62, 0),
  ]);
  paint(table, (v, c) => c.setScalar(0.65 + v.y * 0.3));
  // 筒状の海綿
  const spongeParts = [];
  for (let i = 0; i < 4; i++) { const h = 0.5 + i * 0.2; spongeParts.push(new THREE.CylinderGeometry(0.13, 0.11, h, 10, 1, true).translate((i % 2) * 0.22 - 0.1, h / 2, Math.floor(i / 2) * 0.22 - 0.1)); }
  const sponge = mergeSimple(spongeParts);
  paint(sponge, (v, c) => c.setScalar(0.7 + v.y * 0.3));
  GEO.coral = [brain, staghorn, table, sponge];
  // イソギンチャク：触手がゆれる
  const aParts = [new THREE.CylinderGeometry(0.2, 0.25, 0.25, 10).translate(0, 0.12, 0)];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 * 3, r = 0.05 + (i / 26) * 0.15;
    const g = new THREE.ConeGeometry(0.025, 0.35, 4); g.translate(0, 0.17, 0);
    g.rotateZ(Math.cos(a) * 0.5); g.rotateX(Math.sin(a) * 0.5);
    g.translate(Math.cos(a) * r, 0.24, Math.sin(a) * r);
    aParts.push(g);
  }
  const anem = mergeSimple(aParts);
  // 頂点のyが揺れの強さになるので0〜1に合わせる
  paint(anem, (v, c) => c.setRGB(1, 0.85, 0.9).multiplyScalar(0.6 + v.y));
  GEO.anemone = anem;
  // ウミウチワ
  const fanShape = new THREE.Shape();
  fanShape.moveTo(0, 0); fanShape.bezierCurveTo(-0.7, 0.3, -0.6, 1.1, 0, 1.0); fanShape.bezierCurveTo(0.6, 1.1, 0.7, 0.3, 0, 0);
  const fan = new THREE.ShapeGeometry(fanShape, 10);
  paint(fan, (v, c) => c.setScalar(0.6 + 0.4 * Math.abs(Math.sin(v.x * 30) * Math.sin(v.y * 25))));
  GEO.fan = fan;
  // ヒトデ
  const star = new THREE.Shape();
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2, r = i % 2 === 0 ? 0.5 : 0.17; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i === 0) star.moveTo(x, y); else star.lineTo(x, y); }
  const starG = new THREE.ExtrudeGeometry(star, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 });
  starG.rotateX(-Math.PI / 2);
  GEO.star = paint(starG, (v, c) => c.setScalar(0.75 + vnoise(v.x * 20, v.z * 20) * 0.35));
  // ウニ
  const uParts = [new THREE.SphereGeometry(0.18, 10, 8)];
  for (let i = 0; i < 40; i++) {
    const d = new V3(rand(-1, 1), rand(-0.2, 1), rand(-1, 1)).normalize();
    const g = new THREE.ConeGeometry(0.012, 0.35, 3); g.translate(0, 0.18 + 0.17, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d));
    uParts.push(g);
  }
  GEO.urchin = paint(mergeSimple(uParts), (v, c) => c.setScalar(0.5));
}
function mergeSimple(list) {
  // 色なしの形をまとめる
  const geos = list.map((g) => (g.index ? g.toNonIndexed() : g));
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const g of geos) { g.computeVertexNormals(); pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}

// ================= 巣（岩のドーム）とタコツボ =================
export const DEN_R = 4.6;
export const DEN_GAP = 1.4;
export const dens = [];
function makeDen(x, z, rot) {
  const g = new THREE.SphereGeometry(DEN_R, 32, 14, 0, Math.PI * 2 - DEN_GAP, 0, Math.PI / 2);
  const pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    const v = new V3().fromBufferAttribute(pa, i);
    v.multiplyScalar(1 + (vnoise(v.x * 0.8 + x, v.z * 0.8 + v.y) - 0.5) * 0.14 + (vnoise(v.x * 3, v.z * 3 + v.y * 2) - 0.5) * 0.05);
    pa.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  paint(g, (v, c) => {
    c.setRGB(0.47, 0.44, 0.4).lerp(new THREE.Color(0.33, 0.42, 0.24), smooth(2.5, 4.4, v.y) * smooth(0.4, 0.6, vnoise(v.x * 2, v.z * 2)));
    c.multiplyScalar(lerp(0.6, 1, v.y / DEN_R));
  });
  const m = new THREE.Mesh(g, MAT.den);
  const y = groundH(x, z) - 0.6;
  m.position.set(x, y, z);
  m.rotation.y = rot;
  scene.add(m);
  const openDir = new V3(-Math.cos(Math.PI * 2 - DEN_GAP / 2), 0, Math.sin(Math.PI * 2 - DEN_GAP / 2)).applyAxisAngle(UP, rot);
  // 入口の目印：光る小さなイソギンチャク
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9fffe0 }));
  const gx = x + openDir.x * (DEN_R + 0.7), gz = z + openDir.z * (DEN_R + 0.7);
  glow.position.set(gx, groundH(gx, gz) + 0.2, gz);
  scene.add(glow);
  const d = { c: new V3(x, y, z), rot, inside: false, openDir, mesh: m, glow };
  dens.push(d);
  return d;
}
function slopeAt(x, z) { const h = groundH(x, z); return Math.abs(groundH(x + 3, z) - h) + Math.abs(groundH(x, z + 3) - h); }
{
  const rng = seeded(4242);
  // まず出発地点近くに1つ
  let best = null;
  for (let i = 0; i < 200; i++) {
    const x = (rng() - 0.5) * 80, z = (rng() - 0.5) * 80;
    const s = slopeAt(x, z), b = biome(x, z);
    const score = s + (1 - b.reef - b.kelp - b.rock) * 2;
    if (!best || score < best.score) best = { x, z, score };
  }
  makeDen(best.x, best.z, rng() * 6.28);
  for (let gx = -560; gx <= 560; gx += 125) for (let gz = -560; gz <= 560; gz += 125) {
    for (let t = 0; t < 10; t++) {
      const x = gx + (rng() - 0.5) * 90, z = gz + (rng() - 0.5) * 90;
      const h = groundH(x, z);
      if (slopeAt(x, z) > 1.6 || (h < -45 && rng() < 0.6)) continue;
      if (dens.some((d) => Math.hypot(d.c.x - x, d.c.z - z) < 60)) break;
      makeDen(x, z, rng() * 6.28);
      break;
    }
  }
}

export const pots = [];
{
  const prof = [];
  const prof2 = [[0, -0.55], [0.3, -0.52], [0.45, -0.35], [0.5, -0.05], [0.45, 0.25], [0.3, 0.42], [0.22, 0.5], [0.26, 0.56], [0.24, 0.6]];
  for (const [r, y] of prof2) prof.push(new THREE.Vector2(r, y));
  const potG = new THREE.LatheGeometry(prof, 18);
  potG.rotateX(Math.PI / 2); // 横に寝かせる：口が +z
  paint(potG, (v, c) => {
    c.setRGB(0.55, 0.32, 0.2).lerp(new THREE.Color(0.3, 0.38, 0.22), smooth(0.5, 0.7, vnoise(v.x * 6, v.z * 6 + v.y * 4)) * 0.8);
    c.multiplyScalar(lerp(0.65, 1, smooth(-0.4, 0.4, v.y)));
  });
  const rng = seeded(99);
  let tries = 0;
  while (pots.length < 150 && tries++ < 4000) {
    const x = (rng() - 0.5) * 1180, z = (rng() - 0.5) * 1180;
    const h = groundH(x, z), b = biome(x, z, h);
    if (h < -40 || b.sand + b.grass + b.reef * 0.5 < 0.5 || slopeAt(x, z) > 1.5) continue;
    if (dens.some((d) => Math.hypot(d.c.x - x, d.c.z - z) < 10)) continue;
    const m = new THREE.Mesh(potG, MAT.pot);
    const rot = rng() * 6.28;
    m.position.set(x, h + 0.35, z);
    m.rotation.set(0.08, rot, rng() * 0.6 - 0.3);
    m.scale.setScalar(1.25);
    scene.add(m);
    pots.push({ c: m.position, dir: new V3(Math.sin(rot), 0, Math.cos(rot)), mesh: m });
  }
}

// ================= チャンク（区画）で景色を読み込む =================
const CH = 64, SEG = 40, VIEW = 2;
const chunks = new Map();
export const chunkHooks = { create: [], dispose: [] };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new V3(), _pv = new V3(), _c = new THREE.Color();
function key(cx, cz) { return cx + ',' + cz; }
function nearDenOrPot(x, z, r) {
  for (const d of dens) if (Math.abs(d.c.x - x) < DEN_R + r && Math.abs(d.c.z - z) < DEN_R + r && Math.hypot(d.c.x - x, d.c.z - z) < DEN_R + r) return true;
  for (const p of pots) if (Math.abs(p.c.x - x) < 1.5 + r && Math.abs(p.c.z - z) < 1.5 + r) return true;
  return false;
}
function instanced(geo, mat, list) {
  if (!list.length) return null;
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((it, i) => { im.setMatrixAt(i, it.m); im.setColorAt(i, it.c); });
  im.computeBoundingSphere();
  return im;
}
function item(x, y, z, rx, ry, rz, sx, sy, sz, color) {
  return { m: new THREE.Matrix4().compose(_pv.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)), c: new THREE.Color(color) };
}
const CORAL_COLS = [0xff6f61, 0xffb347, 0xc86bfa, 0x6be0c8, 0xf9e46b, 0xff8fb1, 0xe85d9a, 0x9ad0ff, 0xfff0d8];
function buildChunk(cx, cz) {
  const ox = cx * CH, oz = cz * CH;
  const group = new THREE.Group();
  // 地形
  const g = new THREE.PlaneGeometry(CH, CH, SEG, SEG);
  g.rotateX(-Math.PI / 2);
  const pa = g.attributes.position, na = g.attributes.normal;
  const cols = new Float32Array(pa.count * 3);
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i) + ox + CH / 2, z = pa.getZ(i) + oz + CH / 2;
    const h = groundH(x, z);
    pa.setY(i, h);
    const e = 0.8;
    _pv.set(groundH(x - e, z) - groundH(x + e, z), 2 * e, groundH(x, z - e) - groundH(x, z + e)).normalize();
    na.setXYZ(i, _pv.x, _pv.y, _pv.z);
    groundColor(x, z, _c, h);
    cols[i * 3] = _c.r; cols[i * 3 + 1] = _c.g; cols[i * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeBoundingSphere();
  const terrain = new THREE.Mesh(g, MAT.terrain);
  terrain.position.set(ox + CH / 2, 0, oz + CH / 2);
  group.add(terrain);

  // 中身
  const rng = seeded((cx * 73856093) ^ (cz * 19349663) ^ 1234567);
  const L = { rocks: [[], [], [], [], []], kelp: [], grass: [], coral: [[], [], [], []], anem: [], fan: [], star: [], urchin: [] };
  const rocks = [];
  const pt = () => { const x = ox + rng() * CH, z = oz + rng() * CH; const h = groundH(x, z); return { x, z, h, b: biome(x, z, h) }; };
  for (let i = 0; i < 46; i++) {
    const p = pt(), b = p.b;
    if (rng() > 0.03 + 0.34 * b.rock + 0.07 * b.reef + 0.07 * b.kelp + 0.04 * b.deep) continue;
    const big = rng() < 0.12 + b.rock * 0.2;
    const s = big ? 3.5 + rng() * 5 : 0.7 + rng() * 2.6;
    if (nearDenOrPot(p.x, p.z, s + 2)) continue;
    const sy = s * (0.5 + rng() * 0.45), sz = s * (0.85 + rng() * 0.3);
    const y = p.h + sy * 0.1;
    const shade = 0.75 + rng() * 0.4;
    const tint = b.reef > 0.5 ? new THREE.Color(1.0 * shade, 0.88 * shade, 0.85 * shade) : new THREE.Color(shade, shade * 0.98, shade * 0.95);
    L.rocks[Math.floor(rng() * 5)].push({ m: new THREE.Matrix4().compose(_pv.set(p.x, y, p.z), _q.setFromEuler(_e.set(0, rng() * 6.28, 0)), _s.set(s, sy, sz)), c: tint });
    rocks.push({ c: new V3(p.x, y, p.z), s: new V3(Math.min(s, sz) * 0.9, sy * 0.92, Math.min(s, sz) * 0.9), big: s > 2.6, biome: b });
  }
  for (let i = 0; i < 300; i++) {
    const p = pt();
    if (rng() > p.b.kelp * 0.95) continue;
    if (nearDenOrPot(p.x, p.z, 1)) continue;
    const h = 7 + rng() * 18;
    const a = rng() * 6.28, w = 0.8 + rng() * 0.5;
    const col = new THREE.Color().setHSL(0.13 + rng() * 0.07, 0.5, 0.75 + rng() * 0.3);
    for (let k = 0; k < 2; k++) L.kelp.push({ m: new THREE.Matrix4().compose(_pv.set(p.x, p.h - 0.2, p.z), _q.setFromEuler(_e.set(0, a + k * 1.57, 0)), _s.set(w, h, 1)), c: col });
  }
  for (let i = 0; i < 700; i++) {
    const p = pt();
    if (rng() > p.b.grass * 0.95 + p.b.sand * 0.03) continue;
    if (nearDenOrPot(p.x, p.z, 0.5)) continue;
    L.grass.push(item(p.x, p.h - 0.05, p.z, (rng() - 0.5) * 0.3, rng() * 6.28, 0, 1, 0.5 + rng() * 0.9, 1, new THREE.Color().setHSL(0.25 + rng() * 0.06, 0.4, 0.5 + rng() * 0.3)));
  }
  for (let i = 0; i < 200; i++) {
    const p = pt();
    if (rng() > p.b.reef * 0.9 + p.b.rock * 0.05) continue;
    if (nearDenOrPot(p.x, p.z, 1)) continue;
    const shape = Math.floor(rng() * 4), s = 0.5 + rng() * 1.3;
    const col = CORAL_COLS[Math.floor(rng() * CORAL_COLS.length)];
    L.coral[shape].push(item(p.x, p.h - 0.1, p.z, (rng() - 0.5) * 0.3, rng() * 6.28, (rng() - 0.5) * 0.3, s, s * (0.8 + rng() * 0.5), s, col));
  }
  for (let i = 0; i < 40; i++) {
    const p = pt();
    if (rng() > p.b.reef * 0.45 + p.b.rock * 0.15) continue;
    L.anem.push(item(p.x, p.h - 0.05, p.z, 0, rng() * 6.28, 0, 1 + rng(), 1 + rng() * 0.6, 1 + rng(), new THREE.Color().setHSL(rng() < 0.5 ? 0.95 : 0.08 + rng() * 0.1, 0.7, 0.6)));
  }
  for (let i = 0; i < 30; i++) {
    const p = pt();
    if (rng() > p.b.reef * 0.35 + p.b.rock * 0.25) continue;
    L.fan.push(item(p.x, p.h - 0.05, p.z, 0, rng() * 6.28, 0, 1 + rng() * 1.2, 1 + rng() * 1.4, 1, rng() < 0.5 ? 0xd84a6a : 0xe8a040));
  }
  for (let i = 0; i < 30; i++) {
    const p = pt();
    if (rng() < 0.12 + p.b.rock * 0.25 + p.b.reef * 0.2) L.star.push(item(p.x, p.h + 0.03, p.z, 0, rng() * 6.28, 0, 0.5 + rng() * 0.5, 1, 0.5 + rng() * 0.5, [0xd8642a, 0xb83a5a, 0x3a5ab8, 0xe8b040][Math.floor(rng() * 4)]));
    const q = pt();
    if (rng() < q.b.rock * 0.6 + q.b.reef * 0.2) L.urchin.push(item(q.x, q.h + 0.1, q.z, 0, rng() * 6.28, 0, 1, 1, 1, rng() < 0.6 ? 0x2a1a3a : 0x6a2a2a));
  }
  const add = (im) => im && group.add(im);
  L.rocks.forEach((list, i) => add(instanced(GEO.rocks[i], MAT.rock, list)));
  add(instanced(GEO.kelp, MAT.kelp, L.kelp));
  add(instanced(GEO.grass, MAT.grass, L.grass));
  L.coral.forEach((list, i) => add(instanced(GEO.coral[i], MAT.coral, list)));
  add(instanced(GEO.anemone, MAT.anemone, L.anem));
  add(instanced(GEO.fan, MAT.fan, L.fan));
  add(instanced(GEO.star, MAT.deco, L.star));
  add(instanced(GEO.urchin, MAT.deco, L.urchin));
  scene.add(group);
  const kelpCount = L.kelp.length;
  const chunk = { cx, cz, group, rocks, kelpCount, data: {} };
  chunks.set(key(cx, cz), chunk);
  for (const f of chunkHooks.create) f(chunk, rng);
  return chunk;
}
function disposeChunk(ch) {
  for (const f of chunkHooks.dispose) f(ch);
  scene.remove(ch.group);
  ch.group.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
  ch.group.children[0].geometry.dispose();
  chunks.delete(key(ch.cx, ch.cz));
}
export function updateChunks(all = false) {
  const pcx = Math.floor(P.pos.x / CH), pcz = Math.floor(P.pos.z / CH);
  const need = [];
  for (let dx = -VIEW; dx <= VIEW; dx++) for (let dz = -VIEW; dz <= VIEW; dz++) {
    const cx = pcx + dx, cz = pcz + dz;
    if (Math.abs(cx * CH) > HALF + CH || Math.abs(cz * CH) > HALF + CH) continue;
    if (!chunks.has(key(cx, cz))) need.push([cx, cz, dx * dx + dz * dz]);
  }
  need.sort((a, b) => a[2] - b[2]);
  for (let i = 0; i < need.length && (all || i < 1); i++) buildChunk(need[i][0], need[i][1]);
  for (const ch of [...chunks.values()]) if (Math.abs(ch.cx - pcx) > VIEW + 1 || Math.abs(ch.cz - pcz) > VIEW + 1) disposeChunk(ch);
  // 遠い巣とツボは隠す
  for (const d of dens) { const v = Math.abs(d.c.x - P.pos.x) < 200 && Math.abs(d.c.z - P.pos.z) < 200; d.mesh.visible = d.glow.visible = v; }
  for (const p of pots) p.mesh.visible = Math.abs(p.c.x - P.pos.x) < 150 && Math.abs(p.c.z - P.pos.z) < 150;
}
export function chunkAt(x, z) { return chunks.get(key(Math.floor(x / CH), Math.floor(z / CH))); }
export function allChunks() { return chunks.values(); }
export const staticColliders = [];   // 沈没船など、チャンクに属さない当たり判定
export function rocksNear(x, z, cb) {
  for (const r of staticColliders) if (Math.abs(r.c.x - x) < 30 && Math.abs(r.c.z - z) < 30 && cb(r) === true) return true;
  const cx = Math.floor(x / CH), cz = Math.floor(z / CH);
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const ch = chunks.get(key(cx + dx, cz + dz));
    if (ch) for (const r of ch.rocks) if (cb(r) === true) return true;
  }
  return false;
}
// 岩の中に入りこんだら外へ押し出す（押し出したら法線を返す）
export function pushOutOfRocks(pos, r, outNormal) {
  let hit = false;
  rocksNear(pos.x, pos.z, (k) => {
    const dx = (pos.x - k.c.x) / (k.s.x + r), dy = (pos.y - k.c.y) / (k.s.y + r), dz = (pos.z - k.c.z) / (k.s.z + r);
    const l = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (l < 1 && l > 1e-5) {
      pos.set(k.c.x + dx / l * (k.s.x + r), k.c.y + dy / l * (k.s.y + r), k.c.z + dz / l * (k.s.z + r));
      if (outNormal) outNormal.set(dx / (k.s.x + r), dy / (k.s.y + r), dz / (k.s.z + r)).normalize();
      hit = true;
    }
  });
  return hit;
}
// 足をつく場所：岩の表面か海底
export function surfacePoint(q, out) {
  out.copy(q);
  let best = null;
  rocksNear(q.x, q.z, (k) => {
    const dx = (q.x - k.c.x) / k.s.x, dy = (q.y - k.c.y) / k.s.y, dz = (q.z - k.c.z) / k.s.z;
    const l = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (l < 1.35 && (!best || l < best.l)) best = { k, dx, dy, dz, l };
  });
  if (best) {
    const { k, dx, dy, dz, l } = best;
    out.set(k.c.x + dx / l * k.s.x, k.c.y + dy / l * k.s.y, k.c.z + dz / l * k.s.z);
    const gh = groundH(out.x, out.z);
    if (out.y < gh) out.y = gh;
    return out;
  }
  out.y = groundH(q.x, q.z);
  return out;
}
export function inKelp(x, y, z) {
  const ch = chunkAt(x, z);
  if (!ch || ch.kelpCount === 0) return false;
  return biome(x, z).kelp > 0.45 && y < groundH(x, z) + 14;
}

// ================= 海面・光の筋・マリンスノー =================
export const surfMat = new THREE.ShaderMaterial({
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uDay: { value: 1 } }]),
  vertexShader: `varying vec3 vW;
#include <fog_pars_vertex>
void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
  fragmentShader: `uniform float uTime; uniform float uDay; varying vec3 vW;
#include <fog_pars_fragment>
float w(vec2 p){ return sin(p.x*0.35+uTime*0.9)*cos(p.y*0.31-uTime*0.7) + sin(p.x*0.11-p.y*0.17+uTime*0.5); }
void main(){ float v = w(vW.xz) + 0.5*w(vW.xz*2.3+3.0) + 0.25*w(vW.xz*5.1-uTime);
  vec3 c = mix(vec3(0.2,0.55,0.7), vec3(0.9,1.0,1.0), smoothstep(0.3,1.7,v));
  c = mix(vec3(0.02,0.05,0.1), c, uDay);
  gl_FragColor = vec4(c,1.0);
#include <fog_fragment>
}`,
  fog: true, side: THREE.DoubleSide,
});
const surface = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), surfMat);
surface.rotation.x = Math.PI / 2;
surface.position.y = SURFACE;
scene.add(surface);

const rays = [];
{
  const g = new THREE.CylinderGeometry(0.6, 3.5, 60, 12, 1, true);
  for (let i = 0; i < 18; i++) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uOp: { value: 0.05 }, uTime: U.uTime, uPh: { value: rand(0, 6) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform float uOp; uniform float uTime; uniform float uPh; varying vec2 vUv; void main(){ float a = uOp * smoothstep(0.0,0.7,vUv.y) * (0.55+0.45*sin(uTime*0.7+uPh)); gl_FragColor = vec4(0.75,0.95,1.0,a); }',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(g, mat);
    m.userData.base = new V3(rand(-45, 45), 0, rand(-45, 45));
    m.rotation.set(rand(0.12, 0.22), 0, rand(-0.12, -0.05));
    m.frustumCulled = false;
    scene.add(m);
    rays.push(m);
  }
}

export const snowMat = new THREE.ShaderMaterial({
  uniforms: { uCam: { value: new V3() }, uTime: U.uTime, uNight: { value: 0 } },
  vertexShader: `uniform vec3 uCam; uniform float uTime; uniform float uNight; attribute float aR; varying float vA; varying float vR;
void main(){ vec3 p = position + vec3(sin(uTime*0.2+aR*30.0)*1.5, -uTime*0.25, cos(uTime*0.15+aR*20.0)*1.5);
  p = uCam - 25.0 + mod(p - uCam + 25.0, 50.0);
  vec4 mv = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv;
  float d = -mv.z; vA = clamp(1.0 - d/25.0, 0.0, 1.0); vR = aR;
  float glow = uNight * step(0.7, aR) * (0.5 + 0.5*sin(uTime*2.0 + aR*50.0));
  gl_PointSize = (1.5 + aR*2.0 + glow*4.0) * 60.0 / max(d, 0.5); }`,
  fragmentShader: `uniform float uNight; varying float vA; varying float vR;
void main(){ vec2 c = gl_PointCoord - 0.5; float r = length(c); if (r > 0.5) discard;
  vec3 col = mix(vec3(0.85,0.95,1.0), vec3(0.3,1.0,0.9), uNight*step(0.7, vR));
  float a = (1.0 - r*2.0) * vA * mix(0.35, 0.9, uNight*step(0.7, vR));
  gl_FragColor = vec4(col, a); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
{
  const N = 2500, pos = new Float32Array(N * 3), ar = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = rand(0, 50); pos[i * 3 + 1] = rand(0, 50); pos[i * 3 + 2] = rand(0, 50); ar[i] = Math.random(); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aR', new THREE.BufferAttribute(ar, 1));
  const pts = new THREE.Points(g, snowMat);
  pts.frustumCulled = false;
  scene.add(pts);
}

// ================= 舞い上がる砂と泡 =================
const SILT = 500;
const siltPos = new Float32Array(SILT * 3), siltA = new Float32Array(SILT), siltS = new Float32Array(SILT);
const siltVel = Array.from({ length: SILT }, () => new V3());
const siltLife = new Float32Array(SILT);
let siltIdx = 0;
{
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(siltPos, 3));
  g.setAttribute('aA', new THREE.BufferAttribute(siltA, 1));
  g.setAttribute('aS', new THREE.BufferAttribute(siltS, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(0.55, 0.5, 0.4) } },
    vertexShader: 'attribute float aA; attribute float aS; varying float vA; void main(){ vA = aA; vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv; gl_PointSize = aS * 300.0 / max(-mv.z, 0.3); }',
    fragmentShader: 'uniform vec3 uCol; varying float vA; void main(){ float r = length(gl_PointCoord-0.5); if (r>0.5) discard; gl_FragColor = vec4(uCol, vA*(1.0-r*2.0)*0.55); }',
    transparent: true, depthWrite: false,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  scene.add(pts);
  var siltGeo = g, siltMat = mat;
}
export function spawnSilt(pos, n, power = 1) {
  for (let i = 0; i < n; i++) {
    const k = siltIdx++ % SILT;
    siltPos[k * 3] = pos.x + rand(-0.4, 0.4) * power; siltPos[k * 3 + 1] = pos.y + rand(0, 0.2); siltPos[k * 3 + 2] = pos.z + rand(-0.4, 0.4) * power;
    siltVel[k].set(rand(-1, 1), rand(0.3, 1.2), rand(-1, 1)).multiplyScalar(power * 1.3);
    siltLife[k] = rand(2, 4.5); siltS[k] = rand(0.05, 0.15) * (0.6 + power * 0.5);
  }
}
const BUB = 120;
const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: 0xdff8ff, transparent: true, opacity: 0.5, roughness: 0.05, metalness: 0.5 }), BUB);
bubbles.frustumCulled = false;
scene.add(bubbles);
const bubData = Array.from({ length: BUB }, () => ({ p: new V3(), v: new V3(), life: 0, s: 0 }));
let bubIdx = 0;
export function spawnBubble(pos, vel, size = 0.04) {
  const b = bubData[bubIdx++ % BUB];
  b.p.copy(pos); b.v.copy(vel); b.life = rand(1.5, 3.5); b.s = size * rand(0.5, 1.5);
}
function updateParticles(dt) {
  for (let k = 0; k < SILT; k++) {
    if (siltLife[k] <= 0) { siltA[k] = 0; continue; }
    siltLife[k] -= dt;
    const v = siltVel[k];
    v.multiplyScalar(Math.exp(-1.8 * dt)); v.y -= 0.12 * dt;
    siltPos[k * 3] += v.x * dt; siltPos[k * 3 + 1] += v.y * dt; siltPos[k * 3 + 2] += v.z * dt;
    siltA[k] = Math.min(1, siltLife[k] / 1.5) * Math.min(1, (4.5 - siltLife[k]) * 4);
  }
  siltGeo.attributes.position.needsUpdate = true; siltGeo.attributes.aA.needsUpdate = true; siltGeo.attributes.aS.needsUpdate = true;
  siltMat.uniforms.uCol.value.setRGB(0.55, 0.5, 0.4).multiplyScalar(lerp(0.25, 1, S.daylight));
  const m4 = _m;
  for (let i = 0; i < BUB; i++) {
    const b = bubData[i];
    if (b.life > 0) {
      b.life -= dt;
      b.v.y += dt * 2.5; b.v.multiplyScalar(Math.exp(-2 * dt));
      b.p.addScaledVector(b.v, dt);
      b.p.x += Math.sin(b.life * 9 + i) * dt * 0.2;
    }
    const s = b.life > 0 && b.p.y < SURFACE ? b.s : 0;
    m4.compose(b.p, _q.identity(), _s.set(s, s * 0.85, s));
    bubbles.setMatrixAt(i, m4);
  }
  bubbles.instanceMatrix.needsUpdate = true;
}

// ================= 昼と夜・水の色 =================
const DAY_FOG = new THREE.Color(0x0e5f86), NIGHT_FOG = new THREE.Color(0x02101d), DEEP_FOG = new THREE.Color(0x021a2e), ABYSS = new THREE.Color(0x01070f);
export function timeOfDay() { return (P.time / DAY_LEN) % 1; }
export function timeLabel(t) {
  if (t < 0.06) return '朝'; if (t < 0.44) return '昼'; if (t < 0.56) return '夕方'; if (t < 0.94) return '夜'; return '夜明け前';
}
function wrap(v, size) { return ((v % size) + size * 1.5) % size - size / 2; }
export function updateEnvironment(dt) {
  const t = timeOfDay();
  S.daylight = clamp(0.5 + Math.sin(t * Math.PI * 2) * 1.2, 0, 1);
  const dl = S.daylight;
  const depth = 1 - smooth(-20, 35, P.pos.y);       // 浅い→深い
  const abyss = smooth(-30, -70, P.pos.y);          // 深場
  fogCol.copy(NIGHT_FOG).lerp(DAY_FOG, dl).lerp(DEEP_FOG, depth * 0.5 * dl).lerp(ABYSS, abyss * 0.85);
  scene.fog.density = lerp(0.034, 0.02, dl) + depth * 0.006 + abyss * 0.012;
  const lightK = lerp(1, 0.55, depth) * lerp(1, 0.25, abyss);
  hemi.intensity = lerp(0.3, 0.95, dl) * lightK + abyss * 0.12;
  hemi.color.setHex(dl > 0.3 ? 0x9fdcff : 0x4a7aff);
  sun.intensity = lerp(0.12, 1.3, dl) * lightK;
  U.uCaustic.value = lerp(0.05, 1, dl) * (1 - abyss);
  surfMat.uniforms.uDay.value = lerp(0.08, 1, dl);
  surface.position.x = P.pos.x; surface.position.z = P.pos.z;
  snowMat.uniforms.uNight.value = Math.max(1 - dl, abyss);
  snowMat.uniforms.uCam.value.copy(camera.position);
  for (const r of rays) {
    const b = r.userData.base;
    r.position.set(P.pos.x + wrap(b.x - P.pos.x, 90), SURFACE - 30, P.pos.z + wrap(b.z - P.pos.z, 90));
    r.material.uniforms.uOp.value = 0.055 * dl * (1 - depth * 0.6) * (1 - abyss);
  }
  surfMat.uniforms.uTime.value = U.uTime.value;
  updateParticles(dt);
}

// ================= 宝物と沈没船 =================
export const TREASURE_TYPES = [
  { name: '真珠', color: 0xf4efe6, shape: 'pearl' },
  { name: 'シーグラス', color: 0x7fd8b0, shape: 'glass' },
  { name: '古いコイン', color: 0xd8b040, shape: 'coin' },
  { name: '金の指輪', color: 0xe8c050, shape: 'ring' },
  { name: '青い王冠', color: 0x4080e0, shape: 'cap' },
  { name: 'きれいな貝殻', color: 0xf0b8c0, shape: 'shell' },
];
const tGeo = {
  pearl: new THREE.SphereGeometry(0.09, 14, 10),
  glass: new THREE.OctahedronGeometry(0.12, 0),
  coin: new THREE.CylinderGeometry(0.11, 0.11, 0.02, 16),
  ring: new THREE.TorusGeometry(0.08, 0.025, 8, 16),
  cap: new THREE.CylinderGeometry(0.1, 0.12, 0.04, 12),
  shell: new THREE.ConeGeometry(0.1, 0.16, 8),
};
const tMat = {};
export function treasureMesh(type) {
  const T = TREASURE_TYPES[type];
  const m = tMat[type] || (tMat[type] = new THREE.MeshStandardMaterial({ color: T.color, metalness: T.shape === 'coin' || T.shape === 'ring' ? 0.9 : 0.2, roughness: 0.2, emissive: T.color, emissiveIntensity: 0.25, transparent: T.shape === 'glass', opacity: 0.85 }));
  return new THREE.Mesh(tGeo[T.shape], m);
}

export const worldTreasures = [];
export const chests = [];
export const wrecks = [];
{
  const rng = seeded(777);
  let tries = 0;
  while (worldTreasures.length < 160 && tries++ < 5000) {
    const x = (rng() - 0.5) * 1180, z = (rng() - 0.5) * 1180;
    const h = groundH(x, z);
    if (slopeAt(x, z) > 2.2 || nearDenOrPot(x, z, 1)) continue;
    const type = 1 + Math.floor(rng() * (TREASURE_TYPES.length - 1));  // 真珠は貝の中から
    const m = treasureMesh(type);
    m.position.set(x, h + 0.08, z);
    m.rotation.set(rng(), rng() * 6, 0);
    scene.add(m);
    worldTreasures.push({ kind: 'treasure', type, mesh: m, pos: m.position, caught: false, T: { name: TREASURE_TYPES[type].name, r: 0.3, min: 1, item: true }, t: rng() * 9 });
  }
}
const woodMat = addCaustics(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 0.8, { grain: 5 });
function woodBox(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d, 2, 1, Math.max(1, Math.round(d)));
  return paint(g, (v, c) => { c.setRGB(0.32, 0.22, 0.13).multiplyScalar(0.7 + 0.5 * vnoise(v.z * 3 + v.x, v.y * 8)); if (vnoise(v.x * 2 + 9, v.z * 2) > 0.6) c.lerp(new THREE.Color(0.3, 0.4, 0.22), 0.6); });
}
function makeWreck(x, z, rot) {
  const g = new THREE.Group();
  const h = groundH(x, z);
  g.position.set(x, h - 0.6, z);
  g.rotation.set(0.05, rot, 0.28);  // 横にかたむいて沈んでいる
  const add = (geo, px, py, pz, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, woodMat); m.position.set(px, py, pz); m.rotation.set(rx, ry, rz); g.add(m); return m; };
  add(woodBox(3.2, 0.3, 14), 0, 0.2, 0);                       // 船底
  for (const s of [-1, 1]) {
    add(woodBox(0.25, 2.6, 13), s * 1.6, 1.4, 0, 0, 0, s * 0.18); // 船の横
    for (let i = 0; i < 6; i++) add(woodBox(0.3, 2.8, 0.25), s * 1.5, 1.4, -5.5 + i * 2.2, 0, 0, s * 0.18); // 肋骨
  }
  add(woodBox(3.6, 0.25, 4), 0, 2.7, -4.5);                    // 甲板（こわれて一部だけ）
  add(woodBox(1.2, 2.2, 0.25), 0, 1.4, -6.8);                  // 船首
  const mast = new THREE.Mesh(paint(new THREE.CylinderGeometry(0.18, 0.24, 11, 8), (v, c) => c.setRGB(0.3, 0.21, 0.12)), woodMat);
  mast.position.set(0.3, 5, 1); mast.rotation.set(0.5, 0, -0.9); g.add(mast);
  for (let i = 0; i < 7; i++) add(woodBox(0.3, 0.12, 1.5 + rng01() * 2), (rng01() - 0.5) * 9, -0.2 + 0.3, (rng01() - 0.5) * 16, 0, rng01() * 3, 0);
  scene.add(g);
  g.updateMatrixWorld(true);
  // 当たり判定：船体にそって楕円体を3つ
  for (const zz of [-4.5, 0, 4.5]) {
    const c = new V3(0, 1.2, zz).applyMatrix4(g.matrixWorld);
    staticColliders.push({ c, s: new V3(2.1, 1.6, 2.1), big: false, biome: biome(c.x, c.z) });
  }
  // 宝箱（船の横の砂の上）
  const side = new V3(Math.cos(rot), 0, -Math.sin(rot));
  const cp = new V3(x, 0, z).addScaledVector(side, 3.6);
  cp.y = groundH(cp.x, cp.z) + 0.25;
  const chest = new THREE.Group();
  chest.position.copy(cp); chest.rotation.y = rot;
  const box = new THREE.Mesh(woodBox(0.9, 0.5, 0.6), woodMat);
  const lid = new THREE.Group(); lid.position.set(0, 0.25, -0.3);
  const lidM = new THREE.Mesh(woodBox(0.9, 0.18, 0.6), woodMat); lidM.position.set(0, 0.09, 0.3); lid.add(lidM);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.65), new THREE.MeshStandardMaterial({ color: 0x9a8040, metalness: 0.8, roughness: 0.4 }));
  band.position.y = 0.1;
  const gold = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.45), new THREE.MeshStandardMaterial({ color: 0xffd050, metalness: 1, roughness: 0.25, emissive: 0x806020, emissiveIntensity: 0.4 }));
  gold.position.y = 0.22; gold.visible = false;
  chest.add(box, lid, band, gold);
  scene.add(chest);
  const ch = { kind: 'chest', mesh: chest, lid, gold, pos: chest.position, caught: false, opened: false, T: { name: '宝箱', r: 0.6, min: 1, pry: 2.4 } };
  chests.push(ch);
  wrecks.push({ id: wrecks.length, c: new V3(x, h, z), group: g, chest: ch });
}
let _wr = 1;
function rng01() { _wr = (_wr * 16807) % 2147483647; return _wr / 2147483647; }
{
  const rng = seeded(555);
  for (const [bx, bz] of [[-160, 140], [250, -210], [-320, -300]]) {
    let best = null;
    for (let i = 0; i < 300; i++) {
      const x = bx + (rng() - 0.5) * 120, z = bz + (rng() - 0.5) * 120;
      const s = slopeAt(x, z), b = biome(x, z);
      const score = s * 2 + b.rock + b.kelp + b.reef;
      if (!dens.some((d) => Math.hypot(d.c.x - x, d.c.z - z) < 25) && (!best || score < best.score)) best = { x, z, score };
    }
    makeWreck(best.x, best.z, rng() * 6.28);
  }
}
export function updateTreasures(dt) {
  const t = U.uTime.value;
  for (const w of worldTreasures) {
    const near = Math.abs(w.pos.x - P.pos.x) < 90 && Math.abs(w.pos.z - P.pos.z) < 90;
    w.mesh.visible = near && !w.caught;
    if (near && !w.caught) { w.mesh.rotation.y += dt * 0.8; w.mesh.material.emissiveIntensity = 0.25 + Math.max(0, Math.sin(t * 3 + w.t)) * 0.6; }
  }
  for (const wr of wrecks) wr.group.visible = wr.chest.mesh.visible = Math.abs(wr.c.x - P.pos.x) < 160 && Math.abs(wr.c.z - P.pos.z) < 160;
}
