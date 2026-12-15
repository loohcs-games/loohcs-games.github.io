// キャラクター（着ぐるみ）・乗り物・お金・交換所などの3Dモデル（プリミティブで作るローポリ）
import * as THREE from 'three';
import { CONFIG as C } from './shared/config.js';
import { labelSprite, toon } from './world3d.js';

const matCache = new Map();
const M = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); if (!matCache.has(k)) matCache.set(k, toon(c, o || {})); return matCache.get(k); };
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; return m; };
const B = (w, h, d, c, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), M(c), x, y, z);
const S = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 12, 9), M(c), x, y, z); m.scale.set(sx, sy, sz); return m; };
const Cn = (r, h, c, x, y, z, seg = 6) => mesh(new THREE.ConeGeometry(r, h, seg), M(c), x, y, z);
const Cy = (r1, r2, h, c, x, y, z, seg = 8) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), M(c), x, y, z);

// 目（白目＋黒目＋光）
function eyes(head, y, z, gap = 0.12, r = 0.07, color = 0x1a1a1a) {
  for (const sx of [-gap, gap]) {
    head.add(S(r, color, sx, y, z, 1, 1.25, 0.5));
    head.add(S(r * 0.35, 0xffffff, sx + r * 0.3, y + r * 0.4, z + r * 0.3, 1, 1, 0.5));
  }
}
function blush(head, y, z, gap = 0.2) { for (const sx of [-gap, gap]) head.add(S(0.05, 0xff8fab, sx, y, z, 1.3, 0.7, 0.3)); }

