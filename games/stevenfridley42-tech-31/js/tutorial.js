// ===== チュートリアル（研究の一周まで）・初めての画面の説明・次の目標の細かい一手 =====
const tutF = () => G.p.field, tutR = () => G.p.research[G.p.field];
const anyDraft = () => typeof draftList === 'function' && draftList().length > 0;
const anyFair = () => anyDraft() && draftList().some(x => x[2].fair);
const hasSubmit = id => typeof cityHasCmd === 'function' && cityHasCmd(id, 'submit');

TUT = function () {
  const p = G.p, M = D(MENTOR[p.route]).name, church = p.route === 'church';
  const danger = {
    separate: '分離派の道は危険だ。論文を出すほど教会との関係が下がり、異端の嫌疑が上がる。関係が-35を下回れば刺客、嫌疑70で異端審問だ。護衛を雇い、王や皇帝の庇護を得なさい。左の「身の安全」でいつでも確かめられる。',
    harmony: '調和派は教会と手を取り合う道だ。教会との関係を高く保ちながら論文を積み上げ、最後にローマのサン・ピエトロで「大全」を献呈すれば、あなたの勝ちだ。',
    church: '聖職者は説教で町の理性度を下げ、功績を積み、アヴィニョンの教皇宮殿で昇進を願い出る。司祭になれば異端審問ができる。ルターの宗教改革だけは起こさせてはならない。',
  }[p.route];
  const S = [
    { id: 'hello', t: `よく来た、${p.name}。私は${M}だ。\nこれから町の歩き方と、研究から論文を出すまでを一通り、実際にやりながら教えよう。\n目標は「${ROUTE_UI[p.route].one}」こと。\n（この吹き出しは右上の「小さくする」で畳める）`, next: true },
    { id: 'walk', t: 'WASDキーか矢印キー、または地面をクリックすると歩ける。\n町の中を少し歩いてみなさい。', cond: () => ENG.movedTotal - (G.tut.m0 || 0) > 250 },
    { id: 'goal', t: '画面の上の「次の目標」を見なさい。迷ったら「行く」を押せば、そこまで歩いていく。「？」で詳しい説明も出る。\n下に並んだ札（建物・人物）を押しても向かえる。\nどこかの建物に入ってみなさい（入口に近づいてE）。', cond: () => !!ENG.inside },
    { id: 'room', t: '建物の中も歩ける。名札の付いた物（書記の机・講義台・祭壇……）や人に近づいてEを押すと、それを使える。下の札を押しても同じだ。\n終わったら入口のマットから外へ出なさい（Escでも出られる）。', cond: () => !ENG.inside },
    { id: 'talk', t: '町には史実の人物が歩いている。名札の付いた人に近づいてEで話しかけてみなさい（下の札の顔を押してもよい）。', cond: () => UI.panel === 'npc' },
    { id: 'npc', t: '人物の画面だ。交流で友好度を上げると、討論の相手や審査の味方になってくれる。批判や告発で蹴落とすこともできる……。\n名札の玉の色は立場の色だ。見終わったら閉じなさい（Esc）。', cond: () => !UI.panel },
    { id: 'lab', t: '研究は自分の住まい（借り部屋）や宿屋の書斎、または大学・図書館・修道院・教会の中でできる。\n左の「研究」を押しなさい（Rキーでも開く）。', cond: () => UI.panel === 'lab' && (UI.labTab || 'lab') === 'lab' },
    { id: 'labui', t: '研究室の見方だ。\n・上の帯：8つの分野。押すと切り替わる\n・右のボタン：研究の行動（数字キー1〜5でも押せる）。ボタンの中のゲージが「講読」と「論証」だ。両方満ちると発見できる\n・左下：このテーマの「問い」と、研究中に見つかる手がかり', next: true },
    { id: 'lectio', t: 'まず「講読」（1）を押しなさい。古い権威の書を読んで「講読」のゲージを伸ばす。', cond: () => G.tut.lectio },
    { id: 'time', t: '上の帯の「朝」が「昼」になったのがわかるか？ 行動するたびに 朝→昼→夜→翌週の朝 と進む。3回で1週、4週で1か月だ。\nときどき研究中に出来事が起きる。そのときは選びなさい。', next: true },
    ...(church ? [
      { id: 'sermon', t: '聖職者の務めは説教だ。右の「その他の研究」（5）を開いて「説教する」を選びなさい。町の理性度が下がり、功績がたまる。', cond: () => p.merit > (G.tut.merit0 || 0), enter: () => { G.tut.merit0 = p.merit; } },
    ] : [
      { id: 'disp', t: '次は「討論」（2）だ。論を戦わせて「論証」のゲージを伸ばす。', cond: () => G.tut.disp },
      { id: 'quaes', t: '「問題提起」（3）で「〜であるか？」と問いを立てると、◆がたまり、次の討論がぐっと強くなる。押してみなさい。', cond: () => G.tut.quaes },
      { id: 'gift', t: 'こうして講読と論証を目盛りまで伸ばすのが研究だ。ふつうは何週もかかる。\n今回だけ、私の覚え書きを貸そう。ゲージが満ちる。', next: true, btn: '覚え書きを受け取る', act: () => { const f = tutF(), r = tutR(), n = need(f, r.found); r.g1 = Math.max(r.g1, n.a); r.g2 = Math.max(r.g2, n.b); render(); } },
      { id: 'comm', t: '金色の「註解を書く」（4）を押しなさい。\n札を2枚選んで三段論法を組む。結論の主語と述語を、両方の前提に出てくる言葉（媒概念）でつなぐのがコツだ。見事に組めれば、良い草稿ができる。', cond: () => anyDraft() || tutR().found > (G.tut.found0 || 0), enter: () => { G.tut.found0 = tutR().found; } },
      { id: 'draft', t: '発見したら、すぐに出してはいけない。荒い草稿のままだと却下される。\n上の「論文の推敲」タブを押しなさい（Tabキーでも切り替わる）。', cond: () => UI.panel === 'lab' && UI.labTab === 'draft' },
      { id: 'revise', t: '推敲には3つある。\n・論理を詰める（1）：論の筋道\n・典拠を補う（2）：権威の引用\n・文体を磨く（3）：読みやすさ\n3つとも1回ずつやってみなさい。場所によって得意な磨きがある（大学なら論理、図書館なら典拠、修道院や教会なら文体）。', cond: () => (G.tut.rk || []).length >= 3 },
      { id: 'fair', t: '3つとも35以上になると「清書」（4）できる。今回は私が少し手直ししておいた。\n清書しなさい。羊皮紙代が5かかる。', cond: () => anyFair(), enter: () => { const x = draftList()[0]; if (x) ['lg', 'src', 'sty'].forEach(k => x[2][k] = Math.max(x[2][k], 48)); if (G.p.money < 5) G.p.money = 5; render(); } },
      { id: 'submit', t: () => `清書した論文は、大学で提出する。研究室を閉じて（Esc）、${hasSubmit(G.p.city) ? 'この町の大学に入り、書記の机で「論文を提出する」を選びなさい。上の「次の目標」の「行く」でも向かえる' : '大学のある町（パリ・オックスフォード・ボローニャなど）へ行き、大学の書記の机で「論文を提出する」を選びなさい'}。\n委員の投票で採否が決まる。完成度が高いほど通りやすい。`, cond: () => G.tut.submitted || (hasSubmit(G.p.city) ? false : !G.p.inTown) },
    ]),
    { id: 'danger', t: danger, next: true },
    { id: 'travel', t: '町の手前の門（下の札「町を出る」）から出ると、ヨーロッパの地図を歩いて旅ができる。歩いた距離で週が進む（パリ→オックスフォードで約1週）。海に入れば船になり、厩舎で馬を買えば速くなる。\n門から出てみなさい。', cond: () => !G.p.inTown && !UI.panel },
    { id: 'end', t: '町に近づいてEで入れる。町の玉の色はその町の理性度（赤＝信仰、青＝理性）。\nこれで一通りだ。初めて開く画面では、そのつど私が少し説明しよう。迷ったら「次の目標」の「？」を押しなさい。健闘を祈る！', next: true, last: true },
  ];
  return S;
};
tutShow = function () {
  const el = $('#tut');
  if (!G || (!G.tut && !UI.hint)) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  const mid = MENTOR[G.p.route], face = `<div class="tutp" onclick="tutMin(false)">${portraitHTML(mid, 56, 64)}</div>`;
  const min = G.tut ? G.tut.min : UI.hintMin;
  const onp = UI.panel ? ' onpanel' : '';
  if (min) { el.className = 'tutmin' + onp; el.innerHTML = `${face}<div class="tutbadge" onclick="tutMin(false)">！</div>`; return; }
  el.className = onp.trim();
  if (!G.tut) { // 初めての画面の説明
    const h = UI.hint;
    el.innerHTML = `${face}<div class="tutb"><div class="tutn">${D(mid).name}<span>はじめての画面</span><button class="tutx" onclick="tutMin(true)" title="小さくする">▼</button></div><div class="tutt"><b>${h.title}</b><br>${h.t.replace(/\n/g, '<br>')}</div><div class="tutbtn"><button class="btn green sm" onclick="hintDone()">わかった</button><button class="btn gray sm" onclick="G.flags.noHint=1;hintDone()">もう説明しない</button></div></div>`;
    return;
  }
  const steps = TUT(), st = steps[G.tut.step];
  if (!st) { G.tut = null; el.classList.add('hidden'); return; }
  if (G.tut.entered !== G.tut.step) { G.tut.entered = G.tut.step; if (st.enter) st.enter(); }
  if (st.id === 'walk' && G.tut.m0 === undefined) G.tut.m0 = ENG.movedTotal;
  const txt = typeof st.t === 'function' ? st.t() : st.t;
  el.innerHTML = `${face}<div class="tutb"><div class="tutn">${D(mid).name}<span>${G.tut.step + 1}/${steps.length}</span><button class="tutx" onclick="tutMin(true)" title="小さくする">▼</button></div><div class="tutt">${txt.replace(/\n/g, '<br>')}</div>
    <div class="tutbtn">${st.next ? `<button class="btn green sm" onclick="tutNext()">${st.btn || (st.last ? '終わる' : '次へ')}</button>` : '<span class="small dim">（やってみよう）</span>'}<button class="btn gray sm" onclick="if(confirm('チュートリアルを終わりますか？')){G.tut=null;tutShow()}">スキップ</button></div></div>`;
};
function tutMin(v) { if (G.tut) G.tut.min = v; else UI.hintMin = v; tutShow(); }
tutNext = function () { if (!G.tut) return; const st = TUT()[G.tut.step]; if (st && st.act) st.act(); G.tut.step++; G.tut.min = false; const nx = TUT()[G.tut.step]; if (nx && nx.id === 'walk') G.tut.m0 = ENG.movedTotal; tutShow(); };
tutTick = function () {
  if (!G) return;
  const el = $('#tut'); if (!el.classList.contains('hidden') && !!UI.panel !== el.classList.contains('onpanel')) tutShow();
  if (!$('#modal').classList.contains('hidden') || (typeof FX !== 'undefined' && FX.busy)) return;
  if (!G.tut) return hintTick();
  if (G.tut.v !== 2) { G.tut = { v: 2, step: 0 }; }
  const st = TUT()[G.tut.step];
  if (!st) { G.tut = null; tutShow(); return; }
  if ($('#tut').classList.contains('hidden') || G.tut.entered !== G.tut.step) tutShow();
  if (st.cond && st.cond()) tutNext();
};
// 研究の行動を見張る
(() => {
  const wrap = (name, fn) => { const o = window[name]; window[name] = function (...a) { const r = o.apply(this, a); try { if (G && G.tut) fn(...a); } catch (e) { } return r; }; };
  wrap('doDisputatio', () => G.tut.disp = true);
  wrap('doQuaestio', () => G.tut.quaes = true);
  wrap('doRevise', k => { G.tut.rk = G.tut.rk || []; if (!G.tut.rk.includes(k)) G.tut.rk.push(k); });
  wrap('review', () => G.tut.submitted = true);
})();
// 新しいゲームのチュートリアルは新しい形で始める
(() => { const o = newGame; newGame = function (...a) { const r = o.apply(this, a); if (G && G.tut) G.tut = { v: 2, step: 0 }; return r; }; })();

