// ===== 国名の変化（王朝の交代）と、新しい国の出現 =====
// データは data/dynasties.js。毎ターン RK.checkDynasties を呼び、条件を満たした段階を起こす。
// いまの国名は s.nations[国のid].name に入る（なければ dynasties.js の start、それもなければ nations.js の name）。
var RK = window.RK = window.RK || {};

RK.DYN_KIND = { appear: '新しい国', unify: '統一', reform: '国の改革', civil: '内乱・王朝の交代',
                revolution: '革命', split: '分裂', fall: '崩壊' };
var CRISIS = { civil: 1, revolution: 1, split: 1, fall: 1 };

// ---- 国名 ----
// nations.js の国データの name を「いまの国名」を返すようにする（画面のあちこちで n.name と書いてあるところがそのまま使える）。
// もとの勢力の名前は baseName に残す
RK.installNameGetter = function (def) {
  if (!def || def._named || def.custom) return;
  var base = def.name;
  Object.defineProperty(def, 'name', {
    configurable: true, enumerable: true,
    get: function () { return RK.nName(RK.nameState || RK.state, def.id, base); },
    set: function (v) { base = v; def.baseName = v; }
  });
  def.baseName = base;
  def._named = true;
};
// 国 id のいまの国名（s を省略すると、遊んでいるゲーム）
RK.nName = function (s, id, base) {
  s = s || RK.nameState || RK.state;    // nameState：自動テスト中だけ、テストのゲームの国名を使う
  var st = s && s.nations && s.nations[id];
  if (st && st.name) return st.name;
  var D = RK.DATA.dynasties && RK.DATA.dynasties[id];
  if (D && D.start) return D.start;
  if (base != null) return base;
  var def = RK.nationDef(id);
  return def ? (def.baseName || def.name) : id;
};
// 勢力の名前（「中国の勢力」など）
RK.groupName = function (id) { var d = RK.nationDef(id); return d ? (d.baseName || d.name) : id; };
RK.DATA.nations.forEach(RK.installNameGetter);

// 史実でその年ごろに使われていた国名（反乱などで勢力が復活するときに使う）
RK.dynNameAt = function (id, year) {
  var D = RK.DATA.dynasties[id], name = null;
  if (!D) return null;
  D.steps.forEach(function (st) { if (st.name && st.year <= year && st.kind !== 'split') name = st.name; });   // 分裂の名前は、本当に分裂したときだけ
  return name || D.start || null;
};
// その勢力が、史実ではもう現れている年か（まだなら反乱で復活させない）
RK.dynCanExist = function (s, id) {
  var d = s.dyn && s.dyn[id];
  if (d && d.born) return true;
  var D = RK.DATA.dynasties[id];
  if (!D) return true;
  if (D.anytime) return true;                   // 独立のための勢力：いつでも独立できる
  if (!D.steps.length) return false;            // 段階のない勢力（ビザンツ帝国など）は、分裂などで生まれたあとだけ復活できる
  var first = D.steps[0];
  if (first.kind !== 'appear') return true;
  return s.year >= first.year - (first.early != null ? first.early : RK.DATA.config.dynEarly);
};
function dynRec(s, id) {
  s.dyn = s.dyn || {};
  return s.dyn[id] = s.dyn[id] || { done: {} };
}
RK.dynKey = function (id, step) { return id + ':' + step.id; };
// その段階が、この世界で起きたか
RK.dynHappened = function (s, id, stepId) {
  var w = s.dynHist && s.dynHist[id + ':' + stepId];
  return !!w && w.status !== 'missed';
};

// ---- 条件 ----
function needOk(s, id, need) {
  if (!need) return true;
  var mine = RK.ownedRegions(s, id);
  if (need.owns && !need.owns.every(function (r) { return mine.indexOf(r) >= 0; })) return false;
  if (need.ownsAny && !need.ownsAny.some(function (r) { return mine.indexOf(r) >= 0; })) return false;
  if (need.minRegions && mine.length < need.minRegions) return false;
  if (need.fn && !need.fn(s)) return false;
  return true;
}
// 滅んでいる勢力が現れる地域（だめなら null。block に、その地域を治めている国を入れる）
// 新しい国がいきなり現れるのは、無主の地域だけ。国が治めている地域では、かわりに独立の気運が上がる（checkDynasties）
function reviveSpot(s, step, block) {
  var list = step.reviveIn || [];
  for (var i = 0; i < list.length; i++) {
    var rid = list[i], o = s.regions[rid].owner;
    if (!o) return rid;
    if (block && block.indexOf(o) < 0) block.push(o);
  }
  return null;
}

