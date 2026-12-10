// ===== ゲーム状態の作成・年の表示・集計 =====
var RK = window.RK = window.RK || {};

// 年を「紀元前500年」「紀元2026年」の形にする
RK.fmtYear = function (y) { return y < 0 ? '紀元前' + (-y) + '年' : '紀元' + y + '年'; };

// 新しいゲームを作る
// dynasty：国名を時代に合わせて 'auto'（自動で変える）か 'fixed'（固定する）
RK.newGame = function (playerId, speed, dynasty) {
  var D = RK.DATA;
  if (playerId !== 'custom' && RK.registerCustom) RK.registerCustom(null);   // 前に作った国を一覧から消す
  var s = {
    turn: 1, year: D.config.startYear, playerId: playerId,
    ap: D.config.baseAP, over: false, settings: { summary: true, speed: speed || 'normal', dynasty: dynasty || 'auto' },
    regions: {}, nations: {}, diplo: {}, log: [], events: {}, pending: [], techFirst: {}, capitals: {}, dyn: {}, dynHist: {}
  };
  D.regions.forEach(function (r) {
    s.regions[r.id] = { owner: r.start.owner, pop: r.start.pop, farm: 0, city: 0, since: D.config.startYear - 200, unrest: 0 };   // 最初の領土は、ずっと前から治めていることにする
  });
  D.nations.forEach(function (n) { if (D.regions.some(function (r) { return r.start.owner === n.id; })) s.dyn[n.id] = { done: {}, born: true }; });
  D.nations.forEach(function (n) {
    s.nations[n.id] = RK.freshNation(n);
    var cap = RK.dataCapital(n.id);
    if (cap) s.capitals[n.id] = cap;
  });
  RK.initDev(s);                              // 地域の開発度（人口の上限に効く）
  var n0 = RK.nName(s, playerId), g0 = RK.groupName(playerId);
  RK.addLog(s, 'ゲーム開始。あなたは「' + n0 + '」' + (g0 !== n0 ? '（' + g0 + '）' : '') + 'を導きます。');
  s.chron = [];
  RK.chron(s, 'start', RK.fmtYear(s.year) + '、' + RK.nName(s, playerId) + (g0 !== n0 ? '（' + g0 + '）' : '') + 'の歩みが始まった', s.year, [playerId]);
  s.change = RK.changeScore(s); s.changeHist = [[s.year, s.change.total]];
  s.ap = RK.apFor(s, playerId).total;
  s.turnStart = RK.snapshot(s);
  return s;
};

// ---- id から データを引く（速くするため、id → データ の表を作っておく） ----
// データの一覧が入れかわったり（自分で作った国の登録）、数が変わったりしたら、表を作り直す
RK.makeLookup = function (getList) {
  var list = null, len = -1, map = {};
  return function (id) {
    var a = getList();
    if (a !== list || a.length !== len) {
      list = a; len = a.length; map = {};
      a.forEach(function (x) { map[x.id] = x; });
    }
    return map[id];
  };
};
RK.nationDef = RK.makeLookup(function () { return RK.DATA.nations; });
RK.regionDef = RK.makeLookup(function () { return RK.DATA.regions; });

// 年表に1行書く
RK.addLog = function (s, text, year) { s.log.push({ year: year != null ? year : s.year, text: text }); };

// ---- 時代と1ターンの年数（data/timeline.js） ----
// いまの年から次のターンまでの年数。期間の区切りの年でかならず止まり、区切りまでを同じくらいの年数で割る
RK.turnYears = function (s, year) {
  var T = RK.DATA.timeline, y = year != null ? year : s.year, endY = RK.DATA.config.endYear;
  var sp = T.speeds[(s.settings && s.settings.speed) || 'normal'] || T.speeds.normal;
  var seg = T.segments.filter(function (g) { return y >= g.from && y < g.to; })[0] || T.segments[T.segments.length - 1];
  var stop = Math.min(seg.to, endY), want = Math.max(1, seg.years * sp.mult);
  var left = Math.max(1, Math.round((stop - y) / want));          // 区切りまでに残るターン数
  return Math.max(1, Math.min(stop - y, Math.round((stop - y) / left)));
};
// ターンの年数の、25年に対する倍率（成長や行動の効果を年数に合わせるのに使う）
RK.yearFactor = function (s) { return RK.turnYears(s) / 25; };
// その年の時代
RK.eraOf = function (year) {
  var e = RK.DATA.timeline.eras, cur = e[0];
  e.forEach(function (x) { if (year >= x.from) cur = x; });
  return cur;
};

