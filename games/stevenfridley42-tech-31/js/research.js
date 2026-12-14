// ===== 研究：テーマ（各分野8つ）・研究の行動・道具・弟子・研究場所 =====
const TOPN = 8;
// 6〜8番目のテーマ（調和派 h ／ 分離派 s）
const MORE_TOPICS = [
  { h: [['存在の一義性', '「存在」は神と被造物に同じ意味で語られる、と論じて神を理性で知る道を開く。'], ['無限なる存在者の証明', '原因の系列から、無限で第一の存在者が在ることを厳密に論証する。'], ['神秘神学と理性', '理性の限界の先に、愛による神との合一を置く大きな体系。']],
    s: [['否定神学の徹底', '神について言えるのは「〜でない」ことだけだと突き詰める。'], ['反対物の一致', '無限なる神において、最大と最小は一致する。'], ['知ある無知', '自分が知らないことを知ってはじめて、人は神に近づける。']] },
  { h: [['形相の多数性論争', '一つの実体に形相はいくつあるのかを論じ尽くす。'], ['形相的区別', '事物の中の区別は、実在的でも思考上でもない第三の区別だと示す。'], ['類比の形而上学', '類比によって神と被造物をつなぐ形而上学を完成させる。']],
    s: [['関係の非実在', '関係は事物とは別の実在ではなく、心が結ぶものにすぎない。'], ['記号としての概念', '概念は心の中の自然な記号で、普遍とはその記号の働きだと説く。'], ['唯名論の体系', '「近代の道」の形而上学を一つにまとめる。']] },
  { h: [['能動知性の働き', '能動知性が感覚像から普遍を抽き出す仕組みを解き明かす。'], ['至福直観論', '死後の魂が神を直接見ることの意味を論じる。'], ['魂の諸能力の体系', '知性・意志・感覚の関係を一つの体系にまとめる。']],
    s: [['身体なき知性への疑い', '知性も身体なしには働けないと論じ、魂の不死に疑問を投げる。'], ['感覚の確実性', '直観的認識による感覚の確かさを、懐疑論に抗して論じる。'], ['自然学としての霊魂論', '魂の研究を神学から切り離し、自然学の一部として扱う。']] },
  { h: [['天の第五元素', '地上と天上の物質の違いを、創造の秩序として説明する。'], ['時間と永遠', '世界は永遠か、時とともに始まったのかを信仰と調和させる。'], ['創造の自然学', '自然の法則を、神が定めた秩序として体系化する。']],
    s: [['真空の可能性', '神が全能なら真空も作れる、と自然の「真空嫌悪」を疑う。'], ['平均速度の定理', '加速する運動を数で表し、平均速度の定理を導く。'], ['無限の宇宙', '天球の外に果てはないかもしれない、と宇宙の広さを考える。']] },
  { h: [['視覚の「種」の理論', '物は「種（スペキエス）」を放ち、それが目に届いて見える。'], ['天文表の改訂', '古い天文表を観測で正し、暦の誤りを示す。'], ['数の神学', '数と比例の調和の中に、創造主の知恵を読む。']],
    s: [['質の強度の図形化', '熱さや速さの強さを、グラフのような図で表す。'], ['無限級数', '無限に続く足し算が、有限の値になることを示す。'], ['観測にもとづく宇宙論', '書物ではなく観測から、天の運動を組み立て直す。']] },
  { h: [['枢要徳の体系', '賢慮・正義・勇気・節制の四つの徳を整理する。'], ['友愛と共同体', '人は共同体の中でこそ善く生きられると論じる。'], ['至福の倫理学', '人生の目的は神を見る幸福にあり、徳はその道だと示す。']],
    s: [['神の命令説', '善いのは神が命じたからであり、別の命令もありえたと論じる。'], ['自然権の発見', '人は生まれながらに、財産や自由への権利をもつ。'], ['良心の自由', 'たとえ誤っていても、自分の良心に従うことは正しい。']] },
  { h: [['教皇の間接的権力', '教皇は霊的な目的のためにだけ世俗に介入できると論じる。'], ['混合政体論', '君主・貴族・民衆の力を合わせた国が最もよいと示す。'], ['キリスト教世界の秩序', '教会と諸国が調和する、一つのキリスト教世界を構想する。']],
    s: [['平和の擁護者', '国の権威は市民から来て、教会は強制力を持たないと論じる。'], ['教会財産の批判', '教会は富を手放し、使徒の清貧に戻るべきだと説く。'], ['国家主権論', '王国は自らの法で立ち、外の権力に従わないと宣言する。']] },
  { h: [['誤謬論', '詭弁の種類を分け、正しい推論との違いを示す。'], ['神学的言語の規則', '神について語るときの言葉の使い方を規則にする。'], ['論理と啓示の調和', '論理学が神学の真理を守る道具であることを体系的に示す。']],
    s: [['帰結の理論', '「〜ならば〜」の推論の正しさを形式的に分類する。'], ['義務論（オブリガティオ）', '討論の規則として、矛盾なく答える方法を定める。'], ['命題の論理分析', '命題を分解し、何を指すかから真偽を決める。']] },
];
MORE_TOPICS.forEach((m, f) => { if (FIELDS[f].h.length < TOPN) { FIELDS[f].h.push(...m.h); FIELDS[f].s.push(...m.s); } });
// 6番目以降を始めるのに必要な能力
const FIELD_STAT = ['auth', 'logic', 'auth', 'obs', 'obs', 'rhet', 'rhet', 'logic'];
const STAT_JP = { logic: '論理', auth: '博識', obs: '観察', rhet: '弁論', faith: '信心' };
const TOPIC_REQ = [0, 0, 0, 0, 0, 50, 65, 80];
function topicReq(f, i) { return TOPIC_REQ[i] ? { k: FIELD_STAT[f], v: TOPIC_REQ[i] } : null; }
function topicOpen(f, i) { const q = topicReq(f, i); return !q || G.p.stats[q.k] >= q.v; }
function fieldDone(f) { return G.p.research[f].found >= TOPN; }
function blockMsg(f) { const r = G.p.research[f]; if (r.found >= TOPN) return 'この分野は極めた。'; const q = topicReq(f, r.found); if (q && !topicOpen(f, r.found)) return `次のテーマ『${discTitle(f, r.found)}』には${STAT_JP[q.k]}${q.v}以上が必要だ。`; return null; }
// 古いセーブを8テーマに広げる
function padResearch() {
  if (!G) return;
  G.p.research.forEach(r => { while (r.pub.length < TOPN) r.pub.push(0); });
  G.pub.forEach(a => { while (a.length < TOPN) a.push(null); });
  if (!G.p.equip) G.p.equip = [];
  if (G.p.equipOn === undefined) G.p.equipOn = true;
  if (!G.p.drafts) G.p.drafts = {};
  G.p.research.forEach((r, f) => r.pub.forEach((s, i) => { if (s === 1 && !G.p.drafts[f + '-' + i]) G.p.drafts[f + '-' + i] = { lg: 40, src: 40, sty: 40, fair: true, q: 40 }; }));
}