// ---- 地域が離れていく（反乱・内乱） ----
// その地域を本拠地にしていた勢力が滅んでいれば、その勢力として独立する。なければ無主になる
RK.breakAway = function (s, nid, rid) {
  var heir = RK.DATA.nations.filter(function (m) {
    return m.id !== nid && !m.custom && !RK.alive(s, m.id) && RK.isHome(s, rid, m.id) && RK.dynCanExist(s, m.id);
  })[0];
  if (heir) { RK.activateNation(s, heir.id, rid, nid); return heir.id; }
  s.regions[rid].owner = null;
  s.regions[rid].since = s.year;
  return null;
};

// ---- 新しい国を現す ----
// 世界の国の軍事力の平均
function avgArmy(s) {
  var a = RK.DATA.nations.filter(function (n) { return RK.alive(s, n.id); });
  return a.length ? a.reduce(function (t, n) { return t + s.nations[n.id].army; }, 0) / a.length : 3;
}
// 技術を受けつぐ相手：取られた国、なければとなりの地域でいちばん技術の多い国
function techDonor(s, rid, old) {
  if (old) return old;
  var best = null;
  RK.DATA.regions.forEach(function (o) {
    var w = s.regions[o.id].owner;
    if (!w || !RK.areNeighbors(rid, o.id)) return;
    if (!best || s.nations[w].techs.length > s.nations[best].techs.length) best = w;
  });
  return best;
}
// 勢力 id を地域 rid に登場させる（そこの持ち主とは戦争になる）。opts: { name, alsoTake, peaceful（戦争にしない） }
RK.spawnNation = function (s, id, rid, opts) {
  opts = opts || {};
  var C = RK.DATA.config, old = s.regions[rid].owner, oldName = old ? RK.nName(s, old) : null;
  var oldArmy = old ? s.nations[old].army : 0;
  var donor = techDonor(s, rid, old);
  RK.activateNation(s, id, rid, donor, opts.name);
  var st = s.nations[id];
  RK.copyUnits(s, donor, id);                  // 兵器は、取られた国（となりの国）と同じものを持って現れる
  st.gold = Math.max(0, st.econ);
  st.army = Math.max(st.army, oldArmy * C.emergeArmyShare, avgArmy(s) * 0.5);
  st.stability = Math.max(st.stability, C.emergeStab);
  (opts.alsoTake || []).forEach(function (r) {
    if (!s.regions[r].owner) { s.regions[r].owner = id; s.regions[r].since = s.year; }
  });
  if (old && RK.alive(s, old)) {
    var rw = RK.rel(s, id, old);
    if (opts.peaceful) { rw.status = 'peace'; rw.truceYear = s.year; }       // 独立を認めた：戦争にならない
    else {
      rw.status = 'war'; rw.since = s.turn; rw.sinceYear = s.year;
      if (old === s.playerId) (s.turnWarsOnMe = s.turnWarsOnMe || []).push(id);
    }
  }
  return { old: old, oldName: oldName };
};

// ---- 1つの段階を起こす ----
function lose(s, id, chance, max) {
  var lost = [];
  RK.ownedRegions(s, id).forEach(function (rid) {
    if (lost.length >= max || RK.isHome(s, rid, id) || Math.random() >= chance) return;
    var place = RK.regionDef(rid).name, heir = RK.breakAway(s, id, rid);
    lost.push(place + (heir ? '（' + RK.nName(s, heir) + 'として独立）' : ''));
  });
  return lost;
}

// opts（危機から呼ぶとき）: { regions: 離れていく地域（危機の兆しで決めたもの）, peaceful: 独立を認めた（戦争にならず、軍も失わない） }
// 決めておいた地域を離す（危機の兆しで地図に出した地域）。peaceful なら休戦にする
function loseList(s, id, regs, peaceful) {
  var lost = [];
  regs.forEach(function (rid) {
    if (s.regions[rid].owner !== id || RK.isHome(s, rid, id)) return;
    var place = RK.regionDef(rid).name, heir = RK.breakAway(s, id, rid);
    if (heir && peaceful) { var rw = RK.rel(s, id, heir); rw.status = 'peace'; rw.truceYear = s.year; }
    lost.push(place + (heir ? '（' + RK.nName(s, heir) + 'として独立）' : '（どの国にも属さなくなった）'));
  });
  return lost;
}

