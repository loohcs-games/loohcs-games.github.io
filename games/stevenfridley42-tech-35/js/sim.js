'use strict';
let G = null;
const SAVE_KEY = 'nile-pyramid-save-v2';

// ===== 暦 =====
function doyOf(d = G.day) { return d % YEAR_DAYS; }
function yearOf(d = G.day) { return Math.floor(d / YEAR_DAYS) + 1; }
function monthOf(d = G.day) { return Math.floor(doyOf(d) / MONTH_DAYS); }
function seasonOf(d = G.day) { return Math.floor(monthOf(d) / 4); }
function dateText() { return `クフ王 治世${yearOf()}年 ${MONTH_NAMES[monthOf()]} ${doyOf() % MONTH_DAYS + 1}日`; }
function floodShape(doy) {
  if (doy < 45) return smooth(doy / 45);
  if (doy < 95) return 1;
  if (doy < 135) return 1 - smooth((doy - 95) / 40);
  return 0;
}

// ===== ログ =====
function log(text, kind = 'info') {
  G.log.push({ day: G.day, text, kind });
  if (G.log.length > 200) G.log.shift();
  if (typeof UI !== 'undefined' && UI.onLog) UI.onLog(text, kind);
}

// ===== 置ける場所 =====
function buildOcc() {
  G.occ = new Int32Array(MAP_W * MAP_H);
  for (const b of G.bld) { const d = B[b.t]; for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) G.occ[(b.y + j) * MAP_W + b.x + i] = b.id; }
}
function tileOK(type, u, v) {
  const t = terrainAt(u, v); if (t < 0) return false;
  if (G.occ[v * MAP_W + u]) return false;
  if (inReserve(u, v)) return false;
  const z = B[type].zone;
  if (z === 'land') return t === T.DESERT || t === T.PLATEAU;
  if (z === 'flood') return t === T.FLOOD;
  if (z === 'bedrock') return t === T.BEDROCK;
  if (z === 'shore') return t === T.DESERT || t === T.FLOOD || t === T.PLATEAU;
  return false;
}
function canPlace(type, u, v, free = false) {
  const d = B[type]; let e0 = null;
  for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) {
    if (!tileOK(type, u + i, v + j)) return { ok: false, why: zoneWhy(type) };
    const e = elevAt(u + i, v + j); if (e0 === null) e0 = e; else if (e !== e0) return { ok: false, why: '崖をまたいで建てられません' };
  }
  if (d.zone === 'shore') {
    let water = false;
    for (let j = -1; j <= d.h; j++) for (let i = -1; i <= d.w; i++) {
      if (i >= 0 && i < d.w && j >= 0 && j < d.h) continue;
      const t = terrainAt(u + i, v + j); if (t === T.RIVER || t === T.CANAL) water = true;
    }
    if (!water) return { ok: false, why: '川か運河に接していないといけません' };
  }
  if (!free) for (const k in d.cost) if ((G.res[k] || 0) < d.cost[k]) return { ok: false, why: `${RES[k].name}が足りません（${d.cost[k]}必要）` };
  return { ok: true };
}
function zoneWhy(type) {
  const z = B[type].zone;
  return z === 'flood' ? '氾濫原（黒い土）にしか作れません' : z === 'bedrock' ? '台地の石灰岩の岩盤（白っぽい所）にしか作れません' : z === 'shore' ? '水辺にしか作れません' : '砂漠か台地の空き地に建ててください（氾濫原・工事区域は不可）';
}
function placeBuilding(type, u, v, opt = {}) {
  const d = B[type];
  if (!opt.free) for (const k in d.cost) G.res[k] -= d.cost[k];
  const b = { id: G.nextId++, t: type, x: u, y: v, built: opt.built ? 1 : 0, w: 0, want: d.jobs || 0, vr: Math.floor(Math.random() * 12), d: {} };
  if (type === 'field') b.d = { water: 0, sow: 0, grow: 0, harv: 0, tend: 0, tendN: 0, mud: false, stub: false };
  G.bld.push(b);
  for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) G.occ[(v + j) * MAP_W + u + i] = b.id;
  G.deco = G.deco.filter(o => !(o.x >= u && o.x < u + d.w && o.y >= v && o.y < v + d.h));
  return b;
}
function removeBuilding(b) {
  const d = B[b.t];
  for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) G.occ[(b.y + j) * MAP_W + b.x + i] = 0;
  G.bld = G.bld.filter(x => x !== b);
  // 材料の半分は戻る
  for (const k in d.cost) G.res[k] += Math.floor(d.cost[k] * (b.built >= 1 ? 0.3 : 0.8));
}
function findSpot(type, u, v) {
  for (let r = 0; r < 12; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
    if (canPlace(type, u + i, v + j, true).ok) return [u + i, v + j];
  }
  return null;
}