// 着ぐるみごとの見た目：{ suit, arms, legs, head(builder) }
const LOOKS = {
  kid:     { suit: null, legs: 0x3949ab, arms: 'skin', build(hd, col) { hd.add(B(0.56, 0.54, 0.54, 0xffd7b5, 0, 0, 0)); hd.add(B(0.6, 0.18, 0.58, 0x4e342e, 0, 0.26, -0.02)); hd.add(B(0.6, 0.4, 0.14, 0x4e342e, 0, 0.08, -0.24)); eyes(hd, 0.02, 0.28); blush(hd, -0.08, 0.28); hd.add(B(0.12, 0.03, 0.02, 0xc62828, 0, -0.14, 0.28)); } },
  cat:     { suit: 0xffb74d, legs: 0xffb74d, arms: 'suit', build(hd) { hd.add(S(0.34, 0xffb74d, 0, 0, 0, 1.05, 0.95, 1)); for (const sx of [-0.18, 0.18]) { const e = Cn(0.1, 0.2, 0xffb74d, sx, 0.33, 0, 4); hd.add(e); hd.add(Cn(0.05, 0.12, 0xff8fab, sx, 0.31, 0.04, 4)); } hd.add(S(0.14, 0xffffff, 0, -0.1, 0.28, 1.2, 0.8, 0.6)); hd.add(S(0.04, 0xff6f91, 0, -0.04, 0.36)); eyes(hd, 0.06, 0.3); for (const sy of [-0.06, -0.11]) for (const sx of [-1, 1]) { const w = B(0.22, 0.012, 0.012, 0x5d4037, sx * 0.22, sy, 0.3); w.rotation.z = sx * sy * 2; hd.add(w); } }, extra(g, u) { const t = Cy(0.05, 0.04, 0.6, 0xffb74d, 0, 0.75, -0.3); t.rotation.x = -0.9; g.add(t); u.tail = t; } },
  panda:   { suit: 0xffffff, legs: 0x222222, arms: 0x222222, build(hd) { hd.add(S(0.34, 0xffffff, 0, 0, 0, 1.08, 0.95, 1)); for (const sx of [-0.22, 0.22]) hd.add(S(0.1, 0x222222, sx, 0.28, -0.02)); for (const sx of [-0.12, 0.12]) hd.add(S(0.085, 0x222222, sx, 0.03, 0.27, 1, 1.3, 0.6)); eyes(hd, 0.04, 0.31, 0.12, 0.04, 0xffffff); for (const sx of [-0.12, 0.12]) hd.add(S(0.022, 0x111111, sx, 0.04, 0.33)); hd.add(S(0.045, 0x222222, 0, -0.08, 0.33, 1.3, 0.8, 0.6)); blush(hd, -0.1, 0.27, 0.22); } },
  bear:    { suit: 0x8d6e63, legs: 0x8d6e63, arms: 'suit', build(hd) { hd.add(S(0.34, 0x8d6e63, 0, 0, 0, 1.05, 0.95, 1)); for (const sx of [-0.22, 0.22]) { hd.add(S(0.1, 0x8d6e63, sx, 0.28, 0)); hd.add(S(0.05, 0xd7a98c, sx, 0.28, 0.05)); } hd.add(S(0.14, 0xd7a98c, 0, -0.1, 0.27, 1.1, 0.85, 0.7)); hd.add(S(0.05, 0x3e2723, 0, -0.05, 0.36, 1.3, 0.9, 0.7)); eyes(hd, 0.07, 0.3); } },
  bunny:   { suit: 0xffffff, legs: 0xffffff, arms: 'suit', build(hd) { hd.add(S(0.33, 0xffffff, 0, 0, 0, 1, 0.95, 1)); for (const sx of [-0.12, 0.12]) { const e = S(0.08, 0xffffff, sx, 0.48, -0.02, 0.8, 3, 0.6); e.rotation.z = -sx * 0.6; hd.add(e); const ei = S(0.05, 0xff8fab, sx, 0.48, 0.02, 0.6, 2.4, 0.4); ei.rotation.z = -sx * 0.6; hd.add(ei); } eyes(hd, 0.05, 0.29); hd.add(S(0.035, 0xff6f91, 0, -0.05, 0.32)); blush(hd, -0.07, 0.27); }, extra(g) { g.add(S(0.1, 0xffffff, 0, 0.62, -0.25)); } },
  penguin: { suit: 0x263238, legs: 0xffa000, arms: 'suit', belly: 0xffffff, build(hd) { hd.add(S(0.34, 0x263238, 0, 0, 0, 1, 0.95, 1)); hd.add(S(0.25, 0xffffff, 0, -0.04, 0.14, 1.05, 0.9, 0.85)); eyes(hd, 0.05, 0.33); const bk = Cn(0.07, 0.16, 0xffa000, 0, -0.07, 0.4, 4); bk.rotation.x = Math.PI / 2; hd.add(bk); blush(hd, -0.08, 0.31); } },
  frog:    { suit: 0x66bb6a, legs: 0x66bb6a, arms: 'suit', belly: 0xdcedc8, build(hd) { hd.add(S(0.34, 0x66bb6a, 0, 0, 0, 1.12, 0.85, 1)); for (const sx of [-0.15, 0.15]) { hd.add(S(0.11, 0x66bb6a, sx, 0.24, 0.1)); hd.add(S(0.075, 0xffffff, sx, 0.26, 0.17)); hd.add(S(0.04, 0x111111, sx, 0.26, 0.23)); } hd.add(B(0.3, 0.025, 0.02, 0xc62828, 0, -0.1, 0.32)); blush(hd, -0.05, 0.28, 0.24); } },
  dino:    { suit: 0x4caf50, legs: 0x4caf50, arms: 'suit', belly: 0xfff59d, build(hd) { hd.add(B(0.5, 0.48, 0.5, 0x4caf50, 0, 0, 0)); hd.add(B(0.44, 0.24, 0.28, 0x4caf50, 0, -0.08, 0.3)); for (const sx of [-0.1, 0.1]) hd.add(S(0.025, 0x1b5e20, sx, -0.02, 0.45)); eyes(hd, 0.1, 0.26, 0.14); for (let k = 0; k < 3; k++) hd.add(Cn(0.06, 0.14, 0xff7043, 0, 0.26 - k * 0.12, -0.26 + k * 0.02, 4)); hd.add(B(0.36, 0.03, 0.02, 0xffffff, 0, -0.17, 0.44)); }, extra(g, u) { const t = Cn(0.16, 0.7, 0x4caf50, 0, 0.6, -0.42, 6); t.rotation.x = -1.2; g.add(t); u.tail = t; for (let k = 0; k < 3; k++) g.add(Cn(0.06, 0.15, 0xff7043, 0, 1.25 - k * 0.18, -0.2, 4)); } },
  melon:   { suit: 0xe53935, legs: 0x2e7d32, arms: 'skin', build(hd) { hd.add(S(0.38, 0x43a047, 0, 0.02, 0)); for (let k = 0; k < 6; k++) { const st = new THREE.Mesh(new THREE.TorusGeometry(0.385, 0.02, 4, 24, Math.PI), M(0x1b5e20)); st.rotation.y = k * Math.PI / 6; st.rotation.z = Math.PI / 2; st.position.y = 0.02; hd.add(st); } hd.add(S(0.25, 0xffd7b5, 0, -0.02, 0.2, 1, 1, 0.75)); eyes(hd, 0.02, 0.38); blush(hd, -0.08, 0.36, 0.15); hd.add(Cy(0.03, 0.03, 0.12, 0x5d4037, 0, 0.44, 0)); } },
  robot:   { suit: 0x90a4ae, legs: 0x607d8b, arms: 0x607d8b, build(hd) { hd.add(B(0.56, 0.5, 0.5, 0xb0bec5, 0, 0, 0)); hd.add(B(0.44, 0.18, 0.04, 0x00e5ff, 0, 0.04, 0.26)); const ant = Cy(0.015, 0.015, 0.22, 0x455a64, 0, 0.36, 0); hd.add(ant); hd.add(S(0.05, 0xff1744, 0, 0.48, 0)); for (const sx of [-0.3, 0.3]) { const ear = Cy(0.06, 0.06, 0.06, 0x455a64, sx, 0, 0); ear.rotation.z = Math.PI / 2; hd.add(ear); } hd.add(B(0.2, 0.03, 0.02, 0x37474f, 0, -0.14, 0.26)); } },
  ninja:   { suit: 0x212121, legs: 0x212121, arms: 'suit', build(hd) { hd.add(B(0.54, 0.54, 0.52, 0x212121, 0, 0, 0)); hd.add(B(0.46, 0.12, 0.02, 0xffd7b5, 0, 0.04, 0.27)); eyes(hd, 0.04, 0.29, 0.1, 0.045); hd.add(B(0.58, 0.07, 0.56, 0xd32f2f, 0, 0.14, 0)); for (const sx of [-0.06, 0.06]) { const t = B(0.05, 0.3, 0.02, 0xd32f2f, sx, 0.02, -0.3); t.rotation.x = 0.5; hd.add(t); } } },
  ghost:   { suit: 0xffffff, legs: null, arms: 'suit', ghost: true, build(hd) { hd.add(S(0.34, 0xffffff, 0, 0, 0)); for (const sx of [-0.11, 0.11]) hd.add(S(0.06, 0x212121, sx, 0.03, 0.31, 0.9, 1.4, 0.5)); hd.add(S(0.05, 0x212121, 0, -0.12, 0.31, 1.2, 1, 0.4)); blush(hd, -0.06, 0.29, 0.2); } },
};

