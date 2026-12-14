// ===== 町（斜め見下ろしのドット絵） =====
const TN = 56, TM = 4;                     // 町の広さ（タイル）・手前の余白
const MAINR = [26, 28], SECR = [[9, 10], [44, 45]], PLZ = [20, 34], TC = 27.5;
const INN_NAMES = ['赤い獅子亭', '白鳥亭', '三つの鍵亭', '聖ゲオルギウス亭', '銀の角笛亭', '旅人の杖亭', '黒い熊亭', '葡萄の房亭'];
const BTYPE = { univ: { w: 8, d: 5 }, church: { w: 9, d: 4 }, palace: { w: 8, d: 6 }, castle: { w: 7, d: 7 }, library: { w: 6, d: 5 }, shop: { w: 5, d: 4 }, order: { w: 7, d: 5 }, court: { w: 6, d: 5 }, inn: { w: 5, d: 4 } };
const SHOPSZ = { bakery: [3, 3], smith: [3, 3], tavern: [5, 3], apothecary: [3, 3], bookbinder: [3, 3], stable: [5, 3], bath: [4, 4], chapel: [4, 3] };
const REGION = { bologna: 'ita', florence: 'ita', venice: 'ita', rome: 'ita', naples: 'ita', avignon: 'south', montpellier: 'south', toledo: 'ibe', salamanca: 'ibe', constantinople: 'byz', oxford: 'north', london: 'north', cologne: 'north', wittenberg: 'north', marienburg: 'north', krakow: 'north' };
function regionOf(id) { return REGION[id] || 'central'; }
// 地方ごとの町並み
const STYLE = {
  central: { walls: ['timber', 'timber', 'timber', 'plaster', 'plaster', 'stone'], roofs: ['red', 'red', 'slate', 'brown', 'thatch'], roofK: 1, shut: .3, flowers: .4, ivy: .12, dormer: .3, road: ['#d4b47c', '#c9a970', '#dcc08e'], plaza: ['#ddd2ba', '#d2c6ac', '#e6dcc6'], grout: '#b4a68a', lm: 'stone', lmRoof: 'slate' },
  north: { walls: ['brick', 'brick', 'timber', 'timber', 'plaster', 'timber'], roofs: ['slate', 'slate', 'red', 'thatch', 'brown'], roofK: 1.25, shut: .2, flowers: .25, ivy: .2, step: .55, dormer: .45, road: ['#b8a47e', '#ac9872', '#c2b08a'], plaza: ['#c6c2b6', '#bab6aa', '#d0ccc0'], grout: '#9a968a', lm: 'brick', lmRoof: 'slate' },
  ita: { walls: ['ochre', 'pink', 'sand', 'yellow', 'plaster', 'ochre'], roofs: ['terra', 'terra2'], roofK: .42, shut: .85, flowers: .6, arcade: .25, road: ['#d8c2a0', '#ccb592', '#e2ceac'], plaza: ['#c8805a', '#bc7450', '#d08a64'], grout: '#e6d6b8', lm: 'pink', lmRoof: 'terra', herring: true },
  south: { walls: ['sand', 'plaster', 'ochre', 'white', 'sand'], roofs: ['terra', 'terra2'], roofK: .5, shut: .75, flowers: .5, road: ['#e0c89a', '#d4bc8c', '#e8d4aa'], plaza: ['#e8dcc0', '#dcd0b2', '#f0e6cc'], grout: '#c4b494', lm: 'sand', lmRoof: 'terra' },
  ibe: { walls: ['white', 'white', 'sand', 'white'], roofs: ['terra', 'terra2'], roofK: .42, shut: .35, flowers: .75, road: ['#e4cc9a', '#d8c08c', '#ecd6aa'], plaza: ['#eee4cc', '#e2d8be', '#f4ecd8'], grout: '#c8b890', lm: 'sand', lmRoof: 'terra' },
  byz: { walls: ['byz', 'sand', 'white', 'pink', 'byz'], roofs: ['terra', 'lead', 'terra2'], roofK: .38, shut: .3, flowers: .4, flat: .3, road: ['#d6c4a2', '#cab896', '#e0ceae'], plaza: ['#d8ccb4', '#ccc0a6', '#e2d8c2'], grout: '#a89a80', lm: 'byz', lmRoof: 'lead' },
};
const TALK = {
  any: ['薪が高くなったねえ', '今年の麦はよく実るといいが', 'また大学の先生同士で喧嘩だってさ', '巡礼の人が増えたねえ', '教皇様はアヴィニョンにおられるそうだ', '異端の噂には近づかないことだ', '市場に南の香辛料が入ったよ', '修道院のビールはうまいぞ', 'パン屋の新しい菓子、食べたかい？', '鍛冶屋の親方は腕がいい'],
  spring: ['花が咲くと気持ちが明るくなるね', '復活祭の準備で忙しいよ', '畑に種をまく時期だ'],
  summer: ['暑くて井戸の水が恋しい', '麦の刈り入れが近いね', '日が長いと仕事がはかどる'],
  autumn: ['葡萄の収穫祭が楽しみだ', '冬支度をしなくちゃ', '豚に団栗を食べさせる季節だ'],
  winter: ['寒いねえ、薪が足りない', '降誕祭の歌が聞こえるよ', '川が凍りそうだ'],
};
const pickR = (R, a) => a[Math.floor(R() * a.length)];