// ===== 新しいゲーム =====
function newGame() {
  G = {
    day: 0, speed: 1,
    res: { grain: 7000, bread: 1500, beer: 1500, fish: 300, bricks: 700, copper: 90, tools: 140, wood: 90, sledges: 8, stone: 0, casing: 0, granite: 0 },
    site: { stone: 0, casing: 0, granite: 0 },
    pop: 180, popF: 180, conscripts: 0, morale: 62, health: 82,
    bld: [], nextId: 1, deco: genDeco(),
    pyr: { phase: 'survey', survey: 0, layer: 0, core: 0, casing: 0, granitePl: 0, ramp: 0, rampWork: 0, cap: 0, polish: 0,
      crew: { haul: 160, set: 60, ramp: 40 }, assigned: { haul: 0, set: 0, ramp: 0 } },
    flood: { q: 1, level: 0, name: '' },
    orders: [], auto: { copper: false, wood: false, casing: false, granite: false },
    prio: ['food', 'build', 'craft', 'care', 'pyramid'],
    rest: true, log: [], tut: 0, jobs: {}, avg: {}, today: {}, acc: { inj: 0, death: 0, born: 0 }, deathPen: 0,
    stats: { harvest: 0, blocks: 0, deaths: 0 },
  };
  buildOcc();
  const put = (t, u, v) => { const s = findSpot(t, u, v); if (s) placeBuilding(t, s[0], s[1], { free: true, built: true }); };
  // 村
  for (const [u, v] of [[27, 16], [30, 16], [33, 16], [27, 19], [30, 19], [33, 19], [27, 22], [30, 22], [33, 22]]) put('house', u, v);
  put('granary', 36, 16); put('bakery', 36, 20); put('brewery', 36, 23);
  put('brickworks', 31, 26); put('harbor', 31, 34);
  put('palms', 26, 25); put('palms', 38, 26); put('palms', 25, 14);
  // 畑
  for (const [u, v] of [[42, 14], [45, 14], [48, 14], [51, 14], [42, 18], [45, 18], [48, 18], [51, 18], [43, 22], [46, 22], [49, 22], [52, 22]]) put('field', u, v);
  const rs = Math.floor(riverStart(27.5)); put('fisher', rs - 2, 27);
  newYear(); evInit(); villInit();
  log('クフ王が即位なさった。ギザの台地に王の「永遠の家」を築く大事業が始まる。', 'big');
}

// ===== 年のはじめ =====
function newYear() {
  const r = Math.random();
  const q = r < 0.18 ? 0.58 + Math.random() * 0.12 : r < 0.84 ? 0.9 + Math.random() * 0.12 : 1.1 + Math.random() * 0.08;
  G.flood.q = q;
  G.flood.name = q < 0.75 ? '低い（不作のおそれ）' : q < 1.05 ? 'ちょうどよい' : '高すぎる（低い所の建物が危ない）';
  for (const b of G.bld) if (b.t === 'field') { const d = b.d; d.loss = 0; d.stub = d.harv > 0.2; d.water = 0; d.sow = 0; d.grow = 0; d.harv = 0; d.tend = 0; d.tendN = 0; d.mud = false; }
  if (G.day > 0) log(`新しい年。ナイロメーターの目盛りによると、今年の増水は「${G.flood.name}」`, q < 0.75 || q > 1.05 ? 'warn' : 'info');
  else log(`ナイロメーターの目盛り：今年の増水は「${G.flood.name}」`);
}

