// ===== 自分の領土をまとめて選んで、同じ指示を出す =====
// 選び方：「全領土」などのボタン／Shift＋クリック（1つずつ追加・解除）／Shift＋ドラッグ（範囲）／「▭ 範囲選択」ボタン
var RK = window.RK = window.RK || {};
RK.multi = {};          // 選んでいる地域 { 地域のid: true }
RK.boxMode = false;     // 「▭ 範囲選択」：ふつうのドラッグでも範囲選択にする
RK.batchConfirm = null; // 行動ポイントが足りないときの確認（行動のid）
RK.BATCH_ACTS = ['farm', 'city', 'garrison'];   // まとめて出せる指示（地域ごとに出す行動）

function mEsc(t) { return String(t).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }

RK.multiList = function (s) {
  return Object.keys(RK.multi).filter(function (id) { return s.regions[id] && s.regions[id].owner === s.playerId; });
};
RK.multiClear = function () { RK.multi = {}; };
RK.multiToggle = function (s, rid) {
  if (s.regions[rid].owner !== s.playerId) return;
  if (RK.multi[rid]) delete RK.multi[rid]; else RK.multi[rid] = true;
};

// 絞り込みボタン
RK.multiPick = function (s, kind) {
  var p = s.playerId, mine = RK.ownedRegions(s, p), set = [];
  if (kind === 'all') set = mine;
  else if (kind === 'border') set = mine.filter(function (id) {
    return RK.DATA.regions.some(function (o) { return s.regions[o.id].owner !== p && RK.canReach(s, p, id, o.id); });
  });
  else if (kind === 'front') set = Object.keys(RK.frontInfo(s).mine);
  else if (kind === 'capital') {
    var cap = RK.capitalOf(s, p);
    set = mine.filter(function (id) { return id === cap || (cap && RK.areNeighbors(id, cap)); });
  }
  RK.multi = {};
  set.forEach(function (id) { RK.multi[id] = true; });
};

// まとめて指示：実行できる地域を、優先する順に並べる
//   農業：人口の上限に近い地域から（効き目が大きい）／都市：人口が多い地域から
RK.batchPlan = function (s, act) {
  var p = s.playerId, C = RK.DATA.config;
  var list = RK.multiList(s).filter(function (id) {
    var a = RK.actionDef(act), r = s.regions[id];
    return !(a.check && a.check(s, p, id)) && r.owner === p;
  });
  function fill(id) {
    var rd = RK.regionDef(id), r = s.regions[id];
    var cap = RK.regionCap(s, id);
    return r.pop / cap;
  }
  list.sort(function (a, b) {
    if (act === 'farm') return fill(b) - fill(a);
    if (act === 'garrison') return (s.regions[b].unrest || 0) - (s.regions[a].unrest || 0);   // 軍を置く：独立の気運が高い地域から
    return s.regions[b].pop - s.regions[a].pop;
  });
  return list;
};

// まとめて実行（limit 個まで）。実行した数を返す
RK.batchRun = function (s, act, limit) {
  var plan = RK.batchPlan(s, act), n = 0;
  for (var i = 0; i < plan.length && (limit == null || n < limit); i++) {
    if (RK.doAction(s, s.playerId, act, plan[i])) n++;
    else break;
  }
  return n;
};

// まとめて指示の予告（吹き出し）
RK.previewBatch = function (s, act) {
  var a = RK.actionDef(act), plan = RK.batchPlan(s, act), need = plan.length * a.cost;
  var skip = RK.multiList(s).length - plan.length;
  var h = '<b>選んだ地域すべてに「' + mEsc(a.label) + '」</b><hr>実行できる地域 <b>' + plan.length + '</b>' +
    (skip ? '（' + skip + 'つは上限などでできない）' : '') + '　合計 <b>' + need + 'ポイント</b>（いま ' + s.ap + 'ポイント）';
  if (!plan.length) return h;
  var r = RK.previewDiff(s, function (c) { c.ap = 999; plan.forEach(function (id) { RK.doAction(c, c.playerId, act, id); }); });
  h += '<br>次のターンの予想：' + RK.diffHtml(r.list);
  if (need > s.ap) h += '<br><span class="down">ポイントが足りません。押すと「足りる分だけ実行する」か選べます。</span>';
  return h;
};

// 選択と一括指示のカード（右画面）
RK.renderMultiPanel = function (s) {
  var list = RK.multiList(s), ap = s.ap;
  var h = '<h3>まとめて指示 <small>（Shift＋クリック／Shift＋ドラッグでも選べる・Escで解除）</small></h3><div class="card multicard">' +
    '<div class="mbtns">' +
    '<button class="mini mpick" data-kind="all">全領土</button><button class="mini mpick" data-kind="border">国境沿い</button>' +
    '<button class="mini mpick" data-kind="front">戦争相手と接する</button><button class="mini mpick" data-kind="capital">本拠地のまわり</button>' +
    '<button class="mini' + (RK.boxMode ? ' on' : '') + '" id="btn-boxmode">▭ 範囲選択' + (RK.boxMode ? '中' : '') + '</button>' +
    (list.length ? '<button class="mini" id="btn-mclear">解除</button>' : '') + '</div>' +
    '<div class="small">選択中：<b>' + list.length + '</b> 地域' + (list.length ? '（' + list.map(function (id) { return mEsc(RK.regionDef(id).name.replace(/（.*）/, '')); }).join('・') + '）' : '') + '</div>';
  if (list.length && !s.over) {
    h += '<div class="actions two">';
    RK.BATCH_ACTS.forEach(function (act) {
      var a = RK.actionDef(act), plan = RK.batchPlan(s, act), need = plan.length * a.cost;
      h += '<button class="act batch" data-batch="' + act + '"' + (plan.length ? '' : ' disabled') + '>まとめて' + mEsc(a.label) +
        '<small>' + plan.length + '地域・' + need + 'ポイント' + (need > ap ? '（足りない）' : '') + '</small></button>';
    });
    h += '</div>';
  }
  return h + '</div>';
};