// ---------- 初めての画面の説明 ----------
const HINTS = {
  lab_lab: ['研究室', '上の帯で分野を選ぶ。右が研究の行動で、ボタンの中のゲージが満ちれば註解を書ける。左下には、このテーマの「問い」と見つけた手がかりが並ぶ。\n・講読（1）：本を読み「講読」ゲージを伸ばす\n・討論（2）：「論証」ゲージを伸ばす。問い◆があると強い\n・問題提起（3）：問い◆を立てる（最大3）\n・註解を書く（4）：2つのゲージが目盛りに届いたら、三段論法を組んで発見\n・その他（5）：校訂・観察・祈り・弟子・お金稼ぎ\n上の「おまかせ」をONにすると、パズルや出来事を自動で進める（少し効果が落ちる）。'],
  lab_draft: ['論文の推敲', '発見した草稿を磨く場所だ。論理・典拠・文体の3つを磨き、3つとも35以上で「清書」できる。\n清書した論文だけが大学で提出できる。完成度が高いほど、採用されやすく名声も大きい。\nライバルが同じテーマを追っていると下に出る。先を越されないように。'],
  lab_topics: ['テーマ一覧', '8つの分野ごとに、8つのテーマがある。\n能力が足りないテーマは開けない。左の「能力」で、どの能力が要るか確かめなさい。\nテーマを押すと詳しい説明と、必要な講読・論証の量が見られる。'],
  panel_papers: ['論文', '自分の発見と論文の一覧だ。\n✎＝草稿（推敲中）、✉＝清書済み（提出できる）、発表済みは名声のもと。\n他の学者が先に発表したテーマは価値が下がる。'],
  panel_people: ['人物', '史実の学者・聖職者・王侯の一覧だ。上のボタンで「この町」「立場」ごとに絞り込める。\n友好度が高い人は、討論の相手や論文の審査で味方になってくれる。名前を押すと、その人の所へ歩いていく。'],
  panel_status: ['能力', '6つの能力：\n・論理：討論・註解・論理の推敲\n・博識（典拠）：講読・典拠の推敲\n・観察：観察・実験、自然学や光学\n・弁論：文体の推敲・討論・説得\n・信心：祈り・教会との関係\n・防衛：身を守る力\n研究をするほど少しずつ伸びる。'],
  panel_safety: ['身の安全', '教会との関係と異端の嫌疑、護衛と庇護がまとめて見られる。\n嫌疑が高いと異端審問に呼ばれ、関係が低すぎると刺客が来る。告解・献金・護衛・王侯の庇護で身を守りなさい。'],
  panel_quests: ['研究の任務', 'テーマを発見するには、講読・論証のほかに「鍵」が要る。失われた写本、異国の原典、正確な観測記録……。\nカードの「いまできること」のボタンで進める。町へ行く必要があれば「◯◯へ向かう」が出る。\n盗みは見つかれば嫌疑が上がる。交渉や買い取りなど、別の道も試しなさい。'],
  panel_career: ['職', '名声が上がると、大学・宮廷・教会・街の職に志願できる。段階は5つ。\n職には月給と「月ごとの務め」がある。務めは職場の町でしかできない。怠ると減給、2か月続けて怠ると解任だ。\n遠くへ旅するなら「代理を立てる」と職を守れる（給料は半分）。'],
  panel_goals: ['目標', '勝つまでの道のりが順に並んでいる。いまの目標は上の帯にも出ていて、「行く」で向かえる。'],
  panel_npc: ['人物と話す', '交流で友好度が上がる。同じ町にいる友好度60以上の学者は、研究室の「討論」の相手になってくれる（1.5倍）。\n批判・告発・恐喝は強いが、恨まれる。相手の立場（玉の色）も考えなさい。'],
  world: ['ヨーロッパの地図', 'WASDか矢印、クリックで歩く。歩いた距離で週が進む。\n町に近づいてEで入る。町の玉の色はその町の理性度（赤＝信仰、青＝理性）。\n海に入ると船になる。厩舎で馬を買うと速くなる。'],
  room_univ: ['大学', '書記の机で「論文を提出する」、講義台で「講義をする」（お金と名声）。\n書物を買える店や、観察の道具もある。ここで研究すると「討論」「問題提起」と「論理の推敲」に強い。'],
  room_library: ['図書館', '稀覯写本の閲覧・翻訳・原典読み・任意討論会など、学問の深い用事ができる。\nここで研究すると「講読」「校訂」と「典拠の推敲」に強い。'],
  room_palace: ['宮廷', '王侯や教皇に謁見できる。庇護を受けると身が安全になり、年金ももらえる。\n献金・昇進・禁書の指定なども、ここで行う。'],
  room_castle: ['城', '王や騎士団に会い、騎士や傭兵を雇える。護衛は刺客から身を守ってくれる。'],
  room_court: ['法廷', '弁護人を雇ったり、ライバルを告発したりできる。異端審問に備えるなら弁護人だ。'],
  room_order: ['修道会・騎士団', '騎士や傭兵を護衛に雇える。修道院の写字室で研究すると「祈りと瞑想」「校訂」と「文体の推敲」に強い。'],
  room_church: ['教会', '巡礼・告解（嫌疑を晴らす）・献金ができる。教会との関係を上げたいならここだ。\nここで研究すると「祈りと瞑想」「講読」と「文体の推敲」に強い。'],
  room_chapel: ['礼拝堂', '祈りの場だ。ここで研究すると「祈りと瞑想」と「文体の推敲」に強い。'],
  room_inn: ['宿屋', '2階の書斎で研究できる（机でE）。寝台で休むと健康が戻る。夜に休むとよく回復する。'],
  room_tavern: ['酒場', '噂話を聞いたり、酒をおごって人と語り合える。他の学者の研究の進み具合がわかることもある。'],
  room_shop: ['お店', '店の人に近づいてEで買い物ができる。道具は研究室の下の「道具」枠に付けると研究が強くなる。'],
};
function hintKey() {
  if (UI.panel === 'lab') return 'lab_' + (UI.labTab || 'lab');
  if (UI.panel && UI.panel !== 'system') return 'panel_' + UI.panel;
  if (!G.p.inTown && ENG.mode === 'world') return 'world';
  if (ENG.inside && ENG.inside.B) { const ty = ENG.inside.B.type; return 'room_' + (HINTS['room_' + ty] ? ty : 'shop'); }
  return null;
}
function hintTick() {
  if (G.flags.noHint || G.over) { if (UI.hint) { UI.hint = null; tutShow(); } return; }
  const k = hintKey();
  if (UI.hint && UI.hint.k !== k) { UI.hint = null; tutShow(); }
  if (UI.hint || !k || !HINTS[k] || G.flags['h_' + k]) return;
  UI.hint = { k, title: HINTS[k][0], t: HINTS[k][1] }; UI.hintMin = false; tutShow();
}
function hintDone() { if (UI.hint) G.flags['h_' + UI.hint.k] = 1; UI.hint = null; tutShow(); }

