// ===== 画面の表示 =====
// 中央：SVGの世界地図 / 右：自国の数値・選んだ地域・外交 / 下：年表
var RK = window.RK = window.RK || {};
RK.state = null;
RK.sel = null;      // 地図で選んでいる地域
RK.viewIdx = null;  // 地図のズーム（mapViews の番号。null なら自国のまわり）

// ズームの範囲 [x, y, 幅, 高さ]。地図全体と同じ縦横比にそろえる
RK.viewBox = function (v) {
  var M = RK.DATA.worldMap, W = M.size[0], H = M.size[1];
  if (!v.regions) return [0, 0, W, H];
  var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  v.regions.forEach(function (id) {
    var b = M.regions[id].box;
    x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]);
  });
  var pad = 10, w = x1 - x0 + pad * 2, h = y1 - y0 + pad * 2, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  if (w / h > W / H) h = w * H / W; else w = h * W / H;
  return [cx - w / 2, cy - h / 2, w, h];
};

// 自国のまわりのズームを選ぶ（首都がもとの範囲に入っている、いちばん狭いズーム）
RK.homeView = function (s) {
  var M = RK.DATA.worldMap, regs = RK.ownedRegions(s, s.playerId);
  if (!regs.length) return 0;
  var cap = RK.capitalOf(s, s.playerId);
  var c = RK.centerOf(regs.indexOf(cap) >= 0 ? cap : regs[0]);
  var best = 0, bestA = 1e12;
  RK.DATA.mapViews.forEach(function (v, i) {
    if (!v.regions) return;
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    v.regions.forEach(function (id) {
      var b = M.regions[id].box;
      x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]);
    });
    var a = (x1 - x0) * (y1 - y0);
    if (c[0] >= x0 && c[0] <= x1 && c[1] >= y0 && c[1] <= y1 && a < bestA) { best = i; bestA = a; }
  });
  return best;
};

function $(id) { return document.getElementById(id); }
// ゲームサイト（…/games/<フォルダ>/）で開いたときだけ、一覧へ戻るリンクを出す
RK.backLink = function () {
  return /\/games\/[^\/]+\/(index\.html)?$/.test(location.pathname) ? '<a class="backlink" href="../../">← ゲーム一覧にもどる</a>' : '';
};
function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function f1(n) { return (Math.round(n * 10) / 10).toFixed(1); }

// 国を選ぶ画面
RK.renderStart = function () {
  var sp = RK.DATA.timeline.speeds, cur = RK.pickSpeed || 'normal', custom = RK.startMode === 'custom';
  var h = '<div class="start' + (custom ? ' wide' : '') + '">' + RK.backLink() + '<h1>もしもの世界史</h1><p>ゲームの速さ</p><div class="speeds">';
  Object.keys(sp).forEach(function (k) {
    h += '<button class="spd' + (k === cur ? ' on' : '') + '" data-speed="' + k + '">' + esc(sp[k].name) + '<small>' + esc(sp[k].desc) + '</small></button>';
  });
  h += '</div><div class="modes"><button class="mode' + (!custom ? ' on' : '') + '" data-mode="pick">今の国から選ぶ</button>' +
    '<button class="mode' + (custom ? ' on' : '') + '" data-mode="custom">地図の好きな地域から始める</button></div>';
  if (custom) {
    h += RK.renderCustomStart();
  } else {
    var dyn = RK.pickDynasty || 'auto';
    h += '<p>国名の変わり方</p><div class="modes dynmodes">' +
      '<button class="dynm' + (dyn === 'auto' ? ' on' : '') + '" data-dyn="auto">時代に合わせて変える<small>周→秦→漢…のように、内乱や統一が起きると名前が変わる</small></button>' +
      '<button class="dynm' + (dyn === 'fixed' ? ' on' : '') + '" data-dyn="fixed">はじめの名前のまま<small>内乱などは起きるが、国名は変えない</small></button></div>';
    h += '<p>国を1つ選んでください。</p>';
    RK.DATA.nations.filter(function (n) { return n.playable; }).forEach(function (n) {
      var D = RK.DATA.dynasties[n.id];
      h += '<button class="pick" data-nation="' + n.id + '" style="border-color:' + n.color + '">' + esc(n.baseName || n.name) +
        (D && D.start ? '<span class="pstart">はじめの国名：' + esc(D.start) + '</span>' : '') +
        '<small>' + esc(n.desc || '') + '</small></button>';
    });
  }
  if (RK.hasSave()) h += '<p><button id="btn-continue">つづきから</button></p>';
  h += '</div>';
  $('app').innerHTML = h;
  Array.prototype.forEach.call(document.querySelectorAll('.pick'), function (b) {
    b.onclick = function () { RK.state = RK.newGame(b.getAttribute('data-nation'), RK.pickSpeed || 'normal', RK.pickDynasty || 'auto'); RK.sel = null; RK.viewIdx = null; RK.vb = null; RK.render(); };
  });
  Array.prototype.forEach.call(document.querySelectorAll('.dynm'), function (b) {
    b.onclick = function () { RK.pickDynasty = b.getAttribute('data-dyn'); RK.renderStart(); };
  });
  Array.prototype.forEach.call(document.querySelectorAll('.spd'), function (b) {
    b.onclick = function () { RK.pickSpeed = b.getAttribute('data-speed'); RK.renderStart(); };
  });
  Array.prototype.forEach.call(document.querySelectorAll('.mode'), function (b) {
    b.onclick = function () { RK.startMode = b.getAttribute('data-mode'); if (RK.startMode === 'custom') RK.vb = null; RK.renderStart(); };
  });
  if (custom) RK.bindCustomStart();
  var c = $('btn-continue');
  if (c) c.onclick = function () { RK.state = RK.load(); RK.sel = null; RK.viewIdx = null; RK.vb = null; RK.render(); };
};

// 行動ボタン1つ分のHTML（やれない理由があれば灰色にして理由を出す）
RK.actionButton = function (s, a, target) {
  var err = RK.checkAction(s, s.playerId, a.id, target);
  return '<button class="act" data-act="' + a.id + '" data-target="' + (target || '') + '"' + (err ? ' disabled' : '') +
    '>' + esc(a.label) + '<small>' + esc(err || a.desc) + '</small></button>';
};

// 無主の地域の色。となりどうしが同じ色にならないように、4色から選ぶ（最初に1回だけ決める）
RK.NEUTRAL = ['#e3dccb', '#d6cfbd', '#ddd3c2', '#cfc8b6'];
RK.neutralColor = function (rid) {
  if (!RK._neutral) {
    RK._neutral = {};
    RK.DATA.regions.forEach(function (rd) {
      var used = {};
      RK.DATA.regions.forEach(function (o) {
        if (RK._neutral[o.id] != null && RK.areNeighbors(rd.id, o.id)) used[RK._neutral[o.id]] = 1;
      });
      for (var i = 0; i < RK.NEUTRAL.length; i++) if (!used[i]) { RK._neutral[rd.id] = i; break; }
      if (RK._neutral[rd.id] == null) RK._neutral[rd.id] = 0;
    });
  }
  return RK.NEUTRAL[RK._neutral[rid]];
};