// ===== 仕事の割り振り =====
function fieldSlots(b, doy) {
  const d = b.d; if (fieldFlooded(b)) return 0;
  if (d.grow >= 1 && d.harv < 1) return 10;
  if (d.sow > 0 && d.grow < 1) return d.sow < 1 && doy < 215 ? 10 : 2;
  if (doy >= 95 && doy < 215 && d.sow < 1) return 10;
  return 0;
}
function fieldFlooded(b) { return lowness(b.x + 1, b.y + 1) < G.flood.level; }
function demandOf(b, doy) {
  if (b.built < 1) return 0;
  const d = B[b.t]; if (!d.jobs) return 0;
  let n = b.t === 'field' ? fieldSlots(b, doy) : d.jobs;
  return Math.min(n, b.want);
}
function catOf(b) { return b.built < 1 ? 'build' : B[b.t].cat; }
function assignJobs() {
  const doy = doyOf();
  const cats = {}; for (const c of CAT_ORDER) cats[c] = { need: 0, got: 0, list: [] };
  for (const b of G.bld) {
    b.w = 0;
    if (b.built < 1) { cats.build.need += 10; cats.build.list.push({ b, n: 10 }); continue; }
    const n = demandOf(b, doy); const c = B[b.t].cat;
    if (n > 0 && c) { cats[c].need += n; cats[c].list.push({ b, n }); }
  }
  const p = G.pyr, cr = p.crew;
  const crewList = [{ k: 'haul', n: cr.haul }, { k: 'set', n: cr.set }, { k: 'ramp', n: cr.ramp }];
  if (p.phase === 'done') crewList.forEach(c => c.n = 0);
  for (const c of crewList) cats.pyramid.need += c.n;
  p.assigned = { haul: 0, set: 0, ramp: 0 };
  const give = (cat, avail) => {
    const C = cats[cat], rem = C.need - C.got; if (rem <= 0 || avail <= 0) return 0;
    const g = Math.min(rem, avail), f = g / rem;
    for (const it of C.list) { const left = it.n - it.b.w; const x = Math.round(left * f); it.b.w += x; }
    if (cat === 'pyramid') for (const c of crewList) { const left = c.n - p.assigned[c.k]; p.assigned[c.k] += Math.round(left * f); }
    C.got += g; return g;
  };
  let cons = G.conscripts;
  cons -= give('pyramid', cons);
  G.idleCons = Math.max(0, cons);
  let avail = Math.floor(G.pop * 0.6);
  G.workforce = avail;
  for (const c of G.prio) avail -= give(c, avail);
  G.idle = Math.max(0, avail);
  for (const c of CAT_ORDER) G.jobs[c] = { need: cats[c].need, got: cats[c].got };
}

