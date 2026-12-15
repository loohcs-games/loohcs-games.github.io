// ワールド生成（決まったシードで、サーバーとクライアントが同じ街を作る）
// 3.2km四方を100m格子の道路で区切り、4×4の区画に16の街を置く。
// 家・小屋・お店はすべて「壁＋ドア＋窓＋家具」で作るので中に入れる。屋根にははしごで登れる。

export const WORLD = {
  size: 3200,
  half: 1600,
  grid: 100,
  road: 14,          // 道路幅
  cells: 32,
  dn: 4,             // 区画の数（1辺）
  dc: 8,             // 1区画のマス数（1辺）
};
const H = WORLD.half, G = WORLD.grid, RH = WORLD.road / 2, NC = WORLD.cells, DC = WORLD.dc, DN = WORLD.dn;
export const STEP = 0.45;      // 歩いて乗り越えられる段差
const CELL = 25;               // 当たり判定の格子（細かいほど速い）

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 区画（4×4）。行は北（-z）から
export const DISTRICTS = [
  { id: 'snow',    name: 'スノーリッジ',   sub: '雪山・スキー場',     ground: 0xf2f6fa, dx: 0, dz: 0 },
  { id: 'river',   name: 'リバーフォール', sub: '川・森林・橋',       ground: 0x74c452, dx: 1, dz: 0 },
  { id: 'farm',    name: 'ひまわり牧場',   sub: '畑・牧場・風車',     ground: 0xa5d65a, dx: 2, dz: 0 },
  { id: 'desert',  name: 'レッドバレー',   sub: '砂漠・荒野',         ground: 0xeeba7c, dx: 3, dz: 0 },
  { id: 'onsen',   name: 'ゆけむり村',     sub: '山あいの温泉街',     ground: 0x86b86a, dx: 0, dz: 1 },
  { id: 'central', name: 'セントラルパーク', sub: '中央公園',         ground: 0x80d35c, dx: 1, dz: 1 },
  { id: 'school',  name: 'さくら学園',     sub: '学校・グラウンド',   ground: 0x8fd06a, dx: 2, dz: 1 },
  { id: 'ruins',   name: '太陽の遺跡',     sub: 'ピラミッド・古代遺跡', ground: 0xdcc088, dx: 3, dz: 1 },
  { id: 'iron',    name: 'アイアンシティ', sub: '工場・倉庫',         ground: 0xa2a29a, dx: 0, dz: 2 },
  { id: 'shrine',  name: 'みやび古都',     sub: '神社・お寺・古い町', ground: 0x7fbf5e, dx: 1, dz: 2 },
  { id: 'fun',     name: 'ワンダーランド', sub: '遊園地',             ground: 0x84d070, dx: 2, dz: 2 },
  { id: 'metro',   name: 'ニューメトロ',   sub: '大都会・高層ビル',   ground: 0xb8bcc3, dx: 3, dz: 2 },
  { id: 'hanami',  name: 'ハナミタウン',   sub: '住宅街・商店街',     ground: 0x93d76e, dx: 0, dz: 3 },
  { id: 'neon',    name: 'ネオンベイ',     sub: '夜の繁華街',         ground: 0x3b3a4a, dx: 1, dz: 3 },
  { id: 'airport', name: 'スカイポート',   sub: '空港・格納庫',       ground: 0x8fc77a, dx: 2, dz: 3 },
  { id: 'beach',   name: 'サンビーチ',     sub: '海岸・リゾート・港', ground: 0xf3e2a6, dx: 3, dz: 3 },
];
const DMAP = {};
for (const d of DISTRICTS) DMAP[d.dx + ',' + d.dz] = d;

export function districtAt(x, z) {
  const i = Math.floor((x + H) / G), j = Math.floor((z + H) / G);
  const dx = Math.min(DN - 1, Math.max(0, Math.floor(i / DC)));
  const dz = Math.min(DN - 1, Math.max(0, Math.floor(j / DC)));
  return DMAP[dx + ',' + dz];
}
export function districtCenter(d) {
  return { x: -H + (d.dx * DC + 4) * G, z: -H + (d.dz * DC + 4) * G };
}

// --- 水 ---
const RIVER_X = -350, RIVER_W = 25, SEA_Z = 1510, SEA_X = -400;
function onHRoad(z) { const r = ((z + H) % G + G) % G; return r < RH || r > G - RH; }
function onVRoad(x) { const r = ((x + H) % G + G) % G; return r < RH || r > G - RH; }
export function isWater(x, z) {
  if (z > SEA_Z && x > SEA_X) return true;
  if (Math.abs(x - RIVER_X) < RIVER_W && z < SEA_Z + 5 && !onHRoad(z)) return true;
  return false;
}
// 橋の下も含めた水面（ボート用）
export function isWaterBody(x, z) {
  if (z > SEA_Z && x > SEA_X) return true;
  return Math.abs(x - RIVER_X) < RIVER_W && z < SEA_Z + 5;
}
export function isRoad(x, z) {
  if (isWater(x, z)) return false;
  return onHRoad(z) || onVRoad(x);
}
export function inBounds(x, z) { return Math.abs(x) < H - 1 && Math.abs(z) < H - 1; }

function segOk(x1, z1, x2, z2) {
  const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
  if (mz > SEA_Z && mx > SEA_X) return false;
  if (z1 === z2 && z1 > SEA_Z - 1 && mx > SEA_X) return false;
  return true;
}

// 家の向き：front は玄関のある側。ローカル座標 (u=横, v=奥行き、玄関は v=-D/2)
const FRONT_RY = { n: Math.PI, s: 0, w: -Math.PI / 2, e: Math.PI / 2 };
export function houseL(h, u, v) {
  switch (h.front) {
    case 'n': return { x: h.x + u, z: h.z + v };
    case 's': return { x: h.x - u, z: h.z - v };
    case 'w': return { x: h.x + v, z: h.z - u };
    default:  return { x: h.x - v, z: h.z + u };
  }
}
function houseS(front, su, sv) { return (front === 'n' || front === 's') ? { w: su, d: sv } : { w: sv, d: su }; }

// 面（歩ける面）の高さ。外なら -Infinity
export function surfH(o, x, z) {
  const dx = x - o.x, dz = z - o.z;
  if (Math.abs(dx) > o.w / 2 || Math.abs(dz) > o.d / 2) return -Infinity;
  switch (o.kind) {
    case 'flat': return o.base;
    case 'gable': {
      const t = o.ridge === 'x' ? Math.abs(dz) / (o.d / 2) : Math.abs(dx) / (o.w / 2);
      return o.base + o.rise * (1 - t);
    }
    case 'ramp': case 'slide': {
      let t;
      if (o.dir === '+x') t = (dx + o.w / 2) / o.w; else if (o.dir === '-x') t = (o.w / 2 - dx) / o.w;
      else if (o.dir === '+z') t = (dz + o.d / 2) / o.d; else t = (o.d / 2 - dz) / o.d;
      return o.base + o.rise * t;
    }
  }
  return -Infinity;
}

