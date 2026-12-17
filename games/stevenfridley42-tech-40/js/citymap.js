// ============================================================
// 灯浦市の地図（斜め見下ろし）を canvas に描く
//   地面と建物は2枚の下書き（キャッシュ）に一度だけ描き、
//   毎フレームは「地面 → 車・電車 → 建物 → ピン」の順に重ねる
// ============================================================
NA.citymap = (function () {
  const TW = 48, TH = 24, FH = 7, TOP = 150;
  let city = null, N = 40, OX = 0, W = 0, H = 0, CS = 1;
  let ground = null, objects = null, objs = [];
  let cv = null, ctx = null, host = null, ro = null;
  let cam = { x: 0, y: 0, z: 1 }, view = { w: 300, h: 300, dpr: 1 };
  let st = null;            // 画面に渡された状態（ピンなど）
  let onSelect = null, sel = null, layer = 'normal';
  let cars = [], train = { t: -6 }, lastT = 0, running = false, needFit = true;
  const ptrs = new Map(); let drag = null;

  // ---------- 座標 ----------
  const P = (u, v) => [OX + (u - v) * TW / 2, TOP + (u + v) * TH / 2];
  const toUV = (wx, wy) => { const a = (wx - OX) / (TW / 2), b = (wy - TOP) / (TH / 2); return [(a + b) / 2, (b - a) / 2]; };
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const up = (p, h) => [p[0], p[1] - h];

  function hash(i, k) { let x = (i * 374761393 + k * 668265263) | 0; x = (x ^ (x >>> 13)) * 1274126177; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  }
  function poly(c, pts, fill, stroke) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 0.6; c.stroke(); }
  }
  function quad(u0, v0, u1, v1) { return [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]; }

  // 直方体：[上, 右, 下, 左] の4隅から高さ h
  function prism(c, u0, v0, u1, v1, h, col, opt = {}) {
    const [A, B, Cc, D] = quad(u0, v0, u1, v1);
    poly(c, [D, Cc, up(Cc, h), up(D, h)], opt.left || shade(col, -0.12), 'rgba(0,0,0,.18)');
    poly(c, [Cc, B, up(B, h), up(Cc, h)], opt.right || shade(col, -0.3), 'rgba(0,0,0,.18)');
    poly(c, [up(A, h), up(B, h), up(Cc, h), up(D, h)], opt.top || shade(col, 0.12), 'rgba(0,0,0,.15)');
    return { A, B, C: Cc, D, h, outline: [up(A, h), up(B, h), B, Cc, D, up(D, h)] };
  }
  // 面に窓を並べる
  function windows(c, p0, p1, h0, floors, cols, color, opt = {}) {
    c.beginPath();
    const fh = opt.fh || FH;
    for (let f = 0; f < floors; f++) {
      const y0 = h0 + f * fh + fh * 0.28, y1 = h0 + (f + 1) * fh - fh * 0.12;
      if (opt.band) {
        const a = lerp(p0, p1, 0.06), b = lerp(p0, p1, 0.94);
        c.moveTo(a[0], a[1] - y0); c.lineTo(b[0], b[1] - y0); c.lineTo(b[0], b[1] - y1); c.lineTo(a[0], a[1] - y1); c.closePath();
        continue;
      }
      for (let k = 0; k < cols; k++) {
        const s0 = (k + 0.22) / cols, s1 = (k + 0.78) / cols;
        const a = lerp(p0, p1, s0), b = lerp(p0, p1, s1);
        c.moveTo(a[0], a[1] - y0); c.lineTo(b[0], b[1] - y0); c.lineTo(b[0], b[1] - y1); c.lineTo(a[0], a[1] - y1); c.closePath();
      }
    }
    c.fillStyle = color; c.fill();
  }
  function tree(c, x, y, s, col) {
    c.fillStyle = '#6b4f35'; c.fillRect(x - 0.8 * s, y - 4 * s, 1.6 * s, 4 * s);
    c.fillStyle = shade(col, -0.2); c.beginPath(); c.ellipse(x + 0.8 * s, y - 6.5 * s, 4 * s, 3.6 * s, 0, 0, 7); c.fill();
    c.fillStyle = col; c.beginPath(); c.ellipse(x - 0.4 * s, y - 7.4 * s, 3.6 * s, 3.4 * s, 0, 0, 7); c.fill();
    c.fillStyle = shade(col, 0.25); c.beginPath(); c.ellipse(x - 1.4 * s, y - 8.4 * s, 1.6 * s, 1.3 * s, 0, 0, 7); c.fill();
  }

  const PAL = {
    tower: ['#7f9fbf', '#6d8fa8', '#8fb0c2', '#5f7f99', '#9aa8b8', '#6e8a96'],
    office: ['#cfc5b2', '#b9c2ca', '#a9b6c2', '#d8ccb6', '#a4b4aa', '#c8b8a4'],
    mid: ['#e4d8c4', '#d3cabc', '#ddbd9f', '#c0cad0', '#e6dfd2', '#cbbba2'],
    apartment: ['#ecebe4', '#e2ddd0', '#d9d4c8', '#eae3d6', '#d6dcde', '#e8e0cc'],
    shop: ['#efe6d6', '#e8d8c4', '#dde3e6', '#f0e2cf', '#e2d7c8', '#d8e2d4'],
    house: ['#f1ece2', '#e9e1d3', '#e4e8ea', '#f3e6d0', '#e0dccf', '#ece4d8'],
    roof: ['#a44a3f', '#4d6a8a', '#6b5a4c', '#5d6b5a', '#8a4f3a', '#56606b'],
    awning: ['#d1495b', '#2a9d8f', '#e9a03b', '#3d5a80', '#8a5a9e', '#4f9d69'],
  };

  // ---------- 地面 ----------
  function drawGround(c, t) {
    const { x, y } = t; const pts = quad(x, y, x + 1, y + 1);
    const D = NA.CITY;
    if (t.kind === 'water') {
      poly(c, pts, (x + y) % 2 ? '#3c7ea6' : '#3a7aa1');
      if (hash(t.i, 3) < 0.25) { const p = P(x + 0.3 + hash(t.i, 4) * 0.4, y + 0.5); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(p[0] - 4, p[1]); c.quadraticCurveTo(p[0], p[1] - 2, p[0] + 4, p[1]); c.stroke(); }
      return;
    }
    if (t.kind === 'road') {
      poly(c, pts, '#5d636c');
      const hx = x % D.ROAD_EVERY === 3, hy = y % D.ROAD_EVERY === 3;
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.8; c.setLineDash([3, 3]); c.beginPath();
      if (hy && !hx) { const a = P(x, y + 0.5), b = P(x + 1, y + 0.5); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
      if (hx && !hy) { const a = P(x + 0.5, y), b = P(x + 0.5, y + 1); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
      c.stroke(); c.setLineDash([]);
      if (hx && hy) { // 横断歩道
        c.fillStyle = 'rgba(255,255,255,.5)';
        for (let k = 0; k < 4; k++) { const a = P(x + 0.2 + k * 0.17, y + 0.04), b = P(x + 0.28 + k * 0.17, y + 0.14); c.fillRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), 2.4, 1.4); }
      }
      return;
    }
    if (t.kind === 'rail') {
      poly(c, pts, '#8d8479');
      c.strokeStyle = '#5c4a3a'; c.lineWidth = 1.2;
      for (let k = 0; k < 4; k++) { const a = P(x + 0.12 + k * 0.25, y + 0.2), b = P(x + 0.12 + k * 0.25, y + 0.8); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      c.strokeStyle = '#c9ccd1'; c.lineWidth = 0.9;
      for (const v of [0.32, 0.68]) { const a = P(x, y + v), b = P(x + 1, y + v); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      return;
    }
    if (t.kind === 'field') {
      poly(c, pts, '#9bb46a');
      c.strokeStyle = 'rgba(70,100,40,.45)'; c.lineWidth = 1;
      for (let k = 1; k < 5; k++) { const a = P(x + k / 5, y + 0.06), b = P(x + k / 5, y + 0.94); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      return;
    }
    const green = t.d === 'suburb' || t.d === 'residential';
    if (t.kind === 'park') { poly(c, pts, t.plaza ? '#d9d2c2' : '#8fc064'); if (!t.plaza) poly(c, quad(x + 0.08, y + 0.08, x + 0.92, y + 0.92), '#97c76b'); return; }
    if (t.kind === 'landmark') { poly(c, pts, '#ddd5c3'); return; }
    // 区画：歩道＋敷地
    poly(c, pts, '#cfcac0');
    const type = t.b && t.b.type;
    poly(c, quad(x + 0.07, y + 0.07, x + 0.93, y + 0.93), type === 'parking' ? '#6c7178' : green && (type === 'house' || type === 'apartment') ? '#a6c47c' : '#d9d4c9');
  }

  // ---------- 建物 ----------
  function drawBuilding(c, t) {
    const { x, y } = t; const b = t.b; const ty = b.type; const i = t.i;
    const col = (PAL[ty] || PAL.mid)[b.pal % 6];
    if (ty === 'parking') {
      const p0 = P(x + 0.15, y + 0.15);
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.7;
      for (let k = 1; k < 4; k++) { const a = P(x + 0.12 + k * 0.2, y + 0.12), d = P(x + 0.12 + k * 0.2, y + 0.42); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1]); c.stroke(); }
      for (let k = 0; k < 3; k++) if (hash(i, k) < 0.6) prism(c, x + 0.15 + k * 0.2 + 0.03, y + 0.15, x + 0.15 + k * 0.2 + 0.15, y + 0.37, 3, PAL.awning[(b.pal + k) % 6]);
      void p0;
      return prism(c, x + 0.1, y + 0.6, x + 0.3, y + 0.85, 4, '#9aa0a6'); // 精算機
    }
    if (ty === 'house') {
      const inset = 0.2 + hash(i, 1) * 0.06; const u0 = x + inset, v0 = y + inset, u1 = x + 1 - inset, v1 = y + 1 - inset;
      const h = b.floors === 2 ? 13 : 8;
      const pr = prism(c, u0, v0, u1, v1, h, col);
      windows(c, pr.D, pr.C, 0, b.floors, 2, '#6f8aa0', { fh: h / b.floors });
      const vm = (v0 + v1) / 2, rh = 7, roof = PAL.roof[b.pal % 6];
      const rL = up(P(u0 - 0.04, vm), h + rh), rR = up(P(u1 + 0.04, vm), h + rh);
      poly(c, [up(P(u0 - 0.04, v0 - 0.04), h), up(P(u1 + 0.04, v0 - 0.04), h), rR, rL], shade(roof, -0.25));
      poly(c, [up(P(u1 + 0.04, v0 - 0.04), h), up(P(u1 + 0.04, v1 + 0.04), h), rR], shade(roof, -0.35));
      poly(c, [up(P(u0 - 0.04, v1 + 0.04), h), up(P(u1 + 0.04, v1 + 0.04), h), rR, rL], roof, 'rgba(0,0,0,.2)');
      if (hash(i, 2) < 0.6) tree(c, ...P(x + 0.85, y + 0.85), 0.8, '#6fa35a');
      pr.outline = [rL, rR, up(P(u1, v0), h), P(u1, v0), pr.C, pr.D, up(pr.D, h)];
      return pr;
    }
    if (ty === 'warehouse') {
      const pr = prism(c, x + 0.1, y + 0.12, x + 0.9, y + 0.88, 12, ['#a8b3bd', '#8ea3b5', '#b7aa98'][b.pal % 3]);
      c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 0.6;
      for (let k = 1; k < 8; k++) { const a = lerp(pr.D, pr.C, k / 8); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0], a[1] - 12); c.stroke(); }
      const door = [lerp(pr.D, pr.C, 0.35), lerp(pr.D, pr.C, 0.65)]; poly(c, [door[0], door[1], up(door[1], 8), up(door[0], 8)], '#55606a');
      return pr;
    }
    if (ty === 'mall') {
      const pr = prism(c, x + 0.06, y + 0.06, x + 0.94, y + 0.94, 16, '#e9e4da');
      windows(c, pr.D, pr.C, 0, 1, 1, '#7fa6c0', { band: true, fh: 8 });
      const a = lerp(pr.D, pr.C, 0.05), d = lerp(pr.D, pr.C, 0.95); poly(c, [up(a, 10), up(d, 10), up(d, 15), up(a, 15)], PAL.awning[b.pal % 6]);
      windows(c, pr.C, pr.B, 0, 1, 3, '#7fa6c0', { fh: 8 });
      return pr;
    }
    // 箱型のビル
    const inset = ty === 'tower' ? 0.12 : ty === 'shop' ? 0.1 : 0.1;
    const u0 = x + inset, v0 = y + inset, u1 = x + 1 - inset, v1 = y + 1 - inset;
    const fh = ty === 'tower' ? FH : FH + 1; const h = b.floors * fh + 2;
    const top = ty === 'tower' && b.v % 2 ? '#6a7682' : null;
    const pr = prism(c, u0, v0, u1, v1, h, col, top ? { top } : {});
    const win = ty === 'tower' ? 'rgba(220,240,255,.55)' : ty === 'office' ? '#4f6a86' : ty === 'apartment' ? '#7d97ab' : '#5f7b92';
    const shopFloor = ty === 'mid' || ty === 'shop';
    const start = shopFloor ? 1 : 0;
    if (ty === 'tower') {
      windows(c, pr.D, pr.C, 2, b.floors, 1, win, { band: true, fh });
      windows(c, pr.C, pr.B, 2, b.floors, 1, 'rgba(200,225,245,.4)', { band: true, fh });
    } else {
      windows(c, pr.D, pr.C, 2 + start * fh, b.floors - start, ty === 'apartment' ? 3 : 4, win, { fh });
      windows(c, pr.C, pr.B, 2 + start * fh, b.floors - start, 3, shade(win.startsWith('#') ? win : '#5f7b92', -0.2), { fh });
    }
    if (ty === 'apartment') { // ベランダ
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 0.8;
      for (let f = 1; f < b.floors; f++) { const a = up(pr.D, 2 + f * fh), d = up(pr.C, 2 + f * fh); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1]); c.stroke(); }
    }
    if (shopFloor) { // 1階の店先と日よけ
      const aw = PAL.awning[(b.pal + b.v) % 6];
      poly(c, [up(pr.D, 2), up(pr.C, 2), up(pr.C, fh), up(pr.D, fh)], '#f3efe6');
      windows(c, pr.D, pr.C, 2, 1, 2, '#8fb3c9', { fh: fh - 1 });
      const a = up(lerp(pr.D, pr.C, 0.04), fh + 1), d = up(lerp(pr.D, pr.C, 0.96), fh + 1);
      poly(c, [a, d, [d[0] - 1.5, d[1] + 4], [a[0] - 1.5, a[1] + 4]], aw);
    }
    // 屋上
    if (ty === 'tower' || ty === 'office') {
      const cx = (u0 + u1) / 2, cy = (v0 + v1) / 2;
      if (b.v === 0 && ty === 'tower') { const p = up(P(cx, cy), h); c.strokeStyle = '#e9c46a'; c.lineWidth = 1; c.beginPath(); c.ellipse(p[0], p[1], 6, 3, 0, 0, 7); c.stroke(); c.fillStyle = '#e9c46a'; c.font = 'bold 5px sans-serif'; c.textAlign = 'center'; c.fillText('H', p[0], p[1] + 2); }
      else { const ph = h; c.save(); c.translate(0, -ph); prism(c, cx - 0.15, cy - 0.12, cx + 0.12, cy + 0.15, 4, '#9aa3ab'); c.restore(); }
    }
    return pr;
  }

  // ---------- 名所 ----------
  function drawLandmark(c, L) {
    const { x, y, w, d } = L; const u0 = x, v0 = y, u1 = x + w, v1 = y + d;
    let pr;
    switch (L.kind) {
      case 'station': {
        pr = prism(c, u0 + 0.1, v0 + 0.15, u1 - 0.1, v1 - 0.15, 16, '#e7e2d8');
        windows(c, pr.D, pr.C, 3, 1, 1, '#7fa6c0', { band: true, fh: 10 });
        // ガラスの大屋根
        const cyv = (v0 + v1) / 2;
        for (let k = 0; k <= 8; k++) { const a = up(P(u0 + 0.3 + k * (w - 0.6) / 8, cyv), 16), b = up(P(u0 + 0.3 + k * (w - 0.6) / 8, cyv), 24); c.strokeStyle = '#8796a3'; c.lineWidth = 1; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
        poly(c, [up(P(u0 + 0.3, v0 + 0.3), 22), up(P(u1 - 0.3, v0 + 0.3), 22), up(P(u1 - 0.3, v1 - 0.3), 22), up(P(u0 + 0.3, v1 - 0.3), 22)], 'rgba(170,210,230,.75)', 'rgba(60,90,110,.4)');
        const s = up(lerp(pr.D, pr.C, 0.5), 13); c.fillStyle = '#23395b'; c.fillRect(s[0] - 16, s[1] - 4, 32, 8); c.fillStyle = '#fff'; c.font = 'bold 6px sans-serif'; c.textAlign = 'center'; c.fillText('灯浦駅', s[0], s[1] + 2);
        pr.outline = [up(pr.A, 24), up(pr.B, 24), pr.B, pr.C, pr.D, up(pr.D, 24)];
        break;
      }
      case 'tower': {
        const cx = x + 0.5, cy = y + 0.5;
        pr = prism(c, cx - 0.3, cy - 0.3, cx + 0.3, cy + 0.3, 6, '#cfc8ba');
        for (let k = 0; k < 9; k++) { const r = 0.2 - k * 0.012; c.save(); c.translate(0, -(6 + k * 12)); prism(c, cx - r, cy - r, cx + r, cy + r, 12, k % 2 ? '#f4f1ea' : '#c8423a'); c.restore(); }
        c.save(); c.translate(0, -114); prism(c, cx - 0.16, cy - 0.16, cx + 0.16, cy + 0.16, 10, '#ffe08a', { left: '#ffd25e', right: '#f5c04a', top: '#2e3a46' }); c.restore();
        const p = up(P(cx, cy), 128); c.fillStyle = '#2e3a46'; c.beginPath(); c.moveTo(p[0], p[1] - 8); c.lineTo(p[0] - 5, p[1] + 2); c.lineTo(p[0] + 5, p[1] + 2); c.fill();
        pr.outline = [[p[0] - 8, p[1] - 10], [p[0] + 8, p[1] - 10], pr.B, pr.C, pr.D];
        break;
      }
      case 'cityhall': {
        pr = prism(c, u0 + 0.1, v0 + 0.1, u1 - 0.1, v1 - 0.1, 30, '#e2d6bd');
        windows(c, pr.D, pr.C, 2, 4, 6, '#5f7b92', { fh: 7 }); windows(c, pr.C, pr.B, 2, 4, 6, '#4b6478', { fh: 7 });
        const cx = (u0 + u1) / 2, cy = (v0 + v1) / 2;
        c.save(); c.translate(0, -30); const t2 = prism(c, cx - 0.3, cy - 0.3, cx + 0.3, cy + 0.3, 20, '#d6c8aa'); c.restore();
        const cl = up(lerp(t2.D, t2.C, 0.5), 30 + 12); c.fillStyle = '#fff'; c.beginPath(); c.arc(cl[0], cl[1], 3.5, 0, 7); c.fill(); c.strokeStyle = '#333'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(cl[0], cl[1]); c.lineTo(cl[0], cl[1] - 2.5); c.moveTo(cl[0], cl[1]); c.lineTo(cl[0] + 2, cl[1]); c.stroke();
        const fp = up(P(u1 - 0.2, v1 - 0.2), 0); c.strokeStyle = '#777'; c.beginPath(); c.moveTo(fp[0], fp[1]); c.lineTo(fp[0], fp[1] - 26); c.stroke(); c.fillStyle = '#fff'; c.fillRect(fp[0], fp[1] - 26, 8, 5); c.fillStyle = '#c8423a'; c.beginPath(); c.arc(fp[0] + 4, fp[1] - 23.5, 1.5, 0, 7); c.fill();
        pr.outline = [up(pr.A, 50), up(pr.B, 50), pr.B, pr.C, pr.D, up(pr.D, 50)];
        break;
      }
      case 'museum': {
        pr = prism(c, u0 + 0.1, v0 + 0.15, u1 - 0.1, v1 - 0.1, 18, '#efe9dc');
        c.fillStyle = '#fbf8f0';
        for (let k = 0; k < 7; k++) { const a = lerp(pr.D, pr.C, 0.08 + k * 0.14); c.fillRect(a[0] - 1, a[1] - 16, 2, 16); }
        poly(c, [up(pr.D, 18), up(pr.C, 18), up(lerp(pr.D, pr.C, 0.5), 26)], '#e2d9c6', 'rgba(0,0,0,.2)');
        pr.outline = [up(pr.A, 26), up(pr.B, 26), pr.B, pr.C, pr.D, up(pr.D, 26)];
        break;
      }
      case 'univ': {
        pr = prism(c, u0 + 0.1, v0 + 0.1, u1 - 0.1, v1 - 0.1, 22, '#b5654d');
        windows(c, pr.D, pr.C, 2, 3, 6, '#f1e6d2', { fh: 7 }); windows(c, pr.C, pr.B, 2, 3, 6, '#dccfb8', { fh: 7 });
        const cx = u0 + 0.5, cy = v1 - 0.6; c.save(); c.translate(0, -22); const t2 = prism(c, cx - 0.22, cy - 0.22, cx + 0.22, cy + 0.22, 22, '#a85a44'); c.restore();
        const tp = up(P(cx, cy), 44); c.fillStyle = '#3f5a4a'; c.beginPath(); c.moveTo(tp[0], tp[1] - 10); c.lineTo(tp[0] - 8, tp[1] + 1); c.lineTo(tp[0] + 8, tp[1] + 1); c.fill();
        const cl = up(lerp(t2.D, t2.C, 0.5), 22 + 14); c.fillStyle = '#fff'; c.beginPath(); c.arc(cl[0], cl[1], 3, 0, 7); c.fill();
        pr.outline = [up(pr.A, 56), up(pr.B, 30), pr.B, pr.C, pr.D, up(pr.D, 30)];
        break;
      }
      case 'arcade': {
        pr = prism(c, u0 + 0.05, v0 + 0.15, u1 - 0.05, v1 - 0.15, 8, '#f0e4cc');
        for (let k = 0; k < 8; k++) { const a = lerp(pr.D, pr.C, 0.03 + k * 0.12); c.fillStyle = PAL.awning[k % 6]; c.fillRect(a[0] - 3, a[1] - 7, 6, 3); }
        const cyv = (v0 + v1) / 2;
        c.fillStyle = 'rgba(200,225,235,.8)'; c.strokeStyle = 'rgba(80,100,120,.5)'; c.lineWidth = 0.8;
        c.beginPath(); const a = up(P(u0 + 0.05, cyv), 8), b = up(P(u1 - 0.05, cyv), 8);
        c.moveTo(...up(P(u0 + 0.05, v0 + 0.15), 8)); c.lineTo(...up(P(u1 - 0.05, v0 + 0.15), 8)); c.quadraticCurveTo(b[0] + 6, b[1] - 9, ...up(P(u1 - 0.05, v1 - 0.15), 8)); c.lineTo(...up(P(u0 + 0.05, v1 - 0.15), 8)); c.quadraticCurveTo(a[0] - 6, a[1] - 9, ...up(P(u0 + 0.05, v0 + 0.15), 8)); c.fill(); c.stroke();
        const s = up(P(u0 + 0.1, cyv), 14); c.fillStyle = '#d1495b'; c.fillRect(s[0] - 14, s[1] - 4, 28, 7); c.fillStyle = '#fff'; c.font = 'bold 5px sans-serif'; c.textAlign = 'center'; c.fillText('桜台商店街', s[0], s[1] + 1.5);
        pr.outline = [up(pr.A, 16), up(pr.B, 16), pr.B, pr.C, pr.D, up(pr.D, 16)];
        break;
      }
      case 'stadium': {
        const cc = P(x + 1, y + 1);
        c.fillStyle = '#d7d2c8'; c.beginPath(); c.ellipse(cc[0], cc[1] - 6, 44, 22, 0, 0, 7); c.fill();
        c.fillStyle = '#b8b2a6'; c.beginPath(); c.ellipse(cc[0], cc[1], 44, 22, 0, 0, Math.PI); c.fill();
        c.fillStyle = '#6aa84f'; c.beginPath(); c.ellipse(cc[0], cc[1] - 6, 32, 15, 0, 0, 7); c.fill();
        c.fillStyle = '#c99a62'; c.beginPath(); c.moveTo(cc[0], cc[1] + 4); c.lineTo(cc[0] - 12, cc[1] - 4); c.lineTo(cc[0], cc[1] - 12); c.lineTo(cc[0] + 12, cc[1] - 4); c.fill();
        c.strokeStyle = '#999'; c.lineWidth = 0.8; for (const dx of [-38, 38]) { c.beginPath(); c.moveTo(cc[0] + dx, cc[1] - 6); c.lineTo(cc[0] + dx, cc[1] - 30); c.stroke(); c.fillStyle = '#fff6c8'; c.fillRect(cc[0] + dx - 3, cc[1] - 33, 6, 3); }
        pr = { outline: [[cc[0] - 44, cc[1] - 33], [cc[0] + 44, cc[1] - 33], [cc[0] + 44, cc[1] + 22], [cc[0] - 44, cc[1] + 22]] };
        break;
      }
      case 'small': {
        pr = prism(c, u0 + 0.2, v0 + 0.2, u1 - 0.2, v1 - 0.2, 11, '#f5e9d2');
        windows(c, pr.D, pr.C, 1, 1, 2, '#8fb3c9', { fh: 8 });
        const a = up(lerp(pr.D, pr.C, 0.05), 9), d = up(lerp(pr.D, pr.C, 0.95), 9); poly(c, [a, d, [d[0] - 1.5, d[1] + 4], [a[0] - 1.5, a[1] + 4]], '#f28c28');
        poly(c, [up(pr.A, 11), up(pr.B, 11), up(pr.C, 11), up(pr.D, 11)], '#c8734a');
        break;
      }
      case 'park': {
        const cc = P(x + w / 2, y + d / 2);
        c.fillStyle = '#5c9ec4'; c.beginPath(); c.ellipse(cc[0] + 6, cc[1] + 2, 40, 18, 0, 0, 7); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.beginPath(); c.ellipse(cc[0] + 6, cc[1] + 2, 40, 18, 0, 0, 7); c.stroke();
        c.strokeStyle = '#d9cfb8'; c.lineWidth = 3; c.beginPath(); const a = P(x, y + d / 2), b = P(x + w, y + d / 2); c.moveTo(a[0], a[1]); c.quadraticCurveTo(cc[0] - 30, cc[1] + 20, b[0], b[1]); c.stroke();
        pr = { outline: quad(u0, v0, u1, v1) };
        break;
      }
      default: pr = prism(c, u0 + 0.1, v0 + 0.1, u1 - 0.1, v1 - 0.1, 14, '#ddd');
    }
    return pr;
  }

  // ---------- 下書きを作る ----------
  function build(seed) {
    city = NA.citygen.build(seed); N = city.N; OX = N * TW / 2; W = N * TW; H = TOP + N * TH + 10;
    const dpr = window.devicePixelRatio || 1; CS = Math.min(2, Math.max(1.25, dpr));
    if (W * H * CS * CS > 30e6) CS = Math.sqrt(30e6 / (W * H));
    ground = document.createElement('canvas'); ground.width = W * CS; ground.height = H * CS;
    objects = document.createElement('canvas'); objects.width = W * CS; objects.height = H * CS;
    const g = ground.getContext('2d'); g.scale(CS, CS);
    g.fillStyle = '#2f6a8f'; g.fillRect(0, 0, W, H);
    for (const t of city.tiles) drawGround(g, t);
    // 岸壁
    g.strokeStyle = '#e7e1d4'; g.lineWidth = 2;
    for (const t of city.tiles) if (t.kind === 'water' && t.x + t.y === NA.CITY.BAY) { const a = P(t.x, t.y), b = P(t.x + 1, t.y); const d = P(t.x, t.y + 1); g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(a[0], a[1]); g.lineTo(d[0], d[1]); g.stroke(); }

    const o = objects.getContext('2d'); o.scale(CS, CS);
    const list = [];
    for (const t of city.tiles) {
      if (t.kind === 'lot' && t.b) list.push({ depth: t.x + t.y + 1, x: t.x, tile: t.i, draw: c => drawBuilding(c, t) });
      else if (t.kind === 'park' && !t.lid) list.push({ depth: t.x + t.y + 1, x: t.x, tile: null, draw: c => { const n = t.plaza ? 1 : 2 + (hash(t.i, 7) * 2 | 0); for (let k = 0; k < n; k++) tree(c, ...P(t.x + 0.2 + hash(t.i, k * 2) * 0.6, t.y + 0.2 + hash(t.i, k * 2 + 1) * 0.6), 0.75 + hash(t.i, k) * 0.3, ['#5f9a4a', '#6fae57', '#4f8a3f'][k % 3]); } });
      else if (t.kind === 'field' && hash(t.i, 9) < 0.15) list.push({ depth: t.x + t.y + 1, x: t.x, tile: null, draw: c => tree(c, ...P(t.x + 0.8, t.y + 0.8), 0.9, '#5f9a4a') });
    }
    for (const L of city.landmarks) {
      list.push({ depth: L.x + L.y + (L.w + L.d) / 2, x: L.x, lid: L.id, draw: c => drawLandmark(c, L) });
      if (L.kind === 'park') for (const ti of L.tiles) { const t = city.tiles[ti]; if (hash(ti, 5) < 0.5 && Math.abs(t.x - (L.x + L.w / 2)) + Math.abs(t.y - (L.y + L.d / 2)) > 2.2) list.push({ depth: t.x + t.y + 1, x: t.x, tile: null, draw: c => tree(c, ...P(t.x + 0.5, t.y + 0.5), 1.1, '#4f8a3f') }); }
    }
    list.sort((a, b) => a.depth - b.depth || a.x - b.x);
    objs = [];
    for (const it of list) { const pr = it.draw(o); if (pr && pr.outline && (it.tile != null || it.lid)) objs.push({ tile: it.tile, lid: it.lid, outline: pr.outline, top: pr.outline.reduce((m, p) => Math.min(m, p[1]), 1e9) }); }
    // 車
    const D = NA.CITY; cars = [];
    const lines = [];
    for (let k = 3; k < N; k += D.ROAD_EVERY) { lines.push({ dir: 'u', c: k + 0.5 }); lines.push({ dir: 'v', c: k + 0.5 }); }
    for (let k = 0; k < 46; k++) { const L = lines[k % lines.length]; cars.push({ dir: L.dir, c: L.c + (k % 2 ? 0.2 : -0.2), t: hash(k, 1) * N, sp: (0.6 + hash(k, 2) * 0.8) * (k % 2 ? 1 : -1), col: ['#e9ecef', '#d1495b', '#2a3d5c', '#f4d35e', '#6c757d', '#3d7ea6', '#ffffff'][k % 7] }); }
    objsByTile = {}; for (const ob of objs) if (ob.tile != null) objsByTile[ob.tile] = ob;
  }
  let objsByTile = {};
  function lmTop(L) { const ob = objs.find(o => o.lid === L.id); return ob ? ob.top : P(L.x + L.w / 2, L.y + L.d / 2)[1] - 20; }

  // ---------- 毎フレーム ----------
  function frame(now) {
    if (!cv || !document.body.contains(cv)) { running = false; return; }
    requestAnimationFrame(frame);
    if (now - lastT < 33) return;
    const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
    for (const car of cars) { car.t += car.sp * dt; if (car.t > N) car.t = 0; if (car.t < 0) car.t = N; }
    train.t += dt * 3.2; if (train.t > N + 30) train.t = -8;
    draw(now);
  }

  function draw(now) {
    const c = ctx; const { w, h, dpr } = view; const z = cam.z;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#2f6a8f'; c.fillRect(0, 0, cv.width, cv.height);
    // 見えている範囲だけ写す
    const sx = cam.x, sy = cam.y, sw = w / z, sh = h / z;
    const cx0 = Math.max(0, sx), cy0 = Math.max(0, sy), cx1 = Math.min(W, sx + sw), cy1 = Math.min(H, sy + sh);
    const blit = img => { if (cx1 > cx0 && cy1 > cy0) c.drawImage(img, cx0 * CS, cy0 * CS, (cx1 - cx0) * CS, (cy1 - cy0) * CS, (cx0 - sx) * z * dpr, (cy0 - sy) * z * dpr, (cx1 - cx0) * z * dpr, (cy1 - cy0) * z * dpr); };
    blit(ground);
    c.setTransform(z * dpr, 0, 0, z * dpr, -sx * z * dpr, -sy * z * dpr);
    // 色分け
    if (layer !== 'normal' && st) {
      for (const t of city.tiles) {
        if (t.kind !== 'lot' && t.kind !== 'park' && t.kind !== 'field') continue;
        let col;
        if (layer === 'district') col = NA.CITY.DISTRICTS[t.d].color;
        else { if (!t.store) continue; const v = (t.lm - 0.86) / 0.44; col = `hsl(${(1 - v) * 220},75%,50%)`; }
        c.globalAlpha = 0.38; poly(c, quad(t.x, t.y, t.x + 1, t.y + 1), col); c.globalAlpha = 1;
      }
    }
    // 車と電車
    for (const car of cars) {
      const tt = car.dir === 'u' ? [car.t, car.c] : [car.c, car.t];
      if (tt[0] + tt[1] >= NA.CITY.BAY - 0.5 || (car.dir === 'v' && Math.abs(tt[1] - NA.CITY.RAIL_Y - 0.5) < 0.6)) continue;
      const L = 0.16, Wd = 0.07;
      if (car.dir === 'u') prism(c, tt[0] - L, tt[1] - Wd, tt[0] + L, tt[1] + Wd, 3, car.col); else prism(c, tt[0] - Wd, tt[1] - L, tt[0] + Wd, tt[1] + L, 3, car.col);
    }
    const ry = NA.CITY.RAIL_Y + 0.5;
    for (let k = 0; k < 4; k++) { const u = train.t - k * 1.05; if (u < 0 || u > N - 1 || u + ry >= NA.CITY.BAY - 1) continue; const pr = prism(c, u, ry - 0.2, u + 1, ry + 0.2, 7, '#eef1f4'); poly(c, [up(pr.D, 3), up(pr.C, 3), up(pr.C, 4.5), up(pr.D, 4.5)], '#2a9d8f'); }
    // 建物
    c.setTransform(1, 0, 0, 1, 0, 0); blit(objects);
    c.setTransform(z * dpr, 0, 0, z * dpr, -sx * z * dpr, -sy * z * dpr);
    if (!st) return;
    // 自社・競合の店先
    for (const m of st.markers) {
      const ob = objsByTile[m.lot]; if (!ob) continue;
      const t = city.tiles[m.lot]; const ins = 0.1;
      const a = P(t.x + ins, t.y + 1 - ins), b = P(t.x + 1 - ins, t.y + 1 - ins), e = P(t.x + 1 - ins, t.y + ins);
      const hh = t.b.type === 'house' ? 3 : 4;
      c.globalAlpha = m.kind === 'own' ? 0.95 : 0.85;
      poly(c, [up(a, 1), up(b, 1), up(b, 1 + hh), up(a, 1 + hh)], m.color);
      poly(c, [up(b, 1), up(e, 1), up(e, 1 + hh), up(b, 1 + hh)], shade(m.color.length === 7 ? m.color : '#888888', -0.25));
      c.globalAlpha = 1;
    }
    // 選択中
    if (sel != null && sel.tile != null) {
      const t = city.tiles[sel.tile]; const pulse = 0.5 + 0.5 * Math.sin(now / 250);
      c.lineWidth = 2 / z; c.strokeStyle = `rgba(255,214,90,${0.6 + pulse * 0.4})`;
      poly(c, quad(t.x, t.y, t.x + 1, t.y + 1), 'rgba(255,214,90,.25)'); c.stroke();
      const ob = objsByTile[sel.tile]; if (ob) { c.beginPath(); ob.outline.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.stroke(); }
    }
    // ピン（画面上で一定の大きさ）
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    pinRects = [];
    const toS = (wx, wy) => [(wx - sx) * z, (wy - sy) * z];
    const showRivals = z >= 0.55 || st.markers.length < 60;
    const ordered = st.markers.slice().sort((a, b) => (a.kind === 'own' || a.kind === 'honor') - (b.kind === 'own' || b.kind === 'honor'));
    for (const m of ordered) {
      if (m.kind === 'rival' && !showRivals) continue;
      const t = city.tiles[m.lot]; const ob = objsByTile[m.lot];
      const top = ob ? ob.top : P(t.x + 0.5, t.y + 0.5)[1];
      const [px, py] = toS(P(t.x + 0.5, t.y + 0.5)[0], top);
      if (px < -30 || py < -40 || px > w + 30 || py > h + 60) continue;
      const big = m.kind === 'own' || m.kind === 'home' || m.kind === 'honor'; const r = m.kind === 'honor' ? 14 : big ? 13 : 9;
      const by = py - 6 - r;
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(px, py - 2, r * 0.5, r * 0.18, 0, 0, 7); c.fill();
      c.fillStyle = m.color; c.strokeStyle = m.kind === 'honor' ? '#ffd65a' : '#fff'; c.lineWidth = m.kind === 'honor' ? 3 : big ? 2 : 1.4;
      c.beginPath(); c.moveTo(px, py - 3); c.lineTo(px - r * 0.45, by + r * 0.6); c.lineTo(px + r * 0.45, by + r * 0.6); c.closePath(); c.fill();
      roundRect(c, px - r, by - r, r * 2, r * 2, big ? 6 : 4); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.font = `800 ${big ? 13 : 9}px "Noto Sans JP",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(m.mark, px, by + 0.5);
      if (sel && sel.tile === m.lot) { c.strokeStyle = '#ffd65a'; c.lineWidth = 2.5; roundRect(c, px - r - 3, by - r - 3, r * 2 + 6, r * 2 + 6, 8); c.stroke(); }
      pinRects.push({ x: px - r, y: by - r, w: r * 2, h: r * 2 + 10, tile: m.lot });
    }
    // 名所の名前
    if (z >= 0.6) {
      c.font = '700 11px "Noto Sans JP",sans-serif'; c.textBaseline = 'middle';
      for (const L of city.landmarks) {
        const [px, py] = toS(P(L.x + L.w / 2, L.y + L.d / 2)[0], lmTop(L) - 4);
        if (px < -60 || py < -20 || px > w + 60 || py > h + 20) continue;
        const tw = c.measureText(L.name).width + 12;
        c.fillStyle = 'rgba(20,30,45,.78)'; roundRect(c, px - tw / 2, py - 18, tw, 18, 9); c.fill();
        c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(L.name, px, py - 9);
        pinRects.push({ x: px - tw / 2, y: py - 18, w: tw, h: 18, lid: L.id });
      }
    }
    // 地区の名前（引いたとき）
    if (z < 0.75) {
      c.font = '800 15px "Noto Sans JP",sans-serif'; c.textAlign = 'center';
      for (const [k, pos] of Object.entries({ downtown: [32, 8], station: [19, 21], residential: [8, 9], suburb: [12, 32] })) {
        const [px, py] = toS(...P(pos[0], pos[1]));
        c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.55)'; c.strokeText(NA.CITY.DISTRICTS[k].name, px, py); c.fillStyle = '#fff'; c.fillText(NA.CITY.DISTRICTS[k].name, px, py);
      }
    }
  }
  let pinRects = [];
  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  // ---------- 当たり判定 ----------
  function inPoly(px, py, pts) { let inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside; } return inside; }
  function pickAt(mx, my) {
    for (let k = pinRects.length - 1; k >= 0; k--) { const r = pinRects[k]; if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) return r.lid ? { lid: r.lid } : { tile: r.tile }; }
    const wx = cam.x + mx / cam.z, wy = cam.y + my / cam.z;
    for (let k = objs.length - 1; k >= 0; k--) { const ob = objs[k]; if (inPoly(wx, wy, ob.outline)) return ob.lid ? { lid: ob.lid } : { tile: ob.tile }; }
    const [u, v] = toUV(wx, wy); const x = Math.floor(u), y = Math.floor(v);
    if (x < 0 || y < 0 || x >= N || y >= N) return null;
    const t = city.tiles[y * N + x];
    if (t.lid) return { lid: t.lid };
    return { tile: t.i };
  }

  // ---------- カメラ ----------
  function clampCam() {
    const zMin = Math.max(0.3, Math.min(view.w / W, view.h / H) * 0.9);
    cam.z = Math.max(zMin, Math.min(2.6, cam.z));
    const vw = view.w / cam.z, vh = view.h / cam.z;
    cam.x = vw >= W ? (W - vw) / 2 : Math.max(-40, Math.min(W - vw + 40, cam.x));
    cam.y = vh >= H ? (H - vh) / 2 : Math.max(0, Math.min(H - vh + 30, cam.y));
  }
  function zoomAt(f, mx, my) { const wx = cam.x + mx / cam.z, wy = cam.y + my / cam.z; cam.z *= f; clampCam(); cam.x = wx - mx / cam.z; cam.y = wy - my / cam.z; clampCam(); }
  function centerOn(tile, z) {
    const t = city.tiles[tile]; const [wx, wy] = P(t.x + 0.5, t.y + 0.5);
    if (z) cam.z = z; cam.x = wx - view.w / cam.z / 2; cam.y = wy - 30 - view.h / cam.z / 2; clampCam();
  }

  function resize() {
    if (!cv || !host) return;
    const r = host.getBoundingClientRect(); const dpr = Math.min(2, window.devicePixelRatio || 1);
    view = { w: Math.max(50, r.width), h: Math.max(50, r.height), dpr };
    cv.width = view.w * dpr; cv.height = view.h * dpr; cv.style.width = view.w + 'px'; cv.style.height = view.h + 'px';
    if (needFit && st && st.focus != null) { centerOn(st.focus, view.w < 640 ? 0.95 : 1.15); needFit = false; }
    clampCam(); draw(performance.now());
  }

  function bindInput() {
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.offsetX, y: e.offsetY }); drag = { moved: 0, x: e.offsetX, y: e.offsetY, pinch: ptrs.size > 1 ? pinchDist() : 0 }; });
    cv.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId) || !drag) return;
      const p = ptrs.get(e.pointerId); const dx = e.offsetX - p.x, dy = e.offsetY - p.y; p.x = e.offsetX; p.y = e.offsetY;
      if (ptrs.size >= 2) { const d = pinchDist(); if (drag.pinch) { const [mx, my] = pinchMid(); zoomAt(d / drag.pinch, mx, my); } drag.pinch = d; drag.moved = 99; }
      else { cam.x -= dx / cam.z; cam.y -= dy / cam.z; drag.moved += Math.abs(dx) + Math.abs(dy); clampCam(); }
    });
    const end = e => {
      if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId);
      if (drag && drag.moved < 8 && ptrs.size === 0 && e.type === 'pointerup') { const hit = pickAt(e.offsetX, e.offsetY); if (onSelect) onSelect(hit); }
      if (ptrs.size === 0) drag = null;
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * 0.0015), e.offsetX, e.offsetY); }, { passive: false });
  }
  const pinchDist = () => { const a = [...ptrs.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
  const pinchMid = () => { const a = [...ptrs.values()]; return [(a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2]; };

  // ---------- 外から呼ぶ ----------
  function mount(el, state, selected, cb) {
    host = el; onSelect = cb; sel = selected; st = state;
    if (!city || city.seed !== state.seed) { build(state.seed); needFit = true; }
    if (!cv) { cv = document.createElement('canvas'); cv.className = 'citycanvas'; ctx = cv.getContext('2d'); bindInput(); }
    host.prepend(cv);
    if (ro) ro.disconnect(); ro = new ResizeObserver(resize); ro.observe(host);
    resize();
    if (!running) { running = true; lastT = performance.now(); requestAnimationFrame(frame); }
  }
  function zoom(f) { zoomAt(f, view.w / 2, view.h / 2); }
  function setLayer(l) { layer = l; }
  function focus(tile) { centerOn(tile, Math.max(cam.z, 1.1)); }
  function refit() { needFit = true; }

  return { mount, zoom, setLayer, focus, refit, get layer() { return layer; } };
})();