// ある国の地域のid一覧
RK.ownedRegions = function (s, nid) {
  var R = RK.DATA.regions, out = [];
  for (var i = 0; i < R.length; i++) if (s.regions[R[i].id].owner === nid) out.push(R[i].id);
  return out;
};

// ある国の人口の合計（万人）
RK.nationPop = function (s, nid) {
  return RK.ownedRegions(s, nid).reduce(function (sum, id) { return sum + s.regions[id].pop; }, 0);
};

// ---- 技術 ----
RK.techDef = RK.makeLookup(function () { return RK.DATA.techs; });
RK.hasTech = function (s, nid, tid) { return s.nations[nid].techs.indexOf(tid) >= 0; };

// 持っている技術の効果の合計（key = income / farmCap / power / growth）
RK.techMod = function (s, nid, key) {
  if (!nid) return 0;
  return s.nations[nid].techs.reduce(function (sum, tid) {
    var m = RK.techDef(tid).mod; return sum + (m[key] || 0);
  }, 0) + (key === 'income' && RK.unlockFx ? RK.unlockFx(s, nid, 'income') : 0);   // アンロックの効果（人工知能など。data/unlocks.js）
};

// 研究できない理由（できるなら null）
RK.techError = function (s, nid, tid) {
  var t = RK.techDef(tid);
  if (!t) return '技術がない';
  if (RK.hasTech(s, nid, tid)) return 'もう持っている';
  var need = t.requires.filter(function (r) { return !RK.hasTech(s, nid, r); });
  if (need.length) return '先に必要：' + need.map(function (r) { return RK.techDef(r).name; }).join('、');
  var C = RK.DATA.config;
  if (t.histYear >= C.startYear && s.year < t.histYear - C.techMaxEarly)
    return '時代が早すぎる（史実は' + RK.fmtYear(t.histYear) + 'ごろ。' + RK.fmtYear(t.histYear - C.techMaxEarly) + 'から研究できる）';
  return null;
};
RK.techAvailable = function (s, nid) {
  return RK.DATA.techs.filter(function (t) { return !RK.techError(s, nid, t.id); });
};

// 研究に必要なポイント。ほかの国がすでに持っている技術は伝わってくるので安くなる（1国につき-15%、最大-60%）
// 生きている国（地域を持っている国）を、地域を1回見るだけで集める { 国のid: true }
RK.aliveSet = function (s) {
  var R = RK.DATA.regions, set = {};
  for (var i = 0; i < R.length; i++) { var o = s.regions[R[i].id].owner; if (o) set[o] = true; }
  return set;
};
RK.techCost = function (s, nid, tid) {
  var live = RK.aliveSet(s), others = 0;
  Object.keys(live).forEach(function (id) { if (id !== nid && s.nations[id] && RK.hasTech(s, id, tid)) others++; });
  var t = RK.techDef(tid), C = RK.DATA.config;
  var era = (C.eraCostMult || {})[t.era] || 1;                       // 時代が進むほど高くなる
  var early = t.histYear >= C.startYear ? Math.pow(2, Math.max(0, t.histYear - s.year) / C.techEarlyYears) : 1;   // 史実より早いほど高くなる
  return Math.round(t.cost * era * early * (1 - Math.min(0.6, 0.15 * others)) * 10) / 10;
};

// 行動1回ぶんの研究ポイント
RK.researchPoints = function (s, nid) {
  var C = RK.DATA.config;
  return (C.researchBase + C.researchSqrt * Math.sqrt(Math.max(0, s.nations[nid].econ))) * (1 + RK.polMod(s, nid, 'research') + RK.schoolBonus(s, nid) + RK.bldResearch(s, nid) + RK.unlockFx(s, nid, 'research')) * RK.yearFactor(s);   // ターンの年数に合わせる。学校・大学で増える
};

// 研究を進める。完成したら技術を手に入れる
RK.research = function (s, nid, tid, pts) {
  var n = s.nations[nid], t = RK.techDef(tid);
  n.progress[tid] = (n.progress[tid] || 0) + (pts != null ? pts : RK.researchPoints(s, nid));
  n.researching = tid;                                  // 自動の研究は、最後に研究した技術を続ける
  var cost = RK.techCost(s, nid, tid);
  if (n.progress[tid] < cost) {
    return '「' + t.name + '」の研究を進めた（' + Math.round(n.progress[tid] * 10) / 10 + '/' + cost + '）。';
  }
  RK.completeTech(s, nid, tid);
  return null;
};

