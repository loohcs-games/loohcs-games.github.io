'use strict';
// ===== カメラ =====
const Cam = { x: 0, y: 0, z: 1 };
let DPR = Math.min(2, window.devicePixelRatio || 1);
function W2S(u, v, z = 0) { return [(u - v) * TW / 2 * Cam.z + Cam.x, ((u + v) * TH / 2 - z * ZS) * Cam.z + Cam.y]; }
function S2W(sx, sy, z = 0) {
  const X = (sx - Cam.x) / Cam.z, Y = (sy - Cam.y) / Cam.z + z * ZS;
  const a = X / (TW / 2), b = Y / (TH / 2); return [(a + b) / 2, (b - a) / 2];
}
function setWorld(ctx, z) { const k = DPR * Cam.z; ctx.setTransform(k * TW / 2, k * TH / 2, -k * TW / 2, k * TH / 2, DPR * Cam.x, DPR * (Cam.y - z * ZS * Cam.z)); }
function setScreen(ctx) { ctx.setTransform(DPR, 0, 0, DPR, 0, 0); }
function pickTile(sx, sy) {
  let [u, v] = S2W(sx, sy, 1); const t = terrainAt(Math.floor(u), Math.floor(v));
  if (t === T.PLATEAU || t === T.BEDROCK) return [Math.floor(u), Math.floor(v), u, v];
  [u, v] = S2W(sx, sy, 0); return [Math.floor(u), Math.floor(v), u, v];
}

// ===== 地形の多角形 =====
const POLY = {};
function vpoly(fa, fb, step = 0.5) {
  const p = new Path2D(); let first = true;
  for (let v = WV0; v <= WV1 + 0.001; v += step) { const u = fa(v); first ? p.moveTo(u, v) : p.lineTo(u, v); first = false; }
  for (let v = WV1; v >= WV0 - 0.001; v -= step) p.lineTo(fb(v), v);
  p.closePath(); return p;
}
function buildPolys() {
  POLY.map = new Path2D(); POLY.map.rect(WU0, WV0, WU1 - WU0, WV1 - WV0);
  POLY.low = vpoly(v => edgeX(v), () => WU1);
  POLY.plateau = vpoly(() => WU0, v => edgeX(v));
  POLY.flood = vpoly(v => floodStart(v), v => eastEdge(v));
  POLY.floodSoft = vpoly(v => floodStart(v) - 0.7, v => eastEdge(v) + 0.7);
  POLY.grassEdge = vpoly(v => floodStart(v) - 0.25, v => floodStart(v) + 1.4);
  POLY.grassEdge.addPath(vpoly(v => eastEdge(v) - 1.6, v => eastEdge(v) + 0.25));
  POLY.out = new Path2D(); POLY.out.rect(WU0 - 50, WV0 - 50, WU1 - WU0 + 100, WV1 - WV0 + 100); POLY.out.rect(0, 0, MAP_W, MAP_H);
  POLY.river = vpoly(v => riverStart(v), v => riverEnd(v));
  POLY.riverMid = vpoly(v => riverStart(v) + 1.6, v => riverEnd(v) - 1.6);
  const c = new Path2D();
  c.moveTo(CANAL.u0, CANAL.v0); for (let v = CANAL.v0; v <= CANAL.v1; v += 0.25) c.lineTo(riverStart(v) + 0.6, v); c.lineTo(CANAL.u0, CANAL.v1); c.closePath();
  c.rect(BASIN.u0, BASIN.v0, BASIN.u1 - BASIN.u0, BASIN.v1 - BASIN.v0);
  POLY.canal = c;
  const b = new Path2D();
  const br = (a, fb) => { b.moveTo(a, 33); for (let v = 33; v <= 60; v += 0.5) b.lineTo(fb(v), v); b.lineTo(a, 60); b.closePath(); };
  b.rect(1.5, 33, 8.5, 27); br(14, v => edgeX(v) - 1.2);
  POLY.bedrock = b;
  // 崖の面
  POLY.cliff = [];
  for (let v = WV0; v < WV1; v += 0.25) {
    const a = [edgeX(v), v], c2 = [edgeX(v + 0.25), v + 0.25];
    const du = c2[0] - a[0], dv = c2[1] - a[1], L = Math.hypot(du, dv);
    const nu = dv / L, nv = -du / L;
    POLY.cliff.push({ a, b: c2, k: faceK(nu, nv) * 0.95, n: hash2(Math.round(v * 4), 3, 91) });
  }
}

