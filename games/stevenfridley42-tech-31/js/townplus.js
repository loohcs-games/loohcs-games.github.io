// ===== 町を豪華に：城壁と門・町の外の景色（畑・森・海・山）・広場の飾り・にぎやかな人々 =====
const TMARG = 16;   // 町の外を描く幅（タイル）
const LAND = { venice: 'sea', naples: 'sea', constantinople: 'sea', constance: 'lake', florence: 'hills', rome: 'hills', toledo: 'hills', salamanca: 'hills', bologna: 'hills', avignon: 'hills', montpellier: 'hills', basel: 'alps', munich: 'alps', vienna: 'alps' };
const landOf = id => LAND[id] || 'farm';
const CITY_FLAG = { paris: '#2a3a9a', oxford: '#a82a2a', london: '#a82a2a', bologna: '#a82a2a', florence: '#c8302a', venice: '#a8302a', avignon: '#e0b84a', rome: '#e0b84a', naples: '#2a4a9a', munich: '#2a5ab0', toledo: '#a8302a', salamanca: '#a8302a', cologne: '#c42a2a', mainz: '#a82a2a', basel: '#26232a', constance: '#2a2a2a', prague: '#c42a2a', vienna: '#c42a2a', krakow: '#2a4a9a', wittenberg: '#2a2a2a', marienburg: '#26232a', constantinople: '#8a2a8a', montpellier: '#c42a2a' };

// 町の外のタイルの種類
function landKind(t, x, y) {
  const N = t.N, dx = x < 0 ? -x : x >= N ? x - N + 1 : 0, dy = y < 0 ? -y : y >= N ? y - N + 1 : 0, dist = Math.max(dx, dy), L = t.land;
  if (t.river && y >= t.river[0] && y <= t.river[1]) return 'w';
  const road = x >= MAINR[0] && x <= MAINR[1] && y >= N;
  if (L === 'sea' && x >= N + 1) return x === N + 1 ? (road ? 'r' : 'B') : 'S';
  if (L === 'lake' && y <= -2) return y === -2 ? 'B' : 'S';
  if (t.moat && dist === 2) return road ? 'bridge' : 'm';
  if (road) return 'r';
  if (dist <= 1 || (t.moat && dist === 3)) return 'g';
  if (dist >= TMARG - 1 && !(L === 'sea' && x >= N)) return 'F';
  const cx = Math.floor((x + 200) / 6), cy = Math.floor((y + 200) / 5), hv = hsh(cx, cy, t.seed), hv2 = hsh(cy, cx, t.seed + 1);
  const forestP = clamp((dist - 3) / 9, 0, .75) * (L === 'hills' ? .55 : 1) + .06;
  if (hv < forestP) return 'F';
  const pool = L === 'hills' ? ['V', 'V', 'O', 'W', 'M'] : L === 'alps' ? ['M', 'M', 'W', 'P'] : ['W', 'W', 'P', 'M', 'W', 'P'];
  return pool[Math.floor(hv2 * pool.length)];
}

