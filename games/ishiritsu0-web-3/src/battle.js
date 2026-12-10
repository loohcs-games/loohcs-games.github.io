// ===== 戦闘：勝率の計算・内訳・結果（5段階）・番狂わせ・戦いの中の出来事 =====
// 数値は data/battle.js。表示された勝率は、そのまま本当に地域を取れる確率。
var RK = window.RK = window.RK || {};

function bClamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function logit(p) { return Math.log(p / (1 - p)); }

// 力の比 r（攻める力÷守る力）→ 勝率
RK.chanceOfRatio = function (r) {
  var B = RK.DATA.battle;
  if (!(r > 0)) return B.minChance;
  var l1 = logit(B.equalChance), k = (logit(B.doubleChance) - l1) / Math.log(2);
  return bClamp(1 / (1 + Math.exp(-(l1 + k * Math.log(r)))), B.minChance, B.maxChance);
};
// 攻める力 a と守る力 d から勝率（ほかのファイルからも使う）
RK.winChance = function (a, d) { return d <= 0 ? RK.DATA.battle.maxChance : RK.chanceOfRatio(a / d); };

// ---- 兵器の強さ・士気 ----
// 攻めるときは 攻撃力×0.6＋防御力×0.4、守るときは その逆
RK.quality = function (s, nid, attacking) {
  var w = RK.DATA.battle.atkWeight, a = RK.avgStat(s, nid, 'atk'), d = RK.avgStat(s, nid, 'def');
  return attacking ? a * w + d * (1 - w) : a * (1 - w) + d * w;
};
// 士気 ＝ 0.7 ＋ 0.03×安定度（＋番狂わせのあとのボーナス）
RK.morale = function (s, nid) {
  var st = s.nations[nid];
  return 0.7 + 0.03 * st.stability + (st.moraleUntil != null && st.moraleUntil > s.year ? (st.moraleBonus || 0) : 0);
};
// 攻城兵器（siege:true）の割合で、都市・城壁の守りを減らせる割合
RK.siegeCut = function (s, nid) {
  if (!nid || !s.nations[nid]) return 0;
  var B = RK.DATA.battle, u = RK.unitsOf(s, nid), n = 0, sg = 0;
  Object.keys(u).forEach(function (k) { var w = RK.weaponDef(k); n += u[k]; if (w && w.siege) sg += u[k]; });
  return n > 0 ? Math.min(B.siegeMax, sg / n * B.siegePower) : 0;
};
// 技術の差：攻める国 a と守る国 b の技術の時代の差1つにつき techPerEra 倍（techCap 倍まで。負けている側は その逆数）
RK.techMult = function (s, a, b) {
  if (!a || !b || !s.nations[a] || !s.nations[b]) return 1;
  var B = RK.DATA.battle, d = RK.techEra(s, a) - RK.techEra(s, b);
  return bClamp(Math.pow(B.techPerEra, d), 1 / B.techCap, B.techCap);
};
RK.terrainOf = function (rid) {
  var B = RK.DATA.battle, t = B.regionTerrain[rid] || 'plains';
  return B.terrain[t] || B.terrain.plains;
};
RK.militia = function (r) { return RK.DATA.battle.militiaK * Math.sqrt(Math.max(0, r.pop)); };

// 国の戦う力（攻めるとき・守るとき）。ほかのファイルが国の強さを比べるのにも使う
RK.power = function (s, nid) {
  var n = s.nations[nid];
  return n.army * RK.quality(s, nid, true) * RK.armySpread(s, nid) * RK.morale(s, nid);
};
RK.defPower = function (s, nid) {
  var n = s.nations[nid];
  return n.army * RK.quality(s, nid, false) * RK.armySpread(s, nid) * RK.morale(s, nid);
};

