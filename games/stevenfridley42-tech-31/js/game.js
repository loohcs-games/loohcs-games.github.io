// ===== 理性と信仰：ゲーム本体 =====
const $ = s => document.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const chance = p => Math.random() < p;
const pick = a => a[Math.floor(Math.random() * a.length)];
const NPCDEF = Object.fromEntries(NPCS.map(n => [n.id, n]));
const SAVE_KEY = 'ratio_fides_save_v1';

let G = null;
const UI = { panel: null, building: null, selNpc: null, pfilter: 'here', wasBuilding: false };
const Q = [];

// ---------- 画面スケール ----------
function fit() {
  const s = Math.min(innerWidth / 1280, innerHeight / 800);
  const st = $('#stage');
  st.style.left = ((innerWidth - 1280 * s) / 2) + 'px';
  st.style.top = ((innerHeight - 800 * s) / 2) + 'px';
  st.style.transform = `scale(${s})`;
}
addEventListener('resize', fit);

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2400);
}

// ---------- 状態 ----------
function newGame(route, name, order, tutorial, cc) {
  cc = cc || { origin: null, traits: [], alloc: {}, portrait: null };
  const st = { logic: 30, auth: 30, obs: 25, rhet: 30, faith: 30 };
  let church = 20;
  if (route === 'harmony') { st.auth += 10; st.logic += 5; church = 30; }
  if (route === 'separate') { st.logic += 10; st.obs += 10; church = 0; }
  if (route === 'church') { st.faith += 20; st.auth += 10; church = 50; }
  const o = ORDERS[order];
  for (const k in o.stats) st[k] += o.stats[k];
  church += o.church;
  const og = cc.origin ? ORIGINS[cc.origin] : null;
  if (og) for (const k in og.stat) st[k] += og.stat[k];
  for (const k in cc.alloc) st[k] += cc.alloc[k];
  let money0 = 0, health0 = 100, aff0 = 0;
  cc.traits.forEach(t => { const T = TRAITS[t]; for (const k in (T.stat || {})) st[k] += T.stat[k]; church += T.church || 0; money0 += T.money || 0; health0 += T.health || 0; aff0 += T.aff || 0; });
  if (og) money0 += og.money || 0;
  const p = {
    name, route, order, age: 28, city: og ? og.city : route === 'church' ? 'avignon' : route === 'separate' ? 'oxford' : 'paris',
    money: 80 + (o.money || 0) + money0, fame: 10, church, susp: 0, health: health0, stats: st, traits: cc.traits, origin: cc.origin, portrait: cc.portrait,
    items: [], guards: [], lawyer: false, patron: null, secrets: 0, rank: 0, merit: 0, excom: false,
    research: FIELDS.map(() => ({ g1: 0, g2: 0, q: 0, found: 0, pub: [0, 0, 0, 0, 0, 0, 0, 0] })), equip: [], equipOn: true,
    influence: {}, printed: 0, field: 0, cd: {}, inTown: true, lon: 0, lat: 0,
  };
  p.lon = CITIES[p.city].lon; p.lat = CITIES[p.city].lat;
  const compat = {
    harmony: { church: 50, harmony: 62, separate: 38, reform: 35, secular: 45, knight: 45 },
    separate: { church: 25, harmony: 40, separate: 62, reform: 50, secular: 50, knight: 40 },
    church: { church: 62, harmony: 50, separate: 25, reform: 15, secular: 42, knight: 55 },
  }[route];
  const franc = ['ockham', 'bacon', 'scotus', 'bonaventure'];
  const dom = ['thomas', 'albert', 'eckhart', 'gui', 'tetzel', 'torquemada'];
  const npcs = {};
  NPCS.forEach(d => {
    let aff = compat[d.stance] + ri(-6, 6);
    if (order === 'franciscan' && franc.includes(d.id)) aff += 10;
    if (order === 'dominican' && dom.includes(d.id)) aff += 10;
    if (og && og.cities.includes(d.city)) aff += 8;
    aff += aff0;
    npcs[d.id] = { id: d.id, aff: clamp(aff, 0, 100), city: d.city, alive: true, disgraced: false,
      prog: FIELDS.map(() => ri(0, 60)), disc: FIELDS.map(() => 0), weak: false, hasDirt: false, bound: 0, cowed: 0, announced: !d.join };
  });
  const reason = {}; for (const id in CITIES) reason[id] = CITIES[id].reason;
  G = { p, npcs, day: 60, slot: 8, wk: 1, pub: FIELDS.map(() => [null, null, null, null, null, null, null, null]), reason, log: [], flags: {}, reform: 5, over: false, popeId: 'pope' };
  G.tut = tutorial ? { step: 0, lectio: false } : null;
  UI.panel = null; UI.building = null; UI.selNpc = null;
  $('#title').innerHTML = ''; $('#title').classList.add('hidden');
  ENG.towns = {}; ENG.mode = 'world'; ENG.town = null;
  log(`${name}（${ROUTES[route].name}・${o.name}）、${CITIES[p.city].name}にて学究の道を歩み始める。`);
  render();
  const intro = route === 'church'
    ? `時は${START_YEAR}年。ヨーロッパの魂は教会の手の中にある。\nだが大学では、異教徒アリストテレスの理性を掲げる者たちが、信仰を脅かし始めている。\n\nあなたは一介の修道士として、アヴィニョンの教皇庁に身を置いた。\n説教で人々の信仰を守り、異端を審問し、位階を昇り――いつか聖ペトロの座へ。\n\n※この世界では、12世紀から16世紀の人物たちが時代を越えて同じ舞台に集う「もしも」の中世です。`
    : `時は${START_YEAR}年。ヨーロッパの思想は教会が支配し、異端と見なされた者は火刑に処される時代。\nそれでも大学では、アラビアから伝わったアリストテレスの書が若き学者たちの心を燃やしている。\n\nあなたは${CITIES[p.city].name}で、学者としての第一歩を踏み出した。\n${route === 'harmony' ? '哲学を「神学の侍女」として磨き上げ、教会があなたの理性なしには立てなくなる日まで――。' : '信仰と理性を切り離し、自由な理性の領域を切り開く。教会に命を狙われる覚悟はあるか。'}\n\n※この世界では、12世紀から16世紀の人物たちが時代を越えて同じ舞台に集う「もしも」の中世です。`;
  showModal({ title: '序章', scene: 'title', text: intro, choices: [{ label: '旅を始める', fn: () => { if (G.tut) tutShow(); } }] });
}

function monthIdx() { return Math.floor(G.day / 30); }
function yearIdx() { return Math.floor(monthIdx() / 12); }
function dateStr() { const m = monthIdx(); return `${START_YEAR + Math.floor(m / 12)}年 ${m % 12 + 1}月 第${weekIdx() + 1}週・${TOD[todIdx()]}`; }
function todIdx() { return (G && G.tod) || 0; }
function timeKey() { return (G.slot || 0) * 3 + todIdx(); }
// 1回行動すると 朝→昼→夜→次の週の朝
function tickTod() { G.tod = todIdx() + 1; if (G.tod >= 3) { G.tod = 0; passSlots(1); } }
function weekIdx() { return (G.slot || 0) % 4; }
const TOD = ['朝', '昼', '夜'];
function daysToSlots(d) { return 1; }
function durLabel(d) { return G ? `→${todIdx() === 2 ? '翌週朝' : TOD[todIdx() + 1]}` : ''; }
function N(id) { return G.npcs[id]; }
function D(id) { return NPCDEF[id]; }
function joined(id) { const d = D(id); return !d.join || yearIdx() >= d.join; }
function active(id) { const n = N(id); return n.alive && joined(id); }
function scholar(id) { return D(id).fields.length > 0 && ['church', 'harmony', 'separate', 'reform', 'secular'].includes(D(id).stance) && !D(id).patron; }
function slant() { return G.p.route === 'separate' ? 's' : 'h'; }
function isCleric() { return G.p.route === 'church'; }
function globalReason() { const v = Object.entries(G.reason).filter(([id]) => !CITIES[id].minYear || yearIdx() >= CITIES[id].minYear).map(e => e[1]); return v.reduce((a, b) => a + b, 0) / v.length; }
function guardPower() { return G.p.guards.reduce((a, g) => a + GUARDS[g].power, 0); }
function guardCost() { return G.p.guards.reduce((a, g) => a + GUARDS[g].cost, 0) + (G.p.lawyer ? 4 : 0) + (G.p.pupil ? 3 : 0); }
function totalFound() { return G.p.research.reduce((a, r) => a + r.found, 0); }
function totalPub() { return G.p.research.reduce((a, r) => a + r.pub.filter(x => x === 2).length, 0); }
function discTitle(f, i, sl) { return FIELDS[f][sl || slant()][i][0]; }
function log(t) { G.log.unshift({ d: G ? dateStr() : '', t }); if (G.log.length > 300) G.log.pop(); }
function addReason(city, v) { G.reason[city] = clamp(G.reason[city] + v, 0, 100); }
function addAll(v) { for (const id in G.reason) addReason(id, v); }
function stat(k, v) { G.p.stats[k] = clamp(G.p.stats[k] + v, 0, 100); }
function cityHere(id) { return G.p.inTown && active(id) && N(id).city === G.p.city; }

// map.js 用
const _unusedGameView = { get p() { return G.p; }, yearIdx, cityReason: id => G.reason[id], cityFlags: id => {
  let s = ''; if (G.flags['inq_' + id]) s += ' ⚔'; if (G.p.patron && PATRONS[G.p.patron].city === id) s += ' ♜'; return s; } };

// ---------- 時間 ----------
function passDays(days) { tickTod(); }
function passSlots(n) {
  for (let i = 0; i < n; i++) {
    G.slot = (G.slot || 0) + 1; G.day = G.slot * 7.5;
    if (typeof pupilWeek === 'function') pupilWeek();
    if (G.slot % 4 === 0) monthTick();
    if (G.over) break;
  }
}
function advance(days) {
  passDays(days);
  render();
  if (ENG.town) refreshTownNpcs();
  flushQ();
}

