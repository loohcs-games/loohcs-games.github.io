'use strict';
// ===== 色の道具 =====
function hexRGB(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
function sh(hex, k, a) {
  const c = hexRGB(hex);
  const r = clamp(Math.round(c[0] * k), 0, 255), g = clamp(Math.round(c[1] * k), 0, 255), b = clamp(Math.round(c[2] * k), 0, 255);
  return a === undefined ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`;
}
const LIGHT = [-0.82, 0.57];
function faceK(nu, nv) { return 0.6 + 0.42 * Math.max(0, nu * LIGHT[0] + nv * LIGHT[1]); }
const K_TOP = 1.08, K_S = faceK(0, 1), K_E = faceK(1, 0);

// ===== テクスチャ =====
const TPX = 48, TEXN = 8;          // 1タイル48px、8タイルで一周
const TEX = {}, PAT = {};
function makeTex(name, fn, size = TPX * TEXN) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); const id = g.createImageData(size, size); const d = id.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const col = fn(x / size, y / size, x, y); const i = (y * size + x) * 4;
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = col[3] === undefined ? 255 : col[3];
  }
  g.putImageData(id, 0, 0); TEX[name] = c; return c;
}
function mix3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function scl(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }

function buildTextures() {
  const P = TEXN;
  makeTex('sand', (x, y) => {
    const n1 = fbm(x * P, y * P, 1, 4, P), n2 = fbm(x * P * 4, y * P * 4, 2, 2, P * 4);
    const rip = Math.sin(Math.PI * 2 * (11 * x + 4 * y) + n1 * 7);
    let c = mix3([214, 176, 118], [232, 200, 146], n1);
    c = scl(c, 0.93 + n2 * 0.12 + (rip > 0.75 ? -0.05 : rip < -0.85 ? 0.04 : 0));
    const sp = hash2(Math.floor(x * 384), Math.floor(y * 384), 3);
    if (sp > 0.985) c = scl(c, 0.72); else if (sp < 0.01) c = scl(c, 1.08);
    return c;
  });
  makeTex('plateau', (x, y) => {
    const n1 = fbm(x * P, y * P, 4, 4, P), n2 = fbm(x * P * 3, y * P * 3, 5, 3, P * 3);
    let c = mix3([190, 166, 124], [214, 192, 150], n1);
    const crack = Math.abs(fbm(x * P * 2, y * P * 2, 6, 3, P * 2) - 0.5);
    if (crack < 0.012) c = scl(c, 0.78);
    c = scl(c, 0.92 + n2 * 0.14);
    const sp = hash2(Math.floor(x * 384), Math.floor(y * 384), 7);
    if (sp > 0.975) c = scl(c, 0.68); else if (sp > 0.955) c = scl(c, 1.1);
    return c;
  });
  makeTex('bedrock', (x, y) => {
    const n1 = fbm(x * P, y * P, 8, 4, P);
    const strata = Math.sin(Math.PI * 2 * (P * 2 * y + 0.5 * x * P) + n1 * 3);
    let c = mix3([216, 203, 172], [234, 224, 198], n1);
    if (strata > 0.96) c = scl(c, 0.94);
    const blk = fbm(x * P * 6, y * P * 6, 9, 2, P * 6); c = scl(c, 0.96 + blk * 0.08);
    const crack = Math.abs(fbm(x * P * 2, y * P * 2, 10, 3, P * 2) - 0.5);
    if (crack < 0.01) c = scl(c, 0.75);
    const sp = hash2(Math.floor(x * 384), Math.floor(y * 384), 11);
    if (sp > 0.98) c = scl(c, 0.8);
    return c;
  });
  makeTex('silt', (x, y) => {
    const n1 = fbm(x * P, y * P, 12, 4, P), n2 = fbm(x * P * 4, y * P * 4, 13, 2, P * 4);
    let c = mix3([74, 56, 40], [104, 80, 56], n1);
    const crack = Math.abs(fbm(x * P * 3, y * P * 3, 14, 2, P * 3) - 0.5);
    if (crack < 0.02) c = scl(c, 0.7);
    const g = fbm(x * P * 1.5, y * P * 1.5, 15, 3, P * 1.5);
    if (g > 0.6) c = mix3(c, [84 + n2 * 30, 104 + n2 * 30, 44], clamp((g - 0.6) * 5, 0, 0.85));
    return scl(c, 0.92 + n2 * 0.14);
  });
  makeTex('east', (x, y) => {
    const n1 = fbm(x * P, y * P, 16, 4, P), n2 = fbm(x * P * 4, y * P * 4, 17, 2, P * 4);
    let c = mix3([70, 86, 40], [108, 120, 58], n1);
    if (fbm(x * P * 2, y * P * 2, 18, 2, P * 2) < 0.4) c = mix3(c, [96, 76, 52], 0.7);
    return scl(c, 0.9 + n2 * 0.18);
  });
  makeTex('waves', (x, y) => {
    const n1 = fbm(x * P, y * P, 19, 3, P);
    const w1 = Math.pow(Math.max(0, Math.sin(Math.PI * 2 * (2 * x + 13 * y) + n1 * 9)), 16);
    const w2 = Math.pow(Math.max(0, Math.sin(Math.PI * 2 * (-3 * x + 17 * y) + n1 * 11)), 22);
    const a = clamp((w1 * 0.55 + w2 * 0.45) * 255 * 0.55, 0, 255);
    return [220, 236, 240, a];
  });
  makeTex('waterbase', (x, y) => {
    const n1 = fbm(x * P, y * P, 20, 4, P);
    return mix3([40, 92, 104], [58, 112, 118], n1);
  });
  // 畑（v方向に畝）
  const furrow = (y) => Math.sin(Math.PI * 2 * 24 * y);
  makeTex('f_mud', (x, y) => {
    const n = fbm(x * P, y * P, 21, 3, P); const f = furrow(y);
    let c = mix3([58, 44, 32], [80, 62, 44], n); c = scl(c, f > 0.6 ? 1.12 : 1);
    if (hash2(Math.floor(x * 384), Math.floor(y * 384), 22) > 0.99) c = [140, 150, 160];
    return c;
  });
  makeTex('f_soil', (x, y) => {
    const n = fbm(x * P, y * P, 23, 3, P); const f = furrow(y);
    let c = mix3([88, 66, 46], [112, 86, 60], n); c = scl(c, f > 0.3 ? 1.15 : f < -0.6 ? 0.8 : 1);
    return c;
  });
  makeTex('f_sprout', (x, y, px, py) => {
    const n = fbm(x * P, y * P, 24, 3, P); const f = furrow(y);
    let c = mix3([88, 66, 46], [108, 84, 58], n); c = scl(c, f < -0.6 ? 0.82 : 1);
    if (f > 0.5 && hash2(px, py, 25) > 0.55) c = mix3([92, 150, 54], [130, 180, 70], hash2(px, py, 26));
    return c;
  });
  makeTex('f_green', (x, y, px, py) => {
    const n = fbm(x * P * 2, y * P * 2, 27, 3, P * 2); const f = furrow(y);
    let c = mix3([58, 112, 34], [104, 152, 52], n);
    c = scl(c, (f < -0.7 ? 0.7 : 1) * (0.88 + hash2(px, py, 28) * 0.24));
    return c;
  });
  makeTex('f_ripe', (x, y, px, py) => {
    const n = fbm(x * P * 2, y * P * 2, 29, 3, P * 2); const f = furrow(y);
    let c = mix3([186, 148, 64], [226, 192, 102], n);
    c = scl(c, (f < -0.7 ? 0.72 : 1) * (0.86 + hash2(px, py, 30) * 0.26));
    return c;
  });
  makeTex('f_stubble', (x, y, px, py) => {
    const n = fbm(x * P, y * P, 31, 3, P);
    let c = mix3([150, 122, 80], [182, 152, 104], n);
    if (hash2(px, py, 32) > 0.8) c = scl(c, 1.18);
    if (hash2(px, py, 33) < 0.05) c = scl(c, 0.7);
    return c;
  });
  makeTex('leveled', (x, y) => {
    const n = fbm(x * P, y * P, 34, 3, P);
    return mix3([226, 214, 184], [240, 230, 206], n);
  });
  for (const k in TEX) PAT[k] = null;
  // 広域ノイズ（地図全体）
  const M = 2, mc = document.createElement('canvas'); mc.width = (WU1 - WU0) * M; mc.height = (WV1 - WV0) * M;
  const mg = mc.getContext('2d'), mid = mg.createImageData(mc.width, mc.height);
  for (let y = 0; y < mc.height; y++) for (let x = 0; x < mc.width; x++) {
    const n = fbm((x / M + WU0) * 0.09 + 50, (y / M + WV0) * 0.09 + 50, 40, 4), i = (y * mc.width + x) * 4;
    const v = 128 + (n - 0.5) * 120;
    mid.data[i] = v + 6; mid.data[i + 1] = v; mid.data[i + 2] = v - 8; mid.data[i + 3] = 255;
  }
  mg.putImageData(mid, 0, 0); TEX.macro = mc;
}
function pat(ctx, name) {
  if (!PAT[name]) {
    PAT[name] = ctx.createPattern(TEX[name], 'repeat');
    PAT[name].setTransform(new DOMMatrix([1 / TPX, 0, 0, 1 / TPX, 0, 0]));
  }
  return PAT[name];
}

// ===== スプライトの道具 =====
function makeSprite(w, h, maxZ, draw, extraW = 0) {
  const S = 2;
  const cw = Math.ceil((w + h) * TW / 2 * S + extraW * 2 * S) + 8;
  const ch = Math.ceil(((w + h) * TH / 2 + maxZ * ZS) * S) + 8;
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const g = c.getContext('2d');
  const ox = h * TW / 2 * S + 4 + extraW * S, oy = maxZ * ZS * S + 4;
  const P = (u, v, z = 0) => [ox + (u - v) * TW / 2 * S, oy + ((u + v) * TH / 2 - z * ZS) * S];
  g.lineJoin = 'round'; g.lineCap = 'round';
  draw(g, P, S);
  return { c, ox, oy, S, w, h };
}
function path(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
function poly(g, pts, fill, stroke, lw = 1) {
  path(g, pts); if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
function rect3(P, u0, v0, u1, v1, z) { return [P(u0, v0, z), P(u1, v0, z), P(u1, v1, z), P(u0, v1, z)]; }

// 箱（上・南・東の3面）。tex: 'brick' | 'stone' | 'reed' | null
function box(g, P, S, u0, v0, u1, v1, z0, z1, col, o = {}) {
  const top = o.top || col;
  const south = [P(u0, v1, z0), P(u1, v1, z0), P(u1, v1, z1), P(u0, v1, z1)];
  const east = [P(u1, v0, z0), P(u1, v1, z0), P(u1, v1, z1), P(u1, v0, z1)];
  poly(g, south, sh(col, K_S * (o.kS || 1)));
  if (o.tex) faceTex(g, P, S, o.tex, south, [u0, v1], [u1, v1], z0, z1, col);
  poly(g, east, sh(col, K_E * (o.kE || 1)));
  if (o.tex) faceTex(g, P, S, o.tex, east, [u1, v0], [u1, v1], z0, z1, col);
  if (!o.noTop) {
    poly(g, rect3(P, u0, v0, u1, v1, z1), sh(top, K_TOP));
    if (o.topTex) topTex(g, P, S, o.topTex, u0, v0, u1, v1, z1, top);
  }
  if (o.edge !== false) {
    g.strokeStyle = 'rgba(40,25,10,0.35)'; g.lineWidth = 0.7 * S;
    g.beginPath(); const a = P(u1, v1, z0), b = P(u1, v1, z1); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    g.strokeStyle = 'rgba(255,245,220,0.25)';
    g.beginPath(); const c1 = P(u0, v1, z1), c2 = P(u1, v1, z1), c3 = P(u1, v0, z1);
    g.moveTo(c1[0], c1[1]); g.lineTo(c2[0], c2[1]); g.lineTo(c3[0], c3[1]); g.stroke();
  }
}
function faceTex(g, P, S, kind, pts, a, b, z0, z1, col) {
  g.save(); path(g, pts); g.clip();
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const dz = kind === 'brick' ? 0.055 : kind === 'stone' ? 0.11 : 0.03;
  let row = 0;
  for (let z = z0; z < z1 - 0.001; z += dz, row++) {
    const p0 = P(a[0], a[1], z), p1 = P(b[0], b[1], z);
    g.strokeStyle = kind === 'reed' ? 'rgba(80,60,20,0.25)' : 'rgba(50,30,15,0.22)'; g.lineWidth = 0.5 * S;
    g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke();
    if (kind === 'reed') continue;
    const step = kind === 'brick' ? 0.13 : 0.26;
    for (let t = (row % 2) * step / 2; t < len; t += step) {
      const f = t / len, u = lerp(a[0], b[0], f), v = lerp(a[1], b[1], f);
      const q0 = P(u, v, z), q1 = P(u, v, Math.min(z + dz, z1));
      g.beginPath(); g.moveTo(q0[0], q0[1]); g.lineTo(q1[0], q1[1]); g.stroke();
      if (hash2(Math.round(u * 50), Math.round(z * 90), row) > 0.8) {
        const f2 = Math.min(1, (t + step) / len);
        const r0 = P(u, v, z), r1 = P(lerp(a[0], b[0], f2), lerp(a[1], b[1], f2), z), r2 = P(lerp(a[0], b[0], f2), lerp(a[1], b[1], f2), Math.min(z + dz, z1)), r3 = P(u, v, Math.min(z + dz, z1));
        poly(g, [r0, r1, r2, r3], hash2(row, Math.round(t * 30), 5) > 0.5 ? 'rgba(255,240,210,0.08)' : 'rgba(40,20,0,0.08)');
      }
    }
  }
  // 汚れ（下の方が濃い）
  const gb = P(a[0], a[1], z0), gt = P(a[0], a[1], z1);
  const gr = g.createLinearGradient(0, gb[1], 0, gt[1]);
  gr.addColorStop(0, 'rgba(60,40,20,0.25)'); gr.addColorStop(0.35, 'rgba(60,40,20,0)');
  g.fillStyle = gr; g.fillRect(-9999, -9999, 99999, 99999);
  g.restore();
}
function topTex(g, P, S, kind, u0, v0, u1, v1, z, col) {
  g.save(); path(g, rect3(P, u0, v0, u1, v1, z)); g.clip();
  if (kind === 'beams') {
    g.strokeStyle = 'rgba(70,45,20,0.25)'; g.lineWidth = 0.6 * S;
    for (let u = u0 + 0.08; u < u1; u += 0.09) { const a = P(u, v0, z), b = P(u, v1, z); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  } else if (kind === 'slabs') {
    g.strokeStyle = 'rgba(80,60,30,0.25)'; g.lineWidth = 0.5 * S;
    for (let u = u0; u < u1; u += 0.3) { const a = P(u, v0, z), b = P(u, v1, z); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    for (let v = v0; v < v1; v += 0.22) { const a = P(u0, v, z), b = P(u1, v, z); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  } else if (kind === 'thatch') {
    for (let i = 0; i < 160; i++) {
      const u = lerp(u0, u1, Math.random()), v = lerp(v0, v1, Math.random()), p = P(u, v, z);
      g.strokeStyle = Math.random() > 0.5 ? 'rgba(90,70,20,0.35)' : 'rgba(230,210,140,0.3)'; g.lineWidth = 0.6 * S;
      g.beginPath(); g.moveTo(p[0] - 3 * S, p[1] - 1 * S); g.lineTo(p[0] + 3 * S, p[1] + 1 * S); g.stroke();
    }
  }
  // 屋根の汚れ
  for (let i = 0; i < 18; i++) {
    const p = P(lerp(u0, u1, Math.random()), lerp(v0, v1, Math.random()), z);
    g.fillStyle = `rgba(${Math.random() > 0.5 ? '255,240,210' : '60,40,20'},0.07)`;
    g.beginPath(); g.ellipse(p[0], p[1], (2 + Math.random() * 5) * S, (1 + Math.random() * 2.5) * S, 0, 0, 7); g.fill();
  }
  g.restore();
}
function ground(g, P, u0, v0, u1, v1, col, a = 0.75) {
  poly(g, rect3(P, u0, v0, u1, v1, 0), sh(col, 1, a));
}
function ell(g, x, y, rx, ry, fill, stroke, lw) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1; g.stroke(); } }
const R2 = Math.SQRT2;
// 円柱＋丸屋根（穀物サイロ）
function silo(g, P, S, u, v, r, h, dome, col) {
  const b = P(u, v, 0), t = P(u, v, h);
  const rx = r * TW / 2 * R2 * S, ry = r * TH / 2 * R2 * S;
  const gr = g.createLinearGradient(b[0] - rx, 0, b[0] + rx, 0);
  gr.addColorStop(0, sh(col, 1.08)); gr.addColorStop(0.35, sh(col, 0.98)); gr.addColorStop(1, sh(col, 0.58));
  g.fillStyle = gr;
  g.beginPath(); g.moveTo(b[0] - rx, t[1]); g.lineTo(b[0] - rx, b[1]);
  g.ellipse(b[0], b[1], rx, ry, 0, Math.PI, 0, true); g.lineTo(b[0] + rx, t[1]); g.closePath(); g.fill();
  // 横の継ぎ目
  g.strokeStyle = 'rgba(60,35,15,0.18)'; g.lineWidth = 0.5 * S;
  for (let z = 0.12; z < h; z += 0.12) { const p = P(u, v, z); g.beginPath(); g.ellipse(p[0], p[1], rx, ry, 0, 0, Math.PI); g.stroke(); }
  const dh = dome * ZS * S;
  const gd = g.createRadialGradient(t[0] - rx * 0.4, t[1] - dh * 0.6, rx * 0.1, t[0], t[1], rx * 1.3);
  gd.addColorStop(0, sh(col, 1.18)); gd.addColorStop(0.6, sh(col, 0.92)); gd.addColorStop(1, sh(col, 0.6));
  g.fillStyle = gd;
  g.beginPath(); g.ellipse(t[0], t[1], rx, ry, 0, 0, Math.PI); g.ellipse(t[0], t[1], rx, dh + ry * 0.2, 0, Math.PI, 0); g.fill();
  // 口
  ell(g, t[0] - rx * 0.1, t[1] - dh * 0.9, rx * 0.2, ry * 0.18, 'rgba(40,25,12,0.8)');
}
function jar(g, x, y, s, col = '#b0643a', lid) {
  const gr = g.createRadialGradient(x - s * 0.35, y - s * 1.2, s * 0.1, x, y - s, s * 1.1);
  gr.addColorStop(0, sh(col, 1.25)); gr.addColorStop(1, sh(col, 0.62));
  g.fillStyle = gr; g.beginPath();
  g.moveTo(x - s * 0.3, y - s * 1.9); g.quadraticCurveTo(x - s * 0.95, y - s * 1.3, x - s * 0.55, y - s * 0.2);
  g.quadraticCurveTo(x, y + s * 0.2, x + s * 0.55, y - s * 0.2); g.quadraticCurveTo(x + s * 0.95, y - s * 1.3, x + s * 0.3, y - s * 1.9); g.closePath(); g.fill();
  ell(g, x, y - s * 1.9, s * 0.32, s * 0.12, lid || sh(col, 0.5));
}
function palm(g, x, y, s, seed) {
  const r = (k) => hash2(seed, k, 77);
  const h = (34 + r(1) * 22) * s, lean = (r(2) - 0.5) * 14 * s;
  const tx = x + lean, ty = y - h;
  ell(g, x, y, 5 * s, 2 * s, 'rgba(30,20,5,0.25)');
  g.strokeStyle = '#6b4f2e'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.2, y - h * 0.5, tx, ty); g.stroke();
  g.strokeStyle = 'rgba(40,25,10,0.5)'; g.lineWidth = 1 * s;
  for (let i = 0.08; i < 1; i += 0.07) {
    const px = lerp(x, tx, i) + lean * 0.2 * Math.sin(i * Math.PI) * 0.5, py = lerp(y, ty, i);
    g.beginPath(); g.moveTo(px - 1.6 * s, py); g.lineTo(px + 1.6 * s, py - 0.8 * s); g.stroke();
  }
  const nf = 9 + Math.floor(r(3) * 4);
  for (let i = 0; i < nf; i++) {
    const a = (i / nf) * Math.PI * 2 + r(4 + i) * 0.4;
    const len = (14 + r(20 + i) * 8) * s, ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * 0.45 + len * 0.35;
    const cx = tx + Math.cos(a) * len * 0.5, cy = ty + Math.sin(a) * len * 0.3 - 6 * s;
    const back = Math.sin(a) < 0;
    const col = back ? '#3e5a26' : (Math.cos(a) < 0 ? '#6f9236' : '#4d6d2a');
    g.strokeStyle = col; g.lineWidth = 1.2 * s;
    g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(cx, cy, ex, ey); g.stroke();
    // 小葉
    g.lineWidth = 0.9 * s;
    for (let t = 0.2; t < 1; t += 0.09) {
      const qx = (1 - t) * (1 - t) * tx + 2 * (1 - t) * t * cx + t * t * ex, qy = (1 - t) * (1 - t) * ty + 2 * (1 - t) * t * cy + t * t * ey;
      const ll = 4.5 * s * (1 - t * 0.5);
      g.beginPath(); g.moveTo(qx, qy); g.lineTo(qx + Math.cos(a + 1.2) * ll, qy + ll * 0.8); g.moveTo(qx, qy); g.lineTo(qx + Math.cos(a - 1.2) * ll, qy + ll * 0.8); g.stroke();
    }
  }
  if (r(9) > 0.4) { ell(g, tx + 2 * s, ty + 4 * s, 2.5 * s, 3 * s, '#a3542a'); ell(g, tx - 2.5 * s, ty + 3.5 * s, 2 * s, 2.6 * s, '#8e4422'); }
}
function bush(g, x, y, s, col, seed) {
  ell(g, x + 3 * s, y, 7 * s, 2.4 * s, 'rgba(30,20,5,0.22)');
  for (let i = 0; i < 9; i++) {
    const a = hash2(seed, i, 3) * 6.28, d = hash2(seed, i, 4) * 5 * s;
    const px = x + Math.cos(a) * d, py = y - 4 * s + Math.sin(a) * d * 0.6;
    ell(g, px, py, (3 + hash2(seed, i, 5) * 2) * s, (2.4 + hash2(seed, i, 6) * 1.5) * s, sh(col, 0.75 + hash2(seed, i, 7) * 0.45));
  }
}
function acacia(g, x, y, s, seed) {
  ell(g, x + 8 * s, y, 14 * s, 4 * s, 'rgba(30,20,5,0.22)');
  g.strokeStyle = '#5a4128'; g.lineWidth = 2.4 * s;
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1 * s, y - 12 * s); g.lineTo(x - 5 * s, y - 20 * s); g.moveTo(x + 1 * s, y - 12 * s); g.lineTo(x + 7 * s, y - 19 * s); g.stroke();
  for (let i = 0; i < 14; i++) {
    const px = x + (hash2(seed, i, 1) - 0.5) * 26 * s, py = y - 21 * s + (hash2(seed, i, 2) - 0.5) * 5 * s;
    ell(g, px, py, 6 * s, 2.6 * s, sh('#5f7a34', 0.7 + hash2(seed, i, 3) * 0.5));
  }
}
function papyrus(g, x, y, s, seed) {
  for (let i = 0; i < 12; i++) {
    const dx = (hash2(seed, i, 1) - 0.5) * 12 * s, h = (12 + hash2(seed, i, 2) * 10) * s, lean = (hash2(seed, i, 3) - 0.5) * 6 * s;
    g.strokeStyle = '#4f7a2c'; g.lineWidth = 0.9 * s;
    g.beginPath(); g.moveTo(x + dx, y); g.lineTo(x + dx + lean, y - h); g.stroke();
    g.fillStyle = i % 2 ? '#7aa043' : '#93b552';
    g.beginPath(); g.moveTo(x + dx + lean, y - h); g.lineTo(x + dx + lean - 3 * s, y - h - 3.5 * s); g.lineTo(x + dx + lean + 3 * s, y - h - 3.5 * s); g.closePath(); g.fill();
  }
}
function rock(g, x, y, s, seed, col = '#b39a72') {
  ell(g, x + 2 * s, y + 0.5 * s, 6 * s, 2 * s, 'rgba(30,20,5,0.25)');
  const w = (4 + hash2(seed, 1, 1) * 4) * s, h = (2.5 + hash2(seed, 2, 1) * 3) * s;
  g.fillStyle = sh(col, 0.95); g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w * 0.7, y - h); g.lineTo(x + w * 0.2, y - h * 1.2); g.lineTo(x + w, y - h * 0.4); g.lineTo(x + w * 0.9, y); g.closePath(); g.fill();
  g.fillStyle = sh(col, 0.7); g.beginPath(); g.moveTo(x + w * 0.2, y - h * 1.2); g.lineTo(x + w, y - h * 0.4); g.lineTo(x + w * 0.9, y); g.lineTo(x + w * 0.1, y); g.closePath(); g.fill();
}
function posts(g, P, S, pts, h, col = '#6b4a28') {
  g.strokeStyle = col; g.lineWidth = 1.4 * S;
  for (const [u, v, z0 = 0] of pts) { const a = P(u, v, z0), b = P(u, v, z0 + h); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
}
function shadeRoof(g, P, S, u0, v0, u1, v1, z) {
  // ヤシの葉の日よけ屋根
  poly(g, rect3(P, u0, v0, u1, v1, z), '#8c7a48');
  g.save(); path(g, rect3(P, u0, v0, u1, v1, z)); g.clip();
  for (let i = 0; i < 90; i++) {
    const p = P(lerp(u0, u1, Math.random()), lerp(v0, v1, Math.random()), z);
    g.strokeStyle = ['#6e7a3a', '#a8955a', '#7d6a3a', '#5d6a2e'][i % 4]; g.lineWidth = 1.1 * S;
    g.beginPath(); g.moveTo(p[0] - 5 * S, p[1] - 1 * S); g.lineTo(p[0] + 5 * S, p[1] + 2 * S); g.stroke();
  }
  g.restore();
  const a = P(u0, v1, z), b = P(u1, v1, z), c = P(u1, v0, z);
  g.strokeStyle = 'rgba(40,30,10,0.5)'; g.lineWidth = 0.8 * S; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.stroke();
}
function door(g, P, S, face, u, v, wd, hd) {
  // face: 's' = v面（南）, 'e' = u面（東）
  const pts = face === 's' ? [P(u, v, 0), P(u + wd, v, 0), P(u + wd, v, hd), P(u, v, hd)] : [P(u, v, 0), P(u, v + wd, 0), P(u, v + wd, hd), P(u, v, hd)];
  poly(g, pts, 'rgba(28,16,8,0.88)');
  // まぐさ
  const l = face === 's' ? [P(u - 0.03, v, hd), P(u + wd + 0.03, v, hd), P(u + wd + 0.03, v, hd + 0.05), P(u - 0.03, v, hd + 0.05)] : [P(u, v - 0.03, hd), P(u, v + wd + 0.03, hd), P(u, v + wd + 0.03, hd + 0.05), P(u, v - 0.03, hd + 0.05)];
  poly(g, l, '#7a5530');
}
function win(g, P, face, u, v, z, wd = 0.08, hd = 0.06) {
  const pts = face === 's' ? [P(u, v, z), P(u + wd, v, z), P(u + wd, v, z + hd), P(u, v, z + hd)] : [P(u, v, z), P(u, v + wd, z), P(u, v + wd, z + hd), P(u, v, z + hd)];
  poly(g, pts, 'rgba(25,14,6,0.85)');
}
function beamEnds(g, P, S, face, a0, a1, fixed, z) {
  for (let t = a0 + 0.06; t < a1 - 0.03; t += 0.12) {
    const p = face === 's' ? P(t, fixed, z) : P(fixed, t, z);
    ell(g, p[0], p[1], 1.1 * S, 1.1 * S, '#5e3f22');
  }
}
function parapet(g, P, S, u0, v0, u1, v1, z, col) {
  const t = 0.05, h = 0.06;
  box(g, P, S, u0, v0, u1, v0 + t, z, z + h, col, { edge: false });
  box(g, P, S, u0, v0, u0 + t, v1, z, z + h, col, { edge: false });
  box(g, P, S, u0, v1 - t, u1, v1, z, z + h, col, { edge: false });
  box(g, P, S, u1 - t, v0, u1, v1, z, z + h, col, { edge: false });
}
function cloth(g, P, S, u, v, z, col = '#efe8d8') {
  const a = P(u, v, z + 0.12), b = P(u + 0.3, v, z + 0.12);
  g.strokeStyle = '#5a4026'; g.lineWidth = 0.6 * S; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  poly(g, [a, b, P(u + 0.3, v, z + 0.03), P(u, v, z + 0.04)], col);
}
function strawPile(g, x, y, s) {
  ell(g, x + 2 * s, y + 1 * s, 9 * s, 3.5 * s, 'rgba(40,25,5,0.25)');
  const gr = g.createRadialGradient(x - 2 * s, y - 5 * s, 1, x, y - 2 * s, 10 * s);
  gr.addColorStop(0, '#f0d890'); gr.addColorStop(1, '#a8873e'); g.fillStyle = gr;
  g.beginPath(); g.ellipse(x, y, 8 * s, 6.5 * s, 0, Math.PI, 0); g.ellipse(x, y, 8 * s, 2.5 * s, 0, 0, Math.PI); g.fill();
  g.strokeStyle = 'rgba(120,90,30,0.5)'; g.lineWidth = 0.5 * s;
  for (let i = 0; i < 14; i++) { const px = x + (Math.random() - 0.5) * 12 * s, py = y - Math.random() * 5 * s; g.beginPath(); g.moveTo(px, py); g.lineTo(px + 3 * s, py - 1 * s); g.stroke(); }
}
function block3(g, P, S, u, v, z, a, h, col) { box(g, P, S, u, v, u + a, v + a, z, z + h, col, { edge: true }); }

// ===== 建物ごとの絵 =====
const PLASTER = ['#b38a62', '#c49c6e', '#d9cdb2', '#a77c56'];
const SPR = {};
function drawHouse(g, P, S, vr) {
  const c1 = PLASTER[vr % 4], c2 = PLASTER[(vr + 1 + (vr >> 1)) % 4];
  ground(g, P, 0.05, 0.05, 1.95, 1.95, '#b08d62', 0.7);
  // 奥の塀
  box(g, P, S, 0.05, 0.05, 1.95, 0.12, 0, 0.22, c1, { tex: 'brick' });
  box(g, P, S, 0.05, 0.05, 0.12, 1.95, 0, 0.22, c1, { tex: 'brick' });
  // 家A（奥）
  const ha = 0.6 + (vr % 3) * 0.06;
  box(g, P, S, 0.14, 0.14, 1.12, 1.18, 0, ha, c1, { tex: 'brick', topTex: 'beams', top: sh(c1, 0.92) });
  parapet(g, P, S, 0.14, 0.14, 1.12, 1.18, ha, c1);
  door(g, P, S, 's', 0.42, 1.18, 0.16, 0.3); win(g, P, 's', 0.8, 1.18, ha - 0.16); win(g, P, 'e', 1.12, 0.4, ha - 0.15); win(g, P, 'e', 1.12, 0.8, ha - 0.15);
  beamEnds(g, P, S, 's', 0.14, 1.12, 1.18, ha - 0.05);
  // 屋根の上
  jar(g, ...P(0.35, 0.4, ha), 3 * S, '#a85c34'); jar(g, ...P(0.5, 0.35, ha), 2.6 * S, '#c07a48');
  if (vr % 2) strawPile(g, ...P(0.8, 0.5, ha), S * 0.7); else cloth(g, P, S, 0.55, 0.75, ha);
  // 屋上への階段（家Aの東側）
  for (let i = 0; i < 6; i++) box(g, P, S, 1.12, 0.3 + i * 0.1, 1.24, 0.4 + i * 0.1, 0, ha * (1 - i / 6), c1, { edge: false });
  // 中庭：かまど・石臼・つぼ
  silo(g, P, S, 1.55, 0.42, 0.13, 0.12, 0.12, '#9a6a44');
  const glow = P(1.55, 0.55, 0.05); ell(g, glow[0], glow[1], 2 * S, 1.2 * S, 'rgba(255,140,40,0.8)');
  jar(g, ...P(1.75, 0.75, 0), 3 * S, '#b56a3d'); jar(g, ...P(1.4, 0.85, 0), 2.6 * S, '#a35a32');
  box(g, P, S, 0.3, 1.45, 0.5, 1.6, 0, 0.05, '#8a8070');
  // 家B（手前）
  const hb = 0.48 + ((vr >> 1) % 2) * 0.08;
  box(g, P, S, 1.02, 1.05, 1.88, 1.88, 0, hb, c2, { tex: 'brick', topTex: 'beams', top: sh(c2, 0.92) });
  parapet(g, P, S, 1.02, 1.05, 1.88, 1.88, hb, c2);
  door(g, P, S, 's', 1.3, 1.88, 0.15, 0.28); win(g, P, 'e', 1.88, 1.3, hb - 0.14); win(g, P, 'e', 1.88, 1.6, hb - 0.14);
  beamEnds(g, P, S, 's', 1.02, 1.88, 1.88, hb - 0.05);
  if (vr % 3 === 0) cloth(g, P, S, 1.25, 1.35, hb, '#dcd2bb'); else jar(g, ...P(1.5, 1.4, hb), 2.4 * S, '#b06a3a');
  // 手前の塀（低い）
  box(g, P, S, 0.05, 1.88, 0.98, 1.95, 0, 0.18, c1, { tex: 'brick' });
}
function drawGranary(g, P, S) {
  ground(g, P, 0.05, 0.05, 2.95, 2.95, '#c4a676', 0.8);
  const wc = '#cdb48c';
  box(g, P, S, 0.05, 0.05, 2.95, 0.15, 0, 0.36, wc, { tex: 'brick' });
  box(g, P, S, 0.05, 0.05, 0.15, 2.95, 0, 0.36, wc, { tex: 'brick' });
  const sc = '#c9a575';
  silo(g, P, S, 0.85, 0.85, 0.5, 0.85, 0.45, sc);
  silo(g, P, S, 2.1, 0.8, 0.5, 0.85, 0.45, sc);
  silo(g, P, S, 0.8, 2.05, 0.5, 0.85, 0.45, sc);
  // はしご
  const l0 = P(1.4, 0.95, 0), l1 = P(1.2, 0.95, 1.25);
  g.strokeStyle = '#6b4a28'; g.lineWidth = 0.8 * S; g.beginPath(); g.moveTo(l0[0], l0[1]); g.lineTo(l1[0], l1[1]); g.moveTo(l0[0] + 4 * S, l0[1]); g.lineTo(l1[0] + 4 * S, l1[1]); g.stroke();
  for (let i = 1; i < 8; i++) { const a = [lerp(l0[0], l1[0], i / 8), lerp(l0[1], l1[1], i / 8)]; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0] + 4 * S, a[1]); g.stroke(); }
  // 書記の小屋
  box(g, P, S, 1.75, 1.75, 2.6, 2.55, 0, 0.5, '#d8cbb0', { tex: 'brick', topTex: 'beams' });
  door(g, P, S, 's', 2.0, 2.55, 0.16, 0.3);
  // 袋
  for (let i = 0; i < 6; i++) { const p = P(1.2 + (i % 3) * 0.14, 2.6 + Math.floor(i / 3) * 0.12, 0); ell(g, p[0], p[1] - 3 * S, 3.4 * S, 3 * S, i % 2 ? '#d8c39a' : '#c9b080', 'rgba(80,60,30,0.5)', 0.5 * S); }
  box(g, P, S, 0.05, 2.85, 2.95, 2.95, 0, 0.3, wc, { tex: 'brick' });
  box(g, P, S, 2.85, 0.05, 2.95, 2.95, 0, 0.3, wc, { tex: 'brick' });
}
function drawBakery(g, P, S) {
  ground(g, P, 0.05, 0.05, 1.95, 1.95, '#a88a62', 0.75);
  box(g, P, S, 0.1, 0.1, 1.9, 0.75, 0, 0.62, '#b99368', { tex: 'brick', topTex: 'beams' });
  door(g, P, S, 's', 0.4, 0.75, 0.16, 0.32); door(g, P, S, 's', 1.2, 0.75, 0.16, 0.32);
  jar(g, ...P(0.4, 0.35, 0.62), 2.5 * S); strawPile(g, ...P(1.3, 0.4, 0.62), 0.6 * S);
  // パン型の山（つり鐘形）
  for (let i = 0; i < 12; i++) {
    const p = P(0.3 + (i % 4) * 0.1, 1.1 + Math.floor(i / 4) * 0.1, 0);
    g.fillStyle = sh('#a0522d', 0.8 + (i % 3) * 0.1); g.beginPath(); g.moveTo(p[0] - 2.2 * S, p[1]); g.lineTo(p[0], p[1] - 4.5 * S); g.lineTo(p[0] + 2.2 * S, p[1]); g.closePath(); g.fill();
  }
  // 火床
  const f = P(1.0, 1.45, 0); ell(g, f[0], f[1], 9 * S, 4 * S, '#3a2418');
  const gr = g.createRadialGradient(f[0], f[1], 0, f[0], f[1], 9 * S); gr.addColorStop(0, 'rgba(255,190,80,0.95)'); gr.addColorStop(0.5, 'rgba(230,90,30,0.6)'); gr.addColorStop(1, 'rgba(120,30,10,0)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(f[0], f[1], 9 * S, 4 * S, 0, 0, 7); g.fill();
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, q = [f[0] + Math.cos(a) * 6 * S, f[1] + Math.sin(a) * 2.6 * S]; g.fillStyle = '#9a4a28'; g.beginPath(); g.moveTo(q[0] - 2 * S, q[1]); g.lineTo(q[0], q[1] - 5 * S); g.lineTo(q[0] + 2 * S, q[1]); g.fill(); }
  // 石臼
  box(g, P, S, 1.45, 1.05, 1.75, 1.22, 0, 0.06, '#8d8576');
  box(g, P, S, 1.5, 1.4, 1.8, 1.57, 0, 0.06, '#8d8576');
  // 日よけ
  posts(g, P, S, [[0.15, 0.9], [0.15, 1.85], [0.85, 1.85]], 0.42);
  shadeRoof(g, P, S, 0.12, 0.85, 0.9, 1.88, 0.42);
  for (let i = 0; i < 4; i++) { const p = P(1.3 + i * 0.13, 1.82, 0); ell(g, p[0], p[1] - 2.5 * S, 2.8 * S, 2.5 * S, '#d8c39a', 'rgba(80,60,30,0.5)', 0.5 * S); }
}
function drawBrewery(g, P, S) {
  ground(g, P, 0.05, 0.05, 1.95, 1.95, '#a88a62', 0.75);
  box(g, P, S, 0.1, 0.1, 0.85, 1.9, 0, 0.66, '#c2a074', { tex: 'brick', topTex: 'beams' });
  door(g, P, S, 'e', 0.85, 0.6, 0.16, 0.32); win(g, P, 'e', 0.85, 1.3, 0.45);
  cloth(g, P, S, 0.3, 0.6, 0.66, '#e8dfc8'); jar(g, ...P(0.5, 1.3, 0.66), 2.4 * S);
  // ビールの大がめ
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const p = P(1.1 + c * 0.28, 0.35 + r * 0.5, 0);
    jar(g, p[0], p[1], 4.6 * S, ['#a8562e', '#b8673b', '#9a4f2b'][(r + c) % 3], (r + c) % 2 ? '#6e5a44' : null);
  }
  const v = P(1.4, 1.75, 0); ell(g, v[0], v[1] - 1 * S, 9 * S, 4 * S, '#7a4a2a'); ell(g, v[0], v[1] - 2 * S, 7.5 * S, 3 * S, '#c49a4a');
}
function drawFisher(g, P, S) {
  ground(g, P, 0.05, 0.05, 1.95, 1.95, '#8e7a56', 0.6);
  // 葦の小屋（アーチ屋根）
  box(g, P, S, 0.15, 0.15, 1.05, 0.95, 0, 0.38, '#c8b070', { tex: 'reed', noTop: true });
  const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(P(0.15, lerp(0.15, 0.95, t), 0.38 + Math.sin(t * Math.PI) * 0.22)); }
  for (let i = 10; i >= 0; i--) { const t = i / 10; pts.push(P(1.05, lerp(0.15, 0.95, t), 0.38 + Math.sin(t * Math.PI) * 0.22)); }
  poly(g, pts, '#b89a52');
  g.save(); path(g, pts); g.clip(); g.strokeStyle = 'rgba(90,70,30,0.45)'; g.lineWidth = 0.7 * S;
  for (let u = 0.2; u < 1.05; u += 0.06) { g.beginPath(); for (let i = 0; i <= 10; i++) { const t = i / 10, p = P(u, lerp(0.15, 0.95, t), 0.38 + Math.sin(t * Math.PI) * 0.22); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke(); }
  g.restore();
  door(g, P, S, 's', 0.45, 0.95, 0.18, 0.3);
  // 干し台
  posts(g, P, S, [[1.25, 0.3], [1.25, 1.2]], 0.4);
  const a = P(1.25, 0.3, 0.38), b = P(1.25, 1.2, 0.38); g.strokeStyle = '#6b4a28'; g.lineWidth = 0.9 * S; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  for (let t = 0.05; t < 1; t += 0.09) { const p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; g.strokeStyle = '#c8ccd0'; g.lineWidth = 1.5 * S; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + 0.5 * S, p[1] + 6 * S); g.stroke(); }
  // パピルスの小舟
  const k0 = P(0.3, 1.45, 0), k1 = P(1.6, 1.75, 0);
  g.fillStyle = '#9fa04a'; g.beginPath(); g.moveTo(k0[0], k0[1] - 5 * S); g.quadraticCurveTo((k0[0] + k1[0]) / 2, (k0[1] + k1[1]) / 2 + 5 * S, k1[0], k1[1] - 6 * S); g.quadraticCurveTo((k0[0] + k1[0]) / 2, (k0[1] + k1[1]) / 2 - 1 * S, k0[0], k0[1] - 5 * S); g.fill();
  g.strokeStyle = 'rgba(60,60,20,0.5)'; g.lineWidth = 0.6 * S; for (let t = 0.15; t < 0.9; t += 0.12) { const p = [lerp(k0[0], k1[0], t), lerp(k0[1], k1[1], t)]; g.beginPath(); g.moveTo(p[0] - 1 * S, p[1] - 2 * S); g.lineTo(p[0] + 1 * S, p[1] + 2 * S); g.stroke(); }
  // 網
  const n = P(1.6, 0.4, 0); ell(g, n[0], n[1], 7 * S, 3 * S, 'rgba(160,150,120,0.6)', 'rgba(80,70,50,0.6)', 0.5 * S);
  jar(g, ...P(0.3, 1.1, 0), 2.6 * S);
}
function drawBrickworks(g, P, S) {
  ground(g, P, 0.05, 0.05, 2.95, 1.95, '#8a6e4c', 0.7);
  // 泥の穴
  const m = P(0.6, 0.55, 0); ell(g, m[0], m[1], 26 * S, 12 * S, '#4c3626'); ell(g, m[0] - 3 * S, m[1] - 1 * S, 20 * S, 8 * S, '#5e4430');
  ell(g, m[0] - 6 * S, m[1] - 3 * S, 8 * S, 2 * S, 'rgba(200,220,230,0.25)');
  strawPile(g, ...P(0.35, 1.45, 0), S * 0.9);
  // 乾かし中のレンガ
  for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) {
    const u = 1.15 + c * 0.18, v = 0.2 + r * 0.22; if (u > 2.85) continue;
    box(g, P, S, u, v, u + 0.12, v + 0.07, 0, 0.03, (r * 9 + c) % 5 ? '#a98457' : '#8e6c46', { edge: false });
  }
  // 積んだレンガ
  box(g, P, S, 0.9, 1.35, 1.35, 1.8, 0, 0.32, '#a17a50', { tex: 'brick' });
  box(g, P, S, 1.5, 1.6, 1.85, 1.9, 0, 0.2, '#a17a50', { tex: 'brick' });
  // 型
  box(g, P, S, 2.2, 1.6, 2.4, 1.72, 0, 0.04, '#6b4a28');
}
function drawCopper(g, P, S) {
  ground(g, P, 0.05, 0.05, 1.95, 1.95, '#8f7656', 0.75);
  box(g, P, S, 0.1, 0.1, 1.15, 0.9, 0, 0.62, '#b48d65', { tex: 'brick', topTex: 'beams' });
  door(g, P, S, 's', 0.45, 0.9, 0.16, 0.32); win(g, P, 'e', 1.15, 0.45, 0.45);
  // 炉
  silo(g, P, S, 1.45, 1.3, 0.22, 0.16, 0.1, '#7d4f32');
  const f = P(1.45, 1.3, 0.3); ell(g, f[0], f[1], 4 * S, 2 * S, 'rgba(255,180,60,0.95)'); ell(g, f[0], f[1], 2 * S, 1 * S, 'rgba(255,245,180,1)');
  // 炭
  const c = P(0.5, 1.45, 0); ell(g, c[0], c[1] - 2 * S, 8 * S, 4 * S, '#2a2420'); ell(g, c[0] - 2 * S, c[1] - 3.5 * S, 5 * S, 2 * S, '#3c342c');
  // インゴット
  for (let i = 0; i < 4; i++) box(g, P, S, 1.55 + i * 0.07, 0.3, 1.6 + i * 0.07, 0.48, 0, 0.03 + (i % 2) * 0.02, '#b8733a', { edge: false });
  // 吹き管の日よけ
  posts(g, P, S, [[1.9, 1.0], [1.9, 1.85], [1.15, 1.85]], 0.4);
  shadeRoof(g, P, S, 1.1, 1.0, 1.92, 1.88, 0.4);
}
function drawCarpentry(g, P, S) {
  ground(g, P, 0.05, 0.05, 2.95, 1.95, '#9c8260', 0.7);
  box(g, P, S, 0.1, 0.1, 0.9, 0.9, 0, 0.55, '#bb966a', { tex: 'brick', topTex: 'beams' });
  door(g, P, S, 's', 0.3, 0.9, 0.16, 0.3);
  // 丸太
  for (let i = 0; i < 4; i++) {
    const v = 0.25 + i * 0.13, a = P(1.1, v, 0.05 + (i % 2) * 0.05), b = P(2.8, v, 0.05 + (i % 2) * 0.05);
    g.strokeStyle = '#7c4a2a'; g.lineWidth = 5 * S; g.beginPath(); g.moveTo(a[0], a[1] - 2 * S); g.lineTo(b[0], b[1] - 2 * S); g.stroke();
    g.strokeStyle = 'rgba(255,200,150,0.25)'; g.lineWidth = 1.5 * S; g.beginPath(); g.moveTo(a[0], a[1] - 4 * S); g.lineTo(b[0], b[1] - 4 * S); g.stroke();
    ell(g, b[0], b[1] - 2 * S, 2.5 * S, 2.5 * S, '#c8945c');
  }
  // できたソリ
  sledgeShape(g, P, S, 1.3, 1.35, 0);
  sledgeShape(g, P, S, 2.1, 1.5, 0);
  posts(g, P, S, [[0.15, 1.1], [0.15, 1.85], [0.95, 1.85]], 0.42);
  shadeRoof(g, P, S, 0.12, 1.05, 1.0, 1.88, 0.42);
  for (let i = 0; i < 20; i++) { const p = P(1.0 + Math.random() * 1.8, 0.95 + Math.random() * 0.9, 0); ell(g, p[0], p[1], 1.2 * S, 0.5 * S, '#d8b07a'); }
}
function sledgeShape(g, P, S, u, v, z) {
  for (const du of [0, 0.22]) {
    const a = P(u + du, v, z), b = P(u + du, v + 0.6, z);
    g.strokeStyle = '#6a4424'; g.lineWidth = 2.2 * S; g.beginPath(); g.moveTo(a[0], a[1] - 4 * S); g.quadraticCurveTo(a[0], a[1], a[0] - 2 * S, a[1] + 1 * S); g.lineTo(b[0], b[1]); g.stroke();
  }
  for (let t = 0.1; t < 0.6; t += 0.12) { const a = P(u, v + t, z + 0.03), b = P(u + 0.22, v + t, z + 0.03); g.strokeStyle = '#8a5a30'; g.lineWidth = 1.5 * S; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
}
function drawHarbor(g, P, S) {
  // 石畳
  poly(g, rect3(P, 0.02, 0.02, 2.98, 2.98, 0.08), '#d8cbae');
  g.save(); path(g, rect3(P, 0.02, 0.02, 2.98, 2.98, 0.08)); g.clip();
  g.strokeStyle = 'rgba(90,70,40,0.3)'; g.lineWidth = 0.6 * S;
  for (let u = 0; u < 3; u += 0.25) { const a = P(u, 0, 0.08), b = P(u, 3, 0.08); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  for (let v = 0; v < 3; v += 0.33) for (let u = 0; u < 3; u += 0.25) { const o = (Math.round(v * 3) % 2) * 0.12, a = P(u + o, v, 0.08), b = P(u + o + 0.25, v, 0.08); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  for (let i = 0; i < 40; i++) { const p = P(Math.random() * 3, Math.random() * 3, 0.08); ell(g, p[0], p[1], 3 * S, 1.5 * S, 'rgba(120,90,50,0.08)'); }
  g.restore();
  // 縁（東と南）
  box(g, P, S, 0.02, 2.9, 2.98, 2.98, -0.15, 0.08, '#c9b994', { tex: 'stone', noTop: true });
  box(g, P, S, 2.9, 0.02, 2.98, 2.98, -0.15, 0.08, '#c9b994', { tex: 'stone', noTop: true });
  // 倉
  box(g, P, S, 0.12, 0.12, 1.3, 1.05, 0.08, 0.72, '#cdb08a', { tex: 'brick', topTex: 'beams' });
  door(g, P, S, 's', 0.45, 1.05, 0.2, 0.36);
  // 石の山（化粧石・花崗岩）
  for (let i = 0; i < 5; i++) block3(g, P, S, 1.6 + (i % 3) * 0.3, 0.3 + Math.floor(i / 3) * 0.32, 0.08, 0.24, 0.16, '#ece4d2');
  block3(g, P, S, 1.65, 0.36, 0.24, 0.24, 0.16, '#efe8d8');
  box(g, P, S, 0.35, 1.5, 1.25, 1.72, 0.08, 0.26, '#b4625a', { tex: 'stone' });
  // 杭とロープ
  posts(g, P, S, [[2.85, 0.5, 0.08], [2.85, 1.5, 0.08], [2.85, 2.5, 0.08], [0.6, 2.85, 0.08], [1.8, 2.85, 0.08]], 0.18, '#5a3a20');
  const rp = P(2.2, 2.2, 0.08); ell(g, rp[0], rp[1] - 1 * S, 5 * S, 2.5 * S, '#a98a52', '#6e5530', 0.6 * S); ell(g, rp[0], rp[1] - 1 * S, 2 * S, 1 * S, '#6e5530');
  jar(g, ...P(1.5, 2.1, 0.08), 3 * S); jar(g, ...P(1.65, 2.25, 0.08), 3 * S, '#a85c34');
}
function drawQuarry(g, P, S) {
  poly(g, rect3(P, 0, 0, 4, 4, 0), '#d6c7a2');
  for (let i = 0; i < 60; i++) { const p = P(Math.random() * 4, Math.random() * 4, 0); ell(g, p[0], p[1], (1 + Math.random() * 2.5) * S, (0.6 + Math.random()) * S, Math.random() > 0.5 ? 'rgba(120,100,70,0.35)' : 'rgba(250,240,220,0.4)'); }
  const o = 0.45, e = 3.55, d1 = -0.4, d2 = -0.82;
  g.save(); path(g, rect3(P, o, o, e, e, 0)); g.clip();
  // 奥の壁
  poly(g, [P(o, o, 0), P(e, o, 0), P(e, o, d1), P(o, o, d1)], sh('#d4c39a', K_S));
  poly(g, [P(o, o, 0), P(o, e, 0), P(o, e, d1), P(o, o, d1)], sh('#d4c39a', K_E));
  // 床1
  poly(g, rect3(P, o, o, e, e, d1), '#cdbd94');
  g.strokeStyle = 'rgba(90,70,40,0.45)'; g.lineWidth = 0.8 * S;
  for (let u = o + 0.32; u < e; u += 0.32) { const a = P(u, 2.4, d1), b = P(u, e, d1); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  for (let v = 2.4; v < e; v += 0.3) { const a = P(o, v, d1), b = P(e, v, d1); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  // 切り出し途中の石（溝の入った段）
  for (let i = 0; i < 6; i++) { const u = 2.3 + (i % 3) * 0.36, v = 0.7 + Math.floor(i / 3) * 0.36; box(g, P, S, u, v, u + 0.3, v + 0.3, d1, d1 + 0.16, '#d8c8a0', { edge: true }); }
  // 深い穴
  const q0 = o + 0.1, q1 = 2.1;
  g.save(); path(g, rect3(P, q0, q0, q1, 2.2, d1)); g.clip();
  poly(g, [P(q0, q0, d1), P(q1, q0, d1), P(q1, q0, d2), P(q0, q0, d2)], sh('#c8b68c', K_S * 0.95));
  poly(g, [P(q0, q0, d1), P(q0, 2.2, d1), P(q0, 2.2, d2), P(q0, q0, d2)], sh('#c8b68c', K_E * 0.95));
  poly(g, rect3(P, q0, q0, q1, 2.2, d2), '#bfae84');
  for (let i = 0; i < 4; i++) { const u = 0.8 + (i % 2) * 0.45, v = 0.9 + Math.floor(i / 2) * 0.5; box(g, P, S, u, v, u + 0.34, v + 0.34, d2, d2 + 0.18, '#cfbf98'); }
  g.restore();
  // 道具の跡（縦のノミ跡）
  g.strokeStyle = 'rgba(80,60,30,0.25)'; g.lineWidth = 0.5 * S;
  for (let u = o + 0.05; u < e; u += 0.05) { const a = P(u, o, -0.02), b = P(u, o, d1 + 0.02); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0] + 0.5 * S, b[1]); g.stroke(); }
  g.restore();
  // 縁の石塊と道具
  for (let i = 0; i < 5; i++) block3(g, P, S, 3.6 + (i % 2) * 0.05, 0.4 + i * 0.6, 0, 0.3, 0.2, '#ddd0ac');
  sledgeShape(g, P, S, 0.6, 3.6, 0);
  // 土砂の山
  const r = P(3.7, 3.7, 0); ell(g, r[0], r[1] - 3 * S, 12 * S, 6 * S, '#c4b08a');
  for (let i = 0; i < 12; i++) { const p = [r[0] + (Math.random() - 0.5) * 18 * S, r[1] - Math.random() * 7 * S]; ell(g, p[0], p[1], 1.6 * S, 1 * S, '#a8946e'); }
}
function drawPhysician(g, P, S) {
  ground(g, P, 0.05, 0.05, 1.95, 1.95, '#a88a62', 0.7);
  box(g, P, S, 0.1, 0.1, 1.2, 1.1, 0, 0.62, '#dccfb4', { tex: 'brick', topTex: 'beams' });
  parapet(g, P, S, 0.1, 0.1, 1.2, 1.1, 0.62, '#dccfb4');
  door(g, P, S, 's', 0.45, 1.1, 0.16, 0.32); win(g, P, 'e', 1.2, 0.4, 0.45); win(g, P, 'e', 1.2, 0.75, 0.45);
  cloth(g, P, S, 0.3, 0.4, 0.62); cloth(g, P, S, 0.7, 0.6, 0.62);
  // 薬草畑
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const u = 1.3 + c * 0.2, v = 0.2 + r * 0.25;
    poly(g, rect3(P, u, v, u + 0.16, v + 0.2, 0.01), '#4f3a26');
    for (let k = 0; k < 4; k++) { const p = P(u + 0.03 + Math.random() * 0.1, v + 0.03 + Math.random() * 0.14, 0); ell(g, p[0], p[1] - 1.5 * S, 1.8 * S, 1.4 * S, ['#5d8c34', '#7aa443', '#4b7a2c'][k % 3]); }
  }
  for (let i = 0; i < 3; i++) jar(g, ...P(0.4 + i * 0.25, 1.5, 0), 2.6 * S, ['#b06a3a', '#d8cbb0', '#9a5a3a'][i]);
  posts(g, P, S, [[1.3, 1.2], [1.3, 1.85], [1.9, 1.85], [1.9, 1.2]], 0.36);
  poly(g, rect3(P, 1.3, 1.2, 1.9, 1.85, 0.36), 'rgba(238,230,210,0.92)', 'rgba(120,100,70,0.5)', 0.6 * S);
}
function drawShrine(g, P, S) {
  ground(g, P, 0.05, 0.05, 1.95, 1.95, '#e0d4b8', 0.8);
  const wc = '#e8e0cc';
  box(g, P, S, 0.05, 0.05, 1.95, 0.12, 0, 0.22, wc, { tex: 'stone' });
  box(g, P, S, 0.05, 0.05, 0.12, 1.95, 0, 0.22, wc, { tex: 'stone' });
  const u0 = 0.45, v0 = 0.35, u1 = 1.45, v1 = 1.25, h = 0.78;
  box(g, P, S, u0, v0, u1, v1, 0, h, '#ece5d2', { tex: 'stone' });
  // 喉形の軒（エジプトの神殿の特徴）
  box(g, P, S, u0 - 0.03, v0 - 0.03, u1 + 0.03, v1 + 0.03, h, h + 0.04, '#d6ccb4', { edge: false });
  box(g, P, S, u0 - 0.07, v0 - 0.07, u1 + 0.07, v1 + 0.07, h + 0.04, h + 0.13, '#f2ecdc', { edge: true });
  // 軒の縦じま（青と赤の彩色）
  for (let t = u0; t < u1 + 0.05; t += 0.08) { const a = P(t, v1 + 0.07, h + 0.05), b = P(t, v1 + 0.07, h + 0.12); g.strokeStyle = ['#2c5d8f', '#b4442e', '#3f8a5a'][Math.round(t * 12.5) % 3]; g.lineWidth = 1.2 * S; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  door(g, P, S, 's', 0.82, v1, 0.26, 0.48);
  // 旗竿
  for (const [u, col] of [[0.55, '#b4442e'], [1.3, '#2c5d8f']]) {
    const a = P(u, 1.5, 0), b = P(u, 1.5, 1.55);
    g.strokeStyle = '#6b4a28'; g.lineWidth = 1.4 * S; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    g.fillStyle = col; g.beginPath(); g.moveTo(b[0], b[1] + 1 * S); g.quadraticCurveTo(b[0] + 8 * S, b[1] + 3 * S, b[0] + 14 * S, b[1] + 1 * S); g.lineTo(b[0], b[1] + 6 * S); g.fill();
  }
  // 供物台
  box(g, P, S, 0.85, 1.55, 1.1, 1.75, 0, 0.12, '#d8d0bc');
  ell(g, ...P(0.92, 1.62, 0.12), 2 * S, 1.6 * S, '#c4a040'); ell(g, ...P(1.02, 1.68, 0.12), 1.6 * S, 1.3 * S, '#7aa443');
  box(g, P, S, 0.05, 1.88, 0.7, 1.95, 0, 0.18, wc, { tex: 'stone' }); box(g, P, S, 1.25, 1.88, 1.95, 1.95, 0, 0.18, wc, { tex: 'stone' });
  box(g, P, S, 1.88, 0.05, 1.95, 1.95, 0, 0.18, wc, { tex: 'stone' });
}
function drawBarracks(g, P, S) {
  ground(g, P, 0.02, 0.02, 3.98, 1.98, '#ad9068', 0.75);
  const c = '#cdb48c';
  box(g, P, S, 0.08, 0.1, 3.92, 1.35, 0, 0.62, c, { tex: 'brick', topTex: 'beams', top: '#b8a07a' });
  parapet(g, P, S, 0.08, 0.1, 3.92, 1.35, 0.62, c);
  // 柱廊（南側）
  poly(g, rect3(P, 0.08, 1.35, 3.92, 1.85, 0.005), 'rgba(80,60,40,0.35)');
  poly(g, [P(0.08, 1.35, 0), P(3.92, 1.35, 0), P(3.92, 1.35, 0.5), P(0.08, 1.35, 0.5)], 'rgba(30,20,10,0.55)');
  for (let u = 0.2; u < 3.9; u += 0.32) box(g, P, S, u, 1.72, u + 0.06, 1.78, 0, 0.5, '#8a6a44', { edge: false, kE: 0.9 });
  box(g, P, S, 0.08, 1.35, 3.92, 1.85, 0.5, 0.56, '#b49a6c', { topTex: 'beams', edge: true });
  // 屋上
  for (let i = 0; i < 5; i++) strawPile(g, ...P(0.5 + i * 0.75, 0.6, 0.62), S * 0.55);
  cloth(g, P, S, 1.0, 1.0, 0.62); cloth(g, P, S, 2.6, 0.9, 0.62, '#e4dac6');
  box(g, P, S, 3.92, 0.1, 3.98, 1.85, 0, 0.3, c, { tex: 'brick' });
}
function drawPalms(g, P, S, vr) {
  ground(g, P, 0.1, 0.1, 0.9, 0.9, '#7e6a3e', 0.3);
  const pts = [[0.3, 0.35], [0.7, 0.55], [0.4, 0.8]];
  pts.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
  for (let i = 0; i < pts.length; i++) palm(g, ...P(pts[i][0], pts[i][1], 0), S, vr * 7 + i);
}

const DRAW = { house: drawHouse, granary: drawGranary, bakery: drawBakery, brewery: drawBrewery, fisher: drawFisher, brickworks: drawBrickworks, coppersmith: drawCopper, carpentry: drawCarpentry, harbor: drawHarbor, quarry: drawQuarry, physician: drawPhysician, shrine: drawShrine, barracks: drawBarracks, palms: drawPalms };
const VARIANTS = { house: 6, palms: 4 };
function buildSprites() {
  for (const k in DRAW) {
    const d = B[k], n = VARIANTS[k] || 1; SPR[k] = [];
    for (let i = 0; i < n; i++) SPR[k].push(makeSprite(d.w, d.h, (d.hgt || 1) + 0.9, (g, P, S) => DRAW[k](g, P, S, i), 6));
  }
  // 飾り
  SPR.deco = {};
  const mk = (name, n, fn) => { SPR.deco[name] = []; for (let i = 0; i < n; i++) SPR.deco[name].push(makeSprite(1, 1, 2.2, (g, P, S) => fn(g, P, S, i), 10)); };
  mk('palm', 6, (g, P, S, i) => palm(g, ...P(0.5, 0.5, 0), S, 100 + i));
  mk('palm2', 4, (g, P, S, i) => { palm(g, ...P(0.3, 0.4, 0), S, 200 + i); palm(g, ...P(0.65, 0.7, 0), S, 210 + i); });
  mk('acacia', 3, (g, P, S, i) => acacia(g, ...P(0.5, 0.5, 0), S, 300 + i));
  mk('bush', 4, (g, P, S, i) => bush(g, ...P(0.5, 0.5, 0), S, i % 2 ? '#7a8a44' : '#8a8f4c', 400 + i));
  mk('papyrus', 4, (g, P, S, i) => { papyrus(g, ...P(0.4, 0.5, 0), S, 500 + i); papyrus(g, ...P(0.7, 0.4, 0), S, 520 + i); });
  mk('rock', 4, (g, P, S, i) => { rock(g, ...P(0.5, 0.5, 0), S, 600 + i); if (i % 2) rock(g, ...P(0.2, 0.7, 0), S * 0.6, 610 + i); });
  mk('rockp', 4, (g, P, S, i) => { rock(g, ...P(0.5, 0.5, 0), S, 700 + i, '#c8b48a'); rock(g, ...P(0.7, 0.3, 0), S * 0.5, 710 + i, '#c8b48a'); });
}
