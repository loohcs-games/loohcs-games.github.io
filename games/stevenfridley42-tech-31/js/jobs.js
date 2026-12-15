// ===== 第15段階：任務は研究と切り離す。ときどき依頼の手紙が届き、果たすと謝礼や名品がもらえる =====
questKeyOk = () => true;   // 研究の発見に「鍵」は要らない
keyLine = () => '';

// ---------- 名品：店では買えない、研究がぐんと進む道具 ----------
const RELICS = [
  { id: 'r_boeth', name: 'ボエティウス自筆とされる『哲学の慰め』', fields: [0, 5, 7], bonus: 12, desc: '獄中で書かれた慰めの書。余白に古い書き込みがある。' },
  { id: 'r_astro', name: '名工アル＝ザルカーリーの黄金アストロラーベ', fields: [3, 4], bonus: 15, desc: 'トレドの名工の作。目盛りが驚くほど細かい。' },
  { id: 'r_lens', name: 'アル＝ハイサムの水晶レンズ', fields: [4, 3], bonus: 14, desc: '光を少しもゆがめない、伝説のレンズ。' },
  { id: 'r_arist', name: 'アリストテレス全集のギリシア語写本', fields: [1, 2, 7], bonus: 13, desc: 'コンスタンティノープル渡りの完本。' },
  { id: 'r_avic', name: 'アヴィセンナ『治癒の書』の完本', fields: [0, 1, 2], bonus: 13, desc: '欠けた巻のない、世にも稀な一揃い。' },
  { id: 'r_digest', name: 'ユスティニアヌス『学説彙纂』の大型写本', fields: [6, 5], bonus: 14, desc: 'ボローニャの法学者たちが羨む一冊。' },
  { id: 'r_anselm', name: 'アンセルムスの祈祷書', fields: [0, 2], bonus: 14, desc: 'ベック修道院に伝わった祈りの書。' },
  { id: 'r_sicnon', name: 'アベラール『然りと否』の原本', fields: [7, 1, 5], bonus: 13, desc: '矛盾する権威を並べた、論争の書。' },
  { id: 'r_almag', name: '金泥の『アルマゲスト』', fields: [3], bonus: 16, desc: '星表の一つ一つが金で記された豪華本。' },
  { id: 'r_galen', name: 'ガレノス全集のアラビア語写本', fields: [2, 4], bonus: 13, desc: 'フナインの訳。図が多く、正確だ。' },
  { id: 'r_seneca', name: 'セネカ書簡集の古代写本', fields: [5, 6], bonus: 13, desc: 'ローマ時代にさかのぼるという古い写本。' },
  { id: 'r_euclid', name: 'アデラード訳『原論』の献呈本', fields: [7, 4, 3], bonus: 12, desc: '王に献じられた美しい写本。' },
].map(r => Object.assign(r, { relic: true, price: 0 }));
RELICS.forEach(r => { if (!ITEMS.some(x => x.id === r.id)) ITEMS.push(r); });