// ===== 地図 =====
// 地図の形（地域の輪郭・海の道・国境線）は、最初に1回だけ作る。
// そのあとは、変わったところだけを書きかえる：地域の色（持ち主が変わったときだけ）、ふちの強調、矢印、地名、国名、凡例。
// 拡大・移動は svg の viewBox（表示の位置と倍率）を変えるだけ（src/mapview.js）。
function setInner(el, html) { if (el && el._html !== html) { el.innerHTML = html; el._html = html; } }

// 地図の骨組みを作る（box の中に1回だけ）
function buildMapSkeleton(box) {
  var M = RK.DATA.worldMap, W = M.size[0], H = M.size[1];
  var fills = '', outs = '';
  RK.DATA.regions.forEach(function (rd) {
    var g = M.regions[rd.id]; if (!g) return;
    fills += '<path class="reg" data-id="' + rd.id + '" d="' + g.d + '"/>';
    outs += '<path class="rout" d="' + g.o + '"/>';
  });
  // 海の道（航海術を持つと使える）を点線で描く。地図の端をまたぐ道は、両はしから外へ向かう線にする
  var seas = '', drawn = {};
  RK.DATA.regions.forEach(function (rd) {
    (rd.sea || []).forEach(function (b) {
      var key = [rd.id, b].sort().join('|'); if (drawn[key]) return; drawn[key] = 1;
      var p = RK.centerOf(rd.id), q = RK.centerOf(b);
      if (Math.abs(p[0] - q[0]) > W / 2) {
        var L = p[0] < q[0] ? p : q, R = p[0] < q[0] ? q : p;
        var dy = (R[1] - L[1]) * (L[0]) / (L[0] + W - R[0]);
        seas += '<line class="sea" x1="' + L[0] + '" y1="' + L[1] + '" x2="0" y2="' + (L[1] + dy) + '"/>' +
                '<line class="sea" x1="' + R[0] + '" y1="' + R[1] + '" x2="' + W + '" y2="' + (L[1] + dy) + '"/>';
      } else {
        seas += '<line class="sea" x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '"/>';
      }
    });
  });
  var ctl = '<div class="mapctl"><button id="btn-zin" title="拡大">＋</button><button id="btn-zout" title="縮小">－</button>' +
    '<button id="btn-zall" title="全体表示に戻す">全体</button></div>';
  var k = RK.zoomK();
  box.innerHTML = '<div class="zoomslot"></div><div class="mapwrap"><div class="bannerslot"></div>' + ctl +
    '<svg id="map-svg" class="map" viewBox="' + RK.vb.join(' ') + '"><rect x="' + (-W) + '" y="' + (-H) + '" width="' + (W * 3) + '" height="' + (H * 3) + '" class="ocean"/>' +
    seas + '<g id="g-fills">' + fills + '</g><path class="cline" d="' + M.countryLines + '"/>' + outs +
    '<g id="g-top"></g><g class="arrows" id="g-arrows"></g>' +
    '<g id="g-lbl" style="font-size:' + (11 * k) + 'px;stroke-width:' + (3 * k) + 'px"></g>' +
    '<g id="g-names" style="font-size:' + (RK.NATION_FONT * k) + 'px;stroke-width:' + (3 * k) + 'px"></g></svg></div><div class="legendslot"></div>';
  box._regEls = {};
  Array.prototype.forEach.call(box.querySelectorAll('path.reg'), function (p) { box._regEls[p.getAttribute('data-id')] = p; });
  box._built = true;
}