function monthTick() {
  const p = G.p, y = yearIdx(), m = monthIdx() % 12;
  // 登場
  NPCS.forEach(d => { const n = N(d.id); if (!n.announced && joined(d.id)) { n.announced = true; log(`${d.name}が歴史の舞台に現れた（${CITIES[n.city].name}）。`); } });
  // NPC研究
  NPCS.forEach(d => {
    const n = N(d.id);
    if (!active(d.id) || n.disgraced || !d.fields.length) return;
    d.fields.forEach(f => {
      n.prog[f] += d.ab / 100 * rnd(0.5, 2.1) * .8;
      if (n.prog[f] >= 100 && n.disc[f] < TOPN) {
        n.prog[f] = 0; const i = n.disc[f]++;
        const sl = ['separate', 'reform'].includes(d.stance) ? 's' : 'h';
        if (!G.pub[f][i]) {
          G.pub[f][i] = d.id;
          log(`${d.name}が論文『${FIELDS[f][sl][i][0]}』を発表した。`); if (typeof talkRivalPub === 'function') talkRivalPub(d.id, f, i, sl);
          if (p.research[f].pub[i] === 1) Q.push({ title: '先を越された！', scene: 'scriptorium', npc: d.id, text: `${d.name}が「${FIELDS[f].name}」の論文『${FIELDS[f][sl][i][0]}』を先に発表した。\n\nあなたの未発表の同じ発見は、もはや新しさを失った。（提出しても名声は大きく下がる）` });
        }
        addReason(n.city, sl === 's' ? 2 : d.stance === 'church' ? -1 : 1);
      }
    });
  });
  // 収支
  let inc = 0;
  if (p.patron) inc += PATRONS[p.patron].pension;
  if (isCleric()) inc += RANK_INCOME[p.rank];
  const cost = guardCost();
  p.money += inc - cost;
  if (p.money < 0) {
    if (p.guards.length) { const g = p.guards.pop(); Q.push({ title: '給金未払い', text: `給金が払えず、${GUARDS[g].name}が去っていった。` }); }
    if (p.lawyer && p.money < 0) { p.lawyer = false; log('弁護人との契約が切れた。'); }
    p.money = Math.max(p.money, 0);
  }
  // 嫌疑・健康・年齢
  p.susp = clamp(p.susp - (p.patron ? 2 : 1), 0, 100);
  p.health = clamp(p.health + 3, 0, 100);
  NPCS.forEach(d => { const n = N(d.id); if (n.bound > 0 && chance(0.05)) n.bound--; if (n.cowed > 0) n.cowed--; });
  if (m === 0) {
    p.age++;
    if (p.age > 58 && chance((p.age - 58) * 0.04)) { const dmg = ri(10, 35); p.health -= dmg; Q.push({ title: '病', text: `老いた体を病が襲った。（健康 -${dmg}）` }); }
  }
  // 改革の機運
  const gr = globalReason();
  G.reform = clamp(G.reform + (gr - 45) / 25 + (G.flags.indulgence ? 0.25 : 0) + (G.flags.printing ? 0.15 : 0), 0, 100);

  // 歴史イベント
  historyEvents(y, m);

  // 危険
  if (!isCleric()) {
    if (p.church <= -70 && !p.excom) {
      p.excom = true;
      Q.push({ title: '破門', scene: 'excom', npc: G.popeId, text: `教皇はあなたを破門に処した。\n\n「この者と交わる者は、同じく教会の外に置かれるであろう」\n\nもはや教会側の人物はあなたに票を投じず、ドイツ騎士団も仕えない。だが、教会を恐れぬ者たちの間では、あなたの名はむしろ高まった。（名声+20）` });
      p.fame += 20;
    }
    if (p.susp >= 70 && chance(0.22)) Q.push({ special: 'trial' });
    else if (p.church <= -35 && chance(0.06 + (-p.church - 35) / 250)) Q.push({ special: 'assassin' });
  } else {
    if (p.secrets >= 3 && chance(0.06)) Q.push({ special: 'scandal' });
    if (p.rank >= 2 && gr > 55 && chance(0.05)) Q.push({ special: 'mob' });
  }
  // NPCからの働きかけ
  if (chance(0.45)) npcAction();
  // 庇護者の報酬・リスク
  if (p.health <= 0) return gameOver('death');
  // 勝敗
  checkEnd();
  autosave();
}

// ---------- 歴史イベント ----------
function once(key) { if (G.flags[key]) return false; G.flags[key] = true; return true; }
function historyEvents(y, m) {
  const p = G.p;
  if (y >= 1 && m === 9 && once('templar')) {
    const had = p.guards.filter(g => g === 'templar').length;
    p.guards = p.guards.filter(g => g !== 'templar');
    G.flags.templarFall = true;
    const ev = { title: 'テンプル騎士団の一斉逮捕', scene: 'templars', npc: 'molay', text: `フランス王フィリップ4世の命により、テンプル騎士団の団員が一斉に逮捕された。異端・冒涜の罪を着せられ、総長ジャック・ド・モレーも牢に繋がれている。${had ? '\n\nあなたが雇っていたテンプル騎士たちも連行された。' : ''}` };
    if (N('molay').aff >= 55 && !isCleric()) ev.choices = [
      { label: '密かに総長の救出に動く（教会-15・フランス王-25）', fn: () => { G.flags.molaySaved = true; p.church -= 15; N('philip').aff -= 25; N('molay').aff = 100; N('molay').city = 'munich'; p.money += 120; log('ド・モレーを救出し、ミュンヘンへ逃がした。騎士団の隠し財産の一部を託された。'); showModal({ title: '救出', scene: 'templars', npc: 'molay', text: '「この恩は忘れぬ。騎士団の残党はあなたのために剣を振るおう」\n\n騎士団の隠し財産の一部（120フローリン）を託された。ミュンヘンでテンプル騎士の残党を雇えるようになった。', choices: [{ label: '閉じる' }] }); } },
      { label: '関わらない', fn: () => { } }];
    if (isCleric()) ev.choices = [
      { label: '騎士団の断罪に協力する（功績+20・教会+10）', fn: () => { p.merit += 20; p.church += 10; N('molay').aff = 0; } },
      { label: '静観する', fn: () => { } }];
    Q.push(ev);
  }
  if (y >= 3 && m === 2 && once('molayDeath') && !G.flags.molaySaved) { N('molay').alive = false; log('ジャック・ド・モレー、パリのシテ島で火刑に処される。'); }
  if (y >= 2 && m === 4 && once('poverty')) {
    const ev = { title: '清貧論争', scene: 'papes', npc: 'pope', text: '「キリストと使徒たちは何も所有しなかったか？」\n\nフランシスコ会が掲げるこの問いを、教皇ヨハネス22世は異端と断じた。教会の富を否定する思想は、教皇庁の根幹を揺るがすからだ。学者たちは態度を迫られている。' };
    ev.choices = [
      { label: '教皇を支持する（教会+10・オッカム-15）', fn: () => { p.church += 10; N('ockham').aff -= 15; N('pope').aff += 8; if (isCleric()) p.merit += 15; } },
      { label: 'フランシスコ会の清貧を支持する（教会-12・嫌疑+10・オッカム+15）', fn: () => { p.church -= 12; p.susp += 10; N('ockham').aff += 15; N('marsilius').aff += 8; if (isCleric()) p.merit -= 10; } },
      { label: '沈黙を守る', fn: () => { } }];
    Q.push(ev);
  }
  if (y >= 4 && m === 6 && once('ockhamFlee')) {
    N('ockham').city = 'munich'; N('marsilius').city = 'munich';
    Q.push({ title: '皇帝のもとへの亡命', scene: 'alterhof', npc: 'ockham', text: 'アヴィニョンで審問を受けていたオッカムは、フランシスコ会総長とともに夜陰に紛れて脱出し、皇帝ルートヴィヒ4世のもとへ逃れた。マルシリウスもミュンヘンに身を寄せている。\n\n伝説によれば、オッカムは皇帝にこう言ったという――「剣で私を守りたまえ、私はペンであなたを守ろう」\n\nミュンヘンの皇帝宮廷は、教皇に追われる者たちの避難所となった。' });
  }
  if (y >= 6 && m === 3 && once('condemn')) {
    const sPubs = G.p.route === 'separate' ? totalPub() : 0;
    addReason('paris', -8);
    N('siger').disgraced = true; N('siger').city = 'rome';
    const ev = { title: 'パリ司教の断罪令', scene: 'condemn', npc: 'tempier', text: `パリ司教タンピエは、アリストテレスとアヴェロエスに由来する219の命題を断罪した。「世界は永遠である」「知性は全人類に一つである」「哲学者だけが賢者である」――これらを教える者は破門される。\n\nシゲルスは教職を追われ、イタリアへ去った。パリの理性度が下がった。` };
    if (sPubs) { p.susp += sPubs * 5; ev.text += `\n\nあなたの発表した論文も断罪の対象と見なされた。（嫌疑+${sPubs * 5}）`; }
    if (isCleric()) { ev.choices = [{ label: '断罪令の起草に協力する（功績+20・パリ理性-4）', fn: () => { p.merit += 20; addReason('paris', -4); N('tempier').aff += 15; } }, { label: '見守る' }]; }
    Q.push(ev);
  }
  if (y >= 9 && m === 5 && once('plague')) {
    const dmg = ri(10, 45); p.health -= dmg;
    const pool = NPCS.filter(d => active(d.id) && !['luther', 'pope', 'ludwig', 'frederick', 'gutenberg', 'hus'].includes(d.id) && !d.patron).map(d => d.id);
    const dead = []; for (let i = 0; i < 3 && pool.length; i++) { const id = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; N(id).alive = false; dead.push(D(id).name); }
    addAll(5); G.reform += 10;
    Q.push({ title: '黒死病', scene: 'plague', text: `東方から来た疫病がヨーロッパを覆った。人口の三分の一が死に、祈りも聖遺物も人々を救わなかった。\n\n亡くなった人物：${dead.join('、') || 'なし'}\nあなた自身も病に倒れた（健康 -${dmg}）。\n\n「神はなぜ救わないのか」――教会への疑いが広がり、全都市の理性度が上がった。` });
  }
  if (y >= 11 && m === 8 && once('schism')) {
    addAll(3); G.reform += 10;
    const ev = { title: '教会大分裂', scene: 'schism', text: 'ローマとアヴィニョンに二人の教皇が並び立ち、互いに相手を破門した。どちらが本物の聖ペトロの後継者なのか――キリスト教世界は二つに割れ、教会の権威は大きく傷ついた。' };
    if (isCleric()) ev.choices = [
      { label: 'アヴィニョンの教皇を支持する（功績+10）', fn: () => { p.merit += 10; } },
      { label: '公会議による解決を唱える（功績+20・ダイイ/ジェルソン+15・教皇-10）', fn: () => { p.merit += 20; N('ailly').aff += 15; N('gerson').aff += 15; N(G.popeId).aff -= 10; } }];
    Q.push(ev);
  }
  if (y >= 12 && m === 0 && once('luther')) {
    Q.push({ title: 'ヴィッテンベルクの修道士', scene: 'wittenberg', npc: 'luther', text: 'ザクセンの小さな大学町ヴィッテンベルクに、雷雨の中で修道誓願を立てたという若いアウグスティノ会士が神学教授として着任した。\n\n名はマルティン・ルター。「人はいかにして神の前に義とされるのか」――彼の苦悩は、やがて世界を揺るがすことになる。\n\n地図にヴィッテンベルクが現れた。' + (G.p.route === 'separate' ? '\n\n【ルターとの友好度を90まで高めれば、宗教改革を進言できる】' : '') });
  }
  if (y >= 14 && m === 3 && once('printing')) {
    G.flags.printing = true;
    Q.push({ title: '活版印刷術', scene: 'gutenbergBible', npc: 'gutenberg', text: 'マインツの金細工師グーテンベルクが、金属活字による印刷術を完成させた。修道士が何年もかけて写した本が、数週間で何百部も刷り上がる。\n\nマインツの印刷工房で、論文を大量に刷って全ヨーロッパに広められるようになった。' });
  }
  if (G.popeId && y >= 14 && (y - 14) % 6 === 0 && m === 10 && once('popeDeath' + y)) {
    N(G.popeId).alive = false;
    const ev = { title: '教皇の崩御', scene: 'oldpeter', npc: G.popeId, text: `${D(G.popeId).name}が世を去った。枢機卿団はコンクラーヴェ（教皇選挙）に入る。` };
    if (isCleric() && p.rank >= 4) { ev.text += '\n\n枢機卿であるあなたにも、聖ペトロの座に就く機会がある！'; ev.choices = [{ label: 'コンクラーヴェに臨む', fn: conclave }]; }
    else { const np = nextPope(); ev.text += `\n\n${D(np).name}が新教皇に選ばれた。`; setPope(np); }
    Q.push(ev);
  }
  if (y >= 15 && m === 2 && once('indulgence')) {
    G.flags.indulgence = true; G.reform += 10;
    Q.push({ title: '贖宥状の大販売', scene: 'oldpeter', npc: 'tetzel', text: '聖ピエトロ大聖堂の再建資金のため、ドミニコ会士テッツェルが贖宥状を売り歩いている。\n\n「箱の中で金貨が鳴れば、魂は煉獄から飛び出す！」\n\n人々は争って買い求めるが、心ある者たちは眉をひそめている。改革の機運が高まり始めた。' });
  }
  if (y >= 17 && m === 6 && once('constance')) {
    const hus = N('hus');
    if (hus.alive && !hus.disgraced) {
      const ev = { title: 'コンスタンツ公会議', scene: 'husCouncil', npc: 'hus', text: 'ヤン・フスが皇帝の安全通行証を携えてコンスタンツ公会議に出頭した。だが公会議は彼を捕らえ、説の撤回を迫っている。拒めば火刑だ。' };
      if (!isCleric()) ev.choices = [
        { label: `フスを擁護する（教会-20・嫌疑+15・フス+30）`, fn: () => { p.church -= 20; p.susp += 15; hus.aff = clamp(hus.aff + 30, 0, 100); if (chance(0.35 + p.fame / 2000)) { hus.city = 'prague'; G.reform += 10; showModal({ title: 'フス救出', scene: 'bethlehem', npc: 'hus', text: 'あなたの奔走でフスは処刑を免れ、プラハに戻った。ボヘミアの民衆は熱狂している。（改革の機運+10）', choices: [{ label: '閉じる' }] }); } else { hus.alive = false; G.reform += 15; addReason('prague', 12); showModal({ title: '火刑', scene: 'husStake', npc: 'hus', text: 'あなたの努力もむなしく、フスは火刑に処された。「真理は勝つ」――彼の最期の言葉はボヘミア中に広まった。（改革の機運+15）', choices: [{ label: '閉じる' }] }); } } },
        { label: '関わらない', fn: () => { hus.alive = false; G.reform += 15; addReason('prague', 12); log('ヤン・フス、コンスタンツで火刑に処される。'); } }];
      else ev.choices = [
        { label: '撤回なき者は火刑に（功績+25・改革の機運+15）', fn: () => { hus.alive = false; p.merit += 25; G.reform += 15; addReason('prague', 12); log('ヤン・フス、コンスタンツで火刑に処される。'); } },
        { label: '安全通行証を守り、帰国させる（功績-10・改革の機運-5）', fn: () => { p.merit -= 10; G.reform -= 5; hus.aff += 30; } }];
      Q.push(ev);
    }
  }
  if (y >= 20 && m === 9 && once('theses')) {
    const L = N('luther');
    if (L.alive && !L.disgraced) {
      G.reform += 20;
      Q.push({ title: '95か条の論題', scene: 'theses', npc: 'luther', text: 'ルターがヴィッテンベルク城教会の扉に「95か条の論題」を掲げた。贖宥状の効力を真っ向から否定するその文書は、印刷されてわずか二週間でドイツ中に広まった。（改革の機運+20）' + (isCleric() ? '\n\nこのまま放置すれば宗教改革が起きる。ルターを異端審問にかけるか、改革の機運を抑えねばならない。' : '') });
    }
  }
}

