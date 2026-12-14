// ===== 研究の任務：発見には「鍵」（本・原典・観測記録など）が要る =====
const QTYPE_BY_FIELD = [
  ['steal', 'negotiate', 'appraise', 'translate', 'library', 'ruin', 'quodl', 'scribe', 'recommend', 'patron'],
  ['translate', 'appraise', 'steal', 'rival', 'quodl', 'witness', 'cipher', 'library'],
  ['translate', 'negotiate', 'steal', 'dissect', 'herb', 'inquis', 'black', 'scribe'],
  ['observe', 'steal', 'translate', 'eclipse', 'calc', 'race', 'pilgrim', 'cipher'],
  ['observe', 'translate', 'steal', 'calc', 'cipher', 'black', 'court', 'rival'],
  ['negotiate', 'appraise', 'steal', 'witness', 'quodl', 'recommend', 'ruin', 'pilgrim'],
  ['negotiate', 'steal', 'appraise', 'patron', 'court', 'inquis', 'race', 'witness'],
  ['translate', 'appraise', 'steal', 'quodl', 'cipher', 'calc', 'rival', 'library'],
];
const QTYPE_JP = { steal: '盗み出す', negotiate: '借り受ける', translate: '原典を訳す', observe: '観測する', appraise: '真贋を見極める' };
const QTYPE_IC = { steal: '🗝', negotiate: '🤝', translate: '📜', observe: '🔭', appraise: '🔍' };
const QBOOKS = [
  ['アンセルムス『プロスロギオン』の古写本', 'アヴィセンナ『治癒の書』形而上学の巻', '偽ディオニシウス『神名論』の注釈本', 'ボエティウス『哲学の慰め』の書き込み本'],
  ['ポルピュリオス『エイサゴーゲー』の古い注解', 'アベラールの講義の覚え書き', 'ボエティウス『範疇論注解』', 'ロスケリヌスの失われた書簡集'],
  ['アヴェロエス『霊魂論大注解』', 'アリストテレス『霊魂論』のギリシア語写本', 'アウグスティヌス『三位一体論』の古写本', 'アヴィセンナ『霊魂の書』'],
  ['プトレマイオス『アルマゲスト』', 'フィロポノス『自然学注解』', 'トレド天文表', 'サクロボスコ『天球論』の注解本'],
  ['イブン・アル＝ハイサム『光学の書』', 'エウクレイデス『原論』の完全な写本', 'グロステスト『光について』の自筆本', 'ウィテロ『光学』の草稿'],
  ['アリストテレス『ニコマコス倫理学』の新訳', 'セネカ書簡集の古写本', 'アベラール『汝自身を知れ』', 'アウグスティヌス『自由意志論』の写本'],
  ['アリストテレス『政治学』のラテン語訳', 'ユスティニアヌス『学説彙纂』の写本', 'ソールズベリのヨハネス『ポリクラティクス』', 'グラティアヌス『教令集』の注解本'],
  ['アリストテレス『分析論前書』の新訳', 'ペトルス・ヒスパヌス『論理学綱要』の自筆本', 'ボエティウス『仮言三段論法について』', 'アヴィセンナ『論理学』の写本'],
];
const QOBS = { 3: ['火星の逆行の観測記録', '月の影の測定', '恒星の位置の記録', '彗星の軌道の記録'], 4: ['虹の角度の測定', 'レンズの焦点の記録', '光の屈折の実験記録', '鏡の反射角の記録'] };
const KEEPERS = ['ベネディクト会の司書ヨハネス', 'シトー会の修道院長ベルナルドゥス', '大聖堂の書庫番ゲラルドゥス', 'ドミニコ会の書庫番ライムンドゥス', '老司祭アンブロシウス', '写本収集家の騎士ゴドフロワ', '女子修道院長ヒルデガルト', '司教座の文書係オド'];
const PERSONAS = ['頑固', '信心深い', '欲深い', '虚栄心が強い', '学究肌'];
const LANG_CITY = { toledo: 'アラビア語', salamanca: 'アラビア語', montpellier: 'ヘブライ語', naples: 'ギリシア語', venice: 'ギリシア語', constantinople: 'ギリシア語' };
const OBS_CITY = ['oxford', 'paris', 'vienna', 'krakow', 'toledo', 'bologna'];
const INST = { astro: { name: 'アストロラーベ', cities: ['toledo', 'paris', 'oxford'], cost: 25 }, lens: { name: '磨いたレンズ一式', cities: ['venice', 'florence'], cost: 22 } };

