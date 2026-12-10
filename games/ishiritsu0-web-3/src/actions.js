// ===== プレイヤー（とAI）の行動 =====
// target : 'own'    = 自国の地域を1つ選ぶ
//          'region' = 好きな地域を1つ選ぶ（侵攻）
//          'nation' = 相手の国を1つ選ぶ（外交）
//          'tech'   = 技術を1つ選ぶ（研究）
//          なし     = 選ばない
// check  : やれない理由を文字で返す（やれるなら null）
// run    : 実行する。画面に出すメッセージを返す（自分で年表に書いたときは null）
// 新しい行動を足すときは、この配列に1つ書き足すだけ。
var RK = window.RK = window.RK || {};

RK.ACTIONS = [
  { id:'farm', label:'農業を広げる', cost:1, target:'own',
    desc:'地域の農業+1。人口の上限が増える。',
    check:function (s, nid, rid) { return s.regions[rid].farm >= RK.maxBuild(s, nid) ? '農業はいまの上限（' + RK.maxBuild(s, nid) + '）。技術が進むと上がる' : null; },
    run:function (s, nid, rid) { s.regions[rid].farm++; return RK.regionDef(rid).name + 'で農業を広げた。'; } },
  { id:'city', label:'都市をつくる', cost:1, target:'own',
    desc:'地域の都市+1。経済と守りが増え、安定度も少し上がる。',
    check:function (s, nid, rid) { return s.regions[rid].city >= RK.maxBuild(s, nid) ? '都市はいまの上限（' + RK.maxBuild(s, nid) + '）。技術が進むと上がる' : null; },
    run:function (s, nid, rid) {
      s.regions[rid].city++;
      s.nations[nid].stability = Math.min(10, s.nations[nid].stability + 0.3);
      return RK.regionDef(rid).name + 'に都市をつくった。';
    } },
  { id:'moveCapital', label:'★ 本拠地を移す（遷都）', cost:RK.DATA.config.moveCapitalAP, target:'own',
    desc:'この地域を新しい本拠地にする。本拠地は守りが強く、人口と収入が伸びやすい。移したターンは安定度が少し下がる。',
    check:function (s, nid, rid) { return RK.isHome(s, rid, nid) ? 'もう本拠地になっている' : null; },
    run:function (s, nid, rid) {
      var old = RK.capitalOf(s, nid);
      s.capitals[nid] = rid;
      s.nations[nid].stability = Math.max(0, s.nations[nid].stability - RK.DATA.config.moveCapitalStab);
      return '本拠地を' + (old ? RK.regionDef(old).name + 'から' : '') + RK.regionDef(rid).name + 'へ移した（遷都）。';
    } },
  { id:'garrison', label:'🛡 軍を置く', cost:1, target:'own',
    desc:'この地域に軍を置いて、独立運動を抑える。独立の気運がすぐ20下がり、50年のあいだ上がりにくくなる。軍事力を1.5使う。',
    check:function (s, nid, rid) {
      var r = s.regions[rid];
      if (RK.isHome(s, rid, nid)) return '本拠地では独立運動は起きない';
      if (r.garrisonUntil != null && r.garrisonUntil > s.year) return 'もう軍を置いている（' + RK.fmtYear(r.garrisonUntil) + 'まで）';
      if (s.nations[nid].army < RK.DATA.config.garrisonArmy + 1) return '軍事力が足りない';
      return null;
    },
    run:function (s, nid, rid) {
      var C = RK.DATA.config, r = s.regions[rid];
      s.nations[nid].army -= C.garrisonArmy;
      r.garrisonUntil = s.year + C.garrisonYears;
      r.unrest = Math.max(0, (r.unrest || 0) - C.garrisonCut);
      return RK.regionDef(rid).name + 'に軍を置いた（独立の気運 ' + Math.round(r.unrest) + '）。';
    } },
  { id:'appease', label:'🎁 なだめる', cost:1, target:'own',
    desc:'減税や祭りで住民をなだめる。独立の気運が25下がる。経済が5%減る。',
    check:function (s, nid, rid) {
      if (RK.isHome(s, rid, nid)) return '本拠地では独立運動は起きない';
      return (s.regions[rid].unrest || 0) < 5 ? '独立の気運はほとんどない' : null;
    },
    run:function (s, nid, rid) {
      var C = RK.DATA.config, r = s.regions[rid];
      r.unrest = Math.max(0, (r.unrest || 0) - C.appeaseCut);
      s.nations[nid].econ *= 1 - C.appeaseEcon;
      return RK.regionDef(rid).name + 'の住民をなだめた（独立の気運 ' + Math.round(r.unrest) + '）。';
    } },
  { id:'support', label:'✊ 独立運動を支援', cost:1, target:'region',
    desc:'ほかの国の地域の独立運動に、ひそかにお金を出す。その地域の独立の気運が25上がる。相手との関係は悪くなる。',
    check:function (s, nid, rid) {
      var o = s.regions[rid].owner, cost = Math.max(3, s.nations[nid].econ * RK.DATA.config.supportCost);
      if (RK.goldOf(s, nid) < cost) return '国庫のお金が足りない（' + (Math.round(cost * 10) / 10) + 'いる）';
      if (!o) return '無主の地域';
      if (o === nid) return '自国の地域';
      if (RK.isAlly(s, nid, o)) return '同盟国の地域は支援できない';
      if (RK.isHome(s, rid, o)) return '本拠地では独立運動は起きない';
      return null;
    },
    run:function (s, nid, rid) {
      var C = RK.DATA.config, r = s.regions[rid], o = r.owner;
      RK.spend(s, nid, Math.max(3, s.nations[nid].econ * C.supportCost));
      r.unrest = Math.min(100, (r.unrest || 0) + C.supportAdd);
      RK.addOpinion(s, nid, o, -C.supportOpinion);
      return RK.nName(s, o) + 'の' + RK.regionDef(rid).name + 'の独立運動を支援した（独立の気運 ' + Math.round(r.unrest) + '）。';
    } },
  { id:'research', label:'研究する', cost:1, target:'tech',
    desc:'選んだ技術の研究を進める。完成すると効果が出る。',
    check:function (s, nid, tid) { return RK.techError(s, nid, tid); },
    run:function (s, nid, tid) { return RK.research(s, nid, tid); } },
  { id:'army', label:'兵を集める（徴兵）', cost:1,
    desc:'自国の民から兵を集める。いちばん新しい歩兵が集まる（技術で変わる）。国庫のお金がかかり、維持費もかかる。安定度が少し下がる。',
    check:function (s, nid) { return RK.draftOffer(s, nid).n < 1 ? '国庫のお金が足りない' : null; },
    run:function (s, nid) {
      var o = RK.draftOffer(s, nid);
      RK.spend(s, nid, o.price);
      RK.addUnits(s, nid, o.weapon.id, o.n);
      s.nations[nid].stability = Math.max(0, s.nations[nid].stability - 0.2);
      return o.weapon.name + 'を' + o.n + '部隊集めた（' + (Math.round(o.price * 10) / 10) + '）。';
    } },
  { id:'merc', label:'💰 傭兵を雇う', cost:1,
    desc:'お金で兵を雇う。技術がなくても、自国かとなりの国が持つ、いちばん強い陸の兵器の部隊を雇える。値段はふつうの2倍。',
    check:function (s, nid) { var o = RK.mercOffer(s, nid); return RK.goldOf(s, nid) < o.price ? '国庫のお金が足りない（' + (Math.round(o.price * 10) / 10) + 'いる）' : null; },
    run:function (s, nid) {
      var o = RK.mercOffer(s, nid);
      RK.spend(s, nid, o.price);
      RK.addUnits(s, nid, o.weapon.id, o.n);
      return '傭兵（' + o.weapon.name + '）を' + o.n + '部隊雇った（' + (Math.round(o.price * 10) / 10) + '）。';
    } },
  { id:'invest', label:'📚 研究に投資', cost:0,
    desc:'国庫のお金で研究を進める（研究1回ぶんのポイント）。行動ポイントは使わない。1ターンに2回まで。',
    check:function (s, nid) {
      var st = s.nations[nid], C = RK.DATA.config;
      if (st.investTurn === s.turn && st.investCount >= C.investPerTurn) return 'このターンはもう投資した（' + C.investPerTurn + '回まで）';
      var cost = Math.max(3, st.econ * C.investCost);
      if (RK.goldOf(s, nid) < cost) return '国庫のお金が足りない（' + (Math.round(cost * 10) / 10) + 'いる）';
      return RK.techAvailable(s, nid).length ? null : '研究できる技術がない';
    },
    run:function (s, nid) {
      var st = s.nations[nid], C = RK.DATA.config, cost = Math.max(3, st.econ * C.investCost);
      RK.spend(s, nid, cost);
      if (st.investTurn !== s.turn) { st.investTurn = s.turn; st.investCount = 0; }
      st.investCount++;
      var tid = RK.addResearch(s, nid, RK.researchPoints(s, nid));
      return '研究に投資した（' + (Math.round(cost * 10) / 10) + '）' + (tid ? '：「' + RK.techDef(tid).name + '」が進んだ。' : '。');
    } },
  { id:'invade', label:'侵攻する', cost:1, target:'region',
    desc:'となりの無主地、または戦争中の国の地域を攻める。勝てば領土になる。',
    check:function (s, nid, rid) { return RK.invadeError(s, nid, rid); },
    run:function (s, nid, rid) { return RK.invade(s, nid, rid); } },
  { id:'joint', label:'🤝 共同侵攻', cost:1, target:'region',
    desc:'同盟国と一緒に攻める。同盟国の戦う力の4割が加わる。同盟国が相手と平和なら一緒に宣戦する（断られることもある）。',
    check:function (s, nid, rid) { var e = RK.invadeError(s, nid, rid); if (e) return e; return RK.jointPartners(s, nid, rid).length ? null : '一緒に攻められる同盟国がいない'; },
    run:function (s, nid, rid) { return RK.jointInvade(s, nid, rid); } },
  { id:'betray', label:'⚡ 奇襲する', cost:1, target:'region',
    desc:'同盟国の地域にいきなり攻めこむ。最初の戦いは攻撃力1.5倍。評判が大きく下がり、自国の安定度も下がる。',
    check:function (s, nid, rid) {
      var o = s.regions[rid].owner;
      if (!o || !RK.isAlly(s, nid, o)) return '同盟国の地域ではない';
      if (RK.invadesUsed(s, nid) >= RK.invadesPerTurn(s)) return 'このターンはもう侵攻した';
      return RK.ownedRegions(s, nid).some(function (x) { return RK.canReach(s, nid, x, rid); }) ? null : '自国の領土に接していない';
    },
    run:function (s, nid, rid) { return RK.betray(s, nid, rid); } },
  { id:'breakAlly', label:'同盟の破棄', cost:1, target:'nation',
    desc:'正式に同盟をやめる。次のターンから宣戦できる。評判が少し下がる。',
    check:function (s, nid, tid) { return RK.isAlly(s, nid, tid) ? null : '同盟国ではない'; },
    run:function (s, nid, tid) { return RK.breakAlliance(s, nid, tid); } },
  { id:'declare', label:'宣戦布告', cost:1, target:'nation',
    desc:'戦争を始める。戦争中の相手の地域に侵攻できる。',
    check:function (s, nid, tid) { return RK.declareError(s, nid, tid); },
    run:function (s, nid, tid) { return RK.declareWar(s, nid, tid); } },
  { id:'peace', label:'和平', cost:1, target:'nation',
    desc:'戦争をやめる。相手が受けるとは限らない。',
    check:function (s, nid, tid) { return RK.rel(s, nid, tid).status === 'war' ? null : '戦争中ではない'; },
    run:function (s, nid, tid) { return RK.makePeace(s, nid, tid); } },
  { id:'alliance', label:'同盟', cost:1, target:'nation',
    desc:'同盟を結ぶ。攻め合えず、守りを助け合い、安定度も少し上がる。',
    check:function (s, nid, tid) {
      var st = RK.rel(s, nid, tid).status;
      return st === 'peace' ? null : (st === 'war' ? '戦争中は結べない' : 'すでに同盟中');
    },
    run:function (s, nid, tid) { return RK.makeAlliance(s, nid, tid); } },
  { id:'gift', label:'🎁 贈り物', cost:1, target:'nation',
    desc:'国庫のお金を贈って、関係を良くする（関係の良さ +12）。お金は相手の国庫に入る。',
    check:function (s, nid, tid) {
      var cost = Math.max(2, s.nations[nid].econ * RK.DATA.config.giftCost);
      if (RK.atWar(s, nid, tid)) return '戦争中は贈れない';
      return RK.goldOf(s, nid) < cost ? '国庫のお金が足りない（' + (Math.round(cost * 10) / 10) + 'いる）' : null;
    },
    run:function (s, nid, tid) {
      var C = RK.DATA.config, cost = Math.max(2, s.nations[nid].econ * C.giftCost);
      RK.spend(s, nid, cost);
      s.nations[tid].gold = RK.goldOf(s, tid) + cost;
      RK.addOpinion(s, nid, tid, C.giftOpinion);
      return RK.nName(s, tid) + 'に贈り物をした（' + (Math.round(cost * 10) / 10) + '）。関係が良くなった。';
    } },
  { id:'trade', label:'交易協定', cost:1, target:'nation',
    desc:'お互いの収入が10%増える。',
    check:function (s, nid, tid) {
      var r = RK.rel(s, nid, tid);
      return r.status === 'war' ? '戦争中は結べない' : (r.trade ? 'すでに交易中' : null);
    },
    run:function (s, nid, tid) { return RK.makeTrade(s, nid, tid); } }
];