function townLayout(id) {
  const city = CITIES[id], R = rngOf('town' + id), N = TN, S = N + TM, reg = regionOf(id), ST = STYLE[reg];
  const T = []; for (let y = 0; y < S; y++) { T.push([]); for (let x = 0; x < S; x++) T[y].push(x >= N || y >= N ? 'out' : 'g'); }
  const occ = []; for (let y = 0; y < S; y++) occ.push(new Array(S).fill(null));
  const t = { id, N, S, T, occ, reg, blds: [], props: [], doors: [], walkers: [], npcs: [], animals: [], chimneys: [], lamps: [] };
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < S && y < S) T[y][x] = v; };
  // 広場と通り（大通りは3マス、横の通りは2マス）
  t.plaza = { x0: PLZ[0], y0: PLZ[0], x1: PLZ[1], y1: PLZ[1] };
  for (let y = PLZ[0]; y <= PLZ[1]; y++) for (let x = PLZ[0]; x <= PLZ[1]; x++) set(x, y, 'p');
  const roadX = (x0, x1, yA, yB) => { for (let y = yA; y <= yB; y++) for (let x = x0; x <= x1; x++) if (T[y][x] !== 'p') set(x, y, 'r'); };
  roadX(MAINR[0], MAINR[1], 1, S - 1); for (let y = 1; y < N - 1; y++) for (let x = MAINR[0]; x <= MAINR[1]; x++) { }
  for (let x = 1; x < N - 1; x++) for (let y = MAINR[0]; y <= MAINR[1]; y++) if (T[y][x] !== 'p') set(x, y, 'r');
  SECR.forEach(([a, b]) => { roadX(a, b, 1, N - 2); for (let x = 1; x < N - 1; x++) for (let y = a; y <= b; y++) if (T[y][x] !== 'p') set(x, y, 'r'); });
  // 川
  if (city.river) { t.river = [49, 51]; for (let y = 49; y <= 51; y++) for (let x = 0; x < S; x++) set(x, y, (x >= MAINR[0] && x <= MAINR[1]) || (x >= SECR[0][0] && x <= SECR[0][1]) || (x >= SECR[1][0] && x <= SECR[1][1]) ? 'bridge' : 'w'); }
  const isRoad = (x, y) => ['r', 'p', 'bridge'].includes(T[y] && T[y][x]);
  const place = (B) => { for (let y = B.y; y < B.y + B.d; y++) for (let x = B.x; x < B.x + B.w; x++) { occ[y][x] = B; set(x, y, 'b'); } t.blds.push(B); };
  // 名所
  const slots = [
    { x: 12, y: 11, W: 13, D: 8, side: 'L' }, { x: 30, y: 11, W: 13, D: 8, side: 'L' }, { x: 11, y: 29, W: 8, D: 14, side: 'R' },
    { x: 35, y: 30, W: 9, D: 12, side: 'L' }, { x: 11, y: 1, W: 15, D: 7, side: 'L' }, { x: 29, y: 1, W: 15, D: 7, side: 'L' },
  ];
  const innSlot = { x: 21, y: 36, W: 5, D: 7, side: 'R' };
  const list = city.buildings.map(b => ({ b, type: b.type }));
  const inn = { b: { id: 'inn', type: 'inn', name: '宿屋「' + INN_NAMES[Math.floor(R() * INN_NAMES.length)] + '」', desc: '旅の学者が泊まる宿。2階の部屋が書斎がわり。ここで研究ができる。', cmds: [] }, type: 'inn' };
  if (typeof homeBld === 'function') { const hb = homeBld(id); if (hb) inn.b = hb; }
  list.concat([inn]).forEach((it, i) => {
    const sl = it === inn ? innSlot : slots[i]; if (!sl) return;
    const sz = BTYPE[it.type] || BTYPE.shop;
    const w = Math.min(sz.w, sl.W - 1), d = Math.min(sz.d, sl.D - 2);
    const bx = sl.x + Math.floor((sl.W - w) / 2), by = sl.y + Math.floor((sl.D - d) / 2) - (sl.side === 'L' ? 1 : 0);
    const side = sl.side;
    const spec = landmarkSpec(it.type, w, d, side, id, it.b.id);
    const B = { x: bx, y: by, w, d, spec, b: it.b, type: it.type, side };
    place(B);
    const door = side === 'L' ? { x: bx + Math.floor(w / 2), y: by + d } : { x: bx + w, y: by + Math.floor(d / 2) };
    B.door = door; t.doors.push({ x: door.x + .5, y: door.y + .5, B });
  });
  // 扉から道へ（最短の小道）
  const linkDoor = (B, maxLen = 99) => {
    const q = [[B.door.x, B.door.y]], prev = {}; prev[B.door.x + ',' + B.door.y] = null; let end = null;
    while (q.length) { const [x, y] = q.shift(); if (isRoad(x, y)) { end = [x, y]; break; } [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (nx < 1 || ny < 1 || nx >= N - 1 || ny >= N - 1 || k in prev) return; if (T[ny][nx] !== 'g' && !isRoad(nx, ny)) return; prev[k] = [x, y]; q.push([nx, ny]); }); }
    if (!end) return false; let c = end, path = []; while (c) { path.push(c); c = prev[c[0] + ',' + c[1]]; }
    if (path.length > maxLen) return false;
    path.forEach(([x, y]) => { if (T[y][x] === 'g') set(x, y, 'r'); }); return true;
  };
  t.blds.forEach(B => linkDoor(B));
  // 区画の空き（建物どうしは1マスあける）
  const free = (x0, y0, w, d) => { for (let y = y0 - 1; y <= y0 + d; y++) for (let x = x0 - 1; x <= x0 + w; x++) { if (x < 1 || y < 1 || x >= N - 1 || y >= N - 1) return false; const inside = x >= x0 && y >= y0 && x < x0 + w && y < y0 + d; const k = T[y][x]; if (inside ? (k !== 'g' || occ[y][x]) : (k === 'b' || k === 'w' || occ[y][x])) return false; } return true; };
  const doorOf = (x, y, w, d, side) => side === 'L' ? { x: x + Math.floor(w / 2), y: y + d } : { x: x + w, y: y + Math.floor(d / 2) };
  // お店（広場に近い通りに面して建てる）
  t.shops = shopsFor(id);
  t.shops.forEach((s, si) => {
    const [w, d] = SHOPSZ[s.type]; let best = null, bs = 1e9;
    for (let y = 2; y < N - d - 1; y++) for (let x = 2; x < N - w - 1; x++) for (const side of ['L', 'R']) {
      const dr = doorOf(x, y, w, d, side); if (!isRoad(dr.x, dr.y) || T[dr.y][dr.x] === 'bridge') continue;
      if (!free(x, y, w, d)) continue;
      const sc = Math.hypot(x + w / 2 - TC, y + d / 2 - TC) * (s.type === 'stable' ? -0.4 : 1) + hsh(x, y, si) * 9 + (s.type === 'stable' ? 40 : 0);
      if (sc < bs) { bs = sc; best = { x, y, side }; }
    }
    if (!best) return;
    const B = { x: best.x, y: best.y, w, d, side: best.side, b: { id: s.id, type: s.type, name: s.name, desc: s.desc, cmds: s.cmds }, type: s.type, shop: true };
    B.spec = shopSpec(s.type, w, d, best.side, reg, id);
    place(B); B.door = doorOf(best.x, best.y, w, d, best.side); t.doors.push({ x: B.door.x + .5, y: B.door.y + .5, B });
    // 店先の小物
    const fx = best.side === 'L' ? best.x + w : best.x + w - 1, fy = best.side === 'L' ? best.y + d - 1 : best.y + d;
    const deco = { bakery: 'crate', smith: 'barrel', tavern: 'barrel', apothecary: 'flowerbed', stable: 'hay', bookbinder: 'crate', bath: 'barrel', chapel: 'flowerbed' }[s.type];
    if (deco) addProp(t, fx, fy, deco, R);
    if (s.type === 'stable') { addProp(t, best.x - 1, best.y + d - 1, 'hay', R); addProp(t, best.x + w, best.y, 'cart', R); }
    if (s.type === 'tavern') addProp(t, best.x + w, best.y + d - 2, 'bench', R);
  });
  // 家々（通りに面して並ぶ）
  for (let tries = 0; tries < 12000; tries++) {
    const w = 2 + Math.floor(R() * (R() < .2 ? 3 : 2)), d = 2 + Math.floor(R() * 2), x = 1 + Math.floor(R() * (N - 3)), y = 1 + Math.floor(R() * (N - 3)), side = R() < .5 ? 'L' : 'R';
    if (!free(x, y, w, d)) continue;
    const dr = doorOf(x, y, w, d, side);
    let k = -1; for (let i = 0; i < 4; i++) { const a = side === 'L' ? dr.x : dr.x + i, b = side === 'L' ? dr.y + i : dr.y; if (!T[b] || (T[b][a] !== 'g' && !isRoad(a, b)) || occ[b][a]) break; if (isRoad(a, b)) { k = i; break; } }
    if (k < 0) continue;
    for (let i = 0; i < k; i++) { const a = side === 'L' ? dr.x : dr.x + i, b = side === 'L' ? dr.y + i : dr.y; set(a, b, 'r'); }
    const spec = houseSpec(R, reg, w, d, side, tries);
    const B = { x, y, w, d, spec, side, house: true, door: dr };
    place(B);
    if (!isRoad(dr.x, dr.y)) set(dr.x, dr.y, 'r');
    if (R() < .3) addProp(t, side === 'L' ? x + w : x + w - 1, side === 'L' ? y + d - 1 : y + d, R() < .6 ? 'barrel' : 'crate', R);
    if (R() < .3) addProp(t, side === 'L' ? x - 1 : x + w - 2, side === 'L' ? y + d - 1 : y - 1, 'flowerbed', R);
    if (R() < .12) for (let i = 0; i < 2; i++) t.animals.push({ type: 'hen', x: x - .5 + R(), y: y - .5 + R(), tx: 0, ty: 0, wait: R() * 3, f: 0 });
  }
  // 広場：泉・市場の屋台・ベンチ・街灯
  const big = city.buildings.length >= 3 || ['venice', 'rome', 'constantinople', 'mainz', 'basel', 'london'].includes(id);
  addProp(t, 26, 26, big ? 'fountain' : 'well', R, true, 2);
  [[22, 22], [31, 22], [22, 31], [31, 31], [23, 26], [31, 27]].forEach(([x, y], i) => { addProp(t, x, y, 'stall', R, true, 1, i); t.walkers.push({ x: x + .5, y: y + 1.3, guard: true, wait: 1e9, walk: 0, dir: 'down', look: lookOf(i % 2 ? 'folkW' : 'merchant', R) }); });
  [[PLZ[0], PLZ[0]], [PLZ[1], PLZ[0]], [PLZ[0], PLZ[1]], [PLZ[1], PLZ[1]]].forEach(([x, y]) => { addProp(t, x, y, 'lamp', R); t.lamps.push([x + .5, y + .5]); });
  addProp(t, 24, 30, 'bench', R); addProp(t, 30, 24, 'bench', R); addProp(t, 24, 24, 'bench', R);
  // 通り沿いの街灯・旗
  for (let y = 4; y < N - 2; y += 7) { if (T[y][MAINR[1] + 1] === 'g' && !occ[y][MAINR[1] + 1]) { addProp(t, MAINR[1] + 1, y, 'lamp', R); t.lamps.push([MAINR[1] + 1.5, y + .5]); } }
  for (let x = 4; x < N - 2; x += 7) { if (T[MAINR[1] + 1][x] === 'g' && !occ[MAINR[1] + 1][x]) { addProp(t, x, MAINR[1] + 1, 'lamp', R); t.lamps.push([x + .5, MAINR[1] + 1.5]); } }
  t.blds.filter(B => !B.house && !B.shop).forEach((B, i) => { const bx = B.side === 'L' ? B.door.x + 2 : B.door.x; const by = B.side === 'L' ? B.door.y : B.door.y + 2; if (T[by] && T[by][bx] === 'g') addProp(t, bx, by, 'banner', R, false, 1, i); });
  t.animals.push({ type: 'cat', x: 24.5, y: 28.5, tx: 0, ty: 0, wait: 5, f: 0 });
  if (R() < .8) addProp(t, 21, 28, 'cart', R);
  // 川べり
  if (t.river) { for (let x = 2; x < S - 1; x += 3 + Math.floor(R() * 3)) if (T[48][x] === 'g' && R() < .5) addProp(t, x, 48, 'reeds', R, false); addProp(t, 16, 49, 'pier', R, false); t.props.push({ type: 'boat', x: 17.3, y: 50.2, v: 0, block: false }); t.props.push({ type: 'boat', x: 36.3, y: 50.4, v: 1, block: false }); }
  // 木と草むら・畑
  for (let y = 1; y < S; y++) for (let x = 1; x < S; x++) {
    if (T[y][x] !== 'g' && T[y][x] !== 'out') continue; if (occ[y][x]) continue;
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => T[y + dy] && ['r', 'p', 'b', 'bridge'].includes(T[y + dy][x + dx]));
    const rr = R();
    if (T[y][x] === 'out') { if (x >= MAINR[0] - 1 && x <= MAINR[1] + 1) continue; if (rr < .3) addProp(t, x, y, 'tree', R, true, 1, Math.floor(R() * 4)); else if (rr < .38) addProp(t, x, y, 'bush', R, false); continue; }
    if (!near && rr < .1) addProp(t, x, y, 'tree', R, true, 1, Math.floor(R() * 4));
    else if (!near && rr < .15) addProp(t, x, y, 'bush', R, false);
    else if (!near && rr < .17) addProp(t, x, y, 'washing', R);
    else if (rr < .19 && !near) addProp(t, x, y, 'flowerbed', R);
  }
  // 城壁（奥の二辺）
  t.walls = [{ x: 0, y: -1, w: N, d: 1 }, { x: -1, y: 0, w: 1, d: N }];
  t.towers = []; for (let i = -1; i < N; i += 11) { t.towers.push([i, -1]); if (i > -1) t.towers.push([-1, i]); }
  t.exit = { x0: MAINR[0], x1: MAINR[1] + 1, y: N + TM - 1 };
  // 人々
  const folkN = 34 + Math.floor(R() * 10);
  for (let i = 0; i < folkN; i++) { const p = randWalkT(t, R); t.walkers.push({ x: p[0], y: p[1], tx: p[0], ty: p[1], wait: R() * 4, walk: 0, dir: 'down', look: lookOf(R() < .5 ? 'folkM' : R() < .85 ? 'folkW' : 'child', R), say: null, sayT: 0 }); }
  t.blds.filter(B => B.type === 'palace' || B.type === 'castle').forEach(B => { const d = B.door; [-1, 1].forEach(s => t.walkers.push({ x: d.x + .5 + (B.side === 'L' ? s * 1.1 : .9), y: d.y + .5 + (B.side === 'L' ? .5 : s * 1.1), guard: true, wait: 1e9, walk: 0, dir: 'down', look: lookOf('knight', R) })); });
  return t;
}
function addProp(t, x, y, type, R, block = true, size = 1, v) {
  if (x < 0 || y < 0 || x >= t.S || y >= t.S) return;
  if (block) for (let yy = y; yy < y + size; yy++) for (let xx = x; xx < x + size; xx++) { const k = t.T[yy] && t.T[yy][xx]; if (k === 'r' || k === 'bridge' || k === 'w') return; if (t.doors && t.doors.some(d => Math.floor(d.x) === xx && Math.floor(d.y) === yy)) return; if (t.blds && t.blds.some(B => B.door && B.door.x === xx && B.door.y === yy)) return; }
  for (let yy = y; yy < y + size; yy++) for (let xx = x; xx < x + size; xx++) if (t.occ[yy] && t.occ[yy][xx]) return;
  const P = { type, x, y, size, v: v === undefined ? Math.floor(R() * 4) : v, block };
  t.props.push(P);
  if (block) for (let yy = y; yy < y + size; yy++) for (let xx = x; xx < x + size; xx++) t.occ[yy][xx] = P;
}
// 民家：地方ごとの壁・屋根・階数・窓・花・鎧戸
function houseSpec(R, reg, w, d, side, n) {
  const S = STYLE[reg], wall = pickR(R, S.walls), floors = 1 + (R() < .6 ? 1 : 0) + (R() < .22 ? 1 : 0);
  const h = floors === 1 ? 22 : 18 + (floors - 1) * 14;
  let roof = pickR(R, S.roofs); if (wall === 'stone' && roof === 'thatch') roof = 'slate';
  const flat = S.flat && R() < S.flat;
  const ridge = reg === 'north' && wall === 'brick' ? (side === 'L' ? 'y' : 'x') : (R() < .5 ? 'x' : 'y');
  const o = {
    x: 0, y: 0, w, d, h, wall, roof, ridge, door: true, doorSide: side, doorU: (side === 'L' ? w : d) * 8,
    roofH: flat ? 0 : Math.round((14 + Math.min(w, d) * 5) * S.roofK), flat: flat ? '#c8b898' : undefined,
    chimney: !flat && R() < .5, shut: R() < S.shut ? SHUT[Math.floor(R() * SHUT.length)] : undefined,
    flowers: R() < S.flowers, ivy: S.ivy && R() < S.ivy, stepGable: S.step && wall === 'brick' && R() < S.step,
    dormer: S.dormer && ridge === 'x' && R() < S.dormer, arcade: S.arcade && floors > 1 && R() < S.arcade, quoin: wall !== 'timber' && wall !== 'brick' && R() < .3,
    jettyShadow: wall === 'timber' && floors > 1,
    wallC: R() < .3 && wall !== 'brick' && wall !== 'stone' ? hexMix(WALLS[wall][0], R() < .5 ? '#ffffff' : '#d8c090', .12) : undefined,
  };
  return { key: 'h|' + JSON.stringify(o), parts: [o] };
}
function hexMix(a, b, t) { const A = C(a), B = C(b), m = A.map((v, i) => Math.round(v + (B[i] - v) * t)); return '#' + m.slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join(''); }
// お店：形・看板・日よけで見分けがつくように
function shopSpec(type, w, d, side, reg, id) {
  const S = STYLE[reg], R = rngOf('shop' + id + type), D = { door: true, doorSide: side, doorU: (side === 'L' ? w : d) * 8 };
  const wl = pickR(R, S.walls.filter(x => x !== 'stone' && x !== 'brick')) || 'plaster', roof = pickR(R, S.roofs), k = S.roofK, south = ['ita', 'south', 'ibe', 'byz'].includes(reg);
  const rH = m => Math.round((14 + Math.min(w, d) * 5) * k * m);
  const parts = [];
  if (type === 'bakery') parts.push(Object.assign({ x: 0, y: 0, w, d, h: 34, wall: wl, roof, ridge: side === 'L' ? 'x' : 'y', roofH: rH(1), chimney: true, bigSmoke: true, awning: ['#d8a030', '#f4ecd8'], sign: 'bread', shop: true, flowers: true }, D));
  else if (type === 'smith') { parts.push(Object.assign({ x: 0, y: 0, w, d, h: 26, wall: 'stone', roof: south ? roof : 'slate', ridge: side === 'L' ? 'x' : 'y', roofH: rH(.8), chimney: true, bigSmoke: 2, sign: 'anvil', signC: '#3a3a42', openFront: true, bigDoor: true, win: false }, D)); }
  else if (type === 'tavern') parts.push(Object.assign({ x: 0, y: 0, w, d, h: 46, wall: south ? wl : 'timber', roof, ridge: side === 'L' ? 'x' : 'y', roofH: rH(1.1), chimney: true, sign: 'mug', signC: '#8a4a1a', flowers: true, shut: SHUT[0], jettyShadow: !south, dormer: !south }, D));
  else if (type === 'apothecary') parts.push(Object.assign({ x: 0, y: 0, w, d, h: 46, wall: wl, roof, ridge: side === 'L' ? 'y' : 'x', roofH: rH(1.2), awning: ['#3a7a4a', '#e8e0c8'], sign: 'mortar', signC: '#2a6a3a', shop: true, shut: '#3a6a4a', ivy: true }, D));
  else if (type === 'bookbinder') parts.push(Object.assign({ x: 0, y: 0, w, d, h: 34, wall: wl, roof, ridge: side === 'L' ? 'x' : 'y', roofH: rH(1), sign: 'book', signC: '#2a3a7a', shop: true, shut: '#3a5a8a', awning: ['#2a4a8a', '#e8e0c8'] }, D));
  else if (type === 'stable') parts.push(Object.assign({ x: 0, y: 0, w, d, h: 22, wall: 'timber', roof: south ? roof : 'thatch', ridge: side === 'L' ? 'x' : 'y', roofH: rH(1), sign: 'shoe', signC: '#5a3a1a', openFront: true, bigDoor: true, win: false }, D));
  else if (type === 'bath') parts.push(Object.assign({ x: 0, y: 0, w, d, h: 28, wall: reg === 'byz' ? 'byz' : 'stone', roofH: 0, flat: '#a89a84', dome: 13, domeC: reg === 'byz' ? '#8a9aa4' : '#9aa4a8', chimney: true, sign: 'tub', signC: '#2a5a8a', winEvery: 2, arched: true }, D));
  else if (type === 'chapel') { parts.push(Object.assign({ x: 0, y: 0, w: w - 1, d, h: 30, wall: S.lm === 'brick' ? 'brick' : 'stone', roof: S.lmRoof, ridge: side === 'L' ? 'y' : 'x', roofH: rH(1.3), tall: true, stained: true }, D, { doorU: (side === 'L' ? w - 1 : d) * 8 })); parts.push({ x: w - 1, y: 0, w: 1, d: 1, h: 46, wall: S.lm === 'brick' ? 'brick' : 'stone', tower: true, spire: south ? 10 : 22, roof: S.lmRoof, bell: true }); }
  return { key: `sh|${type}|${w}|${d}|${side}|${reg}|${id}`, parts, type, side, w, d };
}
// 名所の建物（町ごと・地方ごとに形を変える）
function landmarkSpec(type, w, d, side, cid, bid) {
  const reg = regionOf(cid || 'paris'), S = STYLE[reg], south = ['ita', 'south', 'ibe', 'byz'].includes(reg);
  const lm = S.lm, lr = S.lmRoof, k = south ? .55 : 1;
  const doorU = side === 'L' ? w * 8 : d * 8, D = { door: true, doorSide: side, doorU, bigDoor: true };
  const parts = [];
  if (type === 'church') {
    const wl = reg === 'ita' ? 'white' : lm === 'brick' ? 'brick' : lm === 'byz' ? 'byz' : 'stone';
    if (reg === 'byz') {
      parts.push(Object.assign({ x: 0, y: 0, w, d, h: 40, wall: wl, roofH: 0, flat: '#b8a88e', tall: true, arched: true, dome: 46, drum: 12, domeC: '#8e9aa2' }, D));
      parts.push({ x: -.6, y: -.6, w: 1.4, d: 1.4, h: 30, wall: wl, roofH: 0, win: false, dome: 9, domeC: '#8e9aa2' }); parts.push({ x: w - .8, y: d - .8, w: 1.4, d: 1.4, h: 30, wall: wl, roofH: 0, win: false, dome: 9, domeC: '#8e9aa2' });
    } else if (reg === 'ita') {
      parts.push(Object.assign({ x: 0, y: 0, w: w - 2, d, h: 44, wall: 'white', roof: 'terra', ridge: side === 'L' ? 'y' : 'x', roofH: 16, tall: true, stained: true, rose: true, quoin: true }, side === 'L' ? Object.assign({}, D, { doorU: (w - 2) * 8 }) : D));
      if (bid === 'duomo') parts[0].dome = 26, parts[0].drum = 10, parts[0].domeC = '#c8603a';
      parts.push({ x: w - 1.6, y: -.5, w: 1.6, d: 1.6, h: 96, wall: 'pink', tower: true, spire: 12, roof: 'terra', bell: true });
    } else {
      parts.push(Object.assign({ x: 0, y: 0, w: w - 2, d, h: 48, wall: wl, roof: lr, stained: true, tall: true, rose: true, roofH: 32, ridge: 'x' }, side === 'L' ? Object.assign({}, D, { doorU: (w - 2) * 8 }) : D));
      parts.push({ x: w - 2, y: .5, w: 2, d: 2, h: 92, wall: wl, tower: true, spire: south ? 24 : 54, roof: lr, bell: true });
    }
  } else if (type === 'univ') {
    if (south) {
      parts.push(Object.assign({ x: 0, y: 0, w, d, h: 48, wall: lm === 'byz' ? 'byz' : reg === 'ita' ? 'ochre' : 'sand', roof: 'terra', tall: false, ground: 18, arcade: true, ridge: 'x', roofH: 14, shut: '#6a4a2a', winEvery: 1, arched: true }, D));
      parts.push({ x: 0, y: 0, w: 1.6, d: 1.6, h: 78, wall: 'stone', tower: true, crenel: true });
    } else {
      parts.push(Object.assign({ x: 0, y: 0, w, d, h: 44, wall: lm === 'brick' ? 'brick' : 'stone', roof: 'slate', tall: true, ridge: w >= d ? 'x' : 'y', roofH: 28, chimney: true, dormer: true, ivy: reg === 'north' }, D));
      parts.push({ x: 0, y: 0, w: 2, d: 2, h: 72, wall: lm === 'brick' ? 'brick' : 'stone', tower: true, spire: 34, roof: 'slate' });
    }
  } else if (type === 'palace' || type === 'court') {
    const wl = type === 'court' ? (south ? 'ochre' : 'white') : (lm === 'brick' ? 'stone' : south ? 'sand' : 'stone');
    parts.push(Object.assign({ x: .5, y: .5, w: w - 1, d: d - 1, h: type === 'palace' ? 56 : 44, wall: wl, roof: south ? 'terra' : type === 'palace' ? 'slate' : 'red', tall: true, roofH: south ? 10 : 24, ridge: 'x', crenel: south && type === 'palace', quoin: true }, side === 'L' ? Object.assign({}, D, { doorU: (w - 1) * 8 }) : Object.assign({}, D, { doorU: (d - 1) * 8 })));
    if (type === 'palace' && south) parts.push({ x: w - 2, y: 0, w: 1.6, d: 1.6, h: 104, wall: wl, tower: true, crenel: true });
    else if (type === 'palace') [[0, 0], [w - 1.5, 0], [0, d - 1.5], [w - 1.5, d - 1.5]].forEach(([x, y]) => parts.push({ x, y, w: 1.5, d: 1.5, h: 70, wall: 'stone', tower: true, spire: 30, roof: 'slate' }));
    else parts.push({ x: w - 1.5, y: 0, w: 1.5, d: 1.5, h: 64, wall: wl, tower: true, spire: south ? 10 : 26, roof: south ? 'terra' : 'red' });
  } else if (type === 'castle') {
    const wl = lm === 'brick' ? 'brick' : 'stone';
    parts.push(Object.assign({ x: .5, y: .5, w: w - 1, d: d - 1, h: 56, wall: wl, crenel: true, roofH: 0, tall: true }, side === 'L' ? Object.assign({}, D, { doorU: (w - 1) * 8 }) : Object.assign({}, D, { doorU: (d - 1) * 8 })));
    [[0, 0], [w - 1.5, 0], [0, d - 1.5], [w - 1.5, d - 1.5]].forEach(([x, y]) => parts.push({ x, y, w: 1.5, d: 1.5, h: 74, wall: wl, tower: true, spire: south ? 0 : 20, crenel: south, roof: 'slate' }));
  } else if (type === 'library') {
    parts.push(Object.assign({ x: 0, y: 0, w, d, h: 42, wall: lm === 'byz' ? 'byz' : south ? 'sand' : lm === 'brick' ? 'brick' : 'stone', roof: south ? 'terra' : 'lead', tall: true, ridge: 'x', roofH: Math.round(24 * k), arched: true, ivy: !south, dome: lm === 'byz' ? 16 : 0, domeC: '#8a949a' }, D));
  } else if (type === 'order') {
    parts.push(Object.assign({ x: 0, y: 0, w, d, h: 42, wall: 'stone', roof: south ? 'terra' : 'red', tall: true, ridge: 'x', roofH: Math.round(24 * k), crenel: false }, D));
    parts.push({ x: w - 1.5, y: 0, w: 1.5, d: 1.5, h: 66, wall: 'stone', tower: true, crenel: true });
  } else if (type === 'inn') {
    parts.push(Object.assign({ x: 0, y: 0, w, d, h: 46, wall: south ? (reg === 'ibe' ? 'white' : 'ochre') : 'timber', roof: south ? 'terra' : 'brown', ridge: 'x', roofH: Math.round(26 * k), chimney: true, sign: 'bed', signC: '#7a2a1a', flowers: true, shut: SHUT[0], dormer: !south, jettyShadow: !south, bigDoor: false }, D));
  } else { // shop（書店・印刷所など）
    parts.push(Object.assign({ x: 0, y: 0, w, d, h: 40, wall: south ? 'ochre' : 'timber', roof: south ? 'terra' : 'red', ridge: 'y', roofH: Math.round(24 * k), chimney: true, shop: true, awning: ['#8a2a2a', '#f0e6cc'], sign: 'book', signC: '#6a2a1a', bigDoor: false }, D));
  }
  // 豪華に：柱形・小尖塔・金の飾り・旗・時計・垂れ幕
  const FLAGC = { church: '#f4f0e6', univ: '#2a4a9a', palace: south ? '#a82a2a' : '#2a3a9a', castle: '#a82a2a', library: '#3a6a3a', order: '#26232a', court: '#a82a2a' }[type];
  const BAN = { univ: ['#2a4a9a', '#8a2a2a'], palace: ['#2a3a9a', '#a82a2a'], court: ['#a82a2a', '#e0b84a'], library: ['#3a6a3a', '#2a4a9a'], order: ['#26232a', '#efe9da'] }[type];
  if (FLAGC) parts.forEach(p => { if (p.tower) { p.flag = FLAGC; if (type === 'univ' || type === 'court' || (type === 'church' && reg !== 'byz')) p.clock = true; } else { p.grand = true; if (BAN) p.banners = BAN; if (type === 'palace' || type === 'court') p.goldTrim = true; } });
  if (type === 'inn' || type === 'shop') parts.forEach(p => { p.lantern = true; p.flowers = true; });
  // 正面の玄関（破風つきの張り出し）
  const m0 = parts[0];
  if (FLAGC && m0 && m0.door && !m0.dome && type !== 'castle' && (side === 'L' ? m0.d : m0.w) >= 4) {
    const L = side === 'L', pw = Math.min(3, Math.max(2, Math.round((L ? m0.w : m0.d) / 3))), ph = Math.min(m0.h - 4, type === 'church' ? 40 : 32);
    const por = { h: ph, wall: m0.wall, roof: m0.roof || 'slate', roofH: Math.round((m0.roofH || 20) * .8) + 6, grand: true, quoin: true, door: true, doorSide: side, bigDoor: true, tall: true, stained: !!m0.stained, rose: type === 'church' || type === 'univ', arched: true, ground: 4 };
    if (L) { m0.d -= 1; Object.assign(por, { x: m0.x + (m0.w - pw) / 2, y: m0.y + m0.d - .2, w: pw, d: 1.2, ridge: 'y', doorU: pw * 8 }); }
    else { m0.w -= 1; Object.assign(por, { x: m0.x + m0.w - .2, y: m0.y + (m0.d - pw) / 2, w: 1.2, d: pw, ridge: 'x', doorU: pw * 8 }); }
    m0.door = false; parts.push(por);
  }
  return { key: `lm|${type}|${w}|${d}|${side}|${reg}|${bid || ''}`, parts, type, side, w, d };
}
function randWalkT(t, R = Math.random) {
  for (let i = 0; i < 80; i++) { const x = 1 + R() * (t.N - 2), y = 1 + R() * (t.N - 2); if (!blockedT(t, x, y)) return [x, y]; }
  return [TC, PLZ[1] + 1.5];
}
function tileAt(t, x, y) { const xi = Math.floor(x), yi = Math.floor(y); if (xi < 0 || yi < 0 || xi >= t.S || yi >= t.S) return null; return t.T[yi][xi]; }
function blockedT(t, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  if (x < .3 || y < .3) return true;
  if (xi >= t.S || yi >= t.S) return true;
  const k = t.T[yi][xi];
  if (k === 'out') return !(xi >= MAINR[0] && xi <= MAINR[1]);
  if (k === 'w') return true;
  return !!t.occ[yi][xi];
}