// 地図を、いまの状態に合わせる（変わったところだけ書きかえる）
RK.drawMap = function (s, box) {
  var C = RK.DATA.config, M = RK.DATA.worldMap;
  if (!RK.vb) { RK.viewIdx = RK.homeView(s); RK.vb = RK.clampVB(RK.viewBox(RK.DATA.mapViews[RK.viewIdx])); }
  if (!box._built || !box.querySelector('#map-svg')) buildMapSkeleton(box);
  var targets = s.over ? [] : RK.invadeTargets(s, s.playerId), isTgt = {};
  targets.forEach(function (id) { isTgt[id] = true; });
  var F = RK.frontInfo(s), hit = RK.hitRegions(s);
  // このターンにはじめて見る占領（色が変わる瞬間を見せる）
  var fresh = {};
  (s.turnBattles || []).forEach(function (b) { if (b.win && !RK.seenBattles[b.id]) fresh[b.rid] = b; });
  var crisisSet = RK.crisisRegionSet(s);
  var dis = {};                                            // このターンの天災・疫病の印
  (s.turnDisasters || []).forEach(function (d) { d.regions.forEach(function (rid) { if (!dis[rid] || dis[rid].indexOf(d.icon) < 0) dis[rid] = (dis[rid] || '') + d.icon; }); });
  // 地域の色：持ち主が変わった地域だけ書きかえる
  var labels = '';
  RK.DATA.regions.forEach(function (rd) {
    var g = M.regions[rd.id], el = box._regEls[rd.id]; if (!g || !el) return;
    var r = s.regions[rd.id], o = r.owner ? RK.nationDef(r.owner) : null;
    var col = o ? o.color : RK.neutralColor(rd.id), from = null;
    if (fresh[rd.id]) { var old = fresh[rd.id].defender; from = old ? RK.nationDef(old).color : RK.neutralColor(rd.id); }   // 最初は元の持ち主の色で描き、あとで新しい色に変える
    var cls = 'reg' + (o ? '' : ' neutral') + (RK.invadeMode && isTgt[rd.id] ? ' glow' : '');
    var want = (from || col) + '|' + (from ? col : '') + '|' + cls;
    if (el._want !== want) {
      el._want = want;
      el.style.fill = ''; el.style.stroke = '';
      el.setAttribute('fill', from || col); el.setAttribute('stroke', from || col);
      if (from) el.setAttribute('data-to', col); else el.removeAttribute('data-to');
      el.setAttribute('class', cls);
    }
    var capOf = r.owner && RK.isHome(s, rd.id, r.owner);
    var hot = (r.unrest || 0) >= C.unrestWarn;            // 独立運動の兆し
    var warnC = crisisSet[rd.id];                         // 危機の兆し・独立寸前（src/crisis.js）
    labels += '<text class="lbl" x="' + g.label[0] + '" y="' + g.label[1] + '">' + (capOf ? '<tspan class="star' + (r.owner === s.playerId ? ' mine' : '') + '">★</tspan>' : '') +
      (warnC ? '<tspan class="warnc">⚠</tspan>' : '') + (hot ? '<tspan class="fist' + (r.owner === s.playerId ? ' mine' : '') + '">✊</tspan>' : '') +
      (dis[rd.id] ? '<tspan class="dis">' + dis[rd.id] + '</tspan>' : '') +
      esc(rd.name.replace(/（.*）/, '')) + '</text>';
  });
  // ふちの強調（前線 → 攻められた → 侵攻できる → 選んだ地域 の順に重ねる）
  var top = '';
  RK.DATA.regions.forEach(function (rd) {
    var g = M.regions[rd.id]; if (!g) return;
    if (F.mine[rd.id] || F.enemy[rd.id]) top += '<path class="rout front" d="' + g.o + '"/>';
  });
  RK.DATA.regions.forEach(function (rd) {
    var g = M.regions[rd.id]; if (!g) return;
    if (hit[rd.id]) top += '<path class="rout hit" d="' + g.o + '"/>';
    if (isTgt[rd.id]) top += '<path class="rout tgt' + (RK.invadeMode ? ' on' : '') + '" d="' + g.o + '"/>';
  });
  RK.DATA.regions.forEach(function (rd) {
    var g = M.regions[rd.id]; if (!g) return;
    if (RK.multi && RK.multi[rd.id] && s.regions[rd.id].owner === s.playerId) top += '<path class="rout multi" d="' + g.o + '"/>';
    if (RK.sel === rd.id) top += '<path class="rout sel" d="' + g.o + '"/>';
    if (fresh[rd.id]) top += '<path class="rout cap" d="' + g.o + '"/>';
    if (dis[rd.id]) top += '<path class="rout dis" d="' + g.o + '"/>';
    if (crisisSet[rd.id]) top += '<path class="rout crisis" d="' + g.o + '"/>';
  });
  // 国の名前を、その国の地域の真ん中あたりに大きく出す
  var names = '';
  RK.DATA.nations.forEach(function (n) {
    var regs = RK.ownedRegions(s, n.id);
    if (!regs.length || (regs.length < 2 && n.id !== s.playerId)) return;   // 1地域だけの国は凡例で見る
    var x = 0, y = 0; regs.forEach(function (id) { var c = RK.centerOf(id); x += c[0]; y += c[1]; });
    names += '<text class="nname" x="' + x / regs.length + '" y="' + (y / regs.length) + '" dy="-0.7em">' + esc(n.name.replace(/（.*）/, '')) + '</text>';
  });
  var svg = box.querySelector('#map-svg');
  svg.setAttribute('class', 'map' + (RK.invadeMode ? ' invading' : ''));
  setInner(box.querySelector('#g-top'), top);
  setInner(box.querySelector('#g-arrows'), RK.renderArrows(s, RK.zoomK(), true));
  setInner(box.querySelector('#g-lbl'), labels);
  setInner(box.querySelector('#g-names'), names);
  // 地図の外：ズームのボタン・侵攻の案内・凡例
  var zoom = '<div class="zoom">';
  RK.DATA.mapViews.forEach(function (v, i) {
    zoom += '<button class="zbtn' + (i === RK.viewIdx ? ' on' : '') + '" data-v="' + i + '">' + esc(v.name) + '</button>';
  });
  zoom += '<span class="small muted zhint">ホイールで拡大・縮小／ドラッグで移動／ダブルクリックで寄る</span></div>';
  var banner = RK.invadeMode ? '<div class="banner">⚔ 攻める地域をクリックしてください（光っている地域）。マウスをのせると勝てる確率が出ます。' +
    '<button class="mini" id="btn-invade-off">やめる</button></div>' : '';
  var legend = '<div class="legend"><span class="tgtmark">黄色の点線</span>＝侵攻できる地域　<span class="frontmark">赤いふち</span>＝戦争中の相手との前線　' +
    '矢印＝このターンの戦い（✕は失敗）　✊＝独立運動の兆し（独立の気運50以上）　☠🌋🌾＝このターンの疫病・地震や噴火・飢饉（紫のふち）　細い点線＝海の道（「大航海の航海術」で使える）</div><div class="legend">';
  RK.DATA.nations.forEach(function (n) {
    if (RK.alive(s, n.id)) legend += '<span class="lg"><span class="chip" style="background:' + n.color + '"></span>' + esc(n.name) + '</span>';
  });
  legend += '</div>';
  setInner(box.querySelector('.zoomslot'), zoom);
  setInner(box.querySelector('.bannerslot'), banner);
  setInner(box.querySelector('.legendslot'), legend);
};

// 地域の名前を置く場所（地図データの label）
RK.centerOf = function (rid) {
  return RK.DATA.worldMap.regions[rid].label;
};

RK.renderRegionCard = function (s) {
  if (!RK.sel) return '<div class="card muted">地図で地域をクリックしてください。</div>';
  var rd = RK.regionDef(RK.sel), r = s.regions[RK.sel], o = r.owner ? RK.nationDef(r.owner) : null;
  var isCap = r.owner && RK.isHome(s, RK.sel, r.owner);
  var h = '<div class="card"><b>' + (isCap ? '<span class="capmark">★</span>' : '') + esc(rd.name) + '</b>　' +
    (o ? '<span class="chip" style="background:' + o.color + '"></span>' + esc(o.name) + (isCap ? '<span class="small">の本拠地</span>' : '') : '<span class="muted">無主</span>') +
    '<div class="small">人口 ' + f1(r.pop) + '万 <span data-help="cap">／上限 ' + Math.round(RK.regionCap(s, RK.sel)) + '万　開発度 ' + Math.round((r.dev || 0) * 100) + '%</span>　農業 ' + r.farm + '　都市 ' + r.city +
    '　守り 約' + f1(RK.defense(s, RK.sel, r.owner !== s.playerId ? s.playerId : null)) +
    (r.owner !== s.playerId ? '　攻めたときの勝率 約' + Math.round(RK.battleOdds(s, s.playerId, RK.sel).p * 100) + '%' : '') +
    (r.bld && Object.keys(r.bld).length ? '<div class="small">建物：' + RK.DATA.buildings.filter(function (b) { return RK.bldLevel(r, b.id); }).map(function (b) { return b.icon + b.name + ' Lv' + RK.bldLevel(r, b.id); }).join('　') + '</div>' : '') +
    '</div>' + RK.unrestHtml(s, RK.sel) + '<div class="actions">';
  ['farm', 'city', 'invade'].forEach(function (id) { h += RK.actionButton(s, RK.actionDef(id), RK.sel); });
  if (r.owner === s.playerId && !isCap) { h += RK.actionButton(s, RK.actionDef('garrison'), RK.sel); h += RK.actionButton(s, RK.actionDef('appease'), RK.sel); }
  if (r.owner === s.playerId) RK.DATA.buildings.forEach(function (b) {
    var a = RK.actionDef('b_' + b.id), lv = RK.bldLevel(r, b.id);
    if (lv >= b.max || RK.techGate(s, s.playerId, b)) return;          // 技術がまだの建物は出さない（data/unlocks.js）
    h += '<button class="act" data-act="' + a.id + '" data-target="' + RK.sel + '"' + (RK.checkAction(s, s.playerId, a.id, RK.sel) ? ' disabled' : '') + '>' +
      esc(a.label) + '（Lv' + lv + '→' + (lv + 1) + '）<small>💰' + RK.bldCost(s, RK.sel, b.id) + '　' + esc(RK.checkAction(s, s.playerId, a.id, RK.sel) || b.desc) + '</small></button>';
  });
  if (r.owner && r.owner !== s.playerId && !isCap && !RK.isAlly(s, s.playerId, r.owner)) h += RK.actionButton(s, RK.actionDef('support'), RK.sel);
  if (r.owner === s.playerId && !isCap) h += RK.actionButton(s, RK.actionDef('moveCapital'), RK.sel);
  if (r.owner !== s.playerId && RK.jointPartners(s, s.playerId, RK.sel).length) h += RK.actionButton(s, RK.actionDef('joint'), RK.sel);
  if (!r.owner && RK.hasUnlock(s, s.playerId, 'colonize') && RK.colonyTargets(s, s.playerId).indexOf(RK.sel) >= 0) h += RK.actionButton(s, RK.actionDef('colonize'), RK.sel);
  if (r.owner !== s.playerId && RK.hasUnlock(s, s.playerId, 'airstrike')) h += RK.actionButton(s, RK.actionDef('airstrike'), RK.sel);
  if (r.owner && r.owner !== s.playerId && RK.hasIntel(s, s.playerId, r.owner)) h += RK.intelHtml(s, r.owner);
  if (r.owner && r.owner !== s.playerId && RK.isAlly(s, s.playerId, r.owner)) h += RK.actionButton(s, RK.actionDef('betray'), RK.sel);
  return h + '</div></div>';
};