// ===== 飾り（自然） =====
function decoAt(u, v, t) {
  const r = hash2(u, v, 501), r2 = hash2(u, v, 502);
  let k = null;
  {
    if (t === T.FLOOD) {
      const rs = riverStart(v + 0.5), re = riverEnd(v + 0.5), ee = eastEdge(v + 0.5);
      if (u + 0.5 > re) { if (u + 0.5 < re + 1.2 && r < 0.4) k = 'papyrus'; else if (u + 0.5 > ee - 2.5 && r < 0.3) k = r2 < 0.6 ? 'palm' : 'palm2'; else if (r < 0.025) k = 'palm'; }
      else if (u + 0.5 > rs - 1.3 && r < 0.4) k = 'papyrus';
      else if (u + 0.5 < floodStart(v + 0.5) + 1.5 && r < 0.18) k = r2 < 0.7 ? 'palm' : 'palm2';
      else if (r < 0.015) k = 'palm';
    } else if (t === T.DESERT) { if (r < 0.03) k = 'acacia'; else if (r < 0.06) k = 'bush'; else if (r < 0.075) k = 'rock'; }
    else if (t === T.PLATEAU) { if (!inReserve(u, v) && r < 0.04) k = 'rockp'; }
    else if (t === T.RIVER) {
      if ((u + 0.5 < riverStart(v + 0.5) + 0.9 || u + 0.5 > riverEnd(v + 0.5) - 0.9) && r < 0.3) k = 'papyrus';
    }
  }
  return k ? { x: u, y: v, k, vr: Math.floor(r2 * 10) } : null;
}
function genDeco() {
  const deco = [];
  for (let v = 0; v < MAP_H; v++) for (let u = 0; u < MAP_W; u++) { const o = decoAt(u, v, terrainAt(u, v)); if (o) deco.push(o); }
  return deco;
}
// 地図の外（遠くの景色）
const WORLD_DECO = [];
function genWorldDeco() {
  WORLD_DECO.length = 0;
  for (let v = WV0; v < WV1; v++) for (let u = WU0; u < WU1; u++) {
    if (u >= 0 && v >= 0 && u < MAP_W && v < MAP_H) continue;
    if (v > MAP_H + 8 && v < MAP_H + 26 && u > 24 && u < 45) continue;   // メンフィスの町
    if (u < 18 && v > MAP_H + 8) continue;                              // 先王のピラミッドのまわり
    const o = decoAt(u, v, terrainRaw(u, v)); if (o) WORLD_DECO.push(o);
  }
  // メンフィス（白い城壁の都）
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
    if (hash2(i, j, 77) < 0.2) continue;
    WORLD_DECO.push({ x: 26 + i * 2.6, y: MAP_H + 11 + j * 2.8, k: 'house', vr: (i * 3 + j) % 6, bld: true });
  }
  WORLD_DECO.push({ x: 42, y: MAP_H + 12, k: 'shrine', vr: 0, bld: true });
  WORLD_DECO.push({ x: 41, y: MAP_H + 17, k: 'granary', vr: 0, bld: true });
  // 先の王たちのピラミッド（南のサッカラ、ダハシュール）
  WORLD_DECO.push({ x: 4, y: MAP_H + 12, k: 'step', scenic: true });
  WORLD_DECO.push({ x: 2, y: MAP_H + 34, k: 'red', scenic: true });
  WORLD_DECO.push({ x: 3, y: MAP_H + 54, k: 'bent', scenic: true });
}
function scenicSprite(kind) {
  SPR.scenic = SPR.scenic || {};
  if (SPR.scenic[kind]) return SPR.scenic[kind];
  const n = kind === 'step' ? 9 : 13, H = kind === 'step' ? 3.8 : kind === 'red' ? 6.1 : 6.6;
  SPR.scenic[kind] = makeSprite(n, n, H + 0.5, (g, P, S) => {
    poly(g, rect3(P, -0.6, -0.6, n + 0.6, n + 0.6, 0), 'rgba(236,224,196,0.6)');
    if (kind === 'step') {
      for (let i = 0; i < 6; i++) { const a = i * 0.6, z0 = i * H / 6; box(g, P, S, a, a, n - a, n - a, z0, z0 + H / 6, '#d9c9a3', { tex: 'stone' }); }
      return;
    }
    const prof = kind === 'bent' ? [[0, 0], [0.47, 3.6], [1, H]] : [[0, 0], [1, H]];
    const inset = (z) => { for (let i = 1; i < prof.length; i++) { const [f0, z0] = prof[i - 1], [f1, z1] = prof[i]; if (z <= z1) return (n / 2) * (f0 + (f1 - f0) * (z - z0) / (z1 - z0)); } return n / 2; };
    for (let i = 1; i < prof.length; i++) {
      const za = prof[i - 1][1], zb = prof[i][1], ia = inset(za), ib = inset(zb);
      poly(g, [P(ia, n - ia, za), P(n - ia, n - ia, za), P(n - ib, n - ib, zb), P(ib, n - ib, zb)], '#ece2c8');
      poly(g, [P(n - ia, ia, za), P(n - ia, n - ia, za), P(n - ib, n - ib, zb), P(n - ib, ib, zb)], '#b2a68c');
    }
    g.strokeStyle = 'rgba(255,250,235,0.4)'; g.lineWidth = S; const a = P(n, n, 0), b = P(n / 2, n / 2, H); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  });
  return SPR.scenic[kind];
}

// ===== ピラミッドの形 =====
const LH = PYR.height / (PYR.layers + 1);
function pyrHeightNow() {
  const p = G.pyr;
  if (p.phase === 'survey') return 0;
  if (p.phase === 'build') return (p.layer + layerFrac()) * LH;
  return PYR.layers * LH;
}
function layerFrac() {
  const p = G.pyr; if (p.layer >= PYR.layers) return 0; const L = LAYER[p.layer];
  return Math.min(p.core / L.core, p.casing / L.casing, L.granite ? p.granitePl / L.granite : 1);
}
function insetAt(z) { return PYR.size / 2 * z / PYR.height; }
let pyrCache = null, pyrKey = '';
function pyrSprite() {
  const h = pyrHeightNow(), p = G.pyr;
  const key = Math.round(h * 150) + '|' + Math.round(p.polish / POLISH_WORK * 60) + '|' + p.phase + '|' + Math.round(p.survey / SURVEY_WORK * 20);
  if (key === pyrKey && pyrCache) return pyrCache;
  pyrKey = key;
  const n = PYR.size, H = PYR.height;
  pyrCache = makeSprite(n, n, H + 0.6, (g, P, S) => {
    if (p.phase === 'survey') return;
    const polishLine = p.phase === 'polish' ? H * (1 - p.polish / POLISH_WORK) : p.phase === 'done' ? -1 : H + 1;
    const capDone = p.phase === 'polish' || p.phase === 'done';
    const topZ = capDone ? PYR.layers * LH : h;
    const nb = Math.ceil(topZ / LH);
    for (let i = 0; i < nb; i++) {
      const za = i * LH, zb = Math.min(topZ, (i + 1) * LH); if (zb <= za) continue;
      const ia = insetAt(za), ib = insetAt(zb);
      const pol = za >= polishLine - 0.001;
      const base = pol ? '#efe5cc' : (i % 2 ? '#d9c7a3' : '#d4c19c');
      const south = [P(ia, n - ia, za), P(n - ia, n - ia, za), P(n - ib, n - ib, zb), P(ib, n - ib, zb)];
      const east = [P(n - ia, ia, za), P(n - ia, n - ia, za), P(n - ib, n - ib, zb), P(n - ib, ib, zb)];
      poly(g, south, sh(base, pol ? 1.02 : 0.98)); poly(g, east, sh(base, pol ? 0.7 : 0.66));
      if (!pol) {
        g.strokeStyle = 'rgba(70,50,25,0.35)'; g.lineWidth = 0.7 * S;
        for (const zz of [za, (za + zb) / 2]) {
          const ii = insetAt(zz);
          const s0 = P(ii, n - ii, zz), s1 = P(n - ii, n - ii, zz), e0 = P(n - ii, ii, zz);
          g.beginPath(); g.moveTo(s0[0], s0[1]); g.lineTo(s1[0], s1[1]); g.lineTo(e0[0], e0[1]); g.stroke();
        }
        g.strokeStyle = 'rgba(70,50,25,0.22)'; g.lineWidth = 0.5 * S;
        const zm = (za + zb) / 2, im = insetAt(zm);
        for (let t = 0.3 + (i % 2) * 0.15; t < n - 2 * im; t += 0.3 + hash2(i, Math.round(t * 10), 3) * 0.15) {
          for (const half of [0, 1]) {
            const zz0 = half ? zm : za, zz1 = half ? zb : zm, i0 = insetAt(zz0), i1 = insetAt(zz1);
            const tt = t + half * 0.14;
            if (tt > n - 2 * i1) continue;
            const a = P(i0 + tt, n - i0, zz0), b = P(i1 + tt, n - i1, zz1);
            g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
            const c = P(n - i0, i0 + tt, zz0), d = P(n - i1, i1 + tt, zz1);
            g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.stroke();
          }
        }
      } else {
        g.strokeStyle = 'rgba(150,130,100,0.12)'; g.lineWidth = 0.4 * S;
        const s0 = P(ia, n - ia, za), s1 = P(n - ia, n - ia, za), e0 = P(n - ia, ia, za);
        g.beginPath(); g.moveTo(s0[0], s0[1]); g.lineTo(s1[0], s1[1]); g.lineTo(e0[0], e0[1]); g.stroke();
      }
    }
    // 角の稜線
    const it = insetAt(topZ);
    g.strokeStyle = 'rgba(255,250,235,0.35)'; g.lineWidth = 1 * S;
    let a = P(n, n, 0), b = P(n - it, n - it, topZ); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    // 頂上の作業面
    if (!capDone && topZ > 0) {
      poly(g, rect3(P, it, it, n - it, n - it, topZ), '#cbb58e');
      g.save(); path(g, rect3(P, it, it, n - it, n - it, topZ)); g.clip();
      g.strokeStyle = 'rgba(90,70,40,0.3)'; g.lineWidth = 0.5 * S;
      for (let u = it; u < n - it; u += 0.25) { const q0 = P(u, it, topZ), q1 = P(u, n - it, topZ); g.beginPath(); g.moveTo(q0[0], q0[1]); g.lineTo(q1[0], q1[1]); g.stroke(); }
      for (let v = it; v < n - it; v += 0.25) { const q0 = P(it, v, topZ), q1 = P(n - it, v, topZ); g.beginPath(); g.moveTo(q0[0], q0[1]); g.lineTo(q1[0], q1[1]); g.stroke(); }
      // 次の段（積みかけ）
      const f = p.phase === 'build' ? layerFrac() : 0;
      if (f > 0.02) {
        const w = (n - 2 * it);
        for (let k = 0; k < 60 * f; k++) {
          const uu = it + 0.1 + hash2(k, p.layer, 1) * (w - 0.4), vv = it + 0.1 + hash2(k, p.layer, 2) * (w - 0.4);
          box(g, P, S, uu, vv, uu + 0.24, vv + 0.24, topZ, topZ + 0.09, '#d6c39b', { edge: false });
        }
      }
      g.restore();
    }
    if (capDone) {
      // 金の頂上石（ピラミディオン）
      const c0 = n / 2, r = it, hz = H;
      const s = [P(c0 - r, c0 + r, topZ), P(c0 + r, c0 + r, topZ), P(c0, c0, hz)];
      const e = [P(c0 + r, c0 - r, topZ), P(c0 + r, c0 + r, topZ), P(c0, c0, hz)];
      poly(g, s, '#f2c94c'); poly(g, e, '#b8862a');
      const t = P(c0, c0, hz); ell(g, t[0], t[1], 3 * S, 3 * S, 'rgba(255,250,200,0.9)');
    }
  });
  return pyrCache;
}
function rampGeom() {
  const p = G.pyr; let layers = p.ramp;
  if (p.phase === 'polish') layers = PYR.layers * (1 - p.polish / POLISH_WORK);
  if (p.phase === 'done') layers = 0;
  const z = layers * LH; if (z < 0.02) return null;
  const vTop = PYR.v0 + PYR.size - insetAt(z), len = z * RAMP.slope;
  return { z, vTop, vBase: vTop + len, len };
}
function rampZ(r, v) { return clamp(r.z * (1 - (v - r.vTop) / r.len), 0, r.z); }