// 関節つきの着ぐるみキャラ
export function makeCharacter(color, role, name, isMe, costume = 'kid') {
  const look = LOOKS[costume] || LOOKS.kid;
  const g = new THREE.Group();
  const u = {};
  const suitC = look.suit ?? color;
  const armC = look.arms === 'skin' ? 0xffd7b5 : look.arms === 'suit' ? suitC : look.arms;
  const hips = new THREE.Group(); hips.position.y = 0.6; g.add(hips);
  // 体
  const torso = new THREE.Group(); hips.add(torso);
  if (look.ghost) {
    const sheet = Cy(0.3, 0.42, 1.0, 0xffffff, 0, 0.05, 0, 10); torso.add(sheet);
  } else {
    torso.add(B(0.5, 0.56, 0.34, suitC, 0, 0.3, 0));
    if (look.belly) torso.add(B(0.34, 0.4, 0.04, look.belly, 0, 0.28, 0.18));
  }
  // 首のスカーフ（プレイヤーの色）
  const scarf = Cy(0.27, 0.27, 0.08, color, 0, 0.6, 0, 10); torso.add(scarf);
  // 頭
  const head = new THREE.Group(); head.position.y = 0.95; torso.add(head);
  look.build(head, color);
  const limb = (w, h, c, px, py) => {
    const pivot = new THREE.Group(); pivot.position.set(px, py, 0);
    const m = B(w, h, w, c, 0, -h / 2, 0); pivot.add(m);
    hips.add(pivot); return pivot;
  };
  const armL = limb(0.15, 0.48, armC, -0.33, 0.52), armR = limb(0.15, 0.48, armC, 0.33, 0.52);
  for (const a of [armL, armR]) a.add(S(0.085, look.arms === 'skin' ? 0xffd7b5 : armC, 0, -0.5, 0));
  let legL, legR;
  if (look.legs !== null) {
    legL = limb(0.19, 0.6, look.legs, -0.12, 0.02); legR = limb(0.19, 0.6, look.legs, 0.12, 0.02);
    const shoe = costume === 'penguin' ? 0xffa000 : costume === 'kid' || costume === 'melon' ? 0xff5252 : look.legs;
    for (const l of [legL, legR]) l.add(B(0.22, 0.12, 0.32, shoe, 0, -0.6, 0.05));
  } else { legL = new THREE.Group(); legR = new THREE.Group(); }
  if (look.extra) look.extra(g, u);
  if (role === 'hunter') {
    // 鬼：赤い角・赤いマント・光るリング
    for (const sx of [-0.14, 0.14]) { const h = Cn(0.06, 0.24, 0xff1744, sx, 0.42, 0, 5); h.material = M(0xff1744, { emissive: 0x660000 }); head.add(h); }
    const cape = B(0.5, 0.75, 0.04, 0xd50000, 0, 0.2, -0.2); cape.rotation.x = 0.15; torso.add(cape); u.cape = cape;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 6, 24), new THREE.MeshBasicMaterial({ color: 0xff2a3a }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; g.add(ring); u.ring = ring;
  }
  if (!isMe) {
    const tag = labelSprite(name, role === 'hunter' ? '#ff5d6c' : '#ffffff', 'rgba(0,0,0,0.5)', 40);
    tag.scale.set(tag.userData.aspect * 0.42, 0.42, 1); tag.position.y = 2.45; g.add(tag); u.tag = tag;
  }
  // 影の丸（影なし画質でも足元がわかる）
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.42, 14), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; g.add(blob); u.blob = blob;
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8), new THREE.MeshBasicMaterial({ color: 0x3ad1ff, transparent: true, opacity: 0.25, depthWrite: false }));
  shield.position.y = 1.0; shield.visible = false; g.add(shield);
  g.userData = { ...u, hips, torso, head, armL, armR, legL, legR, shield, phase: 0, ghost: !!look.ghost, costume };
  return g;
}