// ---------- 地面（町の外まで描く） ----------
const fr = v => v - Math.floor(v);
townGround = function (t) {
  const S = t.S, M = TMARG, OX = S * 16 + 8, sea = seasonOf(), SP = SEASON[sea];
  const x0 = OX - (S + 2 * M) * 16 - 8, y0 = -16 * M, W = (S + 2 * M) * 32 + 16, H = (S + 2 * M) * 16 + 32;
  const b = new PB(W, H);
  const ST = STYLE[t.reg || 'central'], deep = C('#4a5a34');
  const grass = SP.grass.map(g => mix(C(g), deep, .1)), gd = mix(C(SP.dark), deep, .1), tuft = C(SP.tuft);
  const dirt = ST.road.map(C), dirtD = mul(C(ST.road[0]), .84);
  const stone = ST.plaza.map(C), grout = C(ST.grout);
  const water = C('#4aa0cc'), waterD = C('#3a88b8'), waterL = C('#8fd0ea');
  const wood = [C('#b88a5a'), C('#a87a4a')];
  const win = sea === 'winter';
  const PAL = {
    W: sea === 'spring' ? ['#9ccf5a', '#8ac04c'] : sea === 'summer' ? ['#e6c860', '#d2b04a'] : sea === 'autumn' ? ['#c8a868', '#b09058'] : ['#e8eeee', '#b8a888'],
    P: win ? ['#e2e8e8', '#9a8064'] : ['#8e6c46', '#6e5234'], V: win ? ['#d8dede', '#7a5a3a'] : ['#c4a476', sea === 'autumn' ? '#a8502a' : '#4a8a3a'],
    O: win ? ['#dce4e4', '#c8d2d2'] : ['#a8b46a', '#98a45e'], F: win ? ['#c8d4d2', '#b4c2c0'] : ['#4e7a3a', '#426c32'],
  };
  const pc = {}; for (const k in PAL) pc[k] = PAL[k].map(C);
  const seaC = [C('#2f6ea4'), C('#3a7ab0'), C('#6aaad4')], sand = C('#e8d8a8'), moat = C('#3a7a96'), haze = C(win ? '#eef2f2' : '#9ab88a');
  const K = (x, y) => (x < 0 || y < 0 || x >= S || y >= S || t.T[y][x] === 'out') ? landKind(t, x, y) : t.T[y][x];
  for (let ty = -M; ty < S + M; ty++) for (let tx = -M; tx < S + M; tx++) {
    const k = K(tx, ty), sx = OX + (tx - ty) * 16 - x0, sy = (tx + ty) * 8 + 8 - y0;
    const N = t.N, dist = Math.max(tx < 0 ? -tx : tx >= N ? tx - N + 1 : 0, ty < 0 ? -ty : ty >= N ? ty - N + 1 : 0);
    const fade = clamp((dist - 5) / 40, 0, .22);
    for (let r = 0; r < 16; r++) {
      const hw = r < 8 ? (r + 1) * 2 : (16 - r) * 2;
      for (let c = -hw; c < hw; c++) {
        const X = sx + c, Y = sy + r;
        const gx = (c / 16 + r / 8) / 2, gy = (r / 8 - c / 16) / 2;
        const wx = tx + gx, wy = ty + gy, n = hsh(X, Y, 7);
        let col;
        if (k === 'g' || k === 'b' || k === 'M') {
          const big = hsh(Math.floor(wx * 2), Math.floor(wy * 2), 3);
          col = grass[(big * 3 | 0) % 3]; if (n < .08) col = gd; else if (n > .96) col = mul(grass[2], 1.06);
          if (k === 'M') col = mul(col, 1.04);
        } else if (k === 'r') {
          col = dirt[(n * 3 | 0)]; if (n < .05) col = dirtD;
          const edge = [[gx < .14, K(tx, ty - 1)], [gx > .86, K(tx, ty + 1)], [gy < .14, K(tx - 1, ty)], [gy > .86, K(tx + 1, ty)]];
          edge.forEach(([e, nk]) => { if (e && !['r', 'p', 'bridge', 'w'].includes(nk) && hsh(X, Y, 9) < .55) col = grass[1]; });
        } else if (k === 'p') {
          const a = Math.floor(wx * 2), bq = Math.floor(wy * 2); const fx = wx * 2 - a, fy = wy * 2 - bq;
          if (ST.herring) { const hx = Math.floor(wx * 4), hy = Math.floor(wy * 8 + (hx % 2) * 2); col = stone[Math.floor(hsh(hx, hy, 5) * 3)]; if ((wx * 4) % 1 < .12 || (wy * 8 + (hx % 2) * 2) % 1 < .14) col = grout; }
          else { col = stone[Math.floor(hsh(a, bq, 5) * 3)]; if (fx < .09 || fy < .09) col = grout; else if (n < .04) col = mul(col, .93); }
          // 広場の模様（中央の円と放射）
          const pdx = wx - 27.5, pdy = wy - 27.5, pr = Math.hypot(pdx, pdy);
          if (Math.abs(pr - 5.2) < .12 || Math.abs(pr - 6.6) < .1) col = mul(grout, .92); else if (pr > 5.3 && pr < 6.5 && !ST.herring) col = mix(col, C('#c8b48c'), .35);
        } else if (k === 'w' || k === 'm') {
          col = (hsh(Math.floor(wx * 3), Math.floor(wy * 6), 2) < .12 && n < .5) ? waterL : ((Math.floor(wx * 4) + Math.floor(wy * 2)) % 7 === 0 ? waterD : water);
          if (k === 'm') col = mix(col, moat, .5);
          if (win && k === 'm') col = mix(col, C('#dceaf0'), .5);
          const land = [[gx < .12, K(tx, ty - 1)], [gx > .88, K(tx, ty + 1)], [gy < .12, K(tx - 1, ty)], [gy > .88, K(tx + 1, ty)]];
          land.forEach(([e, nk]) => { if (e && !['w', 'm', 'S', 'bridge'].includes(nk)) col = C('#a89a80'); });
        } else if (k === 'bridge') {
          const pl = Math.floor(wy * 5); col = wood[pl % 2]; if ((wy * 5) % 1 < .12) col = C('#7a5232'); if (gx < .08 || gx > .92) col = C('#6a4428');
          if (dist > 0) { col = stone[Math.floor(hsh(Math.floor(wx * 3), Math.floor(wy * 3), 5) * 3)]; if (gy < .1 || gy > .9) col = mul(col, .8); }
        } else if (k === 'S') {
          const wave = Math.sin(wx * 3 + wy * 1.3) + hsh(Math.floor(wx * 4), Math.floor(wy * 8), 4) * 1.2;
          col = wave > 1.6 ? seaC[2] : wave > .4 ? seaC[1] : seaC[0]; col = mix(col, C('#1e4a7a'), clamp((dist - 3) / 14, 0, .4));
        } else if (k === 'B') { col = n < .1 ? mul(sand, .92) : sand;
        } else if (k === 'W') { // 麦畑：うね
          const f = fr(wx * 5); col = f < .45 ? pc.W[0] : pc.W[1]; if (n < .06) col = mul(col, .9); if (sea === 'summer' && n > .97) col = C('#d8342a');
        } else if (k === 'P') { const f = fr(wy * 4); col = f < .35 ? pc.P[1] : pc.P[0]; if (sea === 'spring' && f > .7 && n < .5) col = C('#7ab04a');
        } else if (k === 'V') { const f = fr(wy * 3), g2 = fr(wx * 6); col = (f < .32 && g2 < .7) ? pc.V[1] : pc.V[0]; if (f < .32 && n < .2) col = mul(pc.V[1], 1.2);
        } else if (k === 'O') { col = n < .5 ? pc.O[0] : pc.O[1];
        } else if (k === 'F') { col = n < .5 ? pc.F[0] : pc.F[1]; if (n < .05) col = mul(col, .85);
        } else col = grass[1];
        // 畑の境の生け垣
        if (['W', 'P', 'V', 'O', 'M'].includes(k)) { const ex = (wx + 200) % 6, ey = (wy + 200) % 5; if ((ex < .14 || ey < .16) && !win) col = mul(gd, .9); else if (ex < .14 || ey < .16) col = C('#c4cccc'); }
        if (fade) col = mix(col, haze, fade);
        b.px(X, Y, col);
      }
    }
    if ((k === 'g' || k === 'M') && hsh(tx, ty, 11) < .5) {
      for (let i = 0; i < 3; i++) { const X = sx - 10 + Math.floor(hsh(tx, ty, i) * 20), Y = sy + 4 + Math.floor(hsh(ty, tx, i) * 8); b.px(X, Y, tuft); b.px(X - 1, Y - 1, tuft); b.px(X + 1, Y - 1, tuft); }
      if (SP.flowers.length && hsh(tx, ty, 13) < (k === 'M' ? .7 : .35)) for (let i = 0; i < 4; i++) { const X = sx - 9 + Math.floor(hsh(tx, ty, 20 + i) * 18), Y = sy + 4 + Math.floor(hsh(ty, tx, 30 + i) * 8); b.px(X, Y + 1, gd); b.px(X, Y, C(SP.flowers[((tx + ty + i) % SP.flowers.length + SP.flowers.length) % SP.flowers.length])); }
    }
    if (k === 'r' && hsh(tx, ty, 17) < .4) { const X = sx - 6 + Math.floor(hsh(tx, ty, 18) * 12), Y = sy + 5 + Math.floor(hsh(tx, ty, 19) * 6); b.px(X, Y, dirtD); b.px(X + 1, Y, C('#c9ac74')); }
    if ((k === 'w' || k === 'm') && !['w', 'm', 'bridge'].includes(K(tx, ty - 1))) for (let c = -14; c < 14; c++) b.px(sx + c, sy + 7 - Math.abs(c) / 2 + 1, mul(water, .8));
    if (k === 'S' && hsh(tx, ty, 21) < .25) { const X = sx - 6 + Math.floor(hsh(tx, ty, 22) * 12), Y = sy + 6; for (let i = 0; i < 5; i++) b.px(X + i, Y - (i === 2 ? 1 : 0), C('#d8ecf6')); }
  }
  t.fillC = css(pc.F[1]);
  return { c: b.canvas(), OX, x0, y0 };
};

