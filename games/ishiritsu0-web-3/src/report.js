// ===== 2026年の世界レポート（エンディング） =====
// 史実の2026年（data/real2026.js）とこの世界を比べて、違いをまとめる。
var RK = window.RK = window.RK || {};

function rEsc(t) { return String(t).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function pct(a, b) { return b ? Math.round(a / b * 1000) / 10 : 0; }

// 集計だけをする（画面と分けておくと、あとで使い回しやすい）
RK.makeReport = function (s) {
  var R = RK.DATA.real2026, p = s.playerId;
  var alive = RK.DATA.nations.filter(function (n) { return RK.alive(s, n.id); });

  // 国のランキング
  var worldPop = RK.DATA.regions.reduce(function (sum, r) { return sum + s.regions[r.id].pop; }, 0);
  var rows = alive.map(function (n) {
    var st = s.nations[n.id];
    return { id: n.id, name: n.name, color: n.color, regions: RK.ownedRegions(s, n.id).length,
             pop: RK.nationPop(s, n.id), econ: st.econ, techs: st.techs.length, culture: st.culture };
  });
  function rankOf(key) {
    var sorted = rows.slice().sort(function (a, b) { return b[key] - a[key]; });
    for (var i = 0; i < sorted.length; i++) if (sorted[i].id === p) return i + 1;
    return null;
  }
  var ranks = { regions: rankOf('regions'), pop: rankOf('pop'), econ: rankOf('econ'), techs: rankOf('techs'), culture: rankOf('culture') };

  // 称号（勝ち方は1つではない）
  var titles = [];
  if (ranks.regions === 1) titles.push('世界最大の領土をもつ「征服者」');
  if (ranks.econ === 1) titles.push('世界一豊かな「交易と産業の大国」');
  if (ranks.techs === 1) titles.push('技術で世界を導く「発明の国」');
  if (ranks.culture === 1) titles.push('思想と文化を広めた「文明の灯台」');
  if (!titles.length && RK.alive(s, p)) titles.push('2026年まで生きのびた「しぶとい国」');

  // 史実の後継国の範囲と比べる
  var succ = R.successors[p], mine = RK.ownedRegions(s, p);
  var succHave = succ ? succ.regions.filter(function (id) { return mine.indexOf(id) >= 0; }) : [];
  var extra = succ ? mine.filter(function (id) { return succ.regions.indexOf(id) < 0; }) : mine;

  // 人口の分布（割合で比べる。ゲームの人口の増え方は単純化しているので、数そのものは比べない）
  var realTotal = 0;
  Object.keys(R.regions).forEach(function (id) { realTotal += R.regions[id].pop; });
  var popRows = RK.DATA.regions.map(function (r) {
    return { id: r.id, name: r.name, game: pct(s.regions[r.id].pop, worldPop), real: pct(R.regions[r.id].pop, realTotal) };
  }).sort(function (a, b) { return b.game - a.game; });

  // 史実イベント
  var ev = { same: [], different: [], missed: [], none: [] };
  RK.DATA.events.forEach(function (e) {
    var w = s.events[e.id];
    var key = !w ? 'none' : (w.status === 'same' ? 'same' : (w.status === 'missed' ? 'missed' : 'different'));
    ev[key].push({ def: e, world: w });
  });
  var decided = ev.same.length + ev.different.length + ev.missed.length;

  // 技術
  var techRows = RK.DATA.techs.map(function (t) {
    var f = (s.techFirst || {})[t.id];
    return { def: t, first: f || null, diff: f ? f.year - t.histYear : null };
  });

  return { alive: alive, rows: rows, ranks: ranks, titles: titles, succ: succ, succHave: succHave, extra: extra,
           popRows: popRows, ev: ev, decided: decided, closeness: pct(ev.same.length, decided), techRows: techRows };
};

// レポートの画面
RK.renderReport = function (s) {
  var R = RK.DATA.real2026, p = s.playerId, def = RK.nationDef(p), rp = RK.makeReport(s), alive = RK.alive(s, p);
  var h = '<div class="overlay report-wrap"><div class="report">' +
    '<button class="rclose" id="btn-rclose">閉じる ✕</button>' +
    '<div class="small">' + RK.fmtYear(s.year) + '</div><h1>世界レポート：もうひとつの2026年</h1>';

  // 1. あなたの国
  h += '<h2>あなたの国：<span class="chip" style="background:' + def.color + '"></span>' + rEsc(def.name) + '</h2>';
  if (alive) {
    h += '<p class="big">' + rp.titles.map(rEsc).join('<br>') + '</p>';
    h += '<p>領土 ' + RK.ownedRegions(s, p).length + '地域（' + rp.ranks.regions + '位）　経済 ' + rp.ranks.econ + '位　技術 ' + rp.ranks.techs + '位　文化 ' + rp.ranks.culture + '位（' + rp.alive.length + 'か国中）</p>';
  } else {
    var fall = s.log.filter(function (l) { return l.text.indexOf('あなたの国は滅んだ') >= 0; })[0];
    h += '<p class="big">' + (fall ? RK.fmtYear(fall.year) : '') + 'に滅びました。</p>';
  }
  if (rp.succ) {
    h += '<div class="cmp2"><div><b>史実では</b><br>' + rEsc(rp.succ.note) + '<br>2026年には<b>' + rEsc(rp.succ.name) + '</b>が「' +
      rp.succ.regions.map(function (id) { return RK.regionDef(id).name; }).join('・') + '」を治めている。</div>' +
      '<div><b>この世界では</b><br>' + (alive
        ? '史実の' + rEsc(rp.succ.name) + 'の範囲のうち ' + rp.succHave.length + '/' + rp.succ.regions.length + ' 地域を持っている。' +
          (rp.extra.length ? '<br>史実ではほかの国の土地：' + rp.extra.map(function (id) { return RK.regionDef(id).name; }).join('・') : '')
        : 'この国は2026年まで続かなかった。') + '</div></div>';
  }

  // 2. 世界の勢力
  h += '<h2>この世界の大国</h2><table class="cmp"><tr><th>国</th><th>地域</th><th>人口の割合</th><th>経済</th><th>技術</th><th>文化</th></tr>';
  var worldPop = rp.rows.reduce(function (a, r) { return a + r.pop; }, 0);
  rp.rows.slice().sort(function (a, b) { return b.regions - a.regions || b.econ - a.econ; }).forEach(function (r) {
    h += '<tr' + (r.id === p ? ' class="me"' : '') + '><td><span class="chip" style="background:' + r.color + '"></span>' + rEsc(r.name) +
      '</td><td>' + r.regions + '</td><td>' + pct(r.pop, worldPop) + '%</td><td>' + Math.round(r.econ) + '</td><td>' + r.techs + '</td><td>' + Math.round(r.culture) + '</td></tr>';
  });
  h += '</table>';

  // 3. 地域ごとの比較
  h += '<h2>地域ごと：この世界 と 史実の2026年</h2><table class="cmp regtbl"><tr><th>地域</th><th>この世界の持ち主</th><th>史実の2026年の主な国</th><th>人口の割合（この世界 / 史実）</th></tr>';
  rp.popRows.forEach(function (r) {
    var o = s.regions[r.id].owner, od = o ? RK.nationDef(o) : null;
    h += '<tr><td>' + rEsc(r.name) + '</td><td>' + (od ? '<span class="chip" style="background:' + od.color + '"></span>' + rEsc(od.name) : '<span class="muted">無主</span>') +
      '</td><td class="small">' + rEsc(R.regions[r.id].states) + '</td><td>' + r.game + '% / ' + r.real + '%' +
      (Math.abs(r.game - r.real) >= 3 ? (r.game > r.real ? ' <span class="up">多い</span>' : ' <span class="down">少ない</span>') : '') + '</td></tr>';
  });
  h += '</table><div class="small">※人口は「世界全体を100%としたときの割合」で比べています。史実：世界の人口は' + rEsc(R.worldPopText) + '。</div>';

  // 4. 史実イベント
  h += '<h2>歴史はどれだけ変わったか</h2><p class="big">史実どおりに起きた出来事：' + rp.ev.same.length + '/' + rp.decided + '（' + rp.closeness + '%）</p>';
  [['different', 'ちがう結果になった出来事', 'st-diff'], ['missed', '起きなかった出来事', 'st-miss']].forEach(function (g) {
    if (!rp.ev[g[0]].length) return;
    h += '<h3>' + g[1] + '</h3>';
    rp.ev[g[0]].forEach(function (x) {
      h += '<div class="card"><span class="badge ' + g[2] + '">' + RK.fmtYear(x.def.histYear) + '</span><b>' + rEsc(x.def.name) + '</b>' +
        '<div class="small">史実：' + rEsc(x.def.histText) + '</div><div class="small">この世界：' + rEsc(x.world.text) + '</div></div>';
    });
  });

  // 5. 技術
  h += '<h2>発明の年表</h2><table class="cmp"><tr><th>技術</th><th>史実</th><th>この世界（最初に手に入れた国）</th></tr>';
  rp.techRows.forEach(function (t) {
    var d = t.diff, tag = '';
    if (t.first && t.def.histYear >= RK.DATA.config.startYear) tag = Math.abs(d) < 13 ? '' : (d < 0 ? ' <span class="up">' + (-d) + '年早い</span>' : ' <span class="down">' + d + '年遅い</span>');
    h += '<tr><td>' + rEsc(t.def.name) + '</td><td>' + RK.fmtYear(t.def.histYear) + 'ごろ</td><td>' +
      (t.first ? RK.fmtYear(t.first.year) + '（' + rEsc(RK.nationDef(t.first.nation).name) + '）' + tag : '<span class="muted">発明されなかった</span>') + '</td></tr>';
  });
  h += '</table>';

  // 6. 史実の2026年
  h += '<h2>参考：史実の2026年</h2><ul>' + R.facts.map(function (f) { return '<li>' + rEsc(f) + '</li>'; }).join('') + '</ul>';
  h += '<p><button id="btn-read-book">📖 この世界の歴史書を読む</button> <button id="btn-again" class="next">別の国・別の歴史でもう一度</button></p>';
  return h + '</div></div>';
};
