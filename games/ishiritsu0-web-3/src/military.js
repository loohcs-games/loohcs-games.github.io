// ===== 国庫（お金）と兵器・建物 =====
// 「軍事力」（s.nations[国].army）は、部隊の数。どんな兵器の部隊か（内訳）は s.nations[国].units に入る。
//   戦う力 ＝ 部隊の数 × 兵器の平均の攻撃力（守るときは防御力）× 分散 × 安定度
// 戦いで減るときなどは army だけが変わり、内訳の割合はそのまま（内訳は割合として使う）。
// 国庫 s.nations[国].gold は、25年ごとに「経済 × 税率」入り、兵器の維持費が出ていく。
var RK = window.RK = window.RK || {};

function mEsc2(t) { return String(t).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
RK.weaponDef = RK.makeLookup(function () { return RK.DATA.weapons; });
RK.buildingDef = RK.makeLookup(function () { return RK.DATA.buildings; });

// その国が自分で作れる兵器か（技術を持っているか）
RK.canMake = function (s, nid, wid) {
  var w = RK.weaponDef(wid);
  if (!w || !s.nations[nid]) return false;
  var need = w.tech == null ? [] : (Array.isArray(w.tech) ? w.tech : [w.tech]);
  return need.every(function (t) { return RK.hasTech(s, nid, t); });
};
// いちばん強い（攻撃＋防御が大きい）作れる兵器。filter で絞れる
RK.bestWeapon = function (s, nid, filter) {
  var best = null;
  RK.DATA.weapons.forEach(function (w) {
    if (!RK.canMake(s, nid, w.id) || (filter && !filter(w))) return;
    if (!best || w.atk + w.def > best.atk + best.def) best = w;
  });
  return best || RK.DATA.weapons[0];
};
RK.draftWeapon = function (s, nid) { return RK.bestWeapon(s, nid, function (w) { return w.draft; }); };

// 内訳（部隊の数。合計が army になるように直したもの）
RK.unitsOf = function (s, nid) {
  var st = s.nations[nid], u = st.units, sum = 0;
  if (!u || !Object.keys(u).length) {             // 内訳がない（古いセーブ・新しく現れた国）：持っている技術でいちばん良い歩兵
    u = st.units = {}; u[RK.draftWeapon(s, nid).id] = st.army;
  }
  Object.keys(u).forEach(function (k) { sum += u[k]; });
  var out = {};
  Object.keys(u).forEach(function (k) { out[k] = sum > 0 ? u[k] / sum * st.army : 0; });
  return out;
};
// 内訳の平均（key = atk / def / upkeep）
RK.avgStat = function (s, nid, key) {
  var u = RK.unitsOf(s, nid), n = 0, v = 0;
  Object.keys(u).forEach(function (k) { var w = RK.weaponDef(k); if (w) { n += u[k]; v += u[k] * w[key]; } });
  return n > 0 ? v / n : RK.DATA.weapons[0][key];
};
// 海の兵器の割合
RK.navalShare = function (s, nid) {
  var u = RK.unitsOf(s, nid), n = 0, sea = 0;
  Object.keys(u).forEach(function (k) { var w = RK.weaponDef(k); n += u[k]; if (w && w.kind === 'sea') sea += u[k]; });
  return n > 0 ? sea / n : 0;
};
// 部隊を足す（内訳をいまの army に合わせてから足す）
RK.addUnits = function (s, nid, wid, n) {
  var st = s.nations[nid], u = RK.unitsOf(s, nid);
  u[wid] = (u[wid] || 0) + n;
  st.units = u;
  st.army += n;
};
// 別の国と同じ内訳にする（新しく現れた国が、取られた国の兵器を受けつぐ）
RK.copyUnits = function (s, from, to) {
  if (!from || !s.nations[from]) return;
  var u = RK.unitsOf(s, from), c = {};
  Object.keys(u).forEach(function (k) { c[k] = u[k]; });
  s.nations[to].units = c;
};

// ---- お金 ----
RK.goldOf = function (s, nid) { var st = s.nations[nid]; return st.gold != null ? st.gold : (st.gold = Math.max(0, st.econ) * RK.DATA.config.startGold); };
RK.taxOf = function (s, nid) { return s.nations[nid].tax || 'normal'; };
// 税の収入（25年あたり）
RK.taxIncome = function (s, nid) { var C = RK.DATA.config; return Math.max(0, s.nations[nid].econ) * C.taxRates[RK.taxOf(s, nid)]; };
// 兵器の維持費（25年あたり）。守備隊（3 ＋ 地域1つにつき1）の分はただ
RK.unitUpkeep = function (s, nid) {
  var C = RK.DATA.config, st = s.nations[nid];
  var garrison = C.garrisonBase + C.garrisonPerRegion * RK.ownedRegions(s, nid).length;
  if (st.army <= garrison) return 0;
  return (st.army - garrison) * RK.avgStat(s, nid, 'upkeep') * (1 - RK.polMod(s, nid, 'upkeepCut'));
};
// 国庫をつかう（足りなければ false）
RK.spend = function (s, nid, g) {
  if (RK.goldOf(s, nid) + 1e-9 < g) return false;
  s.nations[nid].gold -= g;
  return true;
};
function g1(v) { return Math.round(v * 10) / 10; }

// ---- 兵器を買う ----
// 買える方法（自国で作る／輸入／傭兵）と値段
RK.weaponOffer = function (s, nid, wid) {
  var C = RK.DATA.config, w = RK.weaponDef(wid);
  if (w.port && !RK.portCount(s, nid)) return { err: '港（建物）が必要' };
  if (RK.canMake(s, nid, wid)) return { how: 'make', price: w.price };
  var best = null;
  RK.DATA.nations.forEach(function (n) {
    if (n.id === nid || !RK.alive(s, n.id) || !RK.canMake(s, n.id, wid)) return;
    var r = RK.rel(s, nid, n.id);
    if (r.status === 'war' || (r.opinion || 0) < C.importOpinion) return;
    if (!best || s.nations[n.id].econ > s.nations[best].econ) best = n.id;
  });
  if (best) return { how: 'import', seller: best, price: w.price * C.importMult };
  return { err: '技術がなく、売ってくれる国もない' };
};
// n 部隊買う。メッセージを返す（買えなければ null）
RK.buyWeapon = function (s, nid, wid, n) {
  var o = RK.weaponOffer(s, nid, wid), w = RK.weaponDef(wid);
  if (o.err || !(n > 0)) return null;
  var cost = o.price * n;
  if (!RK.spend(s, nid, cost)) return null;
  if (o.seller) s.nations[o.seller].gold = RK.goldOf(s, o.seller) + cost;     // 売った国に入る
  RK.addUnits(s, nid, wid, n);
  var msg = w.name + 'を' + n + '部隊' + (o.seller ? RK.nName(s, o.seller) + 'から輸入した' : '買った') + '（' + g1(cost) + '）。';
  if (nid === s.playerId) RK.addLog(s, msg);
  return msg;
};
// 傭兵：自国かとなりの国が持っている、いちばん強い陸の兵器を、高い値段で雇える
RK.mercOffer = function (s, nid) {
  var C = RK.DATA.config, owners = {}, best = null;
  owners[nid] = 1;
  RK.ownedRegions(s, nid).forEach(function (rid) {
    RK.DATA.regions.forEach(function (o) { var w = s.regions[o.id].owner; if (w && RK.areNeighbors(rid, o.id)) owners[w] = 1; });
  });
  Object.keys(owners).forEach(function (id) {
    var w = RK.bestWeapon(s, id, function (x) { return x.kind === 'land'; });
    if (!best || w.atk + w.def > best.atk + best.def) best = w;
  });
  var n = Math.max(1, Math.round(RK.recruitAmount(s, nid) / 2));
  return { weapon: best, n: n, price: best.price * C.mercMult * n };
};
// 「兵を集める（徴兵）」の内容
RK.draftOffer = function (s, nid) {
  var w = RK.draftWeapon(s, nid), n = RK.recruitAmount(s, nid), C = RK.DATA.config;
  var each = w.price * C.draftPriceMult, can = Math.min(n, Math.floor(RK.goldOf(s, nid) / each));
  return { weapon: w, n: can, want: n, price: each * can, each: each };
};

// ---- 建物 ----
RK.bldLevel = function (r, bid) { return (r.bld && r.bld[bid]) || 0; };
RK.bldCost = function (s, rid, bid) {
  var b = RK.buildingDef(bid), r = s.regions[rid];
  return Math.round(b.price * (RK.bldLevel(r, bid) + 1) * (1 + RK.DATA.config.bldDevMult * (r.dev || 0)) * 10) / 10;
};
RK.portCount = function (s, nid) {
  return RK.ownedRegions(s, nid).filter(function (id) { return RK.bldLevel(s.regions[id], 'port') > 0; }).length;
};
RK.schoolBonus = function (s, nid) {
  var C = RK.DATA.config, lv = 0;
  RK.ownedRegions(s, nid).forEach(function (id) { lv += RK.bldLevel(s.regions[id], 'school'); });
  return Math.min(C.schoolMax, lv * C.schoolResearch);
};
RK.portTradeBonus = function (s, nid) {
  var C = RK.DATA.config;
  return Math.min(C.portTradeMax, RK.portCount(s, nid) * C.portTrade);
};

// ---- 25年ごとの国庫（turn.js の resolveStep から呼ぶ） ----
// 収入を入れて、維持費を払う。払えなければ兵が逃げ、安定度が下がる。内訳（説明用）を返す
RK.stepTreasury = function (s, nid, f) {
  var C = RK.DATA.config, st = s.nations[nid];
  var inc = RK.taxIncome(s, nid) * f, up = RK.unitUpkeep(s, nid) * f;
  var g = RK.goldOf(s, nid) + inc - up, desert = 0, stab = 0;
  if (g < 0) {                                   // 払えない
    g = 0;
    var garrison = C.garrisonBase + C.garrisonPerRegion * RK.ownedRegions(s, nid).length;
    desert = -Math.max(0, st.army - garrison) * (1 - Math.pow(1 - C.desertion, f));
    st.army = Math.max(1, st.army + desert);
    stab = -C.upkeepStab * f;
  }
  st.gold = g;
  return { income: inc, upkeep: up, desert: desert, stab: stab };
};

// ---- AI：国庫の範囲で兵器を買う・建物をつくる・研究に投資する ----
RK.aiSpend = function (s, n) {
  var C = RK.DATA.config, id = n.id, st = s.nations[id], gold = RK.goldOf(s, id);
  if (gold <= 0) return;
  var inc = RK.taxIncome(s, id), threat = RK.DATA.nations.some(function (m) {
    return m.id !== id && RK.alive(s, m.id) && (RK.atWar(s, id, m.id) || (RK.borders(s, id, m.id) && RK.power(s, m.id) > RK.power(s, id) * 1.2));
  });
  var share = (C.aiSpend[n.aiStyle] || 0.4) * (threat ? C.aiThreatSpend : C.aiCalmSpend);   // 脅威がないときは、兵器より建物にお金を使う
  var budget = gold * Math.min(0.9, share);
  // 1) 兵器：維持費が税の収入の upkeepLimit をこえない分だけ。いちばん「強さ÷値段」が良いものを選ぶ
  var choices = RK.DATA.weapons.map(function (w) { var o = RK.weaponOffer(s, id, w.id); return o.err ? null : { w: w, o: o }; })
    .filter(function (x) { return x && x.w.kind !== 'sea'; })
    .sort(function (a, b) { return (b.w.atk + b.w.def) / b.o.price - (a.w.atk + a.w.def) / a.o.price; });
  // 値段の割に強いものの中から、なるべく新しい（強い）ものを選ぶ
  choices.sort(function (a, b) { return (b.w.atk + b.w.def) - (a.w.atk + a.w.def); });
  var pick = choices.filter(function (x) { return x.o.how === 'make' || choices.every(function (y) { return y.o.how !== 'make' || (y.w.atk + y.w.def) * 1.4 < (x.w.atk + x.w.def); }); })[0];
  if (pick) {
    var room = Math.max(0, inc * C.upkeepLimit - RK.unitUpkeep(s, id));
    var byUpkeep = Math.floor(room / Math.max(0.01, pick.w.upkeep));
    var k = Math.min(Math.floor(budget / pick.o.price), byUpkeep);
    if (k > 0) RK.buyWeapon(s, id, pick.w.id, k);
  }
  // 2) 建物：残りの一部で、市場・学校・港・城壁（前線）を1つ
  gold = RK.goldOf(s, id);
  if (gold > inc * 0.5 && st.ap !== 0) {
    var regs = RK.ownedRegions(s, id).sort(function (a, b) { return s.regions[b].pop - s.regions[a].pop; });
    var order = n.aiStyle === 'trade' ? ['market', 'port', 'school'] : (n.aiStyle === 'faith' ? ['school', 'market'] : (n.aiStyle === 'expand' ? ['market', 'wall'] : ['wall', 'market', 'school']));
    var done = false;
    order.forEach(function (bid) {
      if (done) return;
      regs.forEach(function (rid) {
        if (done || RK.bldLevel(s.regions[rid], bid) >= RK.buildingDef(bid).max) return;
        if (RK.bldCost(s, rid, bid) < RK.goldOf(s, id) * 0.5 && RK.doAction(s, id, 'b_' + bid, rid)) done = true;
      });
    });
  }
  // 3) 研究への投資：お金が余っていれば
  if (RK.goldOf(s, id) > inc * 2.5) RK.doAction(s, id, 'invest');
};

// ---- 画面：国庫と軍の内訳（右画面） ----
RK.renderTreasury = function (s) {
  var C = RK.DATA.config, p = s.playerId, st = s.nations[p], gold = RK.goldOf(s, p);
  var inc = RK.taxIncome(s, p), up = RK.unitUpkeep(s, p), tax = RK.taxOf(s, p);
  var h = '<h3>国庫と軍隊 <small>（兵器はお金で買う・行動ポイントは使わない）</small></h3><div class="card treasury">' +
    '<div class="gold" data-help="gold">💰 国庫 <b>' + g1(gold) + '</b>　<small>25年ごとに 税 +' + g1(inc) + '　維持費 −' + g1(up) +
    '　＝ <b class="' + (inc - up >= 0 ? 'up' : 'down') + '">' + (inc - up >= 0 ? '+' : '') + g1(inc - up) + '</b></small></div>' +
    '<div class="taxrow" data-help="tax">税率 ';
  [['low', '低い'], ['normal', 'ふつう'], ['high', '高い']].forEach(function (x) {
    h += '<button class="mini taxbtn' + (tax === x[0] ? ' on' : '') + '" data-tax="' + x[0] + '"' + (s.over ? ' disabled' : '') + '>' + x[1] + '（' + Math.round(C.taxRates[x[0]] * 100) + '%）</button>';
  });
  h += '<span class="small muted">　高いほど収入が増えるが安定度が下がる</span></div>';
  // 軍の内訳
  var u = RK.unitsOf(s, p), list = Object.keys(u).filter(function (k) { return u[k] >= 0.5; }).sort(function (a, b) { return u[b] - u[a]; });
  h += '<div class="small">軍の内訳（' + g1(st.army) + '部隊・平均の攻撃 ' + g1(RK.avgStat(s, p, 'atk')) + '／防御 ' + g1(RK.avgStat(s, p, 'def')) + '）：' +
    list.map(function (k) { var w = RK.weaponDef(k); return w.icon + mEsc2(w.name) + ' ' + Math.round(u[k]); }).join('　') + '</div>';
  // 兵器を買う
  h += '<details data-key="weapons"' + '><summary class="small">兵器を買う（技術がなくても、関係の良い国から輸入できる）</summary><table class="wtable">' +
    '<tr><th>兵器</th><th>攻/守</th><th>値段</th><th>維持費</th><th></th></tr>';
  RK.DATA.weapons.forEach(function (w) {
    var o = RK.weaponOffer(s, p, w.id);
    var how = o.err ? '<span class="muted">' + mEsc2(o.err) + '</span>' : (o.how === 'import' ? '<span class="small">' + mEsc2(RK.nName(s, o.seller)) + 'から輸入</span>' : '');
    h += '<tr' + (o.err ? ' class="muted"' : '') + '><td>' + w.icon + mEsc2(w.name) + '<div class="small">' + how + '</div></td><td>' + w.atk + '/' + w.def + '</td>' +
      '<td>' + (o.err ? w.price : g1(o.price)) + '</td><td>' + w.upkeep + '</td><td>';
    if (!o.err && !s.over) [1, 5, 20].forEach(function (k) {
      h += '<button class="mini wbuy" data-w="' + w.id + '" data-n="' + k + '"' + (o.price * k > gold ? ' disabled' : '') + '>+' + k + '</button>';
    });
    h += '</td></tr>';
  });
  h += '</table></details>';
  if (!s.over) {
    var mo = RK.mercOffer(s, p);
    h += '<div class="actions two">' + RK.actionButton(s, RK.actionDef('merc')) + RK.actionButton(s, RK.actionDef('invest')) + '</div>';
  }
  return h + '</div>';
};
RK.bindTreasury = function (s) {
  Array.prototype.forEach.call(document.querySelectorAll('.taxbtn'), function (b) {
    b.onclick = function () { s.nations[s.playerId].tax = b.getAttribute('data-tax'); RK.addLog(s, '税率を「' + b.textContent + '」にした。'); RK.render(); };
  });
  Array.prototype.forEach.call(document.querySelectorAll('.wbuy'), function (b) {
    b.onclick = function () { RK.buyWeapon(s, s.playerId, b.getAttribute('data-w'), parseInt(b.getAttribute('data-n'), 10)); RK.render(); };
  });
};