function nextPope() { return ['fournier', 'cusa', 'ailly', 'bonaventure'].find(id => active(id) && id !== G.popeId) || 'fournier'; }
function setPope(id) { G.popeId = id; N(id).city = 'avignon'; N(id).alive = true; log(`${D(id).name}が教皇に即位した。`); }
function conclave() {
  const p = G.p;
  const cards = ['fournier', 'cusa', 'ailly', 'bonaventure'].filter(active);
  let votes = 0; const lines = [];
  cards.forEach(id => { const yes = N(id).aff + p.merit / 20 + rnd(-20, 20) > 60; if (yes) votes++; lines.push(`${D(id).name}：${yes ? '賛成' : '反対'}`); });
  const extra = ri(2, 6) + Math.floor(p.merit / 120) + Math.floor(p.money / 150);
  const total = votes * 3 + extra; const win = total >= 12;
  const np = nextPope();
  if (win) { p.rank = 5; G.popeId = null; log('あなたは教皇に選出された！'); }
  else setPope(np);
  showModal({ title: 'コンクラーヴェ', scene: 'oldpeter', text: `主要な枢機卿たちの投票：\n${lines.join('\n')}\nその他の枢機卿の支持：${extra}票相当\n\n${win ? '白い煙が上がった。「ハベムス・パパム！」――あなたは教皇に選ばれた！' : `黒い煙……。${D(np).name}が新教皇に選ばれた。次の機会を待とう。`}`, choices: [{ label: '閉じる' }] });
}

// ---------- NPCの働きかけ ----------
function npcAction() {
  const p = G.p;
  const pool = NPCS.filter(d => active(d.id) && !N(d.id).disgraced && d.id !== G.popeId);
  if (!pool.length) return;
  const here = pool.filter(d => N(d.id).city === p.city);
  const d = (here.length && chance(0.6)) ? pick(here) : pick(pool);
  const n = N(d.id);
  // 共同研究の申し出
  if (scholar(d.id) && n.aff >= 70 && chance(0.5)) {
    const f = pick(d.fields);
    Q.push({ title: '共同研究の申し出', npc: d.id, text: `${d.name}から手紙が届いた。\n\n「${FIELDS[f].name}について、ともに考えてみないか。あなたとなら面白い議論ができそうだ」`,
      choices: [{ label: `受ける（${FIELDS[f].name}の講読・論証+20）`, fn: () => { const r = p.research[f]; r.g1 += 20; r.g2 += 20; n.aff += 4; n.prog[f] += 10; log(`${d.name}と${FIELDS[f].name}を共同研究した。`); advance(10); } }, { label: '断る', fn: () => { n.aff -= 3; } }] });
    return;
  }
  // 恐喝される
  if (n.hasDirt && n.aff <= 30 && chance(0.6)) {
    const amt = 30 + Math.floor(p.fame / 12);
    Q.push({ title: '恐喝', scene: 'danse', npc: d.id, text: `${d.name}が薄笑いを浮かべて近づいてきた。\n\n「あなたの秘密を知っている。黙っていてほしければ、${amt}フローリンを用意することだ」`,
      choices: [
        { label: `払う（${amt}フローリン）`, disabled: p.money < amt, fn: () => { p.money -= amt; } },
        { label: '突っぱねる（秘密を暴露される）', fn: () => { n.hasDirt = false; p.fame = Math.max(0, p.fame - 25); if (isCleric()) { p.merit -= 30; } else { p.susp += 20; p.church -= 10; } showModal({ title: '暴露', npc: d.id, text: 'あなたの秘密は学会中に広まった。名声が大きく落ちた。', choices: [{ label: '閉じる' }] }); } }] });
    return;
  }
  // 秘密を嗅ぎつける
  if (p.secrets > 0 && n.aff <= 35 && !n.hasDirt && chance(0.4)) { n.hasDirt = true; log(`（${d.name}があなたの秘密を嗅ぎつけたらしい……）`); return; }
  // 批判
  if (scholar(d.id) && n.aff <= 28 && n.cowed <= 0 && chance(0.6)) {
    Q.push({ title: '公開批判', scene: 'lecture', npc: d.id, text: `${d.name}があなたの説を公然と批判している。\n\n「あの者の議論は穴だらけだ。権威にも理性にも経験にも支えられていない」`,
      choices: [
        { label: '公開討論で反論する', fn: () => debate(d.id, '反論', win => { if (win) { p.fame += 5; n.aff -= 5; } else { p.fame = Math.max(0, p.fame - 10); } }) },
        { label: '無視する（名声-5）', fn: () => { p.fame = Math.max(0, p.fame - 5); } }] });
    return;
  }
  // 教会からの警告
  if (!isCleric() && d.stance === 'church' && p.susp >= 40 && chance(0.6)) {
    Q.push({ title: '教会からの警告', npc: d.id, text: `${d.name}より書簡。\n\n「汝の説には異端の匂いがある。今のうちに誤りを撤回し、母なる教会に従うがよい」`,
      choices: [
        { label: '説の一部を撤回する（嫌疑-20・名声-10・教会+8）', fn: () => { p.susp -= 20; p.fame = Math.max(0, p.fame - 10); p.church += 8; } },
        { label: '拒否する（嫌疑+8）', fn: () => { p.susp += 8; n.aff -= 8; } }] });
    return;
  }
  // 庇護の申し出
  if (d.patron && !p.patron && p.fame >= 150 && n.aff >= 60 && chance(0.5)) {
    const pt = PATRONS[d.patron];
    Q.push({ title: '庇護の申し出', npc: d.id, text: `${d.name}から使者が来た。\n\n「我が主はあなたの学識を高く評価しておられる。我が宮廷の庇護を受けてはどうか」\n\n（庇護：防衛力+${pt.defense}、年金${pt.pension}/月、嫌疑の減少が早まる。危険時は${CITIES[pt.city].name}へ逃げられる）`,
      choices: [{ label: '受ける', fn: () => setPatron(d.patron) }, { label: '断る' }] });
    return;
  }
  // 好意的な手紙
  if (n.aff >= 50 && chance(0.4)) { n.aff += 2; log(`${d.name}から近況を伝える手紙が届いた。`); }
}

function setPatron(k) {
  const p = G.p; p.patron = k;
  if (k === 'empire' || k === 'saxony') p.church -= 8;
  log(`${PATRONS[k].name}の庇護を受けた。`);
  toast(`${PATRONS[k].name}の庇護を得た！`);
}

