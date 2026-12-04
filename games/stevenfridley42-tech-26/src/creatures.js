// 生き物：獲物・天敵・まわりの生き物
import {
  THREE, V3, SURFACE, UP, clamp, lerp, smooth, rand, pick, vnoise, scene, U, P, S, toast, paint, mergeGeos,
} from './core.js';
import { groundH, biome, dens, DEN_R, pushOutOfRocks, rocksNear, chunkHooks, pots } from './world.js';
import { Sfx } from './audio.js';
import { damage, inks } from './octopus.js';

const _a = new V3(), _b = new V3(), _c = new V3(), _away = new V3(), _want = new V3();

// ================= 魚の形と泳ぎ =================
// 体をくねらせて泳ぐ材質（頭が +z、長さ1で作って大きさは scale で決める）
function fishMat(freq, amp, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.18, side: THREE.DoubleSide, ...opts });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
#ifdef USE_INSTANCING
  vec3 ip = vec3(instanceMatrix[3]);
#else
  vec3 ip = vec3(modelMatrix[3]);
#endif
  float ph = ip.x * 0.7 + ip.z * 0.5 + ip.y * 0.3;
  float k = clamp(0.3 - position.z, 0.0, 1.5);
  transformed.x += sin(uTime * ${freq.toFixed(2)} + ph - position.z * 5.0) * ${amp.toFixed(3)} * k * k * 2.0;`);
  };
  return m;
}
const MATS = {
  fish: fishMat(11, 0.05),
  slow: fishMat(4, 0.06),
  shark: fishMat(3.2, 0.07),
  boss: fishMat(2.6, 0.06, { color: 0x6e6262 }),
  whale: fishMat(1.2, 0.03),
  body: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 }),
  shell: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }),
};
function tri(a, b, c, col) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...a, ...b, ...c]), 3));
  g.computeVertexNormals();
  return paint(g, (v, cc) => cc.copy(col));
}
function fishGeo(o) {
  const { h = 0.3, w = 0.12, tail = 0.3, tailUp = 1, tailDown = 1, dorsal = 0.12, top, belly, pattern } = o;
  const pts = [];
  const N = 20;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    let r = (h / 2) * Math.pow(Math.sin(Math.PI * t), 0.7) * (0.35 + 0.65 * smooth(0, 0.6, t));
    if (i === 0 || i === N) r = 0.002;
    pts.push(new THREE.Vector2(r, (t - 0.5)));
  }
  const body = new THREE.LatheGeometry(pts, 16);
  body.rotateX(Math.PI / 2);   // 体の軸を z に（頭が +z）
  body.scale(w / h, 1, 1);
  // 頭はやや下向きに丸く
  paint(body, (v, c) => {
    const t = smooth(-h * 0.25, h * 0.3, v.y);
    c.copy(belly).lerp(top, t);
    if (pattern) pattern(v, c);
    // 目
    const ez = 0.38, ey = h * 0.08;
    const de = Math.hypot((v.z - ez) * 1.3, v.y - ey);
    if (de < h * 0.09 && Math.abs(v.x) > w * 0.15) c.setRGB(0.02, 0.02, 0.02);
    else if (de < h * 0.13 && Math.abs(v.x) > w * 0.15) c.setRGB(0.85, 0.8, 0.6);
  });
  const fc = top.clone().multiplyScalar(0.9);
  const z0 = -0.47;
  const parts = [
    body,
    tri([0, 0, z0], [0, tail * tailUp, z0 - tail * 0.85], [0, 0, z0 - tail * 0.4], fc),
    tri([0, 0, z0], [0, 0, z0 - tail * 0.4], [0, -tail * tailDown, z0 - tail * 0.85 * tailDown], fc),
    tri([0, h * 0.42, 0.18], [0, h * 0.42 + dorsal, -0.02], [0, h * 0.35, -0.25], fc),
    tri([0, -h * 0.38, -0.15], [0, -h * 0.4 - dorsal * 0.4, -0.3], [0, -h * 0.3, -0.36], fc),
  ];
  for (const s of [-1, 1]) parts.push(tri([s * w * 0.45, -h * 0.12, 0.2], [s * (w * 0.45 + 0.12), -h * 0.28, 0.02], [s * w * 0.45, -h * 0.18, 0.06], fc));
  return mergeGeos(parts);
}
const C = (r, g, b) => new THREE.Color(r, g, b);
const GEO = {
  smallfish: fishGeo({ h: 0.27, w: 0.1, tail: 0.28, top: C(0.25, 0.42, 0.6), belly: C(0.88, 0.9, 0.92), pattern: (v, c) => { if (Math.abs(v.y - 0.01) < 0.025) c.setRGB(0.95, 0.82, 0.25); } }),
  bream: fishGeo({ h: 0.44, w: 0.13, tail: 0.3, dorsal: 0.16, top: C(0.28, 0.3, 0.34), belly: C(0.78, 0.8, 0.82), pattern: (v, c) => { c.multiplyScalar(0.9 + 0.15 * Math.sin(v.z * 40)); } }),
  sardine: fishGeo({ h: 0.2, w: 0.08, tail: 0.25, dorsal: 0.06, top: C(0.2, 0.35, 0.55), belly: C(0.9, 0.92, 0.95), pattern: (v, c) => { if (v.y > 0 && v.y < 0.03 && Math.sin(v.z * 60) > 0.3) c.multiplyScalar(0.4); } }),
  grouper: fishGeo({ h: 0.36, w: 0.22, tail: 0.24, dorsal: 0.1, top: C(0.38, 0.3, 0.2), belly: C(0.62, 0.55, 0.42), pattern: (v, c) => { if (vnoise(v.x * 18 + v.z * 25, v.y * 30) > 0.62) c.multiplyScalar(0.55); if (v.z > 0.42 && v.y < 0 && v.y > -0.04) c.setRGB(0.1, 0.05, 0.04); } }),
  shark: fishGeo({ h: 0.2, w: 0.17, tail: 0.3, tailUp: 1.25, tailDown: 0.6, dorsal: 0.2, top: C(0.34, 0.4, 0.47), belly: C(0.9, 0.9, 0.88), pattern: (v, c) => { if (v.z > 0.42 && v.y < -0.02 && v.y > -0.045) c.setRGB(0.15, 0.08, 0.08); for (let i = 0; i < 5; i++) if (Math.abs(v.z - (0.26 - i * 0.025)) < 0.004 && Math.abs(v.y) < 0.04) c.multiplyScalar(0.6); } }),
  whale: fishGeo({ h: 0.2, w: 0.2, tail: 0.14, tailUp: 0.2, tailDown: 0.2, dorsal: 0.03, top: C(0.18, 0.2, 0.24), belly: C(0.55, 0.57, 0.6), pattern: (v, c) => { if (v.y < -0.02 && Math.sin(v.x * 300) > 0.6) c.multiplyScalar(0.8); } }),
};
// サメの胸びれは大きく
{
  const fc = C(0.32, 0.38, 0.45);
  GEO.shark = mergeGeos([GEO.shark,
    tri([0.08, -0.05, 0.18], [0.32, -0.12, -0.02], [0.08, -0.06, 0.02], fc),
    tri([-0.08, -0.05, 0.18], [-0.32, -0.12, -0.02], [-0.08, -0.06, 0.02], fc)]);
  // クジラの尾びれは横向き
  const wc = C(0.16, 0.18, 0.22);
  GEO.whale = mergeGeos([GEO.whale,
    tri([0, 0, -0.47], [0.16, 0, -0.56], [0, 0, -0.52], wc), tri([0, 0, -0.47], [-0.16, 0, -0.56], [0, 0, -0.52], wc),
    tri([0.08, -0.05, 0.2], [0.2, -0.09, 0.08], [0.08, -0.06, 0.1], wc), tri([-0.08, -0.05, 0.2], [-0.2, -0.09, 0.08], [-0.08, -0.06, 0.1], wc)]);
}
function fishMesh(geo, mat, len) { const m = new THREE.Mesh(geo, mat); m.scale.setScalar(len); return m; }

// ---------- 甲殻類・貝など ----------
const sphereG = new THREE.SphereGeometry(1, 14, 10);
const boxG = new THREE.BoxGeometry(1, 1, 1);
const coneG = new THREE.ConeGeometry(1, 1, 7);
const matC = {};
function M(color, o = {}) { const k = color + JSON.stringify(o); return matC[k] || (matC[k] = new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o })); }
function part(geo, mat, sx, sy, sz, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); return m; }
function legsOn(g, n, color, span, y, zs, len, thick = 0.035) {
  const legs = [];
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const L = new THREE.Group(); L.position.set(s * span, y, zs + i * 0.16);
    const up = part(boxG, M(color), len, thick, thick, s * len / 2, 0.05, 0); up.rotation.z = s * 0.35;
    const lo = new THREE.Group(); lo.position.set(s * len * 0.95, 0.18, 0);
    lo.add(part(boxG, M(color), len * 0.9, thick * 0.8, thick * 0.8, s * len * 0.4, -0.12, 0));
    lo.children[0].rotation.z = s * -0.6;
    L.add(up, lo); L.rotation.y = s * (i - (n - 1) / 2) * -0.35;
    g.add(L); legs.push(L);
  }
  return legs;
}
const carapaceG = paint(new THREE.SphereGeometry(1, 18, 12).scale(0.5, 0.2, 0.38), (v, c) => {
  c.setRGB(0.78, 0.32, 0.16).lerp(C(0.95, 0.75, 0.55), smooth(0.02, -0.12, v.y));
  if (v.y > 0.08 && vnoise(v.x * 12, v.z * 12) > 0.65) c.multiplyScalar(0.7);
});
function makeCrab() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(carapaceG, MATS.shell)).position.y = 0.25;
  const legs = legsOn(g, 4, 0xa8401e, 0.36, 0.24, -0.26, 0.28);
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.3, 0.24, 0.3); arm.rotation.y = s * -0.5;
    arm.add(part(boxG, M(0xb4441f), 0.06, 0.06, 0.25, 0, 0, 0.12));
    arm.add(part(sphereG, M(0xc85028), 0.1, 0.08, 0.16, 0, 0, 0.32));
    arm.add(part(coneG, M(0x2a1208), 0.035, 0.14, 0.035, s * 0.03, 0.02, 0.48)).rotation.x = Math.PI / 2;
    g.add(arm);
  }
  for (const s of [-1, 1]) { g.add(part(boxG, M(0xa8401e), 0.02, 0.1, 0.02, s * 0.08, 0.36, 0.3)); g.add(part(sphereG, M(0x111111), 0.035, 0.035, 0.035, s * 0.08, 0.42, 0.3)); }
  return { g, anim: (t, sp) => legs.forEach((L, i) => { L.children[1].rotation.x = Math.sin(t * 16 * (0.3 + sp) + i * 1.3) * 0.45 * Math.min(1, sp + 0.08); }) };
}
const snailShellG = (() => {
  const pts = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector2(0.32 * Math.pow(1 - t, 0.9) * (1 + 0.12 * Math.sin(t * 40)) + 0.01, t * 0.75)); }
  const g = new THREE.LatheGeometry(pts, 14);
  const pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); pa.setX(i, pa.getX(i) + Math.sin(y * 9) * 0.04); pa.setZ(i, pa.getZ(i) + Math.cos(y * 9) * 0.04); }
  g.computeVertexNormals();
  return g;
})();
function makeHermit() {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(paint(snailShellG.clone(), (v, c) => c.setRGB(0.75, 0.65, 0.5).multiplyScalar(0.8 + 0.25 * Math.sin(v.y * 40))), MATS.shell);
  shell.rotation.x = -1.2; shell.position.set(0, 0.25, -0.15); g.add(shell);
  const legs = legsOn(g, 2, 0xd24a2a, 0.12, 0.15, 0.08, 0.2, 0.03);
  g.add(part(sphereG, M(0xd8552c), 0.09, 0.07, 0.12, 0.08, 0.18, 0.28));
  for (const s of [-1, 1]) g.add(part(sphereG, M(0x111111), 0.025, 0.025, 0.025, s * 0.05, 0.27, 0.25));
  return { g, anim: (t, sp) => legs.forEach((L, i) => { L.children[1].rotation.x = Math.sin(t * 10 + i) * 0.4 * Math.min(1, sp + 0.05); }) };
}
function makeSnail() {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(paint(snailShellG.clone(), (v, c) => { c.setRGB(0.45, 0.33, 0.22).lerp(C(0.75, 0.62, 0.45), smooth(0.3, 0.7, vnoise(v.y * 18, v.x * 10))); }), MATS.shell);
  shell.rotation.x = -0.9; shell.scale.setScalar(1.2); shell.position.y = 0.12; g.add(shell);
  g.add(part(sphereG, M(0x6a5a48), 0.2, 0.06, 0.28, 0, 0.05, 0.1));
  return { g, anim: () => {} };
}
function makeShrimp() {
  const g = new THREE.Group(); const c = M(0xf0a07e, { transparent: true, opacity: 0.88, roughness: 0.3 });
  const segs = [];
  for (let i = 0; i < 6; i++) { const s = part(sphereG, c, 0.11 - i * 0.012, 0.1 - i * 0.01, 0.12, 0, -i * i * 0.012, 0.28 - i * 0.14); g.add(s); segs.push(s); }
  const fan = part(coneG, c, 0.1, 0.16, 0.025, 0, -0.32, -0.6); fan.rotation.x = 0.4; g.add(fan);
  for (const s of [-1, 1]) {
    const ant = part(boxG, M(0xf6c0a0), 0.008, 0.008, 0.9, s * 0.04, 0.05, 0.8); ant.rotation.set(-0.25, s * 0.2, 0); g.add(ant);
    g.add(part(sphereG, M(0x111111), 0.025, 0.025, 0.025, s * 0.06, 0.06, 0.38));
  }
  const legs = [];
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const L = part(boxG, M(0xf6b090), 0.008, 0.12, 0.008, s * 0.05, -0.1, 0.25 - i * 0.08); g.add(L); legs.push(L); }
  return { g, anim: (t, sp) => { segs.forEach((s, i) => { s.position.y = -i * i * 0.012 + Math.sin(t * 10 + i) * 0.01 * (1 + sp); }); legs.forEach((L, i) => { L.rotation.x = Math.sin(t * 18 + i) * 0.5; }); } };
}
const clamG = paint(new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), (v, c) => {
  const a = Math.atan2(v.z, v.x);
  c.setRGB(0.82, 0.74, 0.6).multiplyScalar(0.75 + 0.25 * Math.abs(Math.sin(a * 9))).lerp(C(0.55, 0.4, 0.5), smooth(0.6, 0.2, v.y) * 0.5);
});
function makeClam() {
  const g = new THREE.Group();
  const top = new THREE.Mesh(clamG, MATS.shell); top.scale.set(0.4, 0.17, 0.32); top.position.y = 0.07;
  const bot = new THREE.Mesh(clamG, MATS.shell); bot.scale.set(0.4, 0.1, 0.32); bot.position.y = 0.07; bot.rotation.x = Math.PI;
  g.add(top, bot);
  return { g, anim: (t) => { top.rotation.x = -Math.max(0, Math.sin(t * 0.6)) * 0.12; } };
}
const flounderG = paint(new THREE.SphereGeometry(1, 20, 10).scale(0.32, 0.05, 0.5), (v, c) => {
  c.setRGB(0.6, 0.53, 0.4).multiplyScalar(0.7 + 0.5 * vnoise(v.x * 25, v.z * 25));
  if (vnoise(v.x * 9 + 3, v.z * 9) > 0.7) c.setRGB(0.35, 0.3, 0.24);
});
function makeFlounder() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(flounderG, MATS.body)).position.y = 0.05;
  g.add(part(coneG, M(0x8a7a5a), 0.18, 0.2, 0.02, 0, 0.05, -0.56)).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) g.add(part(sphereG, M(0x1a1a10), 0.03, 0.03, 0.03, s * 0.04, 0.09, 0.3));
  return { g, anim: () => {} };
}
function makeLobster() {
  const g = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const seg = part(sphereG, M(i % 2 ? 0x7a2a18 : 0x92341e), 0.24 - i * 0.022, 0.19 - i * 0.017, 0.2, 0, 0.25, 0.42 - i * 0.21);
    g.add(seg);
  }
  g.add(part(coneG, M(0x92341e), 0.25, 0.25, 0.05, 0, 0.25, -1.1));
  for (const s of [-1, 1]) {
    const a = part(boxG, M(0xd9824a), 0.025, 0.025, 1.8, s * 0.1, 0.42, 1.35); a.rotation.set(-0.25, s * 0.28, 0); g.add(a);
    g.add(part(sphereG, M(0x111111), 0.03, 0.03, 0.03, s * 0.1, 0.36, 0.55));
  }
  const legs = legsOn(g, 4, 0x6a2214, 0.18, 0.15, -0.1, 0.32, 0.03);
  return { g, anim: (t, sp) => legs.forEach((L, i) => { L.children[1].rotation.x = Math.sin(t * 9 + i) * 0.35 * Math.min(1, sp + 0.05); }) };
}
function makeFishPrey(geoKey, len) { return () => { const g = new THREE.Group(); g.add(fishMesh(GEO[geoKey], MATS.fish, len)); return { g, anim: () => {} }; }; }

// ================= 獲物の種類 =================
export const PREY = {
  crab: { name: 'カニ', food: 22, xp: 2, min: 1, r: 0.4, notice: 5, speed: 0.9, flee: 3.6, floor: 0.02, make: makeCrab, w: { sand: 0.5, rock: 0.8, reef: 0.6, grass: 0.4, kelp: 0.3, deep: 0.25 } },
  hermit: { name: 'ヤドカリ', food: 14, xp: 1.5, min: 1, r: 0.3, notice: 3, speed: 0.4, flee: 0, hide: true, floor: 0.0, make: makeHermit, pry: 0.7, w: { sand: 0.6, reef: 0.6, grass: 0.3 } },
  shrimp: { name: 'エビ', food: 12, xp: 1, min: 1, r: 0.3, notice: 4, speed: 1.1, flee: 7, floor: 0.7, make: makeShrimp, w: { kelp: 0.8, grass: 0.8, reef: 0.5, deep: 0.6, rock: 0.3 } },
  clam: { name: '二枚貝', food: 20, xp: 2, min: 1, r: 0.35, notice: 0, speed: 0, flee: 0, floor: 0.0, make: makeClam, pry: 1.3, w: { sand: 0.9, grass: 0.6 } },
  snail: { name: '巻貝', food: 18, xp: 2, min: 2, r: 0.35, notice: 2, speed: 0.15, flee: 0, hide: true, floor: 0.0, make: makeSnail, pry: 1.0, w: { rock: 0.7, kelp: 0.6, reef: 0.3 } },
  flounder: { name: 'ヒラメ', food: 26, xp: 3, min: 2, r: 0.5, notice: 3, speed: 0, flee: 5, floor: 0.02, make: makeFlounder, sneaky: true, w: { sand: 0.8, grass: 0.2 } },
  fish: { name: '小魚', food: 15, xp: 1.5, min: 2, r: 0.35, notice: 7, speed: 2, flee: 7.5, school: true, make: makeFishPrey('smallfish', 0.5), w: {} },
  lobster: { name: 'イセエビ', food: 36, xp: 4, min: 3, r: 0.6, notice: 4, speed: 0.6, flee: 3, floor: 0.0, make: makeLobster, bite: 6, rocky: true, w: { rock: 1, reef: 0.3 } },
  bream: { name: 'クロダイ', food: 50, xp: 6, min: 4, r: 0.6, notice: 8, speed: 1.4, flee: 5.5, make: makeFishPrey('bream', 1.1), w: { reef: 0.5, kelp: 0.5, rock: 0.3 } },
};
const POP_TOTAL = 64, SCHOOLS = 4;
export const prey = [];
const schools = [];
function validSpot(x, z) {
  if (Math.abs(x) > 600 || Math.abs(z) > 600) return false;
  if (dens.some((d) => Math.abs(d.c.x - x) < DEN_R + 1.5 && Math.abs(d.c.z - z) < DEN_R + 1.5)) return false;
  if (rocksNear(x, z, (r) => Math.hypot(r.c.x - x, r.c.z - z) < Math.max(r.s.x, r.s.z) + 0.5)) return false;
  return true;
}
function spotAround(minD, maxD) {
  for (let i = 0; i < 30; i++) {
    const a = rand(0, 6.28), d = rand(minD, maxD);
    const x = P.pos.x + Math.cos(a) * d, z = P.pos.z + Math.sin(a) * d;
    if (validSpot(x, z)) return [x, z];
  }
  return null;
}
export function spawnPrey(type, x, z, y) {
  const T = PREY[type];
  const vis = T.make();
  scene.add(vis.g);
  const p = {
    type, T, mesh: vis.g, anim: vis.anim, pos: new V3(x, y ?? groundH(x, z) + (T.floor ?? 2), z), vel: new V3(),
    heading: rand(0, 6.28), fleeT: 0, pause: 0, caught: false, t: rand(0, 10), bob: rand(0, 6), school: null, off: new V3(), hidden: 0,
  };
  if (type === 'bream') p.pos.y = groundH(x, z) + rand(1.5, 5);
  prey.push(p);
  return p;
}
function spawnSchool(x, z) {
  const s = { pos: new V3(x, groundH(x, z) + rand(3, 9), z), vel: new V3(rand(-1, 1), 0, rand(-1, 1)).setLength(2), fleeT: 0, members: [] };
  const n = 8 + Math.floor(Math.random() * 6);
  for (let i = 0; i < n; i++) {
    const p = spawnPrey('fish', x, z, s.pos.y);
    p.school = s; p.off.set(rand(-1.8, 1.8), rand(-0.9, 0.9), rand(-1.8, 1.8));
    p.pos.add(p.off);
    s.members.push(p);
  }
  schools.push(s);
}
export function removePrey(p) {
  scene.remove(p.mesh);
  const i = prey.indexOf(p); if (i >= 0) prey.splice(i, 1);
  if (p.school) { const k = p.school.members.indexOf(p); if (k >= 0) p.school.members.splice(k, 1); }
}
function chooseType(b) {
  const types = Object.keys(PREY).filter((k) => !PREY[k].school);
  let sum = 0; const ws = types.map((k) => { const w = PREY[k].w; const v = (w.sand || 0) * b.sand + (w.rock || 0) * b.rock + (w.reef || 0) * b.reef + (w.kelp || 0) * b.kelp + (w.grass || 0) * b.grass + (w.deep || 0) * b.deep; sum += v; return v; });
  let r = Math.random() * sum;
  for (let i = 0; i < types.length; i++) { r -= ws[i]; if (r <= 0) return types[i]; }
  return 'crab';
}
export function populate(initial) {
  for (const p of [...prey]) if (!p.caught && p.pos.distanceTo(P.pos) > 110) removePrey(p);
  for (const s of [...schools]) if (s.members.length === 0) schools.splice(schools.indexOf(s), 1);
  let count = prey.filter((p) => !p.school && !p.caught).length;
  let guard = 0;
  while (count < POP_TOTAL && guard++ < (initial ? 400 : 6)) {
    const spot = spotAround(initial ? 6 : 40, 90);
    if (!spot) continue;
    const [x, z] = spot;
    const type = chooseType(biome(x, z));
    if (PREY[type].rocky) {
      let rk = null;
      rocksNear(x, z, (r) => { if (!rk && r.s.x > 1) rk = r; });
      if (!rk) continue;
      const a = rand(0, 6.28), d = rk.s.x + 0.7;
      spawnPrey(type, rk.c.x + Math.cos(a) * d, rk.c.z + Math.sin(a) * d);
    } else spawnPrey(type, x, z);
    count++;
  }
  while (schools.length < SCHOOLS) {
    const spot = spotAround(initial ? 15 : 45, 90);
    if (!spot || biome(spot[0], spot[1]).deep > 0.7) break;
    spawnSchool(spot[0], spot[1]);
  }
}
function updatePrey(dt) {
  const noticeK = 0.1 + 0.9 * P.vis;
  for (const s of schools) {
    const d = s.pos.distanceTo(P.pos);
    if (d < PREY.fish.notice * noticeK + 1.5) s.fleeT = 2;
    s.fleeT -= dt;
    if (s.fleeT > 0) {
      _away.subVectors(s.pos, P.pos).setY(0).normalize();
      s.vel.lerp(_away.multiplyScalar(PREY.fish.flee), 1 - Math.exp(-4 * dt));
    } else {
      s.vel.applyAxisAngle(UP, rand(-0.6, 0.6) * dt);
      s.vel.setLength(lerp(s.vel.length(), 1.8, dt));
    }
    s.pos.addScaledVector(s.vel, dt);
    const gh = groundH(s.pos.x, s.pos.z);
    s.pos.y = clamp(s.pos.y + Math.sin(s.fleeT) * dt * 0.2, gh + 2, SURFACE - 4);
    if (Math.abs(s.pos.x) > 590) s.vel.x -= Math.sign(s.pos.x) * dt * 3;
    if (Math.abs(s.pos.z) > 590) s.vel.z -= Math.sign(s.pos.z) * dt * 3;
  }
  for (const p of prey) {
    if (p.caught) continue;
    const T = p.T;
    p.t += dt;
    let speed = 0;
    if (p.school) {
      _a.copy(p.school.pos).add(p.off);
      _a.x += Math.sin(p.t * 1.3 + p.bob) * 0.5; _a.y += Math.sin(p.t * 1.1 + p.bob) * 0.3;
      _b.copy(p.pos);
      p.pos.lerp(_a, 1 - Math.exp(-3 * dt));
      p.vel.subVectors(p.pos, _b).divideScalar(Math.max(dt, 1e-4));
      speed = p.vel.length();
      if (speed > 0.05) p.heading = Math.atan2(p.vel.x, p.vel.z);
    } else {
      const d = p.pos.distanceTo(P.pos);
      const noticed = d < T.notice * noticeK;
      if (T.hide) {
        // ヤドカリ・巻貝：気づくと殻にこもる
        p.hidden = noticed ? 2 : Math.max(0, p.hidden - dt);
        if (p.hidden <= 0) { p.heading += rand(-1, 1) * dt; speed = T.speed; }
      } else if (T.sneaky) {
        // ヒラメ：じっと砂にまぎれ、近づかれると泳いで逃げる
        if (noticed && p.fleeT <= 0 && d < T.notice) p.fleeT = 1.2;
        if (p.fleeT > 0) { p.fleeT -= dt; speed = T.flee; _away.subVectors(p.pos, P.pos); p.heading = Math.atan2(_away.x, _away.z); }
      } else if (T.speed > 0) {
        if (noticed) p.fleeT = 1.6;
        if (p.fleeT > 0) {
          p.fleeT -= dt;
          _away.subVectors(p.pos, P.pos).setY(0).normalize();
          let da = Math.atan2(_away.x, _away.z) - p.heading; da = Math.atan2(Math.sin(da), Math.cos(da));
          p.heading += da * Math.min(1, dt * 8);
          speed = T.flee * (p.type === 'shrimp' ? (p.fleeT > 1.0 ? 1 : 0.35) : 1);
        } else {
          p.pause -= dt;
          if (p.pause < 0) { p.heading += rand(-1, 1) * dt * 2.5; speed = T.speed; if (Math.random() < dt * 0.25) p.pause = rand(0.5, 2.5); }
        }
      }
      p.pos.x += Math.sin(p.heading) * speed * dt;
      p.pos.z += Math.cos(p.heading) * speed * dt;
      if (Math.abs(p.pos.x) > 600 || Math.abs(p.pos.z) > 600) p.heading += Math.PI * dt * 2;
      const gh = groundH(p.pos.x, p.pos.z);
      if (T.floor !== undefined) p.pos.y = gh + T.floor + (p.type === 'shrimp' ? Math.sin(p.t * 1.5 + p.bob) * 0.3 : 0);
      else p.pos.y = clamp(p.pos.y + Math.sin(p.t * 0.5 + p.bob) * dt * 0.3, gh + 1.2, SURFACE - 3);
      if (pushOutOfRocks(p.pos, T.r * 0.6)) p.heading += 1.2;
      for (const dn of dens) if (Math.abs(dn.c.x - p.pos.x) < DEN_R + 1 && p.pos.distanceTo(dn.c) < DEN_R + 1) { p.heading += Math.PI; p.pos.addScaledVector(_away.subVectors(p.pos, dn.c).setY(0).normalize(), 0.2); }
    }
    p.mesh.position.copy(p.pos);
    p.mesh.rotation.y = p.heading;
    if (T.hide) p.mesh.children.forEach((c, i) => { if (i > 0) c.visible = p.hidden <= 0; });
    p.anim(p.t, speed);
  }
}

// ================= 天敵：サメ =================
export const sharks = [];
export function spawnShark(boss = false) {
  let x, z;
  for (let i = 0; i < 30; i++) {
    const a = rand(0, 6.28), d = rand(70, 110);
    x = clamp(P.pos.x + Math.cos(a) * d, -590, 590); z = clamp(P.pos.z + Math.sin(a) * d, -590, 590);
    if (groundH(x, z) < SURFACE - 12) break;
  }
  const g = fishMesh(GEO.shark, boss ? MATS.boss : MATS.shark, boss ? 11 : rand(4.5, 6));
  scene.add(g);
  const s = { g, kind: 'big', big: boss ? 'boss' : 'shark', boss, caught: false,
    T: boss ? { name: '大ザメ「キバ」', r: 1.8, min: 5, power: 2.1, food: 0, xp: 30 } : { name: 'サメ', r: 1.1, min: 5, power: 1.4, food: 70, xp: 16 }, pos: new V3(x, 0, z), dir: new V3(rand(-1, 1), 0, rand(-1, 1)).normalize(), speed: 3, state: 'patrol', timer: 0, lose: 0, wp: new V3(), t: rand(0, 10), orbit: Math.random() < 0.5 ? 1 : -1 };
  s.pos.y = clamp(groundH(x, z) + rand(6, 14), -60, SURFACE - 6);
  newWaypoint(s);
  sharks.push(s);
  return s;
}
function newWaypoint(s) {
  const a = rand(0, 6.28), d = rand(30, 90);
  const x = clamp(P.pos.x + Math.cos(a) * d, -590, 590), z = clamp(P.pos.z + Math.sin(a) * d, -590, 590);
  s.wp.set(x, clamp(groundH(x, z) + rand(5, 15), -65, SURFACE - 6), z);
}
function distToSegment(p, a, b) {
  _a.subVectors(b, a); _b.subVectors(p, a);
  const t = clamp(_b.dot(_a) / Math.max(_a.lengthSq(), 1e-6), 0, 1);
  return _b.sub(_a.multiplyScalar(t)).length();
}
function updateSharks(dt) {
  const nightMul = lerp(0.6, 1, S.daylight);
  const tut = S.tutorial && !S.tutorial.done;
  for (const s of sharks) {
    s.t += dt;
    if (s.caught) { thrash(s, dt); continue; }
    const toP = _c.subVectors(P.pos, s.pos);
    const d = toP.length();
    const sight = (s.boss ? 45 : 28) * nightMul;
    let spd = 3.2;
    if (s.state === 'patrol') {
      _want.subVectors(s.wp, s.pos);
      if (_want.length() < 6 || s.pos.distanceTo(P.pos) > 150) newWaypoint(s);
      const facing = s.dir.dot(toP) / Math.max(d, 0.01);
      if (!tut && P.alive && !P.inDen && !P.inPot && ((d < sight * P.vis && facing > -0.1) || d < 6 * P.vis)) {
        s.state = 'stalk'; s.timer = d > 12 ? rand(3, 5) : 0.8; s.lose = 0;
        toast('サメがこちらに気づいた…！', 'warn');
      }
    } else if (s.state === 'stalk' || s.state === 'hunt') {
      S.hunted = true;
      const hidden = (P.vis < 0.25 && d > 3.5) || P.inDen || P.inPot;
      s.lose = hidden ? s.lose + dt * (P.inDen || P.inPot ? 2 : 1) : Math.max(0, s.lose - dt);
      if (s.lose > 2.5 || d > sight * 2) { s.state = 'patrol'; newWaypoint(s); toast(s.boss ? 'キバが見失った…' : 'サメが見失った…', 'good'); P.c.escape++; }
      if (s.state === 'stalk') {
        // まわりをぐるぐる回ってから襲う
        _want.crossVectors(UP, toP).normalize().multiplyScalar(s.orbit).addScaledVector(toP.clone().normalize(), (d - 9) * 0.15);
        _want.y += (P.pos.y + 2 - s.pos.y) * 0.1;
        spd = 5; s.timer -= dt;
        if (s.timer < 0) { s.state = 'hunt'; toast('サメが襲ってくる！ 逃げろ！', 'warn'); }
      } else {
        _want.copy(toP).addScaledVector(P.vel, 0.35);
        spd = s.boss ? 10.5 : 9;
        if (P.alive && d < (s.boss ? 2.6 : 1.4) + P.sc * 0.4) {
          damage((s.boss ? 75 : 45) / (0.6 + 0.4 * P.sc), s.boss ? 'キバにかまれた！' : 'サメにかまれた！', true);
          P.vel.addScaledVector(toP.clone().normalize(), 9);
          s.state = 'retreat'; s.timer = 5;
        }
      }
      if (P.inInk && d > 2) { s.state = 'confused'; s.timer = s.boss ? 4 : 7; P.c.escape++; toast('墨にかくれた！ サメが見失った', 'good'); }
      else for (const ink of inks) {
        if (ink.r < 1) continue;
        if (ink.pos.distanceTo(s.pos) < ink.r + 1 || distToSegment(ink.pos, s.pos, P.pos) < ink.r * 0.8) { s.state = 'confused'; s.timer = s.boss ? 4 : 7; P.c.escape++; toast('サメが墨で目をくらませた！', 'good'); break; }
      }
    } else if (s.state === 'retreat') {
      _want.copy(toP).multiplyScalar(-1); _want.y += 2;
      spd = 6; s.timer -= dt;
      if (s.timer < 0) { s.state = 'patrol'; newWaypoint(s); }
    } else if (s.state === 'confused') {
      _want.copy(s.dir).applyAxisAngle(UP, Math.sin(s.t * 2) * 1.5);
      if (d < 12) _want.addScaledVector(toP, -0.3);
      spd = 2.5; s.timer -= dt;
      if (s.timer < 0) { s.state = 'patrol'; newWaypoint(s); }
    }
    avoidAndMove(s, dt, spd, s.state === 'hunt' ? 2.6 : 1.3, 2.5);
  }
}
function avoidAndMove(s, dt, spd, turn, clearance) {
  const gh = groundH(s.pos.x, s.pos.z);
  if (_want.lengthSq() < 1e-6) _want.copy(s.dir);
  _want.normalize();
  if (s.pos.y < gh + clearance) _want.y += 1.2;
  if (s.pos.y > SURFACE - 3) _want.y -= 1.2;
  for (const dn of dens) if (Math.abs(dn.c.x - s.pos.x) < 12 && Math.abs(dn.c.z - s.pos.z) < 12) { const dd = s.pos.distanceTo(dn.c); if (dd < DEN_R + 3.5) _want.addScaledVector(_away.subVectors(s.pos, dn.c).normalize(), 2); }
  if (Math.abs(s.pos.x) > 590) _want.x -= Math.sign(s.pos.x);
  if (Math.abs(s.pos.z) > 590) _want.z -= Math.sign(s.pos.z);
  _want.normalize();
  s.dir.lerp(_want, 1 - Math.exp(-turn * dt)).normalize();
  s.speed = lerp(s.speed, spd, 1 - Math.exp(-1.5 * dt));
  s.pos.addScaledVector(s.dir, s.speed * dt);
  s.pos.y = Math.max(s.pos.y, groundH(s.pos.x, s.pos.z) + 1);
  s.g.position.copy(s.pos);
  s.g.lookAt(_a.copy(s.pos).add(s.dir));
}

// ================= 天敵：大ハタ（待ち伏せ） =================
export const groupers = [];
function updateGroupers(dt) {
  // 近くのサンゴ礁・岩場に最大2匹
  if (groupers.length < 2 && Math.random() < dt * 0.3) {
    const a = rand(0, 6.28), d = rand(40, 70);
    const x = P.pos.x + Math.cos(a) * d, z = P.pos.z + Math.sin(a) * d;
    const b = biome(x, z);
    if (b.reef + b.rock > 0.5 && validSpot(x, z)) {
      const g = fishMesh(GEO.grouper, MATS.slow, rand(2.2, 2.8));
      scene.add(g);
      groupers.push({ g, home: new V3(x, groundH(x, z) + 1.4, z), pos: new V3(x, groundH(x, z) + 1.4, z), dir: new V3(1, 0, 0), speed: 0, state: 'lurk', timer: 0, t: rand(0, 9), kind: 'big', big: 'grouper', caught: false, T: { name: '大ハタ', r: 0.9, min: 4, power: 1.0, food: 55, xp: 10 } });
    }
  }
  for (const gr of [...groupers]) {
    gr.t += dt;
    if (gr.caught) { thrash(gr, dt); continue; }
    const d = gr.pos.distanceTo(P.pos);
    if (d > 130) { scene.remove(gr.g); groupers.splice(groupers.indexOf(gr), 1); continue; }
    const tut = S.tutorial && !S.tutorial.done;
    let spd = 0.4;
    _c.subVectors(P.pos, gr.pos);
    if (gr.state === 'lurk') {
      _want.subVectors(gr.home, gr.pos).add(new V3(Math.sin(gr.t * 0.3) * 3, 0, Math.cos(gr.t * 0.25) * 3));
      if (_want.length() < 0.5) _want.copy(gr.dir);
      if (!tut && P.alive && P.stage <= 3 && !P.inDen && !P.inPot && d < 8 * P.vis && d > 1) {
        gr.state = 'lunge'; gr.timer = 0.9; Sfx.noiseBurst(0.4, 0.4, 300);
        toast('大きなハタが飛びかかってきた！', 'warn');
      }
    } else if (gr.state === 'lunge') {
      S.hunted = true;
      _want.copy(_c); spd = 11; gr.timer -= dt;
      if (P.alive && d < 0.9 + P.sc * 0.35) {
        damage(30 / (0.6 + 0.4 * P.sc), 'ハタに食いつかれた！', true);
        P.vel.addScaledVector(_c.normalize(), 6);
        gr.state = 'rest'; gr.timer = 6;
      } else if (gr.timer < 0) { gr.state = 'rest'; gr.timer = 5; }
    } else {
      _want.subVectors(gr.home, gr.pos); spd = 1; gr.timer -= dt;
      if (gr.timer < 0) gr.state = 'lurk';
    }
    avoidAndMove(gr, dt, spd, gr.state === 'lunge' ? 5 : 1.2, 0.8);
  }
}

// ================= 天敵：ウツボ（岩にすむ） =================
import { Tube } from './tube.js';
const eelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide });
function eelColor(t, ring, i) {
  const n = vnoise(i * 1.3, ring * 7) * 0.6 + vnoise(i * 3.1, ring * 17) * 0.4;
  return new THREE.Color(0.4, 0.38, 0.1).lerp(new THREE.Color(0.9, 0.85, 0.4), n > 0.55 ? 0.85 : 0);
}
export const eels = [];
chunkHooks.create.push((ch, rng) => {
  ch.data.eels = [];
  for (const r of ch.rocks) {
    if (!r.big || (r.biome.rock + r.biome.reef) < 0.35 || rng() > 0.35) continue;
    const a = rng() * 6.28;
    const normal = new V3(Math.cos(a), 0.12, Math.sin(a)).normalize();
    const home = new V3(r.c.x + normal.x * r.s.x * 0.92, 0, r.c.z + normal.z * r.s.z * 0.92);
    home.y = Math.max(groundH(home.x, home.z) + 0.5, r.c.y);
    const tube = new Tube(16, 9, eelMat, eelColor);
    for (let i = 0; i < 16; i++) tube.radii[i] = 0.15 - (i / 15) * 0.04 + (i === 15 ? 0.02 : 0);
    scene.add(tube.mesh);
    const head = new THREE.Group();
    head.add(part(sphereG, M(0x5e5a1c), 0.17, 0.17, 0.3, 0, 0, 0.08));
    head.add(part(sphereG, M(0x5e5a1c), 0.13, 0.06, 0.22, 0, -0.1, 0.15));
    for (const s of [-1, 1]) head.add(part(sphereG, M(0x050505), 0.04, 0.04, 0.04, s * 0.1, 0.07, 0.22));
    scene.add(head);
    const e = { tube, head, home, normal, ext: 0.6, target: 0.6, cd: 0, lunge: 0, aim: normal.clone(), t: rng() * 9, hit: false, mouth: head.children[1], kind: 'big', big: 'eel', caught: false, dead: false, T: { name: 'ウツボ', r: 0.45, min: 3, power: 0.7, food: 40, xp: 7 } };
    e.pos = head.position;
    ch.data.eels.push(e); eels.push(e);
  }
});
chunkHooks.dispose.push((ch) => {
  for (const e of ch.data.eels || []) {
    scene.remove(e.tube.mesh); scene.remove(e.head); e.tube.geo.dispose();
    eels.splice(eels.indexOf(e), 1);
  }
});
function updateEels(dt) {
  const tut = S.tutorial && !S.tutorial.done;
  for (const e of eels) {
    if (e.dead) continue;
    e.t += dt; e.cd -= dt;
    if (Math.abs(e.home.x - P.pos.x) > 60 || Math.abs(e.home.z - P.pos.z) > 60) continue;
    _a.copy(e.home).addScaledVector(e.aim, e.ext);
    const d = _a.distanceTo(P.pos);
    if (e.caught) { e.target = 2.4; e.t += dt * 5; }
    else if (e.lunge > 0) {
      e.lunge -= dt; e.target = 3.2;
      if (!e.hit && P.alive && d < 0.75 + P.sc * 0.3) {
        e.hit = true;
        damage(24 / (0.6 + 0.4 * P.sc), 'ウツボにかまれた！', true);
        P.vel.addScaledVector(_away.subVectors(P.pos, e.home).normalize(), 6);
      }
      if (e.lunge <= 0) { e.cd = 3.5; e.target = 0.6; }
    } else {
      e.target = 0.6 + Math.sin(e.t * 0.5) * 0.15;
      if (!tut && e.cd <= 0 && P.alive && d < 4.2 && P.vis > 0.3) {
        e.lunge = 0.45; e.hit = false;
        e.aim.subVectors(P.pos, e.home).normalize().lerp(e.normal, 0.15).normalize();
        Sfx.hiss();
      } else if (e.cd <= 0) e.aim.lerp(e.normal, dt);
    }
    e.ext = lerp(e.ext, e.target, 1 - Math.exp(-(e.lunge > 0 ? 14 : 3) * dt));
    const base = _b.copy(e.home).addScaledVector(e.aim, -1.2);
    const side = _c.crossVectors(e.aim, UP).normalize();
    const total = e.ext + 1.2;
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      e.tube.pts[i].copy(base).addScaledVector(e.aim, t * total)
        .addScaledVector(side, Math.sin(e.t * 3 - t * 6) * 0.12 * t)
        .addScaledVector(UP, Math.sin(e.t * 1.7 + t * 3) * 0.06 * t);
    }
    e.tube.update(UP);
    const tip = e.tube.pts[15];
    e.head.position.copy(tip);
    e.head.lookAt(_a.copy(tip).add(e.aim));
    e.mouth.rotation.x = e.lunge > 0 ? 0.5 : Math.max(0, Math.sin(e.t * 1.3)) * 0.25; // 口をぱくぱく
  }
}

// ================= クラゲ（触ると刺される） =================
const jellies = [];
const bellG = new THREE.SphereGeometry(0.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
function spawnJelly() {
  const a = rand(0, 6.28), d = rand(25, 70);
  const x = P.pos.x + Math.cos(a) * d, z = P.pos.z + Math.sin(a) * d;
  const gh = groundH(x, z);
  if (gh > SURFACE - 8) return;
  const nettle = Math.random() < 0.35;
  const col = nettle ? 0xffa060 : 0xbfe4ff;
  const mat = new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: 0.45, roughness: 0.2, emissive: col, emissiveIntensity: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const g = new THREE.Group();
  const bell = new THREE.Mesh(bellG, mat); g.add(bell);
  const inner = part(sphereG, new THREE.MeshBasicMaterial({ color: nettle ? 0xff7040 : 0xd8b0ff, transparent: true, opacity: 0.5, depthWrite: false }), 0.15, 0.08, 0.15, 0, 0.12, 0); g.add(inner);
  const lines = [];
  const lm = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.5 });
  const nT = nettle ? 10 : 16, tl = nettle ? 3 : 0.5;
  for (let i = 0; i < nT; i++) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(10 * 3), 3));
    const l = new THREE.Line(geo, lm); l.frustumCulled = false; g.add(l); lines.push({ l, a: (i / nT) * 6.28 });
  }
  const s = rand(0.6, 1.3) * (nettle ? 1.3 : 1);
  g.scale.setScalar(s);
  g.position.set(x, clamp(gh + rand(4, 20), gh + 3, SURFACE - 3), z);
  scene.add(g);
  jellies.push({ g, bell, mat, lines, t: rand(0, 9), s, nettle, tl, cd: 0, vel: new V3(rand(-0.2, 0.2), 0, rand(-0.2, 0.2)) });
}
function updateJellies(dt) {
  const want = Math.round(lerp(10, 6, S.daylight) + biome(P.pos.x, P.pos.z).deep * 6);
  if (jellies.length < want && Math.random() < dt * 2) spawnJelly();
  for (const j of [...jellies]) {
    j.t += dt; j.cd -= dt;
    const pulse = Math.sin(j.t * 2.2);
    j.bell.scale.set(1 - pulse * 0.1, 1 + pulse * 0.12, 1 - pulse * 0.1);
    j.vel.y = lerp(j.vel.y, pulse > 0.6 ? 0.35 : -0.08, dt * 2);
    j.g.position.addScaledVector(j.vel, dt);
    const gh = groundH(j.g.position.x, j.g.position.z);
    j.g.position.y = clamp(j.g.position.y, gh + 2, SURFACE - 2);
    j.mat.emissiveIntensity = lerp(0.6, 0.1, S.daylight);
    for (const { l, a } of j.lines) {
      const arr = l.geometry.attributes.position.array;
      const r = 0.42;
      for (let k = 0; k < 10; k++) {
        const t = k / 9;
        arr[k * 3] = Math.cos(a) * r * (1 - t * 0.3) + Math.sin(j.t * 1.3 + a + t * 4) * 0.08 * t;
        arr[k * 3 + 1] = -t * j.tl - 0.02;
        arr[k * 3 + 2] = Math.sin(a) * r * (1 - t * 0.3) + Math.cos(j.t * 1.1 + a + t * 3) * 0.08 * t;
      }
      l.geometry.attributes.position.needsUpdate = true;
    }
    const dx = P.pos.x - j.g.position.x, dz = P.pos.z - j.g.position.z, dy = P.pos.y - j.g.position.y;
    const hr = Math.hypot(dx, dz);
    if (P.alive && j.cd <= 0 && hr < 0.5 * j.s + P.sc * 0.3 && dy < 0.4 * j.s && dy > -(j.tl + 0.3) * j.s) {
      j.cd = 1.5;
      damage(j.nettle ? 10 : 4, j.nettle ? 'アカクラゲに刺された！' : 'クラゲに刺された！');
    }
    if (j.g.position.distanceTo(P.pos) > 110) { scene.remove(j.g); jellies.splice(jellies.indexOf(j), 1); }
  }
}

// ================= まわりの生き物（ウミガメ・エイ・イワシの群れ・クジラ） =================
const ambient = [];
function makeTurtle() {
  const g = new THREE.Group();
  const shellG = paint(new THREE.SphereGeometry(1, 20, 12).scale(0.7, 0.28, 0.9), (v, c) => {
    c.setRGB(0.36, 0.28, 0.16);
    const cell = vnoise(v.x * 6, v.z * 6);
    if (v.y > 0) c.multiplyScalar(0.7 + cell * 0.6); else c.setRGB(0.82, 0.74, 0.52);
  });
  g.add(new THREE.Mesh(shellG, MATS.body));
  const skin = M(0x6a6a4a);
  g.add(part(sphereG, skin, 0.18, 0.15, 0.24, 0, 0.02, 1.0));
  for (const s of [-1, 1]) g.add(part(sphereG, M(0x111111), 0.03, 0.03, 0.03, s * 0.12, 0.07, 1.12));
  const fl = [];
  for (const [s, z, big] of [[-1, 0.45, 1], [1, 0.45, 1], [-1, -0.6, 0], [1, -0.6, 0]]) {
    const pv = new THREE.Group(); pv.position.set(s * 0.6, -0.05, z);
    pv.add(part(sphereG, skin, big ? 0.6 : 0.25, 0.04, big ? 0.18 : 0.14, s * (big ? 0.55 : 0.22), 0, big ? -0.15 : 0));
    g.add(pv); fl.push({ pv, s, big });
  }
  return { g, anim: (t) => fl.forEach(({ pv, s, big }) => { pv.rotation.z = s * Math.sin(t * (big ? 1.6 : 1.6) + (big ? 0 : 1)) * (big ? 0.6 : 0.3); pv.rotation.y = s * Math.cos(t * 1.6) * 0.25; }) };
}
const rayMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
rayMat.onBeforeCompile = (sh) => {
  sh.uniforms.uTime = U.uTime;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
    .replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
  float ph = modelMatrix[3].x * 0.3 + modelMatrix[3].z * 0.2;
  float ax = abs(position.x);
  transformed.y += sin(uTime * 2.2 + ph - ax * 1.6) * pow(ax, 1.5) * 0.35;`);
};
const rayG = (() => {
  const g = new THREE.PlaneGeometry(2.2, 1.6, 16, 10);
  g.rotateX(-Math.PI / 2);
  const pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i), z = pa.getZ(i);
    const w = 1.1 * (1 - Math.abs(z + 0.1) / 0.9) * (z > -0.1 ? 1 : 1);
    pa.setX(i, x / 1.1 * Math.max(0.05, w));
    pa.setY(i, (1 - Math.abs(x) / 1.1) * 0.12);
  }
  g.computeVertexNormals();
  paint(g, (v, c) => { c.setRGB(0.32, 0.28, 0.22).multiplyScalar(0.8 + vnoise(v.x * 8, v.z * 8) * 0.4); if (vnoise(v.x * 14 + 5, v.z * 14) > 0.72) c.setRGB(0.75, 0.75, 0.65); });
  const tail = new THREE.CylinderGeometry(0.02, 0.005, 1.6, 4); tail.rotateX(Math.PI / 2); tail.translate(0, 0.05, -1.5);
  paint(tail, (v, c) => c.setRGB(0.25, 0.22, 0.18));
  return mergeGeos([g, tail]);
})();
function makeRay() { const g = new THREE.Group(); const m = new THREE.Mesh(rayG, rayMat); m.scale.setScalar(rand(1, 1.8)); g.add(m); return { g, anim: () => {} }; }