// --- ワールド本体 ---
export function buildWorld(seed = 20261203) {
  const R = rng(seed);
  const boxes = [];    // 固い箱 {x,z,w,d,h,y0?,c,kind}
  const circles = [];  // 固い円柱 {x,z,r,h,kind}
  const surfs = [];    // 歩ける面 {kind:'flat'|'gable'|'ramp'|'slide', x,z,w,d,base,rise,...}
  const houses = [];   // 入れる建物
  const ladders = [];  // {x,z,ry,nx,nz,top}
  const tramps = [];   // トランポリン {x,z,r}
  const hides = [];    // 隠れ場所 {id,x,z,ry,kind}
  const crates = [];   // 壊せる箱 {id,x,z}
  const decor = [];    // 見た目だけ {kind,x,z,...}
  const cellIdx = new Map();
  const reserved = [];
  const shops = [], warps = [], docks = [], parked = [];

  for (const d of DISTRICTS) {
    const c = districtCenter(d);
    shops.push({ id: 'fs_' + d.id, x: c.x + 14, z: c.z + 14, name: d.name + ' 交換所', fixed: true, district: d.id });
    warps.push({ id: 'w_' + d.id, x: c.x - 14, z: c.z - 14, name: d.name + ' 転送施設', district: d.id });
    reserved.push({ x0: c.x + 7, z0: c.z + 7, x1: c.x + 30, z1: c.z + 30 });
    reserved.push({ x0: c.x - 30, z0: c.z - 30, x1: c.x - 7, z1: c.z - 7 });
  }

  // 建物・遊具などが置かれた範囲（木やほかの物と重ならないように）
  const occ = new Map();
  const okey = (i, j) => i * 1000 + j;
  const occupy = (x0, z0, x1, z1) => {
    const r = { x0, z0, x1, z1 };
    for (let i = Math.floor((x0 + H) / CELL); i <= Math.floor((x1 + H) / CELL); i++)
      for (let j = Math.floor((z0 + H) / CELL); j <= Math.floor((z1 + H) / CELL); j++) {
        const k = okey(i, j); if (!occ.has(k)) occ.set(k, []); occ.get(k).push(r);
      }
  };
  const blocked = (x0, z0, x1, z1) => {
    for (const r of reserved) if (x0 < r.x1 && x1 > r.x0 && z0 < r.z1 && z1 > r.z0) return true;
    for (let i = Math.floor((x0 + H) / CELL); i <= Math.floor((x1 + H) / CELL); i++)
      for (let j = Math.floor((z0 + H) / CELL); j <= Math.floor((z1 + H) / CELL); j++) {
        const l = occ.get(okey(i, j));
        if (l) for (const r of l) if (x0 < r.x1 && x1 > r.x0 && z0 < r.z1 && z1 > r.z0) return true;
      }
    if (isWater(x0, z0) || isWater(x1, z1) || isWater(x0, z1) || isWater(x1, z0) || isWater((x0 + x1) / 2, (z0 + z1) / 2)) return true;
    return false;
  };
  const addBox = (x, z, w, d, h, c, kind, extra) => {
    if (blocked(x - w / 2, z - d / 2, x + w / 2, z + d / 2)) return null;
    const b = Object.assign({ x, z, w, d, h, c, kind }, extra || {});
    boxes.push(b);
    if (kind !== 'fence') occupy(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
    return b;
  };
  const forceBox = (x, z, w, d, h, c, kind, extra) => { const b = Object.assign({ x, z, w, d, h, c, kind }, extra || {}); boxes.push(b); return b; };
  const addCircle = (x, z, r, h, kind) => {
    if (blocked(x - r, z - r, x + r, z + r)) return false;
    circles.push({ x, z, r, h, kind });
    if (r > 3) occupy(x - r, z - r, x + r, z + r);
    return true;
  };
  const pick = (arr) => arr[Math.floor(R() * arr.length)];
  let hideN = 0, crateN = 0;
  const addHide = (x, z, ry, kind) => hides.push({ id: hideN++, x, z, ry, kind });
  const addCrate = (x, z) => { if (!blocked(x - 0.6, z - 0.6, x + 0.6, z + 0.6)) { crates.push({ id: crateN++, x, z }); occupy(x - 0.6, z - 0.6, x + 0.6, z + 0.6); } };
  const addTramp = (x, z) => { if (!blocked(x - 1.6, z - 1.6, x + 1.6, z + 1.6)) { tramps.push({ x, z, r: 1.5 }); occupy(x - 1.7, z - 1.7, x + 1.7, z + 1.7); } };
  // はしご：(x,z) は壁の外側の足元、(nx,nz) は壁から外向き
  const addLadder = (x, z, nx, nz, top) => { const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; ladders.push({ x, z, nx, nz, top, ry: Math.atan2(nx, nz) }); };

  // ---------- 入れる建物 ----------
  // style: house / cabin / shop / shack / hut
  const STYLE = {
    house: { wallH: 3.4, rise: 2.4, roof: 'gable' },
    cabin: { wallH: 3.2, rise: 2.8, roof: 'gable' },
    shop:  { wallH: 3.8, rise: 0,   roof: 'flat' },
    shack: { wallH: 3.0, rise: 0,   roof: 'flat' },
    hut:   { wallH: 3.0, rise: 1.6, roof: 'gable' },
    barn:  { wallH: 4.6, rise: 3.0, roof: 'gable' },
    temple:{ wallH: 4.0, rise: 3.2, roof: 'gable' },
    gym:   { wallH: 6.5, rise: 0,   roof: 'flat' },
  };
  function addHouse(cx, cz, W, D, front, style, wallC, roofC, opt = {}) {
    const st = STYLE[style];
    const fs = houseS(front, W, D);
    if (blocked(cx - fs.w / 2 - 0.5, cz - fs.d / 2 - 0.5, cx + fs.w / 2 + 0.5, cz + fs.d / 2 + 0.5)) return null;
    occupy(cx - fs.w / 2 - 0.8, cz - fs.d / 2 - 0.8, cx + fs.w / 2 + 0.8, cz + fs.d / 2 + 0.8);
    const h = { id: houses.length, x: cx, z: cz, W, D, front, ry: FRONT_RY[front], style, wallH: st.wallH, rise: st.rise, roofKind: st.roof,
      wallC, roofC, w: fs.w, d: fs.d, winU: -W / 4, doorW: style === 'shop' ? W - 2.4 : 1.7, chimney: (style === 'house' || style === 'cabin') && R() < 0.5 };
    const T = 0.25, wh = st.wallH;
    const wall = (u0, u1, v, y0 = 0, y1 = wh) => {           // 横壁（u方向）
      if (u1 - u0 < 0.05) return;
      const c = houseL(h, (u0 + u1) / 2, v), s = houseS(front, u1 - u0, T);
      forceBox(c.x, c.z, s.w, s.d, y1, wallC, 'wall', { y0, house: h.id });
    };
    const wallV = (u, v0, v1, y0 = 0, y1 = wh) => {          // 縦壁（v方向）
      if (v1 - v0 < 0.05) return;
      const c = houseL(h, u, (v0 + v1) / 2), s = houseS(front, T, v1 - v0);
      forceBox(c.x, c.z, s.w, s.d, y1, wallC, 'wall', { y0, house: h.id });
    };
    const hw = W / 2, hd = D / 2;
    // 正面：ドア（お店は大きな入口）
    const dw = h.doorW;
    wall(-hw, -dw / 2, -hd + T / 2); wall(dw / 2, hw, -hd + T / 2);
    wall(-dw / 2, dw / 2, -hd + T / 2, style === 'shop' ? 2.8 : 2.2, wh);
    // 裏：窓（ジャンプで飛び出せる）
    const wu = h.winU, ww = 1.5;
    wall(-hw, wu - ww / 2, hd - T / 2); wall(wu + ww / 2, hw, hd - T / 2);
    wall(wu - ww / 2, wu + ww / 2, hd - T / 2, 0, 0.9); wall(wu - ww / 2, wu + ww / 2, hd - T / 2, 2.1, wh);
    // 左右
    wallV(-hw + T / 2, -hd + T, hd - T); wallV(hw - T / 2, -hd + T, hd - T);
    // 屋根（歩ける面）
    const oh = 0.45;
    if (st.roof === 'gable') {
      const ridge = h.w >= h.d ? 'x' : 'z';
      h.ridge = ridge;
      surfs.push({ kind: 'gable', x: cx, z: cz, w: h.w + oh * 2, d: h.d + oh * 2, base: wh, rise: st.rise, ridge, house: h.id });
    } else {
      surfs.push({ kind: 'flat', x: cx, z: cz, w: h.w + 0.1, d: h.d + 0.1, base: wh, house: h.id });
    }
    // はしご：屋根の軒（低い側）に。切妻なら棟と平行な面
    if (opt.ladder !== false && (opt.ladder || R() < 0.55)) {
      let lu, lv, nu, nv;
      if (st.roof === 'gable') {
        // 棟が u 方向なら軒は v=±hd 側（正面以外=裏）、v 方向なら u=±hw 側
        const ridgeU = (h.ridge === 'x') === (front === 'n' || front === 's');
        if (ridgeU) { lu = hw * 0.55; lv = hd; nu = 0; nv = 1; }
        else { lu = hw; lv = hd * 0.3; nu = 1; nv = 0; }
      } else { lu = hw; lv = 0; nu = 1; nv = 0; }
      const p = houseL(h, lu + nu * 0.35, lv + nv * 0.35), q = houseL(h, lu + nu, lv + nv);
      addLadder(p.x, p.z, q.x - p.x, q.z - p.z, wh);
      h.ladder = true;
    }
    // ---- 家具（固い。上に乗れる） ----
    const fur = (u, v, su, sv, hh, c, f, extra) => {
      const p = houseL(h, u, v), s = houseS(front, su, sv);
      return forceBox(p.x, p.z, s.w, s.d, hh, c, 'fur', Object.assign({ f, house: h.id, ry: h.ry, u, v, su, sv }, extra || {}));
    };
    const rug = (u, v, su, sv, c) => { const p = houseL(h, u, v), s = houseS(front, su, sv); decor.push({ kind: 'rug', x: p.x, z: p.z, w: s.w, d: s.d, c }); };
    const closet = (u, v, faceU) => {
      // 隠れ場所のクローゼット。扉は室内側を向く
      fur(u, v, 0.7, 1.2, 2.1, pick([0xb07a4a, 0xffffff, 0x8d6e63, 0x90caf9]), 'closet');
      const p = houseL(h, u, v);
      const dirP = houseL(h, u + faceU, v);
      addHide(p.x, p.z, Math.atan2(dirP.x - p.x, dirP.z - p.z), 'closet');
    };
    if (style === 'house') {
      fur(hw - 1.1, hd - 1.4, 1.6, 2.2, 0.55, pick([0xf48fb1, 0x81d4fa, 0xfff59d, 0xa5d6a7]), 'bed');
      closet(hw - 0.6, -hd + 2.6, -1);
      fur(-hw + 0.55, -hd + 2.7, 0.7, 2.6, 0.95, 0xeeeeee, 'counter');
      fur(-hw + 0.55, -hd + 4.6, 0.75, 0.75, 1.85, 0xe0f7fa, 'fridge');
      fur(wu, hd - 0.6, 2.0, 0.85, 0.8, pick([0x5c6bc0, 0xef5350, 0x26a69a, 0xffa726]), 'sofa');
      fur(-0.6, 0.6, 1.4, 0.9, 0.78, 0xa1887f, 'table');
      fur(hw - 0.4, 0.8, 0.45, 1.3, 1.0, 0x37474f, 'tv');
      rug(-0.2, 0.4, 3.2, 2.4, pick([0xffcc80, 0xce93d8, 0x80cbc4, 0xef9a9a]));
      decor.push({ kind: 'plant', ...houseL(h, -hw + 0.6, hd - 0.6) });
    } else if (style === 'cabin') {
      fur(hw - 1.0, hd - 1.3, 1.4, 2.0, 0.55, 0xc62828, 'bed');
      closet(hw - 0.55, -hd + 2.0, -1);
      fur(-hw + 0.7, hd - 0.7, 1.2, 1.0, 1.3, 0x6d4c41, 'stove');
      fur(-0.5, 0.2, 1.2, 0.8, 0.78, 0x8d6e63, 'table');
      rug(0, 0, 2.6, 2.0, 0xd84315);
    } else if (style === 'shop') {
      fur(-hw + 2.4, 0.3, 0.8, D - 4.0, 1.6, 0xfafafa, 'shelf');
      fur(0.6, 0.3, 0.8, D - 4.0, 1.6, 0xfafafa, 'shelf');
      fur(hw - 1.2, -hd + 1.8, 1.6, 0.7, 1.0, 0x8d6e63, 'counter');
      closet(hw - 0.55, hd - 1.0, -1);
    } else if (style === 'shack') {
      fur(-0.5, 0.3, 1.4, 0.9, 0.78, 0x8d6e63, 'table');
      closet(hw - 0.55, hd - 1.2, -1);
      fur(-hw + 0.7, hd - 0.8, 1.0, 1.4, 0.8, 0xa1887f, 'crate');
    } else if (style === 'barn') {
      for (let k = 0; k < 3; k++) fur(-hw + 1.0, -hd + 1.6 + k * 2.4, 1.2, 1.8, 1.0 + (k % 2) * 0.4, 0xe6c35c, 'hay');
      fur(hw - 1.0, hd - 1.0, 1.2, 1.2, 1.0, 0xe6c35c, 'hay');
      closet(hw - 0.55, -hd + 2.2, -1);
      fur(0.8, hd - 0.8, 1.0, 1.0, 0.8, 0xa1887f, 'crate');
    } else if (style === 'temple') {
      fur(0, hd - 1.0, 3.2, 1.0, 1.0, 0x8d6e63, 'counter');
      closet(-hw + 0.55, hd - 1.2, 1); closet(hw - 0.55, hd - 1.2, -1);
      rug(0, 0, W - 3, D - 3.5, 0xc62828);
    } else if (style === 'gym') {
      fur(-hw + 4, 0, 3.0, 5.0, 0.3, 0x1e88e5, 'mat');
      fur(hw - 5, 1.5, 2.0, 1.2, 0.9, 0xd7ccc8, 'crate');
      closet(-hw + 0.55, hd - 1.2, 1); closet(-hw + 0.55, hd - 2.6, 1); closet(hw - 0.55, hd - 1.2, -1);
      rug(0, 0, W - 2, D - 2, 0xffcc80);
    } else if (style === 'hut') {
      fur(hw - 0.9, hd - 0.8, 1.2, 1.0, 0.6, 0x4fc3f7, 'bed');
      closet(-hw + 0.55, hd - 0.9, 1);
    }
    houses.push(h);
    return h;
  }

  // 前庭：フェンス（門の部分はあける）・花壇・ポスト
  function frontYard(h, lotHalf) {
    const fv = -lotHalf + 0.6, gate = 2.4;
    const half = lotHalf - 0.3;
    for (const [u0, u1] of [[-half, -gate / 2], [gate / 2, half]]) {
      const c = houseL(h, (u0 + u1) / 2, fv), s = houseS(h.front, u1 - u0, 0.15);
      addBox(c.x, c.z, s.w, s.d, 0.95, 0xffffff, 'fence');
    }
    const mb = houseL(h, gate / 2 + 0.6, fv + 0.5);
    decor.push({ kind: 'mailbox', x: mb.x, z: mb.z, ry: h.ry, c: pick([0xe53935, 0x1e88e5, 0x43a047]) });
    for (const su of [-1, 1]) {
      const c = houseL(h, su * (h.W / 2 - 1.4), -h.D / 2 - 0.9), s = houseS(h.front, 2.2, 0.8);
      decor.push({ kind: 'flowers', x: c.x, z: c.z, w: s.w, d: s.d, c: pick([0xff6f91, 0xffd54f, 0xba68c8, 0xff8a65]) });
    }
    // 小道
    const pth = houseL(h, 0, (fv - h.D / 2) / 2), ps = houseS(h.front, 1.6, Math.abs(fv + h.D / 2));
    decor.push({ kind: 'path', x: pth.x, z: pth.z, w: ps.w, d: ps.d });
  }

  // 公園の遊具：すべり台（はしご＋台＋すべる面）
  function addSlide(x, z, dir) {
    if (blocked(x - 4, z - 4, x + 4, z + 4)) return;
    occupy(x - 7.5, z - 7.5, x + 7.5, z + 7.5);
    const top = 2.6;
    const sx = dir === '+x' ? 1 : dir === '-x' ? -1 : 0, sz = dir === '+z' ? 1 : dir === '-z' ? -1 : 0;
    // 台（4本の柱は飾り、台は歩ける面）
    surfs.push({ kind: 'flat', x, z, w: 1.6, d: 1.6, base: top, play: true });
    decor.push({ kind: 'slideTop', x, z, top });
    // はしご（すべる面の反対側）
    addLadder(x - sx * 1.0, z - sz * 1.0, -sx, -sz, top);
    // すべる面
    const L = 5.2;
    const cx = x + sx * (0.8 + L / 2), cz = z + sz * (0.8 + L / 2);
    const rev = { '+x': '-x', '-x': '+x', '+z': '-z', '-z': '+z' }[dir];
    surfs.push({ kind: 'slide', x: cx, z: cz, w: sx ? L : 1.1, d: sz ? L : 1.1, base: 0.15, rise: top - 0.15, dir: rev, play: true });
  }
  // 車用のジャンプ台（道路の上）
  function addRamp(x, z, dir, rise = 1.6, len = 7, wid = 5) {
    const along = dir === '+x' || dir === '-x';
    surfs.push({ kind: 'ramp', x, z, w: along ? len : wid, d: along ? wid : len, base: 0, rise, dir });
  }
  // ライフガードの見張り台・公園のやぐら：柱の上の台にはしご
  function addTower(x, z, top, kind) {
    if (blocked(x - 2, z - 2, x + 2, z + 2)) return;
    occupy(x - 2, z - 2, x + 2, z + 3);
    surfs.push({ kind: 'flat', x, z, w: 2.4, d: 2.4, base: top });
    decor.push({ kind, x, z, top });
    addLadder(x, z + 1.45, 0, 1, top);
  }
  // ゴミ箱（隠れ場所）
  function addDumpster(x, z, ry) {
    const along = Math.abs(Math.sin(ry)) > 0.5;
    if (!addBox(x, z, along ? 1.0 : 1.9, along ? 1.9 : 1.0, 1.25, 0x2e7d32, 'dumpster', { ry })) return;
    addHide(x, z, ry, 'dumpster');
  }


  // ピラミッド：4段の石の台。南北に階段（坂）があり、てっぺんまで登れる
  function addPyramid(px, pz) {
    if (blocked(px - 22, pz - 30, px + 22, pz + 30)) return;
    occupy(px - 22, pz - 30, px + 22, pz + 30);
    for (let k = 0; k < 4; k++) { const half = 20 - 4 * k; forceBox(px, pz, half * 2, half * 2, 3 * (k + 1), 0xe2c48a, 'ruin'); }
    surfs.push({ kind: 'ramp', stair: true, x: px, z: pz + 18, w: 5, d: 20, base: 0, rise: 12, dir: '-z' });
    surfs.push({ kind: 'ramp', stair: true, x: px, z: pz - 18, w: 5, d: 20, base: 0, rise: 12, dir: '+z' });
    decor.push({ kind: 'pyrTop', x: px, z: pz, y: 12 });
    addCrate(px + 21.5, pz + 21.5);
  }
  // 鳥居（2本の柱は固い）
  function addTorii(x, z, ry) {
    if (blocked(x - 4, z - 1, x + 4, z + 1)) return;
    circles.push({ x: x - 3, z, r: 0.35, h: 5, kind: 'tpost' }, { x: x + 3, z, r: 0.35, h: 5, kind: 'tpost' });
    decor.push({ kind: 'torii', x, z, ry });
  }
  // 飛行機：胴体は固い。翼の上はタラップ（坂）から登れる
  function addPlane(px, pz, body, accent) {
    if (blocked(px - 18, pz - 16, px + 18, pz + 16)) return;
    occupy(px - 18, pz - 16, px + 18, pz + 16);
    forceBox(px, pz, 30, 3.6, 5.4, body, 'plane', { y0: 1.0 });
    forceBox(px + 13, pz, 4, 0.6, 9, accent, 'plane', { y0: 4.5 });
    surfs.push({ kind: 'flat', x: px - 1, z: pz, w: 6, d: 28, base: 3.2, wing: true });
    surfs.push({ kind: 'ramp', stair: true, x: px - 1, z: pz + 18, w: 2.6, d: 8, base: 0, rise: 3.2, dir: '-z' });
    for (const sz of [-1, 1]) circles.push({ x: px - 2.5, z: pz + sz * 6.5, r: 0.9, h: 2.9, kind: 'engine' });
    decor.push({ kind: 'plane', x: px, z: pz, c: body, a: accent });
  }

  for (let i = 0; i < NC; i++) for (let j = 0; j < NC; j++) {
    const x0 = -H + i * G + RH + 3, z0 = -H + j * G + RH + 3;  // 歩道3mを空けた区画内側
    const S = G - WORLD.road - 6;                                // 80m
    const d = DMAP[Math.floor(i / DC) + ',' + Math.floor(j / DC)];
    const ci = i % DC, cj = j % DC;
    const cx = x0 + S / 2, cz = z0 + S / 2;
    switch (d.id) {
      case 'metro': {
        const n = R() < 0.5 ? 2 : 3, m = R() < 0.5 ? 2 : 3;
        const gap = 7, w = (S - gap * (n - 1)) / n, dd = (S - gap * (m - 1)) / m;
        for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) {
          if (R() < 0.12) { if (R() < 0.5) addCrate(x0 + a * (w + gap) + w / 2, z0 + b * (dd + gap) + dd / 2); continue; }
          const h = 30 + Math.pow(R(), 1.6) * 130;
          addBox(x0 + a * (w + gap) + w / 2, z0 + b * (dd + gap) + dd / 2, w, dd, h, pick([0x8fb3d8, 0x7f9bc0, 0xc8d4e3, 0x6d8db8, 0xb7c6d8, 0xf0c27b]), 'tower');
        }
        // 路地のゴミ箱
        if (R() < 0.6) addDumpster(x0 + w + gap / 2, z0 + 6, 0);
        if (R() < 0.4) addCrate(x0 + w + gap / 2, z0 + 12);
        break;
      }
      case 'neon': {
        const n = 3, m = 3, gap = 6, w = (S - gap * 2) / n, dd = (S - gap * 2) / m;
        for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) {
          if (R() < 0.1) continue;
          const h = R() < 0.35 ? 6 + R() * 4 : 12 + R() * 32;
          const bx = x0 + a * (w + gap) + w / 2, bz = z0 + b * (dd + gap) + dd / 2, bw = w - R() * 4, bd = dd - R() * 4;
          const bb = addBox(bx, bz, bw, bd, h, pick([0x2a2838, 0x3a2f45, 0x232c3d, 0x40304a]), 'neon', { neon: pick([0xff2bd6, 0x00e5ff, 0xfff200, 0x7cff4f, 0xff5a1f]) });
          if (bb && h < 11) addLadder(bx + bw / 2 + 0.35, bz, 1, 0, h); // 低いビルは屋上へ
        }
        if (R() < 0.7) addDumpster(x0 + w + gap / 2, z0 + 4 + R() * 20, 0);
        if (R() < 0.5) addCrate(x0 + 2 * w + gap * 1.5, z0 + 8);
        break;
      }
      case 'iron': {
        if (R() < 0.6) {
          const wh = addBox(cx - 12, cz, 46, 60, 11 + R() * 6, pick([0xc9a27e, 0x8ea3b0, 0xd0704c]), 'warehouse');
          if (wh) addLadder(cx - 12 + 23.35, cz - 20, 1, 0, wh.h);
          for (let k = 0; k < 6; k++) {
            const hh = 2.6 * (1 + Math.floor(R() * 2));
            const bx = x0 + 62 + (k % 2) * 8, bz = z0 + 8 + Math.floor(k / 2) * 22;
            if (addBox(bx, bz, 6, 13, hh, pick([0xe53935, 0x1e88e5, 0x43a047, 0xfb8c00]), 'container') && k % 2 === 1) addLadder(bx + 3.35, bz + 4, 1, 0, hh);
          }
          addCircle(x0 + 6, z0 + 74, 2.5, 34, 'chimney');
          addTramp(x0 + 54, z0 + 74);
          for (let k = 0; k < 3; k++) addCrate(x0 + 50 + R() * 26, z0 + 66 + R() * 10);
        } else {
          addBox(cx, z0 + 18, 70, 30, 14, 0xb0aea4, 'factory');
          addLadder(cx + 35.35, z0 + 10, 1, 0, 14);
          addCircle(cx - 20, z0 + 18, 3, 40, 'chimney');
          addCircle(cx + 22, z0 + 18, 3, 46, 'chimney');
          for (let k = 0; k < 8; k++) addBox(x0 + 8 + k * 9, z0 + 62, 6, 13, 2.6 * (1 + Math.floor(R() * 3)), pick([0xe53935, 0x1e88e5, 0x43a047, 0xfb8c00, 0x8e24aa]), 'container');
          for (let k = 0; k < 4; k++) addCrate(x0 + 6 + R() * 68, z0 + 44 + R() * 8);
          addTramp(x0 + 12, z0 + 48);
        }
        if (R() < 0.5) addDumpster(x0 + 3, z0 + 40, Math.PI / 2);
        break;
      }
      case 'hanami': {
        const shopping = (cj === 3);
        if (shopping) {
          // 商店街：入れるお店が並ぶ。屋根は平らで、屋根から屋根へ飛び移れる
          for (let a = 0; a < 7; a++) {
            const colr = pick([0xffb74d, 0xfff176, 0xff8a65, 0xffffff, 0xaed581, 0x81d4fa, 0xf48fb1]);
            addHouse(x0 + 5 + a * 11.5, z0 + 6, 9, 10, 'n', 'shop', colr, 0, { ladder: a === 0 || a === 4 });
            addHouse(x0 + 5 + a * 11.5, z0 + S - 6, 9, 10, 's', 'shop', pick([0xffb74d, 0xfff176, 0xff8a65, 0xffffff, 0xaed581, 0x81d4fa, 0xf48fb1]), 0, { ladder: a === 2 || a === 6 });
          }
          for (let k = 0; k < 4; k++) addCrate(x0 + 10 + R() * 60, z0 + 30 + R() * 20);
          addTramp(cx, cz);
        } else {
          for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
            const hx = x0 + 10 + a * 20, hz = z0 + 10 + b * 20;
            if (R() < 0.16) {
              // 空き地：桜の木・トランポリン・木箱
              addCircle(hx, hz, 2.2, 7, 'sakura');
              if (R() < 0.5) addTramp(hx + 5, hz + 4); else addCrate(hx + 4, hz - 4);
              continue;
            }
            const front = a === 0 ? 'w' : a === 3 ? 'e' : b === 0 ? 'n' : b === 3 ? 's' : pick(['n', 's', 'w', 'e']);
            const W = 9 + Math.floor(R() * 3), D = 8.5 + Math.floor(R() * 3);
            const hh = addHouse(hx, hz, W, D, front, 'house',
              pick([0xfff3e0, 0xffe0b2, 0xe3f2fd, 0xfce4ec, 0xf1f8e9, 0xfffde7, 0xede7f6, 0xffccbc]),
              pick([0xd84315, 0x1565c0, 0x6d4c41, 0x2e7d32, 0xad1457, 0x455a64, 0xef6c00]));
            if (hh) {
              frontYard(hh, 10);
              if (R() < 0.25) { const p = houseL(hh, hh.W / 2 + 2.6, hh.D / 2 - 1); addTramp(p.x, p.z); }
              else if (R() < 0.35) { const p = houseL(hh, -hh.W / 2 - 2.2, 0); addCrate(p.x, p.z); }
              if (R() < 0.3) { const p = houseL(hh, hh.W / 2 + 2.5, -hh.D / 2 + 1); addCircle(p.x, p.z, 1.6, 6, 'sakura'); }
            }
          }
        }
        break;
      }
      case 'beach': {
        const nearSea = z0 + S > SEA_Z - 120;
        if (nearSea) {
          // 海の家（入れる）・見張り台・パラソル・トランポリン
          for (let k = 0; k < 2; k++) addHouse(x0 + 15 + k * 40 + R() * 8, z0 + 18 + R() * 10, 7, 6, 's', 'hut', pick([0x4fc3f7, 0xffffff, 0xffd54f, 0xff8a80]), pick([0x0288d1, 0xff7043, 0x26a69a]), { ladder: true });
          if (R() < 0.6) addTower(x0 + 40, z0 + S - 12, 3.4, 'lifeguard');
          for (let k = 0; k < 5; k++) decor.push({ kind: 'umbrella', x: x0 + R() * S, z: z0 + S - 10 - R() * 25, c: pick([0xff5252, 0x40c4ff, 0xffd740, 0x69f0ae]) });
          if (R() < 0.5) addTramp(x0 + 60, z0 + 50);
          if (R() < 0.4) for (let k = 0; k < 6; k++) addBox(x0 + 10 + k * 11, z0 + 52, 6, 13, 2.6 * (1 + Math.floor(R() * 2)), pick([0xe53935, 0x1e88e5, 0xfb8c00]), 'container');
          for (let k = 0; k < 2; k++) addCrate(x0 + R() * S, z0 + 30 + R() * 30);
          for (let k = 0; k < 8; k++) addCircle(x0 + R() * S, z0 + R() * S, 1.2, 9, 'palm');
        } else {
          addBox(cx, cz, 34 + R() * 12, 22 + R() * 10, 18 + R() * 40, pick([0xffffff, 0xfff1d6, 0xd0f4f7, 0xffe5ec, 0xfff59d]), 'hotel');
          if (R() < 0.5) addHouse(x0 + 10, z0 + 10, 7, 6, 'n', 'hut', pick([0x4fc3f7, 0xffffff, 0xffd54f]), 0x0288d1);
          for (let k = 0; k < 8; k++) addCircle(x0 + R() * S, z0 + R() * S, 1.2, 9, 'palm');
        }
        break;
      }
      case 'snow': {
        if ((i + j) % 5 === 0 && i > 0 && j > 0) {
          addCircle(cx, cz, 34, 70 + R() * 30, 'mountain');
        } else {
          for (let k = 0; k < 3; k++) {
            addHouse(x0 + 12 + R() * (S - 24), z0 + 12 + R() * (S - 24), 8, 7, pick(['n', 's', 'w', 'e']), 'cabin',
              pick([0x8d5524, 0xa0522d, 0x6d4c41, 0xb5651d]), pick([0xffffff, 0xc62828, 0x1565c0]));
          }
          for (let k = 0; k < 18; k++) addCircle(x0 + 3 + R() * (S - 6), z0 + 3 + R() * (S - 6), 1.6, 9 + R() * 5, 'pine');
          if (R() < 0.6) addCircle(x0 + 5 + R() * (S - 10), z0 + 5 + R() * (S - 10), 0.7, 1.9, 'snowman');
          if (R() < 0.3) addCrate(x0 + R() * S, z0 + R() * S);
        }
        break;
      }
      case 'desert': {
        if (R() < 0.35) addBox(cx + (R() - 0.5) * 20, cz + (R() - 0.5) * 20, 30 + R() * 25, 30 + R() * 25, 12 + R() * 22, pick([0xd9663f, 0xe07b4a, 0xc4573a]), 'mesa');
        for (let k = 0; k < 8; k++) addCircle(x0 + 3 + R() * (S - 6), z0 + 3 + R() * (S - 6), 0.7, 3 + R() * 2, 'cactus');
        for (let k = 0; k < 4; k++) addCircle(x0 + 3 + R() * (S - 6), z0 + 3 + R() * (S - 6), 1.5 + R() * 2.5, 2 + R() * 2, 'rock');
        if (R() < 0.35) addHouse(cx + (R() - 0.5) * 40, cz + (R() - 0.5) * 40, 9, 7, pick(['n', 's', 'w', 'e']), 'shack', pick([0xdeb887, 0xd2a679, 0xf4d58d]), 0, { ladder: true });
        if (R() < 0.4) addCrate(x0 + R() * S, z0 + R() * S);
        break;
      }
      case 'river': {
        if (R() < 0.4) addHouse(cx, cz, 8, 7, pick(['n', 's', 'w', 'e']), 'cabin', pick([0x8d6e63, 0xa1887f, 0x795548]), pick([0x2e7d32, 0xc62828, 0x37474f]));
        for (let k = 0; k < 30; k++) addCircle(x0 + 3 + R() * (S - 6), z0 + 3 + R() * (S - 6), 1.8, 10 + R() * 6, 'tree');
        if (R() < 0.3) addCrate(x0 + R() * S, z0 + R() * S);
        break;
      }
      case 'central': {
        if (ci === 3 && cj === 3) addCircle(cx, cz, 9, 2.5, 'fountain');
        else if (ci === 5 && cj === 2) addBox(cx, cz, 70, 50, 16, 0xe8e8e8, 'stadium');
        else if ((ci + cj) % 3 === 0) {
          // 遊び場：すべり台・トランポリン・やぐら・木箱
          addSlide(cx - 12, cz - 8, pick(['+x', '-x', '+z', '-z']));
          addSlide(cx + 14, cz + 10, pick(['+x', '-x', '+z', '-z']));
          addTramp(cx - 14, cz + 14); addTramp(cx + 16, cz - 14); addTramp(cx + 2, cz + 2);
          addTower(cx + 2, cz - 22, 3.0, 'playtower');
          for (let k = 0; k < 3; k++) addCrate(cx + (R() - 0.5) * 50, cz + (R() - 0.5) * 50);
        } else if (R() < 0.3) {
          // あずまや：屋根に登れる
          const pw = 12, pd = 9, ph = 3.4;
          occupy(cx - pw / 2 - 1, cz - pd / 2 - 1, cx + pw / 2 + 1, cz + pd / 2 + 1);
          for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) circles.push({ x: cx + sx * (pw / 2 - 0.4), z: cz + sz * (pd / 2 - 0.4), r: 0.3, h: ph, kind: 'post' });
          if (false) for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) addCircle(cx + sx * (pw / 2 - 0.4), cz + sz * (pd / 2 - 0.4), 0.3, ph, 'post');
          surfs.push({ kind: 'flat', x: cx, z: cz, w: pw, d: pd, base: ph });
          decor.push({ kind: 'pavilion', x: cx, z: cz, w: pw, d: pd, h: ph });
          addLadder(cx + pw / 2 + 0.3, cz, 1, 0, ph);
        }
        for (let k = 0; k < 12; k++) addCircle(x0 + 3 + R() * (S - 6), z0 + 3 + R() * (S - 6), 2.2, 8 + R() * 4, R() < 0.3 ? 'sakura' : 'tree');
        break;
      }
      case 'farm': {
        const t = (ci * 3 + cj * 5) % 6;
        if (t === 0) {
          // 牧場：納屋（入れる）・サイロ・柵の中の動物・干し草
          addHouse(cx - 18, cz - 14, 13, 10, pick(['s', 'e']), 'barn', 0xc62828, 0xeceff1, { ladder: true });
          addCircle(cx - 2, cz - 26, 3.4, 14, 'silo');
          const px = cx + 14, pz = cz + 10, pw = 34, pd = 30;
          for (const [x, z, w, d] of [[px, pz - pd / 2, pw, 0.15], [px - pw / 2, pz, 0.15, pd], [px + pw / 2, pz, 0.15, pd]]) addBox(x, z, w, d, 1.1, 0xffffff, 'fence', { rail: 1 });
          addBox(px - pw / 4 - 2, pz + pd / 2, pw / 2 - 4, 0.15, 1.1, 0xffffff, 'fence', { rail: 1 });
          addBox(px + pw / 4 + 2, pz + pd / 2, pw / 2 - 4, 0.15, 1.1, 0xffffff, 'fence', { rail: 1 });
          for (let k = 0; k < 6; k++) decor.push({ kind: R() < 0.6 ? 'cow' : 'sheep', x: px + (R() - 0.5) * (pw - 6), z: pz + (R() - 0.5) * (pd - 6), ry: R() * 6.28 });
          for (let k = 0; k < 4; k++) addCircle(cx - 30 + k * 3.2, cz + 26, 0.9, 1.2, 'hay');
          addCrate(cx - 8, cz + 4);
          if (R() < 0.5) addTramp(cx - 30, cz + 8);
        } else if (t === 3) {
          // 風車と農家
          addCircle(cx + 12, cz - 12, 3.2, 17, 'windmill');
          const hh = addHouse(cx - 16, cz + 12, 9, 8, pick(['n', 'w']), 'house', pick([0xfff8e1, 0xffecb3, 0xffffff]), pick([0x6d4c41, 0x2e7d32, 0xbf360c]));
          if (hh) frontYard(hh, 9);
          decor.push({ kind: 'field', x: cx + 18, z: cz + 22, w: 30, d: 24, c: pick([0xfdd835, 0x7cb342, 0xff8f00]), crop: pick(['wheat', 'flower', 'veg']) });
          addDumpster(cx - 30, cz - 28, 0);
        } else {
          // 畑（ひまわり・小麦・野菜）とかかし・干し草
          const crop = pick(['wheat', 'flower', 'veg', 'flower']);
          decor.push({ kind: 'field', x: cx - 18, z: cz, w: 34, d: 66, c: crop === 'wheat' ? 0xfdd835 : crop === 'flower' ? 0xffc107 : 0x7cb342, crop });
          const crop2 = pick(['wheat', 'flower', 'veg']);
          decor.push({ kind: 'field', x: cx + 20, z: cz, w: 30, d: 66, c: crop2 === 'wheat' ? 0xfdd835 : crop2 === 'flower' ? 0xffc107 : 0x7cb342, crop: crop2 });
          occupy(cx - 36, cz - 34, cx + 36, cz + 34);
          decor.push({ kind: 'scarecrow', x: cx - 18, z: cz + (R() - 0.5) * 30 });
          for (let k = 0; k < 3; k++) circles.push({ x: cx + 1, z: cz - 20 + k * 18 + R() * 4, r: 0.9, h: 1.2, kind: 'hay' });
          if (R() < 0.4) addCrate(cx + 1, cz + 32);
        }
        for (let k = 0; k < 4; k++) addCircle(x0 + 2 + R() * (S - 4), R() < 0.5 ? z0 + 1.5 : z0 + S - 1.5, 2, 8 + R() * 4, 'tree');
        break;
      }
      case 'onsen': {
        if ((ci + cj * 2) % 7 === 0 && ci > 0 && cj > 0) {
          addCircle(cx, cz, 34, 60 + R() * 30, 'hill');
          break;
        }
        const t = (ci * 2 + cj * 3) % 4;
        if (t === 0) {
          // 旅館（入れる大きな和風の建物）と露天風呂
          addHouse(cx - 12, cz - 14, 16, 11, 's', 'temple', 0xf5efe0, 0x37474f, { ladder: true });
          for (let k = 0; k < 2; k++) {
            const ox = cx + 8 + k * 18, oz = cz + 18;
            decor.push({ kind: 'onsen', x: ox, z: oz, r: 5.5 });
            occupy(ox - 6.5, oz - 6.5, ox + 6.5, oz + 6.5);
            for (let a = 0; a < 10; a++) circles.push({ x: ox + Math.cos(a / 10 * 6.28) * 6.2, z: oz + Math.sin(a / 10 * 6.28) * 6.2, r: 0.7, h: 0.6, kind: 'rock' });
          }
          for (let k = 0; k < 6; k++) addCircle(cx - 34 + k * 7, cz + 4, 0.35, 1.7, 'lantern');
        } else {
          // 和風の家並み
          for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
            if (R() < 0.18) { addCircle(x0 + 14 + a * 26, z0 + 14 + b * 26, 1.6, 10 + R() * 4, 'pine'); continue; }
            const front = b === 0 ? 'n' : b === 2 ? 's' : a === 0 ? 'w' : 'e';
            const hh = addHouse(x0 + 14 + a * 26, z0 + 14 + b * 26, 9, 8, front, 'house', pick([0xf5efe0, 0xefe6d2, 0xd7ccc8, 0xffffff]), pick([0x37474f, 0x455a64, 0x4e342e, 0x263238]));
            if (hh && R() < 0.4) { const p = houseL(hh, hh.W / 2 + 2.2, -hh.D / 2 + 1); addCircle(p.x, p.z, 0.35, 1.7, 'lantern'); }
          }
          if (R() < 0.5) { decor.push({ kind: 'onsen', x: cx, z: cz, r: 4 }); occupy(cx - 5, cz - 5, cx + 5, cz + 5); }
          if (R() < 0.4) addDumpster(x0 + 3, z0 + 40, Math.PI / 2);
        }
        for (let k = 0; k < 8; k++) addCircle(x0 + 3 + R() * (S - 6), z0 + 3 + R() * (S - 6), 1.6, 9 + R() * 5, R() < 0.25 ? 'momiji' : 'pine');
        if (R() < 0.3) addCrate(x0 + R() * S, z0 + R() * S);
        break;
      }
      case 'school': {
        const t = (ci * 5 + cj * 3) % 5;
        if (t === 0) {
          // 校舎（大きな建物・屋上へはしご）と時計
          const sb = addBox(cx, z0 + 16, 66, 18, 13.5, 0xfff8e1, 'school');
          if (sb) { addLadder(cx + 33.35, z0 + 12, 1, 0, 13.5); decor.push({ kind: 'clock', x: cx, z: z0 + 16 + 9.1, y: 11 }); }
          for (let k = 0; k < 5; k++) addCircle(x0 + 6 + k * 17, z0 + 36, 2.2, 8 + R() * 3, 'sakura');
          decor.push({ kind: 'bikerack', x: cx + 20, z: z0 + 44 });
          addHouse(cx - 20, z0 + 60, 9, 10, 'n', 'shop', 0xffffff, 0, { ladder: true });
          addDumpster(cx + 30, z0 + 62, 0);
        } else if (t === 1) {
          // 校庭：トラック・サッカーゴール・鉄棒・トランポリン
          decor.push({ kind: 'track', x: cx, z: cz, w: 72, d: 46 });
          occupy(cx - 36, cz - 23, cx + 36, cz + 23);
          decor.push({ kind: 'goal', x: cx - 26, z: cz, ry: Math.PI / 2 }, { kind: 'goal', x: cx + 26, z: cz, ry: -Math.PI / 2 });
          addTramp(cx, cz - 30); addTramp(cx - 30, cz + 32);
          for (let k = 0; k < 3; k++) addCrate(cx + (R() - 0.5) * 60, cz + 32);
        } else if (t === 2) {
          // 体育館（入れる）とプール
          addHouse(cx - 14, cz - 12, 24, 17, 's', 'gym', 0xe3f2fd, 0, { ladder: true });
          decor.push({ kind: 'pool', x: cx + 20, z: cz + 20, w: 26, d: 14 });
          occupy(cx + 6, cz + 12, cx + 34, cz + 28);
          addTower(cx + 2, cz + 30, 2.6, 'lifeguard');
        } else if (t === 3) {
          // 寮・先生の家
          for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) {
            const hh = addHouse(x0 + 14 + a * 26, z0 + 18 + b * 40, 10, 9, b === 0 ? 'n' : 's', 'house', pick([0xfff3e0, 0xe3f2fd, 0xfce4ec, 0xf1f8e9]), pick([0x1565c0, 0xad1457, 0x2e7d32, 0x6d4c41]));
            if (hh) frontYard(hh, 10);
          }
        } else {
          // 桜並木の広場とベンチ・すべり台
          for (let k = 0; k < 14; k++) addCircle(x0 + 3 + R() * (S - 6), z0 + 3 + R() * (S - 6), 2.2, 8 + R() * 3, 'sakura');
          addSlide(cx, cz, pick(['+x', '-x', '+z', '-z']));
          for (let k = 0; k < 4; k++) decor.push({ kind: 'bench', x: cx - 24 + k * 16, z: cz + 26, ry: 0 });
          addTramp(cx + 20, cz - 18);
        }
        break;
      }
      case 'ruins': {
        const t = (ci * 3 + cj * 7) % 5;
        if (t === 0 && !(ci === 3 && cj === 3) && !(ci === 4 && cj === 4)) {
          addPyramid(cx, cz);
        } else if (t === 1) {
          // 列柱の神殿あと：柱（こわれたのもある）・石の台
          for (let a = 0; a < 6; a++) for (const sz of [-1, 1]) {
            const hh = R() < 0.3 ? 1.5 + R() * 3 : 9;
            addCircle(cx - 25 + a * 10, cz + sz * 12, 1.1, hh, 'column');
          }
          surfs.push({ kind: 'flat', x: cx, z: cz, w: 18, d: 10, base: 0.9 });
          decor.push({ kind: 'altar', x: cx, z: cz, w: 18, d: 10, h: 0.9 });
          occupy(cx - 30, cz - 14, cx + 30, cz + 14);
          addCircle(cx, cz - 26, 1.6, 22, 'obelisk');
          for (let k = 0; k < 3; k++) addCrate(cx + (R() - 0.5) * 50, cz + 24 + R() * 6);
        } else if (t === 2) {
          // オアシス：泉・ヤシの木・テントの小屋
          decor.push({ kind: 'oasis', x: cx, z: cz, r: 10 });
          occupy(cx - 11, cz - 11, cx + 11, cz + 11);
          for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28 + R() * 0.3; addCircle(cx + Math.cos(a) * 14, cz + Math.sin(a) * 14, 1.2, 9 + R() * 2, 'palm'); }
          addHouse(cx - 26, cz + 24, 8, 7, 'n', 'shack', 0xe8c99a, 0, { ladder: true });
          addHouse(cx + 26, cz - 24, 8, 7, 's', 'shack', 0xf0d8a8, 0, { ladder: true });
        } else {
          // 崩れた石の壁（迷路のよう）・岩・サボテン
          for (let k = 0; k < 7; k++) {
            const along = R() < 0.5, L = 8 + R() * 14, h = 1.6 + R() * 2.6;
            const wx = x0 + 10 + R() * (S - 20), wz = z0 + 10 + R() * (S - 20);
            const b = addBox(wx, wz, along ? L : 1.4, along ? 1.4 : L, h, 0xd9b77a, 'ruinwall');
            if (b && h > 3) addLadder(wx + (along ? 0 : 1.05), wz + (along ? 1.05 : 0), along ? 0 : 1, along ? 1 : 0, h);
          }
          for (let k = 0; k < 4; k++) addCircle(x0 + 3 + R() * (S - 6), z0 + 3 + R() * (S - 6), 1.5 + R() * 2, 2 + R() * 2, 'rock');
          for (let k = 0; k < 4; k++) addCircle(x0 + 3 + R() * (S - 6), z0 + 3 + R() * (S - 6), 0.7, 3 + R() * 2, 'cactus');
          if (R() < 0.5) addCrate(x0 + R() * S, z0 + R() * S);
          if (R() < 0.4) addDumpster(x0 + 4, z0 + S - 4, 0);
        }
        break;
      }
      case 'shrine': {
        const t = (ci * 3 + cj * 2) % 4;
        if (t === 0) {
          // 神社：鳥居・参道の石灯籠・本殿（入れる）・五重塔
          for (let k = 0; k < 2; k++) addTorii(cx, z0 + 6 + k * 16, 0);
          for (let k = 0; k < 5; k++) for (const sx of [-1, 1]) addCircle(cx + sx * 4, z0 + 10 + k * 7, 0.45, 1.8, 'lantern');
          addHouse(cx, cz + 16, 14, 10, 'n', 'temple', 0xd84315, 0x37474f, { ladder: true });
          if (R() < 0.6) addCircle(cx + 28, cz - 14, 4.2, 24, 'pagoda');
          for (let k = 0; k < 6; k++) addCircle(x0 + 3 + R() * 14, z0 + 3 + R() * (S - 6), 2.0, 9 + R() * 3, R() < 0.4 ? 'momiji' : 'tree');
        } else if (t === 3) {
          // 竹林と池
          decor.push({ kind: 'pond', x: cx + 14, z: cz + 14, r: 9 });
          occupy(cx + 4, cz + 4, cx + 24, cz + 24);
          for (let k = 0; k < 70; k++) addCircle(x0 + 2 + R() * (S - 4), z0 + 2 + R() * (S - 4), 0.22, 9 + R() * 4, 'bamboo');
          addCrate(cx - 20, cz - 20);
        } else {
          // 古い町並み（木の家・お店）
          for (let a = 0; a < 7; a++) {
            const wood = pick([0x8d6e63, 0x795548, 0xa1887f, 0x6d4c41]);
            addHouse(x0 + 5 + a * 11.5, z0 + 7, 9, 10, 'n', a % 3 === 1 ? 'shop' : 'house', wood, 0x37474f, { ladder: a === 0 || a === 4 });
            addHouse(x0 + 5 + a * 11.5, z0 + S - 7, 9, 10, 's', a % 3 === 2 ? 'shop' : 'house', pick([0x8d6e63, 0x795548, 0xa1887f, 0x6d4c41]), 0x37474f, { ladder: a === 2 || a === 6 });
          }
          for (let k = 0; k < 6; k++) addCircle(x0 + 8 + k * 13, cz, 0.4, 1.8, 'lantern');
          if (R() < 0.6) addDumpster(x0 + S - 4, cz + 8, 0);
          addCrate(cx + 6, cz - 6);
        }
        break;
      }
      case 'fun': {
        const t = (ci * 2 + cj * 3) % 5;
        if (t === 0) {
          // 観覧車
          decor.push({ kind: 'ferris', x: cx, z: cz, r: 20, hub: 24 });
          for (const sz of [-1, 1]) { circles.push({ x: cx - 8, z: cz + sz * 3, r: 0.8, h: 24, kind: 'beam' }); circles.push({ x: cx + 8, z: cz + sz * 3, r: 0.8, h: 24, kind: 'beam' }); }
          occupy(cx - 24, cz - 6, cx + 24, cz + 6);
          for (let k = 0; k < 3; k++) addHouse(cx - 26 + k * 26, cz + 26, 8, 7, 'n', 'shop', pick([0xff8a80, 0xffd180, 0x80d8ff, 0xb9f6ca, 0xea80fc]), 0);
          for (let k = 0; k < 6; k++) decor.push({ kind: 'balloon', x: cx + (R() - 0.5) * 60, z: cz - 20 - R() * 14, c: pick([0xff5252, 0xffd740, 0x40c4ff, 0x69f0ae, 0xe040fb]) });
        } else if (t === 1) {
          // メリーゴーランド（乗れる）とお店
          decor.push({ kind: 'carousel', x: cx, z: cz, r: 7 });
          circles.push({ x: cx, z: cz, r: 1.0, h: 5.5, kind: 'beam' });
          surfs.push({ kind: 'flat', x: cx, z: cz, w: 9.6, d: 9.6, base: 0.35 });
          occupy(cx - 8, cz - 8, cx + 8, cz + 8);
          for (let k = 0; k < 4; k++) addHouse(x0 + 8 + k * 21, z0 + 6, 8, 7, 'n', 'shop', pick([0xff8a80, 0xffd180, 0x80d8ff, 0xb9f6ca, 0xea80fc]), 0, { ladder: k === 1 });
          addTramp(cx - 24, cz + 22); addTramp(cx + 24, cz + 22);
          addDumpster(x0 + S - 3, z0 + S - 6, Math.PI / 2);
        } else if (t === 2) {
          // ジェットコースター（見るだけ。柱にぶつかる）
          decor.push({ kind: 'coaster', x: cx, z: cz, w: 64, d: 52 });
          for (let k = 0; k < 16; k++) { const a = k / 16 * 6.28; const h = 6 + 8 * (1 + Math.sin(a * 2)) ; circles.push({ x: cx + Math.cos(a) * 32, z: cz + Math.sin(a) * 26, r: 0.45, h, kind: 'beam' }); }
          for (let k = 0; k < 3; k++) addCrate(cx + (R() - 0.5) * 30, cz + (R() - 0.5) * 20);
          addSlide(cx, cz, pick(['+x', '-x']));
        } else if (t === 3) {
          // お城（屋上へはしご）と塔
          const cb = addBox(cx, cz, 30, 22, 15, 0xf8bbd0, 'castle');
          if (cb) {
            addLadder(cx + 15.35, cz + 6, 1, 0, 15);
            for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) circles.push({ x: cx + sx * 15, z: cz + sz * 11, r: 3, h: 21, kind: 'turret' });
          }
          for (let k = 0; k < 8; k++) addCircle(x0 + 3 + R() * (S - 6), z0 + 3 + R() * (S - 6), 2.0, 7 + R() * 3, R() < 0.5 ? 'sakura' : 'tree');
          addTramp(cx - 28, cz + 28);
        } else {
          // あそび広場：すべり台・やぐら・トランポリンだらけ
          addSlide(cx - 18, cz - 14, pick(['+x', '-x', '+z', '-z']));
          addSlide(cx + 18, cz + 14, pick(['+x', '-x', '+z', '-z']));
          addTower(cx + 18, cz - 18, 3.2, 'playtower'); addTower(cx - 18, cz + 18, 3.2, 'playtower');
          for (let k = 0; k < 5; k++) addTramp(cx - 28 + k * 14, cz + (k % 2 ? 4 : -4));
          for (let k = 0; k < 6; k++) decor.push({ kind: 'balloon', x: cx + (R() - 0.5) * 60, z: cz + (R() - 0.5) * 60, c: pick([0xff5252, 0xffd740, 0x40c4ff, 0x69f0ae, 0xe040fb]) });
          addCrate(cx, cz + 30);
        }
        break;
      }
      case 'airport': {
        if (cj === 2 || cj === 3) {
          // 滑走路（区画をつらぬく帯）
          if (cj === 2) { decor.push({ kind: 'runway', x: cx, z: z0 + S - 18, w: S, d: 30 }); occupy(x0, z0 + S - 33, x0 + S, z0 + S - 3); }
          else { decor.push({ kind: 'runway', x: cx, z: z0 + 18, w: S, d: 30 }); occupy(x0, z0 + 3, x0 + S, z0 + 33); }
          if (R() < 0.3) addCrate(cx, cj === 2 ? z0 + 10 : z0 + S - 10);
        } else if (cj === 4) {
          // 駐機場：飛行機（翼の上に乗れる）とタラップ
          addPlane(cx - 4, cz, pick([0xffffff, 0xffffff, 0xe3f2fd]), pick([0x1e88e5, 0xe53935, 0x43a047, 0xffb300]));
          for (let k = 0; k < 3; k++) addCrate(x0 + 8 + k * 4, z0 + S - 6);
        } else if (cj <= 1) {
          if ((ci + cj) % 3 === 0) {
            const tb = addBox(cx, cz + 4, 62, 26, 14, 0xe0f2f1, 'terminal');
            if (tb) addLadder(cx + 31.35, cz, 1, 0, 14);
            if (ci === 2 || ci === 5) addCircle(cx + 34, cz - 26, 3.2, 30, 'ctower');
          } else {
            for (let k = 0; k < 7; k++) for (const sz of [-1, 1]) decor.push({ kind: 'parkline', x: x0 + 8 + k * 11, z: cz + sz * 14 });
            for (let k = 0; k < 6; k++) addCircle(x0 + 3 + R() * (S - 6), R() < 0.5 ? z0 + 3 : z0 + S - 3, 2, 8 + R() * 3, 'tree');
            addDumpster(x0 + 3, cz, Math.PI / 2);
          }
        } else {
          // 格納庫・貨物のコンテナ
          const hb = addBox(cx - 8, cz, 48, 40, 15, pick([0xb0bec5, 0xcfd8dc, 0x90a4ae]), 'hangar');
          if (hb) addLadder(cx - 8 + 24.35, cz - 14, 1, 0, 15);
          for (let k = 0; k < 4; k++) { const hh = 2.6 * (1 + Math.floor(R() * 2)); const b = addBox(x0 + S - 6, z0 + 8 + k * 17, 6, 13, hh, pick([0xe53935, 0x1e88e5, 0x43a047, 0xfb8c00]), 'container'); if (b && k === 1) addLadder(x0 + S - 6 - 3.35, z0 + 12 + k * 17, -1, 0, hh); }
          for (let k = 0; k < 3; k++) addCrate(x0 + S - 14, z0 + 10 + k * 22);
        }
        break;
      }
    }
  }

  // 車のジャンプ台：砂漠・海辺・公園・倉庫街の道路の真ん中に
  for (let k = 0; k <= NC; k++) for (let s = 0; s < NC; s++) {
    const line = -H + k * G, mid = -H + s * G + G / 2;
    const dA = districtAt(line + 1, mid), dB = districtAt(mid, line + 1);
    const pr = (id) => id === 'desert' || id === 'ruins' ? 0.35 : id === 'beach' || id === 'central' || id === 'iron' || id === 'farm' || id === 'fun' || id === 'airport' ? 0.15 : 0.03;
    if (Math.abs(line) < H - 10 && !isWater(line, mid) && R() < pr(dA.id)) addRamp(line, mid, R() < 0.5 ? '+z' : '-z');
    if (Math.abs(line) < H - 10 && !isWater(mid, line) && line < SEA_Z - 5 && R() < pr(dB.id)) addRamp(mid, line, R() < 0.5 ? '+x' : '-x');
  }

  // 道路の区間
  const roads = [];
  for (let k = 0; k <= NC; k++) for (let s = 0; s < NC; s++) {
    const a = -H + k * G, b0 = -H + s * G, b1 = b0 + G;
    if (segOk(a, b0, a, b1)) roads.push({ x1: a, z1: b0, x2: a, z2: b1 });
    if (segOk(b0, a, b1, a)) roads.push({ x1: b0, z1: a, x2: b1, z2: a });
  }

  // 固定配置の乗り物（道路脇）
  const parkOn = (type, n) => {
    let tries = 0;
    while (n > 0 && tries++ < 500) {
      const k = Math.floor(R() * (NC + 1)), s = Math.floor(R() * NC);
      const along = -H + s * G + 20 + R() * 60;
      const line = -H + k * G;
      const vert = R() < 0.5;
      const x = vert ? line + 4.5 : along, z = vert ? along : line + 4.5;
      if (!inBounds(x, z) || isWater(x, z)) continue;
      parked.push({ type, x, z, ry: vert ? 0 : Math.PI / 2 });
      n--;
    }
  };
  parkOn('compact', 40); parkOn('sports', 18); parkOn('suv', 20); parkOn('bike', 40); parkOn('bus', 10);
  parkOn('scooter', 28); parkOn('skate', 34); parkOn('police', 16);
  // 街ごとの乗り物：遊園地のゴーカート・牧場のトラクター・空港のカート
  const parkIn = (type, n, did) => {
    const d = DISTRICTS.find(x => x.id === did); let tries = 0;
    while (n > 0 && tries++ < 400) {
      const k = d.dx * DC + Math.floor(R() * (DC + 1)), s = d.dz * DC + Math.floor(R() * DC);
      const vert = R() < 0.5, line = -H + k * G, along = -H + s * G + 20 + R() * 60;
      const x = vert ? line + 4.5 : -H + (d.dx * DC + Math.floor(R() * DC)) * G + 20 + R() * 60;
      const z = vert ? along : -H + (d.dz * DC + Math.floor(R() * (DC + 1))) * G + 4.5;
      if (!inBounds(x, z) || isWater(x, z)) continue;
      parked.push({ type, x, z, ry: vert ? 0 : Math.PI / 2 }); n--;
    }
  };
  parkIn('kart', 14, 'fun'); parkIn('kart', 4, 'central'); parkIn('tractor', 10, 'farm'); parkIn('tractor', 3, 'onsen'); parkIn('cart', 10, 'airport'); parkIn('cart', 4, 'school');
  for (let z = -H + 100; z < SEA_Z - 40; z += 260) { parked.push({ type: 'boat', x: RIVER_X, z: z + 40, ry: 0 }); docks.push({ x: RIVER_X + RIVER_W + 2, z: z + 40 }); }
  for (let z = -H + 220; z < SEA_Z - 40; z += 260) parked.push({ type: 'jetski', x: RIVER_X - 8, z: z + 40, ry: 0 });
  for (let x = SEA_X + 300; x < H - 50; x += 200) { parked.push({ type: 'boat', x: x + 30, z: SEA_Z + 18, ry: Math.PI / 2 }); docks.push({ x: x + 30, z: SEA_Z - 2 }); }
  for (let x = SEA_X + 400; x < H - 50; x += 200) parked.push({ type: 'jetski', x: x + 30, z: SEA_Z + 10, ry: Math.PI / 2 });

  return finishWorld({
    boxes, circles, surfs, houses, ladders, tramps, hides, crates, decor,
    roads, shops, warps, parked, docks, districts: DISTRICTS, map: 'city', bound: H,
    river: { x: RIVER_X, w: RIVER_W, zEnd: SEA_Z }, sea: { z: SEA_Z, x: SEA_X },
    isWater, isWaterBody, isRoad, inBounds, districtAt,
  });
}