RK.fireDynasty = function (s, id, step, year, opts) {
  opts = opts || {};
  var C = RK.DATA.config, rec = dynRec(s, id), key = RK.dynKey(id, step);
  var alive = RK.alive(s, id), me = id === s.playerId, fixed = me && s.settings && s.settings.dynasty === 'fixed';
  var oldName = RK.nName(s, id), kind = RK.DYN_KIND[step.kind] || '', text, hist = true, involvesMe = me;
  rec.done[step.id] = year;
  if (!alive) {
    // ---- 滅んでいる・まだない勢力が現れる ----
    var rid = reviveSpot(s, step, null);
    if (!rid) { delete rec.done[step.id]; return false; }
    var r = RK.spawnNation(s, id, rid, { name: step.name || RK.dynNameAt(id, year), alsoTake: step.alsoTake });
    var nn = RK.nName(s, id), place = RK.regionDef(rid).name;
    text = r.old ? r.oldName + 'の支配する' + place + 'で反乱が起き、' + nn + 'が独立した（' + r.oldName + 'と戦争になった）。'
                 : place + 'に' + nn + 'が現れた。';
    if (r.old === s.playerId) involvesMe = true;
    RK.addLog(s, '【' + (r.old ? '独立' : '新しい国') + '】' + text, year);
    RK.chron(s, r.old ? 'indep' : 'birth', text, year, [id, r.old]);
  } else {
    var st = s.nations[id], lost = [];
    if (step.kind === 'split') {
      var regs = RK.ownedRegions(s, id).filter(function (x) { return step.split.regions.indexOf(x) >= 0 && !RK.isHome(s, x, id); });
      if (regs.length && !RK.alive(s, step.split.nation)) {
        RK.activateNation(s, step.split.nation, regs[0], id, step.split.name);
        RK.copyUnits(s, id, step.split.nation);
        regs.slice(1).forEach(function (x) { s.regions[x].owner = step.split.nation; s.regions[x].since = year; });
        var ns = s.nations[step.split.nation];
        ns.army = st.army * regs.length / (regs.length + RK.ownedRegions(s, id).length);
        st.army = Math.max(1, st.army - ns.army);
        ns.stability = Math.max(ns.stability, 6);
        ns.econ = st.econ * 0.4;
        lost.push(regs.map(function (x) { return RK.regionDef(x).name; }).join('・') + 'が' + step.split.name + 'として分かれた');
      }
    }
    if (CRISIS[step.kind]) {
      var fall = step.kind === 'fall';
      if (!opts.peaceful) st.army = Math.max(1, st.army * (1 - (fall ? 0.5 : C.dynArmyLoss)));
      if (step.kind !== 'split') lost = lost.concat(opts.regions ? loseList(s, id, opts.regions, opts.peaceful) : lose(s, id, fall ? C.fallLoseChance : C.dynLoseChance, fall ? C.fallLoseMax : C.dynLoseMax));
      st.stability = Math.max(st.stability, opts.peaceful ? C.acceptStab : (fall ? 4 : C.dynNewStab));
    } else {
      st.stability = Math.min(10, st.stability + (step.kind === 'unify' ? 1 : 0.5));
    }
    if (step.absorb) {                // 統一：同じ文化で、自分より弱い国が持つ地域をまとめる
      var myC = RK.nationCulture(s, id);
      step.absorb.forEach(function (rid) {
        var o = s.regions[rid].owner;
        if (!o || o === id || RK.nationCulture(s, o) !== myC || RK.power(s, o) >= RK.power(s, id) * 1.2) return;
        var oName = RK.nName(s, o);
        s.regions[rid].owner = id; s.regions[rid].since = year; s.regions[rid].unrest = 0;
        if (o === s.playerId) involvesMe = true;
        lost.push(RK.regionDef(rid).name + '（' + oName + '）を統一した' + (RK.alive(s, o) ? '' : '。' + oName + 'は滅んだ'));
        if (RK.isHome(s, rid, o)) RK.relocateCapital(s, o);
      });
    }
    var renamed = step.name && !fixed;
    if (renamed) st.name = step.name;
    if (opts.peaceful) lost.push('独立を認めたので、戦争にはならなかった');
    var what = { civil: '内乱が起き、', revolution: '革命が起き、', split: '国が分かれ、', fall: '国が大きく崩れ、',
                 unify: '国がまとまり、', reform: '国の仕組みが変わり、', appear: '' }[step.kind] || '';
    text = oldName + 'で' + what + (renamed ? '「' + step.name + '」になった。' : (step.name ? '国名はそのまま（「' + oldName + '」のまま）。' : '国名はそのまま。'));
    if (step.kind === 'fall' && !RK.alive(s, id)) text = oldName + 'は崩れ、滅んだ。';
    if (lost.length) text += '（' + lost.join('、') + '）';
    if (fixed && step.name) hist = false;
    RK.addLog(s, '【' + kind + '】' + text, year);
    RK.chron(s, (step.kind === 'fall' && !RK.alive(s, id)) ? 'fall' : (step.kind === 'split' ? 'birth' : 'dynasty'), text, year, [id]);
  }
  s.dynHist = s.dynHist || {};
  s.dynHist[key] = { year: year, status: hist ? 'same' : 'different', text: text };
  // それより前の、まだ起きていない段階は「起きなかった」にする（名前が逆もどりしないように）
  RK.DATA.dynasties[id].steps.forEach(function (o) {
    if (o.year < step.year && rec.done[o.id] == null) {
      rec.done[o.id] = year;
      s.dynHist[RK.dynKey(id, o)] = { year: year, status: 'missed', text: 'その前に別の形で歴史が進んだ。' };
    }
  });
  if (involvesMe) s.pending.push({ type: 'dynasty', name: kind + '：' + (RK.nName(s, id)), histText: step.hist || '', text: text, year: year });
  return true;
};