// 技術ツリー（研究できるものはボタン、まだのものは「先に必要」を表示）
// 技術でアンロックされるものの名前（long なら説明つき）
function ulText(tid, long) {
  var ul = RK.techUnlocks(tid);
  if (!ul.length) return '';
  return long ? '\n🔓 ' + ul.map(function (u) { return u.name + '（' + RK.KIND_NAME[u.kind] + '）：' + u.desc; }).join('\n🔓 ')
              : ul.map(function (u) { return u.icon + u.name; }).join('・');
}
RK.renderTechs = function (s) {
  var me = s.nations[s.playerId], h = '<h3>技術（研究1回 +' + f1(RK.researchPoints(s, s.playerId)) + 'ポイント）</h3><div class="card">';
  h += '<div class="small">習得ずみ：' + (me.techs.length ? me.techs.map(function (id) { return RK.techDef(id).name; }).join('、') : 'まだなし') + '</div>';
  var av = RK.techAvailable(s, s.playerId);
  h += '<div class="actions two">';
  av.forEach(function (t) {
    var err = RK.checkAction(s, s.playerId, 'research', t.id);
    var prog = Math.round((me.progress[t.id] || 0) * 10) / 10;
    h += '<button class="act" data-act="research" data-target="' + t.id + '"' + (err ? ' disabled' : '') +
      ' title="' + esc('史実：' + RK.fmtYear(t.histYear) + 'ごろ。' + t.histNote + ulText(t.id, true)) + '">' + esc(t.name) +
      '<small>' + prog + '/' + RK.techCost(s, s.playerId, t.id) + '（' + RK.DATA.eras[t.era] + '）' + (ulText(t.id) ? '<br>🔓 ' + esc(ulText(t.id)) : '') + '</small></button>';
  });
  h += '</div>';
  var locked = RK.DATA.techs.filter(function (t) { return !me.techs.includes(t.id) && RK.techError(s, s.playerId, t.id); });
  if (locked.length) {
    h += '<details data-key="locked-techs"><summary class="small">まだ研究できない技術（' + locked.length + '）</summary>';
    locked.forEach(function (t) { h += '<div class="small">' + esc(t.name) + (ulText(t.id) ? '　🔓' + esc(ulText(t.id)) : '') + '　<span class="muted">' + esc(RK.techError(s, s.playerId, t.id)) + '</span></div>'; });
    h += '</details>';
  }
  // アンロックの一覧（data/unlocks.js）
  h += '<details data-key="unlock-list"><summary class="small">🔓 技術でアンロックされるもの（' + Object.keys(RK.DATA.unlocks).length + '）</summary><table class="cmp ultable">' +
    '<tr><th>技術</th><th>アンロックされるもの</th><th></th></tr>';
  RK.DATA.techs.forEach(function (t) {
    var ul = RK.techUnlocks(t.id);
    if (!ul.length) return;
    var have = me.techs.indexOf(t.id) >= 0;
    h += '<tr class="' + (have ? 'ulhave' : '') + '"><td class="small">' + esc(t.name) + '<br><span class="muted">' + RK.DATA.eras[t.era] + '</span></td><td class="small">' +
      ul.map(function (u) { return '<b>' + u.icon + ' ' + esc(u.name) + '</b>（' + RK.KIND_NAME[u.kind] + '）' + esc(u.desc); }).join('<br>') + '</td><td class="small">' + (have ? '<b class="up">使える</b>' : '<span class="muted">まだ</span>') + '</td></tr>';
  });
  h += '</table></details>';
  return h + '</div>';
};

// 年表：「史実」と「この世界」を並べた比較表（史実の年をすぎたイベントだけ出す）
RK.renderCompare = function (s) {
  var label = { same: ['史実どおり', 'st-same'], different: ['ちがう結果', 'st-diff'], missed: ['起きなかった', 'st-miss'],
                pending: ['選択中', 'st-wait'], wait: ['まだ起きていない', 'st-wait'] };
  // 史実イベント（data/events.js）と、国名の変化・新しい国の出現（data/dynasties.js。自国と大きなもの）をまぜて、新しい順に出す
  var rows = RK.DATA.events.filter(function (e) { return e.histYear <= s.year; }).map(function (e) {
    return { year: e.histYear, name: e.name, histText: e.histText, world: s.events[e.id] || null };
  }).concat(RK.dynCompareRows(s)).concat(RK.disCompareRows ? RK.disCompareRows(s) : []).concat(RK.peopleCompareRows ? RK.peopleCompareRows(s) : []).sort(function (a, b) { return b.year - a.year; });
  var h = '<h2>年表：史実 と この世界</h2>';
  if (!rows.length) return h + '<div class="small">最初の史実イベントは' + RK.fmtYear(Math.min.apply(null, RK.DATA.events.map(function (e) { return e.histYear; }))) + 'です。</div>';
  h += '<table class="cmp"><tr><th>史実</th><th>この世界</th></tr>';
  rows.forEach(function (e) {
    var w = e.world, st = label[w ? w.status : 'wait'];
    h += '<tr' + (e.mine ? ' class="me"' : '') + '><td><b>' + RK.fmtYear(e.year) + '　' + esc(e.name) + '</b><div class="small">' + esc(e.histText) + '</div></td>' +
      '<td><span class="badge ' + st[1] + '">' + st[0] + '</span>' +
      (w ? '<b>' + RK.fmtYear(w.year) + '</b><div class="small">' + esc(w.text) + '</div>' : '') + '</td></tr>';
  });
  return h + '</table>';
};