// ===== 人 =====
function drawPerson(c, x, y, k, o) {
  const s = k * 0.95, ph = o.ph || 0, dir = o.dir || 1;
  c.fillStyle = 'rgba(30,20,8,0.28)'; c.beginPath(); c.ellipse(x + 1.2 * s, y, 3.4 * s, 1.3 * s, 0, 0, 7); c.fill();
  const skin = o.skin || '#7b4a2b', kilt = o.kilt || '#f0eadb';
  let bend = 0, lift = 0;
  if (o.pose === 'bend') bend = 3.2 * s;
  const sw = (o.pose === 'walk' || o.pose === 'pull') ? Math.sin(ph) * 1.8 * s : 0;
  // 脚
  c.strokeStyle = sh(skin, 0.85); c.lineWidth = 1.3 * s; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - 0.6 * s, y - 5.2 * s); c.lineTo(x - 0.8 * s + sw, y - 0.2 * s);
  c.moveTo(x + 0.6 * s, y - 5.2 * s); c.lineTo(x + 0.8 * s - sw, y - 0.2 * s); c.stroke();
  const hipY = y - 5 * s, shY = y - 10.4 * s + bend * 0.5, hx = x + bend * dir;
  if (o.female) {
    c.fillStyle = kilt; c.beginPath(); c.moveTo(hx - 1.4 * s, shY + 0.6 * s); c.lineTo(hx + 1.4 * s, shY + 0.6 * s); c.lineTo(x + 2 * s, y - 1.5 * s); c.lineTo(x - 2 * s, y - 1.5 * s); c.closePath(); c.fill();
  } else {
    // 胴
    c.fillStyle = skin; c.beginPath(); c.moveTo(x - 1.4 * s, hipY - 1.6 * s); c.lineTo(hx - 1.6 * s, shY); c.lineTo(hx + 1.6 * s, shY); c.lineTo(x + 1.4 * s, hipY - 1.6 * s); c.closePath(); c.fill();
    // 腰布（シェンティ）
    c.fillStyle = kilt; c.beginPath(); c.moveTo(x - 1.6 * s, hipY - 2 * s); c.lineTo(x + 1.6 * s, hipY - 2 * s); c.lineTo(x + 2 * s, hipY + 1.2 * s); c.lineTo(x - 2 * s, hipY + 1.2 * s); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(x + 0.4 * s, hipY - 2 * s, 1.4 * s, 3.2 * s);
  }
  // 腕
  c.strokeStyle = skin; c.lineWidth = 1.1 * s;
  c.beginPath();
  const ax = hx, ay = shY + 0.5 * s;
  if (o.pose === 'pull') { c.moveTo(ax, ay); c.lineTo(ax + 3.6 * s * dir, ay + 1.4 * s); }
  else if (o.pose === 'hammer') { const up = (Math.sin(ph * 2) + 1) / 2; c.moveTo(ax + 1 * s, ay); c.lineTo(ax + 3 * s * dir, ay - 3.5 * s * up + 1.5 * s);
    c.stroke(); c.strokeStyle = '#6a4a2a'; c.lineWidth = 1.6 * s; c.beginPath(); c.moveTo(ax + 3 * s * dir, ay - 3.5 * s * up + 1.5 * s); c.lineTo(ax + 4.4 * s * dir, ay - 4.6 * s * up + 0.6 * s); }
  else if (o.pose === 'carry') { c.moveTo(ax - 1.2 * s, ay); c.lineTo(ax - 1.4 * s, ay - 3.4 * s); c.moveTo(ax + 1.2 * s, ay); c.lineTo(ax + 1.4 * s, ay - 3.4 * s); }
  else if (o.pose === 'bend') { const sw2 = Math.sin(ph * 1.5) * 1.2 * s; c.moveTo(ax, ay); c.lineTo(ax + 1.4 * s * dir + sw2, y - 2.2 * s); }
  else if (o.pose === 'staff') { c.moveTo(ax + 1 * s, ay); c.lineTo(ax + 2.6 * s, ay + 2.5 * s); }
  else { c.moveTo(ax - 1.2 * s, ay); c.lineTo(ax - 1.5 * s - sw * 0.4, ay + 4 * s); c.moveTo(ax + 1.2 * s, ay); c.lineTo(ax + 1.5 * s + sw * 0.4, ay + 4 * s); }
  c.stroke();
  if (o.pose === 'staff') { c.strokeStyle = '#5a3a1e'; c.lineWidth = 0.9 * s; c.beginPath(); c.moveTo(hx + 2.6 * s, y - 13.5 * s); c.lineTo(hx + 2.6 * s, y); c.stroke(); }
  // 頭
  const hy = shY - 2 * s;
  c.fillStyle = skin; c.beginPath(); c.arc(hx, hy, 1.75 * s, 0, 7); c.fill();
  c.fillStyle = o.hair || '#1a120c'; c.beginPath(); c.arc(hx - 0.3 * s * dir, hy - 0.35 * s, 1.85 * s, Math.PI * 0.95, Math.PI * 2.1); c.fill();
  if (o.female) { c.fillRect(hx - 1.9 * s, hy - 0.4 * s, 3.8 * s, 2.8 * s); c.fillStyle = skin; c.beginPath(); c.arc(hx + 0.2 * s * dir, hy + 0.3 * s, 1.25 * s, 0, 7); c.fill(); }
  if (o.pose === 'carry') {
    c.fillStyle = o.load || '#a06a3a'; c.beginPath(); c.ellipse(hx, hy - 2.6 * s, 2.6 * s, 1.5 * s, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(hx + 0.6 * s, hy - 2.3 * s, 1.8 * s, 0.8 * s, 0, 0, 7); c.fill();
  }
}