const EASE = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
export function animateCharacter(g, speed, dt, opts = {}) {
  const u = g.userData;
  const amt = Math.min(1, speed / C.runSpeed);
  u.phase += dt * (4 + speed * 1.45);
  const s = Math.sin(u.phase) * (0.25 + amt * 0.75);
  const set = (aL, aR, lL, lR, az = 0) => { u.armL.rotation.x = aL; u.armR.rotation.x = aR; u.legL.rotation.x = lL; u.legR.rotation.x = lR; u.armL.rotation.z = -az; u.armR.rotation.z = az; };
  let hipY = 0.6, lean = 0, hipRotY = 0, headTilt = 0;
  const em = opts.emote;
  if (opts.swim) {
    set(Math.sin(u.phase) * 2.2, -Math.sin(u.phase) * 2.2, s * 0.4, -s * 0.4); lean = 1.2;
  } else if (opts.sit) {
    set(-1.0, -1.0, -1.45, -1.45); hipY = 0.3;
  } else if (opts.stand) {
    set(-0.2, 0.3, 0.2, -0.3, 0.5); hipY = 0.55; hipRotY = 0.8;
  } else if (opts.climb) {
    const c = Math.sin(u.phase * 1.4);
    set(-2.6 + c * 0.4, -2.6 - c * 0.4, -0.6 - c * 0.5, -0.6 + c * 0.5);
  } else if (em && speed < 0.5) {
    const t = em.t;
    switch (em.id) {
      case 'wave': set(0, -2.8, 0, 0, 0); u.armR.rotation.z = 0.4 + Math.sin(t * 12) * 0.5; break;
      case 'dance': set(-1.5 + Math.sin(t * 8) * 1.2, -1.5 - Math.sin(t * 8) * 1.2, Math.sin(t * 8) * 0.4, -Math.sin(t * 8) * 0.4, 0.5); hipRotY = Math.sin(t * 4) * 0.6; hipY = 0.6 + Math.abs(Math.sin(t * 8)) * 0.1; break;
      case 'taunt': set(-1.8, 0.2, 0.1, -0.1, 0.3); lean = -0.2; headTilt = Math.sin(t * 10) * 0.3; break;
      case 'clap': { const c = Math.abs(Math.sin(t * 9)); set(-1.4, -1.4, 0, 0, 0); u.armL.rotation.z = 0.3 + c * 0.5; u.armR.rotation.z = -0.3 - c * 0.5; u.armL.rotation.z *= -1; u.armR.rotation.z *= -1; break; }
      case 'sit': set(-0.4, -0.4, -1.5, -1.5, 0.2); hipY = 0.25; lean = -0.1; break;
      case 'cheer': set(-3.0, -3.0, 0, 0, 0.3); hipY = 0.6 + Math.abs(Math.sin(t * 7)) * 0.35; break;
    }
  } else if (speed < 0.3 && !opts.air) {
    for (const k of ['armL', 'armR', 'legL', 'legR']) { u[k].rotation.x *= 0.8; u[k].rotation.z *= 0.8; }
    hipY = 0.6 + Math.sin(u.phase * 0.5) * 0.01;
  } else {
    // 走り：速いほど腕を大きく振って前のめり・はずむ・体をひねる
    const sw = 1.0 + amt * 0.6;
    set(s * 1.1 * sw, -s * 1.1 * sw, -s * 1.0 * (0.9 + amt * 0.4), s * 1.0 * (0.9 + amt * 0.4), 0.12 * amt);
    hipY = 0.6 + Math.abs(Math.cos(u.phase)) * (0.05 + 0.12 * amt);
    lean = amt * 0.36;
    hipRotY = Math.sin(u.phase) * 0.16 * amt;
    headTilt = Math.sin(u.phase) * 0.05 * amt;
    if (opts.air) {
      // 空中：上がる時は手を上に、落ちる時は手を広げる
      if ((opts.vy || 0) > 0) set(-2.6, -2.4, -1.0, 0.4, 0.2); else set(-1.2, -1.2, -0.3, 0.2, 1.0);
      lean = 0.1; hipRotY = 0; hipY = 0.6;
    }
  }
  if (u.ghost) hipY += 0.25 + Math.sin(performance.now() / 300) * 0.06;
  u.hips.position.y = hipY;
  u.hips.rotation.x = lean;
  u.hips.rotation.y = hipRotY;
  u.head.rotation.z = headTilt;
  u.head.rotation.x = -lean * 0.6;
  if (u.ring) u.ring.rotation.z += dt * 2;
  if (u.cape) u.cape.rotation.x = 0.15 + amt * 0.7 + Math.sin(u.phase * 2) * 0.05 * amt;
  if (u.tail) u.tail.rotation.z = Math.sin(performance.now() / 250) * 0.3;
  if (u.blob) u.blob.position.y = 0.03 - (opts.lift || 0);
}