// ---------- 依頼を作る ----------
const JOB_WHY = ['わが書庫にどうしても加えたい', '研究に欠かせぬものなのだ', '亡き父の形見だと聞いている', '王への献上品にしたいのだ', '修道院の誇りを取り戻したい', '異端の疑いを晴らすために要る', '若い学生たちに見せてやりたい', 'あれが悪人の手に渡るのは忍びない'];
const JOB_FROM = ['ある修道院長', '大聖堂の参事会員', '富裕な羊毛商人', '老いた騎士', '大学の総長', '司教座の文書係', '旅の写本収集家', '女子修道院長'];
function reqTier() { const p = G.p; const disc = FIELDS.reduce((a, _, f) => a + (p.research[f] ? p.research[f].found : 0), 0); return clamp(Math.floor(disc / 3) + (chance(.3) ? 1 : 0), 0, 5); }
function makeJob() {
  const p = G.p, f = Math.floor(Math.random() * FIELDS.length), i = reqTier();
  const k = qk(f, i); p.quests = p.quests || {}; const old = p.quests[k], seed = G.seed, lg = log;
  let q; G.seed = 'J' + Math.random(); log = () => {};
  try { delete p.quests[k]; q = questOf(f, i); } finally { G.seed = seed; log = lg; delete p.quests[k]; if (old) p.quests[k] = old; }
  p.jobN = (p.jobN || 0) + 1; q.k = 'J' + p.jobN; q.job = true; q.seen = false;
  const ns = NPCS.filter(d => active(d.id) && !N(d.id).disgraced && d.id !== MENTOR[p.route] && d.id !== q.npc);
  const who = chance(.55) && ns.length ? ns[Math.floor(Math.random() * ns.length)] : null;
  q.from = { npc: who ? who.id : null, name: who ? who.name : pick(JOB_FROM), why: pick(JOB_WHY) };
  const free = RELICS.filter(r => !p.items.includes(r.id) && !(p.jobs || []).some(j => j.reward.relic === r.id));
  const relic = free.length && chance(.5) ? pick(free).id : null;
  const base = 50 + i * 30 + Math.floor(Math.random() * 25);
  q.reward = { money: relic ? Math.round(base * .4) : base, relic, fame: 2 + i };
  q.due = (G.slot || 0) + 10 + i * 2 + Math.floor(Math.random() * 5);
  return q;
}
const relicOf = id => ITEMS.find(x => x.id === id);
const jobIc = q => QTYPE_IC[q.type] || '📜';
const rewardText = R => `${R.money}フローリン${R.relic ? `＋名品「${relicOf(R.relic).name}」` : ''}`;
function weeksLeft(q) { return q.due - (G.slot || 0); }

// ---------- 手紙が届く ----------
function jobIntro() {
  const p = G.p, mid = MENTOR[p.route];
  Q.push({ title: '師の話 ― 依頼の手紙', npc: mid, text: `${D(mid).name}「手紙が届いたようだな。名が知られてくると、学者のもとには頼みごとが舞いこむものだ。\n\n・引き受けるか断るかは、きみの自由だ。同時に抱えられるのは2件まで\n・期限までに果たせば、たっぷりの謝礼がもらえる。ときには、店では決して買えない<b>名品</b>を譲ってくれることもある\n・名品は研究室の「道具」の台に置くと、研究がぐんと進む\n・期限を過ぎれば、頼み主の信頼を失う。無理なものは断るのも知恵だ\n・引き受けた依頼は、左の「任務」（Qキー）で、次に何をすればよいか確かめられる。初めての種類なら、私が手順を教えよう」` });
}
function jobLetter(q) {
  const p = G.p, s = q.from, busy = (p.jobs || []).length >= 2;
  const text = `${s.name}から手紙が届いた。\n\n「${s.why}。「${q.item}」を手に入れてはもらえまいか。」\n\n<b>依頼：${jobIc(q)} 「${q.item}」</b>\nやり方：${QTYPE_JP[q.type]}\n期限：あと${weeksLeft(q)}週（${slotDate(q.due)}まで）\n謝礼：<b>${rewardText(q.reward)}</b>${q.reward.relic ? `\n　└ ${relicOf(q.reward.relic).desc}（${relicOf(q.reward.relic).fields.map(f => FIELDS[f].name).join('・')} +${relicOf(q.reward.relic).bonus}）` : ''}${busy ? '\n\n<span class="red">いまは依頼を2件抱えている。引き受けるなら、どれかを取り下げる必要がある。</span>' : ''}`;
  Q.push({ title: '依頼の手紙', npc: s.npc, text, choices: [
    { label: busy ? '引き受けない（手いっぱい）' : '引き受ける', cls: busy ? 'gray' : 'green', fn: () => { if (busy) return; p.jobs.push(q); log(`依頼を引き受けた：${s.name}「${q.item}」（${QTYPE_JP[q.type]}・期限 ${slotDate(q.due)}）`); toast(`依頼を引き受けた。\n左の「任務」で手順を確かめよう。`); render(); } },
    { label: '丁重に断る', cls: 'gray', fn: () => { log(`${s.name}の依頼を断った。`); } },
  ].filter((c, k) => !(busy && k === 1)) });
}
function jobTick() {
  const p = G.p; p.jobs = p.jobs || []; p.jobsDone = p.jobsDone || [];
  const now = G.slot || 0;
  p.jobs.filter(q => now > q.due).forEach(q => {
    p.jobs = p.jobs.filter(x => x !== q); p.fame = Math.max(0, p.fame - 2); if (q.from.npc) N(q.from.npc).aff -= 10;
    log(`依頼の期限が過ぎた：${q.from.name}「${q.item}」`);
    Q.push({ title: '依頼の期限切れ', npc: q.from.npc, text: `${q.from.name}から短い手紙が届いた。\n\n「約束の日は過ぎた。もう頼みはしない。」\n\n名声 -2${q.from.npc ? '・友好度 -10' : ''}` });
  });
  if (p.jobs.length >= 2 || now < (p.letterAt || 5)) return;
  if (G.tut && typeof TUT === 'function' && G.tut.step < TUT().length && now < 10) return; // 最初の導入中は待つ
  const q = makeJob();
  if (!G.flags.jobIntro) { G.flags.jobIntro = 1; jobIntro(); }
  jobLetter(q);
  p.letterAt = now + 3 + Math.floor(Math.random() * 4);
}
const _monthTickJ = monthTick;
monthTick = function () { _monthTickJ.apply(this, arguments); if (G && !G.over) jobTick(); };