// ---------- 地面の絵 ----------
function townGround(t) {
  const S = t.S, OX = S * 16 + 8, W = S * 32 + 16, H = S * 16 + 24;
  const b = new PB(W, H), sea = seasonOf(), SP = SEASON[sea];
  const ST = STYLE[t.reg || 'central'], deep = C('#4a5a34');
  const grass = SP.grass.map(g => mix(C(g), deep, .1)), gd = mix(C(SP.dark), deep, .1), tuft = C(SP.tuft);
  const dirt = ST.road.map(C), dirtD = mul(C(ST.road[0]), .84);
  const stone = ST.plaza.map(C), grout = C(ST.grout);
  const water = C('#4aa0cc'), waterD = C('#3a88b8'), waterL = C('#8fd0ea');
  const wood = [C('#b88a5a'), C('#a87a4a')];
  const K = (x, y) => (x < 0 || y < 0 || x >= S || y >= S) ? 'out' : t.T[y][x];
  for (let ty = 0; ty < S; ty++) for (let tx = 0; tx < S; tx++) {
    const k = K(tx, ty), sx = OX + (tx - ty) * 16, sy = (tx + ty) * 8 + 8;
    for (let r = 0; r < 16; r++) {
      const hw = r < 8 ? (r + 1) * 2 : (16 - r) * 2;
      for (let c = -hw; c < hw; c++) {
        const X = sx + c, Y = sy + r;
        const gx = (c / 16 + r / 8) / 2, gy = (r / 8 - c / 16) / 2; // タイル内の位置 0..1
        const wx = tx + gx, wy = ty + gy, n = hsh(X, Y, 7);
        let col;
        if (k === 'g' || k === 'b' || k === 'out') {
          const big = hsh(Math.floor(wx * 2), Math.floor(wy * 2), 3);
          col = grass[(big * 3 | 0) % 3]; if (n < .08) col = gd; else if (n > .96) col = mul(grass[2], 1.06);
          if (k === 'out') col = mul(col, .97);
        } else if (k === 'r') {
          col = dirt[(n * 3 | 0)]; if (n < .05) col = dirtD;
          const edge = [[gx < .14, K(tx, ty - 1)], [gx > .86, K(tx, ty + 1)], [gy < .14, K(tx - 1, ty)], [gy > .86, K(tx + 1, ty)]];
          edge.forEach(([e, nk]) => { if (e && (nk === 'g' || nk === 'b' || nk === 'out') && hsh(X, Y, 9) < .55) col = grass[1]; });
        } else if (k === 'p') {
          const a = Math.floor(wx * 2), bq = Math.floor(wy * 2); const fx = wx * 2 - a, fy = wy * 2 - bq;
          if (ST.herring) { const hx = Math.floor(wx * 4), hy = Math.floor(wy * 8 + (hx % 2) * 2); col = stone[Math.floor(hsh(hx, hy, 5) * 3)]; if ((wx * 4) % 1 < .12 || (wy * 8 + (hx % 2) * 2) % 1 < .14) col = grout; }
          else { col = stone[Math.floor(hsh(a, bq, 5) * 3)]; if (fx < .09 || fy < .09) col = grout; else if (n < .04) col = mul(col, .93); }
        } else if (k === 'w') {
          col = (hsh(Math.floor(wx * 3), Math.floor(wy * 6), 2) < .12 && n < .5) ? waterL : ((Math.floor(wx * 4) + Math.floor(wy * 2)) % 7 === 0 ? waterD : water);
          const land = [[gx < .12, K(tx, ty - 1)], [gx > .88, K(tx, ty + 1)]];
          land.forEach(([e, nk]) => { if (e && nk !== 'w' && nk !== 'bridge') col = C('#d8e8ea'); });
        } else if (k === 'bridge') {
          const pl = Math.floor(wy * 5); col = wood[pl % 2]; if ((wy * 5) % 1 < .12) col = C('#7a5232'); if (gx < .08 || gx > .92) col = C('#6a4428');
        }
        b.px(X, Y, col);
      }
    }
    // 草むらの飾り
    if ((k === 'g' || k === 'out') && hsh(tx, ty, 11) < .5) {
      for (let i = 0; i < 3; i++) { const X = sx - 10 + Math.floor(hsh(tx, ty, i) * 20), Y = sy + 4 + Math.floor(hsh(ty, tx, i) * 8); b.px(X, Y, tuft); b.px(X - 1, Y - 1, tuft); b.px(X + 1, Y - 1, tuft); }
      if (SP.flowers.length && hsh(tx, ty, 13) < .35) for (let i = 0; i < 3; i++) { const X = sx - 9 + Math.floor(hsh(tx, ty, 20 + i) * 18), Y = sy + 4 + Math.floor(hsh(ty, tx, 30 + i) * 8); b.px(X, Y + 1, gd); b.px(X, Y, C(SP.flowers[(tx + ty + i) % SP.flowers.length])); }
    }
    if (k === 'r' && hsh(tx, ty, 17) < .4) { const X = sx - 6 + Math.floor(hsh(tx, ty, 18) * 12), Y = sy + 5 + Math.floor(hsh(tx, ty, 19) * 6); b.px(X, Y, dirtD); b.px(X + 1, Y, C('#c9ac74')); }
    // 川岸の影
    if (k === 'w' && K(tx, ty - 1) !== 'w' && K(tx, ty - 1) !== 'bridge') for (let c = -14; c < 14; c++) { b.px(sx + c, sy + 7 - Math.abs(c) / 2 + 1, mul(water, .8)); }
  }
  return { c: b.canvas(), OX };
}