const qk = (f, i) => f + '-' + i;
const vis = () => visibleCities();
function qPickCity(list, R) { const L = list.filter(id => vis().includes(id)); const away = L.filter(id => !(G.p.inTown && G.p.city === id)); const pool = away.length ? away : L.length ? L : vis(); return pool[Math.floor(R() * pool.length)]; }
function qHolders(f) { return NPCS.filter(d => active(d.id) && !N(d.id).disgraced && scholar(d.id) && d.id !== MENTOR[G.p.route]); }
function questOf(f, i, make = true) {
  const p = G.p; p.quests = p.quests || {};
  const k = qk(f, i); if (p.quests[k] || !make) return p.quests[k];
  const R = rngOf('q' + k + p.name + (G.seed || '')), types = QTYPE_BY_FIELD[f];
  let type = types[(i + Math.floor(R() * types.length)) % types.length];
  if (i === 0 && ['steal', 'inquis', 'race', 'black'].includes(type)) type = types[1];
  const q = { k, f, i, type, st: 0, cd: -1, sec: 0, notes: [], done: false, q: 0 };
  q.item = type === 'observe' ? QOBS[f][i % QOBS[f].length] : QBOOKS[f][(i + Math.floor(R() * 4)) % 4];
  if (type === 'steal') { const hs = qHolders(f), pref = hs.filter(d => d.fields.includes(f) && N(d.id).city !== p.city); const h = (pref.length ? pref : hs)[Math.floor(R() * (pref.length || hs.length || 1))]; q.npc = h ? h.id : null; if (!q.npc) q.type = 'negotiate'; }
  if (q.type === 'negotiate') { q.keeper = { name: KEEPERS[Math.floor(R() * KEEPERS.length)], persona: PERSONAS[Math.floor(R() * PERSONAS.length)], city: qPickCity(Object.keys(CITIES).filter(id => CITIES[id].buildings.some(b => ['order', 'church', 'library'].includes(b.type))), R) }; q.learned = []; }
  if (type === 'translate') { q.city = qPickCity(Object.keys(LANG_CITY), R); q.lang = LANG_CITY[q.city]; }
  if (type === 'observe') { q.inst = f === 4 ? 'lens' : 'astro'; q.instCity = qPickCity(INST[q.inst].cities, R); q.city = qPickCity(f === 4 ? Object.keys(CITIES).filter(id => CITIES[id].academy) : OBS_CITY, R); q.tod = f === 4 ? 1 : 2; if (i >= 3) q.season = ['spring', 'summer', 'autumn', 'winter'][Math.floor(R() * 4)]; }
  if (typeof QX !== 'undefined' && QX[q.type]) QX[q.type].init(q, R);
  if (type === 'appraise') { q.city = qPickCity(Object.keys(CITIES).filter(id => CITIES[id].academy || ['venice', 'florence'].includes(id)), R); }
  p.quests[k] = q;
  log(`任務：${FIELDS[f].name}「${discTitle(f, i)}」には「${q.item}」が要る。`);
  return q;
}
function questKeyOk(f, i) { const q = questOf(f, i, false); return !!(q && q.done); }
const cName = id => CITIES[id] ? CITIES[id].name : '？';
const here = id => G.p.inTown && G.p.city === id;
const coolLeft = q => q.cd > timeKey();
const SEAS_JP = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };
function waitUntil(tod) { let n = 0; while (G.tod !== tod && n++ < 4) passDays(1); render(); toast(`${TOD[tod]}になるのを待った。`); }
function qFinish(q, qual, msg, extra) {
  q.done = true; q.st = 9; q.q = clamp(qual, 0, 1); if (extra) Object.assign(q, extra);
  log(`鍵を手に入れた：「${q.item}」（出来 ${Math.round(q.q * 100)}）`);
  Q.push({ title: '鍵を手に入れた！', scene: 'scriptorium', text: `「${q.item}」を手に入れた。\n${msg}\n\nこれで「${discTitle(q.f, q.i)}」の註解が書ける（講読・論証が目盛りに届いていれば）。\n鍵の出来：${Math.round(q.q * 100)}（良いほど草稿の典拠が強くなる）` });
  if (typeof flushQ === 'function') flushQ(); render();
}
function qFail(q, msg, cool = 3) { q.cd = timeKey() + cool; q.notes.push(msg); log(`任務の失敗：${msg}`); render(); }

