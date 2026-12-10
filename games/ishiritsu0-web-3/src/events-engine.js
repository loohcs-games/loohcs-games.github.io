// ===== 史実イベントの条件判定と発生 =====
var RK = window.RK = window.RK || {};

function cmpExpr(expr, v) {
  var m = /^(>=|<=|==|>|<)\s*(-?[\d.]+)$/.exec(expr);
  if (!m) return false;
  var n = parseFloat(m[2]);
  switch (m[1]) { case '>=': return v >= n; case '<=': return v <= n; case '>': return v > n; case '<': return v < n; default: return v === n; }
}
function aliveIds(s) {
  return RK.DATA.nations.filter(function (n) { return RK.alive(s, n.id); }).map(function (n) { return n.id; });
}
function clampN(v, a, b) { return Math.max(a, Math.min(b, v)); }

// 条件（オブジェクト）を満たすか。書いたものがすべて満たされれば true
RK.cond = function (s, c) {
  if (!c) return true;
  var p = s.playerId, me = s.nations[p], ok = true;
  Object.keys(c).forEach(function (k) {
    if (!ok) return;
    var v = c[k], r;
    switch (k) {
      case 'anyTech':   r = aliveIds(s).some(function (n) { return RK.hasTech(s, n, v); }); break;
      case 'playerTech': r = RK.hasTech(s, p, v); break;
      case 'owner':     r = s.regions[v[0]].owner === v[1]; break;
      case 'sameOwner': r = !!s.regions[v[0]].owner && s.regions[v[0]].owner === s.regions[v[1]].owner; break;
      case 'playerRegions':   r = cmpExpr(v, RK.ownedRegions(s, p).length); break;
      case 'playerStability': r = cmpExpr(v, me.stability); break;
      case 'playerEcon':      r = cmpExpr(v, me.econ); break;
      case 'playerArmy':      r = cmpExpr(v, me.army); break;
      case 'playerCulture':   r = cmpExpr(v, me.culture); break;
      case 'atWar':     r = aliveIds(s).some(function (n) { return n !== p && RK.atWar(s, p, n); }) === v; break;
      case 'anyTrade':  r = Object.keys(s.diplo).some(function (key) { return s.diplo[key].trade; }) === v; break;
      case 'fn':        r = !!v(s); break;
      default:          r = false;   // 知らない条件は「満たさない」
    }
    if (!r) ok = false;
  });
  return ok;
};

// 効果をかける
RK.applyFx = function (s, fx) {
  if (!fx) return;
  if (Array.isArray(fx)) { fx.forEach(function (f) { RK.applyFx(s, f); }); return; }
  if (fx.spawn) {                       // 新しい国が本拠地に現れる（そこを持っていた国とは戦争になる）
    var def = RK.nationDef(fx.spawn), rid = fx.at || RK.capitalOf(s, fx.spawn) || def.home;
    if (RK.alive(s, fx.spawn)) return;
    var r = RK.spawnNation(s, fx.spawn, rid, { name: fx.name });
    RK.addLog(s, RK.nName(s, fx.spawn) + 'が' + RK.regionDef(rid).name + 'に現れた' + (r.old ? '（' + r.oldName + 'と戦争になった）' : '') + '。');
    return;
  }
  var alive = aliveIds(s), who = fx.who || 'player', targets, regs;
  if (fx.regions) {
    regs = fx.regions;
    targets = [];
    regs.forEach(function (id) { var o = s.regions[id].owner; if (o && targets.indexOf(o) < 0) targets.push(o); });
  } else {
    if (who === 'player') targets = [s.playerId];
    else if (who === 'all') targets = alive;
    else if (who.indexOf('techholders:') === 0) targets = alive.filter(function (n) { return RK.hasTech(s, n, who.slice(12)); });
    else targets = alive.filter(function (n) { return n === who; });
    regs = RK.DATA.regions.map(function (r) { return r.id; }).filter(function (id) {
      var o = s.regions[id].owner;
      return (who === 'all' && !o) || targets.indexOf(o) >= 0;
    });
  }
  if (fx.popPct) regs.forEach(function (id) { var r = s.regions[id]; r.pop = Math.max(1, r.pop * (1 + fx.popPct / 100)); });
  targets.forEach(function (n) {
    var st = s.nations[n];
    if (fx.stability) st.stability = clampN(st.stability + fx.stability, 0, 10);
    if (fx.econPct) st.econ *= 1 + fx.econPct / 100;
    ['army', 'culture'].forEach(function (k) { if (fx[k]) st[k] = Math.max(k === 'army' ? 1 : 0, st[k] + fx[k]); });
    if (fx.tech) RK.addResearch(s, n, fx.tech * RK.DATA.config.techGainPoints);   // 技術の効果は研究ポイントとして足す
  });
};