// ===== 1日すすめる =====
function eff() {
  return (0.55 + 0.45 * G.morale / 100) * (0.6 + 0.4 * G.health / 100) * (G.rest ? 0.92 : 1);
}
function storeCap() { return 5000 + (perk('store') ? 4000 : 0) + G.bld.filter(b => b.t === 'granary' && b.built >= 1).length * B.granary.store; }
function housing() { return G.bld.filter(b => b.t === 'house' && b.built >= 1).length * B.house.housing; }
function campCap() { return G.bld.filter(b => b.t === 'barracks' && b.built >= 1).length * B.barracks.camp; }
function simDay() {
  const doy = doyOf(), season = seasonOf();
  if (doy === 0 && G.day > 0) newYear();
  G.flood.level = floodShape(doy) * G.flood.q;
  const T0 = G.today = { grain: 0, bread: 0, beer: 0, fish: 0, bricks: 0, tools: 0, sledges: 0, stone: 0, hauled: 0, placed: 0, ramp: 0, grainUse: 0, haulCap: 0, setCap: 0 };
  // 賦役
  if (doy === 8) {
    const levy = Math.round(Math.min(8000, 500 + 250 * (yearOf() - 1) + 40 * G.pyr.layer) * (0.6 + G.trust / 150)), cap = campCap();
    const n = Math.min(levy, cap);
    if (n > 0) { G.conscripts = n; G.res.grain += n * 8; log(`賦役の労働者${n}人が国中から到着。彼らの穀物${n * 8}袋も届いた。`, 'big'); }
    if (cap < levy) G.levyShort = levy - n;
    if (cap < levy) log(`宿舎が足りず、${levy - n}人を村へ帰した（宿舎1つで150人）。`, 'warn');
  }
  if (doy === 125 && G.conscripts > 0) { log(`水が引き、賦役の労働者${G.conscripts}人が自分の畑へ帰っていった。`); G.conscripts = 0; }
  // 王の倉からの配給
  if (doy % MONTH_DAYS === 15) { G.res.grain += Math.round(500 * trustMul()); G.res.copper += Math.round(6 * trustMul()); }
  // 高すぎる増水
  if (doy === 60 && G.flood.q > 1.05) {
    let hit = 0;
    for (const b of G.bld) { if (b.t === 'field' || B[b.t].decor) continue; const d = B[b.t]; const cu = b.x + d.w / 2, cv = b.y + d.h / 2; if (elevAt(b.x, b.y) === 0 && cu > floodEdgeU(cv, G.flood.level) - 0.5 && b.built >= 1) { b.built = 0.5; hit++; } }
    if (hit) log(`高すぎる増水で、低い所の建物${hit}つが傷んだ。直しの工事が必要だ。`, 'warn');
  }
  assignJobs();
  const E = eff(), heat = season === 2 ? 0.92 : 1;
  const consumers = G.pop + G.conscripts;
  // 建設
  for (const b of G.bld) if (b.built < 1 && b.w > 0) { b.built = Math.min(1, b.built + b.w / 10 / B[b.t].days * E); if (b.built >= 1) log(`${B[b.t].name}ができあがった。`); }
  // 畑
  for (const b of G.bld) if (b.t === 'field' && b.built >= 1) {
    const d = b.d;
    if (fieldFlooded(b)) { d.water = 1; d.mud = true; d.stub = false; continue; }
    if (d.grow >= 1 && d.harv < 1) {
      const dh = Math.min(1 - d.harv, b.w * 0.005 * E);
      const pot = 1500 * (d.water ? Math.min(1.06, 0.9 + G.flood.q * 0.12) : 0.15) * Math.min(1, d.sow) * (0.8 + 0.2 * (d.tendN ? d.tend / d.tendN : 0)) * (1 - (d.loss || 0)) * (perk('field') ? 1.08 : 1);
      const got = pot * dh; d.harv += dh; G.res.grain += got; T0.grain += got; G.stats.harvest += got;
      if (doy >= 355 && d.harv < 1) d.harv = 1;
    } else if (d.sow > 0) {
      if (d.sow < 1 && doy < 215) d.sow = Math.min(1, d.sow + b.w * 0.0045 * E);
      d.grow = Math.min(1, d.grow + 1 / 105); d.tend += Math.min(1, b.w / 2); d.tendN++;
    } else if (doy >= 95 && doy < 215 && b.w > 0) { d.sow = Math.min(1, b.w * 0.0045 * E); }
  }
  // 漁・パン・ビール
  const target = consumers * 40, fM = evMul('food') * (perk('food') ? 1.1 : 1), qM = evMul('quarry') * (perk('quarry') ? 1.12 : 1);
  for (const b of G.bld) {
    if (b.built < 1 || !b.w) continue;
    switch (b.t) {
      case 'fisher': { const f = b.w * 22 * E * (season === 0 ? 1.3 : 1); G.res.fish += f; T0.fish += f; break; }
      case 'bakery': { const m = Math.max(0, Math.min(b.w * 60 * E * fM, G.res.grain * 20, target - G.res.bread)); G.res.bread += m; G.res.grain -= m / 20; T0.bread += m; T0.grainUse += m / 20; break; }
      case 'brewery': { const m = Math.max(0, Math.min(b.w * 60 * E * fM, G.res.grain * 20, target - G.res.beer)); G.res.beer += m; G.res.grain -= m / 20; T0.beer += m; T0.grainUse += m / 20; break; }
      case 'brickworks': { const m = b.w * 1.2 * E * (perk('bricks') ? 1.15 : 1); G.res.bricks += m; T0.bricks += m; break; }
      case 'coppersmith': { const m = Math.max(0, Math.min(b.w * 0.8 * E, G.res.copper)); G.res.tools += m; G.res.copper -= m; T0.tools += m; break; }
      case 'carpentry': { const m = Math.max(0, Math.min(b.w * 0.03 * E, G.res.wood / 8)); G.res.sledges += m; G.res.wood -= m * 8; T0.sledges += m; break; }
      case 'quarry': {
        if (G.res.stone > 6000 * G.bld.filter(x => x.t === 'quarry').length) break;
        const tf = G.res.tools > 0.5 ? 1 : 0.3;
        const m = b.w * 0.25 * E * tf * heat * qM; G.res.stone += m; T0.stone += m; G.res.tools = Math.max(0, G.res.tools - b.w * 0.004); break;
      }
    }
  }
  pyramidDay(E * heat * evMul('pyr'), T0);
  // 港の注文
  const hw = G.bld.filter(b => b.t === 'harbor' && b.built >= 1).reduce((s, b) => s + b.w, 0), hj = G.bld.filter(b => b.t === 'harbor' && b.built >= 1).length * B.harbor.jobs;
  const hf = hj ? (hw / hj >= 0.5 ? 1 : 0.5) : 0.3;
  for (const o of G.orders) { o.left -= hf; if (o.left <= 0) { G.res[o.k] += o.amount; log(`船が着いた：${ORDERS[o.k].name} ${o.amount}${RES[o.k].unit}`, 'good'); if (typeof LIFE !== 'undefined') LIFE.arrive(o.k); } }
  G.orders = G.orders.filter(o => o.left > 0);
  autoOrders();
  // 食べる
  const fishUse = Math.min(G.res.fish, consumers * 0.3), breadUse = Math.min(G.res.bread, consumers - fishUse);
  const foodR = consumers ? (fishUse + breadUse) / consumers : 1, beerUse = Math.min(G.res.beer, consumers), beerR = consumers ? beerUse / consumers : 1;
  G.res.fish -= fishUse; G.res.bread -= breadUse; G.res.beer -= beerUse;
  G.res.fish *= 0.995; // 少しずつ傷む
  G.food = { food: foodR, beer: beerR, fish: fishUse };
  // 倉
  const cap = storeCap();
  if (G.res.grain > cap) { const lost = G.res.grain - cap; G.res.grain = cap; if (doy % 30 === 0) log(`倉が足りず、穀物${Math.round(lost)}袋があふれて傷んだ。穀物倉を建てよう。`, 'warn'); }
  // 士気
  const house = housing(), camp = campCap();
  const shrineCap = G.bld.filter(b => b.t === 'shrine' && b.built >= 1 && b.w > 0).length * 500;
  const palms = G.bld.filter(b => b.t === 'palms' && b.built >= 1).length;
  const physCap = G.bld.filter(b => b.t === 'physician' && b.built >= 1).reduce((s, b) => s + b.w, 0) * 140;
  const cover = consumers ? Math.min(1, physCap / consumers) : 1;
  const crowd = house ? Math.max(0, (G.pop - house) / house) : 1;
  const pyrShare = G.workforce ? (G.jobs.pyramid ? G.jobs.pyramid.got - Math.min(G.jobs.pyramid.got, G.conscripts) : 0) / G.workforce : 0;
  const M = G.moraleParts = {
    base: 42, beer: Math.round(20 * beerR), food: Math.round(foodR >= 1 ? 8 : -35 * (1 - foodR)), fish: fishUse > consumers * 0.05 ? 4 : 0,
    shrine: Math.round(10 * Math.min(1, consumers ? shrineCap / consumers : 0)), palms: Math.min(6, palms), rest: G.rest ? 6 : -5,
    crowd: -Math.round(18 * Math.min(1, crowd * 3)), camp: G.conscripts > camp ? -8 : 0, work: pyrShare > 0.55 ? -Math.round((pyrShare - 0.55) * 40) : 0,
    grief: -Math.round(G.deathPen), ev: Math.round(evSum('morale')), vill: perk('grief') ? 3 : 0,
  };
  let mt = 0; for (const k in M) mt += M[k];
  G.morale += (clamp(mt, 0, 100) - G.morale) * 0.05;
  const ht = clamp(86 + 12 * cover - 50 * (1 - foodR) - 12 * Math.min(1, crowd * 3) - (season === 2 ? 3 : 0) + evSum('health') + (perk('heal') ? 4 : 0), 0, 100);
  G.health += (ht - G.health) * 0.04;
  G.deathPen *= perk('grief') ? 0.94 : 0.97;
  // けがと死
  const risky = G.bld.filter(b => b.t === 'quarry').reduce((s, b) => s + b.w, 0) + G.pyr.assigned.haul + G.pyr.assigned.set + G.pyr.assigned.ramp;
  G.acc.inj += risky * 0.0003 * (1.5 - cover * 0.8) * (perk('haul') ? 0.7 : 1);
  if (G.acc.inj >= 1) {
    const n = Math.floor(G.acc.inj); G.acc.inj -= n;
    G.acc.death += n * (0.14 - cover * 0.1);
    if (Math.random() < 0.08) log(n > 1 ? `工事現場で${n}人がけがをした。` : '石を引くソリの下敷きになりかけ、ひとりが足を折った。', 'warn');
  }
  if (G.acc.death >= 1) {
    G.acc.death -= 1; G.stats.deaths++; G.deathPen = Math.min(12, G.deathPen + 3);
    if (G.conscripts > 0 && Math.random() < G.conscripts / consumers) G.conscripts--; else { G.pop--; G.popF--; }
    log(['石切り場で崩れた岩の下敷きになり、ひとりが亡くなった。', '傾斜路から石が滑り落ち、ひとりが亡くなった。', '工事の事故でひとりが亡くなった。台地の墓地に葬られた。'][Math.floor(Math.random() * 3)], 'bad');
  }
  // 人口
  let dp = 0;
  if (foodR > 0.92 && G.health > 50 && G.pop < house) dp += G.pop * 0.00035 * (G.morale / 70);
  if (G.morale > 50 && foodR > 0.97 && G.pop < house) dp += Math.min((house - G.pop) * 0.03, 6) * (G.morale - 50) / 30;
  if (foodR < 0.7 || G.morale < 25) dp -= G.pop * 0.004;
  if (G.health < 40) dp -= G.pop * 0.002;
  if (G.pop > house * 1.15) dp -= (G.pop - house * 1.15) * 0.01;
  G.popF = Math.max(20, G.popF + dp);
  const np = Math.floor(G.popF);
  if (np < G.pop && foodR < 0.7 && doy % 15 === 0) log('食べ物が足りず、村を出ていく家族がいる。', 'bad');
  G.pop = np;
  if (G.conscripts > 0 && foodR < 0.6) { const gone = Math.ceil(G.conscripts * 0.02); G.conscripts -= gone; if (doy % 10 === 0) log(`パンが足りず、賦役の労働者が逃げ出している。`, 'bad'); }
  // 平均
  for (const k in T0) G.avg[k] = G.avg[k] === undefined ? T0[k] : G.avg[k] * 0.85 + T0[k] * 0.15;
  G.avg.cons = consumers;
  evDay();
  G.day++;
  if (doy === 95) log('水が引きはじめた。黒い泥が残った畑から順に、種まきを始めよう。');
  if (doy === 240) log('シェムウ（収穫期）。麦が実った畑から刈り入れだ。');
  if (G.day % 30 === 0) save();
}