// 任務の段階と、いまできること
function questView(q) {
  const p = G.p, A = [], go = (city, label) => A.push({ label: label || `${cName(city)}へ向かう`, go: city });
  let steps = [], now = '';
  const cool = coolLeft(q) ? `（騒ぎが収まるまで、あと${q.cd - timeKey()}回の行動は手を出せない）` : '';
  if (q.done) return { steps: [{ t: '鍵を手に入れた', done: true }], now: `出来 ${Math.round(q.q * 100)}${q.fake ? '（あとで偽物とわかった……）' : ''}`, acts: [] };
  if (typeof QX !== 'undefined' && QX[q.type]) return QX[q.type].view(q, A, go, cool);
  if (q.type === 'steal') {
    const d = q.npc && D(q.npc), nc = d && N(q.npc).city;
    steps = [{ t: 'ありかを突き止める', done: q.st >= 1 }, { t: q.st >= 1 ? `${cName(nc)}の${d.name}の館へ` : '持ち主の町へ行く', done: false }];
    if (q.st === 0) {
      now = '誰が持っているのか、まだわからない。町の酒場で噂を集めるか、大学・図書館の目録を調べよう。';
      if (p.inTown) {
        const pr = clamp(.45 + p.stats.rhet / 160, .3, .92);
        A.push({ label: `酒場で噂を集める（2F・成功${Math.round(pr * 100)}%）`, dis: p.money < 2, fn: () => act(4, () => { p.money -= 2; if (chance(pr)) { q.st = 1; toast(`酔った学生が口を滑らせた。\n「${q.item}」は${D(q.npc).name}の書斎にあるらしい！`); log(`「${q.item}」は${D(q.npc).name}（${cName(N(q.npc).city)}）が持っている。`); } else toast('今夜は何も聞けなかった……'); render(); }) });
        if (CITIES[p.city].buildings.some(b => ['univ', 'library'].includes(b.type))) A.push({ label: '目録を丹念に調べる（確実・時間がかかる）', fn: () => act(10, () => { passDays(1); q.st = 1; toast(`目録の貸出記録に名前があった。\n「${q.item}」は${D(q.npc).name}が借りたまま返していない。`); render(); }) });
      } else now += '\n（まず町に入ろう）';
    } else {
      const sec = q.sec + Math.floor(q.i / 2);
      now = `${d.name}は${cName(nc)}にいる。館に忍び込むか、召使いを買収するか、正面から頼むか。${cool}`;
      if (!here(nc)) go(nc);
      else if (!coolLeft(q)) {
        if (G.tod !== 2) A.push({ label: '夜まで待つ（忍び込むなら夜）', fn: () => waitUntil(2) });
        else A.push({ label: `夜の館へ忍び込む（警備 ${'★'.repeat(1 + Math.min(4, sec))}）`, cls: 'green', fn: () => mgStealth({ level: sec, item: q.item, owner: d.name }, res => stealResult(q, res)) });
        const cost = 15 + q.i * 5, pr = clamp(.35 + p.stats.rhet / 200 - sec * .05, .15, .85);
        if (!q.bribed) A.push({ label: `召使いを買収する（${cost}F・成功${Math.round(pr * 100)}%）`, dis: p.money < cost, fn: () => act(5, () => { p.money -= cost; q.bribed = true; if (chance(pr)) qFinish(q, .65, '召使いが夜のうちに写本を持ち出してくれた。少し傷んでいるが……'); else { p.susp += 4; N(q.npc).aff -= 12; qFail(q, '召使いは金だけ受け取り、主人に告げ口した。（嫌疑+4・友好度-12）'); toast('買収はばれてしまった……'); } }) });
        const aff = Math.round(N(q.npc).aff);
        A.push({ label: `写させてほしいと頼む（友好度 ${aff}/60）`, dis: aff < 60, fn: () => act(10, () => { passDays(1); N(q.npc).prog[q.f] = (N(q.npc).prog[q.f] || 0) + 20; qFinish(q, .85, `${d.name}は快く写させてくれた。\nただ、こちらが何を研究しているかも知られてしまった（相手の研究も進む）。`); }) });
      }
    }
  } else if (q.type === 'negotiate') {
    const K = q.keeper;
    steps = [{ t: `${cName(K.city)}へ行く`, done: here(K.city) }, { t: `${K.name}を説き伏せる`, done: false }];
    now = `「${q.item}」は${cName(K.city)}の${K.name}が守っている。気難しい人物らしい。${q.learned.length ? `\nわかったこと：${q.learned.join('・')}` : ''}${cool}`;
    if (!here(K.city)) go(K.city);
    else if (!coolLeft(q)) {
      if (!q.gift) A.push({ label: '贈り物を用意する（12F・交渉で使える札が1枚増える）', dis: p.money < 12, fn: () => { p.money -= 12; q.gift = true; toast('上等な葡萄酒と蝋燭を用意した。'); render(); } });
      A.push({ label: `${K.name}と交渉する`, cls: 'green', fn: () => mgNegotiate({ keeper: K, item: q.item, gift: q.gift, learned: q.learned }, res => negResult(q, res)) });
    }
  } else if (q.type === 'translate') {
    steps = [{ t: `${cName(q.city)}で${q.lang}の原典を手に入れる`, done: q.st >= 1 }, { t: '原典を訳す', done: false }];
    if (q.st === 0) {
      now = `「${q.item}」のラテン語訳は誤りだらけだ。${cName(q.city)}にある${q.lang}の原典が要る。`;
      if (!here(q.city)) go(q.city);
      else { const cost = 18 + q.i * 4; A.push({ label: `原典の写本を買う（${cost}F）`, dis: p.money < cost, fn: () => act(5, () => { p.money -= cost; q.st = 1; toast(`${q.lang}の原典を手に入れた。あとは訳すだけだ。`); render(); }) }); A.push({ label: '写本商に書き写してもらう（8F・時間がかかる）', dis: p.money < 8, fn: () => act(10, () => { passDays(2); p.money -= 8; q.st = 1; toast('数日かけて写しができあがった。'); render(); }) }); }
    } else {
      now = `${q.lang}の原典は手元にある。例文から言葉の意味を推理して訳そう。${cool}`;
      if (!coolLeft(q)) {
        if (here(q.city)) A.push({ label: '翻訳者と一緒に訳す（12F・例文が多い）', dis: p.money < 12, cls: 'green', fn: () => { p.money -= 12; mgTranslate({ lang: q.lang, f: q.f, i: q.i, help: true }, res => trResult(q, res)); } });
        if (p.inTown) A.push({ label: '自分で訳す（例文が少ない）', fn: () => mgTranslate({ lang: q.lang, f: q.f, i: q.i, help: false }, res => trResult(q, res)) });
        else now += '\n（町の中で訳そう）';
      }
    }
  } else if (q.type === 'observe') {
    const I = INST[q.inst], has = (p.inst || []).includes(q.inst);
    steps = [{ t: `${I.name}を手に入れる`, done: has }, { t: `${cName(q.city)}で${q.tod === 2 ? '夜' : '昼'}に${q.f === 4 ? '実験' : '観測'}する${q.season ? `（${SEAS_JP[q.season]}）` : ''}`, done: false }];
    if (!has) { now = `${I.name}が要る。${I.cities.map(cName).join('か')}で手に入る。`; if (!I.cities.includes(p.city) || !p.inTown) go(q.instCity, `${cName(q.instCity)}へ向かう（${I.name}）`); else A.push({ label: `${I.name}を買う（${I.cost}F）`, dis: p.money < I.cost, fn: () => { p.money -= I.cost; p.inst = (p.inst || []).concat([q.inst]); toast(`${I.name}を手に入れた。`); render(); } }); }
    else {
      now = `${cName(q.city)}は${q.f === 4 ? '日の光がよく入る講堂がある' : '空が開けた塔がある'}。${q.season ? `${SEAS_JP[q.season]}の` : ''}${q.tod === 2 ? '夜' : '昼'}に${q.f === 4 ? '実験' : '観測'}しよう。${cool}`;
      if (!here(q.city)) go(q.city);
      else if (q.season && seasonOf() !== q.season) now += `\nいまは${SEAS_JP[seasonOf()]}。${SEAS_JP[q.season]}を待とう（ほかの研究を進めながら）。`;
      else if (!coolLeft(q)) { if (G.tod !== q.tod) A.push({ label: `${TOD[q.tod]}まで待つ`, fn: () => waitUntil(q.tod) }); else A.push({ label: q.f === 4 ? '光の実験をする' : '星を観測する', cls: 'green', fn: () => (q.f === 4 ? mgMirror : mgStars)({ i: q.i }, res => obsResult(q, res)) }); }
    }
  } else if (q.type === 'appraise') {
    steps = [{ t: `${cName(q.city)}の写本商へ`, done: here(q.city) }, { t: '本物を見極めて買う', done: false }];
    now = `${cName(q.city)}の写本商が「${q.item}」を3冊持っているという。だが本物は1冊だけ。偽物をつかまされるな。${cool}`;
    if (!here(q.city)) go(q.city);
    else if (!coolLeft(q)) A.push({ label: '写本商の品を見る', cls: 'green', fn: () => mgAppraise({ item: q.item, i: q.i, price: 14 + q.i * 3 }, res => apResult(q, res)) });
  }
  return { steps, now, acts: A };
}
// ---- 結果 ----
function stealResult(q, r) {
  const p = G.p, d = D(q.npc);
  if (r.ok) act(5, () => { stat('obs', .6); qFinish(q, r.q, r.seen ? '危なかったが、写本を抱えて館を抜け出した。' : '誰にも気づかれずに写本を持ち出した。見事だ。'); if (r.seen) { p.susp += 2; N(q.npc).aff -= 8; } });
  else if (r.how === 'leave') act(5, () => { q.cd = timeKey() + 1; toast('今夜は何も取らずに引き上げた。'); render(); });
  else act(5, () => { q.sec++; if (r.how === 'talk') { N(q.npc).aff -= 15; qFail(q, `${d.name}に見つかったが、言い訳で切り抜けた。（友好度-15・警備が厳しくなった）`); } else if (r.how === 'run') { p.susp += 3; qFail(q, '見張りに追われたが、闇に紛れて逃げ切った。（嫌疑+3・警備が厳しくなった）'); } else { p.susp += 10; p.fame = Math.max(0, p.fame - 6); N(q.npc).aff -= 30; p.health -= 8; qFail(q, `捕まって${d.name}の前に突き出された。（嫌疑+10・名声-6・友好度-30・健康-8）`, 6); } toast(q.notes[q.notes.length - 1]); });
}
function negResult(q, r) {
  (r.learned || []).forEach(x => { if (!q.learned.includes(x)) q.learned.push(x); });
  if (r.gift) q.gift = false;
  if (r.ok) act(5, () => { stat('rhet', .6); qFinish(q, r.q, `${q.keeper.name}はついに折れ、写本を貸してくれた。`); });
  else act(5, () => qFail(q, `${q.keeper.name}は首を縦に振らなかった。日を改めよう。`));
}
function trResult(q, r) {
  if (r.ok) act(10, () => { stat('auth', .8); qFinish(q, r.q, r.q >= .9 ? '一語一語、正確に訳しきった。誤訳だらけのラテン語版とはまるで違う！' : 'だいたい訳せた。ところどころ怪しいが、要点はつかめた。'); });
  else act(10, () => qFail(q, '訳がちぐはぐで意味が通らない。辞書を引き直そう。', 2));
}
function obsResult(q, r) {
  if (r.ok) act(5, () => { stat('obs', 1); qFinish(q, r.q, r.q >= .85 ? '正確な記録がとれた。古い書物の数値とずれている！' : 'まずまずの記録がとれた。'); });
  else act(5, () => qFail(q, q.f === 4 ? '光がうまく届かなかった。' : '雲が出てきて観測できなかった。', 2));
}
function apResult(q, r) {
  const p = G.p;
  if (r.cancel) return;
  act(5, () => { p.money -= r.paid; if (r.genuine) { stat('auth', .6); qFinish(q, r.q, `本物を見抜いた。${r.paid}フローリンで買った。`); } else { stat('auth', .3); qFinish(q, .2, `${r.paid}フローリンで買った。……だが、あとで偽物だとわかった。典拠としては心もとない。`, { fake: true }); } });
}

