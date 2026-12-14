// ===== ドット絵の道具箱：色・画素バッファ・人物・小物・建物 =====
const AW = 640, AH = 400;           // 絵の解像度（画面には2倍で表示）
const _cc = {};
function C(hex) { if (_cc[hex]) return _cc[hex]; const n = parseInt(hex.slice(1), 16); return (_cc[hex] = [n >> 16, (n >> 8) & 255, n & 255, 255]); }
function mul(c, f) { return [Math.max(0, Math.min(255, c[0] * f | 0)), Math.max(0, Math.min(255, c[1] * f | 0)), Math.max(0, Math.min(255, c[2] * f | 0)), c[3] === undefined ? 255 : c[3]]; }
function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t | 0, a[1] + (b[1] - a[1]) * t | 0, a[2] + (b[2] - a[2]) * t | 0, 255]; }
function hsh(a, b, c = 0) { let h = (a * 374761393 + b * 668265263 + c * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function rngOf(seed) { let s = 0; for (const ch of String(seed)) s = (Math.imul(s, 31) + ch.charCodeAt(0)) >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function css(c, a) { return `rgba(${c[0]},${c[1]},${c[2]},${a === undefined ? 1 : a})`; }

class PB {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); }
  px(x, y, c) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h || !c) return; const i = (y * this.w + x) * 4, a = c[3] === undefined ? 255 : c[3]; if (a >= 255) { this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = 255; } else { const t = a / 255; this.d[i] = this.d[i] * (1 - t) + c[0] * t; this.d[i + 1] = this.d[i + 1] * (1 - t) + c[1] * t; this.d[i + 2] = this.d[i + 2] * (1 - t) + c[2] * t; this.d[i + 3] = Math.max(this.d[i + 3], a); } }
  get(x, y) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null; const i = (y * this.w + x) * 4; return this.d[i + 3] ? [this.d[i], this.d[i + 1], this.d[i + 2], this.d[i + 3]] : null; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, typeof c === 'function' ? c(x + i, y + j) : c); }
  disc(cx, cy, r, c, ry) { ry = ry || r; for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const dx = (x + .5 - cx) / r, dy = (y + .5 - cy) / ry; if (dx * dx + dy * dy <= 1) this.px(x, y, typeof c === 'function' ? c(x, y, dx, dy) : c); } }
  poly(pts, c) {
    let y0 = Infinity, y1 = -Infinity; pts.forEach(p => { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const yc = y + .5, xs = [];
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - .5); x <= Math.floor(xs[k + 1] - .5); x++) this.px(x, y, typeof c === 'function' ? c(x, y) : c);
    }
  }
  line(x0, y0, x1, y1, c) { x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0; const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (;;) { this.px(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } }
  outline(c, only) { const add = []; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { if (this.d[(y * this.w + x) * 4 + 3]) continue; const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const g = this.get(x + dx, y + dy); return g && g[3] > 200 && (!only || only(g)); }); if (n) add.push([x, y]); } add.forEach(([x, y]) => this.px(x, y, c)); }
  canvas() { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; c.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0); return c; }
}
const SPR = new Map();
function cached(key, fn) { let s = SPR.get(key); if (!s) { s = fn(); SPR.set(key, s); } return s; }

