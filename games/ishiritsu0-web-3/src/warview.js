// ===== 戦争を見えるようにする（矢印・前線・戦争パネル・戦いの結果・攻められた通知・吹き出し） =====
var RK = window.RK = window.RK || {};
RK.invadeMode = false;   // 「侵攻する地域を地図で選ぶ」モード
RK.showOthers = true;    // 他国どうしの戦いの矢印を出すか
RK.seenBattles = {};     // もうアニメーションを見せた戦い（同じ矢印を何度もアニメさせない）
RK.delayModal = false;   // つぎの描画で、ダイアログを矢印のアニメのあとに出す

function wEsc(t) { return String(t).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function w1(n) { return (Math.round(n * 10) / 10).toFixed(1); }
function nName(id) { return id ? RK.nationDef(id).name : '無主の住民'; }

// 戦争中の相手との「前線」：おたがいに攻められる位置にある地域
RK.frontInfo = function (s) {
  var p = s.playerId, mine = {}, enemy = {};
  var enemies = RK.DATA.nations.filter(function (n) { return n.id !== p && RK.alive(s, n.id) && RK.atWar(s, p, n.id); });
  enemies.forEach(function (n) {
    RK.ownedRegions(s, n.id).forEach(function (e) {
      RK.ownedRegions(s, p).forEach(function (m) {
        if (RK.canReach(s, p, m, e) || RK.canReach(s, n.id, e, m)) { mine[m] = n.id; enemy[e] = n.id; }
      });
    });
  });
  return { mine: mine, enemy: enemy, enemies: enemies };
};

// このターンに自国が攻められた地域
RK.hitRegions = function (s) {
  var h = {};
  (s.turnBattles || []).forEach(function (b) { if (b.defender === s.playerId) h[b.rid] = b; });
  return h;
};

// 地域の名前を置いた点が入る、いちばん狭いズーム
RK.viewFor = function (rid) {
  var c = RK.centerOf(rid), M = RK.DATA.worldMap, best = 0, bestA = 1e12;
  RK.DATA.mapViews.forEach(function (v, i) {
    if (!v.regions) return;
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    v.regions.forEach(function (id) { var b = M.regions[id].box; x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); });
    var a = (x1 - x0) * (y1 - y0);
    if (c[0] >= x0 && c[0] <= x1 && c[1] >= y0 && c[1] <= y1 && a < bestA) { best = i; bestA = a; }
  });
  return best;
};

// 矢印（攻めた地域 → 攻められた地域）。k はズームに合わせた大きさ
RK.renderArrows = function (s, k, innerOnly) {
  var W = RK.DATA.worldMap.size[0], h = '';
  (s.turnBattles || []).forEach(function (b) {
    var mine = b.attacker === s.playerId || b.defender === s.playerId;
    if (!mine && !RK.showOthers) return;
    if (!b.from) return;
    var p = RK.centerOf(b.from).slice(), q = RK.centerOf(b.rid).slice();
    if (q[0] - p[0] > W / 2) q[0] -= W; else if (p[0] - q[0] > W / 2) q[0] += W;     // 地図の端をまたぐときは近い向きに
    var dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1;
    // はしを少し内側にして、名前の上に重ならないようにする
    var cut = Math.min(L * 0.18, 14 * k);
    var a = [p[0] + dx / L * cut, p[1] + dy / L * cut], e = [q[0] - dx / L * cut, q[1] - dy / L * cut];
    var c = [(a[0] + e[0]) / 2 - dy / L * L * 0.18, (a[1] + e[1]) / 2 + dx / L * L * 0.18];   // 少し曲げる
    var fresh = !RK.seenBattles[b.id];
    var cls = 'arrow' + (mine ? (b.attacker === s.playerId ? ' me' : ' enemy') : ' other') + (b.win ? '' : ' fail') + (fresh ? ' anim' : '');
    h += '<path class="' + cls + '" pathLength="100" d="M' + a[0] + ' ' + a[1] + 'Q' + c[0] + ' ' + c[1] + ' ' + e[0] + ' ' + e[1] + '"/>';
    // 矢じり（曲線の終わりの向きに合わせる）
    var tx = e[0] - c[0], ty = e[1] - c[1], tl = Math.hypot(tx, ty) || 1;
    tx /= tl; ty /= tl;
    var sz = (mine ? 11 : 7) * k;
    var pts = [e, [e[0] - tx * sz - ty * sz * 0.6, e[1] - ty * sz + tx * sz * 0.6], [e[0] - tx * sz + ty * sz * 0.6, e[1] - ty * sz - tx * sz * 0.6]];
    h += '<polygon class="' + cls.replace('arrow', 'ahead') + '" points="' + pts.map(function (q2) { return q2.join(','); }).join(' ') + '"/>';
    if (!b.win) h += '<text class="xmark' + (fresh ? ' anim' : '') + '" x="' + e[0] + '" y="' + (e[1] + 4 * k) + '" style="font-size:' + (16 * k) + 'px">✕</text>';
  });
  return innerOnly ? h : '<g class="arrows" id="g-arrows">' + h + '</g>';
};