const BAIT = 220;
const baitMesh = new THREE.InstancedMesh(GEO.sardine, MATS.fish, BAIT);
baitMesh.frustumCulled = false;
scene.add(baitMesh);
const bait = { c: new V3(1e5, 0, 0), vel: new V3(1, 0, 0), fish: Array.from({ length: BAIT }, () => ({ a: rand(0, 6.28), r: rand(1.5, 4), y: rand(-2, 2), sp: rand(0.8, 1.3) })), tight: 0 };
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s3 = new V3(), _e = new THREE.Euler();
function updateBait(dt) {
  if (bait.c.distanceTo(P.pos) > 140) {
    const a = rand(0, 6.28), d = rand(60, 90);
    const x = P.pos.x + Math.cos(a) * d, z = P.pos.z + Math.sin(a) * d;
    const gh = groundH(x, z);
    if (gh > SURFACE - 14) { baitMesh.visible = false; return; }
    bait.c.set(x, clamp(gh + rand(8, 18), gh + 6, SURFACE - 6), z);
  }
  baitMesh.visible = true;
  const d = bait.c.distanceTo(P.pos);
  bait.tight = lerp(bait.tight, d < 12 * (0.2 + P.vis) ? 1 : 0, dt * 2);
  bait.vel.applyAxisAngle(UP, Math.sin(U.uTime.value * 0.1) * dt * 0.3);
  if (d < 10) bait.vel.add(_away.subVectors(bait.c, P.pos).setY(0).normalize().multiplyScalar(dt * 2)).setLength(1.8);
  bait.c.addScaledVector(bait.vel, dt);
  const gh = groundH(bait.c.x, bait.c.z);
  bait.c.y = clamp(bait.c.y, gh + 5, SURFACE - 5);
  bait.fish.forEach((f, i) => {
    f.a += dt * f.sp * (1.2 + bait.tight * 1.5);
    const r = f.r * (1 - bait.tight * 0.45);
    _a.set(bait.c.x + Math.cos(f.a) * r, bait.c.y + f.y + Math.sin(f.a * 2 + i) * 0.3, bait.c.z + Math.sin(f.a) * r);
    _q.setFromEuler(_e.set(0, -f.a, 0));
    _m4.compose(_a, _q, _s3.setScalar(0.28));
    baitMesh.setMatrixAt(i, _m4);
  });
  baitMesh.instanceMatrix.needsUpdate = true;
}
let whale = null, whaleSong = 0;
function updateAmbient(dt) {
  // ウミガメとエイ
  const want = { turtle: S.daylight > 0.3 ? 2 : 1, ray: 2 };
  for (const type of ['turtle', 'ray']) {
    if (ambient.filter((a) => a.type === type).length < want[type] && Math.random() < dt * 0.5) {
      const a = rand(0, 6.28), d = rand(45, 75);
      const x = P.pos.x + Math.cos(a) * d, z = P.pos.z + Math.sin(a) * d;
      const gh = groundH(x, z);
      if (gh > SURFACE - 8 || Math.abs(x) > 590 || Math.abs(z) > 590) continue;
      const m = type === 'turtle' ? makeTurtle() : makeRay();
      if (type === 'turtle') m.g.scale.setScalar(rand(0.9, 1.3));
      scene.add(m.g);
      ambient.push({ type, ...m, pos: new V3(x, type === 'ray' ? gh + 0.8 : gh + rand(5, 14), z), dir: new V3(rand(-1, 1), 0, rand(-1, 1)).normalize(), speed: type === 'ray' ? 1.6 : 1.2, t: rand(0, 9), timer: 0 });
    }
  }
  for (const a of [...ambient]) {
    a.t += dt;
    if (a.pos.distanceTo(P.pos) > 120) { scene.remove(a.g); ambient.splice(ambient.indexOf(a), 1); continue; }
    _want.copy(a.dir).applyAxisAngle(UP, Math.sin(a.t * 0.2) * 0.3);
    const gh = groundH(a.pos.x, a.pos.z);
    if (a.type === 'ray') _want.y = (gh + 0.8 - a.pos.y) * 0.3;
    else _want.y = Math.sin(a.t * 0.1) * 0.15;
    if (a.pos.distanceTo(P.pos) < 4) _want.add(_away.subVectors(a.pos, P.pos).normalize());
    avoidAndMove(a, dt, a.speed, 0.6, a.type === 'ray' ? 0.4 : 2);
    a.anim(a.t);
  }
  // 深場のクジラ
  const b = biome(P.pos.x, P.pos.z);
  if (!whale && b.deep > 0.6 && Math.random() < dt * 0.05) {
    const g = fishMesh(GEO.whale, MATS.whale, 16);
    scene.add(g);
    const a = rand(0, 6.28);
    whale = { g, pos: new V3(P.pos.x + Math.cos(a) * 90, P.pos.y + rand(5, 20), P.pos.z + Math.sin(a) * 90), dir: new V3(-Math.cos(a), 0, -Math.sin(a)).applyAxisAngle(UP, rand(-0.6, 0.6)), speed: 2.5, t: 0 };
    whale.pos.y = Math.min(whale.pos.y, SURFACE - 8);
  }
  if (whale) {
    whale.t += dt;
    _want.copy(whale.dir); _want.y = 0;
    avoidAndMove(whale, dt, 2.5, 0.2, 10);
    const d = whale.pos.distanceTo(P.pos);
    whaleSong -= dt;
    if (d < 160 && whaleSong < 0) { whaleSong = rand(9, 16); Sfx.whale(); }
    if (d > 200) { scene.remove(whale.g); whale = null; }
  }
}