// イベントのダイアログ（まだ読んでいないものを1つずつ出す）
RK.renderModal = function (s) {
  if (!s.pending || !s.pending.length) return '';
  var p = s.pending[0];
  var dl = RK.delayModal ? ' delayed' : '';
  RK.delayModal = false;
  if (p.type === 'era') return '<div class="overlay' + dl + '"><div class="modal eramodal"><div class="small">' + RK.fmtYear(s.year) + '</div>' +
    '<div class="erafrom">' + esc(p.from) + ' →</div><h1 class="eraname">' + esc(p.to) + 'の時代へ</h1><p>' + esc(p.desc || '') + '</p>' +
    '<p class="small">これからは 1ターン＝約' + p.years + '年 で進みます。</p><button class="choice" data-i="ok">次へ</button></div></div>';
  if (p.type === 'request') return '<div class="overlay' + dl + '"><div class="modal">' + RK.renderRequest(s, p) + '</div></div>';
  if (p.type === 'notice') return '<div class="overlay' + dl + '"><div class="modal alarm"><div class="small">' + RK.fmtYear(s.year) +
    (s.pending.length > 1 ? '（あと' + (s.pending.length - 1) + '件）' : '') + '</div><h2>' + esc(p.title) + '</h2>' +
    p.lines.map(function (x) { return '<div class="world">' + esc(x) + '</div>'; }).join('') +
    (p.hint ? '<p class="small">💡 ' + esc(p.hint) + '</p>' : '') + '<button class="choice" data-i="ok">OK</button></div></div>';
  if (p.type === 'dynasty') return '<div class="overlay' + dl + '"><div class="modal dynmodal"><div class="small">' + RK.fmtYear(p.year) + '　国の歴史' +
    (s.pending.length > 1 ? '（あと' + (s.pending.length - 1) + '件）' : '') + '</div><h2>' + esc(p.name) + '</h2>' +
    (p.histText ? '<div class="hist"><b>史実では</b>　' + esc(p.histText) + '</div>' : '') +
    '<div class="world"><b>この世界では</b>　' + esc(p.text) + '</div><button class="choice" data-i="ok">OK</button></div></div>';
  if (p.type === 'crisis') return '<div class="overlay' + dl + '"><div class="modal alarm crisismodal">' + RK.renderCrisisModal(s, p) + '</div></div>';
  if (p.type === 'summary') return '<div class="overlay' + dl + '"><div class="modal wide">' + RK.renderSummary(s, p) + '</div></div>';
  if (p.type) return '<div class="overlay' + dl + '"><div class="modal' + (p.type === 'attack' ? ' alarm' : '') + '">' + RK.renderBattleModal(s, p) + '</div></div>';
  var h = '<div class="overlay' + dl + '"><div class="modal"><div class="small">' + RK.fmtYear(p.year != null ? p.year : s.year) + '　史実イベント' +
    (s.pending.length > 1 ? '（あと' + (s.pending.length - 1) + '件）' : '') + '</div><h2>' + esc(p.name) + '</h2>' +
    '<div class="hist"><b>史実では</b>　' + esc(p.histText) + '</div>' +
    '<div class="world"><b>この世界では</b>　' + esc(p.text) + '</div>';
  if (p.choices) {
    h += '<p>どうしますか？</p>';
    p.choices.forEach(function (c, i) { h += '<button class="choice" data-i="' + i + '">' + esc(c.label) + '</button>'; });
  } else {
    h += '<button class="choice" data-i="ok">OK</button>';
  }
  return h + '</div></div>';
};

// 国家方針（毎ターン自動で効く。行動ポイントは使わない）
RK.renderPolicies = function (s) {
  var p = s.playerId, slots = RK.policySlots(s, p), st = s.nations[p];
  st.policies = st.policies || [];
  var next = RK.DATA.policySlots.filter(function (x) { return x.slots > slots; })[0];
  var h = '<h3>国家方針 <small>（毎ターン自動で効く・行動ポイントは使わない）</small></h3><div class="card">';
  for (var i = 0; i < slots; i++) {
    var cur = st.policies[i] || '';
    h += '<div class="polrow"><select class="pol" data-slot="' + i + '"' + (s.over ? ' disabled' : '') + '><option value="">（方針なし）</option>';
    RK.DATA.policies.forEach(function (pd) {
      var taken = pd.id !== cur && st.policies.indexOf(pd.id) >= 0, need = RK.techGate(s, p, pd);
      h += '<option value="' + pd.id + '"' + (pd.id === cur ? ' selected' : '') + (taken || need ? ' disabled' : '') + '>' + pd.icon + ' ' + esc(pd.name) + (need ? '（' + esc(need) + '）' : '') + '</option>';
    });
    h += '</select><span class="small">' + (cur ? esc(RK.policyDef(cur).desc) : '空いている枠') + '</span></div>';
  }
  h += '<div class="small muted">' + (next ? '技術を ' + next.techs + ' つ持つと、枠が ' + next.slots + ' つになる。' : '枠はこれで最大。') +
    '方針を別のものに変えると、混乱で安定度 -' + RK.DATA.config.policyChangeCost + '。</div></div>';
  return h;
};

// 「このターンの変化」のダイアログ
RK.renderSummary = function (s, p) {
  function sign(v, d) { var r = Math.round(v * Math.pow(10, d)) / Math.pow(10, d); return (r > 0 ? '+' : '') + r.toFixed(d); }
  var h = '<div class="small">' + RK.fmtYear(p.from) + ' → ' + RK.fmtYear(p.to) + '（' + (p.to - p.from) + '年）</div><h2>このターンの変化</h2><table class="cmp sum">';
  p.rows.forEach(function (r) {
    var d = r.after - r.before, intk = r.key === 'regions' || r.key === 'techs', dig = intk ? 0 : 1;
    h += '<tr><td><b>' + r.label + '</b></td><td>' + (intk ? r.before : f1(r.before)) + ' → ' + (intk ? r.after : f1(r.after)) + (r.unit || '') +
      '</td><td class="' + (d > 0.05 ? 'up' : (d < -0.05 ? 'down' : 'muted')) + '"><b>' + sign(d, dig) + '</b>' +
      (!intk && Math.abs(r.before) > 0.01 ? ' <small>(' + sign(d / r.before * 100, 0) + '%)</small>' : '') + '</td><td class="small">';
    h += r.reasons.map(function (x) { return x[1] == null ? esc(x[0]) : esc(x[0]) + ' <b>' + sign(x[1], 2) + '</b>'; }).join('<br>');
    h += '</td></tr>';
  });
  h += '</table>';
  if (p.techs[1] > p.techs[0]) h += '<div class="small">新しい技術：' + (p.techs[1] - p.techs[0]) + 'つ</div>';
  if (p.events.length) {
    h += '<h3>このターンの行動と出来事</h3><div class="loglist small sumlog">' + p.events.map(function (t) { return '<div>・' + esc(t) + '</div>'; }).join('') + '</div>';
  }
  var adv = RK.advise(s, 2);
  if (adv.length) h += '<div class="advice">' + adv.map(function (x) { return '<div>💡 ' + esc(x) + '</div>'; }).join('') + '</div>';
  h += '<div class="small muted">※ 表の「理由」は毎ターンの自然な変化です。研究・農業・戦い・イベントによる変化は、下の「行動と出来事」を見てください。</div>';
  return h + '<button class="choice" data-i="ok">OK</button>';
};