// 吹き出し（定型文）
export function speechBubble(text) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const px = 40;
  g.font = `bold ${px}px "Hiragino Sans", sans-serif`;
  const w = Math.ceil(g.measureText(text).width) + 40;
  c.width = w; c.height = 84;
  g.font = `bold ${px}px "Hiragino Sans", sans-serif`;
  g.fillStyle = '#fff'; g.strokeStyle = '#333'; g.lineWidth = 4;
  g.beginPath(); g.roundRect(2, 2, w - 4, 62, 20); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(w / 2 - 10, 62); g.lineTo(w / 2, 80); g.lineTo(w / 2 + 10, 62); g.fill();
  g.fillStyle = '#222'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  sp.scale.set(w / 84 * 0.6, 0.6, 1); sp.renderOrder = 5;
  return sp;
}

// 乗り物
export function makeVehicle(type) {
  const t = C.vehicles[type];
  const g = new THREE.Group();
  const paint = M(t.color), glass = M(0x5ec8ff), tire = M(0x222222), hub = M(0xdddddd), light = new THREE.MeshBasicMaterial({ color: 0xfff6c8 }), tail = new THREE.MeshBasicMaterial({ color: 0xff3d3d });
  const wheel = (x, z, r = 0.38, w = 0.28) => { const m = mesh(new THREE.CylinderGeometry(r, r, w, 12), tire); m.rotation.z = Math.PI / 2; m.position.set(x, r, z); g.add(m); const h = mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w + 0.02, 8), hub); h.rotation.z = Math.PI / 2; h.position.set(x, r, z); g.add(h); };
  const L = t.len, W = t.wid;
  g.userData.ride = 'sit';
  if (type === 'bike') {
    g.add(B(0.08, 0.08, 1.2, t.color, 0, 0.7, 0)); g.add(B(0.08, 0.5, 0.08, t.color, 0, 0.55, -0.25));
    g.add(B(0.6, 0.06, 0.06, 0x333333, 0, 1.05, 0.55)); g.add(B(0.2, 0.08, 0.32, 0x222222, 0, 0.95, -0.3));
    g.add(B(0.3, 0.2, 0.25, 0xffffff, 0, 0.95, 0.75));
    wheel(0, 0.62, 0.34, 0.06); wheel(0, -0.62, 0.34, 0.06);
    g.userData.seat = { y: 0.4, z: -0.15 };
  } else if (type === 'scooter') {
    g.add(B(0.5, 0.35, 1.5, t.color, 0, 0.45, 0)); g.add(B(0.4, 0.15, 0.7, 0x222222, 0, 0.7, -0.25));
    g.add(B(0.45, 0.7, 0.2, t.color, 0, 0.75, 0.6)); g.add(B(0.7, 0.06, 0.06, 0x333333, 0, 1.15, 0.65));
    g.add(mesh(new THREE.BoxGeometry(0.2, 0.12, 0.05), light, 0, 0.95, 0.72));
    wheel(0, 0.6, 0.26, 0.14); wheel(0, -0.6, 0.26, 0.14);
    g.userData.seat = { y: 0.25, z: -0.2 };
  } else if (type === 'skate') {
    g.add(B(0.3, 0.06, 0.9, t.color, 0, 0.14, 0)); g.add(B(0.28, 0.02, 0.86, 0x212121, 0, 0.18, 0));
    for (const sz of [-0.3, 0.3]) for (const sx of [-0.12, 0.12]) { const w = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 8), M(0xffeb3b)); w.rotation.z = Math.PI / 2; w.position.set(sx, 0.05, sz); g.add(w); }
    g.userData.seat = { y: 0.18, z: 0 }; g.userData.ride = 'stand';
  } else if (type === 'boat') {
    g.add(B(W, 0.7, L, 0xffffff, 0, 0.2, 0));
    const bow = mesh(new THREE.ConeGeometry(W / 2, 1.4, 4), M(0xffffff)); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.position.set(0, 0.2, L / 2 + 0.6); bow.scale.set(1, 1, 0.5); g.add(bow);
    g.add(B(W + 0.02, 0.15, L, 0xff7043, 0, 0.4, 0));
    g.add(mesh(new THREE.BoxGeometry(W * 0.8, 0.5, 0.1), glass, 0, 0.8, 0.4));
    g.userData.seat = { y: 0.0, z: -0.4 };
  } else if (type === 'jetski') {
    g.add(B(W, 0.45, L, t.color, 0, 0.15, 0));
    const bow = mesh(new THREE.ConeGeometry(W / 2, 0.9, 4), M(t.color)); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.position.set(0, 0.15, L / 2 + 0.4); bow.scale.set(1, 1, 0.45); g.add(bow);
    g.add(B(0.45, 0.25, 1.0, 0x212121, 0, 0.5, -0.3)); g.add(B(0.6, 0.06, 0.06, 0x333333, 0, 0.85, 0.45)); g.add(B(0.2, 0.4, 0.2, t.color, 0, 0.6, 0.5));
    g.userData.seat = { y: 0.15, z: -0.3 };
  } else if (type === 'kart') {
    // ゴーカート：低い車体・バンパー・旗
    g.add(B(W, 0.22, L, t.color, 0, 0.28, 0)); g.add(B(W * 0.9, 0.2, 0.5, 0x212121, 0, 0.3, L / 2 + 0.1));
    g.add(B(0.6, 0.45, 0.12, 0x212121, 0, 0.6, -0.45)); g.add(B(0.5, 0.06, 0.5, 0x333333, 0, 0.42, -0.2));
    g.add(B(0.36, 0.06, 0.06, 0x333333, 0, 0.75, 0.35)); g.add(B(0.05, 0.3, 0.05, 0x333333, 0, 0.6, 0.35));
    g.add(B(0.03, 1.2, 0.03, 0xeeeeee, 0.4, 1.0, -0.8)); g.add(B(0.02, 0.25, 0.4, 0xff1744, 0.4, 1.5, -0.6));
    for (const sx of [-W / 2, W / 2]) for (const sz of [L * 0.36, -L * 0.36]) wheel(sx, sz, 0.22, 0.22);
    g.userData.seat = { y: 0.05, z: -0.2 };
  } else if (type === 'tractor') {
    // トラクター：大きな後輪・ボンネット・煙突
    g.add(B(W * 0.55, 0.7, L * 0.55, t.color, 0, 0.95, L * 0.18)); g.add(B(W * 0.6, 0.15, L * 0.4, t.color, 0, 0.9, -L * 0.2));
    g.add(B(0.4, 0.5, 0.4, 0x212121, 0, 0.95, -L * 0.25)); g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 6), M(0x424242), 0.2, 1.6, L * 0.35));
    g.add(mesh(new THREE.BoxGeometry(0.3, 0.15, 0.05), light, 0, 1.0, L / 2 + 0.01));
    wheel(-W / 2, -L * 0.25, 0.7, 0.4); wheel(W / 2, -L * 0.25, 0.7, 0.4); wheel(-W * 0.35, L * 0.35, 0.38, 0.25); wheel(W * 0.35, L * 0.35, 0.38, 0.25);
    g.userData.seat = { y: 0.75, z: -L * 0.25 };
  } else if (type === 'cart') {
    // 空港のカート：屋根つき＋荷台のスーツケース
    g.add(B(W, 0.3, L, t.color, 0, 0.45, 0)); g.add(B(W, 0.06, L * 0.55, 0xffffff, 0, 1.9, 0.2));
    for (const sx of [-W / 2 + 0.05, W / 2 - 0.05]) { g.add(B(0.05, 1.4, 0.05, 0x333333, sx, 1.2, L * 0.45)); g.add(B(0.05, 1.4, 0.05, 0x333333, sx, 1.2, -0.1)); }
    g.add(B(W * 0.8, 0.35, 0.4, 0x212121, 0, 0.75, -0.2));
    for (let k = 0; k < 3; k++) g.add(B(0.4, 0.5, 0.25, [0xe53935, 0x1e88e5, 0x8e24aa][k], -0.45 + k * 0.45, 0.85, -L / 2 + 0.3));
    for (const sx of [-W / 2, W / 2]) for (const sz of [L * 0.34, -L * 0.34]) wheel(sx, sz, 0.25, 0.18);
    g.userData.seat = { y: 0.25, z: 0.1 };
  } else {
    const h = type === 'bus' ? 2.6 : type === 'suv' ? 1.1 : type === 'sports' ? 0.65 : 0.85;
    const bodyC = type === 'police' ? 0x212121 : t.color;
    g.add(mesh(new THREE.BoxGeometry(W, h * 0.6, L), M(bodyC), 0, 0.45 + h * 0.3, 0));
    if (type === 'police') g.add(B(W + 0.02, h * 0.3, L * 0.6, 0xffffff, 0, 0.45 + h * 0.45, 0));
    if (type === 'bus') {
      g.add(B(W, h * 0.4, L, t.color, 0, 0.45 + h * 0.8, 0));
      g.add(mesh(new THREE.BoxGeometry(W + 0.04, h * 0.3, L * 0.85), glass, 0, 0.45 + h * 0.72, 0));
      g.add(mesh(new THREE.BoxGeometry(W * 0.9, h * 0.32, 0.06), glass, 0, 0.45 + h * 0.72, L / 2 + 0.01));
      g.add(B(W + 0.03, 0.12, L, 0xffffff, 0, 0.45 + h * 0.55, 0));
    } else {
      const cabL = type === 'sports' ? L * 0.4 : L * 0.5;
      const cz = type === 'sports' ? -0.3 : -0.1;
      g.add(mesh(new THREE.BoxGeometry(W * 0.86, h * 0.7, cabL), glass, 0, 0.45 + h * 0.6 + h * 0.35, cz));
      g.add(B(W * 0.88, 0.08, cabL * 0.85, type === 'police' ? 0xffffff : t.color, 0, 0.45 + h * 0.95 + h * 0.35, cz));
      if (type === 'sports') g.add(B(W, 0.06, 0.4, 0x212121, 0, 0.45 + h + 0.15, -L / 2 + 0.2));
      if (type === 'police') {
        // パトランプ（赤と青が点滅）
        const red = new THREE.MeshBasicMaterial({ color: 0xff1744 }), blue = new THREE.MeshBasicMaterial({ color: 0x2979ff });
        const ly = 0.45 + h * 0.95 + h * 0.35 + 0.12;
        const lr = mesh(new THREE.BoxGeometry(0.5, 0.16, 0.3), red, -0.3, ly, cz), lb = mesh(new THREE.BoxGeometry(0.5, 0.16, 0.3), blue, 0.3, ly, cz);
        g.add(lr); g.add(lb); g.userData.lights = [lr, lb];
        const badge = B(0.02, 0.3, 0.3, 0xffd600, W / 2 + 0.01, 0.45 + h * 0.45, 0.2); g.add(badge);
        const badge2 = B(0.02, 0.3, 0.3, 0xffd600, -W / 2 - 0.01, 0.45 + h * 0.45, 0.2); g.add(badge2);
      }
    }
    for (const sx of [-W * 0.32, W * 0.32]) { g.add(mesh(new THREE.BoxGeometry(0.3, 0.15, 0.05), light, sx, 0.45 + h * 0.4, L / 2 + 0.01)); g.add(mesh(new THREE.BoxGeometry(0.3, 0.12, 0.05), tail, sx, 0.45 + h * 0.4, -L / 2 - 0.01)); }
    g.add(B(W + 0.08, 0.14, 0.12, 0xbdbdbd, 0, 0.42, L / 2 + 0.04)); g.add(B(W + 0.08, 0.14, 0.12, 0xbdbdbd, 0, 0.42, -L / 2 - 0.04));
    const r = type === 'suv' ? 0.45 : type === 'bus' ? 0.5 : 0.36;
    for (const sx of [-W / 2, W / 2]) for (const sz of [L * 0.32, -L * 0.32]) wheel(sx, sz, r);
    g.userData.seat = { y: 0.2, z: type === 'bus' ? L / 2 - 1.5 : -0.1 };
  }
  const label = labelSprite(t.name + (t.role === 'hunter' ? '（鬼専用）' : ''), '#ffe27a', 'rgba(0,0,0,0.45)', 36);
  label.scale.set(label.userData.aspect * 0.4, 0.4, 1); label.position.y = type === 'bus' ? 3.6 : 2.2; label.visible = false;
  g.add(label); g.userData.label = label;
  g.userData.openRide = ['bike', 'boat', 'scooter', 'skate', 'jetski', 'kart', 'tractor', 'cart'].includes(type);
  return g;
}

