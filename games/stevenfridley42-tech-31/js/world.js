// ===== ヨーロッパのドット絵地図 =====
const WLON0 = -11, WLON1 = 31, WLAT0 = 35, WLAT1 = 60.5, PXLON = 64, PXLAT = 96, WT = 8;
const WWID = (WLON1 - WLON0) * PXLON, WHEI = (WLAT1 - WLAT0) * PXLAT;
function ll2w(lon, lat) { return [(lon - WLON0) * PXLON, (WLAT1 - lat) * PXLAT]; }
function w2ll(x, y) { return [x / PXLON + WLON0, WLAT1 - y / PXLAT]; }
const WV = { cam: [0, 0], base: null, cls: null, tw: 0, th: 0, building: false, ships: [], clouds: [] };

// 山脈 [経度, 緯度, 横半径, 縦半径, 高さ 1丘 2山 3高山]
const MOUNTAINS = [
  [6.8, 45.3, .9, .7, 3], [7.6, 46.1, 1.0, .45, 3], [8.8, 46.5, 1.2, .45, 3], [10.5, 46.6, 1.2, .5, 3], [12.3, 46.9, 1.2, .45, 3], [14, 47.1, 1.0, .45, 2], [15.5, 47.4, .8, .35, 2], [6.4, 44.4, .6, .6, 2], [7.2, 44.2, .8, .3, 2],
  [6.3, 46.8, .7, .3, 1], [-1.2, 42.9, .9, .3, 2], [0.6, 42.7, 1.0, .3, 3], [2.0, 42.5, .6, .25, 2], [-5.5, 43.0, 1.6, .3, 2], [-4.5, 40.4, 1.4, .25, 2],
  [-3.3, 37.1, .9, .25, 3], [-1.5, 37.9, 1.2, .3, 1], [-2, 41.3, 1.0, .6, 1], [2.9, 45.3, .9, .8, 1], [7, 48.1, .3, .5, 1], [8.2, 48.1, .35, .6, 1],
  [9.5, 44.4, .8, .25, 2], [11.5, 43.9, .9, .3, 2], [13.2, 42.5, .8, .6, 2], [15, 41, .6, .5, 2], [16.2, 39.5, .4, .6, 2], [16, 44.5, 1.2, .4, 2], [18.5, 43.2, 1.2, .5, 2], [20, 42.3, .8, .4, 2],
  [24.5, 42.7, 1.6, .3, 2], [24.3, 41.6, 1.0, .3, 2], [21.2, 39.8, .5, 1.0, 2], [19.8, 49.3, 1.3, .3, 2], [22.5, 48.9, 1.0, .3, 1], [24.6, 47.8, .7, .6, 2], [25.6, 46.2, .5, .6, 2], [24.5, 45.5, 1.3, .3, 3], [22.5, 45.4, .6, .4, 2], [22.8, 46.5, .5, .4, 1],
  [13, 50.5, .9, .2, 1], [16, 50.7, .9, .2, 1], [13.4, 49.1, .8, .25, 1], [10.6, 51.75, .3, .15, 1], [-4.5, 57.1, 1.6, .6, 2], [-3.8, 55.4, .8, .3, 1], [-3.7, 52.4, .5, .6, 1], [-2.2, 54.3, .3, .8, 1], [-3.1, 54.5, .3, .2, 1],
  [7, 60, 2, 1, 3], [14.5, 57.5, .8, .5, 1], [-4.5, 35.0, 1.5, .3, 2], [4, 36.2, 3, .3, 2], [9, 35.5, 1, .5, 1], [30, 39.5, 2, 1, 1], [15, 37.75, .3, .25, 3], [9.0, 42.2, .3, .5, 2], [9.2, 40, .4, .6, 1], [-8, 42.5, .8, .5, 1], [23, 38.5, .8, .6, 1],
];
const RIVERS = [
  [[-1.9, 51.7], [-1.25, 51.75], [-0.9, 51.5], [-0.3, 51.45], [0.1, 51.5], [0.7, 51.48]],
  [[4.7, 47.8], [4.0, 48.3], [3.0, 48.4], [2.4, 48.8], [2.2, 48.95], [1.5, 49.1], [1.0, 49.35], [0.2, 49.45]],
  [[4.0, 45.3], [3.9, 46.5], [3.0, 47.2], [2.3, 47.75], [1.5, 47.6], [0.7, 47.4], [-0.5, 47.4], [-1.5, 47.2], [-2.2, 47.25]],
  [[0.7, 43.0], [1.4, 43.6], [0.6, 44.2], [-0.3, 44.6], [-0.6, 45.0], [-1.0, 45.6]],
  [[8.2, 46.5], [7.0, 46.3], [6.2, 46.25], [5.8, 45.9], [4.85, 45.75], [4.8, 45.0], [4.8, 44.2], [4.8, 43.95], [4.6, 43.5]],
  [[9.5, 46.8], [9.6, 47.5], [8.6, 47.6], [7.6, 47.58], [7.6, 48.2], [7.8, 48.6], [8.4, 49.0], [8.45, 49.5], [8.27, 50.0], [7.6, 50.35], [7.1, 50.7], [6.95, 50.95], [6.6, 51.4], [6.1, 51.85], [5.5, 51.9], [4.5, 51.9]],
  [[15.5, 50.5], [14.4, 50.55], [14.0, 51.0], [13.2, 51.4], [12.4, 51.85], [11.6, 52.15], [11.5, 53.0], [10.0, 53.5], [8.8, 53.85]],
  [[17.5, 49.8], [17.9, 50.6], [16.9, 51.2], [15.9, 51.9], [14.6, 52.5], [14.3, 53.4], [14.6, 53.9]],
  [[18.9, 49.7], [19.9, 50.05], [21.5, 50.5], [21.0, 52.2], [19.0, 53.0], [18.6, 53.4], [18.85, 54.35]],
  [[8.5, 47.95], [10.0, 48.4], [12.1, 49.0], [13.4, 48.55], [14.3, 48.3], [15.6, 48.4], [16.4, 48.2], [17.1, 48.1], [18.9, 47.8], [19.05, 47.5], [18.9, 46.0], [19.3, 45.2], [20.5, 44.8], [21.6, 44.6], [22.6, 44.1], [24.0, 43.7], [26.0, 44.05], [27.8, 44.2], [28.1, 45.3], [29.6, 45.2]],
  [[7.0, 44.7], [7.7, 45.05], [9.2, 45.1], [10.5, 45.0], [11.6, 45.0], [12.5, 44.95]],
  [[12.1, 43.7], [12.4, 43.0], [12.6, 42.4], [12.5, 41.9], [12.25, 41.75]],
  [[-4.0, 43.0], [-2.5, 42.5], [-1.6, 42.0], [-0.9, 41.65], [0.3, 41.0], [0.85, 40.7]],
  [[-1.9, 40.5], [-3.0, 40.0], [-4.0, 39.85], [-5.5, 39.8], [-7.0, 39.6], [-8.5, 39.3], [-9.2, 38.7]],
  [[11.7, 43.75], [11.25, 43.77], [10.6, 43.7], [10.3, 43.68]],
  [[11.5, 50.1], [10.4, 50.0], [9.8, 49.8], [9.2, 49.9], [8.6, 50.1], [8.3, 50.0]],
  [[14.4, 48.8], [14.4, 49.5], [14.42, 50.08], [14.45, 50.35]],
];
const REALMS_L = [['フランス王国', 2.5, 46.8], ['イングランド王国', -1.6, 52.6], ['神聖ローマ帝国', 10.5, 50.6], ['カスティーリャ王国', -4, 41.4], ['アラゴン連合王国', -0.4, 41.0], ['ポルトガル王国', -8, 39.7], ['ナポリ王国', 15.6, 40.9], ['教皇領', 12.7, 43.4], ['ハンガリー王国', 19.8, 46.9], ['ポーランド王国', 19.2, 52.1], ['ボヘミア王国', 15.0, 49.6], ['スコットランド王国', -4, 56.5], ['アイルランド', -8, 53.3], ['ビザンツ帝国', 24.5, 40.6], ['セルビア王国', 20.8, 43.7], ['ドイツ騎士団国', 20.5, 54.1], ['デンマーク王国', 9.3, 56.2], ['スウェーデン王国', 15, 59.2], ['リトアニア大公国', 24.5, 55.0], ['グラナダ王国', -4, 37.0], ['オスマン君侯国', 29.8, 40.0], ['シチリア王国', 14.2, 37.4]];
const SEAS_L = [['北海', 3.5, 55.5], ['大西洋', -9, 46], ['地中海', 5, 39], ['アドリア海', 15.6, 43.2], ['ティレニア海', 11.2, 40.4], ['バルト海', 17.5, 56.2], ['イオニア海', 18.8, 38], ['エーゲ海', 25.2, 38.6], ['黒海', 30.2, 43.4], ['ビスケー湾', -4.6, 45.6]];