// ===== ピラミッドの1日 =====
function rampLenTiles() { return G.pyr.ramp * LH * RAMP.slope; }
function pyramidDay(E, T0) {
  const p = G.pyr, a = p.assigned;
  if (p.phase === 'survey') {
    p.survey += (a.haul + a.set + a.ramp) * E;
    if (p.survey >= SURVEY_WORK) { p.phase = 'build'; log('測量と整地が終わった。星で真北を測り、岩盤は水平に削られた。いよいよ1段目の石を積む！', 'big'); }
    return;
  }
  if (p.phase === 'build') {
    const L = LAYER[p.layer];
    // 運搬
    const used = Math.min(Math.floor(G.res.sledges), Math.floor(a.haul / 20));
    const trips = 9 / (1 + (rampLenTiles() + 4) / 6);
    let cap = used * trips * E * (perk('haul') ? 1.1 : 1); T0.haulCap = cap;
    G.res.sledges = Math.max(0, G.res.sledges - used * 0.0015);
    const next = LAYER[p.layer + 1] || L;
    const need = {
      stone: Math.max(0, L.core - p.core + next.core * 0.15 - G.site.stone),
      casing: Math.max(0, L.casing - p.casing + next.casing * 0.15 - G.site.casing),
      granite: Math.max(0, L.granite - p.granitePl + (next.granite ? 10 : 0) - G.site.granite) * 6,
    };
    for (let pass = 0; pass < 2 && cap > 0.01; pass++) {
      const tot = need.stone + need.casing + need.granite; if (tot <= 0) break;
      for (const k of ['granite', 'casing', 'stone']) {
        if (need[k] <= 0) continue;
        const share = cap * need[k] / tot, perUnit = k === 'granite' ? 6 : 1;
        const n = Math.min(share / perUnit, G.res[k], need[k] / perUnit);
        G.res[k] -= n; G.site[k] += n; need[k] -= n * perUnit; T0.hauled += n * perUnit; cap -= n * perUnit;
      }
    }
    // 積み上げ（傾斜路が届いている段だけ）
    if (p.ramp >= p.layer) {
      let sc = a.set * 0.5 * E; T0.setCap = sc;
      const fC = p.core / L.core, fS = p.casing / L.casing;
      if (L.granite && p.granitePl < L.granite) { const n = Math.min(G.site.granite, L.granite - p.granitePl, sc / 20); p.granitePl += n; G.site.granite -= n; sc -= n * 20; }
      const order = fS < fC ? ['casing', 'stone'] : ['stone', 'casing'];
      for (const k of order) {
        const want = k === 'stone' ? L.core - p.core : L.casing - p.casing, per = k === 'casing' ? 2 : 1;
        const n = Math.max(0, Math.min(G.site[k], want, sc * (k === order[0] ? 0.7 : 1) / per));
        if (k === 'stone') p.core += n; else p.casing += n;
        G.site[k] -= n; sc -= n * per; T0.placed += n; G.stats.blocks += n;
      }
      const rest = Math.max(0, sc);
      if (rest > 0) for (const k of ['stone', 'casing']) {
        const want = k === 'stone' ? L.core - p.core : L.casing - p.casing, per = k === 'casing' ? 2 : 1;
        const n = Math.max(0, Math.min(G.site[k], want, rest / per)); if (k === 'stone') p.core += n; else p.casing += n; G.site[k] -= n; T0.placed += n; G.stats.blocks += n;
      }
    }
    // 傾斜路
    if (p.ramp < Math.min(PYR.layers, p.layer + 2)) {
      const R = LAYER[p.ramp];
      const work = a.ramp * E, bricksNeed = work / R.ramp * R.rampBricks;
      const f = bricksNeed > 0 ? Math.min(1, G.res.bricks / bricksNeed) : 0;
      p.rampWork += work * f; G.res.bricks -= bricksNeed * f; T0.ramp = work * f;
      if (p.rampWork >= R.ramp) { p.rampWork = 0; p.ramp++; if (p.ramp > 1 && p.ramp % 4 === 0) log(`傾斜路が${p.ramp}段目の高さまで延びた。`); }
    }
    if (p.core >= L.core - 0.5 && p.casing >= L.casing - 0.5 && p.granitePl >= L.granite - 0.01) {
      p.layer++; p.core = 0; p.casing = 0; p.granitePl = 0;
      G.morale = Math.min(100, G.morale + 2); G.res.grain += 1200; addTrust(2);
      log(`第${p.layer}段が積み上がった！（全${PYR.layers}段）王から褒美の穀物1200袋が届いた。` + (LAYER_NOTE[p.layer] ? ' 次は' + LAYER_NOTE[p.layer] : ''), 'big');
      if (p.layer >= PYR.layers) { p.phase = 'cap'; log('すべての段が積み上がった！ 最後に金で覆った頂上石（ピラミディオン）を据える。', 'big'); }
    }
    return;
  }
  if (p.phase === 'cap') {
    p.cap += a.set * E;
    if (p.cap >= CAP_WORK) { p.phase = 'polish'; G.morale = Math.min(100, G.morale + 12); log('黄金の頂上石が据えられた！ 太陽の光を浴びて輝いている。あとは上から化粧石を磨き、傾斜路を取りこわす。', 'big'); }
    return;
  }
  if (p.phase === 'polish') {
    p.polish += (a.set + a.ramp) * E;
    if (p.polish >= POLISH_WORK) { p.phase = 'done'; G.morale = 100; log('大ピラミッドが完成した！ 白く輝く王の永遠の家が、ギザの台地にそびえ立つ。', 'big'); if (typeof UI !== 'undefined') UI.finished(); }
  }
}