// ===== 船 =====
function drawBoat(c, u, v, au, av, k, o) {
  // (au,av): 進む向き。o.sail: 帆を張る（南へ上るとき）
  const m = Math.hypot(au, av) || 1; au /= m; av /= m;
  const bu = -av, bv = au, L = o.len || 1.1, Wd = o.beam || 0.2, zw = o.z || 0;
  const Q = (a, b, z) => W2S(u + au * a + bu * b, v + av * a + bv * b, z);
  const side = (sd, z) => { const arr = []; for (let i = 0; i <= 12; i++) { const a = -L + 2 * L * i / 12, w = Wd * Math.pow(Math.max(0, 1 - (a / L) ** 2), 0.6); arr.push(Q(a, sd * w, z + 0.18 * (a / L) ** 2)); } return arr; };
  const cs = Q(0, 0, zw);
  c.fillStyle = 'rgba(10,30,40,0.22)'; c.beginPath(); c.ellipse(cs[0] + 2 * k, cs[1] + 2 * k, 30 * L * k, 9 * L * k, 0, 0, 7); c.fill();
  const w0 = Q(-L * 1.7, -0.25, zw), w1 = Q(-L * 1.7, 0.25, zw), w2 = Q(-L * 0.9, 0, zw);
  c.strokeStyle = 'rgba(230,240,240,0.3)'; c.lineWidth = 1 * k; c.beginPath(); c.moveTo(w0[0], w0[1]); c.lineTo(w2[0], w2[1]); c.lineTo(w1[0], w1[1]); c.stroke();
  const hc = o.hull || '#8a5a32';
  const top1 = side(1, zw + 0.1), top2 = side(-1, zw + 0.1);
  path(c, top2.concat(side(-1, zw - 0.01).reverse())); c.fillStyle = sh(hc, 0.85); c.fill();
  path(c, top1.concat(side(1, zw - 0.01).reverse())); c.fillStyle = sh(hc, 0.62); c.fill();
  path(c, top1.concat(top2.slice().reverse())); c.fillStyle = sh(hc, 1.15); c.fill();
  c.strokeStyle = 'rgba(40,20,5,0.35)'; c.lineWidth = 0.5 * k;
  for (let a = -0.7; a <= 0.7; a += 0.2) { const p0 = Q(a * L, -Wd * 0.8, zw + 0.1), p1 = Q(a * L, Wd * 0.8, zw + 0.1); c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke(); }
  for (const e of [-1, 1]) { const a = Q(e * L, 0, zw + 0.28), b = Q(e * (L + 0.16), 0, zw + 0.5); c.strokeStyle = sh(hc, 0.9); c.lineWidth = 2.4 * k; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  const bx = (a0, a1, b0, b1, z0, z1, col) => {
    poly(c, [Q(a0, b1, z0), Q(a1, b1, z0), Q(a1, b1, z1), Q(a0, b1, z1)], sh(col, 0.9));
    poly(c, [Q(a1, b0, z0), Q(a1, b1, z0), Q(a1, b1, z1), Q(a1, b0, z1)], sh(col, 0.68));
    poly(c, [Q(a0, b0, z0), Q(a0, b1, z0), Q(a0, b1, z1), Q(a0, b0, z1)], sh(col, 0.8));
    poly(c, [Q(a0, b0, z1), Q(a1, b0, z1), Q(a1, b1, z1), Q(a0, b1, z1)], sh(col, 1.1));
  };
  if (o.cargo) {
    const col = o.cargo === 'granite' ? '#b0605a' : o.cargo === 'casing' ? '#eee6d2' : o.cargo === 'wood' ? '#8a4a28' : o.cargo === 'grain' ? '#d8c08a' : o.cargo === 'stone' ? '#d6c49c' : '#b87a3a';
    for (let i = 0; i < 3; i++) { const a = (i - 0.6) * 0.3 * L; bx(a - 0.12, a + 0.12, -0.12, 0.12, zw + 0.1, zw + 0.24, col); }
  }
  bx(-L * 0.72, -L * 0.45, -0.09, 0.09, zw + 0.1, zw + 0.26, '#c9a46a');
  { const a = Q(-L * 0.95, 0.06, zw + 0.32), b = Q(-L * 1.25, 0.16, zw - 0.02); c.strokeStyle = '#5a3a1e'; c.lineWidth = 1.2 * k; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  if (o.sail) {
    const m0 = Q(0.1, 0, zw + 0.1), m1 = Q(0.1, 0, zw + 1.3);
    c.strokeStyle = '#5a3a1e'; c.lineWidth = 1.4 * k; c.beginPath(); c.moveTo(m0[0], m0[1]); c.lineTo(m1[0], m1[1]); c.stroke();
    const bil = Math.sin(performance.now() / 700 + u) * 0.04;
    const s = [Q(-0.18, 0.03 + bil, zw + 0.38), Q(0.38, 0.03 + bil, zw + 0.38), Q(0.38, 0.03, zw + 1.24), Q(-0.18, 0.03, zw + 1.24)];
    const gr = c.createLinearGradient(s[0][0], s[0][1], s[1][0], s[1][1]); gr.addColorStop(0, '#f2ece0'); gr.addColorStop(1, '#c8bfae');
    path(c, s); c.fillStyle = gr; c.fill(); c.strokeStyle = 'rgba(90,70,40,0.5)'; c.lineWidth = 0.6 * k; c.stroke();
    const y0 = Q(-0.2, 0.03, zw + 1.26), y1 = Q(0.4, 0.03, zw + 1.26); c.strokeStyle = '#5a3a1e'; c.lineWidth = 1 * k; c.beginPath(); c.moveTo(y0[0], y0[1]); c.lineTo(y1[0], y1[1]); c.stroke();
    const p = Q(-L * 0.85, 0, zw + 0.1); drawPerson(c, p[0], p[1], k * 0.8, { pose: 'stand' });
  } else {
    for (let i = 0; i < 5; i++) {
      const a = (-0.3 + i * 0.17) * L, sw = Math.sin(performance.now() / 400 + i * 0.2) * 0.12;
      for (const sd of [-1, 1]) { const p0 = Q(a, sd * Wd * 0.8, zw + 0.14), p1 = Q(a + sw, sd * (Wd + 0.38), zw - 0.02); c.strokeStyle = '#6a4a28'; c.lineWidth = 0.9 * k; c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke(); }
      const p = Q(a, 0, zw + 0.1); drawPerson(c, p[0], p[1], k * 0.72, { pose: 'pull', ph: performance.now() / 400 + i * 0.2 });
    }
  }
}

// ===== ソリの一団 =====
function drawSledgeTeam(c, u, v, z, du, dv, k, loaded, ph, kind) {
  const items = [];
  const pu = -dv, pv = du;   // 横方向
  const blockCol = kind === 'granite' ? '#b4645a' : kind === 'casing' ? '#efe8d6' : '#d6c49c';
  items.push({ d: u + v, f: () => {
    // ソリ
    const P = (a, b, zz) => W2S(u + du * a + pu * b, v + dv * a + pv * b, z + zz);
    c.strokeStyle = '#6a4424'; c.lineWidth = 1.6 * k;
    for (const b of [-0.1, 0.1]) { const a0 = P(-0.22, b, 0.02), a1 = P(0.26, b, 0.02), a2 = P(0.32, b, 0.08); c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(a1[0], a1[1]); c.lineTo(a2[0], a2[1]); c.stroke(); }
    if (loaded) {
      const s = 0.14, zz0 = z + 0.04, zz1 = z + (kind === 'granite' ? 0.2 : 0.2);
      const Q = (a, b, zz) => W2S(u + a, v + b, zz);
      poly(c, [Q(-s, s, zz0), Q(s, s, zz0), Q(s, s, zz1), Q(-s, s, zz1)], sh(blockCol, 0.92));
      poly(c, [Q(s, -s, zz0), Q(s, s, zz0), Q(s, s, zz1), Q(s, -s, zz1)], sh(blockCol, 0.66));
      poly(c, [Q(-s, -s, zz1), Q(s, -s, zz1), Q(s, s, zz1), Q(-s, s, zz1)], sh(blockCol, 1.08));
    }
  } });
  const n = loaded ? 8 : 4;
  const front = W2S(u + du * 0.3, v + dv * 0.3, z + 0.08);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 2), side = i % 2 ? 1 : -1;
    const a = 0.55 + row * 0.24, b = side * 0.1;
    const wu = u + du * a + pu * b, wv = v + dv * a + pv * b;
    const sp = W2S(wu, wv, z);
    items.push({ d: wu + wv, f: () => {
      if (loaded && row === 0) { c.strokeStyle = 'rgba(120,95,55,0.9)'; c.lineWidth = 0.6 * k; c.beginPath(); c.moveTo(front[0], front[1]); const far = W2S(u + du * (0.55 + (n / 2 - 1) * 0.24) + pu * b, v + dv * (0.55 + (n / 2 - 1) * 0.24) + pv * b, z + 0.15); c.lineTo(far[0], far[1]); c.stroke(); }
      drawPerson(c, sp[0], sp[1], k, { pose: loaded ? 'pull' : 'walk', ph: ph + i * 0.8, dir: (du - dv) >= 0 ? 1 : -1 });
    } });
  }
  if (loaded) {
    const wu = u + du * 0.38 + pu * 0.22, wv = v + dv * 0.38 + pv * 0.22, sp = W2S(wu, wv, z);
    items.push({ d: wu + wv, f: () => { drawPerson(c, sp[0], sp[1], k, { pose: 'carry', ph, load: '#b0703e' }); } });
  }
  items.sort((a, b) => a.d - b.d); for (const it of items) it.f();
}

