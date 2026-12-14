// ===== 建物の中・出来事の場面（横から見たドット絵） =====
const SCW = 320, SCH = 120, FLOOR = 90;
const SCENE_OF = {
  scriptorium: 'study', title: 'lecture', lecture: 'lecture', plague: 'plague', husStake: 'stake', autodafe: 'stake', husCouncil: 'council', council: 'council',
  oldpeter: 'pope', papes: 'pope', schism: 'schism', templars: 'templars', condemn: 'decree', excom: 'decree', danse: 'danse', bandits: 'bandits',
  gutenbergBible: 'press', printing: 'press', theses: 'theses', wittenberg: 'theses', worms: 'diet', alterhof: 'throne', bethlehem: 'sermon',
  univ: 'lecture', church: 'nave', palace: 'throne', castle: 'castle', library: 'library', shop: 'shop', order: 'cloister', court: 'court', inn: 'tavern', printer: 'press', study: 'study',
};
function sceneURL(key) { const k = SCENE_OF[key] || key; const v = (G ? timeOfDay() : 1) + '|' + (G && G.p ? G.p.name + G.p.rank + G.p.order : ''); return cached('scurl|' + k + '|' + v, () => sceneCanvas(k).toDataURL()); }
function sceneHTML(key, cls = '') { return `<img class="scene ${cls}" src="${sceneURL(key)}" alt="">`; }

