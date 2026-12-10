// ===== 危機：内乱・革命・分裂・崩壊と、独立寸前の地域 =====
// 史実の内乱などは、起きると決まると、まず「危機の兆し」になる（s.crises。地図に ⚠、プレイヤーの国なら通知）。
// config の crisisTurns ターンたったら、その時の安定度でもう一度、起きるかどうかを決める（安定度8以上なら起きない）。
// プレイヤーの国で起きるときは、選択肢を出す：
//   鎮圧する（軍とお金を使う。成功すれば地域も国名も残る）／自治を認める（地域は残るが収入が減る）／
//   独立を認める（地域は離れるが戦争にならず、安定度が回復する）／地域がないときは、新しい王朝を受け入れる
// 独立の気運が100になった地域も「独立寸前」になり、次のターンも気運が高ければ同じ選択肢が出る（src/independence.js）。
// 乗り越えた危機は、年代記に「この世界では○○は起きなかった」と書く。
var RK = window.RK = window.RK || {};

function crEsc(t) { return String(t).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function crStepOf(id, sid) { var D = RK.DATA.dynasties[id]; return D ? D.steps.filter(function (x) { return x.id === sid; })[0] : null; }
function crPct(p) { return Math.round(p * 100) + '%'; }
function crRegNames(list) { return list.map(function (r) { return RK.regionDef(r).name.replace(/（.*）/, ''); }).join('・'); }
RK.crisisStep = crStepOf;

// 危機の名前（「内乱」「革命」「分裂」「崩壊」「独立運動」）
RK.crisisName = function (c) {
  if (c.kind === 'indep') return '独立運動';
  var st = crStepOf(c.nation, c.step);
  return { civil: '内乱', revolution: '革命', split: '分裂', fall: '崩壊' }[st && st.kind] || '危機';
};

// 危機で離れていきそうな地域：分裂なら分かれる地域。ほかは、本拠地以外で気運の高い（同じなら本拠地から遠い）地域から
function crRegions(s, id, step) {
  var C = RK.DATA.config;
  if (step.kind === 'split') return RK.ownedRegions(s, id).filter(function (x) { return step.split.regions.indexOf(x) >= 0 && !RK.isHome(s, x, id); });
  var fall = step.kind === 'fall', chance = fall ? C.fallLoseChance : C.dynLoseChance, max = fall ? C.fallLoseMax : C.dynLoseMax;
  var dist = RK.capitalDist(s, id);
  var c = RK.ownedRegions(s, id).filter(function (x) { return !RK.isHome(s, x, id); }).sort(function (a, b) {
    return ((s.regions[b].unrest || 0) - (s.regions[a].unrest || 0)) || ((dist[b] != null ? dist[b] : 8) - (dist[a] != null ? dist[a] : 8));
  });
  var n = Math.min(max, Math.max(c.length ? 1 : 0, Math.round(c.length * chance)));
  return c.slice(0, n);
}

// ---- 危機の兆しを始める（dynasty.js の checkDynasties から） ----
RK.startCrisis = function (s, id, step, year) {
  var C = RK.DATA.config, key = RK.dynKey(id, step), regs = crRegions(s, id, step);
  s.crises = s.crises || {};
  var c = s.crises[key] = { kind: 'dyn', nation: id, step: step.id, regions: regs, turn: s.turn, year: year };
  var me = id === s.playerId, nm = RK.crisisName(c);
  var text = RK.nName(s, id) + 'で' + nm + 'の兆しが見えはじめた。' + (regs.length ? '（離れそうな地域：' + crRegNames(regs) + '）' : '');
  if (me || step.major) RK.addLog(s, '【危機の兆し】' + text, year);
  if (me && !s.aiAll) {
    var st = s.nations[id];
    s.pending.push({ type: 'notice', title: '⚠ 危機の兆し：' + nm,
      lines: (step.hist ? ['史実では：' + step.hist] : []).concat([text,
        C.crisisTurns + 'ターン後に、起きるかどうかが決まります。そのときの安定度が8以上なら起きません（いまの安定度 ' + Math.round(st.stability * 10) / 10 + ' → 起きる確率 ' + crPct(RK.crisisK(s, id, step)) + '）。']),
      hint: '安定度を上げるには：方針「国内安定」・和平・都市をつくる・税を低くする。起きてしまったときは「鎮圧する」「自治を認める」「独立を認める」から選べます。' });
  }
  return true;
};

// ---- 兆しのあとの判定（checkDynasties のはじめに毎ターン） ----
RK.resolveCrises = function (s) {
  var C = RK.DATA.config;
  s.crises = s.crises || {};
  Object.keys(s.crises).forEach(function (key) {
    var c = s.crises[key];
    if (c.waiting) {                                   // プレイヤーの選択を待っている（セーブから戻ったときなどに、選択肢が消えていれば出しなおす）
      if (!s.aiAll && c.nation === s.playerId && !s.pending.some(function (p) { return p.key === key; })) s.pending.unshift({ type: 'crisis', key: key });
      if (s.aiAll || c.nation !== s.playerId) { delete s.crises[key]; if (c.kind === 'dyn') { var st0 = crStepOf(c.nation, c.step); if (st0 && RK.alive(s, c.nation)) RK.fireDynasty(s, c.nation, st0, s.year, { regions: c.regions }); } }
      return;
    }
    if (c.kind !== 'dyn' || s.turn < c.turn + C.crisisTurns) return;
    var id = c.nation, step = crStepOf(id, c.step), rec = s.dyn[id] = s.dyn[id] || { done: {} };
    if (!step || !RK.alive(s, id)) {
      delete s.crises[key];
      if (step) { rec.done[step.id] = s.year; s.dynHist[key] = { year: s.year, status: 'missed', text: 'その前に国が滅んだ。' }; }
      return;
    }
    c.regions = c.regions.filter(function (r) { return s.regions[r].owner === id && !RK.isHome(s, r, id); });
    if (Math.random() >= RK.crisisK(s, id, step)) { delete s.crises[key]; RK.avertCrisis(s, c, 'stable'); return; }
    if (id === s.playerId && !s.aiAll) { c.waiting = true; s.pending.push({ type: 'crisis', key: key }); return; }
    delete s.crises[key];
    RK.fireDynasty(s, id, step, s.year, { regions: c.regions });
  });
};

// ---- 危機を乗り越えた ----
var CR_WHY = { stable: '国が落ち着きを取りもどし', suppressed: '反乱を鎮圧し', autonomy: '地方に自治を認めて' };
RK.avertCrisis = function (s, c, how) {
  var id = c.nation, text;
  if (c.kind === 'indep') {
    text = RK.nName(s, id) + 'は' + CR_WHY[how] + '、' + crRegNames(c.regions) + 'の独立を防いだ。';
  } else {
    var step = crStepOf(id, c.step), key = RK.dynKey(id, step), rec = s.dyn[id] = s.dyn[id] || { done: {} };
    rec.done[step.id] = s.year;
    text = RK.nName(s, id) + 'は' + CR_WHY[how] + '、' + RK.crisisName(c) + 'を乗り越えた。この世界では、史実の「' +
      (step.name || RK.DYN_KIND[step.kind]) + '」（' + RK.fmtYear(step.year) + 'ごろ）は起きなかった。';
    s.dynHist[key] = { year: s.year, status: 'missed', text: text };
  }
  RK.addLog(s, '【危機を乗り越えた】' + text);
  RK.chron(s, 'averted', text, s.year, [id]);
  if (how === 'stable' && id === s.playerId && !s.aiAll)
    s.pending.push({ type: 'notice', title: '🛡 危機は去った：' + RK.crisisName(c), lines: [text] });
  return text;
};

// ---- 選択肢 ----
// 鎮圧の成功率と、使う軍・お金
RK.suppressInfo = function (s, c) {
  var C = RK.DATA.config, st = s.nations[c.nation], regs = RK.ownedRegions(s, c.nation).length;
  var garrison = C.garrisonBase + C.garrisonPerRegion * regs;
  var step = c.kind === 'dyn' ? crStepOf(c.nation, c.step) : null;
  var p = C.suppressBase + C.suppressStab * (st.stability - 5) + C.suppressArmy * Math.log(Math.max(0.1, st.army) / garrison) / Math.LN2 +
    (step && step.kind === 'fall' ? C.suppressFall : 0);
  return { p: Math.max(C.suppressMin, Math.min(C.suppressMax, p)), army: st.army * C.suppressArmyCost, gold: Math.max(1, st.econ * C.suppressGold) };
};
RK.crisisOptions = function (s, c) {
  var C = RK.DATA.config, out = [], sup = RK.suppressInfo(s, c), g = RK.goldOf(s, c.nation), dyn = c.kind === 'dyn';
  var f1 = function (v) { return Math.round(v * 10) / 10; };
  out.push({ id: 'sup', label: '🛡 鎮圧する（成功率 ' + crPct(sup.p) + '）',
    desc: '軍 ' + f1(sup.army) + '部隊とお金 ' + f1(sup.gold) + ' を使う。成功すれば' + (dyn ? '地域も国名も残る' : '地域は残り、気運は50に下がる') + '。失敗すると' + (dyn ? '危機が起きる' : '独立して戦争になる') + '（使った軍は戻らない）。',
    err: g < sup.gold ? '国庫のお金が足りない（' + f1(sup.gold) + 'いる）' : null });
  if (c.regions.length) {
    out.push({ id: 'aut', label: '🤝 自治を認める',
      desc: crRegNames(c.regions) + 'は残る。' + C.autonomyYears + '年のあいだ、その地域の収入が' + crPct(C.autonomyIncome) + '減る。独立の気運は' + C.autonomyUnrest + '下がる。' + (dyn ? '国名はそのまま。' : '') });
    out.push({ id: 'ind', label: '🏳 独立を認める',
      desc: crRegNames(c.regions) + 'は離れるが、戦争にはならない。' + (dyn ? '安定度が' + C.acceptStab + 'まで回復し、国名は史実どおりに変わる。' : '安定度が' + C.acceptIndepStab + '上がる。') });
  } else if (dyn) {
    out.push({ id: 'new', label: '👑 新しい王朝を受け入れる', desc: '国名が史実どおりに変わる。軍の一部を失い、安定度は' + C.dynNewStab + 'になる（離れる地域はない）。' });
  }
  return out;
};

// プレイヤーが選んだ（ui.js の選択肢ボタンから）
RK.chooseCrisis = function (s, opt) {
  var C = RK.DATA.config, p = s.pending.shift(), c = p && s.crises && s.crises[p.key];
  if (!c) return;
  delete s.crises[p.key];
  var id = c.nation, st = s.nations[id], dyn = c.kind === 'dyn', step = dyn ? crStepOf(id, c.step) : null, lines = [], title;
  c.regions = c.regions.filter(function (r) { return s.regions[r].owner === id && !RK.isHome(s, r, id); });
  if (opt === 'sup') {
    var o = RK.suppressInfo(s, c);
    st.army = Math.max(1, st.army - o.army);
    RK.spend(s, id, o.gold);
    if (Math.random() < o.p) {
      title = '🛡 鎮圧に成功した';
      if (dyn) lines.push(RK.avertCrisis(s, c, 'suppressed'));
      else {
        c.regions.forEach(function (r) { s.regions[r].unrest = 50; s.regions[r].brink = null; });
        lines.push(RK.avertCrisis(s, c, 'suppressed'));
      }
    } else {
      title = '💥 鎮圧に失敗した';
      lines.push('成功率 ' + crPct(o.p) + ' だったが、鎮圧できなかった。');
      if (dyn) RK.fireDynasty(s, id, step, s.year, { regions: c.regions });
      else c.regions.forEach(function (r) { if (s.regions[r].owner === id) lines.push(RK.declareIndependence(s, r)); });
    }
  } else if (opt === 'aut') {
    title = '🤝 自治を認めた';
    c.regions.forEach(function (r) {
      var rr = s.regions[r];
      rr.autonomyUntil = s.year + C.autonomyYears;
      rr.unrest = Math.max(0, (rr.unrest || 0) - C.autonomyUnrest);
      rr.brink = null;
    });
    lines.push(crRegNames(c.regions) + 'に自治を認めた（' + RK.fmtYear(s.year + C.autonomyYears) + 'まで、その地域の収入が' + crPct(C.autonomyIncome) + '減る）。');
    lines.push(RK.avertCrisis(s, c, 'autonomy'));
  } else if (opt === 'ind') {
    title = '🏳 独立を認めた';
    if (dyn) RK.fireDynasty(s, id, step, s.year, { regions: c.regions, peaceful: true });
    else c.regions.forEach(function (r) { lines.push(RK.declareIndependence(s, r, { peaceful: true })); });
  } else {
    title = '👑 新しい王朝を受け入れた';
    RK.fireDynasty(s, id, step, s.year, { regions: [] });
  }
  if (lines.length) s.pending.unshift({ type: 'notice', title: title, lines: lines });
};

// ---- 画面 ----
// 選択肢のダイアログ（ui.js の renderModal から）
RK.renderCrisisModal = function (s, p) {
  var c = s.crises && s.crises[p.key];
  if (!c) return '<h2>危機</h2><button class="choice" data-i="ok">OK</button>';
  var step = c.kind === 'dyn' ? crStepOf(c.nation, c.step) : null;
  var h = '<div class="small">' + RK.fmtYear(s.year) + '　危機</div><h2>⚠ ' + crEsc(RK.crisisName(c)) + '：' + crEsc(RK.nName(s, c.nation)) + '</h2>';
  if (step && step.hist) h += '<div class="hist"><b>史実では</b>　' + crEsc(step.hist) + '</div>';
  h += '<div class="world"><b>この世界では</b>　' + (c.kind === 'dyn'
    ? '安定度 ' + Math.round(s.nations[c.nation].stability * 10) / 10 + ' のまま兆しが消えず、' + crEsc(RK.crisisName(c)) + 'が起きようとしている。'
    : crEsc(crRegNames(c.regions)) + 'の独立の気運が高いまま下がらず、独立を宣言しようとしている。') +
    (c.regions.length ? '<br>離れそうな地域：<b>' + crEsc(crRegNames(c.regions)) + '</b>' : '') + '</div><p>どうしますか？</p>';
  RK.crisisOptions(s, c).forEach(function (o) {
    h += '<button class="choice crisisopt" data-i="crisis:' + o.id + '"' + (o.err ? ' disabled' : '') + '>' + crEsc(o.label) +
      '<small>' + crEsc(o.err || o.desc) + '</small></button>';
  });
  return h;
};

// 右の画面の「危機」カード（プレイヤーの国に危機の兆し・独立寸前の地域があるときだけ）
RK.renderCrisisCard = function (s) {
  var C = RK.DATA.config, p = s.playerId, rows = [];
  Object.keys(s.crises || {}).forEach(function (key) {
    var c = s.crises[key];
    if (c.nation !== p || c.kind !== 'dyn' || c.waiting) return;
    var left = Math.max(1, c.turn + C.crisisTurns - s.turn), k = RK.crisisK(s, p, crStepOf(p, c.step));
    rows.push('⚠ <b>' + crEsc(RK.crisisName(c)) + 'の兆し</b>（あと' + left + 'ターン）　いまの安定度 ' + Math.round(s.nations[p].stability * 10) / 10 +
      ' → 起きる確率 <b class="' + (k > 0 ? 'down' : 'up') + '">' + crPct(k) + '</b>（8以上で0%）' + (c.regions.length ? '<div class="small muted">離れそうな地域：' + crEsc(crRegNames(c.regions)) + '</div>' : ''));
  });
  RK.ownedRegions(s, p).forEach(function (rid) {
    var r = s.regions[rid];
    if (r.brink != null) rows.push('🔥 <b>独立寸前：' + crEsc(RK.regionDef(rid).name) + '</b>（気運 ' + Math.round(r.unrest) + '）<div class="small muted">次のターンも気運が' + C.brinkKeep + '以上なら独立（選択肢が出る）。地域カードの「軍を置く」「なだめる」で下げられる。</div>');
  });
  if (!rows.length) return '';
  return '<div class="card crisiscard">' + rows.map(function (x) { return '<div>' + x + '</div>'; }).join('') + '</div>';
};

// 地図に出す危機の地域 { 地域: true }（危機の兆し・独立寸前）
RK.crisisRegionSet = function (s) {
  var set = {};
  Object.keys(s.crises || {}).forEach(function (k) { s.crises[k].regions.forEach(function (r) { set[r] = true; }); });
  RK.DATA.regions.forEach(function (rd) { if (s.regions[rd.id].brink != null && s.regions[rd.id].owner) set[rd.id] = true; });
  return set;
};