// 描画のあとに：占領した地域の色を、元の色 → 新しい色にゆっくり変えて光らせる
RK.afterMapRender = function (s) {
  var list = document.querySelectorAll ? document.querySelectorAll('path.reg[data-to]') : [];
  Array.prototype.forEach.call(list, function (p) {
    var to = p.getAttribute('data-to');
    if (p._animTo === to) return;                 // 地図は作り直さないので、同じ色がわりを2回予約しない
    p._animTo = to;
    setTimeout(function () {
      p._animTo = null;
      if (p.getAttribute('data-to') !== to) return;   // そのあいだに描きかわっていたら何もしない
      p.style.fill = to;
      p.style.stroke = to;
      p.classList.add('flash');
    }, 950);
  });
  (s.turnBattles || []).forEach(function (b) { RK.seenBattles[b.id] = true; });
};

// 戦争パネル
RK.renderWars = function (s) {
  var p = s.playerId, F = RK.frontInfo(s), h = '<h3>戦争の状況</h3>' + RK.armyStatusHtml(s);
  if (!F.enemies.length) {
    h += '<div class="card small">いま戦争中の国はありません。</div>';
  } else {
    F.enemies.forEach(function (n) {
      var rel = RK.rel(s, p, n.id), front = 0;
      Object.keys(F.mine).forEach(function (r) { if (F.mine[r] === n.id) front++; });
      var mp = RK.power(s, p), ep = RK.power(s, n.id);
      h += '<div class="card warcard"><span class="chip" style="background:' + n.color + '"></span><b>' + wEsc(n.name) + '</b> と戦争中' +
        '<div class="small">開始：' + (rel.sinceYear != null ? RK.fmtYear(rel.sinceYear) : '—') + '　接している自国の地域：' + front +
        '<br>国力　あなた ' + w1(mp) + ' ／ 相手 ' + w1(ep) + '　' + (mp > ep * 1.2 ? '<span class="up">有利</span>' : (ep > mp * 1.2 ? '<span class="down">不利</span>' : '互角')) + '</div>' +
        '<div class="actions">' + RK.actionButton(s, RK.actionDef('peace'), n.id) + '</div></div>';
    });
  }
  // 他国どうしの戦争
  var others = [], seen = {};
  RK.DATA.nations.forEach(function (a) {
    RK.DATA.nations.forEach(function (b) {
      if (a.id >= b.id || a.id === p || b.id === p || !RK.alive(s, a.id) || !RK.alive(s, b.id)) return;
      if (RK.atWar(s, a.id, b.id) && !seen[a.id + b.id]) { seen[a.id + b.id] = 1; others.push(a.name + ' ⚔ ' + b.name); }
    });
  });
  h += '<div class="small">他国どうしの戦争：' + (others.length ? others.map(wEsc).join('、') : 'なし') +
    '　<button class="mini" id="btn-others">' + (RK.showOthers ? '他国の矢印を隠す' : '他国の矢印を出す') + '</button></div>';
  return h;
};