// 建物（data/weapons.js の buildings）を建てる行動：id は 'b_城壁のid' など
RK.DATA.buildings.forEach(function (b) {
  RK.ACTIONS.push({ id:'b_' + b.id, label:b.icon + ' ' + b.name + 'をつくる', cost:1, target:'own', building:b.id,
    desc:b.desc + '（国庫のお金がかかる）',
    check:function (s, nid, rid) {
      if (RK.techGate(s, nid, b)) return RK.techGate(s, nid, b);    // 技術でアンロックされる建物（data/unlocks.js）
      var lv = RK.bldLevel(s.regions[rid], b.id);
      if (lv >= b.max) return b.name + 'はもう最高（レベル' + b.max + '）';
      var cost = RK.bldCost(s, rid, b.id);
      return RK.goldOf(s, nid) < cost ? '国庫のお金が足りない（' + cost + 'いる）' : null;
    },
    run:function (s, nid, rid) {
      var r = s.regions[rid], cost = RK.bldCost(s, rid, b.id);
      RK.spend(s, nid, cost);
      r.bld = r.bld || {}; r.bld[b.id] = (r.bld[b.id] || 0) + 1;
      return RK.regionDef(rid).name + 'に' + b.name + 'をつくった（レベル' + r.bld[b.id] + '、' + cost + '）。';
    } });
});