// ---------- 背景 ----------
function bgInside(b, o = {}) {
  const W = b.w, fy = FLOOR;
  const pal = o.wall === 'wood' ? ['#8a5a34', '#7a4e2c', '#94643c', '#4e301a'] : o.wall === 'plaster' ? ['#e6d8b8', '#dccdac', '#ece2c8', '#b49c74'] : o.wall === 'red' ? ['#8a2a2a', '#7a2424', '#962e2e', '#5a1818'] : ['#b8ad98', '#aa9f8a', '#c2b8a4', '#80766a'];
  const P = pal.map(C);
  for (let y = 0; y < fy; y++) for (let x = 0; x < W; x++) {
    let c;
    if (o.wall === 'wood') { const pl = Math.floor(x / 9); c = P[pl % 3]; if (x % 9 === 0) c = P[3]; else if (hsh(x, y >> 1, 1) < .05) c = mul(c, .9); }
    else if (o.wall === 'plaster') { c = P[(hsh(x >> 2, y >> 2, 2) * 3) | 0]; if (hsh(x, y, 3) < .02) c = P[3]; }
    else if (o.wall === 'red') { c = P[((x >> 3) + (y >> 3)) % 2 ? 0 : 2]; if ((x % 16 === 8 && y % 16 === 8) || (x % 16 === 0 && y % 16 === 0)) c = C('#d8a840'); }
    else { const row = Math.floor(y / 7), off = row % 2 ? 7 : 0, bx = Math.floor((x + off) / 14); c = P[(hsh(bx, row, 4) * 3) | 0]; if (y % 7 === 0 || (x + off) % 14 === 0) c = P[3]; else if (hsh(x, y, 5) < .05) c = mul(c, .94); }
    b.px(x, y, mul(c, .66 + .34 * Math.min(1, y / (fy * .75))));
  }
  if (o.wainscot !== false) { b.rect(0, fy - 14, W, 14, x => mul(C('#6e4826'), (x % 20 === 0) ? .7 : 1)); b.rect(0, fy - 15, W, 1, C('#a07a4a')); }
  bgFloor(b, o.floor || 'tile');
}
function bgFloor(b, kind) {
  const W = b.w, fy = FLOOR, H = b.h;
  const A = kind === 'wood' ? [C('#9a6a40'), C('#8a5c36'), C('#5a3820')] : kind === 'grass' ? [C('#7ab85a'), C('#6aa84e'), C('#5a9442')] : kind === 'cobble' ? [C('#b8ac96'), C('#a89c86'), C('#7a6e5e')] : [C('#d4c6a6'), C('#94704e'), C('#6a5240')];
  for (let y = fy; y < H; y++) {
    const t = (y - fy) / (H - fy), row = Math.floor(Math.sqrt(y - fy) * 2.2);
    for (let x = 0; x < W; x++) {
      let c;
      if (kind === 'wood') { c = A[row % 2]; if (((x + row * 23) % 46) === 0) c = A[2]; }
      else if (kind === 'grass') { c = A[(hsh(x >> 1, y, 3) * 3) | 0]; }
      else if (kind === 'cobble') { const cw = 6 + t * 6, cx = Math.floor((x + (row % 2) * cw / 2) / cw); c = A[(hsh(cx, row, 6) * 2) | 0]; if ((x + (row % 2) * cw / 2) % cw < 1) c = A[2]; }
      else { const tw = 9 + t * 12, cx = Math.floor((x - W / 2) / tw + 100); c = A[(cx + row) % 2]; }
      b.px(x, y, mul(c, .78 + .22 * t));
    }
  }
  b.rect(0, fy, W, 1, mul(A[2], .8));
}
function bgOutside(b, o = {}) {
  const W = b.w, gy = o.gy || 84, sky = o.sky || 'day';
  const S = { day: ['#7ab8e0', '#cfe8f2'], dusk: ['#5a4a8a', '#f0a868'], night: ['#141a3a', '#3a4a7a'], gray: ['#6a6e78', '#a8a8a8'], fire: ['#3a1a2a', '#c8603a'] }[sky].map(C);
  for (let y = 0; y < gy; y++) { const t = y / gy, c = mix(S[0], S[1], t * t); for (let x = 0; x < W; x++) b.px(x, y, (hsh(x, y, 9) < .5 && (y % 4 === 1)) ? mix(c, S[1], .08) : c); }
  if (sky === 'night') { for (let i = 0; i < 60; i++) b.px(hsh(i, 1, 2) * W, hsh(i, 2, 2) * gy * .7, C(i % 5 ? '#c8d0f0' : '#ffffff')); b.disc(W - 40, 18, 7, C('#f4f0d8')); b.disc(W - 37, 16, 6, S[0]); }
  if (sky === 'day' || sky === 'dusk') { b.disc(sky === 'day' ? 50 : W / 2, sky === 'day' ? 18 : gy - 18, 9, C(sky === 'day' ? '#fff6d0' : '#ffd890')); for (let i = 0; i < 4; i++) { const cx = 30 + i * 85 + hsh(i, 3, 1) * 30, cy = 12 + hsh(i, 4, 1) * 18; for (let k = 0; k < 4; k++) b.disc(cx + k * 8 - 12, cy + (k % 2) * 2, 7 - Math.abs(k - 1.5) * 1.5, C(sky === 'day' ? '#ffffff' : '#f8c8a0'), 4); } }
  // 遠くの丘と町
  const far = mix(S[1], C('#4a5a6a'), sky === 'night' ? .7 : .35), mid = mix(S[1], C('#3a4a3a'), sky === 'night' ? .8 : .5);
  for (let x = 0; x < W; x++) { const h = 10 + Math.sin(x / 37) * 5 + Math.sin(x / 13 + 2) * 2; for (let y = gy - h; y < gy; y++) b.px(x, y, far); }
  if (o.town !== false) {
    for (let x = 4; x < W; x += 14 + (hsh(x, 1, 5) * 10 | 0)) { const h = 12 + hsh(x, 2, 5) * 10 | 0, w = 10 + hsh(x, 3, 5) * 8 | 0; b.rect(x, gy - h, w, h, mid); b.poly([[x - 1, gy - h], [x + w / 2, gy - h - 7], [x + w + 1, gy - h]], mid); }
    [[W * .3, 34], [W * .72, 28]].forEach(([x, h]) => { b.rect(x, gy - h - 6, 7, h + 6, mid); b.poly([[x - 1, gy - h - 6], [x + 3.5, gy - h - 20], [x + 8, gy - h - 6]], mid); });
  }
  if (o.houses) houseRow(b, gy, sky);
  bgFloor(b, o.ground || 'cobble');
  // FLOOR より上の地面
  for (let y = gy; y < FLOOR; y++) for (let x = 0; x < W; x++) b.px(x, y, mul(C(o.ground === 'grass' ? '#6aa84e' : '#a89c86'), .82 + (y - gy) / 40));
}
function houseRow(b, gy, sky) {
  const dark = sky === 'night' || sky === 'fire' ? .55 : sky === 'gray' ? .75 : 1;
  let x = -6;
  while (x < b.w) {
    const w = 34 + (hsh(x, 1, 7) * 18 | 0), h = 30 + (hsh(x, 2, 7) * 14 | 0), y = gy - h, roof = ['#c8553a', '#5a6a86', '#a8402c', '#8a6a3a'][(hsh(x, 3, 7) * 4) | 0];
    b.rect(x, y, w, h, mul(C('#efe2c4'), dark));
    for (let i = 0; i <= w; i += 8) b.rect(x + i, y, 2, h, mul(C('#5a3a22'), dark));
    b.rect(x, y + 12, w, 2, mul(C('#5a3a22'), dark)); b.line(x + 2, y + 2, x + 8, y + 11, mul(C('#5a3a22'), dark));
    for (let i = 4; i + 6 < w; i += 12) { b.rect(x + i, y + 4, 6, 6, sky === 'night' ? C('#ffd27a') : mul(C('#4a5a6a'), dark)); b.rect(x + i, y + 4, 6, 1, mul(C('#5a3a22'), dark)); }
    b.rect(x + w / 2 - 4, gy - 12, 8, 12, mul(C('#6e4826'), dark)); b.rect(x + w / 2 - 4, gy - 12, 8, 1, mul(C('#4a2e18'), dark));
    b.poly([[x - 3, y], [x + w / 2, y - 16], [x + w + 3, y]], (px, py) => mul(C(roof), dark * ((py + px) % 4 === 0 ? .85 : 1)));
    x += w + 2;
  }
}
// ---------- 家具・小物 ----------
const SC = { wood: C('#8a5a34'), woodD: C('#5a3820'), woodL: C('#b07c4c'), gold: C('#e0b84a'), goldD: C('#a8802a'), red: C('#b8302a'), redD: C('#7a1c1a'), cloth: C('#efe6d2'), ink: C('#2a2018') };
function sWindow(b, x, y, w, h, kind = 'stained', light) {
  const fr = C('#8a8070'), frD = C('#5a5246'), r = w / 2;
  const inside = (i, j, m) => { const yy = j - r; return yy >= 0 ? (i >= m && i < w - m && j < h - m) : ((i + .5 - r) ** 2 + (yy + .5) ** 2 <= (r - m) ** 2); };
  const G = kind === 'stained' ? ['#c23a3a', '#3a5ac2', '#e8b83a', '#4a9a4a', '#8a3ab0', '#3a5ac2'].map(C) : null;
  for (let j = -2; j < h + 2; j++) for (let i = -2; i < w + 2; i++) {
    if (inside(i, j, 0) && !inside(i, j, 2)) b.px(x + i, y + j, (i < 2 ? fr : frD));
    else if (inside(i, j, 2)) {
      let c;
      if (G) { c = G[(Math.floor(i / 3) + Math.floor(j / 4) * 2 + (j > h * .5 ? 1 : 0)) % G.length]; if (i % 3 === 0 || j % 4 === 0) c = C('#2a2420'); if (light) c = mul(c, 1.25); }
      else { c = light === 'night' ? C('#2a3a6a') : mix(C('#d8ecf4'), C('#a8cce0'), j / h); if (i === Math.floor(w / 2) || j === Math.floor(h * .55)) c = C('#4a3a2a'); }
      b.px(x + i, y + j, c);
    }
  }
  b.rect(x - 2, y + h, w + 4, 2, fr);
}
function sRose(b, cx, cy, r) {
  b.disc(cx, cy, r + 2, C('#8a8070'));
  const G = ['#c23a3a', '#3a5ac2', '#e8b83a', '#4a9a4a', '#8a3ab0'].map(C);
  b.disc(cx, cy, r, (x, y, dx, dy) => { const a = Math.atan2(dy, dx), d = Math.hypot(dx, dy); if (d > .92) return C('#2a2420'); const s = Math.floor((a + Math.PI) / (Math.PI / 6)); if (Math.abs(((a + Math.PI) % (Math.PI / 6)) - .26) < .07) return C('#2a2420'); return d < .25 ? G[2] : G[(s + (d > .6 ? 1 : 0)) % G.length]; });
}
function sColumn(b, x, y0, y1, w = 9) {
  const L = C('#d6ccb8'), M = C('#bcb19c'), D = C('#8a806e');
  for (let y = y0; y < y1; y++) for (let i = 0; i < w; i++) b.px(x + i, y, i < 2 ? L : i > w - 3 ? D : (i === 4 ? mul(M, .92) : M));
  b.rect(x - 2, y0, w + 4, 3, L); b.rect(x - 2, y0 + 3, w + 4, 1, D); b.rect(x - 2, y1 - 3, w + 4, 3, M); b.rect(x - 2, y1, w + 4, 1, D);
}
function sVault(b, xs, top, depth) {
  for (let k = 0; k + 1 < xs.length; k++) { const a = xs[k], c = xs[k + 1], cx = (a + c) / 2, r = (c - a) / 2; for (let x = a; x <= c; x++) { const yy = top + depth - Math.sqrt(Math.max(0, r * r - (x - cx) ** 2)) * depth / r; for (let y = 0; y < yy; y++) b.px(x, y, mul(b.get(x, y) || C('#000000'), .7)); b.px(x, yy | 0, C('#d6ccb8')); b.px(x, (yy | 0) + 1, C('#8a806e')); } }
}
function sTapestry(b, x, y, w, h, col, emblem) {
  b.rect(x, y - 2, w, 2, SC.goldD);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let c = C(col); if (i < 2 || i >= w - 2) c = SC.gold; else if (j > h - 4 && i % 3 === 0) c = SC.gold; b.px(x + i, y + j, ((i + j) % 6 === 0 && i > 1 && i < w - 2) ? mul(c, 1.08) : c); }
  for (let i = 2; i < w - 2; i += 4) b.px(x + i, y + h, SC.gold);
  if (emblem === 'cross') { b.rect(x + w / 2 - 1, y + 5, 3, h - 14, SC.gold); b.rect(x + w / 2 - 5, y + 10, 11, 3, SC.gold); }
  if (emblem === 'keys') { b.line(x + 4, y + 6, x + w - 5, y + h - 8, SC.gold); b.line(x + w - 5, y + 6, x + 4, y + h - 8, C('#d8d8e0')); b.rect(x + w / 2 - 2, y + 3, 5, 3, SC.gold); }
  if (emblem === 'lion') { b.disc(x + w / 2, y + h / 2 - 2, 4, SC.gold); b.rect(x + w / 2 - 5, y + h / 2, 10, 6, SC.gold); b.px(x + w / 2 + 1, y + h / 2 - 3, C('#2a2018')); }
  if (emblem === 'fleur') { const cx = x + w / 2, cy = y + h / 2; b.rect(cx - 1, cy - 6, 3, 12, SC.gold); b.disc(cx - 4, cy - 1, 2.5, SC.gold); b.disc(cx + 4, cy - 1, 2.5, SC.gold); b.rect(cx - 5, cy + 2, 11, 2, SC.gold); }
}
function sCandle(b, x, y, tall = 6) { b.rect(x, y - tall, 2, tall, C('#f4ecd8')); b.rect(x - 1, y, 4, 1, SC.goldD); b.px(x, y - tall - 1, C('#ffd060')); b.px(x + 1, y - tall - 1, C('#ffb030')); b.px(x, y - tall - 2, C('#fff4b0')); }
function sTable(b, x, y, w, cloth) {
  b.rect(x, y, w, 3, cloth ? C(cloth) : SC.woodL); b.rect(x, y + 3, w, 1, cloth ? mul(C(cloth), .7) : SC.woodD);
  if (cloth) { b.rect(x, y + 4, w, 8, C(cloth)); for (let i = 0; i < w; i += 5) b.px(x + i, y + 11, mul(C(cloth), .7)); b.rect(x, y + 12, w, 1, mul(C(cloth), .6)); }
  else { b.rect(x + 2, y + 4, 2, FLOOR + 6 - y - 4, SC.woodD); b.rect(x + w - 4, y + 4, 2, FLOOR + 6 - y - 4, SC.woodD); }
}
function sBook(b, x, y, col, open) {
  if (open) { b.poly([[x, y], [x + 7, y + 1], [x + 7, y + 4], [x, y + 3]], C('#f4ecd8')); b.poly([[x + 7, y + 1], [x + 14, y], [x + 14, y + 3], [x + 7, y + 4]], C('#e8dcc0')); for (let i = 1; i < 6; i += 2) { b.px(x + i, y + 1 + (i > 3 ? 1 : 0), C('#7a6a5a')); b.px(x + 8 + i, y + 1 + (i > 3 ? 0 : 1), C('#7a6a5a')); } b.px(x + 2, y + 2, SC.red); }
  else { b.rect(x, y, 9, 3, C(col)); b.rect(x + 1, y + 1, 7, 1, C('#f4ecd8')); b.px(x, y, mul(C(col), .7)); }
}
function sShelf(b, x, y, w, h, scroll) {
  b.rect(x, y, w, h, SC.woodD); b.rect(x, y, 2, h, SC.wood); b.rect(x + w - 2, y, 2, h, SC.wood);
  const cols = ['#8a2a2a', '#2a4a7a', '#3a6a3a', '#7a5a2a', '#5a2a5a', '#a87a3a', '#4a3a2a'];
  for (let sy = y + 2; sy + 10 < y + h; sy += 12) {
    b.rect(x, sy + 10, w, 2, SC.wood);
    for (let sx = x + 2; sx < x + w - 3;) { const bw = 2 + (hsh(sx, sy, 1) * 3 | 0), bh = 6 + (hsh(sx, sy, 2) * 4 | 0); if (scroll && hsh(sx, sy, 3) < .3) { b.disc(sx + 2, sy + 8, 2, C('#e8dcc0')); sx += 5; continue; } if (hsh(sx, sy, 4) < .08) { sx += 3; continue; } b.rect(sx, sy + 10 - bh, bw, bh, C(cols[(hsh(sx, sy, 5) * cols.length) | 0])); b.px(sx, sy + 12 - bh, SC.gold); sx += bw; }
  }
}
function sLectern(b, x, y) { b.rect(x + 3, y, 2, FLOOR + 4 - y, SC.woodD); b.poly([[x - 2, y + 2], [x + 10, y - 2], [x + 10, y + 1], [x - 2, y + 5]], SC.wood); b.rect(x, FLOOR + 3, 8, 2, SC.woodD); sBook(b, x - 2, y - 3, '#8a2a2a', true); }
function sThrone(b, x, y, col = '#b8302a') {
  b.rect(x - 14, y + 2, 28, FLOOR + 4 - y - 2, C('#8a806e')); b.rect(x - 14, y + 2, 28, 2, C('#d6ccb8'));
  b.rect(x - 18, y + 8, 36, FLOOR + 4 - y - 8, C('#a89c86')); b.rect(x - 18, y + 8, 36, 2, C('#d6ccb8'));
  b.rect(x - 9, y - 30, 18, 32, SC.gold); b.rect(x - 7, y - 28, 14, 30, C(col)); b.poly([[x - 9, y - 30], [x, y - 38], [x + 9, y - 30]], SC.gold); b.disc(x, y - 33, 2, C(col));
  b.rect(x - 12, y - 10, 3, 12, SC.goldD); b.rect(x + 9, y - 10, 3, 12, SC.goldD);
}
function sBanner(b, x, y, col, emblem) { b.rect(x, y, 1, 4, C('#5a3a22')); b.rect(x - 6, y + 3, 13, 2, SC.woodD); b.poly([[x - 6, y + 5], [x + 7, y + 5], [x + 7, y + 30], [x + .5, y + 25], [x - 6, y + 30]], C(col)); if (emblem) { b.rect(x - 1, y + 9, 3, 13, C(emblem)); b.rect(x - 4, y + 13, 9, 3, C(emblem)); } }
function sFire(b, x, y, w, h, seed = 0) {
  const cols = ['#fff6c0', '#ffd860', '#ffa030', '#e85a20', '#a82a18'].map(C);
  for (let i = 0; i < w; i++) { const e = 1 - Math.abs(i - w / 2) / (w / 2), hh = h * e * (.55 + .45 * hsh(i, seed, 3)); for (let j = 0; j < hh; j++) { const t = j / Math.max(1, hh); b.px(x + i, y - j, cols[Math.min(4, Math.floor(t * 4.2 + (hsh(i, j, seed) < .2 ? 1 : 0)))]); } }
  for (let k = 0; k < w / 2; k++) b.px(x + hsh(k, seed, 7) * w, y - h - hsh(k, seed, 8) * 10, cols[2]);
}
function sLogs(b, x, y, w) { for (let i = 0; i < w; i += 3) { b.line(x + i, y, x + i + 6, y - 6, SC.woodD); b.line(x + i + 1, y, x + i + 7, y - 6, SC.wood); } b.rect(x - 2, y, w + 10, 2, SC.woodD); }
function sFireplace(b, x, y, lit = true) { const s = C('#9a9080'), d = C('#5a5246'); b.rect(x, y, 34, FLOOR - y, s); b.rect(x - 3, y - 3, 40, 4, C('#c4baa6')); b.rect(x + 6, y + 10, 22, FLOOR - y - 10, C('#2a1a12')); b.rect(x + 6, y + 10, 22, 1, d); if (lit) { sFire(b, x + 9, FLOOR - 2, 16, 12, 4); sLogs(b, x + 9, FLOOR - 1, 12); } b.rect(x + 12, y - 30, 10, 27, s); }
function sCross(b, x, y, h = 14, col = SC.gold) { b.rect(x, y, 2, h, col); b.rect(x - 3, y + 3, 8, 2, col); }
function sBarrel(b, x, y) { b.disc(x + 5, y + 6, 5, (px, py, dx) => dx < -.4 ? SC.woodL : dx > .5 ? SC.woodD : SC.wood, 6); b.rect(x, y + 2, 11, 1, C('#5a5a5a')); b.rect(x, y + 9, 11, 1, C('#5a5a5a')); }
function sCrow(b, x, y) { b.rect(x, y, 4, 2, C('#1a1a22')); b.px(x + 4, y - 1, C('#1a1a22')); b.px(x + 5, y - 1, C('#e8b83a')); b.px(x - 1, y + 1, C('#1a1a22')); b.px(x + 1, y + 2, C('#3a3a3a')); }
function sGrave(b, x, y) { b.rect(x, y - 10, 7, 10, C('#9a9488')); b.disc(x + 3.5, y - 10, 3.5, C('#9a9488')); b.rect(x + 3, y - 9, 1, 5, C('#5a5650')); b.rect(x + 1, y - 7, 5, 1, C('#5a5650')); b.rect(x - 1, y, 9, 1, C('#5a7a4a')); }

