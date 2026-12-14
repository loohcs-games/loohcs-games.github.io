'use strict';
// 保存領域（使えない環境ではメモリに保存）
const LS = (() => { try { const s = window.localStorage; s.setItem('__t', '1'); s.removeItem('__t'); return s; } catch (e) { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; } })();
// =====================================================================
//  Art: 立ち絵と背景をすべてコードで描く（90年代PC系ドット絵風）
//  内部解像度 400x236 を 2倍に拡大して表示する
// =====================================================================
const Art = (() => {
  const W = 400, H = 236;

  // ---------- 色ユーティリティ ----------
  const rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const shade = (h, f) => { const c = rgb(h); return hex(f <= 1 ? c.map(v => v * f) : c.map(v => v + (255 - v) * (f - 1))); };
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
  const grad = (cols, t) => { const n = cols.length - 1; const k = Math.min(n - 1, Math.floor(t * n)); return mix(cols[k], cols[k + 1], t * n - k); };
  const srand = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- 描画ヘルパ ----------
  function bands(c, x, y, w, h, cols, steps) {
    for (let i = 0; i < steps; i++) {
      c.fillStyle = grad(cols, steps === 1 ? 0 : i / (steps - 1));
      const y0 = y + Math.floor(h * i / steps), y1 = y + Math.floor(h * (i + 1) / steps);
      c.fillRect(x, y0, w, y1 - y0);
    }
  }
  const rect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const circ = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  const ell = (c, x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
  function poly(c, pts, col, stroke, lw = 1) {
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
    if (col) { c.fillStyle = col; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  function line(c, x1, y1, x2, y2, col, lw = 1) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }

  const TREE = {
    spring: ['#c86a8c', '#eea0bc', '#fcd6e4'],
    summer: ['#2a6e36', '#44983e', '#86c860'],
    autumn: ['#a8482a', '#dc8030', '#f4c058'],
    winter: ['#38584a', '#58786a', '#a8c0b4'],
  };
  function tree(c, x, y, s, pal) {
    const [d, m, l] = pal;
    const pts = [[0, 0, 1], [-.85, .35, .75], [.85, .3, .78], [-.45, -.6, .75], [.5, -.55, .72], [0, .55, .8], [-.1, -.95, .55]];
    pts.forEach(([dx, dy, r]) => circ(c, x + dx * s, y + dy * s, r * s, d));
    pts.forEach(([dx, dy, r]) => circ(c, x + dx * s - r * s * .12, y + dy * s - r * s * .18, r * s * .8, m));
    pts.forEach(([dx, dy, r]) => circ(c, x + dx * s - r * s * .35, y + dy * s - r * s * .42, r * s * .36, l));
  }
  function trunk(c, x, y, w, h) { rect(c, x, y, w, h, '#6a4428'); rect(c, x, y, Math.max(1, w / 3), h, '#8a5c38'); }
  function cloud(c, x, y, s) {
    [[0, 0, 1], [1.1, .2, .8], [-1.1, .25, .75], [.5, -.5, .8], [-.5, -.4, .7]].forEach(([dx, dy, r]) => circ(c, x + dx * s, y + dy * s + 2, r * s, '#cfe2f2'));
    [[0, 0, 1], [1.1, .2, .8], [-1.1, .25, .75], [.5, -.5, .8], [-.5, -.4, .7]].forEach(([dx, dy, r]) => circ(c, x + dx * s, y + dy * s, r * s, '#ffffff'));
  }
  function sky(c, h, o, cols) {
    bands(c, 0, 0, W, h, cols || ['#4e96dc', '#8cc4ee', '#d8eefa'], 10);
    if (!cols) { cloud(c, 70, 30, 10); cloud(c, 260, 46, 8); cloud(c, 350, 22, 6); }
  }
  function petals(c, n, seed, col = '#ffd0e0') {
    const r = srand(seed);
    for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H; rect(c, x | 0, y | 0, 2, 1, col); rect(c, (x | 0) + 1, (y | 0) + 1, 1, 1, '#f0a0c0'); }
  }
  function snow(c, n, seed) { const r = srand(seed); for (let i = 0; i < n; i++) rect(c, (r() * W) | 0, (r() * H) | 0, r() < .3 ? 2 : 1, r() < .3 ? 2 : 1, '#ffffff'); }
  function stars(c, n, seed, hmax) { const r = srand(seed); for (let i = 0; i < n; i++) rect(c, (r() * W) | 0, (r() * hmax) | 0, 1, 1, r() < .5 ? '#ffffff' : '#bcd0ff'); }

  // ---------- 背景 ----------
  const BG = {
    black(c) { rect(c, 0, 0, W, H, '#000'); },
    white(c) { rect(c, 0, 0, W, H, '#fff'); },

    room(c, o) {
      bands(c, 0, 0, W, 168, ['#f6e8cc', '#e2c8a0'], 6);
      c.fillStyle = 'rgba(190,150,100,.16)'; for (let x = 0; x < W; x += 22) c.fillRect(x, 0, 9, 168);
      // 窓
      rect(c, 34, 24, 128, 98, '#fdfdf6');
      const night = o.time === 'night';
      bands(c, 40, 30, 116, 86, night ? ['#101c44', '#2c3c74'] : o.time === 'evening' ? ['#f0a060', '#f8d8a0'] : ['#5aa6e6', '#cce8f8'], 6);
      if (night) stars(c, 30, 3, 0); else { cloud(c, 72, 64, 8); cloud(c, 130, 86, 6); }
      if (night) { c.save(); c.beginPath(); c.rect(40, 30, 116, 86); c.clip(); stars(c, 400, 7, 236); c.restore(); circ(c, 128, 50, 9, '#fff6c0'); }
      rect(c, 96, 30, 4, 86, '#fdfdf6'); rect(c, 40, 70, 116, 4, '#fdfdf6');
      poly(c, [[26, 18], [54, 18], [46, 132], [22, 136]], '#e8889a', '#b05868'); poly(c, [[142, 18], [170, 18], [174, 136], [150, 132]], '#e8889a', '#b05868');
      rect(c, 18, 14, 160, 6, '#9a643a');
      // ポスター
      rect(c, 204, 30, 50, 66, '#2c4c8c'); circ(c, 229, 56, 13, '#f8d050'); rect(c, 210, 80, 38, 4, '#fff'); rect(c, 214, 87, 30, 3, '#9ab8f0');
      // 棚
      rect(c, 272, 44, 116, 7, '#9a643a'); rect(c, 272, 51, 116, 2, '#6a4024');
      const r = srand(11), bc = ['#c83c3c', '#3c6cc8', '#e8b040', '#4a9a5a', '#8a5ab0', '#e0e0e0'];
      for (let x = 276; x < 384; x += 7) { const h = 14 + (r() * 10 | 0); rect(c, x, 44 - h, 6, h, bc[(r() * bc.length) | 0]); }
      // 床
      bands(c, 0, 168, W, 68, ['#b47c4a', '#8a5830'], 5);
      for (let y = 176; y < H; y += 12) line(c, 0, y, W, y, 'rgba(70,40,20,.35)');
      // ベッド
      rect(c, 244, 140, 156, 22, '#8a5a34'); rect(c, 250, 150, 150, 52, '#f2f2f6'); rect(c, 270, 160, 130, 50, '#4a7cc8'); rect(c, 270, 160, 130, 6, '#6a9ce0');
      ell(c, 284, 154, 20, 8, '#fff'); rect(c, 250, 202, 150, 6, '#6a4024');
      // 机
      rect(c, 8, 146, 136, 12, '#a0703e'); rect(c, 8, 156, 136, 3, '#6a4024'); rect(c, 14, 159, 10, 66, '#7a4c26'); rect(c, 128, 159, 10, 66, '#7a4c26');
      rect(c, 100, 120, 4, 26, '#555'); poly(c, [[88, 112], [116, 112], [110, 124], [94, 124]], '#e8d040', '#8a7020');
      rect(c, 30, 136, 40, 10, '#fff'); rect(c, 36, 130, 28, 6, '#c83c3c');
      if (night) { c.fillStyle = 'rgba(20,20,70,.35)'; c.fillRect(0, 0, W, H); }
      if (o.time === 'evening') { c.fillStyle = 'rgba(255,140,60,.15)'; c.fillRect(0, 0, W, H); }
    },

    school(c, o) {
      const pal = TREE[o.season || 'spring'];
      sky(c, 150, o);
      // 遠景の木
      for (let x = -10; x < W + 20; x += 26) tree(c, x, 128, 14, TREE[o.season === 'spring' ? 'summer' : (o.season || 'summer')].map(v => shade(v, .8)));
      // 校舎
      const by = 66;
      rect(c, 40, by, 320, 100, '#efe8da'); rect(c, 40, by + 90, 320, 10, '#cfc4b0'); rect(c, 36, by - 5, 328, 6, '#b4aa98');
      for (let r = 0; r < 3; r++) for (let k = 0; k < 13; k++) {
        if (k === 6) continue;
        const x = 50 + k * 23.5, y = by + 12 + r * 27;
        rect(c, x, y, 15, 16, '#5d8fb4'); rect(c, x + 1, y + 1, 13, 7, '#a6d4f0'); rect(c, x, y + 8, 15, 1, '#e8f4fc');
      }
      // 時計台
      rect(c, 176, 18, 48, 60, '#efe8da'); rect(c, 220, 18, 4, 60, '#d4cab6');
      poly(c, [[170, 20], [200, -2], [230, 20]], '#7a4e3c', '#4a2c20');
      circ(c, 200, 40, 13, '#4a3a30'); circ(c, 200, 40, 11, '#fffaf0'); line(c, 200, 40, 200, 32, '#333', 1.5); line(c, 200, 40, 206, 42, '#333', 1.5);
      rect(c, 188, 58, 24, 30, '#6a5040'); rect(c, 190, 60, 20, 28, '#3a2c22');
      // 地面
      bands(c, 0, 164, W, 72, ['#e6d6ae', '#c8b486'], 5);
      // 門柱
      rect(c, 22, 118, 18, 100, '#b8b2a6'); rect(c, 22, 118, 6, 100, '#d6d0c4'); rect(c, 360, 118, 18, 100, '#b8b2a6'); rect(c, 360, 118, 6, 100, '#d6d0c4');
      rect(c, 26, 150, 10, 26, '#e8e4dc'); for (let i = 0; i < 4; i++) rect(c, 29, 153 + i * 6, 4, 4, '#3a3a3a');
      // 手前の木
      trunk(c, 6, 120, 10, 70); trunk(c, 384, 110, 12, 80);
      tree(c, 4, 98, 36, pal); tree(c, 396, 88, 40, pal);
      if ((o.season || 'spring') === 'spring') petals(c, 60, 5);
      if (o.season === 'winter') snow(c, 90, 9);
    },

    hallway(c) {
      const vx = 200;
      poly(c, [[0, 0], [W, 0], [250, 66], [150, 66]], '#f4f0e6');
      poly(c, [[0, 0], [150, 66], [150, 132], [0, H]], '#ebe3d0');
      poly(c, [[W, 0], [250, 66], [250, 132], [W, H]], '#e2d8c2');
      rect(c, 150, 66, 100, 66, '#d8ceb8'); rect(c, 186, 84, 28, 48, '#9ab8d0');
      poly(c, [[0, H], [W, H], [250, 132], [150, 132]], '#c4ae84');
      for (let i = 0; i <= 8; i++) { const x = i * 50; line(c, x, H, 150 + i * 12.5, 132, 'rgba(110,80,40,.35)'); }
      // 左の窓（遠近）
      for (let i = 0; i < 4; i++) {
        const s0 = i * .24 + .03, s1 = s0 + .17;
        const X = s => 150 * s, T = s => 66 * s + 16 * (1 - s) + 4, B = s => H - (H - 132) * s - 70 * (1 - s) + 0;
        poly(c, [[X(s0), T(s0)], [X(s1), T(s1)], [X(s1), B(s1)], [X(s0), B(s0)]], '#bfe0f4', '#8a8a80');
        poly(c, [[X(s0), T(s0)], [X(s1), T(s1)], [X(s1), (T(s1) + B(s1)) / 2], [X(s0), (T(s0) + B(s0)) / 2]], '#9cccec');
      }
      // 右の扉
      for (let i = 0; i < 3; i++) {
        const s0 = i * .3 + .08, s1 = s0 + .14;
        const X = s => W - 150 * s, T = s => 66 * s + 40 * (1 - s), B = s => H - (H - 132) * s;
        poly(c, [[X(s0), T(s0)], [X(s1), T(s1)], [X(s1), B(s1)], [X(s0), B(s0)]], '#a87a4c', '#6a4628');
        poly(c, [[X(s0) - 4 * (1 - s0), T(s0) - 14 * (1 - s0)], [X(s1), T(s1) - 10 * (1 - s1)], [X(s1), T(s1) - 3], [X(s0) - 4 * (1 - s0), T(s0) - 4]], '#f4f4ee', '#888');
      }
      for (let i = 0; i < 4; i++) { const y = 8 + i * 14, w = 60 - i * 12; rect(c, vx - w / 2, y, w, 3, '#fffff0'); }
      c.fillStyle = 'rgba(255,250,220,.12)'; c.fillRect(0, 0, 150, H);
    },

    classroom(c, o) {
      bands(c, 0, 0, W, 170, ['#f0e6d0', '#ddd0b4'], 5);
      // 窓（左）
      rect(c, 0, 18, 74, 132, '#c8c0b0');
      bands(c, 4, 22, 66, 124, o.time === 'evening' ? ['#e88850', '#f8d0a0'] : ['#7ab8e8', '#d8f0fc'], 6);
      rect(c, 36, 22, 3, 124, '#c8c0b0'); rect(c, 4, 82, 66, 3, '#c8c0b0');
      // 黒板
      rect(c, 100, 28, 214, 92, '#8a5a30'); rect(c, 104, 32, 206, 84, '#2c5a3c'); rect(c, 104, 32, 206, 10, '#34684a');
      c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 1;
      [[120, 56, 70], [120, 70, 110], [120, 84, 50], [210, 56, 80]].forEach(([x, y, w]) => { c.beginPath(); c.moveTo(x, y); for (let i = 0; i < w; i += 6) c.lineTo(x + i, y + ((i / 6) % 2 ? 2 : -1)); c.stroke(); });
      rect(c, 100, 120, 214, 5, '#7a4c26'); rect(c, 140, 117, 8, 3, '#fff'); rect(c, 160, 117, 6, 3, '#f8a0a0');
      rect(c, 336, 30, 40, 54, '#f8f8f0'); rect(c, 340, 36, 32, 3, '#888'); rect(c, 340, 44, 28, 3, '#888'); rect(c, 340, 52, 30, 3, '#888');
      // 床
      bands(c, 0, 170, W, 66, ['#c0925a', '#9a6c3c'], 5);
      // 机
      const desk = (x, y, s) => {
        poly(c, [[x, y], [x + 60 * s, y], [x + 66 * s, y + 14 * s], [x - 6 * s, y + 14 * s]], '#d8a868', '#7a4c26');
        rect(c, x - 6 * s, y + 14 * s, 72 * s, 5 * s, '#a87440');
        rect(c, x, y + 19 * s, 4 * s, 30 * s, '#777'); rect(c, x + 56 * s, y + 19 * s, 4 * s, 30 * s, '#777');
      };
      [[40, 168, .8], [150, 168, .8], [260, 168, .8], [-10, 196, 1.1], [130, 196, 1.1], [270, 196, 1.1]].forEach(a => desk(...a));
      if (o.time === 'evening') { c.fillStyle = 'rgba(255,130,50,.18)'; c.fillRect(0, 0, W, H); }
    },

    library(c) {
      bands(c, 0, 0, W, H, ['#e8dcc0', '#cdb894'], 5);
      const r = srand(21), bc = ['#9a2c2c', '#2c4c8c', '#c89838', '#3a7a4a', '#6a3a8a', '#e8e0d0', '#8a5a34', '#c86a3a'];
      for (let sx = 0; sx < W; sx += 100) {
        if (sx === 200) { // 窓
          rect(c, sx + 10, 14, 80, 130, '#d8ccb0'); bands(c, sx + 14, 18, 72, 122, ['#9ccaf0', '#e8f6fc'], 5); rect(c, sx + 48, 18, 3, 122, '#d8ccb0');
          continue;
        }
        rect(c, sx + 4, 6, 94, 176, '#7a4e2a'); rect(c, sx + 8, 10, 86, 168, '#4a2c16');
        for (let sy = 10; sy < 170; sy += 34) {
          let x = sx + 8;
          while (x < sx + 90) { const w = 4 + (r() * 5 | 0), h = 22 + (r() * 9 | 0); if (x + w > sx + 94) break; rect(c, x, sy + 32 - h, w, h, bc[(r() * bc.length) | 0]); rect(c, x, sy + 34 - h, w, 1, 'rgba(255,255,255,.35)'); x += w + (r() < .1 ? 3 : 0); }
          rect(c, sx + 6, sy + 32, 90, 4, '#8a5a32');
        }
      }
      bands(c, 0, 182, W, 54, ['#a07a4a', '#7a5630'], 4);
      rect(c, 40, 196, 320, 12, '#b88a50'); rect(c, 40, 208, 320, 4, '#6a4426'); rect(c, 60, 212, 8, 30, '#6a4426'); rect(c, 332, 212, 8, 30, '#6a4426');
      c.fillStyle = 'rgba(255,250,210,.12)'; poly(c, [[214, 18], [286, 18], [360, 236], [150, 236]], 'rgba(255,250,210,.14)');
    },

    park(c, o) {
      const pal = TREE[o.season || 'summer'];
      sky(c, 110, o, ['#7cbce8', '#bfe2f6', '#eef8fc']);
      cloud(c, 120, 26, 9);
      for (let x = 150; x < W + 30; x += 34) { trunk(c, x - 3, 80, 6, 30); tree(c, x, 70, 22, pal.map(v => shade(v, .85))); }
      trunk(c, 30, 50, 12, 70); tree(c, 26, 34, 44, pal); tree(c, 90, 56, 26, pal);
      // 芝生
      bands(c, 0, 104, W, 132, ['#8acc5a', '#5aa83c', '#4a9632'], 8);
      const r = srand(31); for (let i = 0; i < 120; i++) { const x = r() * W | 0, y = 110 + r() * 126 | 0; rect(c, x, y, 1, 2, 'rgba(30,80,20,.45)'); rect(c, x + 1, y - 1, 1, 2, 'rgba(180,240,140,.5)'); }
      // 小道
      c.fillStyle = '#e2d0a2'; c.beginPath(); c.moveTo(0, 150); c.quadraticCurveTo(120, 130, 160, 104); c.lineTo(178, 104); c.quadraticCurveTo(150, 150, 0, 196); c.closePath(); c.fill();
      // 街灯
      rect(c, 64, 46, 3, 112, '#5a6070'); poly(c, [[56, 40], [74, 40], [70, 52], [60, 52]], '#e8f0f4', '#5a6070'); rect(c, 60, 156, 11, 4, '#5a6070');
      // ベンチ
      rect(c, 14, 140, 52, 4, '#fafafa'); rect(c, 14, 148, 52, 4, '#fafafa'); rect(c, 10, 158, 58, 5, '#e8e8e8'); rect(c, 14, 163, 3, 12, '#888'); rect(c, 60, 163, 3, 12, '#888');
      if (o.season === 'spring') petals(c, 40, 8);
      if (o.season === 'winter') snow(c, 80, 4);
    },

    town(c, o) {
      sky(c, 120, o);
      const r = srand(41), cols = ['#c8b8a0', '#a8b8c8', '#e0d0c0', '#b8a898', '#d8c0b0', '#9aa8b8'];
      let x = -10;
      while (x < W) {
        const w = 50 + (r() * 40 | 0), h = 70 + (r() * 80 | 0), col = cols[(r() * cols.length) | 0];
        rect(c, x, 170 - h, w, h, col); rect(c, x + w - 4, 170 - h, 4, h, shade(col, .85));
        for (let wy = 176 - h; wy < 136; wy += 14) for (let wx = x + 6; wx < x + w - 10; wx += 12) rect(c, wx, wy, 7, 8, '#6a8aa8');
        const sc = ['#e83c5c', '#f0b030', '#3c8ce8', '#40b070'][(r() * 4) | 0];
        rect(c, x + 6, 140, w - 14, 10, sc); rect(c, x + 10, 143, w - 26, 4, '#fff');
        rect(c, x + 6, 150, w - 14, 20, '#5a4a40'); rect(c, x + 10, 152, w - 22, 16, '#a8d0e8');
        x += w + 2;
      }
      bands(c, 0, 170, W, 22, ['#d8d0c4', '#c0b8ac'], 2);
      for (let i = 0; i < W; i += 20) line(c, i, 170, i - 10, 192, 'rgba(0,0,0,.12)');
      bands(c, 0, 192, W, 44, ['#6a6a70', '#55555c'], 3);
      for (let i = 0; i < W; i += 40) rect(c, i, 212, 20, 3, '#f0f0e0');
      if (o.season === 'winter') snow(c, 60, 12);
    },

    amusement(c, o) {
      sky(c, 170, o, ['#58a8ec', '#a0d4f6', '#e4f4fc']);
      cloud(c, 60, 30, 9); cloud(c, 170, 18, 6);
      // 観覧車
      const cx = 290, cy = 100, R = 76;
      c.strokeStyle = '#e8e8f0'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke();
      c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, R - 8, 0, Math.PI * 2); c.stroke();
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; line(c, cx, cy, cx + Math.cos(a) * R, cy + Math.sin(a) * R, '#d0d0e0', 1); }
      const gc = ['#e84a6a', '#f0c030', '#40a0e0', '#50c080', '#c070e0', '#f08040'];
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + .2, gx = cx + Math.cos(a) * R, gy = cy + Math.sin(a) * R; rect(c, gx - 5, gy, 10, 9, gc[i % 6]); rect(c, gx - 3, gy + 2, 6, 3, '#e8f8ff'); }
      circ(c, cx, cy, 7, '#c03050');
      poly(c, [[cx, cy], [cx - 40, 200], [cx - 32, 200]], '#d0d0dc'); poly(c, [[cx, cy], [cx + 40, 200], [cx + 32, 200]], '#d0d0dc');
      // ジェットコースター
      c.strokeStyle = '#d83040'; c.lineWidth = 3; c.beginPath();
      for (let x = 0; x <= 200; x += 4) { const y = 120 - Math.sin(x / 30) * 30 - (x < 60 ? x * .5 : 30) + 40; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      for (let x = 10; x < 200; x += 18) { const y = 120 - Math.sin(x / 30) * 30 - (x < 60 ? x * .5 : 30) + 40; line(c, x, y, x, 200, '#b8b8c4', 1.5); }
      // テント
      poly(c, [[20, 200], [60, 160], [100, 200]], '#e84a6a'); poly(c, [[40, 200], [60, 160], [70, 200]], '#fff');
      bands(c, 0, 196, W, 40, ['#e0c8a0', '#c4a878'], 3);
      for (let i = 0; i < 10; i++) { const fx = i * 42 + 6; line(c, fx, 0, fx + 21, 14, '#888', 1); poly(c, [[fx + 6, 3], [fx + 14, 3], [fx + 10, 12]], gc[i % 6]); }
    },

    beach(c) {
      sky(c, 110, {}, ['#3a96e8', '#88ccf6', '#d8f2fc']);
      cloud(c, 80, 40, 12); cloud(c, 300, 60, 9);
      ell(c, 330, 108, 70, 14, '#a8d0e8');
      bands(c, 0, 106, W, 60, ['#2a6ab8', '#3a9ad0', '#6ac8e0'], 6);
      const r = srand(51); for (let i = 0; i < 50; i++) { const x = r() * W | 0, y = 108 + r() * 56 | 0; rect(c, x, y, 6 + (r() * 8 | 0), 1, 'rgba(255,255,255,.7)'); }
      c.fillStyle = '#f8fcff'; c.beginPath(); c.moveTo(0, 166); for (let x = 0; x <= W; x += 10) c.lineTo(x, 164 + Math.sin(x / 14) * 3); c.lineTo(W, 172); c.lineTo(0, 172); c.fill();
      bands(c, 0, 170, W, 66, ['#f4e0a8', '#e4c888'], 5);
      // パラソル
      rect(c, 70, 120, 3, 90, '#ddd');
      poly(c, [[30, 130], [71, 104], [112, 130]], '#e84a5a');
      poly(c, [[50, 130], [71, 104], [64, 130]], '#fff'); poly(c, [[78, 130], [71, 104], [92, 130]], '#fff');
      ell(c, 160, 214, 22, 6, '#f8f0e0'); rect(c, 140, 210, 40, 4, '#3a8ad0');
    },

    museum(c) {
      bands(c, 0, 0, W, 176, ['#f0e8dc', '#ddd2c0'], 5);
      rect(c, 0, 168, W, 8, '#b8a888');
      bands(c, 0, 176, W, 60, ['#8a6440', '#5a4028'], 4);
      for (let i = 0; i < 8; i++) line(c, i * 60 - 20, H, 200 + (i - 3.5) * 30, 176, 'rgba(255,255,255,.08)');
      const frame = (x, y, w, h, draw) => {
        poly(c, [[x - 20, 0], [x + w + 20, 0], [x + w + 30, y + h + 30], [x - 30, y + h + 30]], 'rgba(255,250,220,.18)');
        rect(c, x - 6, y - 6, w + 12, h + 12, '#b88a30'); rect(c, x - 3, y - 3, w + 6, h + 6, '#e8c060'); rect(c, x, y, w, h, '#fff'); draw(x, y, w, h);
      };
      frame(30, 40, 80, 64, (x, y, w, h) => { bands(c, x, y, w, h, ['#88b8e0', '#f0e8c0'], 4); rect(c, x, y + 44, w, 20, '#5a9a4a'); circ(c, x + 60, y + 16, 8, '#f8d060'); poly(c, [[x + 10, y + 44], [x + 30, y + 22], [x + 50, y + 44]], '#7a8aa0'); });
      frame(160, 30, 80, 100, (x, y, w, h) => { rect(c, x, y, w, h, '#3a3050'); ell(c, x + 40, y + 46, 18, 22, '#e8c8a8'); poly(c, [[x + 14, y + 100], [x + 40, y + 70], [x + 66, y + 100]], '#8a3040'); ell(c, x + 40, y + 34, 20, 14, '#4a2a1a'); });
      frame(290, 46, 80, 56, (x, y, w, h) => { rect(c, x, y, w, h, '#f4ecd8'); circ(c, x + 24, y + 26, 14, '#e84a3a'); rect(c, x + 40, y + 10, 26, 30, '#3a6ac8'); poly(c, [[x + 10, y + 50], [x + 70, y + 46], [x + 50, y + 30]], '#f0c030'); });
      rect(c, 150, 190, 100, 10, '#6a4830'); rect(c, 156, 200, 6, 18, '#4a3020'); rect(c, 238, 200, 6, 18, '#4a3020');
    },

    cinema(c) {
      bands(c, 0, 0, W, H, ['#1a1024', '#2a1830'], 4);
      const g = c.createLinearGradient(0, 20, 0, 130); g.addColorStop(0, '#dce8f8'); g.addColorStop(1, '#a8b8d8');
      c.fillStyle = g; c.fillRect(60, 18, 280, 112);
      rect(c, 60, 18, 280, 4, '#888'); poly(c, [[50, 10], [60, 18], [60, 130], [40, 140]], '#7a1828'); poly(c, [[350, 10], [340, 18], [340, 130], [360, 140]], '#7a1828');
      bands(c, 80, 40, 240, 70, ['#ffcfa0', '#f08a6a', '#6a4a80'], 5); circ(c, 200, 96, 18, '#fff0c0'); rect(c, 80, 96, 240, 14, '#3a2a4a');
      poly(c, [[200, 236], [60, 18], [340, 18]], 'rgba(200,220,255,.05)');
      for (let row = 0; row < 3; row++) for (let i = -1; i < 14; i++) {
        const x = i * 30 + (row % 2) * 15, y = 160 + row * 26;
        c.fillStyle = shade('#8a1c30', .6 + row * .2); c.beginPath(); c.roundRect ? c.roundRect(x, y, 26, 30, 6) : c.rect(x, y, 26, 30); c.fill();
      }
    },

    aquarium(c) {
      bands(c, 0, 0, W, H, ['#0a2a5a', '#1a5a9a', '#2a8ac0'], 8);
      for (let i = 0; i < 5; i++) poly(c, [[60 + i * 80, 0], [90 + i * 80, 0], [40 + i * 90, 200], [10 + i * 90, 200]], 'rgba(200,240,255,.07)');
      const r = srand(61);
      const fish = (x, y, s, col) => { ell(c, x, y, 7 * s, 4 * s, col); poly(c, [[x + 6 * s, y], [x + 12 * s, y - 4 * s], [x + 12 * s, y + 4 * s]], col); circ(c, x - 4 * s, y - 1 * s, 1, '#fff'); };
      for (let i = 0; i < 18; i++) fish(r() * W, 20 + r() * 150, .6 + r() * 1.2, ['#f0c030', '#f08040', '#c0e8f8', '#f0f0f0', '#ff7090'][(r() * 5) | 0]);
      // エイ
      poly(c, [[230, 70], [280, 56], [300, 76], [280, 82]], '#3a5a7a'); line(c, 300, 76, 330, 88, '#3a5a7a', 1.5);
      for (let i = 0; i < 40; i++) circ(c, r() * W, r() * 190, r() * 2 + .5, 'rgba(220,250,255,.5)');
      // 岩と海藻
      for (let x = -10; x < W; x += 40) ell(c, x + 20, 206, 30, 16, '#2a4050');
      for (let x = 10; x < W; x += 34) { c.strokeStyle = '#3a9a5a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, 210); c.quadraticCurveTo(x + 10, 180, x, 160); c.stroke(); }
      rect(c, 0, 214, W, 22, '#101820'); rect(c, 0, 0, W, 4, '#101820');
    },

    shrine(c, o) {
      const pal = TREE[o.season || 'summer'];
      sky(c, 140, o, o.season === 'winter' ? ['#88a8c8', '#c8d8e8', '#eef2f6'] : undefined);
      for (let x = -10; x < W + 30; x += 36) { trunk(c, x - 3, 90, 7, 60); tree(c, x, 80, 26, ['#244a2c', '#336a3a', '#5a9a50']); }
      bands(c, 0, 150, W, 86, ['#d8d0c0', '#bab0a0'], 4);
      poly(c, [[170, 150], [230, 150], [300, 236], [100, 236]], '#e4dccc');
      for (let i = 0; i < 6; i++) line(c, 130 - i * 4, 160 + i * 14, 270 + i * 4, 160 + i * 14, 'rgba(0,0,0,.1)');
      // 鳥居
      const R1 = '#d83a2a', R2 = '#9a2418';
      rect(c, 132, 46, 12, 150, R1); rect(c, 256, 46, 12, 150, R1); rect(c, 132, 46, 4, 150, '#f05a40'); rect(c, 256, 46, 4, 150, '#f05a40');
      poly(c, [[100, 30], [300, 30], [306, 22], [94, 22]], '#2a2a2a'); rect(c, 104, 30, 192, 10, R1); rect(c, 104, 38, 192, 2, R2);
      rect(c, 120, 60, 160, 8, R1); rect(c, 192, 40, 16, 20, R1); rect(c, 194, 42, 12, 16, '#e8d8a0');
      rect(c, 128, 190, 20, 8, '#333'); rect(c, 252, 190, 20, 8, '#333');
      // 灯籠
      [[60, 150], [330, 150]].forEach(([x, y]) => { rect(c, x - 4, y, 8, 40, '#a8a49c'); rect(c, x - 10, y - 14, 20, 14, '#c8c4bc'); rect(c, x - 6, y - 11, 12, 8, '#f8e8a0'); poly(c, [[x - 14, y - 14], [x, y - 24], [x + 14, y - 14]], '#8a867e'); });
      if (o.season === 'winter') snow(c, 120, 14);
    },

    track(c, o) {
      sky(c, 96, o);
      // スタンド
      rect(c, 0, 66, W, 34, '#a8a8b0'); for (let y = 70; y < 100; y += 6) rect(c, 0, y, W, 2, '#888890');
      const r = srand(71); for (let i = 0; i < 90; i++) rect(c, r() * W | 0, 68 + r() * 28 | 0, 2, 3, ['#e84a4a', '#3a6ae8', '#f0f0f0', '#f0c030'][(r() * 4) | 0]);
      bands(c, 0, 100, W, 136, ['#5aa83c', '#4a9632'], 3);
      c.fillStyle = '#c86a3c'; c.beginPath(); c.ellipse(200, 190, 260, 80, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#5aa83c'; c.beginPath(); c.ellipse(200, 196, 200, 46, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1;
      for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(200, 192, 210 + k * 15, 52 + k * 8, 0, Math.PI, Math.PI * 2); c.stroke(); }
      for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(0, 214 + k * 6); c.lineTo(W, 214 + k * 6); c.stroke(); }
      rect(c, 0, 210, W, 26, '#c86a3c'); for (let k = 0; k < 5; k++) rect(c, 0, 212 + k * 5, W, 1, 'rgba(255,255,255,.85)');
    },

    gym(c) {
      bands(c, 0, 0, W, 130, ['#e8e0d0', '#d0c4ac'], 4);
      for (let x = 0; x < W; x += 40) rect(c, x, 0, 4, 130, '#b8a888');
      rect(c, 0, 0, W, 10, '#7a7a80');
      rect(c, 120, 30, 160, 88, '#5a2028'); bands(c, 124, 34, 152, 84, ['#c8283c', '#8a1828'], 4);
      for (let x = 128; x < 272; x += 12) rect(c, x, 34, 3, 84, 'rgba(0,0,0,.2)');
      rect(c, 110, 118, 180, 14, '#8a5a30');
      // ゴール
      rect(c, 30, 40, 50, 34, '#fff'); rect(c, 30, 40, 50, 34, 'rgba(0,0,0,0)'); c.strokeStyle = '#c03020'; c.lineWidth = 2; c.strokeRect(46, 54, 18, 12); line(c, 44, 74, 66, 74, '#e86030', 3);
      rect(c, 320, 40, 50, 34, '#fff'); c.strokeRect(336, 54, 18, 12); line(c, 334, 74, 356, 74, '#e86030', 3);
      bands(c, 0, 130, W, 106, ['#e0b070', '#c48a48'], 6);
      for (let x = -200; x < W + 200; x += 26) line(c, 200 + (x - 200) * .4, 130, x, H, 'rgba(120,70,20,.25)');
      c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(200, 190, 60, 18, 0, 0, Math.PI * 2); c.stroke(); line(c, 200, 130, 200, H, '#fff', 1.5);
    },

    night(c) {
      bands(c, 0, 0, W, 170, ['#060a24', '#14204a', '#2a2a5a'], 8);
      stars(c, 90, 81, 120);
      const r = srand(91);
      let x = -10; while (x < W) { const w = 40 + (r() * 40 | 0), h = 50 + (r() * 80 | 0); rect(c, x, 170 - h, w, h, '#1a1a34'); for (let wy = 176 - h; wy < 164; wy += 10) for (let wx = x + 4; wx < x + w - 6; wx += 9) if (r() < .45) rect(c, wx, wy, 5, 6, '#f8d880'); x += w + 3; }
      bands(c, 0, 170, W, 66, ['#e8ecf4', '#c8d0e0'], 4);
      // ツリー
      for (let k = 0; k < 4; k++) poly(c, [[200, 30 + k * 34], [150 - k * 10, 90 + k * 34], [250 + k * 10, 90 + k * 34]], k % 2 ? '#1e6a3a' : '#2a7a44');
      rect(c, 192, 196, 16, 20, '#6a4428');
      poly(c, [[200, 18], [204, 28], [214, 28], [206, 34], [210, 44], [200, 38], [190, 44], [194, 34], [186, 28], [196, 28]], '#f8e050');
      for (let i = 0; i < 40; i++) { const t = r(), y = 40 + t * 150, w = 10 + t * 70; circ(c, 200 + (r() - .5) * 2 * w, y, 1.6, ['#ff5050', '#f8e050', '#60b0ff', '#ffffff'][(r() * 4) | 0]); }
      snow(c, 100, 93);
    },

    festival(c) {
      bands(c, 0, 0, W, 150, ['#0a0e2a', '#1c1a48', '#3a2a5a'], 8);
      stars(c, 60, 101, 100);
      const fw = (x, y, r, col) => { for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; for (let j = 3; j < 8; j++) { const rr = r * j / 7; rect(c, x + Math.cos(a) * rr, y + Math.sin(a) * rr, 2, 2, j > 5 ? col : shade(col, 1.4)); } } circ(c, x, y, 3, '#fff'); };
      fw(110, 50, 40, '#ff6a8a'); fw(300, 36, 30, '#f8d850'); fw(230, 76, 22, '#6ad0ff');
      // 屋台
      for (let i = 0; i < 5; i++) {
        const x = i * 84 - 8;
        rect(c, x, 128, 76, 60, '#5a3a22'); rect(c, x + 4, 146, 68, 34, '#f8d890');
        for (let k = 0; k < 8; k++) rect(c, x + k * 9.5, 118, 9.5, 14, k % 2 ? '#ffffff' : '#d8283a');
        rect(c, x + 10, 150, 56, 8, ['#e8303a', '#2a6ae0', '#f0a020', '#30a060', '#a040c0'][i]);
      }
      // 提灯
      c.strokeStyle = '#2a2020'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 96); c.quadraticCurveTo(200, 130, W, 96); c.stroke();
      for (let i = 0; i < 12; i++) { const x = 16 + i * 33, y = 96 + Math.sin(i / 11 * Math.PI) * 17 + 6; circ(c, x, y, 9, 'rgba(255,160,80,.25)'); ell(c, x, y, 6, 8, '#e83a30'); rect(c, x - 4, y - 9, 8, 2, '#222'); rect(c, x - 4, y + 7, 8, 2, '#222'); ell(c, x - 2, y - 2, 1.5, 3, '#ffb080'); }
      bands(c, 0, 188, W, 48, ['#3a2a30', '#241a20'], 3);
      c.fillStyle = 'rgba(255,170,90,.12)'; c.fillRect(0, 110, W, 126);
    },

    kyoto(c) {
      sky(c, 150, {}, ['#7ab0e0', '#c4e0f4', '#f2f6f4']);
      cloud(c, 300, 30, 9);
      for (let x = -10; x < W + 30; x += 30) { trunk(c, x - 3, 110, 6, 40); tree(c, x, 104, 20, TREE.autumn.map(v => shade(v, .85))); }
      // 五重塔
      const px = 290;
      for (let k = 0; k < 5; k++) {
        const y = 30 + k * 22, w = 34 + k * 7;
        rect(c, px - w / 2 + 10, y + 6, w - 20, 16, '#7a3020'); rect(c, px - w / 2 + 12, y + 8, w - 24, 12, '#c84a2a');
        poly(c, [[px - w / 2 - 6, y + 8], [px + w / 2 + 6, y + 8], [px + w / 2 - 2, y], [px - w / 2 + 2, y]], '#3a2a28');
      }
      rect(c, px - 1, 4, 3, 28, '#c8a040');
      // 塀と石畳
      rect(c, 0, 146, W, 26, '#e8dcc0'); rect(c, 0, 140, W, 8, '#3a3434'); for (let x = 0; x < W; x += 40) rect(c, x, 148, 4, 24, '#8a5a3a');
      bands(c, 0, 172, W, 64, ['#b8b0a0', '#9a9284'], 4);
      c.strokeStyle = 'rgba(80,70,60,.35)'; c.lineWidth = 1; for (let y = 176; y < H; y += 12) for (let x = (y % 24) ? 0 : 14; x < W; x += 28) c.strokeRect(x, y, 28, 12);
      trunk(c, 30, 120, 10, 70); tree(c, 34, 100, 38, TREE.autumn);
      petals(c, 40, 77, '#f07040');
    },

    rooftop(c, o) {
      const t = o.time;
      bands(c, 0, 0, W, 150, t === 'night' ? ['#060a24', '#16204a', '#2a3060'] : t === 'evening' ? ['#5a4a8a', '#e07a7a', '#f8b878', '#fce0a8'] : ['#4a96e0', '#a6d4f4', '#e4f4fc'], 10);
      if (t === 'night') { stars(c, 160, 111, 150); circ(c, 320, 40, 14, '#fff6d0'); circ(c, 326, 36, 12, '#16204a'); }
      else if (t !== 'evening') { cloud(c, 90, 40, 12); cloud(c, 290, 60, 9); }
      // 遠くの街
      for (let x = 0; x < W; x += 22) { const h = 10 + ((x * 7) % 23); rect(c, x, 150 - h, 20, h, t === 'night' ? '#141830' : '#8a96a8'); if (t === 'night') for (let k = 0; k < 3; k++) rect(c, x + 4 + k * 5, 152 - h + 4, 2, 2, '#f8d880'); }
      bands(c, 0, 150, W, 86, t === 'night' ? ['#3a3e4a', '#2a2e38'] : ['#b8b4ac', '#9a968e'], 4);
      // フェンス
      const F = t === 'night' ? '#4a6a5a' : '#5a8a70';
      rect(c, 0, 96, W, 3, F); rect(c, 0, 150, W, 3, F);
      for (let x = 0; x < W; x += 6) { line(c, x, 98, x + 6, 150, F, .7); line(c, x + 6, 98, x, 150, F, .7); }
      for (let x = 0; x < W; x += 50) rect(c, x, 92, 4, 62, F);
      // 給水塔
      rect(c, 330, 120, 50, 50, '#d8d4cc'); rect(c, 330, 120, 50, 6, '#b8b4ac'); rect(c, 338, 170, 4, 20, '#888'); rect(c, 368, 170, 4, 20, '#888');
      if (t === 'evening') { c.fillStyle = 'rgba(255,140,70,.16)'; c.fillRect(0, 0, W, H); }
      if (t === 'night') { c.fillStyle = 'rgba(20,20,70,.25)'; c.fillRect(0, 0, W, H); }
    },

    street(c, o) {
      const t = o.time, rain = o.rain;
      bands(c, 0, 0, W, 150, rain ? ['#6a7480', '#9aa4b0'] : t === 'evening' ? ['#6a5a9a', '#e88a7a', '#f8c088', '#fce4b0'] : ['#5aa0e0', '#b8e0f6'], 10);
      // 家並み
      const r = srand(121);
      let x = -10;
      while (x < W) {
        const w = 56 + (r() * 30 | 0), h = 44 + (r() * 30 | 0), col = ['#efe4cc', '#dcd8cc', '#f0dcc4', '#d4dce0'][(r() * 4) | 0];
        rect(c, x, 160 - h, w, h, col);
        poly(c, [[x - 6, 160 - h], [x + w / 2, 160 - h - 22], [x + w + 6, 160 - h]], ['#5a3a3a', '#3a4a6a', '#6a4a2a'][(r() * 3) | 0]);
        rect(c, x + 8, 170 - h, 14, 14, t === 'evening' ? '#f8d890' : '#8ab0d0'); rect(c, x + w - 24, 170 - h, 14, 14, t === 'evening' ? '#f8d890' : '#8ab0d0');
        x += w + 10;
      }
      rect(c, 0, 150, W, 14, '#8a8a80'); for (let i = 0; i < W; i += 16) rect(c, i, 150, 14, 12, '#a8a89c');
      bands(c, 0, 164, W, 72, ['#7a7a80', '#5a5a62'], 4);
      rect(c, 0, 198, W, 3, '#e8e8d8');
      // 電柱
      [[60, 30], [280, 24]].forEach(([px, py]) => { rect(c, px, py, 7, 170, '#6a6a68'); rect(c, px - 14, py + 10, 36, 4, '#5a5a58'); });
      c.strokeStyle = '#2a2a2a'; c.lineWidth = .8;
      for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(0, 44 + k * 4); c.quadraticCurveTo(63, 46 + k * 4, 63, 42 + k * 4); c.quadraticCurveTo(170, 60 + k * 4, 283, 36 + k * 4); c.quadraticCurveTo(350, 46 + k * 4, W, 40 + k * 4); c.stroke(); }
      if (t === 'evening') { c.fillStyle = 'rgba(255,130,60,.16)'; c.fillRect(0, 0, W, H); }
      if (rain) { c.fillStyle = 'rgba(40,50,70,.25)'; c.fillRect(0, 0, W, H); const rr = srand(131); for (let i = 0; i < 260; i++) { const rx = rr() * W, ry = rr() * H; line(c, rx, ry, rx - 3, ry + 9, 'rgba(220,230,255,.55)', 1); } }
    },

    // 河原（夕暮れ）：タイマンの舞台
    riverbank(c) {
      bands(c, 0, 0, W, 120, ['#4a3a7a', '#c8607a', '#f09868', '#fcd090'], 12);
      circ(c, 300, 96, 22, '#fde8a0'); circ(c, 300, 96, 16, '#fff4c8');
      // 向こう岸の町
      const r = srand(77); let x = -6;
      while (x < W) { const w = 18 + (r() * 22 | 0), h = 10 + (r() * 26 | 0); rect(c, x, 118 - h, w, h, '#5a3a5a'); if (r() < .6) rect(c, x + 4, 122 - h, 3, 3, '#f8d070'); x += w + 2; }
      // 鉄橋
      rect(c, 0, 70, W, 6, '#3a2a3a');
      for (let i = 0; i < W; i += 26) { line(c, i, 76, i + 13, 70, '#3a2a3a', 2); line(c, i + 13, 70, i + 26, 76, '#3a2a3a', 2); }
      [60, 200, 340].forEach(px => rect(c, px, 76, 10, 44, '#3a2a3a'));
      // 川
      bands(c, 0, 118, W, 34, ['#e08868', '#7a5a8a', '#4a4a7a'], 5);
      for (let i = 0; i < 18; i++) rect(c, (r() * W) | 0, 122 + ((r() * 26) | 0), 10 + ((r() * 14) | 0), 1, 'rgba(255,230,180,.6)');
      // 土手と草
      bands(c, 0, 152, W, 84, ['#7a8a3a', '#5a6a2a', '#4a5622'], 6);
      for (let i = 0; i < 140; i++) { const gx = r() * W, gy = 154 + r() * 80; line(c, gx, gy, gx + 1, gy - 4, '#9aaa4a', 1); }
      bands(c, 0, 176, W, 22, ['#b8946a', '#a08058'], 3);
      c.fillStyle = 'rgba(255,120,60,.14)'; c.fillRect(0, 0, W, H);
    },

    cafe(c) {
      bands(c, 0, 0, W, 150, ['#7a5034', '#5a3a24'], 4);
      for (let x = 0; x < W; x += 26) rect(c, x, 0, 2, 150, 'rgba(0,0,0,.15)');
      // 窓
      rect(c, 20, 20, 120, 100, '#3a2414'); bands(c, 26, 26, 108, 88, ['#9ad0f0', '#e8f6fc'], 4); rect(c, 78, 26, 4, 88, '#3a2414');
      tree(c, 50, 104, 14, TREE.summer); tree(c, 110, 100, 18, TREE.summer);
      // 棚
      for (let k = 0; k < 3; k++) { rect(c, 180, 34 + k * 30, 200, 5, '#3a2414'); for (let i = 0; i < 9; i++) { const cx = 192 + i * 21; rect(c, cx, 20 + k * 30, 12, 14, ['#f4f4f0', '#e8c890', '#a8d0e0'][(i + k) % 3]); rect(c, cx + 12, 24 + k * 30, 3, 6, '#f4f4f0'); } }
      // ランプ
      [100, 220, 340].forEach(x => { line(c, x, 0, x, 18, '#2a1a10', 1); poly(c, [[x - 12, 30], [x + 12, 30], [x + 6, 18], [x - 6, 18]], '#e8a030', '#6a4010'); circ(c, x, 50, 22, 'rgba(255,220,140,.14)'); });
      // カウンター
      rect(c, 0, 150, W, 86, '#a06a3a'); rect(c, 0, 150, W, 10, '#c8884a'); for (let x = 0; x < W; x += 50) rect(c, x, 160, 2, 76, '#7a4a24');
      rect(c, 60, 136, 18, 14, '#f4f4f0'); ell(c, 69, 136, 9, 3, '#6a3a1a'); rect(c, 300, 130, 30, 20, '#f4e0d0'); poly(c, [[300, 130], [330, 130], [315, 118]], '#f8b0c0');
    },

    dojo(c) {
      bands(c, 0, 0, W, 150, ['#d8c098', '#c0a478'], 4);
      for (let x = 0; x < W; x += 50) rect(c, x, 0, 6, 150, '#7a5432');
      rect(c, 0, 24, W, 5, '#7a5432');
      // 掛け軸
      rect(c, 180, 34, 40, 96, '#f4ecd8'); rect(c, 176, 30, 48, 5, '#5a3a22'); rect(c, 176, 128, 48, 5, '#5a3a22');
      c.fillStyle = '#1a1a1a'; c.font = 'bold 26px serif'; c.textAlign = 'center'; c.fillText('一', 200, 66); c.fillText('心', 200, 112);
      // 神棚
      rect(c, 290, 40, 70, 6, '#6a4a2a'); poly(c, [[296, 40], [325, 22], [354, 40]], '#8a6a4a');
      // 竹刀かけ
      rect(c, 30, 60, 90, 4, '#5a3a22'); rect(c, 30, 100, 90, 4, '#5a3a22'); for (let i = 0; i < 6; i++) line(c, 40 + i * 14, 52, 40 + i * 14, 120, '#e8d8a0', 3);
      bands(c, 0, 150, W, 86, ['#d8a868', '#b88848'], 5);
      for (let y = 156; y < H; y += 14) line(c, 0, y, W, y, 'rgba(110,70,30,.35)');
      for (let x = -200; x < W + 200; x += 40) line(c, 200 + (x - 200) * .45, 150, x, H, 'rgba(110,70,30,.2)');
    },

    clocktower(c, o) {
      bands(c, 0, 0, W, 180, o.time === 'day' ? ['#6aaee8', '#bfe2f6', '#f4f8fc'] : ['#6a4a8a', '#d8708a', '#f8b070', '#fce0a0'], 12);
      if (o.time !== 'day') circ(c, 300, 150, 22, '#fff4c8');
      // 丘
      c.fillStyle = '#4a7a3a'; c.beginPath(); c.moveTo(0, 190); c.quadraticCurveTo(200, 120, W, 196); c.lineTo(W, H); c.lineTo(0, H); c.fill();
      c.fillStyle = '#3a6a2e'; c.beginPath(); c.moveTo(0, 210); c.quadraticCurveTo(160, 176, W, 220); c.lineTo(W, H); c.lineTo(0, H); c.fill();
      // 時計台
      const T = '#3a2a3a', T2 = '#5a4050';
      rect(c, 92, 40, 56, 130, T2); rect(c, 92, 40, 14, 130, '#6a5060');
      poly(c, [[84, 42], [120, 2], [156, 42]], T);
      rect(c, 98, 48, 44, 30, T); circ(c, 120, 63, 7, '#c8a050'); circ(c, 120, 63, 5, '#e8c870');
      circ(c, 120, 104, 16, '#2a1a28'); circ(c, 120, 104, 14, '#fff8e8'); line(c, 120, 104, 120, 93, '#222', 1.5); line(c, 120, 104, 128, 104, '#222', 1.5);
      rect(c, 108, 138, 24, 32, '#2a1a28');
      // 桜
      trunk(c, 300, 120, 10, 70); tree(c, 304, 100, 40, TREE.spring);
      if (o.season !== 'winter') petals(c, 70, 33);
      if (o.time !== 'day') { c.fillStyle = 'rgba(255,140,80,.12)'; c.fillRect(0, 0, W, H); }
    },
  };

  const bgCanvasCache = {};
  function drawBg(ctx, name, opt = {}) {
    const key = name + JSON.stringify(opt);
    if (!bgCanvasCache[key]) {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const c = cv.getContext('2d'); c.lineJoin = 'round'; c.lineCap = 'round';
      (BG[name] || BG.black)(c, opt);
      bgCanvasCache[key] = cv;
    }
    ctx.drawImage(bgCanvasCache[key], 0, 0);
  }

  // =====================================================================
  //  立ち絵（220x300 のキャンバスに描画 → アルファを2値化してドット絵風に）
  // =====================================================================
  function crisp(cv) {
    const c = cv.getContext('2d'); const d = c.getImageData(0, 0, cv.width, cv.height); const a = d.data;
    for (let i = 3; i < a.length; i += 4) a[i] = a[i] > 110 ? 255 : 0;
    c.putImageData(d, 0, 0);
  }

  const BANGS = {
    normal: [[152, 116], [146, 96], [140, 114], [133, 94], [126, 121], [119, 96], [110, 118], [101, 95], [94, 122], [87, 96], [80, 114], [74, 96], [68, 116]],
    hime: [[155, 118], [151, 103], [145, 113], [139, 102], [132, 113], [125, 102], [118, 113], [110, 102], [102, 113], [95, 102], [88, 113], [81, 102], [75, 113], [70, 103], [65, 118]],
    spiky: [[154, 112], [147, 90], [142, 110], [133, 86], [128, 116], [118, 88], [112, 112], [102, 86], [96, 118], [86, 90], [80, 110], [72, 92], [66, 112]],
    swept: [[156, 112], [151, 92], [146, 104], [141, 86], [130, 98], [124, 84], [112, 102], [104, 86], [94, 114], [88, 96], [80, 122], [74, 100], [66, 124]],
  };

  const look_seed = id => [...String(id)].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 99991 + 1;
  const portraitCache = {};
  function portrait(look, expr = 'normal', outfit = 'uniform', blink = false) {
    const key = look.id + '|' + expr + '|' + outfit + (blink ? '|b' : '');
    if (portraitCache[key]) return portraitCache[key];
    const cv = document.createElement('canvas'); cv.width = 220; cv.height = 300;
    const c = cv.getContext('2d'); c.lineJoin = 'round'; c.lineCap = 'round';
    drawGirl(c, look, expr, outfit, blink);
    crisp(cv);
    portraitCache[key] = cv;
    return cv;
  }

  function drawGirl(c, s, expr, outfit, blink) {
    const HC = s.hair, HD = shade(HC, .72), HO = shade(HC, .42), HL = shade(HC, 1.4);
    const SK = s.skin || '#fde4d2', SKD = '#f0c4ae', SKO = '#b06a5a';
    const LASH = '#2a1612';
    const P = (fill, stroke, lw = 1.4) => { if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } };
    const mirror = fn => { c.save(); c.translate(220, 0); c.scale(-1, 1); fn(); c.restore(); };

    // ----- 後ろ髪 -----
    function hairOutline(len, width, wave, top = 78) {
      const N = 30, L = [], R = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N, y = top + (len - top) * t;
        const spread = 44 + width * Math.sin(Math.min(1, t * 1.5) * Math.PI / 2);
        const w = wave * Math.sin(t * Math.PI * 4.5) * Math.min(1, t * 3);
        L.push([110 - spread + w, y]); R.push([110 + spread - w, y]);
      }
      c.beginPath();
      L.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
      const lx = L[N][0], rx = R[N][0], n = 10;
      for (let k = 1; k < n; k++) { const x = lx + (rx - lx) * k / n; c.lineTo(x, len - (k % 2 ? 12 : 0) + Math.sin(k / n * Math.PI) * 4); }
      for (let i = N; i >= 0; i--) c.lineTo(R[i][0], R[i][1]);
      c.quadraticCurveTo(110, 16, L[0][0], L[0][1]);
      c.closePath();
    }
    // 房：始点→(制御2点)→毛先、ギザギザ、→(制御2点)→根元へ戻る
    function tail(a, c1, c2, tip, zig, c3, c4, b) { c.beginPath(); c.moveTo(...a); c.bezierCurveTo(...c1, ...c2, ...tip); zig.forEach(p => c.lineTo(...p)); c.bezierCurveTo(...c3, ...c4, ...b); c.closePath(); P(HC, HO); }

    switch (s.style) {
      case 'long': hairOutline(262, 22, 0); P(HC, HO); break;
      case 'wavy': hairOutline(258, 26, 5); P(HC, HO); break;
      case 'short': if (s.male) { hairOutline(122, 4, 0); } else hairOutline(150, 12, 0); P(HC, HO); break;
      case 'side': {
        hairOutline(132, 8, 0); P(HC, HO);
        mirror(() => tail([146, 56], [204, 58], [204, 160], [184, 222], [[176, 206], [170, 216], [164, 202]], [178, 150], [172, 96], [132, 68]));
        break;
      }
      case 'braid': hairOutline(150, 10, 0); P(HC, HO); break;
      case 'ponytail':
        hairOutline(130, 8, 0); P(HC, HO);
        tail([146, 56], [204, 58], [200, 168], [178, 226], [[172, 210], [166, 220], [162, 206]], [176, 150], [172, 96], [132, 68]);
        break;
      case 'twintail':
        hairOutline(128, 8, 0); P(HC, HO);
        const tt = () => tail([74, 64], [24, 78], [14, 170], [32, 238], [[40, 222], [48, 232], [52, 214]], [46, 160], [48, 110], [82, 82]);
        tt(); mirror(tt);
        break;
    }
    // 後ろ髪の影
    c.save(); c.globalCompositeOperation = 'source-atop';
    ell(c, 110, 170, 44, 70, HD); c.restore();

    // ----- 体 -----
    // 首
    c.beginPath(); c.moveTo(99, 136); c.lineTo(100, 178); c.lineTo(120, 178); c.lineTo(121, 136); c.closePath(); P(SK, SKO, 1.2);
    c.beginPath(); c.moveTo(99, 138); c.quadraticCurveTo(110, 160, 121, 138); c.lineTo(121, 150); c.quadraticCurveTo(110, 168, 99, 150); c.closePath(); P(SKD);
    const shoulders = () => {
      c.quadraticCurveTo(58, 176, 46, 198); c.quadraticCurveTo(36, 250, 32, 300); c.lineTo(188, 300); c.quadraticCurveTo(184, 250, 174, 198); c.quadraticCurveTo(162, 176, 130, 172);
    };
    if (outfit === 'uniform') {
      // ブラウス
      c.beginPath(); c.moveTo(86, 170); c.lineTo(110, 216); c.lineTo(134, 170); c.lineTo(122, 166); c.lineTo(110, 182); c.lineTo(98, 166); c.closePath(); P('#f6f6fa', '#8890a8', 1.2);
      // ブレザー
      const GK = s.gakuran, B = GK ? '#1c1c24' : '#2e3e72', BO = GK ? '#060608' : '#141c3a', BL = GK ? '#2a2a34' : '#40549a', BD = GK ? '#121218' : '#232f58';
      c.beginPath(); c.moveTo(110, 216); c.lineTo(90, 172); shoulders(); c.closePath(); P(B, BO, 1.6);
      // 襟
      const lapel = () => { c.beginPath(); c.moveTo(90, 172); c.lineTo(82, 188); c.lineTo(95, 198); c.lineTo(88, 205); c.lineTo(110, 246); c.lineTo(110, 216); c.closePath(); P(BL, BO, 1.1); };
      if (!GK) { lapel(); mirror(lapel); }
      // しわ・影
      c.beginPath(); c.moveTo(48, 210); c.quadraticCurveTo(60, 250, 54, 300); c.lineTo(34, 300); c.quadraticCurveTo(38, 250, 46, 200); c.closePath(); P(BD);
      mirror(() => { c.beginPath(); c.moveTo(48, 210); c.quadraticCurveTo(60, 250, 54, 300); c.lineTo(34, 300); c.quadraticCurveTo(38, 250, 46, 200); c.closePath(); P(BD); });
      if (GK) {
        // 学ラン：詰め襟と金ボタン
        c.beginPath(); c.moveTo(92, 166); c.lineTo(128, 166); c.lineTo(126, 182); c.lineTo(94, 182); c.closePath(); P(B, BO, 1.4);
        line(c, 94, 168, 126, 168, '#e8e8e8', 2);
        line(c, 110, 182, 110, 300, BO, 1.6);
        [196, 222, 248, 274].forEach(y => circ(c, 110, y, 3, '#e8c050'));
      } else {
      line(c, 110, 246, 110, 300, BO, 1.4); circ(c, 104, 262, 2.6, '#e8c050'); circ(c, 104, 286, 2.6, '#e8c050');
      // エンブレム
      c.beginPath(); c.moveTo(140, 226); c.lineTo(152, 226); c.lineTo(152, 236); c.lineTo(146, 241); c.lineTo(140, 236); c.closePath(); P('#e8c050', '#8a6a20', 1);
      }
      // リボン
      const RB = s.ribbon || '#d43a4a', RO = shade(RB, .45), RL = shade(RB, 1.3);
      const bow = () => { c.beginPath(); c.moveTo(110, 186); c.lineTo(92, 176); c.quadraticCurveTo(88, 186, 91, 197); c.closePath(); P(RB, RO, 1.2); c.beginPath(); c.moveTo(108, 186); c.lineTo(94, 180); c.lineTo(94, 186); c.closePath(); P(RL); c.beginPath(); c.moveTo(108, 189); c.lineTo(100, 214); c.lineTo(104, 210); c.lineTo(107, 215); c.lineTo(111, 191); c.closePath(); P(RB, RO, 1); };
      if (GK) { /* 学ランはネクタイなし */ } else if (s.male) {
        c.beginPath(); c.moveTo(105, 178); c.lineTo(115, 178); c.lineTo(113, 188); c.lineTo(107, 188); c.closePath(); P(RB, RO, 1.2);
        c.beginPath(); c.moveTo(107, 188); c.lineTo(113, 188); c.lineTo(117, 236); c.lineTo(110, 244); c.lineTo(103, 236); c.closePath(); P(RB, RO, 1.2);
        line(c, 106, 200, 114, 196, RL, 2); line(c, 105, 214, 115, 210, RL, 2); line(c, 104, 228, 116, 224, RL, 2);
      } else {
        bow(); mirror(bow);
        c.beginPath(); c.rect(105, 181, 10, 10); P(shade(RB, .85), RO, 1.2);
      }
    } else if (outfit === 'yukata') {
      const Y = s.yukata || '#3a5aa0', YO = shade(Y, .42), YD = shade(Y, .78), YL = shade(Y, 1.45);
      c.beginPath(); c.moveTo(92, 166); c.lineTo(128, 166); c.lineTo(110, 210); c.closePath(); P(SK);
      c.beginPath(); c.moveTo(110, 216); c.lineTo(90, 172); shoulders(); c.closePath(); P(Y, YO, 1.6);
      c.save(); c.beginPath(); c.moveTo(110, 216); c.lineTo(90, 172); shoulders(); c.closePath(); c.clip();
      const r = srand(look_seed(s.id));
      for (let i = 0; i < 26; i++) { const x = 30 + r() * 160, y = 180 + r() * 120; for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5; circ(c, x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2, YL); } circ(c, x, y, 1.4, '#f8e070'); }
      c.beginPath(); c.moveTo(48, 210); c.quadraticCurveTo(60, 250, 54, 300); c.lineTo(34, 300); c.quadraticCurveTo(38, 250, 46, 200); c.closePath(); c.fillStyle = 'rgba(0,0,0,.18)'; c.fill();
      c.restore();
      c.lineCap = 'butt';
      line(c, 89, 170, 114, 226, '#f4f0e8', 5); line(c, 131, 170, 108, 218, '#f4f0e8', 5);
      line(c, 131, 170, 108, 218, YO, 1); line(c, 89, 170, 114, 226, YO, 1);
      c.lineCap = 'round';
      rect(c, 36, 262, 148, 30, '#e8b040'); rect(c, 36, 262, 148, 3, '#a87020'); rect(c, 36, 270, 148, 2, '#f8e090');
    } else {
      const C = s.casual || '#e8a0b0', CO = shade(C, .45), CD = shade(C, .8);
      // 胸元
      c.beginPath(); c.moveTo(92, 166); c.lineTo(128, 166); c.lineTo(110, 196); c.closePath(); P(SK);
      c.beginPath(); c.moveTo(94, 170); c.quadraticCurveTo(110, 194, 126, 170); shoulders(); c.quadraticCurveTo(58, 176, 94, 170); c.closePath(); P(C, CO, 1.6);
      c.beginPath(); c.moveTo(48, 210); c.quadraticCurveTo(60, 250, 54, 300); c.lineTo(34, 300); c.quadraticCurveTo(38, 250, 46, 200); c.closePath(); P(CD);
      mirror(() => { c.beginPath(); c.moveTo(48, 210); c.quadraticCurveTo(60, 250, 54, 300); c.lineTo(34, 300); c.quadraticCurveTo(38, 250, 46, 200); c.closePath(); P(CD); });
      c.beginPath(); c.moveTo(94, 170); c.quadraticCurveTo(110, 194, 126, 170); c.strokeStyle = s.casualTrim || '#ffffff'; c.lineWidth = 3; c.stroke();
      // ペンダント
      c.beginPath(); c.moveTo(98, 168); c.quadraticCurveTo(110, 188, 122, 168); c.strokeStyle = '#d8c060'; c.lineWidth = .8; c.stroke();
      circ(c, 110, 186, 2.5, s.casualTrim || '#ffffff');
    }

    // ----- 耳・顔 -----
    ell(c, 73, 114, 4.5, 8, SK); c.strokeStyle = SKO; c.lineWidth = 1.2; c.stroke();
    ell(c, 147, 114, 4.5, 8, SK); c.stroke();
    c.beginPath(); c.moveTo(73, 88); c.lineTo(74, 118); c.quadraticCurveTo(80, 140, 110, 154); c.quadraticCurveTo(140, 140, 146, 118); c.lineTo(147, 88); c.quadraticCurveTo(110, 62, 73, 88); c.closePath();
    P(SK, SKO, 1.3);
    // 前髪の影
    const bangPts = BANGS[s.bangs || 'normal'];
    function bangsPath(dy) {
      c.beginPath(); c.moveTo(64, 108 + dy);
      c.bezierCurveTo(54, 36 + dy, 166, 36 + dy, 156, 108 + dy);
      bangPts.forEach(([x, y]) => c.lineTo(x, y + dy));
      c.closePath();
    }
    c.save();
    c.beginPath(); c.moveTo(73, 88); c.lineTo(74, 118); c.quadraticCurveTo(80, 140, 110, 154); c.quadraticCurveTo(140, 140, 146, 118); c.lineTo(147, 88); c.closePath(); c.clip();
    bangsPath(5); P(SKD);
    c.restore();

    // ----- 目 -----
    const cy = 117;
    function eye(cx) {
      c.save();
      c.translate(cx, cy); c.rotate(s.eyeTilt || 0); c.translate(-cx, -cy);
      if (expr === 'happy') {
        c.beginPath(); c.moveTo(cx - 9, cy + 3); c.quadraticCurveTo(cx, cy - 8, cx + 9, cy + 3); c.strokeStyle = LASH; c.lineWidth = 2.6; c.stroke();
        c.restore(); return;
      }
      if (expr === 'closed' || blink) {
        c.beginPath(); c.moveTo(cx - 9, cy); c.quadraticCurveTo(cx, cy + 6, cx + 9, cy); c.strokeStyle = LASH; c.lineWidth = 2.4; c.stroke();
        c.restore(); return;
      }
      let top = expr === 'sad' || expr === 'blush' ? cy - 6 : expr === 'surprise' ? cy - 12 : expr === 'angry' ? cy - 7 : cy - 10;
      if (s.male) top += 2;
      const bot = expr === 'surprise' ? cy + 11 : cy + 9;
      const outline = () => { c.beginPath(); c.moveTo(cx - 9, cy); c.quadraticCurveTo(cx - 7, top, cx, top); c.quadraticCurveTo(cx + 7, top, cx + 9, cy - 2); c.quadraticCurveTo(cx + 8, bot, cx, bot + 1); c.quadraticCurveTo(cx - 8, bot, cx - 9, cy); c.closePath(); };
      c.save(); outline(); c.fillStyle = '#ffffff'; c.fill(); c.clip();
      const E = s.eye, ir = expr === 'surprise' ? 5.5 : 6.6;
      const g = c.createLinearGradient(0, cy - 9, 0, cy + 10); g.addColorStop(0, shade(E, .4)); g.addColorStop(.5, E); g.addColorStop(1, shade(E, 1.55));
      c.beginPath(); c.ellipse(cx + 1, cy + 2, ir, 9.5, 0, 0, Math.PI * 2); c.fillStyle = g; c.fill(); c.strokeStyle = shade(E, .35); c.lineWidth = 1; c.stroke();
      ell(c, cx + 1, cy + 1.5, ir * .48, 4.6, shade(E, .22));
      c.fillStyle = 'rgba(90,60,90,.28)'; c.fillRect(cx - 10, top - 1, 20, 4);
      ell(c, cx - 2.2, cy - 2.6, 2.6, 3.1, '#ffffff'); circ(c, cx + 3.4, cy + 5.2, 1.3, '#ffffff');
      c.restore();
      // まつげ
      c.beginPath(); c.moveTo(cx - 10, cy + 1); c.quadraticCurveTo(cx - 7, top - 1, cx + 1, top - 1); c.quadraticCurveTo(cx + 7, top - 1, cx + 10, cy - 3);
      c.strokeStyle = LASH; c.lineWidth = 2.8; c.stroke();
      if (!s.male) line(c, cx - 9, cy, cx - 13, cy - 3, LASH, 1.8);
      c.beginPath(); c.moveTo(cx - 6, bot - 1); c.quadraticCurveTo(cx + 1, bot + 2, cx + 7, bot - 2); c.strokeStyle = '#9a6058'; c.lineWidth = 1; c.stroke();
      c.restore();
    }
    eye(94); mirror(() => eye(94));

    // ----- 鼻・口 -----
    line(c, 111, 127, 110, 130, '#d8988a', 1.2);
    const MO = '#9a4848';
    c.lineWidth = 1.4; c.strokeStyle = MO;
    switch (expr) {
      case 'smile': case 'blush':
        c.beginPath(); c.moveTo(104, 139); c.quadraticCurveTo(110, 144, 116, 139); c.stroke(); break;
      case 'happy':
        c.beginPath(); c.moveTo(103, 137); c.quadraticCurveTo(110, 150, 117, 137); c.closePath(); P('#c84a58', MO, 1.2);
        c.beginPath(); c.moveTo(106, 143); c.quadraticCurveTo(110, 146, 114, 143); c.quadraticCurveTo(110, 141, 106, 143); P('#f08890'); break;
      case 'sad':
        c.beginPath(); c.moveTo(105, 142); c.quadraticCurveTo(110, 138, 115, 142); c.stroke(); break;
      case 'angry':
        c.beginPath(); c.moveTo(104, 142); c.lineTo(110, 139); c.lineTo(116, 142); c.stroke(); break;
      case 'surprise':
        ell(c, 110, 142, 3, 4, '#a83a48'); break;
      default:
        c.beginPath(); c.moveTo(106, 140); c.quadraticCurveTo(110, 142, 114, 140); c.stroke();
    }
    // 頬
    if (expr === 'blush' || expr === 'happy') {
      const a = expr === 'blush' ? .5 : .3;
      ell(c, 89, 130, 9, 4, `rgba(255,110,130,${a})`); ell(c, 131, 130, 9, 4, `rgba(255,110,130,${a})`);
      if (expr === 'blush') for (let i = 0; i < 3; i++) { line(c, 84 + i * 4, 132, 87 + i * 4, 127, '#f07088', 1); line(c, 126 + i * 4, 132, 129 + i * 4, 127, '#f07088', 1); }
    }

    // ----- 横髪 -----
    const sl = s.sideLen || 150;
    const side = () => { c.beginPath(); c.moveTo(66, 84); c.quadraticCurveTo(56, sl * .65 + 30, 66, sl); c.lineTo(71, sl - 12); c.lineTo(74, sl - 4); c.quadraticCurveTo(78, sl * .5 + 40, 82, 100); c.closePath(); P(HC, HO); c.beginPath(); c.moveTo(70, 100); c.quadraticCurveTo(66, sl * .6 + 30, 69, sl - 14); c.strokeStyle = HD; c.lineWidth = 1; c.stroke(); };
    side(); mirror(side);

    // ----- 前髪 -----
    bangsPath(0); P(HC, HO, 1.5);
    c.save(); bangsPath(0); c.clip();
    // 影（下側）
    c.beginPath(); bangPts.forEach(([x, y], i) => i ? c.lineTo(x, y - 4) : c.moveTo(x, y - 4)); c.lineTo(64, 140); c.lineTo(156, 140); c.closePath(); P(HD);
    // 毛束の線
    c.strokeStyle = HD; c.lineWidth = 1;
    bangPts.forEach(([x, y], i) => { if (i % 2 === 0) { c.beginPath(); c.moveTo(110 + (x - 110) * .35, 58); c.quadraticCurveTo(110 + (x - 110) * .8, 80, x, y); c.stroke(); } });
    // 天使の輪
    c.strokeStyle = HL; c.lineWidth = 3.2;
    [[1.13, 1.24], [1.29, 1.43], [1.5, 1.62], [1.68, 1.8], [1.84, 1.9]].forEach(([a, b]) => { c.beginPath(); c.arc(110, 104, 38, Math.PI * a, Math.PI * b); c.stroke(); });
    c.strokeStyle = '#ffffff'; c.lineWidth = 1.2;
    [[1.32, 1.38], [1.55, 1.58]].forEach(([a, b]) => { c.beginPath(); c.arc(110, 104, 38, Math.PI * a, Math.PI * b); c.stroke(); });
    c.restore();

    // ----- 眉 -----
    const brow = () => {
      c.beginPath();
      if (expr === 'sad') { c.moveTo(85, 103); c.quadraticCurveTo(94, 100, 103, 96); }
      else if (expr === 'angry') { c.moveTo(85, 97); c.quadraticCurveTo(94, 97, 103, 103); }
      else if (expr === 'surprise') { c.moveTo(85, 99); c.quadraticCurveTo(94, 92, 103, 97); }
      else { c.moveTo(85, 101); c.quadraticCurveTo(94, 96, 103, 99); }
      c.strokeStyle = HO; c.lineWidth = s.male ? 3 : 1.8; c.stroke();
    };
    brow(); mirror(brow);

    // ----- 三つ編み（前に垂らす）-----
    if (s.style === 'braid') {
      for (let i = 0; i < 8; i++) {
        const x = 146 + i * 2.2, y = 150 + i * 12;
        c.beginPath(); c.ellipse(x, y, 8, 7.5, (i % 2 ? .5 : -.5), 0, Math.PI * 2); P(HC, HO, 1.3);
        line(c, x - 4, y - 2, x + 3, y + 3, HD, 1);
      }
      c.beginPath(); c.rect(159, 244, 10, 6); P(s.accColor || '#e05060', '#7a2030', 1);
      c.beginPath(); c.moveTo(160, 250); c.lineTo(154, 268); c.lineTo(164, 262); c.lineTo(172, 268); c.lineTo(168, 250); c.closePath(); P(HC, HO);
    }

    // ----- アクセサリ -----
    const A = s.accColor || '#e05060', AO = shade(A, .45);
    switch (s.acc) {
      case 'headband':
        c.beginPath(); c.ellipse(110, 96, 48, 38, 0, Math.PI * 1.06, Math.PI * 1.94); c.strokeStyle = AO; c.lineWidth = 7; c.stroke();
        c.strokeStyle = A; c.lineWidth = 5; c.stroke();
        c.beginPath(); c.ellipse(110, 96, 48, 38, 0, Math.PI * 1.25, Math.PI * 1.45); c.strokeStyle = shade(A, 1.5); c.lineWidth = 1.5; c.stroke();
        break;
      case 'clip':
        c.save(); c.translate(136, 90); c.rotate(-.5);
        c.beginPath(); c.rect(-7, -2, 14, 4); P(A, AO, 1); c.beginPath(); c.rect(-7, 4, 14, 4); P(A, AO, 1);
        c.restore(); break;
      case 'bigribbon': {
        const rb = (x, y, sc) => {
          c.save(); c.translate(x, y); c.scale(sc, sc);
          c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-26, -24, -30, -4); c.quadraticCurveTo(-26, 14, 0, 0); P(A, AO, 1.5);
          c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(26, -24, 30, -4); c.quadraticCurveTo(26, 14, 0, 0); P(A, AO, 1.5);
          c.beginPath(); c.moveTo(-2, 2); c.lineTo(-12, 26); c.lineTo(-4, 22); c.lineTo(2, 4); P(A, AO, 1);
          c.beginPath(); c.moveTo(2, 2); c.lineTo(12, 26); c.lineTo(4, 22); c.lineTo(-2, 4); P(A, AO, 1);
          c.beginPath(); c.ellipse(0, 0, 5, 5, 0, 0, 7); P(shade(A, .8), AO, 1.2);
          c.beginPath(); c.moveTo(-24, -8); c.quadraticCurveTo(-16, -14, -8, -4); c.strokeStyle = shade(A, 1.4); c.lineWidth = 1.5; c.stroke();
          c.restore();
        };
        rb(110, 46, 1); break;
      }
      case 'twinribbons': {
        const rb = () => { c.save(); c.translate(72, 70); c.beginPath(); c.moveTo(0, 0); c.lineTo(-12, -9); c.lineTo(-12, 8); c.closePath(); P(A, AO, 1.2); c.beginPath(); c.moveTo(0, 0); c.lineTo(12, -9); c.lineTo(12, 8); c.closePath(); P(A, AO, 1.2); c.beginPath(); c.arc(0, 0, 3.5, 0, 7); P(shade(A, .8), AO, 1); c.restore(); };
        rb(); mirror(rb); break;
      }
      case 'flower': {
        for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5 - .3; c.beginPath(); c.arc(142 + Math.cos(a) * 5, 84 + Math.sin(a) * 5, 4.2, 0, 7); P(A, AO, 1); }
        c.beginPath(); c.arc(142, 84, 2.6, 0, 7); P('#f8d850', '#a08020', 1);
        break;
      }
      case 'star': {
        c.beginPath();
        for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 4 : 10; c.lineTo(76 + Math.cos(a) * rr, 64 + Math.sin(a) * rr); }
        c.closePath(); P(A, AO, 1.2);
        break;
      }
      case 'bandage': {
        c.save(); c.translate(132, 134); c.rotate(-.45);
        c.beginPath(); c.rect(-9, -3, 18, 6); P('#f2d2ac', '#a07850', 1);
        c.beginPath(); c.rect(-3, -3, 6, 6); P('#e8c49c', '#a07850', .8);
        c.restore();
        c.save(); c.translate(132, 134); c.rotate(.6);
        c.beginPath(); c.rect(-8, -2.5, 16, 5); P('#f2d2ac', '#a07850', 1);
        c.restore(); break;
      }
      case 'scrunchie':
        c.beginPath(); c.ellipse(146, 62, 7, 9, .4, 0, 7); P(A, AO, 1.2); break;
    }
    if (s.glasses) {
      c.strokeStyle = s.glasses; c.lineWidth = 1.6;
      c.beginPath(); c.roundRect ? c.roundRect(81, 105, 26, 22, 6) : c.rect(81, 105, 26, 22); c.stroke();
      c.beginPath(); c.roundRect ? c.roundRect(113, 105, 26, 22, 6) : c.rect(113, 105, 26, 22); c.stroke();
      line(c, 107, 112, 113, 112, s.glasses, 1.4); line(c, 81, 110, 74, 108, s.glasses, 1.4); line(c, 139, 110, 146, 108, s.glasses, 1.4);
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; line(c, 84, 124, 90, 118, 'rgba(255,255,255,.7)', 1); line(c, 116, 124, 122, 118, 'rgba(255,255,255,.7)', 1);
    }
  }

  // 手帳用のアイコン（顔まわりを切り出し）
  function face(look, expr = 'smile') {
    const p = portrait(look, expr, 'uniform');
    const cv = document.createElement('canvas'); cv.width = 96; cv.height = 96;
    const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
    c.drawImage(p, 50, 48, 120, 120, 0, 0, 96, 96);
    return cv;
  }

  return { W, H, drawBg, portrait, face, shade };
})();