// ---------- 研究場所 ----------
const LAB_PLACES = {
  inn: { name: '宿の書斎', scene: 'study', note: '静かな書斎。どの研究も標準どおり。', mod: {} },
  univ: { name: '大学の講堂', scene: 'lecture', note: '学生と教師が集まる。討論・問題提起が1.3倍。', mod: { disp: 1.3, quaes: 1.3 } },
  library: { name: '図書館', scene: 'library', note: '写本が山ほどある。講読・校訂が1.3倍。', mod: { lect: 1.3, coll: 1.3 } },
  order: { name: '修道院の写字室', scene: 'cloister', note: '祈りの静けさ。瞑想が1.5倍、校訂が1.2倍。', mod: { med: 1.5, coll: 1.2 } },
  church: { name: '大聖堂の書庫', scene: 'nave', note: '神学の書が多い。瞑想が1.4倍、講読が1.1倍。', mod: { med: 1.4, lect: 1.1 } },
  chapel: { name: '礼拝堂の小部屋', scene: 'nave', note: '瞑想が1.3倍。', mod: { med: 1.3 } },
};
function labPlace() {
  const t = ENG.inside && ENG.inside.B.type;
  return LAB_PLACES[t] ? Object.assign({ key: t }, LAB_PLACES[t]) : Object.assign({ key: 'inn' }, LAB_PLACES.inn);
}

// ---------- 道具（本・器具のON/OFF） ----------
const EQUIP_SLOTS = 2;
function equipSlots() { return EQUIP_SLOTS + (typeof homeHas === 'function' && homeHas('library') ? 1 : 0); }
function equipped() { padResearch(); return G.p.equip.filter(id => G.p.items.includes(id)); }
function itemBonus(f) { if (!G.p.equipOn) return 0; return equipped().reduce((a, id) => { const it = ITEMS.find(x => x.id === id); return a + (it && it.fields.includes(f) ? it.bonus : 0); }, 0); }
function equipCost() { return G.p.equipOn ? equipped().length : 0; }
function toggleEquip(id) {
  const p = G.p; padResearch();
  if (p.equip.includes(id)) p.equip = p.equip.filter(x => x !== id);
  else { if (p.equip.length >= equipSlots()) p.equip.shift(); p.equip.push(id); }
  render();
}
function chooseEquip(slot) {
  const p = G.p, f = p.field;
  if (!p.items.length) return showModal({ title: '道具を置く', text: '書物も器具もまだ持っていない。\n書籍商（「書物を買う」）や製本屋の古本で手に入る。' });
  showModal({ title: `道具をセットする（${slot + 1}つ目の台）`, text: '研究机に置く本・器具を選ぶ。いまの分野に合うものほど効率が上がる。\n道具を使っている間は、研究のたびに灯り油とインク代が1つにつき1フローリンかかる。',
    choices: p.items.map(id => { const it = ITEMS.find(x => x.id === id); const fit = it.fields.includes(f); return { label: `${it.name}${fit ? `（${FIELDS[f].name}+${it.bonus}）` : '（この分野には効かない）'}${p.equip.includes(id) ? '【使用中】' : ''}`, fn: () => { padResearch(); p.equip = p.equip.filter(x => x !== id); p.equip.splice(slot, 0, id); p.equip = p.equip.slice(0, EQUIP_SLOTS); render(); } }; })
      .concat([{ label: 'この台を空ける', cls: 'gray', fn: () => { p.equip.splice(slot, 1); render(); } }, { label: '閉じる', cls: 'gray' }]) });
}

// ---------- テーマごとの必要量（見本：実験48/120・推理21/70のように） ----------
function need(f, i) {
  i = Math.min(i, TOPN - 1);
  const R = rngOf('need' + f + '-' + i), base = 90 + i * 14, bias = [.12, 0, .06, -.16, -.2, 0, .06, -.08][f];
  const t = clamp(1 + bias + (R() - .5) * .7, .55, 1.45);
  return { a: Math.round(base * t / 10) * 10, b: Math.round(base * (2 - t) / 10) * 10 };
}
const GAIN = 0.5; // 研究が早すぎたので伸びを半分に
function gAdd(f, k, v) { if (v > 0) v *= GAIN; const r = G.p.research[f], n = need(f, r.found), cap = (k === 1 ? n.a : n.b) * 1.5; r['g' + k] = Math.max(0, Math.min(cap, r['g' + k] + v)); }
function resReady(f) { const r = G.p.research[f], n = need(f, r.found); return r.g1 >= n.a && r.g2 >= n.b && !blockMsg(f); }
const ACT_SCALE = 0.5; // 朝昼夜で1週になったので、1回あたりの伸びを抑える
function setFx(key, title) { if (typeof FX !== 'undefined') FX.next = { key, title }; }

