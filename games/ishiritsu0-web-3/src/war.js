// ===== 侵攻と外交 =====
var RK = window.RK = window.RK || {};

function nm(id) { return RK.nationDef(id).name; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

// 地域aとbはとなりどうか（片方に書いてあればOK）
// となりどうしの表（land：陸のとなり、sea：海の道）。地図は変わらないので、最初に1回だけ作る
RK.adjacency = function () {
  var R = RK.DATA.regions;
  if (RK._adj && RK._adj.n === R.length) return RK._adj;
  var land = {}, sea = {};
  R.forEach(function (r) { land[r.id] = {}; sea[r.id] = {}; });
  R.forEach(function (r) {
    (r.neighbors || []).forEach(function (b) { if (land[b]) { land[r.id][b] = true; land[b][r.id] = true; } });
    (r.sea || []).forEach(function (b) { if (sea[b]) { sea[r.id][b] = true; sea[b][r.id] = true; } });
  });
  return (RK._adj = { n: R.length, land: land, sea: sea });
};
RK.areNeighbors = function (a, b) { var l = RK.adjacency().land[a]; return !!(l && l[b]); };

// 国 nid にとって、地域aからbへ行けるか（陸のとなり、または航海術があれば海のとなり）
RK.canReach = function (s, nid, a, b) {
  var adj = RK.adjacency();
  if (adj.land[a][b]) return true;
  if (!adj.sea[a][b]) return false;
  return RK.hasTech(s, nid, 'navigation');
};

// 地域aとbの間が海峡か
RK.isStrait = function (a, b) {
  return (RK.DATA.straits || []).some(function (p) { return (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a); });
};

// 攻撃力の倍率：陸続きで攻められるなら1、海峡や海の道しかなければ下がる
RK.attackMult = function (s, nid, rid) {
  var land = RK.ownedRegions(s, nid).some(function (x) { return RK.areNeighbors(x, rid) && !RK.isStrait(x, rid); });
  if (land) return 1;
  var C = RK.DATA.config, m = C.straitMult;                 // 海の兵器（軍船など）があれば、海をこえても弱くなりにくい
  return m + (1 - m) * Math.min(1, RK.navalShare(s, nid) * C.navalEffect);
};

// 国が生きているか（地域を1つでも持っているか）
RK.alive = function (s, nid) {          // 1つ見つかればすぐ終わる（全部を数えない）
  var R = RK.DATA.regions;
  for (var i = 0; i < R.length; i++) if (s.regions[R[i].id].owner === nid) return true;
  return false;
};

// 2国の外交関係 { status:'peace'|'war'|'ally', trade:true/false }
RK.rel = function (s, a, b) {
  var k = a < b ? a + '|' + b : b + '|' + a;
  if (!s.diplo[k]) s.diplo[k] = { status: 'peace', trade: false };
  return s.diplo[k];
};
RK.atWar  = function (s, a, b) { return RK.rel(s, a, b).status === 'war'; };
RK.isAlly = function (s, a, b) { return RK.rel(s, a, b).status === 'ally'; };

// 国の戦う力（RK.power / RK.defPower）と地域の守り（RK.defense）は src/battle.js にある


// 2国の領土が接しているか
RK.borders = function (s, a, b) {
  return RK.ownedRegions(s, a).some(function (x) {
    return RK.ownedRegions(s, b).some(function (y) { return RK.canReach(s, a, x, y); });
  });
};

// 侵攻できない理由（できるなら null）
RK.invadeError = function (s, nid, rid) {
  var t = s.regions[rid];
  var maxInv = RK.invadesPerTurn(s);
  if (RK.invadesUsed(s, nid) >= maxInv) return 'このターンはもう侵攻した（1ターンに' + maxInv + '回まで）';
  if (t.owner === nid) return '自国の地域には侵攻できない';
  var touch = RK.ownedRegions(s, nid).some(function (x) { return RK.canReach(s, nid, x, rid); });
  if (!touch) return '自国の領土に接していない';
  if (t.owner && !RK.atWar(s, nid, t.owner)) return nm(t.owner) + 'と戦争中ではない（先に宣戦布告）';
  return null;
};
RK.invadeTargets = function (s, nid) {
  return RK.DATA.regions.map(function (r) { return r.id; })
    .filter(function (id) { return !RK.invadeError(s, nid, id); });
};

// 侵攻する
// 勝率（RK.winChance）は src/battle.js にある


// どの地域から攻めるか（攻め先に届く自国の地域のうち、陸続き・近いところを優先）
RK.attackSource = function (s, nid, rid) {
  var c = RK.centerOf ? RK.centerOf(rid) : null, best = null, bestD = 1e18;
  RK.ownedRegions(s, nid).forEach(function (x) {
    if (!RK.canReach(s, nid, x, rid)) return;
    var land = RK.areNeighbors(x, rid) && !RK.isStrait(x, rid);
    var p = c ? RK.centerOf(x) : [0, 0], d = c ? Math.hypot(p[0] - c[0], p[1] - c[1]) : 0;
    if (!land) d += 1e6;
    if (d < bestD) { best = x; bestD = d; }
  });
  if (!best && c) RK.ownedRegions(s, nid).forEach(function (x) {   // 届く地域がない（空爆）：いちばん近い自国の地域から
    var p = RK.centerOf(x), d = Math.hypot(p[0] - c[0], p[1] - c[1]);
    if (d < bestD) { best = x; bestD = d; }
  });
  return best;
};

// 1ターンに侵攻できる回数（ターンの年数50年につき1回。最低1回）
RK.invadesPerTurn = function (s) { return Math.max(1, Math.ceil(RK.turnYears(s) / RK.DATA.config.invadeYears)); };
RK.invadesUsed = function (s, nid) { var st = s.nations[nid]; return st.invTurn === s.turn ? (st.invCount || 0) : 0; };

// opts: { mult: 攻撃力の倍率（奇襲）, ally: 一緒に攻める同盟国のid, allyShare: 同盟国の戦う力のうち加わる割合, label: 戦いの種類 }
// 勝ち負けは src/battle.js の RK.rollBattle で決まる（表示された勝率どおり。結果は大勝・辛勝・引き分け・撤退・大敗の5段階）
RK.invade = function (s, nid, rid, opts) {
  opts = opts || {};
  var t = s.regions[rid], me = s.nations[nid], old = t.owner, place = RK.regionDef(rid).name, B = RK.DATA.battle;
  var R = RK.rollBattle(s, nid, rid, opts), O = R.outcome;
  // 戦いの記録（地図の矢印・結果のポップアップ・攻められた通知に使う）
  var b = { id: (s.battleSeq = (s.battleSeq || 0) + 1), year: s.year, attacker: nid, defender: old, rid: rid,
            from: RK.attackSource(s, nid, rid), aPow: R.odds.A, dDef: R.odds.D, chance: R.p0, chanceAfter: R.p,
            factors: R.odds.factors.map(function (f) { return { label: f.label, delta: f.delta, note: f.note }; }),
            event: R.event ? { icon: R.event.icon, name: R.event.name, text: R.event.text } : null,
            grade: R.grade, upset: R.upset,
            armyA: [me.army], armyD: old ? [s.nations[old].army] : null, pop: [t.pop], kind: opts.label || null, ally: opts.ally || null };
  (s.turnBattles = s.turnBattles || []).push(b);
  if (me.invTurn !== s.turn) { me.invTurn = s.turn; me.invCount = 0; }
  me.invCount++;
  b.win = O.capture;
  me.army = Math.max(1, me.army * (1 - O.atkLoss));
  if (old) s.nations[old].army = Math.max(1, s.nations[old].army * (1 - O.defLoss));
  t.pop = Math.max(1, t.pop * (1 - O.popLoss));
  me.stability = clamp(me.stability - 0.3 + O.stab, 0, 10);
  var how = O.icon + O.name + (R.event ? '・' + R.event.icon + R.event.name : '');
  if (O.capture) {
    t.owner = nid;
    t.since = s.year;                                  // いつから治めているか
    t.city = Math.floor(t.city * (1 - O.cityLoss));
    t.unrest = 0;
    RK.addLog(s, nm(nid) + 'が' + place + (old ? '（' + nm(old) + '）' : '') + 'を征服した（' + how + '）。');
    if (R.upset) {                                     // 番狂わせ：士気と評判が上がる
      me.moraleBonus = B.upsetMorale; me.moraleUntil = s.year + B.upsetYears;
      me.stability = clamp(me.stability + B.upsetStab, 0, 10);
      RK.addRep(s, nid, B.upsetRep);
      RK.addLog(s, '【番狂わせ】' + nm(nid) + 'は勝てる確率' + Math.round(R.p0 * 100) + '%の戦いに勝った。士気が上がった。');
    }
    if (old && RK.isHome(s, rid, old)) {               // 本拠地を取られた：安定度が大きく下がり、本拠地が移る
      var C2 = RK.DATA.config;
      s.nations[old].stability = clamp(s.nations[old].stability - C2.capitalLossStab, 0, 10);
      var nc = RK.relocateCapital(s, old);
      b.capitalLost = true; b.newCapital = nc;
      RK.chron(s, 'conquest', nm(nid) + 'が' + nm(old) + 'の本拠地' + place + 'を落とした。', s.year, [nid, old]);
      RK.addLog(s, nm(old) + 'は本拠地の' + place + 'を失い、安定度が大きく下がった' + (nc ? '（本拠地は' + RK.regionDef(nc).name + 'へ移った）' : '') + '。');
    }
    if (old && !RK.alive(s, old)) {
      RK.addLog(s, nm(old) + 'は滅亡した。');
      RK.chron(s, 'fall', nm(old) + 'は' + nm(nid) + 'に滅ぼされた。', s.year, [old, nid]);
      RK.DATA.nations.forEach(function (n) { if (n.id !== old) { var r = RK.rel(s, old, n.id); r.status = 'peace'; r.trade = false; } });
    }
  } else {
    RK.addLog(s, nm(nid) + 'は' + place + (old ? '（' + nm(old) + '）' : '') + 'を攻めたが取れなかった（' + how + '）。');
  }
  b.armyA.push(me.army);
  if (old) b.armyD.push(s.nations[old].army);
  b.pop.push(t.pop);
  b.destroyed = !!old && !RK.alive(s, old);
  return null;
};

// ---- 外交 ----
RK.declareError = function (s, nid, tid) {
  var r = RK.rel(s, nid, tid);
  if (r.status === 'war') return 'すでに戦争中';
  if (r.truceYear != null && s.year - r.truceYear < RK.DATA.config.truceYears) return '和平したばかり（' + RK.fmtYear(r.truceYear + RK.DATA.config.truceYears) + 'まで休戦）';
  if (r.status === 'ally') return '同盟国には宣戦できない（先に「同盟の破棄」か、「奇襲」）';
  if (r.brokeTurn === s.turn) return '同盟を破棄したばかり（次のターンから宣戦できる）';
  return null;
};
RK.declareWar = function (s, nid, tid) {
  var r = RK.rel(s, nid, tid);
  r.status = 'war'; r.trade = false; r.since = s.turn; r.sinceYear = s.year;
  RK.addLog(s, nm(nid) + 'が' + nm(tid) + 'に宣戦布告した！');
  // 年代記：大きな国どうし（どちらも3地域以上）か、自分の国がかかわる戦争
  if ((RK.ownedRegions(s, nid).length >= 3 && RK.ownedRegions(s, tid).length >= 3) || nid === s.playerId || tid === s.playerId)
    RK.chron(s, 'war', nm(nid) + 'が' + nm(tid) + 'に宣戦布告し、戦争が始まった。', s.year, [nid, tid]);
  if (tid === s.playerId) (s.turnWarsOnMe = s.turnWarsOnMe || []).push(nid);   // 攻められた通知に使う
  return null;
};
RK.makePeace = function (s, nid, tid) {
  var ok = true;
  if (nid === s.playerId) {               // プレイヤーからの和平はAIが受けるか決める
    var chance = clamp(0.5 + 0.15 * (RK.power(s, nid) - RK.power(s, tid)), 0.1, 0.95);
    ok = Math.random() < chance;
  }
  if (ok) { var rp = RK.rel(s, nid, tid); rp.status = 'peace'; rp.truceYear = s.year; RK.addLog(s, nm(nid) + 'と' + nm(tid) + 'が和平した。'); }
  else RK.addLog(s, nm(tid) + 'は和平を拒否した。');
  return null;
};
// 申し出を受けてもらえる確率：もとの確率 ＋ 文化 ＋ 評判（60より上なら上がる）＋ 関係の良さ
RK.acceptChance = function (s, nid, tid, base) {
  var C = RK.DATA.config, st = s.nations[nid];
  var rep = st.rep != null ? st.rep : C.repStart, op = RK.rel(s, nid, tid).opinion || 0;
  return clamp(base + RK.cultureDiplo(s, nid) + (rep - C.repStart) * C.repAccept + op * C.opinionAccept, 0.03, 0.97);
};
RK.makeAlliance = function (s, nid, tid) {
  var r = RK.rel(s, nid, tid);
  if (Math.random() < RK.acceptChance(s, nid, tid, 0.6)) { r.status = 'ally'; r.allyYear = s.year; r.opinion = Math.max(r.opinion || 0, RK.DATA.config.allyStartOpinion); RK.addLog(s, nm(nid) + 'と' + nm(tid) + 'が同盟を結んだ。'); }
  else RK.addLog(s, nm(tid) + 'は同盟を断った' + (s.nations[nid].rep < 40 ? '（' + nm(nid) + 'の評判が悪い）' : '') + '。');
  return null;
};
RK.makeTrade = function (s, nid, tid) {
  if (Math.random() < RK.acceptChance(s, nid, tid, 0.8)) { RK.rel(s, nid, tid).trade = true; RK.addLog(s, nm(nid) + 'と' + nm(tid) + 'が交易協定を結んだ。'); }
  else RK.addLog(s, nm(tid) + 'は交易協定を断った' + (s.nations[nid].rep < 40 ? '（' + nm(nid) + 'の評判が悪い）' : '') + '。');
  return null;
};

// ---- 評判と関係の良さ ----
// 評判（国ごと 0〜100）：裏切りで下がり、毎年少しずつ repStart まで戻る
// 関係の良さ（2国の間 −100〜100）：同盟・交易が続くと上がり、国境で力の差が開くと下がる。少しずつ0に戻る
RK.addRep = function (s, nid, v) { var st = s.nations[nid]; st.rep = clamp((st.rep != null ? st.rep : RK.DATA.config.repStart) + v, 0, 100); };
RK.addOpinion = function (s, a, b, v) { var r = RK.rel(s, a, b); r.opinion = clamp((r.opinion || 0) + v, -100, 100); };
RK.updateRelations = function (s, f) {
  var C = RK.DATA.config, alive = RK.DATA.nations.filter(function (n) { return RK.alive(s, n.id); });
  alive.forEach(function (n) {
    var st = s.nations[n.id];
    if (st.rep == null) st.rep = C.repStart;
    if (st.rep < C.repStart) st.rep = Math.min(C.repStart, st.rep + C.repRecover * f);
  });
  for (var i = 0; i < alive.length; i++) for (var j = i + 1; j < alive.length; j++) {
    var a = alive[i].id, b = alive[j].id, r = RK.rel(s, a, b), d = 0;
    if (r.status === 'ally') d += C.opinionAlly;
    if (r.trade) d += C.opinionTrade;
    if (r.status === 'war') d -= C.opinionWar;
    if (RK.borders(s, a, b)) {               // 国境で力の差が開くと、強い側が相手を見下し、弱い側が警戒する
      var pa = RK.power(s, a), pb = RK.power(s, b);
      if (Math.max(pa, pb) > Math.min(pa, pb) * 2) d -= C.opinionTension;
    }
    r.opinion = clamp((r.opinion || 0) * Math.pow(1 - C.opinionFade, f) + d * f, -100, 100);
  }
};

// ---- 同盟の破棄と奇襲 ----
RK.breakAlliance = function (s, nid, tid, quiet) {
  var C = RK.DATA.config, r = RK.rel(s, nid, tid);
  r.status = 'peace'; r.brokeTurn = s.turn; r.brokeYear = s.year;
  RK.addRep(s, nid, -C.repBreak);
  RK.addOpinion(s, nid, tid, -C.opinionBreak);
  if (!quiet) RK.addLog(s, nm(nid) + 'が' + nm(tid) + 'との同盟を破棄した。');
  if (tid === s.playerId) (s.turnBetrayals = s.turnBetrayals || []).push({ by: nid, type: 'break' });
  return null;
};
// 奇襲で、ほかの同盟国が離れていくかもしれない（関係が betrayLeaveOpinion より低い同盟国）
RK.betrayLeavers = function (s, nid, victim) {
  var C = RK.DATA.config;
  return RK.DATA.nations.filter(function (n) {
    return n.id !== nid && n.id !== victim && RK.alive(s, n.id) && RK.isAlly(s, nid, n.id) && (RK.rel(s, nid, n.id).opinion || 0) < C.betrayLeaveOpinion;
  }).map(function (n) { return n.id; });
};
RK.betray = function (s, nid, rid) {
  var C = RK.DATA.config, victim = s.regions[rid].owner, r = RK.rel(s, nid, victim), st = s.nations[nid];
  r.status = 'war'; r.trade = false; r.since = s.turn; r.sinceYear = s.year; r.brokeYear = s.year;
  RK.addRep(s, nid, -C.repBetray);
  RK.addOpinion(s, nid, victim, -100);
  st.stability = clamp(st.stability - C.betrayStab, 0, 10);
  RK.addLog(s, '⚡ ' + nm(nid) + 'が同盟国の' + nm(victim) + 'を裏切り、奇襲した！');
  if (victim === s.playerId) (s.turnBetrayals = s.turnBetrayals || []).push({ by: nid, type: 'surprise' });
  RK.betrayLeavers(s, nid, victim).forEach(function (o) {
    if (Math.random() < C.betrayLeaveChance) {
      var ro = RK.rel(s, nid, o); ro.status = 'peace'; ro.brokeTurn = s.turn;
      RK.addOpinion(s, nid, o, -30);
      RK.addLog(s, nm(o) + 'は' + nm(nid) + 'の裏切りを見て、同盟を破棄した。');
      if (nid === s.playerId) (s.turnLeft = s.turnLeft || []).push(o);
    }
  });
  return RK.invade(s, nid, rid, { mult: C.surpriseMult, label: 'surprise' });
};

// 共同侵攻：攻め先に届く同盟国のうち、いちばん強い国を誘う。相手が同盟国と平和なら、同盟国も一緒に宣戦する
RK.jointPartners = function (s, nid, rid) {
  var owner = s.regions[rid].owner;
  return RK.DATA.nations.filter(function (n) {
    if (n.id === nid || !RK.alive(s, n.id) || !RK.isAlly(s, nid, n.id) || n.id === owner) return false;
    if (owner && RK.isAlly(s, n.id, owner)) return false;
    return RK.ownedRegions(s, n.id).some(function (x) { return RK.canReach(s, n.id, x, rid); });
  }).sort(function (a, b) { return RK.power(s, b.id) - RK.power(s, a.id); }).map(function (n) { return n.id; });
};
RK.jointInvade = function (s, nid, rid) {
  var C = RK.DATA.config, owner = s.regions[rid].owner, ally = RK.jointPartners(s, nid, rid)[0];
  var join = owner && !RK.atWar(s, ally, owner);
  var chance = join ? RK.acceptChance(s, nid, ally, 0.5) : RK.acceptChance(s, nid, ally, 0.8);
  if (Math.random() >= chance) {
    RK.addLog(s, nm(ally) + 'は共同侵攻を断った。そのまま単独で攻めた。');
    RK.addOpinion(s, nid, ally, -5);
    return RK.invade(s, nid, rid);
  }
  if (join) RK.declareWar(s, ally, owner);
  RK.invade(s, nid, rid, { ally: ally, label: 'joint' });
  var b = s.turnBattles[s.turnBattles.length - 1];
  RK.addOpinion(s, nid, ally, b.win ? C.opinionJoint : C.opinionJoint / 2);
  RK.addLog(s, nm(nid) + 'と' + nm(ally) + 'が共同で' + RK.regionDef(rid).name + 'を攻めた。');
  s.nations[ally].army = Math.max(1, s.nations[ally].army * 0.92);     // 同盟国も少し兵を失う
  return null;
};

// AIが外交を考える（確率は「25年あたり」。ターンの年数に合わせて直す）
RK.aiDiplomacy = function (s, n) {
  var C = RK.DATA.config, f = RK.yearFactor(s);
  function chance(p) { return 1 - Math.pow(1 - Math.min(0.99, p), f); }
  RK.DATA.nations.forEach(function (m) {
    if (m.id === n.id || !RK.alive(s, m.id) || !RK.alive(s, n.id)) return;
    var r = RK.rel(s, n.id, m.id);
    var mine = RK.power(s, n.id), theirs = RK.power(s, m.id);
    var nReg = RK.ownedRegions(s, n.id).length, op = r.opinion || 0;
    var truce = r.truceYear != null && s.year - r.truceYear < C.truceYears;     // 和平のあとしばらくは戦わない
    var busy = C.aiBusyRegions / (C.aiBusyRegions + Math.max(0, nReg - 3));     // 大きな国ほど、新しい戦争を始めにくい
    var border = RK.borders(s, n.id, m.id);
    if (r.status === 'ally') {
      // 同盟の裏切り：自分がずっと強くなり、関係が悪く、国境が接しているとき
      var want = (mine > theirs * C.aiBetrayRatio && op < C.aiBetrayOpinion) || (mine > theirs * C.aiBetrayGreed && op < C.aiGreedOpinion);
      if (border && want && Math.random() < chance(C.aiBetrayChance * busy)) {
        var targets = RK.ownedRegions(s, m.id).filter(function (id) {
          return RK.ownedRegions(s, n.id).some(function (x) { return RK.canReach(s, n.id, x, id); });
        }).sort(function (a, b) { return RK.defense(s, a) - RK.defense(s, b); });
        if (n.aiStyle === 'expand' && targets.length && Math.random() < C.aiSurpriseShare && RK.invadesUsed(s, n.id) < RK.invadesPerTurn(s)) RK.betray(s, n.id, targets[0]);
        else RK.breakAlliance(s, n.id, m.id);
      }
      return;
    }
    if (r.status === 'peace' && !truce && r.brokeTurn !== s.turn && border && mine > theirs * C.aiWarRatio &&
        Math.random() < chance((n.aiStyle === 'expand' ? C.aiWarChance[0] : C.aiWarChance[1]) * (r.trade ? 0.3 : 1) * busy * (op > 30 ? 0.5 : 1) * (RK.deterOf(s, m.id) > 0 ? 0.2 : 1))) {   // 核抑止
      RK.declareWar(s, n.id, m.id);
    } else if (r.status === 'war' && (mine < theirs * 0.7 || s.year - (r.sinceYear != null ? r.sinceYear : s.year) >= C.truceYears) && Math.random() < chance(0.4)) {
      // 負けそうなとき、または100年以上続いた戦争は、和平しやすい
      r.status = 'peace'; r.truceYear = s.year;
      RK.addLog(s, nm(n.id) + 'と' + nm(m.id) + 'が和平した。');
    } else if (r.status === 'peace' && m.id !== s.playerId && op > C.aiAllyOpinion && !RK.atWar(s, n.id, m.id) && Math.random() < chance(0.15)) {
      // AIどうしは、関係がよいと同盟を結ぶことがある
      if (Math.random() < RK.acceptChance(s, n.id, m.id, 0.6)) { r.status = 'ally'; r.allyYear = s.year; RK.addLog(s, nm(n.id) + 'と' + nm(m.id) + 'が同盟を結んだ。'); }
    } else if (r.status !== 'war' && !r.trade && m.id !== s.playerId && border &&
               Math.random() < chance(n.aiStyle === 'trade' ? C.aiTradeChance[0] : C.aiTradeChance[1])) {
      // AIどうしも、となりの国と交易協定を結ぶ（交易の多い国ほど豊かになり、疫病も広がりやすい）。調整：前はAIどうしの交易がなかった
      if (Math.random() < RK.acceptChance(s, n.id, m.id, 0.7)) { r.trade = true; RK.addOpinion(s, n.id, m.id, 5); }
    }
  });
};

// ---- 新しい国が現れる・反乱 ----
// 国 mid を地域 rid に登場させる（すでに滅んだ国なら復活）。techFrom の国の技術を受けつぐ
RK.activateNation = function (s, mid, rid, techFrom, name) {
  var old = s.regions[rid].owner;
  var prevName = s.nations[mid] && s.nations[mid].name;
  s.nations[mid] = RK.freshNation(RK.nationDef(mid));
  // 国名：指定があればそれ、なければ史実でその年ごろの名前（data/dynasties.js）、なければ前の名前
  s.nations[mid].name = name || (RK.dynNameAt && RK.dynNameAt(mid, s.year)) || prevName || undefined;
  if (techFrom && s.nations[techFrom]) s.nations[techFrom].techs.forEach(function (t) {
    if (s.nations[mid].techs.indexOf(t) < 0) s.nations[mid].techs.push(t);
  });
  RK.DATA.nations.forEach(function (n) {
    if (n.id !== mid) { var r = RK.rel(s, mid, n.id); r.status = 'peace'; r.trade = false; }
  });
  s.regions[rid].owner = mid;
  s.regions[rid].since = s.year;            // いつからその国が治めているか（新しい国の出現・独立に使う）
  s.capitals = s.capitals || {};
  s.capitals[mid] = rid;                    // 現れた地域が、その国の本拠地になる
  s.dyn = s.dyn || {}; s.dyn[mid] = s.dyn[mid] || { done: {} }; s.dyn[mid].born = true;
  return old;
};

// 反乱：本拠地以外の地域が1つ離れていく。その地域を本拠地とする国があれば、その国として独立する
RK.rebel = function (s, nid) {
  var regs = RK.ownedRegions(s, nid).filter(function (id) { return !RK.isHome(s, id, nid); });
  if (!regs.length) return;
  // 本拠地から遠い地域ほど反乱が起きやすい（重み ＝（歩数＋1）の2乗）
  var dist = RK.capitalDist(s, nid), w = regs.map(function (id) { var d = dist[id] != null ? dist[id] : 8; return (d + 1) * (d + 1); });
  var tot = w.reduce(function (a, b) { return a + b; }, 0), x = Math.random() * tot, k = 0;
  while (k < regs.length - 1 && x >= w[k]) { x -= w[k]; k++; }
  var rid = regs[k];
  // 反乱の動き：その地域の独立の気運が大きく上がる（100になると独立する。src/independence.js）
  var r = s.regions[rid];
  r.unrest = Math.min(100, (r.unrest || 0) + RK.DATA.config.rebelUnrest);
  RK.addLog(s, nm(nid) + 'の' + RK.regionDef(rid).name + 'で反乱が起きた（独立の気運 ' + Math.round(r.unrest) + '/100）。');
};

// 文化が高い国の申し出は受け入れられやすい（同盟・交易の確率に足す。最大 +0.3）
RK.cultureDiplo = function (s, nid) {
  return Math.min(0.3, (s.nations[nid].culture || 0) / RK.DATA.config.cultureDiploDiv);
};

// 軍の分散：地域が多い国は、軍をあちこちに置くので、1つの戦い（攻める・守る）に出せる分が減る
// 倍率 =（spreadBase ÷ (地域の数＋spreadBase−1)）の「薄まりの強さ」乗。強さは鉄道（効果）と道路（建物）で小さくなる（data/unlocks.js）
RK.spreadExp = function (s, nid) {
  var C = RK.DATA.config, regs = RK.ownedRegions(s, nid);
  var e = C.spreadExp - RK.unlockFx(s, nid, 'spread') - RK.bldSpread(s, regs);   // 鉄道（効果）と道路（建物）。data/unlocks.js の fx.spread
  return Math.max(C.spreadExpMin, e);
};
RK.armySpread = function (s, nid) {
  var b = RK.DATA.config.spreadBase, n = Math.max(1, RK.ownedRegions(s, nid).length);
  if (n <= 1) return 1;
  return Math.min(1, Math.pow(b / (n + b - 1), RK.spreadExp(s, nid)));
};