RK.actionDef = function (id) {
  return RK.ACTIONS.filter(function (a) { return a.id === id; })[0];
};

// やれない理由（やれるなら null）
RK.checkAction = function (s, nid, id, target) {
  var a = RK.actionDef(id);
  if (!a) return '不明な行動';
  if (s.over) return 'ゲームは終了した';
  if (nid === s.playerId && s.ap < a.cost) return '行動ポイントが足りない';
  if (a.target === 'own' && (!target || s.regions[target].owner !== nid)) return '自国の地域を選んでください';
  if (a.target === 'region' && !target) return '地図で地域を選んでください';
  if (a.target === 'nation' && (!target || target === nid || !RK.alive(s, target))) return '相手の国がない';
  return a.check ? a.check(s, nid, target) : null;
};

// 行動を実行する。成功したら true
RK.doAction = function (s, nid, id, target) {
  if (RK.checkAction(s, nid, id, target)) return false;
  var a = RK.actionDef(id);
  if (nid === s.playerId) s.ap -= a.cost;
  var msg = a.run(s, nid, target);
  if (msg && nid === s.playerId) RK.addLog(s, msg);
  return true;
};

// 「兵を集める」1回で集まる部隊の数（国が豊かなほど多く集められる）
RK.recruitAmount = function (s, nid) {
  var C = RK.DATA.config;
  // 軍はたくわえる数値なので、1回の増え方はターンの年数で変えない（維持費で上限が決まる）
  return Math.max(1, Math.round(C.recruitBase + C.recruitEcon * Math.sqrt(Math.max(0, s.nations[nid].econ))));
};
// 軍の維持費（25年あたり、国庫から払う。src/military.js）
RK.armyUpkeep = function (s, nid) { return RK.unitUpkeep(s, nid); };