// 研究ポイントを自動で足す（毎ターンの自然な伸び・方針「技術振興」・技術やイベントの効果）。
// 最後に研究していた技術を続け、なければ、いちばん安い研究できる技術に入れる。足した先の技術のidを返す
RK.addResearch = function (s, nid, pts) {
  if (!(pts > 0)) return null;
  var n = s.nations[nid], tid = n.researching;
  if (!tid || RK.techError(s, nid, tid)) {
    var av = RK.techAvailable(s, nid).sort(function (a, b) { return RK.techCost(s, nid, a.id) - RK.techCost(s, nid, b.id); });
    tid = av.length ? av[0].id : null;
  }
  if (!tid) return null;
  n.progress[tid] = (n.progress[tid] || 0) + pts;
  if (n.progress[tid] >= RK.techCost(s, nid, tid)) RK.completeTech(s, nid, tid);
  return tid;
};

// 技術を手に入れる
RK.completeTech = function (s, nid, tid) {
  var n = s.nations[nid], t = RK.techDef(tid);
  if (RK.hasTech(s, nid, tid)) return;
  n.techs.push(tid);
  if (n.researching === tid) n.researching = null;
  delete n.progress[tid];
  s.techFirst = s.techFirst || {};
  if (!s.techFirst[tid]) { s.techFirst[tid] = { year: s.year, nation: nid }; if (t.histYear >= RK.DATA.config.startYear && RK.chron) RK.chron(s, 'tech', RK.nName(s, nid) + 'が世界で最初に「' + t.name + '」を手に入れた（史実では' + RK.fmtYear(t.histYear) + 'ごろ）。', s.year, [nid]); }   // 世界で最初の発明（レポート用）
  var g = t.gain || {};
  Object.keys(g).forEach(function (k) {
    if (k === 'tech') return;                               // 技術の gain.tech は、研究ポイントとしてあとで足す
    n[k] = Math.min(k === 'stability' ? 10 : 1e9, n[k] + g[k]);
  });
  n.tech = n.techs.length;
  var diff = s.year - t.histYear;
  var early = t.histYear < RK.DATA.config.startYear;   // ゲーム開始より前の発明は、早い遅いを比べない
  var cmp = early ? '史実ではゲーム開始前に実現ずみ' : Math.abs(diff) < 13 ? '史実とほぼ同じ時期' : (diff < 0 ? '史実より' + (-diff) + '年早い' : '史実より' + diff + '年遅い');
  RK.addLog(s, RK.nName(s, nid) + 'が「' + t.name + '」を手に入れた。（史実：' + RK.fmtYear(t.histYear) + 'ごろ → ' + cmp + '）');
  var ul = RK.techUnlocks ? RK.techUnlocks(tid) : [];
  if (ul.length && nid === s.playerId && !s.aiAll)                       // アンロックされたものを知らせる（data/unlocks.js）
    s.pending.push({ type: 'notice', title: '🔓 「' + t.name + '」で使えるようになったもの',
      lines: ul.map(function (u) { return u.icon + ' ' + u.name + '（' + RK.KIND_NAME[u.kind] + '）：' + u.desc; }),
      hint: ul.map(RK.unlockHint).filter(function (x) { return x; }).join(' ') });
  if (g.tech) RK.addResearch(s, nid, g.tech * RK.DATA.config.techGainPoints);
};

// 国の数値を、データの start から新しく作る
RK.freshNation = function (n) {
  return Object.assign({}, n.start, { techs: (n.start.techs || []).slice(), progress: {}, policies: [],
                                      rep: RK.DATA.config.repStart, gold: n.start.econ * RK.DATA.config.startGold, tax: 'normal' });
};

// 国の本拠地（首都）。nations.js の home、なければ regions.js で最初にその国を持ち主にした地域
// データで決まっている最初の本拠地（nations.js の home、なければ regions.js で最初にその国を持ち主にした地域）
RK.dataCapital = function (nid) {
  var d = RK.nationDef(nid);
  if (d && d.home) return d.home;
  var r = RK.DATA.regions.filter(function (r) { return r.start.owner === nid; })[0];
  return r ? r.id : null;
};
// いまの本拠地（ゲームの中で動く：遷都・取られたときに移る）
RK.capitalOf = function (s, nid) {
  return (s && s.capitals && s.capitals[nid]) || RK.dataCapital(nid);
};
RK.isHome = function (s, rid, nid) { return RK.capitalOf(s, nid) === rid; };
// 本拠地を、残っている地域でいちばん人口の多いところへ移す（取られたとき・古いセーブ）
RK.relocateCapital = function (s, nid) {
  var regs = RK.ownedRegions(s, nid).sort(function (a, b) { return s.regions[b].pop - s.regions[a].pop; });
  if (regs.length) { s.capitals = s.capitals || {}; s.capitals[nid] = regs[0]; }
  return regs[0] || null;
};