RK.renderDiplomacy = function (s) {
  var h = '<h3>外交</h3>', any = false;
  RK.DATA.nations.forEach(function (n) {
    if (n.id === s.playerId || !RK.alive(s, n.id)) return;
    any = true;
    var rel = RK.rel(s, s.playerId, n.id);
    var st = { peace: '平和', war: '戦争中', ally: '同盟' }[rel.status] + (rel.trade ? '・交易中' : '');
    var op = Math.round(rel.opinion || 0), C = RK.DATA.config, rep = Math.round(s.nations[n.id].rep != null ? s.nations[n.id].rep : C.repStart);
    var warn = rel.status === 'ally' && op < C.allyWarn;
    var stronger = RK.power(s, n.id) > RK.power(s, s.playerId) * C.aiBetrayRatio;
    h += '<div class="card' + (warn ? ' allywarn' : '') + '"><span class="chip" style="background:' + n.color + '"></span><b>' + esc(n.name) + '</b>　' + st +
      '　<small>国力 ' + f1(RK.power(s, n.id)) + '（自国 ' + f1(RK.power(s, s.playerId)) + '）</small>' +
      '<div class="small" data-help="opinion">関係の良さ <b class="' + (op >= 30 ? 'up' : (op < 0 ? 'down' : '')) + '">' + (op > 0 ? '+' : '') + op + '</b>' +
      '　評判 ' + rep + '/100' + (rel.status === 'ally' && rel.allyYear != null ? '　同盟 ' + RK.fmtYear(rel.allyYear) + 'から' : '') + '</div>' +
      (warn ? '<div class="small down">⚠ 関係が悪くなっています。' + (stronger ? 'あなたより強いので、' : '') + '裏切られるかもしれません。交易や共同侵攻で関係を良くしましょう。</div>' : '') +
      '<div class="actions two">';
    var acts = rel.status === 'ally' ? ['breakAlly', 'trade', 'gift'] : ['declare', 'peace', 'alliance', 'trade', 'gift'];
    if (RK.hasUnlock(s, s.playerId, 'spy') && !RK.hasIntel(s, s.playerId, n.id)) acts.push('spy');
    acts.forEach(function (id) { h += RK.actionButton(s, RK.actionDef(id), n.id); });
    h += '</div>' + (RK.hasIntel(s, s.playerId, n.id) ? RK.intelHtml(s, n.id) : '') + '</div>';
  });
  return any ? h : '';
};

// プレイヤーが攻める：矢印のアニメ → 色が変わる → 結果のダイアログ
RK.attack = function (s, rid, act) {
  var before = (s.turnBattles || []).length;
  s.turnLeft = [];
  if (!RK.doAction(s, s.playerId, act || 'invade', rid)) { RK.render(); return; }
  RK.invadeMode = false;
  var b = s.turnBattles[s.turnBattles.length - 1];
  if (s.turnBattles.length > before) s.pending.push({ type: 'battle', battle: b });
  RK.delayModal = true;
  RK.render();
};

// 部分の中身を書き換える。前と同じなら何もしない。書き換えるときは、スクロール位置と開いていた折りたたみを保つ
RK.setSection = function (el, html) {
  if (!el || el._html === html) return false;
  var keep = [], open = {};
  if (el.querySelectorAll) {
    keep.push([el, el.scrollTop]);
    Array.prototype.forEach.call(el.querySelectorAll('[data-scroll]'), function (x) { keep.push([x.getAttribute('data-scroll'), x.scrollTop]); });
    Array.prototype.forEach.call(el.querySelectorAll('details[data-key]'), function (d) { open[d.getAttribute('data-key')] = d.open; });
  }
  el.innerHTML = html;
  el._html = html;
  if (el.querySelectorAll) {
    Array.prototype.forEach.call(el.querySelectorAll('details[data-key]'), function (d) {
      var k = d.getAttribute('data-key'); if (open[k] != null) d.open = open[k];
    });
    keep.forEach(function (x) {
      var t = typeof x[0] === 'string' ? el.querySelector('[data-scroll="' + x[0] + '"]') : x[0];
      if (t) t.scrollTop = x[1];
    });
  }
  return true;
};

