// ===== ターンの流れ =====
// 1.プレイヤーの行動（ui.js） → 2.AI → 3.解決（成長・安定度） → 4.年を進める → 5.イベント → 6.このターンの変化をまとめる
var RK = window.RK = window.RK || {};

// AIは単純：方針をえらび、外交を考えてから、性格に合わせて行動をAPぶん選ぶ
RK.aiTurn = function (s) {
  var C = RK.DATA.config;
  RK.DATA.nations.forEach(function (n) {
    if (n.id === s.playerId || !RK.alive(s, n.id)) return;
    RK.aiPolicies(s, n);
    RK.aiDiplomacy(s, n);
    RK.aiSpend(s, n);                              // 国庫の範囲で兵器を買う・建物・研究への投資（src/military.js）
    var weight = { expand:{army:3, farm:2, city:1, tech:3, invade:4}, trade:{city:3, farm:1, tech:4, army:1, invade:1},
                   faith:{city:2, farm:2, tech:4, army:1, invade:1}, defend:{farm:3, city:2, army:2, tech:3, invade:1} }[n.aiStyle]
                 || { farm:1, city:1, tech:1, army:1 };
    var ap = RK.apFor(s, n.id).total;
    ap -= aiUnrest(s, n, Math.floor(ap / 2));      // 独立の気運が高い地域を抑える・敵の独立運動を支援する（行動ポイントの半分まで）
    for (var i = 0; i < ap; i++) {
      var bag = [];
      Object.keys(weight).forEach(function (k) { for (var j = 0; j < weight[k]; j++) bag.push(k); });
      var pick = bag[Math.floor(Math.random() * bag.length)];
      var regs = RK.ownedRegions(s, n.id);
      if (!regs.length) return;
      var target = regs[Math.floor(Math.random() * regs.length)];
      if (pick === 'tech') {
        // いちばん安い研究できる技術を進める
        var av = RK.techAvailable(s, n.id).sort(function (a, b) { return RK.techCost(s, n.id, a.id) - RK.techCost(s, n.id, b.id); });
        if (av.length) { pick = 'research'; target = av[0].id; } else pick = 'city';
      }
      if (pick === 'invade') {
        // 勝てる確率が aiMinChance（data/battle.js）以上の地域のうち、いちばん勝てそうなところを狙う
        var best = null, minP = RK.DATA.battle.aiMinChance;
        var myCult = RK.nationCulture(s, n.id);
        RK.invadeTargets(s, n.id).forEach(function (id) {
          var p = RK.battleOdds(s, n.id, id).p;
          var pref = p + (RK.cultureAt(id, s.year) === myCult ? 0.1 : 0);   // 同じ文化の地域を優先して攻める（統一しようとする）
          if (p >= Math.max(minP, RK.deterOf(s, s.regions[id].owner)) && (!best || pref > best.d)) best = { id: id, d: pref };   // 核抑止のある国は、勝率がとても高いときだけ
        });
        if (best) target = best.id; else pick = 'farm';
      }
      if (pick === 'army' && RK.upkeepBurden(s, n.id) > C.upkeepLimit * 0.85) pick = 'city';   // 維持費が重いときは軍を増やさない
      if ((pick === 'farm' || pick === 'city') && s.regions[target][pick] >= RK.maxBuild(s, n.id)) {
        // 上限に達した地域はやめて、上限に達していない地域をさがす
        var free = regs.filter(function (id) { return s.regions[id][pick] < RK.maxBuild(s, n.id); });
        if (free.length) target = free[Math.floor(Math.random() * free.length)]; else pick = 'army';
      }
      if (pick === 'army' && RK.checkAction(s, n.id, 'army')) pick = 'army_nogold';   // お金がなくて兵を集められない → 研究にまわす
      if ((pick === 'army' && RK.upkeepBurden(s, n.id) > C.upkeepLimit * 0.85) || pick === 'army_nogold') {
        // 兵を養いきれないので、軍ではなく研究にまわす（研究できなければ何もしない）
        var av2 = RK.techAvailable(s, n.id).sort(function (a, b) { return RK.techCost(s, n.id, a.id) - RK.techCost(s, n.id, b.id); });
        if (!av2.length) continue;
        pick = 'research'; target = av2[0].id;
      }
      RK.doAction(s, n.id, pick, target);
    }
  });
};