// ---- 勝率と、その内訳 ----
// opts: { mult: 奇襲の倍率, ally: 一緒に攻める同盟国, allyShare: その割合, air: 空爆（都市・城壁・海の弱さが効かず、攻める力 ×atk） }
// 返す値：{ p: 勝率, A: 攻める力, D: 守る力, r: 力の比, factors: [{ label, mult, delta(勝率を何%動かしたか), note }] }
// 内訳は、力の比を「兵力 × 兵器 × 士気 × 技術の差 × 住民 × 城壁 × 本拠地 × 地形 × 海 × 奇襲 × 援軍」のかけ算に分けたもの
RK.battleOdds = function (s, nid, rid, opts) {
  opts = opts || {};
  var B = RK.DATA.battle, r = s.regions[rid], o = r.owner, me = s.nations[nid], F = [];
  var A0 = me.army * RK.armySpread(s, nid) * RK.quality(s, nid, true) * RK.morale(s, nid);
  var ter = RK.terrainOf(rid), sea = opts.air ? 1 : RK.attackMult(s, nid, rid), ratio;
  if (o) {
    var od = s.nations[o];
    var trA = me.army * RK.armySpread(s, nid), trD = od.army * RK.armySpread(s, o);
    var DA = trD * RK.quality(s, o, false) * RK.morale(s, o), mil = RK.militia(r);
    F.push({ label: '兵力', mult: trD > 0 ? trA / trD : 9, note: Math.round(trA) + '部隊 対 ' + Math.round(trD) + '部隊（国の大きさで分散したあと）' });
    F.push({ label: '兵器', mult: RK.quality(s, nid, true) / Math.max(0.01, RK.quality(s, o, false)), note: '攻め ' + (Math.round(RK.quality(s, nid, true) * 10) / 10) + ' 対 守り ' + (Math.round(RK.quality(s, o, false) * 10) / 10) });
    F.push({ label: '士気', mult: RK.morale(s, nid) / RK.morale(s, o), note: '安定度 ' + Math.round(me.stability * 10) / 10 + ' 対 ' + Math.round(od.stability * 10) / 10 });
    var tm = RK.techMult(s, nid, o);
    if (tm !== 1) F.push({ label: '技術の差', mult: tm, note: RK.DATA.eras[RK.techEra(s, nid)] + ' 対 ' + RK.DATA.eras[RK.techEra(s, o)] + '（時代の差1つで ×' + B.techPerEra + '、最大 ×' + B.techCap + '）' });
    F.push({ label: '住民の守り', mult: DA / (DA + mil), note: '人口 ' + Math.round(r.pop) + '万' });
    var cut = RK.siegeCut(s, nid), fortRaw = opts.air ? 0 : Math.min(B.fortCap, r.city * B.cityFort + RK.bldLevel(r, 'wall') * B.wallFort), fort = fortRaw * (1 - cut);
    if (fortRaw > 0) F.push({ label: '都市・城壁', mult: 1 / (1 + fort), note: '守り +' + Math.round(fortRaw * 100) + '%（上限 +' + Math.round(B.fortCap * 100) + '%）' + (cut > 0 ? '。攻城兵器で ' + Math.round(cut * 100) + '% 減らした' : '') });
    if (RK.isHome(s, rid, o)) F.push({ label: '本拠地', mult: 1 / B.capitalMult, note: '守り ×' + B.capitalMult });
    ratio = A0 * tm / ((DA + mil) * (1 + fort) * (RK.isHome(s, rid, o) ? B.capitalMult : 1) * ter.def);
  } else {
    var nd = B.neutralBase + RK.militia(r) * B.neutralMilitia;
    F.push({ label: '兵力（相手は住民）', mult: A0 / nd, note: '無主の地域。人口 ' + Math.round(r.pop) + '万' });
    ratio = A0 / (nd * ter.def);
  }
  if (ter.def !== 1) F.push({ label: '地形', mult: 1 / ter.def, note: ter.name + '（守り ×' + ter.def + '）' });
  if (sea < 1) { F.push({ label: '海・海峡', mult: sea, note: '海をこえて攻める（軍船が多いほど弱くなりにくい）' }); ratio *= sea; }
  if (opts.air) { var au = RK.unlockDef('airstrike'); F.push({ label: '空爆', mult: au.atk, note: '遠くから攻める（攻める力 ×' + au.atk + '）。都市・城壁の守りは効かない' }); ratio *= au.atk; }
  if (opts.mult && opts.mult !== 1) { F.push({ label: '奇襲', mult: opts.mult, note: '最初の戦いは攻撃力 ×' + opts.mult }); ratio *= opts.mult; }
  var gA = RK.bestGeneral ? RK.bestGeneral(s, nid) : null, gD = o && RK.bestGeneral ? RK.bestGeneral(s, o) : null;   // 偉人（将軍）
  if (gA) { var ma = 1 + RK.greatEffect(s, nid, 'general', 'attack'); F.push({ label: '名将', mult: ma, note: gA.name + '（攻める力 ×' + (Math.round(ma * 100) / 100) + '）' }); ratio *= ma; }
  if (gD) { var md = 1 + RK.greatEffect(s, o, 'general', 'defend'); F.push({ label: '相手の名将', mult: 1 / md, note: gD.name + '（守る力 ×' + (Math.round(md * 100) / 100) + '）' }); ratio /= md; }
  var A = A0 * sea * (opts.mult || 1) * (opts.air ? RK.unlockDef('airstrike').atk : 1) * (gA ? 1 + RK.greatEffect(s, nid, 'general', 'attack') : 1), D = A / ratio;
  if (opts.ally) {                                        // 共同侵攻：同盟国の力が加わる
    var add = RK.power(s, opts.ally) * (opts.allyShare || RK.DATA.config.jointShare) * (o ? RK.techMult(s, opts.ally, o) / RK.techMult(s, nid, o) : 1);
    F.push({ label: '共同侵攻', mult: (A + add) / A, note: RK.nName(s, opts.ally) + 'が加わる' });
    A += add;
  }
  if (o) {                                                 // 守る側の同盟国の援軍
    var help = 0;
    RK.DATA.nations.forEach(function (n) {
      if (n.id !== o && n.id !== nid && RK.alive(s, n.id) && RK.isAlly(s, o, n.id)) help += RK.defPower(s, n.id) * B.allyHelp / RK.techMult(s, nid, n.id);
    });
    if (help > 0) { F.push({ label: '相手の同盟国の援軍', mult: D / (D + help), note: '同盟国が守りに来る' }); D += help; }
  }
  var p = RK.chanceOfRatio(A / D);
  F.forEach(function (f) { f.delta = p - RK.chanceOfRatio(A / D / f.mult); });     // その理由がなかった場合とくらべて、勝率がどれだけ動いたか
  return { p: p, A: A, D: D, r: A / D, factors: F, owner: o || null };
};
// 地域の守る力（攻める国がわかれば、攻城兵器の分も考える）
RK.defense = function (s, rid, nid) {
  var B = RK.DATA.battle, r = s.regions[rid];
  if (!r.owner) return (B.neutralBase + RK.militia(r) * B.neutralMilitia) * RK.terrainOf(rid).def;
  var cut = nid ? RK.siegeCut(s, nid) : 0;
  var fort = Math.min(B.fortCap, r.city * B.cityFort + RK.bldLevel(r, 'wall') * B.wallFort) * (1 - cut);
  var d = (RK.defPower(s, r.owner) + RK.militia(r)) * (1 + fort) * (RK.isHome(s, rid, r.owner) ? B.capitalMult : 1) * RK.terrainOf(rid).def;
  if (nid) d /= RK.techMult(s, nid, r.owner);              // 攻める国より技術が遅れていれば、守りは弱い
  RK.DATA.nations.forEach(function (n) {
    if (n.id !== r.owner && n.id !== nid && RK.alive(s, n.id) && RK.isAlly(s, r.owner, n.id)) d += RK.defPower(s, n.id) * B.allyHelp / (nid ? RK.techMult(s, nid, n.id) : 1);
  });
  return d;
};