// ---------- 果たしたとき ----------
const _qFinishJ = qFinish;
qFinish = function (q, qual, msg, extra) {
  if (!q.job) return _qFinishJ(q, qual, msg, extra);
  const p = G.p, R = q.reward;
  q.done = true; q.st = 9; q.q = clamp(qual, 0, 1); if (extra) Object.assign(q, extra);
  const money = Math.round(R.money * (q.fake ? .3 : .75 + q.q * .35)), relic = !q.fake && R.relic && !p.items.includes(R.relic) ? R.relic : null, fame0 = p.fame;
  p.money += money; if (p._prev) p._prev.money += money; /* 謝礼は収入の3割減（balance.js）の対象外 */ if (relic) p.items.push(relic); p.fame += q.fake ? 0 : R.fame; if (q.from.npc) N(q.from.npc).aff += q.fake ? -5 : 10;
  p.jobs = (p.jobs || []).filter(x => x !== q); p.jobsDone = p.jobsDone || [];
  p.jobsDone.push({ item: q.item, type: q.type, from: q.from.name, money, relic, fake: !!q.fake, at: G.slot || 0 });
  log(`依頼を果たした：${q.from.name}「${q.item}」（謝礼 ${money}F${relic ? `・名品「${relicOf(relic).name}」` : ''}）`);
  const RL = relic && relicOf(relic);
  const html = `<div class="jkind">依頼達成</div><div class="jsub">${jobIc(q)} ${q.from.name}の依頼</div><div class="jtitle">「${q.item}」</div>
    <div class="jnote">${msg.replace(/\n/g, '<br>')}</div>
    <div class="jfame"><small>謝礼</small><b data-from="0" data-to="${money}">0</b><em>フローリン</em></div>
    ${q.fake ? '<div class="jnote wrong">……だが、品が偽物だと見抜かれ、謝礼は値切られた。</div>' : ''}
    ${RL ? `<div class="jrelic"><small>名品を譲り受けた</small><b>${RL.name}</b><span>${RL.desc}<br>${RL.fields.map(f => FIELDS[f].icon + FIELDS[f].name).join('・')} +${RL.bonus}　研究室の「道具」の台に置こう</span></div>` : ''}
    ${!q.fake ? `<div class="jnext">名声 ${fame0} → ${p.fame}${q.from.npc ? `・${q.from.name}との友好度 +10` : ''}</div>` : ''}`;
  if (typeof celebrate === 'function') setTimeout(() => celebrate(html, 'job'), 250);
  else Q.push({ title: '依頼を果たした', text: msg });
  render();
};