// ---------- 次の目標：今やる一手を具体的に ----------
function nextStep() {
  const p = G.p; if (p.route === 'church') return '';
  const ds = anyDraft() ? draftList() : [];
  const fair = ds.find(x => x[2].fair);
  if (fair) return hasSubmit(p.city) ? `大学で『${discTitle(fair[0], fair[1])}』を提出する` : `大学のある町へ行き『${discTitle(fair[0], fair[1])}』を提出する`;
  if (ds.length) { const [f, i, d] = ds[0], lo = ['lg', 'src', 'sty'].filter(k => d[k] < 35); return lo.length ? `研究室の「論文の推敲」で${lo.map(k => DRAFT_K[k][0] + Math.round(d[k]) + '/35').join('・')}` : `研究室の「論文の推敲」で清書する`; }
  const f = p.field, r = p.research[f]; if (!r) return '';
  if (typeof blockMsg === 'function' && blockMsg(f)) return '研究室の「テーマ一覧」で、開けるテーマを選ぶ';
  const n = need(f, r.found);
  if (r.g1 < n.a) return `研究室で「講読」（講読 ${Math.round(r.g1)}/${n.a}）`;
  if (r.g2 < n.b) return `研究室で「討論」（論証 ${Math.round(r.g2)}/${n.b}）${r.q < 1 ? '。先に「問題提起」で問いを立てると強い' : ''}`;
  return '研究室で「註解を書く」（発見できる！）';
}
const GOAL_SUB = {
  '教会との関係': p => `いま ${Math.round(p.church)}。教会で巡礼・献金をする`,
  '名声': p => `いま名声 ${Math.round(p.fame)}。講義・論文・討論会で上がる`,
  '護衛': () => '修道会・騎士団や城で護衛を雇う',
  '庇護': () => '宮廷で王侯に謁見して庇護を願う',
  '説教': p => `功績 ${p.merit || 0}/3。研究室の「その他」→「説教する」`,
  '理性度': () => `いまヨーロッパの理性度 ${Math.round(globalReason())}`,
};
function goalSub(g) {
  if (!g) return '';
  if (/講読|発見|論文/.test(g.t)) return nextStep();
  for (const k in GOAL_SUB) if (g.t.includes(k)) return GOAL_SUB[k](G.p);
  return '';
}