// お金：種類ごとにインスタンス描画
export function makeMoneyLayer(scene) {
  const meshes = {};
  const geos = {
    coin: new THREE.CylinderGeometry(0.35, 0.35, 0.12, 14),
    wallet: new THREE.BoxGeometry(0.55, 0.14, 0.4),
    cash: new THREE.SphereGeometry(0.42, 8, 6),
    safe: new THREE.BoxGeometry(0.8, 0.8, 0.8),
    chest: new THREE.BoxGeometry(1.1, 0.8, 0.75),
  };
  for (const mt of C.moneyTypes) {
    const mat = new THREE.MeshToonMaterial({ color: mt.color, emissive: mt.color, emissiveIntensity: 0.4 });
    const m = new THREE.InstancedMesh(geos[mt.id], mat, 900);
    m.count = 0; m.frustumCulled = false; scene.add(m);
    meshes[mt.id] = m;
  }
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.35, depthWrite: false });
  const beams = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.25, 30, 6).translate(0, 15, 0), beamMat, 300);
  beams.count = 0; beams.frustumCulled = false; scene.add(beams);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  return {
    update(items, t, cx, cz, showsY) {
      const counts = {}; for (const k in meshes) counts[k] = 0;
      let nb = 0;
      const r2 = 400 * 400;
      for (const it of items.values()) {
        const dx = it.x - cx, dz = it.z - cz;
        if (dx * dx + dz * dz > r2) continue;
        if (showsY && !showsY(it.y || 0)) continue;
        const m = meshes[it.t]; const i = counts[it.t]++;
        if (i >= 900) continue;
        e.set(0, t * 2 + it.id, it.t === 'coin' ? Math.PI / 2 : 0); q.setFromEuler(e);
        p.set(it.x, (it.y || 0) + 0.7 + Math.sin(t * 3 + it.id) * 0.15, it.z);
        m.setMatrixAt(i, m4.compose(p, q, s));
        if ((it.t === 'safe' || it.t === 'chest') && nb < 300 && !showsY) { p.y = it.y || 0; e.set(0, 0, 0); q.setFromEuler(e); beams.setMatrixAt(nb++, m4.compose(p, q, s)); }
      }
      for (const k in meshes) { meshes[k].count = Math.min(900, counts[k]); meshes[k].instanceMatrix.needsUpdate = true; }
      beams.count = nb; beams.instanceMatrix.needsUpdate = true;
    },
  };
}