// ---------- 新しい小物の絵 ----------
function cypressSprite(season, v) {
  return cached('cyp|' + season + '|' + v, () => {
    const b = new PB(16, 50), g = C(season === 'winter' ? '#3a5a44' : '#2e5a34'), gl = C('#4a7a44');
    b.rect(7, 42, 2, 6, C('#5a3a20'));
    b.disc(8, 24, 5.5 + (v % 2) * .5, (x, y, dx) => (dx < -.2 ? gl : (hsh(x, y, v) < .2 ? mul(g, .85) : g)), 20);
    if (season === 'winter') for (let y = 8; y < 40; y += 6) b.px(6, y, C('#ffffff'));
    b.outline(C('#1a3020')); return b.canvas();
  });
}
function farTreeSprite(kind, season, v) { return kind === 'cypress' ? cypressSprite(season, v) : treeSprite(kind, season, v); }
function sheepSprite(f) {
  return cached('sheep' + f, () => { const b = new PB(16, 12), w = C('#f2efe6'), wd = C('#d8d2c2'); b.disc(7, 6, 5.5, (x, y, dx, dy) => (dy > .3 ? wd : (x + y) % 3 ? w : wd), 4); b.disc(12, 4 + f, 2.5, C('#3a3330')); b.px(13, 4 + f, C('#ffffff')); b.rect(4, 9, 1, 3, C('#3a3330')); b.rect(9, 9, 1, 3, C('#3a3330')); b.outline(C('#5a4a3a')); return b.canvas(); });
}
function cowSprite(f) {
  return cached('cow' + f, () => { const b = new PB(22, 14), c = C('#f2ece0'), s = C('#5a3a2a'); b.rect(3, 3, 14, 7, (x, y) => (hsh(x >> 2, y >> 2, 9) < .35 ? s : c)); b.rect(16, 1 + f, 5, 5, s); b.px(19, 2 + f, C('#ffffff')); b.px(20, 5 + f, C('#e8a0a0')); [4, 7, 13, 15].forEach(x => b.rect(x, 10, 1, 4, C('#3a2a1a'))); b.outline(C('#3a2818')); return b.canvas(); });
}
function dogSprite(f) {
  return cached('dog' + f, () => { const b = new PB(16, 12), c = C('#9a6a3a'), d = C('#7a4e2a'); b.rect(3, 4, 9, 4, c); b.rect(11, 1, 4, 4, c); b.px(14, 2, C('#2a1a10')); b.px(15, 4, C('#2a1a10')); b.px(11, 0, d); b.rect(1, 3 - f, 2, 2, d); [4, 10].forEach(x => b.rect(x, 8, 1, 3 + (f && x === 4 ? -1 : 0), d)); b.outline(C('#3a2418')); return b.canvas(); });
}
function pigeonSprite(f) {
  return cached('pig' + f, () => { const b = new PB(10, 8), g = C('#8a8e9a'), gd = C('#6a6e7a'); b.disc(4, 5, 3, (x, y, dx, dy) => (dy > .2 ? gd : g), 2); b.disc(7, 3 - f, 1.6, C('#6a7a8a')); b.px(8, 3 - f, C('#e8a040')); b.px(7, 2 - f, C('#1a1a1a')); b.px(2, 7, C('#d8803a')); b.px(5, 7, C('#d8803a')); b.outline(C('#3a3a42')); return b.canvas(); });
}
function animalSprite(a) {
  const f = a.wait > 0 ? (Math.sin(ENG.t * 5 + a.x * 3) > .6 ? 1 : 0) : (Math.floor(ENG.t * 8) % 2);
  return a.type === 'dog' ? dogSprite(f) : a.type === 'pigeon' ? pigeonSprite(a.fy ? 1 : f) : a.type === 'sheep' ? sheepSprite(f) : cowSprite(f);
}
function windmillSprite(season) {
  return cached('mill|' + season, () => {
    const b = new PB(30, 52), w = C('#ece4d2'), wd = C('#c4b8a0');
    b.poly([[8, 50], [22, 50], [20, 20], [10, 20]], (x) => (x < 15 ? w : wd)); b.rect(13, 40, 4, 10, C('#5a3a20'));
    b.rect(14, 28, 2, 3, C('#3a5a7a'));
    b.poly([[7, 21], [15, 8], [23, 21]], (x) => (x < 15 ? C('#a85a3a') : C('#8a4428')));
    if (season === 'winter') b.poly([[10, 17], [15, 9], [20, 17]], C('#ffffff'));
    b.outline(C('#3a2818')); return b.canvas();
  });
}
function townShipSprite(v) {
  return cached('ship' + v, () => {
    const b = new PB(48, 44), hull = C('#6a4426'), hullL = C('#8a5a32');
    b.poly([[4, 34], [44, 30], [40, 38], [10, 41]], (x, y) => (y < 35 ? hullL : hull)); b.rect(8, 36, 30, 1, C('#e0b84a'));
    b.rect(23, 6, 2, 28, C('#4a3020'));
    b.poly([[12, 10], [36, 9], [35, 28], [13, 29]], (x, y) => ((x + y) % 9 === 0 ? C('#e2dac6') : C('#f4eee0')));
    if (v % 2 === 0) { b.rect(23, 11, 2, 16, C('#c42a2a')); b.rect(15, 17, 18, 2, C('#c42a2a')); } else b.rect(13, 18, 23, 3, C('#2a4a9a'));
    b.rect(24, 2, 9, 4, C(v % 2 ? '#e0b84a' : '#c42a2a'));
    b.outline(C('#2a1a10')); return b.canvas();
  });
}
function statueSprite(v) {
  return cached('statue' + v, () => {
    const b = new PB(26, 56), st = C('#c8c0b0'), sd = C('#9a9284'), sl = C('#e2dccf');
    b.poly([[2, 46], [13, 41], [24, 46], [13, 51]], sl); b.poly([[2, 46], [13, 51], [13, 55], [2, 50]], st); b.poly([[13, 51], [24, 46], [24, 50], [13, 55]], sd);
    b.rect(8, 28, 10, 16, (x) => (x < 12 ? sl : x > 15 ? sd : st)); b.rect(7, 27, 12, 2, sl); b.rect(7, 42, 12, 2, sd);
    if (v === 1) { b.rect(12, 2, 2, 26, sd); b.rect(8, 7, 10, 2, sd); b.disc(13, 4, 2, C('#e0b84a')); }
    else { b.rect(10, 12, 6, 15, (x) => (x < 13 ? sl : st)); b.disc(13, 9, 3, sl); b.rect(15, 14, 4, 2, st); b.rect(18, 6, 1, 10, C('#e0b84a')); }
    b.outline(C('#4a4238')); return b.canvas();
  });
}
function potSprite(v) {
  return cached('pot' + v + seasonOf(), () => { const b = new PB(12, 16), S = SEASON[seasonOf()], lf = (S.leaf || ['#6a7a5a', '#7a8a6a', '#8a9a7a']).map(C); b.poly([[2, 9], [10, 9], [9, 15], [3, 15]], (x) => (x < 6 ? C('#c8703a') : C('#a8582a'))); b.rect(1, 8, 10, 2, C('#d8804a')); b.disc(6, 5, 4.5, (x, y, dx) => (dx < 0 ? lf[2] : lf[1]), 4); if (S.flowers.length) [[4, 3], [7, 2], [8, 5]].forEach(([x, y], i) => b.px(x, y, C(S.flowers[(i + v) % S.flowers.length]))); b.outline(C('#3a2818')); return b.canvas(); });
}
function mountainSprite(kind, season, v) {
  return cached('mtn|' + kind + '|' + season + '|' + v, () => {
    const r = rngOf('m' + kind + v), alps = kind === 'alps', W = alps ? 170 : 150, H = alps ? 110 : 60, b = new PB(W, H);
    const base = alps ? C('#6e7e9a') : C(season === 'winter' ? '#c8d0d0' : '#7e9a5a'), dark = mul(base, .82), lite = mul(base, 1.12);
    const peaks = []; for (let i = 0; i < 3; i++) peaks.push([25 + i * 55 + r() * 20, alps ? 8 + r() * 40 : 14 + r() * 24, alps ? 1 + r() * .4 : .45 + r() * .2]);
    const top = x => Math.min(...peaks.map(([px, py, sl]) => py + Math.abs(x - px) * sl + Math.sin(x * .3 + v) * (alps ? 1.5 : .8)));
    for (let x = 0; x < W; x++) { const tp = Math.max(0, Math.round(top(x))), pk = peaks.reduce((a, p) => Math.abs(x - p[0]) < Math.abs(x - a[0]) ? p : a); for (let y = tp; y < H; y++) { let c = x < pk[0] ? lite : (x - pk[0] < 3 ? base : dark); if (alps && y < pk[1] + 16 + Math.sin(x * .7) * 3) c = x < pk[0] ? C('#ffffff') : C('#d6dfec'); else if (hsh(x >> 1, y >> 1, v) < .12) c = mul(c, .93); if (y > H - 12) c = mix(c, C(season === 'winter' ? '#c4ccc8' : '#4e7a3a'), (y - (H - 12)) / 12); b.px(x, y, c); } }
    if (!alps) for (let i = 0; i < 12; i++) { const x = 6 + r() * (W - 12) | 0, tp = Math.round(top(x)); b.rect(x - 1, tp - 5, 3, 7, C('#2e5a34')); b.px(x, tp - 6, C('#2e5a34')); }
    return b.canvas();
  });
}