// AI：独立の気運が高い地域に軍を置く・なだめる。戦争中の相手の独立運動を支援することもある。使った行動ポイントを返す
function aiUnrest(s, n, max) {
  var C = RK.DATA.config, used = 0;
  RK.ownedRegions(s, n.id).filter(function (id) { return (s.regions[id].unrest || 0) >= C.aiGarrisonAt; })
    .sort(function (a, b) { return s.regions[b].unrest - s.regions[a].unrest; })
    .forEach(function (id) {
      if (used >= max) return;
      if (RK.doAction(s, n.id, 'garrison', id) || RK.doAction(s, n.id, 'appease', id)) used++;
    });
  if (used + 2 <= max && (n.aiStyle === 'expand' || n.aiStyle === 'faith') && Math.random() < 0.3) {
    var best = null;
    RK.DATA.regions.forEach(function (rd) {
      var o = s.regions[rd.id].owner;
      if (!o || o === n.id || !RK.atWar(s, n.id, o) || RK.checkAction(s, n.id, 'support', rd.id)) return;
      if ((s.regions[rd.id].unrest || 0) >= 40 && (!best || s.regions[rd.id].unrest > s.regions[best].unrest)) best = rd.id;
    });
    if (best && RK.doAction(s, n.id, 'support', best)) used += RK.actionDef('support').cost;
  }
  return used;
}

// 成長・収入・安定度の計算。
// 設定（config.js）の値は「25年あたり」。ターンの年数を5年ずつの刻みに分けて、刻みごとに「年数÷25」をかけてくり返す
// （1ターン100年なら、5年×20回）。プレイヤーの国については「なぜ増えたか」の内訳を s.breakdown に残す
RK.resolve = function (s, years) {
  years = years || 25;
  var n = Math.max(1, Math.ceil(years / 5)), f = years / n / 25;
  var acc = { list: {}, order: {}, note: {} };
  for (var i = 0; i < n; i++) RK.resolveStep(s, f, acc);
  var bd = {};
  ['pop', 'econ', 'tech', 'stability', 'culture', 'army', 'gold'].forEach(function (k) {
    bd[k] = (acc.order[k] || []).map(function (label) { return [label, acc.list[k][label]]; });
    (acc.note[k] || []).forEach(function (x) { bd[k].push([x, null]); });
  });
  s.breakdown = bd;
};

// 内訳に足す（同じ理由は刻みごとに合計する）
function accAdd(acc, k, label, v) {
  if (!acc || !v) return;
  acc.list[k] = acc.list[k] || {}; acc.order[k] = acc.order[k] || [];
  if (acc.list[k][label] == null) { acc.list[k][label] = 0; acc.order[k].push(label); }
  acc.list[k][label] += v;
}
function accNote(acc, k, text) { if (acc) { acc.note[k] = [text]; } }
// 「25年でこの割合だけ近づく」を、f（年数÷25）ぶんに直す
function frac(p, f) { return 1 - Math.pow(1 - p, f); }