// ---------- 人物 ----------
function skelLook() { return { skin: '#ece6d6', hair: '#ece6d6', robe: '#ece6d6', style: 'tunic', head: 'hair', legs: '#ece6d6', belt: '#c8c0ac', beard: false, kind: 'skel' }; }
function sceneChars(X, list) {
  list.sort((a, c) => a[1] - c[1]).forEach(([x, y, kind, dir, seed]) => {
    const L = typeof kind === 'object' ? kind : lookOf(kind, rngOf('sc' + kind + x + (seed || '')));
    drawChar(X, x, y, L, dir || 'down', 0);
    if (L.kind === 'skel') { X.fillStyle = '#2a2018'; const fx = dir === 'left' ? -1 : 1; X.fillRect(Math.round(x - 3 + (dir === 'left' || dir === 'right' ? fx : 0)), Math.round(y - 25), 2, 2); X.fillRect(Math.round(x + 1 + (dir === 'left' || dir === 'right' ? fx : 0)), Math.round(y - 25), 2, 2); for (let i = 0; i < 3; i++) X.fillRect(Math.round(x - 4), Math.round(y - 15 + i * 3), 8, 1); }
  });
}
function lightShafts(X, list, col = 'rgba(255,236,190,.13)') { X.save(); X.fillStyle = col; list.forEach(([x, y, w]) => { X.beginPath(); X.moveTo(x, y); X.lineTo(x + w, y); X.lineTo(x + w + 40, SCH); X.lineTo(x + 30, SCH); X.closePath(); X.fill(); }); X.restore(); }
function glow(X, x, y, r, col = 'rgba(255,190,90,.35)') { X.save(); X.globalCompositeOperation = 'lighter'; const g = X.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); X.fillStyle = g; X.fillRect(x - r, y - r, r * 2, r * 2); X.restore(); }
function vignette(X, a = .45) { const g = X.createRadialGradient(SCW / 2, SCH / 2, SCH * .35, SCW / 2, SCH / 2, SCW * .62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(20,10,4,${a})`); X.fillStyle = g; X.fillRect(0, 0, SCW, SCH); }
function smoke(X, x, y, n = 10) { for (let i = 0; i < n; i++) { const t = i / n; X.fillStyle = `rgba(90,84,80,${.45 * (1 - t)})`; X.beginPath(); X.arc(x + Math.sin(i * 1.7) * 6 + t * 30, y - t * 70, 4 + t * 12, 0, 7); X.fill(); } }

// ---------- 場面 ----------
const SCENES = {
  study(b) {
    bgInside(b, { wall: 'plaster', floor: 'wood' }); const night = G && timeOfDay() === 2;
    for (let x = 0; x < SCW; x++) for (let y = 0; y < 10; y++) b.px(x, y, mul(SC.woodD, .9)); for (let x = 20; x < SCW; x += 60) b.rect(x, 0, 6, 12, SC.wood);
    sWindow(b, 232, 22, 24, 40, 'plain', night ? 'night' : null); sShelf(b, 18, 20, 56, 64, true); sShelf(b, 80, 34, 30, 50);
    sTable(b, 140, 74, 70); sBook(b, 148, 71, '#8a2a2a', true); sBook(b, 186, 69, '#2a4a7a'); sBook(b, 187, 66, '#3a6a3a'); b.rect(170, 70, 3, 4, SC.ink); b.line(173, 64, 171, 70, C('#f4f4f4')); sCandle(b, 202, 74, 7);
    b.rect(260, 66, 8, 18, SC.woodD); b.rect(258, 64, 12, 3, SC.wood); b.disc(264, 60, 5, C('#c8a878')); b.disc(264, 60, 3, C('#a07a4a'));
    sBarrel(b, 286, 74); b.rect(118, 80, 14, 8, SC.wood); b.rect(118, 76, 3, 12, SC.woodD);
    return X => { if (night) { X.fillStyle = 'rgba(20,24,60,.45)'; X.fillRect(0, 0, SCW, SCH); } else lightShafts(X, [[232, 22, 22]]); sceneChars(X, [[176, 98, playerLookSafe(), 'up']]); X.drawImage(catSprite(0), 120, 86); glow(X, 203, 65, night ? 70 : 30); vignette(X); };
  },
  lecture(b) {
    bgInside(b, { wall: 'stone', floor: 'tile' });
    sVault(b, [0, 80, 160, 240, 320], 0, 14);
    [0, 80, 160, 240, 311].forEach(x => sColumn(b, x - 4, 14, FLOOR));
    sWindow(b, 30, 22, 18, 36, 'stained'); sWindow(b, 270, 22, 18, 36, 'stained'); sRose(b, 200, 34, 13);
    b.rect(104, 62, 52, 28, C('#8a806e')); b.rect(104, 62, 52, 2, C('#d6ccb8'));
    b.rect(120, 22, 22, 42, SC.woodD); b.rect(122, 24, 18, 38, SC.wood); b.poly([[116, 22], [131, 10], [146, 22]], SC.woodD); b.rect(117, 21, 28, 2, SC.gold);
    sLectern(b, 148, 52); sTapestry(b, 60, 24, 22, 34, '#2a4a8a', 'cross');
    for (let r = 0; r < 2; r++) b.rect(20 + r * 8, 96 + r * 10, 280 - r * 16, 3, SC.wood);
    return X => { lightShafts(X, [[30, 24, 16], [270, 24, 16]]); sceneChars(X, [[131, 62, 'secular', 'down'], [40, 97, 'dominican', 'up'], [64, 97, 'secular', 'up'], [88, 97, 'franciscan', 'up'], [180, 97, 'secular', 'up'], [204, 97, 'dominican', 'up'], [228, 97, 'secular', 'up'], [252, 97, 'franciscan', 'up'], [52, 108, 'secular', 'up'], [100, 108, 'dominican', 'up'], [196, 108, 'secular', 'up'], [240, 108, 'secular', 'up'], [276, 108, 'franciscan', 'up']]); vignette(X, .35); };
  },
  nave(b) {
    bgInside(b, { wall: 'stone', floor: 'tile', wainscot: false });
    sVault(b, [0, 64, 128, 192, 256, 320], 0, 16);
    [0, 64, 256, 320].forEach(x => sColumn(b, x - 4, 16, FLOOR));
    sWindow(b, 22, 26, 16, 40, 'stained', true); sWindow(b, 280, 26, 16, 40, 'stained', true); sRose(b, 160, 30, 16);
    sWindow(b, 132, 52, 10, 24, 'stained', true); sWindow(b, 178, 52, 10, 24, 'stained', true);
    b.rect(124, 76, 72, 14, C('#a89c86')); b.rect(124, 76, 72, 2, C('#d6ccb8'));
    sTable(b, 136, 68, 48, '#efe6d2'); b.rect(136, 72, 48, 3, SC.red); sCross(b, 159, 52, 16); sCandle(b, 142, 68, 8); sCandle(b, 176, 68, 8);
    for (let r = 0; r < 2; r++) { b.rect(24, 98 + r * 10, 90, 3, SC.wood); b.rect(206, 98 + r * 10, 90, 3, SC.wood); }
    return X => { lightShafts(X, [[22, 28, 14], [280, 28, 14]], 'rgba(255,220,180,.12)'); lightShafts(X, [[148, 16, 24]], 'rgba(255,230,200,.1)'); sceneChars(X, [[160, 78, 'bishop', 'down'], [138, 82, 'dominican', 'down'], [182, 82, 'dominican', 'down'], [40, 98, 'folkW', 'up', 1], [70, 98, 'folkM', 'up', 2], [96, 98, 'folkW', 'up', 3], [224, 98, 'folkM', 'up', 4], [250, 98, 'folkW', 'up', 5], [278, 98, 'child', 'up', 6], [56, 108, 'folkM', 'up', 7], [234, 108, 'folkW', 'up', 8]]); glow(X, 143, 58, 16); glow(X, 177, 58, 16); vignette(X); };
  },
  throne(b) {
    bgInside(b, { wall: 'red', floor: 'tile' });
    for (let x = 0; x < SCW; x++) for (let y = 0; y < 8; y++) b.px(x, y, (x % 8 < 4) ? SC.goldD : SC.gold);
    sTapestry(b, 34, 18, 30, 50, '#2a3a8a', 'fleur'); sTapestry(b, 256, 18, 30, 50, '#2a3a8a', 'lion');
    sWindow(b, 96, 20, 16, 34, 'plain'); sWindow(b, 208, 20, 16, 34, 'plain');
    sThrone(b, 160, 58, '#2a3a8a'); sBanner(b, 128, 10, '#b8302a', '#e0b84a'); sBanner(b, 192, 10, '#b8302a', '#e0b84a');
    for (let x = 140; x < 180; x++) for (let y = 62; y < SCH; y++) b.px(x, y, (x === 140 || x === 179) ? SC.gold : mul(SC.red, y > FLOOR ? .9 : 1));
    return X => { lightShafts(X, [[96, 22, 14], [208, 22, 14]]); sceneChars(X, [[160, 60, 'noble', 'down'], [116, 86, 'knight', 'down'], [204, 86, 'knight', 'down'], [80, 100, 'merchant', 'right'], [244, 100, 'cardinal', 'left'], [60, 108, 'noble', 'right', 2], [160, 112, playerLookSafe(), 'up']]); vignette(X, .35); };
  },
  castle(b) {
    bgInside(b, { wall: 'stone', floor: 'tile' });
    sBanner(b, 40, 8, '#b8302a', '#efe6d2'); sBanner(b, 90, 8, '#2a3a8a', '#e0b84a'); sBanner(b, 230, 8, '#2a3a8a', '#e0b84a'); sBanner(b, 280, 8, '#b8302a', '#efe6d2');
    sFireplace(b, 143, 44); sWindow(b, 66, 20, 12, 28, 'plain'); sWindow(b, 244, 20, 12, 28, 'plain');
    sTable(b, 40, 80, 80, '#7a2424'); sTable(b, 200, 80, 80, '#7a2424'); [50, 70, 98, 210, 240, 264].forEach(x => { b.rect(x, 77, 4, 4, SC.gold); });
    b.disc(108, 78, 5, C('#c87a3a'), 3);
    // 盾と剣
    [[20, 40], [300, 40]].forEach(([x, y]) => { b.poly([[x - 7, y], [x + 7, y], [x + 7, y + 9], [x, y + 16], [x - 7, y + 9]], C('#efe6d2')); b.rect(x - 1, y + 2, 3, 12, SC.red); b.rect(x - 6, y + 5, 13, 3, SC.red); });
    return X => { glow(X, 160, 80, 60, 'rgba(255,160,60,.3)'); sceneChars(X, [[60, 96, 'knight', 'right'], [90, 96, 'knight', 'down'], [230, 96, 'noble', 'down'], [258, 96, 'knight', 'left'], [160, 110, playerLookSafe(), 'up']]); vignette(X, .5); };
  },
  library(b) {
    bgInside(b, { wall: 'wood', floor: 'wood', wainscot: false });
    for (let i = 0; i < 6; i++) sShelf(b, 6 + i * 52, 6, 46, 84, i % 2);
    b.rect(118, 8, 3, 80, SC.woodL); b.rect(128, 8, 3, 80, SC.woodL); for (let y = 14; y < 88; y += 9) b.rect(118, y, 13, 2, SC.woodL);
    sTable(b, 150, 74, 90); sBook(b, 158, 71, '#2a4a7a', true); sBook(b, 196, 71, '#5a2a5a', true); b.line(171, 74, 171, 84, C('#8a8a8a')); b.line(172, 84, 182, 90, C('#8a8a8a'));
    sCandle(b, 186, 74, 9); sCandle(b, 230, 74, 6); sLectern(b, 270, 54);
    return X => { glow(X, 187, 62, 50, 'rgba(255,190,90,.35)'); sceneChars(X, [[176, 96, 'dominican', 'up'], [214, 96, 'secular', 'up'], [276, 92, 'franciscan', 'left'], [96, 104, playerLookSafe(), 'right']]); vignette(X, .55); };
  },
  shop(b) {
    bgInside(b, { wall: 'wood', floor: 'wood' });
    for (let x = 0; x < SCW; x++) b.px(x, 18, SC.woodD); for (let i = 0; i < 9; i++) { const x = 20 + i * 34; b.line(x, 18, x, 26, C('#8a8a7a')); b.disc(x, 30, 3, C(['#c8553a', '#e8b83a', '#6a8a4a'][i % 3]), 4); }
    for (let s = 0; s < 3; s++) { const y = 34 + s * 14; b.rect(12, y + 8, 120, 2, SC.woodL); for (let i = 0; i < 14; i++) { const x = 16 + i * 8; if (hsh(i, s, 1) < .5) { b.rect(x, y + 1, 5, 7, C(['#4a6a8a', '#8a5a3a', '#e8dcc0', '#6a8a4a'][(hsh(i, s, 2) * 4) | 0])); b.rect(x + 1, y, 3, 1, SC.woodD); } else { b.rect(x, y + 3, 6, 5, C(['#a8302a', '#2a4a8a', '#e0b84a'][(hsh(i, s, 3) * 3) | 0])); } } }
    sShelf(b, 230, 26, 70, 60);
    b.rect(110, 70, 120, 20, SC.wood); b.rect(110, 68, 120, 3, SC.woodL); for (let i = 0; i < 120; i += 20) b.rect(110 + i, 72, 1, 18, SC.woodD);
    b.rect(150, 58, 1, 10, C('#8a6a2a')); b.rect(140, 58, 22, 1, C('#8a6a2a')); b.rect(138, 62, 6, 2, SC.gold); b.rect(158, 62, 6, 2, SC.gold);
    [184, 190, 196].forEach((x, i) => b.disc(x, 66 - i % 2, 2, SC.gold)); sBook(b, 205, 65, '#2a4a7a'); sBarrel(b, 22, 76); sBarrel(b, 36, 78);
    return X => { sceneChars(X, [[170, 70, 'merchant', 'down'], [140, 104, playerLookSafe(), 'up'], [200, 104, 'folkW', 'up', 3]]); vignette(X, .4); };
  },
  cloister(b) {
    bgOutside(b, { sky: 'day', town: false, ground: 'grass', gy: 60 });
    const s = C('#c4baa6'), sd = C('#8a806e');
    b.rect(0, 10, SCW, 6, mul(C('#a8402c'), .9)); b.rect(0, 16, SCW, 10, s);
    for (let x = 0; x < SCW; x += 32) { b.rect(x, 26, 5, 42, s); b.rect(x + 1, 26, 1, 42, C('#e4dccc')); b.rect(x + 4, 26, 1, 42, sd); for (let i = 5; i < 32; i++) { const cx = x + 18.5, yy = 26 + 12 - Math.sqrt(Math.max(0, 13.5 ** 2 - (i + x - cx) ** 2)); for (let y = 26; y < yy; y++) b.px(x + i, y, s); b.px(x + i, yy | 0, sd); } for (let i = 5; i < 32; i++) for (let y = 39; y < 68; y++) if (hsh(i, y, 1) < .02 || y > 36) b.px(x + i, y, mul(C('#5a5246'), .8)); }
    b.rect(0, 68, SCW, 3, s);
    for (let i = 0; i < 6; i++) { const x = 30 + i * 52; b.disc(x, 84, 7, C('#4a8a3e'), 4); b.disc(x - 3, 82, 3, C(i % 2 ? '#e05a7a' : '#f4e05a'), 2); }
    b.disc(160, 84, 10, C('#9a9080'), 5); b.disc(160, 83, 7, C('#3a6aa0'), 3); b.rect(156, 66, 2, 16, SC.woodD); b.rect(162, 66, 2, 16, SC.woodD); b.rect(152, 64, 16, 3, C('#a8402c'));
    return X => { sceneChars(X, [[70, 92, 'dominican', 'right'], [96, 96, 'dominican', 'left'], [226, 94, 'franciscan', 'right'], [260, 104, 'dominican', 'left'], [140, 108, playerLookSafe(), 'up']]); vignette(X, .3); };
  },
  court(b) {
    bgInside(b, { wall: 'plaster', floor: 'tile' });
    sTapestry(b, 140, 10, 40, 34, '#7a2424', 'keys'); sWindow(b, 50, 20, 16, 36, 'plain'); sWindow(b, 254, 20, 16, 36, 'plain');
    b.rect(80, 54, 160, 36, SC.woodD); b.rect(82, 56, 156, 32, SC.wood); b.rect(80, 52, 160, 3, SC.woodL); for (let x = 90; x < 236; x += 18) { b.rect(x, 60, 12, 24, mul(SC.wood, 1.1)); b.rect(x, 60, 12, 1, SC.woodD); }
    b.rect(84, 50, 152, 3, SC.red); sBook(b, 110, 47, '#2a2018', true); sCandle(b, 200, 52, 6);
    b.rect(150, 96, 20, 3, SC.woodD); b.rect(150, 92, 2, 7, SC.woodD); b.rect(168, 92, 2, 7, SC.woodD);
    return X => { lightShafts(X, [[50, 22, 14], [254, 22, 14]]); sceneChars(X, [[160, 52, 'cardinal', 'down'], [118, 52, 'inquisitor', 'down'], [202, 52, 'secular', 'down'], [60, 104, 'knight', 'right'], [260, 104, 'knight', 'left'], [160, 108, playerLookSafe(), 'up']]); vignette(X, .4); };
  },
  tavern(b) {
    bgInside(b, { wall: 'wood', floor: 'wood' }); const night = G && timeOfDay() === 2;
    for (let x = 0; x < SCW; x++) for (let y = 0; y < 8; y++) b.px(x, y, SC.woodD); for (let x = 10; x < SCW; x += 48) b.rect(x, 0, 6, 10, SC.wood);
    sFireplace(b, 250, 44); sWindow(b, 40, 24, 16, 28, 'plain', night ? 'night' : null);
    [[82, 14], [100, 16], [190, 14]].forEach(([x, y]) => { b.line(x, 8, x, y, C('#4a3a2a')); b.disc(x, y + 6, 4, C('#a8503a'), 6); });
    for (let i = 0; i < 3; i++) sBarrel(b, 200 + i * 12, 42 + (i % 2)); b.rect(196, 54, 40, 3, SC.woodD);
    sTable(b, 60, 78, 64); sTable(b, 150, 80, 54); [70, 92, 112, 160, 190].forEach(x => { b.rect(x, 74, 4, 5, C('#c8a060')); b.rect(x, 74, 4, 1, C('#f4ecd8')); }); b.disc(100, 77, 5, C('#d8a050'), 2);
    return X => { if (night) { X.fillStyle = 'rgba(20,24,60,.35)'; X.fillRect(0, 0, SCW, SCH); } glow(X, 267, 80, 70, 'rgba(255,150,60,.35)'); sceneChars(X, [[70, 96, 'folkM', 'right', 1], [118, 96, 'folkM', 'left', 2], [96, 104, 'merchant', 'up'], [170, 98, 'secular', 'right'], [210, 98, 'folkW', 'left', 3], [36, 104, 'folkW', 'right', 9], [150, 110, playerLookSafe(), 'up']]); vignette(X, .5); };
  },
  plague(b) {
    bgOutside(b, { sky: 'gray', houses: true, gy: 70 });
    [[30, 70], [100, 70], [190, 70], [262, 70]].forEach(([x, y]) => { b.rect(x, y - 18, 2, 10, C('#c4262a')); b.rect(x - 4, y - 14, 10, 2, C('#c4262a')); });
    b.rect(200, 84, 60, 10, SC.wood); b.rect(200, 82, 60, 2, SC.woodL); b.disc(212, 98, 6, SC.woodD); b.disc(248, 98, 6, SC.woodD); b.disc(212, 98, 2, SC.wood); b.disc(248, 98, 2, SC.wood); b.rect(260, 88, 30, 2, SC.woodD);
    [[214, 80], [228, 79], [242, 80]].forEach(([x, y]) => b.disc(x, y, 8, C('#e8e2d2'), 4));
    sCrow(b, 70, 40); sCrow(b, 82, 36); sCrow(b, 236, 72); sGrave(b, 20, 100); sGrave(b, 296, 104);
    return X => { X.fillStyle = 'rgba(60,70,60,.25)'; X.fillRect(0, 0, SCW, SCH); const m = lookOf('inquisitor'); m.robe = '#1e1c20'; m.cape = '#141216'; m.hood = '#141216'; sceneChars(X, [[180, 100, m, 'right'], [120, 102, 'folkW', 'down', 1], [100, 104, 'child', 'down', 2], [60, 98, 'folkM', 'right', 3], [290, 96, 'dominican', 'left']]); vignette(X, .6); };
  },
  stake(b) {
    bgOutside(b, { sky: 'fire', houses: true, gy: 66 });
    b.rect(158, 28, 4, 60, SC.woodD); b.rect(150, 40, 20, 3, SC.woodD); sLogs(b, 136, 92, 40); sLogs(b, 140, 88, 34); sFire(b, 132, 92, 56, 30, 2);
    return X => { smoke(X, 160, 60, 14); sceneChars(X, [[160, 66, 'reform', 'down'], [90, 92, 'bishop', 'right'], [70, 94, 'inquisitor', 'right'], [232, 94, 'knight', 'left'], [30, 106, 'folkM', 'up', 1], [56, 110, 'folkW', 'up', 2], [110, 112, 'folkM', 'up', 3], [208, 112, 'folkW', 'up', 4], [262, 108, 'child', 'up', 5], [290, 106, 'folkM', 'up', 6]]); glow(X, 160, 80, 90, 'rgba(255,140,40,.45)'); vignette(X, .6); };
  },
  council(b) {
    bgInside(b, { wall: 'stone', floor: 'tile' }); sVault(b, [0, 107, 213, 320], 0, 12);
    sWindow(b, 40, 20, 18, 40, 'stained'); sWindow(b, 262, 20, 18, 40, 'stained'); sRose(b, 160, 28, 14);
    sTapestry(b, 100, 16, 20, 40, '#7a2424', 'keys'); sTapestry(b, 200, 16, 20, 40, '#7a2424', 'keys');
    b.rect(30, 70, 260, 4, SC.red); b.rect(30, 74, 260, 10, mul(SC.red, .85)); for (let i = 34; i < 290; i += 6) b.px(i, 83, SC.gold);
    sBook(b, 80, 67, '#2a2018', true); sBook(b, 220, 67, '#2a2018', true); sCandle(b, 150, 70, 7); sCandle(b, 170, 70, 7);
    return X => { lightShafts(X, [[40, 22, 16], [262, 22, 16]]); sceneChars(X, [[50, 70, 'bishop', 'down'], [80, 70, 'cardinal', 'down'], [110, 70, 'bishop', 'down'], [140, 70, 'cardinal', 'down'], [180, 70, 'cardinal', 'down'], [210, 70, 'bishop', 'down'], [240, 70, 'cardinal', 'down'], [270, 70, 'bishop', 'down'], [160, 108, 'reform', 'up'], [120, 110, 'knight', 'up'], [200, 110, 'knight', 'up']]); vignette(X, .45); };
  },
  pope(b) {
    bgInside(b, { wall: 'stone', floor: 'tile', wainscot: false }); sVault(b, [0, 80, 160, 240, 320], 0, 16);
    for (let x = 0; x < SCW; x++) for (let y = 0; y < 6; y++) b.px(x, y, (x % 6 < 3) ? SC.gold : SC.goldD);
    [0, 80, 240, 320].forEach(x => sColumn(b, x - 4, 16, FLOOR)); sWindow(b, 30, 24, 16, 40, 'stained', true); sWindow(b, 274, 24, 16, 40, 'stained', true);
    sTapestry(b, 116, 14, 88, 44, '#e8d8a8', 'keys'); sThrone(b, 160, 58, '#b8302a');
    return X => { lightShafts(X, [[30, 26, 14], [274, 26, 14]], 'rgba(255,230,170,.14)'); sceneChars(X, [[160, 60, 'pope', 'down'], [116, 86, 'cardinal', 'down'], [204, 86, 'cardinal', 'down'], [90, 90, 'cardinal', 'right'], [230, 90, 'cardinal', 'left'], [60, 104, 'bishop', 'right'], [262, 104, 'bishop', 'left'], [160, 112, playerLookSafe(), 'up']]); glow(X, 160, 40, 60, 'rgba(255,220,140,.25)'); vignette(X, .4); };
  },
  schism(b) {
    bgInside(b, { wall: 'stone', floor: 'tile' });
    sTapestry(b, 40, 14, 40, 40, '#2a3a8a', 'keys'); sTapestry(b, 240, 14, 40, 40, '#7a2424', 'keys');
    sThrone(b, 60, 58, '#2a3a8a'); sThrone(b, 260, 58, '#b8302a');
    for (let y = 0; y < SCH; y++) { const x = 160 + Math.round(Math.sin(y / 5) * 3 + (hsh(y, 1, 1) - .5) * 3); b.px(x, y, C('#1a1210')); b.px(x + 1, y, C('#3a2a20')); }
    return X => { sceneChars(X, [[60, 60, 'pope', 'down'], [260, 60, 'pope', 'down', 2], [100, 96, 'cardinal', 'left'], [124, 104, 'bishop', 'left'], [220, 96, 'cardinal', 'right'], [196, 104, 'bishop', 'right'], [146, 110, 'folkM', 'up', 1], [174, 110, 'folkW', 'up', 2]]); vignette(X, .5); };
  },
  templars(b) {
    bgOutside(b, { sky: 'night', gy: 70 });
    const nd = C('#2a2a3a'); b.rect(120, 22, 80, 48, nd); b.rect(122, 8, 18, 62, nd); b.rect(180, 8, 18, 62, nd); b.disc(160, 40, 9, C('#4a3a6a')); for (let i = 0; i < 4; i++) b.rect(126 + i * 4, 18, 2, 6, C('#3a3a4a'));
    b.rect(150, 40, 4, 48, SC.woodD); b.rect(166, 40, 4, 48, SC.woodD); sLogs(b, 136, 92, 44); sFire(b, 130, 92, 60, 26, 9);
    return X => { smoke(X, 160, 66, 12); sceneChars(X, [[152, 68, 'knight', 'down'], [168, 68, 'knight', 'down', 2], [70, 98, 'knight', 'right', 3], [96, 104, 'bishop', 'right'], [240, 98, 'noble', 'left'], [270, 104, 'knight', 'left', 4], [40, 110, 'folkM', 'up', 5], [290, 110, 'folkW', 'up', 6]]); glow(X, 160, 80, 100, 'rgba(255,140,40,.5)'); vignette(X, .55); };
  },
  decree(b) {
    bgInside(b, { wall: 'stone', floor: 'tile' }); sWindow(b, 60, 20, 16, 36, 'stained'); sWindow(b, 244, 20, 16, 36, 'stained');
    sTapestry(b, 140, 12, 40, 40, '#26232a', 'cross'); sLectern(b, 156, 56);
    [100, 120, 200, 220].forEach((x, i) => { b.rect(x, 64, 2, 26, SC.goldD); b.rect(x - 3, 89, 8, 2, SC.goldD); if (i % 2) { b.rect(x, 58, 2, 6, C('#f4ecd8')); b.px(x, 56, C('#ffd060')); } else { b.rect(x, 60, 2, 4, C('#f4ecd8')); b.px(x + 1, 57, C('#8a8a8a')); b.px(x, 55, C('#9a9a9a')); } });
    return X => { X.fillStyle = 'rgba(20,16,30,.35)'; X.fillRect(0, 0, SCW, SCH); glow(X, 121, 56, 24); glow(X, 221, 56, 24); sceneChars(X, [[166, 84, 'bishop', 'left'], [130, 92, 'dominican', 'down'], [196, 92, 'dominican', 'down', 2], [60, 104, 'folkM', 'up', 3], [260, 104, 'folkW', 'up', 4], [160, 110, 'secular', 'up']]); vignette(X, .6); };
  },
  danse(b) {
    bgOutside(b, { sky: 'dusk', ground: 'grass', gy: 64 });
    b.rect(0, 50, SCW, 14, C('#9a9080')); b.rect(0, 48, SCW, 2, C('#c4baa6')); for (let x = 0; x < SCW; x += 40) { b.rect(x + 14, 52, 12, 12, C('#6a6050')); b.disc(x + 20, 52, 6, C('#6a6050')); }
    [20, 60, 260, 296].forEach(x => sGrave(b, x, 82)); sCrow(b, 150, 46); sCrow(b, 210, 44);
    return X => { const S = skelLook(); sceneChars(X, [[40, 100, S, 'right'], [66, 100, 'pope', 'right'], [92, 100, S, 'right'], [118, 100, 'noble', 'right'], [144, 100, S, 'right'], [170, 100, 'bishop', 'right'], [196, 100, S, 'right'], [222, 100, 'merchant', 'right'], [248, 100, S, 'right'], [274, 100, 'folkM', 'right', 1]]); X.fillStyle = 'rgba(80,40,80,.18)'; X.fillRect(0, 0, SCW, SCH); vignette(X, .6); };
  },
  bandits(b) {
    bgOutside(b, { sky: 'day', town: false, ground: 'grass', gy: 70 });
    for (let x = 0; x < SCW; x++) for (let y = 90; y < SCH; y++) if (Math.abs(y - 104 - Math.sin(x / 40) * 4) < 8) b.px(x, y, C(hsh(x, y, 1) < .5 ? '#c8a868' : '#b8985a'));
    return X => { for (let i = 0; i < 12; i++) { const t = treeSprite(i % 3 ? 'oak' : 'pine', seasonOf(), i); X.drawImage(t, i * 28 - 10, 66 - t.height + 30 + (i % 2) * 6); } sceneChars(X, [[110, 104, 'folkM', 'right', 1], [140, 108, 'folkM', 'right', 2], [128, 98, 'folkM', 'right', 3], [210, 106, playerLookSafe(), 'left']]); vignette(X, .45); };
  },
  press(b) {
    bgInside(b, { wall: 'plaster', floor: 'wood' });
    for (let i = 0; i < 4; i++) { b.line(0, 16 + i * 3, SCW, 16 + i * 3, C('#8a7a6a')); for (let x = 20 + i * 16; x < SCW; x += 34) b.rect(x, 17 + i * 3, 12, 12, C('#f4ecd8')); }
    b.rect(120, 30, 6, 60, SC.woodD); b.rect(176, 30, 6, 60, SC.woodD); b.rect(116, 28, 70, 8, SC.wood); b.rect(116, 60, 70, 6, SC.wood); b.rect(148, 36, 6, 18, C('#5a5a5a')); for (let y = 37; y < 54; y += 3) b.rect(148, y, 6, 1, C('#8a8a8a')); b.rect(130, 54, 42, 6, SC.woodL); b.rect(154, 40, 30, 2, SC.woodD);
    b.rect(110, 72, 84, 4, SC.wood); b.rect(136, 70, 30, 2, C('#f4ecd8'));
    b.rect(220, 40, 80, 50, SC.woodD); for (let y = 42; y < 88; y += 6) for (let x = 222; x < 298; x += 6) { b.rect(x, y, 5, 5, SC.wood); if (hsh(x, y, 1) < .6) b.px(x + 2, y + 3, C('#5a5a5a')); }
    sBook(b, 40, 70, '#5a2a5a'); sTable(b, 20, 74, 60); for (let i = 0; i < 5; i++) b.rect(26 + i * 10, 70, 8, 4, C('#f4ecd8'));
    return X => { sceneChars(X, [[200, 100, 'merchant', 'left'], [100, 100, 'folkM', 'right', 2], [250, 104, 'folkM', 'up', 3], [50, 104, playerLookSafe(), 'right']]); vignette(X, .4); };
  },
  theses(b) {
    bgOutside(b, { sky: 'day', gy: 84, town: false });
    const s = C('#c4baa6'), sd = C('#9a9080');
    for (let y = 0; y < FLOOR; y++) for (let x = 60; x < 260; x++) { const row = Math.floor(y / 7), off = row % 2 ? 7 : 0; b.px(x, y, ((x + off) % 14 === 0 || y % 7 === 0) ? sd : s); }
    sRose(b, 160, 18, 12);
    for (let j = 0; j < 62; j++) for (let i = 0; i < 52; i++) { const yy = j - 26; const inA = yy >= 0 || (i - 26) ** 2 + yy ** 2 <= 26 * 26; if (inA) b.px(134 + i, 28 + j, (i === 25 || i === 26) ? SC.woodD : (i % 6 === 0 ? mul(SC.wood, .85) : SC.wood)); }
    for (let k = 0; k < 4; k++) { const yy = 34 + k * 2; } b.rect(150, 42, 20, 26, C('#f4ecd8')); for (let i = 0; i < 9; i++) b.rect(152, 45 + i * 2.5, 16 - (i % 3) * 3, 1, C('#4a4040')); b.px(160, 43, C('#3a3a3a'));
    return X => { sceneChars(X, [[184, 96, 'reform', 'left'], [70, 104, 'folkM', 'up', 1], [100, 106, 'secular', 'up'], [236, 104, 'folkW', 'up', 2], [264, 106, 'franciscan', 'up'], [130, 110, 'child', 'up', 3]]); vignette(X, .3); };
  },
  diet(b) {
    bgInside(b, { wall: 'red', floor: 'tile' }); sTapestry(b, 30, 14, 30, 44, '#e8c050', 'lion'); sTapestry(b, 260, 14, 30, 44, '#e8c050', 'lion');
    sThrone(b, 220, 58, '#2a2a2a'); sTable(b, 92, 76, 50, '#2a4a2a'); for (let i = 0; i < 5; i++) sBook(b, 100 + (i % 2) * 6, 74 - i * 3, ['#8a2a2a', '#2a4a7a', '#5a2a5a'][i % 3]);
    return X => { sceneChars(X, [[220, 60, 'noble', 'down'], [180, 86, 'cardinal', 'left'], [262, 86, 'noble', 'left', 2], [80, 100, 'reform', 'right'], [40, 108, 'knight', 'right'], [288, 108, 'knight', 'left'], [140, 110, 'bishop', 'up']]); vignette(X, .45); };
  },
  sermon(b) {
    bgInside(b, { wall: 'plaster', floor: 'wood' }); sWindow(b, 40, 18, 16, 38, 'plain'); sWindow(b, 264, 18, 16, 38, 'plain');
    for (let i = 0; i < 3; i++) { const x = 90 + i * 50; b.rect(x, 18, 30, 22, C('#f4ecd8')); for (let k = 0; k < 6; k++) b.rect(x + 3, 21 + k * 3, 24 - (k % 2) * 6, 1, C('#4a4040')); }
    b.rect(240, 44, 30, 30, SC.wood); b.rect(238, 42, 34, 3, SC.woodL); b.rect(250, 74, 10, 16, SC.woodD); b.poly([[234, 30], [276, 30], [272, 24], [238, 24]], SC.woodD);
    return X => { lightShafts(X, [[40, 20, 14], [264, 20, 14]]); sceneChars(X, [[255, 46, 'reform', 'left'], [40, 100, 'folkM', 'right', 1], [70, 98, 'folkW', 'right', 2], [100, 100, 'secular', 'right'], [130, 98, 'folkM', 'right', 3], [160, 100, 'folkW', 'right', 4], [190, 98, 'child', 'right', 5], [56, 110, 'folkW', 'right', 6], [116, 110, 'franciscan', 'right'], [176, 110, 'folkM', 'right', 7]]); vignette(X, .35); };
  },
};
SCENES.worms = SCENES.diet;
function playerLookSafe() { try { return G && G.p ? playerLook() : lookOf('dominican', rngOf('me')); } catch (e) { return lookOf('dominican', rngOf('me')); } }
function sceneCanvas(k) {
  const f = SCENES[k] || SCENES.nave, b = new PB(SCW, SCH);
  const post = f(b);
  const c = b.canvas(), X = c.getContext('2d'); X.imageSmoothingEnabled = false;
  if (post) post(X);
  return c;
}
