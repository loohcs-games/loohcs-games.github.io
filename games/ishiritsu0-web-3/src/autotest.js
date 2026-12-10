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
  } finally {
    if (keepTer) B.regionTerrain.germania = keepTer;
    RK.nameState = prevName;
  }
  RK.autoTest.battle = { n: n, rows: rows };
  RK.autoTest.showBattle = true;
  if (RK.state) RK.render();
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
  return h + '</table><p class="small muted">勝率の曲線は data/battle.js の equalChance（力が同じとき）と doubleChance（2倍のとき）で決まる。</p><button class="choice" id="btn-btest-close">閉じる</button></div></div>';
};