RK.resolveStep = function (s, f, acc) {
  var C = RK.DATA.config, P = s.playerId, full = 0;
  RK.stepDev(s, f, RK.worldDev(s));                       // 地域の開発度が、持ち主の技術に近づく（src/population.js）
  RK.DATA.regions.forEach(function (rd) {
    var r = s.regions[rd.id], o = r.owner;
    var cap = RK.regionCap(s, rd.id);                    // 地域ごとの人口の上限（技術で上がる。征服では変わらない）
    var room = 1 - r.pop / cap;                          // 上限に近いほど伸びにくい（こえていると減る）
    var capB = o && RK.isHome(s, rd.id, o) ? 1 + C.capitalGrowth : 1;      // 本拠地は人口が伸びやすい
    var g = RK.growthOf(s, rd.id);
    var d0 = r.pop * C.growthRate * capB * room * f, d1 = r.pop * ((g - C.growthRate) * capB + RK.techMod(s, o, 'growth')) * room * f, d2 = r.pop * RK.polMod(s, o, 'growth') * room * f;
    if (room < 0) { d1 = 0; d2 = 0; d0 = r.pop * Math.max(-0.5, room) * 0.3 * f; }   // 上限をこえていると、少しずつ減る
    r.pop = Math.max(1, r.pop + d0 + d1 + d2);
    if (o === P) { accAdd(acc, 'pop', '自然に増えた分', d0); accAdd(acc, 'pop', '開発（農業・工業・医学の技術）', d1); accAdd(acc, 'pop', '方針「農業重視」', d2); if (room < 0.1) full++; }
  });
  if (full) accNote(acc, 'pop', '※人口の上限に近い地域が ' + full + ' つ（上限は技術で上がる。農業を広げると少し上がる）');

  RK.updateRelations(s, f);   // 評判と関係の良さ（同盟・交易・国境の緊張）

  RK.DATA.nations.forEach(function (n) {
    if (!RK.alive(s, n.id)) return;
    var me = n.id === P, st = s.nations[n.id], base = 0, cityPart = 0, trade = 0, wars = 0, allies = 0;
    var regs = RK.ownedRegions(s, n.id);
    regs.forEach(function (id) {
      var r = s.regions[id], b = (r.pop * C.incomePerPop + C.incomePerRegion) * (RK.isHome(s, id, n.id) ? 1 + C.capitalIncome : 1);   // 本拠地は収入+20%
      if (r.autonomyUntil != null && r.autonomyUntil > s.year) b *= 1 - C.autonomyIncome;   // 自治を認めた地域は収入が減る（src/crisis.js）
      base += b; cityPart += b * (C.cityBonus * r.city + C.marketIncome * RK.bldLevel(r, 'market') + RK.bldFx(r, 'income'));   // 都市と市場（と原子力発電所など）
    });
    RK.DATA.nations.forEach(function (m) {                    // 外交の効果
      if (m.id === n.id || !RK.alive(s, m.id)) return;
      var rel = RK.rel(s, n.id, m.id);
      if (rel.trade) trade++;
      if (rel.status === 'war') wars++;
      if (rel.status === 'ally') allies++;
    });
    var gross = base + cityPart;
    var tradePart = gross * (0.1 * trade + RK.portTradeBonus(s, n.id)), techPart = gross * RK.techMod(s, n.id, 'income');   // 交易と港
    var polPart = gross * (RK.polMod(s, n.id, 'income') + RK.polMod(s, n.id, 'tradeBonus') * trade);
    var taxPart = gross * C.taxEcon[RK.taxOf(s, n.id)];             // 税が低いと経済が少し伸びる
    var gEcon = RK.greatEffect(s, n.id, 'statesman', 'econ');      // 偉人（政治家）
    var target = Math.max(0, gross + tradePart + techPart + polPart + taxPart) * (1 + gEcon);   // 収入の目安（軍の維持費は、国庫のお金から払う）
    var dEcon = (target - st.econ) * frac(C.econSpeed, f);
    st.econ += dEcon;

    // 研究：毎年自動で少し進む（最後に研究した技術、なければいちばん安い技術）
    var tPass = C.techPassive * Math.sqrt(Math.max(0, st.econ)) * f, tPol = RK.polMod(s, n.id, 'techPassive') * f;
    tPol += RK.greatEffect(s, n.id, 'inventor', 'research') * (C.researchBase + C.researchSqrt * Math.sqrt(Math.max(0, st.econ))) * f;   // 偉人（発明家・学者）
    var tTo = RK.addResearch(s, n.id, tPass + tPol);
    var cBase = 0.05 * Math.sqrt(Math.max(0, st.econ)) * f, cPol = st.econ * RK.polMod(s, n.id, 'culture') * f;
    var cGreat = RK.greatEffect(s, n.id, 'thinker', 'culture') * f;   // 偉人（思想家）
    st.culture += (cBase + cPol + cGreat) * RK.polMult(s, n.id, 'cultureMult');   // 方針「宗教改革」で ×1.5

    // 国庫：税が入り、兵器の維持費を払う。払えないと兵が逃げ、安定度が下がる（src/military.js）
    var tr = RK.stepTreasury(s, n.id, f), aDesert = tr.desert, sUpkeep = tr.stab;
    // 軍：方針で増え（徴兵）、守備隊より多い分は少しずつ減る
    var garrison = C.garrisonBase + C.garrisonPerRegion * regs.length;
    var aPol = (RK.polMod(s, n.id, 'army') + RK.polMod(s, n.id, 'armyEcon') * Math.sqrt(Math.max(0, st.econ))) * f;
    var aDecay = -Math.max(0, st.army - garrison) * frac(C.armyDecay, f);
    st.army = Math.max(1, st.army + aPol + aDecay);

    var sDrift = (C.stabilityCenter - st.stability) * frac(0.2, f), sRand = (Math.random() - 0.5) * 0.4 * f;
    var sWar = -0.2 * wars * f, sAlly = 0.15 * allies * f, sSize = -C.sizePenalty * Math.max(0, regs.length - C.sizeFree) * f;
    var dp = RK.distPenalty(s, n.id), sDist = -dp.stab * f;            // 本拠地から遠い地域が多いほど不安定
    var sPol = RK.polMod(s, n.id, 'stability') * f;
    var sTax = C.taxStab[RK.taxOf(s, n.id)] * f;                         // 税率
    var sCult = C.cultureStab * Math.log(1 + Math.max(0, st.culture)) * f;  // 文化が国をまとめる（文化が大きくなるほど効き目はゆるやかに）
    var sGreat = (RK.greatEffect(s, n.id, 'thinker', 'stab') + RK.greatEffect(s, n.id, 'statesman', 'stab')) * f;   // 偉人（思想家・政治家）
    st.stability = Math.max(0, Math.min(10, st.stability + sDrift + sRand + sWar + sAlly + sSize + sDist + sPol + sUpkeep + sTax + sCult + sGreat));
    var rebelP = C.rebelChance * RK.polMult(s, n.id, 'rebel') / (1 + Math.min(st.culture, C.cultureRebelMax) / C.cultureRebelDiv);
    if (st.stability <= C.unrestLimit && Math.random() < frac(Math.min(0.99, rebelP), f)) RK.rebel(s, n.id);

    if (me) {
      accAdd(acc, 'econ', '経済が収入の目安に近づいた', dEcon);
      accNote(acc, 'econ', '収入の目安 ' + (Math.round(target * 10) / 10) + ' ＝ 人口と土地 ' + (Math.round(base * 10) / 10) +
        (cityPart ? ' ＋ 都市 ' + (Math.round(cityPart * 10) / 10) : '') + (tradePart ? ' ＋ 交易×' + trade + ' ' + (Math.round(tradePart * 10) / 10) : '') +
        (techPart ? ' ＋ 技術 ' + (Math.round(techPart * 10) / 10) : '') + (polPart ? ' ＋ 方針 ' + (Math.round(polPart * 10) / 10) : '') +
        (taxPart ? ' ＋ 税率 ' + (Math.round(taxPart * 10) / 10) : '') + '（経済は25年で目安に半分近づく。軍の維持費は国庫から払う）');
      accAdd(acc, 'gold', '税の収入', tr.income);
      accAdd(acc, 'gold', '兵器の維持費', -tr.upkeep);
      var tn = tTo ? RK.techDef(tTo).name : null;
      accAdd(acc, 'tech', '自動で進んだ研究ポイント（方針・偉人をふくむ）' + (tn ? '（' + tn + '）' : ''), tPass + tPol);
      accAdd(acc, 'culture', '経済からの自然な伸び', cBase);
      accAdd(acc, 'culture', '方針「思想の布教」', cPol);
      accAdd(acc, 'army', '方針「軍備拡張」', aPol);
      accAdd(acc, 'army', '国庫が空で維持費を払えず、兵が逃げた', aDesert);
      accAdd(acc, 'army', '軍の維持（守備隊 ' + (Math.round(garrison * 10) / 10) + ' より多い分が減る）', aDecay);
      accAdd(acc, 'stability', 'ふつうの値（' + C.stabilityCenter + '）へ戻ろうとする', sDrift);
      accAdd(acc, 'stability', '戦争 ×' + wars, sWar);
      accAdd(acc, 'stability', '同盟 ×' + allies, sAlly);
      accAdd(acc, 'stability', '国が大きい（地域' + regs.length + '）', sSize);
      accAdd(acc, 'stability', '本拠地から遠い地域（' + dp.far + 'つ）', sDist);
      accAdd(acc, 'stability', '国家方針', sPol);
      accAdd(acc, 'stability', '国庫が空で、兵に給料を払えない', sUpkeep);
      accAdd(acc, 'stability', '税率', sTax);
      accAdd(acc, 'stability', '偉人（思想家・政治家）', sGreat);
      accAdd(acc, 'culture', '偉人（思想家）', cGreat);
      accAdd(acc, 'stability', '文化がまとめる力', sCult);
      accAdd(acc, 'stability', 'ゆらぎ', sRand);
    }
  });
  RK.stepUnrest(s, f);       // 地域ごとの独立の気運（src/independence.js）
};

