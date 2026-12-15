// ワールドの3D表示（カジュアルなトゥーン調・インスタンス描画でスマホでも軽く）
// 街ごとに空・光・霧の雰囲気が変わる（雪・桜吹雪・夕焼け・夜のネオンなど）
import * as THREE from 'three';
import { WORLD, DISTRICTS, districtCenter, houseL } from './shared/world.js';

const H = WORLD.half, G = WORLD.grid, NC = WORLD.cells;

// ---- トゥーン材質 ----
let gradTex = null;
function grad() {
  if (gradTex) return gradTex;
  const d = new Uint8Array([155, 210, 255]);
  gradTex = new THREE.DataTexture(d, 3, 1, THREE.RedFormat);
  gradTex.minFilter = gradTex.magFilter = THREE.NearestFilter; gradTex.needsUpdate = true;
  return gradTex;
}
export function toon(color = 0xffffff, o = {}) { return new THREE.MeshToonMaterial({ color, gradientMap: grad(), ...o }); }

// 窓の模様を世界座標から描くシェーダー（ビルごとにテクスチャを持たずに済む）
function windowMaterial(night = false) {
  const m = toon(0xffffff);
  m.customProgramCacheKey = () => 'win' + (night ? 1 : 0);
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvec4 wpp = vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nwpp = instanceMatrix * wpp;\n#endif\nwpp = modelMatrix * wpp; vWP = wpp.xyz; vWN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; const float uNight = ' + (night ? '1.0' : '0.0') + ';')
      .replace('#include <dithering_fragment>', `
        if (abs(vWN.y) < 0.5 && vWP.y > 2.5) {
          float u = abs(vWN.x) > 0.5 ? vWP.z : vWP.x;
          float fu = fract(u / 3.2), fv = fract(vWP.y / 3.6);
          float win = step(0.16, fu) * step(fu, 0.84) * step(0.22, fv) * step(fv, 0.82);
          float frame = win * (1.0 - step(0.2, fu) * step(fu, 0.8) * step(0.27, fv) * step(fv, 0.77));
          float id = fract(sin(floor(u / 3.2) * 12.9898 + floor(vWP.y / 3.6) * 78.233) * 43758.5453);
          vec3 lit = mix(vec3(0.6,0.85,1.0), vec3(1.0,0.86,0.5), step(0.7, id));
          vec3 day = mix(vec3(0.55,0.78,0.95), vec3(0.85,0.95,1.0), step(0.6, fract(vWP.y * 0.07 + id)));
          vec3 wc = mix(day, mix(day * 0.22, lit * 1.25, step(0.45, id)), uNight);
          wc = mix(wc, vec3(0.97), frame);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, wc, win);
        }
        #include <dithering_fragment>`);
  };
  return m;
}


// ---- 地面・水・草のシェーダー（テクスチャを使わずに色むら・波・風を出す） ----
const sharedTime = { value: 0 };
const NOISE = 'float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hsh(i),hsh(i+vec2(1.0,0.0)),f.x),mix(hsh(i+vec2(0.0,1.0)),hsh(i+vec2(1.0,1.0)),f.x),f.y);}\n';
const WPV = '\nvec4 wpp = vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nwpp = instanceMatrix * wpp;\n#endif\nvWP = (modelMatrix * wpp).xyz;';
function groundMaterial(color) {
  const m = toon(color);
  m.customProgramCacheKey = () => 'ground';
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>' + WPV);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\n' + NOISE)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat gn = vnoise(vWP.xz*0.03)*0.55 + vnoise(vWP.xz*0.17)*0.3 + vnoise(vWP.xz*1.1)*0.15;\ndiffuseColor.rgb *= 0.86 + gn*0.28;');
  };
  return m;
}
function waterMaterial(color, o = {}) {
  const m = toon(color, o);
  m.customProgramCacheKey = () => 'water';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = sharedTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>' + WPV);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uTime;\n' + NOISE)
      .replace('#include <tonemapping_fragment>', `
        vec2 wp = vWP.xz;
        float w1 = vnoise(wp*0.07 + vec2(uTime*0.10, uTime*0.04));
        float w2 = vnoise(wp*0.21 - vec2(uTime*0.08, -uTime*0.10));
        float w3 = vnoise(wp*0.6 + vec2(uTime*0.3, uTime*0.2));
        gl_FragColor.rgb *= 0.9 + 0.18 * w1;
        float sparkle = smoothstep(0.66, 0.74, w1 * 0.5 + w2 * 0.4 + w3 * 0.1 + 0.04 * sin(wp.x * 0.4 + uTime));
        gl_FragColor.rgb += vec3(0.85, 0.95, 1.0) * sparkle * 0.32;
        #include <tonemapping_fragment>`);
  };
  return m;
}
function grassMaterial() {
  const m = toon(0xffffff, { side: THREE.DoubleSide });
  m.customProgramCacheKey = () => 'grass';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = sharedTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23;\ntransformed.x += sin(uTime * 2.2 + ph) * position.y * 0.18;\ntransformed.z += cos(uTime * 1.7 + ph) * position.y * 0.08;\n#endif');
  };
  return m;
}

function inst(geo, mat, list, setter, shadow) {
  if (!list.length) { const g = new THREE.Group(); g.userData.empty = true; return g; }
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler();
  list.forEach((o, i) => {
    e.set(0, 0, 0); s.set(1, 1, 1); col.setHex(0xffffff);
    const r = setter(o, p, s, e, col, i);
    q.setFromEuler(e);
    m4.compose(p, q, s);
    mesh.setMatrixAt(i, m4);
    if (r !== false) mesh.setColorAt(i, col);
  });
  mesh.castShadow = !!shadow; mesh.receiveShadow = true;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.userData.list = list;
  return mesh;
}

// 複数のジオメトリを1つにまとめる（はしご・遊具など）
function merge(parts) {
  const geos = parts.map(g => g.index ? g.toNonIndexed() : g);
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}
const bx = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

function roadTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#4a4e57'; g.fillRect(0, 0, 256, 64);
  g.fillStyle = '#f5f5f5'; g.fillRect(0, 4, 256, 2); g.fillRect(0, 58, 256, 2);
  g.fillStyle = '#ffd54f';
  for (let x = 0; x < 256; x += 64) g.fillRect(x + 8, 30, 36, 4);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function stripeTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 8;
  const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#c8c8c8'; g.fillRect(i * 8, 0, 8, 8); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
  return t;
}
function signTexture(text, bg) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, 256, 64, 14); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke();
  g.fillStyle = '#fff'; g.font = 'bold 38px "Hiragino Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---- 街ごとの雰囲気 ----
const MOODS = {
  snow:    { sky: 0xb9d7f2, hor: 0xeef4fa, fogN: 50,  fogF: 300, hs: 0xffffff, hg: 0xb8c8dc, hi: 1.25, sc: 0xffffff, si: 1.1, night: 0, snow: 1 },
  river:   { sky: 0x6ec3ff, hor: 0xd6f0ff, fogN: 130, fogF: 560, hs: 0xe8f6ff, hg: 0x5a7a3a, hi: 1.15, sc: 0xfff1d0, si: 1.8, night: 0 },
  desert:  { sky: 0xff9a5a, hor: 0xffd9a0, fogN: 120, fogF: 520, hs: 0xffe2b8, hg: 0x8a4a2a, hi: 1.0,  sc: 0xffa860, si: 2.0, night: 0 },
  iron:    { sky: 0x9fb0c0, hor: 0xc9cfd4, fogN: 70,  fogF: 380, hs: 0xe0e6ec, hg: 0x5a5a55, hi: 1.1,  sc: 0xfff0dd, si: 1.3, night: 0 },
  central: { sky: 0x58b8ff, hor: 0xcfeeff, fogN: 140, fogF: 580, hs: 0xeaf6ff, hg: 0x5a8a3a, hi: 1.2,  sc: 0xfff4dc, si: 1.9, night: 0 },
  metro:   { sky: 0x4fa8ff, hor: 0xc8e6ff, fogN: 140, fogF: 580, hs: 0xe6f2ff, hg: 0x6a6a70, hi: 1.15, sc: 0xffffff, si: 1.85, night: 0 },
  hanami:  { sky: 0x8ccfff, hor: 0xffe1ee, fogN: 120, fogF: 540, hs: 0xfff0f6, hg: 0x6a9a4a, hi: 1.2,  sc: 0xfff0e0, si: 1.8, night: 0, petals: 1 },
  neon:    { sky: 0x0d0a26, hor: 0x3a1f5c, fogN: 60,  fogF: 340, hs: 0x7a6ae0, hg: 0x2a1640, hi: 0.75, sc: 0x9aa8ff, si: 0.45, night: 1 },
  beach:   { sky: 0x3fc6ff, hor: 0xd8f6ff, fogN: 140, fogF: 600, hs: 0xf0fbff, hg: 0xc8b070, hi: 1.25, sc: 0xffffff, si: 2.0, night: 0 },
  farm:    { sky: 0x62c2ff, hor: 0xfff1c0, fogN: 150, fogF: 620, hs: 0xfffbe8, hg: 0x6a8a3a, hi: 1.2,  sc: 0xfff0c8, si: 1.95, night: 0 },
  onsen:   { sky: 0x8fa8d8, hor: 0xffd6b4, fogN: 60,  fogF: 340, hs: 0xffeedd, hg: 0x5a6a4a, hi: 1.05, sc: 0xffc890, si: 1.35, night: 0.3, leaves: 1 },
  school:  { sky: 0x7cc8ff, hor: 0xffe6f0, fogN: 140, fogF: 580, hs: 0xfff4f8, hg: 0x6a9a4a, hi: 1.2,  sc: 0xfff4e6, si: 1.85, night: 0, petals: 0.6 },
  ruins:   { sky: 0x4fb0ff, hor: 0xffe2a8, fogN: 120, fogF: 560, hs: 0xfff0d0, hg: 0x9a7a4a, hi: 1.12, sc: 0xffe0a0, si: 2.1,  night: 0 },
  shrine:  { sky: 0x6c62b8, hor: 0xffae88, fogN: 80,  fogF: 400, hs: 0xffe0d0, hg: 0x4a4a3a, hi: 0.95, sc: 0xff9a6a, si: 1.15, night: 0.5, leaves: 1 },
  fun:     { sky: 0x58c0ff, hor: 0xffe0f6, fogN: 140, fogF: 580, hs: 0xfff6ff, hg: 0x6a9a6a, hi: 1.25, sc: 0xfff8e8, si: 1.9,  night: 0 },
  airport: { sky: 0x3fa8ff, hor: 0xe0f4ff, fogN: 170, fogF: 660, hs: 0xeef8ff, hg: 0x6a8a5a, hi: 1.2,  sc: 0xffffff, si: 1.95, night: 0 },
};