// 戦いの結果（表）
RK.battleHtml = function (b) {
  var att = RK.nationDef(b.attacker), place = RK.regionDef(b.rid).name, B = RK.DATA.battle;
  var O = b.grade ? B.outcomes[b.grade] : null;
  var h = (b.event ? '<div class="bevent">' + b.event.icon + ' <b>' + wEsc(b.event.name) + '</b>：' + wEsc(b.event.text) +
      '（勝率 ' + Math.round(b.chance * 100) + '% → ' + Math.round(b.chanceAfter * 100) + '%）</div>' : '') +
    '<table class="cmp bt"><tr><th></th><th>攻めた側：' + wEsc(att.name) + '</th><th>守った側：' + wEsc(nName(b.defender)) + '</th></tr>' +
    '<tr><td>戦う力</td><td>' + w1(b.aPow) + '</td><td>' + w1(b.dDef) + '</td></tr>' +
    '<tr><td>軍事力（損害）</td><td>' + w1(b.armyA[0]) + ' → ' + w1(b.armyA[1]) + '</td><td>' +
    (b.armyD ? w1(b.armyD[0]) + ' → ' + w1(b.armyD[1]) : '—') + '</td></tr>' +
    '<tr><td>' + wEsc(place) + 'の人口</td><td colspan="2">' + w1(b.pop[0]) + '万 → ' + w1(b.pop[1]) + '万</td></tr></table>' +
    '<div class="small">勝てる確率は ' + Math.round(b.chance * 100) + '% でした' + (O ? '。結果：' + O.icon + O.name + '（' + (O.capture ? '地域を取る' : '地域は取れない') + '）' : '') + '。</div>';
  if (b.factors && b.factors.length) {
    h += '<details class="small"><summary>勝率の内訳</summary><table class="oddst">' + b.factors.map(function (f) {
      var d = Math.round(f.delta * 100);
      return '<tr><td>' + wEsc(f.label) + '</td><td class="' + (d > 0 ? 'up' : (d < 0 ? 'down' : 'muted')) + '">' + (d > 0 ? '+' : '') + d + '%</td><td class="muted">' + wEsc(f.note) + '</td></tr>';
    }).join('') + '</table></details>';
  }
  return h;
};
// 戦いの見出し（5段階）
function gradeTitle(b, place, mine) {
  var O = b.grade ? RK.DATA.battle.outcomes[b.grade] : null;
  if (!O) return b.win ? '勝利！ ' + place + 'を占領した' : '敗北… ' + place + 'は取れなかった';
  var t = { bigwin: '大勝！ ' + place + 'を占領した', win: '辛勝。' + place + 'を占領した', draw: '引き分け。' + place + 'は取れなかった',
            retreat: '撤退…… ' + place + 'は取れなかった', rout: '大敗！ 軍に大きな損害が出た' }[b.grade];
  return O.icon + ' ' + t;
}