// ---------- 町の更新と描画 ----------
const TV = { cam: [0, 0], ground: null, path: null, particles: [], birds: [], hover: null };
function townIso(x, y) { return [ENG.town.g.OX + (x - y) * 16, (x + y) * 8 + 8]; }
function enterTown(id) {
  const key = id + '|' + seasonOf();
  if (!ENG.towns[key]) { const t = townLayout(id); t.g = townGround(t); ENG.towns[key] = t; }
  const t = ENG.town = ENG.towns[key];
  ENG.mode = 'town'; ENG.target = null; TV.path = null;
  ENG.pos = { x: TC, y: t.plaza.y1 + 1.6 }; ENG.dir = "down"; ENG.inside = null;
  refreshTownNpcs(true);
  const p = G.p; p.city = id; p.inTown = true; p.lon = CITIES[id].lon; p.lat = CITIES[id].lat;
  const s = townIso(ENG.pos.x, ENG.pos.y); TV.cam = [s[0] - AW / 2, s[1] - AH / 2 - 20];
  onEnterTown(id);
}
function refreshTownNpcs(reset) {
  const t = ENG.town; if (!t || !G) return;
  const ids = NPCS.filter(d => active(d.id) && N(d.id).city === t.id).map(d => d.id);
  if (reset) t.npcs = [];
  t.npcs = t.npcs.filter(n => ids.includes(n.id));
  ids.forEach((id, i) => { if (!t.npcs.find(n => n.id === id)) { const p0 = i < 3 ? near(t, t.plaza.x0 + 1 + Math.random() * 6, t.plaza.y0 + 1 + Math.random() * 6) : randWalkT(t); t.npcs.push({ id, x: p0[0], y: p0[1], tx: p0[0], ty: p0[1], wait: Math.random() * 3, walk: 0, dir: 'down', look: npcLook(D(id)) }); } });
}
function near(t, x, y) { for (let i = 0; i < 40; i++) { const a = x + (Math.random() - .5) * i * .5, b = y + (Math.random() - .5) * i * .5; if (!blockedT(t, a, b)) return [a, b]; } return randWalkT(t); }
function npcLook(d) {
  const id = d.id, R = rngOf(id);
  let k = d.patron ? 'noble' : d.pope ? 'pope' : d.stance === 'knight' ? 'knight' : d.stance === 'reform' ? 'reform' : d.stance === 'secular' ? 'secular' : 'secular';
  if (d.stance === 'church') k = /枢機卿/.test(d.title) ? 'cardinal' : /司教|大司教/.test(d.title) ? 'bishop' : /審問/.test(d.title) ? 'inquisitor' : 'dominican';
  if (d.stance === 'harmony') k = /フランシスコ/.test(d.bio) ? 'franciscan' : 'dominican';
  if (d.stance === 'separate') k = /ドミニコ/.test(d.bio) ? 'dominican' : /フランシスコ/.test(d.bio) ? 'franciscan' : 'secular';
  if (['plethon', 'bessarion', 'chrysoloras'].includes(id)) k = 'greek';
  if (['cosimo'].includes(id)) k = 'merchant';
  const L = lookOf(k, R);
  if (['plethon', 'chrysoloras', 'albert', 'bacon', 'grosseteste', 'gerard'].includes(id)) L.beard = true;
  if (k === 'greek' && id === 'bessarion') L.head = 'galero', L.hat = '#b51e1e', L.robe = '#c22a2a', L.cape = '#9a1c1c';
  return L;
}
function exitTown() {
  const p = G.p, c = CITIES[p.city];
  p.inTown = false; ENG.inside = null; ENG.mode = 'world'; ENG.target = null; TV.path = null;
  const [x, y] = ll2w(c.lon, c.lat); const [lon, lat] = w2ll(x, y + 22); p.lon = lon; p.lat = lat;
  ENG.pos = { x, y: y + 22 };
  WV.cam = [x - AW / 2, y - AH / 2];
  onExitTown();
}
// 経路探索（タイル単位）
function findPath(t, sx, sy, gx, gy) {
  const S = t.S, key = (x, y) => y * S + x, start = [Math.floor(sx), Math.floor(sy)], goal = [Math.floor(gx), Math.floor(gy)];
  const ok = (x, y) => x >= 0 && y >= 0 && x < S && y < S && (!blockedT(t, x + .5, y + .5) || (x === goal[0] && y === goal[1]));
  const prev = new Map(), q = [start]; prev.set(key(...start), null);
  while (q.length) {
    const [x, y] = q.shift(); if (x === goal[0] && y === goal[1]) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny); if (prev.has(k) || !ok(nx, ny)) continue;
      if (dx && dy && (!ok(x + dx, y) || !ok(x, y + dy))) continue;
      prev.set(k, [x, y]); q.push([nx, ny]);
    }
  }
  if (!prev.has(key(...goal))) return null;
  const path = []; let c = goal; while (c) { path.unshift([c[0] + .5, c[1] + .5]); c = prev.get(key(...c)); }
  path.shift(); if (path.length) path[path.length - 1] = [gx, gy];
  return path;
}
function walkTo(x, y, then) { const t = ENG.town; const p = findPath(t, ENG.pos.x, ENG.pos.y, x, y); if (p) { TV.path = p; TV.then = then || null; } else toast('そこへは行けないようだ。'); }