// 勝率の内訳（吹き出し用の HTML）
RK.oddsHtml = function (o) {
  var B = RK.DATA.battle;
  var h = '<div class="odds"><span class="tipchance ' + (o.p >= 0.6 ? 'up' : (o.p < 0.35 ? 'down' : '')) + '">勝てる確率 ' + Math.round(o.p * 100) + '%</span>' +
    '<div class="small muted">力が同じなら' + Math.round(B.equalChance * 100) + '%。それぞれの理由で：</div><table class="oddst">';
  o.factors.forEach(function (f) {
    var d = Math.round(f.delta * 100);
    h += '<tr><td>' + f.label + '</td><td class="' + (d > 0 ? 'up' : (d < 0 ? 'down' : 'muted')) + '">' + (d > 0 ? '+' : '') + d + '%</td><td class="small muted">' + f.note + '</td></tr>';
  });
  var S = RK.state;
  if (S && o.owner && RK.hasIntel && RK.hasIntel(S, S.playerId, o.owner)) {      // 諜報：相手のくわしい中身（src/unlock-actions.js）
    var u = RK.unitsOf(S, o.owner), od = S.nations[o.owner];
    h += '</table><div class="small intel">🔍 <b>諜報でわかったこと</b>：守る力 ' + Math.round(o.D * 10) / 10 + '（攻める力 ' + Math.round(o.A * 10) / 10 + '）。相手の兵器 ' +
      Object.keys(u).filter(function (k) { return u[k] >= 0.5; }).map(function (k) { var w = RK.weaponDef(k); return w.icon + w.name + ' ' + Math.round(u[k]); }).join('・') +
      '。軍の薄まり ×' + Math.round(RK.armySpread(S, o.owner) * 100) / 100 + '、士気 ×' + Math.round(RK.morale(S, o.owner) * 100) / 100 + '、国庫 ' + Math.round(RK.goldOf(S, o.owner)) + '。</div><table class="oddst">';
  }
  return h + '</table><div class="small muted">勝つ確率は ' + Math.round(B.minChance * 100) + '〜' + Math.round(B.maxChance * 100) + '%。表示どおりの確率で決まる（' + Math.round(B.eventChance * 100) + '%の戦いで天候などの出来事が起きて変わる）。</div></div>';
};

