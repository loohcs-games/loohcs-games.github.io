// ===== 研究を「遊ぶ」：註解の三段論法パズル・研究中の出来事・おまかせ =====
// ---------- 三段論法の材料（主語S・媒概念M・述語P、4つ目が1なら否定の形） ----------
const SYL = [
  [['世界', '動かされるもの', '動かすものを必要とするもの'], ['被造物', '原因をもつもの', '第一原因に依存するもの'], ['秩序ある自然', '目的に向かうもの', '知性に導かれるもの'], ['神', '無限なるもの', '人間の言葉で言い尽くせるもの', 1]],
  [['「人間」という語', '多くのものに述語づけられるもの', '普遍'], ['この一頭の馬', '感覚で捉えられるもの', '個物'], ['概念', '心の中の記号', '心のはたらきに依存するもの'], ['名前', '音声にすぎないもの', '実在する本質', 1]],
  [['人間の魂', '普遍を知るもの', '物体を超えたはたらきをもつもの'], ['知性', '非物体的な能力', '滅びないもの'], ['感覚', '身体の器官を使うもの', '身体とともに衰えるもの'], ['魂', '部分をもたないもの', '分解して滅びるもの', 1]],
  [['この石', '重いもの', '下へ向かうもの'], ['天体', '第五元素でできたもの', '円を描いて動くもの'], ['火', '軽いもの', '上へ昇るもの'], ['真空', '抵抗のない場所', '有限の速さで通れる場所', 1]],
  [['虹', '光の屈折で生じるもの', '幾何学で説明できるもの'], ['鏡の像', '反射した光', '入射と等しい角をなすもの'], ['視覚', '光線によって起こるもの', '直線に沿うもの'], ['円', '角をもたない図形', '多角形', 1]],
  [['正義', '徳', '習慣によって身につくもの'], ['盗み', '他人の権利を害する行い', '罪'], ['意志による選択', '自由な行い', '責任を問われるもの'], ['強いられた行い', '意志に反するもの', '罰に値するもの', 1]],
  [['王国', '人々の共同体', '共通善を目的とするもの'], ['暴君', '法を踏みにじる支配者', '抵抗されうるもの'], ['法', '理性の命令', '共同体の同意を必要とするもの'], ['教会', '霊的な共同体', '剣で強制する権力', 1]],
  [['ソクラテス', '人間', '死すべきもの'], ['三角形', '図形', '面をもつもの'], ['「白い」という語', '付帯性を表す語', '本質を表さないもの'], ['石', '生命のないもの', '理性的なもの', 1]],
];
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function sylBuild(f, i) {
  const L = SYL[f], wantNeg = i >= 4 && chance(.5);
  const pool = L.filter(t => !!t[3] === wantNeg), t = pick(pool.length ? pool : L), neg = !!t[3];
  const [S, M, P] = t, X = pick(L.filter(x => x !== t))[1];
  const maj = neg ? `いかなる${M}も、${P}ではない` : `すべての${M}は、${P}である`;
  const min = `${S}は、${M}である`;
  const con = neg ? `ゆえに、${S}は${P}ではない` : `ゆえに、${S}は${P}である`;
  const D = [
    { t: neg ? `ある${M}は、${P}ではない` : `ある${M}は、${P}である`, why: '「ある〜」（特称）の前提からは、「すべて」に通じる確かな結論は出ない' },
    { t: neg ? `${S}は、${P}ではない` : `${S}は、${P}である`, why: '循環論法：示したい結論を、そのまま前提にしている' },
    { t: `${S}は、${X}である`, why: `媒概念がない：「${X}」は結論の述語とつながっていない` },
    neg ? { t: `いかなる${S}も、${M}ではない`, why: '小前提まで否定では、主語と媒概念がつながらない' } : { t: `すべての${P}は、${M}である`, why: `換位の誤り：「${P}は${M}」と言っても、${S}が${P}だとは言えない` },
    { t: neg ? `すべての${M}は、${P}である` : `いかなる${M}も、${P}ではない`, why: '結論と食い違う前提だ' },
    { t: neg ? `いかなる${X}も、${P}ではない` : `すべての${X}は、${P}である`, why: `媒概念がない：「${X}」と「${S}」をつなぐ前提がない` },
  ];
  const nd = clamp(2 + Math.floor(i / 2), 2, 5);
  return { f, i, con, cards: shuffle([{ t: maj, ok: 'maj' }, { t: min, ok: 'min' }, ...shuffle(D).slice(0, nd)]), slot: [null, null], gone: [] };
}
function sylOpen(P) {
  const r = G.p.research[P.f], F = FIELDS[P.f];
  const used = k => P.slot.includes(k) || P.gone.includes(k);
  const slotH = (s, lab, help) => { const k = P.slot[s]; return `<div class="sls ${k !== null ? 'full' : ''}" data-s="${s}"><small>${lab}<em>${help}</em></small><b>${k !== null ? P.cards[k].t : '― 下の札から選ぶ ―'}</b></div>`; };
  const html = `<div class="syl">
    <div class="sylq">${F.icon} ${F.name}『${discTitle(P.f, P.i)}』の註解をまとめる。<br>札を2枚選んで、下の<b>結論</b>が正しく導かれる<b>三段論法</b>を組み立てよう。</div>
    <div class="sylslots">${slotH(0, '大前提', '大きな決まり（すべての〜は…）')}<div class="sylar">＋</div>${slotH(1, '小前提', 'この場合に当てはめる事実')}<div class="sylar">⇒</div><div class="sls con"><small>結論</small><b>${P.con}</b></div></div>
    <div class="sylhand">${P.cards.map((c, k) => P.gone.includes(k) ? '' : `<button class="sylc ${used(k) ? 'used' : ''}" data-k="${k}" ${used(k) ? 'disabled' : ''}>${c.t}</button>`).join('')}</div>
    <div class="sylhelp">コツ：結論の主語と述語を、どちらの前提にも出てくる<b>媒概念</b>でつなぐ。「ある〜」や、結論をそのまま言い直しただけの札はわな。置いた札は、押すと外せる。</div></div>`;
  const rest = P.cards.map((c, k) => k).filter(k => !P.cards[k].ok && !used(k));
  showModal({ title: '註解を書く ― 論証を組み立てる', html, choices: [
    { label: 'この論で書く', cls: 'green', disabled: P.slot.includes(null), fn: () => sylResolve(P) },
    { label: `問いを1つ使ってヒント（わなを1枚消す・残り${r.q}）`, disabled: r.q < 1 || !rest.length, fn: () => { r.q--; P.gone.push(pick(rest)); sylOpen(P); } },
    { label: 'おまかせで書く（成功率が少し下がる）', cls: 'gray', fn: () => commWrite(null, []) },
    { label: 'やめる', cls: 'gray' }],
    after: el => {
      el.querySelectorAll('.sylc').forEach(b => b.onclick = () => { const s = P.slot.indexOf(null); if (s < 0) return; P.slot[s] = +b.dataset.k; sylOpen(P); });
      el.querySelectorAll('.sls[data-s]').forEach(b => b.onclick = () => { P.slot[+b.dataset.s] = null; sylOpen(P); });
    } });
}
function sylResolve(P) {
  const a = P.cards[P.slot[0]], b = P.cards[P.slot[1]], notes = [];
  const grade = a.ok === 'maj' && b.ok === 'min' ? 3 : a.ok === 'min' && b.ok === 'maj' ? 2 : (a.ok || b.ok) ? 1 : 0;
  [a, b].forEach(c => { if (!c.ok) notes.push(`「${c.t}」…${c.why}`); });
  if (grade === 2) notes.push('大前提（すべての〜）と小前提（この場合）が入れ替わっていた');
  G.flags.sylN = (G.flags.sylN || 0) + 1; if (grade === 3) G.flags.sylOk = (G.flags.sylOk || 0) + 1;
  commWrite(grade, notes);
}

