// Canvas で手続き生成するテクスチャ (外部画像なし)
import * as THREE from 'three';

function noise2(seed = 1) {
  // 値ノイズ (タイル可能)
  const P = 512, g = new Float32Array(P * P);
  let a = seed >>> 0;
  const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  for (let i = 0; i < P * P; i++) g[i] = r();
  const sm = t => t * t * (3 - 2 * t);
  return (x, y, period = P) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const i0 = ((xi % period) + period) % period, j0 = ((yi % period) + period) % period;
    const i1 = (i0 + 1) % period, j1 = (j0 + 1) % period;
    const v00 = g[j0 * P + i0], v10 = g[j0 * P + i1], v01 = g[j1 * P + i0], v11 = g[j1 * P + i1];
    const u = sm(xf), v = sm(yf);
    return (v00 * (1 - u) + v10 * u) * (1 - v) + (v01 * (1 - u) + v11 * u) * v;
  };
}

function fbmFn(seed, oct = 5) {
  const n = noise2(seed);
  return (x, y, base) => {
    let v = 0, amp = 0.5, f = 1;
    for (let i = 0; i < oct; i++) { v += amp * n(x * f, y * f, base * f); f *= 2; amp *= 0.5; }
    return v;
  };
}

function canvasTex(size, fn, { srgb = true, repeat = 1 } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [r, g, b] = fn(x / size, y / size, x, y);
    const i = (y * size + x) * 4;
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}

/** 高さ関数から法線マップを作る */
function normalFromHeight(size, h, strength) {
  const H = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) H[y * size + x] = h(x / size, y / size);
  return canvasTex(size, (u, v, x, y) => {
    const l = H[y * size + (x + size - 1) % size], r = H[y * size + (x + 1) % size];
    const d = H[((y + size - 1) % size) * size + x], up = H[((y + 1) % size) * size + x];
    let nx = (l - r) * strength, ny = (d - up) * strength, nz = 1;
    const k = 1 / Math.hypot(nx, ny, nz);
    return [(nx * k * 0.5 + 0.5) * 255, (ny * k * 0.5 + 0.5) * 255, (nz * k * 0.5 + 0.5) * 255];
  }, { srgb: false });
}

const lerp = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** 土俵の土: 色むら・掃き目・足跡・ひび */
export function clayTextures(size = 1024) {
  const f = fbmFn(7, 6), fine = noise2(99);
  // 足跡 (仕切り線付近に集中)
  const prints = [];
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.pow(Math.random(), 0.7) * 0.42;
    const cx = 0.5 + Math.cos(a) * r * (Math.random() < 0.5 ? 0.35 : 1), cy = 0.5 + Math.sin(a) * r;
    prints.push([cx, cy, Math.random() * Math.PI, 0.012 + Math.random() * 0.006]);
  }
  const height = (u, v) => {
    const rr = Math.hypot(u - 0.5, v - 0.5);
    let h = f(u * 8, v * 8, 8) * 0.6 + fine(u * 300, v * 300, 300) * 0.25;
    h += Math.sin(rr * 520 + f(u * 4, v * 4, 4) * 8) * 0.06;       // 箒の掃き目
    for (const [cx, cy, ang, s] of prints) {
      const dx = u - cx, dy = v - cy;
      const lx = (dx * Math.cos(ang) + dy * Math.sin(ang)) / (s * 2.2), ly = (-dx * Math.sin(ang) + dy * Math.cos(ang)) / s;
      const d = lx * lx + ly * ly;
      if (d < 1) h -= (1 - d) * 0.35;
    }
    return h;
  };
  const map = canvasTex(size, (u, v) => {
    const n = f(u * 6, v * 6, 6), g = fine(u * 400, v * 400, 400);
    const h = height(u, v);
    const base = mix3([118, 82, 54], [168, 124, 86], Math.min(1, Math.max(0, n * 1.2 - 0.05 + g * 0.18)));
    const k = 0.85 + h * 0.25;
    return [base[0] * k, base[1] * k, base[2] * k];
  });
  const normalMap = normalFromHeight(512, height, 6);
  const roughnessMap = canvasTex(256, (u, v) => { const r = 200 + f(u * 5, v * 5, 5) * 55; return [r, r, r]; }, { srgb: false });
  return { map, normalMap, roughnessMap };
}

