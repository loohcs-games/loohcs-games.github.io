// 街と部屋：地形、人の動き、描画
(() => {
  const P = G.pix, MG = 10;
  const W = G.world = { actors: [], statics: [], paused: false, keys: {}, target: null, parts: [], t: 0, focus: null };
  const iso = (x, y) => [(x - y) * 16, (x + y) * 8];
  let cv, cx, VW = 480, VH = 270, SC = 3;
  W.init = canvas => { cv = canvas; cx = cv.getContext('2d'); W.resize(); addEventListener('resize', W.resize); };
  W.resize = () => { const w = innerWidth, h = innerHeight; const zm = G.S && (!W.p || W.p.kind === 'town') && G.ERAS[G.S.era].zoom || 250; SC = Math.max(2, Math.round(Math.min(h / zm, w / (zm * 1.52)))); if (W.p && W.p.kind === 'room') { const R = W.p.w + W.p.h, fit = Math.floor(Math.min(w / (R * 16 + 20), (h - 90) / (R * 8 + 70)) * 2) / 2; SC = G.clamp(fit, 1.5, SC); SC = SC < 2 ? (devicePixelRatio >= 2 ? 1.5 : 2) : Math.floor(SC); } VW = Math.ceil(w / SC); VH = Math.ceil(h / SC); cv.width = VW; cv.height = VH; cv.style.width = VW * SC + 'px'; cv.style.height = VH * SC + 'px'; W.scale = SC; };

  // ---- 場所を読む（collide だけは画面なしでも使える）----
  W.layout = p => {
    const w = p.w, h = p.h, b = new Uint8Array(w * h), set = (x, y) => { if (x >= 0 && y >= 0 && x < w && y < h) b[y * w + x] = 1; };
    const ground = (x, y) => { x = G.clamp(x, 0, w - 1); y = G.clamp(y, 0, h - 1); let t = p.base || p.floor; for (const g of p.ground || []) if (x >= g[1] && y >= g[2] && x < g[1] + g[3] && y < g[2] + g[4]) t = g[0]; return t; };
    if (p.kind === 'town') for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (ground(x, y) === 'water') set(x, y);
    for (const o of p.build || []) for (let y = 0; y < o.d; y++) for (let x = 0; x < o.w; x++) set(o.x + x, o.y + y);
    const edges = new Set(), walls = p.walls || []; for (const [d, x, y, n] of walls) for (let i = 0; i < n; i++) edges.add(d === 'x' ? `h${x + i},${y}` : `v${x},${y + i}`);
    const cross = (x, y, a, c) => { if (!edges.size) return false; const X = x + a, Y = y + c, v = a > 0 ? X : x, h = c > 0 ? Y : y; return (a && (edges.has(`v${v},${y}`) || edges.has(`v${v},${Y}`))) || (c && (edges.has(`h${x},${h}`) || edges.has(`h${X},${h}`))); };
    for (const [t, X, Y, a] of p.obj || []) { if (a && a.flat || t === 'flower') continue; const s = W.size(t); for (let y = Math.floor(Y + .15); y < Y + s[1] - .15; y++) for (let x = Math.floor(X + .15); x < X + s[0] - .15; x++) set(x, y); }
    return { b, w, h, ground, cross, walls, free: (x, y) => x >= 0 && y >= 0 && x < w && y < h && !b[y * w + x] };
  };
  const SZ = { well: [2, 2], fountain: [2, 2], bench: [2, 1], stall1: [2, 1], stall2: [2, 1], stall3: [2, 1], stage: [3, 2], stagewood: [2.4, 2.4], stagestone: [2, 2], hearth: [2, 1], desk: [2, 1], bed: [1, 2], table: [2, 1], counter: [2, 1], workbench: [2, 1], rug: [2, 2], rugred: [3, 3], altar: [2, 1], pew: [3, 1] };
  W.size = t => SZ[t] || P.SZ2[t] || [1, 1];
  W.doorFront = o => o.door[0] === 'L' ? [o.x + o.door[1], o.y + o.d] : [o.x + o.w, o.y + o.door[1]];
  // 幅優先で道を探す
  W.flood = (L, sx, sy) => {
    const d = new Int16Array(L.w * L.h).fill(-1), from = new Int16Array(L.w * L.h).fill(-1), q = [sy * L.w + sx]; if (!L.free(sx, sy)) return { d, from }; d[q[0]] = 0;
    for (let i = 0; i < q.length; i++) { const c = q[i], x = c % L.w, y = (c / L.w) | 0; for (const [a, e] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + a, Y = y + e; if (!L.free(X, Y) || L.cross(x, y, a, e) || (a && e && (!L.free(x + a, y) || !L.free(x, y + e)))) continue; const k = Y * L.w + X; if (d[k] >= 0) continue; d[k] = d[c] + 1; from[k] = c; q.push(k); } }
    return { d, from };
  };
  W.path = (sx, sy, tx, ty) => {
    const L = W.L, f = W.flood(L, Math.floor(sx), Math.floor(sy)); let best = -1, bd = 1e9;
    for (let i = 0; i < f.d.length; i++) if (f.d[i] >= 0) { const X = i % L.w + .5, Y = ((i / L.w) | 0) + .5, dd = (X - tx) ** 2 + (Y - ty) ** 2 + f.d[i] * .001; if (dd < bd) { bd = dd; best = i; } }
    const out = []; for (let k = best; k >= 0 && f.from[k] >= 0; k = f.from[k]) out.unshift([k % L.w + .5, ((k / L.w) | 0) + .5]);
    if (best >= 0 && Math.floor(tx) + Math.floor(ty) * L.w === best) { if (out.length) out[out.length - 1] = [tx, ty]; else out.push([tx, ty]); }
    return out;
  };
  const CL = ['#7a5a48', '#5a6b7a', '#6b7a4a', '#8a6a3a', '#7a4a5a', '#4a6a6a', '#9a7a5a', '#6a5a7a'], RICH = ['#7a2f4a', '#2f4a7a', '#4a6a3a', '#8a6a1f', '#5a2f6a'], HR = ['#4b3526', '#6b4a2f', '#8a5a34', '#c29a52', '#2e2620', '#9a9288'];
  W.randomLook = rich => { if (G.S && G.era().randomLook) return G.era().randomLook(rich); const dress = Math.random() < .5; return { hair: G.pick(HR), style: dress ? G.pick(['long', 'braid', 'bun']) : G.pick(['short', 'messy', 'short', 'bald']), top: G.pick(rich ? RICH : CL), dress, apron: !rich && dress && Math.random() < .4, beard: !dress && Math.random() < .35, hat: rich ? (dress ? 'tiara' : 'feather') : G.pick([null, null, 'cap', 'coif', 'hood'].filter(h => dress ? h !== 'cap' : h !== 'coif')), skin: G.pick(['#f2cfae', '#eac19a', '#dcb08c', '#d0a078']) }; };

  W.load = (id, pos) => {
    W.stamp = (W.stamp || 0) + 1; const S = G.S, e = G.era(), p = G.place(id); P.season = G.season(); W.id = id; W.p = p; W.L = W.layout(p); W.target = null; W.focus = null; W.parts = []; W.lights = [];
    const st = W.statics = [];
    for (const o of p.build || []) { const s = P.building(o.door ? o : { ...o, door: undefined }); st.push({ x: o.x, y: o.y, w: o.w, d: o.d, s, build: o }); }
    (p.obj || []).forEach(([t, x, y, a]) => { const s = P.obj(t), [w, d] = W.size(t); st.push({ x, y, w, d, s, t, a: a || null, flat: (a && a.flat) || t === 'flower' }); if (t === 'hearth') W.lights.push([x + 1, y + 1, 70]); if (t === 'elamp') W.lights.push([x + .5, y + .5, 74, 50]); if (t === 'elchan' || t === 'tlamp') W.lights.push([x + .5, y + .5, 46, 34]); if (t === 'tower20') W.lights.push([x + 3, y + 3, 120, 240]); if (t === 'gaslamp') W.lights.push([x + .5, y + .5, 60, 48]); if (t === 'gaschan') W.lights.push([x + .5, y + .5, 44, 36]); if (t === 'lantern') W.lights.push([x + .5, y + .5, 54, 44]); if (t === 'torch') W.lights.push([x + .5, y + .5, 46, 26]); if (t === 'candles' || t === 'altar') W.lights.push([x + .5, y + .5, 40, 24]); if (t === 'desk') W.lights.push([x + 1.5, y + .5, 30, 20]); const lt = P.LIGHT && P.LIGHT[t]; if (lt) W.lights.push([x + lt[0], y + lt[1], lt[2], lt[3]]); });
    for (const o of p.build || []) if (o.door) { const f = W.doorFront(o); W.lights.push([f[0] + .5, f[1] + .2, 44]); }
    if (p.kind === 'town') { // 周りの木立
      const r = G.rng(G.hash(id)); for (let y = -MG + 1; y < p.h + MG; y++) for (let x = -MG + 1; x < p.w + MG; x++) if ((x < -1 || y < -1 || x > p.w || y > p.h) && ['grass', 'lawn'].includes(W.L.ground(x, y)) && r() < .34) { const t = G.pick(['tree', 'tree1', 'tree2', 'pine', 'bush'], r); st.push({ x, y, w: 1, d: 1, s: P.obj(t), t }); }
    }
    if (p.ring) { const r = G.rng(G.hash(id + 'r')), put = (x, y) => { const t = G.pick(p.ring, r), s = P.building({ t, w: 4, d: 4 }); st.push({ x, y, w: 4, d: 4, s, t }); }; for (let x = p.w - 4; x > -5; x -= 4.2) put(x, -5.2 - r() * .4); for (let y = p.h - 4; y > -5; y -= 4.2) put(-5.2 - r() * .4, y); for (let i = 0; i < p.w; i += 2.6) { if (['water', 'plank'].includes(W.L.ground(Math.floor(i), p.h - 1))) continue; const t = G.pick(p.edge || ['linden', 'lantern', 'bush'], r); st.push({ x: i, y: p.h + .6 + r(), w: 1, d: 1, s: P.obj(t), t }); } for (let i = 0; i < p.h; i += 2.6) { if (W.L.ground(p.w - 1, Math.floor(i)) === 'water') continue; const t = G.pick(p.edge || ['linden', 'bush'], r); st.push({ x: p.w + .6 + r(), y: i, w: 1, d: 1, s: P.obj(t), t }); } }
    for (const [d, x, y, n] of p.walls || []) for (let i = 0; i < n; i++) { const s = P.partition(d); st.push(d === 'x' ? { x: x + i, y: y - .06, w: 1, d: .12, s, part: 1, ax: x + i, ay: y } : { x: x - .06, y: y + i, w: .12, d: 1, s, part: 1, ax: x, ay: y + i }); }
    if (p.kind === 'room') { const r = G.rng(G.hash(id) + 3); for (let i = -6; i < p.w + 4; i++) if (r() < .45) { const t = e.outTree || p.outside === 'cobble' ? (e.outTree ? G.pick(e.outTree, r) : 'bush') : G.pick(['tree', 'tree1', 'bush', 'tree2'], r); st.push({ x: i, y: -5 + r(), w: 1, d: 1, s: P.obj(t), t }); } }
    W.ground = makeGround(p, id);
    W.me = { x: pos ? pos[0] : p.start[0], y: pos ? pos[1] : p.start[1], look: S.look, me: true, f: 0, vx: 0, vy: 0, face: [1, 1], path: [] };
    W.actors = [W.me]; W.populate(); W.cam = null; W.resize();
  };
  W.populate = () => {
    const S = G.S, e = G.era(), p = W.p; W.actors = [W.me];
    for (const id in e.people) { const c = e.people[id]; if (G.partOk && !G.partOk(c)) continue; const at = S.spouse === id && S.slot !== 1 ? null : c.at[S.slot]; if (at && at[0] === W.id) W.actors.push({ x: at[1] + .5, y: at[2] + .5, look: c.look, npc: id, face: [1, 1], path: [], home: [at[1] + .5, at[2] + .5], wt: G.rand(3) }); }
    if (W.id === 'home') { const f0 = W.flood(W.L, Math.floor(p.start[0]), Math.floor(p.start[1])), ok0 = []; f0.d.forEach((d, i) => { if (d > 1) ok0.push([i % W.L.w + .5, ((i / W.L.w) | 0) + .5]); }); const put = (o) => { const t = G.pick(ok0); if (t) W.actors.push({ x: t[0], y: t[1], face: [1, 1], path: [], wt: G.rand(3), roam: 1, ...o }); };
      if (S.spouse && (S.slot !== 1 || S.spouse.includes(':') || e.suitors[S.spouse])) put({ look: G.person(S.spouse).look, npc: S.spouse, fam: 'spouse' }); S.kids.forEach((k, i) => put({ look: G.kidLook(k), kidI: i, npc: 'kid' + i, fam: 'kid', still: G.kidStage(k) === 0 })); }
    let n = p.kind === 'town' ? (p.crowd || 0) : (p.crowdBy ? p.crowdBy[S.slot] : 0); if (p.kind === 'town' && S.slot === 2) n = Math.ceil(n * .3);
    const f = W.flood(W.L, Math.floor(p.start[0]), Math.floor(p.start[1])), ok = []; f.d.forEach((d, i) => { if (d > 2) ok.push([i % W.L.w + .5, ((i / W.L.w) | 0) + .5]); }); W.okTiles = ok;
    for (let i = 0; i < n && ok.length; i++) { const t = G.pick(ok); W.actors.push({ x: t[0], y: t[1], look: W.randomLook(p.rich), crowd: true, face: [1, 1], path: [], wt: G.rand(4) }); }
    for (const g of p.guards || []) W.actors.push({ x: g[0] + .5, y: g[1] + .5, look: e.guardLook || { hair: '#4b3526', hat: 'helmet', top: '#8b3b46', skin: '#dcb08c' }, guard: true, face: [1, 1], path: [], still: true, wt: 9 });
    for (const h of S.slot < 2 ? p.hens || [] : []) W.actors.push({ x: h[0] + .5, y: h[1] + .5, hen: true, face: [1, 1], path: [], wt: G.rand(2) });
  };
  const makeGround = (p, id) => {
    const town = p.kind === 'town', m = town ? MG : 8, w = p.w + m * 2, h = p.h + m * 2, H = town ? 4 : 20, c = P.mk((w + h) * 16, (w + h) * 8 + H + 24), x = c.getContext('2d', { willReadFrequently: true }), ox = h * 16, oy = H, at = (a, b, z = 0) => [ox + (a + m - b - m) * 16, oy + (a + b + m * 2) * 8 - z];
    const tile = (X, Y, t) => P.tile(x, ox + (X - Y) * 16, oy + (X + Y + m * 2) * 8, t, X + m, Y + m), soft = { grass: 1, lawn: 1 };
    const nb = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    for (let y = -m; y < p.h + m; y++) for (let X = -m; X < p.w + m; X++) { const inr = X >= 0 && y >= 0 && X < p.w && y < p.h; tile(X, y, town ? W.L.ground(X, y) : inr ? W.L.ground(X, y) : p.outside || 'lawn'); }
    for (let y = -m; y < p.h + m; y++) for (let X = -m; X < p.w + m; X++) { // 境目
      const inr = X >= 0 && y >= 0 && X < p.w && y < p.h; if (!town && !inr) continue; const t = W.L.ground(X, y); if (soft[t]) continue; const sx = ox + (X - y) * 16, sy = oy + (X + y + m * 2) * 8;
      nb.forEach(([a, b], d) => { if (!town && (X + a < 0 || y + b < 0 || X + a >= p.w || y + b >= p.h)) return; const g = W.L.ground(X + a, y + b); if (g !== t && soft[g]) { const G0 = P.GC[g]; const col = G0[P.season]; if (t === 'water') { const E = [[0, 0, 16, 8], [16, 8, 0, 16], [0, 16, -16, 8], [-16, 8, 0, 0]][d]; P.line(x, [sx + E[0], sy + E[1] + 2], [sx + E[2], sy + E[3] + 2], '#e8dcb0'); P.line(x, [sx + E[0], sy + E[1] + 3], [sx + E[2], sy + E[3] + 3], '#c8ecf4'); } else P.edge(x, sx, sy, X + m, y + m, d, col); } });
    }
    // 影
    for (const b of p.build || []) P.shadow(x, [at(b.x + b.w, b.y + b.d), at(b.x + b.w + 1.3, b.y + b.d - .5), at(b.x + b.w + 1.3, b.y - .3), at(b.x + b.w, b.y)]);
    if (!town) { x.globalAlpha = .07; const z = [at(-m, -m), at(p.w + m, -m), at(p.w + m, p.h + m), at(-m, p.h + m)]; P.poly(x, [at(-m, 0), at(0, 0), at(0, p.h), at(p.w, p.h), at(p.w, 0), at(p.w + m, 0), at(p.w + m, p.h + m), at(-m, p.h + m)], '#1c2a3c'); P.poly(x, [at(-m, -m), at(p.w + m, -m), at(p.w + m, 0), at(-m, 0)], '#1c2a3c'); x.globalAlpha = 1; }
    for (const s of W.statics) if (!s.build && !s.s.lit && !s.flat && !s.part && !['flower', 'reeds'].includes(s.t)) { const [a, b] = at(s.x + s.w / 2 + .15, s.y + s.d / 2 + .1); x.globalAlpha = .17; P.disc(x, a + 3, b, (s.w + s.d) * 7 + (/tree|pine/.test(s.t) ? 2 : 0), '#1c2a3c', .5); x.globalAlpha = 1; }
    if (!town) {
      const HH = 58, cap = { cream: '#b87a48', stone: '#8a8276', timber: '#8a5a38', church: '#b8b0a4', rich: '#e0b848', castle: '#9a98a8' }[p.wall] || (P.CAP && P.CAP[p.wall]) || '#b87a48';
      P.quad(x, ...at(0, p.h, HH), p.h * 16, -p.h * 8, 0, HH, P.roomWall(p.wall, p.h * 16, HH), .88); P.quad(x, ...at(0, 0, HH), p.w * 16, p.w * 8, 0, HH, P.roomWall(p.wall, p.w * 16, HH), 1);
      P.poly(x, [at(0, p.h, HH), at(0, 0, HH), at(0, 0, HH + 4), at(0, p.h, HH + 4)], P.sh(cap, .9)); P.poly(x, [at(0, 0, HH), at(p.w, 0, HH), at(p.w, 0, HH + 4), at(0, 0, HH + 4)], cap);
      // 手前の縁
      P.poly(x, [at(0, p.h), at(p.w, p.h), at(p.w, p.h, -9), at(0, p.h, -9)], '#a06a3e'); P.poly(x, [at(p.w, p.h), at(p.w, 0), at(p.w, 0, -9), at(p.w, p.h, -9)], '#7c4e2c'); P.line(x, at(0, p.h), at(p.w, p.h), '#d8a468'); P.line(x, at(p.w, p.h), at(p.w, 0), '#c08a50');
      x.globalAlpha = .12; P.poly(x, [at(0, 0), at(p.w, 0), at(p.w, .5), at(.5, .5), at(.5, p.h), at(0, p.h)], '#2a1a2a'); x.globalAlpha = 1;
      for (const [side, a0, arch] of p.win || []) { const t = P.roomWin(arch); if (side === 0) P.quad(x, ...at(0, a0 + 1, 46), 16, -8, 0, 26, t, .95); else P.quad(x, ...at(a0, 0, 46), 16, 8, 0, 26, t, 1); }
      const D = p.door, mat = (o, col) => P.poly(x, [at(D[0] + o, D[1] + o), at(D[0] + 1 - o, D[1] + o), at(D[0] + 1 - o, D[1] + 1 - o), at(D[0] + o, D[1] + 1 - o)], col); mat(0, '#8a4a38'); mat(.1, '#c8745a'); mat(.22, '#e0a080'); mat(.34, '#c8745a');
    }
    return { c, ox, oy, m };
  };
  // ---- 色あい（時刻）----
  const tintOf = () => { const s = G.S ? G.S.slot : 1; if (W.p.kind === 'room') return s === 2 ? '#d8bfae' : s === 0 ? '#fff6ea' : null; return s === 2 ? '#6a78b8' : s === 0 ? '#fff0d8' : null; };
  let tc = new WeakMap(), tcKey = '';
  const tinted = c => {
    const t = tintOf(); if (t !== tcKey) { tc = new WeakMap(); tcKey = t; } if (!t) return c; let o = tc.get(c); if (o) return o;
    o = P.mk(c.width, c.height); const x = o.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = t; x.fillRect(0, 0, o.width, o.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(c, 0, 0); tc.set(c, o); return o;
  };

  // ---- 動き ----
  const can = (x, y) => { const r = .22; return W.L.free(Math.floor(x - r), Math.floor(y - r)) && W.L.free(Math.floor(x + r), Math.floor(y - r)) && W.L.free(Math.floor(x - r), Math.floor(y + r)) && W.L.free(Math.floor(x + r), Math.floor(y + r)) && !W.L.walls.some(([d, a, b, n]) => d === 'x' ? Math.abs(y - b) < .24 && x > a - .2 && x < a + n + .2 : Math.abs(x - a) < .24 && y > b - .2 && y < b + n + .2); };
  const walk = (a, dt, sp) => {
    if (!a.path.length) { a.moving = false; return; }
    const [tx, ty] = a.path[0], dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy), s = sp * dt;
    if (d <= s) { a.x = tx; a.y = ty; a.path.shift(); } else { a.x += dx / d * s; a.y += dy / d * s; a.face = [dx, dy]; } a.moving = true; a.f += dt * sp * 2.2;
  };
  W.step = dt => {
    W.t += dt; if (!W.p) return; const me = W.me; me.f = me.f || 0;
    if (!W.paused) {
      let sx = 0, sy = 0; const k = W.keys; if (k.l) sx--; if (k.r) sx++; if (k.u) sy--; if (k.d) sy++;
      if (sx || sy) {
        me.path = []; W.target = null; let dx = sx + sy * 1.25, dy = -sx + sy * 1.25; const l = Math.hypot(dx, dy), sp = 5 * dt * (sx ? 1 : 1.2); dx = dx / l * sp; dy = dy / l * sp; me.face = [dx, dy]; me.moving = true; me.f += dt * 9;
        if (can(me.x + dx, me.y + dy)) { me.x += dx; me.y += dy; } else if (can(me.x + dx, me.y)) me.x += dx; else if (can(me.x, me.y + dy)) me.y += dy;
      } else {
        walk(me, dt, W.target ? 7.2 : 5);
        if (W.target && !me.path.length) { const t = W.target; W.target = null; const c = W.candidates().find(c => c.key === t.key); if (c) W.onUse(c); }
      }
      if (W.p.kind === 'town' && !W.leaving && me.moving) { const ex = (W.p.exits || []).find(e => e[2] && e[0] === Math.floor(me.x) && e[1] === Math.floor(me.y)); if (ex) { W.leaving = true; W.onExit(ex); } }
      if (W.p.kind === 'room' && Math.floor(me.x) === W.p.door[0] && me.y > W.p.door[1] + .25 && !W.leaving) { W.leaving = true; W.onLeave(); }
    } else if (!W.drive) me.moving = false;
    if (W.drive) walk(me, dt, 4.4);
    if (W.dancing) for (const a of W.actors) if (a.dance !== undefined && !a.path.length) { const n = Math.ceil(W.actors.filter(q => q.dance !== undefined).length / 2), k = Math.floor(a.dance / 2) / n * 6.28 + W.t * .55, R = 2.4 + (a.dance % 2) * .75, tx = W.dancing.x + 1.4 + Math.cos(k) * R, ty = W.dancing.y + 1.4 + Math.sin(k) * R; if (W.L.free(Math.floor(tx), Math.floor(ty))) { a.x += (tx - a.x) * Math.min(1, dt * 3); a.y += (ty - a.y) * Math.min(1, dt * 3); } a.face = [Math.cos(k + (a.dance % 2 ? 3.1 : 0)), Math.sin(k + (a.dance % 2 ? 3.1 : 0))]; a.f = (a.f || 0) + dt * 5; a.moving = true; }
    for (const a of W.actors) {
      if (a === me) continue; a.f = a.f || 0; if (a.hop > 0) a.hop -= dt; if (a.barkT > 0 && (a.barkT -= dt) <= 0) a.bark = null;
      if (a.path.length) { walk(a, dt, a.sp || (a.hen ? 1 : 1.5)); continue; } if (a.dance !== undefined) continue; a.moving = false;
      if (a.audience) { a.face = [me.x - a.x, me.y - a.y]; continue; }
      if (a.talking || a.still) continue;
      if ((a.wt -= dt) <= 0) {
        a.wt = G.rand(2, 6);
        if ((a.npc && !a.roam) || a.hen) { const X = a.x + G.rand(-1.6, 1.6), Y = a.y + G.rand(-1.6, 1.6); if (a.hen && can(X, Y)) a.path = [[X, Y]]; else if (a.npc) a.face = [G.rand(-1, 1) + .2, G.rand(-1, 1) + .2]; }
        else if (W.okTiles.length) { if (Math.random() < .7) a.path = W.path(a.x, a.y, ...G.pick(W.okTiles)).slice(0, 14); }
      }
    }
    if (W.me && !W.paused) W.near = pickNear(); else W.near = null;
    stepParts(dt);
  };
  const stepParts = dt => {
    if (!W.p || W.p.kind !== 'town') { W.parts = []; } else {
      const n = P.season === 3 ? 60 : P.season === 1 ? (G.S.slot === 2 ? 22 : 0) : 16;
      while (W.parts.length < n) W.parts.push({ x: G.rand(VW), y: G.rand(-VH, VH), s: G.rand(.6, 1.4), p: G.rand(6) });
      for (const q of W.parts) { if (P.season === 1) { q.x += Math.sin(W.t + q.p) * 6 * dt; q.y += Math.cos(W.t * .7 + q.p * 3) * 5 * dt; if (q.y < 0) q.y += VH; } else { q.y += q.s * (P.season === 3 ? 22 : 13) * dt; q.x += (Math.sin(W.t * 1.2 + q.p) * 8 - 4) * dt; if (q.y > VH) { q.y = -4; q.x = G.rand(VW + 40); } } }
    }
  };
  const rd = (s, x, y) => Math.hypot(Math.max(s.x - x, 0, x - s.x - s.w), Math.max(s.y - y, 0, y - s.y - s.d));
  W.candidates = () => {
    const me = W.me, out = [];
    for (const a of W.actors) if (a.npc || a.crowd || a.guard) { const d = Math.hypot(a.x - me.x, a.y - me.y); if (d < 1.9) out.push({ key: a, kind: 'npc', a, d: d - (a.npc ? .5 : -.15), x: a.x, y: a.y }); }
    for (const s of W.statics) {
      if (s.a && s.a.act) { const d = rd(s, me.x, me.y); if (d < (s.flat ? .6 : 1.25)) out.push({ key: s, kind: 'obj', s, d: d + .1, x: s.x + s.w / 2, y: s.y + s.d / 2, label: s.a.label }); }
      if (s.build && s.build.door) { const f = W.doorFront(s.build), d = Math.hypot(f[0] + .5 - me.x, f[1] + .5 - me.y); if (d < 1) out.push({ key: s, kind: 'door', b: s.build, d: d * .6, x: f[0] + .5, y: f[1] + .2, label: s.build.label + 'に入る' }); }
    }
    for (const e of W.p.exits || []) if (!e[2]) { const d = Math.hypot(e[0] + .5 - me.x, e[1] + .5 - me.y); if (d < 1.3) { out.push({ key: 'exit', kind: 'exit', d: d * .7, x: me.x, y: me.y, label: '町の地図を見る' }); break; } }
    return out.sort((a, b) => a.d - b.d);
  };
  const pickNear = () => W.candidates()[0] || null;
  // 画面の点 → 世界
  W.toWorld = (px, py) => { const X = px / SC - VW / 2 + W.cam[0], Y = py / SC - VH / 2 + W.cam[1]; return [(X / 16 + Y / 8) / 2, (Y / 8 - X / 16) / 2]; };
  W.toScreen = (x, y, z = 0) => { const [a, b] = iso(x, y); const c = W.cam || [0, 0]; return [(a - c[0] + VW / 2) * SC, (b - z - c[1] + VH / 2) * SC]; };
  W.hit = (px, py) => {
    if (!W.cam || !W.p) return null; const X = px / SC - VW / 2 + W.cam[0], Y = py / SC - VH / 2 + W.cam[1]; let hit = null;
    for (const a of W.actors) if (a.npc || a.crowd || a.guard) { const [sx, sy] = iso(a.x, a.y); if (Math.abs(X - sx) < 11 && Y > sy - 36 && Y < sy + 6) hit = { key: a, x: a.x, y: a.y, label: W.nameOf(a) }; }
    if (hit) return hit;
    for (const i of (W.order || []).slice().reverse().concat(W.flats || [])) {
      const s = i.st; if (!s || s.part) continue; const act = (s.a && s.a.act) || (s.build && s.build.door); const [ix, iy] = iso(s.x, s.y), qx = Math.floor(X - ix + s.s.ox), qy = Math.floor(Y - iy + s.s.oy); if (qx < 0 || qy < 0 || qx >= s.s.c.width || qy >= s.s.c.height) continue;
      if (s.s.c.getContext('2d').getImageData(qx, qy, 1, 1).data[3] < 50) continue; return act ? W.tgt(s) : null;
    }
    return null;
  };
  W.nameOf = a => a.npc ? (a.fam === 'kid' ? G.S.kids[a.kidI].name : G.person(a.npc).name) : a.guard ? '衛兵' : '町の人';
  W.tgt = s => s.build ? (f => ({ key: s, x: f[0] + .5, y: f[1] + .5, label: s.build.label, icon: s.build.icon || 'door' }))(W.doorFront(s.build)) : { key: s, x: s.x + s.w / 2, y: s.y + s.d / 2 + (s.flat ? 0 : .2), label: s.a.label, icon: s.a.icon };
  // 今いる場所でできること
  W.actions = () => { const out = [], seen = {}; for (const s of W.statics) if ((s.a && s.a.act) || (s.build && s.build.door)) { const t = W.tgt(s); if (seen[t.label]) continue; seen[t.label] = 1; out.push(t); } for (const a of W.actors) if (a.npc) out.push({ key: a, x: a.x, y: a.y, label: W.nameOf(a), person: a }); return out; };
  W.go = hit => { if (W.paused) return; const me = W.me; if (hit.key.x !== undefined && hit.person) { hit.x = hit.key.x; hit.y = hit.key.y; } const c = W.candidates().find(c => c.key === hit.key); if (c) { W.onUse(c); return; } W.target = hit; me.path = W.path(me.x, me.y, hit.x, hit.y); };
  W.click = (px, py) => {
    if (W.paused || !W.cam) return; if (W.edit) return W.edit.click(px, py); const hit = W.hit(px, py), me = W.me; if (hit) return W.go(hit);
    const [wx, wy] = W.toWorld(px, py); W.target = null; me.path = W.path(me.x, me.y, wx, wy); W.ping = { x: wx, y: wy, t: .5 }; if (W.p.exits) { const e = W.p.exits.find(e => Math.hypot(e[0] + .5 - wx, e[1] + .5 - wy) < 1.6); if (e) { if (!e[2]) W.target = { key: 'exit' }; me.path = W.path(me.x, me.y, e[0] + .5, e[1] + .5); } }
  };

  // ---- 描画 ----
  const rects = i => i.r;
  const before = (a, b) => { const A = a.r, B = b.r; if (A[2] <= B[0] + .01 || A[3] <= B[1] + .01) return !(B[2] <= A[0] + .01 || B[3] <= A[1] + .01) || A[0] + A[1] + A[2] + A[3] < B[0] + B[1] + B[2] + B[3]; return false; };
  W.draw = () => {
    if (!W.p) return; const me = W.me, foc = W.focus || me, [fx, fy] = iso(foc.x, foc.y); let tx = fx, ty = fy - 12 + (W.camOff || 0);
    if (W.p.kind === 'room') { const [a, b] = iso(W.p.w / 2, W.p.h / 2); const big = Math.max(0, ((W.p.w + W.p.h) * 8 + 70 - VH * .8) / 200); tx = a + (tx - a) * Math.min(.7, big * .7 + .1); ty = b - 22 + (W.camOff || 0) + (fy - b) * Math.min(.8, big + .1); }
    if (!W.cam) W.cam = [tx, ty]; W.cam[0] += (tx - W.cam[0]) * .16; W.cam[1] += (ty - W.cam[1]) * .16;
    const camx = Math.round(W.cam[0]), camy = Math.round(W.cam[1]), ox = Math.round(VW / 2) - camx, oy = Math.round(VH / 2) - camy;
    cx.imageSmoothingEnabled = false; cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1;
    cx.fillStyle = W.p.kind === 'town' && ['paver', 'pavd', 'sidew', 'asph', 'conc'].includes(W.p.base) ? (W.p.base !== 'paver' ? ['#b4aa9c', '#b0aeac', '#485070'] : ['#d8ccb6', '#d4cec4', '#5a6088'])[G.S.slot] : G.S.slot === 2 ? (W.p.kind === 'room' ? (W.p.outside === 'cobble' ? '#938478' : '#6f8a5e') : '#3a5a52') : W.p.kind === 'room' && W.p.outside === 'cobble' ? '#a09a94' : ['#7ab06a', '#68a058', '#a8a05a', '#d4dee4'][P.season]; cx.fillRect(0, 0, VW, VH);
    const g = W.ground, [gx, gy] = iso(-g.m, -g.m); cx.drawImage(tinted(g.c), gx - g.ox + ox, gy - g.oy + oy);
    if (W.p.kind === 'town') water(ox, oy);
    W.flats = []; const glow = (k, c, X, Y) => { if (W.hover && W.hover.key === k) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = .28 + Math.sin(W.t * 6) * .08; cx.drawImage(c, X, Y); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; } };
    if (W.ping && W.ping.t > 0) { const [a, b] = iso(W.ping.x, W.ping.y), k = 1 - W.ping.t * 2, R = 3 + k * 9; cx.strokeStyle = `rgba(255,246,200,${W.ping.t * 2})`; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(a + ox, b + oy, R, R / 2, 0, 0, 7); cx.stroke(); W.ping.t -= .02; }
    const items = [], night = G.S.slot === 2, vis = (x, y, s) => x > -s.c.width && y > -s.c.height && x < VW + 4 && y < VH + 4;
    for (const s of W.statics) { const [a, b] = s.part ? iso(s.ax, s.ay) : iso(s.x, s.y), X = Math.round(a + ox - s.s.ox), Y = Math.round(b + oy - s.s.oy); if (!vis(X, Y, s.s)) continue; if (s.flat) { cx.drawImage(tinted(s.s.c), X, Y); W.flats.push({ st: s }); glow(s, s.s.c, X, Y); continue; } items.push({ st: s, X, Y, c: s.s.c, r: [s.x, s.y, s.x + s.w, s.y + s.d], bb: [X, Y, X + s.s.c.width, Y + s.s.c.height] }); }
    for (const a of W.actors) {
      const [p, q] = iso(a.x, a.y); let sp; if (a.hen) sp = hen(a); else { const view = a.face[0] + a.face[1] >= -.01 ? 'f' : 'b'; let pose = a.pose || (a.hop > 0 ? 'up' : ''); if (a.pose === 'play') pose = 'play:' + (a.inst || (a === me ? G.era().insts[G.S.equip].type : 'lute')); sp = P.person(a.look, view, a.pose === 'play' ? Math.floor(W.t * 5) % 2 : a.moving ? Math.floor(a.f) % 4 : 0, pose); }
      const X = Math.round(p + ox - sp.ox), Y = Math.round(q + oy - sp.oy - (a.hop > 0 ? Math.abs(Math.sin(a.hop * 9)) * 4 : 0)); if (!vis(X, Y, sp)) continue;
      items.push({ a, X, Y, c: sp.c, flip: a.face[0] - a.face[1] < -.01, sx: p + ox, sy: q + oy, r: [a.x - .2, a.y - .2, a.x + .2, a.y + .2], bb: [X, Y, X + sp.c.width, Y + sp.c.height] });
    }
    // 奥から順に並べる
    const n = items.length, dep = items.map(() => []); const ov = (a, b) => a.bb[0] < b.bb[2] && b.bb[0] < a.bb[2] && a.bb[1] < b.bb[3] && b.bb[1] < a.bb[3];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (ov(items[i], items[j])) { if (before(items[i], items[j])) dep[j].push(i); else if (before(items[j], items[i])) dep[i].push(j); else { const A = items[i].r, B = items[j].r; if (A[0] + A[1] + A[2] + A[3] < B[0] + B[1] + B[2] + B[3]) dep[j].push(i); else dep[i].push(j); } }
    const seen = new Uint8Array(n), order = []; const visit = i => { if (seen[i]) return; seen[i] = 1; for (const k of dep[i]) visit(k); order.push(items[i]); };
    items.map((it, i) => [it.r[0] + it.r[1] + it.r[2] + it.r[3], i]).sort((a, b) => a[0] - b[0]).forEach(q => visit(q[1])); W.order = order;
    const meI = order.findIndex(i => i.a === me), meB = meI >= 0 ? order[meI] : null;
    order.forEach((i, k) => {
      if (i.a) {
        const a = i.a; cx.fillStyle = 'rgba(30,20,30,.28)'; const s = a.hen ? 4 : 7; cx.fillRect(Math.round(i.sx - s), Math.round(i.sy - 2), s * 2, 4); cx.fillRect(Math.round(i.sx - s + 2), Math.round(i.sy - 3), s * 2 - 4, 6);
        const c = tinted(i.c); if (i.flip) { cx.save(); cx.translate(i.X + i.c.width, i.Y); cx.scale(-1, 1); cx.drawImage(c, 0, 0); cx.restore(); } else cx.drawImage(c, i.X, i.Y);
        if (!i.flip) glow(a, i.c, i.X, i.Y); return;
      }
      let al = i.st.part ? .9 : 1; if (meB && k > meI && i.bb[0] < meB.sx + 6 && i.bb[2] > meB.sx - 6 && i.bb[1] < meB.sy - 4 && i.bb[3] > meB.sy - 20) { const qx = Math.floor(meB.sx - i.X), qy = Math.floor(meB.sy - 12 - i.Y); if (i.c.getContext('2d').getImageData(G.clamp(qx, 0, i.c.width - 1), G.clamp(qy, 0, i.c.height - 1), 1, 1).data[3] > 50) al = .45; }
      cx.globalAlpha = al; cx.drawImage(tinted(i.c), i.X, i.Y); if (night && i.st.s.lit) cx.drawImage(i.st.s.lit, i.X, i.Y); cx.globalAlpha = 1; glow(i.st, i.c, i.X, i.Y);
    });
    if (W.edit) W.edit.draw(cx, ox, oy);
    if (night || W.p.kind === 'room') { cx.globalCompositeOperation = 'lighter'; for (const [x, y, r, z] of W.lights) { const [a, b] = iso(x, y), fl = 1 + Math.sin(W.t * 7 + x * 3) * .04, R = r * fl * (night ? 1.25 : .7), X = a + ox, Y = b + oy - (z || 6); if (X < -R || Y < -R || X > VW + R || Y > VH + R) continue; const gr = cx.createRadialGradient(X, Y, 0, X, Y, R); gr.addColorStop(0, night ? 'rgba(255,170,70,.34)' : 'rgba(255,170,70,.16)'); gr.addColorStop(1, 'rgba(255,150,60,0)'); cx.fillStyle = gr; cx.fillRect(X - R, Y - R, R * 2, R * 2); } cx.globalCompositeOperation = 'source-over'; }
    if (W.p.kind === 'room' && G.S.slot < 2) sunbeams(ox, oy);
    for (const q of W.parts) { cx.fillStyle = P.season === 3 ? '#fff' : P.season === 0 ? '#f6c4d0' : P.season === 2 ? '#d0803a' : `rgba(220,255,120,${.5 + Math.sin(W.t * 3 + q.p) * .5})`; cx.fillRect(Math.round(q.x), Math.round(q.y), P.season === 1 ? 1 : 2, P.season === 3 ? 2 : 1); }
    if (W.p.exits && !W.paused) for (const e of W.p.exits) if (e[2]) { const [a, b] = iso(e[0] + .5, e[1] + .5), X = Math.round(a + ox), Y = Math.round(b + oy + Math.sin(W.t * 4) * 2); cx.fillStyle = 'rgba(255,240,180,.75)'; for (let i = 0; i < 5; i++) cx.fillRect(X - i, Y - 12 + i, i * 2 + 1, 1); cx.fillRect(X - 1, Y - 8, 3, 6); }
    if (W.near && !W.paused) { const n = W.near, [a, b] = iso(n.x, n.y), z = n.kind === 'npc' ? 40 : n.kind === 'door' ? 34 : n.s && !n.s.flat ? Math.min(44, n.s.s.oy + 2) : 26, X = Math.round(a + ox), Y = Math.round(b + oy - z + Math.sin(W.t * 5) * 1.6); cx.fillStyle = '#2e1e22'; for (let i = 0; i < 6; i++) cx.fillRect(X - 6 + i, Y + i - 1, 13 - i * 2, 1); cx.fillStyle = '#ffd24a'; for (let i = 0; i < 5; i++) cx.fillRect(X - 4 + i, Y + i, 9 - i * 2, 1); }
  };
  const sunbeams = (ox, oy) => { cx.globalCompositeOperation = 'lighter'; for (const [side, at, arch] of W.p.win || []) { const A = side === 0 ? [[0, at], [0, at + 1], [2.6, at + 1.8], [2.6, at + .8]] : [[at, 0], [at + 1, 0], [at + 1.8, 2.6], [at + .8, 2.6]]; cx.fillStyle = arch ? 'rgba(200,120,160,.13)' : 'rgba(255,220,150,.13)'; cx.beginPath(); A.forEach(([x, y], i) => { const [a, b] = iso(x, y); cx[i ? 'lineTo' : 'moveTo'](a + ox, b + oy); }); cx.fill(); } cx.globalCompositeOperation = 'source-over'; };
  const water = (ox, oy) => { cx.fillStyle = G.S.slot === 2 ? '#6a86b8' : '#a8d4e4'; for (const g of W.p.ground) if (g[0] === 'water') for (let y = g[2]; y < g[2] + g[4]; y++) for (let x = g[1] - MG; x < g[1] + g[3] + MG; x++) { if ((x * 7 + y * 13) % 5) continue; if (W.L.ground(x, y) !== 'water') continue; const ph = Math.sin(W.t * 1.4 + x * 1.7 + y); if (ph < .2) continue; const [a, b] = iso(x + .5, y + .5); cx.fillRect(Math.round(a + ox - 4 + ph * 5), Math.round(b + oy), 5, 1); } };
  let henC; const hen = a => { if (!henC) { henC = P.mk(14, 14); const x = henC.getContext('2d'); const R = (c, X, Y, w, h) => { x.fillStyle = c; x.fillRect(X, Y, w, h); }; R('#f4ead8', 3, 5, 7, 5); R('#f4ead8', 8, 2, 4, 5); R('#e0d0b4', 2, 4, 3, 3); R('#c0392b', 9, 1, 2, 1); R('#e0a030', 12, 4, 1, 1); R('#2e1e22', 10, 3, 1, 1); R('#e0a030', 5, 10, 1, 2); R('#e0a030', 8, 10, 1, 2); P.outline(henC); } return { c: henC, ox: 7, oy: 12 }; };
})();