// ---------- 研究中の出来事 ----------
const cityHasRival = f => NPCS.filter(d => cityHere(d.id) && !N(d.id).disgraced && scholar(d.id) && d.fields.includes(f) && d.id !== MENTOR[G.p.route]);
const odds = v => Math.round(clamp(v, .05, .95) * 100);
const FIELD_EV = [
  ['祈祷書の一節', '修道院の古い祈祷書に、神の名をめぐる不思議な一節を見つけた。', '書き抜いて考える', 1],
  ['市場の議論', '市場で商人たちが「馬そのものを見た者はいない」と笑い合っている。', '話に加わる', 2],
  ['臨終の問い', '臨終の老修道士が、あなたの手を握って「魂はどこへ行くのか」と問うた。', '枕元で語り合う', 3],
  ['塔の上の子どもたち', '鐘楼の上から、子どもたちが石と羽根を同時に落として遊んでいる。', '一緒に試してみる', 2],
  ['眼鏡職人', '眼鏡職人が、磨き上げたばかりのレンズを見せてくれた。', '一枚買って調べる（6F）', 2],
  ['裁きを待つ若者', '借金のために盗みを働いた若者が、裁きを待っている。', '弁護に立つ', 2],
  ['王の使者', '王の使者が来て、教皇と王のどちらに従うべきか意見を求めた。', '王に味方する意見書を書く', 2],
  ['嘘つきのパラドクス', '学生たちが「私はいま嘘をついている」は真か偽かで言い争っている。', '仲裁に入る', 2],
];
const REV = [
  { id: 'forbid', w: c => ['lect', 'coll'].includes(c.kind), scene: 'library', title: '禁書の写本',
    text: c => `書架の奥で、表紙を剥がされた写本を見つけた。教会が禁じた${pick(['アヴェロエスの注解', 'エリウゲナの書', 'アマルリクス派の文書'])}らしい。\n${c.FN}の核心に触れる記述がある……。`,
    ch: c => [{ l: 'こっそり読み込む（講読+30・嫌疑+6）', f: () => { gAdd(c.f, 1, 30); G.p.susp += 6; return '夜通し読みふけった。危ういが、得るものは大きい。'; } },
      { l: '要点だけ書き写して隠す（講読+15・嫌疑+3・4F）', d: G.p.money < 4, f: () => { gAdd(c.f, 1, 15); G.p.susp += 3; G.p.money -= 4; return '写しは床板の下に隠した。'; } },
      { l: '司書に届け出る（教会との関係+4）', rec: 1, f: () => { G.p.church += 4; return '司書は深くうなずき、写本を持ち去った。'; } }] },
  { id: 'student', w: c => ['disp', 'quaes'].includes(c.kind), scene: 'lecture', title: '学生の鋭い反論',
    text: c => `若い学生が手を挙げた。\n「先生、その論は${pick(['アウグスティヌス', 'アリストテレス', 'ボエティウス'])}と矛盾しませんか？」\n教室が静まり返る。`,
    ch: c => { const pr = .25 + G.p.stats.logic / 120; return [{ l: `その場で切り返す（論理・成功${odds(pr)}%）`, f: () => { if (chance(pr)) { gAdd(c.f, 2, 22); G.p.fame += 2; stat('logic', .5); return '見事に切り返した。学生たちがどよめいた（論証+22・名声+2）'; } gAdd(c.f, 2, 5); G.p.fame = Math.max(0, G.p.fame - 2); return '言葉に詰まった……（論証+5・名声-2）'; } },
      { l: '「よい問いだ」と次回に回す（問い+1）', rec: 1, f: () => { G.p.research[c.f].q = Math.min(3, G.p.research[c.f].q + 1); return 'その問いを書き留めた（問い+1）'; } }]; } },
  { id: 'candle', w: c => c.night, scene: 'study', title: 'ろうそくが倒れた！',
    text: () => 'うとうとした拍子に、ろうそくが倒れた。机の上の紙に火が移る！',
    ch: c => [{ l: '借りた写本を守る（健康-6）', rec: 1, f: () => { G.p.health -= 6; return '手に火傷を負ったが、写本は無事だった。'; } },
      { l: '自分の覚え書きを守る（写本の弁償 8F）', d: G.p.money < 8, f: () => { G.p.money -= 8; return '覚え書きは守ったが、写本の弁償で8フローリン払った。'; } },
      { l: '両方つかんで外へ飛び出す（観察・成功' + odds(.3 + G.p.stats.obs / 150) + '%）', f: () => { if (chance(.3 + G.p.stats.obs / 150)) return '間一髪、どちらも無事だった！'; gAdd(c.f, 1, -15); G.p.health -= 4; return '覚え書きが半分焼けた……（講読-15・健康-4）'; } }] },
  { id: 'error', w: c => ['lect', 'coll'].includes(c.kind), scene: 'library', title: '古い註解の誤り',
    text: c => `${pick(['評判の高い', '大学で使われている', '名高い'])}註解書に、明らかな読み違いを見つけた。\nこれを指摘すれば、${c.FN}の議論がひっくり返るかもしれない。`,
    ch: c => { const rv = cityHasRival(c.f)[0] || NPCS.find(d => active(d.id) && scholar(d.id) && d.fields.includes(c.f)); return [
      { l: '公開書簡で指摘する（名声+4' + (rv ? `・${rv.name}の友好度-6` : '') + '）', f: () => { G.p.fame += 4; if (rv) N(rv.id).aff -= 6; return '書簡は大学中で回し読みされた。'; } },
      { l: '黙って自分の論に生かす（論証+15）', rec: 1, f: () => { gAdd(c.f, 2, 15); return '誰も気づいていない穴だ。うまく使おう。'; } }]; } },
  { id: 'colab', w: c => { c.rv = pick(cityHasRival(c.f)); return !!c.rv; }, scene: 'study', npc: c => c.rv.id, title: '共同研究の誘い',
    text: c => `${c.rv.name}が訪ねてきた。\n「${c.FN}の研究、ひとつ手を組まないか。互いの覚え書きを見せ合おうじゃないか」`,
    ch: c => [{ l: '手を組む（講読・論証+15、相手の研究も進む）', f: () => { gAdd(c.f, 1, 15); gAdd(c.f, 2, 15); N(c.rv.id).prog[c.f] += 25; N(c.rv.id).aff += 6; return '実りある時間だった。だが相手も得をした。'; } },
      { l: '丁重に断る', rec: 1, f: () => '「そうか……残念だ」' },
      { l: '受けたふりをして覚え書きだけ盗み見る（+20・友好度-25・嫌疑+2）', f: () => { gAdd(c.f, 1, 20); gAdd(c.f, 2, 20); N(c.rv.id).aff -= 25; G.p.susp += 2; return 'うまくいった。だが、いずれ気づかれるだろう。'; } }] },
  { id: 'rare', w: () => G.p.inTown && CITIES[G.p.city].academy, scene: 'shop', title: '写本商の珍本',
    text: c => `写本商が声をかけてきた。\n「旦那、${c.FN}にご興味が？ ちょうど珍しいのが入りましてね。25フローリンでいかが」`,
    ch: c => { const pr = .2 + G.p.stats.rhet / 110; return [{ l: '買う（25F・講読+28）', d: G.p.money < 25, f: () => { G.p.money -= 25; gAdd(c.f, 1, 28); stat('auth', .6); return '掘り出し物だった！'; } },
      { l: `値切る（弁論・成功${odds(pr)}%）`, d: G.p.money < 12, f: () => { if (chance(pr)) { G.p.money -= 12; gAdd(c.f, 1, 28); return '12フローリンで手に入れた！'; } return '「冷やかしなら帰っておくんな」'; } },
      { l: '見送る', rec: 1, f: () => '今回はやめておいた。' }]; } },
  { id: 'dream', w: c => c.kind === 'med' || c.night, scene: 'nave', title: '夢のお告げ',
    text: c => `夢の中で、白い衣の老人が現れて言った。\n「${c.FN}の答えは、${pick(['最も古い書の中に', '沈黙の中に', '星の運行の中に', '子どもの問いの中に'])}ある」`,
    ch: c => { const pr = .25 + G.p.stats.faith / 130; return [{ l: `お告げに従ってみる（信心・成功${odds(pr)}%）`, f: () => { if (chance(pr)) { gAdd(c.f, 1, 18); gAdd(c.f, 2, 18); return '本当に手がかりがあった！（講読・論証+18）'; } return 'ただの夢だったようだ。'; } },
      { l: '夢は夢だ', rec: 1, f: () => { stat('logic', .3); return '頭を振って、仕事に戻った。'; } }]; } },
  { id: 'anomaly', w: c => c.kind === 'obs' && [3, 4].includes(c.f), scene: 'study', title: '権威と合わない観察',
    text: () => '何度試しても、アリストテレスの書と違う結果が出る。\n見間違いか、それとも書物のほうが誤っているのか。',
    ch: c => [{ l: '見たままを記録する（論証+24・' + (slant() === 's' ? '嫌疑+3' : '教会との関係-2') + '）', f: () => { gAdd(c.f, 2, 24); if (slant() === 's') G.p.susp += 3; else G.p.church -= 2; stat('obs', .8); return '目で見たことを信じた。'; } },
      { l: '書物に沿って解釈し直す（講読+12）', rec: 1, f: () => { gAdd(c.f, 1, 12); return '権威と折り合いのつく説明を考えた。'; } }] },
  { id: 'letter', w: () => active(MENTOR[G.p.route]) && !N(MENTOR[G.p.route]).disgraced, scene: 'study', npc: () => MENTOR[G.p.route], title: '師からの手紙',
    text: c => `${D(MENTOR[G.p.route]).name}から手紙が届いた。\n「${c.FN}を研究しているそうだな。${pick(['焦らず典拠を固めよ', '一度、反対の立場から考えてみよ', '観察を軽んじるな', '祈りを忘れるな'])}」`,
    ch: c => [{ l: '助言どおりに進める（講読・論証+10）', rec: 1, f: () => { gAdd(c.f, 1, 10); gAdd(c.f, 2, 10); return '助言は的確だった。'; } },
      { l: '長い返事を書く（師の友好度+6・弁論↑）', f: () => { N(MENTOR[G.p.route]).aff += 6; stat('rhet', .6); return '師への感謝と近況をしたためた。'; } }] },
  { id: 'scribe', w: c => ['order', 'church', 'chapel'].includes(c.place), scene: 'cloister', title: '若い写字生',
    text: () => '若い写字生がおずおずと声をかけてきた。\n「書き写しのお手伝いをさせてください。少しのお礼で構いません」',
    ch: c => [{ l: '頼む（3F・講読+14）', rec: 1, d: G.p.money < 3, f: () => { G.p.money -= 3; gAdd(c.f, 1, 14); return '丁寧な仕事ぶりだった。'; } }, { l: '断る', f: () => '写字生は残念そうに去った。' }] },
  { id: 'inq', w: () => G.p.susp >= 25, scene: 'decree', title: '審問官の視察',
    text: () => '黒衣の審問官が、予告もなく部屋に現れた。\n「研究の覚え書きを、拝見できますかな」',
    ch: c => [{ l: '危うい覚え書きを隠す（論証-15・嫌疑-3）', rec: 1, f: () => { gAdd(c.f, 2, -15); G.p.susp = Math.max(0, G.p.susp - 3); return '審問官は何も見つけられなかった。'; } },
      { l: '堂々と見せる', f: () => { if (slant() === 's') { G.p.susp += 8; return '審問官の目が細くなった……（嫌疑+8）'; } G.p.church += 3; return '「結構。正しい学問ですな」（教会との関係+3）'; } },
      { l: '金を握らせる（15F・嫌疑-6）', d: G.p.money < 15, f: () => { G.p.money -= 15; G.p.susp = Math.max(0, G.p.susp - 6); G.p.secrets = (G.p.secrets || 0) + 1; return '審問官は何も見なかったことにした。だが弱みが残った。'; } }] },
  { id: 'fallacy', w: c => c.kind === 'disp', scene: 'lecture', title: '相手の詭弁',
    text: () => '討論の相手が、言葉の二通りの意味をすり替えて論を進めている。\n聴衆はまだ気づいていない。',
    ch: c => { const pr = .3 + G.p.stats.logic / 140; return [{ l: `すり替えを指摘する（論理・成功${odds(pr)}%）`, f: () => { if (chance(pr)) { gAdd(c.f, 2, 16); G.p.fame += 1; return '「その語は二義的である！」会場が沸いた（論証+16・名声+1）'; } G.p.fame = Math.max(0, G.p.fame - 1); return '指摘は空回りした（名声-1）'; } },
      { l: '見逃して論を進める（論証+5）', rec: 1, f: () => { gAdd(c.f, 2, 5); return '波風は立てなかった。'; } }]; } },
  { id: 'cat', w: c => c.place === 'inn', scene: 'study', title: '迷い猫',
    text: () => '窓から痩せた猫が入ってきて、覚え書きの上で丸くなった。',
    ch: () => [{ l: '餌をやる（1F・健康+3）', rec: 1, d: G.p.money < 1, f: () => { G.p.money -= 1; G.p.health = Math.min(100, G.p.health + 3); G.flags.cat = 1; return '猫は喉を鳴らした。なんだか心が和む。'; } }, { l: 'そっと外へ出す', f: () => '猫は不満そうに去っていった。' }] },
  { id: 'pupil', w: () => !!G.p.pupil, scene: 'study', title: '弟子の失敗',
    text: () => `弟子の${G.p.pupil.name}が、借りてきた写本に墨をこぼしてしまった。\n「せ、先生……申し訳ありません！」`,
    ch: c => [{ l: '一緒に写し直す（講読+8・健康-2）', f: () => { gAdd(c.f, 1, 8); G.p.health -= 2; G.p.pupil.wk += 4; return '写し直しながら、多くを教えた（弟子の上達が早まった）'; } },
      { l: '許してやる', rec: 1, f: () => '「次から気をつけなさい」弟子は涙ぐんでうなずいた。' }, { l: '厳しく叱る', f: () => { G.p.pupil.wk = Math.max(0, G.p.pupil.wk - 3); return '弟子はしょげ返ってしまった。'; } }] },
  { id: 'field', w: () => true, scene: 'tavern', title: '', field: true,
    text: c => FIELD_EV[c.f][1],
    ch: c => { const e = FIELD_EV[c.f], k = e[3], cost = c.f === 4 ? 6 : 0; return [{ l: `${e[2]}（${k === 3 ? '講読・論証+10・信心↑' : k === 1 ? '講読+18' : '論証+18'}${c.f === 6 ? '・名声+4・教会-4' : ''}）`, d: G.p.money < cost, f: () => { G.p.money -= cost; if (k === 3) { gAdd(c.f, 1, 10); gAdd(c.f, 2, 10); stat('faith', .6); } else gAdd(c.f, k, 18); if (c.f === 6) { G.p.fame += 4; G.p.church -= 4; } return pick(['思わぬ収穫があった。', '考えるたねをもらった。', 'これは論文に使える。']); } },
      { l: '今は研究に戻る', rec: 1, f: () => '気にはなったが、机に戻った。' }]; } },
];
// ---------- 出来事 その2（季節・町・人・分野） ----------
const anyRival = f => NPCS.filter(d => active(d.id) && !N(d.id).disgraced && scholar(d.id) && d.fields.includes(f) && d.id !== MENTOR[G.p.route]);
const curDraftOf = () => draftList()[0];
const FIELD_EV2 = [
  ['写本の余白の落書き', '古い写本の余白に、前の読者が「この証明は輪になっている」と書き込んでいる。', '落書きの指摘を追う', 2],
  ['二人の修道士の口論', '修道士二人が「〈白さ〉はどこにあるのか」で掴み合いの喧嘩をしている。', '割って入って論じる', 2],
  ['夢遊病の学生', '夜中に歩き回る学生がいる。眠っている間、魂はどこにいるのか？', '学生を観察させてもらう', 2],
  ['渡り鳥', '渡り鳥の群れが、毎年同じ道を飛んでいく。何が鳥を導くのか。', '群れを数日見続ける', 2],
  ['大聖堂の石工', '大聖堂の石工頭が、アーチの比例を数で教えてくれるという。', '弟子入りして測る', 2],
  ['約束を守るべきか', '「殺人者に友の居場所を聞かれたら、嘘をついてよいか」と学生に問われた。', '一晩かけて考える', 1],
  ['ギルドの争い', '織物職人のギルドが、市の参事会と税をめぐって争っている。', '両方の言い分を聞きに行く', 2],
  ['古い論理学書', '大学の倉庫で、誰も読まなくなった古い論理学の教本を見つけた。', '埃を払って読む', 1],
];
REV.push(
  { id: 'field2', w: () => true, scene: 'library', field: true, tbl: FIELD_EV2, text: c => FIELD_EV2[c.f][1],
    ch: c => { const e = FIELD_EV2[c.f], k = e[3]; return [{ l: `${e[2]}（${k === 1 ? '講読' : '論証'}+16・健康-2）`, f: () => { gAdd(c.f, k, 16); G.p.health -= 2; return pick(['手間はかかったが、値打ちはあった。', 'ひとつ、論文に書ける話が増えた。', '思った以上に深い問題だった。']); } }, { l: '今は見送る', rec: 1, f: () => 'またの機会にしよう。' }]; } },
  { id: 'plague', w: () => seasonOf() === 'summer' && G.p.inTown, scene: 'plague', title: '疫病の噂',
    text: () => '町の外れで熱病が出たという噂が広まっている。人々は戸を閉ざし始めた。',
    ch: c => [{ l: '部屋にこもって研究を続ける（講読+12）', rec: 1, f: () => { gAdd(c.f, 1, 12); return '静まり返った町で、ひたすら読んだ。'; } },
      { l: '病人を見舞う（信心↑・教会+3・3割で健康-12）', f: () => { stat('faith', 1); G.p.church += 3; if (chance(.3)) { G.p.health -= 12; return '人々に感謝されたが、熱をもらってしまった……'; } return '人々は涙を流して感謝した。'; } }] },
  { id: 'cold', w: () => seasonOf() === 'winter', scene: 'study', title: '凍える夜',
    text: () => '石壁から冷気が染みてくる。インクまで凍りかけている。',
    ch: c => [{ l: '薪を買う（3F・健康+3）', rec: 1, d: G.p.money < 3, f: () => { G.p.money -= 3; G.p.health += 3; return '暖炉の火で、ようやく指が動くようになった。'; } },
      { l: '毛布にくるまって続ける（講読+10・健康-5）', f: () => { gAdd(c.f, 1, 10); G.p.health -= 5; return '震えながら読み切った。'; } }] },
  { id: 'feast', w: () => G.p.inTown, scene: 'sermon', title: '聖人の祝日',
    text: () => `今日は${pick(['聖ドミニコ', '聖フランチェスコ', '聖ベネディクト', '聖母被昇天', '聖ヨハネ'])}の祝日。町は行列と鐘の音でにぎわっている。`,
    ch: c => { const ss = NPCS.filter(d => cityHere(d.id)); return [{ l: '祭りに出る（弁論↑' + (ss.length ? '・誰かと親しくなる' : '') + '）', f: () => { stat('rhet', .8); if (ss.length) { const d = pick(ss); N(d.id).aff += 5; return `行列の中で${d.name}と言葉を交わした（友好度+5）`; } return '町の人たちと打ち解けた。'; } },
      { l: '静かになった部屋で研究する（講読・論証+8）', rec: 1, f: () => { gAdd(c.f, 1, 8); gAdd(c.f, 2, 8); return '鐘の音を遠くに聞きながら集中できた。'; } }]; } },
  { id: 'due', w: c => ['lect', 'coll'].includes(c.kind), scene: 'library', title: '返却期限',
    text: () => '借りている写本の返却期限が明日だと、使いの者が知らせに来た。まだ半分しか読んでいない。',
    ch: c => [{ l: '徹夜で読み切る（講読+14・健康-4）', f: () => { gAdd(c.f, 1, 14); G.p.health -= 4; return '朝日が昇るころ、最後の頁を閉じた。'; } },
      { l: '延長を頼む（2F）', rec: 1, d: G.p.money < 2, f: () => { G.p.money -= 2; return 'もう一週、借りられることになった。'; } },
      { l: '素直に返す', f: () => { gAdd(c.f, 1, -6); return '続きが気になって仕方ない……（講読-6）'; } }] },
  { id: 'plag', w: c => { c.rv = pick(anyRival(c.f)); return !!c.rv; }, scene: 'lecture', npc: c => c.rv.id, title: '盗まれた論',
    text: c => `噂によると、${c.rv.name}があなたの考えを、自分の説として講義しているらしい。`,
    ch: c => { const pr = .25 + G.p.stats.rhet / 120; return [{ l: `公然と抗議する（弁論・成功${odds(pr)}%）`, f: () => { if (chance(pr)) { G.p.fame += 4; N(c.rv.id).aff -= 10; return '学者たちはあなたの側についた（名声+4）'; } G.p.fame = Math.max(0, G.p.fame - 2); N(c.rv.id).aff -= 10; return '「言いがかりだ」と一蹴された（名声-2）'; } },
      { l: '黙って、相手より先に仕上げる（論証+12）', rec: 1, f: () => { gAdd(c.f, 2, 12); return '怒りを筆に込めた。'; } }]; } },
  { id: 'lady', w: () => G.p.inTown, scene: 'throne', title: '学問好きの貴婦人',
    text: () => '学問に興味をもつ貴婦人が、館で話を聞かせてほしいと使いをよこした。',
    ch: () => [{ l: '館で講義する（+12F・名声+1・弁論↑）', rec: 1, f: () => { G.p.money += 12; G.p.fame += 1; stat('rhet', .5); return '夫人は熱心に聞き入り、礼金をはずんでくれた。'; } },
      { l: '次の論文を献呈すると約束する（+25F・教会-2）', f: () => { G.p.money += 25; G.p.church -= 2; return '前金を受け取った。聖職者たちは良い顔をしない。'; } },
      { l: '研究が忙しいと断る', f: () => '使いは肩をすくめて帰っていった。' }] },
  { id: 'rats', w: () => true, scene: 'study', title: 'ネズミ',
    text: () => '朝、写本の角がかじられているのに気づいた。ネズミだ！',
    ch: c => G.flags.cat ? [{ l: '猫に任せる', rec: 1, f: () => { G.p.health += 2; return 'あの迷い猫が、見事にネズミを捕まえてきた！'; } }]
      : [{ l: '罠を買う（2F）', rec: 1, d: G.p.money < 2, f: () => { G.p.money -= 2; return 'ネズミはもう出なくなった。'; } }, { l: '放っておく', f: () => { gAdd(c.f, 1, -8); return '覚え書きまでかじられた……（講読-8）'; } }] },
  { id: 'alch', w: () => G.p.inTown, scene: 'shop', title: '錬金術師の売り込み',
    text: c => `怪しげな錬金術師が「${c.FN}の秘密がすべて書かれた奥義書」を売りつけてきた。15フローリンだという。`,
    ch: c => { const pr = .3 + G.p.stats.logic / 130; return [{ l: '買ってみる（15F・半々の賭け）', d: G.p.money < 15, f: () => { G.p.money -= 15; if (chance(.5)) { gAdd(c.f, 2, 25); return '意外にも、本物の知恵が混じっていた！（論証+25）'; } return '中身はでたらめだった……'; } },
      { l: `その場で論破する（論理・成功${odds(pr)}%）`, f: () => { if (chance(pr)) { G.p.fame += 2; return '野次馬が喝采し、錬金術師は逃げ出した（名声+2）'; } return '口のうまさに煙に巻かれた。'; } },
      { l: '追い返す', rec: 1, f: () => '錬金術師はぶつぶつ言いながら去った。' }]; } },
  { id: 'insom', w: c => c.night, scene: 'study', title: '眠れない夜',
    text: c => `${c.FN}の問いが頭から離れず、目が冴えてしまった。`,
    ch: c => [{ l: '夜通し考える（論証+14・健康-6）', f: () => { gAdd(c.f, 2, 14); G.p.health -= 6; return '明け方、ひとつの区別立てを思いついた。'; } }, { l: '無理にでも眠る（健康+4）', rec: 1, f: () => { G.p.health += 4; return '羊を数えているうちに眠った。'; } }] },
  { id: 'foreign', w: () => G.p.inTown, scene: 'library', title: '異国の学者',
    text: () => `${pick(['トレドから来たユダヤ人の学者', 'コンスタンティノープルから来たギリシア人の学者', 'シチリアから来た翻訳者'])}が、珍しい書を携えて訪ねてきた。`,
    ch: c => [{ l: '一緒に原典を読む（講読+18・教会-2）', f: () => { gAdd(c.f, 1, 18); G.p.church -= 2; stat('auth', .6); return '翻訳では失われた言葉の綾が見えてきた。'; } }, { l: '礼を尽くして帰ってもらう', rec: 1, f: () => '学者は丁寧に頭を下げて去った。' }] },
  { id: 'strike', w: () => G.p.inTown && CITIES[G.p.city].academy, scene: 'lecture', title: '学生のストライキ',
    text: () => '町の役人が学生を殴ったことに怒り、学生たちが講義をボイコットしている。教師たちにも態度を決めろと迫ってきた。',
    ch: () => [{ l: '学生の側に立つ（名声+3・教会-2）', f: () => { G.p.fame += 3; G.p.church -= 2; return '学生たちは歓声を上げた。'; } }, { l: '当局の側に立つ（教会+3・名声-1）', f: () => { G.p.church += 3; G.p.fame = Math.max(0, G.p.fame - 1); return '司教は満足げだった。学生の目は冷たい。'; } }, { l: '関わらない', rec: 1, f: () => '嵐が過ぎるのを待った。' }] },
  { id: 'doubt', w: c => c.kind === 'med', scene: 'nave', title: '心に湧いた疑い',
    text: () => '祈りの最中、ふと「もし神がいなければ」という考えがよぎった。',
    ch: c => [{ l: '疑いを正直に書き留める（論証+15）', f: () => { gAdd(c.f, 2, 15); stat('logic', .5); return '疑いを論じ尽くすことも、信仰の一つの形だ。'; } }, { l: '祈って打ち消す（信心↑・講読+5）', rec: 1, f: () => { stat('faith', .8); gAdd(c.f, 1, 5); return '心が静まった。'; } }] },
  { id: 'child', w: c => c.place === 'inn', scene: 'study', title: '子どもの問い',
    text: () => `宿の子どもが袖を引いて聞いた。\n「${pick(['神様は、自分でも持ち上げられないほど重い石を作れるの？', '眠っているとき、ぼくはどこにいるの？', 'お星さまは、どうして落ちてこないの？', '昨日の昨日の、ずっと前には何があったの？'])}」`,
    ch: c => [{ l: '真剣に答えてみる（論証+12・論理↑）', f: () => { gAdd(c.f, 2, 12); stat('logic', .4); return '答えるうちに、自分の考えがはっきりした。'; } }, { l: '頭をなでてごまかす', rec: 1, f: () => '子どもは不満そうに走っていった。' }] },
  { id: 'burn', w: () => G.p.inTown, scene: 'stake', title: '焚書の知らせ',
    text: () => '明日、広場で異端の書が焼かれるという。その中には、貴重な注解書も含まれているらしい。',
    ch: c => [{ l: '夜のうちに一冊救い出す（講読+25・嫌疑+5、3割で見つかり嫌疑+15）', f: () => { gAdd(c.f, 1, 25); G.p.susp += 5; if (chance(.3)) { G.p.susp += 15; return '救い出したが、衛兵に顔を見られた……'; } return '外套の下に一冊隠して持ち帰った。'; } }, { l: '見送る', rec: 1, f: () => '翌日、広場から黒い煙が上がった。' }] },
  { id: 'drinks', w: () => G.p.inTown, scene: 'tavern', title: '学生たちの誘い',
    text: () => '学生たちが「先生も一杯どうです」と酒場に誘ってきた。',
    ch: c => { const rv = anyRival(c.f).sort((a, b) => N(b.id).prog[c.f] - N(a.id).prog[c.f])[0]; return [{ l: '付き合う（2F・弁論↑・健康-2・噂が聞ける）', d: G.p.money < 2, f: () => { G.p.money -= 2; stat('rhet', .5); G.p.health -= 2; return rv ? `酔った学生が漏らした。「${rv.name}先生は、いま${FIELDS[c.f].name}の研究が${Math.round(N(rv.id).prog[c.f])}%くらい進んでるそうですよ」` : '楽しい夜だった。'; } }, { l: '断る', rec: 1, f: () => '学生たちは残念そうに出かけていった。' }]; } },
  { id: 'leak', w: c => c.place === 'inn', scene: 'study', title: '雨漏り',
    text: () => '夜の雨で天井から水が垂れ、机の上がびしょ濡れになりかけている。',
    ch: () => { const pr = .3 + G.p.stats.rhet / 120; return [{ l: '急いで本を移す', rec: 1, f: () => '本は無事だった。寝床は濡れたが。' }, { l: `宿の主人に掛け合う（弁論・成功${odds(pr)}%）`, f: () => { if (chance(pr)) { G.p.money += 4; return '宿代をまけてもらった（+4F）'; } return '「雨は神様のなさることで」と取り合ってもらえなかった。'; } }]; } },
  { id: 'bull', w: () => true, scene: 'decree', title: '教皇の勅書',
    text: c => `教皇の勅書が届き、${c.FN}にかかわる命題のいくつかが「誤り」と宣告された。`,
    ch: c => [{ l: '従う（教会+4' + (slant() === 's' ? '・論証-10' : '') + '）', rec: 1, f: () => { G.p.church += 4; if (slant() === 's') gAdd(c.f, 2, -10); return '勅書に沿って論を改めた。'; } }, { l: '勅書を批判する文を書く（名声+3・嫌疑+5）', f: () => { G.p.fame += 3; G.p.susp += 5; return '文は写されて、ひそかに広まった。'; } }] },
  { id: 'sick', w: c => { c.rv = pick(anyRival(c.f)); return !!c.rv; }, scene: 'study', npc: c => c.rv.id, title: 'ライバルの病',
    text: c => `${c.rv.name}が病に倒れたと聞いた。しばらく研究はできないだろう。`,
    ch: c => [{ l: '見舞いに行く（友好度+10・信心↑）', rec: 1, f: () => { N(c.rv.id).aff += 10; stat('faith', .5); return '「……君が来てくれるとはな」相手は弱々しく笑った。'; } }, { l: '今のうちに差をつける（講読・論証+12）', f: () => { gAdd(c.f, 1, 12); gAdd(c.f, 2, 12); N(c.rv.id).prog[c.f] = Math.max(0, N(c.rv.id).prog[c.f] - 10); return '机にかじりついた。少し後ろめたい。'; } }] },
  { id: 'invite', w: () => G.p.fame >= 20, scene: 'lecture', title: '他の大学からの招き',
    text: () => `${CITIES[pick(Object.keys(CITIES).filter(id => CITIES[id].academy && id !== G.p.city))].name}の大学から、一度講義に来てほしいという手紙が届いた。`,
    ch: () => [{ l: '書簡で講義録を送る（名声+4・+8F）', rec: 1, f: () => { G.p.fame += 4; G.p.money += 8; return '講義録は好評だったと返事が来た。'; } }, { l: '丁重に断る', f: () => '「またの機会に」と返事を書いた。' }] },
  { id: 'eclipse', w: c => c.night || c.kind === 'obs', scene: 'study', title: '月食',
    text: () => '月が欠けていく。町の人々は不吉だと騒いでいる。',
    ch: c => [{ l: '観測して記録する（論証+' + ([3, 4].includes(c.f) ? 20 : 8) + '・観察↑）', f: () => { gAdd(c.f, 2, [3, 4].includes(c.f) ? 20 : 8); stat('obs', 1); return '影の形から、地が丸いことがよくわかる。'; } }, { l: '人々と祈る（信心↑・教会+1）', rec: 1, f: () => { stat('faith', .5); G.p.church += 1; return 'やがて月は元に戻った。'; } }] },
  { id: 'pick', w: () => G.p.inTown && G.p.money >= 5, scene: 'shop', title: 'すり',
    text: () => '市場の人混みで、誰かの手が財布に伸びてきた気がした。',
    ch: () => { const pr = .3 + G.p.stats.obs / 120; return [{ l: `とっさに手をつかむ（観察・成功${odds(pr)}%）`, f: () => { if (chance(pr)) { G.p.fame += 1; return 'すりを取り押さえた！ 市場の人々が拍手した。'; } const m = Math.min(6, G.p.money); G.p.money -= m; return `空振りした。財布から${m}フローリン消えていた……`; } }, { l: '財布を押さえて足早に去る', rec: 1, f: () => '何事もなかった。' }]; } },
  { id: 'abbot', w: c => ['order', 'church', 'chapel'].includes(c.place), scene: 'cloister', title: '修道院長の注文',
    text: () => '修道院長が、祈祷書の写しを一冊作ってほしいと頼んできた。',
    ch: () => [{ l: '引き受ける（+10F・健康-2）', rec: 1, f: () => { G.p.money += 10; G.p.health -= 2; return '丁寧に仕上げ、礼金を受け取った。'; } }, { l: '研究を優先して断る', f: () => '院長は少し残念そうだった。' }] },
  { id: 'preacher', w: () => G.p.inTown, scene: 'sermon', title: '広場の説教者',
    text: () => '広場で、裸足の説教者が「教会は富を捨てよ」と叫び、人だかりができている。',
    ch: c => { const pr = .25 + G.p.stats.rhet / 120; return [{ l: `論争を挑む（弁論・成功${odds(pr)}%）`, f: () => { if (chance(pr)) { G.p.church += 3; G.p.fame += 2; return '群衆はあなたの言葉にうなずいた（教会+3・名声+2）'; } G.p.fame = Math.max(0, G.p.fame - 1); return '群衆に野次られた（名声-1）'; } },
      { l: '黙って話を聞く（論証+10・嫌疑+2）', f: () => { gAdd(c.f, 2, 10); G.p.susp += 2; return '粗削りだが、鋭い指摘もあった。'; } }, { l: '立ち去る', rec: 1, f: () => '人だかりを後にした。' }]; } },
  { id: 'draftread', w: () => !!curDraftOf(), scene: 'study', title: '草稿を読んだ友人',
    text: () => { const [f, i] = curDraftOf(); return `知り合いの教師が、あなたの草稿『${discTitle(f, i)}』を読んで感想をくれた。\n「面白い。だが、ここの論の運びは少し強引だね」`; },
    ch: () => { const [f, i, d] = curDraftOf(); return [{ l: '指摘を受けて直す（論理+10）', rec: 1, f: () => { d.lg = Math.min(100, d.lg + 10); d.fair = false; return '確かに強引だった。直したら筋が通った。'; } }, { l: '自分の文体を信じる（文体+6）', f: () => { d.sty = Math.min(100, d.sty + 6); d.fair = false; return '言い回しをさらに磨いた。'; } }]; } },
  { id: 'relic', w: () => G.p.inTown, scene: 'nave', title: '聖遺物の真偽',
    text: () => `教会が「${pick(['聖ペトロの指の骨', '聖母のヴェールの切れ端', '最後の晩餐の杯のかけら'])}」を手に入れたと発表した。鑑定を頼まれた。`,
    ch: () => [{ l: '本物だと請け合う（教会+5・信心↑）', rec: 1, f: () => { G.p.church += 5; stat('faith', .5); return '司祭は大いに喜んだ。'; } }, { l: '冷静に疑問を述べる（論理↑・教会-4・名声+2）', f: () => { stat('logic', .6); G.p.church -= 4; G.p.fame += 2; return '学者たちは感心したが、司祭は顔を曇らせた。'; } }] },
  { id: 'storm', w: () => true, scene: 'study', title: '雷雨',
    text: () => '激しい雷雨。稲妻のたびに部屋が白く光る。',
    ch: c => [{ l: '雷の正体を考える（論証+10）', f: () => { gAdd(c.f, 2, 10); return '光が先で、音が後。距離が関係しているのでは？'; } }, { l: '窓を閉めて読書を続ける（講読+8）', rec: 1, f: () => { gAdd(c.f, 1, 8); return '雨音を聞きながら頁をめくった。'; } }] },
);
function resEvent(kind, tod0) {
  const p = G.p; if (G.over) return;
  if ((G.flags.evLast || -99) > timeKey() - 3 || !chance(0.24)) return;
  const c = { kind, f: p.field, night: tod0 === 2, place: labPlace().key, FN: FIELDS[p.field].name };
  const cand = REV.filter(e => (G.flags['ev_' + e.id + (e.field ? c.f : '')] || -99) < G.slot - 10 && e.w(c));
  if (!cand.length) return;
  const e = pick(cand); G.flags['ev_' + e.id + (e.field ? c.f : '')] = G.slot; G.flags.evLast = timeKey();
  const title = e.field ? (e.tbl || FIELD_EV)[c.f][0] : e.title, chs = e.ch(c);
  const run = ch => { const res = ch.f(); log(`【${title}】${ch.l.replace(/（.*?）/g, '')}：${res}`); render(); return res; };
  if (p.auto) { const ch = chs.find(x => x.rec && !x.d) || chs.find(x => !x.d); const res = run(ch); if (typeof talkPush === 'function') talkPush(null, `（おまかせ）${title}――${ch.l.replace(/（.*?）/g, '')}。${res}`); return; }
  Q.push({ title: '出来事：' + title, scene: e.scene, npc: e.npc ? e.npc(c) : null, text: e.text(c), choices: chs.map(ch => ({ label: ch.l, disabled: !!ch.d, fn: () => toast(run(ch)) })) });
}
// 研究の行動のあとに、ときどき出来事が起きる
[['doLectio', 'lect'], ['doCollatio', 'coll'], ['doQuaestio', 'quaes'], ['doDisputatio', 'disp'], ['doObservatio', 'obs'], ['doMeditatio', 'med']].forEach(([fn, k]) => {
  const o = window[fn];
  window[fn] = function () { const t0 = todIdx(), s0 = timeKey(); o(); if (G && timeKey() !== s0) resEvent(k, t0); };
});