// ---------- 危険イベント ----------
function runSpecial(ev) {
  const p = G.p;
  if (ev.special === 'assassin') {
    const atk = 25 + Math.max(0, (-p.church - 35)) / 2 + ri(0, 40);
    showModal({ title: '刺客の襲撃！', scene: 'bandits', text: `夜道で黒い外套の男たちに囲まれた。教会の敵を消すために放たれた刺客だ。\n\n刺客の強さ：およそ${Math.round(atk / 10) * 10}\nあなたの防衛力：${defense()}（護衛${guardPower()}${p.patron ? '＋庇護' : ''}）`,
      choices: [
        { label: '護衛とともに迎え撃つ', fn: () => fight(atk) },
        { label: `逃げる（成功率${Math.round(escapeRate() * 100)}%）`, fn: () => { if (chance(escapeRate())) showModal({ title: '逃走', text: '路地裏を抜け、辛くも逃げ延びた。', choices: [{ label: '閉じる' }] }); else fight(atk + 10); } }] });
  } else if (ev.special === 'trial') {
    trial();
  } else if (ev.special === 'scandal') {
    p.merit = Math.max(0, p.merit - 40); p.fame = Math.max(0, p.fame - 20); p.secrets = 1;
    showModal({ title: '聖職売買の告発', text: '学者たちが、あなたの聖職売買や恐喝の数々を告発する文書を回覧させている。教皇庁内での評判が地に落ちた。（功績-40・名声-20）', choices: [{ label: '閉じる' }] });
  } else if (ev.special === 'mob') {
    const atk = 20 + (globalReason() - 50) + ri(0, 30);
    showModal({ title: '民衆の暴動', scene: 'schism', text: `「贖宥状で私腹を肥やす高位聖職者を許すな！」\n怒った群衆があなたの館を取り囲んだ。\n\n群衆の勢い：およそ${Math.round(atk / 10) * 10}　あなたの防衛力：${defense()}`, choices: [{ label: '護衛に鎮圧させる', fn: () => fight(atk) }] });
  }
}
function defense() { const p = G.p; let d = 10 + guardPower() + (p.armor || 0); if (p.patron) d += PATRONS[p.patron].city === p.city ? PATRONS[p.patron].defense : Math.round(PATRONS[p.patron].defense / 2); return d; }
function escapeRate() { return clamp(0.3 + G.p.stats.rhet / 300 + (G.p.age < 45 ? 0.1 : 0), 0.2, 0.75); }
function fight(atk) {
  const p = G.p, def = defense() + ri(0, 20);
  if (def >= atk) {
    let t = '護衛たちが刺客を撃退した！';
    if (p.guards.length && chance(0.3)) { const g = p.guards.splice(ri(0, p.guards.length - 1), 1)[0]; t += `\n\nだが、${GUARDS[g].name}が一人、命を落とした。`; }
    showModal({ title: '撃退', text: t, choices: [{ label: '閉じる' }] });
  } else {
    const dmg = ri(25, 60); p.health -= dmg;
    if (p.health <= 0) return gameOver('assassinated');
    showModal({ title: '負傷', text: `防ぎきれず、深手を負った。（健康 -${dmg}）\n\nもっと強い護衛を雇うか、庇護者を得なければ命がない。`, choices: [{ label: '閉じる' }] });
  }
  render();
}

function trial() {
  const p = G.p;
  const inq = p.city === 'toledo' && active('torquemada') ? 'torquemada' : 'gui';
  showModal({ title: '異端審問所からの召喚状', scene: 'autodafe', npc: inq, text: `異端審問官${D(inq).name}より召喚状が届いた。\n\n「汝の著作に含まれる誤謬について、審問所に出頭し弁明せよ」\n\n嫌疑：${p.susp}　${p.lawyer ? '（弁護人がついている）' : ''}`,
    choices: [
      { label: '出頭して弁明する（討論で勝てば無罪）', fn: () => debate(inq, '異端審問', win => {
        if (win) { p.susp = Math.max(0, p.susp - 40); p.fame += 10; showModal({ title: '無罪', npc: inq, text: 'あなたの弁明は審問官を沈黙させた。嫌疑は晴れ、むしろ名声が高まった。', choices: [{ label: '閉じる' }] }); }
        else verdict(inq);
      }, p.lawyer ? 15 : 0) },
      { label: '説を撤回する（嫌疑15まで低下・名声-25%・教会+15）', fn: () => { recant(); } },
      { label: `庇護者のもとへ逃亡する（${p.patron ? CITIES[PATRONS[p.patron].city].name + 'へ' : '庇護者がいない'}）`, disabled: !p.patron, fn: () => { moveToCity(PATRONS[p.patron].city); p.church -= 15; p.susp -= 15; passDays(20); log(`異端審問を逃れて${CITIES[p.city].name}へ亡命した。`); showModal({ title: '亡命', scene: 'alterhof', text: `あなたは夜陰に紛れて${CITIES[p.city].name}へ逃れた。教会との関係はさらに悪化した。`, choices: [{ label: '閉じる' }] }); } }] });
}
function moveToCity(id) { const p = G.p; p.city = id; p.inTown = true; p.lon = CITIES[id].lon; p.lat = CITIES[id].lat; UI.building = null; UI.panel = null; if (typeof ENG !== 'undefined') ENG.inside = null; }
function recant() { const p = G.p; p.susp = 15; p.fame = Math.round(p.fame * 0.75); p.church += 15; log('異端審問で説を撤回した。'); showModal({ title: '撤回', text: 'あなたは公衆の前で自説を撤回した。命は助かったが、同志たちの失望は大きい。', choices: [{ label: '閉じる' }] }); }
function verdict(inq) {
  const p = G.p;
  if (p.lawyer) { p.lawyer = false; showModal({ title: '有罪――だが', npc: inq, text: '審問官は有罪を宣告した。だが弁護人が教会法の手続きの瑕疵を突き、刑は撤回の強制にとどまった。（弁護人との契約は終了）', choices: [{ label: '撤回する', fn: recant }] }); return; }
  showModal({ title: '有罪宣告', scene: 'autodafe', npc: inq, text: '「頑なな異端者よ。撤回せぬならば、世俗の腕に引き渡す」\n\n――それは火刑を意味する。',
    choices: [
      { label: '撤回して命乞いをする', fn: recant },
      { label: `脱獄を図る（成功率${Math.round((0.15 + guardPower() / 150 + (p.patron ? 0.25 : 0)) * 100)}%）`, fn: () => {
        if (chance(0.15 + guardPower() / 150 + (p.patron ? 0.25 : 0))) { moveToCity(p.patron ? PATRONS[p.patron].city : 'munich'); p.church -= 20; p.susp = 50; showModal({ title: '脱獄', text: `護衛たちの手引きで牢を破り、${CITIES[p.city].name}へ逃れた。`, choices: [{ label: '閉じる' }] }); }
        else gameOver('burned');
      } },
      { label: '信念を曲げず火刑を受け入れる', fn: () => gameOver('martyr') }] });
}

// ---------- 討論 ----------
const ARGS = [
  { k: 0, name: '権威', sub: '聖書・教父の引用', stat: 'auth', beats: 2 },
  { k: 1, name: '理性', sub: '論証・三段論法', stat: 'logic', beats: 0 },
  { k: 2, name: '経験', sub: '観察・実例', stat: 'obs', beats: 1 },
];
const ARG_LINES = {
  0: ['「アウグスティヌスはこう言っている――」', '「聖書に明らかに記されているように」', '「教会博士たちの一致した見解では」'],
  1: ['「その前提からは逆の結論が導かれる」', '「大前提が偽である。ゆえに」', '「区別しよう。ある意味では真、ある意味では偽だ」'],
  2: ['「だが実際に見てみたまえ」', '「職人たちは毎日それを確かめている」', '「投げた石は手を離れても飛び続けるではないか」'],
};
function biasText(id) { const b = D(id).bias; const i = b.indexOf(Math.max(...b)); return ['権威に訴えがち', '理性の論証を好む', '経験・観察を重んじる'][i]; }
function debate(oppId, label, onEnd, bonus = 0) {
  const st = { me: 0, op: 0, round: 1, hist: [] };
  const opp = D(oppId);
  const step = () => {
    const html = `<div class="debate">
      <div style="text-align:center">${portraitHTML(null, 90)}<div>${G.p.name}</div></div>
      <div class="dscore">${st.me} − ${st.op}<div class="small dim">第${st.round}問　先に2勝</div></div>
      <div style="text-align:center">${portraitHTML(oppId, 90)}<div>${opp.name}</div><div class="small dim">傾向：${biasText(oppId)}</div></div></div>
      <div class="parch small" style="min-height:60px">${st.hist.map(h => `<div>${h}</div>`).join('') || '論題が示された。どの論法で攻める？<br>（理性は権威に、権威は経験に、経験は理性に強い）'}</div>`;
    showModal({ title: `討論：${label}`, html, choices: [],
      after: el => {
        const box = document.createElement('div'); box.className = 'argbtns'; box.style.marginTop = '12px';
        ARGS.forEach(a => { const b = document.createElement('button'); b.className = 'btn'; b.innerHTML = `${a.name}<small>${a.sub}（${Math.round(G.p.stats[isCleric() && a.k === 0 ? 'faith' : a.stat])}）</small>`; b.onclick = () => play(a); box.appendChild(b); });
        el.querySelector('.mbody').appendChild(box);
      } });
  };
  const play = a => {
    const w = opp.bias; const tot = w[0] + w[1] + w[2]; let r = Math.random() * tot; let ok = 0; while (r > w[ok]) { r -= w[ok]; ok++; }
    const o = ARGS[ok];
    const myStat = G.p.stats[isCleric() && a.k === 0 ? 'faith' : a.stat];
    let me = myStat * 0.8 + G.p.stats.rhet * 0.3 + rnd(0, 30) + bonus;
    let op = opp.ab * 0.75 + rnd(0, 30);
    if (a.beats === o.k) me += 30; if (o.beats === a.k) op += 30;
    const win = me >= op;
    if (win) st.me++; else st.op++;
    st.hist.push(`第${st.round}問：あなた【${a.name}】${pick(ARG_LINES[a.k])} ／ ${opp.name}【${o.name}】${pick(ARG_LINES[o.k])} → <b>${win ? 'あなたの勝ち' : '相手の勝ち'}</b>`);
    stat(a.stat, 0.6); stat('rhet', 0.4);
    st.round++;
    if (st.me >= 2 || st.op >= 2) {
      const res = st.me >= 2;
      closeModal();
      log(`${opp.name}との討論（${label}）に${res ? '勝利' : '敗北'}した。`);
      onEnd(res);
      render(); if ($('#modal').classList.contains('hidden')) flushQ();
    } else step();
  };
  step();
}