// 当たり判定の索引と、移動・高さの計算（街と学校で共通）
export function finishWorld(data) {
  const { boxes, circles, surfs, houses, ladders, tramps, hides, crates } = data;
  const cellIdx = new Map();
  // 衝突判定用の格子インデックス
  const key = (i, j) => i * 1000 + j;
  const addIdx = (o, x0, z0, x1, z1) => {
    const i0 = Math.floor((x0 + H) / CELL), i1 = Math.floor((x1 + H) / CELL);
    const j0 = Math.floor((z0 + H) / CELL), j1 = Math.floor((z1 + H) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = key(i, j);
      if (!cellIdx.has(k)) cellIdx.set(k, []);
      cellIdx.get(k).push(o);
    }
  };
  for (const b of boxes) addIdx(b, b.x - b.w / 2, b.z - b.d / 2, b.x + b.w / 2, b.z + b.d / 2);
  for (const c of circles) addIdx(c, c.x - c.r, c.z - c.r, c.x + c.r, c.z + c.r);
  for (const s of surfs) { s.surf = true; addIdx(s, s.x - s.w / 2, s.z - s.d / 2, s.x + s.w / 2, s.z + s.d / 2); }
  // はしご・トランポリン・隠れ場所・箱も近くを探せるように
  const pIdx = new Map();
  const addP = (o, type) => { const k = key(Math.floor((o.x + H) / CELL), Math.floor((o.z + H) / CELL)); if (!pIdx.has(k)) pIdx.set(k, []); pIdx.get(k).push([type, o]); };
  for (const l of ladders) addP(l, 'ladder');
  for (const t of tramps) addP(t, 'tramp');
  for (const h of hides) addP(h, 'hide');
  for (const c of crates) addP(c, 'crate');

  const blocks = (o, y) => (o.h > y + STEP) && ((o.y0 || 0) < y + 1.7);

  const world = Object.assign(data, {
    nearby(x, z) {
      const i = Math.floor((x + H) / CELL), j = Math.floor((z + H) / CELL);
      const out = [];
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const l = cellIdx.get(key(i + a, j + b));
        if (l) for (let n = 0; n < l.length; n++) out.push(l[n]);
      }
      return out;
    },
    // 近くのはしご・トランポリン・隠れ場所・箱
    points(x, z, type) {
      const i = Math.floor((x + H) / CELL), j = Math.floor((z + H) / CELL);
      const out = [];
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const l = pIdx.get(key(i + a, j + b));
        if (l) for (const [t, o] of l) if (t === type) out.push(o);
      }
      return out;
    },
    // 円（半径r、足元の高さy）を障害物から押し出す。戻り値 {x,z,hit}
    collide(x, z, r, y = 0) {
      let hit = false;
      const list = this.nearby(x, z);
      for (let pass = 0; pass < 2; pass++) {
        for (const o of list) {
          if (o.surf) continue;
          if (o.w !== undefined) {
            if (!blocks(o, y)) continue;
            const hx = o.w / 2 + r, hz = o.d / 2 + r;
            const dx = x - o.x, dz = z - o.z;
            if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
              const px = hx - Math.abs(dx), pz = hz - Math.abs(dz);
              if (px < pz) x += Math.sign(dx || 1) * px; else z += Math.sign(dz || 1) * pz;
              hit = true;
            }
          } else {
            if (o.h <= y + STEP) continue;
            const dx = x - o.x, dz = z - o.z, rr = o.r + r;
            const d2 = dx * dx + dz * dz;
            if (d2 < rr * rr) {
              const dd = Math.sqrt(d2) || 0.01;
              x = o.x + dx / dd * rr; z = o.z + dz / dd * rr;
              hit = true;
            }
          }
        }
      }
      const lim = data.bound - 2;
      if (x < -lim) { x = -lim; hit = true; } if (x > lim) { x = lim; hit = true; }
      if (z < -lim) { z = -lim; hit = true; } if (z > lim) { z = lim; hit = true; }
      return { x, z, hit };
    },
    // 足元の高さ（y から STEP 以内で登れる一番高い面）。何もなければ 0
    groundAt(x, z, y = 0, step = STEP + 0.15) {
      let g = 0, kind = null;
      for (const o of this.nearby(x, z)) {
        let top;
        if (o.surf) top = surfH(o, x, z);
        else if (o.w !== undefined) { if (Math.abs(x - o.x) > o.w / 2 + 0.05 || Math.abs(z - o.z) > o.d / 2 + 0.05) continue; top = o.h; }
        else { if ((x - o.x) ** 2 + (z - o.z) ** 2 > o.r * o.r) continue; top = o.h; }
        if (top <= y + step && top > g) { g = top; kind = o.surf ? o.kind : 'solid'; this.lastGround = o; }
      }
      this.lastGroundKind = kind;
      if (!kind) this.lastGround = null;
      return g;
    },
    // 一番高い面（サーバーの高さチェック用）
    maxTopNear(x, z, rad = 3) {
      let m = 0;
      for (const o of this.nearby(x, z)) {
        if (Math.abs(x - o.x) > (o.w || o.r * 2) / 2 + rad || Math.abs(z - o.z) > (o.d || o.r * 2) / 2 + rad) continue;
        const top = o.surf ? o.base + (o.rise || 0) : o.h;
        if (top > m) m = top;
      }
      return m;
    },
    // 点が固い物の中にあるか（サーバーの不正チェック用）
    insideSolid(x, z, margin = 0.2, y = 0) {
      for (const o of this.nearby(x, z)) {
        if (o.surf) continue;
        if (o.w !== undefined) {
          if (!blocks(o, y)) continue;
          if (Math.abs(x - o.x) < o.w / 2 - margin && Math.abs(z - o.z) < o.d / 2 - margin) return true;
        } else {
          if (o.h <= y + STEP) continue;
          const dx = x - o.x, dz = z - o.z;
          if (dx * dx + dz * dz < (o.r - margin) * (o.r - margin)) return true;
        }
      }
      return false;
    },
    // どの家の中にいるか（屋根を隠す・カメラ用）
    houseAt(x, z, y = 0) {
      for (const o of this.nearby(x, z)) {
        if (!o.surf || o.house === undefined) continue;
        const h = houses[o.house];
        if (Math.abs(x - h.x) < h.w / 2 && Math.abs(z - h.z) < h.d / 2 && y < h.wallH - 0.3) return h;
      }
      return null;
    },
  });
  return world;
}