// ================= まとめ =================
export function updateCreatures(dt) {
  S.hunted = false;
  updatePrey(dt);
  updateSharks(dt);
  updateGroupers(dt);
  updateEels(dt);
  updateJellies(dt);
  updateBait(dt);
  updateAmbient(dt);
  // サメの数：夜と日数で増える
  const day = Math.floor(P.time / 360) + 1;
  const deep = biome(P.pos.x, P.pos.z).deep;
  const want = (S.tutorial && !S.tutorial.done) ? 1 : 1 + (S.daylight < 0.3 ? 2 : 0) + Math.min(2, Math.floor((day - 1) / 2)) + (deep > 0.5 ? 1 : 0);
  const normal = sharks.filter((s) => !s.boss).length;
  if (!sharks.some((s) => s.boss) && bossHp > 0 && S.daylight < 0.3 && P.stage >= 4 && !(S.tutorial && !S.tutorial.done) && Math.random() < dt * 0.03) {
    spawnShark(true);
    Sfx.whale();
    toast('…海が静まりかえった。伝説の大ザメ「キバ」があらわれた！', 'warn');
  }
  if (normal < want && Math.random() < 0.02) { spawnShark(); if (S.daylight < 0.3 && sharks.length === 3) toast('夜になった。サメが増えた…', 'warn'); }
  for (const s of [...sharks]) {
    const far = s.pos.distanceTo(P.pos);
    if (s.caught) continue;
    if (s.boss ? ((S.daylight > 0.5 && far > 50) || far > 220) : ((normal > want && s.state === 'patrol' && far > 60) || far > 220)) { scene.remove(s.g); sharks.splice(sharks.indexOf(s), 1); }
  }
}
export function resetCreatures() {
  for (const p of [...prey]) removePrey(p);
  schools.length = 0;
  for (const s of sharks) scene.remove(s.g);
  sharks.length = 0;
  for (const g of groupers) scene.remove(g.g);
  groupers.length = 0;
  for (const j of jellies) scene.remove(j.g);
  jellies.length = 0;
  for (const a of ambient) scene.remove(a.g);
  ambient.length = 0;
  if (whale) { scene.remove(whale.g); whale = null; }
  bait.c.set(1e5, 0, 0);
  bossHp = 3;
  for (const e of eels) { e.dead = false; e.caught = false; e.tube.mesh.visible = e.head.visible = true; }
}
export function nearestPot(maxD) {
  let best = null, bd = maxD;
  for (const p of pots) { const d = p.c.distanceTo(P.pos); if (d < bd) { bd = d; best = p; } }
  return best;
}

