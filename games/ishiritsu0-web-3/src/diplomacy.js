// ===== 同盟まわりの画面と、同盟国からの要請 =====
var RK = window.RK = window.RK || {};

function dEsc(t) { return String(t).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function dn(id) { return id ? RK.nationDef(id).name : '無主の住民'; }

// ---- 奇襲の確認（「本当に裏切りますか」） ----
RK.renderBetrayConfirm = function (s, rid) {
  var C = RK.DATA.config, p = s.playerId, victim = s.regions[rid].owner, st = s.nations[p];
  var rep = Math.round(st.rep != null ? st.rep : C.repStart);
  var p0 = RK.battleOdds(s, p, rid).p, p1 = RK.battleOdds(s, p, rid, { mult: C.surpriseMult }).p;
  var leavers = RK.betrayLeavers(s, p, victim);
  return '<div class="overlay"><div class="modal alarm"><h2 class="lost">⚡ 本当に裏切りますか？</h2>' +
    '<p>同盟国の <b>' + dEsc(dn(victim)) + '</b> の <b>' + dEsc(RK.regionDef(rid).name) + '</b> に、いきなり攻めこみます。</p>' +
    '<table class="cmp bt"><tr><td>評判</td><td>' + rep + ' → <b class="down">' + Math.max(0, rep - C.repBetray) + '</b>（−' + C.repBetray + '。同盟・交易を断られやすくなる）</td></tr>' +
    '<tr><td>自国の安定度</td><td>' + (Math.round(st.stability * 10) / 10) + ' → <b class="down">' + (Math.round(Math.max(0, st.stability - C.betrayStab) * 10) / 10) + '</b></td></tr>' +
    '<tr><td>勝てる確率</td><td>ふつうなら ' + Math.round(p0 * 100) + '% → 奇襲なら <b class="up">' + Math.round(p1 * 100) + '%</b>（攻撃力' + C.surpriseMult + '倍）</td></tr>' +
    '<tr><td>ほかの同盟国</td><td>' + (leavers.length ? '<b class="down">' + leavers.map(dn).map(dEsc).join('・') + '</b> が離れていくかもしれない（それぞれ' + Math.round(C.betrayLeaveChance * 100) + '%）' : '離れていく同盟国はいない') + '</td></tr>' +
    '<tr><td>' + dEsc(dn(victim)) + 'との関係</td><td>−100（ずっと恨まれる）</td></tr></table>' +
    '<button class="choice danger" id="btn-betray-yes">裏切って攻める</button><button class="choice" id="btn-betray-no">やめる</button></div></div>';
};

// ---- 同盟国からの要請（援軍の要請・共同侵攻の誘い） ----
// endTurn から呼ぶ。1ターンに1つまで。来たら s.pending に入れるための項目を返す
RK.makeRequest = function (s) {
  var C = RK.DATA.config, p = s.playerId, f = RK.yearFactor(s);
  var allies = RK.DATA.nations.filter(function (n) { return n.id !== p && RK.alive(s, n.id) && RK.isAlly(s, p, n.id); });
  for (var i = 0; i < allies.length; i++) {
    var a = allies[i].id;
    if (Math.random() >= 1 - Math.pow(1 - C.requestChance, f)) continue;
    // 1) 援軍の要請：同盟国が戦争中の相手に、一緒に宣戦してほしい
    var enemies = RK.DATA.nations.filter(function (z) {
      return z.id !== p && z.id !== a && RK.alive(s, z.id) && RK.atWar(s, a, z.id) && !RK.atWar(s, p, z.id) && !RK.isAlly(s, p, z.id) && !RK.declareError(s, p, z.id);
    });
    if (enemies.length) return { type: 'request', kind: 'arms', ally: a, enemy: enemies[0].id, year: s.year };
    // 2) 共同侵攻の誘い：同盟国とあなたの両方が届く地域を一緒に攻めよう
    var targets = RK.DATA.regions.map(function (r) { return r.id; }).filter(function (rid) {
      var o = s.regions[rid].owner;
      if (o === p || o === a || (o && (RK.isAlly(s, p, o) || RK.isAlly(s, a, o)))) return false;
      return RK.ownedRegions(s, a).some(function (x) { return RK.canReach(s, a, x, rid); }) &&
             RK.ownedRegions(s, p).some(function (x) { return RK.canReach(s, p, x, rid); });
    }).sort(function (x, y) { return RK.defense(s, x) - RK.defense(s, y); });
    if (targets.length) return { type: 'request', kind: 'joint', ally: a, rid: targets[0], year: s.year };
  }
  return null;
};

RK.renderRequest = function (s, q) {
  var C = RK.DATA.config, op = Math.round(RK.rel(s, s.playerId, q.ally).opinion || 0);
  var h = '<div class="small">' + RK.fmtYear(q.year) + '　同盟国から</div>';
  if (q.kind === 'arms') {
    h += '<h2>🛡 ' + dEsc(dn(q.ally)) + 'から援軍の要請</h2><p>「' + dEsc(dn(q.enemy)) + 'と戦っている。一緒に宣戦してほしい」</p>' +
      '<p class="small">受けると：' + dEsc(dn(q.enemy)) + 'と戦争になる。' + dEsc(dn(q.ally)) + 'との関係 +' + C.opinionRequest + '</p>';
  } else {
    var a = RK.power(s, q.ally) + RK.power(s, s.playerId) * C.jointShare, d = RK.defense(s, q.rid), o = s.regions[q.rid].owner;
    h += '<h2>🤝 ' + dEsc(dn(q.ally)) + 'から共同侵攻の誘い</h2><p>「' + dEsc(RK.regionDef(q.rid).name) + '（' + dEsc(dn(o)) + '）を一緒に攻めよう」</p>' +
      '<p class="small">受けると：あなたの軍の一部（軍事力の8%）を出し、' + dEsc(dn(q.ally)) + 'が攻める（勝てる確率 約' + Math.round(RK.winChance(a, d) * 100) + '%）。' +
      '取った地域は' + dEsc(dn(q.ally)) + 'のものになる。関係 +' + C.opinionRequest + (o ? '。' + dEsc(dn(o)) + 'とは戦争になる' : '') + '</p>';
  }
  h += '<p class="small">断ると：' + dEsc(dn(q.ally)) + 'との関係 −' + C.requestRefuse + '（いまの関係 ' + (op > 0 ? '+' : '') + op + '）</p>' +
    '<button class="choice" data-i="acc">受ける</button><button class="choice" data-i="dec">断る</button>';
  return h;
};

RK.answerRequest = function (s, q, yes) {
  var C = RK.DATA.config, p = s.playerId;
  if (!q || !RK.alive(s, q.ally)) return;
  if (!yes) {
    RK.addOpinion(s, p, q.ally, -C.requestRefuse);
    RK.addLog(s, dn(q.ally) + 'の' + (q.kind === 'arms' ? '援軍の要請' : '共同侵攻の誘い') + 'を断った。');
    return;
  }
  RK.addOpinion(s, p, q.ally, C.opinionRequest);
  if (q.kind === 'arms') {
    if (RK.alive(s, q.enemy) && !RK.declareError(s, p, q.enemy)) RK.declareWar(s, p, q.enemy);
    RK.addLog(s, dn(q.ally) + 'の要請を受けて、' + dn(q.enemy) + 'に宣戦した。');
    return;
  }
  var o = s.regions[q.rid].owner;
  if (s.regions[q.rid].owner === q.ally) return;
  if (o && !RK.atWar(s, q.ally, o)) RK.declareWar(s, q.ally, o);
  if (o && !RK.atWar(s, p, o) && !RK.declareError(s, p, o)) RK.declareWar(s, p, o);
  s.nations[p].army = Math.max(1, s.nations[p].army * 0.92);
  RK.invade(s, q.ally, q.rid, { ally: p, label: 'jointAI' });
  var b = s.turnBattles[s.turnBattles.length - 1];
  RK.addLog(s, dn(q.ally) + 'とあなたが共同で' + RK.regionDef(q.rid).name + 'を攻めた。');
  s.pending.unshift({ type: 'battle', battle: b });
};

// ---- 裏切られた・同盟国が離れたことの知らせ（攻められた通知の中に出す） ----
RK.betrayalHtml = function (s, list) {
  return (list || []).map(function (x) {
    return '<p class="big">⚡ ' + dEsc(dn(x.by)) + (x.type === 'surprise' ? 'が同盟を裏切り、奇襲してきた！' : 'が同盟を破棄した。次のターンから攻めてくるかもしれません。') + '</p>';
  }).join('');
};