// ---------- 研究の行動 ----------
function resPrep(kind) {
  const p = G.p, f = p.field, r = p.research[f];
  const b = blockMsg(f); if (b && kind !== 'quaes') { toast(b); return null; }
  const cost = equipCost(); if (p.money < cost) { p.equipOn = false; toast('道具代が払えないので、道具を片づけた。'); }
  else p.money -= cost;
  const pl = labPlace(), m = pl.mod[kind] || 1;
  const eff = ACT_SCALE * (1 + itemBonus(f) / 20) * m * (1 - r.found * 0.05);
  return { p, f, r, eff, m };
}
function insight(f) { // ときどき、ひらめき
  if (!chance(0.04 + G.p.stats.logic / 3000)) return '';
  const k = 10 + ri(0, 10); gAdd(f, 1, k); gAdd(f, 2, k); if (typeof FX !== 'undefined') FX.flag = 'insight'; return `\nひらめいた！ 講読・論証 +${k}`;
}
const placeTag = m => m > 1 ? `（場所の効果×${m}）` : '';
function doLectio() {
  const x = resPrep('lect'); if (!x) return; const { p, f, r, eff, m } = x;
  const g = (8 + p.stats.auth / 5) * eff * rnd(0.8, 1.2);
  setFx('a_lectio', '講読');
  act(10, () => { gAdd(f, 1, g); stat('auth', 0.5); toast(`${FIELDS[f].name}の文献を読み込んだ${placeTag(m)}\n講読 +${Math.round(g)}　博識↑${insight(f)}`); });
}
function doCollatio() {
  const x = resPrep('coll'); if (!x) return; const { p, f, eff, m } = x;
  if (p.money < 4) return toast('写本を借りるお金（4）が足りない。');
  const g = (12 + p.stats.auth / 4) * eff * rnd(0.9, 1.2);
  setFx('a_coll', '写本の校訂');
  act(10, () => { p.money -= 4; p.health = Math.max(1, p.health - 2); gAdd(f, 1, g); stat('auth', 0.6); toast(`何冊もの写本を突き合わせ、写し間違いを正した${placeTag(m)}\n講読 +${Math.round(g)}　写本代 -4　健康 -2${insight(f)}`); });
}
function doQuaestio() {
  const x = resPrep('quaes'); if (!x) return; const { f, r, eff, m } = x;
  if (r.q >= 3) return toast('問いはもう十分に立てた。討論せよ。');
  setFx('a_quaes', '問題提起');
  act(5, () => { const add = m >= 1.3 ? 2 : 1; r.q = Math.min(3, r.q + add); gAdd(f, 2, 3); stat('logic', 0.3); toast(`「〜であるか？」と問いを立て、反論を並べた${placeTag(m)}\n問い ${'◆'.repeat(r.q)}${'◇'.repeat(3 - r.q)}（次の討論が ${Math.round(45 * r.q)}% 伸びる）　論証 +3`); });
}
function doDisputatio() {
  const x = resPrep('disp'); if (!x) return; const { p, f, r, eff, m } = x;
  const partner = NPCS.filter(d => cityHere(d.id) && !N(d.id).disgraced && d.fields.includes(f) && N(d.id).aff >= 60).sort((a, b) => b.ab - a.ab)[0];
  let g = (8 + p.stats.logic / 5 + p.stats.rhet / 10) * (1 + 0.45 * r.q) * eff * rnd(0.8, 1.2);
  if (partner) g *= 1.5;
  setFx('a_disp', '討論');
  if (typeof FX !== 'undefined') FX.partner = partner ? partner.id : null;
  act(10, () => {
    const q = r.q; gAdd(f, 2, g); r.q = 0; stat('logic', 0.5); stat('rhet', 0.3);
    if (partner) { N(partner.id).aff += 2; N(partner.id).prog[f] += 5; }
    toast(`${partner ? partner.name + 'と' : '学生たちと'}討論した${q ? `（立てた問い${q}つが効いた）` : ''}${placeTag(m)}\n論証 +${Math.round(g)}　論理↑ 弁論↑${partner ? '　友好度 +2' : ''}${insight(f)}`);
  });
}
function doObservatio() {
  const x = resPrep('obs'); if (!x) return; const { p, f, eff } = x;
  const fit = [3, 4].includes(f) ? 1.6 : [2].includes(f) ? 1 : .6;
  const g = (6 + p.stats.obs / 4) * fit * eff * rnd(0.8, 1.25);
  setFx('a_obs', '観察・実験');
  act(10, () => { gAdd(f, 2, g); gAdd(f, 1, g * .3); stat('obs', 0.8); if ([3, 4].includes(f) && slant() === 's') p.susp += 1;
    toast(`${fit > 1 ? '自分の目で確かめると、論証がぐっと進む' : fit < 1 ? 'この分野では、観察はあまり役に立たない' : '観察の結果を書き留めた'}\n論証 +${Math.round(g)}　講読 +${Math.round(g * .3)}　観察↑${[3, 4].includes(f) && slant() === 's' ? '　嫌疑 +1' : ''}${insight(f)}`); });
}
function doMeditatio() {
  const x = resPrep('med'); if (!x) return; const { p, f, eff, m } = x;
  const fit = [0, 2, 5].includes(f) ? 1.3 : 1;
  const g = (4 + p.stats.faith / 7) * fit * eff * rnd(0.8, 1.2);
  setFx('a_med', '祈りと瞑想');
  act(10, () => { gAdd(f, 1, g); gAdd(f, 2, g); p.health = Math.min(100, p.health + 4); p.susp = Math.max(0, p.susp - 1); stat('faith', 0.6); toast(`静かに祈り、問いを心の中で転がした${placeTag(m)}\n講読・論証 +${Math.round(g)}　健康 +4　嫌疑 -1　信心↑`); });
}
function doCommentatio() {
  const p = G.p, f = p.field, r = p.research[f], n = need(f, r.found);
  const b = blockMsg(f); if (b) return toast(b);
  if (r.g1 < n.a || r.g2 < n.b) return toast(`講読${n.a}・論証${n.b}にまだ届いていない。`);
  if (p.auto) return commWrite(null, []);
  sylOpen(sylBuild(f, r.found));
}
// grade: 3=見事 2=順序違い 1=片方だけ正しい 0=破綻 null=おまかせ
function commWrite(grade, notes) {
  const p = G.p, f = p.field, r = p.research[f], n = need(f, r.found);
  const rate = clamp(0.5 + (p.stats.logic + p.stats.auth) / 400 - r.found * 0.03 + itemBonus(f) / 100, 0.3, 0.95);
  const ok = grade >= 2 ? true : grade === 1 ? chance(rate * 0.6) : grade === null ? chance(rate * 0.9) : false;
  const bonus = grade === 3 ? { lg: 22, src: 8, sty: 6 } : grade === 2 ? { lg: 8 } : grade === 1 ? { lg: -6 } : {};
  const gtx = grade === 3 ? '見事な三段論法だ！' : grade === 2 ? '札は正しいが、順序が乱れていた' : grade === 1 ? '論証に穴があった' : grade === 0 ? '論証が破綻していた' : '（おまかせで書いた）';
  setFx('a_comm', grade === 3 ? '註解を書く ― 見事な論証' : '註解を書く');
  act(15, () => {
    if (grade !== null) toast(gtx + (notes.length ? '\n' + notes.join('\n') : ''));
    if (grade === 3) stat('logic', 1.5);
    if (ok) {
      const i = r.found; r.found++; r.pub[i] = 1; r.g1 = Math.max(0, r.g1 - n.a); r.g2 = Math.max(0, r.g2 - n.b);
      stat('logic', 1); stat('auth', 1); stat('obs', 0.5);
      padResearch(); p.drafts[dkey(f, i)] = { lg: Math.round(15 + p.stats.logic / 5), src: Math.round(12 + p.stats.auth / 5), sty: Math.round(10 + p.stats.rhet / 5), fair: false };
      const dd = p.drafts[dkey(f, i)]; for (const k in bonus) dd[k] = clamp(dd[k] + bonus[k], 0, 100);
      const taken = G.pub[f][i];
      if (typeof FX !== 'undefined') FX.flag = 'found';
      toast(`註解がまとまった ― 発見！\n『${discTitle(f, i)}』の草稿ができた`);
      Q.push({ title: '発見！', scene: 'scriptorium', text: `【${FIELDS[f].name}】テーマ${i + 1}『${discTitle(f, i)}』\n\n${FIELDS[f][slant()][i][1]}\n\n${taken ? `※ただし、すでに${D(taken).name}が同じ発見を発表している……。` : 'まだ荒い草稿にすぎない。研究室の「論文の推敲」で論理・典拠・文体を磨き、清書してから大学（学会）に提出しよう。\n磨くほど審査に通りやすく名声も上がるが、時間をかけすぎるとライバルに先を越される。'}${i + 1 < TOPN ? `\n\n次のテーマ『${discTitle(f, i + 1)}』が開いた。` : ''}` });
      log(`発見：『${discTitle(f, i)}』（草稿）`);
    } else { gAdd(f, 1, -n.a * .3); gAdd(f, 2, -n.b * .3); if (typeof FX !== 'undefined') FX.flag = 'fail'; toast(`註解に行き詰まった……書いた紙を丸めて捨てた\n講読 -${Math.round(n.a * .3)}　論証 -${Math.round(n.b * .3)}`); }
  });
}
function topicInfo(f, i) {
  const F = FIELDS[f], sl = slant(), r = G.p.research[f], q = topicReq(f, i), t = G.pub[f][i], n = need(f, i), d = G.p.drafts && G.p.drafts[dkey(f, i)];
  const st = i < r.found ? (r.pub[i] === 2 ? '論文として発表済み' : d && d.fair ? `清書済み・未発表（完成度${d.q}）。大学で提出しよう` : `草稿を推敲中（完成度${d ? draftQ(d) : '?'}）`) : i === r.found ? (topicOpen(f, i) ? '研究中' : `${STAT_JP[q.k]}${q.v}以上で研究できる`) : '前のテーマを発見すると開く';
  showModal({ title: `${F.icon} ${F.name} ― テーマ${i + 1}`, text: `『${F[sl][i][0]}』\n\n${F[sl][i][1]}\n\n状態：${st}\n必要な量：講読${n.a}・論証${n.b}${q ? `\n必要な能力：${STAT_JP[q.k]}${q.v}` : ''}${t && t !== 'player' ? `\n\n※${D(t).name}がすでに発表している（後から出すと評価が下がる）` : ''}`,
    choices: i === r.found && !fieldDone(f) ? [{ label: 'このテーマを研究する', cls: 'green', fn: () => { G.p.field = f; UI.labTab = 'lab'; if (UI.panel !== 'lab') togglePanel('lab'); render(); } }, { label: '閉じる', cls: 'gray' }] : [{ label: '閉じる', cls: 'gray' }] });
}