// ---------- 町を飾る ----------
const _townLayout0 = townLayout;
townLayout = function (id) {
  const t = _townLayout0(id), R = rngOf('plus' + id), N = t.N;
  t.land = landOf(id); t.seed = (hsh(id.length, id.charCodeAt(0), 3) * 1000) | 0;
  t.south = ['ita', 'south', 'ibe', 'byz'].includes(t.reg);
  t.moat = (t.reg === 'north' || t.reg === 'central') && t.land !== 'sea';
  t.wallMat = t.reg === 'north' ? 'brick' : t.reg === 'byz' ? 'byz' : t.south ? 'sand' : 'stone';
  t.towerRoof = t.reg === 'north' ? 'slate' : t.south ? 'terra' : 'red';
  t.flagC = CITY_FLAG[id] || '#a82a2a';
  // 町の外の小物は作り直す
  t.props = t.props.filter(P => { const k = t.T[P.y] && t.T[P.y][P.x]; if (k !== 'out') return true; for (let yy = P.y; yy < P.y + P.size; yy++) for (let xx = P.x; xx < P.x + P.size; xx++) if (t.occ[yy] && t.occ[yy][xx] === P) t.occ[yy][xx] = null; return false; });
  // 城壁（四方）と塔・門
  const riv = y => t.river && y >= t.river[0] - 1 && y <= t.river[1] + 1;
  const g0 = MAINR[0] - 1.6, g1 = MAINR[1] + 1.6;
  const segX = (xx, ya, yb) => { const out = []; let s = ya; for (let y = ya; y <= yb; y++) { if (y === yb || riv(y)) { if (y > s) out.push({ x: xx, y: s, w: 1, d: y - s }); s = y + 1; } } return out; };
  const ga = Math.floor(g0), gb = Math.ceil(g1);
  t.walls = [{ x: 0, y: -1, w: N, d: 1 }, ...segX(-1, 0, N), ...segX(N, -1, N), { x: -1, y: N, w: ga + 1, d: 1 }, { x: gb, y: N, w: N + 1 - gb, d: 1 }];
  t.towers = [[-1.4, -1.4], [N - .4, -1.4], [-1.4, N - .4], [N - .4, N - .4]];
  for (let i = 9; i < N - 3; i += 10) { t.towers.push([i, -1.4]); if (!riv(i) && !riv(i + 1)) { t.towers.push([-1.4, i]); t.towers.push([N - .4, i]); } if (i < g0 - 2 || i > g1 + 1) t.towers.push([i, N - .4]); }
  if (t.river) { t.towers.push([-1.4, t.river[0] - 2.2], [-1.4, t.river[1] + 1.4], [N - .4, t.river[0] - 2.2], [N - .4, t.river[1] + 1.4]); }
  const gs = t.south;
  t.gate = { x: g0 - .3, y: N - .45, w: g1 - g0 + .6, d: 1.9, spec: { key: 'gate|' + t.wallMat + '|' + t.towerRoof + '|' + t.flagC, parts: [
    { x: 0, y: 0, w: 1.9, d: 1.9, h: 58, wall: t.wallMat, tower: true, spire: gs ? 0 : 26, crenel: gs, roof: t.towerRoof, win: false, flag: t.flagC },
    { x: g1 - g0 - 1.3, y: 0, w: 1.9, d: 1.9, h: 58, wall: t.wallMat, tower: true, spire: gs ? 0 : 26, crenel: gs, roof: t.towerRoof, win: false, flag: t.flagC },
    { x: 1.9, y: .35, w: g1 - g0 - 3.2, d: 1.2, z: 30, h: 16, wall: t.wallMat, crenel: true, roofH: 0, win: false }] } };
  // 門番
  [MAINR[0] + .2, MAINR[1] + .8].forEach(x => t.walkers.push({ x, y: N - .9, guard: true, wait: 1e9, walk: 0, dir: 'down', look: Object.assign(lookOf('knight', R), { carry: 'spear', cross: t.flagC }) }));
  // 広場の像・十字架・植木鉢・旗の綱
  addProp(t, 21, 21, 'statue', R, true, 1, 0); addProp(t, 33, 33, 'statue', R, true, 1, 1);
  for (let y = 3; y < N - 2; y += 4) [MAINR[0] - 1, MAINR[1] + 1].forEach(x => { if (t.T[y][x] === 'g' && !t.occ[y][x] && R() < .55) addProp(t, x, y, 'pot', R); });
  t.props.forEach(P => { if (P.type === 'statue' || P.type === 'pot') P.custom = true; });
  t.bunting = [];
  [PLZ[0] - 3, PLZ[1] + 3, PLZ[0] - 9, PLZ[1] + 9].forEach((y, i) => { if (y > 1 && y < N - 2) t.bunting.push({ x0: MAINR[0] - .2, x1: MAINR[1] + 1.2, y: y + .5, a: 'x', v: i }); });
  [PLZ[0] - 3, PLZ[1] + 3].forEach((x, i) => t.bunting.push({ y0: MAINR[0] - .2, y1: MAINR[1] + 1.2, x: x + .5, a: 'y', v: i + 2 }));
  // 動物：犬・鳩
  for (let i = 0; i < 2; i++) { const p = randWalkT(t, R); t.animals.push({ type: 'dog', x: p[0], y: p[1], tx: 0, ty: 0, wait: R() * 3, f: 0 }); }
  for (let i = 0; i < 10; i++) t.animals.push({ type: 'pigeon', x: PLZ[0] + 2 + R() * 10, y: PLZ[0] + 2 + R() * 10, tx: 0, ty: 0, wait: R() * 4, f: 0, home: true });
  // 人々をにぎやかに
  const kinds = [['student', .14], ['dominican', .05], ['franciscan', .05], ['merchant', .07], ['lady', .05], ['pilgrim', .04], ['noble', .02]];
  t.walkers.filter(w => !w.guard).forEach(w => { let r = R(); for (const [k, pr] of kinds) { if (r < pr) { w.look = lookOf(k, R); break; } r -= pr; } });
  for (let i = 0; i < 3; i++) { const p = randWalkT(t, R); t.walkers.push({ x: p[0], y: p[1], tx: p[0], ty: p[1], wait: R() * 3, walk: 0, dir: 'down', look: Object.assign(lookOf('knight', R), { carry: 'spear', cross: t.flagC }), say: null, sayT: 0 }); }
  for (let i = 0; i < 10; i++) { const p = randWalkT(t, R); t.walkers.push({ x: p[0], y: p[1], tx: p[0], ty: p[1], wait: R() * 4, walk: 0, dir: 'down', look: lookOf(R() < .5 ? 'folkW' : 'folkM', R), say: null, sayT: 0 }); }
  // 町の外：森・畑の小物・農家・風車・羊・船・遠くの山
  t.outer = []; t.far = [];
  const M = TMARG, L = t.land, sea = seasonOf();
  for (let y = -M; y < N + M; y++) for (let x = -M; x < N + M; x++) {
    const inGrid = x >= 0 && y >= 0 && x < t.S && y < t.S && t.T[y][x] !== 'out'; if (inGrid) continue;
    const k = landKind(t, x, y), h = hsh(x, y, t.seed + 7);
    if (k === 'F' && h < (Math.max(x < 0 ? -x : x - N + 1, y < 0 ? -y : y - N + 1) >= M - 2 ? .95 : .62)) { const kind = L === 'hills' ? (h < .3 ? 'cypress' : 'oak') : L === 'alps' || t.reg === 'north' ? (h < .35 ? 'pine' : 'oak') : (h < .15 ? 'pine' : h < .5 ? 'oak' : 'apple'); t.outer.push({ type: 'tree', kind, x: x + .2 + hsh(y, x, 3) * .6, y: y + .2 + hsh(x, y, 4) * .6, v: (h * 40 | 0) % 4 }); }
    else if (k === 'O' && h < .2) t.outer.push({ type: 'tree', kind: 'oak', x: x + .5, y: y + .5, v: 2, small: true });
    else if (k === 'V' && h < .06) t.outer.push({ type: 'tree', kind: 'cypress', x: x + .5, y: y + .5, v: 1 });
    else if (k === 'W' && h < .03 && (sea === 'summer' || sea === 'autumn')) t.outer.push({ type: 'hay', x: x + .5, y: y + .5 });
    else if (k === 'M' && h < .05 && sea !== 'winter') t.outer.push({ type: h < .035 ? 'sheep' : 'cow', x: x + .5, y: y + .5, ph: h * 50 });
    else if (k === 'g' && h < .05 && Math.max(x < 0 ? -x : x - N + 1, y < 0 ? -y : y - N + 1) === 1) {} // 壁ぎわは空ける
    else if (k === 'S' && h < .012) t.outer.push({ type: 'ship', x: x + .5, y: y + .5, v: (h * 1000 | 0) % 2 });
  }
  // 農家と風車（畑の中にいくつか）
  let farms = 0, mills = 0;
  for (let i = 0; i < 400 && (farms < 6 || mills < 2); i++) {
    const x = Math.floor(-M + 2 + R() * (N + 2 * M - 4)), y = Math.floor(-M + 2 + R() * (N + 2 * M - 4));
    const inside = x >= -3 && y >= -3 && x <= N + 2 && y <= N + 2; if (inside) continue;
    const k = landKind(t, x, y); if (!['W', 'M', 'P', 'V', 'O'].includes(k)) continue;
    if (t.outer.some(o => Math.abs(o.x - x) < 3 && Math.abs(o.y - y) < 3 && (o.type === 'farm' || o.type === 'mill'))) continue;
    if (mills < 2 && L !== 'sea' && R() < .4) { t.outer.push({ type: 'mill', x: x + .5, y: y + .5 }); mills++; }
    else if (farms < 6) { t.outer.push({ type: 'farm', x, y, w: 2, d: 2, spec: houseSpec(R, t.reg, 2, 2, R() < .5 ? 'L' : 'R', 900 + i) }); farms++; }
  }
  t.outer = t.outer.filter(o => !(o.type !== 'farm' && t.outer.some(f => f.type === 'farm' && o.x >= f.x - .3 && o.x <= f.x + 2.3 && o.y >= f.y - .3 && o.y <= f.y + 2.3)));
  // 地平線の山並み（奥の二辺）
  if (L === 'alps' || L === 'hills') for (let i = -M; i < N + M; i += 5) { t.far.push({ kind: L, x: -M - 1, y: i, v: (i + 40) % 5 }); t.far.push({ kind: L, x: i, y: -M - 1, v: (i + 43) % 5 }); }
  return t;
};