// 行動ポイントが足りないときの確認
RK.renderBatchConfirm = function (s, act) {
  var a = RK.actionDef(act), plan = RK.batchPlan(s, act), k = Math.floor(s.ap / a.cost);
  var h = '<div class="overlay"><div class="modal"><h2>行動ポイントが足りません</h2>' +
    '<p>「' + mEsc(a.label) + '」を ' + plan.length + ' 地域に出すには ' + (plan.length * a.cost) + ' ポイントいりますが、いまは ' + s.ap + ' ポイントです。</p>' +
    '<p class="small">足りる分だけ実行する場合は、上から順に ' + k + ' 地域に出します（' + (act === 'farm' ? '人口の上限に近い地域から' : act === 'garrison' ? '独立の気運が高い地域から' : '人口の多い地域から') + '）。</p><ol class="small border-list">';
  plan.forEach(function (id, i) {
    h += '<li class="' + (i < k ? 'up' : 'muted') + '">' + mEsc(RK.regionDef(id).name) + (i < k ? '　✓ 実行する' : '　（今回はやらない）') + '</li>';
  });
  return h + '</ol><button class="choice" id="btn-batch-part"' + (k ? '' : ' disabled') + '>足りる分だけ実行する（' + k + '地域）</button>' +
    '<button class="choice" id="btn-batch-cancel">やめる</button></div></div>';
};

// 右画面のボタンをつなぐ（ui.js の RK.render から呼ぶ）
RK.bindMulti = function (s, showTip, moveTip, hideTip) {
  Array.prototype.forEach.call(document.querySelectorAll('.mpick'), function (b) {
    b.onclick = function () { RK.multiPick(s, b.getAttribute('data-kind')); RK.render(); };
  });
  var mc = document.getElementById('btn-mclear');
  if (mc) mc.onclick = function () { RK.multiClear(); RK.render(); };
  var bm = document.getElementById('btn-boxmode');
  if (bm) bm.onclick = function () { RK.boxMode = !RK.boxMode; RK.render(); };
  Array.prototype.forEach.call(document.querySelectorAll('.batch'), function (b) {
    var act = b.getAttribute('data-batch');
    b.onmouseenter = function (e) { showTip(e, RK.previewBatch(s, act)); };
    b.onmousemove = moveTip; b.onmouseleave = hideTip;
    b.onclick = function () {
      hideTip();
      var a = RK.actionDef(act), plan = RK.batchPlan(s, act);
      if (plan.length * a.cost > s.ap) { RK.batchConfirm = act; RK.render(); return; }
      RK.batchRun(s, act); RK.render();
    };
  });
  var bp = document.getElementById('btn-batch-part'), bc = document.getElementById('btn-batch-cancel');
  if (bp) bp.onclick = function () { var act = RK.batchConfirm; RK.batchConfirm = null; RK.batchRun(s, act, Math.floor(s.ap / RK.actionDef(act).cost)); RK.render(); };
  if (bc) bc.onclick = function () { RK.batchConfirm = null; RK.render(); };
};

// 範囲選択（Shift＋ドラッグ／範囲選択モード）：地図の上に四角を描き、離したら中の自分の地域を選ぶ
RK.boxStart = function (e) {
  var wrap = document.querySelector('.mapwrap');
  if (!wrap) return null;
  var box = document.getElementById('selbox');
  if (!box) { box = document.createElement('div'); box.id = 'selbox'; wrap.appendChild(box); }
  box.style.display = 'none';
  return { x: e.clientX, y: e.clientY, box: true };
};
RK.boxMove = function (d, e) {
  var wrap = document.querySelector('.mapwrap'), box = document.getElementById('selbox');
  if (!wrap || !box) return;
  var r = wrap.getBoundingClientRect();
  var x0 = Math.min(d.x, e.clientX) - r.left, y0 = Math.min(d.y, e.clientY) - r.top;
  box.style.display = 'block';
  box.style.left = x0 + 'px'; box.style.top = y0 + 'px';
  box.style.width = Math.abs(e.clientX - d.x) + 'px'; box.style.height = Math.abs(e.clientY - d.y) + 'px';
};
RK.boxEnd = function (d, e) {
  var box = document.getElementById('selbox'), svg = document.getElementById('map-svg'), s = RK.state;
  if (box) box.style.display = 'none';
  if (!svg || !s || !s.regions) return;
  var a = RK.clientToMap(svg, d.x, d.y), b = RK.clientToMap(svg, e.clientX, e.clientY);
  var x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
  RK.ownedRegions(s, s.playerId).forEach(function (id) {
    var c = RK.centerOf(id);
    if (c[0] >= x0 && c[0] <= x1 && c[1] >= y0 && c[1] <= y1) RK.multi[id] = true;
  });
  RK.render();
};

if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !RK.state || !RK.state.regions) return;
    if (RK.batchConfirm) { RK.batchConfirm = null; RK.render(); return; }
    if (Object.keys(RK.multi).length) { RK.multiClear(); RK.render(); }
  });
}
