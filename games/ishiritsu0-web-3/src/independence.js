// ===== 独立：地域ごとの「独立の気運」（0〜100） =====
// 気運は25年ごとに、理由の合計だけ増える（合計がマイナスなら減る）。100になると、その地域は独立する。
//   増える：支配する国の安定度が低い・本拠地から遠い・文化や宗教がちがう（data/cultures.js）・征服したばかり
//   減る　：ふだんの落ち着き・支配する国の文化・軍を置いている
// 独立した地域は、もともとその地域にあった勢力（data/dynasties.js）として、その年ごろの国名で現れる。
var RK = window.RK = window.RK || {};

function iEsc(t) { return String(t).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }

// ---- 文化と宗教 ----
function at(list, year) {
  var v = list && list.length ? list[0][1] : null;
  (list || []).forEach(function (x) { if (x[0] <= year) v = x[1]; });
  return v;
}
RK.cultureAt = function (rid, year) { var c = RK.DATA.regionCulture[rid]; return c ? at(c.culture, year) : null; };
RK.religionAt = function (rid, year) { var c = RK.DATA.regionCulture[rid]; return c ? at(c.religion, year) : null; };
// 国の文化・宗教＝本拠地の文化・宗教
RK.nationCulture = function (s, nid) { var c = RK.capitalOf(s, nid); return c ? RK.cultureAt(c, s.year) : null; };
RK.nationReligion = function (s, nid) { var c = RK.capitalOf(s, nid); return c ? RK.religionAt(c, s.year) : null; };

// ---- 気運の理由（25年あたり）。持ち主のいない地域・本拠地は null ----
RK.unrestInfo = function (s, rid) {
  var C = RK.DATA.config, r = s.regions[rid], o = r.owner;
  if (!o || RK.isHome(s, rid, o)) return null;
  var st = s.nations[o], parts = [];
  parts.push(['ふだんの落ち着き', -C.unrestBase]);
  parts.push(['支配する国の安定度（' + Math.round(st.stability * 10) / 10 + '）', (C.unrestStabCenter - st.stability) * C.unrestStab]);
  var d = RK.capitalDist(s, o)[rid];
  if (d == null) d = 8;
  if (d > 1) parts.push(['本拠地から遠い（' + d + '歩）', (d - 1) * C.unrestDist]);
  var rc = RK.cultureAt(rid, s.year), nc = RK.nationCulture(s, o);
  if (rc && nc && rc !== nc) parts.push(['文化がちがう（' + RK.DATA.cultureNames[rc] + '）', C.unrestCulture]);
  var rr = RK.religionAt(rid, s.year), nr = RK.nationReligion(s, o);
  if (rr && nr && rr !== nr) parts.push(['宗教がちがう（' + RK.DATA.religionNames[rr] + '）' + (RK.polMult(s, o, 'religionUnrest') < 1 ? '（宗教改革で軽い）' : ''), C.unrestReligion * RK.polMult(s, o, 'religionUnrest')]);
  var age = s.year - (r.since != null ? r.since : C.startYear - 200);
  if (age < C.unrestRecentYears) parts.push(['征服したばかり（' + Math.max(0, age) + '年前）', C.unrestRecent * (1 - Math.max(0, age) / C.unrestRecentYears)]);
  var cu = C.unrestNationCulture * Math.log(1 + Math.max(0, st.culture));
  if (cu > 0.5) parts.push(['支配する国の文化', -cu]);
  var th = RK.greatEffect ? RK.greatEffect(s, o, 'thinker', 'unrest') : 0;
  if (th > 0) parts.push(['思想家の教えが広まっている', -th]);
  if (r.autonomyUntil != null && r.autonomyUntil > s.year) parts.push(['自治を認めている（' + RK.fmtYear(r.autonomyUntil) + 'まで）', -C.autonomyCalm]);
  if (r.garrisonUntil != null && r.garrisonUntil > s.year) parts.push(['軍を置いている（' + RK.fmtYear(r.garrisonUntil) + 'まで）', -C.unrestGarrison]);
  var sum = parts.reduce(function (a, x) { return a + x[1]; }, 0);
  return { rate: sum, parts: parts };
};