// ---------- 任務の画面 ----------
activeQuest = function () { return (G.p.jobs || [])[0] || null; };
questAct = function (k, j) {
  const q = (G.p.jobs || []).find(x => x.k === k); if (!q) return;
  const a = questView(q).acts[j]; if (!a || a.dis) return;
  if (a.go) { UI.panel = null; render(); return travelTo(a.go); }
  a.fn(); render();
};
function jobDrop(k) {
  const p = G.p, q = (p.jobs || []).find(x => x.k === k); if (!q) return;
  showModal({ title: '依頼を取り下げる', text: `${q.from.name}の依頼「${q.item}」を取り下げますか？\n頼み主はがっかりするだろう。${q.from.npc ? '（友好度 -5）' : ''}`, choices: [
    { label: '取り下げる', cls: 'red', fn: () => { p.jobs = p.jobs.filter(x => x !== q); if (q.from.npc) N(q.from.npc).aff -= 5; log(`依頼を取り下げた：「${q.item}」`); render(); } }, { label: 'やめておく', cls: 'gray' }] });
}
questsHTML = function () {
  const p = G.p, jobs = p.jobs || [], done = (p.jobsDone || []).slice().reverse();
  jobs.forEach(q => q.seen = true);
  const card = q => {
    const v = questView(q), wl = weeksLeft(q), R = q.reward;
    return `<div class="qc cur"><div class="qh"><span class="qi">${jobIc(q)}</span><div><small>${q.from.npc ? portraitHTML(q.from.npc, 22, 24) : '✉'} ${q.from.name}の依頼</small><b>「${q.item}」</b><small class="qhow">やり方：${QTYPE_JP[q.type]}</small></div><span class="qg ${wl <= 3 ? 'red' : ''}">期限まで あと${wl}週</span></div>
      <div class="qrw">謝礼：<b>${rewardText(R)}</b>${R.relic ? `<i>（${relicOf(R.relic).fields.map(f => FIELDS[f].name).join('・')} +${relicOf(R.relic).bonus}）</i>` : ''}</div>
      <ol class="qs">${v.steps.map(s => `<li class="${s.done ? 'ok' : ''}">${s.done ? '✓ ' : ''}${s.t}</li>`).join('')}</ol>
      <div class="qn">${v.now.replace(/\n/g, '<br>')}</div>
      ${q.notes.length ? `<div class="qnote">これまで：${q.notes.slice(-2).join(' ／ ')}</div>` : ''}
      <div class="qa">${v.acts.map((a, j) => `<button class="btn sm ${a.cls || ''}" data-qa="${q.k}|${j}" ${a.dis ? 'disabled' : ''}>${a.label}</button>`).join('')}<button class="btn sm gray qdrop" data-qd="${q.k}">取り下げる</button></div></div>`;
  };
  const next = Math.max(0, (p.letterAt || 5) - (G.slot || 0));
  return `<div class="qwrap"><div class="qintro">✉ ときどき、学者のあなたに頼みごとの手紙が届く。果たせば謝礼や、店では買えない名品がもらえる。（同時に2件まで）</div>
    ${jobs.map(card).join('') || `<div class="qempty">いま引き受けている依頼はない。<br><small>${jobs.length < 2 ? (next > 0 ? `次の手紙は、およそ${next}週後に届きそうだ。` : 'そろそろ次の手紙が届くころだ。') : ''}</small></div>`}
    ${done.length ? `<div class="qdone"><b>果たした依頼</b>${done.slice(0, 8).map(d => `<span>${QTYPE_IC[d.type] || '📜'} 「${d.item}」<i>${d.from}・${d.money}F${d.relic ? `・名品「${relicOf(d.relic).name}」` : ''}${d.fake ? '・偽物' : ''}</i></span>`).join('')}</div>` : ''}</div>`;
};
(() => {
  const _rp = renderPanel;
  renderPanel = function () {
    _rp();
    if (UI.panel === 'quests') { const h = document.querySelector('#panel .whead span'); if (h) h.textContent = '依頼の任務';
      document.querySelectorAll('#panel [data-qd]').forEach(b => b.onclick = () => jobDrop(b.dataset.qd)); }
  };
})();
// 任務の画面で、まだ説明していない種類の依頼があれば先生が説明する
const _hintKeyJ = hintKey;
hintKey = function () {
  if (UI.panel === 'quests' && G.flags['h_panel_quests']) { const q = (G.p.jobs || []).find(q => HINTS['quest_' + q.type] && !G.flags['h_quest_' + q.type]); if (q) return 'quest_' + q.type; }
  return _hintKeyJ();
};
HINTS.panel_quests = ['依頼の任務', 'ここには、手紙で引き受けた依頼が並ぶ。\n・それぞれの手順と「いまやること」が書いてある。ボタンを押せば、その場所へ向かったり、実行したりできる\n・期限（あと何週）に気をつけなさい\n・無理だと思ったら「取り下げる」こともできる\n依頼は研究とは別だ。研究の合間に、謝礼や名品のために果たすとよい。'];