// ===== 第13段階：チュートリアルを大きく出す（先生の立ち絵＋押す所を光らせる） =====
const TUT_SEL = {
  goal: '.goalpill', talk: () => [...document.querySelectorAll('#cards .bchip, .bchip')].find(b => b.querySelector('.pf')), npc: '.win .x',
  lab: '[data-act="panel:lab"]', labui: '.lbR', lectio: 'button[onclick="doLectio()"]', time: '.topbar',
  disp: 'button[onclick="doDisputatio()"]', quaes: 'button[onclick="doQuaestio()"]', comm: 'button[onclick="doCommentatio()"]',
  sermon: () => document.querySelector('[data-gen="sermon"]') || document.querySelector('.lba.more'),
  draft: '.lbtabs button:nth-child(2)', revise: '.drg', fair: '.fairb',
  submit: () => document.querySelector('[data-cmd="submit"]') || (UI.panel ? document.querySelector('.win .x') : document.querySelector('.goalpill')),
  travel: () => [...document.querySelectorAll('.bchip')].find(b => b.textContent.includes('町を出る')),
};
function tutTarget() {
  if (!G || !G.tut || G.tut.min) return null;
  const st = TUT()[G.tut.step]; if (!st) return null;
  const s = TUT_SEL[st.id]; if (!s) return null;
  const e = typeof s === 'function' ? s() : document.querySelector(s);
  return e && e.offsetParent !== null ? e : null;
}
function tutPlace() {
  const el = $('#tut'); if (!el || !el.classList.contains('big')) return;
  const vis = id => { const e = document.getElementById(id); return e && !e.classList.contains('hidden') && getComputedStyle(e).display !== 'none'; };
  const cover = (typeof FX !== 'undefined' && (FX.busy || FX.inCeleb)) || vis('modal') || vis('mg'); el.style.visibility = cover ? 'hidden' : ''; if (cover) return;
  const ring = el.querySelector('.tspot'), arr = el.querySelector('.tarrow'), box = el.querySelector('.tbig');
  const t = tutTarget(), stg = $('#stage').getBoundingClientRect(), sc = stg.width / 1280;
  if (!t || !ring) { if (ring) ring.style.display = 'none'; if (arr) arr.style.display = 'none'; el.classList.toggle('dim', !!el.dataset.read); if (box) box.classList.toggle('top', false); return; }
  const r = t.getBoundingClientRect(), x = (r.left - stg.left) / sc, y = (r.top - stg.top) / sc, w = r.width / sc, h = r.height / sc;
  ring.style.display = 'block'; Object.assign(ring.style, { left: x - 6 + 'px', top: y - 6 + 'px', width: w + 12 + 'px', height: h + 12 + 'px' });
  const low = y + h / 2 > 430; box.classList.toggle('top', low);
  arr.style.display = 'block'; arr.className = 'tarrow ' + (low ? 'down' : 'up');
  Object.assign(arr.style, { left: x + w / 2 - 22 + 'px', top: (low ? y - 62 : y + h + 14) + 'px' });
  el.classList.remove('dim');
}
setInterval(() => { try { tutPlace(); } catch (e) { } }, 150);
tutShow = function () {
  const el = $('#tut');
  if (!G || (!G.tut && !UI.hint)) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  const mid = MENTOR[G.p.route], onp = UI.panel ? ' onpanel' : '';
  const min = G.tut ? G.tut.min : UI.hintMin;
  if (min) { el.className = 'tutmin' + onp; el.innerHTML = `<div class="tutp" onclick="tutMin(false)">${portraitHTML(mid, 56, 64)}</div><div class="tutbadge" onclick="tutMin(false)">！</div>`; return; }
  let head, body, btns, read;
  if (!G.tut) { const h = UI.hint; read = true;
    head = `<span>はじめての画面</span>`; body = `<b class="tbt">${h.title}</b>${h.t.replace(/\n/g, '<br>')}`;
    btns = `<button class="btn green" onclick="hintDone()">わかった</button><button class="btn gray sm" onclick="G.flags.noHint=1;hintDone()">もう説明しない</button>`;
  } else {
    const steps = TUT(), st = steps[G.tut.step];
    if (!st) { G.tut = null; el.classList.add('hidden'); return; }
    if (G.tut.entered !== G.tut.step) { G.tut.entered = G.tut.step; if (st.enter) st.enter(); }
    if (st.id === 'walk' && G.tut.m0 === undefined) G.tut.m0 = ENG.movedTotal;
    const txt = typeof st.t === 'function' ? st.t() : st.t; read = !!st.next;
    head = `<span class="tstep">${steps.map((_, k) => `<i class="${k < G.tut.step ? 'd' : k === G.tut.step ? 'c' : ''}"></i>`).join('')}</span>`;
    body = txt.replace(/\n/g, '<br>');
    btns = `${st.next ? `<button class="btn green" onclick="tutNext()">${st.btn || (st.last ? '終わる' : '次へ ▶')}</button>` : '<span class="tdo">▶ やってみよう</span>'}<button class="btn gray sm" onclick="if(confirm('チュートリアルをやめますか？'))G.tut=null,tutShow()">やめる</button>`;
  }
  el.className = 'big' + onp; el.dataset.read = read ? '1' : '';
  el.innerHTML = `<div class="tspot"></div><div class="tarrow"></div>
    <div class="tbig"><div class="tbigp">${portraitHTML(mid, 150, 172)}</div><div class="tbigb"><div class="tbign"><b>${D(mid).name}</b>${head}<button class="tutx" onclick="tutMin(true)" title="小さくする">小さくする ▼</button></div><div class="tbigt">${body}</div><div class="tbigbtn">${btns}</div></div></div>`;
  tutPlace();
};
