// ============================================================
// 灯浦市の地図をつくる（種から毎回同じ街ができる）
// 画面にもセーブにも依存しない。tiles[i] = { x, y, kind, d, b, lm, store }
//   kind: road / rail / water / lot / park / field / landmark
// ============================================================
NA.citygen = (function () {
  const cache = {};

  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  function districtOf(x, y) {
    if (x >= 13 && x <= 25 && y >= 13 && y <= 24) return 'station';
    if ((x >= 22 && y <= 17) || (x >= 26 && y <= 24)) return 'downtown';
    if (x <= 21 && y <= 21) return 'residential';
    return 'suburb';
  }

  function pickWeighted(r, table) {
    const tot = table.reduce((a, x) => a + x[1], 0); let v = r() * tot;
    for (const [k, w] of table) { v -= w; if (v <= 0) return k; }
    return table[0][0];
  }

  const USE = {
    downtown: [['tower', 30], ['office', 30], ['mid', 22], ['parking', 6], ['trees', 7], ['apartment', 5]],
    station: [['mid', 40], ['office', 18], ['shop', 18], ['apartment', 12], ['parking', 6], ['trees', 6]],
    residential: [['house', 42], ['apartment', 24], ['shop', 14], ['mid', 6], ['trees', 10], ['parking', 4]],
    suburb: [['house', 36], ['field', 16], ['trees', 14], ['mall', 8], ['warehouse', 8], ['apartment', 10], ['parking', 8]],
  };
  const FLOORS = { tower: [9, 16], office: [5, 9], mid: [3, 6], apartment: [3, 6], shop: [1, 2], house: [1, 2], mall: [2, 2], warehouse: [1, 1], parking: [0, 0], trees: [0, 0], field: [0, 0] };
  const STOREABLE = { tower: 1, office: 1, mid: 1, apartment: 1, shop: 1, mall: 1, warehouse: 1, parking: 1 };

  function build(seed) {
    if (cache[seed]) return cache[seed];
    const D = NA.CITY; const N = D.N; const r = rng(seed);
    const tiles = new Array(N * N);
    const idx = (x, y) => y * N + x;
    const isRoad = (x, y) => x % D.ROAD_EVERY === 3 || y % D.ROAD_EVERY === 3;

    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const t = { i: idx(x, y), x, y, d: districtOf(x, y), kind: 'lot', b: null, lm: 1, store: false };
      if (x + y >= D.BAY) t.kind = 'water';
      else if (y === D.RAIL_Y) t.kind = 'rail';
      else if (isRoad(x, y)) t.kind = 'road';
      tiles[t.i] = t;
    }
    // 名所
    const landmarks = D.LANDMARKS.map(L => ({ ...L, tiles: [] }));
    for (const L of landmarks) {
      for (let y = L.y; y < L.y + L.d; y++) for (let x = L.x; x < L.x + L.w; x++) {
        const t = tiles[idx(x, y)]; t.kind = L.kind === 'park' ? 'park' : 'landmark'; t.lid = L.id; L.tiles.push(t.i);
      }
      L.anchor = idx(L.x + L.w - 1, L.y + L.d - 1); // いちばん手前のマスで描く
    }
    // 名所のまわりの小さな広場
    for (const id of ['tower', 'museum']) {
      const L = landmarks.find(l => l.id === id);
      for (let y = L.y - 1; y <= L.y + L.d; y++) for (let x = L.x - 1; x <= L.x + L.w; x++) {
        const t = tiles[idx(x, y)]; if (t && t.kind === 'lot') { t.kind = 'park'; t.plaza = true; }
      }
    }
    // 区画の建物
    const station = { x: 18, y: 17 };
    for (const t of tiles) {
      if (t.kind !== 'lot') continue;
      let use;
      if (t.x + t.y >= D.SHORE) use = pickWeighted(r, [['warehouse', 5], ['trees', 2], ['mid', 2], ['parking', 1]]);
      else if (t.d === 'suburb' && t.y >= 34 && t.x <= 14) use = pickWeighted(r, [['field', 6], ['house', 2], ['trees', 2]]);
      else use = pickWeighted(r, USE[t.d]);
      if (use === 'field') { t.kind = 'field'; continue; }
      if (use === 'trees') { t.kind = 'park'; continue; }
      const [a, b] = FLOORS[use];
      t.b = { type: use, floors: a + Math.floor(r() * (b - a + 1)), pal: Math.floor(r() * 6), v: Math.floor(r() * 4) };
      t.store = !!STOREABLE[use];
      // 人通り：道路に面しているほど、駅に近いほど良い
      let adj = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = tiles[idx(Math.min(N - 1, Math.max(0, t.x + dx)), Math.min(N - 1, Math.max(0, t.y + dy)))]; if (n.kind === 'road') adj++; }
      const dist = Math.hypot(t.x - station.x, t.y - station.y);
      t.lm = Math.min(1.3, Math.round((0.86 + adj * 0.06 + (dist < 6 ? 0.08 : dist < 10 ? 0.03 : 0) + r() * 0.08) * 100) / 100);
    }
    // 商店街のアーケード沿いは店にする
    for (const t of tiles) if (t.kind === 'lot' && t.b && t.y === 11 && t.x >= 10 && t.x <= 13) { t.b.type = 'shop'; t.b.floors = 2; t.store = true; }

    const byDistrict = {}; const byType = {};
    for (const t of tiles) {
      if (t.kind !== 'lot' || !t.b) continue;
      if (t.store) (byDistrict[t.d] = byDistrict[t.d] || []).push(t.i);
      (byType[t.b.type] = byType[t.b.type] || []).push(t.i);
    }
    const farmLots = tiles.filter(t => t.d === 'suburb' && (t.kind === 'field' || (t.kind === 'lot' && t.b && (t.b.type === 'warehouse' || t.b.type === 'parking')))).map(t => t.i);
    const city = { seed, N, tiles, landmarks, storeLots: byDistrict, lotsByType: byType, farmLots, idx };
    cache[seed] = city;
    return city;
  }

  return { build, rng, districtOf };
})();
