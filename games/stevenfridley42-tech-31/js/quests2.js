// ===== 研究の任務（第10段階）：新しい18種 =====
Object.assign(QTYPE_JP, { library: '閉架から持ち出す', inquis: '審問所の記録から取り戻す', rival: 'ライバルから聞き出す', black: '闇市で買う', patron: 'パトロンの資金で買う', court: '宮廷図書館で写す', ruin: '廃修道院で探す', witness: '証人から聞き出す', pilgrim: '巡礼路で受け取る', race: 'ライバルより先に手に入れる', eclipse: '月食を観測して記録する', herb: '薬草を集めて確かめる', dissect: '解剖して確かめる', cipher: '暗号を解いて探す', calc: '計算勝負で勝ち取る', quodl: '任意討論会で勝ち取る', recommend: '推薦状で借りる', scribe: '写字生に写させる' });
Object.assign(QTYPE_IC, { library: '📚', inquis: '⚖', rival: '🍺', black: '🕯', patron: '💰', court: '👑', ruin: '🏚', witness: '👁', pilgrim: '🥾', race: '🏇', eclipse: '🌘', herb: '🌿', dissect: '🫀', cipher: '🔐', calc: '🧮', quodl: '🗣', recommend: '✉', scribe: '✒' });
const QX = {};
const cityWith = types => Object.keys(CITIES).filter(id => CITIES[id].buildings.some(b => types.includes(b.type)));
const visL = L => L.filter(id => CITIES[id] && vis().includes(id));
const slotDate = s => { const m = Math.floor(s * 7.5 / 30); return `${START_YEAR + Math.floor(m / 12)}年${m % 12 + 1}月 第${s % 4 + 1}週`; };
const stars = n => '★'.repeat(1 + Math.min(4, n));
const nightAct = (A, label, fn, cls = 'green') => { if (G.tod !== 2) A.push({ label: '夜まで待つ', fn: () => waitUntil(2) }); else A.push({ label, cls, fn }); };
const dayAct = (A, label, fn, cls = 'green') => { if (G.tod === 2) A.push({ label: '朝まで待つ（夜は動けない）', fn: () => waitUntil(0) }); else A.push({ label, cls, fn }); };
function waitWeeks(cond, cost) { let n = 0; while (!cond() && n++ < 200 && !G.over) passDays(1); if (cost) G.p.money = Math.max(0, G.p.money - Math.ceil(n / 3) * cost); render(); toast('その日まで待った。'); }
function pickHolder(q, R) { const hs = qHolders(q.f), pref = hs.filter(d => d.fields.includes(q.f)); const h = (pref.length ? pref : hs)[Math.floor(R() * ((pref.length || hs.length) || 1))]; return h ? h.id : null; }
function sneakResult(q, r, sev, who) {
  const p = G.p;
  if (r.ok) act(5, () => { stat('obs', .6); if (r.seen) p.susp += 2 * sev; qFinish(q, r.q, r.seen ? '危うく見つかるところだったが、写本を抱えて抜け出した。' : '誰にも気づかれずに持ち出した。見事だ。'); });
  else if (r.how === 'leave') act(5, () => { q.cd = timeKey() + 1; toast('今夜は何も取らずに引き上げた。'); render(); });
  else act(5, () => {
    q.sec++;
    if (r.how === 'talk') qFail(q, `${who}に見つかったが、言い訳で切り抜けた。（警備が厳しくなった）`);
    else if (r.how === 'run') { p.susp += 3 * sev; qFail(q, `追われたが、闇に紛れて逃げ切った。（嫌疑+${3 * sev}・警備が厳しくなった）`); }
    else { p.susp += 8 * sev; p.fame = Math.max(0, p.fame - 5 * sev); p.health -= 6 * sev; qFail(q, `捕まって${who}の前に突き出された。（嫌疑+${8 * sev}・名声-${5 * sev}・健康-${6 * sev}）`, 4 + 2 * sev); }
    toast(q.notes[q.notes.length - 1]);
  });
}
function estWeeks(to) { const p = G.p, a = p.inTown ? CITIES[p.city] : p, b = CITIES[to]; const d = Math.hypot(a.lon - b.lon, (a.lat - b.lat) * 1.4); return Math.max(1, Math.ceil(d / 3.5 / (p.horse ? 1.4 : 1))); }

