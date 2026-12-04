// 共通：描画の土台・便利関数・ゲーム全体の状態
import * as THREE from '../vendor/three.module.js';
export { THREE };

export const V3 = THREE.Vector3;
export const SURFACE = 45;     // 海面の高さ
export const HALF = 700;       // ワールドの半分の広さ（m）
export const BOUND = 640;      // 泳げる範囲
export const DAY_LEN = 360;    // 1日の長さ（秒）
export const UP = new V3(0, 1, 0);

export const $ = (id) => document.getElementById(id);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function hash(x, y) { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
export function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, oct = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f); f *= 2; a *= 0.5; } return s; }
// 決まった種から同じ乱数列を作る（チャンクの中身を毎回同じにするため）
export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- 描画 ----------
export const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
$('app').appendChild(renderer.domElement);

export const scene = new THREE.Scene();
export const fogCol = new THREE.Color(0x0e5f86);
scene.background = fogCol;
scene.fog = new THREE.FogExp2(fogCol, 0.022);

export const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.03, 400);
camera.rotation.order = 'YXZ';
scene.add(camera);

export const hemi = new THREE.HemisphereLight(0x9fdcff, 0x2a4a3a, 1.0);
scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xdff6ff, 1.3);
sun.position.set(30, 100, 20);
scene.add(sun);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

export const U = { uTime: { value: 0 }, uCaustic: { value: 1 } };

// 海底にゆらめく光（コースティクス）＋細かいざらつきを材質に足す
const CAUSTIC_GLSL = `
uniform float uTime; uniform float uCaustic; varying vec3 vWPos;
float caustic(vec2 uv, float time){
  vec2 p = mod(uv*6.28318, 6.28318) - 250.0;
  vec2 i = p; float c = 1.0; float inten = .005;
  for (int n = 0; n < 4; n++) {
    float t = time * (1.0 - (3.5 / float(n+1)));
    i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
    c += 1.0/length(vec2(p.x / (sin(i.x+t)/inten), p.y / (cos(i.y+t)/inten)));
  }
  c /= 4.0; c = 1.17 - pow(c, 1.4);
  return clamp(pow(abs(c), 8.0), 0.0, 1.0);
}
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n21(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }`;
export function addCaustics(mat, strength = 1, opts = {}) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime; sh.uniforms.uCaustic = U.uCaustic;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <project_vertex>', `#include <project_vertex>
#ifdef USE_INSTANCING
  vWPos = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz;
#else
  vWPos = (modelMatrix * vec4(transformed,1.0)).xyz;
#endif`);
    let frag = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + CAUSTIC_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb *= 0.86 + 0.28 * n21(vWPos.xz * ${(opts.grain ?? 2.5).toFixed(2)}) * (0.7 + 0.3 * n21(vWPos.xz * 0.4 + vWPos.y));`)
      .replace('#include <opaque_fragment>', `float cdep = clamp((vWPos.y + 40.0) / 75.0, 0.05, 1.0);
outgoingLight += diffuseColor.rgb * caustic(vWPos.xz * 0.055, uTime * 0.6) * uCaustic * ${strength.toFixed(2)} * cdep * cdep;
#include <opaque_fragment>`);
    if (opts.ripples) {
      // 砂紋：法線をゆらして砂のさざ波を出す
      frag = frag.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float ang = n21(vWPos.xz*0.02)*3.0; vec2 dir = vec2(cos(ang), sin(ang));
  float ph = dot(vWPos.xz, dir) * 2.6 + n21(vWPos.xz*0.5)*2.0;
  float rip = cos(ph) * ${opts.ripples.toFixed(2)};
  normal = normalize(normal + (viewMatrix * vec4(dir.x*rip, 0.0, dir.y*rip, 0.0)).xyz); }`);
    }
    sh.fragmentShader = frag;
  };
  return mat;
}

// ---------- 共有の状態 ----------
export const P = {
  pos: new V3(), vel: new V3(), yaw: 0, pitch: 0,
  hp: 100, maxHp: 100, hunger: 100, stamina: 100, xp: 0, stage: 1, sc: 1,
  camo: false, camoAmt: 0, vis: 1, inkCd: 0, eaten: 0, alive: true,
  onGround: false, onRock: false, inDen: false, inPot: false, inKelp: false, inInk: false, sleeping: false,
  jetT: 0, pulseT: 0, time: DAY_LEN * 0.08, hurtT: 0, fear: 0,
};
export const S = {
  running: false, paused: false, daylight: 1, hunted: false, keys: {}, mouseDown: false,
  tutorial: null,           // チュートリアル中はオブジェクト
  settings: { sens: 1, invert: false, fov: 75, vol: 0.8 },
};
try { Object.assign(S.settings, JSON.parse(localStorage.getItem('tako-settings') || '{}')); } catch { /* 無視 */ }

export function toast(text, cls = '') {
  const box = $('toasts');
  const el = document.createElement('div');
  el.className = 'toast ' + cls; el.textContent = text;
  box.appendChild(el);
  setTimeout(() => el.remove(), 2700);
  while (box.children.length > 4) box.firstChild.remove();
}

// ---------- 形をまとめる道具 ----------
// 複数のジオメトリ（位置・法線・色）を1つにまとめる
export function mergeGeos(list) {
  const geos = list.map((g) => (g.index ? g.toNonIndexed() : g));
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const g of geos) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.color) col.set(g.attributes.color.array, o * 3); else col.fill(1, o * 3, (o + c) * 3);
    o += c;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}
// 頂点ごとに色を付ける
export function paint(g, fn) {
  const pa = g.attributes.position, col = new Float32Array(pa.count * 3), c = new THREE.Color(), v = new V3();
  for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); fn(v, c, i); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
