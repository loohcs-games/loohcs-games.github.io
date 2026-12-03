import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };

export const canvas = document.getElementById('c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.62;

export const camera = new THREE.PerspectiveCamera(58, 1, 0.08, 1500);
// Film finish: everything renders to an HDR buffer, then gets a 1980s film-stock grade
let filmRT = null;
const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postMat = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, toneMapped: false,
  uniforms: { t: { value: null }, time: { value: 0 }, aspect: { value: 1 } },
  vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `
    precision highp float; varying vec2 v; uniform sampler2D t; uniform float time, aspect;
    vec3 neutral(vec3 c){ float x=min(c.r,min(c.g,c.b)); float o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b));
      const float S=.76; if(p<S) return c; float d=1.-S; float n=1.-d*d/(p+d-S); c*=n/p; float g=1.-1./(.15*(p-n)+1.); return mix(c,vec3(n),g); }
    float rnd(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453); }
    void main(){
      vec2 q=v-.5; float r2=dot(q*vec2(aspect,1.),q*vec2(aspect,1.));
      vec2 ca=q*r2*.0065;                                   // slight lens fringing
      vec3 c=vec3(texture2D(t,v+ca).r,texture2D(t,v).g,texture2D(t,v-ca).b);
      vec3 b=vec3(0.);                                      // soft halation around highlights
      for(int i=0;i<6;i++){ float a=float(i)*1.047; vec2 o=vec2(cos(a)/aspect,sin(a))*.009;
        b+=max(textureLod(t,v+o,3.).rgb-.58,0.)+max(textureLod(t,v+o*2.6,5.).rgb-.58,0.)*1.6; }
      c+=b/6.*vec3(1.,.62,.42)*.62;
      c=neutral(c*1.62);
      c=mix(c*12.92,1.055*pow(max(c,vec3(.0031)),vec3(1./2.4))-.055,step(.0031308,c));
      float l=dot(c,vec3(.299,.587,.114));
      c=mix(vec3(l),c,1.1);                                 // saturated print stock
      c+=mix(vec3(-.006,.01,.03),vec3(.035,.012,-.02),smoothstep(.15,.8,l));  // cool violet shadows, amber highlights
      c=mix(vec3(.052,.04,.044),vec3(.985,.97,.93),c);      // faded blacks
      c*=1.-smoothstep(.2,.95,r2)*.3;
      c+=(rnd(v*vec2(913.,717.))-.5)*.032*(1.-l*.55);       // film grain
      gl_FragColor=vec4(c,1.);
    }`,
});
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));
function makeFilmRT() {
  const s = renderer.getDrawingBufferSize(new THREE.Vector2());
  filmRT?.dispose();
  filmRT = new THREE.WebGLRenderTarget(Math.max(2, s.x), Math.max(2, s.y), { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  postMat.uniforms.t.value = filmRT.texture;
  postMat.uniforms.aspect.value = s.x / Math.max(1, s.y);
}
export function present(scene, cam) {
  postMat.uniforms.time.value = (performance.now() * .001) % 37;
  renderer.setRenderTarget(filmRT);
  renderer.clear();
  renderer.render(scene, cam);
  renderer.setRenderTarget(null);
  renderer.render(postScene, postCam);
}
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  makeFilmRT();
}
addEventListener('resize', resize); resize();

// Shared game state
export const G = {
  view: null, tick: null, ui: 0, char: null,
  stats: { shoot: 1, analysis: 1, talk: 1, tech: 1 },
  xp: 0, mission: 0, evidence: [], solved: 0, busy: false, paused: false, noLock: false,
  tut: {}, seen: {}, settings: { sens: 1, invert: false },
};
export const RANKS = [[0, '新人捜査官'], [250, '特別捜査官'], [600, '主任捜査官'], [1000, '監督特別捜査官'], [1600, '支局長補佐']];
export const rankName = () => RANKS.filter(r => G.xp >= r[0]).pop()[1];

export function save() {
  try { localStorage.setItem('fbi84v4', JSON.stringify({ inv: G.inv, notes: G.notes, people: G.people, harperChoice: G.harperChoice, booked: G.booked || 0, cash: G.cash || 0, owned: G.owned || {}, records: G.records || {}, collected: G.collected || [], wantedDone: G.wantedDone || [], saidHints: G.saidHints || [], char: G.char, stats: G.stats, xp: G.xp, mission: G.mission, evidence: G.evidence, solved: G.solved, tut: G.tut, seen: G.seen, settings: G.settings })); } catch {}
}
export function load() {
  try { const s = JSON.parse(localStorage.getItem('fbi84v4')); if (s && s.char) return s; } catch {}
  return null;
}

// Input
export const input = { keys: {}, hit: {}, dx: 0, dy: 0, down: false, click: false, aim: false };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (['Tab', 'Space', 'AltLeft', 'ControlLeft'].includes(e.code) || e.code.startsWith('Arrow')) e.preventDefault();
  if (!e.repeat) input.hit[e.code] = true;
  input.keys[e.code] = true;
});
addEventListener('keyup', e => { input.keys[e.code] = false; });
addEventListener('blur', () => { input.keys = {}; input.down = false; input.aim = false; });
let lockFromClick = false;
export function relock(fromClick = false) {
  if (!G.lockable || G.ui || G.noLock || document.pointerLockElement === canvas) return;
  lockFromClick = fromClick;
  try {
    const p = canvas.requestPointerLock();
    if (p && p.catch) p.catch(() => { if (fromClick) G.noLock = true; });
  } catch { if (fromClick) G.noLock = true; }
}
document.addEventListener('pointerlockerror', () => { if (lockFromClick) G.noLock = true; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('mousedown', e => {
  if (e.button === 2) { input.aim = true; return; }
  if (e.button !== 0) return;
  // The first click only captures the mouse, so it never fires a stray shot
  if (G.lockable && !G.ui && !G.noLock && document.pointerLockElement !== canvas) { relock(true); return; }
  input.down = true; input.click = true;
});
addEventListener('mouseup', e => { if (e.button === 2) input.aim = false; else input.down = false; });
addEventListener('mousemove', e => {
  // Trackpad users: the cursor steers the view even without capturing the pointer
  if (document.pointerLockElement !== canvas && !(G.lockable && !G.ui)) return;
  // Browsers occasionally report a huge spike on pointer-lock; drop it
  if (Math.abs(e.movementX) > 260 || Math.abs(e.movementY) > 260) return;
  input.dx += e.movementX; input.dy += e.movementY;
});
export function endFrameInput() { input.hit = {}; input.dx = 0; input.dy = 0; input.click = false; }
export function unlock() { if (document.pointerLockElement) document.exitPointerLock(); }

// Math helpers
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export function angDamp(a, b, k, dt) {
  let d = (b - a + Math.PI) % (Math.PI * 2); if (d < 0) d += Math.PI * 2;
  return a + (d - Math.PI) * (1 - Math.exp(-k * dt));
}
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const wait = ms => new Promise(r => setTimeout(r, ms));

// Low-poly batching: every part is flat shaded with a tiny per-face tone shift.
// The shared material adds weathering in world space: grainy asphalt and pavement with
// cracks, grime and rain streaks on walls, darker contact shading near the ground,
// and window glass that is smooth and reflects the sky.
const DETAIL_VS = `
  vec4 dwp = vec4(transformed, 1.);
  vec3 dn = objectNormal;
  #ifdef USE_INSTANCING
  dwp = instanceMatrix * dwp; dn = mat3(instanceMatrix) * dn;
  #endif
  dwp = modelMatrix * dwp; vDW = dwp.xyz; vDN = normalize(mat3(modelMatrix) * dn);`;
const DETAIL_FS_HEAD = `
  varying vec3 vDW; varying vec3 vDN; uniform float dBase;
  float dh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float dvn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(dh(i), dh(i + vec2(1., 0.)), f.x), mix(dh(i + vec2(0., 1.)), dh(i + 1.), f.x), f.y); }
  float dfbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * dvn(p); p *= 2.03; a *= .5; } return s; }`;
const DETAIL_FS = `
  float dGls = 0., dWet = 0., dLit = 0.;
  #ifdef USE_COLOR
  { vec3 vc = vColor.rgb; float gb = vc.g / max(vc.b, 1e-4), rb = vc.r / max(vc.b, 1e-4);
    dGls = step(.64, gb) * step(gb, .92) * step(.27, rb) * step(rb, .55) * step(vc.b, .17);
    // Lamps, headlights and lit windows (bright warm cream) glow on their own
    dLit = step(.95, vc.r) * step(.55, vc.g) * step(vc.b, vc.g) * step(vc.b, .8); }
  #endif
  if (dGls < .5) {
    float dUp = abs(normalize(vDN).y);
    vec3 dc = diffuseColor.rgb;
    if (dUp > .7) {
      vec2 p = vDW.xz;
      float n = dfbm(p * .31) * .55 + dfbm(p * 2.9) * .45;
      if (vDW.y > .1 && vDW.y < .3) {
        // Pavement: concrete slabs with dark joints
        vec2 g = abs(fract(p / 1.6) - .5);
        dc *= .8 + .32 * n; dc *= 1. - .28 * smoothstep(.47, .5, max(g.x, g.y));
      } else if (vDW.y < .05) {
        // Asphalt: grain, oil stains, patched repairs, cracks
        dc *= .72 + .42 * n;
        // Puddles left by the afternoon rain: dark, smooth, and they mirror the sky
        dWet = smoothstep(.55, .62, dfbm(p * .085 + 11.)) * (1. - smoothstep(.0, .02, vDW.y - .02));
        dc *= 1. - .45 * dWet;
        dc *= 1. - .22 * smoothstep(.6, .75, dfbm(p * .12 + 7.));
        dc *= 1. + .12 * step(.82, dvn(floor(p / 3.) * .7));
        float c1 = abs(dvn(p * .55) - .5);
        dc *= 1. - .35 * smoothstep(.03, .0, c1) * step(.5, dfbm(p * .07 + 3.));
      } else dc *= .82 + .3 * n;
    } else {
      vec2 p = vec2(vDW.x + vDW.z, vDW.y);
      float n = dfbm(vec2(p.x * .5, p.y * .2));
      bool brick = dc.r > dc.g * 1.45 && dc.r > .12;
      if (brick) {
        float row = floor(p.y / .24); vec2 b = vec2(fract((p.x + row * .25) / .5), fract(p.y / .24));
        float mortar = max(smoothstep(.9, .97, b.x), smoothstep(.86, .95, b.y));
        dc *= .82 + .32 * dh(vec2(floor((p.x + row * .25) / .5), row));
        dc = mix(dc, vec3(.42, .38, .33) * .5, mortar * .55);
      } else if (p.y > 3.2) {
        // Concrete facade: panel joints every 3.5 m up and 3 m across
        vec2 g = abs(fract(vec2(p.x / 3., (p.y - 3.45) / 3.5)) - .5);
        dc *= 1. - .14 * smoothstep(.485, .5, max(g.x, g.y));
      }
      dc *= .86 + .24 * n;
      dc *= 1. - .16 * smoothstep(.55, .85, dfbm(vec2(p.x * 2.4, p.y * .07)));
      dc *= mix(.58, 1., smoothstep(0., 1.3, vDW.y - dBase));
    }
    diffuseColor.rgb = dc;
  }`;
export function detailed(mat, base = 0, plain = false) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.dBase = { value: base };
    sh.vertexShader = 'varying vec3 vDW; varying vec3 vDN;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>' + DETAIL_VS);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>' + DETAIL_FS_HEAD)
      .replace('#include <color_fragment>', '#include <color_fragment>' + (plain ? DETAIL_FS.replace('if (dGls < .5) {', 'if (false) {') : DETAIL_FS))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(mix(roughnessFactor, .04, dWet), .06, dGls);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += dLit * diffuseColor.rgb * 1.5;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = mix(metalnessFactor, .55, dGls);');
  };
  mat.customProgramCacheKey = () => 'detail' + base + (plain ? 'p' : '');
  return mat;
}
export const flatMat = detailed(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .84, metalness: 0 }));
// People and cars: same look, but no brick / pavement patterns painted on them (glass still shines)
export const carMat = detailed(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .12, shadowSide: THREE.BackSide }), 0, true);
export const actorMat = detailed(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .84, metalness: 0, shadowSide: THREE.BackSide }), 0, true);
// Reflections: an environment made from a sky mesh, so glass and water mirror the evening
export function skyEnvironment(scene, skyMesh, intensity = .5) {
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene();
  es.add(skyMesh.clone());
  scene.environment = pm.fromScene(es, 0, 1, 3000).texture;
  scene.environmentIntensity = intensity;
  pm.dispose();
}
const tmpC = new THREE.Color();
let jitter = rng(77);
function paint(geo, color, shade = 0.045) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  const n = g.attributes.position.count, arr = new Float32Array(n * 3);
  tmpC.set(color);
  for (let i = 0; i < n; i += 3) {
    const k = 1 + (jitter() - 0.5) * shade * 2;
    for (let v = 0; v < 3; v++) { arr[(i + v) * 3] = tmpC.r * k; arr[(i + v) * 3 + 1] = tmpC.g * k; arr[(i + v) * 3 + 2] = tmpC.b * k; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
export class Batch {
  constructor() { this.parts = []; }
  box(x, y, z, w, h, d, color, ry = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    this.parts.push(paint(g, color));
    return this;
  }
  // Box whose base sits at y
  base(x, y, z, w, h, d, color, ry = 0) { return this.box(x, y + h / 2, z, w, h, d, color, ry); }
  geo(g, color, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
    g.scale(sx, sy, sz);
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    this.parts.push(paint(g, color));
    return this;
  }
  // Bake an already-posed mesh into this batch
  addMesh(mesh) {
    mesh.updateWorldMatrix(true, false);
    this.parts.push(mesh.geometry.clone().applyMatrix4(mesh.matrixWorld));
    return this;
  }
  build({ cast = true, receive = true } = {}) {
    const m = new THREE.Mesh(mergeGeometries(this.parts), flatMat);
    m.castShadow = cast; m.receiveShadow = receive;
    this.parts.forEach(p => p.dispose());
    this.parts = [];
    return m;
  }
}

// 2D collision world made of AABBs
export class Colliders {
  constructor(cell = 40) { this.cell = cell; this.map = new Map(); this.all = []; }
  add(x0, z0, x1, z1, y0 = 0, y1 = 12) {
    const b = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1 };
    this.all.push(b);
    const c = this.cell;
    for (let i = Math.floor(b.x0 / c); i <= Math.floor(b.x1 / c); i++)
      for (let j = Math.floor(b.z0 / c); j <= Math.floor(b.z1 / c); j++) {
        const k = i + ',' + j; if (!this.map.has(k)) this.map.set(k, []); this.map.get(k).push(b);
      }
    return b;
  }
  push(p, r) {
    const c = this.cell, seen = new Set(); let hit = false;
    for (let i = Math.floor((p.x - r) / c); i <= Math.floor((p.x + r) / c); i++)
      for (let j = Math.floor((p.z - r) / c); j <= Math.floor((p.z + r) / c); j++) {
        for (const b of this.map.get(i + ',' + j) || []) {
          if (seen.has(b)) continue; seen.add(b);
          const nx = clamp(p.x, b.x0, b.x1), nz = clamp(p.z, b.z0, b.z1);
          let dx = p.x - nx, dz = p.z - nz, d2 = dx * dx + dz * dz;
          if (d2 >= r * r) continue;
          hit = true;
          if (d2 > 1e-6) { const d = Math.sqrt(d2); p.x = nx + dx / d * r; p.z = nz + dz / d * r; }
          else {
            const l = p.x - b.x0, R = b.x1 - p.x, t = p.z - b.z0, B = b.z1 - p.z, m = Math.min(l, R, t, B);
            if (m === l) p.x = b.x0 - r; else if (m === R) p.x = b.x1 + r; else if (m === t) p.z = b.z0 - r; else p.z = b.z1 + r;
          }
        }
      }
    return hit;
  }
  // First hit distance (0..1) on a 3D segment
  ray(a, b) {
    let best = 1;
    const d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
    for (const q of this.all) {
      let t0 = 0, t1 = best, ok = true;
      for (const [o, v, lo, hi] of [[a.x, d.x, q.x0, q.x1], [a.y, d.y, q.y0, q.y1], [a.z, d.z, q.z0, q.z1]]) {
        if (Math.abs(v) < 1e-7) { if (o < lo || o > hi) { ok = false; break; } continue; }
        let u = (lo - o) / v, w = (hi - o) / v; if (u > w) [u, w] = [w, u];
        t0 = Math.max(t0, u); t1 = Math.min(t1, w);
        if (t0 > t1) { ok = false; break; }
      }
      if (ok && t0 < best) best = t0;
    }
    return best;
  }
}

export function signTexture(text, { bg = '#c8432f', fg = '#f7ecd2', w = 512, h = 128, font = '800 64px "Helvetica Neue",Arial,sans-serif' } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.fillStyle = fg; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, w / 2, h / 2 + 3, w - 24);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function sign(text, x, y, z, ry, w, h, opt) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTexture(text, opt), color: new THREE.Color().setScalar(.62), fog: true }));
  m.position.set(x, y, z); m.rotation.y = ry;
  return m;
}
