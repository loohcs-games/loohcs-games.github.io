'use strict';
// 画面の中で動く人・ソリ・船・煙（見た目だけ。数はシミュレーションに合わせて調整）
function polyLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) + Math.abs(pts[i][2] - pts[i - 1][2]) * 0.3; return L; }
function polyAt(pts, s) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.abs(b[2] - a[2]) * 0.3;
    if (s <= l || i === pts.length - 1) {
      const f = l > 0 ? clamp(s / l, 0, 1) : 0, du = b[0] - a[0], dv = b[1] - a[1], m = Math.hypot(du, dv) || 1;
      return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f), du / m, dv / m];
    }
    s -= l;
  }
  const e = pts[pts.length - 1]; return [e[0], e[1], e[2], 0, -1];
}
const LIFE = {
  walkers: [], sledges: [], boats: [], cargo: [], birds: [], spath: null, spathKey: '', smokeT: 0,
  anim() { return UI.paused ? 0 : Math.min(G.speed, 3); },
  init() {
    this.boats = [];
    for (let i = 0; i < 14; i++) this.boats.push({ v: WV0 + Math.random() * (WV1 - WV0), f: 0.25 + Math.random() * 0.5, dir: i % 2 ? 1 : -1, spd: 0.25 + Math.random() * 0.2, cargo: ['grain', null, 'casing', 'wood', null, 'grain', 'copper'][i % 7] });
  },
  arrive(kind) {
    const pts = [[riverStart(MAP_H) + 3.5, MAP_H + 2, 0], [riverStart(43) + 3.5, 43, 0], [riverStart(40.15) + 1.5, 40.15, 0], [CANAL.u0 + 0.5, 40.15, 0], [BASIN.u0 + 3.2, 40.1, 0]];
    this.cargo.push({ pts, L: polyLen(pts), s: 0, kind, wait: 10 });
  },
  homeTargets() { return G.bld.filter(b => b.built >= 1 && (b.t === 'house' || b.t === 'barracks')); },
  workTargets() { return G.bld.filter(b => b.built >= 1 && b.w > 0 && b.t !== 'house'); },
  update(dt) {
    const k = this.anim(); if (k === 0) return;
    const d = dt * k;
    // 歩く人
    const want = Math.round(clamp(G.pop / 16, 3, 46) + (G.conscripts > 0 ? Math.min(30, G.conscripts / 60) : 0));
    while (this.walkers.length < want) {
      const homes = this.homeTargets(); if (!homes.length) break;
      const h = homes[Math.floor(Math.random() * homes.length)], dh = B[h.t];
      this.walkers.push({ u: h.x + Math.random() * dh.w, v: h.y + Math.random() * dh.h, tu: 0, tv: 0, wait: Math.random() * 3, ph: Math.random() * 6, spd: 0.55 + Math.random() * 0.3, fem: Math.random() < 0.3, cons: h.t === 'barracks', home: true });
    }
    if (this.walkers.length > want) this.walkers.length = want;
    const homes = this.homeTargets(), works = this.workTargets();
    for (const w of this.walkers) {
      if (w.wait > 0) { w.wait -= d; if (w.wait <= 0) { const list = (w.home ? works : homes); const tgt = list.length ? list[Math.floor(Math.random() * list.length)] : null; if (tgt) { const dd = B[tgt.t]; w.tu = tgt.x + 0.3 + Math.random() * (dd.w - 0.6); w.tv = tgt.y + dd.h + 0.1 - Math.random() * 0.3; w.home = !w.home; w.moving = true; } else w.wait = 2; } continue; }
      if (!w.moving) { w.wait = 1; continue; }
      const du = w.tu - w.u, dv = w.tv - w.v, m = Math.hypot(du, dv);
      if (m < 0.08) { w.moving = false; w.wait = 2 + Math.random() * 6; continue; }
      const s = Math.min(m, w.spd * d); w.u += du / m * s; w.v += dv / m * s; w.ph += d * 9; w.du = du / m; w.dv = dv / m;
    }
    // ソリ
    const p = G.pyr, haulers = (p.assigned && p.assigned.haul) || 0;
    const ns = (p.phase === 'build' && this.sledgePath()) ? Math.min(16, Math.ceil(haulers / 40)) : 0;
    while (this.sledges.length < ns) this.sledges.push({ s: Math.random() * 2 * (this.spath ? this.spath.L : 10), ph: Math.random() * 6, kind: Math.random() < 0.12 ? 'casing' : 'stone' });
    if (this.sledges.length > ns) this.sledges.length = ns;
    if (this.spath) for (const s of this.sledges) { s.s += d * 0.32 * (s.s < this.spath.L ? 1 : 1.6); s.ph += d * 7; if (s.s > 2 * this.spath.L) { s.s = 0; s.kind = Math.random() < (p.layer >= 12 && p.layer <= 14 ? 0.3 : 0.12) ? (p.layer >= 12 && p.layer <= 14 ? 'granite' : 'casing') : 'stone'; } }
    // 船
    for (const b of this.boats) { b.v += b.dir * b.spd * d * (b.dir > 0 ? 0.7 : 1); if (b.v < WV0) b.v = WV1; if (b.v > WV1) b.v = WV0; }
    for (const c of this.cargo) { if (c.s < c.L) c.s += d * 0.9; else c.wait -= d; }
    this.cargo = this.cargo.filter(c => c.wait > 0);
    // 煙
    this.smokeT += d;
    if (this.smokeT > 0.25) {
      this.smokeT = 0;
      for (const b of G.bld) {
        if (b.built < 1) continue;
        const hot = (b.t === 'bakery' || b.t === 'brewery' || b.t === 'coppersmith') && b.w > 0;
        const home = (b.t === 'house' && (b.id % 3 === 0)) || (b.t === 'barracks' && G.conscripts > 0);
        if ((hot && Math.random() < 0.7) || (home && Math.random() < 0.12)) {
          const z = elevAt(b.x, b.y), o = b.t === 'bakery' ? [1.0, 1.45, 0.15] : b.t === 'coppersmith' ? [1.45, 1.3, 0.35] : b.t === 'brewery' ? [1.4, 1.75, 0.1] : b.t === 'barracks' ? [0.5 + Math.random() * 3, 1.6, 0.6] : [1.55, 0.42, 0.2];
          FX.smoke.push({ u: b.x + o[0], v: b.y + o[1], z: z + o[2], age: 0, life: 2.5 + Math.random() * 1.5 });
        }
      }
    }
    for (const s of FX.smoke) { s.age += d; s.z += d * 0.35; s.u += d * 0.12; s.v -= d * 0.07; }
    FX.smoke = FX.smoke.filter(s => s.age < s.life).slice(-350);
    // 鳥
    if (Math.random() < d * 0.02 && this.birds.length < 2) this.birds.push({ u: -20, v: Math.random() * MAP_H, n: 5 + Math.floor(Math.random() * 6), ph: 0 });
    for (const b of this.birds) { b.u += d * 1.6; b.v -= d * 0.4; b.ph += d * 8; }
    this.birds = this.birds.filter(b => b.u < MAP_W + 30);
  },
  sledgePath() {
    const q = G.bld.find(b => b.t === 'quarry' && b.built >= 1); if (!q) { this.spath = null; return null; }
    const r = rampGeom(), h = pyrHeightNow();
    const key = q.id + '|' + (r ? r.z.toFixed(2) : 0) + '|' + h.toFixed(2);
    if (key === this.spathKey && this.spath) return this.spath;
    this.spathKey = key;
    const lane = 12.45, st = [q.x + 2, q.y + 3.9, 1];
    let pts;
    if (!r) pts = [st, [lane, Math.max(q.y + 3.9, PYR.v0 + PYR.size + 2), 1], [lane, PYR.v0 + PYR.size + 0.3, 1]];
    else pts = [st, [lane, Math.max(q.y + 3.9, r.vBase + 1.2), 1], [lane, r.vBase, 1], [lane, r.vTop + 0.05, 1 + r.z], [lane, PYR.cv + 0.5, 1 + Math.min(r.z, h)]];
    this.spath = { pts, L: polyLen(pts), back: pts.map(p => [p[0] - 0.85, p[1], p[2]]).reverse() };
    return this.spath;
  },
  collect(L, t) {
    const k = Cam.z;
    // 歩く人
    for (const w of this.walkers) {
      if (w.wait > 0 && !w.moving && Math.random() < 0) continue;
      const z = elevAt(Math.floor(w.u), Math.floor(w.v)), p = W2S(w.u, w.v, z);
      if (!visible(p[0], p[1], 30)) continue;
      L.push({ d: w.u + w.v + 0.2, f: () => drawPerson(UI.ctx, p[0], p[1], k, { pose: w.moving ? 'walk' : 'stand', ph: w.ph, dir: (w.du || 0) - (w.dv || 0) >= 0 ? 1 : -1, female: w.fem && !w.cons, kilt: w.cons ? '#e2d6bc' : undefined }) });
    }
    // 建物で働く人
    for (const b of G.bld) {
      if (b.built < 1 || !b.w) continue;
      const d = B[b.t], z = elevAt(b.x, b.y), a = W2S(b.x, b.y, z);
      if (!visible(a[0], a[1], 200)) continue;
      const spots = workSpots(b, d);
      for (let i = 0; i < spots.length; i++) {
        const s = spots[i], p = W2S(b.x + s[0], b.y + s[1], z + (s[2] || 0));
        const ph = t * (s[3] === 'hammer' ? 2.2 : 1.6) + i * 1.7 + b.id;
        L.push({ d: b.t === 'field' ? b.x + s[0] + b.y + s[1] : b.x + b.y + (d.w + d.h) / 2 + 0.02, f: () => drawPerson(UI.ctx, p[0], p[1], k, { pose: s[3] || 'stand', ph, dir: i % 2 ? 1 : -1, female: s[4] }) });
      }
    }
    // 現場
    const p = G.pyr, as = p.assigned || {};
    if (p.phase === 'survey') {
      const n = Math.min(24, Math.ceil(((as.haul || 0) + (as.set || 0) + (as.ramp || 0)) / 15));
      const f = p.survey / SURVEY_WORK;
      for (let i = 0; i < n; i++) {
        const u = PYR.u0 + 0.5 + hash2(i, 1, 9) * (PYR.size - 1), v = PYR.v0 + Math.max(0.3, PYR.size * f - 0.5 - hash2(i, 2, 9) * 1.5);
        const q = W2S(u, v, 1); L.push({ d: u + v, f: () => drawPerson(UI.ctx, q[0], q[1], k, { pose: i % 4 === 0 ? 'staff' : 'bend', ph: t * 1.4 + i }) });
      }
    } else if (p.phase !== 'done') {
      const h = pyrHeightNow(), it = insetAt(h), w = PYR.size - 2 * it;
      const n = Math.min(18, Math.ceil(((as.set || 0) + (p.phase === 'polish' ? (as.ramp || 0) : 0)) / 12));
      for (let i = 0; i < n && w > 0.3; i++) {
        let u, v, z;
        if (p.phase === 'polish') { const f = hash2(i, 3, 9), zz = PYR.height * (1 - p.polish / POLISH_WORK) + 0.1, ii = insetAt(zz); u = PYR.u0 + ii + f * (PYR.size - 2 * ii); v = PYR.v0 + PYR.size - ii + 0.05; z = 1 + zz; }
        else { u = PYR.u0 + it + 0.2 + hash2(i, 1, 7) * (w - 0.4) + Math.sin(t * 0.3 + i) * 0.1; v = PYR.v0 + it + 0.2 + hash2(i, 2, 7) * (w - 0.4); z = 1 + h; }
        const q = W2S(u, v, z); L.push({ d: PYR.cu + PYR.cv + 0.5 + (u + v) * 0.001, f: () => drawPerson(UI.ctx, q[0], q[1], k, { pose: i % 3 === 0 ? 'hammer' : i % 3 === 1 ? 'pull' : 'staff', ph: t * 1.8 + i, dir: i % 2 ? 1 : -1 }) });
      }
      // 傾斜路を上がるレンガ運び
      const r = rampGeom();
      if (r && p.phase === 'build') {
        const nr = Math.min(12, Math.ceil((as.ramp || 0) / 10));
        for (let i = 0; i < nr; i++) {
          const f = ((t * 0.04 * this.anim() + hash2(i, 5, 3)) % 1), up = i % 2 === 0;
          const vv = up ? lerp(r.vBase, r.vTop, f) : lerp(r.vTop, r.vBase, f);
          const uu = RAMP.u0 + (up ? 0.25 : 1.75), zz = 1 + rampZ(r, vv), q = W2S(uu, vv, zz);
          L.push({ d: uu + vv + 1.3, f: () => drawPerson(UI.ctx, q[0], q[1], k, { pose: up ? 'carry' : 'walk', ph: t * 8 + i, dir: up ? 1 : -1, load: '#8e6a44' }) });
        }
      }
    }
    // ソリ
    if (this.spath) for (const s of this.sledges) {
      const loaded = s.s < this.spath.L;
      const q = loaded ? polyAt(this.spath.pts, s.s) : polyAt(this.spath.back, s.s - this.spath.L);
      const sp = W2S(q[0], q[1], q[2]); if (!visible(sp[0], sp[1], 60)) continue;
      const onRamp = q[2] > 1.01;
      L.push({ d: q[0] + q[1] + (onRamp ? 1.3 : 0.4) + (q[1] < PYR.v0 + PYR.size ? 30 : 0), f: () => drawSledgeTeam(UI.ctx, q[0], q[1], q[2], q[3], q[4], k, loaded, s.ph, s.kind) });
    }
    // 船
    for (const b of this.boats) {
      const u = lerp(riverStart(b.v) + 1, riverEnd(b.v) - 1, b.f), p2 = W2S(u, b.v, 0);
      if (!visible(p2[0], p2[1], 120)) continue;
      L.push({ d: u + b.v, f: () => { const fade = clamp(Math.min(b.v - WV0, WV1 - b.v) / 3, 0, 1); UI.ctx.globalAlpha = fade; drawBoat(UI.ctx, u, b.v, 0, b.dir, k, { cargo: b.cargo, sail: b.dir > 0 }); UI.ctx.globalAlpha = 1; } });
    }
    for (const c of this.cargo) {
      const q = polyAt(c.pts, c.s); const p2 = W2S(q[0], q[1], 0);
      L.push({ d: q[0] + q[1], f: () => { UI.ctx.globalAlpha = clamp(c.wait / 2, 0, 1); drawBoat(UI.ctx, q[0], q[1], q[3], q[4], k, { cargo: c.kind, len: 1.25, beam: 0.24 }); UI.ctx.globalAlpha = 1; } });
    }
    // 漁師の小舟
    for (const b of G.bld) {
      if (b.t !== 'fisher' || b.built < 1 || !b.w) continue;
      const vv = b.y + 1 + Math.sin(t * 0.1 + b.id) * 2, uu = riverStart(vv) + 0.9 + Math.sin(t * 0.13 + b.id) * 0.3;
      L.push({ d: uu + vv, f: () => drawSkiff(UI.ctx, uu, vv, k, t + b.id) });
    }
    // 鳥（いちばん上）
    for (const b of this.birds) for (let i = 0; i < b.n; i++) {
      const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1, p2 = W2S(b.u - row * 0.5, b.v + side * row * 0.5, 7);
      L.push({ d: 9999, f: () => { const c = UI.ctx, fl = Math.sin(b.ph + i) * 3 * k; c.strokeStyle = 'rgba(30,25,20,0.8)'; c.lineWidth = 1.2 * k; c.beginPath(); c.moveTo(p2[0] - 5 * k, p2[1] - fl); c.quadraticCurveTo(p2[0] - 2 * k, p2[1] - 2 * k, p2[0], p2[1]); c.quadraticCurveTo(p2[0] + 2 * k, p2[1] - 2 * k, p2[0] + 5 * k, p2[1] - fl); c.stroke(); } });
    }
  },
};
function drawSkiff(c, u, v, k, t) {
  const a = W2S(u, v - 0.3, 0), b = W2S(u, v + 0.3, 0);
  c.fillStyle = 'rgba(10,30,40,0.25)'; c.beginPath(); c.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1 * k, 14 * k, 5 * k, -0.46, 0, 7); c.fill();
  c.fillStyle = '#9fa04a'; c.beginPath(); c.moveTo(a[0], a[1] - 4 * k); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 3 * k, b[0], b[1] - 4 * k); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1 * k, a[0], a[1] - 4 * k); c.fill();
  const m = W2S(u, v, 0.03); drawPerson(c, m[0], m[1], k * 0.85, { pose: Math.sin(t * 0.7) > 0.3 ? 'pull' : 'stand', ph: t * 2 });
  const n = W2S(u + 0.35, v + 0.1, 0); c.strokeStyle = 'rgba(220,220,200,0.45)'; c.lineWidth = 0.7 * k; c.beginPath(); c.ellipse(n[0], n[1], 7 * k, 2.5 * k, 0, 0, 7); c.stroke();
}
// 建物の中で働く人の位置 [u, v, z, ポーズ, 女性]
function workSpots(b, d) {
  const n = (k, max) => Math.min(max, Math.ceil(b.w / k));
  const out = [], hs = (i, s) => hash2(b.id, i, s);
  switch (b.t) {
    case 'field': { const c = n(2, 6), dd = b.d; for (let i = 0; i < c; i++) { const f = dd.harv > 0 ? Math.min(0.95, dd.harv) : dd.sow > 0 && dd.sow < 1 ? Math.min(0.95, dd.sow) : hs(i, 1); out.push([0.2 + f * 2.6, 0.3 + (i / Math.max(1, c - 1)) * 2.4, 0, 'bend', i % 3 === 2]); } break; }
    case 'quarry': { const c = n(10, 12); for (let i = 0; i < c; i++) out.push([0.8 + hs(i, 1) * 2.6, 0.7 + hs(i, 2) * 1.6, -0.4, i % 5 === 4 ? 'pull' : 'hammer']); out.push([3.75, 1.2, 0, 'staff']); break; }
    case 'bakery': out.push([0.8, 1.5, 0, 'bend', true], [1.55, 1.15, 0, 'bend', true], [0.45, 1.35, 0, 'stand']); break;
    case 'brewery': out.push([1.3, 1.5, 0, 'bend', true], [1.0, 1.0, 0, 'stand']); break;
    case 'brickworks': for (let i = 0; i < n(2, 4); i++) out.push([1.2 + hs(i, 1) * 1.5, 0.3 + hs(i, 2) * 1.3, 0, 'bend']); break;
    case 'coppersmith': out.push([1.25, 1.2, 0, 'bend'], [1.65, 1.45, 0, 'bend'], [0.7, 1.2, 0, 'hammer']); break;
    case 'carpentry': out.push([1.5, 1.2, 0, 'hammer'], [2.3, 1.3, 0, 'hammer'], [1.8, 0.85, 0, 'stand']); break;
    case 'harbor': for (let i = 0; i < n(3, 4); i++) out.push([1.4 + hs(i, 1) * 1.2, 1.2 + hs(i, 2) * 1.4, 0.08, 'carry']); break;
    case 'physician': out.push([1.6, 1.5, 0, 'stand', true]); break;
    case 'shrine': out.push([0.97, 1.45, 0, 'staff']); break;
    case 'fisher': out.push([1.4, 0.8, 0, 'bend']); break;
  }
  return out;
}