export function makeShop(shop) {
  const g = new THREE.Group();
  const col = shop.fixed ? 0x22c55e : 0xc026d3;
  g.add(B(3.2, 1.0, 1.2, 0xfafafa, 0, 0.5, 0));
  g.add(B(3.3, 0.12, 1.3, col, 0, 1.02, 0));
  for (const sx of [-1.6, 1.6]) for (const sz of [-1.2, 0.6]) g.add(B(0.1, 2.6, 0.1, 0x666666, sx, 1.3, sz));
  const canopy = B(3.8, 0.25, 2.6, col, 0, 2.75, -0.3); g.add(canopy);
  g.add(B(0.6, 0.6, 0.6, 0xffd54f, -0.8, 1.38, 0)); g.add(B(0.5, 0.4, 0.5, 0x4fc3f7, 0.7, 1.28, 0));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 60, 10, 1, true).translate(0, 30, 0),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
  g.add(beam);
  const sign = labelSprite(shop.fixed ? '交換所' : (shop.name || 'ランダム交換所'), '#fff', shop.fixed ? 'rgba(22,163,74,0.9)' : 'rgba(162,28,175,0.9)', 44);
  sign.scale.set(sign.userData.aspect * 0.9, 0.9, 1); sign.position.y = 4; g.add(sign);
  g.position.set(shop.x, 0, shop.z);
  return g;
}

