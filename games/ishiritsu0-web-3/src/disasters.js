// ===== 天災・疫病・気候 =====
// データは data/disasters.js。毎ターン RK.checkDisasters を呼ぶ（turn.js の endTurn から）。
//   ・史実の出来事は、史実の年ごろに起きやすい（年表の「史実とこの世界」にも並ぶ）
//   ・ランダムな出来事は、いつでも、どこかで起きる
//   ・疫病は、交易協定のある国（交易の相手が多い国ほど広げやすい）と、となりの地域へ広がる
//   ・気候（小氷期など）の期間は、北の地域の人口の上限が下がり、飢饉が起きやすい
// このターンに被害を受けた地域は s.turnDisasters に入り、地図に印が出る
var RK = window.RK = window.RK || {};

RK.DIS_KIND = { plague: '疫病', quake: '大地震', famine: '飢饉', volcano: '火山の噴火' };

// ---- 気候 ----
RK.climateAt = function (year) {
  var c = null;
  ((RK.DATA.disasters || {}).climates || []).forEach(function (x) { if (year >= x.from && year < x.to) c = x; });
  return c;
};
// 地域の人口の上限にかける数（気候）
RK.climateMult = function (s, rid) {
  var c = RK.climateAt(s.year);
  return c && c.north.indexOf(rid) >= 0 ? c.capMult : 1;
};

// 医学の技術による、疫病の被害の倍率（1より小さいほど軽い）
RK.medicineFactor = function (s, nid) {
  if (!nid || !s.nations[nid]) return 1;
  var M = RK.DATA.disasters.plague.medicine, f = 1;
  Object.keys(M).forEach(function (t) { if (RK.hasTech(s, nid, t)) f *= M[t]; });
  return f * RK.unlockFx(s, nid, 'plague');           // 近代医学（data/unlocks.js の medicine_fx）
};

// 1つの地域に被害を与える。減った人口（万人）を返す
function hit(s, rid, d, ev, mult) {
  var r = s.regions[rid], sev = (d.severity || 0) * (mult || 1);
  if (d.kind === 'plague') sev *= RK.medicineFactor(s, r.owner);
  var lost = r.pop * Math.min(0.9, sev);
  r.pop = Math.max(1, r.pop - lost);
  if (d.city) r.city = Math.max(0, r.city - d.city);
  ev.regions[rid] = true;
  ev.lost += lost;
  if (r.owner) ev.nations[r.owner] = (ev.nations[r.owner] || 0) + lost;
  return lost;
}

// 疫病が広がる地域を決める（交易の相手の本拠地へ、となりの地域へ）
function spreadPlague(s, start) {
  var P = RK.DATA.disasters.plague, got = {}, list = [start];
  got[start] = true;
  for (var round = 0; round < P.rounds; round++) {
    var next = [];
    list.forEach(function (rid) {
      var adj = RK.adjacency().land[rid] || {};
      Object.keys(adj).forEach(function (b) { if (!got[b] && Math.random() < P.border) { got[b] = true; next.push(b); } });
      var o = s.regions[rid].owner;
      if (!o) return;
      var partners = RK.DATA.nations.filter(function (n) { return n.id !== o && RK.alive(s, n.id) && RK.rel(s, o, n.id).trade; });
      var p = Math.min(0.9, P.trade + P.tradeHub * partners.length);   // 交易の相手が多い国ほど、広げやすい
      partners.forEach(function (n) {
        var cap = RK.capitalOf(s, n.id);
        if (cap && !got[cap] && Math.random() < p) { got[cap] = true; next.push(cap); }
      });
    });
    list = next;
    if (!list.length) break;
  }
  return Object.keys(got);
}

// 出来事を起こす。def はデータ、origin は最初の地域。起きた内容（記録）を返す
RK.fireDisaster = function (s, def, origin, year) {
  var ev = { id: def.id || null, name: def.name, icon: def.icon, kind: def.kind, year: year, regions: {}, nations: {}, lost: 0 };
  var targets = def.kind === 'plague' ? spreadPlague(s, origin) : [origin];
  if (def.spread) def.spread.forEach(function (x) { if (targets.indexOf(x) < 0 && Math.random() < 0.6) targets.push(x); });
  targets.forEach(function (rid) { hit(s, rid, def, ev); });
  if (def.global) {                    // 大噴火：北の地域で夏がなくなり、飢饉が起きる
    var c = (RK.DATA.disasters.climates || []).filter(function (x) { return x.id === 'little_ice_age'; })[0];
    (c ? c.north : []).forEach(function (rid) { if (!ev.regions[rid]) hit(s, rid, { kind: 'famine', severity: 0.03 }, ev); });
  }
  Object.keys(ev.nations).forEach(function (nid) {        // 被害を受けた国は、安定度が下がる
    s.nations[nid].stability = Math.max(0, s.nations[nid].stability + (def.stab || 0));
  });
  // 年表・地図・知らせ
  var names = Object.keys(ev.regions).map(function (id) { return RK.regionDef(id).name.replace(/（.*）/, ''); });
  var text = def.icon + def.name + '：' + names.slice(0, 4).join('・') + (names.length > 4 ? 'など' + names.length + '地域' : '') +
    'で人口が約' + Math.round(ev.lost) + '万人減った。';
  ev.text = text;
  RK.addLog(s, '【' + (RK.DIS_KIND[def.kind] || '天災') + '】' + text, year);
  var worldPop = RK.DATA.regions.reduce(function (a, r) { return a + s.regions[r.id].pop; }, 0);
  if (def.id || ev.lost > worldPop * 0.005 || ev.nations[s.playerId]) RK.chron(s, 'disaster', text, year, Object.keys(ev.nations));   // 年代記：史実の天災と、大きな天災
  (s.turnDisasters = s.turnDisasters || []).push({ name: def.name, icon: def.icon, kind: def.kind, regions: Object.keys(ev.regions) });
  var mine = ev.nations[s.playerId];
  if (mine && !s.aiAll) {
    if (s.breakdown && s.breakdown.pop) s.breakdown.pop.push([def.icon + def.name, -mine]);   // 「このターンの変化」の理由
    var myRegs = Object.keys(ev.regions).filter(function (id) { return s.regions[id].owner === s.playerId; });
    s.pending.push({ type: 'notice', title: def.icon + ' ' + def.name, lines: [
      'あなたの国の ' + myRegs.map(function (id) { return RK.regionDef(id).name; }).join('・') + ' で被害が出た（人口 約' + Math.round(mine) + '万人減、安定度 ' + (def.stab || 0) + '）。',
      def.hist ? '史実では：' + def.hist : '' ].filter(function (x) { return x; }),
      hint: def.kind === 'plague' ? '疫病は交易でつながった国から広がります。「近代医学」「抗生物質」を持つと被害が小さくなります。' : '' });
  }
  return ev;
};