// ---------- 1. 図書館の閉架 ----------
QX.library = {
  init(q, R) { q.city = qPickCity(cityWith(['library']), R); q.keeper = { name: KEEPERS[Math.floor(R() * KEEPERS.length)], persona: PERSONAS[Math.floor(R() * PERSONAS.length)], city: q.city }; q.learned = []; },
  view(q, A, go, cool) {
    const p = G.p, steps = [{ t: `${cName(q.city)}の図書館へ`, done: here(q.city) }, { t: '閉架の鍵を手に入れる（なくても忍び込めるが警備が厳しい）', done: !!q.key }, { t: '夜の閉架に忍び込む', done: false }];
    let now = `「${q.item}」は${cName(q.city)}の図書館の閉架にある。司書の${q.keeper.name}は鍵を肌身離さず持っている。${q.learned.length ? `\nわかったこと：${q.learned.join('・')}` : ''}${cool}`;
    if (!here(q.city)) go(q.city);
    else if (!coolLeft(q)) {
      if (!q.key) {
        A.push({ label: '司書に取り入って鍵を借りる（交渉）', fn: () => mgNegotiate({ keeper: q.keeper, item: '閉架の鍵', gift: false, learned: q.learned }, r => { (r.learned || []).forEach(x => { if (!q.learned.includes(x)) q.learned.push(x); }); if (r.ok) act(5, () => { q.key = true; stat('rhet', .4); toast('「調べ物なら、今夜だけだぞ」閉架の鍵を借りられた。'); render(); }); else act(5, () => qFail(q, `${q.keeper.name}は鍵を渡さなかった。`, 2)); }) });
        const pr = clamp(.35 + p.stats.obs / 180, .2, .85);
        A.push({ label: `鍵の型を蝋で取る（成功${pc(pr)}）`, fn: () => act(5, () => { if (chance(pr)) { q.key = true; toast('司書がうたた寝している隙に、鍵を蝋に押し当てた。合鍵ができた！'); render(); } else { p.susp += 3; qFail(q, '蝋を押し当てているところを見咎められた。（嫌疑+3）', 2); } }) });
      }
      nightAct(A, `夜の閉架へ忍び込む（警備 ${stars(q.sec + (q.key ? 0 : 2))}${q.key ? '・鍵あり' : '・鍵なし'}）`, () => mgStealth({ map: LIB_MAP, level: q.sec + (q.key ? 0 : 2), item: q.item, owner: '図書館', title: `夜の図書館 ― ${cName(q.city)}の閉架`, kinds: ['司書', '夜番', '夜番', '夜番'] }, r => sneakResult(q, r, 1, '夜番')));
    }
    return { steps, now, acts: A };
  },
};
// ---------- 2. 異端審問の記録 ----------
QX.inquis = {
  init(q, R) { q.city = qPickCity(visL(['avignon', 'toledo', 'rome', 'paris', 'cologne', 'bologna']), R); q.who = ['エックハルト', 'オリヴィ', 'ベーヌのアモリー', 'ディナンのダヴィド'][Math.floor(R() * 4)]; },
  view(q, A, go, cool) {
    const p = G.p, steps = [{ t: `${cName(q.city)}の審問所へ`, done: here(q.city) }, { t: '修道服で変装する（任意）', done: !!q.disguise }, { t: '夜の記録庫に忍び込む（いちばん危険）', done: false }];
    let now = `「${q.item}」は${q.who}の審理の証拠として押収され、${cName(q.city)}の審問所の記録庫に眠っている。捕まれば、こちらも審問にかけられかねない。${cool}`;
    if (!here(q.city)) go(q.city);
    else if (!coolLeft(q)) {
      if (p.route === 'church' && (p.rank || 0) >= 2) A.push({ label: '審問官として記録の閲覧を申し出る', fn: () => act(5, () => { p.church = (p.church || 0) - 2; qFinish(q, .8, '位階にものを言わせ、正面から記録を閲覧した。誰も逆らえない。'); }) });
      if (!q.disguise) A.push({ label: 'ドミニコ会の修道服を手に入れる（15F・見つかりにくくなる）', dis: p.money < 15, fn: () => { p.money -= 15; q.disguise = true; toast('白と黒の修道服を手に入れた。これで審問所の廊下を歩いても目立たない。'); render(); } });
      nightAct(A, `夜の記録庫へ忍び込む（警備 ${stars(2 + q.sec)}${q.disguise ? '・変装' : ''}）`, () => mgStealth({ map: ARCH_MAP, level: 2 + q.sec, disguise: q.disguise, item: q.item, owner: '審問所', title: `夜の審問所 ― ${cName(q.city)}の記録庫`, kinds: ['審問官', '衛兵', '衛兵', '書記', '衛兵'] }, r => sneakResult(q, r, 2, '審問官')), 'red');
    }
    return { steps, now, acts: A };
  },
};
// ---------- 3. ライバルの覚え書き ----------
QX.rival = {
  init(q, R) { q.npc = pickHolder(q, R); if (!q.npc) { q.type = 'negotiate'; q.keeper = { name: KEEPERS[0], persona: PERSONAS[Math.floor(R() * 5)], city: qPickCity(cityWith(['library']), R) }; q.learned = []; } },
  view(q, A, go, cool) {
    const p = G.p, d = D(q.npc), nc = N(q.npc).city, aff = Math.round(N(q.npc).aff);
    const steps = [{ t: `${cName(nc)}の${d.name}を訪ねる`, done: here(nc) }, { t: '夜の酒場で酔わせて聞き出す', done: false }];
    let now = `${d.name}は「${q.item}」を読みこんで、覚え書きをつけているらしい。酒に目がないという噂だ。${cool}`;
    if (!here(nc)) go(nc);
    else if (!coolLeft(q)) {
      A.push({ label: `覚え書きを見せてほしいと頼む（友好度 ${aff}/70）`, dis: aff < 70, fn: () => act(5, () => { N(q.npc).prog[q.f] = (N(q.npc).prog[q.f] || 0) + 20; qFinish(q, .8, `${d.name}は快く見せてくれた。代わりにこちらの研究も話すことになったが……。`); }) });
      nightAct(A, `酒場で${d.name}と飲む`, () => mgDrink({ rival: d.name, item: q.item, i: q.i }, r => {
        if (r.ok) act(5, () => { stat('rhet', .4); qFinish(q, r.q, r.asleep ? '寝込んだ隙に覚え書きを書き写した。' : '酔った相手から、論の要を聞き出した。'); });
        else if (r.why === 'me') act(5, () => { p.health -= 5; p.money = Math.max(0, p.money - 3); qFail(q, '先に酔いつぶれた……。（健康-5・3F）', 2); });
        else act(5, () => { N(q.npc).aff -= 10; qFail(q, `${d.name}に怪しまれた。（友好度-10）`, 4); });
      }));
    }
    return { steps, now, acts: A };
  },
};
// ---------- 4. 禁書の闇取引 ----------
QX.black = {
  init(q, R) { q.city = qPickCity(visL(['venice', 'paris', 'toledo', 'constantinople', 'cologne', 'bologna', 'naples']), R); q.price = 30 + q.i * 6; },
  view(q, A, go, cool) {
    const p = G.p, steps = [{ t: `${cName(q.city)}で情報屋を見つける`, done: q.st >= 1 }, { t: '夜の闇市で本物の売り手を見抜く', done: false }, { t: '値切って買う', done: false }];
    let now = `「${q.item}」は禁書目録に載っている。手に入るのは${cName(q.city)}の闇市だけだ。相場は${q.price}フローリンほど。${cool}`;
    if (!here(q.city)) go(q.city);
    else if (!coolLeft(q)) {
      if (q.st === 0) A.push({ label: '情報屋に金を握らせる（5F）', dis: p.money < 5, fn: () => act(4, () => { p.money -= 5; q.st = 1; toast('「闇市は夜、港の倉庫だ。売り手は3人……本物は1人さ」'); render(); }) });
      else nightAct(A, '夜の闇市へ行く', () => mgBlack({ item: q.item, price: q.price }, r => {
        if (r.cancel) return;
        if (r.spy) return act(5, () => { p.susp += 12; q.st = 0; qFail(q, '密告者の罠だった！ 走って逃げた。（嫌疑+12）', 6); });
        if (!r.ok) return act(5, () => qFail(q, '売り手は闇に消えた。', 3));
        act(5, () => { p.money -= r.paid; if (r.genuine) { stat('auth', .4); qFinish(q, r.q, `${r.paid}フローリンで手に入れた。本物だ。`); } else qFinish(q, .2, `${r.paid}フローリンで買った。……だが、あとで偽物だとわかった。`, { fake: true }); });
      }));
    }
    return { steps, now, acts: A };
  },
};
// ---------- 5・6. パトロンの資金／宮廷図書館 ----------
function courtView(q, A, go, cool, mode) {
  const p = G.p, L = q.lord;
  const steps = [{ t: `${cName(q.city)}の宮廷へ`, done: here(q.city) }, { t: '宮廷の噂を集める（任意）', done: q.hints.length >= 2 }, { t: `${L.name}に謁見する`, done: false }];
  let now = mode === 'patron' ? `「${q.item}」は写本商が${q.price}フローリンで売っている。とても手が出ない。${cName(q.city)}の${L.name}に研究の資金を出してもらおう。` : `「${q.item}」は${cName(q.city)}の宮廷図書館にある。${L.name}の許しがなければ入れない。`;
  if (q.hints.includes('like')) now += `\n噂：${L.name}は${LIKE_HINT[L.like]}。`;
  now += cool;
  if (mode === 'patron' && p.inTown) A.push({ label: `自分の金で買う（${q.price}F）`, dis: p.money < q.price, fn: () => act(5, () => { p.money -= q.price; qFinish(q, .75, `${q.price}フローリンをはたいて買い取った。財布は空っぽだ。`); }) });
  if (!here(q.city)) go(q.city);
  else if (!coolLeft(q)) {
    if (q.hints.length < 2) A.push({ label: '酒場で宮廷の噂を集める（3F）', dis: p.money < 3, fn: () => act(4, () => { p.money -= 3; const h = q.hints.includes('like') ? 'kind' : 'like'; q.hints.push(h); toast(h === 'like' ? `「${L.name}かい？ ${LIKE_HINT[L.like]}って話だ」` : (L.kind === 'prelate' ? '「大司教さまは学問の話がお好きだ」' : '「宮廷じゃ、難しい神学の話は退屈がられるぜ」')); render(); }) });
    dayAct(A, `${L.name}に謁見する`, () => mgCourt({ lord: L, hints: q.hints, mode }, r => {
      if (r.ok) act(5, () => { p.fame += 2; stat('rhet', .5); qFinish(q, r.q, mode === 'patron' ? `${L.name}は研究に資金を出してくれた。その金で「${q.item}」を買い取った。` : `${L.name}の許しを得て、宮廷図書館で「${q.item}」を写させてもらった。`); if (mode === 'patron') p.money += Math.round(r.score * 1.5); });
      else act(5, () => qFail(q, '謁見はうまくいかなかった。しばらくは顔を出しにくい。', 4));
    }));
  }
  return { steps, now, acts: A };
}
QX.patron = { init(q, R) { q.lord = LORDS[Math.floor(R() * LORDS.length)]; q.city = qPickCity(cityWith(['palace', 'court', 'castle']), R); q.price = 45 + q.i * 8; q.hints = []; }, view: (q, A, go, cool) => courtView(q, A, go, cool, 'patron') };
QX.court = { init(q, R) { q.lord = LORDS[Math.floor(R() * LORDS.length)]; q.city = qPickCity(cityWith(['palace', 'court', 'castle']), R); q.hints = []; }, view: (q, A, go, cool) => courtView(q, A, go, cool, 'court') };
// ---------- 7. 廃修道院 ----------
QX.ruin = {
  init(q, R) { q.city = qPickCity(vis(), R); q.ruinName = ['聖マウルス', '聖ゲオルギウス', '聖ヒラリウス', '聖コルンバヌス'][Math.floor(R() * 4)] + '修道院の廃墟'; },
  view(q, A, go, cool) {
    const p = G.p, steps = [{ t: `${cName(q.city)}の近くへ`, done: here(q.city) }, { t: `${q.ruinName}で碑文を集める`, done: false }, { t: '地下墓所で院長の棺を当てる', done: false }];
    let now = `${cName(q.city)}の郊外に${q.ruinName}がある。最後の院長は「${q.item}」とともに葬られたという。${cool}`;
    if (!here(q.city)) go(q.city);
    else if (!coolLeft(q)) dayAct(A, 'たいまつを持って廃墟に入る（2F）', () => { if (p.money < 2) return toast('たいまつ代がない。'); p.money -= 2; mgRuin({ name: q.ruinName, item: q.item }, r => act(10, () => { p.health -= r.hurt || 0; if (r.ok) { stat('obs', .6); qFinish(q, r.q, '院長の棺から写本を持ち帰った。'); } else qFail(q, r.out ? '廃墟から引き返した。' : 'たいまつが尽き、手ぶらで戻った。', 2); })); });
    return { steps, now, acts: A };
  },
};
// ---------- 8. 証人探し ----------
QX.witness = {
  init(q, R) {
    const L = vis().filter(id => id !== G.p.city), c = []; while (c.length < 3 && L.length) c.push(L.splice(Math.floor(R() * L.length), 1)[0]);
    q.cities = c; q.hop = 0; q.right = [0, 1, 2].map(() => Math.floor(R() * 3)); q.tried = [[], [], []]; q.out = [];
    q.t = [0, 1, 2].map(() => Math.floor(R() * 3));
    const cand = [q.t.slice()]; for (let k = 0; k < 3; k++) { const c2 = q.t.slice(); c2[k] = (c2[k] + 1 + Math.floor(R() * 2)) % 3; cand.push(c2); }
    q.cands = shuf(cand, R);
  },
  view(q, A, go, cool) {
    const PL = ['宿屋の主人', '修道院の門番', '市場の古老'], KEYS = ['beard', 'habit', 'mark'];
    const steps = q.cities.map((c, j) => ({ t: `${cName(c)}で聞き込み`, done: q.hop > j })).concat([{ t: '老修道士を見つけ出す', done: false }]);
    let now = `「${q.item}」の行方を知るのは、昔それを写した老修道士だけだという。町から町へ足取りを追おう。${q.hop ? `\nわかった特徴：${q.t.slice(0, q.hop).map((v, k) => WTR[KEYS[k]][v]).join('・')}` : ''}${cool}`;
    const c = q.cities[Math.min(q.hop, 2)];
    if (!here(c)) go(c);
    else if (!coolLeft(q)) {
      if (q.hop < 3) PL.forEach((pl, j) => { if (!q.tried[q.hop].includes(j)) A.push({ label: `${pl}に尋ねる`, fn: () => act(4, () => {
        if (j === q.right[q.hop]) { const k = q.hop; q.hop++; const nx = q.cities[q.hop]; toast(`「その修道士なら覚えてるよ。${WTR[KEYS[k]][q.t[k]]}だった」${nx ? `\n「${cName(nx)}へ行くと言っていたな」` : '\n「この町の修道院に身を寄せているはずだ」'}`); log(`証人の手がかり：${WTR[KEYS[k]][q.t[k]]}`); }
        else { q.tried[q.hop].push(j); toast(`${pl}「さあ、知らないねえ」`); }
        render(); }) }); });
      else dayAct(A, '修道院で老修道士たちに会う', () => mgLineup({ known: 3, t: q.t, cands: q.cands, out: q.out }, r => act(4, () => { if (r.ok) qFinish(q, .85 - q.out.length * .1, '老修道士は写本のありかを教え、手紙を書いてくれた。'); else { q.out.push(r.j); qFail(q, '人違いだった。', 1); } })));
    }
    return { steps, now, acts: A };
  },
};
// ---------- 9. 巡礼路の書簡 ----------
QX.pilgrim = {
  init(q, R) { q.city = qPickCity(vis(), R); q.hermit = ['アントニウス', 'パウルス', 'ロムアルドゥス', 'ブルーノ'][Math.floor(R() * 4)]; },
  view(q, A, go, cool) {
    const p = G.p, steps = [{ t: `${cName(q.city)}へ`, done: here(q.city) }, { t: `巡礼路を行き、隠者${q.hermit}の庵へ`, done: false }];
    let now = `「${q.item}」の要点を記した古い書簡を、隠者${q.hermit}が預かっているという。庵は${cName(q.city)}から巡礼路を数日行った山の中。道中は物騒だ。${cool}`;
    if (!here(q.city)) go(q.city);
    else if (!coolLeft(q)) dayAct(A, '巡礼路を行く', () => mgRoad({ hermit: q.hermit, item: q.item }, r => act(10, () => { passDays(1); p.health -= r.hp || 0; p.money = Math.max(0, p.money - (r.money || 0)); if (r.faith) stat('faith', r.faith); if (r.ok) qFinish(q, r.q, `隠者${q.hermit}から書簡を受け取った。`); else qFail(q, '巡礼路を引き返した。', 3); })));
    return { steps, now, acts: A };
  },
};
// ---------- 10. 本の取り合い ----------
function raceLost(q, outbid) {
  const d = D(q.npc); q.type = 'steal'; q.st = 1; q.sec = 0;
  const m = outbid ? `${d.name}に競り負けた。こうなったら……盗み出すしかない。` : `間に合わなかった。「${q.item}」は${d.name}の手に渡った。こうなったら……盗み出すしかない。`;
  q.notes.push(m); log(m); toast(m); render();
}
QX.race = {
  init(q, R) { q.npc = pickHolder(q, R); const far = vis().filter(id => id !== G.p.city); q.city = far[Math.floor(R() * far.length)]; if (!q.npc) { q.type = 'appraise'; q.city = qPickCity(Object.keys(CITIES).filter(id => CITIES[id].academy || ['venice', 'florence'].includes(id)), R); } },
  view(q, A, go, cool) {
    const p = G.p, d = D(q.npc);
    if (q.st === 1 && timeKey() > q.due) { raceLost(q, false); return questView(q); }
    const steps = [{ t: '噂を確かめる', done: q.st >= 1 }, { t: `${d.name}より先に${cName(q.city)}へ`, done: here(q.city) && q.st >= 1 }, { t: '競売で競り勝つ', done: false }];
    let now;
    if (q.st === 0) { now = `「${q.item}」がどこかで競売にかけられるという噂がある。${d.name}も狙っているらしい。どこかの町の酒場で確かめよう。`; if (p.inTown) A.push({ label: '酒場で噂を確かめる（2F）', dis: p.money < 2, fn: () => act(4, () => { p.money -= 2; q.st = 1; const w = estWeeks(q.city); q.due = timeKey() + Math.ceil(w * 1.6 + 1) * 3; toast(`競売は${cName(q.city)}で開かれる！\n${d.name}はもう発ったらしい。${slotDate(Math.floor(q.due / 3))}までに着かないと先を越される。`); render(); }) }); else now += '\n（町に入ろう）'; }
    else {
      now = `${d.name}も${cName(q.city)}へ向かっている。期限：${slotDate(Math.floor(q.due / 3))}（あと約${Math.max(0, Math.ceil((q.due - timeKey()) / 3))}週）。${p.horse ? '' : '\n馬があれば速く着ける（厩舎で買える）。'}${cool}`;
      if (!here(q.city)) go(q.city);
      else A.push({ label: '競売に加わる', cls: 'green', fn: () => mgAuction({ rival: d.name, item: q.item, start: 12 + q.i * 3, rmax: 30 + q.i * 6 + Math.floor(Math.random() * 12) }, r => act(5, () => { if (r.ok) { p.money -= r.paid; qFinish(q, r.q, `${r.paid}フローリンで競り落とした。${d.name}の悔しそうな顔が目に浮かぶ。`); } else raceLost(q, true); })) });
    }
    return { steps, now, acts: A };
  },
};
// ---------- 11. 月食の観測 ----------
QX.eclipse = {
  init(q, R) { q.city = qPickCity(OBS_CITY, R); q.slot = (G.slot || 0) + 5 + Math.floor(R() * 6); q.item = '月食の観測記録'; },
  view(q, A, go, cool) {
    const p = G.p;
    if ((G.slot || 0) > q.slot) { const m = `月食を見逃した……。次の月食は${slotDate(q.slot + 24)}だ。`; q.slot += 24; q.notes.push(m); log(m); }
    const steps = [{ t: `暦によると、月食は${slotDate(q.slot)}の夜`, done: true }, { t: `その夜、${cName(q.city)}にいる`, done: here(q.city) }, { t: '影が月にかかる瞬間を記録する', done: false }];
    let now = `${cName(q.city)}の塔から月食を観測し、影の形と時刻を記録する。${(G.slot || 0) < q.slot ? `あと${q.slot - (G.slot || 0)}週。` : '今週だ！'}${cool}`;
    if (!here(q.city)) go(q.city);
    else if (!coolLeft(q)) {
      if ((G.slot || 0) < q.slot) { now += '\nほかの研究を進めながら待ってもいい。'; A.push({ label: 'その夜まで町で待つ（宿代 週2F）', fn: () => waitWeeks(() => (G.slot || 0) === q.slot && G.tod === 2, 2) }); }
      else nightAct(A, '月食を観測する', () => mgEclipse({ i: q.i }, r => act(5, () => { if (r.ok) { stat('obs', 1); qFinish(q, r.q, '月食の記録がとれた。地球の影の縁は丸い！'); } else { q.slot += 24; qFail(q, `記録がずれてしまった。次の月食は${slotDate(q.slot)}。`, 1); } })));
    }
    return { steps, now, acts: A };
  },
};
// ---------- 12. 薬草集め ----------
QX.herb = {
  init(q, R) { q.city = qPickCity(visL(['montpellier', 'naples', 'toledo', 'bologna', 'florence', 'cologne', 'salamanca', 'paris']), R); q.item = '薬草の効きめを確かめた記録'; },
  view(q, A, go, cool) {
    const p = G.p, steps = [{ t: `${cName(q.city)}の野へ`, done: here(q.city) }, { t: '本草書の記述どおりに薬草を摘む', done: false }];
    let now = `霊魂と体のつながりを論じるには、古い本草書の処方を自分で確かめる必要がある。${cName(q.city)}の郊外には薬草がよく育つ。毒草に気をつけよ。${cool}`;
    if (!here(q.city)) go(q.city);
    else if (!coolLeft(q)) dayAct(A, '野に出て薬草を摘む', () => mgHerb({ i: q.i }, r => act(5, () => { p.health -= (r.poison || 0) * 6; if (r.ok) { stat('obs', .6); qFinish(q, r.q, '処方の効きめを確かめ、記録をとった。'); } else qFail(q, `毒草にあたってしまった。（健康-${(r.poison || 0) * 6}）`, 2); })));
    return { steps, now, acts: A };
  },
};
// ---------- 13. 夜の解剖 ----------
QX.dissect = {
  init(q, R) { q.city = qPickCity(visL(['bologna', 'montpellier', 'paris', 'naples', 'salamanca']), R); q.item = '人体の解剖の所見'; },
  view(q, A, go, cool) {
    const p = G.p, steps = [{ t: `${cName(q.city)}へ`, done: here(q.city) }, { t: '遺体を手に入れる', done: q.st >= 1 }, { t: '夜の解剖室で、ガレノスと見比べる', done: false }];
    let now = `霊魂が宿る体を、千年前のガレノスの書物はどこまで正しく書いているのか。${cName(q.city)}の医学部で確かめよう。${cool}`;
    if (!here(q.city)) go(q.city);
    else if (!coolLeft(q)) {
      if (q.st === 0) {
        A.push({ label: '処刑人から遺体を買い取る（20F・嫌疑+3）', dis: p.money < 20, fn: () => act(4, () => { p.money -= 20; p.susp += 3; q.st = 1; toast('処刑人は黙って荷車を指さした。今夜のうちに……'); render(); }) });
        A.push({ label: `医学部の教授に頼む（名声 ${Math.round(p.fame)}/30）`, dis: p.fame < 30, fn: () => act(5, () => { q.st = 1; toast('「公開解剖のあとでよければ」教授は許してくれた。'); render(); }) });
      } else nightAct(A, '夜の解剖室で遺体を開く', () => mgDissect({ i: q.i }, r => act(5, () => { if (r.ok) { stat('obs', 1); qFinish(q, r.q, 'ガレノスの誤りを書き留めた。'); } else { q.st = 0; qFail(q, '所見をまとめきれなかった。遺体は返さねばならない。', 2); } })));
    }
    return { steps, now, acts: A };
  },
};
// ---------- 14. 暗号解読 ----------
QX.cipher = {
  init(q, R) { q.city = qPickCity(cityWith(['library', 'order', 'church']), R); q.ph = Math.floor(R() * CIPHERS.length); q.hide = qPickCity(cityWith(['church']).filter(id => id !== q.city), R); },
  view(q, A, go, cool) {
    const p = G.p, C = CIPHERS[q.ph], steps = [{ t: `${cName(q.city)}で暗号の手紙を見つける`, done: q.st >= 1 }, { t: `暗号を解く${q.i >= 4 ? '（二重の暗号）' : ''}`, done: q.st >= 2 }, { t: q.st >= 2 ? `${cName(q.hide)}の${C.place}を探る` : '隠し場所を探る', done: false }];
    let now = q.st === 0 ? `「${q.item}」を隠した修道士が、ありかを暗号の手紙に残したという。手紙は${cName(q.city)}の古文書の中だ。` : q.st === 1 ? '暗号の手紙は手元にある。文字のずれを見抜いて読もう。' : `暗号は「${C.jp}」。${cName(q.hide)}の${C.place}だ！`;
    now += cool;
    if (q.st === 0) { if (!here(q.city)) go(q.city); else A.push({ label: '古文書の束から手紙を探す（3F）', dis: p.money < 3, fn: () => act(5, () => { p.money -= 3; q.st = 1; toast('羊皮紙の束の中に、意味の通らない文字列が並ぶ手紙を見つけた。'); render(); }) }); }
    else if (q.st === 1) { if (p.inTown && !coolLeft(q)) A.push({ label: '暗号を解く', cls: 'green', fn: () => mgCipher({ i: q.i, ph: q.ph }, r => act(5, () => { if (r.ok) { stat('logic', .6); q.st = 2; q.cq = r.q; toast(`解けた！「${r.jp}」\n${cName(q.hide)}の${r.place}だ。`); render(); } else qFail(q, '暗号が解けなかった。', 1); })) }); else if (!p.inTown) now += '\n（町の中で解こう）'; }
    else { if (!here(q.hide)) go(q.hide); else dayAct(A, `${C.place}を探る`, () => act(5, () => qFinish(q, q.cq || .7, `${C.place}から、油布に包まれた「${q.item}」が出てきた！`))); }
    return { steps, now, acts: A };
  },
};
// ---------- 15. 計算勝負 ----------
QX.calc = {
  init(q, R) { q.city = qPickCity(visL(['venice', 'florence', 'bologna', 'toledo', 'constantinople', 'naples', 'cologne']), R); q.merchant = ['両替商ピエトロ', '銀行家の手代ジョヴァンニ', '商人ランフランコ', '両替商ヨセフ'][Math.floor(R() * 4)]; },
  view(q, A, go, cool) {
    const p = G.p, steps = [{ t: `${cName(q.city)}の${q.merchant}を訪ねる`, done: here(q.city) }, { t: '計算勝負に勝つ', done: false }];
    let now = `${q.merchant}は「${q.item}」を持っている。売る気はないが、「算盤より速く計算できる学者がいたら、くれてやる」と豪語しているそうだ。${cool}`;
    if (!here(q.city)) go(q.city);
    else if (!coolLeft(q)) A.push({ label: '計算勝負を挑む（賭け金10F）', cls: 'green', dis: p.money < 10, fn: () => mgCalc({ i: q.i, merchant: q.merchant }, r => act(5, () => { if (r.ok) { stat('logic', .6); p.fame += 1; qFinish(q, r.q, `${q.merchant}は約束を守った。`); } else { p.money -= 10; qFail(q, '計算勝負に負けた。（10F失った）', 2); } })) });
    return { steps, now, acts: A };
  },
};
// ---------- 16. 任意討論会 ----------
QX.quodl = {
  init(q, R) { q.city = qPickCity(Object.keys(CITIES).filter(id => CITIES[id].academy), R); q.npc = pickHolder(q, R); },
  view(q, A, go, cool) {
    const p = G.p, opp = q.npc ? D(q.npc).name : '若き教師', steps = [{ t: `${cName(q.city)}の大学へ`, done: here(q.city) }, { t: `任意討論会で${opp}に勝つ`, done: false }];
    let now = `${cName(q.city)}の大学で、年に一度の任意討論会が開かれる。勝者には参事会から「${q.item}」が贈られるという。相手は${opp}だ。${cool}`;
    if (!here(q.city)) go(q.city);
    else if (!coolLeft(q)) dayAct(A, '任意討論会に出る', () => mgQuodl({ opp, i: q.i }, r => act(5, () => { if (r.ok) { p.fame += 4; stat('rhet', .6); qFinish(q, r.q, `聴衆は沸き立った。参事会が褒美に「${q.item}」を贈ってくれた。`); } else { p.fame = Math.max(0, p.fame - 2); qFail(q, '論戦に敗れた……。（名声-2）', 4); } })));
    return { steps, now, acts: A };
  },
};
// ---------- 17. 推薦状 ----------
QX.recommend = {
  init(q, R) {
    q.city = qPickCity(cityWith(['library', 'order']), R); q.mentor = MENTOR[G.p.route];
    const L = vis(), pc2 = () => L[Math.floor(R() * L.length)];
    const pool = [{ k: 'letter', city: pc2(), who: KEEPERS[Math.floor(R() * KEEPERS.length)] }, { k: 'wax' }, { k: 'lecture' }, { k: 'copy' }, { k: 'pray', city: qPickCity(cityWith(['church']), R) }];
    q.tasks = shuf(pool, R).slice(0, 3).map(t => ({ ...t, done: false }));
  },
  view(q, A, go, cool) {
    const p = G.p, m = q.mentor && D(q.mentor), mc = m && N(q.mentor).alive ? N(q.mentor).city : null, mn = m ? m.name : '師';
    const TT = t => ({ letter: `${cName(t.city)}の${t.who}に手紙を届ける`, wax: '上等な蜜蝋の蝋燭を届ける', lecture: '師の代わりに大学で講義をする', copy: '師の論考を清書する', pray: `${cName(t.city)}の大聖堂で、師の亡き友のために祈る` }[t.k]);
    const all = q.tasks.every(t => t.done);
    const steps = q.tasks.map(t => ({ t: TT(t), done: t.done })).concat([{ t: `${mn}に報告して推薦状をもらう`, done: !!q.letter }, { t: `${cName(q.city)}で推薦状を見せる`, done: false }]);
    let now = `「${q.item}」を持つ${cName(q.city)}の書庫は、紹介がなければ門前払いだ。${mn}は「三つ頼みを聞いてくれたら推薦状を書こう」と言う。${cool}`;
    if (!all) {
      const left = q.tasks.filter(t => !t.done);
      left.forEach(t => {
        if (t.k === 'letter' || t.k === 'pray') { if (!here(t.city)) go(t.city, `${cName(t.city)}へ向かう（${t.k === 'letter' ? '手紙' : '祈り'}）`); else A.push({ label: t.k === 'letter' ? `${t.who}に手紙を渡す` : '大聖堂で祈る', fn: () => act(4, () => { t.done = true; if (t.k === 'pray') stat('faith', .5); toast(t.k === 'letter' ? `${t.who}「おお、${mn}どのから！」` : '静かに祈りを捧げた。'); render(); }) }); }
        if (t.k === 'wax' && p.inTown) A.push({ label: '蜜蝋の蝋燭を買って送る（8F）', dis: p.money < 8, fn: () => act(4, () => { p.money -= 8; t.done = true; toast('上等な蜜蝋の蝋燭を師のもとへ送った。'); render(); }) });
        if (t.k === 'lecture' && p.inTown && CITIES[p.city].buildings.some(b => b.type === 'univ')) A.push({ label: '大学で代講する', fn: () => act(10, () => { t.done = true; p.fame += 1; toast('学生たちは熱心に聞いてくれた。'); render(); }) });
        if (t.k === 'copy' && p.inTown) A.push({ label: '師の論考を清書する（時間がかかる）', fn: () => act(10, () => { passDays(1); t.done = true; stat('auth', .4); toast('師の論考を一字一句清書した。学ぶところが多かった。'); render(); }) });
      });
      if (left.some(t => t.k === 'lecture') && !(p.inTown && CITIES[p.city].buildings.some(b => b.type === 'univ'))) now += '\n（代講は大学のある町で）';
    } else if (!q.letter) {
      if (mc && !here(mc)) go(mc, `${cName(mc)}の${mn}のもとへ`);
      else A.push({ label: `${mn}に報告する`, cls: 'green', fn: () => act(4, () => { q.letter = true; toast(`${mn}「よくやった。これを持っていきなさい」\n封蝋のついた推薦状を受け取った。`); render(); }) });
    } else { if (!here(q.city)) go(q.city); else A.push({ label: '推薦状を見せる', cls: 'green', fn: () => act(5, () => qFinish(q, .85, `推薦状を読んだ書庫番は、うやうやしく「${q.item}」を貸してくれた。`)) }); }
    return { steps, now, acts: A };
  },
};
// ---------- 18. 写字生集め ----------
QX.scribe = {
  init(q, R) { q.city = qPickCity(cityWith(['order', 'church', 'library']), R); q.pages = 220 + q.i * 30; q.due = q.i >= 4 ? 5 : 6; q.item = `「${q.item}」の写し`; },
  view(q, A, go, cool) {
    const p = G.p, steps = [{ t: `${cName(q.city)}の修道院へ`, done: here(q.city) || q.st >= 1 }, { t: `写字生を集めて、${q.due}週以内に写させる`, done: q.st >= 1 }, { t: '写しを受け取る', done: false }];
    let now = q.st === 0 ? `原本は${cName(q.city)}の修道院から${q.due}週だけ借りられる。そのあいだに写字生を雇って${q.pages}葉を写させよう。腕・速さ・給金はそれぞれ違う。` : `写字生たちが写している。${(G.slot || 0) >= q.ready ? '写しが仕上がった！' : `仕上がりまで あと${q.ready - (G.slot || 0)}週。ほかの研究を進めよう。`}`;
    now += cool;
    if (q.st === 0) { if (!here(q.city)) go(q.city); else A.push({ label: '写字生を集める', cls: 'green', fn: () => mgScribe({ pages: q.pages, due: q.due }, r => { if (r.cancel) return; act(5, () => { p.money -= r.cost; q.st = 1; q.ready = (G.slot || 0) + r.weeks; q.cq = r.q; toast(`${r.names.join('・')}を雇った。${r.weeks}週で仕上がる。`); render(); }); }) }); }
    else if ((G.slot || 0) >= q.ready) { if (!here(q.city)) go(q.city); else A.push({ label: '写しを受け取る', cls: 'green', fn: () => act(4, () => qFinish(q, q.cq, '写字生たちの写しを受け取った。原本は修道院に返した。')) }); }
    else if (here(q.city)) A.push({ label: 'できあがるまで待つ（宿代 週2F）', fn: () => waitWeeks(() => (G.slot || 0) >= q.ready, 2) });
    return { steps, now, acts: A };
  },
};