function satSample(lon, lat) {
  const s = ENG.satData; const x = Math.round((lon + 25) / 85 * s.w), y = Math.round((72 - lat) / 38 * s.h);
  if (x < 0 || y < 0 || x >= s.w || y >= s.h) return [20, 40, 90];
  const i = (y * s.w + x) * 4; return [s.d[i], s.d[i + 1], s.d[i + 2]];
}
function buildWorld() {
  if (WV.base || !ENG.satData) return;
  const tw = Math.ceil(WWID / WT), th = Math.ceil(WHEI / WT), cls = new Uint8Array(tw * th);
  WV.tw = tw; WV.th = th; WV.cls = cls;
  // 1) 地形の種類
  for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) {
    const [lon, lat] = w2ll(tx * WT + 4, ty * WT + 4);
    let n = 0, sea = 0, sr = 0, sg = 0, sb = 0;
    for (const [a, b] of [[-.04, -.03], [.04, .03], [.04, -.03], [-.04, .03]]) { const [r, g, bb] = satSample(lon + a, lat + b); n++; sr += r; sg += g; sb += bb; if (bb > r + 18 && bb >= g - 4 && r < 110) sea++; }
    const r = sr / n, g = sg / n, b = sb / n;
    if (sea >= 3) { cls[ty * tw + tx] = 0; continue; }
    let e = 0; MOUNTAINS.forEach(([mx, my, rx, ry, lv]) => { const d = Math.hypot((lon - mx) / rx, (lat - my) / ry); if (d < 1) e = Math.max(e, lv * (1 - d * .55)); });
    const L = (r + g + b) / 3;
    let c = 3;
    if (e >= 2.0) c = 8; else if (e >= 1.25) c = 7; else if (e >= .55) c = 6;
    else if (g > r && L < 98) c = 4; else if (r > g - 3 && L > 138) c = 5;
    if (c === 3 && hsh(tx >> 2, ty >> 2, 41) < .07) c = 4;
    cls[ty * tw + tx] = c;
  }
  // 海の深さ
  const dist = new Uint8Array(tw * th).fill(255), q = [];
  for (let i = 0; i < tw * th; i++) if (cls[i]) { dist[i] = 0; q.push(i); }
  while (q.length) { const i = q.shift(), x = i % tw, y = i / tw | 0; if (dist[i] >= 6) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= tw || ny >= th) continue; const j = ny * tw + nx; if (dist[j] > dist[i] + 1) { dist[j] = dist[i] + 1; q.push(j); } } }
  WV.dist = dist;
  // 2) 画素
  const b = new PB(WWID, WHEI), SP = SEASON[seasonOf()];
  const grass = SP.grass.map(C), forest = [C('#3f7a36'), C('#4a8a3e'), C('#35692e')], dry = [C('#cdbb7c'), C('#c2b070'), C('#d6c68e')];
  const hill = grass.map(c => mul(c, .92)), rock = [C('#a49a82'), C('#9a8f78'), C('#b0a690')], snowy = [C('#b8b2a4'), C('#aaa496')];
  const seaC = [C('#5cb0cf'), C('#4a9cc6'), C('#3d8bbd'), C('#3479b0'), C('#2f6ea6')];
  const clsAt = (x, y) => { const tx = Math.floor(x / WT), ty = Math.floor(y / WT); if (tx < 0 || ty < 0 || tx >= tw || ty >= th) return 0; return cls[ty * tw + tx]; };
  const wm = new Uint8Array(WWID * WHEI);
  for (let y = 0; y < WHEI; y++) for (let x = 0; x < WWID; x++) {
    const j = hsh(x >> 2, y >> 2, 1), jx = x + Math.floor((j - .5) * 7), jy = y + Math.floor((hsh(x >> 2, y >> 2, 2) - .5) * 7);
    const k = clsAt(jx, jy), n = hsh(x, y, 3);
    let col;
    if (k === 0) { wm[y * WWID + x] = 1; const tx = Math.floor(jx / WT), ty = Math.floor(jy / WT); const dd = (tx < 0 || ty < 0 || tx >= tw || ty >= th) ? 6 : dist[ty * tw + tx]; col = seaC[Math.min(4, Math.max(0, dd - 1))]; if (n < .015) col = mul(col, 1.15); }
    else if (k === 4) col = forest[n < .5 ? 0 : n < .85 ? 1 : 2];
    else if (k === 5) col = dry[n < .6 ? 0 : n < .9 ? 1 : 2];
    else if (k === 6) col = hill[(n * 3) | 0];
    else if (k === 7) col = rock[(n * 3) | 0];
    else if (k === 8) col = snowy[(n * 2) | 0];
    else { const v = Math.sin(x / 41 + Math.sin(y / 53) * 2) + Math.sin(y / 37 + Math.sin(x / 61) * 2) + (hsh(x >> 1, y >> 1, 5) - .5) * .5; col = grass[v < -.7 ? 2 : v > .7 ? 0 : 1]; if (n < .025) col = C(SP.dark); else if (n > .985) col = mul(col, 1.08); }
    b.px(x, y, col);
  }
  // 海岸の泡と砂浜
  const isW = (x, y) => x < 0 || y < 0 || x >= WWID || y >= WHEI || wm[y * WWID + x] === 1;
  const sand = C('#e9dba6'), foam = C('#d8eef2');
  for (let y = 1; y < WHEI - 1; y++) for (let x = 1; x < WWID - 1; x++) {
    const i = y * WWID + x;
    if (!wm[i]) { if (wm[i + 1] || wm[i - 1] || wm[i + WWID] || wm[i - WWID]) b.px(x, y, sand); }
    else if ((!wm[i + 1] || !wm[i - 1] || !wm[i + WWID] || !wm[i - WWID]) && hsh(x, y, 8) < .75) b.px(x, y, foam);
  }
  // 川
  const rv = C('#4a96c8'), rvL = C('#7ab8dc');
  RIVERS.forEach(pts => { for (let i = 0; i + 1 < pts.length; i++) { const a = ll2w(...pts[i]), c = ll2w(...pts[i + 1]); b.line(a[0], a[1], c[0], c[1], rv); b.line(a[0] + 1, a[1], c[0] + 1, c[1], rv); b.line(a[0], a[1] + 1, c[0], c[1] + 1, rvL); } });
  // 畑と村
  const R = rngOf('farms'), fieldC = [['#d8c060', '#c8a848'], ['#8ab85a', '#6a9a42'], ['#b89060', '#9a7448'], ['#c8d070', '#a8b050']].map(a => a.map(C));
  const sea = seasonOf(), fc = sea === 'winter' ? [['#e8ece8', '#d0d8d4']].map(a => a.map(C)) : fieldC;
  const vill = [];
  Object.keys(CITIES).forEach(id => {
    const [cx, cy] = ll2w(CITIES[id].lon, CITIES[id].lat);
    for (let i = 0; i < 26; i++) {
      const a = R() * 7, d = 14 + R() * 46, x0 = Math.round(cx + Math.cos(a) * d), y0 = Math.round(cy + Math.sin(a) * d * .8), w = 6 + (R() * 8 | 0), h = 4 + (R() * 5 | 0), col = fc[(R() * fc.length) | 0];
      let ok = true; for (let y = y0; y < y0 + h && ok; y++) for (let x = x0; x < x0 + w; x++) { const k = clsAt(x, y); if (k === 0 || k >= 6 || isW(x, y)) { ok = false; break; } }
      if (!ok) continue;
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) b.px(x, y, (y - y0) % 2 ? col[1] : col[0]);
      for (let x = x0 - 1; x <= x0 + w; x++) { if (hsh(x, y0, 3) < .6) b.px(x, y0 - 1, C('#5a8a3a')); }
    }
  });
  for (let i = 0; i < 1400; i++) {
    const x = R() * WWID | 0, y = R() * WHEI | 0, k = clsAt(x, y);
    if (k !== 3 && k !== 5) continue;
    vill.push([x, y]);
  }
  vill.forEach(([x, y]) => {
    const n = 2 + (hsh(x, y, 1) * 3 | 0);
    for (let i = 0; i < n; i++) { const hx = x + (hsh(x, i, 2) * 10 | 0) - 5, hy = y + (hsh(y, i, 3) * 6 | 0) - 3; b.rect(hx, hy, 4, 3, C('#f0e4c8')); b.rect(hx, hy + 2, 4, 1, C('#c8b896')); b.rect(hx - 1, hy - 1, 6, 1, C(i % 3 ? '#c8553a' : '#8a6a4a')); b.rect(hx, hy - 2, 4, 1, C(i % 3 ? '#e07a55' : '#a8885a')); b.px(hx + 1, hy + 1, C('#4a3a2a')); }
    if (hsh(x, y, 9) < .4) { b.rect(x + 6, y - 6, 2, 7, C('#d8d0c0')); b.px(x + 6, y - 7, C('#5a6a86')); b.px(x + 7, y - 7, C('#5a6a86')); b.px(x + 6, y - 8, C('#5a6a86')); }
  });
  // 街道
  ROADS.forEach(([a, c]) => { if (CITIES[a].minYear || CITIES[c].minYear) return; roadLine(b, a, c, isW); });
  // 3) 木・丘・山を奥から順に
  const spr = [];
  for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) {
    const k = cls[ty * tw + tx], r = hsh(tx, ty, 51);
    const x = tx * WT + 4 + Math.floor((hsh(tx, ty, 52) - .5) * 6), y = ty * WT + 6 + Math.floor((hsh(tx, ty, 53) - .5) * 4);
    if (k === 4) { spr.push([y, 'tree', x - 2, y, r]); if (r < .7) spr.push([y + 3, 'tree', x + 3, y + 3, r * 3 % 1]); }
    if (k === 3 && r < .012) spr.push([y, 'tree', x, y, r]);
    if (k === 6 && r < .45) spr.push([y, 'hill', x, y, r]);
    if (k === 7 && r < .7) spr.push([y, 'mtn', x, y, r]);
    if (k === 8 && r < .8) spr.push([y, 'peak', x, y, r]);
  }
  spr.sort((a, c) => a[0] - c[0]);
  const tr = SP.leaf ? SP.leaf.map(C) : [C('#5a6a50'), C('#6a7a60'), C('#7a8a70')];
  spr.forEach(([, t, x, y, r]) => {
    if (t === 'tree') { b.disc(x, y - 4, 3.2, (xx, yy, dx, dy) => (dx + dy < -.4 ? tr[2] : dx + dy < .5 ? tr[1] : tr[0]), 3.4); b.px(x, y - 1, C('#5a3a22')); b.px(x, y, C('#5a3a22')); b.px(x - 3, y - 4, mul(tr[0], .7)); b.px(x + 3, y - 4, mul(tr[0], .7)); }
    if (t === 'hill') { const hc = mul(grass[1], .86), hl = mul(grass[2], 1.04); for (let i = -6; i <= 6; i++) { const hh = Math.round(4 * Math.sqrt(1 - (i / 6.5) ** 2)); for (let j = 0; j < hh; j++) b.px(x + i, y - j, i < 0 ? hl : hc); b.px(x + i, y - hh, mul(hc, .8)); } }
    if (t === 'mtn' || t === 'peak') {
      const H = t === 'peak' ? 14 + (r * 5 | 0) : 9 + (r * 4 | 0), W = H * (t === 'peak' ? .95 : 1.1);
      const lit = t === 'peak' ? C('#c4bcac') : C('#b8ac8e'), dk = t === 'peak' ? C('#8a8272') : C('#8a7e62'), out = C('#5a5040');
      for (let j = 0; j < H; j++) { const hw = W * (j + 1) / H; for (let i = -Math.round(hw); i <= Math.round(hw); i++) { let c = i < 0 ? lit : dk; if (j < H * (t === 'peak' ? .42 : .22) && (t === 'peak' || seasonOf() === 'winter')) c = i < 0 ? C('#ffffff') : C('#dfe6ec'); if (Math.abs(i) >= Math.round(hw) - 0) c = out; b.px(x + i, y - H + j, c); } }
      for (let i = -Math.round(W); i <= Math.round(W); i++) b.px(x + i, y, out);
    }
  });
  WV.base = b.canvas();
  // 船と雲
  for (let i = 0; i < 9; i++) { const p = randSea(); if (p) WV.ships.push({ x: p[0], y: p[1], tx: p[0], ty: p[1], d: 1 }); }
  for (let i = 0; i < 14; i++) WV.clouds.push({ x: Math.random() * WWID, y: Math.random() * WHEI, s: .6 + Math.random() * .8, v: 3 + Math.random() * 4 });
}
function roadLine(b, a, c, isW) {
  const A = ll2w(CITIES[a].lon, CITIES[a].lat), B = ll2w(CITIES[c].lon, CITIES[c].lat);
  const mx = (A[0] + B[0]) / 2 + (A[1] - B[1]) * .06, my = (A[1] + B[1]) / 2 + (B[0] - A[0]) * .06;
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]), steps = Math.ceil(len);
  const road = C('#c9a468'), roadD = C('#8a6a3a'), route = C('#f4f8f8');
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, x = Math.round((1 - t) ** 2 * A[0] + 2 * (1 - t) * t * mx + t * t * B[0]), y = Math.round((1 - t) ** 2 * A[1] + 2 * (1 - t) * t * my + t * t * B[1]);
    if (isW(x, y)) { if (i % 6 < 3) b.px(x, y, route); continue; }
    if (i % 5 < 4) { b.px(x, y, road); b.px(x + 1, y, road); b.px(x, y + 1, roadD); }
  }
}
function randSea() { for (let i = 0; i < 200; i++) { const x = Math.random() * WWID, y = Math.random() * WHEI; if (isSea(x, y) && WV.dist[Math.floor(y / WT) * WV.tw + Math.floor(x / WT)] >= 2) return [x, y]; } return null; }
function isSea(x, y) { if (!WV.cls) return false; const tx = Math.floor(x / WT), ty = Math.floor(y / WT); if (tx < 0 || ty < 0 || tx >= WV.tw || ty >= WV.th) return true; return WV.cls[ty * WV.tw + tx] === 0; }
function terrainAt(x, y) { if (!WV.cls) return 3; const tx = Math.floor(x / WT), ty = Math.floor(y / WT); if (tx < 0 || ty < 0 || tx >= WV.tw || ty >= WV.th) return 0; return WV.cls[ty * WV.tw + tx]; }

