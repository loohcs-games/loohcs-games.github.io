// ===== 技術でアンロックされる行動と偉業：植民・借金・空爆・諜報・月面着陸 =====
// 数値は data/unlocks.js。どの技術で使えるかは data/techs.js の unlocks。
// ほかに：借金の返済（毎ターン）、諜報で見える情報、核抑止、AIがアンロックを使う（建物・植民・月面着陸）
var RK = window.RK = window.RK || {};

function uaEsc(t) { return String(t).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function ua1(v) { return Math.round(v * 10) / 10; }
function U(id) { return RK.unlockDef(id); }
function gate(s, nid, uid) { return RK.hasUnlock(s, nid, uid) ? null : RK.unlockNeed(uid); }

// ---- 植民：海の道でつながった無主の地域 ----
RK.colonyTargets = function (s, nid) {
  var adj = RK.adjacency(), mine = RK.ownedRegions(s, nid), out = [];
  RK.DATA.regions.forEach(function (rd) {
    if (s.regions[rd.id].owner) return;
    if (mine.some(function (x) { return adj.sea[x] && adj.sea[x][rd.id]; })) out.push(rd.id);
  });
  return out;
};
RK.colonyCost = function (s, rid) { var u = U('colonize'); return Math.round((u.priceBase + u.pricePop * s.regions[rid].pop) * 10) / 10; };

// ---- 借金 ----
RK.loanOf = function (s, nid) { return s.nations[nid].loan || null; };
// 毎ターン（resolve の国庫のあと）：返す年が来たら返す。返せなければ安定度が下がり、残りを持ちこす
RK.stepLoan = function (s, nid) {
  var st = s.nations[nid], L = st.loan, u = U('loan');
  if (!L || s.year < L.due) return;
  var g = RK.goldOf(s, nid);
  if (g >= L.owe) {
    st.gold = g - L.owe; st.loan = null;
    if (nid === s.playerId) RK.addLog(s, '借金を返した（' + ua1(L.owe) + '）。');
  } else {
    L.owe -= g; st.gold = 0; L.due = s.year + u.extendYears;
    st.stability = Math.max(0, st.stability - u.failStab);
    if (nid === s.playerId) {
      RK.addLog(s, '借金を返しきれなかった。安定度 −' + u.failStab + '。残り ' + ua1(L.owe) + ' は' + RK.fmtYear(L.due) + 'に持ちこし。');
      if (!s.aiAll) s.pending.push({ type: 'notice', title: '🏦 借金を返しきれなかった', lines: ['国庫が足りず、残り ' + ua1(L.owe) + ' を' + RK.fmtYear(L.due) + 'に持ちこした。安定度が ' + u.failStab + ' 下がった。'] });
    }
  }
};

// ---- 空爆：自国から range 歩以内 ----
RK.fighterCount = function (s, nid) {
  var u = RK.unitsOf(s, nid), n = 0;
  Object.keys(u).forEach(function (k) { var w = RK.weaponDef(k); if (w && w.kind === 'air') n += u[k]; });
  return n;
};
RK.stepsFrom = function (s, nid, rid) {
  var D = RK.distTable(), best = null;
  RK.ownedRegions(s, nid).forEach(function (x) { var d = D[x] && D[x][rid]; if (d != null && (best == null || d < best)) best = d; });
  return best;
};

// ---- 諜報 ----
// nid が tid のくわしい情報を見られるか（諜報をした・人工衛星がある）
RK.hasIntel = function (s, nid, tid) {
  if (!nid || !tid || !s.nations[nid]) return false;
  if (RK.unlockFx(s, nid, 'intelAll') > 0) return true;
  var I = s.nations[nid].intel;
  return !!(I && I[tid] != null && I[tid] > s.year);
};
// AIの国 tid が、次に攻めそうな地域（勝率が aiMinChance 以上で、いちばん勝てそうなところ）
RK.likelyTarget = function (s, tid) {
  var best = null, minP = RK.DATA.battle.aiMinChance;
  RK.invadeTargets(s, tid).forEach(function (id) {
    var p = RK.battleOdds(s, tid, id).p;
    if (p >= Math.max(minP, RK.deterOf(s, s.regions[id].owner)) && (!best || p > best.p)) best = { rid: id, p: p };
  });
  return best;
};
// くわしい情報（HTML）
RK.intelHtml = function (s, tid) {
  var st = s.nations[tid], u = RK.unitsOf(s, tid);
  var list = Object.keys(u).filter(function (k) { return u[k] >= 0.5; }).sort(function (a, b) { return u[b] - u[a]; });
  var gens = RK.peopleOf ? RK.peopleOf(s, tid).map(function (d) { return d.name; }) : [];
  var lt = RK.likelyTarget(s, tid);
  return '<div class="intel small">🔍 <b>諜報</b>　兵器：' + list.map(function (k) { var w = RK.weaponDef(k); return w.icon + uaEsc(w.name) + ' ' + Math.round(u[k]); }).join('・') +
    '　国庫 ' + ua1(RK.goldOf(s, tid)) + '　技術の時代 ' + RK.DATA.eras[RK.techEra(s, tid)] + '　安定度 ' + ua1(st.stability) +
    (gens.length ? '　偉人 ' + uaEsc(gens.join('・')) : '') +
    '<br>次に攻めてきそうな地域：' + (lt ? '<b>' + uaEsc(RK.regionDef(lt.rid).name) + '</b>（' + uaEsc(RK.nName(s, s.regions[lt.rid].owner) || '無主') + '・勝率 ' + Math.round(lt.p * 100) + '%）' : 'いまは攻められる地域がない') + '</div>';
};

// ---- 核抑止：AIがその国を攻めるのに必要な勝率（なければ0） ----
RK.deterOf = function (s, nid) { return nid ? RK.unlockFx(s, nid, 'deter') : 0; };

// ---- 偉業 ----
RK.wonderDone = function (s, uid) { return s.wonders && s.wonders[uid]; };
RK.moonCost = function (s, nid) { return Math.max(20, Math.round(s.nations[nid].econ * U('moon').priceEcon)); };

// ---- 行動 ----
RK.ACTIONS.push(
  { id:'colonize', label:'⛵ 植民', cost:U('colonize').ap, target:'region', unlock:'colonize',
    desc:U('colonize').desc,
    check:function (s, nid, rid) {
      var g = gate(s, nid, 'colonize'); if (g) return g;
      if (s.regions[rid].owner) return '無主の地域ではない';
      if (RK.colonyTargets(s, nid).indexOf(rid) < 0) return '海の道で自国とつながっていない';
      var c = RK.colonyCost(s, rid);
      return RK.goldOf(s, nid) < c ? '国庫のお金が足りない（' + c + 'いる）' : null;
    },
    run:function (s, nid, rid) {
      var c = RK.colonyCost(s, rid), r = s.regions[rid];
      RK.spend(s, nid, c);
      r.owner = nid; r.since = s.year; r.unrest = 0;
      var text = RK.nName(s, nid) + 'が' + RK.regionDef(rid).name + 'に植民した。';
      RK.chron(s, 'birth', text, s.year, [nid]);
      return text.replace('。', '（' + c + '）。');
    } },
  { id:'loan', label:'🏦 借金', cost:U('loan').ap, unlock:'loan',
    desc:U('loan').desc,
    check:function (s, nid) {
      var g = gate(s, nid, 'loan'); if (g) return g;
      var L = RK.loanOf(s, nid);
      return L ? 'まだ借金を返していない（' + ua1(L.owe) + '、' + RK.fmtYear(L.due) + 'に返す）' : null;
    },
    run:function (s, nid) {
      var u = U('loan'), st = s.nations[nid], amt = Math.max(5, Math.round(st.econ * u.amount * 10) / 10);
      st.gold = RK.goldOf(s, nid) + amt;
      st.loan = { owe: Math.round(amt * (1 + u.interest) * 10) / 10, due: s.year + u.years };
      return amt + 'を借りた（' + RK.fmtYear(st.loan.due) + 'に ' + st.loan.owe + ' を返す）。';
    } },
  { id:'airstrike', label:'✈ 空爆', cost:U('airstrike').ap, target:'region', unlock:'airstrike',
    desc:U('airstrike').desc,
    check:function (s, nid, rid) {
      var g = gate(s, nid, 'airstrike'), u = U('airstrike'), t = s.regions[rid]; if (g) return g;
      if (t.owner === nid) return '自国の地域';
      if (t.owner && !RK.atWar(s, nid, t.owner)) return RK.nName(s, t.owner) + 'と戦争中ではない（先に宣戦布告）';
      if (RK.invadesUsed(s, nid) >= RK.invadesPerTurn(s)) return 'このターンはもう侵攻した';
      if (RK.fighterCount(s, nid) < u.fighters) return '戦闘機が' + u.fighters + '部隊以上いる（「国庫と軍隊」で買う）';
      var d = RK.stepsFrom(s, nid, rid);
      return d == null || d > u.range ? '自国から' + u.range + '歩より遠い' : null;
    },
    run:function (s, nid, rid) { return RK.invade(s, nid, rid, { air: true, label: 'air' }); } },
  { id:'spy', label:'🔍 諜報', cost:U('spy').ap, target:'nation', unlock:'spy',
    desc:U('spy').desc,
    check:function (s, nid, tid) {
      var g = gate(s, nid, 'spy'), u = U('spy'); if (g) return g;
      if (RK.unlockFx(s, nid, 'intelAll') > 0) return '人工衛星で、もう全部の国が見えている';
      if (RK.hasIntel(s, nid, tid)) return 'もう見えている（' + RK.fmtYear(s.nations[nid].intel[tid]) + 'まで）';
      var c = Math.max(u.priceMin, s.nations[nid].econ * u.priceEcon);
      return RK.goldOf(s, nid) < c ? '国庫のお金が足りない（' + ua1(c) + 'いる）' : null;
    },
    run:function (s, nid, tid) {
      var u = U('spy'), st = s.nations[nid], c = Math.max(u.priceMin, st.econ * u.priceEcon);
      RK.spend(s, nid, c);
      st.intel = st.intel || {}; st.intel[tid] = s.year + u.years;
      return RK.nName(s, tid) + 'に諜報員を送った（' + ua1(c) + '。' + RK.fmtYear(st.intel[tid]) + 'まで、くわしい情報が見える）。';
    } },
  { id:'moon', label:'🌕 月面着陸', cost:U('moon').ap, unlock:'moon',
    desc:U('moon').desc,
    check:function (s, nid) {
      var g = gate(s, nid, 'moon'); if (g) return g;
      var w = RK.wonderDone(s, 'moon');
      if (w) return 'もう' + RK.nName(s, w.nation) + 'が成しとげた（' + RK.fmtYear(w.year) + '）';
      var c = RK.moonCost(s, nid);
      return RK.goldOf(s, nid) < c ? '国庫のお金が足りない（' + c + 'いる）' : null;
    },
    run:function (s, nid) {
      var u = U('moon'), st = s.nations[nid], c = RK.moonCost(s, nid), add = u.culture + st.culture * u.cultureShare;
      RK.spend(s, nid, c);
      st.culture += add;
      st.stability = Math.min(10, st.stability + u.stability);
      if (RK.addRep) RK.addRep(s, nid, u.rep);
      s.wonders = s.wonders || {}; s.wonders.moon = { nation: nid, year: s.year };
      var text = RK.nName(s, nid) + 'が人類で初めて月面に着陸した（史実では1969年、アメリカのアポロ11号）。';
      RK.chron(s, 'tech', '🌕' + text, s.year, [nid]);
      RK.addLog(s, '【偉業】' + text);
      if (nid !== s.playerId && !s.aiAll) s.pending.push({ type: 'notice', title: '🌕 月面着陸', lines: [text] });
      return '月面着陸を成しとげた（' + c + '）。文化 +' + Math.round(add) + '。';
    } }
);

// ---- AIがアンロックを使う（src/military.js の aiSpend の最後から） ----
RK.aiUnlocks = function (s, n) {
  var id = n.id;
  // 植民：人口の多い無主の地域から（お金に余裕があるとき）
  if (RK.hasUnlock(s, id, 'colonize') && Math.random() < 0.5) {
    var c = RK.colonyTargets(s, id).sort(function (a, b) { return s.regions[b].pop - s.regions[a].pop; })[0];
    if (c && RK.colonyCost(s, c) < RK.goldOf(s, id) * 0.4) RK.doAction(s, id, 'colonize', c);
  }
  // 月面着陸：お金に余裕があれば
  if (RK.hasUnlock(s, id, 'moon') && !RK.wonderDone(s, 'moon') && RK.goldOf(s, id) > RK.moonCost(s, id) * 1.3 && Math.random() < 0.3)
    RK.doAction(s, id, 'moon');
};