export function makeWarp(w) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2, 0.25, 8, 24), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  ring.position.y = 2.3; g.add(ring);
  g.add(Cy(2.4, 2.4, 0.15, 0x0f4c75, 0, 0.08, 0, 20));
  const sign = labelSprite('転送施設', '#fff', 'rgba(3,105,161,0.9)', 40);
  sign.scale.set(sign.userData.aspect * 0.8, 0.8, 1); sign.position.y = 5; g.add(sign);
  g.position.set(w.x, 0, w.z); g.userData.ring = ring;
  return g;
}

export function makeSmoke(s) {
  const g = new THREE.Group();
  const mat = new THREE.MeshToonMaterial({ color: 0xe8ecf0, transparent: true, opacity: 0.8, depthWrite: false });
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(2.5 + Math.random() * 3, 1), mat);
    const a = Math.random() * Math.PI * 2, r = Math.random() * s.r * 0.8;
    m.position.set(Math.cos(a) * r, 1 + Math.random() * 5, Math.sin(a) * r);
    g.add(m);
  }
  g.position.set(s.x, 0, s.z);
  return g;
}

// 木箱が壊れた時の破片
export function makeSplinters(x, y, z) {
  const g = new THREE.Group();
  const parts = [];
  for (let i = 0; i < 10; i++) {
    const m = B(0.12 + Math.random() * 0.3, 0.06, 0.4 + Math.random() * 0.4, 0xc58b4c, 0, 0, 0);
    m.position.set((Math.random() - 0.5) * 0.6, 0.5 + Math.random() * 0.5, (Math.random() - 0.5) * 0.6);
    parts.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 6, 3 + Math.random() * 4, (Math.random() - 0.5) * 6), r: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8) });
    g.add(m);
  }
  g.position.set(x, y, z);
  g.userData.parts = parts; g.userData.life = 1.4;
  return g;
}
export function updateSplinters(g, dt) {
  g.userData.life -= dt;
  for (const p of g.userData.parts) {
    p.v.y -= 15 * dt; p.m.position.addScaledVector(p.v, dt);
    if (p.m.position.y < 0.03) { p.m.position.y = 0.03; p.v.set(p.v.x * 0.5, 0, p.v.z * 0.5); }
    else { p.m.rotation.x += p.r.x * dt; p.m.rotation.y += p.r.y * dt; }
  }
  return g.userData.life > 0;
}