// ---------- 論文の推敲（論理・典拠・文体 → 清書 → 提出） ----------
const DRAFT_K = { lg: ['論理', 'logic', '詰める', '論証の筋道。抜けた前提を埋める'], src: ['典拠', 'auth', '補う', '聖書・教父・アリストテレスの引用。道具の本が効く'], sty: ['文体', 'rhet', '磨く', '読ませる言葉。審査員の心をつかむ'] };
function dkey(f, i) { return f + '-' + i; }
function draftQ(d) { return Math.round((d.lg + d.src + d.sty) / 3); }
function qGrade(q) { return q >= 90 ? '傑作' : q >= 75 ? '見事' : q >= 60 ? '良' : q >= 45 ? '並' : '粗い'; }
function paperQ(f, i) { const d = G.p.drafts && G.p.drafts[dkey(f, i)]; return d ? (d.q || draftQ(d)) : 50; }
function draftList() { padResearch(); const L = []; G.p.research.forEach((r, f) => r.pub.forEach((s, i) => { if (s === 1) L.push([f, i, G.p.drafts[dkey(f, i)]]); })); return L; }
function curDraft() { const L = draftList(); if (!L.length) return null; const x = L.find(([f, i]) => dkey(f, i) === UI.draft) || L[0]; UI.draft = dkey(x[0], x[1]); return x; }
function doRevise(k) {
  const x = curDraft(); if (!x) return toast('推敲する草稿がない。');
  const [f, i, d] = x, p = G.p, pl = labPlace(), K = DRAFT_K[k];
  if (d[k] >= 100) return toast(`${K[0]}はもう磨き抜かれている。`);
  const m = ({ lg: pl.mod.disp, src: pl.mod.lect, sty: pl.mod.med })[k] || 1;
  const cost = equipCost(); if (cost && p.money >= cost) p.money -= cost;
  const g = ACT_SCALE * 1.2 * (7 + p.stats[K[1]] / 6 + (k === 'src' ? itemBonus(f) / 2 : 0)) * m * rnd(0.8, 1.25);
  setFx('a_draft', `推敲：${K[0]}を${K[2]}`);
  if (typeof FX !== 'undefined') FX.draftK = k;
  act(10, () => { const was = d.fair; d[k] = Math.min(100, d[k] + g); d.fair = false; stat(K[1], 0.4);
    toast(`『${discTitle(f, i)}』の${K[0]}を${K[2]}${placeTag(m)}\n${K[0]} +${Math.round(g)} → 完成度 ${draftQ(d)}（${qGrade(draftQ(d))}）${was ? '\n書き直したので、清書し直しが必要' : ''}`); });
}
function doFair() {
  const x = curDraft(); if (!x) return; const [f, i, d] = x, p = G.p;
  if (d.fair) return toast('もう清書してある。大学（学会）で提出しよう。');
  if (Math.min(d.lg, d.src, d.sty) < 35) return toast('どれかの磨きが35未満。まだ清書できる段階ではない。');
  if (p.money < 5) return toast('上質な羊皮紙とインク代（5）が足りない。');
  setFx('a_fair', '清書');
  act(10, () => { p.money -= 5; d.fair = true; d.q = draftQ(d); stat('rhet', 0.3); toast(`『${discTitle(f, i)}』を上質な羊皮紙に清書した\n完成度 ${d.q}（${qGrade(d.q)}）　羊皮紙代 -5\n大学（学会）で提出できる`); });
}
function draftThreat(f, i) { return NPCS.filter(d => active(d.id) && !N(d.id).disgraced && d.fields.includes(f) && N(d.id).disc[f] === i).map(d => [d, Math.round(N(d.id).prog[f])]).sort((a, b) => b[1] - a[1]); }