export function buildScene(world, quality) {
  const scene = new THREE.Scene();
  const low = quality === 'low';
  scene.background = new THREE.Color(0x87ceff);
  scene.fog = new THREE.Fog(0xcfeeff, 140, low ? 400 : 580);

  const hemi = new THREE.HemisphereLight(0xeaf6ff, 0x5a7a3a, 1.2);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4dc, 1.9);
  sun.position.set(80, 140, 50);
  if (!low) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = -80; sc.right = 80; sc.top = 80; sc.bottom = -80; sc.near = 10; sc.far = 400;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  }
  scene.add(sun); scene.add(sun.target);

  // 空（上と地平線のグラデーション）・星・雲
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x58b8ff) }, hor: { value: new THREE.Color(0xcfeeff) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying vec3 vP; void main(){ float t = clamp(vP.y * 1.6, 0.0, 1.0); gl_FragColor = vec4(mix(hor, top, pow(t, 0.7)), 1.0); }',
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(3400, 24, 12), skyMat);
  skyDome.renderOrder = -10; scene.add(skyDome);
  const starGeo = new THREE.BufferGeometry(); const sp = [];
  for (let i = 0; i < 600; i++) { const a = Math.random() * Math.PI * 2, b = Math.random() * 0.45 + 0.08; sp.push(Math.cos(a) * Math.cos(b) * 3100, Math.sin(b) * 3100, Math.sin(a) * Math.cos(b) * 3100); }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const stars = new THREE.Points(starGeo, starMat); scene.add(stars);
  const cloudMat = toon(0xffffff, { transparent: true, opacity: 0.95, fog: false });
  const clouds = new THREE.Group();
  for (let i = 0; i < 40; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(18 + Math.random() * 14, 1), cloudMat); m.position.set(k * 22 - 33, Math.random() * 8, (Math.random() - 0.5) * 16); m.scale.y = 0.6; c.add(m); }
    const a = Math.random() * Math.PI * 2, r = 300 + Math.random() * 2000;
    c.position.set(Math.cos(a) * r, 230 + Math.random() * 80, Math.sin(a) * r);
    clouds.add(c);
  }
  scene.add(clouds);
  // 太陽（夜は月）
  const sunDay = new THREE.Color(0xfff4c8), moonC = new THREE.Color(0xe8eeff);
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff4c8, fog: false, transparent: true, depthWrite: false });
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(120, 32), sunMat); sunDisc.renderOrder = -9; scene.add(sunDisc);

  // 地面（区画ごとの色）
  const size = G * WORLD.dc;
  for (const d of DISTRICTS) {
    const c = districtCenter(d);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), groundMaterial(d.ground));
    m.rotation.x = -Math.PI / 2; m.position.set(c.x, 0, c.z); m.receiveShadow = true;
    scene.add(m);
  }
  // 外の海・川・砂浜
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), waterMaterial(0x2aa7e0));
  ocean.rotation.x = -Math.PI / 2; ocean.position.y = -0.4; scene.add(ocean);
  const waterMat = waterMaterial(0x35b8f0, { transparent: true, opacity: 0.92 });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(world.river.w * 2, world.river.zEnd + H + 5), waterMat);
  river.rotation.x = -Math.PI / 2; river.position.set(world.river.x, 0.04, (-H + world.river.zEnd) / 2); scene.add(river);
  const seaW = H - world.sea.x, seaD = H - world.sea.z;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(seaW, seaD), waterMat);
  sea.rotation.x = -Math.PI / 2; sea.position.set(world.sea.x + seaW / 2, 0.04, world.sea.z + seaD / 2); scene.add(sea);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(seaW, 30), toon(0xfbe9b0));
  sand.rotation.x = -Math.PI / 2; sand.position.set(world.sea.x + seaW / 2, 0.02, world.sea.z - 12); scene.add(sand);
  // 川岸
  for (const sx of [-1, 1]) {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, world.river.zEnd + H), toon(0xd7ccc8));
    bank.position.set(world.river.x + sx * (world.river.w + 0.6), 0.1, (-H + world.river.zEnd) / 2); scene.add(bank);
  }

  // 歩道（道路の下に広く）と道路
  const swGeo = new THREE.PlaneGeometry(G - WORLD.road, WORLD.road + 6); swGeo.rotateX(-Math.PI / 2);
  scene.add(inst(swGeo, toon(0xe6e1d6), world.roads, (r, p, s, e) => { p.set((r.x1 + r.x2) / 2, 0.03, (r.z1 + r.z2) / 2); if (r.x1 === r.x2) e.set(0, Math.PI / 2, 0); return false; }));
  const rt = roadTexture();
  const roadMat = toon(0xffffff, { map: rt });
  rt.repeat.set((G - WORLD.road) / 16, 1);
  const roadGeo = new THREE.PlaneGeometry(G - WORLD.road, WORLD.road);
  roadGeo.rotateX(-Math.PI / 2);
  const roads = inst(roadGeo, roadMat, world.roads, (r, p, s, e) => {
    p.set((r.x1 + r.x2) / 2, 0.06, (r.z1 + r.z2) / 2);
    if (r.x1 === r.x2) e.set(0, Math.PI / 2, 0);
    return false;
  });
  scene.add(roads);
  const cross = [];
  for (let i = 0; i <= NC; i++) for (let j = 0; j <= NC; j++) {
    const x = -H + i * G, z = -H + j * G;
    if (z > world.sea.z - 1 && x > world.sea.x) continue;
    cross.push({ x, z });
  }
  const crossGeo = new THREE.PlaneGeometry(WORLD.road + 6, WORLD.road + 6); crossGeo.rotateX(-Math.PI / 2);
  scene.add(inst(crossGeo, toon(0xe6e1d6), cross, (o, p) => { p.set(o.x, 0.03, o.z); return false; }));
  const crossGeo2 = new THREE.PlaneGeometry(WORLD.road, WORLD.road); crossGeo2.rotateX(-Math.PI / 2);
  scene.add(inst(crossGeo2, toon(0x4a4e57), cross, (o, p) => { p.set(o.x, 0.06, o.z); return false; }));
  // 横断歩道
  const zebra = [];
  for (const c of cross) for (let k = 0; k < 4; k++) zebra.push({ x: c.x, z: c.z, k });
  const zg = merge([0, 1, 2, 3, 4, 5].map(i => bx(0.7, 0.02, 3, -4.5 + i * 1.8, 0, 0)));
  scene.add(inst(zg, toon(0xffffff), zebra, (o, p, s, e) => {
    const off = WORLD.road / 2 + 1.6;
    const dx = [0, 0, off, -off][o.k], dz = [off, -off, 0, 0][o.k];
    p.set(o.x + dx, 0.075, o.z + dz); if (o.k >= 2) e.set(0, Math.PI / 2, 0); return false;
  }));
  // 橋の欄干
  const rails = [];
  for (let k = 0; k <= NC; k++) {
    const z = -H + k * G;
    if (z > world.sea.z - 1) continue;
    rails.push({ x: world.river.x, z: z - WORLD.road / 2 - 0.3 }, { x: world.river.x, z: z + WORLD.road / 2 + 0.3 });
  }
  scene.add(inst(new THREE.BoxGeometry(world.river.w * 2 + 4, 1.1, 0.5), toon(0xff7043), rails, (o, p) => { p.set(o.x, 0.55, o.z); return false; }, true));

  // ---- ビル・倉庫などの固い建物 ----
  const unit = new THREE.BoxGeometry(1, 1, 1); unit.translate(0, 0.5, 0);
  const big = world.boxes.filter(b => ['tower', 'hotel', 'neon', 'factory', 'warehouse', 'stadium', 'school', 'terminal'].includes(b.kind));
  const plainKinds = ['container', 'mesa', 'fence', 'dumpster'];
  const setBox = (b, p, s, e, c) => { p.set(b.x, b.y0 || 0, b.z); s.set(b.w, b.h - (b.y0 || 0), b.d); c.setHex(b.c); };
  scene.add(inst(unit, windowMaterial(false), big.filter(b => b.kind !== 'neon'), setBox, true));
  scene.add(inst(unit, windowMaterial(true), big.filter(b => b.kind === 'neon'), setBox, true));
  // 屋上のふち
  scene.add(inst(unit, toon(0xffffff), big.filter(b => b.kind !== 'stadium'), (b, p, s, e, c) => { p.set(b.x, b.h, b.z); s.set(b.w + 0.6, 0.6, b.d + 0.6); c.setHex(b.c).multiplyScalar(0.8); }, false));
  // コンテナ（波板っぽい縦じま）
  const contGeo = merge([bx(1, 1, 1, 0, 0.5, 0), ...[-0.4, -0.2, 0, 0.2, 0.4].map(z => bx(1.04, 0.9, 0.04, 0, 0.5, z))]);
  scene.add(inst(contGeo, toon(0xffffff), world.boxes.filter(b => b.kind === 'container'), setBox, true));
  scene.add(inst(unit, toon(0xffffff, { flatShading: true }), world.boxes.filter(b => b.kind === 'mesa'), setBox, true));
  // フェンス（白い柵）
  const fenceGeo = merge([bx(1, 0.12, 1, 0, 0.75, 0), bx(1, 0.12, 1, 0, 0.35, 0)]);
  const fences = world.boxes.filter(b => b.kind === 'fence');
  scene.add(inst(fenceGeo, toon(0xffffff), fences, (b, p, s) => { p.set(b.x, 0, b.z); s.set(b.w, 1, b.d); return false; }));
  const pickets = [];
  for (const f of fences) { const L = Math.max(f.w, f.d), n = Math.floor(L / 0.5); for (let k = 0; k <= n; k++) { const t = -L / 2 + k * (L / n); pickets.push(f.w > f.d ? { x: f.x + t, z: f.z } : { x: f.x, z: f.z + t }); } }
  const picketGeo = merge([bx(0.12, 0.95, 0.08, 0, 0.475, 0), new THREE.ConeGeometry(0.085, 0.14, 4).translate(0, 1.0, 0)]);
  scene.add(inst(picketGeo, toon(0xffffff), pickets, (o, p) => { p.set(o.x, 0, o.z); return false; }));
  // ゴミ箱（隠れ場所）
  const dumps = world.boxes.filter(b => b.kind === 'dumpster');
  scene.add(inst(unit, toon(0x2e9d4f), dumps, (b, p, s) => { p.set(b.x, 0.15, b.z); s.set(b.w, 1.0, b.d); return false; }, true));
  scene.add(inst(unit, toon(0x1b5e20), dumps, (b, p, s) => { p.set(b.x, 1.15, b.z); s.set(b.w + 0.1, 0.12, b.d + 0.1); return false; }));
  scene.add(inst(unit, toon(0x333333), dumps, (b, p, s) => { p.set(b.x, 0, b.z); s.set(b.w * 0.8, 0.15, b.d * 0.8); return false; }));

  // ---- 入れる家 ----
  const houses = world.houses;
  const walls = world.boxes.filter(b => b.kind === 'wall');
  scene.add(inst(unit, toon(0xffffff), walls, setBox, true));
  // 壁の下の帯（腰板）
  scene.add(inst(unit, toon(0xffffff), walls.filter(b => !b.y0), (b, p, s, e, c) => { p.set(b.x, 0, b.z); s.set(b.w + 0.04, 0.5, b.d + 0.04); c.setHex(b.c).multiplyScalar(0.78); }));
  // 床（家の中）
  scene.add(inst(unit, toon(0xffffff), houses, (h, p, s, e, c) => { p.set(h.x, 0, h.z); s.set(h.w - 0.1, 0.08, h.d - 0.1); c.setHex({ cabin: 0xa1887f, shop: 0xeeeeee, hut: 0xfff3c4, barn: 0xbcaaa4, temple: 0xd7b48a, gym: 0xe0b97a }[h.style] || 0xd7b48a); }));
  // 天井（中から見上げた時）
  // 切妻屋根
  const OH = 0.45;
  const prism = new THREE.BufferGeometry();
  {
    const v = [
      -0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 1, 0, -0.5, 0, -0.5, 0.5, 1, 0, -0.5, 1, 0,   // 北の斜面
      -0.5, 0, 0.5, -0.5, 1, 0, 0.5, 1, 0, -0.5, 0, 0.5, 0.5, 1, 0, 0.5, 0, 0.5,      // 南の斜面
    ];
    prism.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); prism.computeVertexNormals();
  }
  const gableEnd = new THREE.BufferGeometry();
  { const v = [0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 1, 0, -0.5, 0, 0.5, -0.5, 0, -0.5, -0.5, 1, 0]; gableEnd.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); gableEnd.computeVertexNormals(); }
  const gables = houses.filter(h => h.roofKind === 'gable');
  const roofSet = (h, p, s, e, c) => { p.set(h.x, h.wallH, h.z); if (h.ridge === 'x') s.set(h.w + OH * 2, h.rise, h.d + OH * 2); else { s.set(h.d + OH * 2, h.rise, h.w + OH * 2); e.set(0, Math.PI / 2, 0); } c.setHex(h.roofC); };
  const roofMesh = inst(prism, toon(0xffffff, { side: THREE.DoubleSide }), gables, roofSet, true);
  const gableMesh = inst(gableEnd, toon(0xffffff, { side: THREE.DoubleSide }), gables, (h, p, s, e, c) => {
    const L = h.ridge === 'x' ? h.d : h.w, W2 = h.ridge === 'x' ? h.w : h.d;
    const rr = h.rise * (L / 2) / (L / 2 + OH);
    p.set(h.x, h.wallH, h.z); s.set(W2 - 0.02, rr, L); if (h.ridge !== 'x') e.set(0, Math.PI / 2, 0); c.setHex(h.wallC);
  });
  // 屋根のふち（軒）
  const flats = houses.filter(h => h.roofKind === 'flat');
  const flatMesh = inst(unit, toon(0xffffff), flats, (h, p, s, e, c) => { p.set(h.x, h.wallH, h.z); s.set(h.w + 0.3, 0.3, h.d + 0.3); c.setHex(h.wallC).multiplyScalar(0.72); }, true);
  const chims = houses.filter(h => h.chimney && h.roofKind === 'gable');
  const chimMesh = inst(unit, toon(0xb0503a), chims, (h, p, s) => {
    const q = houseL(h, h.W * 0.25, h.D * 0.2); p.set(q.x, h.wallH + h.rise * 0.3, q.z); s.set(0.6, h.rise * 0.9 + 0.5, 0.6); return false;
  }, true);
  for (const m of [roofMesh, gableMesh, flatMesh, chimMesh]) scene.add(m);
  // 家の id → 各メッシュの何番目か（中に入った時に屋根を消す）
  const idxOf = (list) => { const m = new Map(); list.forEach((h, i) => m.set(h.id, i)); return m; };
  const roofIdx = [[roofMesh, idxOf(gables)], [gableMesh, idxOf(gables)], [flatMesh, idxOf(flats)], [chimMesh, idxOf(chims)]];

  // 窓（ガラス＋白い枠）
  const wins = [];
  for (const h of houses) {
    const hw = h.W / 2, hd = h.D / 2;
    const eu = h.ry + Math.PI / 2;
    if (h.style !== 'shop') {
      wins.push({ p: houseL(h, hw - 0.12, 0), ry: eu, h });
      wins.push({ p: houseL(h, -hw + 0.12, -0.4), ry: eu, h });
      if (h.W >= 8) wins.push({ p: houseL(h, -hw * 0.6, -hd + 0.12), ry: h.ry, h });
    } else {
      wins.push({ p: houseL(h, hw - 0.12, 0), ry: eu, h });
    }
  }
  const winGlass = toon(0x9fdcff, { emissive: 0x000000 });
  scene.add(inst(bx(1.0, 0.95, 0.34, 0, 1.6, 0), winGlass, wins, (o, p, s, e) => { p.set(o.p.x, 0, o.p.z); e.set(0, o.ry, 0); return false; }));
  scene.add(inst(merge([bx(1.3, 0.12, 0.3, 0, 2.12, 0), bx(1.3, 0.12, 0.3, 0, 1.08, 0), bx(0.12, 1.15, 0.3, -0.6, 1.6, 0), bx(0.12, 1.15, 0.3, 0.6, 1.6, 0), bx(0.08, 1.0, 0.36, 0, 1.6, 0), bx(1.6, 0.08, 0.5, 0, 1.0, 0)]),
    toon(0xffffff), wins, (o, p, s, e) => { p.set(o.p.x, 0, o.p.z); e.set(0, o.ry, 0); return false; }));
  // 裏の窓（開いている）の枠
  scene.add(inst(merge([bx(1.7, 0.14, 0.34, 0, 2.15, 0), bx(1.7, 0.14, 0.4, 0, 0.92, 0)]), toon(0xffffff), houses, (h, p, s, e) => {
    const q = houseL(h, h.winU, h.D / 2 - 0.12); p.set(q.x, 0, q.z); e.set(0, h.ry, 0); return false;
  }));
  // ドア枠
  const doored = houses.filter(h => h.style !== 'shop');
  scene.add(inst(merge([bx(2.0, 0.18, 0.34, 0, 2.28, 0), bx(0.16, 2.3, 0.34, -0.92, 1.15, 0), bx(0.16, 2.3, 0.34, 0.92, 1.15, 0), bx(2.2, 0.08, 0.9, 0, 0.04, 0.45)]),
    toon(0xffffff), doored, (h, p, s, e) => { const q = houseL(h, 0, -h.D / 2 + 0.12); p.set(q.x, 0, q.z); e.set(0, h.ry, 0); return false; }));
  // ドア（近づくと開く）
  const doorGeo = merge([bx(1.62, 2.12, 0.08, 0.81, 1.06, 0), new THREE.SphereGeometry(0.06, 6, 4).translate(1.45, 1.05, 0.08), new THREE.SphereGeometry(0.06, 6, 4).translate(1.45, 1.05, -0.08)]);
  const DOORC = [0xe53935, 0x1e88e5, 0x6d4c41, 0xfdd835, 0x43a047, 0x8e24aa, 0xff7043];
  const doorMesh = inst(doorGeo, toon(0xffffff), doored, (h, p, s, e, c, i) => {
    const q = houseL(h, -0.81, -h.D / 2 + 0.12); p.set(q.x, 0, q.z); e.set(0, h.ry + Math.PI, 0); c.setHex(h.style === 'cabin' ? 0x5d4037 : DOORC[h.id % DOORC.length]);
  });
  scene.add(doorMesh);
  const doorAng = new Float32Array(doored.length);
  // お店の日よけ・看板
  const shopsH = houses.filter(h => h.style === 'shop');
  const stripe = stripeTexture();
  const AWN = [0xe53935, 0x1e88e5, 0x43a047, 0xfb8c00, 0x8e24aa, 0xec407a];
  scene.add(inst(bx(1, 0.12, 1.6, 0, 0, -0.8), toon(0xffffff, { map: stripe }), shopsH, (h, p, s, e, c) => {
    const q = houseL(h, 0, -h.D / 2); p.set(q.x, 3.05, q.z); s.set(h.W, 1, 1); e.set(-0.25, h.ry + Math.PI, 0, 'YXZ'); c.setHex(AWN[h.id % AWN.length]);
  }, true));
  const SHOPN = [['パン屋', '#e67e22'], ['花屋', '#e84393'], ['本屋', '#0984e3'], ['おもちゃ', '#6c5ce7'], ['カフェ', '#795548'], ['ラーメン', '#d63031'], ['やおや', '#00b894'], ['くすり', '#00a8ff']];
  const signTex = SHOPN.map(([t, c]) => signTexture(t, c));
  const signGroups = SHOPN.map(() => []);
  shopsH.forEach(h => signGroups[h.id % SHOPN.length].push(h));
  signGroups.forEach((list, k) => scene.add(inst(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: signTex[k], transparent: true, fog: true }), list, (h, p, s, e) => {
    const q = houseL(h, 0, -h.D / 2 - 0.2); p.set(q.x, 3.5, q.z); e.set(0, h.ry, 0); return false;
  })));

  // 家具
  const furs = world.boxes.filter(b => b.kind === 'fur');
  const byF = (f) => furs.filter(b => b.f === f);
  const LP = (b, du, dv) => houseL(houses[b.house], b.u + du, b.v + dv);
  const furBox = (list, mk) => inst(unit, toon(0xffffff), list, (b, p, s, e, c) => { const r = mk(b, p, s, e, c); if (r === false) return false; });
  // 箱型の家具の本体（ベッド・クローゼット・冷蔵庫・ソファ・カウンター・棚・テレビ台・ストーブ・木箱）
  scene.add(furBox(furs.filter(b => b.f !== 'table'), (b, p, s, e, c) => {
    const lowPart = b.f === 'bed' ? 0.35 : b.f === 'sofa' ? 0.45 : b.h;
    p.set(b.x, 0, b.z); s.set(b.w, lowPart, b.d); c.setHex(b.f === 'bed' ? 0xffffff : b.c);
  }));
  // ベッドの掛け布団・枕・頭板
  const beds = byF('bed');
  scene.add(inst(unit, toon(0xffffff), beds, (b, p, s, e, c) => { const q = LP(b, 0, -b.sv * 0.1); const sz = (houses[b.house].front === 'n' || houses[b.house].front === 's'); p.set(q.x, 0.35, q.z); s.set(sz ? b.su + 0.04 : b.sv * 0.8, 0.2, sz ? b.sv * 0.8 : b.su + 0.04); c.setHex(b.c); }));
  scene.add(inst(unit, toon(0xffffff), beds, (b, p, s) => { const q = LP(b, 0, b.sv / 2 - 0.3); p.set(q.x, 0.35, q.z); const sz = (houses[b.house].front === 'n' || houses[b.house].front === 's'); s.set(sz ? b.su * 0.7 : 0.4, 0.18, sz ? 0.4 : b.su * 0.7); return false; }));
  scene.add(inst(unit, toon(0x8d6e63), beds, (b, p, s) => { const q = LP(b, 0, b.sv / 2 - 0.04); p.set(q.x, 0, q.z); const sz = (houses[b.house].front === 'n' || houses[b.house].front === 's'); s.set(sz ? b.su : 0.08, 1.0, sz ? 0.08 : b.su); return false; }));
  // ソファの背もたれ
  const sofas = byF('sofa');
  scene.add(inst(unit, toon(0xffffff), sofas, (b, p, s, e, c) => { const q = LP(b, 0, b.sv / 2 - 0.15); const sz = (houses[b.house].front === 'n' || houses[b.house].front === 's'); p.set(q.x, 0, q.z); s.set(sz ? b.su : 0.3, 0.95, sz ? 0.3 : b.su); c.setHex(b.c).multiplyScalar(0.85); }));
  // クローゼットの扉の線と取っ手
  const closets = byF('closet');
  scene.add(inst(bx(0.05, 1.9, 0.04, 0, 0.95, 0), toon(0x5d4037), closets, (b, p, s, e) => { const q = LP(b, -0.36, 0); p.set(q.x, 0.05, q.z); e.set(0, b.ry + Math.PI / 2, 0); return false; }));
  scene.add(inst(merge([new THREE.SphereGeometry(0.05, 6, 4).translate(-0.12, 1.1, 0), new THREE.SphereGeometry(0.05, 6, 4).translate(0.12, 1.1, 0)]), toon(0xffd54f), closets, (b, p, s, e) => { const q = LP(b, -0.37, 0); p.set(q.x, 0, q.z); e.set(0, b.ry + Math.PI / 2, 0); return false; }));
  // テーブル（天板＋脚）と椅子
  const tables = byF('table');
  scene.add(inst(merge([bx(1, 0.08, 1, 0, 0.74, 0), bx(0.08, 0.74, 0.08, -0.42, 0.37, -0.42), bx(0.08, 0.74, 0.08, 0.42, 0.37, -0.42), bx(0.08, 0.74, 0.08, -0.42, 0.37, 0.42), bx(0.08, 0.74, 0.08, 0.42, 0.37, 0.42)]),
    toon(0xffffff), tables, (b, p, s, e, c) => { p.set(b.x, 0, b.z); s.set(b.w, 1, b.d); c.setHex(b.c); }));
  const chairs = [];
  for (const t of tables) for (const sgn of [-1, 1]) chairs.push({ t, sgn });
  scene.add(inst(merge([bx(0.45, 0.06, 0.45, 0, 0.45, 0), bx(0.45, 0.5, 0.06, 0, 0.7, 0.2), bx(0.05, 0.45, 0.05, -0.18, 0.22, -0.18), bx(0.05, 0.45, 0.05, 0.18, 0.22, -0.18), bx(0.05, 0.45, 0.05, -0.18, 0.22, 0.18), bx(0.05, 0.45, 0.05, 0.18, 0.22, 0.18)]),
    toon(0xffcc80), chairs, (o, p, s, e) => { const q = LP(o.t, o.sgn * (o.t.su / 2 + 0.35), 0); p.set(q.x, 0, q.z); e.set(0, o.t.ry + (o.sgn > 0 ? -Math.PI / 2 : Math.PI / 2), 0); return false; }));
  // テレビ（画面）
  scene.add(inst(bx(0.06, 0.7, 1.1, 0, 1.4, 0), toon(0x111111), byF('tv'), (b, p, s, e) => { p.set(b.x, 0, b.z); e.set(0, b.ry + Math.PI / 2 - Math.PI / 2, 0); return false; }));
  // 冷蔵庫の取っ手・カウンターのシンク
  scene.add(inst(bx(0.04, 0.5, 0.04, 0, 1.3, 0), toon(0x90a4ae), byF('fridge'), (b, p) => { const q = LP(b, 0.4, -0.2); p.set(q.x, 0, q.z); return false; }));
  scene.add(inst(bx(0.5, 0.06, 0.6, 0, 0.96, 0), toon(0x90a4ae), byF('counter'), (b, p, s, e) => { p.set(b.x, 0, b.z); e.set(0, b.ry, 0); return false; }));
  // 棚の商品
  const goods = [];
  for (const b of byF('shelf')) for (let k = 0; k < 6; k++) goods.push({ b, k });
  scene.add(inst(unit, toon(0xffffff), goods, (o, p, s, e, c) => { const q = LP(o.b, 0, -o.b.sv / 2 + 0.4 + (o.k % 3) * (o.b.sv - 0.8) / 2); p.set(q.x, 0.55 + Math.floor(o.k / 3) * 0.55, q.z); s.set(0.5, 0.35, 0.5); c.setHex([0xff7043, 0x42a5f5, 0x66bb6a, 0xffca28, 0xab47bc, 0xef5350][(o.b.house + o.k) % 6]); }));
  // ストーブの煙突
  scene.add(inst(new THREE.CylinderGeometry(0.12, 0.12, 2, 6).translate(0, 2.2, 0), toon(0x333333), byF('stove'), (b, p) => { p.set(b.x, 0, b.z); return false; }));

  // 敷物・植木・ポスト・花壇・小道
  const dec = (k) => world.decor.filter(d => d.kind === k);
  scene.add(inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), toon(0xffffff), dec('rug'), (d, p, s, e, c) => { p.set(d.x, 0.09, d.z); s.set(d.w, 1, d.d); c.setHex(d.c); }));
  scene.add(inst(merge([new THREE.CylinderGeometry(0.22, 0.18, 0.4, 8).translate(0, 0.2, 0)]), toon(0xd84315), dec('plant'), (d, p) => { p.set(d.x, 0, d.z); return false; }));
  scene.add(inst(new THREE.IcosahedronGeometry(0.4, 0).translate(0, 0.75, 0), toon(0x43a047, { flatShading: true }), dec('plant'), (d, p) => { p.set(d.x, 0, d.z); return false; }));
  scene.add(inst(merge([bx(0.1, 1.0, 0.1, 0, 0.5, 0), bx(0.32, 0.28, 0.46, 0, 1.1, 0)]), toon(0xffffff), dec('mailbox'), (d, p, s, e, c) => { p.set(d.x, 0, d.z); e.set(0, d.ry, 0); c.setHex(d.c); }));
  scene.add(inst(unit, toon(0x6d4c41), dec('flowers'), (d, p, s) => { p.set(d.x, 0, d.z); s.set(d.w, 0.25, d.d); return false; }));
  const blooms = [];
  for (const d of dec('flowers')) for (let k = 0; k < 5; k++) blooms.push({ d, k });
  scene.add(inst(new THREE.IcosahedronGeometry(0.17, 0), toon(0xffffff, { flatShading: true }), blooms, (o, p, s, e, c) => {
    const t = (o.k + 0.5) / 5 - 0.5; p.set(o.d.x + (o.d.w > o.d.d ? t * o.d.w : 0), 0.38, o.d.z + (o.d.w > o.d.d ? 0 : t * o.d.d)); c.setHex(o.k % 2 ? o.d.c : 0xffffff);
  }));
  scene.add(inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), toon(0xd7ccc8), dec('path'), (d, p, s) => { p.set(d.x, 0.035, d.z); s.set(d.w, 1, d.d); return false; }));
  // パラソル
  scene.add(inst(merge([new THREE.CylinderGeometry(0.05, 0.05, 2.4, 5).translate(0, 1.2, 0)]), toon(0xeeeeee), dec('umbrella'), (d, p) => { p.set(d.x, 0, d.z); return false; }));
  scene.add(inst(new THREE.ConeGeometry(1.5, 0.6, 8).translate(0, 2.4, 0), toon(0xffffff, { flatShading: true }), dec('umbrella'), (d, p, s, e, c) => { p.set(d.x, 0, d.z); c.setHex(d.c); }, true));

  // ---- はしご ----
  const ladGroups = new Map();
  for (const l of world.ladders) { const k = Math.round(l.top * 2) / 2; if (!ladGroups.has(k)) ladGroups.set(k, []); ladGroups.get(k).push(l); }
  const ladMat = toon(0xffb300);
  for (const [top, list] of ladGroups) {
    const parts = [bx(0.07, top + 0.9, 0.07, -0.28, (top + 0.9) / 2, 0), bx(0.07, top + 0.9, 0.07, 0.28, (top + 0.9) / 2, 0)];
    for (let y = 0.3; y < top + 0.6; y += 0.35) parts.push(bx(0.56, 0.05, 0.05, 0, y, 0));
    scene.add(inst(merge(parts), ladMat, list, (l, p, s, e) => { p.set(l.x, 0, l.z); e.set(0, l.ry, 0); return false; }, true));
  }
  // ---- トランポリン ----
  scene.add(inst(new THREE.TorusGeometry(1.5, 0.12, 6, 20).rotateX(Math.PI / 2).translate(0, 0.55, 0), toon(0x1e88e5), world.tramps, (t, p) => { p.set(t.x, 0, t.z); return false; }, true));
  const trampMat = inst(new THREE.CircleGeometry(1.45, 20).rotateX(-Math.PI / 2).translate(0, 0.52, 0), toon(0x263238), world.tramps, (t, p) => { p.set(t.x, 0, t.z); return false; });
  scene.add(trampMat);
  scene.add(inst(merge([0, 1, 2, 3, 4, 5].map(i => bx(0.08, 0.55, 0.08, Math.cos(i * 1.047) * 1.4, 0.27, Math.sin(i * 1.047) * 1.4))), toon(0x90a4ae), world.tramps, (t, p) => { p.set(t.x, 0, t.z); return false; }));
  // ---- すべり台・見張り台・あずまや ----
  scene.add(inst(merge([bx(1.7, 0.15, 1.7, 0, -0.07, 0), ...[[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]].map(([x, z]) => bx(0.12, 3.6, 0.12, x, -1.0, z)), bx(1.7, 0.08, 0.08, 0, 0.7, -0.8), bx(1.7, 0.08, 0.08, 0, 0.7, 0.8)]),
    toon(0xff5252), dec('slideTop'), (d, p) => { p.set(d.x, d.top, d.z); return false; }, true));
  scene.add(inst(new THREE.ConeGeometry(1.4, 1.0, 4).rotateY(Math.PI / 4).translate(0, 2.0, 0), toon(0xffd600), dec('slideTop'), (d, p) => { p.set(d.x, d.top, d.z); return false; }));
  const slides = world.surfs.filter(s => s.kind === 'slide');
  scene.add(inst(merge([bx(1, 0.1, 1.1, 0, 0, 0), bx(1, 0.3, 0.08, 0, 0.15, -0.55), bx(1, 0.3, 0.08, 0, 0.15, 0.55)]), toon(0x29b6f6), slides, (o, p, s, e) => {
    const along = o.dir === '+x' || o.dir === '-x'; const L = along ? o.w : o.d;
    const ang = Math.atan2(o.rise, L);
    p.set(o.x, o.base + o.rise / 2, o.z); s.set(Math.hypot(L, o.rise), 1, 1);
    const yaw = { '+x': 0, '-x': Math.PI, '+z': -Math.PI / 2, '-z': Math.PI / 2 }[o.dir];
    e.set(0, yaw, ang, 'YXZ'); return false;
  }, true));
  const towers = dec('lifeguard').concat(dec('playtower'));
  scene.add(inst(merge([bx(2.6, 0.18, 2.6, 0, -0.09, 0), ...[[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]].map(([x, z]) => bx(0.16, 6, 0.16, x, -1.5, z)), bx(2.6, 0.08, 0.08, 0, 0.9, -1.25), bx(0.08, 0.08, 2.6, -1.25, 0.9, 0), bx(0.08, 0.08, 2.6, 1.25, 0.9, 0)]),
    toon(0xffffff), towers, (d, p, s, e, c) => { p.set(d.x, d.top, d.z); c.setHex(d.kind === 'lifeguard' ? 0xff5252 : 0x8d6e63); }, true));
  scene.add(inst(new THREE.ConeGeometry(2.0, 1.2, 4).rotateY(Math.PI / 4).translate(0, 2.6, 0), toon(0xffffff), towers, (d, p, s, e, c) => { p.set(d.x, d.top, d.z); c.setHex(d.kind === 'lifeguard' ? 0xffeb3b : 0x43a047); }, true));
  scene.add(inst(merge([bx(1, 0.3, 1, 0, 0, 0)]), toon(0xa1887f), dec('pavilion'), (d, p, s) => { p.set(d.x, d.h + 0.15, d.z); s.set(d.w + 0.6, 1, d.d + 0.6); return false; }, true));
  scene.add(inst(new THREE.ConeGeometry(0.72, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), toon(0xc62828), dec('pavilion'), (d, p, s) => { p.set(d.x, d.h + 0.3, d.z); s.set(d.w * 0.9, 2.2, d.d * 0.9); return false; }, true));
  // ---- 車のジャンプ台 ----
  const wedge = new THREE.BufferGeometry();
  {
    const v = [ // +x に向かって高くなる（底は y=0）
      -0.5, 0, -0.5, 0.5, 1, -0.5, 0.5, 1, 0.5, -0.5, 0, -0.5, 0.5, 1, 0.5, -0.5, 0, 0.5,   // 斜面
      0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 1, 0.5, 0.5, 0, -0.5, 0.5, 1, 0.5, 0.5, 1, -0.5,     // 後ろ
      -0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 1, -0.5, -0.5, 0, 0.5, 0.5, 1, 0.5, 0.5, 0, 0.5,   // 横
    ];
    wedge.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); wedge.computeVertexNormals();
  }
  const ramps = world.surfs.filter(s => s.kind === 'ramp' && !s.stair);
  const rampSet = (o, p, s, e) => { const along = o.dir === '+x' || o.dir === '-x'; p.set(o.x, 0.02, o.z); s.set(along ? o.w : o.d, o.rise, along ? o.d : o.w); e.set(0, { '+x': 0, '-x': Math.PI, '+z': -Math.PI / 2, '-z': Math.PI / 2 }[o.dir], 0); return false; };
  scene.add(inst(wedge, toon(0xffca28, { side: THREE.DoubleSide }), ramps, rampSet, true));
  scene.add(inst(merge([0, 1, 2].map(i => bx(0.25, 0.04, 1.02, -0.3 + i * 0.3, 0, 0))), toon(0x212121), ramps, (o, p, s, e) => {
    rampSet(o, p, s, e); const along = o.dir === '+x' || o.dir === '-x'; s.set(along ? o.w : o.d, 1, along ? o.d : o.w);
    const ang = Math.atan2(o.rise, along ? o.w : o.d); e.z = ang; e.order = 'YXZ'; p.y = o.rise / 2 + 0.04; return false;
  }));

  // ---- 自然物 ----
  const by = (k) => world.circles.filter(c => c.kind === k);
  const trunkGeo = new THREE.CylinderGeometry(0.25, 0.35, 1, 5); trunkGeo.translate(0, 0.5, 0);
  const trunkMat = toon(0x8d5a3b);
  // 木の葉：丸いかたまりを4つ合わせてふんわり
  const leafGeo = merge([new THREE.IcosahedronGeometry(0.72, 0).translate(0, 0.12, 0), new THREE.IcosahedronGeometry(0.52, 0).translate(0.5, -0.12, 0.22), new THREE.IcosahedronGeometry(0.52, 0).translate(-0.46, -0.1, -0.3), new THREE.IcosahedronGeometry(0.46, 0).translate(0.06, 0.52, -0.08), new THREE.IcosahedronGeometry(0.42, 0).translate(-0.2, -0.2, 0.5)]);
  leafGeo.computeVertexNormals();
  const coneGeo = new THREE.ConeGeometry(1, 1, 6); coneGeo.translate(0, 0.5, 0);
  const trees = by('tree'), pines = by('pine'), palms = by('palm'), sakura = by('sakura'), momiji = by('momiji');
  scene.add(inst(trunkGeo, trunkMat, trees.concat(pines, palms, sakura, momiji), (c, p, s) => { p.set(c.x, 0, c.z); s.set(1, c.kind === 'palm' ? c.h : c.h * 0.45, 1); return false; }, true));
  scene.add(inst(leafGeo, toon(0xffffff, { flatShading: true }), trees, (c, p, s, e, col) => {
    p.set(c.x, c.h * 0.62, c.z); s.set(c.r * 1.9, c.h * 0.42, c.r * 1.9); col.setHSL(0.27 + (Math.abs(c.x) % 7) * 0.008, 0.6, 0.4 + (Math.abs(c.z) % 5) * 0.02);
  }, true));
  scene.add(inst(leafGeo, toon(0xffffff, { flatShading: true }), sakura, (c, p, s, e, col) => {
    p.set(c.x, c.h * 0.65, c.z); s.set(c.r * 2.0, c.h * 0.4, c.r * 2.0); col.setHex([0xffb7d5, 0xffc6dd, 0xff9ec4][Math.floor(Math.abs(c.x)) % 3]);
  }, true));
  scene.add(inst(coneGeo, toon(0x2f7d4a, { flatShading: true }), pines, (c, p, s) => { p.set(c.x, c.h * 0.2, c.z); s.set(c.r * 1.8, c.h * 0.85, c.r * 1.8); return false; }, true));
  scene.add(inst(coneGeo, toon(0xffffff, { flatShading: true }), pines, (c, p, s) => { p.set(c.x, c.h * 0.62, c.z); s.set(c.r * 0.9, c.h * 0.43, c.r * 0.9); return false; }));
  const palmLeaf = new THREE.ConeGeometry(1, 0.6, 7);
  scene.add(inst(palmLeaf, toon(0x3dbb5a, { flatShading: true }), palms, (c, p, s) => { p.set(c.x, c.h, c.z); s.set(3.4, 1, 3.4); return false; }, true));
  scene.add(inst(new THREE.SphereGeometry(0.3, 6, 4), toon(0x8d5a3b), palms, (c, p) => { p.set(c.x + 0.3, c.h - 0.3, c.z); return false; }));
  const cactusGeo = merge([new THREE.CylinderGeometry(0.5, 0.6, 1, 6).translate(0, 0.5, 0), new THREE.CylinderGeometry(0.16, 0.16, 0.35, 6).translate(0.55, 0.55, 0), new THREE.CylinderGeometry(0.16, 0.16, 0.3, 6).translate(-0.55, 0.4, 0)]);
  scene.add(inst(cactusGeo, toon(0x5cb33e, { flatShading: true }), by('cactus'), (c, p, s) => { p.set(c.x, 0, c.z); s.set(1, c.h, 1); return false; }, true));
  scene.add(inst(new THREE.DodecahedronGeometry(1, 0), toon(0xb07850, { flatShading: true }), by('rock'), (c, p, s) => { p.set(c.x, c.h * 0.3, c.z); s.set(c.r, c.h * 0.6, c.r); return false; }, true));
  const mtnGeo = new THREE.ConeGeometry(1, 1, 7); mtnGeo.translate(0, 0.5, 0);
  scene.add(inst(mtnGeo, toon(0xf4f7fa, { flatShading: true }), by('mountain'), (c, p, s) => { p.set(c.x, 0, c.z); s.set(c.r * 1.05, c.h, c.r * 1.05); return false; }, true));
  scene.add(inst(new THREE.CylinderGeometry(1, 1.2, 1, 8).translate(0, 0.5, 0), toon(0x9e8e86), by('chimney'), (c, p, s) => { p.set(c.x, 0, c.z); s.set(c.r, c.h, c.r); return false; }, true));
  scene.add(inst(new THREE.CylinderGeometry(1, 1.2, 0.06, 8).translate(0, 0, 0), toon(0xff5252), by('chimney'), (c, p, s) => { p.set(c.x, c.h * 0.8, c.z); s.set(c.r * 1.05, 20, c.r * 1.05); return false; }));
  scene.add(inst(new THREE.CylinderGeometry(1, 1, 1, 16).translate(0, 0.5, 0), waterMaterial(0xbfe8f8), by('fountain'), (c, p, s) => { p.set(c.x, 0, c.z); s.set(c.r, c.h, c.r); return false; }));
  scene.add(inst(new THREE.CylinderGeometry(0.15, 0.15, 1, 6).translate(0, 0.5, 0), toon(0x8d6e63), by('post'), (c, p, s) => { p.set(c.x, 0, c.z); s.set(1, c.h, 1); return false; }, true));
  // 雪だるま
  const snowman = merge([new THREE.SphereGeometry(0.7, 10, 8).translate(0, 0.6, 0), new THREE.SphereGeometry(0.5, 10, 8).translate(0, 1.4, 0)]);
  scene.add(inst(snowman, toon(0xffffff), by('snowman'), (c, p) => { p.set(c.x, 0, c.z); return false; }, true));
  scene.add(inst(new THREE.ConeGeometry(0.08, 0.35, 5).rotateX(Math.PI / 2).translate(0, 1.45, 0.55), toon(0xff7043), by('snowman'), (c, p) => { p.set(c.x, 0, c.z); return false; }));
  scene.add(inst(merge([bx(0.6, 0.06, 0.6, 0, 1.85, 0), bx(0.4, 0.4, 0.4, 0, 2.05, 0)]), toon(0x212121), by('snowman'), (c, p) => { p.set(c.x, 0, c.z); return false; }));

  // ======== 新しい街の建物・飾り ========
  const anim = [];          // 毎フレーム動かすもの（観覧車・風車・メリーゴーランド・コースター・湯気）
  const m4a = new THREE.Matrix4(), qa = new THREE.Quaternion(), va = new THREE.Vector3(), sa = new THREE.Vector3(1, 1, 1), ea = new THREE.Euler();
  const setM = (mesh, i, x, y, z, rx, ry, rz, sx = 1, sy = 1, sz = 1) => { va.set(x, y, z); ea.set(rx, ry, rz, 'YXZ'); qa.setFromEuler(ea); sa.set(sx, sy, sz); m4a.compose(va, qa, sa); mesh.setMatrixAt(i, m4a); };
  const cyl = (rt, rb, h, seg = 10) => new THREE.CylinderGeometry(rt, rb, h, seg).translate(0, h / 2, 0);
  // もみじ
  scene.add(inst(leafGeo, toon(0xffffff, { flatShading: true }), momiji, (c, p, s, e, col) => {
    p.set(c.x, c.h * 0.62, c.z); s.set(c.r * 1.9, c.h * 0.42, c.r * 1.9); col.setHex([0xe8542c, 0xf08a24, 0xd83a3a, 0xf5b335][Math.floor(Math.abs(c.x * 3 + c.z)) % 4]);
  }, true));
  // 牧場：サイロ・干し草・風車
  scene.add(inst(cyl(1, 1, 1, 14), toon(0xcfd8dc), by('silo'), (c, p, s) => { p.set(c.x, 0, c.z); s.set(c.r, c.h, c.r); return false; }, true));
  scene.add(inst(merge([new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2)]), toon(0xc62828), by('silo'), (c, p, s) => { p.set(c.x, c.h, c.z); s.set(c.r * 1.04, c.r * 0.7, c.r * 1.04); return false; }));
  scene.add(inst(merge([1, 2, 3].map(k => new THREE.TorusGeometry(1.0, 0.03, 4, 16).rotateX(Math.PI / 2).translate(0, k * 0.25 + 0.1, 0))), toon(0x90a4ae), by('silo'), (c, p, s) => { p.set(c.x, 0, c.z); s.set(c.r * 1.01, c.h / 1.2, c.r * 1.01); return false; }));
  scene.add(inst(cyl(1, 1, 1, 12), toon(0xe9c75c), by('hay'), (c, p, s) => { p.set(c.x, 0, c.z); s.set(c.r, c.h, c.r); return false; }, true));
  scene.add(inst(new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2), toon(0xf5dc8a), by('hay'), (c, p, s) => { p.set(c.x, c.h + 0.01, c.z); s.set(c.r * 0.8, 1, c.r * 0.8); return false; }));
  const mills = by('windmill');
  scene.add(inst(cyl(0.55, 1, 1, 8), toon(0xfff3e0), mills, (c, p, s) => { p.set(c.x, 0, c.z); s.set(c.r, c.h, c.r); return false; }, true));
  scene.add(inst(new THREE.ConeGeometry(1, 1, 8).translate(0, 0.5, 0), toon(0xc62828), mills, (c, p, s) => { p.set(c.x, c.h, c.z); s.set(c.r * 0.75, 3, c.r * 0.75); return false; }, true));
  scene.add(inst(bx(1.0, 1.6, 0.1, 0, 0.8, 0), toon(0x6d4c41), mills, (c, p) => { p.set(c.x, 0, c.z + c.r * 0.98); return false; }));
  const bladeGeo = merge([0, 1, 2, 3].map(k => bx(1.1, 7.5, 0.12, 0, 4.2, 0).rotateZ(k * Math.PI / 2)).concat([new THREE.CylinderGeometry(0.35, 0.35, 0.6, 8).rotateX(Math.PI / 2)]));
  const bladeMesh = inst(bladeGeo, toon(0xfafafa), mills, (c, p) => { p.set(c.x, c.h * 0.9, c.z + c.r * 0.75 + 0.4); return false; }, true);
  scene.add(bladeMesh);
  if (!bladeMesh.userData.empty) anim.push((t) => { mills.forEach((c, i) => setM(bladeMesh, i, c.x, c.h * 0.9, c.z + c.r * 0.75 + 0.4, 0, 0, t * 0.8 + i)); bladeMesh.instanceMatrix.needsUpdate = true; });
  // 畑（うね・ひまわり・小麦・野菜）とかかし
  const fields = dec('field');
  scene.add(inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), toon(0x8d6e4a), fields, (d, p, s) => { p.set(d.x, 0.03, d.z); s.set(d.w, 1, d.d); return false; }));
  const rows = [], heads = [];
  for (const f of fields) {
    const n = Math.floor(f.w / 2.4);
    for (let k = 0; k < n; k++) {
      const x = f.x - f.w / 2 + 1.2 + k * (f.w - 2.4) / Math.max(1, n - 1);
      rows.push({ x, z: f.z, d: f.d - 2, c: f.c, crop: f.crop });
      if (f.crop === 'flower' && !low) for (let z = f.z - f.d / 2 + 2; z < f.z + f.d / 2 - 1; z += 2.6) heads.push({ x, z: z + (k % 2) * 1.3 });
    }
  }
  scene.add(inst(unit, toon(0xffffff), rows, (r, p, s, e, c) => {
    const h = r.crop === 'wheat' ? 0.9 : r.crop === 'flower' ? 1.3 : 0.4;
    p.set(r.x, 0, r.z); s.set(r.crop === 'veg' ? 0.9 : 0.7, h, r.d); c.setHex(r.crop === 'flower' ? 0x558b2f : r.c);
  }, true));
  scene.add(inst(merge([new THREE.CylinderGeometry(0.42, 0.42, 0.1, 10).rotateX(Math.PI / 2 - 0.3).translate(0, 1.55, 0)]), toon(0xffc400), heads, (o, p) => { p.set(o.x, 0, o.z); return false; }));
  scene.add(inst(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 8).rotateX(Math.PI / 2 - 0.3).translate(0, 1.56, 0.03), toon(0x5d4037), heads, (o, p) => { p.set(o.x, 0, o.z); return false; }));
  scene.add(inst(merge([bx(0.1, 2.0, 0.1, 0, 1.0, 0), bx(1.6, 0.1, 0.1, 0, 1.5, 0), bx(0.6, 0.7, 0.3, 0, 1.3, 0), new THREE.SphereGeometry(0.25, 8, 6).translate(0, 2.0, 0)]), toon(0x8d6e63), dec('scarecrow'), (d, p) => { p.set(d.x, 0, d.z); return false; }, true));
  scene.add(inst(merge([new THREE.ConeGeometry(0.45, 0.4, 10).translate(0, 2.3, 0), new THREE.CylinderGeometry(0.55, 0.55, 0.04, 12).translate(0, 2.12, 0)]), toon(0xfdd835), dec('scarecrow'), (d, p) => { p.set(d.x, 0, d.z); return false; }));
  // 牛と羊
  const cows = dec('cow'), sheep = dec('sheep');
  const legs = (w, d, h) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => bx(0.16, h, 0.16, a * w, h / 2, b * d));
  scene.add(inst(merge([bx(0.9, 0.75, 1.6, 0, 1.05, 0), bx(0.6, 0.55, 0.6, 0, 1.3, 1.0), ...legs(0.3, 0.6, 0.7)]), toon(0xffffff), cows, (d, p, s, e) => { p.set(d.x, 0, d.z); e.set(0, d.ry, 0); return false; }, true));
  scene.add(inst(merge([bx(0.92, 0.5, 0.5, 0, 1.15, -0.2), bx(0.62, 0.3, 0.3, 0, 1.45, 1.05), bx(0.5, 0.2, 0.12, 0, 1.2, 1.32)]), toon(0x3e2723), cows, (d, p, s, e) => { p.set(d.x, 0, d.z); e.set(0, d.ry, 0); return false; }));
  scene.add(inst(merge([new THREE.IcosahedronGeometry(0.62, 1).scale(1, 0.85, 1.25).translate(0, 0.9, 0)]), toon(0xfafafa, { flatShading: true }), sheep, (d, p, s, e) => { p.set(d.x, 0, d.z); e.set(0, d.ry, 0); return false; }, true));
  scene.add(inst(merge([bx(0.32, 0.36, 0.4, 0, 1.05, 0.75), ...legs(0.22, 0.4, 0.5)]), toon(0x263238), sheep, (d, p, s, e) => { p.set(d.x, 0, d.z); e.set(0, d.ry, 0); return false; }));
  // 温泉：お湯と湯気・石灯籠・丘
  const onsens = dec('onsen');
  const hotWater = waterMaterial(0x7fe0e8, { emissive: 0x0a3a40 });
  scene.add(inst(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), hotWater, onsens, (d, p, s) => { p.set(d.x, 0.07, d.z); s.set(d.r, 1, d.r); return false; }));
  const steamList = []; for (const o of onsens) for (let k = 0; k < 5; k++) steamList.push({ o, k });
  const steamMat = toon(0xffffff, { transparent: true, opacity: 0.45, depthWrite: false });
  const steamMesh = inst(new THREE.IcosahedronGeometry(1, 1), steamMat, steamList, (o, p) => { p.set(o.o.x, 1, o.o.z); return false; });
  scene.add(steamMesh);
  if (!steamMesh.userData.empty) anim.push((t, camX, camZ) => {
    steamList.forEach((o, i) => {
      if (Math.abs(o.o.x - camX) > 200 || Math.abs(o.o.z - camZ) > 200) { setM(steamMesh, i, 0, -50, 0, 0, 0, 0, 0.01, 0.01, 0.01); return; }
      const ph = (t * 0.25 + o.k / 5) % 1, a = o.k * 2.3;
      const sz = (0.8 + ph * 2.2) * (1 - ph * 0.6) * (o.o.r / 5);
      setM(steamMesh, i, o.o.x + Math.cos(a) * o.o.r * 0.4, 0.5 + ph * 6, o.o.z + Math.sin(a) * o.o.r * 0.4, 0, 0, 0, sz, sz * 0.7, sz);
    });
    steamMesh.instanceMatrix.needsUpdate = true;
  });
  const lanterns = by('lantern');
  scene.add(inst(merge([cyl(0.35, 0.45, 0.3, 6), cyl(0.12, 0.14, 0.8, 6).translate(0, 0.3, 0), bx(0.5, 0.06, 0.5, 0, 1.1, 0), new THREE.ConeGeometry(0.5, 0.35, 4).rotateY(Math.PI / 4).translate(0, 1.6, 0), new THREE.SphereGeometry(0.08, 6, 4).translate(0, 1.82, 0)]), toon(0xa8a29a, { flatShading: true }), lanterns, (c, p) => { p.set(c.x, 0, c.z); return false; }, true));
  const lanternLight = new THREE.MeshBasicMaterial({ color: 0xd8d0b0 });
  scene.add(inst(bx(0.34, 0.3, 0.34, 0, 1.28, 0), lanternLight, lanterns, (c, p) => { p.set(c.x, 0, c.z); return false; }));
  scene.add(inst(mtnGeo, toon(0x6f9a4a, { flatShading: true }), by('hill'), (c, p, s) => { p.set(c.x, 0, c.z); s.set(c.r * 1.05, c.h, c.r * 1.05); return false; }, true));
  scene.add(inst(mtnGeo, toon(0xb5652e, { flatShading: true }), by('hill'), (c, p, s) => { p.set(c.x, c.h * 0.45, c.z); s.set(c.r * 0.6, c.h * 0.56, c.r * 0.6); return false; }));
  // 学園：時計・自転車置き場・ベンチ・トラック・ゴール・プール
  scene.add(inst(merge([new THREE.CylinderGeometry(1.6, 1.6, 0.3, 20).rotateX(Math.PI / 2)]), toon(0xffffff), dec('clock'), (d, p) => { p.set(d.x, d.y, d.z + 0.1); return false; }));
  scene.add(inst(merge([bx(0.12, 1.1, 0.05, 0, 0.45, 0.2), bx(0.8, 0.12, 0.05, 0.35, 0, 0.2), new THREE.TorusGeometry(1.6, 0.14, 6, 20).translate(0, 0, 0.12)]), toon(0x37474f), dec('clock'), (d, p) => { p.set(d.x, d.y, d.z); return false; }));
  scene.add(inst(merge([bx(6, 0.08, 0.08, 0, 0.7, 0), ...[0, 1, 2, 3, 4, 5].map(k => new THREE.TorusGeometry(0.32, 0.04, 4, 10).translate(-2.5 + k, 0.4, 0))]), toon(0x90a4ae), dec('bikerack'), (d, p) => { p.set(d.x, 0, d.z); return false; }));
  scene.add(inst(merge([bx(1.8, 0.08, 0.5, 0, 0.45, 0), bx(1.8, 0.4, 0.06, 0, 0.75, -0.25), bx(0.08, 0.45, 0.45, -0.8, 0.22, 0), bx(0.08, 0.45, 0.45, 0.8, 0.22, 0)]), toon(0x8d6e63), dec('bench'), (d, p, s, e) => { p.set(d.x, 0, d.z); e.set(0, d.ry, 0); return false; }));
  const tracks = dec('track');
  scene.add(inst(new THREE.RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2), toon(0xd0643c), tracks, (d, p, s) => { p.set(d.x, 0.04, d.z); s.set(d.w / 2, 1, d.d / 2); return false; }));
  scene.add(inst(new THREE.CircleGeometry(0.8, 40).rotateX(-Math.PI / 2), toon(0x6cc04a), tracks, (d, p, s) => { p.set(d.x, 0.035, d.z); s.set(d.w / 2, 1, d.d / 2); return false; }));
  scene.add(inst(merge([new THREE.RingGeometry(0.895, 0.905, 40), new THREE.RingGeometry(0.795, 0.805, 40)].map(g => g.rotateX(-Math.PI / 2))), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true }), tracks, (d, p, s) => { p.set(d.x, 0.05, d.z); s.set(d.w / 2, 1, d.d / 2); return false; }));
  scene.add(inst(merge([bx(0.15, 2.4, 0.15, 0, 1.2, -3.6), bx(0.15, 2.4, 0.15, 0, 1.2, 3.6), bx(0.15, 0.15, 7.4, 0, 2.4, 0), bx(0.1, 0.1, 7.2, -1.5, 0.05, 0)]), toon(0xffffff), dec('goal'), (d, p, s, e) => { p.set(d.x, 0, d.z); e.set(0, d.ry + Math.PI / 2, 0); return false; }, true));
  const pools = dec('pool');
  scene.add(inst(unit, toon(0xffffff), pools, (d, p, s) => { p.set(d.x, 0, d.z); s.set(d.w + 1.2, 0.15, d.d + 1.2); return false; }));
  scene.add(inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), waterMaterial(0x4fc3f7, { emissive: 0x062a3a }), pools, (d, p, s) => { p.set(d.x, 0.17, d.z); s.set(d.w, 1, d.d); return false; }));
  // 遺跡：ピラミッド・石の壁・柱・オベリスク・泉・祭壇・石の階段
  const stoneMat = toon(0xffffff, { flatShading: true });
  scene.add(inst(unit, stoneMat, world.boxes.filter(b => b.kind === 'ruin' || b.kind === 'ruinwall'), (b, p, s, e, c) => { p.set(b.x, b.y0 || 0, b.z); s.set(b.w, b.h - (b.y0 || 0), b.d); c.setHex(b.c); if (b.kind === 'ruin') c.offsetHSL(0, 0, (b.h / 3 % 2) * 0.04); }, true));
  scene.add(inst(unit, toon(0xc9a86a), world.boxes.filter(b => b.kind === 'ruin'), (b, p, s) => { p.set(b.x, b.h - 0.25, b.z); s.set(b.w + 0.3, 0.25, b.d + 0.3); return false; }));
  scene.add(inst(merge([bx(5, 2.4, 5, 0, 1.2, 0), new THREE.ConeGeometry(3.8, 2.2, 4).rotateY(Math.PI / 4).translate(0, 3.5, 0)]), toon(0xe2c48a, { flatShading: true }), dec('pyrTop'), (d, p) => { p.set(d.x, d.y, d.z); return false; }, true));
  scene.add(inst(new THREE.OctahedronGeometry(0.7, 0).translate(0, 5.3, 0), new THREE.MeshBasicMaterial({ color: 0xffd54f }), dec('pyrTop'), (d, p) => { p.set(d.x, d.y, d.z); return false; }));
  const stairs = world.surfs.filter(s => s.stair);
  const stepParts = []; const NS = 12;
  for (let k = 0; k < NS; k++) stepParts.push(bx(1 - k / NS, 1 / NS, 1, (k / NS) / 2, (k + 0.5) / NS, 0));
  scene.add(inst(merge(stepParts), toon(0xffffff, { flatShading: true }), stairs, (o, p, s, e, c) => {
    const along = o.dir === '+x' || o.dir === '-x'; p.set(o.x, o.base, o.z); s.set(along ? o.w : o.d, o.rise, along ? o.d : o.w);
    e.set(0, { '+x': 0, '-x': Math.PI, '+z': -Math.PI / 2, '-z': Math.PI / 2 }[o.dir], 0); c.setHex(o.rise > 5 ? 0xd8b878 : 0xeceff1);
  }, true));
  scene.add(inst(merge([cyl(1, 1, 1, 12), bx(2.6, 0.08, 2.6, 0, 1, 0)]), toon(0xf3e5c8, { flatShading: true }), by('column'), (c, p, s) => { p.set(c.x, 0, c.z); s.set(c.r * 0.8, c.h, c.r * 0.8); return false; }, true));
  scene.add(inst(merge([cyl(0.6, 1, 1, 4).rotateY(Math.PI / 4)]), toon(0xe8d3a8, { flatShading: true }), by('obelisk'), (c, p, s) => { p.set(c.x, 0, c.z); s.set(c.r, c.h, c.r); return false; }, true));
  scene.add(inst(new THREE.ConeGeometry(0.85, 1.6, 4).rotateY(Math.PI / 4).translate(0, 0.8, 0), new THREE.MeshBasicMaterial({ color: 0xffca28 }), by('obelisk'), (c, p, s) => { p.set(c.x, c.h, c.z); s.set(c.r, 1, c.r); return false; }));
  const oases = dec('oasis');
  scene.add(inst(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), toon(0xf5deb3), oases, (d, p, s) => { p.set(d.x, 0.03, d.z); s.set(d.r + 3, 1, d.r + 3); return false; }));
  scene.add(inst(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), waterMaterial(0x3ec8e8, { emissive: 0x05303a }), oases, (d, p, s) => { p.set(d.x, 0.06, d.z); s.set(d.r, 1, d.r); return false; }));
  scene.add(inst(unit, toon(0xe8d5a8, { flatShading: true }), dec('altar'), (d, p, s) => { p.set(d.x, 0, d.z); s.set(d.w, d.h, d.d); return false; }, true));
  // 古都：鳥居・五重塔・竹・池
  scene.add(inst(cyl(1, 1, 1, 8), toon(0xe53935), by('tpost'), (c, p, s) => { p.set(c.x, 0, c.z); s.set(c.r, c.h, c.r); return false; }, true));
  scene.add(inst(merge([bx(8.4, 0.35, 0.6, 0, 5.1, 0), bx(7.2, 0.3, 0.45, 0, 4.3, 0), bx(0.3, 0.8, 0.35, 0, 4.7, 0)]), toon(0xe53935), dec('torii'), (d, p, s, e) => { p.set(d.x, 0, d.z); e.set(0, d.ry, 0); return false; }, true));
  scene.add(inst(bx(8.8, 0.2, 0.7, 0, 5.37, 0), toon(0x212121), dec('torii'), (d, p, s, e) => { p.set(d.x, 0, d.z); e.set(0, d.ry, 0); return false; }));
  const pagBody = [], pagRoof = [];
  for (let k = 0; k < 5; k++) { const w = 1 - k * 0.12, y = k * 0.19; pagBody.push(bx(w * 1.3, 0.13, w * 1.3, 0, y + 0.065, 0)); pagRoof.push(new THREE.ConeGeometry(w * 1.25, 0.06, 4).rotateY(Math.PI / 4).translate(0, y + 0.16, 0)); }
  pagRoof.push(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 6).translate(0, 1.05, 0));
  scene.add(inst(merge(pagBody), toon(0xc62828), by('pagoda'), (c, p, s) => { p.set(c.x, 0, c.z); s.set(c.r, c.h, c.r); return false; }, true));
  scene.add(inst(merge(pagRoof), toon(0x37474f, { flatShading: true }), by('pagoda'), (c, p, s) => { p.set(c.x, 0, c.z); s.set(c.r * 1.3, c.h, c.r * 1.3); return false; }, true));
  const bamboo = by('bamboo');
  scene.add(inst(merge([cyl(0.12, 0.14, 1, 6), ...[0.25, 0.5, 0.75].map(y => new THREE.CylinderGeometry(0.15, 0.15, 0.015, 6).translate(0, y, 0))]), toon(0x7cb342), bamboo, (c, p, s) => { p.set(c.x, 0, c.z); s.set(1, c.h, 1); return false; }, true));
  scene.add(inst(new THREE.IcosahedronGeometry(1, 0).scale(1, 1.4, 1), toon(0x8bc34a, { flatShading: true }), bamboo, (c, p) => { p.set(c.x, c.h - 0.8, c.z); return false; }));
  const ponds = dec('pond');
  scene.add(inst(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), waterMaterial(0x3a9ab8, { emissive: 0x021a24 }), ponds, (d, p, s) => { p.set(d.x, 0.05, d.z); s.set(d.r, 1, d.r * 0.75); return false; }));
  const koi = []; for (const o of ponds) for (let k = 0; k < 5; k++) koi.push({ o, k });
  const koiMesh = inst(new THREE.SphereGeometry(0.25, 6, 4).scale(1, 0.4, 2.2), toon(0xffffff), koi, (o, p, s, e, c) => { p.set(o.o.x, 0.08, o.o.z); c.setHex([0xff7043, 0xffffff, 0xffb300][o.k % 3]); });
  scene.add(koiMesh);
  if (!koiMesh.userData.empty) anim.push((t) => { koi.forEach((o, i) => { const a = t * (0.3 + o.k * 0.07) + o.k * 1.3, r = o.o.r * (0.3 + (o.k % 3) * 0.18); setM(koiMesh, i, o.o.x + Math.cos(a) * r, 0.08, o.o.z + Math.sin(a) * r * 0.75, 0, -a, 0); }); koiMesh.instanceMatrix.needsUpdate = true; });
  // 遊園地：観覧車・メリーゴーランド・コースター・お城の塔・風船
  scene.add(inst(cyl(1, 1, 1, 8), toon(0xeceff1), by('beam'), (c, p, s) => { p.set(c.x, 0, c.z); s.set(c.r, c.h, c.r); return false; }, true));
  const ferris = dec('ferris');
  const wheelParts = [new THREE.TorusGeometry(1, 0.012, 6, 48), new THREE.TorusGeometry(0.92, 0.008, 6, 48)];
  for (let k = 0; k < 12; k++) wheelParts.push(bx(0.008, 1, 0.008, 0, 0.5, 0).rotateZ(k / 12 * Math.PI * 2));
  wheelParts.push(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 10).rotateX(Math.PI / 2));
  const wheelMesh = inst(merge(wheelParts), toon(0xffffff), ferris, (d, p, s, e, c) => { p.set(d.x, d.hub, d.z); s.set(d.r, d.r, d.r); c.setHex([0xff4081, 0x40c4ff, 0xffd740][Math.floor(Math.abs(d.x)) % 3]); }, true);
  scene.add(wheelMesh);
  const gond = []; for (const d of ferris) for (let k = 0; k < 12; k++) gond.push({ d, k });
  const gondMesh = inst(merge([bx(1.6, 1.4, 1.6, 0, -0.9, 0), new THREE.ConeGeometry(1.1, 0.5, 4).rotateY(Math.PI / 4).translate(0, 0.05, 0), bx(0.06, 0.4, 0.06, 0, 0.3, 0)]), toon(0xffffff), gond, (o, p, s, e, c) => { p.set(o.d.x, o.d.hub, o.d.z); c.setHex([0xff5252, 0xffd740, 0x40c4ff, 0x69f0ae, 0xe040fb, 0xff9100][o.k % 6]); }, true);
  scene.add(gondMesh);
  scene.add(inst(merge([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => bx(0.5, 26, 0.5, a * 4, 12.5, b * 1.6).rotateZ(-a * 0.32))), toon(0xb0bec5), ferris, (d, p) => { p.set(d.x, 0, d.z); return false; }, true));
  if (!wheelMesh.userData.empty) anim.push((t) => {
    ferris.forEach((d, i) => setM(wheelMesh, i, d.x, d.hub, d.z, 0, 0, t * 0.12 + i, d.r, d.r, d.r));
    gond.forEach((o, i) => { const a = t * 0.12 + ferris.indexOf(o.d) + o.k / 12 * Math.PI * 2; setM(gondMesh, i, o.d.x - Math.sin(a) * o.d.r, o.d.hub + Math.cos(a) * o.d.r, o.d.z, 0, 0, 0); });
    wheelMesh.instanceMatrix.needsUpdate = true; gondMesh.instanceMatrix.needsUpdate = true;
  });
  const carousels = dec('carousel');
  scene.add(inst(cyl(1, 1, 0.35, 24), toon(0xffe082), carousels, (d, p, s) => { p.set(d.x, 0, d.z); s.set(d.r, 1, d.r); return false; }, true));
  scene.add(inst(merge([new THREE.ConeGeometry(1.08, 0.5, 16).translate(0, 0.25, 0), new THREE.SphereGeometry(0.06, 8, 6).translate(0, 0.55, 0)]), toon(0xff4f81, { flatShading: true }), carousels, (d, p, s) => { p.set(d.x, 5.2, d.z); s.set(d.r, 4, d.r); return false; }, true));
  const horses = []; for (const d of carousels) for (let k = 0; k < 8; k++) horses.push({ d, k });
  const horseMesh = inst(merge([bx(0.4, 0.55, 1.3, 0, 1.1, 0), bx(0.3, 0.7, 0.35, 0, 1.55, 0.6), bx(0.05, 4.6, 0.05, 0, 2.6, 0), ...legs(0.12, 0.45, 0.6).map(g => g.translate(0, 0.5, 0))]), toon(0xffffff), horses, (o, p, s, e, c) => { p.set(o.d.x, 0.35, o.d.z); c.setHex([0xffffff, 0xffcdd2, 0xbbdefb, 0xfff9c4][o.k % 4]); }, true);
  scene.add(horseMesh);
  if (!horseMesh.userData.empty) anim.push((t) => { horses.forEach((o, i) => { const a = t * 0.6 + o.k / 8 * Math.PI * 2; setM(horseMesh, i, o.d.x + Math.cos(a) * o.d.r * 0.7, 0.35 + Math.sin(t * 3 + o.k) * 0.25, o.d.z + Math.sin(a) * o.d.r * 0.7, 0, -a, 0); }); horseMesh.instanceMatrix.needsUpdate = true; });
  const coasters = dec('coaster');
  const cPath = new THREE.CatmullRomCurve3(Array.from({ length: 32 }, (_, k) => { const a = k / 32 * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * 32, 6 + 8 * (1 + Math.sin(a * 2)) + 0.3, Math.sin(a) * 26); }), true);
  scene.add(inst(merge([new THREE.TubeGeometry(cPath, 160, 0.35, 5, true), new THREE.TubeGeometry(cPath, 160, 0.12, 4, true).translate(0, -0.6, 0)]), toon(0xff3d00), coasters, (d, p) => { p.set(d.x, 0, d.z); return false; }, true));
  const cars = []; for (const d of coasters) for (let k = 0; k < 4; k++) cars.push({ d, k });
  const carMesh = inst(merge([bx(1.4, 0.7, 2.0, 0, 0.6, 0), bx(1.2, 0.1, 0.3, 0, 1.0, 0.9)]), toon(0xffffff), cars, (o, p, s, e, c) => { p.set(o.d.x, 0, o.d.z); c.setHex([0x2979ff, 0xffd600, 0x2979ff, 0xffd600][o.k]); }, true);
  scene.add(carMesh);
  const cpt = new THREE.Vector3(), ctg = new THREE.Vector3();
  if (!carMesh.userData.empty) anim.push((t) => { cars.forEach((o, i) => { const u = ((t * 0.05 + coasters.indexOf(o.d) * 0.37 - o.k * 0.012) % 1 + 1) % 1; cPath.getPointAt(u, cpt); cPath.getTangentAt(u, ctg); setM(carMesh, i, o.d.x + cpt.x, cpt.y, o.d.z + cpt.z, -Math.asin(Math.max(-1, Math.min(1, ctg.y))), Math.atan2(ctg.x, ctg.z), 0); }); carMesh.instanceMatrix.needsUpdate = true; });
  scene.add(inst(unit, toon(0xffffff), world.boxes.filter(b => b.kind === 'castle'), setBox, true));
  const merlons = []; for (const b of world.boxes.filter(b => b.kind === 'castle')) { for (let k = 0; k < 10; k++) { merlons.push({ x: b.x - b.w / 2 + 1 + k * (b.w - 2) / 9, z: b.z - b.d / 2, y: b.h }, { x: b.x - b.w / 2 + 1 + k * (b.w - 2) / 9, z: b.z + b.d / 2, y: b.h }); } }
  scene.add(inst(bx(1.2, 1.2, 1.2, 0, 0.6, 0), toon(0xf48fb1), merlons, (o, p) => { p.set(o.x, o.y, o.z); return false; }));
  scene.add(inst(cyl(1, 1, 1, 12), toon(0xfce4ec), by('turret'), (c, p, s) => { p.set(c.x, 0, c.z); s.set(c.r, c.h, c.r); return false; }, true));
  scene.add(inst(new THREE.ConeGeometry(1.25, 1, 12).translate(0, 0.5, 0), toon(0x5c6bc0), by('turret'), (c, p, s) => { p.set(c.x, c.h, c.z); s.set(c.r, 6, c.r); return false; }, true));
  const balloons = dec('balloon');
  scene.add(inst(new THREE.SphereGeometry(0.55, 10, 8).scale(1, 1.2, 1).translate(0, 3.2, 0), toon(0xffffff), balloons, (d, p, s, e, c) => { p.set(d.x, 0, d.z); c.setHex(d.c); }));
  scene.add(inst(bx(0.02, 2.6, 0.02, 0, 1.3, 0), toon(0xeeeeee), balloons, (d, p) => { p.set(d.x, 0, d.z); return false; }));
  // 空港：滑走路・駐車場の線・飛行機・格納庫・管制塔
  const runways = dec('runway');
  scene.add(inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), toon(0x3c4048), runways, (d, p, s) => { p.set(d.x, 0.04, d.z); s.set(d.w, 1, d.d); return false; }));
  const rwMarks = [];
  for (const r of runways) { for (let x = r.x - r.w / 2 + 3; x < r.x + r.w / 2 - 3; x += 9) rwMarks.push({ x, z: r.z, w: 5, d: 0.6 }); rwMarks.push({ x: r.x, z: r.z - r.d / 2 + 1, w: r.w, d: 0.4 }, { x: r.x, z: r.z + r.d / 2 - 1, w: r.w, d: 0.4 }); }
  scene.add(inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf5f5f5, fog: true }), rwMarks, (d, p, s) => { p.set(d.x, 0.05, d.z); s.set(d.w, 1, d.d); return false; }));
  scene.add(inst(new THREE.PlaneGeometry(0.2, 5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf5f5f5, fog: true }), dec('parkline'), (d, p) => { p.set(d.x, 0.04, d.z); return false; }));
  const planes = dec('plane');
  scene.add(inst(merge([new THREE.CylinderGeometry(1.8, 1.8, 24, 14).rotateZ(Math.PI / 2).translate(-1, 3.0, 0), new THREE.SphereGeometry(1.8, 14, 8).scale(2.2, 1, 1).translate(-13, 3.0, 0), new THREE.ConeGeometry(1.8, 6, 14).rotateZ(Math.PI / 2).translate(13.5, 3.4, 0), bx(6, 0.35, 28, -1, 3.0, 0), bx(3, 0.25, 9, 14, 4.2, 0), bx(0.6, 2.0, 0.4, -1, 1.0, 0)]), toon(0xffffff), planes, (d, p, s, e, c) => { p.set(d.x, 0, d.z); c.setHex(d.c); }, true));
  scene.add(inst(merge([new THREE.CylinderGeometry(0.9, 0.9, 3, 12).rotateZ(Math.PI / 2).translate(-2.5, 2.2, -6.5), new THREE.CylinderGeometry(0.9, 0.9, 3, 12).rotateZ(Math.PI / 2).translate(-2.5, 2.2, 6.5), bx(4.5, 4.5, 0.3, 14.5, 6.8, 0).rotateZ(0), bx(24, 0.5, 3.64, -1, 2.6, 0)]), toon(0xffffff), planes, (d, p, s, e, c) => { p.set(d.x, 0, d.z); c.setHex(d.a); }, true));
  scene.add(inst(merge(Array.from({ length: 9 }, (_, k) => new THREE.SphereGeometry(0.3, 6, 4).scale(1, 1, 0.3).translate(-10 + k * 2.6, 3.6, 1.78)).concat(Array.from({ length: 9 }, (_, k) => new THREE.SphereGeometry(0.3, 6, 4).scale(1, 1, 0.3).translate(-10 + k * 2.6, 3.6, -1.78)))), toon(0x263238), planes, (d, p) => { p.set(d.x, 0, d.z); return false; }));
  const hangars = world.boxes.filter(b => b.kind === 'hangar');
  scene.add(inst(unit, toon(0xffffff), hangars, setBox, true));
  scene.add(inst(merge([new THREE.CylinderGeometry(1, 1, 1, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2)]), toon(0x78909c), hangars, (b, p, s) => { p.set(b.x, b.h, b.z); s.set(b.w / 2, 4, b.d); return false; }, true));
  scene.add(inst(merge(Array.from({ length: 8 }, (_, k) => bx(0.08, 1, 0.1, -0.5 + (k + 0.5) / 8, 0.5, 0))), toon(0x546e7a), hangars, (b, p, s) => { p.set(b.x, 0, b.z + b.d / 2 + 0.05); s.set(b.w * 0.8, b.h * 0.85, 1); return false; }));
  const ctowers = by('ctower');
  scene.add(inst(cyl(0.8, 1, 1, 10), toon(0xeceff1), ctowers, (c, p, s) => { p.set(c.x, 0, c.z); s.set(c.r * 0.6, c.h, c.r * 0.6); return false; }, true));
  scene.add(inst(merge([new THREE.CylinderGeometry(1.4, 1.0, 1.6, 10).translate(0, 0.8, 0)]), toon(0x4fc3f7, { emissive: 0x0a2a3a }), ctowers, (c, p, s) => { p.set(c.x, c.h, c.z); s.set(c.r, 2.2, c.r); return false; }, true));
  scene.add(inst(merge([new THREE.CylinderGeometry(1.6, 1.6, 0.3, 10).translate(0, 0.15, 0), new THREE.CylinderGeometry(0.05, 0.05, 3, 4).translate(0, 1.6, 0)]), toon(0x37474f), ctowers, (c, p, s) => { p.set(c.x, c.h + 3.5, c.z); s.set(c.r, 1, c.r); return false; }));

  // ======== 草むら・野の花（風でゆれる） ========
  {
    const GREEN = { river: 1, farm: 1, onsen: 1, central: 1, school: 1, shrine: 1, fun: 1, hanami: 1, airport: 1, desert: 0.35, ruins: 0.35, snow: 0, iron: 0.25, metro: 0.15, neon: 0, beach: 0.2 };
    const per = low ? 700 : quality === 'mid' ? 1800 : 3200;
    const noGrass = new Set(['runway', 'track', 'pool', 'onsen', 'pond', 'oasis', 'path', 'rug', 'field', 'altar', 'parkline']);
    const rects = new Map();
    for (const d of world.decor) if (noGrass.has(d.kind)) { const k = world.districtAt(d.x, d.z).id; if (!rects.has(k)) rects.set(k, []); rects.get(k).push(d); }
    let seed = 1234567;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const tufts = [], flowers = [];
    const nearRoad = (v) => { const r = ((v + H) % G + G) % G; return r < WORLD.road / 2 + 3.5 || r > G - WORLD.road / 2 - 3.5; };
    for (const d of DISTRICTS) {
      const amt = GREEN[d.id] ?? 0.5; if (!amt) continue;
      const c = districtCenter(d), list = rects.get(d.id) || [];
      const base = new THREE.Color(d.ground);
      for (let n = 0; n < per * amt; n++) {
        const x = c.x + (rnd() - 0.5) * G * WORLD.dc, z = c.z + (rnd() - 0.5) * G * WORLD.dc;
        if (nearRoad(x) || nearRoad(z) || world.isWater(x, z)) continue;
        let bad = false;
        for (const o of list) { if (o.r ? (x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + 1) ** 2 : Math.abs(x - o.x) < o.w / 2 + 0.5 && Math.abs(z - o.z) < o.d / 2 + 0.5) { bad = true; break; } }
        if (bad || world.collide(x, z, 0.5).hit || world.groundAt(x, z, 0) > 0.02 || world.houseAt(x, z, 0)) continue;
        const col = base.clone().offsetHSL((rnd() - 0.5) * 0.04, 0.08, -0.08 - rnd() * 0.08);
        if (d.id === 'desert' || d.id === 'ruins') col.setHSL(0.16 + rnd() * 0.04, 0.45, 0.45);
        tufts.push({ x, z, s: 0.7 + rnd() * 0.8, r: rnd() * 6.28, col });
        if (amt >= 1 && rnd() < 0.18) flowers.push({ x: x + (rnd() - 0.5) * 2, z: z + (rnd() - 0.5) * 2, c: [0xffffff, 0xffeb3b, 0xff80ab, 0xb388ff, 0xff7043][Math.floor(rnd() * 5)] });
      }
    }
    // 1つの草むら＝細い三角の葉を5枚
    const blade = (a, lean, h) => { const g = new THREE.BufferGeometry(); const w = 0.09; g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, lean, h, 0], 3)); g.computeVertexNormals(); g.rotateY(a); return g; };
    const tuftGeo = merge([blade(0, 0.05, 0.55), blade(1.2, -0.12, 0.45), blade(2.4, 0.15, 0.5), blade(3.6, -0.05, 0.38), blade(4.8, 0.1, 0.48)]);
    tuftGeo.translate(0, 0, 0);
    const tg = merge([tuftGeo, tuftGeo.clone().translate(0.18, 0, 0.1), tuftGeo.clone().translate(-0.15, 0, -0.12)]);
    scene.add(inst(tg, grassMaterial(), tufts, (o, p, s, e, c) => { p.set(o.x, 0, o.z); s.setScalar(o.s); e.set(0, o.r, 0); c.copy(o.col); }));
    scene.add(inst(merge([new THREE.IcosahedronGeometry(0.11, 0).translate(0, 0.42, 0), new THREE.CylinderGeometry(0.015, 0.015, 0.4, 3).translate(0, 0.2, 0)]), toon(0xffffff, { flatShading: true }), flowers, (o, p, s, e, c) => { p.set(o.x, 0, o.z); c.setHex(o.c); }));
  }

  // ======== ビルの屋上の設備（室外機・給水タンク・アンテナ） ========
  {
    const roofs = world.boxes.filter(b => ['tower', 'hotel', 'neon', 'school', 'terminal', 'factory', 'warehouse'].includes(b.kind));
    const ac = [], tanks = [], ants = [];
    for (const b of roofs) {
      const hsh = Math.abs(Math.sin(b.x * 12.9898 + b.z * 78.233) * 43758.5453) % 1;
      const n = 1 + Math.floor(hsh * 3);
      for (let k = 0; k < n; k++) {
        const u = ((hsh * 7.3 + k * 0.37) % 1 - 0.5) * (b.w - 4), v = ((hsh * 3.1 + k * 0.61) % 1 - 0.5) * (b.d - 4);
        ac.push({ x: b.x + u, z: b.z + v, y: b.h, r: (k * 1.3) % 3 });
      }
      if (b.w > 12 && b.d > 12 && hsh > 0.35) tanks.push({ x: b.x - b.w * 0.25, z: b.z + b.d * 0.22, y: b.h });
      if (b.h > 50 && hsh > 0.25) ants.push({ x: b.x + b.w * 0.2, z: b.z - b.d * 0.2, y: b.h, h: 6 + hsh * 10 });
    }
    scene.add(inst(merge([bx(2.0, 1.2, 1.4, 0, 0.6, 0), new THREE.CylinderGeometry(0.45, 0.45, 0.05, 10).rotateX(Math.PI / 2).translate(0.3, 0.6, 0.71), bx(1.4, 0.06, 1.0, 0, 1.23, 0)]), toon(0xb0bec5), ac, (o, p, s, e) => { p.set(o.x, o.y, o.z); e.set(0, o.r, 0); return false; }, true));
    scene.add(inst(merge([new THREE.CylinderGeometry(1.4, 1.4, 2.4, 12).translate(0, 2.9, 0), new THREE.ConeGeometry(1.5, 0.6, 12).translate(0, 4.4, 0), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, c]) => bx(0.15, 1.7, 0.15, a * 0.9, 0.85, c * 0.9))]), toon(0x90a4ae), tanks, (o, p) => { p.set(o.x, o.y, o.z); return false; }, true));
    scene.add(inst(merge([new THREE.CylinderGeometry(0.06, 0.12, 1, 5).translate(0, 0.5, 0), bx(1.4, 0.05, 0.05, 0, 0.6, 0), bx(1.0, 0.05, 0.05, 0, 0.8, 0)]), toon(0xeceff1), ants, (o, p, s) => { p.set(o.x, o.y, o.z); s.set(1, o.h, 1); return false; }));
    scene.add(inst(new THREE.SphereGeometry(0.35, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff2d2d }), ants, (o, p) => { p.set(o.x, o.y + o.h + 0.2, o.z); return false; }));
  }

  // 遠くの山並み
  const far = [];
  for (let a = 0; a < 40; a++) {
    const ang = a / 40 * Math.PI * 2;
    if (Math.sin(ang) > 0.3 && Math.cos(ang) > -0.3) continue;
    far.push({ x: Math.cos(ang) * 2900, z: Math.sin(ang) * 2900, r: 320 + (a * 37 % 140), h: 280 + (a * 53 % 220) });
  }
  scene.add(inst(mtnGeo, toon(0x8fb0c8, { flatShading: true, fog: false }), far, (c, p, s) => { p.set(c.x, -5, c.z); s.set(c.r, c.h, c.r); return false; }));

  // 街灯（夜は光る）
  const lamps = [];
  for (let i = 0; i <= NC; i += 1) for (let j = 0; j <= NC; j += 1) {
    const x = -H + i * G + 8.5, z = -H + j * G + 8.5;
    if (world.isWater(x, z) || Math.abs(x) > H - 5 || Math.abs(z) > H - 5) continue;
    lamps.push({ x, z });
  }
  const poleGeo = merge([new THREE.CylinderGeometry(0.1, 0.14, 5, 6).translate(0, 2.5, 0), bx(0.9, 0.08, 0.08, -0.45, 5, 0)]);
  scene.add(inst(poleGeo, toon(0x37474f), lamps, (o, p, s, e) => { p.set(o.x, 0, o.z); e.set(0, Math.PI / 4, 0); return false; }));
  const lampHeadMat = new THREE.MeshBasicMaterial({ color: 0xcccccc });
  scene.add(inst(new THREE.SphereGeometry(0.28, 8, 6).translate(-0.85, 4.85, 0), lampHeadMat, lamps, (o, p, s, e) => { p.set(o.x, 0, o.z); e.set(0, Math.PI / 4, 0); return false; }));
  // 夜の街灯の明かり（地面にやわらかい光の輪）
  const lampPoolMat = new THREE.MeshBasicMaterial({ color: 0xffcf7a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
  const poolTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  lampPoolMat.map = poolTex;
  const lampPools = inst(new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2), lampPoolMat, lamps.concat(lanterns.map(l => ({ x: l.x + 0.85 * Math.SQRT1_2, z: l.z - 0.85 * Math.SQRT1_2, small: true }))), (o, p, s) => { p.set(o.x - 0.6, 0.09, o.z + 0.6); if (o.small) s.setScalar(0.45); return false; });
  lampPools.renderOrder = 2;
  scene.add(lampPools);
  // 消火栓
  scene.add(inst(merge([new THREE.CylinderGeometry(0.18, 0.2, 0.7, 8).translate(0, 0.35, 0), new THREE.SphereGeometry(0.19, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.7, 0), new THREE.CylinderGeometry(0.07, 0.07, 0.5, 6).rotateZ(Math.PI / 2).translate(0, 0.45, 0)]),
    toon(0xe53935), lamps.filter((l, i) => i % 3 === 0), (o, p) => { p.set(o.x - 2, 0, o.z + 1); return false; }));

  // ネオン看板（発光）
  const neonList = [];
  for (const b of world.boxes) if (b.neon) {
    neonList.push({ x: b.x, z: b.z + b.d / 2 + 0.15, w: b.w * 0.7, h: 1.4, y: Math.min(b.h - 2, 6 + (Math.abs(b.x) * 7 % 5)), c: b.neon, ry: 0 });
    neonList.push({ x: b.x + b.w / 2 + 0.15, z: b.z, w: b.d * 0.5, h: 3, y: Math.min(b.h - 4, 9), c: b.neon ^ 0x553300, ry: Math.PI / 2 });
  }
  scene.add(inst(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: true }), neonList,
    (o, p, s, e, c) => { p.set(o.x, Math.max(1.5, o.y), o.z); s.set(o.w, o.h, 1); e.set(0, o.ry, 0); c.setHex(o.c); }));
  const tops = world.boxes.filter(b => b.kind === 'tower' && b.h > 90);
  scene.add(inst(new THREE.SphereGeometry(0.8, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff3030 }), tops, (b, p) => { p.set(b.x, b.h + 1.2, b.z); return false; }));

  // 街の名前の看板
  for (const d of DISTRICTS) {
    const c = districtCenter(d);
    const sp = labelSprite(d.name, '#ffffff', 'rgba(0,0,0,0.45)', 64);
    sp.position.set(c.x, 28, c.z); sp.scale.set(40, 10, 1);
    scene.add(sp);
  }

  // ---- 壊せる木箱（試合ごとに状態が変わる） ----
  const crateGeo = merge([bx(1, 1, 1, 0, 0.5, 0), bx(1.04, 0.12, 1.04, 0, 0.1, 0), bx(1.04, 0.12, 1.04, 0, 0.9, 0), bx(0.12, 1.0, 1.04, -0.46, 0.5, 0), bx(0.12, 1.0, 1.04, 0.46, 0.5, 0)]);
  const crateMesh = inst(crateGeo, toon(0xc58b4c), world.crates, (c, p, s, e) => { p.set(c.x, 0, c.z); e.set(0, (c.id * 1.3) % 3, 0); return false; }, true);
  scene.add(crateMesh);
  const crateOn = new Uint8Array(world.crates.length).fill(1);

  // ---- 雪・桜吹雪 ----
  const PN = low ? 500 : 1400;
  const mkParticles = (color, size) => {
    const g = new THREE.BufferGeometry(); const a = new Float32Array(PN * 3);
    for (let i = 0; i < PN; i++) { a[i * 3] = (Math.random() - 0.5) * 80; a[i * 3 + 1] = Math.random() * 40; a[i * 3 + 2] = (Math.random() - 0.5) * 80; }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const m = new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0, depthWrite: false });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
    return pts;
  };
  const snowPts = mkParticles(0xffffff, 0.2), petalPts = mkParticles(0xffa6c9, 0.16), leafPts = mkParticles(0xf07a2a, 0.2);

  // ---- 毎フレーム：雰囲気の混ぜ合わせ ----
  const cur = { sky: new THREE.Color(), hor: new THREE.Color(), hs: new THREE.Color(), hg: new THREE.Color(), sc: new THREE.Color(), fogN: 0, fogF: 0, hi: 0, si: 0, night: 0, snow: 0, petals: 0, leaves: 0 };
  const tmpC = new THREE.Color();
  const lampOff = new THREE.Color(0xd0d0d0), lampOn = new THREE.Color(0xffe08a);
  let hiddenHouse = null;
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const saved = new Map();
  const setRoofVisible = (h, vis) => {
    for (const [mesh, map] of roofIdx) {
      if (mesh.userData.empty) continue;
      const i = map.get(h.id); if (i === undefined) continue;
      const key = mesh.uuid + ':' + i;
      if (!vis) { const m = new THREE.Matrix4(); mesh.getMatrixAt(i, m); saved.set(key, m); mesh.setMatrixAt(i, zero); }
      else if (saved.has(key)) { mesh.setMatrixAt(i, saved.get(key)); saved.delete(key); }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  const doorM4 = new THREE.Matrix4(), dq = new THREE.Quaternion(), dp = new THREE.Vector3(), ds = new THREE.Vector3(1, 1, 1), de = new THREE.Euler();

  return {
    scene, sun,
    follow(x, z) {
      // 影がちらつかないように影の画素の大きさに合わせて動かす
      const q = 160 / 2048; x = Math.round(x / q) * q; z = Math.round(z / q) * q;
      sun.position.set(x + 60, 140, z + 40);
      sun.target.position.set(x, 0, z);
    },
    // 位置に応じて街の雰囲気を混ぜる
    mood(x, z, dt, camPos, quality) {
      let tw = 0;
      const acc = { sky: [0, 0, 0], hor: [0, 0, 0], hs: [0, 0, 0], hg: [0, 0, 0], sc: [0, 0, 0], fogN: 0, fogF: 0, hi: 0, si: 0, night: 0, snow: 0, petals: 0, leaves: 0 };
      for (const d of DISTRICTS) {
        const c = districtCenter(d);
        const ex = Math.max(0, Math.abs(x - c.x) - 400), ez = Math.max(0, Math.abs(z - c.z) - 400);
        const dist = Math.hypot(ex, ez);
        const w = Math.exp(-(dist * dist) / (2 * 60 * 60));
        if (w < 0.001) continue;
        const m = MOODS[d.id]; tw += w;
        for (const k of ['sky', 'hor', 'hs', 'hg', 'sc']) { tmpC.setHex(m[k]); acc[k][0] += tmpC.r * w; acc[k][1] += tmpC.g * w; acc[k][2] += tmpC.b * w; }
        acc.fogN += m.fogN * w; acc.fogF += m.fogF * w; acc.hi += m.hi * w; acc.si += m.si * w; acc.night += (m.night || 0) * w; acc.snow += (m.snow || 0) * w; acc.petals += (m.petals || 0) * w; acc.leaves += (m.leaves || 0) * w;
      }
      if (tw <= 0) return;
      const k = Math.min(1, dt * 1.5);
      for (const key of ['sky', 'hor', 'hs', 'hg', 'sc']) { tmpC.setRGB(acc[key][0] / tw, acc[key][1] / tw, acc[key][2] / tw); cur[key].lerp(tmpC, k); }
      for (const key of ['fogN', 'fogF', 'hi', 'si', 'night', 'snow', 'petals', 'leaves']) cur[key] += (acc[key] / tw - cur[key]) * k;
      skyMat.uniforms.top.value.copy(cur.sky); skyMat.uniforms.hor.value.copy(cur.hor);
      scene.background.copy(cur.hor);
      if (!this.smokeFog) { scene.fog.color.copy(cur.hor); scene.fog.near = cur.fogN; scene.fog.far = cur.fogF * (quality === 'low' ? 0.75 : 1); }
      hemi.color.copy(cur.hs); hemi.groundColor.copy(cur.hg); hemi.intensity = cur.hi;
      sun.color.copy(cur.sc); sun.intensity = cur.si;
      starMat.opacity = cur.night;
      cloudMat.color.setScalar(1 - cur.night * 0.75);
      lampHeadMat.color.copy(lampOff).lerp(lampOn, cur.night);
      lanternLight.color.copy(lampOff).lerp(lampOn, Math.min(1, cur.night * 1.6));
      { const tt = performance.now() / 1000; sharedTime.value = tt; for (const f of anim) f(tt, camPos.x, camPos.z); }
      lampPoolMat.opacity = cur.night * 0.32;
      lampPools.visible = cur.night > 0.05;
      sunDisc.position.set(camPos.x + 2000, camPos.y + 1000, camPos.z + 1300);
      sunDisc.lookAt(camPos);
      sunMat.color.copy(sunDay).lerp(moonC, cur.night); sunDisc.scale.setScalar(1 - cur.night * 0.45);
      winGlass.emissive.setHex(0xffd27a).multiplyScalar(cur.night * 0.6);
      skyDome.position.copy(camPos);
      clouds.rotation.y += dt * 0.004;
      // 雪・花びら
      for (const [pts, amt, fall, sway] of [[snowPts, cur.snow, 2.2, 0.6], [petalPts, cur.petals, 1.1, 1.6], [leafPts, cur.leaves * 0.8, 1.4, 2.0]]) {
        pts.material.opacity = Math.min(0.9, amt);
        pts.visible = amt > 0.02;
        if (!pts.visible) continue;
        pts.position.set(camPos.x, 0, camPos.z);
        const a = pts.geometry.attributes.position.array, tt = performance.now() / 1000;
        for (let i = 0; i < PN; i++) {
          a[i * 3 + 1] -= fall * dt; a[i * 3] += Math.sin(tt + i) * sway * dt;
          if (a[i * 3 + 1] < 0) { a[i * 3 + 1] = 30 + Math.random() * 10; a[i * 3] = (Math.random() - 0.5) * 80; a[i * 3 + 2] = (Math.random() - 0.5) * 80; }
        }
        pts.geometry.attributes.position.needsUpdate = true;
      }
      return cur;
    },
    // 中にいる家の屋根を消す
    setInside(h) {
      if (hiddenHouse === h) return;
      if (hiddenHouse) setRoofVisible(hiddenHouse, true);
      hiddenHouse = h;
      if (h) setRoofVisible(h, false);
    },
    // 近くに人がいるドアを開ける
    doors(people, dt, cx, cz) {
      if (doorMesh.userData.empty) return;
      let changed = false;
      for (let i = 0; i < doored.length; i++) {
        const h = doored[i];
        if (Math.abs(h.x - cx) > 70 || Math.abs(h.z - cz) > 70) { if (doorAng[i] !== 0) { doorAng[i] = 0; changed = true; this._setDoor(i, h, 0); } continue; }
        const dc = houseL(h, 0, -h.D / 2);
        let open = false;
        for (const p of people) if ((p.x - dc.x) ** 2 + (p.z - dc.z) ** 2 < 2.8 * 2.8 && p.y < 1.5) { open = true; break; }
        const target = open ? 1.75 : 0;
        if (Math.abs(doorAng[i] - target) > 0.001) {
          doorAng[i] += Math.sign(target - doorAng[i]) * Math.min(Math.abs(target - doorAng[i]), dt * 5);
          this._setDoor(i, h, doorAng[i]); changed = true;
        }
      }
      if (changed) doorMesh.instanceMatrix.needsUpdate = true;
    },
    _setDoor(i, h, a) {
      const q = houseL(h, -0.81, -h.D / 2 + 0.12);
      dp.set(q.x, 0, q.z); de.set(0, h.ry + Math.PI - a, 0); dq.setFromEuler(de);
      doorM4.compose(dp, dq, ds); doorMesh.setMatrixAt(i, doorM4);
    },
    setCrate(id, on) {
      if (crateMesh.userData.empty || crateOn[id] === (on ? 1 : 0)) return;
      crateOn[id] = on ? 1 : 0;
      const c = world.crates[id];
      if (on) { dp.set(c.x, 0, c.z); de.set(0, (c.id * 1.3) % 3, 0); dq.setFromEuler(de); doorM4.compose(dp, dq, ds); crateMesh.setMatrixAt(id, doorM4); }
      else crateMesh.setMatrixAt(id, zero);
      crateMesh.instanceMatrix.needsUpdate = true;
    },
    crateOn,
    night() { return cur.night; },
    resetCrates() { for (let i = 0; i < world.crates.length; i++) this.setCrate(i, true); },
  };
}

export function labelSprite(text, color = '#fff', bg = 'rgba(0,0,0,0.5)', px = 48) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  g.font = `bold ${px}px "Hiragino Sans", sans-serif`;
  const w = Math.ceil(g.measureText(text).width) + px;
  c.width = w; c.height = px * 1.5;
  g.font = `bold ${px}px "Hiragino Sans", sans-serif`;
  g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, w, c.height, px * 0.4); g.fill();
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, transparent: true }));
  sp.userData.aspect = w / c.height;
  return sp;
}