// ダイアログの中身（戦いの結果・攻められた通知）。イベント以外のときに使う
RK.renderBattleModal = function (s, p) {
  var h = '';
  if (p.type === 'battle') {
    var b = p.battle, place = RK.regionDef(b.rid).name;
    h += '<div class="small">' + RK.fmtYear(b.year) + '　戦いの結果</div>' +
      (b.kind === 'surprise' ? '<div class="big down">⚡ 同盟国への奇襲（攻撃力' + RK.DATA.config.surpriseMult + '倍）</div>' : '') +
      (b.kind === 'air' ? '<div class="big">✈ 空爆（都市・城壁の守りは効かない）</div>' : '') +
      (b.kind === 'joint' ? '<div class="big up">🤝 ' + wEsc(nName(b.ally)) + 'との共同侵攻</div>' : '') +
      (b.kind === 'jointAI' ? '<div class="big up">🤝 ' + wEsc(nName(b.attacker)) + 'に協力した共同侵攻</div>' : '') +
      (b.upset ? '<div class="upset">⚡ 番狂わせ！ ⚡<small>勝てる確率 ' + Math.round(b.chance * 100) + '% の戦いに勝った！ 士気が上がり（' + RK.DATA.battle.upsetYears + '年）、安定度 +' + RK.DATA.battle.upsetStab + '、評判 +' + RK.DATA.battle.upsetRep + '</small></div>' : '') +
      '<h2 class="' + (b.win ? 'won' : 'lost') + '">' + wEsc(gradeTitle(b, place)) + '</h2>' +
      ((s.turnLeft || []).length && b.kind === 'surprise' ? '<p class="down">裏切りを見て、' + s.turnLeft.map(nName).map(wEsc).join('・') + 'が同盟を破棄した。</p>' : '') +
      (b.destroyed ? '<p class="big">' + wEsc(nName(b.defender)) + 'は滅亡した。</p>' : '') +
      (b.capitalLost && !b.destroyed ? '<p class="big">★ ' + wEsc(nName(b.defender)) + 'の本拠地を奪った！ 相手の安定度が大きく下がった。</p>' : '') +
      RK.battleHtml(b) + '<button class="choice" data-i="ok">OK</button>';
  } else if (p.type === 'attack') {
    var onlyBreak = !(p.battles || []).length && !(p.wars || []).length;
    h += '<div class="small">' + RK.fmtYear(s.year) + '</div><h2 class="lost">' + (onlyBreak ? '⚡ 同盟国が離れた！' : '⚠ あなたの国が攻撃を受けた！') + '</h2>';
    h += RK.betrayalHtml(s, p.betrayals);
    (p.wars || []).forEach(function (w) { h += '<p class="big">' + wEsc(nName(w)) + 'が宣戦布告してきた！</p>'; });
    (p.battles || []).forEach(function (b) {
      var place = RK.regionDef(b.rid).name;
      h += '<div class="card"><b>' + wEsc(nName(b.attacker)) + '</b> → <b>' + wEsc(place) + '</b>　' +
        (b.win ? '<span class="down">奪われた</span>' : '<span class="up">守りきった</span>') +
        (b.grade ? '　<span class="small">（' + RK.DATA.battle.outcomes[b.grade].icon + RK.DATA.battle.outcomes[b.grade].name + (b.upset ? '・番狂わせ' : '') + '）</span>' : '') +
        (b.capitalLost ? '<div class="big down">★ 本拠地を失った！ 安定度 −' + RK.DATA.config.capitalLossStab + (b.newCapital ? '。本拠地は' + wEsc(RK.regionDef(b.newCapital).name) + 'へ移った' : '') + '</div>' : '') +
        RK.battleHtml(b) + '</div>';
    });
    var first = (p.battles && p.battles[0]) ? p.battles[0].rid : null;
    h += '<button class="choice" data-i="ok"' + (first ? ' data-view="' + RK.viewFor(first) + '"' : '') + '>地図で見る</button>';
  }
  return h;
};

// 地図の吹き出し（マウスをのせた地域）
RK.tipHtml = function (s, rid) {
  var rd = RK.regionDef(rid), r = s.regions[rid], o = r.owner;
  var h = '<b>' + wEsc(rd.name) + '</b><br>' + wEsc(nName(o)) + '　人口 ' + w1(r.pop) + '万';
  if (o && !RK.isHome(s, rid, o)) h += '<br>独立の気運 <b class="' + ((r.unrest || 0) >= RK.DATA.config.unrestWarn ? 'down' : '') + '">' + Math.round(r.unrest || 0) + '</b>/100';
  if (o !== s.playerId) {
    var err = RK.invadeError(s, s.playerId, rid);
    h += '<hr>相手の兵力：' + (o ? '軍事力 ' + w1(s.nations[o].army) + '部隊（守り ' + w1(RK.defense(s, rid, s.playerId)) + '）' : '守備の住民（守り ' + w1(RK.defense(s, rid)) + '）');
    if (!err) h += RK.oddsHtml(RK.battleOdds(s, s.playerId, rid));
    else h += '<br><span class="muted">' + wEsc(err) + '</span>';
  }
  return h;
};

// Esc キーで侵攻モードをやめる
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && RK.invadeMode && RK.state) { RK.invadeMode = false; RK.render(); }
  });
}