// ================= 格闘（大きな生き物を捕まえる） =================
let bossHp = 3;
export const bossLeft = () => bossHp;
function thrash(c, dt) {
  // 捕まえられてじたばたする
  c.g.position.copy(c.pos);
  c.g.rotation.z = Math.sin(c.t * 18) * 0.35;
  c.g.rotation.y += Math.sin(c.t * 7) * dt * 2;
}
export function defeatBig(c) {
  c.caught = false;
  if (c.boss) {
    bossHp--;
    if (bossHp > 0) { c.state = 'retreat'; c.timer = 10; return 'hurt'; }
  }
  if (c.big === 'eel') { c.dead = true; c.tube.mesh.visible = false; c.head.visible = false; return 'dead'; }
  scene.remove(c.g);
  const arr = c.big === 'grouper' ? groupers : sharks;
  if (arr.includes(c)) arr.splice(arr.indexOf(c), 1);
  return 'dead';
}
export function releaseBig(c) {
  c.caught = false;
  if (c.big === 'eel') { c.cd = 3; c.lunge = 0; }
  else if (c.big === 'grouper') { c.state = 'rest'; c.timer = 5; }
  else { c.state = 'retreat'; c.timer = 4; }
}
// 図鑑用：見えている生き物
export function seenCreatures(cb) {
  for (const p of prey) cb(p.type, p.pos, p.T.sneaky ? 3 : 12);
  for (const s of sharks) cb(s.boss ? 'boss' : 'shark', s.pos, 30);
  for (const g of groupers) cb('grouper', g.pos, 15);
  for (const e of eels) if (!e.dead) cb('eel', e.pos, 10);
  for (const j of jellies) cb(j.nettle ? 'nettle' : 'moon', j.g.position, 12);
  for (const a of ambient) cb(a.type, a.pos, 20);
  cb('sardine', bait.c, 25);
  if (whale) cb('whale', whale.pos, 70);
}
