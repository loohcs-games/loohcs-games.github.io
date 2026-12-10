// ===== 自動テスト：AIだけで2026年まで進めて、人口の割合を史実と比べる（デバッグ画面の「自動テスト」） =====
// いま遊んでいるゲームには触らない（別のゲームを作って、すべての国をAIが動かす）。
// 画面が固まらないように、少しずつ（setTimeout で区切って）進める。
var RK = window.RK = window.RK || {};
RK.autoTest = { running: false, progress: '', result: null, show: false };

function tEsc(t) { return String(t).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function pct1(a, b) { return b ? Math.round(a / b * 1000) / 10 : 0; }
var CHECK_YEARS = [1, 1000, 1500, 1800, 1900, 1950, 2026];

// 1回分のゲームが終わったときのまとめ
function summarize(s, stat) {
  var R = RK.DATA.real2026, world = 0, realWorld = 0;
  RK.DATA.regions.forEach(function (r) { world += s.regions[r.id].pop; realWorld += R.regions[r.id].pop; });
  var rows = RK.DATA.nations.filter(function (n) { return RK.alive(s, n.id); }).map(function (n) {
    var regs = RK.ownedRegions(s, n.id), pop = 0, real = 0, over = [];
    regs.forEach(function (id) {
      var g = s.regions[id].pop, rp = R.regions[id].pop;
      pop += g; real += rp;
      if (g > rp * 1.3) over.push(RK.regionDef(id).name + '（' + Math.round(g / 100) / 100 + '億／史実' + Math.round(rp / 100) / 100 + '億）');
    });
    var st = s.nations[n.id];
    return { id: n.id, name: RK.nName(s, n.id), group: RK.groupName(n.id), share: pct1(pop, world), regions: regs.length,
             regionNames: regs.map(function (id) { return RK.regionDef(id).name.replace(/（.*）/, ''); }),
             realRegionShare: pct1(real, realWorld), conquests: stat.conq[n.id] || 0, over: over,
             stability: st.stability, culture: st.culture };
  }).sort(function (a, b) { return b.share - a.share; });
  return { world: world, years: stat.years, rows: rows };
}

// 30%をこえた国の原因
function causeOf(r) {
  var out = [];
  out.push(r.regions + '地域（' + r.regionNames.join('・') + '）を持っていた' + (r.conquests ? '。そのうち征服で取った回数は ' + r.conquests + ' 回' : '') + '。');
  if (r.realRegionShare >= 25) out.push('この地域には史実の2026年でも世界の ' + r.realRegionShare + '% が住んでいる → 地域の人口は史実に近く、人口の多い地域をまとめて持ったことが原因。');
  else out.push('この地域に史実で住んでいるのは世界の ' + r.realRegionShare + '% だけ → 地域の人口が史実より多く育っている。');
  if (r.over.length) out.push('人口が史実の1.3倍をこえた地域：' + r.over.join('、') + '。');
  if (r.stability >= 9) out.push('安定度が ' + Math.round(r.stability * 10) / 10 + ' と高く、反乱・王朝の交代がほとんど起きなかった。');
  return out.join(' ');
}

RK.startAutoTest = function (runs) {
  if (RK.autoTest.running) return;
  runs = Math.max(1, Math.min(10, runs || 3));
  var base = RK.state, pid = base ? base.playerId : 'japan', speed = 'normal', done = [], s = null, stat = null, k = 0;
  RK.autoTest.running = true; RK.autoTest.result = null;
  function begin() {
    RK.nameState = null;
    s = RK.newGame(pid, speed, 'auto');
    s.aiAll = true;
    stat = { conq: {}, years: {} };
  }
  function step() {
    var t0 = Date.now();
    RK.nameState = s;
    try {
      while (s.year < RK.DATA.config.endYear && Date.now() - t0 < 30) {
        RK.endTurn(s);
        (s.turnBattles || []).forEach(function (b) { if (b.win) stat.conq[b.attacker] = (stat.conq[b.attacker] || 0) + 1; });
        CHECK_YEARS.forEach(function (y) {
          if (stat.years[y] == null && s.year >= y) stat.years[y] = RK.DATA.regions.reduce(function (a, r) { return a + s.regions[r.id].pop; }, 0);
        });
      }
      if (s.year >= RK.DATA.config.endYear) { done.push(summarize(s, stat)); k++; }
    } catch (e) {
      RK.nameState = null; RK.autoTest.running = false;
      RK.autoTest.progress = 'エラーで止まりました：' + e.message;
      RK.updateAutoProgress();
      throw e;
    }
    RK.nameState = null;
    RK.autoTest.progress = (k < runs ? (k + 1) + '回目 / ' + runs + '回：' + RK.fmtYear(s.year) : '集計中');
    RK.updateAutoProgress();
    if (k < runs) {
      if (s.year >= RK.DATA.config.endYear) begin();
      setTimeout(step, 0);
    } else finish();
  }
  function finish() {
    RK.autoTest.running = false;
    RK.autoTest.result = aggregate(done);
    RK.autoTest.progress = '終わりました（' + runs + '回）';
    RK.autoTest.show = true;
    if (RK.state) RK.render(); else RK.updateAutoProgress();
  }
  begin();
  setTimeout(step, 0);
};

// 何回分かをまとめる
function aggregate(list) {
  var by = {}, n = list.length, R = RK.DATA.real2026;
  list.forEach(function (g) {
    g.rows.forEach(function (r) {
      var a = by[r.id] = by[r.id] || { id: r.id, group: r.group, names: [], shares: [], regions: [], realRegion: [] };
      a.names.push(r.name); a.shares.push(r.share); a.regions.push(r.regions); a.realRegion.push(r.realRegionShare);
    });
  });
  var rows = Object.keys(by).map(function (id) {
    var a = by[id], sum = function (x) { return x.reduce(function (p, q) { return p + q; }, 0); };
    var f = R.factions[id];
    return { id: id, group: a.group, lastName: a.names[a.names.length - 1], alive: a.shares.length,
             avg: Math.round(sum(a.shares) / n * 10) / 10, max: Math.max.apply(null, a.shares),
             regions: Math.round(sum(a.regions) / a.regions.length * 10) / 10,
             realRegion: Math.round(sum(a.realRegion) / a.realRegion.length * 10) / 10,
             real: f ? f : null };
  }).sort(function (a, b) { return b.avg - a.avg; });
  var warn = [];
  list.forEach(function (g, i) {
    g.rows.forEach(function (r) { if (r.share > 30) warn.push({ run: i + 1, row: r, cause: causeOf(r) }); });
  });
  var years = CHECK_YEARS.map(function (y) {
    var v = list.map(function (g) { return g.years[y] || 0; });
    return { year: y, game: v.reduce(function (p, q) { return p + q; }, 0) / n };
  });
  return { runs: n, rows: rows, warn: warn, years: years, perRun: list.map(function (g) { return g.rows.slice(0, 5); }) };
}

// 進み具合の表示（デバッグ画面）
RK.updateAutoProgress = function () {
  var el = document.getElementById('dbg-auto-prog');
  if (el) el.textContent = RK.autoTest.progress;
};

// 結果の画面
RK.renderAutoResult = function () {
  var r = RK.autoTest.result, H = RK.DATA.real2026.worldHistory || {};
  if (!r) return '';
  function oku(v) { return Math.round(v / 1000) / 10 + '億'; }
  var h = '<div class="overlay"><div class="modal wide autores"><h2>自動テスト：AIだけで2026年まで（' + r.runs + '回の平均）</h2>';
  h += '<h3>世界の人口</h3><table class="cmp sum"><tr><th>年</th>' + r.years.map(function (y) { return '<th>' + RK.fmtYear(y.year) + '</th>'; }).join('') + '</tr>' +
    '<tr><td>この世界</td>' + r.years.map(function (y) { return '<td>' + oku(y.game) + '</td>'; }).join('') + '</tr>' +
    '<tr><td>史実（目安）</td>' + r.years.map(function (y) { return '<td>' + (H[y.year] ? oku(H[y.year]) : '—') + '</td>'; }).join('') + '</tr></table>';
  h += '<h3>2026年に、それぞれの勢力が世界の人口の何%を持っていたか</h3>' +
    '<table class="cmp sum"><tr><th>勢力（最後の回の国名）</th><th>この世界<br><small>平均（いちばん多い回）</small></th><th>地域の数<br><small>平均</small></th>' +
    '<th>史実の2026年<br><small>いちばん近い国</small></th><th><small>その勢力の地域に<br>史実で住む割合</small></th></tr>';
  r.rows.forEach(function (x) {
    var big = x.max > 30;
    h += '<tr' + (big ? ' class="warnrow"' : '') + '><td>' + tEsc(x.group) + '<div class="small">' + tEsc(x.lastName) + (x.alive < r.runs ? '（' + x.alive + '回だけ残った）' : '') + '</div></td>' +
      '<td><b>' + x.avg + '%</b> <small>（' + x.max + '%）</small></td><td>' + x.regions + '</td>' +
      '<td>' + (x.real ? tEsc(x.real.name) + ' <b>' + x.real.pct + '%</b>' : '<span class="muted">—</span>') + '</td><td>' + x.realRegion + '%</td></tr>';
  });
  h += '</table><div class="small muted">※「この世界」は、生き残った回だけでなく全部の回の平均（滅んだ回は0%）。「史実の2026年」は data/real2026.js の factions。</div>';
  h += '<h3>世界の人口の30%をこえた国</h3>';
  if (!r.warn.length) h += '<div class="small up">どの回でも、30%をこえた国はありませんでした。</div>';
  r.warn.forEach(function (w) {
    h += '<div class="card"><b>' + w.run + '回目：' + tEsc(w.row.name) + '（' + tEsc(w.row.group) + '） ' + w.row.share + '%</b><div class="small">' + tEsc(w.cause) + '</div></div>';
  });
  h += '<h3>回ごとの上位5か国</h3><div class="small">';
  r.perRun.forEach(function (top, i) {
    h += '<div>' + (i + 1) + '回目：' + top.map(function (x) { return tEsc(x.name) + ' ' + x.share + '%'; }).join('　') + '</div>';
  });
  return h + '</div><button class="choice" id="btn-auto-close">閉じる</button></div></div>';
};

// ===== 戦闘の勝率テスト：兵力の差ごとに、表示される勝率と、本当に取れた割合をくらべる =====
// いまのゲームには触らない（別のゲームを作り、ローマとギリシアだけの小さな世界で、ゲルマニア（平地にする）を攻める）
RK.battleTest = function (n) {
  n = n || 1000;
  var B = RK.DATA.battle, keepTer = B.regionTerrain.germania, prevName = RK.nameState, rows = [];
  delete B.regionTerrain.germania;
  try {
    var cases = [['兵力が同じ（20 対 20）', 20, 20, Math.round(B.equalChance * 100) + '%'], ['1.5倍（30 対 20）', 30, 20, ''],
                 ['2倍（40 対 20）', 40, 20, Math.round(B.doubleChance * 100) + '%'], ['3倍（60 対 20）', 60, 20, ''],
                 ['半分（10 対 20）', 10, 20, ''], ['4分の1（5 対 20）', 5, 20, '下限' + Math.round(B.minChance * 100) + '%'],
                 ['10倍（200 対 20）', 200, 20, '上限' + Math.round(B.maxChance * 100) + '%']];
    cases.forEach(function (c) {
      var s = RK.newGame('rome'); RK.nameState = s;
      Object.keys(s.regions).forEach(function (id) { s.regions[id].owner = null; });
      ['italia', 'gallia', 'hispania'].forEach(function (id) { s.regions[id].owner = 'rome'; });
      ['greece', 'pontic', 'germania'].forEach(function (id) { s.regions[id].owner = 'greek'; });
      s.capitals.rome = 'italia'; s.capitals.greek = 'greece';
      var A = s.nations.rome, D = s.nations.greek;
      A.techs = ['iron']; D.techs = ['iron']; A.units = { hoplite: 1 }; D.units = { hoplite: 1 };
      A.army = c[1]; D.army = c[2]; A.stability = D.stability = 6;
      s.regions.germania.pop = 300; s.regions.germania.city = 0;
      RK.rel(s, 'rome', 'greek').status = 'war';
      var p = RK.battleOdds(s, 'rome', 'germania').p, cap = 0, g = {};
      for (var i = 0; i < n; i++) { var r = RK.rollBattle(s, 'rome', 'germania'); if (r.outcome.capture) cap++; g[r.grade] = (g[r.grade] || 0) + 1; }
      rows.push({ label: c[0], target: c[3], p: p, real: cap / n, g: g });
    });
    var techRows = RK.techBattleRows();
  } finally {
    if (keepTer) B.regionTerrain.germania = keepTer;
    RK.nameState = prevName;
  }
  RK.autoTest.battle = { n: n, rows: rows, tech: techRows };
  RK.autoTest.showBattle = true;
  if (RK.state) RK.render();
};
// 技術の時代の差ごとの勝率（兵力は20対20）。攻める国の時代を変えながら平均する
//   same：どちらも鉄の武器の歩兵（技術の差だけ）　modern：それぞれ自分の時代でいちばん強い陸の兵（攻城兵器でないもの）にそろえた
//   （ゲルマニアを平地にしてから呼ぶ）
RK.techBattleRows = function () {
  function techsUpTo(e) { return RK.DATA.techs.filter(function (t) { return t.era <= e; }).map(function (t) { return t.id; }); }
  var out = [];
  [0, 1, 2, 3].forEach(function (d) {
    var same = [], modern = [], detail = [];
    for (var a = 1 + d; a <= 7; a++) {
      var s = RK.newGame('rome'); RK.nameState = s;
      Object.keys(s.regions).forEach(function (id) { s.regions[id].owner = null; });
      ['italia', 'gallia', 'hispania'].forEach(function (id) { s.regions[id].owner = 'rome'; });
      ['greece', 'pontic', 'germania'].forEach(function (id) { s.regions[id].owner = 'greek'; });
      s.capitals.rome = 'italia'; s.capitals.greek = 'greece';
      var A = s.nations.rome, D = s.nations.greek;
      A.techs = techsUpTo(a); D.techs = techsUpTo(a - d);
      A.army = D.army = 20; A.stability = D.stability = 6;
      s.regions.germania.pop = 300; s.regions.germania.city = 0;
      RK.rel(s, 'rome', 'greek').status = 'war';
      A.units = { hoplite: 1 }; D.units = { hoplite: 1 }; A.uv = D.uv = 0;
      var p1 = RK.battleOdds(s, 'rome', 'germania').p;
      var land = function (w) { return w.kind === 'land' && !w.siege; };
      var wa = RK.bestWeapon(s, 'rome', land), wd = RK.bestWeapon(s, 'greek', land);
      A.units = {}; A.units[wa.id] = 1; D.units = {}; D.units[wd.id] = 1; A.uv = D.uv = 0;
      var p2 = RK.battleOdds(s, 'rome', 'germania').p;
      same.push(p1); modern.push(p2);
      detail.push(RK.DATA.eras[a - d] + '→' + RK.DATA.eras[a] + '（' + wd.name + '→' + wa.name + '）' + Math.round(p2 * 100) + '%');
    }
    var avg = function (x) { return x.reduce(function (p, q) { return p + q; }, 0) / x.length; };
    out.push({ d: d, same: avg(same), modern: avg(modern), modernMin: Math.min.apply(null, modern), modernMax: Math.max.apply(null, modern), detail: detail });
  });
  return out;
};
RK.renderBattleTest = function () {
  var t = RK.autoTest.battle, B = RK.DATA.battle;
  if (!t) return '';
  var h = '<div class="overlay"><div class="modal wide autores"><h2>戦闘の勝率テスト（' + t.n + '回ずつ）</h2>' +
    '<p class="small">どちらも鉄の武器の歩兵・3地域・安定度6。平地・都市や城壁なし・人口300万の地域を攻めたとき。</p><table class="cmp sum"><tr><th>兵力の差</th><th>表示される勝率</th><th>本当に取れた割合</th><th>目安</th><th>結果の内わけ</th></tr>';
  t.rows.forEach(function (r) {
    h += '<tr><td>' + r.label + '</td><td><b>' + Math.round(r.p * 100) + '%</b></td><td>' + Math.round(r.real * 100) + '%</td><td>' + r.target + '</td><td class="small">' +
      Object.keys(B.outcomes).map(function (k) { return B.outcomes[k].icon + B.outcomes[k].name + ' ' + Math.round((r.g[k] || 0) / t.n * 100) + '%'; }).join('　') + '</td></tr>';
  });
  h += '</table><p class="small muted">勝率の曲線は data/battle.js の equalChance（力が同じとき）と doubleChance（2倍のとき）で決まる。</p>';
  if (t.tech) {
    var T = ['40%', '70%前後', '85%前後', ''];
    h += '<h3>技術の時代の差と勝率（兵力 20 対 20）</h3><p class="small">攻める側が新しい時代。攻める側の時代を変えて平均した。技術の差は1つにつき ×' + B.techPerEra + '（最大 ×' + B.techCap + '）。</p>' +
      '<table class="cmp sum"><tr><th>時代の差</th><th>兵器が同じ<br><small>（技術の差だけ）</small></th><th>それぞれの時代の最新の兵器<br><small>平均（いちばん低い〜高い）</small></th><th>目安</th></tr>';
    t.tech.forEach(function (r) {
      h += '<tr><td>' + r.d + '</td><td><b>' + Math.round(r.same * 100) + '%</b></td><td><b>' + Math.round(r.modern * 100) + '%</b> <small>（' + Math.round(r.modernMin * 100) + '〜' + Math.round(r.modernMax * 100) + '%）</small>' +
        '<details><summary class="small">時代ごと</summary><div class="small">' + r.detail.map(tEsc).join('<br>') + '</div></details></td><td>' + T[r.d] + '</td></tr>';
    });
    h += '</table>';
  }
  return h + '<button class="choice" id="btn-btest-close">閉じる</button></div></div>';
};

// ===== 安定度ごとの独立テスト：1つの国の安定度をずっと同じ値にして、2026年までに何が起きたかを数える =====
// いまのゲームには触らない。すべての国をAIが動かす。数える国（nid）の安定度は、毎ターンの計算の前後で level に固定する
RK.STAB_LEVELS = [4, 5, 6, 7, 8, 9];
RK.STAB_NATIONS = ['han', 'rome', 'persia'];
var CRISIS_KINDS = { civil: 1, revolution: 1, split: 1, fall: 1 };
RK.stabilityRun = function (nid, level) {
  var s = RK.newGame(nid, 'normal', 'auto'), prevName = RK.nameState;
  s.aiAll = true;
  var cnt = { lost: 0, indep: 0, fired: 0, omen: 0, averted: 0, alive: true };
  var orig = { resolve: RK.resolve, fire: RK.fireDynasty, avert: RK.avertCrisis, start: RK.startCrisis, indep: RK.declareIndependence };
  function pin() { if (s.nations[nid] && RK.alive(s, nid)) s.nations[nid].stability = level; }
  RK.resolve = function () { pin(); var r = orig.resolve.apply(RK, arguments); pin(); return r; };
  RK.fireDynasty = function (S, id, step) { if (S === s && id === nid && CRISIS_KINDS[step.kind]) cnt.fired++; return orig.fire.apply(RK, arguments); };
  if (orig.avert) RK.avertCrisis = function (S, c) { if (S === s && c.nation === nid) cnt.averted++; return orig.avert.apply(RK, arguments); };
  if (orig.start) RK.startCrisis = function (S, id) { if (S === s && id === nid) cnt.omen++; return orig.start.apply(RK, arguments); };
  RK.declareIndependence = function (S, rid) { if (S === s && S.regions[rid].owner === nid) cnt.indep++; return orig.indep.apply(RK, arguments); };
  try {
    RK.nameState = s;
    while (s.year < RK.DATA.config.endYear && RK.alive(s, nid)) {
      var before = RK.ownedRegions(s, nid);
      pin();
      RK.endTurn(s);
      var byWar = {};
      (s.turnBattles || []).forEach(function (b) { if (b.win && b.defender === nid) byWar[b.rid] = true; });
      before.forEach(function (rid) { if (s.regions[rid].owner !== nid && !byWar[rid]) cnt.lost++; });   // 戦い以外で離れた地域
    }
    cnt.alive = RK.alive(s, nid);
    cnt.regions = RK.ownedRegions(s, nid).length;
  } finally {
    RK.resolve = orig.resolve; RK.fireDynasty = orig.fire; RK.declareIndependence = orig.indep;
    if (orig.avert) RK.avertCrisis = orig.avert;
    if (orig.start) RK.startCrisis = orig.start;
    RK.nameState = prevName;
  }
  return cnt;
};
// デバッグ画面から：安定度ごと・国ごとに runs 回ずつ（少しずつ進めて、画面を固めない）
RK.startStabilityTest = function (runs) {
  if (RK.autoTest.running) return;
  runs = Math.max(1, Math.min(5, runs || 1));
  var jobs = [];
  RK.STAB_LEVELS.forEach(function (L) { RK.STAB_NATIONS.forEach(function (n) { for (var i = 0; i < runs; i++) jobs.push([n, L]); }); });
  var res = {}, k = 0;
  RK.autoTest.running = true;
  function step() {
    var j = jobs[k], c;
    try { c = RK.stabilityRun(j[0], j[1]); }
    catch (e) { RK.autoTest.running = false; RK.autoTest.progress = 'エラーで止まりました：' + e.message; RK.updateAutoProgress(); throw e; }
    (res[j[1]] = res[j[1]] || []).push(c);
    k++;
    RK.autoTest.progress = '安定度ごとの独立テスト：' + k + ' / ' + jobs.length;
    RK.updateAutoProgress();
    if (k < jobs.length) setTimeout(step, 0);
    else {
      RK.autoTest.running = false;
      RK.autoTest.stab = { runs: runs, games: jobs.length, rows: RK.STAB_LEVELS.map(function (L) { return RK.stabRow(L, res[L]); }) };
      RK.autoTest.showStab = true;
      RK.autoTest.progress = '終わりました';
      if (RK.state) RK.render(); else RK.updateAutoProgress();
    }
  }
  setTimeout(step, 0);
};
RK.stabRow = function (L, list) {
  var n = list.length, sum = function (k) { return list.reduce(function (a, c) { return a + (c[k] || 0); }, 0); };
  return { level: L, n: n, lost: sum('lost') / n, indep: sum('indep') / n, fired: sum('fired') / n, omen: sum('omen') / n, averted: sum('averted') / n,
           alive: list.filter(function (c) { return c.alive; }).length, regions: sum('regions') / n };
};
RK.renderStabilityTest = function () {
  var t = RK.autoTest.stab;
  if (!t) return '';
  var f = function (v) { return Math.round(v * 10) / 10; };
  var h = '<div class="overlay"><div class="modal wide autores"><h2>安定度ごとの独立テスト（' + t.games + '試合）</h2>' +
    '<p class="small">' + RK.STAB_NATIONS.map(function (id) { return RK.groupName(id); }).join('・') + 'を、それぞれ安定度を固定したまま紀元前500年から2026年まで（ほかの国はAI）。数字は1試合あたりの平均。</p>' +
    '<table class="cmp sum"><tr><th>安定度</th><th>戦い以外で<br>離れた地域</th><th>独立運動で<br>独立した地域</th><th>内乱・革命・分裂・崩壊<br>が起きた回数</th><th>危機の兆し</th><th>乗り越えた危機</th><th>2026年に<br>残った国</th></tr>';
  t.rows.forEach(function (r) {
    h += '<tr><td><b>' + r.level + '</b></td><td><b>' + f(r.lost) + '</b></td><td>' + f(r.indep) + '</td><td>' + f(r.fired) + '</td><td>' + f(r.omen) + '</td><td>' + f(r.averted) + '</td><td>' + r.alive + ' / ' + r.n + '</td></tr>';
  });
  return h + '</table><p class="small muted">「戦い以外で離れた地域」は、独立・内乱・分裂などで離れた地域の数（戦争で取られた地域は数えない）。</p><button class="choice" id="btn-stab-close">閉じる</button></div></div>';
};