// 1刻み（f＝年数÷25）すすめる（resolveStep から呼ぶ）
RK.stepUnrest = function (s, f) {
  RK.DATA.regions.forEach(function (rd) {
    var r = s.regions[rd.id], info = RK.unrestInfo(s, rd.id);
    if (!info) { r.unrest = 0; return; }
    r.unrest = Math.max(0, Math.min(100, (r.unrest || 0) + info.rate * f));
  });
};

// ---- 独立する勢力を選ぶ ----
// 1) その地域の独立運動の担い手（現れるはずだったのに、支配が固くて現れなかった勢力）
// 2) その地域を本拠地にしていた勢力 3) その地域に現れることになっている勢力（dynasties.js の reviveIn）
// 4) その地域を本拠地にする勢力がいまも別の場所にいれば、そこへ加わる
RK.independenceCandidate = function (s, rid) {
  var r = s.regions[rid], o = r.owner, N = RK.DATA.nations;
  function dead(id) { return id && id !== o && RK.nationDef(id) && !RK.nationDef(id).custom && !RK.alive(s, id) && RK.dynCanExist(s, id); }
  if (dead(r.movement)) return { id: r.movement, revive: true };
  var a = N.filter(function (n) { return dead(n.id) && RK.dataCapital(n.id) === rid; })[0];
  if (a) return { id: a.id, revive: true };
  var b = N.filter(function (n) {
    var D = RK.DATA.dynasties[n.id];
    return dead(n.id) && D && D.steps.some(function (st) { return (st.reviveIn || []).indexOf(rid) >= 0 && st.year <= s.year + 50; });
  })[0];
  if (b) return { id: b.id, revive: true };
  var c = N.filter(function (n) { return n.id !== o && RK.alive(s, n.id) && RK.dataCapital(n.id) === rid; })[0];
  if (c) return { id: c.id, revive: false };
  return null;
};

// 地域 rid が独立する。opts.peaceful：持ち主が独立を認めた（戦争にならず、安定度が上がる）
RK.declareIndependence = function (s, rid, opts) {
  opts = opts || {};
  var C = RK.DATA.config, r = s.regions[rid], o = r.owner, oName = RK.nName(s, o), place = RK.regionDef(rid).name, text;
  var cand = RK.independenceCandidate(s, rid);
  var head = opts.peaceful ? oName + 'が' + place + 'の独立を認め、' : oName + 'の' + place + 'で独立運動が実を結び、';
  if (cand && cand.revive) {
    RK.spawnNation(s, cand.id, rid, { peaceful: opts.peaceful });
    text = head + RK.nName(s, cand.id) + 'が独立した（' + (opts.peaceful ? '戦争にはならなかった' : oName + 'と戦争になった') + '）。';
  } else if (cand) {
    r.owner = cand.id; r.since = s.year;
    var rw = RK.rel(s, cand.id, o);
    if (opts.peaceful) { if (rw.status === 'war') { rw.status = 'peace'; rw.truceYear = s.year; } }
    else {
      if (rw.status !== 'war') { rw.status = 'war'; rw.since = s.turn; rw.sinceYear = s.year; }
      if (o === s.playerId) (s.turnWarsOnMe = s.turnWarsOnMe || []).push(cand.id);
    }
    text = head + place + 'は' + RK.nName(s, cand.id) + 'に加わった（' + (opts.peaceful ? '戦争にはならなかった' : oName + 'と戦争になった') + '）。';
  } else {
    r.owner = null; r.since = s.year;
    text = head + place + 'は支配から離れた。';
  }
  r.unrest = 0; r.movement = null; r.garrisonUntil = null; r.brink = null; r.autonomyUntil = null;
  s.nations[o].stability = opts.peaceful ? Math.min(10, s.nations[o].stability + C.acceptIndepStab) : Math.max(0, s.nations[o].stability - 0.5);
  RK.addLog(s, '【独立】' + text);
  RK.chron(s, 'indep', text, s.year, [o, s.regions[rid].owner]);
  var newOwner = s.regions[rid].owner;
  if (!opts.peaceful && (o === s.playerId || (newOwner && newOwner === s.playerId)))
    s.pending.push({ type: 'notice', title: '✊ 独立：' + place, lines: [text],
      hint: o === s.playerId ? '独立の気運は、軍を置く・なだめる・安定度を上げることで抑えられます（地域カード）。' : '' });
  if (!RK.alive(s, o)) { RK.addLog(s, oName + 'は滅亡した。'); RK.chron(s, 'fall', oName + 'は滅亡した（独立で最後の地域を失った）。', s.year, [o]); }
  return text;
};