// ---- 毎ターンの判定（endTurn から呼ぶ。このターンの期間 fromYear〜toYear） ----
// 内乱・革命・分裂・崩壊の起きやすさ（0〜1）。安定度5以下で1、6で2/3、7で1/3、8以上で0
// dynasties.js の stabBelow は、config の dynStabBelow より低いときだけ効く（その出来事を起きにくくする）
RK.crisisK = function (s, id, step) {
  var C = RK.DATA.config, st = s.nations[id].stability;
  function k(sb) { return st <= sb ? 1 : Math.max(0, 1 - (st - sb) / C.dynStabRange); }
  return Math.min(k(C.dynStabBelow), step && step.stabBelow != null ? k(step.stabBelow) : 1);
};

function stepChance(s, id, step, years, toYear, alive) {
  var C = RK.DATA.config, near = toYear >= step.year ? 1 : C.dynEarlyMult, base;
  if (!alive) base = C.emergeChance;
  else if (CRISIS[step.kind]) base = C.dynCrisisChance * RK.crisisK(s, id, step);
  else base = C.dynReformChance;
  return 1 - Math.pow(1 - Math.min(0.99, base * near), Math.max(1, years) / 25);
}

RK.checkDynasties = function (s, fromYear, toYear) {
  var C = RK.DATA.config, years = toYear - fromYear;
  s.dynHist = s.dynHist || {};
  s.crises = s.crises || {};
  RK.resolveCrises(s);
  Object.keys(RK.DATA.dynasties).forEach(function (id) {
    var def = RK.nationDef(id), D = RK.DATA.dynasties[id];
    if (!def || !s.nations[id]) return;
    var rec = dynRec(s, id), fired = false;
    var busy = Object.keys(s.crises).some(function (k) { return s.crises[k].nation === id && s.crises[k].kind === 'dyn'; });   // 危機の最中は、ほかの段階を起こさない
    D.steps.forEach(function (step) {
      if (fired || busy || rec.done[step.id] != null) return;
      var lo = step.year - (step.early != null ? step.early : C.dynEarly);
      var hi = step.year + (step.late != null ? step.late : C.dynLate);
      if (toYear < lo) return;
      var alive = RK.alive(s, id), block = [], ok;
      if (alive) ok = (step.kind === 'appear') ? true : needOk(s, id, step.need);
      else ok = !!reviveSpot(s, step, block);
      if (!alive && !ok && block.length && toYear >= step.year - 10) {
        // 支配が固くて現れない：かわりに、その地域で独立運動が起きる（気運が上がる。100になると独立）
        var mr = (step.reviveIn || []).filter(function (x) { var o = s.regions[x].owner; return o && !RK.isHome(s, x, o); })[0];
        if (mr) {
          var rr = s.regions[mr], ost = s.nations[rr.owner].stability;
          var um = Math.max(C.emergeUnrestMin, 1 + (C.unrestStabCenter - ost) * C.emergeUnrestStab);   // 治める国の安定度が低いほど大きく上がる
          rr.unrest = Math.min(100, (rr.unrest || 0) + C.emergeUnrest * um * Math.max(1, years) / 25);
          rr.movement = id;
        }
      }
      var y = Math.min(toYear, Math.max(step.year, fromYear + 1));
      if (ok && Math.random() < stepChance(s, id, step, years, toYear, alive)) {
        if (alive && step.kind === 'appear') {          // もういる勢力：名前だけ合わせる
          rec.done[step.id] = y;
          if (step.name && !(id === s.playerId && s.settings && s.settings.dynasty === 'fixed')) s.nations[id].name = step.name;
          s.dynHist[RK.dynKey(id, step)] = { year: y, status: 'different', text: 'すでにあった勢力が「' + RK.nName(s, id) + '」を名のった。' };
          return;
        }
        if (alive && CRISIS[step.kind]) { fired = RK.startCrisis(s, id, step, y); return; }   // 内乱・革命・分裂・崩壊は、まず「危機の兆し」
        fired = RK.fireDynasty(s, id, step, y);
        return;
      }
      if (toYear >= hi) {                                 // 待っても起きなかった
        rec.done[step.id] = hi;
        var t;
        if (!alive && block.length) t = block.map(function (o) { return RK.nName(s, o); }).join('・') + 'が治めていて、' + (step.name || '新しい国') + 'は現れなかった（独立運動として残ることがある）。';
        else if (!alive) t = 'この勢力はもうなく、' + (step.name || 'その出来事') + 'は起きなかった。';
        else if (!ok) t = '条件がそろわず、' + (step.name ? '「' + step.name + '」にはならなかった' : 'その出来事は起きなかった') + '。';
        else t = '国が安定していて、' + (step.name ? '「' + step.name + '」は生まれなかった' : '崩れなかった') + '。';
        s.dynHist[RK.dynKey(id, step)] = { year: hi, status: 'missed', text: t };
        if (step.major || id === s.playerId) RK.addLog(s, '【史実とちがう】' + (step.hist || '') + ' → この世界では、' + t, hi);
      }
    });
  });
};