// 「このターンの変化」をまとめる（ターンのはじめに覚えた数値と、いまを比べる）
RK.makeSummary = function (s) {
  var a = s.turnStart || RK.snapshot(s), b = RK.snapshot(s), bd = s.breakdown || {};
  var rows = [
    { key: 'pop', label: '人口', unit: '万', before: a.pop, after: b.pop, reasons: bd.pop || [] },
    { key: 'econ', label: '経済', before: a.econ, after: b.econ, reasons: bd.econ || [] },
    { key: 'techs', label: '技術（持っている数）', unit: 'つ', before: a.techs, after: b.techs, reasons: bd.tech || [] },
    { key: 'army', label: '軍事力', before: a.army, after: b.army, reasons: bd.army || [] },
    { key: 'gold', label: '国庫', before: a.gold || 0, after: b.gold, reasons: bd.gold || [] },
    { key: 'stability', label: '安定度', before: a.stability, after: b.stability, reasons: bd.stability || [] },
    { key: 'culture', label: '文化', before: a.culture, after: b.culture, reasons: bd.culture || [] },
    { key: 'regions', label: '地域', unit: 'つ', before: a.regions, after: b.regions, reasons: [] }
  ];
  // このターンの行動や出来事（年表に書かれたもの）も、理由として見せる
  var events = s.log.slice(a.log).map(function (l) { return l.text; });
  return { type: 'summary', from: a.year, to: s.year, rows: rows, events: events, techs: [a.techs, b.techs] };
};

