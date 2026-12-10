// ===== 数値の説明・行動の予告・アドバイス・数値のつながりの図 =====
var RK = window.RK = window.RK || {};

function aEsc(t) { return String(t).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function aSign(v, d) { var p = Math.pow(10, d || 1), r = Math.round(v * p) / p; return (r > 0 ? '+' : (r < 0 ? '−' : '±')) + Math.abs(r).toFixed(d || 1); }

// ---- 国の状態をまとめた数値（アドバイスの条件に使う） ----
RK.metrics = function (s) {
  var p = s.playerId, st = s.nations[p], C = RK.DATA.config;
  var alive = RK.DATA.nations.filter(function (n) { return RK.alive(s, n.id); });
  var myPow = RK.power(s, p);
  var rank = 1 + alive.filter(function (n) { return n.id !== p && RK.power(s, n.id) > myPow; }).length;
  var threats = alive.filter(function (n) {
    return n.id !== p && RK.rel(s, p, n.id).status !== 'ally' && RK.borders(s, n.id, p) && RK.power(s, n.id) > myPow * C.aiWarRatio;
  });
  var wars = 0, trades = 0, allies = 0;
  alive.forEach(function (n) {
    if (n.id === p) return;
    var r = RK.rel(s, p, n.id);
    if (r.status === 'war') wars++;
    if (r.status === 'ally') allies++;
    if (r.trade) trades++;
  });
  var full = 0;
  RK.ownedRegions(s, p).forEach(function (id) {
    var rd = RK.regionDef(id), r = s.regions[id];
    var cap = RK.regionCap(s, id);
    if (r.pop / cap > 0.9) full++;
  });
  var avgTechs = alive.reduce(function (a, n) { return a + s.nations[n.id].techs.length; }, 0) / Math.max(1, alive.length);
  var targets = s.over ? [] : RK.invadeTargets(s, p);
  var win = targets.filter(function (id) { return RK.battleOdds(s, p, id).p >= 0.7; });
  var used = RK.policiesOf(s, p).length;
  var hotRegs = RK.ownedRegions(s, p).filter(function (id) { return (s.regions[id].unrest || 0) >= C.unrestWarn; });
  var danger = alive.filter(function (n) { return n.id !== p && RK.isAlly(s, p, n.id) && (RK.rel(s, p, n.id).opinion || 0) < C.allyWarn; });
  return {
    econ: st.econ, army: st.army, stability: st.stability, culture: st.culture,
    regions: RK.ownedRegions(s, p).length, techs: st.techs.length,
    upkeep: RK.upkeepBurden(s, p), armyRank: rank, threats: threats.length,
    goldTurns: Math.floor(RK.goldOf(s, p) / Math.max(1, RK.taxIncome(s, p))),
    threatName: threats.map(function (n) { return n.name; }).join('・'),
    wars: wars, trades: trades, allies: allies,
    freeSlots: Math.max(0, RK.policySlots(s, p) - used), fullRegions: full,
    techGap: Math.round(avgTechs - st.techs.length), targets: targets.length, winTargets: win.length,
    turn: s.turn, recruit: Math.round(RK.recruitAmount(s, p) * 10) / 10,
    allyDanger: danger.length, dangerName: danger.map(function (n) { return n.name; }).join('・'),
    unrestRegions: hotRegs.length, unrestNames: hotRegs.map(function (id) { return RK.regionDef(id).name.replace(/（.*）/, ''); }).join('・'),
    rep: st.rep != null ? st.rep : C.repStart
  };
};

function aCmp(expr, v) {
  var m = /^(>=|<=|==|>|<)(-?[\d.]+)$/.exec(String(expr).replace(/\s/g, ''));
  if (!m) return false;
  var n = parseFloat(m[2]);
  switch (m[1]) { case '>=': return v >= n; case '<=': return v <= n; case '>': return v > n; case '<': return v < n; default: return v === n; }
}

// いまの国に合うアドバイスを、優先度の高い順に max 個
RK.advise = function (s, max) {
  if (!RK.alive(s, s.playerId)) return [];
  var m = RK.metrics(s);
  var hit = RK.DATA.advice.filter(function (a) {
    return Object.keys(a.when || {}).every(function (k) { return m[k] != null && aCmp(a.when[k], m[k]); });
  }).sort(function (a, b) { return b.priority - a.priority; }).slice(0, max || 2);
  return hit.map(function (a) {
    return a.text.replace(/\{(\w+)\}/g, function (_, k) {
      if (k === 'upkeepPct') return Math.round(m.upkeep * 100);
      var v = m[k];
      return typeof v === 'number' ? (Math.round(v * 10) / 10) : (v || '');
    });
  });
};

// ---- 行動の予告：その行動をした場合と、しなかった場合の「次のターン」を比べる ----
// ゲームの状態を写して1ターン分だけ計算する（AIの行動・イベントは入れない。運の要素は平均にする）
RK.cloneState = function (s) {
  return JSON.parse(JSON.stringify(s, function (k, v) { return (k === 'log' || k === 'pending' || k === 'lastSummary' || k === 'breakdown' || k === 'turnBattles') ? [] : v; }));
};
RK.projectNext = function (s, change) {
  var c = RK.cloneState(s), rnd = Math.random, logLen;
  Math.random = function () { return 0.5; };
  try {
    if (change) change(c);
    RK.resolve(c, RK.turnYears(c));
  } finally { Math.random = rnd; }
  var p = c.playerId, st = c.nations[p];
  return { pop: RK.nationPop(c, p), econ: st.econ, army: st.army, stability: st.stability, culture: st.culture,
           techs: st.techs.length, progress: st.progress, power: RK.power(c, p), state: c };
};
RK.previewDiff = function (s, change) {
  var a = RK.projectNext(s, null), b = RK.projectNext(s, change);
  var keys = [['army', '軍事力', 1], ['econ', '経済', 1], ['stability', '安定度', 1], ['pop', '人口', 0, '万'], ['culture', '文化', 2], ['techs', '技術', 0, 'つ']];
  var out = [];
  keys.forEach(function (k) {
    var d = b[k[0]] - a[k[0]];
    if (Math.abs(d) >= (k[2] === 2 ? 0.01 : (k[2] ? 0.05 : 0.5))) out.push({ label: k[1], d: d, txt: k[1] + ' ' + aSign(d, k[2]) + (k[3] || ''), good: k[0] === 'stability' || k[0] === 'army' || k[0] === 'econ' || k[0] === 'pop' || k[0] === 'culture' || k[0] === 'techs' ? d > 0 : d < 0 });
  });
  return { list: out, a: a, b: b };
};

// 行動ボタンの予告の文（HTML）
RK.previewAction = function (s, act, target) {
  var p = s.playerId, def = RK.actionDef(act);
  if (!def) return '';
  var h = '<b>' + aEsc(def.label) + '</b>：' + aEsc(def.desc);
  var err = RK.checkAction(s, p, act, target);
  if (err) return h + '<hr><span class="muted">' + aEsc(err) + '</span>';
  if (act === 'invade' || act === 'airstrike') {
    return h + '<hr>' + RK.oddsHtml(RK.battleOdds(s, p, target, act === 'airstrike' ? { air: true } : null)) +
      '<div class="small">結果は5段階：大勝・辛勝（地域を取る）／引き分け・撤退・大敗（取れない）。大敗ほど軍を多く失う。</div>';
  }
  if (act === 'research') {
    var n = s.nations[p], pts = RK.researchPoints(s, p), cost = RK.techCost(s, p, target), cur = n.progress[target] || 0;
    return h + '<hr>「' + aEsc(RK.techDef(target).name) + '」 ' + (Math.round(cur * 10) / 10) + ' → ' + (Math.round(Math.min(cost, cur + pts) * 10) / 10) + ' / ' + cost +
      (cur + pts >= cost ? '　<b class="up">完成！</b>' : '　（あと' + Math.ceil((cost - cur - pts) / pts) + '回）');
  }
  if (['declare', 'peace', 'alliance', 'trade', 'gift'].indexOf(act) >= 0) return h;   // 外交は相手しだいなので、数値の予告はしない
  var r = RK.previewDiff(s, function (c) { RK.doAction(c, c.playerId, act, target); c.ap = 99; });
  var extra = '';
  if (act === 'army' || act === 'merc') {
    var a0 = r.a.power, a1 = r.b.power, o = act === 'army' ? RK.draftOffer(s, p) : RK.mercOffer(s, p);
    extra = '<br><span class="small">' + aEsc(o.weapon.name) + ' ' + o.n + '部隊・' + (Math.round(o.price * 10) / 10) + '。戦う力 ' + (Math.round(a0 * 10) / 10) + ' → ' + (Math.round(a1 * 10) / 10) + '（' + aSign((a1 / a0 - 1) * 100, 0) + '%）。' +
      '兵器の維持費は税の収入の ' + Math.round(RK.upkeepBurden(s, p) * 100) + '% → ' + Math.round(RK.upkeepBurden(r.b.state, p) * 100) + '%（100%をこえると国庫が減っていき、空になると兵が逃げる）</span>';
  }
  return h + '<hr>次のターンの予想（しない場合とくらべて）：<br>' + RK.diffHtml(r.list) + extra;
};

// 国家方針の予告：この枠に各方針を入れた場合
RK.previewPolicies = function (s, slot) {
  var p = s.playerId, cur = (s.nations[p].policies || [])[slot] || null;
  var h = '<b>この枠に入れた場合の、次のターンの予想</b>（いまの方針とくらべて）<hr>';
  RK.DATA.policies.forEach(function (pd) {
    if (pd.id === cur) { h += '<div>' + pd.icon + ' ' + aEsc(pd.name) + '：<span class="muted">いま選んでいる</span></div>'; return; }
    if ((s.nations[p].policies || []).indexOf(pd.id) >= 0) return;
    var r = RK.previewDiff(s, function (c) { RK.setPolicy(c, c.playerId, slot, pd.id); });
    h += '<div>' + pd.icon + ' <b>' + aEsc(pd.name) + '</b>：' + (r.list.length ? RK.diffHtml(r.list) : '<span class="muted">すぐには数値が動かない</span>') + '</div>';
  });
  if (cur) h += '<div class="small muted">別の方針に変えると、切りかえの混乱で安定度 −' + RK.DATA.config.policyChangeCost + '（上の予想に入っています）</div>';
  return h;
};

RK.diffHtml = function (list) {
  if (!list.length) return '<span class="muted">大きな変化なし</span>';
  return list.map(function (x) { return '<span class="' + (x.good ? 'up' : 'down') + '">' + aEsc(x.txt) + '</span>'; }).join('　');
};

// ---- 数値のつながりの図 ----
RK.renderLinksModal = function () {
  var N = RK.DATA.helpNodes, W = 760, H = 470, pad = 60;
  function pos(id) { var n = N[id]; return [pad + n.x / 100 * (W - pad * 2), 30 + n.y / 100 * (H - 60)]; }
  var svg = '<svg class="links" viewBox="0 0 ' + W + ' ' + H + '"><defs>' +
    '<marker id="ah-g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#7dd87d"/></marker>' +
    '<marker id="ah-b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#f08a6b"/></marker></defs>';
  RK.DATA.helpLinks.forEach(function (l, i) {
    var a = pos(l.from), b = pos(l.to), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    var off = 46, sa = [a[0] + dx / L * off, a[1] + dy / L * off * 0.55], eb = [b[0] - dx / L * off, b[1] - dy / L * off * 0.55];
    var bend = (i % 2 ? 1 : -1) * 0.12;
    var c = [(sa[0] + eb[0]) / 2 - dy * bend, (sa[1] + eb[1]) / 2 + dx * bend];
    var col = l.bad ? '#f08a6b' : '#7dd87d';
    svg += '<path d="M' + sa.join(' ') + 'Q' + c.join(' ') + ' ' + eb.join(' ') + '" fill="none" stroke="' + col + '" stroke-width="1.6" marker-end="url(#ah-' + (l.bad ? 'b' : 'g') + ')"/>' +
      '<text class="lk" x="' + (0.25 * sa[0] + 0.5 * c[0] + 0.25 * eb[0]) + '" y="' + (0.25 * sa[1] + 0.5 * c[1] + 0.25 * eb[1]) + '">' + aEsc(l.label) + '</text>';
  });
  Object.keys(N).forEach(function (id) {
    var p = pos(id);
    svg += '<g class="lnode"' + (RK.DATA.help[id] ? ' data-help="' + id + '"' : '') + '><rect x="' + (p[0] - 62) + '" y="' + (p[1] - 17) + '" width="124" height="34" rx="9"/>' +
      '<text x="' + p[0] + '" y="' + (p[1] + 5) + '">' + aEsc(N[id].name) + '</text></g>';
  });
  svg += '</svg>';
  return '<div class="overlay"><div class="modal wide linksmodal"><h2>数値のつながり</h2>' +
    '<div class="small">矢印は「この数値が上がると、矢印の先がどうなるか」。<span class="up">緑</span>はよい効果、<span class="down">赤</span>は悪い効果。四角にマウスをのせると説明が出ます。</div>' +
    svg + '<button class="choice" id="btn-links-close">閉じる</button></div></div>';
};

// 戦争パネルに出す「軍事力の効き目」
RK.armyStatusHtml = function (s) {
  var p = s.playerId, m = RK.metrics(s), C = RK.DATA.config;
  var h = '<div class="small armystat">あなたの戦う力 <b>' + (Math.round(RK.power(s, p) * 10) / 10) + '</b>（世界 ' + m.armyRank + ' 位）　' +
    '軍の維持費 <b class="' + (m.upkeep > C.upkeepLimit ? 'down' : '') + '">収入の ' + Math.round(m.upkeep * 100) + '%</b>（' + Math.round(C.upkeepLimit * 100) + '%まで）<br>' +
    'あなたに宣戦してくるかもしれない国（となりで、あなたの' + C.aiWarRatio + '倍以上強い国）：' +
    (m.threats ? '<b class="down">' + aEsc(m.threatName) + '</b>' : '<span class="up">なし</span>') + '</div>';
  return h;
};