// ---- 戦いを決める ----
// 出来事（天候・奇策）→ 勝ち負け（5段階）→ 番狂わせ。地域や軍の変化は war.js の RK.invade が行う
RK.rollBattle = function (s, nid, rid, opts) {
  var B = RK.DATA.battle, odds = RK.battleOdds(s, nid, rid, opts), p = odds.p, ev = null;
  if (Math.random() < B.eventChance) {
    var seaFight = !(opts && opts.air) && RK.attackMult(s, nid, rid) < 1;
    var list = B.events.filter(function (e) { return !e.sea || seaFight; });
    var tot = list.reduce(function (a, e) { return a + e.weight; }, 0), x = Math.random() * tot;
    for (var i = 0; i < list.length; i++) { x -= list[i].weight; if (x < 0) { ev = list[i]; break; } }
    if (ev) p = RK.chanceOfRatio(odds.r * ev.mult);
  }
  var u = Math.random(), O = B.outcomes, grade;
  if (u < p) grade = (u / p) < O.bigwin.share ? 'bigwin' : 'win';                 // 余裕をもって勝つほど「大勝」
  else {
    var q = (u - p) / (1 - p);                                                     // 惜しい負けほど「引き分け」
    grade = q < O.draw.share ? 'draw' : (q < O.draw.share + O.retreat.share ? 'retreat' : 'rout');
  }
  return { odds: odds, p0: odds.p, p: p, event: ev, grade: grade, outcome: O[grade], upset: O[grade].capture && odds.p <= B.upsetChance };
};