// ---------- モーダル ----------
function showModal(o) {
  const m = $('#modal'); m.classList.remove('hidden');
  m.innerHTML = `<div class="panel mbox">${o.scene ? `<div class="mscene">${sceneHTML(o.scene)}</div>` : ''}<div class="mhead">${o.npc !== undefined && o.npc !== null ? `<div>${portraitHTML(o.npc, 120)}<div class="small" style="text-align:center;width:120px;margin-top:3px">${D(o.npc).name}</div></div>` : ''}
    <div class="mbody"><div class="mtitle">${o.title || ''}</div>${o.html || `<div class="parch mtext">${o.text || ''}</div>`}<div class="mchoices"></div></div></div></div>`;
  const box = m.querySelector('.mchoices');
  (o.choices || [{ label: '閉じる' }]).forEach(c => {
    const b = document.createElement('button'); b.className = 'btn ' + (c.cls || ''); b.textContent = c.label; b.disabled = !!c.disabled;
    b.onclick = () => { closeModal(); if (c.fn) c.fn(); render(); if ($('#modal').classList.contains('hidden')) flushQ(); };
    box.appendChild(b);
  });
  if (o.after) o.after(m);
}
function closeModal() { $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; }
function flushQ() {
  if (G && G.over) return;
  if (!$('#modal').classList.contains('hidden')) return;
  const ev = Q.shift(); if (!ev) return;
  if (ev.special) runSpecial(ev); else showModal(ev);
}

// ---------- 肖像 ----------
const ORDER_COLORS = { dominican: ['#f0ece0', '#1b1b1b'], franciscan: ['#6b4a2b', '#4a321c'], secular: ['#1e2848', '#11182e'] };
function playerSVG(size, pp) {
  const p = pp || G.p; let [c1, c2] = ORDER_COLORS[p.order];
  if (p.route === 'church' && p.rank >= 4) { c1 = '#b01e1e'; c2 = '#6a0f0f'; }
  if (p.route === 'church' && p.rank === 5) { c1 = '#f5f1e6'; c2 = '#c8b878'; }
  return `<svg viewBox="0 0 100 120" width="100%" height="100%"><rect width="100" height="120" fill="#2a2119"/>
    <circle cx="50" cy="40" r="40" fill="#3d3024"/>
    <path d="M14 120 Q18 72 50 70 Q82 72 86 120Z" fill="${c2}"/>
    <path d="M24 120 Q28 80 50 78 Q72 80 76 120Z" fill="${c1}"/>
    <path d="M28 52 Q26 18 50 16 Q74 18 72 52 Q72 70 50 76 Q28 70 28 52Z" fill="${c2}"/>
    <ellipse cx="50" cy="50" rx="15" ry="19" fill="#d9b48a"/>
    <path d="M38 46 h8 M54 46 h8" stroke="#3a2610" stroke-width="2"/>
    <path d="M45 62 q5 3 10 0" stroke="#7a4a2a" stroke-width="1.5" fill="none"/>
    ${p.route === 'church' && p.rank >= 2 ? `<path d="M36 22 L50 4 L64 22Z" fill="${p.rank >= 4 ? '#e8c860' : '#ddd'}" stroke="#7a6020"/>` : ''}</svg>`;
}
function portraitHTML(id, w, h) {
  h = h || Math.round(w * 1.17);
  if (id === null) { const pt = G && G.p.portrait !== null && G.p.portrait !== undefined ? PORTRAITS[G.p.portrait] : null; return `<div class="portrait" style="width:${w}px;height:${h}px">${playerSVG()}${pt ? `<img src="${pt.src}" onerror="this.remove()" style="position:absolute;inset:0">` : ''}</div>`; }
  const d = D(id); const dead = !N(id).alive;
  const ph = `<div class="ph">${d.name[0]}</div>`;
  return `<div class="portrait" style="width:${w}px;height:${h}px;${dead ? 'filter:grayscale(1) brightness(.6)' : ''}">${ph}${d.img ? `<img src="${d.img}" referrerpolicy="no-referrer" loading="lazy" onerror="this.remove()" style="position:absolute;inset:0">` : ''}</div>`;
}

// ---------- 行動 ----------
function act(days, fn) { fn(); advance(days); }
function canAct() { return !G.over; }

// 研究
// 論文提出
function submitPaper() {
  const p = G.p;
  const list = [];
  p.research.forEach((r, f) => r.pub.forEach((s, i) => { if (s === 1) list.push([f, i]); }));
  if (!list.length) return showModal({ title: '論文提出', text: '提出できる未発表の発見がない。研究室で研究を進めよう。' });
  padResearch();
  showModal({ title: `${CITIES[p.city].name}の学会に論文を提出`, text: '提出する論文を選べ。（1週かかる）\n清書していない草稿は出せない。研究室の「論文の推敲」で磨いて清書しよう。',
    choices: list.map(([f, i]) => { const d = p.drafts[dkey(f, i)]; return { label: `【${FIELDS[f].name}】${discTitle(f, i)}${d && d.fair ? `（完成度${d.q}・${qGrade(d.q)}）` : '（清書がまだ）'}${G.pub[f][i] ? '（先取済）' : ''}`, disabled: !(d && d.fair), fn: () => review(f, i) }; }).concat([{ label: '推敲しに行く', cls: 'gray', fn: () => { UI.labTab = 'draft'; togglePanel('lab'); } }, { label: 'やめる', cls: 'gray' }]) });
}
function committee(city) {
  let mem = NPCS.filter(d => active(d.id) && N(d.id).city === city && !N(d.id).disgraced && scholar(d.id)).sort((a, b) => b.ab - a.ab).slice(0, 5).map(d => d.id);
  return mem;
}
function review(f, i) {
  const p = G.p, city = p.city, sl = slant();
  const mem = committee(city), pq = paperQ(f, i), qm = (pq - 50) * 0.5;
  while (mem.length < 3) mem.push('_generic' + mem.length);
  const votes = mem.map(id => {
    if (id.startsWith('_')) { const sc = 50 + i * 4 + (p.influence[city] || 0) * 0.4 + p.stats.rhet / 5 + rnd(-20, 20) + (sl === 's' ? -6 : 4) + qm; return { id, name: '大学の教授', yes: sc >= 58 }; }
    const d = D(id), n = N(id);
    if (n.bound > 0) { n.bound--; return { id, name: d.name, yes: true, note: '（弱みを握られている）' }; }
    let sc = 50 + i * 5 + (n.aff - 50) * 0.6 + (p.influence[city] || 0) * 0.4 + p.stats.rhet / 5 + rnd(-20, 20);
    const m = { church: sl === 'h' ? 6 : -22 - i * 4, harmony: sl === 'h' ? 10 : -8, separate: sl === 's' ? 12 : -4, reform: sl === 's' ? 8 : -2, secular: sl === 's' ? 4 : 0 }[d.stance] || 0;
    sc += m + qm;
    if (p.excom && d.stance === 'church') sc = 0;
    if (['oxford', 'prague'].includes(city) && sl === 's') sc += 6;
    if (city === 'paris' && sl === 's') sc -= 4;
    if (city === 'bologna' && (f === 6 || f === 5)) sc += 6;
    if (city === 'cologne' && (f === 0 || f === 3)) sc += 5;
    return { id, name: d.name, yes: sc >= 58 };
  });
  const yes = votes.filter(v => v.yes).length, ok = yes > votes.length / 2;
  const chairId = mem.find(x => !x.startsWith('_'));
  let k = 0;
  const showVote = () => {
    const lines = votes.slice(0, k).map(v => `${v.name}：${v.yes ? '<span class="green">賛成</span>' : '<span class="red">反対</span>'}${v.note || ''}`).join('<br>');
    const html = `<div class="parch" style="min-height:70px"><b>『${discTitle(f, i)}』</b>　<span class="small">完成度${pq}（${qGrade(pq)}）</span><br><span class="small">${FIELDS[f][sl][i][1]}</span></div>
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">${mem.map(id => `<div style="text-align:center;width:110px">${id.startsWith('_') ? `<div class="portrait" style="width:100px;height:116px"><div class="ph">教</div></div>` : portraitHTML(id, 100)}<div class="small">${id.startsWith('_') ? '大学の教授' : D(id).name}</div></div>`).join('')}</div>
      <div class="parch" style="margin-top:8px;min-height:60px">${lines || '審査員たちが論文を回し読みしている……'}</div>`;
    if (k < votes.length) showModal({ title: `${CITIES[city].name}の学会 審査`, html, choices: [{ label: k === 0 ? '審査を始める' : '次の票', fn: () => { k++; showVote(); } }] });
    else showModal({ title: `${CITIES[city].name}の学会 審査`, html: html + `<div class="parch" style="margin-top:8px">${chairId ? D(chairId).name : '議長'}「……賛成${yes}、反対${votes.length - yes}。では、この論文は<b>${ok ? '受理' : '却下'}</b>という判断で決定です。いいですね？」</div>`, choices: [{ label: '閉じる', fn: () => finishReview(f, i, ok) }] });
  };
  showVote();
}
function finishReview(f, i, ok) {
  const p = G.p, city = p.city, sl = slant();
  if (!ok) { p.fame = Math.max(0, p.fame - 5); const d = p.drafts && p.drafts[dkey(f, i)]; if (d) d.fair = false; log(`論文『${discTitle(f, i)}』は${CITIES[city].name}で却下された。`); if (typeof talkReview === 'function') talkReview(f, i, false); Q.push({ title: '論文却下', scene: 'lecture', text: `『${discTitle(f, i)}』は却下された。（名声 -5）\n\n指摘を受けて書き直すことになった。研究室の「論文の推敲」で磨き直し、清書してもう一度出そう。` }); advance(15); return; }
  const taken = G.pub[f][i] && G.pub[f][i] !== 'player';
  const prestige = { paris: 1.3, oxford: 1.15 }[city] || 1;
  const pq = paperQ(f, i), fame = Math.round((8 + i * 6 + p.stats.rhet / 20) * (taken ? 0.35 : 1) * prestige * (0.5 + pq / 100));
  p.fame += fame; p.research[f].pub[i] = 2; if (p.drafts) delete p.drafts[dkey(f, i)]; if (typeof talkReview === 'function') talkReview(f, i, true); if (!G.pub[f][i]) G.pub[f][i] = 'player';
  p.influence[city] = (p.influence[city] || 0) + 5;
  let eff = `名声 +${fame}`;
  if (isCleric()) { const m = 10 + i * 8; p.merit += m; addReason(city, -(2 + i)); p.church += 3; eff += `、功績 +${m}、${CITIES[city].name}の理性度 -${2 + i}`; }
  else if (sl === 's') {
    const danger = [0, 2, 6].includes(f) ? 1.3 : 1;
    const dc = Math.round((4 + i * 3) * danger), ds = Math.round((6 + i * 5) * danger);
    p.church -= dc; p.susp += ds; addReason(city, 3 + i * 2); for (const c in CITIES) if (c !== city) addReason(c, 0.5);
    eff += `、教会との関係 -${dc}、異端の嫌疑 +${ds}、${CITIES[city].name}の理性度 +${3 + i * 2}`;
    if (f === 6 && i >= 1) { N('ludwig').aff += 6; N('luther').aff += 4; }
    N('luther').aff += 2;
  } else { p.church += 3 + i * 2; addReason(city, 1 + i); eff += `、教会との関係 +${3 + i * 2}、${CITIES[city].name}の理性度 +${1 + i}`; }
  log(`論文『${discTitle(f, i)}』が${CITIES[city].name}で受理された。${taken ? '（後発）' : ''}`);
  Q.push({ title: '論文受理', scene: 'lecture', text: `『${discTitle(f, i)}』が受理された。${taken ? '\n（すでに他者が発表していたため、評価は控えめだった）' : ''}\n\n${eff}` });
  advance(15);
}