// ---------- 季節 ----------
function seasonOf() { if (!G) return 'spring'; const m = monthIdx() % 12 + 1; return m >= 3 && m <= 5 ? 'spring' : m <= 8 && m >= 6 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter'; }
const SEASON = {
  spring: { grass: ['#86c95c', '#7bbf53', '#92d066'], dark: '#5f9e43', tuft: '#4e8a36', flowers: ['#f4f0f8', '#f6d24a', '#ef8fb5', '#b98ee8'], leaf: ['#3f8a37', '#56a542', '#78c257'], name: '春' },
  summer: { grass: ['#72bd4f', '#67b046', '#7fc75a'], dark: '#4f923b', tuft: '#3f7d2f', flowers: ['#f6d24a', '#f3f3f3', '#e86a5a'], leaf: ['#2f7a31', '#46953c', '#62b04a'], name: '夏' },
  autumn: { grass: ['#a9b85a', '#9dad51', '#b5c164'], dark: '#7f8f3f', tuft: '#6d7b34', flowers: ['#e8a23a'], leaf: ['#b8502a', '#d9822b', '#efb042'], name: '秋' },
  winter: { grass: ['#dfe6e6', '#d3dcdc', '#eaf0f0'], dark: '#b9c6c8', tuft: '#9fb0ae', flowers: [], leaf: null, name: '冬' },
};

// ---------- 人物 ----------
const SKIN = ['#f2c9a0', '#e8b88c', '#d9a374', '#c58b5e', '#f6d3b0'];
const HAIR = ['#3b2a1e', '#5a3a22', '#7a4e2a', '#2a2420', '#a0703a', '#c9b48a', '#8a8a8a', '#d8d4cc'];
function lookOf(kind, r = Math.random) {
  const skin = SKIN[Math.floor(r() * SKIN.length)], hair = HAIR[Math.floor(r() * 6)];
  const L = {
    dominican: { robe: '#efe9da', cape: '#26232a', hood: '#26232a', style: 'robe', head: 'tonsure', belt: '#3a2c22' },
    franciscan: { robe: '#7a5636', cape: null, hood: '#6a4a2e', style: 'robe', head: 'tonsure', belt: '#e6dcc0', cord: true },
    secular: { robe: '#2f4f86', cape: '#1f3360', style: 'robe', head: 'cap', hat: '#1e1a1c', belt: '#5a3a22' },
    harmony: { robe: '#efe9da', cape: '#26232a', hood: '#26232a', style: 'robe', head: 'tonsure', belt: '#3a2c22' },
    separate: { robe: '#7a5636', hood: '#6a4a2e', style: 'robe', head: 'tonsure', belt: '#e6dcc0', cord: true },
    cardinal: { robe: '#c22a2a', cape: '#9a1c1c', style: 'robe', head: 'galero', hat: '#b51e1e', belt: '#e0b84a' },
    bishop: { robe: '#efe9da', cape: '#7a2a8a', style: 'robe', head: 'mitre', hat: '#f4efe2', belt: '#e0b84a' },
    pope: { robe: '#f6f2e6', cape: '#e0c060', style: 'robe', head: 'tiara', hat: '#f4efe2', belt: '#e0b84a' },
    inquisitor: { robe: '#efe9da', cape: '#26232a', hood: '#26232a', style: 'robe', head: 'hood', belt: '#3a2c22' },
    reform: { robe: '#2b2b2e', cape: '#1d1d20', style: 'robe', head: 'cap', hat: '#1e1a1c', belt: '#2b2b2e' },
    knight: { robe: '#ecebe6', cape: '#ecebe6', style: 'tunic', head: 'helmet', hat: '#a9aeb6', belt: '#5a3a22', cross: '#c4262a', legs: '#8a9098' },
    noble: { robe: '#6a2f8a', cape: '#a8323a', style: 'robe', head: 'crown', hat: '#e8c050', belt: '#e8c050', fur: true },
    merchant: { robe: '#2f7a6a', cape: '#a0542e', style: 'robe', head: 'hat', hat: '#7a2a2a', belt: '#5a3a22' },
    greek: { robe: '#3a3550', cape: '#262236', style: 'robe', head: 'kalimavkion', hat: '#26222e', belt: '#c8a040', beard: true },
    folkM: { robe: ['#5f7aa8', '#8a6a3a', '#6a8a4a', '#a85a3a', '#7a6a8a', '#4a6a7a'][Math.floor(r() * 6)], style: 'tunic', head: r() < .3 ? 'hat' : 'hair', hat: ['#7a5a2a', '#5a4a3a', '#9a3a2a'][Math.floor(r() * 3)], belt: '#4a3222', legs: ['#4a3a2a', '#3a4a5a', '#6a4a3a'][Math.floor(r() * 3)] },
    folkW: { robe: ['#a8584a', '#6a7aa8', '#8a7a4a', '#7a5a8a', '#5a8a6a', '#b08a5a'][Math.floor(r() * 6)], style: 'dress', head: r() < .55 ? 'wimple' : 'long', hat: ['#f2ece0', '#e8d8b8', '#d8e0e8'][Math.floor(r() * 3)], belt: '#4a3222', apron: r() < .5 ? '#efe6d2' : null },
    child: { robe: ['#c87a3a', '#4a8ac8', '#8ac84a'][Math.floor(r() * 3)], style: 'tunic', head: 'hair', legs: '#5a4a3a', small: true },
    lady: { robe: ['#8a2a4a', '#2a4a8a', '#3a6a3a', '#6a2a7a', '#a8542a'][Math.floor(r() * 5)], style: 'dress', head: r() < .6 ? 'hennin' : 'wimple', hat: ['#e8c050', '#f2ece0', '#c84a6a', '#4a6ab0'][Math.floor(r() * 4)], belt: '#e0b84a', trim: '#e0b84a', fur: r() < .4 },
    student: { robe: ['#3a3a4a', '#4a3a2a', '#2a3a5a', '#5a2a2a'][Math.floor(r() * 4)], style: 'robe', head: r() < .6 ? 'cap' : 'hair', hat: '#1e1a1c', belt: '#5a3a22', carry: 'book' },
    pilgrim: { robe: '#7a6a4a', cape: '#5a4a32', style: 'robe', head: 'hat', hat: '#6a5a3a', belt: '#4a3222', carry: 'staff', shell: true },
  }[kind] || {};
  if (kind === 'folkM' && r() < .45) L.carry = ['sack', 'basket', 'staff', 'tool'][Math.floor(r() * 4)];
  if (kind === 'folkW' && r() < .5) L.carry = ['basket', 'basket', 'jug'][Math.floor(r() * 3)];
  if ((kind === 'folkM' || kind === 'folkW') && r() < .5) L.trim = ['#e8d8a8', '#c84a3a', '#3a5a9a', '#e0b84a'][Math.floor(r() * 4)];
  if (kind === 'merchant') { L.trim = '#e0b84a'; L.carry = r() < .5 ? 'purse' : null; }
  return Object.assign({ skin, hair, beard: false, belt: '#4a3222' }, L, { kind });
}
function charSprite(L, dir, frame) {
  const key = 'ch|' + JSON.stringify(L) + dir + frame;
  return cached(key, () => {
    const b = new PB(20, 36), T = 4, X = 1;
    const skin = C(L.skin), hair = C(L.hair), robe = C(L.robe), robeD = mul(robe, .78), robeL = mul(robe, 1.1), cape = L.cape ? C(L.cape) : null;
    const back = dir === 'up', side = dir === 'side';
    const lift = frame === 1 ? 1 : frame === 2 ? 2 : 0;
    // 脚・足
    const long = L.style !== 'tunic';
    if (long) {
      const fc = C('#3a2a1e');
      if (lift !== 1) b.rect(X + 6, T + 27, 3, 1, fc); if (lift !== 2) b.rect(X + 10, T + 27, 3, 1, fc);
    } else {
      const lg = C(L.legs || '#4a3a2a');
      b.rect(X + 6, T + 22, 3, lift === 1 ? 4 : 5, lg); b.rect(X + 10, T + 22, 3, lift === 2 ? 4 : 5, lg);
      b.rect(X + 6, T + (lift === 1 ? 26 : 27), 3, 1, C('#2e2018')); b.rect(X + 10, T + (lift === 2 ? 26 : 27), 3, 1, C('#2e2018'));
    }
    // 胴
    const bodyH = long ? 12 : 8;
    for (let y = 0; y < bodyH; y++) for (let x = 0; x < 11; x++) {
      const w = long ? 11 + (y > 7 ? 1 : 0) : 11, x0 = long && y > 7 ? -0.5 : 0;
      let c = x === 0 ? robeD : x === 10 ? robeD : x === 3 ? robeL : robe;
      if (L.apron && !back && x >= 3 && x <= 7 && y >= 4) c = C(L.apron);
      if (cape && (back || x <= 2 || x >= 8 || (L.kind === 'noble' && y < 3))) c = x === 0 || x === 10 ? mul(cape, .8) : cape;
      if (L.fur && y === 0) c = C('#f2ece2');
      if (L.cross && !back && ((x === 5 && y >= 1 && y <= 6) || (y === 3 && x >= 3 && x <= 7))) c = C(L.cross);
      b.px(X + 4 + x + x0, T + 15 + y, c);
      if (x === 10 && long && y > 7) b.px(X + 4 + 11, T + 15 + y, robeD);
    }
    if (long) b.rect(X + 3, T + 23, 1, 4, robeD);
    // 帯
    if (!back) { b.rect(X + 4, T + 19, 11, 1, C(L.belt)); if (L.cord) { b.px(X + 8, T + 20, C(L.belt)); b.px(X + 8, T + 21, C(L.belt)); b.px(X + 9, T + 22, C(L.belt)); } }
    // 腕と手
    const arm = cape || robeD, sw = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    b.rect(X + 2, T + 15 + sw, 2, 6, arm); b.rect(X + 15, T + 15 - sw, 2, 6, arm);
    b.rect(X + 2, T + 21 + sw, 2, 1, skin); b.rect(X + 15, T + 21 - sw, 2, 1, skin);
    if (L.kind === 'secular' || L.kind === 'separate' || L.kind === 'harmony') { if (!back) b.rect(X + 15, T + 18 - sw, 3, 4, C('#8a2a22')); }
    // 頭
    const headRows = [[6, 11], [4, 13], [3, 14], [3, 14], [3, 14], [3, 14], [3, 14], [3, 14], [3, 14], [3, 14], [4, 13], [5, 12]];
    headRows.forEach(([a, z], i) => { for (let x = a; x <= z; x++) b.px(X + x, T + 3 + i, skin); });
    const hairFill = (rows) => rows.forEach(([y, a, z]) => { for (let x = a; x <= z; x++) b.px(X + x, T + y, hair); });
    if (back) {
      headRows.forEach(([a, z], i) => { for (let x = a; x <= z; x++) b.px(X + x, T + 3 + i, i < 10 ? hair : skin); });
      if (L.head === 'tonsure') { for (let y = 3; y <= 6; y++) for (let x = 6; x <= 11; x++) if ((x - 8.5) ** 2 / 9 + (y - 4.5) ** 2 / 3 < 1) b.px(X + x, T + y, skin); }
    } else {
      if (L.head === 'tonsure') { hairFill([[6, 3, 4], [7, 3, 4], [8, 3, 4], [9, 3, 3], [6, 13, 14], [7, 13, 14], [8, 13, 14], [9, 14, 14], [5, 4, 13], [6, 5, 5], [6, 12, 12]]); }
      else if (L.head === 'long') { hairFill([[3, 6, 11], [4, 4, 13], [5, 3, 14], [6, 3, 14], [7, 3, 5], [7, 12, 14], [8, 3, 4], [8, 13, 14], [9, 3, 4], [9, 13, 14], [10, 3, 4], [10, 13, 14], [11, 3, 4], [11, 13, 14], [12, 3, 4], [12, 13, 14], [13, 3, 4], [13, 13, 14], [14, 3, 4], [14, 13, 14], [15, 3, 4], [15, 13, 14]]); }
      else hairFill([[3, 6, 11], [4, 4, 13], [5, 3, 14], [6, 3, 14], [7, 3, 6], [7, 11, 14], [8, 3, 4], [8, 13, 14], [9, 3, 3], [9, 14, 14]]);
      // 顔
      const ex = side ? 2 : 0, eye = C('#2a1c14');
      b.rect(X + 6 + ex, T + 10, 2, 2, eye); if (!side) b.rect(X + 10, T + 10, 2, 2, eye); else b.rect(X + 11 + ex - 1, T + 10, 2, 2, eye);
      b.px(X + 7 + ex, T + 10, C('#ffffff')); b.px(X + (side ? 12 + ex - 1 : 11), T + 10, C('#ffffff'));
      b.px(X + 5, T + 12, C('#f0a090')); b.px(X + 12, T + 12, C('#f0a090'));
      b.px(X + 8 + (side ? 2 : 0), T + 13, mul(skin, .8)); b.px(X + 9 + (side ? 2 : 0), T + 13, mul(skin, .8));
      if (L.beard) { for (let y = 12; y <= 16; y++) for (let x = 5; x <= 12; x++) if (y < 15 || (x > 6 && x < 11)) b.px(X + x, T + y, hair); b.rect(X + 6 + ex, T + 10, 2, 2, eye); b.rect(X + 10, T + 10, 2, 2, eye); }
    }
    // 頭のかぶりもの
    const H = L.hat ? C(L.hat) : null, hood = L.hood ? C(L.hood) : null;
    if (L.head === 'hood' || (hood && back)) { headRows.forEach(([a, z], i) => { for (let x = a - 1; x <= z + 1; x++) if (back || i < 4 || x < a + 2 || x > z - 2) b.px(X + x, T + 2 + i, hood || C('#26232a')); }); }
    else if (hood) { b.rect(X + 2, T + 13, 14, 3, hood); b.rect(X + 3, T + 12, 2, 1, hood); b.rect(X + 13, T + 12, 2, 1, hood); }
    if (L.head === 'cap') { b.rect(X + 4, T + 1, 10, 4, H); b.rect(X + 3, T + 3, 12, 2, H); b.px(X + 8, T + 0, H); }
    if (L.head === 'hat') { b.rect(X + 1, T + 4, 16, 2, H); b.rect(X + 5, T + 0, 8, 4, H); b.rect(X + 5, T + 3, 8, 1, mul(H, .7)); }
    if (L.head === 'galero') { b.rect(X + 0, T + 4, 18, 2, H); b.rect(X + 5, T + 1, 8, 3, H); b.rect(X + 1, T + 5, 16, 1, mul(H, .75)); b.px(X + 1, T + 7, H); b.px(X + 16, T + 7, H); }
    if (L.head === 'mitre') { b.poly([[X + 5, T + 6], [X + 13, T + 6], [X + 13, T - 2], [X + 9, T - 5], [X + 5, T - 2]], H); b.rect(X + 8, T - 4, 2, 10, C('#e0b84a')); b.rect(X + 5, T + 4, 9, 1, C('#e0b84a')); }
    if (L.head === 'tiara') { b.poly([[X + 5, T + 6], [X + 13, T + 6], [X + 12, T - 2], [X + 9, T - 4], [X + 6, T - 2]], H); [5, 2, -1].forEach(y => b.rect(X + 5, T + y, 9, 1, C('#e0b84a'))); b.px(X + 9, T - 5, C('#e0b84a')); }
    if (L.head === 'crown') { b.rect(X + 4, T + 2, 10, 3, H); [4, 7, 10, 13].forEach(x => b.px(X + x, T + 1, H)); b.px(X + 8, T + 3, C('#c42a3a')); }
    if (L.head === 'helmet') { headRows.forEach(([a, z], i) => { for (let x = a; x <= z; x++) b.px(X + x, T + 3 + i, i % 3 === 0 ? mul(H, 1.1) : H); }); if (!back) { b.rect(X + 4, T + 9, 10, 1, C('#2a2a30')); b.rect(X + 8, T + 10, 2, 3, C('#2a2a30')); } }
    if (L.head === 'wimple') { headRows.forEach(([a, z], i) => { for (let x = a - 1; x <= z + 1; x++) if (back || i < 3 || x < a + 1 || x > z - 1 || i > 10) b.px(X + x, T + 2 + i, H); }); if (!back) b.rect(X + 4, T + 14, 10, 2, H); }
    if (L.head === 'kalimavkion') { b.rect(X + 4, T - 1, 10, 6, H); b.rect(X + 3, T - 2, 12, 1, H); }
    // 縁取り・貝・持ち物
    if (L.trim) { if (long) b.rect(X + 4, T + 26, 12, 1, C(L.trim)); else b.rect(X + 4, T + 22, 11, 1, C(L.trim)); if (!back) b.rect(X + 8, T + 15, 3, 1, C(L.trim)); }
    if (L.shell && !back) { b.px(X + 7, T + 16, C('#f2ece0')); b.px(X + 8, T + 16, C('#f2ece0')); b.px(X + 7, T + 17, C('#d8ccb0')); }
    if (L.head === 'hennin') { const H2 = C(L.hat || '#e8c050'); b.poly([[X + 5, T + 4], [X + 13, T + 4], [X + (back ? 9 : 12), T - 8], [X + 9, T - 9]], (x) => (x < X + 9 ? mul(H2, 1.1) : H2)); b.rect(X + 4, T + 3, 10, 2, mul(H2, .8)); for (let y = -8; y < 8; y++) b.px(X + 13 + Math.floor((y + 8) / 5), T + y, C('#f4f0e6')); }
    const cs = -sw, CW = WOODD;
    if (L.carry === 'staff' || L.carry === 'spear') { b.rect(X + 17, T + 2, 1, 26, CW); if (L.carry === 'spear') { b.poly([[X + 16, T + 2], [X + 19, T + 2], [X + 17.5, T - 3]], C('#c8ccd4')); } else b.rect(X + 16, T + 2, 3, 1, CW); }
    else if (L.carry === 'basket' && !back) { b.rect(X + 15, T + 20 + cs, 4, 3, C('#a8783a')); b.rect(X + 15, T + 19 + cs, 4, 1, C('#7a5228')); b.px(X + 16, T + 19 + cs, C('#d8342a')); b.px(X + 17, T + 19 + cs, C('#e8c45a')); b.line(X + 15, T + 18 + cs, X + 18, T + 18 + cs, C('#7a5228')); }
    else if (L.carry === 'jug' && !back) { b.rect(X + 15, T + 19 + cs, 3, 4, C('#b8683a')); b.px(X + 16, T + 18 + cs, C('#b8683a')); }
    else if (L.carry === 'sack') { b.disc(X + (back ? 9 : 4), T + 14, 3.2, C('#c8b48a'), 3); b.px(X + (back ? 9 : 4), T + 12, C('#8a7a5a')); }
    else if (L.carry === 'tool') { b.rect(X + 17, T + 8, 1, 18, CW); b.rect(X + 15, T + 7, 5, 2, C('#9aa0a8')); }
    else if (L.carry === 'book' && !back) b.rect(X + 15, T + 18 + cs, 3, 4, C('#2a4a8a'));
    else if (L.carry === 'purse' && !back) b.rect(X + 6, T + 20, 2, 3, C('#e0b84a'));
    b.outline(C('#2b1d14'));
    if (L.small) { const s = new PB(20, 36); for (let y = 0; y < 36; y++) for (let x = 0; x < 20; x++) { const g = b.get(Math.round(x / .8 - 2.5), Math.round((y - 7) / .8)); if (g) s.px(x, y, g); } return s.canvas(); }
    return b.canvas();
  });
}
function drawChar(x, cx, cy, L, dir, frame, flip) {
  const s = charSprite(L, dir === 'left' || dir === 'right' ? 'side' : dir, frame);
  x.fillStyle = 'rgba(30,20,10,.28)'; x.beginPath(); x.ellipse(cx, cy, 7, 3, 0, 0, 7); x.fill();
  const bob = frame ? -1 : 0;
  if (flip || dir === 'left') { x.save(); x.translate(Math.round(cx), 0); x.scale(-1, 1); x.drawImage(s, -10, Math.round(cy - 33 + bob)); x.restore(); }
  else x.drawImage(s, Math.round(cx - 10), Math.round(cy - 33 + bob));
}

// ---------- 動物 ----------
function chickenSprite(frame) {
  return cached('hen' + frame, () => {
    const b = new PB(14, 12), w = C('#f6f2ea'), wd = C('#d9d2c2');
    b.disc(6, 7, 4.5, (x, y, dx, dy) => dy > .3 ? wd : w, 3.5); b.rect(1, 3, 2, 3, w); b.px(1, 2, w);
    const hy = frame ? 6 : 3; b.disc(10, hy + 1, 2.2, w); b.px(10, hy - 1, C('#e23a2a')); b.px(11, hy - 1, C('#e23a2a')); b.px(12, hy + 1, C('#f2b62a')); b.px(10, hy, C('#1a1a1a'));
    b.px(5, 10, C('#e8902a')); b.px(7, 10, C('#e8902a')); b.px(5, 11, C('#e8902a')); b.px(7, 11, C('#e8902a'));
    b.outline(C('#4a3a2a')); return b.canvas();
  });
}
function catSprite(frame) {
  return cached('cat' + frame, () => {
    const b = new PB(16, 13), o = C('#e8963a'), od = C('#c4702a');
    b.disc(7, 8, 5, (x, y) => (x % 3 === 0 ? od : o), 3.5); b.disc(12, 4, 3, o); b.px(10, 1, o); b.px(14, 1, o); b.px(11, 4, C('#2a2a2a')); b.px(13, 4, C('#2a2a2a'));
    b.px(12, 6, C('#f0a8a0')); b.rect(2, 4 + frame, 1, 4, o); b.px(1, 3 + frame, o);
    b.rect(4, 11, 2, 1, o); b.rect(9, 11, 2, 1, o); b.outline(C('#4a2e1a')); return b.canvas();
  });
}

// ---------- 植物 ----------
function treeSprite(kind, season, v) {
  return cached(`tree|${kind}|${season}|${v}`, () => {
    const r = rngOf(kind + v), b = new PB(40, 48), S = SEASON[season];
    const trunk = C('#7a4e2c'), trunkD = C('#5a3a20');
    b.rect(18, 30, 4, 14, (x) => x === 18 ? trunkD : trunk); b.px(17, 43, trunkD); b.px(22, 43, trunkD);
    if (kind === 'pine') {
      const g = season === 'winter' ? C('#3c6a4a') : C('#2f6a3a'), gl = C('#4a8a4a');
      for (let i = 0; i < 4; i++) { const y = 6 + i * 8, w = 5 + i * 3; b.poly([[20, y - 4], [20 + w, y + 8], [20 - w, y + 8]], (x, yy) => (x < 20 ? gl : g)); if (season === 'winter') for (let x = 20 - w + 2; x < 20 + w - 2; x += 2) b.px(x, y + 7, C('#ffffff')); }
      b.outline(C('#1e3a24')); return b.canvas();
    }
    let pal;
    if (kind === 'cherry' && season === 'spring') pal = [C('#d9709a'), C('#f2a2c0'), C('#fbd2e2')];
    else if (S.leaf) pal = S.leaf.map(C); else pal = null;
    if (!pal) { // 冬：枝
      const br = C('#6a4a30'); [[20, 30, 12, 12], [20, 28, 28, 10], [20, 24, 20, 6], [20, 26, 9, 18], [20, 27, 31, 18]].forEach(([a, bb, c, d]) => b.line(a, bb, c, d, br));
      [[12, 12], [28, 10], [20, 6], [9, 18], [31, 18], [16, 9], [25, 8]].forEach(([x, y]) => { b.px(x, y - 1, C('#ffffff')); b.px(x + 1, y - 1, C('#ffffff')); });
      b.outline(C('#3a2818')); return b.canvas();
    }
    const blobs = [[20, 16, 11], [12, 22, 8], [28, 22, 8], [20, 25, 9], [15, 12, 6], [26, 13, 6]];
    blobs.forEach(([cx, cy, rr]) => b.disc(cx + (r() - .5) * 2, cy, rr, (x, y, dx, dy) => { const l = -dx * .6 - dy * .8 + (hsh(x, y, v) - .5) * .8; return l > .55 ? pal[2] : l > -.25 ? pal[1] : pal[0]; }));
    for (let i = 0; i < 26; i++) { const x = 8 + r() * 24 | 0, y = 6 + r() * 24 | 0; if (b.get(x, y)) b.px(x, y, i % 3 ? mul(pal[0], .85) : pal[2]); }
    if (kind === 'apple' && season !== 'winter') for (let i = 0; i < 6; i++) { const x = 10 + r() * 20 | 0, y = 12 + r() * 16 | 0; if (b.get(x, y)) b.px(x, y, C('#d8342a')); }
    b.outline(mul(pal[0], .55));
    return b.canvas();
  });
}
function bushSprite(season, v) {
  return cached(`bush|${season}|${v}`, () => {
    const b = new PB(22, 14), S = SEASON[season], pal = (S.leaf || ['#6a7a5a', '#7a8a6a', '#8a9a7a']).map(C);
    [[7, 8, 6], [14, 8, 6], [11, 6, 6]].forEach(([cx, cy, r]) => b.disc(cx, cy, r, (x, y, dx, dy) => (-dx - dy > .5 ? pal[2] : -dx - dy > -.4 ? pal[1] : pal[0]), r * .8));
    if (S.flowers.length) for (let i = 0; i < 5; i++) b.px(4 + hsh(i, v) * 14 | 0, 3 + hsh(v, i) * 8 | 0, C(S.flowers[i % S.flowers.length]));
    if (season === 'winter') for (let x = 4; x < 18; x += 2) b.px(x, 2 + (x % 4 ? 1 : 0), C('#ffffff'));
    b.outline(mul(pal[0], .55)); return b.canvas();
  });
}

// ---------- 小物 ----------
const WOOD = C('#9a6a3e'), WOODD = C('#6e4826'), WOODL = C('#b88a5a'), STONE = C('#b8b0a2'), STONED = C('#8a8276'), STONEL = C('#d4ccbe');
function propSprite(type, v = 0, night = false) {
  return cached(`prop|${type}|${v}|${night}`, () => {
    let b;
    switch (type) {
      case 'lamp': { b = new PB(12, 40); b.rect(5, 12, 2, 28, (x) => (x === 5 ? WOODD : WOOD)); b.rect(3, 38, 6, 2, WOODD); b.rect(2, 3, 8, 9, C('#2e2a26')); b.rect(3, 5, 6, 6, night ? C('#ffe08a') : C('#e8c87a')); b.rect(5, 5, 2, 6, night ? C('#fff3c0') : C('#f4dca0')); b.poly([[1, 4], [11, 4], [6, 0]], C('#3a3530')); break; }
      case 'bench': { b = new PB(30, 18); b.poly([[2, 8], [16, 1], [28, 7], [14, 14]], WOODL); b.poly([[2, 8], [14, 14], [14, 16], [2, 10]], WOOD); b.poly([[14, 14], [28, 7], [28, 9], [14, 16]], WOODD); [[4, 10], [12, 14], [26, 9]].forEach(([x, y]) => b.rect(x, y, 2, 4, WOODD)); for (let i = 0; i < 3; i++) b.line(4 + i * 4, 8 + i * 2 - 2, 17 + i * 4, 2 + i * 2 - 1, WOOD); break; }
      case 'barrel': { b = new PB(12, 14); b.disc(6, 7, 5.5, (x, y, dx) => (dx < -.5 ? WOODD : dx > .4 ? WOODD : x % 3 ? WOOD : WOODL), 6.5); [3, 10].forEach(y => b.rect(1, y, 10, 1, C('#4a4a4e'))); b.disc(6, 2, 4.5, WOODL, 1.6); break; }
      case 'crate': { b = new PB(18, 18); b.poly([[1, 5], [9, 1], [17, 5], [9, 9]], WOODL); b.poly([[1, 5], [9, 9], [9, 17], [1, 13]], WOOD); b.poly([[9, 9], [17, 5], [17, 13], [9, 17]], WOODD); b.line(1, 9, 9, 13, WOODD); b.line(9, 13, 17, 9, C('#4e3218')); break; }
      case 'hay': { b = new PB(18, 14); b.disc(9, 7, 8, (x, y, dx, dy) => (dy > .4 ? C('#c9a040') : (x + y) % 3 ? C('#e8c45a') : C('#f2d878')), 6); b.rect(2, 7, 14, 1, C('#a8802a')); break; }
      case 'well': {
        b = new PB(34, 44); const roof = C('#c4553a'), roofD = C('#9a3a28');
        b.disc(17, 34, 13, (x, y, dx, dy) => (dy > 0 ? STONED : STONE), 7); b.rect(4, 34, 27, 5, (x, y) => ((x + (y % 2) * 3) % 6 === 0 ? STONED : y > 36 ? STONED : STONE)); b.disc(17, 39, 13, STONED, 4);
        b.disc(17, 33, 9, C('#3a6a8a'), 4.5); b.disc(15, 32, 3, C('#5a92b0'), 1.2);
        b.rect(6, 10, 2, 24, WOODD); b.rect(26, 10, 2, 24, WOODD); b.rect(8, 16, 18, 1, WOOD); b.rect(16, 17, 1, 9, C('#8a7a6a')); b.rect(14, 25, 5, 4, WOOD);
        b.poly([[2, 14], [17, 2], [32, 14], [17, 18]], (x, y) => ((y + (x % 6 < 3 ? 1 : 0)) % 3 === 0 ? roofD : roof)); b.poly([[2, 14], [17, 18], [17, 20], [2, 16]], roofD); b.poly([[17, 18], [32, 14], [32, 16], [17, 20]], mul(roofD, .85));
        break;
      }
      case 'fountain': {
        b = new PB(44, 40); b.disc(22, 30, 20, (x, y, dx, dy) => (dy > .1 ? STONED : STONE), 9); b.disc(22, 29, 16, C('#4a8ab0'), 6.5); b.disc(18, 27, 5, C('#7ab8d4'), 1.5);
        b.rect(20, 12, 5, 16, (x) => (x < 22 ? STONEL : STONED)); b.disc(22, 13, 8, STONE, 3); b.disc(22, 12, 6, C('#5a9ac0'), 2);
        for (let i = 0; i < 5; i++) { b.px(22 - 3 + i, 8 - (i % 2), C('#cfe8f4')); b.px(17 + i * 2, 15 + (i % 2), C('#cfe8f4')); } break;
      }
      case 'cart': {
        b = new PB(34, 26); b.poly([[2, 12], [18, 4], [32, 11], [16, 19]], WOOD); b.poly([[2, 12], [16, 19], [16, 22], [2, 15]], WOODD); b.poly([[16, 19], [32, 11], [32, 14], [16, 22]], C('#5a3a1c'));
        b.disc(10, 12, 5, C('#c9a040'), 3); b.disc(20, 9, 5, C('#7a9a4a'), 3); b.disc(17, 12, 4, C('#e0d0a0'), 3);
        [[6, 18], [24, 18]].forEach(([x, y]) => { b.disc(x, y, 4.5, WOODD, 4.5); b.disc(x, y, 2.5, WOOD, 2.5); b.px(x, y, C('#3a2a1a')); }); b.line(32, 12, 34, 16, WOODD); break;
      }
      case 'stall': {
        const cols = [['#c8402a', '#f4ecd8'], ['#2a6ab0', '#f4ecd8'], ['#d8a030', '#f4ecd8'], ['#3a8a4a', '#f4ecd8']][v % 4].map(C);
        b = new PB(44, 40); b.rect(4, 14, 2, 22, WOODD); b.rect(38, 14, 2, 22, WOODD);
        b.poly([[2, 26], [22, 18], [42, 26], [22, 34]], WOODL); b.poly([[2, 26], [22, 34], [22, 38], [2, 30]], WOOD); b.poly([[22, 34], [42, 26], [42, 30], [22, 38]], WOODD);
        const goods = [['#d8342a', '#e8a23a', '#7ab04a'], ['#e8d8b0', '#c8a060', '#8a6a3a'], ['#6a4aa0', '#e8e0d0', '#c84a4a'], ['#e8c45a', '#a0602a', '#f0e8d0']][v % 4].map(C);
        for (let i = 0; i < 9; i++) b.disc(10 + (i % 5) * 6, 24 + (i / 5 | 0) * 3 + (i % 2), 2, goods[i % 3]);
        b.poly([[0, 14], [22, 4], [44, 14], [22, 22]], (x, y) => (Math.floor((x - y * 2 + 200) / 6) % 2 ? cols[0] : cols[1]));
        b.poly([[0, 14], [22, 22], [22, 25], [0, 17]], (x) => (Math.floor(x / 4) % 2 ? cols[0] : mul(cols[1], .9))); b.poly([[22, 22], [44, 14], [44, 17], [22, 25]], (x) => (Math.floor(x / 4) % 2 ? mul(cols[0], .8) : mul(cols[1], .8)));
        break;
      }
      case 'flowerbed': {
        b = new PB(34, 22); b.poly([[1, 10], [17, 2], [33, 10], [17, 18]], C('#6a4a2a')); b.poly([[1, 10], [17, 18], [17, 21], [1, 13]], WOOD); b.poly([[17, 18], [33, 10], [33, 13], [17, 21]], WOODD);
        const fl = SEASON[seasonOf()].flowers.length ? SEASON[seasonOf()].flowers : ['#9a8a6a'];
        for (let i = 0; i < 26; i++) { const x = 5 + hsh(i, v) * 24 | 0, y = 5 + hsh(v, i) * 10 | 0; if (Math.abs(x - 17) / 16 + Math.abs(y - 10) / 8 < 0.9) { b.px(x, y + 1, C('#4a8a3a')); b.px(x, y, C(fl[i % fl.length])); } }
        break;
      }
      case 'sign': { b = new PB(24, 30); b.rect(11, 8, 2, 22, WOODD); b.poly([[2, 6], [18, 6], [22, 10], [18, 14], [2, 14]], WOODL); b.rect(4, 9, 12, 1, WOODD); b.rect(4, 11, 9, 1, WOODD); break; }
      case 'banner': { const col = [C('#2a5ab0'), C('#c4262a'), C('#e0b030'), C('#3a8a4a'), C('#7a3a9a')][v % 5]; b = new PB(16, 44); b.rect(2, 2, 2, 42, WOODD); b.px(2, 1, C('#e0b84a')); b.poly([[4, 4], [15, 4], [15, 22], [9, 18], [4, 22]], col); b.rect(5, 6, 9, 1, mul(col, 1.3)); b.rect(8, 9, 3, 6, C('#f2e8c8')); break; }
      case 'fence': { b = new PB(34, 20); for (let i = 0; i < 4; i++) b.rect(2 + i * 9, 5 + i * 4 - 4, 2, 12, WOODD); b.line(1, 6, 32, 18 - 4, WOOD); b.line(1, 10, 32, 22 - 4, WOOD); break; }
      case 'pier': { b = new PB(64, 36); b.poly([[0, 16], [32, 0], [64, 16], [32, 32]], (x, y) => ((x - 2 * y + 300) % 8 < 1 ? WOODD : WOODL)); b.poly([[0, 16], [32, 32], [32, 35], [0, 19]], WOODD); [[4, 18], [30, 33], [60, 19]].forEach(([x, y]) => b.rect(x, y, 2, 3, C('#4e3218'))); break; }
      case 'boat': { b = new PB(36, 20); b.poly([[2, 10], [18, 4], [34, 10], [18, 16]], C('#7a4e2a')); b.poly([[5, 10], [18, 6], [31, 10], [18, 14]], C('#a07040')); b.line(10, 10, 24, 10, WOODD); break; }
      case 'reeds': { b = new PB(14, 16); for (let i = 0; i < 6; i++) { const x = 2 + i * 2; b.line(x, 15, x + (i % 2 ? 1 : -1), 4 + (i % 3), C('#5a7a3a')); b.px(x + (i % 2 ? 1 : -1), 3 + (i % 3), C('#7a5a3a')); } break; }
      case 'washing': { b = new PB(40, 30); b.rect(2, 4, 2, 26, WOODD); b.rect(36, 4, 2, 26, WOODD); b.line(3, 6, 37, 8, C('#8a7a6a')); [['#e8e0d0', 6], ['#6a8ac8', 14], ['#c86a5a', 22], ['#e8d8a0', 29]].forEach(([c, x]) => b.rect(x, 7 + (x > 20 ? 1 : 0), 6, 9, C(c))); break; }
    }
    b.outline(C('#3a2818'));
    return b.canvas();
  });
}

// ---------- 建物 ----------
// 斜め見下ろしの箱：幅 w（x方向のタイル数）・奥行 d（y方向）・壁の高さ h（画素）・z（持ち上げ）
const ROOFS = { red: ['#c0503a', '#9c3c2a', '#d8704e'], slate: ['#56627c', '#424c64', '#72809a'], thatch: ['#a88446', '#866632', '#c4a462'], brown: ['#92583a', '#724428', '#ae7450'], green: ['#4a8070', '#3a665a', '#689a8a'], lead: ['#767c84', '#5e646a', '#969ca2'], terra: ['#d0683a', '#ac502a', '#e48a58'], terra2: ['#c25a36', '#9e4428', '#da7a50'] };
const WALLS = { timber: ['#efe2c2', '#56361e'], plaster: ['#eadcbc', '#b0926a'], stone: ['#c4baa6', '#968c7a'], brick: ['#b8624a', '#86402e'], white: ['#f2ede2', '#9a8a6a'], ochre: ['#e4b47a', '#a8784a'], pink: ['#e6b0a0', '#a87060'], sand: ['#dcc896', '#a8925e'], yellow: ['#ecd48a', '#b09a52'], byz: ['#d6c8aa', '#a04a34'], blue: ['#c4ccd4', '#808a96'] };
const SHUT = ['#4a7a4a', '#3a5a8a', '#8a3a2a', '#6a4a2a', '#4a6a7a'];
function isoP(x, y, z = 0) { return [(x - y) * 16, (x + y) * 8 - z]; }
const SIGN_ICON = {
  bread: ['..###..', '.#####.', '#######', '#.#.#.#', '.#####.'], anvil: ['#######', '.#####.', '...#...', '..###..', '.#####.'],
  mug: ['#####..', '#####.#', '#####.#', '#####..', '.###...'], mortar: ['.....#.', '....#..', '#######', '.#####.', '..###..'],
  book: ['######.', '#....##', '#....##', '#....##', '######.'], shoe: ['.#####.', '##...##', '#.....#', '#.....#', '#.....#'],
  tub: ['.#.#.#.', '#######', '#######', '.#####.', '.#...#.'], bed: ['#......', '#######', '#######', '#.....#', '.......'], cross: ['...#...', '.#####.', '...#...', '...#...', '...#...'],
};
function paintBox(b, ox, oy, o) {
  const z0 = o.z || 0;
  const P = (x, y, z) => { const p = isoP(o.x + x, o.y + y, z + z0); return [p[0] + ox, p[1] + oy]; };
  const W = WALLS[o.wall] || WALLS.timber, wall = C(o.wallC || W[0]), beam = C(W[1]), wallR = mul(wall, .8);
  const glass = C('#4e7aa6'), glassL = C('#9ac0dc'), frame = C('#43291a'), shut = o.shut ? C(o.shut) : null;
  const h = o.h, w = o.w, d = o.d, gH = o.ground === undefined ? 16 : o.ground, FL = 14;
  const dside = o.doorSide || 'L';
  const stoneLike = ['stone', 'brick', 'byz'].includes(o.wall);
  const flowers = SEASON[seasonOf()].flowers;
  const face = (u, v, side) => {
    const q = Math.floor(u / 2), sx = q % 16, tile = Math.floor(q / 16);
    // 壁の地
    if (stoneLike) {
      if (v < 3) return mul(wall, .7);
      const row = Math.floor(v / 4), off = row % 2 ? 3 : 0;
      if (o.wall === 'byz' && row % 4 === 2) return (v % 4 === 0) ? mul(beam, .8) : beam;
      if (v % 4 === 0 || (q + off) % 6 === 0) return mul(wall, .86);
      if (hsh(q >> 1, row, 7) < .06) return mul(wall, .94);
    } else {
      if (v < 4) return v === 3 ? STONED : ((q + (v % 2) * 2) % 4 === 0 ? STONED : STONE);
      if (o.wall === 'timber' && !o.tall) {
        const fl = v < gH ? 0 : 1 + Math.floor((v - gH) / FL), f0 = fl === 0 ? 4 : gH + (fl - 1) * FL, f1 = fl === 0 ? gH : Math.min(h, f0 + FL);
        if (v >= h - 2 || v === gH || v === gH - 1 || (fl > 0 && v === f0) || sx === 0) return beam;
        if (fl > 0 && v > f0 && v < f1 - 1 && tile % 2 === 0) { const t = (v - f0) / (f1 - f0); if (Math.abs((sx - 1) - t * 6) < .7 && sx <= 7 && !(sx >= 4 && sx <= 11 && v > f0 + 3)) return beam; }
      }
      if (hsh(q, v, 3) < .025) return mul(wall, .93);
      if (o.ivy && u < 40 + (hsh(v >> 2, 1, 1) * 30) && hsh(q, v >> 1, 9) < .55 && v > 4) return C(hsh(q, v, 2) < .5 ? '#4a7a3a' : '#5e9a48');
      if (o.quoin && (sx === 0 || sx === 1) && Math.floor(v / 5) % 2 === 0 && v > 3) return C('#d8cfbc');
    }
    const nd0 = o.door && side === dside && o.doorU !== undefined && Math.abs(q - o.doorU) < (o.bigDoor ? 9 : 6);
    // 柱形（豪華な建物）
    if (o.grand && !nd0 && v > 3) { const pq = (u + 2) % 64; if (pq < 6) { const k = [1.2, 1.14, 1.12, 1.06, .9, .66][pq]; return (v % 6 === 0 && pq < 5) ? mul(wall, k * .9) : mul(wall, k); } }
    // 金の帯・軒の飾り
    if (o.goldTrim && (v === h - 4 || v === h - 5)) return v === h - 4 ? C('#e0b84a') : C('#a8822a');
    if (o.grand && v === h - 2) return (q % 3 === 0) ? mul(wall, .7) : mul(wall, 1.12);
    // 階の境の帯（石・漆喰）
    if (o.wall !== 'timber' && !o.tall && !o.arcade && gH > 8 && h > gH + 8) { if (v === gH) return mul(wall, 1.12); if (v === gH - 1) return mul(wall, .78); }
    // 大扉の石の枠
    if (o.bigDoor && side === dside && o.doorU !== undefined) { const dq = Math.abs(q - o.doorU); if (dq <= 8 && v < 25 && !(dq <= 6 && v < 22) && (dq >= 7 || v >= 22)) return (v + dq) % 3 === 0 ? C('#b8ae9a') : C('#ddd4c0'); }
    // 垂れ幕
    if (o.banners && side === dside && !nd0 && v > gH + 2 && v < h - 5 && sx >= 12 && sx <= 14 && tile % 2 === 1) { const bc = C(o.banners[(tile >> 1) % o.banners.length]); if (v < gH + 5 && sx !== 13) return null; if (v >= h - 7) return C('#e0b84a'); return (v === Math.floor((gH + h) / 2) && sx === 13) ? C('#f0d870') : (sx === 12 ? mul(bc, .8) : bc); }
    // 1階のアーケード
    if (o.arcade && v < gH + 4 && v > 2) {
      const cx = Math.abs(sx - 7.5), top = gH + 2 - Math.max(0, (cx * cx) / 9);
      if (cx < 5.5 && v < top) return v < 6 ? C('#5a4a3a') : C('#4a3a2c');
      if (cx < 6.5 && v < top + 1.2) return mul(wall, .8);
    }
    const nearDoor = o.door && side === dside && o.doorU !== undefined && Math.abs(q - o.doorU) < 9;
    // 扉
    if (o.door && side === dside && o.doorU !== undefined && Math.abs(q - o.doorU) <= (o.bigDoor ? 6 : 4) && v < (o.bigDoor ? 22 : 15)) {
      const dq = q - o.doorU, hw = o.bigDoor ? 6 : 4, dh = o.bigDoor ? 22 : 15;
      if (Math.abs(dq) === hw || v === dh - 1 || (o.bigDoor && v >= dh - 4 && Math.abs(dq) >= hw - (dh - v))) return C('#3e2614');
      if (v === 7 && dq === 2) return C('#e0b84a');
      if (o.openFront) return C('#2a1a10');
      return dq === 0 ? C('#4e321c') : C(dq % 2 ? '#86562e' : '#764a26');
    }
    if (o.win === false) return null;
    // 窓
    if (o.tall) {
      const wv0 = 7, wv1 = h - 6;
      if (!nearDoor && v >= wv0 && v <= wv1 && sx >= 5 && sx <= 10) {
        if (v > wv1 - 4) { const k = v - (wv1 - 4); if (Math.abs(sx - 7.5) > 2.6 - k * .75) return stoneLike ? mul(wall, .7) : frame; }
        if (v === Math.floor((wv0 + wv1) / 2) && !o.stained) return frame;
        if (sx === 5 || sx === 10 || v === wv0) return frame;
        if (o.stained) return [C('#c43a3a'), C('#3a6ac4'), C('#e8c040'), C('#3a9a5a')][(Math.floor(v / 3) + Math.floor(sx / 2)) % 4];
        return sx === 7 ? frame : glass;
      }
      return null;
    }
    // 1階：店の窓 or 小窓
    if (!nearDoor && v < gH && !o.arcade) {
      if (o.shop && sx >= 3 && sx <= 12 && v >= 4 && v <= 11) { if (sx === 3 || sx === 12 || v === 4 || v === 11) return frame; return v > 8 ? C(['#c8a050', '#a85a3a', '#e8d8a8', '#7a9a4a'][(sx + tile) % 4]) : C('#3a2a1e'); }
      if (!o.shop && (tile % 2 === 1 || w * 16 < 40) && sx >= 6 && sx <= 9 && v >= 6 && v <= 11) { if (sx === 6 || sx === 9 || v === 6 || v === 11) return frame; return glass; }
    }
    // 上の階の窓
    if (v >= gH) {
      const fl = Math.floor((v - gH) / FL), f0 = gH + fl * FL, wv0 = f0 + 3, wv1 = f0 + 10;
      if (wv1 < h - 2 && (o.winEvery ? tile % o.winEvery === 0 : true)) {
        if (sx >= 5 && sx <= 10 && v >= wv0 && v <= wv1) {
          if (o.arched && v >= wv1 - 1 && (sx === 5 || sx === 10)) return stoneLike ? mul(wall, .82) : wall;
          if (sx === 5 || sx === 10 || v === wv0 || v === wv1) return frame;
          if (sx === 7 || sx === 8 && false) return frame;
          return v > wv1 - 3 && sx === 6 ? glassL : glass;
        }
        if (shut && v >= wv0 && v <= wv1 && (sx === 3 || sx === 4 || sx === 11 || sx === 12)) return (v - wv0) % 3 === 0 ? mul(shut, .75) : shut;
        if (o.flowers && flowers.length && v === wv0 - 1 && sx >= 4 && sx <= 11) return C(flowers[(sx + tile + fl) % flowers.length]);
        if (o.flowers && v === wv0 - 2 && sx >= 4 && sx <= 11) return C('#6a4024');
        if (!o.flowers && o.wall !== 'timber' && v === wv0 - 1 && sx >= 4 && sx <= 11) return C('#e2dac8');
        if (o.wall !== 'timber' && v === wv1 + 1 && sx >= 5 && sx <= 10) return mul(wall, .8);
      }
    }
    return null;
  };
  const eave = !(o.crenel || o.roofH === 0) && !o.tower;
  const warm = [C('#ffd27a'), C('#ffe9a8')];
  const fin = (c, u, v) => {
    if (o.night && (c === glass || c === glassL) && hsh(Math.floor(u / 32), Math.floor(v / 14), 5 + (o.x | 0)) < .6) c = warm[c === glassL ? 1 : 0];
    if (v < 6 && z0 === 0) c = mul(c, .8 + v * .035); else if (eave && v >= h - 3) c = mul(c, .8);
    return c;
  };
  // 左面
  for (let u = 0; u < w * 32; u++) for (let v = 0; v < h; v++) {
    const pp = isoP(o.x + u / 32, o.y + d), px = ox + pp[0], py = oy + pp[1] - v - z0;
    b.px(Math.round(px), Math.round(py), fin(face(u, v, 'L') || wall, u, v));
  }
  // 右面
  for (let u = 0; u < d * 32; u++) for (let v = 0; v < h; v++) {
    const pp = isoP(o.x + w, o.y + d - u / 32), px = ox + pp[0], py = oy + pp[1] - v - z0;
    const c = face(dside === 'R' ? u : u + 7, v, 'R'); b.px(Math.round(px), Math.round(py), c ? mul(fin(c, u + 999, v), .8) : fin(wallR, u, v));
  }
  for (let v = 0; v < h; v++) { const p = P(w, d, v); b.px(p[0], p[1], mul(wall, .62)); }
  if (o.jettyShadow) for (let u = 0; u < w * 32; u++) { const pp = isoP(o.x + u / 32, o.y + d), px = ox + pp[0], py = oy + pp[1] - z0; b.px(Math.round(px), Math.round(py) + 1, C('#3a2818')); }
  // 壁の付け物（看板・日よけ）
  const faceXY = (u, v, side) => { const pp = side === 'L' ? isoP(o.x + u / 32, o.y + d) : isoP(o.x + w, o.y + d - u / 32); return [ox + pp[0], oy + pp[1] - v - z0]; };
  if (o.awning) {
    const A = o.awning.map(C), side = dside, len = (side === 'L' ? w : d) * 32, u0 = 6, u1 = len - 6, out = side === 'L' ? [-5, 3] : [5, 3];
    for (let u = u0; u < u1; u++) for (let k = 0; k < 7; k++) { const [x, y] = faceXY(u, gH + 2, side); const t = k / 6; b.px(Math.round(x + out[0] * t), Math.round(y + out[1] * t + k * .6), Math.floor(u / 6) % 2 ? A[0] : A[1]); }
    for (let u = u0; u < u1; u += 2) { const [x, y] = faceXY(u, gH + 2, side); b.px(Math.round(x + out[0]), Math.round(y + out[1] + 5), Math.floor(u / 6) % 2 ? mul(A[0], .7) : mul(A[1], .7)); }
  }
  if (o.door && o.doorU !== undefined && (o.bigDoor || o.shop || o.sign || o.lantern)) {
    [-1, 1].forEach(sgn => { if (!o.bigDoor && sgn > 0) return; const u = (o.doorU + sgn * (o.bigDoor ? 10 : 7)) * 2, [x, y] = faceXY(u, o.bigDoor ? 20 : 13, dside), X0 = Math.round(x), Y0 = Math.round(y);
      b.px(X0, Y0, C('#2a1a10')); b.px(X0, Y0 + 1, C('#2a1a10')); b.rect(X0 - 1, Y0 + 2, 3, 4, C('#2a2420')); b.px(X0, Y0 + 3, o.night ? C('#ffe08a') : C('#e8c060')); b.px(X0, Y0 + 4, o.night ? C('#ffd060') : C('#c89a40')); });
  }
  if (o.sign) {
    const side = dside, u = ((o.doorU || 8) + 12) * 2, [x, y] = faceXY(u, gH + 6, side), dx = side === 'L' ? -1 : 1;
    for (let i = 0; i < 6; i++) b.px(Math.round(x + dx * i), Math.round(y + (side === 'L' ? i / 2 : i / 2)), C('#2a1a10'));
    const sx = Math.round(x + dx * 5) - 4, sy = Math.round(y + 4);
    b.rect(sx, sy, 9, 8, C('#e8d6a8')); b.rect(sx, sy, 9, 1, C('#5a3a1e')); b.rect(sx, sy + 7, 9, 1, C('#5a3a1e')); b.rect(sx, sy, 1, 8, C('#5a3a1e')); b.rect(sx + 8, sy, 1, 8, C('#5a3a1e'));
    const ic = SIGN_ICON[o.sign] || SIGN_ICON.cross, col = C(o.signC || '#7a3a1a');
    ic.forEach((row, j) => row.split('').forEach((ch, i) => { if (ch === '#') b.px(sx + 1 + i, sy + 2 + j, col); }));
  }
  // 屋根
  const R = ROOFS[o.roof] || ROOFS.red, r0 = C(R[0]), r1 = C(R[1]), r2 = C(R[2]);
  const rh = o.roofH === undefined ? 16 + Math.min(w, d) * 4 : o.roofH, ov = .22;
  const tex = (x, y, base) => {
    if (o.roof === 'terra' || o.roof === 'terra2') { const t = (x + Math.floor(y / 5)) % 3; return t === 0 ? r1 : (y % 5 === 0 ? mul(r0, .9) : base); }
    if (o.roof === 'slate' || o.roof === 'lead') { const t = (y - Math.floor(x / 2) + 400) % 3; return t === 0 ? r1 : ((x >> 2) + (y >> 2)) % 7 === 0 ? r2 : base; }
    if (o.roof === 'thatch') { return (x + y * 3) % 5 === 0 ? r1 : (hsh(x, y, 4) < .15 ? r2 : base); }
    const t = (y - Math.floor(x / 2) + 400) % 4; const k = Math.floor((x + Math.floor(y / 4) * 3) / 3); return t === 0 ? r1 : k % 5 === 0 ? r2 : base;
  };
  if (o.crenel || rh === 0) {
    b.poly([P(0, 0, h), P(w, 0, h), P(w, d, h), P(0, d, h)], (x, y) => ((x + y * 2) % 7 === 0 ? mul(C(o.flat || '#8a8478'), .9) : C(o.flat || '#8a8478')));
    if (o.crenel) { for (let i = 0; i < w * 2; i++) if (i % 2 === 0) { const p = P(i / 2 + .25, d, h); b.rect(p[0] - 3, p[1] - 4, 7, 4, mul(wall, .95)); } for (let i = 0; i < d * 2; i++) if (i % 2 === 0) { const p = P(w, d - i / 2 - .25, h); b.rect(p[0] - 3, p[1] - 4, 7, 4, mul(wall, .8)); } }
  } else if (o.ridge === 'y') {
    const xm = w / 2;
    b.poly([P(-ov, -ov, h), P(xm, -ov, h + rh), P(xm, d + ov, h + rh), P(-ov, d + ov, h)], (x, y) => ((y + Math.floor(x / 4)) % 4 === 0 ? mul(r1, .85) : r1));
    if (o.stepGable) { for (let s = 0; s < 5; s++) { const a = P(xm - (w / 2) * (1 - s / 5), d, h + rh * s / 5), c2 = P(xm + (w / 2) * (1 - s / 5), d, h + rh * s / 5); b.poly([a, c2, P(xm + (w / 2) * (1 - s / 5), d, h + rh * (s + 1) / 5), P(xm - (w / 2) * (1 - s / 5), d, h + rh * (s + 1) / 5)], (x, y) => ((y % 4 === 0) ? mul(wall, .86) : wall)); } }
    else b.poly([P(0, d, h), P(w, d, h), P(xm, d, h + rh)], (x) => (stoneLike ? wall : (x % 8 < 1 && o.wall === 'timber' ? beam : wall)));
    if (o.rose) { const c = P(xm, d, h + rh * .4); b.disc(c[0], c[1], 4, (x, y) => [C('#c43a3a'), C('#3a6ac4'), C('#e8c040')][(x + y) % 3]); b.disc(c[0], c[1], 1.5, C('#f4e8c0')); }
    else if (rh > 12) { const c = P(xm, d, h + rh * .3); b.rect(c[0] - 2, c[1] - 3, 4, 5, frame); b.rect(c[0] - 1, c[1] - 2, 2, 3, glass); }
    b.poly([P(xm, -ov, h + rh), P(w + ov, -ov, h), P(w + ov, d + ov, h), P(xm, d + ov, h + rh)], (x, y) => tex(x, y, r0));
    b.line(...P(xm, -ov, h + rh), ...P(xm, d + ov, h + rh), r2);
    b.line(...P(xm, d + ov, h + rh), ...P(w + ov, d + ov, h), mul(r1, .7)); b.line(...P(w + ov, d + ov, h), ...P(w + ov, -ov, h), mul(r1, .7));
    if (seasonOf() === 'winter') for (let i = 0; i < d * 32; i += 2) { const p = P(xm + .05, i / 32 - ov, h + rh); b.px(p[0], p[1] + 1, C('#ffffff')); b.px(p[0] + 1, p[1] + 2, C('#eef2f4')); }
  } else {
    const ym = d / 2;
    b.poly([P(-ov, -ov, h), P(w + ov, -ov, h), P(w + ov, ym, h + rh), P(-ov, ym, h + rh)], (x, y) => ((y + Math.floor(x / 4)) % 4 === 0 ? mul(r1, .85) : r1));
    b.poly([P(w, 0, h), P(w, d, h), P(w, ym, h + rh)], (x) => mul(stoneLike ? wall : (x % 8 < 1 && o.wall === 'timber' ? beam : wall), .82));
    if (o.rose) { const c = P(w, ym, h + rh * .4); b.disc(c[0], c[1], 4, (x, y) => [C('#c43a3a'), C('#3a6ac4'), C('#e8c040')][(x + y) % 3]); b.disc(c[0], c[1], 1.5, C('#f4e8c0')); }
    b.poly([P(-ov, ym, h + rh), P(w + ov, ym, h + rh), P(w + ov, d + ov, h), P(-ov, d + ov, h)], (x, y) => tex(x, y, r0));
    b.line(...P(-ov, ym, h + rh), ...P(w + ov, ym, h + rh), r2);
    b.line(...P(-ov, d + ov, h), ...P(w + ov, d + ov, h), mul(r1, .7)); b.line(...P(-ov, ym, h + rh), ...P(-ov, d + ov, h), mul(r1, .7));
    if (o.dormer && rh > 14) for (let i = .5; i < w; i += 1.5) { const c = P(i + .2, ym + d * .3, h + rh * .45); b.rect(c[0] - 3, c[1] - 6, 7, 7, wall); b.rect(c[0] - 2, c[1] - 4, 5, 4, glass); b.rect(c[0], c[1] - 4, 1, 4, frame); b.poly([[c[0] - 4, c[1] - 6], [c[0] + .5, c[1] - 10], [c[0] + 5, c[1] - 6]], r1); }
    if (seasonOf() === 'winter') for (let i = 0; i < w * 32; i += 2) { const p = P(i / 32 - ov, ym + .05, h + rh); b.px(p[0], p[1] + 1, C('#ffffff')); b.px(p[0], p[1] + 2, C('#f2f6f8')); }
  }
  if (o.grand) {
    const pin = (x, y, z, tall) => { const p = P(x, y, z); b.rect(p[0] - 1, p[1] - 5, 3, 5, (xx) => (xx < p[0] ? STONEL : STONE)); b.poly([[p[0] - 2, p[1] - 5], [p[0] + .5, p[1] - 5 - tall], [p[0] + 3, p[1] - 5]], (xx) => (xx < p[0] ? STONEL : STONED)); b.px(p[0], p[1] - 6 - tall, C('#e0b84a')); };
    for (let i = 0; i <= w * 2; i += 2) pin(Math.min(w, i / 2) + (i === 0 ? .05 : 0), d, h, 7);
    for (let i = 2; i <= d * 2; i += 2) pin(w, d - Math.min(d, i / 2), h, 7);
    if (!(o.crenel || rh === 0)) { const a = o.ridge === 'y' ? [P(w / 2, -ov, h + rh), P(w / 2, d + ov, h + rh)] : [P(-ov, d / 2, h + rh), P(w + ov, d / 2, h + rh)]; const n = Math.max(1, Math.round(Math.hypot(a[1][0] - a[0][0], a[1][1] - a[0][1]) / 3)); for (let i = 0; i <= n; i++) { const x = Math.round(a[0][0] + (a[1][0] - a[0][0]) * i / n), y = Math.round(a[0][1] + (a[1][1] - a[0][1]) * i / n); b.px(x, y - 1, C('#e0b84a')); if (i % 2 === 0) b.px(x, y - 2, C('#f4d878')); } }
  }
  if (o.rose && !(o.crenel || rh === 0)) { const t = o.ridge === 'y' ? P(w / 2, d + ov, h + rh) : P(w + ov, d / 2, h + rh); b.rect(t[0], t[1] - 9, 1, 9, C('#e0b84a')); b.rect(t[0] - 2, t[1] - 7, 5, 1, C('#e0b84a')); }
  if (o.dome) {
    const c = P(w / 2, d / 2, h + (o.drum || 0)), r = o.dome, D = C(o.domeC || '#c0603a'), DL = mul(D, 1.18), DD = mul(D, .72);
    if (o.drum) { b.rect(c[0] - r + 1, c[1], 2 * r - 2, o.drum, (x) => (x < c[0] ? mul(wall, 1.04) : mul(wall, .82))); for (let i = -r + 4; i < r - 3; i += 5) b.rect(c[0] + i, c[1] + 3, 2, o.drum - 6, frame); }
    b.disc(c[0], c[1], r, (x, y, dx, dy) => (dy > 0 ? null : (Math.abs(dx * 6 % 2 - 1) < .18 ? DD : dx < -.2 ? DL : dx > .45 ? DD : D)), r * .95);
    b.rect(c[0] - 1, c[1] - r - 6, 3, 6, C('#e8e0d0')); b.rect(c[0], c[1] - r - 9, 1, 3, C('#e0b84a'));
  }
  if (o.chimney) { const p = P(w * .72, o.ridge === 'y' ? d * .28 : d * .28, h + rh * .68); (b.chims = b.chims || []).push([p[0], p[1] - 10, o.bigSmoke ? 1 : 0]); b.rect(p[0] - 2, p[1] - 9, 5, 10, (x) => (x < p[0] ? C('#966650') : C('#764836'))); b.rect(p[0] - 3, p[1] - 10, 7, 2, C('#563826')); }
}
function towerPaint(b, ox, oy, o) {
  // 四角い塔＋尖った屋根
  paintBox(b, ox, oy, Object.assign({ roofH: 0, win: true, tall: true, crenel: !o.spire }, o));
  if (o.spire) {
    const P = (x, y, z) => { const p = isoP(o.x + x, o.y + y, z); return [p[0] + ox, p[1] + oy]; };
    const R = ROOFS[o.roof || 'slate'], top = P(o.w / 2, o.d / 2, o.h + o.spire);
    b.poly([P(-.1, o.d + .1, o.h), P(o.w + .1, o.d + .1, o.h), top], (x, y) => ((x + y) % 4 === 0 ? C(R[1]) : C(R[0])));
    b.poly([P(o.w + .1, o.d + .1, o.h), P(o.w + .1, -.1, o.h), top], (x, y) => ((x + y) % 4 === 0 ? mul(C(R[1]), .8) : C(R[1])));
    b.rect(top[0], top[1] - 6, 1, 6, C('#e0b84a')); b.rect(top[0] - 2, top[1] - 4, 5, 1, C('#e0b84a'));
  }
  if (o.clock) { const p = P2(o, ox, oy, o.w / 2, o.d, o.h - 22); b.disc(p[0], p[1], 5, C('#e8dcc0')); b.disc(p[0], p[1], 5, (x, y, dx, dy) => (dx * dx + dy * dy > .7 ? C('#c8a040') : null)); b.line(p[0], p[1], p[0], p[1] - 3, C('#2a1a10')); b.line(p[0], p[1], p[0] + 2, p[1] + 1, C('#2a1a10')); }
  if (o.flag) { const top = P2(o, ox, oy, o.w / 2, o.d / 2, o.h + (o.spire || 4)); const y0 = top[1] - (o.spire ? 6 : 0); b.rect(top[0], y0 - 14, 1, 14, C('#3a2a1a')); const fc = C(o.flag), fd = mul(fc, .75); for (let i = 0; i < 11; i++) for (let j = 0; j < 6; j++) { const yy = y0 - 14 + j + Math.round(Math.sin(i / 2.2) * 1.2); b.px(top[0] + 1 + i, yy, (i + j) % 5 === 0 ? fd : (j === 2 && i > 3 && i < 7 ? C('#f0d870') : fc)); } }
  if (o.bell) { const p = P2(o, ox, oy, o.w / 2, o.d, o.h - 10); b.rect(p[0] - 3, p[1] - 6, 6, 7, C('#2a2420')); b.disc(p[0], p[1] - 2, 2.2, C('#d8a83a'), 3); }
}
function P2(o, ox, oy, x, y, z) { const p = isoP(o.x + x, o.y + y, z); return [p[0] + ox, p[1] + oy]; }

// 建物一式を1枚の絵に
function buildingSprite(spec, night) {
  return cached('bld|' + spec.key + '|' + (night ? 1 : 0) + '|' + seasonOf(), () => {
    const parts = spec.parts;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    parts.forEach(p => { [[0, 0], [p.w, 0], [0, p.d], [p.w, p.d]].forEach(([a, c]) => { const q = isoP(p.x + a, p.y + c); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); y0 = Math.min(y0, q[1] - (p.z || 0) - p.h - (p.roofH === undefined ? 40 : p.roofH) - (p.spire || 0) - (p.dome ? p.dome + (p.drum || 0) + 12 : 0) - 20); }); });
    const ox = -x0 + 10, oy = -y0 + 4, b = new PB(Math.ceil(x1 - x0 + 20), Math.ceil(y1 - y0 + 10));
    parts.slice().sort((a, c) => (a.x + a.w / 2 + a.y + a.d / 2) - (c.x + c.w / 2 + c.y + c.d / 2)).forEach(p => { const q = Object.assign({ night }, p); if (p.tower) towerPaint(b, ox, oy, q); else paintBox(b, ox, oy, q); });
    (spec.extras || []).forEach(e => e(b, ox, oy, night));
    b.outline(C('#3a2818'));
    return { c: b.canvas(), ox, oy, chims: b.chims || [] };
  });
}