export function sandTexture() {
  const fine = noise2(5), f = fbmFn(12, 4);
  return canvasTex(512, (u, v) => {
    const g = fine(u * 500, v * 500, 500);
    return mix3([120, 100, 74], [160, 140, 106], f(u * 6, v * 6, 6) * 0.6 + g * 0.5);
  }, { repeat: 4 });
}

/** 俵: 藁を縄で巻いた筋 */
export function strawTextures() {
  const n = noise2(3);
  const height = (u, v) => {
    const strands = n(u * 12, v * 260, 12) * 0.6 + n(u * 40, v * 600, 40) * 0.3;
    const rope = Math.pow(Math.abs(Math.sin((v * 14 + u * 1.0) * Math.PI)), 6) * 0.6;
    return strands - rope;
  };
  const map = canvasTex(512, (u, v) => {
    const h = height(u, v);
    return mix3([118, 98, 58], [206, 182, 122], Math.min(1, Math.max(0, h + 0.35)));
  });
  map.repeat.set(1, 1);
  const normalMap = normalFromHeight(512, height, 5);
  return { map, normalMap };
}

/** 肌: 毛穴と微細な凹凸、色むら */
export function skinTextures(tone = 0) {
  const pore = noise2(31), f = fbmFn(17, 4);
  const height = (u, v) => -Math.pow(pore(u * 300, v * 300, 300), 8) * 0.8 + f(u * 24, v * 24, 24) * 0.12;
  const map = canvasTex(512, (u, v) => {
    const m = f(u * 10, v * 10, 10);
    const base = mix3([226, 186, 160], [204, 152, 128], m * 0.9 + tone);
    // 赤みのむら (血色)
    const blush = f(u * 4 + 7, v * 4 + 3, 4);
    base[0] += blush * 10; base[2] -= blush * 6;
    return base;
  }, { repeat: 3 });
  const normalMap = normalFromHeight(512, height, 3.5);
  normalMap.repeat.set(3, 3);
  const roughnessMap = canvasTex(256, (u, v) => { const r = 120 + f(u * 12, v * 12, 12) * 100; return [r, r, r]; }, { srgb: false, repeat: 3 });
  return { map, normalMap, roughnessMap };
}

/** まわし: 木綿の織り目 / 絹の光沢 */
export function clothTextures(silk) {
  const n = noise2(77);
  const height = (u, v) => {
    const weave = Math.sin(u * 2 * Math.PI * (silk ? 180 : 90)) * Math.sin(v * 2 * Math.PI * (silk ? 180 : 90));
    return weave * (silk ? 0.15 : 0.35) + n(u * 50, v * 8, 50) * 0.3;
  };
  return { normalMap: normalFromHeight(512, height, silk ? 2 : 4) };
}

export function woodTexture() {
  const f = fbmFn(21, 5);
  return canvasTex(512, (u, v) => {
    const grain = Math.sin((v * 40 + f(u * 3, v * 3, 3) * 6) * Math.PI) * 0.5 + 0.5;
    return mix3([46, 28, 18], [82, 52, 32], grain * 0.6 + f(u * 8, v * 30, 8) * 0.4);
  }, { repeat: 4 });
}