// 遠景（いちばん奥）
function drawFar(X, t, cam) {
  if (!t.far) return;
  const sea = seasonOf();
  t.far.forEach(f => { const p = townIso(f.x, f.y), s = mountainSprite(f.kind, sea, f.v), sx = p[0] - s.width / 2 - cam[0], sy = p[1] - s.height + 10 - cam[1]; if (sx > AW || sy > AH || sx + s.width < 0 || sy + s.height < 0) return; X.drawImage(s, Math.round(sx), Math.round(sy)); });
}
// 町の外の小物・門・旗の綱・像
function extraDrawables(X, t, cam, night) {
  const out = [], sea = seasonOf();
  const onScr = (x, y, r = 80) => { const p = townIso(x, y), sx = p[0] - cam[0], sy = p[1] - cam[1]; return sx > -r && sx < AW + r && sy > -r && sy < AH + r + 60; };
  (t.outer || []).forEach(o => {
    if (!onScr(o.x, o.y)) return;
    if (o.type === 'farm') return out.push({ x: o.x, y: o.y, w: o.w, d: o.d, draw: () => { const s = buildingSprite(o.spec, night), p = townIso(o.x, o.y); X.drawImage(s.c, p[0] - s.ox - cam[0], p[1] - s.oy - cam[1] - 8); } });
    out.push({ x: o.x - .02, y: o.y - .02, w: .04, d: .04, draw: () => {
      const p = townIso(o.x, o.y), px = Math.round(p[0] - cam[0]), py = Math.round(p[1] - cam[1]);
      let s;
      if (o.type === 'tree') { s = farTreeSprite(o.kind, sea, o.v); if (o.small) { X.drawImage(s, px - s.width * .35, py - s.height * .7 + 3, s.width * .7, s.height * .7); return; } X.drawImage(s, px - s.width / 2, py - s.height + 4); return; }
      if (o.type === 'hay') { s = propSprite('hay', 0, night); X.drawImage(s, px - s.width / 2, py - s.height + 3); return; }
      if (o.type === 'sheep' || o.type === 'cow') { const f = Math.sin(ENG.t * 1.5 + o.ph) > .7 ? 1 : 0; s = o.type === 'sheep' ? sheepSprite(f) : cowSprite(f); X.drawImage(s, px - s.width / 2, py - s.height + 2); return; }
      if (o.type === 'ship') { s = townShipSprite(o.v); X.drawImage(s, px - s.width / 2 + Math.round(Math.sin(ENG.t * .3 + o.x) * 6), py - s.height + 6 + Math.round(Math.sin(ENG.t * 1.2 + o.y))); return; }
      if (o.type === 'mill') { s = windmillSprite(sea); X.drawImage(s, px - s.width / 2, py - s.height + 3); const hx = px, hy = py - s.height + 25, a0 = ENG.t * .8; X.strokeStyle = '#5a3a20'; X.lineWidth = 1.5; for (let k = 0; k < 4; k++) { const a = a0 + k * Math.PI / 2, ex = hx + Math.cos(a) * 17, ey = hy + Math.sin(a) * 17; X.beginPath(); X.moveTo(hx, hy); X.lineTo(ex, ey); X.stroke(); X.fillStyle = 'rgba(240,232,214,.95)'; X.beginPath(); X.moveTo(hx + Math.cos(a) * 5, hy + Math.sin(a) * 5); X.lineTo(ex, ey); X.lineTo(ex + Math.cos(a + 1.57) * 4, ey + Math.sin(a + 1.57) * 4); X.lineTo(hx + Math.cos(a) * 5 + Math.cos(a + 1.57) * 4, hy + Math.sin(a) * 5 + Math.sin(a + 1.57) * 4); X.fill(); } return; }
    } });
  });
  if (t.gate) { const g = t.gate; out.push({ x: g.x, y: g.y, w: g.w, d: g.d, draw: () => { const s = buildingSprite(g.spec, night), p = townIso(g.x, g.y); X.drawImage(s.c, p[0] - s.ox - cam[0], p[1] - s.oy - cam[1] - 8); } }); }
  (t.bunting || []).forEach(bn => {
    const A = bn.a === 'x' ? [bn.x0, bn.y] : [bn.x, bn.y0], B = bn.a === 'x' ? [bn.x1, bn.y] : [bn.x, bn.y1];
    if (!onScr(A[0], A[1], 120)) return;
    out.push({ x: Math.min(A[0], B[0]), y: Math.min(A[1], B[1]), w: Math.abs(B[0] - A[0]) + .05, d: Math.abs(B[1] - A[1]) + .05, draw: () => {
      const pa = townIso(A[0], A[1]), pb = townIso(B[0], B[1]), z = 40, cols = ['#c4262a', '#e0b030', '#2a5ab0', '#f4ecd8', '#3a8a4a'];
      const ax = pa[0] - cam[0], ay = pa[1] - cam[1] - z, bx = pb[0] - cam[0], by = pb[1] - cam[1] - z;
      X.fillStyle = '#5a3a20'; X.fillRect(Math.round(ax), Math.round(ay), 1, z); X.fillRect(Math.round(bx), Math.round(by), 1, z);
      X.strokeStyle = '#4a3020'; X.lineWidth = 1; X.beginPath(); const n = 14; for (let i = 0; i <= n; i++) { const tt = i / n, x = ax + (bx - ax) * tt, y = ay + (by - ay) * tt + Math.sin(tt * Math.PI) * 7; i ? X.lineTo(x, y) : X.moveTo(x, y); } X.stroke();
      for (let i = 1; i < n; i++) { const tt = i / n, x = ax + (bx - ax) * tt, y = ay + (by - ay) * tt + Math.sin(tt * Math.PI) * 7, sw = Math.sin(ENG.t * 3 + i + bn.v) * .8; X.fillStyle = cols[(i + bn.v) % cols.length]; X.beginPath(); X.moveTo(x - 2, y); X.lineTo(x + 2, y); X.lineTo(x + sw, y + 5); X.fill(); }
    } });
  });
  return out;
}
// 像・植木鉢の絵（propSprite の拡張）
const _propSprite0 = propSprite;
propSprite = function (type, v = 0, night = false) {
  if (type === 'statue') return statueSprite(v);
  if (type === 'pot') return potSprite(v);
  return _propSprite0(type, v, night);
};
// 鳩：近づくと飛び立つ
const _updateTown0 = updateTown;
updateTown = function (dt) {
  _updateTown0(dt);
  const t = ENG.town; if (!t || ENG.mode !== 'town' || ENG.inside) return;
  t.animals.forEach(a => {
    if (a.type !== 'pigeon') return;
    if (a.fly > 0) { a.fly -= dt; a.fy = Math.sin(Math.min(1, 1 - a.fly / 1.2) * Math.PI) * 26; a.x += (a.tx - a.x) * dt * 2.2; a.y += (a.ty - a.y) * dt * 2.2; a.wait = .5; if (a.fly <= 0) a.fy = 0; return; }
    if (Math.hypot(a.x - ENG.pos.x, a.y - ENG.pos.y) < 1.6 && ENG.moving) { a.fly = 1.2; a.tx = PLZ[0] + 1 + Math.random() * 12; a.ty = PLZ[0] + 1 + Math.random() * 12; }
    else if (a.x < PLZ[0] || a.y < PLZ[0] || a.x > PLZ[1] + 1 || a.y > PLZ[1] + 1) { a.tx = PLZ[0] + 2 + Math.random() * 10; a.ty = PLZ[0] + 2 + Math.random() * 10; }
  });
};