function citySprite(id) {
  return cached('wcity|' + id, () => {
    const c = CITIES[id], R = rngOf(id), b = new PB(40, 34), big = c.buildings.length >= 3;
    const wallC = C('#d8d0bc'), wallD = C('#a89e88'), roofs = [C('#c8553a'), C('#b04a32'), C('#5a6a86'), C('#c8553a')];
    b.disc(20, 24, big ? 17 : 14, (x, y, dx, dy) => (dy > .35 ? wallD : wallC), big ? 8.5 : 7);
    b.disc(20, 23, big ? 14.5 : 11.5, C('#b8a882'), big ? 6.5 : 5);
    for (let i = 0; i < (big ? 9 : 6); i++) { const x = 9 + R() * 22 | 0, y = 18 + R() * 8 | 0; b.rect(x, y, 5, 3, C('#f0e4c8')); b.poly([[x - 1, y], [x + 2.5, y - 3], [x + 6, y]], roofs[i % 4]); }
    // 大聖堂
    b.rect(16, 10, 8, 10, C('#d8d0c0')); b.poly([[15, 10], [20, 5], [25, 10]], C('#5a6a86')); b.rect(22, 3, 3, 9, C('#c8c0b0')); b.poly([[21, 3], [23.5, -2], [26, 3]], C('#5a6a86'));
    if (c.academy) { b.rect(8, 6, 1, 10, C('#5a3a22')); b.rect(9, 6, 6, 4, C('#2a5ab0')); }
    [[5, 22], [35, 22], [20, 31]].forEach(([x, y]) => { b.rect(x - 2, y - 6, 5, 7, wallC); b.rect(x - 2, y - 7, 1, 1, wallC); b.rect(x + 2, y - 7, 1, 1, wallC); });
    b.rect(18, 27, 4, 5, C('#4a3020'));
    b.outline(C('#3a2818')); return b.canvas();
  });
}
function shipSprite(f) { return cached('ship' + f, () => { const b = new PB(16, 16); b.poly([[1, 11], [15, 11], [12, 15], [4, 15]], C('#7a4a2a')); b.rect(7, 2, 1, 10, C('#4a2e18')); b.poly([[8, 3], [8, 10], [14 - f, 9]], C('#f4ecd8')); b.poly([[7, 4], [7, 10], [2 + f, 9]], C('#e8dcc0')); b.rect(7, 1, 3, 1, C('#c4262a')); b.outline(C('#2a1a10')); return b.canvas(); }); }
function cloudSprite(v) { return cached('cloud' + v, () => { const b = new PB(64, 26), r = rngOf('cl' + v); for (let i = 0; i < 6; i++) b.disc(12 + r() * 40, 13 + (r() - .5) * 6, 7 + r() * 6, (x, y, dx, dy) => (dy > .3 ? C('#e6eef4') : C('#ffffff')), 5 + r() * 3); return b.canvas(); }); }