// ===== 毎フレームの描画 =====
const FX = { smoke: [], time: 0 };
function drawFrame(ctx, W, H) {
  const t = FX.time;
  setScreen(ctx);
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#c9a874'); bg.addColorStop(1, '#8a6a44');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // 地図の外の砂漠（ぼかし）
  // 低い土地
  setWorld(ctx, 0);
  ctx.fillStyle = pat(ctx, 'sand'); ctx.fill(POLY.map);
  ctx.globalAlpha = 0.35; ctx.fillStyle = pat(ctx, 'silt'); ctx.fill(POLY.floodSoft); ctx.globalAlpha = 1;
  ctx.fillStyle = pat(ctx, 'silt'); ctx.fill(POLY.flood);
  ctx.globalAlpha = 0.45; ctx.fillStyle = pat(ctx, 'east'); ctx.fill(POLY.grassEdge); ctx.globalAlpha = 1;
  // 水
  drawWater(ctx, POLY.river, t, true); drawWater(ctx, POLY.canal, t, false);
  ctx.save(); ctx.clip(POLY.low); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.7; ctx.drawImage(TEX.macro, WU0, WV0, WU1 - WU0, WV1 - WV0); ctx.restore();
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  // 畑
  for (const b of G.bld) if (b.t === 'field') drawField(ctx, b);
  // 増水
  drawFlood(ctx, t);
  // 崖
  drawCliff(ctx);
  // 台地
  setWorld(ctx, 1);
  ctx.fillStyle = pat(ctx, 'plateau'); ctx.fill(POLY.plateau);
  ctx.globalAlpha = 0.9; ctx.fillStyle = pat(ctx, 'bedrock'); ctx.fill(POLY.bedrock); ctx.globalAlpha = 1;
  ctx.save(); ctx.clip(POLY.plateau); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.7; ctx.drawImage(TEX.macro, WU0, WV0, WU1 - WU0, WV1 - WV0); ctx.restore();
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  drawPyrGround(ctx);
  // 地図の外はうっすら霞む（でも世界は続いている）
  setWorld(ctx, 0); ctx.fillStyle = 'rgba(236,220,186,0.13)'; ctx.fill(POLY.out, 'evenodd');
  if (UI.place) { ctx.lineWidth = 0.08; ctx.setLineDash([0.5, 0.4]); ctx.strokeStyle = 'rgba(255,240,200,0.6)'; ctx.strokeRect(0, 0, MAP_W, MAP_H); ctx.setLineDash([]); }
  setScreen(ctx);
  if (UI.place) drawPlaceGrid(ctx);
  drawShadows(ctx);
  drawObjects(ctx, t);
  drawSmoke(ctx);
  drawOverlays(ctx);
}
function drawWater(ctx, poly, t, river) {
  ctx.fillStyle = pat(ctx, 'waterbase'); ctx.fill(poly);
  if (river) { ctx.globalAlpha = 0.35; ctx.fillStyle = '#123c4a'; ctx.fill(POLY.riverMid); ctx.globalAlpha = 1; }
  const p = pat(ctx, 'waves');
  p.setTransform(new DOMMatrix([1 / TPX, 0, 0, 1 / TPX, Math.sin(t * 0.3) * 0.2, -t * (river ? 0.35 : 0.05)]));
  ctx.fillStyle = p; ctx.fill(poly);
  p.setTransform(new DOMMatrix([1 / TPX * 1.7, 0, 0, 1 / TPX * 1.7, 0.5, -t * (river ? 0.22 : 0.03) + 3]));
  ctx.globalAlpha = 0.6; ctx.fill(poly); ctx.globalAlpha = 1;
  if (river) {
    ctx.lineWidth = 0.3; ctx.strokeStyle = 'rgba(48,36,22,0.45)';
    ctx.beginPath(); for (let v = WV0; v <= WV1; v += 0.5) { const u = riverStart(v); v > WV0 ? ctx.lineTo(u, v) : ctx.moveTo(u, v); } ctx.stroke();
    ctx.beginPath(); for (let v = WV0; v <= WV1; v += 0.5) { const u = riverEnd(v); v > WV0 ? ctx.lineTo(u, v) : ctx.moveTo(u, v); } ctx.stroke();
    ctx.lineWidth = 0.08; ctx.strokeStyle = `rgba(235,240,235,${0.35 + Math.sin(t * 1.3) * 0.1})`;
    ctx.beginPath(); for (let v = WV0; v <= WV1; v += 0.5) { const u = riverStart(v) + 0.22 + Math.sin(v * 1.3 + t) * 0.05; v > WV0 ? ctx.lineTo(u, v) : ctx.moveTo(u, v); } ctx.stroke();
  } else {
    ctx.lineWidth = 0.12; ctx.strokeStyle = '#cbb894'; ctx.stroke(poly);
  }
}
function drawFlood(ctx, t) {
  const L = G.flood.level; if (L < 0.01) return;
  const p = new Path2D(), wet = new Path2D();
  const side = (fe, base, dw) => {
    let first = true;
    for (let v = WV0; v <= WV1; v += 0.5) { const u = fe(v); first ? (p.moveTo(u, v), wet.moveTo(u + dw, v)) : (p.lineTo(u, v), wet.lineTo(u + dw, v)); first = false; }
    for (let v = WV1; v >= WV0; v -= 0.5) { const u = base(v); p.lineTo(u, v); wet.lineTo(u, v); }
    p.closePath(); wet.closePath();
  };
  side(v => floodEdgeU(v, L), v => riverStart(v) + 0.5, -0.8);
  side(v => floodEdgeE(v, L), v => riverEnd(v) - 0.5, 0.8);
  ctx.globalAlpha = 0.3; ctx.fillStyle = '#2a2014'; ctx.fill(wet); ctx.globalAlpha = 0.88;
  ctx.fillStyle = pat(ctx, 'waterbase'); ctx.fill(p);
  ctx.globalAlpha = 0.25; ctx.fillStyle = '#7a5a30'; ctx.fill(p); ctx.globalAlpha = 1;
  const wp = pat(ctx, 'waves'); wp.setTransform(new DOMMatrix([1 / TPX, 0, 0, 1 / TPX, t * 0.05, -t * 0.08])); ctx.globalAlpha = 0.7; ctx.fillStyle = wp; ctx.fill(p); ctx.globalAlpha = 1;
  ctx.lineWidth = 0.1; ctx.strokeStyle = 'rgba(230,225,200,0.5)';
  for (const fe of [v => floodEdgeU(v, L), v => floodEdgeE(v, L)]) {
    ctx.beginPath(); for (let v = WV0; v <= WV1; v += 0.5) { const u = fe(v) + Math.sin(v * 2 + t * 1.5) * 0.04; v > WV0 ? ctx.lineTo(u, v) : ctx.moveTo(u, v); } ctx.stroke();
  }
}
function drawCliff(ctx) {
  setScreen(ctx);
  for (const s of POLY.cliff) {
    const a0 = W2S(s.a[0], s.a[1], 0), b0 = W2S(s.b[0], s.b[1], 0), b1 = W2S(s.b[0], s.b[1], 1), a1 = W2S(s.a[0], s.a[1], 1);
    const col = sh('#c9a676', (0.62 + 0.4 * s.k) * (0.95 + s.n * 0.1));
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(b0[0], b0[1]); ctx.lineTo(b1[0], b1[1] - 0.5); ctx.lineTo(a1[0], a1[1] - 0.5); ctx.closePath(); ctx.fill();
  }
  // 地層の線
  ctx.strokeStyle = 'rgba(80,55,30,0.3)'; ctx.lineWidth = 1 * Cam.z;
  for (const z of [0.28, 0.52, 0.8]) {
    ctx.beginPath(); for (let i = 0; i < POLY.cliff.length; i++) { const s = POLY.cliff[i], p = W2S(s.a[0], s.a[1], z + Math.sin(i * 0.7) * 0.03); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,240,210,0.35)'; ctx.lineWidth = 1.2 * Cam.z;
  ctx.beginPath(); for (let i = 0; i < POLY.cliff.length; i++) { const s = POLY.cliff[i], p = W2S(s.a[0], s.a[1], 1); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke();
}
function drawField(ctx, b) {
  const d = b.d, u0 = b.x + 0.06, v0 = b.y + 0.06, w = 2.88;
  ctx.save(); ctx.beginPath(); ctx.rect(u0, v0, w, w); ctx.clip();
  const fill = (name, a = 1, uu = u0, ww = w) => { ctx.globalAlpha = a; ctx.fillStyle = pat(ctx, name); ctx.fillRect(uu, v0, ww, w); ctx.globalAlpha = 1; };
  if (b.built < 1) { fill('silt'); fill('f_soil', 0.3 + 0.7 * b.built, u0, w * b.built); }
  else if (d.harv > 0) { fill('f_ripe'); fill('f_stubble', 1, u0, w * Math.min(1, d.harv)); }
  else if (d.grow >= 1) fill('f_ripe');
  else if (d.grow > 0.3) { fill('f_green'); if (d.grow > 0.75) fill('f_ripe', (d.grow - 0.75) * 4); }
  else if (d.sow > 0) { fill('f_soil'); fill('f_sprout', Math.min(1, d.sow) * (0.4 + d.grow * 2), u0, w * Math.min(1, d.sow)); if (d.grow > 0.15) fill('f_green', (d.grow - 0.15) * 6); }
  else if (d.mud) fill('f_mud');
  else if (d.stub) fill('f_stubble');
  else fill('f_soil');
  ctx.restore();
  // あぜと水路
  ctx.lineWidth = 0.08; ctx.strokeStyle = 'rgba(120,96,64,0.9)'; ctx.strokeRect(b.x + 0.04, b.y + 0.04, 2.92, 2.92);
  ctx.lineWidth = 0.04; ctx.strokeStyle = 'rgba(70,52,34,0.7)'; ctx.beginPath(); ctx.moveTo(b.x + 1.5, b.y + 0.06); ctx.lineTo(b.x + 1.5, b.y + 2.94); ctx.stroke();
}
function drawPyrGround(ctx) {
  // z=1 の状態で呼ぶ
  const p = G.pyr, f = p.phase === 'survey' ? p.survey / SURVEY_WORK : 1;
  const u0 = PYR.u0 - 0.6, v0 = PYR.v0 - 0.6, n = PYR.size + 1.2;
  ctx.globalAlpha = 0.25 + 0.75 * f; ctx.fillStyle = pat(ctx, 'leveled');
  ctx.fillRect(u0, v0, n, n * Math.max(0.05, f)); ctx.globalAlpha = 1;
  // 測量の縄と杭
  ctx.lineWidth = 0.04; ctx.strokeStyle = 'rgba(120,60,30,0.7)'; ctx.strokeRect(PYR.u0, PYR.v0, PYR.size, PYR.size);
  if (p.phase === 'survey') {
    ctx.strokeStyle = 'rgba(120,60,30,0.35)'; ctx.lineWidth = 0.025;
    for (let i = 1; i < PYR.size; i++) { ctx.beginPath(); ctx.moveTo(PYR.u0 + i, PYR.v0); ctx.lineTo(PYR.u0 + i, PYR.v0 + PYR.size * f); ctx.stroke(); }
    // 水平を出すための溝
    for (let i = 1; i < PYR.size; i += 2) { ctx.fillStyle = 'rgba(70,60,40,0.25)'; ctx.fillRect(PYR.u0 + 0.2, PYR.v0 + i, PYR.size * f - 0.4, 0.08); }
  }
  // 傾斜路の床（通り道）
  const r = rampGeom();
  ctx.fillStyle = 'rgba(160,130,90,0.4)'; ctx.fillRect(RAMP.u0 - 0.3, PYR.v0 + PYR.size, RAMP.u1 - RAMP.u0 + 0.6, r ? r.vBase - PYR.v0 - PYR.size + 1.5 : 1);
}
function drawPlaceGrid(ctx) {
  const pl = UI.place; if (!pl || pl.tu === undefined) return;
  const d = B[pl.type];
  const ok = canPlace(pl.type, pl.tu, pl.tv);
  for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) {
    const u = pl.tu + i, v = pl.tv + j, z = elevAt(u, v);
    const tok = tileOK(pl.type, u, v);
    const a = W2S(u, v, z), b = W2S(u + 1, v, z), c = W2S(u + 1, v + 1, z), e = W2S(u, v + 1, z);
    ctx.fillStyle = tok && ok.ok ? 'rgba(120,220,120,0.35)' : 'rgba(230,70,50,0.4)';
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(e[0], e[1]); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.stroke();
  }
}
function hull(pts) {
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop(); return lo.concat(up);
}
function shadowOf(pth, u0, v0, u1, v1, z, h) {
  const su = SHADOW_DIR[0] * h, sv = SHADOW_DIR[1] * h;
  const pts = [[u0, v0], [u1, v0], [u1, v1], [u0, v1], [u0 + su, v0 + sv], [u1 + su, v0 + sv], [u1 + su, v1 + sv], [u0 + su, v1 + sv]].map(q => W2S(q[0], q[1], z));
  const hp = hull(pts); pth.moveTo(hp[0][0], hp[0][1]); for (let i = 1; i < hp.length; i++) pth.lineTo(hp[i][0], hp[i][1]); pth.closePath();
}
function drawShadows(ctx) {
  const pth = new Path2D();
  for (const b of G.bld) {
    const d = B[b.t]; if (!d.hgt || d.decor) continue;
    const z = elevAt(b.x, b.y), h = d.hgt * 0.75 * (b.built < 1 ? b.built : 1);
    if (h > 0.05) shadowOf(pth, b.x + 0.15, b.y + 0.15, b.x + d.w - 0.15, b.y + d.h - 0.15, z, h);
  }
  // ピラミッド
  const h = pyrHeightNow() + ((G.pyr.phase === 'polish' || G.pyr.phase === 'done') ? LH : 0);
  if (h > 0) {
    const n = PYR.size, it = insetAt(h), su = SHADOW_DIR[0] * h * 0.85, sv = SHADOW_DIR[1] * h * 0.85;
    const pts = [[0, 0], [n, 0], [n, n], [0, n], [it + su, it + sv], [n - it + su, it + sv], [n - it + su, n - it + sv], [it + su, n - it + sv]].map(q => W2S(PYR.u0 + q[0], PYR.v0 + q[1], 1));
    const hp = hull(pts); pth.moveTo(hp[0][0], hp[0][1]); for (let i = 1; i < hp.length; i++) pth.lineTo(hp[i][0], hp[i][1]); pth.closePath();
  }
  ctx.fillStyle = 'rgba(50,30,12,0.26)'; ctx.fill(pth, 'nonzero');
}
function drawSprite(ctx, sp, ax, ay, alpha) {
  const z = Cam.z;
  if (alpha !== undefined) ctx.globalAlpha = alpha;
  ctx.drawImage(sp.c, ax - sp.ox / sp.S * z, ay - sp.oy / sp.S * z, sp.c.width / sp.S * z, sp.c.height / sp.S * z);
  ctx.globalAlpha = 1;
}
function visible(sx, sy, m = 300) { return sx > -m * Cam.z && sy > -m * Cam.z && sx < VIEW.w + m * Cam.z && sy < VIEW.h + m * 1.5 * Cam.z; }
const VIEW = { w: 800, h: 600 };
function drawObjects(ctx, t) {
  const L = [];
  for (const b of G.bld) {
    if (b.t === 'field') continue;
    const d = B[b.t], z = elevAt(b.x, b.y), a = W2S(b.x, b.y, z);
    if (!visible(a[0], a[1], 200)) continue;
    L.push({ d: b.x + b.y + (d.w + d.h) / 2, f: () => drawBuilding(ctx, b, a, d, z, t) });
  }
  for (const o of WORLD_DECO) {
    const z = elevAt(o.x, o.y), a = W2S(o.x, o.y, z);
    if (o.scenic) { if (!visible(a[0], a[1], 700)) continue; const sp = scenicSprite(o.k); L.push({ d: o.x + o.y + 7, f: () => drawSprite(ctx, sp, a[0], a[1]) }); continue; }
    if (!visible(a[0], a[1], 120)) continue;
    const arr = o.bld ? SPR[o.k] : SPR.deco[o.k]; const sp = arr[o.vr % arr.length];
    L.push({ d: o.x + o.y + (o.bld ? 2 : 1), f: () => drawSprite(ctx, sp, a[0], a[1]) });
  }
  for (const o of G.deco) {
    const z = elevAt(o.x, o.y), a = W2S(o.x, o.y, z); if (!visible(a[0], a[1], 120)) continue;
    const arr = SPR.deco[o.k]; const sp = arr[o.vr % arr.length];
    L.push({ d: o.x + o.y + 1, f: () => drawSprite(ctx, sp, a[0], a[1]) });
  }
  // ピラミッド
  if (G.pyr.phase !== 'survey') {
    const sp = pyrSprite(), a = W2S(PYR.u0, PYR.v0, 1);
    L.push({ d: PYR.cu + PYR.cv, f: () => drawSprite(ctx, sp, a[0], a[1]) });
  }
  const r = rampGeom();
  if (r) {
    for (let v = r.vTop; v < r.vBase; v += 1) {
      const va = v, vb = Math.min(r.vBase, v + 1);
      const d = (RAMP.u0 + RAMP.u1) / 2 + (va + vb) / 2 + (va < PYR.v0 + PYR.size ? 30 : 0);
      L.push({ d, f: () => drawRampSeg(ctx, r, va, vb) });
    }
  }
  LIFE.collect(L, t);
  L.sort((a, b) => a.d - b.d);
  for (const it of L) it.f();
}
function drawBuilding(ctx, b, a, d, z, t) {
  const arr = SPR[b.t]; if (!arr) return;
  const sp = arr[b.vr % arr.length];
  if (b.built < 1) {
    drawSprite(ctx, sp, a[0], a[1], 0.18 + 0.55 * b.built);
    // 足場
    const h = (d.hgt || 0.5) * b.built;
    ctx.strokeStyle = 'rgba(110,75,40,0.95)'; ctx.lineWidth = 1.2 * Cam.z;
    for (const [i, j] of [[0.1, 0.1], [d.w - 0.1, 0.1], [d.w - 0.1, d.h - 0.1], [0.1, d.h - 0.1]]) {
      const p0 = W2S(b.x + i, b.y + j, z), p1 = W2S(b.x + i, b.y + j, z + h + 0.15);
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
    }
    ctx.setLineDash([4 * Cam.z, 3 * Cam.z]); ctx.strokeStyle = 'rgba(255,230,180,0.8)'; ctx.lineWidth = 1;
    const c = [W2S(b.x, b.y, z), W2S(b.x + d.w, b.y, z), W2S(b.x + d.w, b.y + d.h, z), W2S(b.x, b.y + d.h, z)];
    path(ctx, c); ctx.stroke(); ctx.setLineDash([]);
    const bp = W2S(b.x + d.w - 0.4, b.y + d.h - 0.4, z);
    ctx.fillStyle = '#9a7048'; ctx.fillRect(bp[0] - 5 * Cam.z, bp[1] - 6 * Cam.z, 10 * Cam.z, 6 * Cam.z);
    ctx.fillStyle = '#b8895a'; ctx.fillRect(bp[0] - 5 * Cam.z, bp[1] - 8 * Cam.z, 10 * Cam.z, 2 * Cam.z);
    return;
  }
  drawSprite(ctx, sp, a[0], a[1]);
  if (b === UI.sel) {
    ctx.strokeStyle = '#ffd36a'; ctx.lineWidth = 2;
    const c = [W2S(b.x, b.y, z), W2S(b.x + d.w, b.y, z), W2S(b.x + d.w, b.y + d.h, z), W2S(b.x, b.y + d.h, z)];
    path(ctx, c); ctx.stroke();
  }
}
function drawRampSeg(ctx, r, va, vb) {
  const za = rampZ(r, va), zb = rampZ(r, vb), u0 = RAMP.u0, u1 = RAMP.u1;
  const P = (u, v, z) => W2S(u, v, 1 + z);
  const east = [P(u1, va, 0), P(u1, vb, 0), P(u1, vb, zb), P(u1, va, za)];
  poly(ctx, east, '#9c7c56');
  ctx.save(); path(ctx, east); ctx.clip(); ctx.strokeStyle = 'rgba(60,38,18,0.35)'; ctx.lineWidth = 0.7 * Cam.z;
  for (let z = 0.08; z < Math.max(za, zb); z += 0.08) { const a = P(u1, va, z), b = P(u1, vb, z); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
  ctx.restore();
  const top = [P(u0, va, za), P(u1, va, za), P(u1, vb, zb), P(u0, vb, zb)];
  poly(ctx, top, '#c2a27a');
  ctx.strokeStyle = 'rgba(90,60,30,0.55)'; ctx.lineWidth = 0.9 * Cam.z;
  for (let v = Math.ceil(va * 4) / 4; v < vb; v += 0.25) { const z = rampZ(r, v), a = P(u0 + 0.1, v, z), b = P(u1 - 0.1, v, z); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
  if (vb >= r.vBase - 0.001 || za < 0.02) return;
  // 南側の端（最後の区切りだけ）
}
function drawSmoke(ctx) {
  for (const s of FX.smoke) {
    const p = W2S(s.u, s.v, s.z); const a = (1 - s.age / s.life) * 0.28;
    ctx.fillStyle = `rgba(210,205,195,${a})`; ctx.beginPath(); ctx.arc(p[0], p[1], (3 + s.age * 5) * Cam.z, 0, 7); ctx.fill();
  }
}
function drawOverlays(ctx) {
  const m = UI.coachMark;
  if (m) {
    const a = 0.45 + Math.sin(performance.now() / 250) * 0.3;
    const c = [W2S(m.u, m.v, m.z), W2S(m.u + m.w, m.v, m.z), W2S(m.u + m.w, m.v + m.h, m.z), W2S(m.u, m.v + m.h, m.z)];
    path(ctx, c); ctx.fillStyle = `rgba(255,215,100,${a * 0.35})`; ctx.fill();
    ctx.strokeStyle = `rgba(255,225,120,${0.5 + a})`; ctx.lineWidth = 3; ctx.stroke();
    const top = W2S(m.u + Math.floor((m.w - 1) / 2) + 0.5, m.v + Math.floor((m.h - 1) / 2) + 0.5, m.z), bob = Math.sin(performance.now() / 200) * 6;
    ctx.fillStyle = '#ffd36a'; ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(top[0], top[1] - 18 + bob); ctx.lineTo(top[0] - 14, top[1] - 42 + bob); ctx.lineTo(top[0] + 14, top[1] - 42 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  const pl = UI.place; if (!pl || pl.tu === undefined) return;
  const d = B[pl.type], z = elevAt(pl.tu, pl.tv), a = W2S(pl.tu, pl.tv, z);
  const arr = SPR[pl.type];
  if (arr) drawSprite(ctx, arr[0], a[0], a[1], 0.6);
}