RK.render = function () {
  var s = RK.state, C = RK.DATA.config;
  var me = s.nations[s.playerId], def = RK.nationDef(s.playerId);

  var grp = RK.groupName(s.playerId);
  var right = '<h2><span class="chip" style="background:' + def.color + '"></span>' + esc(def.name) +
    (grp !== def.name ? ' <small class="grp">' + esc(grp) + '</small>' : '') + '</h2>' +
    '<div class="year"><span class="era">' + esc(RK.eraOf(s.year).name) + '</span>' +
    (RK.climateAt && RK.climateAt(s.year) ? '<span class="clim" data-help="climate">' + RK.climateAt(s.year).icon + esc(RK.climateAt(s.year).name) + '</span>' : '') + RK.fmtYear(s.year) + '　<small>ターン ' + s.turn +
    '（1ターン＝' + RK.turnYears(s) + '年）</small></div>' +
    '<div class="stats">' +
    stat('人口', f1(RK.nationPop(s, s.playerId)) + '万') + stat('経済', f1(me.econ)) +
    stat('技術', me.techs.length + '/' + RK.DATA.techs.length) + stat('軍事力', f1(me.army)) +
    stat('安定度', f1(me.stability) + '/10') + stat('文化', f1(me.culture)) +
    stat('国庫', f1(RK.goldOf(s, s.playerId))) + stat('戦う力', f1(RK.power(s, s.playerId))) + '</div>';
  right += '<div class="statbar"><span class="small" data-help="rep">評判 <b>' + Math.round(me.rep != null ? me.rep : RK.DATA.config.repStart) + '</b>/100</span>' +
    '<button class="mini" id="btn-links">数値のつながりを見る</button></div>' +
    '<div class="statbar"><button class="mini" id="btn-chron">📖 年代記を読む</button><span class="small" data-help="change">歴史改変度 <b>' + ((s.change || RK.changeScore(s)).total) + '%</b></span></div>';
  var adv = s.over ? [] : RK.advise(s, 2);
  if (adv.length) right += '<div class="advice">' + adv.map(function (x) { return '<div>💡 ' + esc(x) + '</div>'; }).join('') + '</div>';
  if (!s.over) {
    var apNow = RK.apFor(s, s.playerId), apMax = Math.max(s.ap, s.apStart || s.ap);
    s.apStart = apMax;
    right += '<div class="ap" data-help="ap">行動ポイント：' + new Array(Math.max(0, s.ap) + 1).join('●') +
      new Array(Math.max(0, apMax - s.ap) + 1).join('○') + ' <small>' + s.ap + '/' + apMax + '</small></div>' +
      '<div class="small apnext">次のターン：<b>' + apNow.total + 'ポイント</b>（基本' + apNow.base + ' ＋ 地域' + apNow.regions +
      '（' + apNow.nRegions + '地域）＋ 経済' + apNow.econ + '、上限' + C.apMax + '）</div>';
    var invErr = null;
    if (s.ap < RK.actionDef('invade').cost) invErr = '行動ポイントが足りない';
    else if (RK.invadesUsed(s, s.playerId) >= RK.invadesPerTurn(s)) invErr = 'このターンはもう侵攻した（1ターンに' + RK.invadesPerTurn(s) + '回まで）';
    else if (!RK.invadeTargets(s, s.playerId).length) invErr = 'となりに攻められる地域がない';
    if (invErr) RK.invadeMode = false;
    right += '<div class="actions two">' + RK.actionButton(s, RK.actionDef('army')) +
      '<button class="act invbtn' + (RK.invadeMode ? ' on' : '') + '" id="btn-invade"' + (invErr && !RK.invadeMode ? ' disabled' : '') + '>' +
      (RK.invadeMode ? '⚔ 侵攻をやめる' : '⚔ 侵攻する') + '<small>' + esc(RK.invadeMode ? '光っている地域をクリック' : (invErr || '攻める地域を地図で選ぶ')) + '</small></button></div>';
  } else {
    right += '<p><b>ゲーム終了</b></p><button id="btn-report" class="next">2026年の世界レポートを見る</button> <button id="btn-read-book">📖 この世界の歴史書</button>';
  }
  right += RK.renderCrisisCard(s) + RK.renderTreasury(s) + RK.renderPeople(s) + RK.renderPolicies(s) + RK.renderWars(s) + RK.renderRegionCard(s) + RK.renderMultiPanel(s) + RK.renderTechs(s) + RK.renderDiplomacy(s);
  if (!s.over) right += '<button id="btn-next" class="next">次のターン ▶</button>';
  right += '<div class="sub">' + RK.backLink() + '<button id="btn-save">保存</button> <button id="btn-new">最初から</button>' +
    (s.lastSummary ? ' <button id="btn-summary">前のターンの変化</button>' : '') +
    '<label class="small chk"><input type="checkbox" id="chk-summary"' + (!s.settings || s.settings.summary !== false ? ' checked' : '') + '> ターンの終わりに「このターンの変化」を出す</label>' +
    (RK.DATA.dynasties[s.playerId] ? '<label class="small chk"><input type="checkbox" id="chk-dyn"' + (s.settings.dynasty !== 'fixed' ? ' checked' : '') + '> 国名を時代に合わせて変える（王朝の交代など）</label>' : '') + '</div>';

  var log = '<div class="tl"><div class="tlcol" data-scroll="cmp">' + RK.renderCompare(s) + '</div>' +
    '<div class="tlcol" data-scroll="log"><h2>この世界の出来事</h2><div class="loglist">';
  s.log.slice().reverse().forEach(function (e) {
    log += '<div><b>' + RK.fmtYear(e.year) + '</b>　' + esc(e.text) + '</div>';
  });
  log += '</div></div></div>';

  // 画面は「地図・右・下・ダイアログ」の4つに分けて、中身が変わった部分だけ書き換える
  // （書き換えるときも、スクロール位置と開いていた折りたたみは元に戻す）
  var app = $('app');
  if (!app.querySelector || !app.querySelector('.grid')) {
    app.innerHTML = '<div class="grid"><section class="mapbox"></section><section class="right"></section><section class="bottom"></section></div><div id="overlay"></div>';
  }
  RK.drawMap(s, app.querySelector('.mapbox'));          // 地図は、変わったところだけ書きかえる
  RK.setSection(app.querySelector('.right'), right);
  RK.setSection(app.querySelector('.bottom'), log);
  RK.setSection($('overlay'),
    (s.over && !s.pending.length && !s.bookSeen ? RK.renderBook(s) :                          // ゲームの終わり：まず「この世界の歴史書」
      (s.over && !s.pending.length && s.reportOpen !== false ? RK.renderReport(s) : RK.renderModal(s))) +
    (RK.showChron ? RK.renderChronicle(s) : '') +
    (RK.showLinks ? RK.renderLinksModal() : '') + (RK.betrayConfirm ? RK.renderBetrayConfirm(s, RK.betrayConfirm) : '') +
    (RK.batchConfirm ? RK.renderBatchConfirm(s, RK.batchConfirm) : '') +
    (RK.autoTest && RK.autoTest.show ? RK.renderAutoResult() : '') +
    (RK.autoTest && RK.autoTest.showBattle ? RK.renderBattleTest() : '') +
    (RK.autoTest && RK.autoTest.showStab ? RK.renderStabilityTest() : ''));

  Array.prototype.forEach.call(document.querySelectorAll('.choice'), function (b) {
    b.onclick = function () {
      var i = b.getAttribute('data-i'), v = b.getAttribute('data-view');
      if (i === 'ok') s.pending.shift();
      else if (i && i.indexOf('crisis:') === 0) RK.chooseCrisis(s, i.slice(7));
      else if (i === 'acc' || i === 'dec') { var req = s.pending.shift(); RK.answerRequest(s, req, i === 'acc'); }
      else RK.chooseEvent(s, parseInt(i, 10));
      if (v != null) { RK.viewIdx = parseInt(v, 10); RK.vb = RK.clampVB(RK.viewBox(RK.DATA.mapViews[RK.viewIdx])); }
      RK.render();
    };
  });

  Array.prototype.forEach.call(document.querySelectorAll('.zbtn'), function (b) {
    b.onclick = function () {
      RK.viewIdx = parseInt(b.getAttribute('data-v'), 10);
      RK.vb = RK.clampVB(RK.viewBox(RK.DATA.mapViews[RK.viewIdx]));
      RK.applyZoom(); RK.scheduleArrows();
    };
  });
  var tip = $('tip');
  if (!tip && document.body && document.createElement) {
    tip = document.createElement('div'); tip.id = 'tip'; document.body.appendChild(tip);
  }
  Array.prototype.forEach.call(document.querySelectorAll('path.reg'), function (p) {
    var rid = p.getAttribute('data-id');
    p.onclick = function (e) {
      if (RK.mapDragged) return;                       // ドラッグして離しただけなら、クリックにしない
      if (e && e.shiftKey) { RK.multiToggle(s, rid); RK.render(); return; }   // Shift＋クリック：まとめて選ぶ地域に追加・解除
      if (RK.isDoubleClick(rid)) { RK.zoomToRegion(rid); return; }
      if (RK.invadeMode && RK.invadeTargets(s, s.playerId).indexOf(rid) >= 0) { RK.sel = rid; RK.attack(s, rid); return; }
      RK.sel = rid; RK.render();
    };
    p.onmousemove = function (e) {
      if (!tip) return;
      tip.innerHTML = RK.tipHtml(s, rid);
      tip.style.display = 'block';
      tip.style.left = Math.min(e.clientX + 16, window.innerWidth - 270) + 'px';
      tip.style.top = Math.min(e.clientY + 16, window.innerHeight - 140) + 'px';
    };
    p.onmouseleave = function () { if (tip) tip.style.display = 'none'; };
  });
  if (tip) tip.style.display = 'none';
  Array.prototype.forEach.call(document.querySelectorAll('.act'), function (b) {
    if (!b.getAttribute('data-act')) return;
    b.onclick = function () {
      var act = b.getAttribute('data-act'), target = b.getAttribute('data-target') || null;
      if (act === 'invade' || act === 'joint' || act === 'airstrike') { RK.attack(s, target, act); return; }
      if (act === 'betray') { RK.betrayConfirm = target; RK.render(); return; }
      RK.doAction(s, s.playerId, act, target);
      RK.render();
    };
  });
  Array.prototype.forEach.call(document.querySelectorAll('select.pol'), function (sel) {
    sel.onchange = function () {
      var err = RK.setPolicy(s, s.playerId, parseInt(sel.getAttribute('data-slot'), 10), sel.value || null);
      if (err) alert(err);
      RK.render();
    };
  });
  var bs = $('btn-summary');
  if (bs) bs.onclick = function () { s.pending.unshift(s.lastSummary); RK.render(); };
  var cs = $('chk-summary');
  if (cs) cs.onchange = function () { s.settings = s.settings || {}; s.settings.summary = cs.checked; };
  var btc = $('btn-btest-close');
  if (btc) btc.onclick = function () { RK.autoTest.showBattle = false; RK.render(); };
  var stc = $('btn-stab-close');
  if (stc) stc.onclick = function () { RK.autoTest.showStab = false; RK.render(); };
  var ac = $('btn-auto-close');
  if (ac) ac.onclick = function () { RK.autoTest.show = false; RK.render(); };
  var cd = $('chk-dyn');
  if (cd) cd.onchange = function () { s.settings.dynasty = cd.checked ? 'auto' : 'fixed'; };
  var ib = $('btn-invade');
  if (ib) ib.onclick = function () { RK.invadeMode = !RK.invadeMode; RK.render(); };
  var io = $('btn-invade-off');
  if (io) io.onclick = function () { RK.invadeMode = false; RK.render(); };
  var bo = $('btn-others');
  if (bo) bo.onclick = function () { RK.showOthers = !RK.showOthers; RK.render(); };
  // 数値の説明・行動の予告の吹き出し（のせた時に1回だけ計算し、動かしても計算しなおさない）
  function showTip(e, html) {
    if (!tip) return;
    tip.innerHTML = html; tip.style.display = 'block'; moveTip(e);
  }
  function moveTip(e) {
    if (!tip) return;
    tip.style.left = Math.min(e.clientX + 16, window.innerWidth - 330) + 'px';
    tip.style.top = Math.min(e.clientY + 16, window.innerHeight - (tip.offsetHeight || 140) - 8) + 'px';
  }
  function hideTip() { if (tip) tip.style.display = 'none'; }
  Array.prototype.forEach.call(document.querySelectorAll('[data-help]'), function (el) {
    el.onmouseenter = function (e) { showTip(e, esc(RK.DATA.help[el.getAttribute('data-help')] || '')); };
    el.onmousemove = moveTip; el.onmouseleave = hideTip;
  });
  Array.prototype.forEach.call(document.querySelectorAll('.act[data-act]'), function (el) {
    el.onmouseenter = function (e) { showTip(e, RK.previewAction(s, el.getAttribute('data-act'), el.getAttribute('data-target') || null)); };
    el.onmousemove = moveTip; el.onmouseleave = hideTip;
  });
  Array.prototype.forEach.call(document.querySelectorAll('.polrow'), function (el) {
    var sel = el.querySelector ? el.querySelector('select.pol') : null;
    if (!sel) return;
    el.onmouseenter = function (e) { showTip(e, RK.previewPolicies(s, parseInt(sel.getAttribute('data-slot'), 10))); };
    el.onmousemove = moveTip; el.onmouseleave = hideTip;
  });
  var by = $('btn-betray-yes'), bn = $('btn-betray-no');
  if (by) by.onclick = function () { var rid = RK.betrayConfirm; RK.betrayConfirm = null; RK.attack(s, rid, 'betray'); };
  if (bn) bn.onclick = function () { RK.betrayConfirm = null; RK.render(); };
  RK.bindMulti(s, showTip, moveTip, hideTip);
  RK.bindTreasury(s);
  RK.bindPeople(s);
  var bl = $('btn-links');
  if (bl) bl.onclick = function () { RK.showLinks = true; RK.render(); };
  var blc = $('btn-links-close');
  if (blc) blc.onclick = function () { RK.showLinks = false; RK.render(); };
  RK.afterMapRender(s);
  RK.initMapControls();
  var bch = $('btn-chron');
  if (bch) bch.onclick = function () { RK.showChron = true; RK.render(); };
  var bchc = $('btn-chron-close');
  if (bchc) bchc.onclick = function () { RK.showChron = false; RK.render(); };
  Array.prototype.forEach.call(document.querySelectorAll('.chtab'), function (b) {
    b.onclick = function () { RK.chronTab = b.getAttribute('data-t'); RK.render(); };
  });
  var cm = $('chk-chron-mine');
  if (cm) cm.onchange = function () { RK.chronMine = cm.checked; RK.render(); };
  var bkc = $('btn-book-close'), bkr = $('btn-book-report'), bkch = $('btn-book-chron'), rbook = $('btn-read-book');
  if (bkc) bkc.onclick = function () { s.bookSeen = true; s.reportOpen = false; RK.save(s); RK.render(); };
  if (bkr) bkr.onclick = function () { s.bookSeen = true; s.reportOpen = true; RK.save(s); RK.render(); };
  if (bkch) bkch.onclick = function () { s.bookSeen = true; s.reportOpen = false; RK.showChron = true; RK.render(); };
  if (rbook) rbook.onclick = function () { s.bookSeen = false; RK.render(); };
  var rb = $('btn-report');
  if (rb && rb.onclick !== undefined) rb.onclick = function () { s.reportOpen = true; RK.render(); };
  var rc = $('btn-rclose');
  if (rc && rc.onclick !== undefined) rc.onclick = function () { s.reportOpen = false; RK.save(s); RK.render(); };
  var ag = $('btn-again');
  if (ag && ag.onclick !== undefined) ag.onclick = function () { RK.clearSave(); RK.state = null; RK.renderStart(); };
  var nx = $('btn-next');
  if (nx) nx.onclick = function () { RK.invadeMode = false; s.apStart = 0; RK.endTurn(s); RK.save(s); RK.delayModal = s.turnBattles && s.turnBattles.length > 0; RK.render(); };
  $('btn-save').onclick = function () { $('btn-save').textContent = RK.save(s) ? '保存した' : '保存できない'; };
  $('btn-new').onclick = function () { if (confirm('最初からやり直しますか？')) { RK.clearSave(); RK.state = null; RK.renderStart(); } };
  if (RK.debugRefresh) RK.debugRefresh();

  function stat(label, v) {
    var key = { '人口': 'pop', '経済': 'econ', '技術': 'techs', '軍事力': 'army', '安定度': 'stability', '文化': 'culture', '国庫': 'gold', '戦う力': 'power' }[label];
    return '<div class="stat" data-help="' + key + '"><span>' + label + ' <i class="qm">?</i></span><b>' + v + '</b></div>';
  }
};