// 起きる地域を選ぶ：where があればその中から、なければ人口の多い地域ほど選ばれやすい
function pickRegion(s, where) {
  var list = (where || RK.DATA.regions.map(function (r) { return r.id; })).filter(function (id) { return s.regions[id]; });
  var w = list.map(function (id) { return where ? 1 : Math.sqrt(s.regions[id].pop); });
  var tot = w.reduce(function (a, b) { return a + b; }, 0), x = Math.random() * tot;
  for (var i = 0; i < list.length; i++) { x -= w[i]; if (x < 0) return list[i]; }
  return list[list.length - 1];
}

// ---- 毎ターンの判定（このターンの期間 fromYear〜toYear） ----
RK.checkDisasters = function (s, fromYear, toYear) {
  var D = RK.DATA.disasters, years = Math.max(1, toYear - fromYear);
  if (!D) return;
  s.disHist = s.disHist || {};
  // 気候が変わったら知らせる
  var c0 = RK.climateAt(fromYear), c1 = RK.climateAt(toYear);
  if ((c0 && c0.id) !== (c1 && c1.id)) {
    var txt = c1 ? c1.icon + c1.name + 'が始まった（北の地域の人口の上限 ×' + c1.capMult + '、飢饉は ×' + c1.famineMult + '）。' : c0.icon + c0.name + 'が終わった。';
    RK.addLog(s, '【気候】' + txt, c1 ? c1.from : c0.to);
    RK.chron(s, 'climate', txt, c1 ? c1.from : c0.to);
  }
  // 史実の出来事
  D.historical.forEach(function (d) {
    if (s.disHist[d.id]) return;
    var lo = d.year - (d.early || 20), hi = d.year + (d.late || 40);
    if (toYear < lo) return;
    if (fromYear >= hi) {                 // このターンより前に期間が終わっている（古いセーブなど）：起こさない
      s.disHist[d.id] = { year: hi, status: 'missed', text: '（このころの記録はない）' };
      return;
    }
    var ok = !d.need || !d.need.fn || d.need.fn(s);
    var y = Math.min(toYear, Math.max(d.year, fromYear + 1));
    var near = toYear >= d.year ? 1 : 0.35;
    if (ok && Math.random() < 1 - Math.pow(1 - Math.min(0.99, d.chance * near), years / 25)) {
      var origin = d.regions.filter(function (id) { return s.regions[id].owner; })[0] || d.regions[0];
      var ev = RK.fireDisaster(s, d, origin, y);
      s.disHist[d.id] = { year: y, status: 'same', text: ev.text };
    } else if (toYear >= hi) {
      s.disHist[d.id] = { year: hi, status: 'missed', text: ok ? 'この世界では起きなかった。' : '条件がそろわず（交易や遠い航海がまだなく）、起きなかった。' };
    }
  });
  // ランダムな出来事
  var clim = RK.climateAt(toYear);
  D.random.forEach(function (d) {
    var c = d.chance * (d.kind === 'famine' && clim ? clim.famineMult : 1);
    if (Math.random() < 1 - Math.pow(1 - Math.min(0.99, c), years / 25)) {
      var rid = pickRegion(s, d.where);
      if (d.kind === 'famine' && clim && Math.random() < 0.5) rid = pickRegion(s, clim.north);   // 寒い時期は北で起きやすい
      RK.fireDisaster(s, d, rid, fromYear + 1 + Math.floor(Math.random() * years));
    }
  });
};

// 年表用：史実の出来事（史実の年をすぎたもの）
RK.disCompareRows = function (s) {
  return ((RK.DATA.disasters || {}).historical || []).filter(function (d) { return d.year <= s.year; }).map(function (d) {
    return { year: d.year, name: d.icon + d.name, histText: d.hist || '', world: (s.disHist || {})[d.id] || null };
  });
};