// ---------- 都市コマンド ----------
const CMD = {
  submit: { label: '論文を提出する', run: submitPaper },
  teach: { label: '講義をする', days: 10, run: () => { const p = G.p; const g = Math.round((8 + Math.floor(p.fame / 30)) * 0.45); act(10, () => { p.money += g; p.fame += teachFame(); p.influence[p.city] = (p.influence[p.city] || 0) + 3; addReason(p.city, isCleric() ? -1 : 1); stat('rhet', 0.6); toast(`講義をした（+${g}フローリン・影響力+3）`); }); } },
  quodlibet: { label: '任意討論会に出る', days: 15, cd: 3, run: () => {
    const p = G.p; const opps = NPCS.filter(d => cityHere(d.id) && scholar(d.id) && !N(d.id).disgraced);
    if (!opps.length) return toast('討論相手がいない。');
    const o = pick(opps); setCd('quodlibet', 3);
    showModal({ title: '任意討論会', scene: 'lecture', npc: o.id, text: `大講堂に学生と教師が詰めかけている。今日の論客は${o.name}。\n\n「${pick(['世界は永遠か？', '天使は同時に二か所にいられるか？', '神は過去を変えられるか？', '普遍は事物か名か？', '真空は存在しうるか？', '王は教皇に従うべきか？'])}」`,
      choices: [{ label: '討論に挑む', fn: () => debate(o.id, '任意討論会', win => { passDays(15); if (win) { p.fame += 8; addReason(p.city, isCleric() ? -3 : 3); if (isCleric()) p.merit += 10; N(o.id).aff -= 4; toast('討論会で勝利！名声+15'); } else { p.fame = Math.max(0, p.fame - 5); toast('討論会で敗れた……'); } }) }, { label: 'やめる', cls: 'gray' }] });
  } },
  audience_france: { label: 'フランス王に謁見', run: () => audience('france') },
  audience_empire: { label: '皇帝に謁見', run: () => audience('empire') },
  audience_bohemia: { label: 'ボヘミア王に謁見', run: () => audience('bohemia') },
  audience_saxony: { label: '選帝侯に謁見', run: () => audience('saxony') },
  hire_templar: { label: 'テンプル騎士を雇う', run: () => hire('templar', () => G.flags.templarFall ? 'テンプル騎士団は壊滅した。' : N('molay').aff < 40 ? '総長ド・モレーの信頼が足りない（友好度40以上）。' : null) },
  hire_merc: { label: '傭兵を雇う', run: () => hire('merc', () => null) },
  hire_teutonic: { label: 'ドイツ騎士団の騎士を雇う', run: () => hire('teutonic', () => G.p.excom ? '破門者には仕えない。' : G.p.church < -20 ? '教会と険悪な者には仕えない（教会との関係-20以上）。' : null) },
  hire_lawyer: { label: '弁護人を雇う（60＋月4）', run: () => { const p = G.p; if (p.lawyer) return toast('すでに弁護人がいる。'); if (p.money < 60) return toast('お金が足りない。'); p.money -= 60; p.lawyer = true; log('ボローニャの法学博士を弁護人として雇った。'); toast('弁護人を雇った。異端審問で有利になる。'); render(); } },
  shop: { label: '書物を買う', run: shop },
  observe: { label: '実地観察（光学・自然学）', days: 10, run: () => chooseField([3, 4], f => act(10, () => { const r = G.p.research[f]; r.g1 = Math.min(150, r.g1 + 22); r.g2 = Math.min(150, r.g2 + 12); stat('obs', 1.2); toast(`観察：${FIELDS[f].name} 講読+22・論証+12`); })) },
  papal_audience: { label: '教皇に謁見する', days: 5, run: () => { const p = G.p; if (!G.popeId) return toast('あなたこそが教皇である。'); if (p.excom) return toast('破門者は謁見を許されない。'); act(5, () => { N(G.popeId).aff += 3; p.church += 3; if (isCleric()) p.merit += 2; toast('教皇に謁見した（教会+3）'); }); } },
  donate: { label: '教会に献金する（30）', run: () => { const p = G.p; if (p.money < 30) return toast('お金が足りない。'); p.money -= 30; p.church += 6; p.susp = Math.max(0, p.susp - 5); if (G.popeId) N(G.popeId).aff += 2; toast('献金した（教会+6・嫌疑-5）'); render(); } },
  promote: { label: '昇進を願い出る', run: promote },
  simony: { label: '聖職を金で買う（聖職売買）', run: simony },
  ban_field: { label: '禁書を指定する', run: banField },
  confess: { label: '告解して嫌疑を晴らす', run: () => { const p = G.p; const c = 20 + Math.floor(p.susp / 2); if (p.money < c) return toast(`${c}フローリン必要。`); p.money -= c; p.susp = Math.max(0, p.susp - 25); p.church += 2; toast(`告解した（-${c}フローリン・嫌疑-25）`); render(); } },
  accuse: { label: 'ライバルを告発する', run: accuse },
  pilgrim: { label: '巡礼する', days: 15, run: () => { const p = G.p; if (p.money < 10) return toast('お金が足りない。'); act(15, () => { p.money -= 10; p.church += 5; stat('faith', 1.5); p.susp = Math.max(0, p.susp - 3); if (isCleric()) p.merit += 3; toast('巡礼した（教会+5・信心↑）'); }); } },
  council: { label: '公会議を招集する', run: () => { const p = G.p; if (!isCleric()) return toast('聖職者でなければ招集できない。'); if (p.rank < 4) return toast('枢機卿以上でなければならない。'); if (cdLeft('council')) return toast(`次の公会議まであと${cdLeft('council')}か月。`); setCd('council', 24); act(30, () => { addAll(-8); p.merit += 30; G.reform = Math.max(0, G.reform - 20); log('公会議を招集し、異端の説を一斉に断罪した。'); toast('公会議：全都市の理性度-8・改革の機運-20'); }); } },
  archive: { label: '稀覯写本を閲覧する', days: 10, run: () => { const p = G.p; if (p.church < 0) return toast('教会と良好な関係（0以上）でなければ閲覧できない。'); const f = p.field; const g = [0, 5, 6].includes(f) ? 30 : 12; act(10, () => { p.research[f].g1 = Math.min(150, p.research[f].g1 + g); stat('auth', 1); toast(`図書館：${FIELDS[f].name}の講読+${g}`); }); } },
  dedicate: { label: '政治論を皇帝に献呈', run: () => { const p = G.p; if (!p.research[6].pub.some(x => x === 2)) return toast('政治哲学の論文を発表していない。'); if (cdLeft('dedicate')) return toast('しばらく間を置こう。'); setCd('dedicate', 12); N('ludwig').aff += 15; p.money += 40; p.church -= isCleric() ? 0 : 5; toast('皇帝が論文を喜んだ（+40フローリン・皇帝+15）'); render(); } },
  translate: { label: '翻訳を依頼する（30）', run: () => { const p = G.p; if (p.money < 30) return toast('お金が足りない。'); const f = p.field; act(20, () => { p.money -= 30; const g = f <= 4 ? 40 : 18; p.research[f].g1 = Math.min(150, p.research[f].g1 + g); stat('auth', 1); N('gerard').aff += 3; N('llull').aff += 3; toast(`アラビア語文献の翻訳：${FIELDS[f].name}の講読+${g}`); }); } },
  print: { label: '論文を印刷して頒布する（50）', run: () => {
    const p = G.p; if (!G.flags.printing) return toast('印刷術はまだ発明されていない。'); if (p.money < 50) return toast('お金が足りない。'); if (!totalPub()) return toast('発表済みの論文がない。'); if (cdLeft('print')) return toast(`次の印刷まであと${cdLeft('print')}か月。`);
    setCd('print', 6); act(10, () => { p.money -= 50; p.printed++; const v = Math.min(6, 1 + totalPub() / 5); addAll(isCleric() ? -v : v); if (!isCleric()) { G.reform += 5; p.fame += 5; N('luther').aff += 5; } else p.merit += 10; log('論文を印刷し全ヨーロッパに頒布した。'); toast(`印刷頒布：全都市の理性度${isCleric() ? '-' : '+'}${v.toFixed(1)}`); });
  } },
  indulgence: { label: '贖宥状を売る', run: () => { const p = G.p; if (!isCleric()) return toast('聖職者でなければ売れない。'); if (p.rank < 2) return toast('司教以上でなければならない。'); if (cdLeft('indulgence')) return toast('売り歩いたばかりだ。'); setCd('indulgence', 4); act(10, () => { const g = 60 + p.rank * 20; p.money += g; G.reform += 8; p.merit += 5; toast(`贖宥状を売った（+${g}フローリン・改革の機運+8）`); }); } },
  preach_people: { label: '民衆に説教する', days: 10, run: () => { const p = G.p; act(10, () => { if (isCleric()) { addReason(p.city, -3); p.merit += 4; toast('民衆に信仰を説いた（理性度-3）'); } else { addReason(p.city, 5); G.reform += 3; p.susp += 5; N('hus').aff += 3; toast('民衆に教会批判を説いた（理性度+5・嫌疑+5）'); } }); } },
  reform: { label: '宗教改革を進言する', run: reformCmd },
  audience_england: { label: 'ランカスター公に謁見', run: () => audience('england') },
  audience_florence: { label: 'メディチ家に謁見', run: () => audience('florence') },
  heal: { label: '治療を受ける（40）', days: 10, run: () => { const p = G.p; if (p.money < 40) return toast('お金が足りない。'); if (p.health >= 100) return toast('どこも悪くない。'); act(10, () => { p.money -= 40; p.health = Math.min(100, p.health + 50); toast('治療を受けた（健康+50）'); }); } },
  greek: { label: 'プラトンの原典を読む（20）', days: 15, run: () => { const p = G.p; if (p.money < 20) return toast('お金が足りない。'); const f = p.field; const g = [0, 1, 2, 5].includes(f) ? 35 : 15; act(15, () => { p.money -= 20; p.research[f].g1 = Math.min(150, p.research[f].g1 + g); stat('auth', 1.2); N('plethon').aff += 3; N('bessarion').aff += 3; toast(`ギリシア語原典：${FIELDS[f].name}の講読+${g}（研究室で選んだ分野）`); }); } },
  summa: { label: '「大全」を献呈する（調和派の勝利）', run: () => genCmd('summa') },
};
function setCd(k, months) { G.p.cd[k] = monthIdx() + months; }
function cdLeft(k) { return Math.max(0, (G.p.cd[k] || 0) - monthIdx()); }

