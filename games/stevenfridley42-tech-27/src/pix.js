// ドット絵をプログラムで描く
(() => {
  const P = G.pix = { season: 0 };
  P.mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const hx = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const sh = P.sh = (c, f) => { const [r, g, b] = hx(c); const k = v => Math.round(G.clamp(f > 1 ? v + (255 - v) * (f - 1) : v * f, 0, 255)).toString(16).padStart(2, '0'); return '#' + k(r) + k(g) + k(b); };
  const mix = P.mix = (a, b, t) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  // ぼかしのない塗り
  const poly = P.poly = (x, pts, col) => {
    x.fillStyle = col; let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const c = y + .5, xs = [];
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= c) !== (b[1] <= c)) xs.push(a[0] + (c - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) { const l = Math.round(xs[i]), r = Math.round(xs[i + 1]); if (r > l) x.fillRect(l, y, r - l, 1); }
    }
  };
  const disc = P.disc = (x, cx, cy, r, col, sy = 1) => { x.fillStyle = col; for (let y = -Math.ceil(r * sy); y <= r * sy; y++) { const w = Math.sqrt(Math.max(0, r * r - (y / sy) * (y / sy))); if (w >= .5) x.fillRect(Math.round(cx - w), Math.round(cy + y), Math.round(w * 2), 1); } };
  // 平らな絵を斜めの面に貼る
  P.quad = (x, ox, oy, ux, uy, vx, vy, tex, light = 1) => {
    const c = x.canvas, xs = [ox, ox + ux, ox + vx, ox + ux + vx], ys = [oy, oy + uy, oy + vy, oy + uy + vy];
    const x0 = Math.max(0, Math.floor(Math.min(...xs))), x1 = Math.min(c.width, Math.ceil(Math.max(...xs))), y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(c.height, Math.ceil(Math.max(...ys)));
    if (x1 <= x0 || y1 <= y0) return; const det = ux * vy - uy * vx, T = tex.getContext('2d').getImageData(0, 0, tex.width, tex.height).data, img = x.getImageData(x0, y0, x1 - x0, y1 - y0), D = img.data;
    for (let y = y0; y < y1; y++) for (let X = x0; X < x1; X++) {
      const px = X + .5 - ox, py = y + .5 - oy, a = (px * vy - py * vx) / det, b = (ux * py - uy * px) / det;
      if (a < 0 || a >= 1 || b < 0 || b >= 1) continue;
      const s = ((Math.floor(b * tex.height)) * tex.width + Math.floor(a * tex.width)) * 4; if (T[s + 3] < 10) continue;
      const d = ((y - y0) * (x1 - x0) + X - x0) * 4; D[d] = T[s] * light; D[d + 1] = T[s + 1] * light; D[d + 2] = T[s + 2] * light; D[d + 3] = T[s + 3];
    }
    x.putImageData(img, x0, y0);
  };
  P.outline = (c, col = [46, 30, 34], a = 255) => {
    const x = c.getContext('2d'), w = c.width, h = c.height, img = x.getImageData(0, 0, w, h), d = img.data, o = [];
    const A = (X, Y) => X < 0 || Y < 0 || X >= w || Y >= h ? 0 : d[(Y * w + X) * 4 + 3];
    for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) if (A(X, Y) < 20 && (A(X - 1, Y) > 200 || A(X + 1, Y) > 200 || A(X, Y - 1) > 200 || A(X, Y + 1) > 200)) o.push((Y * w + X) * 4);
    for (const i of o) { d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = a; } x.putImageData(img, 0, 0); return c;
  };
  // 箱（16で1マス）
  P.box = (x, ox, oy, b) => {
    const [X, Y, Z, W, D, H, col] = b, p = (a, c, z) => [ox + a - c, oy + (a + c) / 2 - z];
    poly(x, [p(X, Y + D, Z + H), p(X + W, Y + D, Z + H), p(X + W, Y + D, Z), p(X, Y + D, Z)], sh(col, .82));
    poly(x, [p(X + W, Y + D, Z + H), p(X + W, Y, Z + H), p(X + W, Y, Z), p(X + W, Y + D, Z)], sh(col, .62));
    poly(x, [p(X, Y, Z + H), p(X + W, Y, Z + H), p(X + W, Y + D, Z + H), p(X, Y + D, Z + H)], sh(col, 1.08));
  };
  const spr = (w, d, h, fn, outl = true) => { const pad = 6, c = P.mk((w + d) * 16 + pad * 2, (w + d) * 8 + h + pad * 2), ox = d * 16 + pad, oy = h + pad, x = c.getContext('2d', { willReadFrequently: true }); fn(x, ox, oy); if (outl) P.outline(c); return { c, ox, oy, w, d }; };
  const boxes = (w, d, h, list) => spr(w, d, h, (x, ox, oy) => list.forEach(b => P.box(x, ox, oy, b)));

  // ---- 壁・屋根の地 ----
  const texCache = {};
  const tex = (key, w, h, fn) => texCache[key + w + 'x' + h] || (texCache[key + w + 'x' + h] = (() => { const c = P.mk(w, h), x = c.getContext('2d', { willReadFrequently: true }); fn(x, w, h, G.rng(G.hash(key + w + h))); return c; })());
  const W = (x, c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  const stoneTex = (x, w, h, r, base) => { W(x, base, 0, 0, w, h); for (let y = 0; y < h; y += 6) for (let X = (y / 6 % 2) * -5; X < w; X += 10) { W(x, sh(base, .9 + r() * .2), X, y, 9, 5); W(x, sh(base, .72), X, y + 5, 10, 1); W(x, sh(base, .78), X + 9, y, 1, 5); } };
  const walls = {
    stone: (x, w, h, r) => stoneTex(x, w, h, r, '#a89f92'), white: (x, w, h, r) => stoneTex(x, w, h, r, '#cfc6b4'), castle: (x, w, h, r) => stoneTex(x, w, h, r, '#b4b2b6'),
    timber: (x, w, h, r) => { W(x, '#e6d6b4', 0, 0, w, h); for (let i = 0; i < w * h / 18; i++) W(x, r() < .5 ? '#dccaa4' : '#efe2c6', r() * w | 0, r() * h | 0, 2, 1); const t = '#6b4630'; for (let X = 0; X < w; X += 16) W(x, t, X, 0, 2, h); W(x, t, w - 2, 0, 2, h); W(x, t, 0, 0, w, 2); W(x, t, 0, (h * .52) | 0, w, 2); W(x, t, 0, h - 5, w, 1); W(x, '#8d8276', 0, h - 4, w, 4); for (let X = 2; X + 16 <= w; X += 32) for (let k = 0; k < 14; k++) W(x, t, X + k, (h * .52 + 2 + k * (h * .4 / 14)) | 0, 2, 2); },
    plaster: (x, w, h, r) => { W(x, '#dfd0c0', 0, 0, w, h); for (let i = 0; i < w * h / 24; i++) W(x, r() < .5 ? '#d3c2b0' : '#e9ddcf', r() * w | 0, r() * h | 0, 3, 1); W(x, '#a89a8a', 0, h - 5, w, 5); W(x, '#8a6a52', 0, 0, w, 2); },
    rich: (x, w, h, r) => { W(x, '#e6dcc8', 0, 0, w, h); W(x, '#c9b48a', 0, 0, w, 3); W(x, '#c9b48a', 0, (h / 2) | 0, w, 2); W(x, '#b0a088', 0, h - 6, w, 6); for (let X = 0; X < w; X += 24) W(x, '#d4c6a8', X, 3, 3, h - 9); },
  };
  const roofTex = (x, w, h, r, base) => { W(x, base, 0, 0, w, h); for (let y = 0; y < h; y += 4) { for (let X = (y / 4 % 2) * -3; X < w; X += 6) W(x, sh(base, .88 + r() * .24), X, y, 5, 3); W(x, sh(base, .7), 0, y + 3, w, 1); } };
  const thatch = (x, w, h, r) => { W(x, '#c29a52', 0, 0, w, h); for (let i = 0; i < w * h / 5; i++) W(x, G.pick(['#b0873f', '#d2ad66', '#a37b38', '#dcbc78'], r), r() * w | 0, r() * h | 0, 1, 3); W(x, '#8a672e', 0, h - 2, w, 2); W(x, '#97733a', 0, 0, w, 2); };
  const winter = c => P.season === 3 ? mix(c, '#eef3f8', .72) : c;
  P.SKIN = {}; P.ROOF = {}; P.RTEX = {};
  const facade = (o, wpx, h, side, lit) => {
    if (o.skin && P.SKIN[o.skin]) return P.SKIN[o.skin](o, wpx, h, side, lit);
    const c = P.mk(wpx, h), x = c.getContext('2d', { willReadFrequently: true }); if (!lit) x.drawImage(tex('w_' + o.wall, wpx, h, walls[o.wall]), 0, 0);
    const doorC = o.door && o.door[0] === side ? o.bigDoor ? wpx / 2 : (side === 'L' ? o.door[1] : (wpx / 16 - 1 - o.door[1])) * 16 + 8 : -99, dh = Math.min(20, h - 4), dw = o.bigDoor ? 22 : 12;
    if (doorC > 0 && !lit) {
      W(x, '#4a2f22', doorC - dw / 2 - 1, h - dh - 2, dw + 2, dh + 2); W(x, o.doorCol || '#8a5a34', doorC - dw / 2, h - dh, dw, dh); for (let k = 2; k < dw; k += 4) W(x, sh(o.doorCol || '#8a5a34', .8), doorC - dw / 2 + k, h - dh, 1, dh); W(x, '#e0c060', doorC + dw / 2 - 3, h - dh / 2 | 0, 2, 2); W(x, '#3a241a', doorC - dw / 2, h - dh, dw, 1);
    }
    const win = (X, Y, arch) => {
      if (lit) { W(x, '#ffd98a', X + 1, Y + 1, 6, 8); W(x, '#fff0c0', X + 2, Y + 3, 4, 5); return; }
      W(x, '#4a3328', X - 1, Y - 1, 10, 12); W(x, '#5f7f96', X, Y, 8, 10); W(x, '#86a9ba', X, Y, 4, 4); W(x, '#4a3328', X + 3, Y, 1, 10); W(x, '#4a3328', X, Y + 4, 8, 1); W(x, '#8b6b50', X - 2, Y + 10, 12, 2);
      if (arch) { W(x, '#4a3328', X + 1, Y - 3, 6, 2); W(x, '#c05a6a', X + 1, Y + 1, 2, 3); W(x, '#4f8ac0', X + 5, Y + 5, 2, 4); W(x, '#d8b04a', X + 1, Y + 6, 2, 3); }
      if (o.flowers && P.season < 2) for (let k = 0; k < 10; k += 2) W(x, k % 4 ? '#e06a7a' : '#f0c04a', X - 1 + k, Y + 8, 2, 2);
    };
    if (!o.nowin) {
      const rows = o.rows ? o.rows : h > 44 ? [h * .16 | 0, h * .56 | 0] : [Math.max(6, (h - 22) * .55 | 0)];
      rows.forEach((Y, ri) => { const step = o.wstep || 22; const n = Math.floor((wpx - 8) / step), s = (wpx - n * step) / 2 + step / 2; for (let i = 0; i < n; i++) { const X = Math.round(s + i * step - 4); if (ri === rows.length - 1 && Math.abs(X + 4 - doorC) < dw / 2 + 7 && h < 66) continue; win(X, Y, o.arch); } });
    }
    if (!lit) { x.globalAlpha = .22; W(x, '#2a1a2a', 0, 0, wpx, 4); x.globalAlpha = .1; W(x, '#2a1a2a', 0, 4, wpx, 4); x.globalAlpha = 1; }
    if (o.sign && o.door && o.door[0] === side && !lit) { const X = doorC + 11; W(x, '#4a2f22', X, h - 30, 12, 11); W(x, '#e8cf8a', X + 1, h - 29, 10, 9); P.icon(x, o.sign, X + 2, h - 28); }
    return c;
  };
  P.icon = (x, k, X, Y) => {
    if (k === 'goose') { W(x, '#a8752a', X + 1, Y + 3, 5, 3); W(x, '#a8752a', X + 5, Y, 2, 4); W(x, '#c0392b', X + 7, Y + 1, 1, 1); }
    if (k === 'lute') { W(x, '#8a4b2a', X + 1, Y + 3, 4, 4); W(x, '#8a4b2a', X + 4, Y + 1, 2, 2); W(x, '#4a2f22', X + 6, Y, 2, 1); }
  };
  // 建物
  const part = (x, ox, oy, o, lit) => {
    const at = (a, b, z) => [ox + (a - b) * 16, oy + (a + b) * 8 - z], { x: X = 0, y: Y = 0, w, d, h, r = 0, z = 0 } = o;
    const L = at(X, Y + d, z + h), R = at(X + w, Y + d, z + h), B = at(X + w, Y, z + h);
    if (!lit) { poly(x, [L, R, [R[0], R[1] + h], [L[0], L[1] + h]], '#6f665e'); poly(x, [[R[0] - 1, R[1]], [B[0], B[1]], [B[0], B[1] + h], [R[0] - 1, R[1] + h]], '#5c544e'); }
    P.quad(x, L[0], L[1], w * 16, w * 8, 0, h, facade(o, w * 16, h, 'L', lit), lit ? 1 : .96);
    P.quad(x, R[0], R[1], d * 16, -d * 8, 0, h, facade(o, d * 16, h, 'R', lit), lit ? 1 : .74);
    if (lit) return;
    const rc = winter(o.roofCol || '#a8553c'), tx = (a, b) => o.rtex && P.RTEX[o.rtex] ? tex('rt' + o.rtex + P.season, a, b, P.RTEX[o.rtex]) : o.roof === 'thatch' && P.season !== 3 ? tex('thatch', a, b, thatch) : tex('rf' + rc, a, b, (c, p, q, rr) => roofTex(c, p, q, rr, o.roof === 'thatch' ? '#e6e8ea' : rc)), ov = .3;
    if (P.ROOF[o.roof]) P.ROOF[o.roof]({ x, ox, oy, at, o, X, Y, w, d, h, r, z, rc, line, tx });
    else if (o.roof === 'cren') {
      poly(x, [at(X, Y, z + h), at(X + w, Y, z + h), at(X + w, Y + d, z + h), at(X, Y + d, z + h)], '#8f8d92');
      const cr = (a, b) => P.box(x, ox, oy, [a * 16, b * 16, z + h, 6, 6, 6, winter('#b4b2b6')]);
      for (let i = 0; i < w; i += .75) cr(X + i, Y); for (let i = 0; i < d; i += .75) cr(X, Y + i); for (let i = 0; i < d; i += .75) cr(X + w - .38, Y + i); for (let i = 0; i < w; i += .75) cr(X + i, Y + d - .38);
    } else if (o.roof === 'spire') {
      const ap = at(X + w / 2, Y + d / 2, z + h + r), a = at(X - .15, Y + d + .15, z + h - 2), b = at(X + w + .15, Y + d + .15, z + h - 2), c = at(X + w + .15, Y - .15, z + h - 2);
      poly(x, [a, b, ap], sh(rc, 1.02)); poly(x, [b, c, ap], sh(rc, .7)); for (let k = .12; k < 1; k += .12) { const m = (p) => [p[0] + (ap[0] - p[0]) * k, p[1] + (ap[1] - p[1]) * k]; const A = m(a), B = m(b), C = m(c); line(x, A, B, sh(rc, .82)); line(x, B, C, sh(rc, .58)); }
      W(x, '#d8b04a', ap[0], ap[1] - 8, 1, 9); W(x, '#d8b04a', ap[0] - 2, ap[1] - 5, 5, 1);
    } else if (o.ridge === 'y') {
      const g1 = at(X, Y + d, z + h), g2 = at(X + w, Y + d, z + h), g3 = at(X + w / 2, Y + d, z + h + r); poly(x, [g1, g2, g3], '#cdbb98'); line(x, g1, g3, '#6b4630'); line(x, g2, g3, '#6b4630');
      if (o.rose) { const c = at(X + w / 2, Y + d, z + h + r * .2); disc(x, c[0], c[1], 6, '#4a3328'); disc(x, c[0], c[1], 5, '#4f8ac0'); disc(x, c[0], c[1], 3, '#c05a6a'); disc(x, c[0], c[1], 1, '#f0d070'); }
      const dr = r * ov / (w / 2), l2 = at(X - ov, Y + d + ov, z + h - dr), top = at(X + w / 2, Y + d + ov, z + h + r); poly(x, [l2, [l2[0], l2[1] + 3], [top[0], top[1] + 3], top], sh(rc, .6));
      const sl = (w / 2 + ov), L2 = (d + 2 * ov) * 16; P.quad(x, top[0], top[1], (d + 2 * ov) * 16, -(d + 2 * ov) * 8, sl * 16, sl * 8 + r + dr, tx(L2 | 0, 30), .84);
    } else {
      const g1 = at(X + w, Y + d, z + h), g2 = at(X + w, Y, z + h), g3 = at(X + w, Y + d / 2, z + h + r); poly(x, [g1, g2, g3], o.wall === 'timber' ? '#b5a27e' : '#938a7e'); line(x, g1, g3, '#5a3c2a'); line(x, g2, g3, '#5a3c2a');
      const dr = r * ov / (d / 2), sl = d / 2 + ov, top = at(X - ov, Y + d / 2, z + h + r); P.quad(x, top[0], top[1], (w + 2 * ov) * 16, (w + 2 * ov) * 8, -sl * 16, sl * 8 + r + dr, tx(((w + 2 * ov) * 16) | 0, 30), 1);
      const e1 = at(X + w + ov, Y + d / 2, z + h + r), e2 = at(X + w + ov, Y - ov, z + h - dr); poly(x, [e1, [e1[0], e1[1] + 3], [e2[0], e2[1] + 3], e2], sh(rc, .55));
      const e3 = at(X + w + ov, Y + d + ov, z + h - dr); line(x, e1, e3, sh(rc, .55));
    }
    if (o.chim) { const p = o.chim; P.box(x, ox, oy, [(X + p[0]) * 16, (Y + p[1]) * 16, z + h + r * .3, 7, 7, r * .9, '#9a8f84']); }
  };
  const line = (x, a, b, c) => { x.fillStyle = c; const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) | 0; for (let i = 0; i <= n; i++) x.fillRect(Math.round(a[0] + (b[0] - a[0]) * i / n), Math.round(a[1] + (b[1] - a[1]) * i / n), 1, 1); };
  const BT = {
    hut: o => [{ w: o.w, d: o.d, h: 24, r: 24, wall: 'stone', roof: 'thatch', roofCol: '#c29a52', chim: [.7, .4] , flowers: 1 }],
    tavern: o => [{ w: o.w, d: o.d, h: 46, r: 30, wall: 'timber', roofCol: '#9a4a38', chim: [.8, .6], sign: 'goose', flowers: 1 }],
    house1: o => [{ w: o.w, d: o.d, h: 38, r: 26, wall: 'timber', roofCol: '#a85c40', flowers: 1 }], house2: o => [{ w: o.w, d: o.d, h: 28, r: 22, wall: 'plaster', roofCol: '#7a6a5a', chim: [.5, .5] }],
    house3: o => [{ w: o.w, d: o.d, h: 50, r: 26, wall: 'timber', roofCol: '#6d6f80' }], house4: o => [{ w: o.w, d: o.d, h: 54, r: 30, wall: 'rich', roofCol: '#4f6a7c', arch: 0 }],
    shop: o => [{ w: o.w, d: o.d, h: 30, r: 26, wall: 'stone', roofCol: '#8a5a3c', ridge: 'y', sign: 'lute', chim: [2.6, .6] }],
    church: o => [{ x: 4, y: 0, w: 2, d: 2.4, h: 86, r: 40, wall: 'white', roof: 'spire', roofCol: '#5b6f86', arch: 1, wstep: 16 }, { x: 0, y: 0, w: 4, d: 6, h: 48, r: 36, wall: 'white', roofCol: '#5b6f86', ridge: 'y', arch: 1, rose: 1, big: 1, wstep: 20 }],
    manor: o => [{ x: 0, y: 0, w: 8, d: 5, h: 52, r: 30, wall: 'rich', roofCol: '#4a5f80', arch: 1, big: 1 , y0: 1 }, { x: 0, y: 3, w: 2.2, d: 2.6, h: 64, r: 30, wall: 'rich', roof: 'spire', roofCol: '#4a5f80', arch: 1 }, { x: 5.8, y: 3, w: 2.2, d: 2.6, h: 64, r: 30, wall: 'rich', roof: 'spire', roofCol: '#4a5f80', arch: 1 }, { x: 3, y: 4.6, w: 2, d: 1.4, h: 30, r: 18, wall: 'rich', roofCol: '#4a5f80', ridge: 'y', big: 1, doorPart: 1, nowin: 1 }],
    castle: o => [{ x: 1, y: 0, w: 3, d: 3, h: 110, r: 46, wall: 'castle', roof: 'spire', roofCol: '#3f5a86', wstep: 24 }, { x: 12, y: 0, w: 3, d: 3, h: 110, r: 46, wall: 'castle', roof: 'spire', roofCol: '#3f5a86', wstep: 24 }, { x: 4, y: .5, w: 8, d: 4, h: 86, wall: 'castle', roof: 'cren', wstep: 26 }, { x: 6.5, y: 1, w: 3, d: 3, h: 40, z: 86, r: 44, wall: 'castle', roof: 'spire', roofCol: '#3f5a86', wstep: 24 }, { x: 0, y: 3.5, w: 16, d: 3.2, h: 50, wall: 'castle', roof: 'cren', wstep: 32 }, { x: 0, y: 5.4, w: 2.4, d: 2.4, h: 74, r: 34, wall: 'castle', roof: 'spire', roofCol: '#8b3b46', wstep: 20 }, { x: 13.6, y: 5.4, w: 2.4, d: 2.4, h: 74, r: 34, wall: 'castle', roof: 'spire', roofCol: '#8b3b46', wstep: 20 }, { x: 6, y: 6, w: 4, d: 2, h: 60, wall: 'castle', roof: 'cren', big: 1, doorPart: 1, nowin: 1 }],
  };
  const cache = {};
  P.building = o => {
    const key = ['b', o.t, o.w, o.d, o.door, P.season].join(); if (cache[key]) return cache[key];
    const parts = BT[o.t](o), H = Math.max(...parts.map(p => (p.z || 0) + p.h + (p.r || 0))) + 16, pre = parts.length > 1 ? parts.find(p => p.doorPart) || parts.find(p => p.big) : parts[0];
    if (o.door) { const p = pre; p.door = [o.door[0], o.door[0] === 'L' ? o.door[1] - Math.round(p.x || 0) + (p.doorPart ? (o.t === 'manor' ? 0 : 0) : 0) : o.door[1] - (p.y || 0)]; if (p.doorPart) { p.bigDoor = 1; p.door[1] = o.door[1] - (p.x || 0); } }
    const dr = lit => { const pad = 12, c = P.mk((o.w + o.d) * 16 + pad * 2, (o.w + o.d) * 8 + H + pad), ox = o.d * 16 + pad, oy = H, x = c.getContext('2d', { willReadFrequently: true }); parts.forEach(p => part(x, ox, oy, p, lit)); if (!lit) P.outline(c); return { c, ox, oy }; };
    return cache[key] = { ...dr(false), lit: dr(true).c, w: o.w, d: o.d, h: H };
  };

  // ---- 物 ----
  const leaf = () => [['#7fb04a', '#e8a0b4', '#5f9a3e'], ['#4f8a3a', '#5f9c42', '#3f7432'], ['#d08a34', '#c25f2c', '#b8742c'], ['#dfe8ee', '#eef4f8', '#b9c8d2']][P.season];
  const wood = '#8a5f3c', dark = '#5d3d28', iron = '#4c4a52', gold = '#d8b04a';
  const OB = {
    tree: () => spr(1, 1, 52, (x, ox, oy) => { W(x, '#5d4030', ox - 2, oy - 14, 5, 22); W(x, '#7a5640', ox - 2, oy - 14, 2, 22); const [a, b, c] = leaf(); disc(x, ox, oy - 24, 14, c); disc(x, ox - 5, oy - 29, 11, a); disc(x, ox + 5, oy - 33, 10, b === '#e8a0b4' ? a : b); disc(x, ox - 3, oy - 38, 7, sh(a, 1.12)); const r = G.rng(4); for (let i = 0; i < 26; i++) W(x, b, ox - 13 + r() * 26 | 0, oy - 42 + r() * 28 | 0, 2, 1); clipTo(x); }),
    bush: () => spr(1, 1, 16, (x, ox, oy) => { const [a, , c] = leaf(); disc(x, ox - 5, oy + 5, 6, c); disc(x, ox + 4, oy + 5, 7, c); disc(x, ox, oy + 1, 7, a); }),
    flower: () => spr(1, 1, 8, (x, ox, oy) => { const r = G.rng(9); for (let i = 0; i < 9; i++) { const X = ox - 9 + r() * 18 | 0, Y = oy + 2 + r() * 10 | 0; W(x, '#4f8a3a', X, Y, 1, 4); if (P.season < 2) W(x, G.pick(['#e06a7a', '#f0c04a', '#fff4e0', '#a07ad0'], r), X - 1, Y - 2, 3, 3); } }, false),
    rose: () => spr(1, 1, 18, (x, ox, oy) => { const [a, , c] = leaf(); disc(x, ox - 4, oy + 5, 7, c); disc(x, ox + 4, oy + 4, 7, a); const r = G.rng(3); if (P.season < 3) for (let i = 0; i < 12; i++) W(x, G.pick(['#c8324a', '#e8637a', '#f6d0d4'], r), ox - 9 + r() * 18 | 0, oy - 3 + r() * 13 | 0, 2, 2); }),
    hedge: () => boxes(1, 1, 18, [[1, 1, 0, 14, 14, 14, leaf()[2]]]),
    well: () => spr(2, 2, 46, (x, ox, oy) => { [[3, 3, 0, 26, 26, 12, '#9a9188'], [8, 8, 12, 16, 16, 0, '#3a5a72']].forEach(b => P.box(x, ox, oy, b)); [[4, 14, 12, 3, 3, 20, wood], [25, 14, 12, 3, 3, 20, wood]].forEach(b => P.box(x, ox, oy, b)); P.box(x, ox, oy, [0, 7, 32, 32, 18, 4, '#a8553c']); P.box(x, ox, oy, [0, 12, 36, 32, 8, 4, '#b8654a']); }),
    fountain: () => boxes(2, 2, 44, [[0, 0, 0, 32, 32, 8, '#b4aca0'], [4, 4, 8, 24, 24, 0, '#5a93b4'], [13, 13, 8, 6, 6, 14, '#c4bcb0'], [9, 9, 22, 14, 14, 3, '#b4aca0'], [14, 14, 25, 4, 4, 10, '#c4bcb0']]),
    bench: () => boxes(2, 1, 12, [[2, 4, 0, 4, 8, 6, dark], [26, 4, 0, 4, 8, 6, dark], [0, 3, 6, 32, 10, 2, wood]]),
    barrel: () => spr(1, 1, 20, (x, ox, oy) => { disc(x, ox, oy + 10, 7, sh(wood, .7), .5); W(x, wood, ox - 7, oy - 6, 14, 16); W(x, sh(wood, 1.15), ox - 4, oy - 6, 4, 18); W(x, sh(wood, .7), ox + 4, oy - 6, 3, 17); W(x, iron, ox - 7, oy - 2, 14, 2); W(x, iron, ox - 7, oy + 7, 14, 2); disc(x, ox, oy - 6, 7, sh(wood, 1.2), .5); disc(x, ox, oy - 6, 5, sh(wood, .85), .5); }),
    crate: () => boxes(1, 1, 18, [[2, 2, 0, 12, 12, 11, '#a5794c'], [2, 2, 5, 12, 12, 1, dark]]),
    woodpile: () => spr(1, 1, 20, (x, ox, oy) => { P.box(x, ox, oy, [1, 1, 0, 14, 14, 10, '#7a5638']); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) disc(x, ox + 4 + i * 4, oy + 10 - i * 2 - j * 5, 2, '#d0a878'); }),
    haystack: () => spr(1, 1, 22, (x, ox, oy) => { disc(x, ox, oy + 3, 10, '#b8923f'); disc(x, ox, oy - 3, 8, '#d0ab58'); const r = G.rng(2); for (let i = 0; i < 24; i++) W(x, G.pick(['#e2c478', '#a37b34'], r), ox - 8 + r() * 16 | 0, oy - 9 + r() * 18 | 0, 1, 3); }),
    fence: () => boxes(1, 1, 14, [[0, 7, 4, 16, 2, 2, wood], [0, 7, 8, 16, 2, 2, wood], [2, 6, 0, 3, 3, 12, wood], [11, 6, 0, 3, 3, 12, wood]]),
    signpost: () => boxes(1, 1, 30, [[7, 7, 0, 3, 3, 24, dark], [0, 6, 14, 16, 2, 6, '#b88a56'], [2, 8, 21, 12, 2, 5, '#a5794c']]),
    reeds: () => spr(1, 1, 18, (x, ox, oy) => { const r = G.rng(5); for (let i = 0; i < 12; i++) { const X = ox - 9 + r() * 18 | 0, h = 8 + r() * 9 | 0; W(x, '#6a8f4a', X, oy + 12 - h, 1, h); if (i % 3 === 0) W(x, '#7a5638', X, oy + 10 - h, 2, 4); } }, false),
    catseat: () => spr(1, 1, 14, (x, ox, oy) => { P.box(x, ox, oy, [3, 3, 0, 10, 10, 5, '#9a9188']); W(x, '#d8934a', ox - 4, oy - 3, 9, 5); W(x, '#d8934a', ox + 3, oy - 7, 5, 5); W(x, '#d8934a', ox + 3, oy - 8, 1, 1); W(x, '#d8934a', ox + 7, oy - 8, 1, 1); W(x, '#f4e0c4', ox - 1, oy - 1, 5, 3); W(x, '#8a5424', ox - 3, oy - 3, 1, 4); W(x, '#8a5424', ox - 1, oy - 3, 1, 3); W(x, '#2e1e22', ox + 4, oy - 5, 1, 1); W(x, '#2e1e22', ox + 6, oy - 5, 1, 1); W(x, '#d8934a', ox - 6, oy, 3, 2); }),
    banner: () => boxes(1, 1, 50, [[7, 7, 0, 2, 2, 44, dark], [1, 8, 18, 13, 1, 24, '#9c2c3a'], [4, 9, 28, 7, 1, 7, gold]]),
    stall1: () => stall('#c0503c', ['#d8a04a', '#c8873a', '#e0b868']), stall2: () => stall('#3f7a6a', ['#8a4a8a', '#4a6ab0', '#d0c060']), stall3: () => stall('#d0a03c', ['#7aa84a', '#c8503c', '#e8d070']),
    stage: () => boxes(3, 2, 12, [[0, 0, 0, 48, 32, 3, '#b4aca0'], [4, 3, 3, 40, 26, 3, '#c4bcb0']]),
    stagewood: () => boxes(2.4, 2.4, 10, [[0, 0, 0, 38, 38, 3, '#a5794c'], [0, 12, 3, 38, 1, 0, dark], [0, 25, 3, 38, 1, 0, dark]]), stagestone: () => boxes(2, 2, 10, [[0, 0, 0, 32, 32, 3, '#b8b0a6']]),
    hearth: () => spr(2, 1, 60, (x, ox, oy) => { [[0, 0, 0, 32, 12, 30, '#8f867c'], [4, 0, 30, 24, 9, 26, '#857c72']].forEach(b => P.box(x, ox, oy, b)); const q = P.mk(20, 18), y = q.getContext('2d'); W(y, '#2a1a18', 0, 0, 20, 18); W(y, '#5d3d28', 3, 14, 14, 3); W(y, '#e2662c', 5, 7, 10, 8); W(y, '#f4a83c', 7, 5, 6, 9); W(y, '#ffe490', 9, 8, 3, 6); P.quad(x, ox - 12 + 6, oy + 6 + 3 - 18, 20, 10, 0, 18, q); P.box(x, ox, oy, [-1, 11, 30, 34, 4, 3, '#6b4630']); }),
    desk: () => boxes(2, 1, 30, [[1, 2, 0, 3, 3, 14, dark], [28, 2, 0, 3, 3, 14, dark], [1, 11, 0, 3, 3, 14, dark], [28, 11, 0, 3, 3, 14, dark], [0, 0, 14, 32, 15, 2, wood], [8, 3, 16, 12, 9, 0, '#f0e2bc'], [10, 5, 16.2, 8, 1, 0, dark], [10, 8, 16.2, 7, 1, 0, dark], [24, 4, 16, 3, 3, 6, '#f4ead0'], [25, 5, 22, 1, 1, 3, '#f4a83c'], [3, 4, 16, 3, 3, 3, '#3a2a3a']]),
    bed: () => boxes(1, 2, 22, [[0, 0, 0, 16, 32, 6, dark], [1, 1, 6, 14, 30, 4, '#e8dcc4'], [1, 10, 10, 14, 21, 1, '#8a4a44'], [3, 2, 10, 10, 6, 3, '#f6eedc'], [0, 0, 0, 16, 2, 16, wood]]),
    chest: () => boxes(1, 1, 18, [[1, 2, 0, 14, 11, 8, '#7a5030'], [1, 2, 8, 14, 11, 3, '#93623c'], [7, 13, 5, 3, 1, 4, gold]]),
    stool: () => boxes(1, 1, 12, [[5, 5, 0, 2, 2, 6, dark], [10, 10, 0, 2, 2, 6, dark], [4, 4, 6, 9, 9, 2, wood]]),
    table: () => boxes(2, 1, 24, [[2, 2, 0, 3, 3, 11, dark], [27, 11, 0, 3, 3, 11, dark], [0, 0, 11, 32, 16, 2, '#9a6c44'], [6, 5, 13, 4, 4, 5, '#b8a88a'], [20, 8, 13, 4, 4, 5, '#b8a88a'], [13, 6, 13, 6, 5, 1, '#d8c8a0'], [14, 7, 14, 4, 3, 2, '#c8873a']]),
    counter: () => boxes(2, 1, 26, [[0, 2, 0, 32, 12, 15, '#7d5434'], [-1, 1, 15, 34, 14, 2, '#a5794c'], [6, 5, 17, 4, 4, 5, '#c0b090'], [14, 6, 17, 4, 4, 5, '#c0b090'], [24, 4, 17, 5, 5, 7, '#7a4a34']]),
    shelf: () => boxes(1, 1, 50, [[0, 0, 0, 16, 8, 42, dark], [1, 8, 4, 14, 1, 10, '#3a261c'], [1, 8, 17, 14, 1, 10, '#3a261c'], [1, 8, 30, 14, 1, 9, '#3a261c'], [2, 8, 4, 4, 2, 7, '#8a4a44'], [8, 8, 4, 5, 2, 6, '#5a7a4a'], [3, 8, 17, 4, 2, 7, '#b8923f'], [9, 8, 17, 4, 2, 8, '#4a6a8a'], [2, 8, 30, 10, 2, 5, '#b0a088']]),
    lutestand: () => spr(1, 1, 38, (x, ox, oy) => { P.box(x, ox, oy, [3, 3, 0, 10, 10, 3, dark]); disc(x, ox, oy - 4, 6, '#b8743c', 1.2); disc(x, ox, oy - 4, 4, '#d0925a', 1.2); disc(x, ox, oy - 5, 1.5, '#4a2c1c'); W(x, '#6b4630', ox - 1, oy - 24, 2, 14); W(x, '#4a2c1c', ox - 2, oy - 27, 5, 3); }),
    harpstand: () => spr(1, 1, 44, (x, ox, oy) => { P.box(x, ox, oy, [3, 3, 0, 10, 10, 3, dark]); W(x, '#c08a3c', ox - 8, oy - 30, 3, 34); line(x, [ox - 7, oy - 30], [ox + 8, oy - 22], '#c08a3c'); line(x, [ox - 7, oy - 29], [ox + 8, oy - 21], '#a8752e'); line(x, [ox + 8, oy - 22], [ox - 4, oy + 5], '#a8752e'); line(x, [ox + 9, oy - 22], [ox - 3, oy + 5], '#c08a3c'); for (let i = 0; i < 5; i++) W(x, '#f4ead0', ox - 3 + i * 2, oy - 27 + i, 1, 26 - i * 5); }),
    workbench: () => boxes(2, 1, 26, [[1, 1, 0, 4, 14, 13, dark], [27, 1, 0, 4, 14, 13, dark], [0, 0, 13, 32, 16, 3, '#a5794c'], [6, 4, 16, 9, 8, 2, '#d0925a'], [20, 4, 16, 3, 9, 1, iron], [26, 3, 16, 2, 8, 3, wood]]),
    rug: () => boxes(2, 2, 4, [[0, 0, 0, 32, 32, 0, '#7a3b44'], [3, 3, .5, 26, 26, 0, '#b0626a'], [7, 7, 1, 18, 18, 0, '#8a4850']]), rugred: () => boxes(3, 3, 4, [[0, 0, 0, 48, 48, 0, '#8a2430'], [4, 4, .5, 40, 40, 0, '#b23a44'], [8, 8, 1, 32, 32, 0, '#9c2c3a']]),
    altar: () => boxes(2, 1, 44, [[0, 1, 0, 32, 14, 15, '#c8c0b4'], [-1, 0, 15, 34, 16, 2, '#f0e8da'], [4, 5, 17, 3, 3, 9, '#f4ead0'], [25, 5, 17, 3, 3, 9, '#f4ead0'], [15, 5, 17, 3, 3, 22, gold], [11, 5, 30, 11, 3, 3, gold]]),
    candles: () => boxes(1, 1, 36, [[7, 7, 0, 2, 2, 22, iron], [2, 7, 22, 12, 2, 2, iron], [2, 6, 24, 2, 2, 6, '#f4ead0'], [7, 6, 24, 2, 2, 8, '#f4ead0'], [12, 6, 24, 2, 2, 6, '#f4ead0'], [2, 6, 30, 2, 2, 2, '#f4a83c'], [7, 6, 32, 2, 2, 2, '#f4a83c'], [12, 6, 30, 2, 2, 2, '#f4a83c']]),
    pillar: () => boxes(1, 1, 76, [[2, 2, 0, 12, 12, 5, '#a8a098'], [4, 4, 5, 8, 8, 56, '#c8c0b6'], [2, 2, 61, 12, 12, 6, '#b4aca2']]),
    pew: () => boxes(3, 1, 22, [[0, 4, 0, 48, 8, 8, '#7a5436'], [0, 11, 0, 48, 3, 15, '#8a6040']]),
    throne: () => boxes(1, 1, 52, [[0, 0, 0, 16, 16, 5, '#8a8078'], [2, 2, 5, 12, 3, 34, gold], [3, 5, 12, 10, 1, 24, '#8a2430'], [2, 4, 5, 12, 10, 8, '#8a2430'], [1, 4, 5, 2, 10, 14, gold], [13, 4, 5, 2, 10, 14, gold]]),
  };
  const clipTo = () => { };
  const stall = (cloth, goods) => spr(2, 1, 44, (x, ox, oy) => { [[0, 0, 0, 32, 15, 11, '#8a5f3c'], [2, 3, 11, 8, 9, 3, goods[0]], [12, 3, 11, 8, 9, 4, goods[1]], [22, 3, 11, 8, 9, 3, goods[2]], [1, 1, 11, 2, 2, 20, dark], [29, 1, 11, 2, 2, 20, dark], [1, 13, 11, 2, 2, 17, dark], [29, 13, 11, 2, 2, 17, dark]].forEach(b => P.box(x, ox, oy, b)); for (let i = 0; i < 6; i++) P.box(x, ox, oy, [-2 + i * 6, -2, 30, 6, 20, 3, i % 2 ? '#f0e6d0' : cloth]); });
  P.obj = t0 => { const t = (G.S && G.ERAS[G.S.era].skin && G.ERAS[G.S.era].skin[t0]) || t0, k = 'o' + t + P.season; return cache[k] || (cache[k] = OB[t]()); };
  P.hasObj = t => !!OB[t];

  // ---- 人 ----
  P.person = (k, view, frame, pose = '') => {
    const key = 'p' + JSON.stringify(k) + view + frame + pose; if (cache[key]) return cache[key];
    const c = P.mk(28, 38), x = c.getContext('2d', { willReadFrequently: true }), X = 6, kid = k.kid ? 4 : 0, Y = 6 + kid, skin = k.skin || '#eec6a0', top = k.top || '#6a7a9a', top2 = sh(top, .78), hair = k.hair || '#4b3526', back = view === 'b';
    const R = (c, a, b, w, h) => W(x, c, X + a, Y + b, w, h), bob = frame === 1 || frame === 3 ? 0 : 0, f = [0, 1, 0, -1][frame] || 0;
    const legH = 5 - (kid ? 2 : 0), by = kid ? -2 : 0;
    // 足
    if (!k.dress) { R('#3f3330', 4, 22 + by, 3, legH + (f < 0 ? -1 : 0)); R('#3f3330', 9, 22 + by, 3, legH + (f > 0 ? -1 : 0)); R('#5d3d28', 4 + (back ? 0 : 0), 26 + by - (kid ? 2 : 0) + (f < 0 ? -1 : 0), 4, 2); R('#5d3d28', 9, 26 + by - (kid ? 2 : 0) + (f > 0 ? -1 : 0), 4, 2); }
    else { R('#4a3328', 5 + f, 26 + by - (kid ? 2 : 0), 3, 2); R('#4a3328', 9 + f, 26 + by - (kid ? 2 : 0), 3, 2); }
    // 外套・胴
    if (k.cape) R(k.cape, 2, 14 + by, 12, 12);
    R(top, 4, 14 + by, 8, 9); R(top2, 10, 14 + by, 2, 9);
    if (k.dress) { R(top, 3, 20 + by, 10, 3); R(top, 2, 23 + by, 12, 4 - (kid ? 2 : 0)); R(top2, 11, 22 + by, 3, 5 - (kid ? 2 : 0)); }
    else { R('#4a3328', 4, 20 + by, 8, 1); R(top, 3, 21 + by, 10, 2); }
    if (k.apron && !back) R('#efe6d2', 5, 17 + by, 6, k.dress ? 9 : 6);
    // 腕
    const arm = (a, b) => { R(top2, a, b, 2, 6); R(skin, a, b + 5, 2, 2); };
    if (pose === 'up') { R(top2, 1, 10 + by, 2, 6); R(skin, 1, 8 + by, 2, 2); R(top2, 13, 10 + by, 2, 6); R(skin, 13, 8 + by, 2, 2); }
    else if (pose === 'play') { R(top2, 2, 15 + by, 2, 4); R(skin, 3, 18 + by + (frame % 2), 2, 2); R(top2, 12, 15 + by, 2, 3); R(skin, 12, 17 + by, 2, 2); if (!back) { x.fillStyle = '#b8743c'; disc(x, X + 6, Y + 20 + by, 3.6, '#b8743c'); disc(x, X + 6, Y + 20 + by, 1, '#4a2c1c'); for (let i = 0; i < 7; i++) R('#6b4630', 9 + i, 18 + by - (i >> 1), 1, 2); } }
    else { arm(2, 15 + by + (f > 0 ? 1 : 0)); arm(12, 15 + by + (f < 0 ? 1 : 0)); }
    // 頭
    R(skin, 3, 4, 10, 9); R(skin, 4, 3, 8, 11); if (kid) { }
    const st = k.style || 'short';
    if (!back) {
      R(sh(skin, .9), 4, 12, 8, 1); R('#2e1e22', 6, 8, 1, 3); R('#2e1e22', 11, 8, 1, 3); R('#e89a86', 4, 11, 2, 1); R('#e89a86', 12, 11, 1, 1); R(sh(skin, .75), 9, 11, 1, 1);
      if (st !== 'bald') { R(hair, 3, 2, 10, 4); R(hair, 4, 1, 8, 1); R(hair, 2, 4, 2, 5); if (st !== 'tonsure') { R(hair, 4, 6, 3, 1); R(hair, 12, 5, 1, 2); } R(sh(hair, 1.25), 5, 2, 4, 1); }
      if (st === 'long' || st === 'braid') { R(hair, 2, 5, 2, 10); if (st === 'braid') { R(hair, 2, 14, 2, 5); R('#c0392b', 2, 18, 2, 1); } else R(hair, 12, 6, 2, 8); }
      if (st === 'bun') { R(hair, 5, -2, 5, 4); } if (st === 'messy') { R(hair, 3, 0, 2, 2); R(hair, 7, 0, 2, 2); R(hair, 11, 1, 2, 2); R(hair, 1, 5, 2, 2); }
      if (st === 'tonsure') { R(skin, 5, 1, 6, 3); } if (st === 'bald') { R(hair, 2, 6, 2, 4); R(hair, 13, 6, 1, 4); }
      if (k.beard) { R(hair, 5, 12, 8, 3); R(hair, 6, 15, 5, 1); R(sh(skin, .7), 8, 12, 3, 1); }
    } else {
      R(hair, 3, 2, 10, 10); R(hair, 4, 1, 8, 12); R(sh(hair, .85), 4, 10, 8, 2); if (st === 'bald') { R(skin, 4, 2, 8, 5); } if (st === 'tonsure') R(skin, 5, 2, 6, 4);
      if (st === 'long') R(hair, 3, 10, 10, 7); if (st === 'braid') { R(hair, 7, 12, 2, 7); R('#c0392b', 7, 18, 2, 1); } if (st === 'bun') R(hair, 5, -2, 6, 4);
    }
    const h = k.hat; // かぶりもの
    if (h === 'cap') { R('#8a3b34', 2, 1, 12, 4); R('#a04a40', 3, 0, 9, 2); R('#6d2c28', 2, 4, 12, 1); } if (h === 'coif') { R('#f0e8da', 2, 1, 12, 4); R('#f0e8da', 1, 4, 3, 8); if (back) R('#f0e8da', 2, 2, 12, 11); else R('#f0e8da', 13, 4, 1, 8); }
    if (h === 'helmet') { R('#9aa0a8', 2, 0, 12, 5); R('#c8ced4', 4, 0, 4, 3); R('#767c84', 2, 4, 12, 1); if (back) R('#8a9098', 2, 1, 12, 8); } if (h === 'feather') { R('#2f5d3a', 2, 1, 12, 3); R('#3a7048', 4, 0, 8, 2); R('#e8e0d0', 0, -3, 3, 5); R('#c0392b', 0, -4, 2, 2); }
    if (h === 'crown') { R('#e0b840', 3, -1, 10, 3); R('#e0b840', 3, -3, 2, 2); R('#e0b840', 7, -3, 2, 2); R('#e0b840', 11, -3, 2, 2); R('#c0392b', 7, 0, 2, 1); } if (h === 'tiara') { R('#e0b840', 4, 1, 8, 1); R('#7ac0e0', 7, 0, 2, 2); } if (h === 'hood') { R(top2, 2, 0, 12, 5); R(top2, 1, 3, 3, 10); R(top2, 13, 3, 1, 9); if (back) R(top2, 2, 1, 12, 13); }
    P.outline(c); return cache[key] = { c, ox: 14, oy: 33 };
  };
  P.portrait = (k, size = 96) => { const s = P.person(k, 'f', 0), c = P.mk(size, size), x = c.getContext('2d'); x.imageSmoothingEnabled = false; const z = size / 24; x.drawImage(s.c, -2 * z, (k.kid ? -4 : -2) * z, 28 * z, 38 * z); return c; };
  // 地面のひとマス
  const GC = { grass: [['#86b25a', '#7da952', '#93bd66'], ['#74a44a', '#6b9a42', '#82b056'], ['#a9a052', '#9f954a', '#b5ac5f'], ['#e2e9ee', '#d6dfe6', '#eef3f6']], lawn: [['#79b068', '#70a65e', '#86bb74'], ['#669f54', '#5d964c', '#74ab60'], ['#94a354', '#8a994c', '#a1b060'], ['#e2e9ee', '#d6dfe6', '#eef3f6']], dirt: ['#b9986c', '#ad8c60', '#c4a47a'], cobble: ['#a9a198', '#9b938a', '#b8b0a6'], gravel: ['#cfc4ae', '#c3b79f', '#dad0bc'], field: ['#8a6444', '#7c583a', '#94704e'], water: ['#4f8db4', '#4682a9', '#6aa5c6'], plank: ['#a07448', '#8d643c', '#b0845a'],
    wood: ['#a9794c', '#9b6d42', '#b58658'], tile: ['#c9c0b2', '#bdb3a4', '#d4cbbe'], marble: ['#dcd4ca', '#cec5ba', '#e8e1d8'] };
  P.tile = (x, sx, sy, t, gx, gy) => {
    let g = GC[t]; if (Array.isArray(g[0])) g = g[P.season]; const r = G.rng(gx * 7919 + gy * 104729 + 13);
    const A = g[(gx + gy) & 1 && (t === 'tile' || t === 'marble') ? 1 : 0];
    for (let y = 0; y < 16; y++) { const w = y < 8 ? (y + 1) * 4 - 2 : (16 - y) * 4 - 2; W(x, A, sx - w / 2, sy + y, w, 1); }
    const inside = (X, Y) => Math.abs(X) / 16 + Math.abs(Y - 8) / 8 < .9, sp = (n, cols, w = 1, h = 1) => { for (let i = 0; i < n; i++) { const X = r() * 32 - 16 | 0, Y = r() * 16 | 0; if (inside(X, Y) && inside(X + w - 1, Y + h - 1)) W(x, G.pick(cols, r), sx + X, sy + Y, w, h); } };
    if (t === 'cobble') { for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const cx = sx + (a - b) * 8, cy = sy + 4 + (a + b) * 4; const o = G.pick(g, r); poly(x, [[cx - 7, cy], [cx, cy - 3.5], [cx + 7, cy], [cx, cy + 3.5]], o); } sp(5, [sh(g[1], .86)], 2, 1); }
    else if (t === 'plank' || t === 'wood') { for (let i = 0; i < 4; i++) { const a = i * 4; poly(x, [[sx + a - 0, sy + a / 2], [sx + a + 4, sy + a / 2 + 2], [sx + a + 4 - 16, sy + a / 2 + 10], [sx + a - 16, sy + a / 2 + 8]], g[(i + gx + (gy >> 1)) % 3]); line(x, [sx + a, sy + a / 2], [sx + a - 16, sy + a / 2 + 8], sh(g[1], .8)); } }
    else if (t === 'field') { for (let i = 0; i < 4; i++) { line(x, [sx - i * 4, sy + i * 2 + 1], [sx + 16 - i * 4, sy + 8 + i * 2 + 1], g[1]); } if (P.season !== 3) sp(7, ['#6a9a3e', '#86b04e'], 2, 2); }
    else if (t === 'water') sp(4, [g[2]], 4, 1);
    else if (t === 'tile' || t === 'marble') { line(x, [sx, sy], [sx + 15, sy + 7], sh(g[1], .9)); line(x, [sx, sy], [sx - 16, sy + 8], sh(g[1], .9)); sp(3, g, 2, 1); }
    else { sp(16, [g[1], g[2]], 2, 1); if ((t === 'grass') && r() < .3) { const X = sx - 4 + r() * 8 | 0, Y = sy + 6; W(x, sh(g[1], .85), X, Y, 1, 3); W(x, sh(g[1], .85), X + 2, Y - 1, 1, 4); } }
  };
  const IW = { stone: '#8f867c', timber: '#c9b48e', church: '#c4bbae', rich: '#8a5a5e', castle: '#a6a3a8' };
  P.roomWall = (kind, len, H) => tex('iw' + kind, len, H, (x, w, h, r) => {
    if (kind === 'stone' || kind === 'church' || kind === 'castle') stoneTex(x, w, h, r, IW[kind]); else W(x, IW[kind], 0, 0, w, h);
    if (kind === 'timber') { for (let i = 0; i < w * h / 30; i++) W(x, '#bda780', r() * w | 0, r() * h | 0, 3, 1); for (let X = 0; X < w; X += 32) W(x, '#6b4630', X, 0, 4, h); W(x, '#6b4630', 0, 0, w, 4); W(x, '#7d5434', 0, h - 18, w, 18); for (let X = 0; X < w; X += 8) W(x, '#6b4630', X, h - 18, 1, 18); }
    if (kind === 'rich') { for (let X = 0; X < w; X += 10) for (let Y = 4; Y < h; Y += 10) W(x, '#a06a6a', X + (Y / 10 % 2) * 5, Y, 3, 3); W(x, '#d8b04a', 0, 0, w, 3); W(x, '#5d3d38', 0, h - 16, w, 16); W(x, '#d8b04a', 0, h - 17, w, 1); }
    W(x, '#4a3328', 0, h - 2, w, 2);
  });
  P.roomWin = arch => tex('rw' + (arch ? 1 : 0), 16, 26, (x) => { W(x, '#4a3328', 0, 0, 16, 26); W(x, '#a9d0e0', 2, 2, 12, 22); W(x, '#d4eaf0', 2, 2, 5, 9); if (arch) { const c = ['#c05a6a', '#4f8ac0', '#d8b04a', '#5a9a6a']; for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) W(x, c[(i * 3 + j * 5) % 4], 2 + i * 3, 2 + j * 3, 3, 3); } W(x, '#4a3328', 7, 2, 1, 22); W(x, '#4a3328', 2, 12, 12, 1); });
  Object.assign(P, { OB, spr, boxes, W, line, BT, GC, IW, walls, stoneTex, tex, leaf, cache, winter });
})();