// ---------- 上の帯：いまの任務と、次にやること ----------
function activeQuest() {
  const p = G.p; if (!p.quests || !p.research) return null;
  const r = p.research[p.field];
  if (r && !fieldDone(p.field)) { const q = questOf(p.field, r.found, false); if (q && !q.done) return q; }
  return Object.values(p.quests).find(q => !q.done && p.research[q.f] && p.research[q.f].found === q.i && !fieldDone(q.f)) || null;
}
(() => {
  const _hud = renderHUD;
  renderHUD = function () {
    _hud();
    if (!G || G.over) return;
    const q = activeQuest(), hud = $('#hud'); if (!q || !hud) return;
    const v = questView(q), si = v.steps.findIndex(s => !s.done), st = v.steps[si < 0 ? v.steps.length - 1 : si];
    const ai = v.acts.findIndex(a => !a.dis), a = v.acts[ai];
    const label = a ? (a.go ? '行く' : 'やる') : '';
    const sub = a ? `いまやること：${a.label}` : (v.now.split('\n').pop() || '');
    const el = document.createElement('div'); el.className = 'qpill'; el.dataset.act = 'panel:quests';
    el.innerHTML = `<span class="ql">${QTYPE_IC[q.type]} 任務 <b>${Math.max(1, si + 1)}</b>/${v.steps.length}</span><span class="gtw"><span class="gt">${st.t}</span><span class="gs">▶ ${sub}</span></span>${a ? `<button class="go">${label}</button>` : ''}`;
    const b = el.querySelector('.go'); if (b) b.onclick = e => { e.stopPropagation(); questAct(q.k, ai); };
    hud.appendChild(el);
  };
})();