function audience(key) {
  const p = G.p, pt = PATRONS[key], id = pt.npc;
  if (!active(id)) return toast('今は謁見できない。');
  const n = N(id);
  const need = { france: 100, empire: 120, bohemia: 150, saxony: 200, england: 120, florence: 160 }[key];
  showModal({ title: `${D(id).name}に謁見`, npc: id, text: `${D(id).bio}\n\n友好度：${Math.round(n.aff)}　あなたの名声：${Math.round(p.fame)}\n庇護の条件：友好度55以上・名声${need}以上${p.patron ? `\n（現在の庇護者：${PATRONS[p.patron].name}）` : ''}`,
    choices: [
      { label: '献上品を贈る（20フローリン・友好度+8）', disabled: p.money < 20, fn: () => { p.money -= 20; n.aff += 8; passDays(3); toast('献上品を贈った。'); } },
      { label: '庇護を願い出る', disabled: p.patron === key, fn: () => { if (n.aff >= 55 && p.fame >= need) { setPatron(key); showModal({ title: '庇護', npc: id, text: `「よかろう。そなたの身は${pt.name}が守る」\n\n防衛力+${pt.defense}、年金${pt.pension}/月。危険が迫れば${CITIES[pt.city].name}へ逃げ込める。`, choices: [{ label: '閉じる' }] }); } else showModal({ title: '謁見', npc: id, text: '「まだそなたを守る理由が見当たらぬな」\n（友好度か名声が足りない）', choices: [{ label: '閉じる' }] }); } },
      { label: '下がる', cls: 'gray' }] });
}
function hire(type, check) {
  const p = G.p, g = GUARDS[type];
  let why = check();
  if (type === 'templar' && G.flags.templarFall && G.flags.molaySaved && p.city === 'munich') why = null;
  if (why) return showModal({ title: g.name, text: why });
  showModal({ title: `${g.name}を雇う`, text: `強さ：${g.power}　雇用金：${g.hire}フローリン　給金：${g.cost}/月\n\n現在の護衛：${p.guards.length}人（防衛力${guardPower()}）　月の支出：${guardCost()}`,
    choices: [{ label: '雇う', disabled: p.money < g.hire || p.guards.length >= 6, fn: () => { p.money -= g.hire; p.guards.push(type); log(`${g.name}を護衛に雇った。`); toast(`${g.name}を雇った（防衛力${guardPower()}）`); } }, { label: 'やめる', cls: 'gray' }] });
}
function shop() {
  const p = G.p; const its = ITEMS.filter(it => it.city === p.city);
  showModal({ title: '書物・器具', text: its.map(it => `${it.name}（${it.price}）　${it.desc}\n　→ ${it.fields.map(f => FIELDS[f].name).join('・')}の講読+${it.bonus}${p.items.includes(it.id) ? '　【所持】' : ''}`).join('\n\n'),
    choices: its.filter(it => !p.items.includes(it.id)).map(it => ({ label: `${it.name}を買う（${it.price}）`, disabled: p.money < it.price, fn: () => { p.money -= it.price; p.items.push(it.id); toast(`${it.name}を手に入れた。`); } })).concat([{ label: '閉じる', cls: 'gray' }]) });
}
function chooseField(fs, cb) { showModal({ title: '分野を選ぶ', text: 'どの分野を研究する？', choices: fs.map(f => ({ label: FIELDS[f].name, fn: () => cb(f) })).concat([{ label: 'やめる', cls: 'gray' }]) }); }
function promote() {
  const p = G.p;
  if (!isCleric()) return toast('聖職者ではない。');
  if (p.rank >= 5) return toast('あなたはすでに教皇である。');
  if (p.rank === 4) return toast('教皇の座は、教皇の崩御後のコンクラーヴェでしか得られない。');
  const need = RANK_MERIT[p.rank + 1], affNeed = [0, 30, 45, 60, 72][p.rank + 1];
  const pa = G.popeId ? N(G.popeId).aff : 100;
  if (p.merit >= need && pa >= affNeed) { p.rank++; log(`${RANKS[p.rank]}に昇進した。`); showModal({ title: '昇進', npc: G.popeId, text: `教皇はあなたを${RANKS[p.rank]}に任じた。\n\n聖職禄（月収）：${RANK_INCOME[p.rank]}フローリン`, choices: [{ label: '謹んで拝命する' }] }); }
  else showModal({ title: '昇進の願い', text: `${RANKS[p.rank + 1]}への昇進条件：功績${need}（現在${Math.round(p.merit)}）、教皇の友好度${affNeed}（現在${Math.round(pa)}）` });
}
function simony() {
  const p = G.p; if (!isCleric()) return toast('聖職者ではない。'); if (p.rank >= 4) return toast('これ以上は金では買えない。');
  const cost = 80 * (p.rank + 1), need = RANK_MERIT[p.rank + 1] / 2;
  showModal({ title: '聖職売買', text: `${RANKS[p.rank + 1]}の地位を${cost}フローリンで買う。\n条件：功績${need}以上（現在${Math.round(p.merit)}）\n\n※秘密が増え、恐喝や告発の種になる。`,
    choices: [{ label: '買う', disabled: p.money < cost || p.merit < need, fn: () => { p.money -= cost; p.rank++; p.secrets++; log(`聖職売買で${RANKS[p.rank]}の地位を得た。`); } }, { label: 'やめる', cls: 'gray' }] });
}
function banField() {
  const p = G.p; if (!isCleric() || p.rank < 3) return toast('大司教以上の聖職者のみ。'); if (cdLeft('ban')) return toast(`あと${cdLeft('ban')}か月は指定できない。`);
  chooseField([0, 1, 2, 3, 4, 5, 6, 7], f => { setCd('ban', 12); NPCS.forEach(d => { if (d.fields.includes(f)) { N(d.id).prog[f] = 0; if (['separate', 'reform'].includes(d.stance)) N(d.id).aff -= 15; } }); addAll(-2); p.merit += 15; log(`「${FIELDS[f].name}」の書物を禁書に指定した。`); toast('禁書指定：その分野の研究が停滞した'); });
}
function accuse() {
  const p = G.p;
  const targets = NPCS.filter(d => active(d.id) && !N(d.id).disgraced && scholar(d.id) && d.stance !== 'church');
  showModal({ title: '異端審問所への告発', text: '誰を告発する？\n（分離派・改革派なら失脚しやすい。告発した相手と、その仲間の友好度が下がる）',
    choices: targets.map(d => ({ label: `${d.name}（${STANCE[d.stance].name}）`, fn: () => {
      const n = N(d.id); const pr = ['separate', 'reform'].includes(d.stance) ? 0.5 : 0.2;
      n.aff = Math.max(0, n.aff - 35); p.church += 5; if (isCleric()) p.merit += 8;
      NPCS.forEach(o => { if (o.stance === d.stance && o.id !== d.id) N(o.id).aff -= 4; });
      if (chance(pr)) { n.disgraced = true; d.fields.forEach(f => n.prog[f] = 0); log(`告発により${d.name}が失脚した。`); showModal({ title: '失脚', npc: d.id, text: `${d.name}は異端審問にかけられ、教職を追われた。`, choices: [{ label: '閉じる' }] }); }
      else showModal({ title: '告発', npc: d.id, text: `${d.name}は審問を切り抜けた。だが、あなたを深く恨んでいる。`, choices: [{ label: '閉じる' }] });
      passDays(5);
    } })).concat([{ label: 'やめる', cls: 'gray' }]) });
}
function reformCmd() {
  const p = G.p, L = N('luther');
  if (!active('luther') || L.disgraced) return toast('ルターはここにいない。');
  if (isCleric()) { if (cdLeft('counter')) return toast('しばらく間を置こう。'); setCd('counter', 6); act(10, () => { G.reform = Math.max(0, G.reform - 10); p.merit += 8; toast('反駁の論題を掲げた（改革の機運-10）'); }); return; }
  if (p.route === 'harmony') return showModal({ title: '城教会の扉', npc: 'luther', text: 'ルター「あなたはアリストテレスで神学を飾り立てる者だ。理性は信仰の前に頭を垂れるべきなのに……」\n\n（調和派のあなたが宗教改革を導くことはできない。だが改革が起これば、教会は揺らぐだろう）' });
  const gr = globalReason();
  const conds = [[L.aff >= 90, `ルターの友好度90以上（現在${Math.round(L.aff)}）`], [p.fame >= 500, `名声500以上（現在${Math.round(p.fame)}）`], [gr >= 60, `ヨーロッパの理性度60以上（現在${Math.round(gr)}）`]];
  const ok = conds.every(c => c[0]);
  const rate = clamp(0.45 + (p.patron === 'saxony' || N('frederick').aff >= 60 ? 0.2 : 0) + (p.printed ? 0.15 : 0) + G.reform / 400, 0, 0.95);
  showModal({ title: '宗教改革の進言', npc: 'luther', text: `条件：\n${conds.map(c => (c[0] ? '✔ ' : '✘ ') + c[1]).join('\n')}\n\n成功率：${Math.round(rate * 100)}%（選帝侯の保護・印刷・改革の機運で上昇）`,
    choices: [{ label: 'ルターに宗教改革を進言する', disabled: !ok, fn: () => {
      if (chance(rate)) return ending('reform');
      L.aff -= 20; p.church -= 30; p.susp += 20;
      showModal({ title: '時期尚早', npc: 'luther', text: 'ルターは迷い、改革の動きは教会に察知された。あなたへの監視が強まった。（ルター-20・教会-30・嫌疑+20）', choices: [{ label: '閉じる' }] });
    } }, { label: '今はやめる', cls: 'gray' }] });
}

