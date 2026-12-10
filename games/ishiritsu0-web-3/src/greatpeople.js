// ===== 偉人 =====
// データは data/greatpeople.js。毎ターン RK.checkPeople を呼ぶ（turn.js の endTurn から）。
//   s.people[偉人のid] = { nation: いまいる国, from: 現れた年, until: 世を去る年, born: 生まれた国 }
//   s.peopleHist[偉人のid] = { year, status: same（史実の国に生まれた）/ different（ちがう国）/ missed（現れなかった）, text }
// 効き目：将軍は戦い（src/battle.js）、思想家は文化と独立の気運、発明家は研究、政治家は安定度と経済（src/turn.js）
var RK = window.RK = window.RK || {};

function gEsc(t) { return String(t).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
RK.personDef = RK.makeLookup(function () { return RK.DATA.greatPeople || []; });

// その国にいま生きている偉人（データの一覧）
RK.peopleOf = function (s, nid) {
  var P = s.people || {}, out = [];
  Object.keys(P).forEach(function (id) {
    var p = P[id];
    if (p.nation === nid && p.until > s.year) { var d = RK.personDef(id); if (d) out.push(d); }
  });
  return out;
};
// 種類ごとの効き目の合計（将軍はいちばん強い1人だけ）
RK.greatEffect = function (s, nid, type, key) {
  var T = RK.DATA.greatTypes[type], list = RK.peopleOf(s, nid).filter(function (d) { return d.type === type; });
  if (!list.length || !T) return 0;
  if (type === 'general') return Math.max.apply(null, list.map(function (d) { return T[key] * (d.power || 1); }));
  return list.reduce(function (a, d) { return a + T[key] * (d.power || 1); }, 0) * (type === 'thinker' ? RK.polMult(s, nid, 'thinkerMult') : 1);   // 方針「宗教改革」
};
RK.bestGeneral = function (s, nid) {
  var list = RK.peopleOf(s, nid).filter(function (d) { return d.type === 'general'; });
  list.sort(function (a, b) { return (b.power || 1) - (a.power || 1); });
  return list[0] || null;
};

// ---- 毎ターンの判定 ----
RK.checkPeople = function (s, fromYear, toYear) {
  var O = RK.DATA.greatOptions, years = Math.max(1, toYear - fromYear);
  s.people = s.people || {}; s.peopleHist = s.peopleHist || {};
  // 世を去る
  Object.keys(s.people).forEach(function (id) {
    var p = s.people[id], d = RK.personDef(id);
    if (p.gone || p.until > toYear || !d) return;
    p.gone = true;
    var where = s.nations[p.nation] ? RK.nName(s, p.nation) : '';
    RK.addLog(s, '【偉人】' + d.name + '（' + where + '）が世を去った。', Math.min(toYear, p.until));
  });
  // 現れる
  (RK.DATA.greatPeople || []).forEach(function (d) {
    if (s.peopleHist[d.id]) return;
    var lo = d.year - (d.early != null ? d.early : O.early), hi = d.year + (d.late != null ? d.late : O.late);
    if (toYear < lo) return;
    if (fromYear >= hi) { s.peopleHist[d.id] = { year: hi, status: 'missed', text: '（このころの記録はない）' }; return; }
    var rid = d.regions.filter(function (x) { return s.regions[x] && s.regions[x].owner; })[0];
    var host = rid ? s.regions[rid].owner : null;
    var ok = !!host && (!d.need || ((!d.need.tech || RK.hasTech(s, host, d.need.tech)) && (!d.need.fn || d.need.fn(s))));
    var near = toYear >= d.year ? 1 : 0.35;
    if (ok && Math.random() < 1 - Math.pow(1 - Math.min(0.99, O.chance * near), years / 25)) {
      var y = Math.min(toYear, Math.max(d.year, fromYear + 1));
      RK.bornPerson(s, d, host, y);
    } else if (toYear >= hi) {
      s.peopleHist[d.id] = { year: hi, status: 'missed',
        text: !host ? '生まれる地域を治める国がなく、現れなかった。' : (ok ? 'この世界には現れなかった。' : '必要な技術などがそろわず、現れなかった。') };
    }
  });
};

// 偉人が現れる
RK.bornPerson = function (s, d, host, year) {
  var T = RK.DATA.greatTypes[d.type];
  s.people[d.id] = { nation: host, born: host, from: year, until: year + d.years };
  var same = host === d.faction, hostName = RK.nName(s, host);
  var text = T.icon + d.name + '（' + T.name + '）が' + hostName + 'に現れた' + (same ? '。' : '（史実では' + RK.groupName(d.faction) + 'の人）。');
  s.peopleHist[d.id] = { year: year, status: same ? 'same' : 'different', text: text, nation: host };
  RK.addLog(s, '【偉人】' + text, year);
  RK.chron(s, 'person', text, year, [host]);
  if (host === s.playerId && !s.aiAll)
    s.pending.push({ type: 'notice', title: T.icon + ' 偉人の登場：' + d.name, lines: [
      text, '効き目：' + T.desc + (d.power && d.power !== 1 ? '（この人は ×' + d.power + '）' : '') + '。約' + d.years + '年活躍する。',
      '史実では：' + (d.hist || '') ], hint: '右画面の「偉人」で、いまいる偉人と、ほかの国の偉人（お金で招ける）が見られます。' });
};

// ---- 招く ----
RK.inviteCost = function (s, nid, pid) {
  var O = RK.DATA.greatOptions, d = RK.personDef(pid);
  return Math.round(Math.max(O.inviteMin, s.nations[nid].econ * O.inviteCost) * (d.power || 1) * 10) / 10;
};
RK.inviteError = function (s, nid, pid) {
  var p = (s.people || {})[pid], d = RK.personDef(pid);
  if (!p || !d || p.gone || p.until <= s.year) return 'その偉人はいない';
  if (p.nation === nid) return 'もう自国にいる';
  if (RK.alive(s, p.nation) && RK.atWar(s, nid, p.nation)) return '戦争中の国からは招けない';
  if (RK.goldOf(s, nid) < RK.inviteCost(s, nid, pid)) return '国庫のお金が足りない（' + RK.inviteCost(s, nid, pid) + 'いる）';
  return null;
};
RK.invitePerson = function (s, nid, pid) {
  var O = RK.DATA.greatOptions, p = s.people[pid], d = RK.personDef(pid), from = p.nation;
  var op = RK.alive(s, from) ? (RK.rel(s, nid, from).opinion || 0) : 50;
  var cost = RK.inviteCost(s, nid, pid);
  if (Math.random() < Math.min(0.95, O.inviteBase + op / 200)) {
    RK.spend(s, nid, cost);
    if (RK.alive(s, from)) s.nations[from].gold = RK.goldOf(s, from) + cost * 0.5;   // 半分はもといた国に入る
    p.nation = nid;
    if (RK.alive(s, from)) RK.addOpinion(s, nid, from, -O.inviteOpinion);
    var t = d.name + 'を' + (RK.alive(s, from) ? RK.nName(s, from) : '') + 'から招いた（' + cost + '）。';
    RK.addLog(s, '【偉人】' + RK.nName(s, nid) + 'が' + t);
    return t;
  }
  RK.addLog(s, d.name + 'は' + RK.nName(s, nid) + 'の招きを断った。');
  return d.name + 'は招きを断った（お金は使わなかった）。';
};

// ---- 画面：右の「偉人」 ----
RK.renderPeople = function (s) {
  var p = s.playerId, mine = RK.peopleOf(s, p), others = [];
  Object.keys(s.people || {}).forEach(function (id) {
    var x = s.people[id];
    if (!x.gone && x.until > s.year && x.nation !== p && RK.alive(s, x.nation)) others.push(id);
  });
  if (!mine.length && !others.length) return '';
  var h = '<h3>偉人 <small>（数ターンで世を去る。ほかの国の偉人はお金で招ける）</small></h3><div class="card people">';
  if (mine.length) mine.forEach(function (d) {
    var T = RK.DATA.greatTypes[d.type], x = s.people[d.id];
    h += '<div class="person"><b>' + T.icon + gEsc(d.name) + '</b> <span class="small">' + T.name + (d.power && d.power !== 1 ? ' ×' + d.power : '') +
      '　あと約' + Math.max(0, x.until - s.year) + '年</span><div class="small muted">' + gEsc(T.desc) + '</div></div>';
  });
  else h += '<div class="small muted">あなたの国には、いま偉人がいない。</div>';
  if (others.length) {
    h += '<details data-key="others-people" class="small"><summary>ほかの国の偉人（' + others.length + '人）</summary>';
    others.forEach(function (id) {
      var d = RK.personDef(id), T = RK.DATA.greatTypes[d.type], x = s.people[id], err = RK.inviteError(s, p, id);
      h += '<div class="person"><b>' + T.icon + gEsc(d.name) + '</b>（' + T.name + '・' + gEsc(RK.nName(s, x.nation)) + '・あと約' + Math.max(0, x.until - s.year) + '年）' +
        '<button class="mini invite" data-p="' + id + '"' + (err || s.ap < 1 || s.over ? ' disabled' : '') + ' title="' + gEsc(err || '') + '">招く（💰' + RK.inviteCost(s, p, id) + '・行動1）</button>' +
        (err ? '<div class="muted">' + gEsc(err) + '</div>' : '') + '</div>';
    });
    h += '</details>';
  }
  return h + '</div>';
};
RK.bindPeople = function (s) {
  Array.prototype.forEach.call(document.querySelectorAll('.invite'), function (b) {
    b.onclick = function () {
      var id = b.getAttribute('data-p');
      if (s.ap < 1 || RK.inviteError(s, s.playerId, id)) return;
      s.ap -= 1;
      var msg = RK.invitePerson(s, s.playerId, id);
      s.pending.push({ type: 'notice', title: '偉人を招く', lines: [msg], hint: '' });
      RK.render();
    };
  });
};

// 年表用：史実とこの世界（史実の年をすぎた偉人）
RK.peopleCompareRows = function (s) {
  return (RK.DATA.greatPeople || []).filter(function (d) { return d.year <= s.year; }).map(function (d) {
    var T = RK.DATA.greatTypes[d.type];
    return { year: d.year, name: T.icon + d.name + '（' + RK.groupName(d.faction) + '）', histText: d.hist || '', world: (s.peopleHist || {})[d.id] || null };
  });
};