// ---------- アイコン（左の列のボタン） ----------
function iconCanvas(kind) {
  return cached('icon|' + kind, () => {
    const b = new PB(24, 24), k = kind;
    const brown = C('#7a4a2a'), cream = C('#f4ead2'), red = C('#d0483a'), gold = C('#e8b83a'), blue = C('#3a6ab0'), dark = C('#3a2818'), green = C('#4a9a4a');
    if (k === 'lab') { b.rect(3, 14, 18, 7, brown); b.rect(4, 6, 8, 9, cream); b.rect(12, 6, 8, 9, mul(cream, .92)); b.rect(11, 6, 2, 9, brown); b.line(17, 2, 20, 12, dark); b.px(16, 2, C('#ffffff')); b.rect(5, 8, 5, 1, C('#8a7a6a')); b.rect(5, 10, 4, 1, C('#8a7a6a')); }
    if (k === 'papers') { b.rect(5, 3, 13, 17, cream); b.rect(7, 6, 9, 1, C('#8a7a6a')); b.rect(7, 9, 9, 1, C('#8a7a6a')); b.rect(7, 12, 6, 1, C('#8a7a6a')); b.disc(15, 18, 4, red); b.rect(14, 20, 2, 4, red); }
    if (k === 'people') { b.disc(8, 8, 4, C('#f2c9a0')); b.rect(4, 4, 8, 3, C('#5a3a22')); b.rect(3, 13, 10, 8, blue); b.disc(17, 9, 3.5, C('#e8b88c')); b.rect(13, 5, 8, 3, C('#26232a')); b.rect(13, 14, 9, 7, C('#efe9da')); }
    if (k === 'status') { b.poly([[12, 2], [15, 9], [22, 9], [16, 13], [18, 21], [12, 16], [6, 21], [8, 13], [2, 9], [9, 9]], gold); b.rect(11, 8, 2, 5, mul(gold, 1.2)); }
    if (k === 'safety') { b.poly([[4, 4], [20, 4], [20, 12], [12, 22], [4, 12]], C('#a9aeb6')); b.poly([[6, 6], [18, 6], [18, 12], [12, 19], [6, 12]], C('#ecebe6')); b.rect(11, 7, 2, 10, red); b.rect(8, 10, 8, 2, red); }
    if (k === 'goal') { b.rect(5, 3, 2, 19, brown); b.poly([[7, 4], [20, 4], [16, 8], [20, 12], [7, 12]], red); }
    if (k === 'log') { b.rect(4, 4, 16, 16, C('#8a5a30')); b.rect(6, 5, 12, 14, cream); b.rect(8, 8, 8, 1, C('#8a7a6a')); b.rect(8, 11, 8, 1, C('#8a7a6a')); b.rect(8, 14, 5, 1, C('#8a7a6a')); }
    if (k === 'map') { b.poly([[2, 5], [8, 3], [16, 5], [22, 3], [22, 19], [16, 21], [8, 19], [2, 21]], C('#e8d8a8')); b.line(8, 3, 8, 19, C('#b8a070')); b.line(16, 5, 16, 21, C('#b8a070')); b.disc(12, 11, 2, red); b.line(4, 15, 10, 9, blue); }
    if (k === 'home') { b.poly([[3, 11], [12, 3], [21, 11]], red); b.rect(5, 11, 14, 10, cream); b.rect(10, 14, 4, 7, brown); }
    if (k === 'univ') { b.poly([[2, 9], [12, 3], [22, 9]], blue); b.rect(4, 9, 16, 11, C('#d8d0c0')); [6, 10, 14, 18].forEach(x => b.rect(x, 10, 2, 9, C('#a89a88'))); }
    if (k === 'church') { b.rect(10, 2, 4, 2, gold); b.rect(11, 0, 2, 6, gold); b.poly([[8, 9], [12, 5], [16, 9]], C('#5a6a86')); b.rect(8, 9, 8, 12, C('#d8d0c0')); b.rect(3, 13, 18, 8, C('#c8c0b0')); b.rect(11, 15, 2, 6, brown); }
    if (k === 'palace') { b.rect(4, 8, 16, 13, C('#d8d0c0')); [4, 8, 12, 16].forEach(x => b.rect(x, 5, 2, 3, C('#d8d0c0'))); b.rect(11, 1, 1, 7, dark); b.rect(12, 1, 5, 3, red); b.rect(10, 14, 4, 7, brown); }
    if (k === 'castle') { b.rect(5, 6, 14, 15, C('#a8a090')); [5, 9, 13, 17].forEach(x => b.rect(x, 3, 2, 3, C('#a8a090'))); b.rect(10, 13, 4, 8, dark); }
    if (k === 'library') { b.rect(3, 4, 18, 17, brown); [[5, C('#c43a3a')], [8, blue], [11, green], [14, gold], [17, C('#7a3a9a')]].forEach(([x, c]) => b.rect(x, 6, 2, 13, c)); }
    if (k === 'shop') { b.poly([[2, 8], [22, 8], [20, 3], [4, 3]], red); for (let x = 4; x < 20; x += 4) b.rect(x, 3, 2, 5, cream); b.rect(4, 9, 16, 12, C('#d8c8a0')); b.disc(9, 13, 2, gold); b.disc(15, 13, 2, gold); }
    if (k === 'order') { b.poly([[4, 3], [20, 3], [20, 13], [12, 22], [4, 13]], C('#ecebe6')); b.rect(11, 5, 2, 13, red); b.rect(7, 9, 10, 2, red); }
    if (k === 'court') { b.rect(11, 3, 2, 17, brown); b.rect(4, 6, 16, 2, brown); b.poly([[3, 8], [7, 8], [5, 14]], gold); b.poly([[17, 8], [21, 8], [19, 14]], gold); b.rect(8, 19, 8, 2, brown); }
    if (k === 'npc') { b.disc(12, 9, 5, C('#f2c9a0')); b.rect(7, 4, 10, 3, C('#5a3a22')); b.rect(6, 15, 12, 7, C('#8a5a30')); }
    if (k === 'gate') { b.rect(3, 6, 18, 15, C('#a8a090')); b.disc(12, 14, 5, dark, 6); b.rect(7, 14, 10, 7, dark); b.rect(3, 3, 3, 3, C('#a8a090')); b.rect(18, 3, 3, 3, C('#a8a090')); }
    b.outline(dark); return b.canvas();
  });
}
function iconURL(kind) { return cached('iconurl|' + kind, () => { const c = iconCanvas(kind), s = document.createElement('canvas'); s.width = 48; s.height = 48; const x = s.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, 48, 48); return s.toDataURL(); }); }