// ===== 港 =====
function harborCount() { return G.bld.filter(b => b.t === 'harbor' && b.built >= 1).length; }
function placeOrder(k, quiet) {
  const o = ORDERS[k];
  if (!harborCount()) { if (!quiet) log('港がないと注文できない。', 'warn'); return false; }
  if (G.orders.length >= harborCount() * 3) { if (!quiet) log('港がいっぱい。船が着くのを待とう（港1つで3隻まで）。', 'warn'); return false; }
  if (G.res.grain < o.cost) { if (!quiet) log('支払う穀物が足りない。', 'warn'); return false; }
  G.res.grain -= o.cost;
  const days = seasonOf() === 0 ? o.flood : o.days;
  G.orders.push({ k, amount: o.amount, left: days, total: days });
  if (!quiet) log(`${o.name}を注文した（穀物${o.cost}袋、約${days}日）。`);
  return true;
}
function autoOrders() {
  if (G.day % 5) return;
  const p = G.pyr, L = LAYER[Math.min(p.layer, PYR.layers - 1)];
  const low = { copper: G.res.copper < 60, wood: G.res.wood < 40, casing: G.res.casing + G.site.casing < L.casing * 0.5, granite: p.layer >= 9 && p.layer <= 14 && G.res.granite + G.site.granite < 40 };
  for (const k in G.auto) {
    if (!G.auto[k] || !low[k]) continue;
    if (G.orders.some(o => o.k === k)) continue;
    if (G.res.grain < ORDERS[k].cost * 2) continue;
    placeOrder(k, true);
  }
}

// ===== セーブ =====
function save() {
  try { const s = Object.assign({}, G); delete s.occ; localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { }
}
function load() {
  try { const s = localStorage.getItem(SAVE_KEY); if (!s) return false; G = JSON.parse(s); buildOcc(); evInit(); villInit(); return true; } catch (e) { return false; }
}