function stepWalkerT(t, w, dt, sp) {
  if (w.guard) { w.walk = 0; return; }
  if (w.wait > 0) { w.wait -= dt; w.walk = 0; return; }
  const dx = w.tx - w.x, dy = w.ty - w.y, l = Math.hypot(dx, dy);
  if (l < .1) { w.wait = 1 + Math.random() * 5; const n = Math.random() < .5 ? randWalkT(t) : near(t, w.x + (Math.random() - .5) * 8, w.y + (Math.random() - .5) * 8); w.tx = n[0]; w.ty = n[1]; return; }
  const nx = w.x + dx / l * sp * dt, ny = w.y + dy / l * sp * dt;
  if (blockedT(t, nx, ny)) { const n = randWalkT(t); w.tx = n[0]; w.ty = n[1]; w.wait = .4; return; }
  w.x = nx; w.y = ny; w.walk += dt * 7;
  const sx = dx - dy, sy = dx + dy; w.dir = Math.abs(sx) > Math.abs(sy) * 1.2 ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up');
}
function talkLine(t) {
  const sea = seasonOf(), L = [...TALK.any, ...TALK[sea]];
  if (G.flags.plague) L.push('疫病がこの町にも来るのかねえ', '祈るしかないよ');
  if (G.flags.schism) L.push('教皇様が二人いるって本当かい？');
  if (G.flags.printing) L.push('マインツで本を機械で刷るんだってさ');
  if (G.flags.theses) L.push('ヴィッテンベルクの修道士の話、聞いたかい？');
  L.push(`${CITIES[t.id].name}はいい町だろう？`);
  return L[Math.floor(Math.random() * L.length)];
}
function updateTown(dt) {
  const t = ensureTown(); if (!t) return;
  t.walkers.forEach(w => { stepWalkerT(t, w, dt, 1.4); if (w.sayT > 0) w.sayT -= dt; });
  t.npcs.forEach(n => { if (!npcInB(n)) stepWalkerT(t, n, dt, 1.0); });
  if (Math.random() < dt * .35) { const cand = t.walkers.filter(w => !w.guard && w.sayT <= 0 && Math.hypot(w.x - ENG.pos.x, w.y - ENG.pos.y) < 9); if (cand.length) { const w = cand[Math.floor(Math.random() * cand.length)]; w.say = talkLine(t); w.sayT = 3.5; } }
  t.animals.forEach(a => { a.f = 0; if (a.wait > 0) { a.wait -= dt; if (a.type === 'hen') a.f = Math.sin(ENG.t * 6 + a.x) > .3 ? 1 : 0; return; } const dx = a.tx - a.x, dy = a.ty - a.y, l = Math.hypot(dx, dy); if (l < .1 || !a.tx) { a.tx = a.x + (Math.random() - .5) * 3; a.ty = a.y + (Math.random() - .5) * 3; if (blockedT(t, a.tx, a.ty)) { a.tx = a.x; a.ty = a.y; } a.wait = 1 + Math.random() * 4; return; } a.x += dx / l * dt * (a.type === 'cat' ? 1.2 : .9); a.y += dy / l * dt * (a.type === 'cat' ? 1.2 : .9); a.dir = dx - dy > 0 ? 1 : -1; });
  // 主人公
  let dir = null; const k = ENG.keys;
  let ix = 0, iy = 0; if (k['a'] || k['arrowleft']) ix -= 1; if (k['d'] || k['arrowright']) ix += 1; if (k['w'] || k['arrowup']) iy -= 1; if (k['s'] || k['arrowdown']) iy += 1;
  if (ix || iy) { TV.path = null; const gx = (ix / 16 + iy / 8) / 2, gy = (iy / 8 - ix / 16) / 2, l = Math.hypot(gx, gy); dir = [gx / l, gy / l]; }
  else if (TV.path && TV.path.length) { const [px, py] = TV.path[0], dx = px - ENG.pos.x, dy = py - ENG.pos.y, l = Math.hypot(dx, dy); if (l < .12) { TV.path.shift(); if (!TV.path.length) { TV.path = null; const f = TV.then; TV.then = null; if (f) f(); } } else dir = [dx / l, dy / l]; }
  ENG.moving = false;
  if (dir) {
    const sp = 4.6 * dt; let { x, y } = ENG.pos;
    const nx = x + dir[0] * sp, ny = y + dir[1] * sp;
    if (!blockedT(t, nx, ny)) { x = nx; y = ny; } else if (!blockedT(t, nx, y)) x = nx; else if (!blockedT(t, x, ny)) y = ny; else if (TV.path) TV.path = null;
    if (x !== ENG.pos.x || y !== ENG.pos.y) { ENG.moving = true; ENG.walk += dt * 9; ENG.movedTotal += Math.hypot(x - ENG.pos.x, y - ENG.pos.y) * 20; const sx = dir[0] - dir[1], sy = dir[0] + dir[1]; ENG.dir = Math.abs(sx) > Math.abs(sy) * 1.2 ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up'); }
    ENG.pos = { x, y };
  }
  if (ENG.pos.y > t.N + TM - 1.2) { exitTown(); return; }
  // 近くのもの
  let pr = null;
  const n = t.npcs.filter(n => !npcInB(n)).map(n => ({ n, d: Math.hypot(n.x - ENG.pos.x, n.y - ENG.pos.y) })).sort((a, b) => a.d - b.d)[0];
  if (n && n.d < 1.4) pr = { type: 'npc', id: n.n.id, text: `${D(n.n.id).name}に話しかける` };
  const dd = t.doors.map(d => ({ d, dd: Math.hypot(d.x - ENG.pos.x, d.y - ENG.pos.y) })).sort((a, b) => a.dd - b.dd)[0];
  if (!pr && dd && dd.dd < 1.3) pr = { type: 'door', B: dd.d.B, text: `${dd.d.B.b.name}に入る` };
  if (!pr && ENG.pos.y > t.N - 1) pr = { type: 'gate', text: '町を出て地図へ' };
  ENG.prompt = pr;
  // カメラ
  const s = townIso(ENG.pos.x, ENG.pos.y), tx = s[0] - AW / 2, ty = s[1] - AH / 2 - 16;
  TV.cam[0] += (tx - TV.cam[0]) * Math.min(1, dt * 6); TV.cam[1] += (ty - TV.cam[1]) * Math.min(1, dt * 6);
  // 天気の粒
  const sea = seasonOf(), want = sea === 'winter' ? 70 : sea === 'autumn' ? 18 : sea === 'spring' ? 22 : 0;
  while (TV.particles.length < want) TV.particles.push({ x: Math.random() * AW, y: Math.random() * AH, v: .5 + Math.random(), p: Math.random() * 6 });
  if (TV.particles.length > want) TV.particles.length = want;
  TV.particles.forEach(q => { q.y += dt * (sea === 'winter' ? 14 : 10) * q.v; q.x += Math.sin(ENG.t * 1.5 + q.p) * dt * 8 + dt * 4; if (q.y > AH) { q.y = -4; q.x = Math.random() * AW; } if (q.x > AW) q.x = 0; });
  if (Math.random() < dt * .05 && TV.birds.length < 2) TV.birds.push({ x: -20, y: 30 + Math.random() * 120, v: 30 + Math.random() * 20 });
  TV.birds.forEach(b => b.x += b.v * dt); TV.birds = TV.birds.filter(b => b.x < AW + 30);
}

function timeOfDay() { if (TV.tod !== undefined) return TV.tod; return typeof G !== 'undefined' && G ? (G.tod || 0) : 1; }
function drawTown(X) {
  const t = ENG.town, cam = [Math.round(TV.cam[0]), Math.round(TV.cam[1])], night = timeOfDay() === 2;
  X.fillStyle = t.fillC || css(C(SEASON[seasonOf()].grass[1])); X.fillRect(0, 0, AW, AH);
  X.drawImage(t.g.c, (t.g.x0 || 0) - cam[0], (t.g.y0 || 0) - cam[1]);
  if (typeof drawFar === 'function') drawFar(X, t, cam);
  // 城壁
  const drawables = [];
  const wallM = t.wallMat || 'stone', twrR = t.towerRoof || 'red';
  t.walls.forEach((w, i) => drawables.push({ x: w.x, y: w.y, w: w.w, d: w.d, draw: () => { const s = buildingSprite({ key: 'wall|' + wallM + '|' + w.w + '|' + w.d, parts: [{ x: 0, y: 0, w: w.w, d: w.d, h: 30, wall: wallM, crenel: true, roofH: 0, win: false }] }, false); const p = townIso(w.x, w.y); X.drawImage(s.c, p[0] - s.ox - cam[0], p[1] - s.oy - cam[1] - 8); } }));
  t.towers.forEach(([x, y], i) => drawables.push({ x, y, w: 1.8, d: 1.8, draw: () => { const s = buildingSprite({ key: 'twr|' + wallM + '|' + twrR + '|' + (t.flagC || ''), parts: [{ x: 0, y: 0, w: 1.8, d: 1.8, h: 52, wall: wallM, tower: true, spire: t.south ? 0 : 28, crenel: !!t.south, roof: twrR, win: false, flag: t.flagC }] }, night); const p = townIso(x, y); X.drawImage(s.c, p[0] - s.ox - cam[0], p[1] - s.oy - cam[1] - 8); } }));
  if (typeof extraDrawables === 'function') extraDrawables(X, t, cam, night).forEach(d => drawables.push(d));
  t.blds.forEach(B => drawables.push({ x: B.x, y: B.y, w: B.w, d: B.d, B, draw: () => {
    const s = buildingSprite(B.spec, night); const p = townIso(B.x, B.y); const sx = p[0] - s.ox - cam[0], sy = p[1] - s.oy - cam[1] - 8;
    if (sx > AW || sy > AH || sx + s.c.width < 0 || sy + s.c.height < 0) return;
    X.drawImage(s.c, sx, sy); B.scr = [sx, sy, s.c.width, s.c.height];
    s.chims.forEach(([cx, cy, big], i) => { for (let k = 0; k < (big ? 6 : 4); k++) { const ph = (ENG.t * .5 + k / (big ? 6 : 4) + i * .3) % 1; X.fillStyle = big === 2 ? `rgba(90,86,84,${.55 * (1 - ph)})` : `rgba(235,235,235,${(big ? .6 : .45) * (1 - ph)})`; const r = 2 + ph * 4; X.beginPath(); X.arc(sx + cx + Math.sin(ph * 6 + k) * 3 + ph * 8, sy + cy - ph * 26, r, 0, 7); X.fill(); } });
  } }));
  t.props.forEach(P => drawables.push({ x: P.x, y: P.y, w: P.size, d: P.size, draw: () => {
    let s; const p = townIso(P.x + P.size / 2, P.y + P.size / 2);
    if (P.type === 'tree') s = treeSprite(['oak', 'oak', 'cherry', seasonOf() === 'winter' ? 'pine' : 'apple'][P.v % 4], seasonOf(), P.v);
    else if (P.type === 'bush') s = bushSprite(seasonOf(), P.v);
    else s = propSprite(P.type, P.v, night);
    const flat = ['bench', 'flowerbed', 'stall', 'pier', 'boat', 'cart', 'crate', 'fountain', 'well'].includes(P.type);
    const ay = P.type === 'tree' ? s.height - 4 : P.type === 'bush' ? s.height - 3 : flat ? s.height * .62 : s.height - 3;
    X.drawImage(s, Math.round(p[0] - s.width / 2 - cam[0]), Math.round(p[1] - ay - cam[1]));
  } }));
  const chars = [];
  t.walkers.forEach(w => chars.push({ x: w.x, y: w.y, w: .02, d: .02, draw: () => { const p = townIso(w.x, w.y); drawChar(X, p[0] - cam[0], p[1] - cam[1], w.look, w.dir, w.walk ? (Math.floor(w.walk) % 4 === 1 ? 1 : Math.floor(w.walk) % 4 === 3 ? 2 : 0) : 0); } }));
  t.npcs.filter(n => !npcInB(n)).forEach(n => chars.push({ x: n.x, y: n.y, w: .02, d: .02, draw: () => { const p = townIso(n.x, n.y); drawChar(X, p[0] - cam[0], p[1] - cam[1], n.look, n.dir, n.walk ? (Math.floor(n.walk) % 4 === 1 ? 1 : Math.floor(n.walk) % 4 === 3 ? 2 : 0) : 0); } }));
  t.animals.forEach(a => chars.push({ x: a.x, y: a.y, w: .02, d: .02, draw: () => { const p = townIso(a.x, a.y); const s = a.type === 'hen' ? chickenSprite(a.f) : a.type === 'cat' ? catSprite(Math.sin(ENG.t * 2) > 0 ? 1 : 0) : animalSprite(a); X.save(); X.translate(Math.round(p[0] - cam[0]), Math.round(p[1] - cam[1] - (a.fy || 0))); if (a.dir < 0) X.scale(-1, 1); X.drawImage(s, -s.width / 2, -s.height + 2); X.restore(); } }));
  if (!TV.noPlayer) chars.push({ x: ENG.pos.x, y: ENG.pos.y, w: .02, d: .02, me: true, draw: () => { const p = townIso(ENG.pos.x, ENG.pos.y); drawChar(X, p[0] - cam[0], p[1] - cam[1], playerLook(), ENG.dir, ENG.moving ? (Math.floor(ENG.walk) % 4 === 1 ? 1 : Math.floor(ENG.walk) % 4 === 3 ? 2 : 0) : 0); } });
  const vis = o => { const p = townIso(o.x + o.w / 2, o.y + o.d / 2), sx = p[0] - cam[0], sy = p[1] - cam[1], r = (o.w + o.d) * 16 + 40; return o.w > 20 || o.d > 20 || (sx > -r && sx < AW + r && sy > -r && sy < AH + r + 140); };
  const all = drawables.concat(chars).filter(vis);
  const front = (A, B) => A.x >= B.x + B.w - .001 || A.y >= B.y + B.d - .001;
  all.sort((A, B) => { const af = front(A, B), bf = front(B, A); if (af && !bf) return 1; if (bf && !af) return -1; return (A.x + A.w / 2 + A.y + A.d / 2) - (B.x + B.w / 2 + B.y + B.d / 2); });
  all.forEach(o => o.draw());
  // 行き先の印
  if (TV.path && TV.path.length) { const g = TV.path[TV.path.length - 1], p = townIso(g[0], g[1]); X.strokeStyle = 'rgba(255,250,220,.9)'; X.lineWidth = 1; X.beginPath(); X.ellipse(p[0] - cam[0], p[1] - cam[1], 7 + Math.sin(ENG.t * 6), 3.5, 0, 0, 7); X.stroke(); }
  // 鳥・天気
  TV.birds.forEach(b => { X.fillStyle = '#3a2a22'; const y = b.y + Math.sin(b.x / 10) * 3, f = Math.sin(ENG.t * 12 + b.y) > 0 ? 1 : 0; X.fillRect(b.x, y, 1, 1); X.fillRect(b.x - 1, y - f, 1, 1); X.fillRect(b.x + 1, y - f, 1, 1); X.fillRect(b.x - 2, y - f * 2 + (f ? 0 : 1), 1, 1); X.fillRect(b.x + 2, y - f * 2 + (f ? 0 : 1), 1, 1); });
  const sea = seasonOf(); const pc = sea === 'winter' ? '#ffffff' : sea === 'autumn' ? '#d9822b' : '#f7b6cf';
  TV.particles.forEach(q => { X.fillStyle = pc; X.fillRect(q.x | 0, q.y | 0, sea === 'winter' ? 2 : 2, sea === 'winter' ? 2 : 1); });
  lighting(X, t, cam);
}
function lighting(X, t, cam) {
  const tod = timeOfDay();
  if (tod === 0) { X.fillStyle = 'rgba(255,214,160,.13)'; X.fillRect(0, 0, AW, AH); }
  if (tod === 2) {
    X.save(); X.globalCompositeOperation = 'multiply'; X.fillStyle = 'rgb(92,104,168)'; X.fillRect(0, 0, AW, AH); X.restore();
    X.save(); X.globalCompositeOperation = 'lighter';
    (t ? t.lamps : []).forEach(([x, y]) => { const p = townIso(x, y), sx = p[0] - cam[0], sy = p[1] - cam[1] - 34; if (sx < -60 || sx > AW + 60 || sy < -60 || sy > AH + 60) return; const g = X.createRadialGradient(sx, sy, 0, sx, sy, 46); g.addColorStop(0, 'rgba(255,190,90,.55)'); g.addColorStop(1, 'rgba(255,160,60,0)'); X.fillStyle = g; X.fillRect(sx - 46, sy - 46, 92, 92); });
    if (TV.noPlayer) { X.restore(); return; }
    const p = townIso(ENG.pos.x, ENG.pos.y); const g = X.createRadialGradient(p[0] - cam[0], p[1] - cam[1] - 14, 0, p[0] - cam[0], p[1] - cam[1] - 14, 30); g.addColorStop(0, 'rgba(255,200,120,.25)'); g.addColorStop(1, 'rgba(255,200,120,0)'); X.fillStyle = g; X.fillRect(0, 0, AW, AH);
    X.restore();
  }
}
// 高解像度の文字（名札・吹き出し）
function drawTownLabels(M) {
  const t = ENG.town, cam = TV.cam, S = 2;
  const sp = (x, y) => { const p = townIso(x, y); return [(p[0] - cam[0]) * S, (p[1] - cam[1]) * S]; };
  M.textAlign = 'center';
  t.npcs.filter(n => !npcInB(n)).forEach(n => { const [x, y] = sp(n.x, n.y); if (x < -60 || x > 1340 || y < -40 || y > 840) return; const d = D(n.id); if (Math.hypot(n.x - ENG.pos.x, n.y - ENG.pos.y) > 6.5) { M.fillStyle = STANCE[d.stance].color; M.strokeStyle = '#fff8e6'; M.lineWidth = 2; M.beginPath(); M.arc(x, y - 84, 6, 0, 7); M.fill(); M.stroke(); return; } M.font = 'bold 15px "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif'; const w = M.measureText(d.name).width + 18; M.fillStyle = 'rgba(255,250,236,.95)'; M.strokeStyle = '#7a5230'; M.lineWidth = 2; rr(M, x - w / 2, y - 98, w, 24, 12); M.fill(); M.stroke(); M.fillStyle = STANCE[d.stance].color; M.beginPath(); M.arc(x - w / 2 + 10, y - 86, 4, 0, 7); M.fill(); M.fillStyle = '#4a2e18'; M.fillText(d.name, x + 4, y - 80); });
  t.walkers.forEach(w => { if (!w.say || w.sayT <= 0) return; const [x, y] = sp(w.x, w.y); M.font = 'bold 16px "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif'; const tw = M.measureText(w.say).width + 24; M.globalAlpha = Math.min(1, w.sayT * 2); M.fillStyle = '#fffdf6'; M.strokeStyle = '#8a6440'; M.lineWidth = 2; rr(M, x - tw / 2, y - 112, tw, 32, 10); M.fill(); M.stroke(); M.beginPath(); M.moveTo(x - 6, y - 81); M.lineTo(x, y - 72); M.lineTo(x + 6, y - 81); M.fill(); M.stroke(); M.fillStyle = '#fffdf6'; M.fillRect(x - 5, y - 84, 10, 4); M.fillStyle = '#4a2e18'; M.fillText(w.say, x, y - 90); M.globalAlpha = 1; });
  // 名所の札
  t.blds.filter(B => !B.house).forEach(B => { const d = B.door; const [x, y] = sp(d.x + .5, d.y + .5); if (x < -100 || x > 1380 || y < -40 || y > 860) return; const name = B.b.name.replace(/（.*?）/g, ''); M.font = 'bold 15px "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif'; const w = M.measureText(name).width + 34; M.fillStyle = 'rgba(74,46,24,.88)'; rr(M, x - w / 2, y - 6, w, 26, 13); M.fill(); const ic = iconCanvas(B.type === 'inn' ? 'home' : B.type); M.imageSmoothingEnabled = false; M.drawImage(ic, x - w / 2 + 5, y - 3, 20, 20); M.fillStyle = '#fff6dc'; M.textAlign = 'left'; M.fillText(name, x - w / 2 + 28, y + 13); M.textAlign = 'center'; });
}
function rr(M, x, y, w, h, r) { M.beginPath(); M.moveTo(x + r, y); M.arcTo(x + w, y, x + w, y + h, r); M.arcTo(x + w, y + h, x, y + h, r); M.arcTo(x, y + h, x, y, r); M.arcTo(x, y, x + w, y, r); M.closePath(); }
function townClick(ax, ay) {
  const t = ENG.town, wx = ax + TV.cam[0] - t.g.OX, wy = ay + TV.cam[1] - 8;
  // 人
  const hit = t.npcs.filter(n => !npcInB(n)).find(n => { const p = townIso(n.x, n.y); return Math.abs(p[0] - (ax + TV.cam[0])) < 9 && (ay + TV.cam[1]) > p[1] - 34 && (ay + TV.cam[1]) < p[1] + 2; });
  if (hit) { walkTo(hit.x, hit.y + .6, () => openNpc(hit.id)); return; }
  // 建物（前にあるものを優先）
  const bs = t.blds.filter(B => !B.house && B.scr && ax >= B.scr[0] && ax <= B.scr[0] + B.scr[2] && ay >= B.scr[1] && ay <= B.scr[1] + B.scr[3]).sort((a, b) => (b.x + b.y) - (a.x + a.y));
  const gx = (wx / 16 + wy / 8) / 2, gy = (wy / 8 - wx / 16) / 2;
  if (bs.length && tileAt(t, gx, gy) === 'b') { const B = bs[0]; walkTo(B.door.x + .5, B.door.y + .5, () => enterBuilding(B)); return; }
  if (!blockedT(t, gx, gy)) walkTo(gx, gy); else if (bs.length) { const B = bs[0]; walkTo(B.door.x + .5, B.door.y + .5, () => enterBuilding(B)); }
}
function enterBuilding(B) { enterRoom(B); }
function ensureTown() { if (G && G.p.inTown && (!ENG.town || ENG.town.id !== G.p.city || ENG.mode !== 'town')) enterTown(G.p.city); return ENG.town; }
function goToBuilding(id, then) { const t = ensureTown(), B = t.blds.find(B => B.b && B.b.id === id); if (!B) return; if (ENG.inside) { if (ENG.inside.B === B) { if (then) then(); return; } leaveBuilding(); } walkTo(B.door.x + .5, B.door.y + .5, () => { enterBuilding(B); if (then) then(); }); }
function goToNpc(id) {
  const t = ensureTown(), n = t.npcs.find(n => n.id === id); if (!n) return;
  const bid = npcInB(n);
  if (ENG.inside && ENG.inside.B.b.id === bid) return roomGoToNpc(id);
  if (ENG.inside) leaveBuilding();
  if (bid) { const B = t.blds.find(B => B.b && B.b.id === bid); return walkTo(B.door.x + .5, B.door.y + .5, () => { enterBuilding(B); roomGoToNpc(id); }); }
  walkTo(n.x, n.y + .6, () => openNpc(id));
}
function goToGate() { ensureTown(); if (ENG.inside) leaveBuilding(); walkTo(TC, ENG.town.N + TM - 1, null); }