// ---------- 註解に鍵を求める ----------
const _doComm0 = doCommentatio;
doCommentatio = function () {
  const p = G.p, f = p.field, r = p.research[f], n = need(f, r.found);
  if (!blockMsg(f) && r.g1 >= n.a && r.g2 >= n.b && !questKeyOk(f, r.found)) {
    const q = questOf(f, r.found);
    return showModal({ title: '鍵が足りない', text: `註解をまとめるには、「${q.item}」が要る。\n\n任務：${QTYPE_IC[q.type]} ${QTYPE_JP[q.type]}\n${questView(q).now}`, choices: [{ label: '任務を見る', cls: 'green', fn: () => { UI.panel = 'quests'; render(); } }, { label: '閉じる', cls: 'gray' }] });
  }
  return _doComm0();
};
// 鍵の出来を草稿に生かす
const _commWrite0 = commWrite;
commWrite = function (grade, notes) {
  const p = G.p, f = p.field, i = p.research[f].found, q = questOf(f, i, false);
  _commWrite0(grade, notes);
  const d = p.drafts && p.drafts[dkey(f, i)];
  if (q && q.done && d && !d.keyed) { d.keyed = true; d.src = clamp(d.src + Math.round(q.q * 18) - (q.fake ? 15 : 0), 0, 100); d.lg = clamp(d.lg + Math.round(q.q * 6), 0, 100); }
};