// ---------- 研究室の画面（見本2を横長に） ----------
function labMsg(f, r) {
  const n = need(f, r.found), b = blockMsg(f), R = rngOf('lm' + timeKey() + f + r.found), P = a => a[Math.floor(R() * a.length)];
  const T = fieldDone(f) ? '' : `『${discTitle(f, r.found)}』`;
  if (b) return b + (fieldDone(f) ? P(['ほかの分野へ移ろう（≪ ≫）。', 'この道はもう歩き尽くした。次の分野へ。']) : P(['能力を鍛えるか、ほかの分野を進めよう。', 'いまの私には、まだ手の届かない問いだ。']));
  const d1 = n.a - r.g1, d2 = n.b - r.g2;
  if (d1 <= 0 && d2 <= 0) return P([`材料は揃った。「註解を書く」で${T}をまとめよう！`, `読むべきは読み、詰めるべきは詰めた。あとは書くだけだ。`, `いける……${T}の答えが見えてきた。筆をとろう。`]);
  if (r.q === 0 && d2 > 0 && R() < .35) return P(['問いがまだ立っていない。討論の前に問題提起をしておきたい。', 'いきなり討論しても空回りだ。まず「〜であるか？」を立てよう。']);
  if (d1 > 0 && d2 > 0) return P([`${T}……どこから手をつけたものか。まずは本を読もう。`, `${T}。先人は何と言っているのか、まず確かめたい。`, `新しい問いだ。講読で土台を作り、討論で鍛えよう。`, `${T}か。手ごわいが、面白い。`]);
  return d1 > 0 ? P([`もう少し文献を読み込む必要がありそうだ。（あと${Math.ceil(d1)}）`, `論は立つが、典拠が足りない。あと${Math.ceil(d1)}ほど読みたい。`, `アリストテレスはこの点をどう書いていたか……もう少し読もう。`])
    : P([`もう少し論証を詰める必要がありそうだな。（あと${Math.ceil(d2)}）`, `知識は足りた。あとは論を戦わせて鍛えるだけだ。（あと${Math.ceil(d2)}）`, `反論への答えがまだ弱い。討論か観察で詰めよう。`]);
}
function labField(d) { G.p.field = (G.p.field + 8 + d) % 8; render(); }
function labHTML() {
  padResearch();
  const tab = UI.labTab || 'lab', p = G.p, nd = draftList().length;
  const body = tab === 'draft' ? draftHTML() : tab === 'topics' ? topicsHTML() : labMainHTML();
  const tabs = [['lab', '研究'], ['draft', '論文の推敲', nd], ['topics', 'テーマ一覧']];
  return `<div class="lb"><div class="lbtop"><div class="lbtabs">${tabs.map(([k, t, n]) => `<button class="${tab === k ? 'on' : ''}" onclick="UI.labTab='${k}';render()" title="Tabキーで切り替え">${t}${n ? `<i>${n}</i>` : ''}</button>`).join('')}</div>
    <span class="lbdate">${dateStr()}</span><button class="autob ${p.auto ? 'on' : ''}" onclick="G.p.auto=!G.p.auto;render()" title="註解のパズルと研究中の出来事を自動で進める（少し効果が落ちる）">おまかせ <b>${p.auto ? 'ON' : 'OFF'}</b></button></div>
    <div class="lbbody">${body}</div></div>`;
}
// 研究：上＝分野の帯、中＝いまのテーマ、左＝場面と「問いと手がかり」、右＝行動（ゲージ入り）
function labMainHTML() {
  const p = G.p, f = p.field, r = p.research[f], F = FIELDS[f], sl = slant(), done = fieldDone(f), i = Math.min(r.found, TOPN - 1), n = need(f, r.found), pl = labPlace();
  const ready = resReady(f), eq = equipped(), blk = blockMsg(f), last = typeof FX !== 'undefined' && FX.last && FX.last.place === pl.key ? FX.last : null, url = last ? last.url : sceneURL(pl.scene);
  const keyOk = done || typeof questKeyOk !== 'function' || questKeyOk(f, r.found);
  const chips = FIELDS.map((G2, k) => { const rr = p.research[k], rd = resReady(k) && (typeof questKeyOk !== 'function' || questKeyOk(k, rr.found));
    return `<button class="lbf ${k === f ? 'on' : ''} ${fieldDone(k) ? 'done' : ''}" onclick="G.p.field=${k};render()" title="${G2.name}（${G2.sub}）">${G2.icon} ${G2.name}<em>${rr.found}/${TOPN}</em>${rd ? '<i title="註解が書ける">!</i>' : ''}</button>`; }).join('');
  const bar = (v, mx, cls) => { const full = v >= mx; return `<span class="lbg ${cls} ${full ? 'full' : ''}"><i style="width:${Math.min(100, v / mx * 100)}%"></i><em>${full ? '✓ 足りた' : `${Math.floor(v)} / ${mx}`}</em></span>`; };
  const act = (fn, key, name, sub, mod, g, cls = '', dis = false) => `<button class="lba ${cls}" onclick="${fn}()" ${dis ? 'disabled' : ''}><kbd>${key}</kbd><span class="lban"><b>${name}${mod && pl.mod[mod] > 1 ? `<i>×${pl.mod[mod]}</i>` : ''}</b><small>${sub}</small></span>${g || ''}</button>`;
  const sub = (fn, name, eff, mod) => `<button class="lbs" onclick="${fn}()" ${blk ? 'disabled' : ''}><b>${name}${pl.mod[mod] > 1 ? `<i>×${pl.mod[mod]}</i>` : ''}</b><small>${eff}</small></button>`;
  const slots = [...Array(equipSlots()).keys()].map(k => { const id = eq[k], it = id && ITEMS.find(x => x.id === id), fit = it && it.fields.includes(f);
    return `<button class="eqs1 ${it ? (fit ? 'fit' : 'unfit') : ''}" onclick="chooseEquip(${k})" title="${it ? it.name + (fit ? '（この分野に効く）' : '（この分野には効かない）') : '道具を置く'}"><img class="pix" src="${iconURL(it ? (id === 'astro' ? 'univ' : 'library') : 'lab')}" alt=""><span>${it ? (fit ? '+' + it.bonus : '×') : '＋'}</span></button>`; }).join('');
  const commSub = done ? 'この分野は極めた' : blk ? '能力が足りない' : !(r.g1 >= n.a && r.g2 >= n.b) ? `あと 講読${Math.max(0, Math.ceil(n.a - r.g1))}・論証${Math.max(0, Math.ceil(n.b - r.g2))}` : !keyOk ? '鍵がまだない（任務へ）' : '発見をまとめる！';
  return `<div class="lbfields">${chips}</div>
    <div class="lbhead"><div><small>${F.icon} ${F.name}（${F.sub}）　テーマ ${done ? TOPN : r.found + 1} / ${TOPN}</small><b>${done ? 'すべて発見した' : '『' + F[sl][i][0] + '』'}</b>${done ? '' : `<p>${F[sl][i][1]}</p>`}</div>${done ? '' : `<button onclick="topicInfo(${f},${i})">テーマ情報</button>`}</div>
    <div class="lbmain">
      <div class="lbL">
        <div class="lbpic"><img class="pix" src="${url}" alt=""><span class="lbplace">${pl.name}${Object.keys(pl.mod).length ? '　' + pl.note.split('。')[1] : ''}</span>${last ? `<span class="lblast">${last.title}</span>` : ''}
          <div class="lbsay">${portraitHTML(null, 44, 50)}<p>${labMsg(f, r)}</p></div></div>
        ${typeof clueBoxHTML === 'function' ? clueBoxHTML(f) : ''}
      </div>
      <div class="lbR">
        ${act('doLectio', 1, '講読', '本を読む', 'lect', bar(r.g1, n.a, 'g1'), '', !!blk)}
        ${act('doDisputatio', 2, '討論', r.q ? `問い${r.q}つで +${45 * r.q}%` : '論を戦わせる', 'disp', bar(r.g2, n.b, 'g2'), '', !!blk)}
        ${act('doQuaestio', 3, '問題提起', `問いを立てる　<span class="lbqd">${'◆'.repeat(r.q)}${'◇'.repeat(3 - r.q)}</span>　討論が強くなる`, 'quaes', '', '', r.q >= 3 || !!blk)}
        ${act('doCommentatio', 4, '註解を書く', commSub, '', '', 'gold' + (ready && !keyOk ? ' nokey' : ''), !ready)}
        <div class="lbmore ${UI.labMore ? 'open' : ''}"><button class="lba more" onclick="UI.labMore=!UI.labMore;render()"><kbd>5</kbd><span class="lban"><b>その他の研究</b><small>校訂・観察・瞑想・弟子・稼ぐ</small></span><span class="lbarr">${UI.labMore ? '▴' : '▾'}</span></button>
          ${UI.labMore ? `<div class="lbsubs" onclick="if(event.target.closest('button'))UI.labMore=false">${sub('doCollatio', '写本の校訂', '講読↑↑　健康-2', 'coll')}${sub('doObservatio', '観察・実験', [3, 4].includes(f) ? '論証↑↑（この分野に◎）' : '論証↑', 'obs')}${sub('doMeditatio', isCleric() ? '祈り' : '瞑想', '論証↑・心が落ち着く', 'med')}
            <div class="lbsrow"><button onclick="takePupil()">${p.pupil ? `弟子 ${p.pupil.name}` : '弟子をとる'}</button>${isCleric() ? '<button data-gen="sermon">説教する</button>' : '<button data-gen="copy">写本で稼ぐ</button>'}</div></div>` : ''}</div>
        <div class="lbfoot"><span class="lbeq"><label>道具</label>${slots}<button class="onoff ${p.equipOn ? 'on' : ''}" onclick="G.p.equipOn=!G.p.equipOn;render()" title="道具を使う（使うたびに費用がかかる）">${p.equipOn ? 'ON' : 'OFF'}</button></span><button class="lbrest" onclick="rest()">休む${todIdx() === 2 ? '<small>夜：よく眠れる</small>' : ''}</button></div>
      </div>
    </div>`;
}
function draftHTML() {
  const L = draftList(), x = curDraft(), p = G.p, sl = slant(), pl = labPlace();
  if (!x) return `<div class="drempty"><div class="bub">まだ草稿はない。研究室で講読と論証を積み、「註解を書く」で発見すると、ここに論文の草稿ができる。</div></div>`;
  const [f, i, d] = x, q = draftQ(d), th = draftThreat(f, i), taken = G.pub[f][i] && G.pub[f][i] !== 'player';
  const acad = p.inTown && CITIES[p.city].academy && (!CITIES[p.city].minYear || yearIdx() >= CITIES[p.city].minYear);
  const mods = { lg: pl.mod.disp, src: pl.mod.lect, sty: pl.mod.med };
  return `<div class="dr"><div class="drl"><div class="drh">草稿（${L.length}）</div>${L.map(([ff, ii, dd]) => `<button class="dri ${dkey(ff, ii) === UI.draft ? 'on' : ''}" onclick="UI.draft='${dkey(ff, ii)}';render()"><small>${FIELDS[ff].icon} ${FIELDS[ff].name}</small><b>${discTitle(ff, ii)}</b><em>${dd.fair ? `✉ 清書済 ${dd.q}` : `✎ 推敲中 ${draftQ(dd)}`}${G.pub[ff][ii] && G.pub[ff][ii] !== 'player' ? '　<span class="red">先取済</span>' : ''}</em></button>`).join('')}</div>
    <div class="drr"><div class="rlbanner"><small>${FIELDS[f].icon} ${FIELDS[f].name} ― テーマ${i + 1}</small><b>『${discTitle(f, i)}』</b></div>
      <div class="drg">${Object.entries(DRAFT_K).map(([k, K]) => `<div class="drk"><div class="drkn">【${K[0]}】<b>${Math.round(d[k])}</b>/100<small>${K[3]}</small></div><div class="cbar ${k === 'lg' ? 'blue' : k === 'src' ? 'green' : 'purple'}"><i style="width:${d[k]}%"></i></div><button class="btn" onclick="doRevise('${k}')" ${d[k] >= 100 ? 'disabled' : ''}><span class="rck">${{ lg: 1, src: 2, sty: 3 }[k]}</span>${K[0]}を${K[2]}<small>${STAT_JP[K[1]]}で伸びる${mods[k] > 1 ? ` <b>×${mods[k]}</b>` : ''}</small></button></div>`).join('')}</div>
      <div class="drq"><div class="drqv"><small>完成度</small><b>${q}</b><em>${qGrade(q)}</em></div>
        <div class="drqt">審査：賛成されやすさ <b>${signed((q - 50) * 0.5)}</b>　／　名声 <b>×${(0.5 + q / 100).toFixed(2)}</b><br>
          ${d.fair ? `<span class="green">✉ 清書済み（完成度${d.q}で提出）。</span>${acad ? '<a onclick="submitPaper()">この町の学会に提出する ▸</a>' : '大学（学会）のある町で提出できる。'}` : `<span class="dim">清書するには、3つとも35以上・羊皮紙代5フローリンが必要。清書した後に推敲すると、清書し直しになる。</span>`}<br>
          ${taken ? `<span class="red">※${D(G.pub[f][i]).name}がすでに発表した。急いでも評価は控えめになる。</span>` : th.length ? `<span class="red">ライバル：${th.slice(0, 3).map(([dd, pr]) => `${dd.name}（同じテーマを研究中・${pr}%）`).join('、')}</span>` : '<span class="dim">いまのところ、同じテーマを追うライバルは見当たらない。</span>'}${typeof ansNote === 'function' ? ansNote(d) : ''}</div>
        <button class="btn green fairb" onclick="doFair()" ${d.fair || Math.min(d.lg, d.src, d.sty) < 35 ? 'disabled' : ''}><span class="rck">4</span>清書する<small>羊皮紙代5F</small></button></div>
    </div></div>`;
}
// ---------- テーマ一覧 ----------
function topicsHTML() {
  padResearch();
  const p = G.p, sl = slant();
  const total = p.research.reduce((a, r) => a + r.found, 0), pubT = p.research.reduce((a, r) => a + r.pub.filter(x => x === 2).length, 0);
  const row = f => { const F = FIELDS[f], r = p.research[f], done = fieldDone(f), n = need(f, r.found), blk = blockMsg(f);
    const cells = [...Array(TOPN).keys()].map(i => {
      const s = r.pub[i], cur = i === r.found, q = topicReq(f, i), t = G.pub[f][i] && G.pub[f][i] !== 'player', d = p.drafts[dkey(f, i)];
      let cls = 'lock', in_ = q ? `<small>${STAT_JP[q.k].slice(0, 1)}${q.v}</small>` : '', tip = q ? `${STAT_JP[q.k]}${q.v}以上で開く` : '前のテーマを発見すると開く';
      if (s === 2) { cls = 'pub'; in_ = F.icon; tip = F[sl][i][0] + '（発表済み）'; }
      else if (s === 1) { cls = d && d.fair ? 'fair' : 'got'; in_ = d && d.fair ? '✉' : '✎'; tip = F[sl][i][0] + (d && d.fair ? '（清書済み）' : '（推敲中）'); }
      else if (cur && topicOpen(f, i)) { cls = 'cur'; in_ = `<b style="height:${Math.min(100, Math.min(r.g1 / n.a, r.g2 / n.b) * 100)}%"></b>${i + 1}`; tip = F[sl][i][0] + '（研究中）'; }
      return `<button class="tpc ${cls}" onclick="topicInfo(${f},${i})" title="テーマ${i + 1}：${tip}">${in_}${t ? '<i>先</i>' : ''}</button>`; }).join('');
    const now = done ? '<span class="dim">すべて発見した</span>' : blk ? `<span class="dim">${STAT_JP[topicReq(f, r.found).k]}${topicReq(f, r.found).v}が必要</span>` : `『${F[sl][r.found][0]}』<small>講読 ${Math.floor(r.g1)}/${n.a}・論証 ${Math.floor(r.g2)}/${n.b}</small>`;
    return `<div class="tpr ${f === p.field ? 'on' : ''}"><div class="tpn">${F.icon} ${F.name}<small>${F.sub}</small></div><div class="tpcs">${cells}</div><div class="tpnow">${now}</div>
      <button class="tpgo" onclick="G.p.field=${f};UI.labTab='lab';if(UI.panel!=='lab')togglePanel('lab');render()" ${done ? 'disabled' : ''}>${f === p.field ? '研究中' : 'この分野へ'}</button></div>`; };
  return `<div class="tp"><div class="tpsum"><b>これまでの発見 ${total} / ${TOPN * 8}</b><span>発表した論文 ${pubT}本</span><span class="tplg"><i class="pub"></i>発表済み <i class="fair"></i>清書済み <i class="got"></i>推敲中 <i class="cur"></i>研究中 <i class="lock"></i>まだ（数字は必要な能力）</span></div>
    ${[...Array(8).keys()].map(row).join('')}<div class="tphint">マスを押すとテーマの説明。右のボタンでその分野の研究へ。</div></div>`;
}
// ---------- 弟子 ----------
const PUPIL_NAMES = ['ヨハネス', 'ペトルス', 'ニコラウス', 'ヘンリクス', 'マルティヌス', 'アルノルドゥス', 'ラドゥルフス', 'ゴドフリドゥス'];
function takePupil() {
  const p = G.p;
  if (p.pupil) return showModal({ title: `弟子 ${p.pupil.name}`, text: `弟子は毎週、あなたの研究中のテーマを手伝う（講読・論証 +${pupilPow()}）。\n給金：月3フローリン`, choices: [{ label: '暇を出す', cls: 'gray', fn: () => { log(`弟子${p.pupil.name}に暇を出した。`); p.pupil = null; render(); } }, { label: '閉じる', cls: 'gray' }] });
  if (!CITIES[p.city].academy) return toast('弟子は大学のある町でとれる。');
  if (p.fame < 30) return toast('名声30以上でないと、弟子入りしたがる学生はいない。');
  if (p.money < 30) return toast('支度金（30）が足りない。');
  const name = PUPIL_NAMES[Math.floor(Math.random() * PUPIL_NAMES.length)];
  showModal({ title: '弟子をとる', text: `${CITIES[p.city].name}の学生${name}が弟子入りを願い出た。\n支度金30フローリン、給金は月3フローリン。\n弟子は毎週、研究中のテーマを手伝ってくれる。`, choices: [{ label: '弟子にする', cls: 'green', fn: () => { p.money -= 30; p.pupil = { name, lv: 1, wk: 0 }; log(`${name}を弟子にとった。`); render(); } }, { label: 'やめる', cls: 'gray' }] });
}
function pupilPow() { const u = G.p.pupil; return u ? 2 + u.lv : 0; }
function pupilWeek() {
  const p = G.p, u = p.pupil; if (!u || G.over) return;
  const f = p.field, r = p.research[f]; if (blockMsg(f)) return;
  const k = pupilPow() * (1 - r.found * 0.05); gAdd(f, 1, k); gAdd(f, 2, k);
  u.wk++; if (u.wk % 26 === 0 && u.lv < 5) { u.lv++; log(`弟子${u.name}が腕を上げた（手伝い +${pupilPow()}）。`); if (typeof talkPush === 'function') talkPush('pupil', pick([`先生、私も少しは役に立てるようになったでしょうか。`, `先生の註解、ようやく半分は分かるようになりました！`, `最近、写本の誤りがすぐ目につくようになりました。`])); }
}

// ---------- 研究室のキー操作 ----------
addEventListener('keydown', e => {
  if (!G || UI.panel !== 'lab' || (typeof FX !== 'undefined' && FX.busy) || !$('#modal').classList.contains('hidden')) return;
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  const k = e.key.toLowerCase(), tab = UI.labTab || 'lab';
  if (k === 'tab') { UI.labTab = { lab: 'draft', draft: 'topics', topics: 'lab' }[tab]; render(); e.preventDefault(); e.stopImmediatePropagation(); return; }
  const f = G.p.field;
  const map = tab === 'lab' ? { 1: doLectio, 2: doDisputatio, 3: doQuaestio, 4: () => resReady(f) ? doCommentatio() : toast('まだ註解は書けない。講読と論証を必要な量まで積もう。'), 5: () => { UI.labMore = !UI.labMore; render(); }, arrowleft: () => labField(-1), arrowright: () => labField(1) }
    : tab === 'draft' ? { 1: () => doRevise('lg'), 2: () => doRevise('src'), 3: () => doRevise('sty'), 4: doFair } : {};
  if (map[k]) { e.preventDefault(); e.stopImmediatePropagation(); map[k](); }
}, true);