// 毎ターン（endTurn から）：気運が100になった地域は「独立寸前」。次のターンも気運が brinkKeep 以上なら独立する
// （プレイヤーの地域なら、鎮圧・自治・独立を認める の選択肢を出す。src/crisis.js）。プレイヤーの地域で気運が警告をこえたら知らせる
RK.checkIndependence = function (s) {
  var C = RK.DATA.config, warn = [], brink = [];
  s.crises = s.crises || {};
  RK.DATA.regions.forEach(function (rd) {
    var r = s.regions[rd.id];
    if (!r.owner || RK.isHome(s, rd.id, r.owner)) { r.brink = null; return; }
    if (r.brink != null && r.brinkOwner !== r.owner) r.brink = null;              // 持ち主が変わった
    if (r.brink != null && (r.unrest || 0) < C.brinkKeep) r.brink = null;          // 気運が下がった：独立寸前でなくなる
    if (r.brink == null && (r.unrest || 0) >= 100) {
      r.brink = s.turn; r.brinkOwner = r.owner;
      if (r.owner === s.playerId) brink.push(rd.id);
      return;
    }
    if (r.brink != null && s.turn > r.brink) {
      var key = 'indep:' + rd.id;
      if (r.owner === s.playerId && !s.aiAll) {
        if (!s.crises[key]) { s.crises[key] = { kind: 'indep', nation: r.owner, regions: [rd.id], turn: s.turn, waiting: true }; s.pending.push({ type: 'crisis', key: key }); }
        return;
      }
      RK.declareIndependence(s, rd.id); return;
    }
    if (r.owner === s.playerId) {
      if (r.unrest >= C.unrestWarn && !r.warned) { r.warned = true; warn.push(rd.id); }
      else if (r.unrest < C.unrestWarn - 10) r.warned = false;
    }
  });
  if (brink.length && !s.aiAll) s.pending.push({ type: 'notice', title: '🔥 独立寸前',
    lines: brink.map(function (id) { return RK.regionDef(id).name + '：独立の気運が100になった。'; }),
    hint: '次のターンも気運が' + C.brinkKeep + '以上なら独立しようとします（そのときは 鎮圧・自治・独立を認める から選べます）。地域カードの「軍を置く」（−' + C.garrisonCut + '）や「なだめる」（−' + C.appeaseCut + '）で下げられます。' });
  if (warn.length && !s.aiAll) s.pending.push({ type: 'notice', title: '✊ 独立運動の兆し',
    lines: warn.map(function (id) {
      var info = RK.unrestInfo(s, id), top = info ? info.parts.filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 2).map(function (x) { return x[0]; }).join('・') : '';
      return RK.regionDef(id).name + '：独立の気運 ' + Math.round(s.regions[id].unrest) + '/100（おもな理由：' + top + '）';
    }),
    hint: '100になると独立します。地域カードの「軍を置く」「なだめる」で下げられます。安定度を上げる（方針「国内安定」・和平・都市）のも効きます。' });
};

// 年あたりの増え方を、ふつうの言葉で
RK.unrestHtml = function (s, rid) {
  var info = RK.unrestInfo(s, rid), r = s.regions[rid];
  if (!info) return '';
  var u = Math.round(r.unrest || 0), C = RK.DATA.config;
  var h = '<div class="unrest"><span class="ubar"><span style="width:' + u + '%" class="' + (u >= C.unrestWarn ? 'hot' : '') + '"></span></span> ' +
    '<span data-help="unrest">独立の気運 <b class="' + (u >= C.unrestWarn ? 'down' : '') + '">' + u + '</b>/100</span>' +
    '<span class="small">（25年で ' + (info.rate >= 0 ? '+' : '') + Math.round(info.rate) + '）</span><div class="small muted">' +
    info.parts.filter(function (x) { return Math.abs(x[1]) >= 0.5; }).map(function (x) { return iEsc(x[0]) + ' ' + (x[1] > 0 ? '+' : '') + Math.round(x[1]); }).join('、') + '</div></div>';
  return h;
};