function cityPos(id) { const c = CITIES[id]; const [x, y] = ll2w(c.lon, c.lat); return { id, x, y }; }
function visibleCities() { return Object.keys(CITIES).filter(id => !CITIES[id].minYear || yearIdx() >= CITIES[id].minYear); }
function cityAt(wx, wy, r) { let best = null, bd = r; for (const id of visibleCities()) { const p = cityPos(id); const d = Math.hypot(p.x - wx, p.y - wy); if (d < bd) { bd = d; best = p; } } return best; }

function updateWorld(dt) {
  const p = G.p;
  [ENG.pos.x, ENG.pos.y] = ll2w(p.lon, p.lat);
  const k = ENG.keys; let dx = 0, dy = 0;
  if (k['a'] || k['arrowleft']) dx -= 1; if (k['d'] || k['arrowright']) dx += 1; if (k['w'] || k['arrowup']) dy -= 1; if (k['s'] || k['arrowdown']) dy += 1;
  let dir = null;
  if (dx || dy) { ENG.target = null; const l = Math.hypot(dx, dy); dir = [dx / l, dy / l]; }
  else if (ENG.target) { const tx = ENG.target.x - ENG.pos.x, ty = ENG.target.y - ENG.pos.y, l = Math.hypot(tx, ty); if (l < 2) { const c = ENG.target.city; ENG.target = null; if (c) { enterTown(c); return; } } else dir = [tx / l, ty / l]; }
  ENG.moving = false;
  if (dir) {
    const sea0 = isSea(ENG.pos.x, ENG.pos.y), terr = terrainAt(ENG.pos.x, ENG.pos.y);
    const sp = (sea0 ? 62 : (terr >= 7 ? 38 : terr === 6 || terr === 4 ? 50 : 60) * (p.horse ? 1.4 : 1)) * dt;
    const nx = clamp(ENG.pos.x + dir[0] * sp, 2, WWID - 2), ny = clamp(ENG.pos.y + dir[1] * sp, 2, WHEI - 2);
    const sea1 = isSea(nx, ny);
    if (sea1 && !sea0 && ENG.t - ENG.lastSeaWarn > 3) { toast(p.money >= 1 ? '船に乗った（船賃：1週ごとに4フローリン）' : '船賃がないので、水夫として働きながら乗せてもらう（健康が減る）'); ENG.lastSeaWarn = ENG.t; }
    if (!sea1 && terrainAt(nx, ny) === 8 && terr !== 8 && ENG.t - ENG.lastSeaWarn > 3) { toast('険しい高山だ。足取りが重い……'); ENG.lastSeaWarn = ENG.t; }
    const [lon0, lat0] = [p.lon, p.lat];
    [p.lon, p.lat] = w2ll(nx, ny); ENG.pos.x = nx; ENG.pos.y = ny;
    const km = Math.hypot((p.lon - lon0) * 111 * Math.cos(p.lat * Math.PI / 180), (p.lat - lat0) * 111) * (terrainAt(nx, ny) >= 7 ? 1.8 : 1);
    ENG.km += km; ENG.movedTotal += sp * 3; ENG.moving = true; ENG.walk += dt * 8;
    ENG.dir = Math.abs(dir[0]) > Math.abs(dir[1]) ? (dir[0] > 0 ? 'right' : 'left') : (dir[1] > 0 ? 'down' : 'up');
    const per = sea1 ? 450 : p.horse ? 390 : 280; ENG.per = per;
    while (ENG.km >= per) { ENG.km -= per; onDayPass(sea1); if (!G || G.over || uiBlocking()) break; }
  }
  const c = cityAt(ENG.pos.x, ENG.pos.y, 16);
  ENG.prompt = c ? { type: 'city', id: c.id, text: `${CITIES[c.id].name}に入る` } : null;
  ENG.sea = isSea(ENG.pos.x, ENG.pos.y);
  const tx = clamp(ENG.pos.x - AW / 2, 0, WWID - AW), ty = clamp(ENG.pos.y - AH / 2, 0, WHEI - AH);
  WV.cam[0] += (tx - WV.cam[0]) * Math.min(1, dt * 5); WV.cam[1] += (ty - WV.cam[1]) * Math.min(1, dt * 5);
  WV.ships.forEach(s => { const ddx = s.tx - s.x, ddy = s.ty - s.y, l = Math.hypot(ddx, ddy); if (l < 2) { const n = randSea(); if (n && Math.hypot(n[0] - s.x, n[1] - s.y) < 400) { s.tx = n[0]; s.ty = n[1]; } return; } const nx = s.x + ddx / l * 9 * dt, ny = s.y + ddy / l * 9 * dt; if (!isSea(nx, ny)) { s.tx = s.x; s.ty = s.y; return; } s.x = nx; s.y = ny; s.d = ddx > 0 ? 1 : -1; });
  WV.clouds.forEach(c => { c.x += c.v * dt; if (c.x > WWID + 80) c.x = -80; });
}
function drawWorld(X) {
  buildWorld();
  if (!WV.base) { X.fillStyle = '#2f6ea6'; X.fillRect(0, 0, AW, AH); return; }
  const cam = [Math.round(WV.cam[0]), Math.round(WV.cam[1])];
  X.drawImage(WV.base, -cam[0], -cam[1]);
  // 波のきらめき
  for (let i = 0; i < 70; i++) { const x = Math.floor(hsh(i, Math.floor(ENG.t * .7 + i * .13), 1) * AW), y = Math.floor(hsh(i, Math.floor(ENG.t * .7 + i * .13), 2) * AH); if (isSea(x + cam[0], y + cam[1])) { X.fillStyle = 'rgba(230,246,250,.85)'; X.fillRect(x, y, 2, 1); } }
  // ヴィッテンベルクへの道（後から現れる）
  if (CITIES.wittenberg && yearIdx() >= (CITIES.wittenberg.minYear || 0)) ROADS.filter(r => r.includes('wittenberg')).forEach(([a, c]) => { const A = cityPos(a), B = cityPos(c); X.strokeStyle = '#c9a468'; X.lineWidth = 2; X.setLineDash([4, 2]); X.beginPath(); X.moveTo(A.x - cam[0], A.y - cam[1]); X.lineTo(B.x - cam[0], B.y - cam[1]); X.stroke(); X.setLineDash([]); });
  WV.ships.forEach(s => { const sx = s.x - cam[0], sy = s.y - cam[1]; if (sx < -20 || sx > AW + 20 || sy < -20 || sy > AH + 20) return; X.save(); X.translate(Math.round(sx), Math.round(sy)); if (s.d < 0) X.scale(-1, 1); X.drawImage(shipSprite(Math.sin(ENG.t * 3 + s.x) > 0 ? 1 : 0), -8, -14); X.restore(); });
  visibleCities().forEach(id => { const c = cityPos(id), sx = c.x - cam[0], sy = c.y - cam[1]; if (sx < -40 || sx > AW + 40 || sy < -40 || sy > AH + 40) return; const s = citySprite(id); X.drawImage(s, Math.round(sx - 20), Math.round(sy - 26)); if (G && G.p.city === id) { X.strokeStyle = 'rgba(255,236,150,.9)'; X.lineWidth = 1; X.beginPath(); X.ellipse(Math.round(sx), Math.round(sy + 4), 22 + Math.sin(ENG.t * 4), 9, 0, 0, 7); X.stroke(); } });
  // 主人公
  const px = ENG.pos.x - cam[0], py = ENG.pos.y - cam[1];
  if (ENG.sea) { X.save(); X.translate(Math.round(px), Math.round(py + Math.sin(ENG.t * 3))); if (ENG.dir === 'left') X.scale(-1, 1); X.drawImage(shipSprite(Math.sin(ENG.t * 4) > 0 ? 1 : 0), -8, -14); X.restore(); }
  else drawChar(X, px, py, playerLook(), ENG.dir, ENG.moving ? (Math.floor(ENG.walk) % 4 === 1 ? 1 : Math.floor(ENG.walk) % 4 === 3 ? 2 : 0) : 0);
  if (ENG.target) { X.strokeStyle = 'rgba(255,250,220,.9)'; X.beginPath(); X.ellipse(ENG.target.x - cam[0], ENG.target.y - cam[1], 6 + Math.sin(ENG.t * 6), 3, 0, 0, 7); X.stroke(); }
  // 雲
  X.globalAlpha = .55; WV.clouds.forEach((c, i) => { const sx = c.x - cam[0] * 1.0, sy = c.y - cam[1]; if (sx < -80 || sx > AW + 20 || sy < -40 || sy > AH + 20) return; X.drawImage(cloudSprite(i % 5), Math.round(sx), Math.round(sy)); }); X.globalAlpha = 1;
  const tod = 1;
  if (tod === 0) { X.fillStyle = 'rgba(255,214,160,.12)'; X.fillRect(0, 0, AW, AH); }
  if (tod === 2) { X.save(); X.globalCompositeOperation = 'multiply'; X.fillStyle = 'rgb(110,120,180)'; X.fillRect(0, 0, AW, AH); X.globalCompositeOperation = 'lighter'; visibleCities().forEach(id => { const c = cityPos(id), sx = c.x - cam[0], sy = c.y - cam[1] - 8; if (sx < -40 || sx > AW + 40 || sy < -40 || sy > AH + 40) return; const g = X.createRadialGradient(sx, sy, 0, sx, sy, 28); g.addColorStop(0, 'rgba(255,190,90,.45)'); g.addColorStop(1, 'rgba(255,190,90,0)'); X.fillStyle = g; X.fillRect(sx - 28, sy - 28, 56, 56); }); X.restore(); }
}
function drawWorldLabels(M) {
  const cam = WV.cam, S = 2;
  M.textAlign = 'center';
  M.font = 'bold 22px "Hiragino Mincho ProN","Yu Mincho",serif';
  REALMS_L.forEach(([n, lon, lat]) => { const [x, y] = ll2w(lon, lat), sx = (x - cam[0]) * S, sy = (y - cam[1]) * S; if (sx < -200 || sx > 1480 || sy < -40 || sy > 840) return; M.fillStyle = 'rgba(90,60,30,.42)'; M.fillText(n.split('').join(' '), sx, sy); });
  M.font = 'italic bold 20px "Hiragino Mincho ProN",serif';
  SEAS_L.forEach(([n, lon, lat]) => { const [x, y] = ll2w(lon, lat), sx = (x - cam[0]) * S, sy = (y - cam[1]) * S; if (sx < -200 || sx > 1480 || sy < -40 || sy > 840) return; M.fillStyle = 'rgba(230,246,252,.7)'; M.fillText(n.split('').join(' '), sx, sy); });
  visibleCities().forEach(id => {
    const c = cityPos(id), sx = (c.x - cam[0]) * S, sy = (c.y - cam[1]) * S + 18; if (sx < -100 || sx > 1380 || sy < -40 || sy > 840) return;
    const name = CITIES[id].name; M.font = 'bold 16px "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif'; const w = M.measureText(name).width + 30;
    M.fillStyle = G && G.p.city === id ? '#fff1c2' : 'rgba(255,250,236,.95)'; M.strokeStyle = '#7a5230'; M.lineWidth = 2; rr(M, sx - w / 2, sy, w, 26, 13); M.fill(); M.stroke();
    M.fillStyle = reasonColor(G ? G.reason[id] : CITIES[id].reason); M.beginPath(); M.arc(sx - w / 2 + 12, sy + 13, 5, 0, 7); M.fill(); M.strokeStyle = '#4a2e18'; M.lineWidth = 1; M.stroke();
    M.fillStyle = '#4a2e18'; M.fillText(name, sx + 6, sy + 19);
  });
}
function worldClick(ax, ay) {
  const wx = ax + WV.cam[0], wy = ay + WV.cam[1];
  const c = cityAt(wx, wy, 20);
  ENG.target = c ? { x: c.x, y: c.y + 2, city: c.id } : { x: wx, y: wy };
}
function reasonColor(r) {
  const t = Math.max(0, Math.min(1, r / 100)), a = [200, 50, 40], b = [230, 180, 60], c = [60, 130, 220];
  const m = t < 0.5 ? [a, b, t * 2] : [b, c, (t - 0.5) * 2];
  return `rgb(${m[0].map((v, i) => Math.round(v + (m[1][i] - v) * m[2])).join(',')})`;
}