RK.eventDef = RK.makeLookup(function () { return RK.DATA.events; });

// イベントを起こす（デバッグ画面からは条件を無視して呼ぶ）
// year：この世界でイベントが起きた年（省略すると今の年）
RK.fireEvent = function (s, ev, year) {
  var y = year != null ? year : s.year;
  var out = ev.outcomes.filter(function (o) { return RK.cond(s, o.if); })[0] || ev.outcomes[ev.outcomes.length - 1];
  RK.applyFx(s, out.fx);
  var item = { id: ev.id, name: ev.name, histText: ev.histText, text: out.text, year: y };
  if (ev.choices && RK.cond(s, ev.choiceWhen)) {
    s.events[ev.id] = { year: y, status: 'pending', text: out.text };
    item.choices = ev.choices.map(function (c) { return { label: c.label }; });
  } else {
    var status = out.hist ? 'same' : 'different';
    s.events[ev.id] = { year: y, status: status, text: out.text };
    item.status = status;
    RK.addLog(s, '【史実イベント】' + ev.name + '：' + out.text, y);
    RK.chron(s, 'event', ev.name + '：' + out.text, y);
  }
  s.pending.push(item);
};

// プレイヤーが選択肢を選んだ
RK.chooseEvent = function (s, idx) {
  var p = s.pending.shift(), ev = RK.eventDef(p.id), c = ev.choices[idx];
  RK.applyFx(s, c.fx);
  var status = c.hist ? 'same' : 'different';
  var text = p.text + '（あなたの選択：' + c.label + '）' + c.text;
  s.events[ev.id] = { year: s.year, status: status, text: text };
  RK.addLog(s, '【史実イベント】' + ev.name + '：' + text);
  RK.chron(s, 'event', ev.name + '：' + text, s.year, [s.playerId]);
};

// 毎ターン、年を進めたあとに呼ぶ。このターンの期間（fromYear より後 〜 toYear）に入るイベントを、史実の年の順にすべて調べる。
// 条件を待っているイベントは、待つ期間（grace 年）が終わるまで毎ターン調べ、期間の終わりをこえたターンに「起きなかった」と決める
RK.checkEvents = function (s, fromYear, toYear) {
  if (toYear == null) toYear = s.year;
  if (fromYear == null) fromYear = toYear - 1;
  RK.DATA.events.slice().sort(function (a, b) { return a.histYear - b.histYear; }).forEach(function (ev) {
    if (s.events[ev.id] || toYear < ev.histYear) return;
    var grace = ev.grace == null ? 50 : ev.grace;
    // この世界で起きる年：史実の年がこのターンの中ならその年、もう過ぎていればこのターンのはじめ
    var y = Math.min(toYear, Math.max(ev.histYear, fromYear + 1));
    if (!RK.cond(s, ev.when)) {
      if (toYear >= ev.histYear + grace) {          // 待っても条件がそろわなかった → 起きなかった
        var t = ev.missText || 'この世界では起きなかった。';
        var my = Math.min(toYear, ev.histYear + grace);
        s.events[ev.id] = { year: my, status: 'missed', text: t };
        RK.addLog(s, '【史実イベント】' + ev.name + '：' + t, my);
      }
      return;
    }
    if (ev.chance != null && Math.random() > 1 - Math.pow(1 - ev.chance, RK.yearFactor(s))) return;
    RK.fireEvent(s, ev, y);
  });
};
