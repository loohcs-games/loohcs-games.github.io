// ===== 人口の上限と開発度、本拠地からの遠さ =====
// 地域ごとに「開発度」（0〜1）を持つ。開発度は持ち主の国の技術（techs.js の dev の合計）に、ゆっくり近づく。
//   上限 ＝ cap0 ×（史実の2026年の人口 × capModernMult ÷ cap0）^（開発度÷devFull、最大1）×（1 ＋ 農業レベル × farmBonus）×（1 ＋ 方針）
// 征服しても上限はすぐには変わらない（その地域の人口が加わるだけ）。征服した国の技術は、何十年もかけて伝わる。
var RK = window.RK = window.RK || {};

// 国の技術による開発度（持っている技術の dev の合計、最大1）
RK.devOf = function (s, nid) {
  if (!nid || !s.nations[nid]) return 0;
  return Math.min(1, s.nations[nid].techs.reduce(function (a, t) { var d = RK.techDef(t); return a + ((d && d.dev) || 0); }, 0));
};
// 世界でいちばん進んだ国の開発度
RK.worldDev = function (s) {
  var m = 0;
  RK.DATA.nations.forEach(function (n) { if (RK.alive(s, n.id)) m = Math.max(m, RK.devOf(s, n.id)); });
  return m;
};
// 史実の2026年の人口（上限の目安）
function realPop(rid) {
  var R = RK.DATA.real2026 && RK.DATA.real2026.regions[rid];
  return R ? R.pop : RK.regionDef(rid).cap0 * 10;
}
// 地域の人口の上限（万人）。dev を渡すと、その開発度のときの上限
RK.regionCap = function (s, rid, dev) {
  var C = RK.DATA.config, rd = RK.regionDef(rid), r = s.regions[rid];
  var d = Math.min(1, (dev != null ? dev : (r.dev || 0)) / C.devFull), c0 = rd.cap0 || 100, top = Math.max(c0, realPop(rid) * C.capModernMult);
  return c0 * Math.pow(top / c0, d) * (1 + C.farmBonus * r.farm) * (1 + RK.polMod(s, r.owner, 'cap') + RK.bldFx(r, 'cap')) * (RK.climateMult ? RK.climateMult(s, rid) : 1);   // 気候（小氷期など）
};
// 開発度を1刻み（f＝年数÷25）すすめる
RK.stepDev = function (s, f, wd) {
  var C = RK.DATA.config;
  RK.DATA.regions.forEach(function (rd) {
    var r = s.regions[rd.id], own = r.owner ? RK.devOf(s, r.owner) : 0, d = r.dev || 0;
    if (own > d) d += (own - d) * (1 - Math.pow(1 - C.devSpeed, f));                 // 持ち主の技術が伝わる
    var w = wd * C.devDiffuse;
    if (w > d) d += (w - d) * (1 - Math.pow(1 - C.devDiffuseSpeed, f));              // 世界から少しずつ広まる
    r.dev = d;
  });
};
// 人口の増えやすさ（25年あたり）
RK.growthOf = function (s, rid) {
  var C = RK.DATA.config;
  return C.growthRate + C.growthDev * Math.max(0, (s.regions[rid].dev || 0) - 0.2) / 0.8;
};
// 新しいゲーム・古いセーブ：開発度の最初の値
RK.initDev = function (s) {
  var wd = RK.worldDev(s);
  RK.DATA.regions.forEach(function (rd) {
    var r = s.regions[rd.id];
    if (r.dev == null) r.dev = Math.max(r.owner ? RK.devOf(s, r.owner) : 0, wd * RK.DATA.config.devDiffuse * 0.5);
  });
};

// ---- 本拠地からの遠さ（歩数）：陸のとなり＝1歩、海の道＝2歩 ----
// 地域どうしの歩数の表。地図は変わらないので、最初に1回だけ全部の組み合わせを計算しておく
RK.distTable = function () {
  var R = RK.DATA.regions;
  if (RK._dist && RK._dist.n === R.length) return RK._dist.d;
  var adj = RK.adjacency(), d = {};
  R.forEach(function (start) {
    var dist = {}, queue = [start.id];
    dist[start.id] = 0;
    while (queue.length) {                   // 歩数の小さい順に広げる
      queue.sort(function (a, b) { return dist[a] - dist[b]; });
      var a = queue.shift();
      [[adj.land[a], 1], [adj.sea[a], 2]].forEach(function (x) {
        Object.keys(x[0]).forEach(function (b) {
          var nd = dist[a] + x[1];
          if (dist[b] == null || nd < dist[b]) { dist[b] = nd; queue.push(b); }
        });
      });
    }
    d[start.id] = dist;
  });
  RK._dist = { n: R.length, d: d };
  return d;
};
// 国の本拠地からの歩数 { 地域: 歩数 }（表の1行をそのまま返す。書きかえないこと）
RK.capitalDist = function (s, nid) {
  var cap = RK.capitalOf(s, nid);
  return cap ? (RK.distTable()[cap] || {}) : {};
};
// 遠さによる安定度の下がり方（25年あたり）と、遠い地域の数
RK.distPenalty = function (s, nid) {
  var C = RK.DATA.config, dist = RK.capitalDist(s, nid), sum = 0, far = 0;
  RK.ownedRegions(s, nid).forEach(function (id) {
    var d = dist[id] != null ? dist[id] : 8, over = Math.max(0, d - C.distFree);
    if (over) { sum += over; far++; }
  });
  return { stab: sum * C.distStab, far: far };
};