// ---------- 任務の画面 ----------
function questsHTML() {
  const p = G.p, list = [];
  FIELDS.forEach((F, f) => { const r = p.research[f]; if (!r || fieldDone(f)) return; if (f === p.field || (p.quests && p.quests[qk(f, r.found)])) list.push(questOf(f, r.found)); });
  const done = Object.values(p.quests || {}).filter(q => q.done);
  const card = q => {
    const v = questView(q), F = FIELDS[q.f], r = p.research[q.f], n = need(q.f, q.i), gauge = `講読 ${Math.round(r.g1)}/${n.a}・論証 ${Math.round(r.g2)}/${n.b}`;
    return `<div class="qc ${q.done ? 'done' : ''} ${q.f === p.field ? 'cur' : ''}"><div class="qh"><span class="qi">${QTYPE_IC[q.type]}</span><div><small>${F.icon} ${F.name}　テーマ${q.i + 1}『${discTitle(q.f, q.i)}』</small><b>「${q.item}」を${QTYPE_JP[q.type]}</b></div><span class="qg">${gauge}</span></div>
      <ol class="qs">${v.steps.map(s => `<li class="${s.done ? 'ok' : ''}">${s.done ? '✓ ' : ''}${s.t}</li>`).join('')}</ol>
      <div class="qn">${v.now.replace(/\n/g, '<br>')}</div>
      ${q.notes.length ? `<div class="qnote">これまで：${q.notes.slice(-2).join(' ／ ')}</div>` : ''}
      <div class="qa">${v.acts.map((a, j) => `<button class="btn sm ${a.cls || ''}" data-qa="${q.k}|${j}" ${a.dis ? 'disabled' : ''}>${a.label}</button>`).join('')}</div></div>`;
  };
  return `<div class="qwrap"><div class="qintro">発見には「鍵」が要る ― 失われた写本、異国の原典、正確な観測記録……。手に入れる道は一つではない。</div>
    ${list.map(card).join('') || '<div class="dim">いまの任務はない。</div>'}
    ${done.length ? `<div class="qdone"><b>手に入れた鍵</b>${done.map(q => `<span>${QTYPE_IC[q.type]} 「${q.item}」<i>出来${Math.round(q.q * 100)}${q.fake ? '・偽物' : ''}</i></span>`).join('')}</div>` : ''}</div>`;
}
function questAct(k, j) {
  const q = G.p.quests[k], a = questView(q).acts[j]; if (!a || a.dis) return;
  if (a.go) { UI.panel = null; render(); return travelTo(a.go); }
  a.fn(); render();
}
// 画面に組み込む
(() => {
  const _rp = renderPanel;
  renderPanel = function () {
    if (UI.panel === 'quests' && !UI.building) {
      const el = $('#panel'); el.classList.remove('hidden');
      el.innerHTML = `<div class="winwrap"><div class="win quests"><div class="whead">${ICO('map')}<span>研究の任務</span><button class="x" onclick="closePanel()">×</button></div><div class="wbody">${questsHTML()}</div></div></div>`;
      el.querySelectorAll('[data-qa]').forEach(b => b.onclick = () => { const [k, j] = b.dataset.qa.split('|'); questAct(k, +j); });
      return;
    }
    _rp();
  };
  const _hud = renderHUD;
  renderHUD = function () {
    _hud();
    const col = document.querySelector('#hud .leftcol'); if (!col || col.querySelector('[data-act="panel:quests"]')) return;
    const b = document.createElement('button'); b.className = 'lc' + (UI.panel === 'quests' ? ' on' : ''); b.dataset.act = 'panel:quests';
    const pend = (G.p.jobs || []).some(q => !q.seen);
    b.innerHTML = `${ICO('map')}<span>任務</span><kbd>Q</kbd>${pend ? '<i class="qdot"></i>' : ''}`; col.appendChild(b);
  };
  const _hk = onHotkey;
  onHotkey = function (k) { if (k === 'q' && G && !G.over && $('#modal').classList.contains('hidden') && $('#title').classList.contains('hidden')) return togglePanel('quests'); return _hk(k); };
})();
// 研究室の「註解を書く」に鍵のことを出す
function keyLine(f) { const r = G.p.research[f]; if (fieldDone(f)) return ''; const q = questOf(f, r.found); return q.done ? `<div class="rkey ok">🗝 鍵「${q.item}」あり</div>` : `<div class="rkey" onclick="UI.panel='quests';render()">🗝 鍵がまだない：「${q.item}」を${QTYPE_JP[q.type]} ▶ 任務</div>`; }