// ---------- 人物への行動 ----------
const WEAK = ['教会法で禁じられた利息で金を貸している', '修道院の財産を私的に流用している', '禁書を密かに所持している', '聖職を金で買っていた', '若い頃の異端的な草稿を隠している', '愛人との間に子がいる', '師の写本を盗用して論文を書いた'];
function npcCmds(id) {
  const d = D(id), n = N(id), p = G.p, here = cityHere(id);
  if (!n.alive) return [];
  const c = [];
  if (!here) return c;
  c.push({ label: '交流する', fn: () => act(5, () => { n.aff += 3 + p.stats.rhet / 25; toast(`${d.name}と語り合った（友好度↑）`); }) });
  c.push({ label: '贈り物をする（20）', disabled: p.money < 20, fn: () => { p.money -= 20; n.aff += 8; toast('贈り物をした（友好度+8）'); render(); } });
  if (scholar(id) && !n.disgraced) {
    const common = d.fields;
    c.push({ label: '共同研究（友好度55以上）', disabled: n.aff < 55, fn: () => chooseField(common, f => act(10, () => { const r = p.research[f]; const g = 15 + d.ab / 8; r.g1 = Math.min(150, r.g1 + g); r.g2 = Math.min(150, r.g2 + g); n.prog[f] += 10; n.aff += 3; toast(`${d.name}と${FIELDS[f].name}を共同研究（+${Math.round(g)}）`); })) });
    c.push({ label: '論文を献呈する', disabled: !totalPub(), fn: () => { const m = (d.stance === 'separate' || d.stance === 'reform') === (slant() === 's') ? 10 : 4; n.aff += m + (id === 'luther' && slant() === 's' ? 6 : 0); passDays(3); toast(`論文を献呈した（友好度+${m}）`); } });
    c.push({ label: '公開批判する（討論）', fn: () => debate(id, '公開批判', win => { passDays(10); n.aff -= 15; if (win) { p.fame += 5; d.fields.forEach(f => n.prog[f] = Math.max(0, n.prog[f] - 20)); if (!isCleric() && d.stance === 'church') { p.church -= 8; p.susp += 5; } if (isCleric()) p.merit += 5; toast('論破した！名声+10'); } else { p.fame = Math.max(0, p.fame - 8); toast('逆にやり込められた……'); } }) });
    c.push({ label: '写本を盗む（妨害）', fn: () => act(10, () => {
      const f = pick(d.fields); if (chance(0.45 + p.stats.obs / 300)) { n.prog[f] = Math.max(0, n.prog[f] - 40); p.research[f].g1 = Math.min(150, p.research[f].g1 + 20); p.secrets++; toast(`${d.name}の${FIELDS[f].name}のノートを盗んだ（相手の研究-40・自分の講読+20）`); }
      else { n.aff -= 40; p.fame = Math.max(0, p.fame - 15); p.secrets++; Q.push({ title: '発覚', npc: id, text: `写本を盗もうとしたところを見つかった！\n「恥を知れ！」\n\n${d.name}の友好度-40、名声-15。噂はすぐに広まるだろう。` }); }
    }) });
    if (n.aff >= 70) c.push({ label: '次の審査での支持を頼む', fn: () => { n.bound = Math.max(n.bound, 1); n.aff -= 5; toast(`${d.name}が次の審査で賛成を約束した。`); render(); } });
  }
  c.push({ label: '弱みを探る（25）', disabled: p.money < 25 || n.weak, fn: () => act(10, () => { p.money -= 25; if (chance(0.4 + p.stats.rhet / 300)) { n.weak = pick(WEAK); toast(`弱みを掴んだ：${n.weak}`); } else { n.aff -= 10; toast('探りを入れたが、気づかれたかもしれない……'); } }) });
  if (n.weak) c.push({ label: `恐喝する（${n.weak}）`, cls: 'red', fn: () => blackmail(id) });
  if (isCleric() && p.rank >= 1 && ['separate', 'reform'].includes(d.stance) && !n.disgraced) c.push({ label: '異端審問にかける', cls: 'red', fn: () => inquisition(id) });
  return c;
}
function blackmail(id) {
  const d = D(id), n = N(id), p = G.p;
  showModal({ title: `${d.name}を恐喝する`, npc: id, text: `「${n.weak}――このことを世間に知られたくはないだろう？」\n\n何を要求する？（友好度-30、秘密+1）`,
    choices: [
      { label: '金を出させる', fn: () => { const g = ri(40, 90); p.money += g; n.aff -= 30; p.secrets++; toast(`${g}フローリンを巻き上げた。`); } },
      { label: '次の2回の審査で賛成させる', fn: () => { n.bound = 2; n.aff -= 30; p.secrets++; toast(`${d.name}は渋々賛成を約束した。`); } },
      { label: '1年間、自分への批判をやめさせる', fn: () => { n.cowed = 12; n.hasDirt = false; n.aff -= 30; p.secrets++; toast(`${d.name}は口を閉ざした。`); } },
      ...(D(id).stance === 'church' && !isCleric() ? [{ label: '嫌疑をもみ消させる（嫌疑-30）', fn: () => { p.susp = Math.max(0, p.susp - 30); n.aff -= 30; p.secrets++; toast('嫌疑がもみ消された。'); } }] : []),
      { label: 'やめる', cls: 'gray' }] });
}
function inquisition(id) {
  const d = D(id), n = N(id), p = G.p;
  debate(id, '異端審問', win => {
    passDays(15);
    if (!win) { p.merit = Math.max(0, p.merit - 5); p.fame = Math.max(0, p.fame - 10); n.aff -= 20; toast(`${d.name}を有罪にできなかった……`); return; }
    p.merit += 20; p.fame += 8; addReason(p.city, -4); n.disgraced = true; d.fields.forEach(f => n.prog[f] = 0);
    const ch = [{ label: '撤回させて釈放する', fn: () => { log(`${d.name}に説を撤回させた。`); } }];
    if (p.rank >= 2) ch.unshift({ label: '火刑に処す（功績+15・改革の機運+5）', cls: 'red', fn: () => { n.alive = false; p.merit += 15; G.reform += 5; log(`${d.name}を火刑に処した。`); } });
    showModal({ title: '有罪', npc: id, text: `${d.name}は異端の罪で有罪となった。`, choices: ch });
  });
}

// ---------- 勝敗 ----------
function checkEnd() {
  const p = G.p;
  if (G.over) return;
  if (p.health <= 0) return gameOver('death');
  if (isCleric()) {
    if (p.rank === 5 && globalReason() <= 25) return ending('pope');
    if (G.reform >= 100 && G.flags.theses && active('luther') && !N('luther').disgraced) return ending('cleric_lose');
  }
  if (yearIdx() >= GAME_YEARS) return ending('time');
}
function ending(kind) {
  G.over = true; Q.length = 0;
  const p = G.p;
  const T = {
    reform: ['宗教改革 ― 理性の解放', 'luther', 'worms', `ルターは立ち上がった。\n「我ここに立つ。他になしあたわず」\n\nあなたが築いた理性の領域と、印刷された無数の論文が、改革の炎を全ヨーロッパに広げた。教会はもはや人々の思想を一手に支配することはできない。\n\n信仰は信仰の領域へ、理性は理性の領域へ――。あなたの唯名論の剃刀は、千年続いた教会の思想支配を断ち切ったのだ。\n\n【勝利：分離派エンディング】`],
    summa: ['大全の公認 ― 理性が信仰を導く時代', null, 'lecture', `ローマで、あなたの「大全」が教会の公式の教えとして認められた。\n\n以後、神学者は誰もがあなたの論理を学ばねば一行も書けない。信仰は理性の言葉で語られ、理性の審判を受ける。教会はあなたの哲学なしには立てなくなった。\n\n「神学の侍女」は、いつのまにか女主人となっていた――。\n\n【勝利：調和派エンディング】`],
    pope: ['聖ペトロの座 ― 信仰の千年王国', null, 'oldpeter', `教皇となったあなたのもと、異端は沈黙し、大学は再び神学に仕えるようになった。\n\nヨーロッパの民は教会の鐘とともに起き、祈り、眠る。理性の毒は封じ込められ、信仰の時代はなお長く続くだろう。\n\n【勝利：聖職者エンディング】`],
    cleric_lose: ['宗教改革 ― 割れたキリスト教世界', 'luther', 'worms', `ルターの言葉は印刷機に乗ってドイツ中に広まり、もはや誰にも止められなかった。\n\n北の諸侯は次々に教皇から離反し、キリスト教世界は二つに引き裂かれた。あなたが守ろうとした「唯一の教会」は、もう戻らない。\n\n【敗北】`],
    time: ['生涯の終わり', null, 'scriptorium', `${p.name}は${p.age}歳で静かに筆を置いた。\n\n名声：${Math.round(p.fame)}　発見：${totalFound()}　論文：${totalPub()}\nヨーロッパの理性度：${Math.round(globalReason())}\n\n${isCleric() ? `位階：${RANKS[p.rank]}` : `教会との関係：${Math.round(p.church)}`}\n\n歴史はあなたの名を${p.fame > 400 ? '長く記憶するだろう' : 'やがて忘れていくだろう'}。`],
  }[kind];
  log(T[0]);
  showModal({ title: T[0], npc: T[1], scene: T[2], text: T[3], choices: [{ label: 'タイトルへ', fn: () => { localStorage.removeItem(SAVE_KEY); titleScreen(); } }] });
}
function gameOver(kind) {
  G.over = true; Q.length = 0;
  const p = G.p;
  const T = {
    death: ['死', `${p.name}は${p.age}歳で世を去った。`],
    assassinated: ['暗殺', `${p.name}は刺客の刃に倒れた。\n教会に逆らう者の末路として、その死は長く語り継がれた。\n\n――護衛を増やし、強い庇護者を得ていれば……。`],
    burned: ['火刑', `脱獄は失敗した。\n${p.name}は広場に引き出され、薪の上で炎に包まれた。著作はすべて焼き捨てられた。`],
    martyr: ['殉教', `「たとえ私を焼いても、真理は焼けない」\n\n${p.name}は信念を曲げず、火刑台で生涯を終えた。その最期は人々の心に深く刻まれ、ヨーロッパの理性度が上がった。\n\nだが、あなたの研究はここで終わった。`],
  }[kind];
  log(T[0]);
  render();
  showModal({ title: `【ゲームオーバー】${T[0]}`, scene: /火刑|殉教/.test(T[0]) ? 'husStake' : 'danse', text: T[1] + `\n\n名声：${Math.round(p.fame)}　発見：${totalFound()}　論文：${totalPub()}`, choices: [{ label: 'タイトルへ', fn: () => { localStorage.removeItem(SAVE_KEY); titleScreen(); } }] });
}

// ---------- セーブ ----------
function autosave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ G, Q: [] })); } catch (e) { } }
function load() { const s = localStorage.getItem(SAVE_KEY); if (!s) return false; G = JSON.parse(s).G; padResearch(); if (!G.wk) { G.slot = Math.round(G.day / 7.5); G.day = G.slot * 7.5; G.wk = 1; } if (G.p.inTown === undefined) { G.p.inTown = true; G.p.lon = CITIES[G.p.city].lon; G.p.lat = CITIES[G.p.city].lat; } UI.panel = null; UI.building = null; ENG.towns = {}; ENG.town = null; ENG.mode = 'world'; closeModal(); $('#title').innerHTML = ''; $('#title').classList.add('hidden'); render(); return true; }