// 道路上のランダムな点（スポーン・お金・乗り物の配置用）
export function randomRoadPoint(R, world, onSidewalk = false) {
  if (world.spawnPoint) return world.spawnPoint(R);
  for (let t = 0; t < 200; t++) {
    const k = Math.floor(R() * (NC + 1)), s = Math.floor(R() * NC);
    const line = -H + k * G, along = -H + s * G + 10 + R() * 80;
    const off = onSidewalk ? (R() < 0.5 ? -1 : 1) * (RH + 1.5) : (R() - 0.5) * (WORLD.road - 3);
    const vert = R() < 0.5;
    const x = vert ? line + off : along, z = vert ? along : line + off;
    if (!inBounds(x, z) || isWater(x, z) || world.insideSolid(x, z, -0.5) || world.groundAt(x, z, 0) > 0.05) continue;
    return { x, z, ry: vert ? 0 : Math.PI / 2 };
  }
  return { x: 0, z: 30, ry: 0 };
}

// 区画内の空き地のランダムな点（お金を建物の間・家の中・自然エリアにも置く）
export function randomOpenPoint(R, world) {
  if (world.spawnPoint) return world.spawnPoint(R);
  for (let t = 0; t < 200; t++) {
    const x = (R() * 2 - 1) * (H - 10), z = (R() * 2 - 1) * (H - 10);
    if (isWater(x, z)) continue;
    const c = world.collide(x, z, 1.2);
    if (c.hit) continue;
    if (world.groundAt(x, z, 0) > 0.05) continue;
    return { x, z };
  }
  return randomRoadPoint(R, world);
}