// 「次のターン」ボタンの処理
RK.endTurn = function (s) {
  if (s.over || s.pending.length) return;
  var C = RK.DATA.config;
  s.turnBattles = [];       // このターンの戦い（地図の矢印用）。前のターンの分は消す
  s.turnWarsOnMe = [];
  s.turnBetrayals = [];
  s.turnDisasters = [];     // このターンの天災・疫病（地図の印用）
  var years = RK.turnYears(s), fromYear = s.year, eraBefore = RK.eraOf(s.year);
  if (s.aiAll) {                     // 自動テスト：プレイヤーの国もAIが動かす（AIは s.playerId の国を飛ばすので、一時的に外す）
    var pid = s.playerId; s.playerId = '__ai';
    try { RK.aiTurn(s); } finally { s.playerId = pid; }
  } else RK.aiTurn(s);
  RK.resolve(s, years);
  s.year = Math.min(s.year + years, C.endYear);
  s.turn++;
  RK.checkDynasties(s, fromYear, s.year);       // 国名の変化（王朝の交代）と新しい国の出現（data/dynasties.js）
  RK.checkEvents(s, fromYear, s.year);          // このターンの期間（前の年〜今の年）に入る史実イベントをすべて調べる
  RK.checkDisasters(s, fromYear, s.year);       // 天災・疫病・気候（data/disasters.js）
  RK.checkPeople(s, fromYear, s.year);          // 偉人の登場と死去（data/greatpeople.js）
  RK.checkIndependence(s);                      // 独立の気運が100になった地域は独立する
  RK.trackHistory(s, eraBefore.name);           // 歴史改変度と、時代のまとめ（src/chronicle.js）
  if (s.aiAll) {                     // 自動テスト：ダイアログは出さず、2026年まで止まらない
    s.pending = [];
    if (s.year >= C.endYear) s.over = true;
    return;
  }
  var eraNow = RK.eraOf(s.year);
  var alive = RK.alive(s, s.playerId);
  s.ap = alive ? RK.apFor(s, s.playerId).total : 0;
  // ダイアログの順番：攻められた通知 → このターンの変化 → 史実イベント
  var front = [];
  if (eraNow.name !== eraBefore.name) front.push({ type: 'era', from: eraBefore.name, to: eraNow.name, desc: eraNow.desc, years: RK.turnYears(s), year: eraNow.from });
  var hits = s.turnBattles.filter(function (b) { return b.defender === s.playerId; });
  if (hits.length || s.turnWarsOnMe.length || s.turnBetrayals.length)
    front.push({ type: 'attack', battles: hits, wars: s.turnWarsOnMe.slice(), betrayals: s.turnBetrayals.slice() });
  if (alive) { var req = RK.makeRequest(s); if (req) front.push(req); }
  if (alive) {
    s.lastSummary = RK.makeSummary(s);
    if (!s.settings || s.settings.summary !== false) front.push(s.lastSummary);
  }
  s.pending = front.concat(s.pending);
  if (alive) s.turnStart = RK.snapshot(s);
  if (!alive) {
    s.over = true;
    RK.addLog(s, 'あなたの国は滅んだ。ゲーム終了。');
  } else if (s.year >= C.endYear) {
    s.over = true;
    RK.addLog(s, '2026年になった。ゲーム終了。');
  }
};

// 兵器の維持費が、税の収入の何割か（1をこえると、国庫が減っていく）
RK.upkeepBurden = function (s, nid) {
  var inc = RK.taxIncome(s, nid);
  return inc > 0 ? RK.unitUpkeep(s, nid) / inc : (RK.unitUpkeep(s, nid) > 0 ? 9 : 0);
};