// ---- 国家方針 ----
RK.policyDef = RK.makeLookup(function () { return RK.DATA.policies; });
// 方針の枠の数（技術の数で増える）
RK.policySlots = function (s, nid) {
  var n = s.nations[nid].techs.length, k = 0;
  RK.DATA.policySlots.forEach(function (x) { if (n >= x.techs) k = x.slots; });
  return k;
};
RK.policiesOf = function (s, nid) {
  var st = s.nations[nid];
  st.policies = st.policies || [];
  return st.policies.slice(0, RK.policySlots(s, nid)).filter(function (x) { return x; });
};
// 方針の効果の合計（足し算のもの）
RK.polMod = function (s, nid, key) {
  if (!nid || !s.nations[nid]) return 0;
  return RK.policiesOf(s, nid).reduce(function (sum, id) { return sum + (RK.policyDef(id).fx[key] || 0); }, 0);
};
// 方針の効果（かけ算のもの：反乱の起きやすさ）
RK.polMult = function (s, nid, key) {
  return RK.policiesOf(s, nid).reduce(function (m, id) { var v = RK.policyDef(id).fx[key]; return v != null ? m * v : m; }, 1);
};
// 方針をえらぶ（slot 番目の枠に pid を入れる。null で空にする）。だめな理由を返す（よければ null）
RK.setPolicy = function (s, nid, slot, pid) {
  var st = s.nations[nid];
  st.policies = st.policies || [];
  if (slot >= RK.policySlots(s, nid)) return 'この枠はまだ使えない';
  var old = st.policies[slot] || null;
  if (old === pid) return null;
  if (pid && st.policies.indexOf(pid) >= 0) return '同じ方針は2つ選べない';
  if (pid && RK.techGate(s, nid, RK.policyDef(pid))) return RK.techGate(s, nid, RK.policyDef(pid));   // 技術でアンロックされる方針
  st.policies[slot] = pid;
  if (old) {                                     // 切りかえの混乱
    st.stability = Math.max(0, st.stability - RK.DATA.config.policyChangeCost);
    if (nid === s.playerId) RK.addLog(s, '国家方針を「' + RK.policyDef(old).name + '」から「' + (pid ? RK.policyDef(pid).name : 'なし') + '」に変えた（混乱で安定度 -' + RK.DATA.config.policyChangeCost + '）。');
  } else if (pid && nid === s.playerId) {
    RK.addLog(s, '国家方針「' + RK.policyDef(pid).name + '」を始めた。');
  }
  return null;
};
// AI：空いている枠に、性格に合わせた方針を入れる
RK.aiPolicies = function (s, n) {
  var order = RK.DATA.aiPolicies[n.aiStyle] || RK.DATA.aiPolicies.defend, st = s.nations[n.id];
  st.policies = st.policies || [];
  for (var i = 0; i < RK.policySlots(s, n.id); i++) {
    if (st.policies[i]) continue;
    var pick = order.filter(function (p) { return st.policies.indexOf(p) < 0 && !RK.techGate(s, n.id, RK.policyDef(p)); })[0];
    if (pick) RK.setPolicy(s, n.id, i, pick);
  }
};

// ---- 行動ポイント：基本 ＋ 地域の数 ＋ 経済の大きさ（上限あり）----
RK.apFor = function (s, nid) {
  var C = RK.DATA.config, st = s.nations[nid];
  var regs = RK.ownedRegions(s, nid).length;
  var fromReg = Math.min(C.apRegionMax, Math.floor(regs / C.apPerRegions));
  var fromEcon = 0;
  C.apEconSteps.forEach(function (v) { if (st.econ >= v) fromEcon++; });
  return { total: Math.min(C.apMax, C.baseAP + fromReg + fromEcon), base: C.baseAP, regions: fromReg, econ: fromEcon, nRegions: regs };
};

// 1つの地域の農業・都市レベルの上限（技術で上がる）
RK.maxBuild = function (s, nid) {
  var C = RK.DATA.config;
  return C.buildBase + Math.floor(s.nations[nid].techs.length / C.buildPerTechs);
};

// 「このターンの変化」用に、いまの数値を覚えておく
RK.snapshot = function (s) {
  var p = s.playerId, st = s.nations[p];
  return { pop: RK.nationPop(s, p), econ: st.econ, tech: st.tech, techs: st.techs.length, army: st.army, gold: RK.goldOf(s, p),
           stability: st.stability, culture: st.culture, regions: RK.ownedRegions(s, p).length, log: s.log.length, year: s.year };
};