/** 顔: 頭の球の UV (正面 = u 0.25) に目・眉・唇・ひげの剃り跡を描く */
export function faceTexture() {
  const W = 1024, H = 512;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = 'rgb(226,186,160)'; x.fillRect(0, 0, W, H);
  const cx = W * 0.25;
  const Y = th => (th / Math.PI) * H;           // 極角 → 縦位置
  const Xo = d => d * W / (2 * Math.PI);        // 方位角の差 → 横位置
  // 血色 (頬・鼻)
  const blush = (px, py, r, a) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(200,110,95,${a})`); g.addColorStop(1, 'rgba(200,110,95,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); };
  blush(cx - Xo(0.55), Y(1.72), 60, 0.25); blush(cx + Xo(0.55), Y(1.72), 60, 0.25); blush(cx, Y(1.7), 30, 0.2);
  // ひげの剃り跡
  for (let i = 0; i < 9000; i++) {
    const a = (Math.random() - 0.5) * 1.5, t = 1.85 + Math.random() * 0.75;
    const w = Math.exp(-Math.pow(a / 0.6, 2));
    if (Math.random() > w) continue;
    x.fillStyle = `rgba(60,55,60,${0.08 + Math.random() * 0.08})`;
    x.fillRect(cx + Xo(a), Y(t), 1.5, 1.5);
  }
  // 目
  for (const s of [-1, 1]) {
    const ex = cx + s * Xo(0.42), ey = Y(1.47);
    const sh = x.createRadialGradient(ex, ey, 2, ex, ey, 34); sh.addColorStop(0, 'rgba(120,70,60,0.35)'); sh.addColorStop(1, 'rgba(120,70,60,0)');
    x.fillStyle = sh; x.fillRect(ex - 40, ey - 40, 80, 80);
    x.save(); x.translate(ex, ey); x.rotate(s * 0.08);
    x.scale(1.25, 1.25); x.beginPath(); x.moveTo(-20, 0); x.quadraticCurveTo(0, -9, 20, 1); x.quadraticCurveTo(0, 6, -20, 0); x.closePath();
    x.fillStyle = 'rgb(235,225,215)'; x.fill();
    x.beginPath(); x.arc(s * 1.5, -0.5, 6.2, 0, Math.PI * 2); x.fillStyle = 'rgb(38,24,18)'; x.fill();
    x.beginPath(); x.arc(s * 1.5, -0.5, 2.8, 0, Math.PI * 2); x.fillStyle = 'rgb(8,6,5)'; x.fill();
    x.beginPath(); x.moveTo(-21, 0.5); x.quadraticCurveTo(0, -11, 21, 1.5); x.lineWidth = 3; x.strokeStyle = 'rgb(40,24,20)'; x.stroke();  // 上まぶたの線
    x.beginPath(); x.moveTo(-18, -7); x.quadraticCurveTo(0, -16, 19, -6); x.lineWidth = 1.5; x.strokeStyle = 'rgba(120,70,60,0.5)'; x.stroke(); // 二重のしわ
    x.restore();
    // 眉
    for (let k = 0; k < 140; k++) {
      const t = Math.random();
      const bx = ex + s * (-24 + t * 50), by = Y(1.33) - Math.sin(t * Math.PI) * 6 + (t * 4) + (Math.random() - 0.5) * 6 * (1 - t * 0.5);
      x.strokeStyle = `rgba(20,14,12,${0.5 + Math.random() * 0.4})`; x.lineWidth = 1.2;
      x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + s * (4 + Math.random() * 4), by - 1.5 - Math.random() * 1.5); x.stroke();
    }
  }
  // 鼻の穴・唇
  for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 9, Y(1.76), 5, 3, s * 0.4, 0, Math.PI * 2); x.fillStyle = 'rgba(70,35,30,0.75)'; x.fill(); }
  const my = Y(2.05);
  x.beginPath(); x.moveTo(cx - 34, my); x.quadraticCurveTo(cx - 12, my - 9, cx, my - 5); x.quadraticCurveTo(cx + 12, my - 9, cx + 34, my); x.quadraticCurveTo(cx, my + 16, cx - 34, my); x.fillStyle = 'rgb(176,104,92)'; x.fill();
  x.beginPath(); x.moveTo(cx - 34, my); x.quadraticCurveTo(cx, my + 2, cx + 34, my); x.lineWidth = 2; x.strokeStyle = 'rgb(90,45,40)'; x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** 髪: 後ろへ撫でつけた筋 */
export function hairNormal() {
  const n = noise2(55);
  return normalFromHeight(256, (u, v) => n(u * 120, v * 4, 120) * 0.8 + n(u * 260, v * 8, 260) * 0.4, 3);
}