// ---- 古いセーブ・途中から始めるとき：いまの年までの段階を「済み」にして、国名を合わせる ----
RK.dynCatchUp = function (s) {
  var C = RK.DATA.config;
  s.dynHist = s.dynHist || {};
  Object.keys(RK.DATA.dynasties).forEach(function (id) {
    if (!s.nations[id]) return;
    var rec = dynRec(s, id), D = RK.DATA.dynasties[id];
    D.steps.forEach(function (step) {
      if (rec.done[step.id] == null && step.year + (step.late != null ? step.late : C.dynLate) < s.year) rec.done[step.id] = step.year;
    });
    var fixed = id === s.playerId && s.settings && s.settings.dynasty === 'fixed';
    if (RK.alive(s, id) && !s.nations[id].name && !fixed) s.nations[id].name = RK.dynNameAt(id, s.year);
    if (RK.alive(s, id)) rec.born = true;
  });
};

// ---- 年表用：史実とこの世界（プレイヤーの勢力と major の段階） ----
RK.dynCompareRows = function (s) {
  var rows = [];
  Object.keys(RK.DATA.dynasties).forEach(function (id) {
    RK.DATA.dynasties[id].steps.forEach(function (step) {
      if (step.year > s.year || !(step.major || id === s.playerId)) return;
      var w = (s.dynHist || {})[RK.dynKey(id, step)];
      rows.push({ year: step.year, name: (step.name || RK.DYN_KIND[step.kind]) + '（' + RK.groupName(id) + '）',
                  histText: step.hist || '', world: w || null, mine: id === s.playerId });
    });
  });
  return rows;
};
