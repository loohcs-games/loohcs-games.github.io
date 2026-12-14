// ===== 第12段階：手がかりと最後の一択 =====
// 研究するうちに手がかりが見つかり、註解を書く前に「問いの答え」を3つから1つ選ぶ。
function clueData(f, i) { return CLUES[f + slant() + i] || null; }
function clueSt(f, i) { const p = G.p; p.clues = p.clues || {}; return p.clues[dkey(f, i)] || (p.clues[dkey(f, i)] = { a: 0, b: 0 }); }
function clueList(f, i) {
  const c = clueData(f, i); if (!c) return [];
  const s = clueSt(f, i);
  return [{ k: 'a', have: !!s.a, t: c[4] }, { k: 'b', have: !!s.b, t: c[5] }, { k: 'key', have: !!s.c, t: c[6] }];
}
function clueCount(f, i) { return clueList(f, i).filter(x => x.have).length; }

// 研究の行動で手がかりが見つかる（読む系＝手がかり一、論じる系＝手がかり二）
[['doLectio', 'a'], ['doCollatio', 'a'], ['doDisputatio', 'b'], ['doQuaestio', 'b'], ['doObservatio', 'b'], ['doMeditatio', 'b']].forEach(([fn, k0]) => {
  const o = window[fn];
  window[fn] = function () {
    let k = k0; const f = G.p.field, r = G.p.research[f], i = r.found, s0 = timeKey();
    o();
    if (!G || timeKey() === s0 || fieldDone(f) || blockMsg(f) || r.found !== i || !clueData(f, i)) return;
    const s = clueSt(f, i), n = need(f, i);
    // 決め手（3つ目）は、手がかり2つがそろい、講読・論証が半分を超えると見つかる
    if (s[k]) { if (s.c || !s.a || !s.b || r.g1 < n.a * .5 || r.g2 < n.b * .5 || !chance(.35)) return; k = 'c'; }
    else { const full = k === 'a' ? r.g1 >= n.a * .6 : r.g2 >= n.b * .6; if (!chance(full ? .55 : .3)) return; }
    s[k] = 1; UI.newClue = dkey(f, i) + (k === 'c' ? 'key' : k);
    const ct = clueData(f, i)[k === 'a' ? 4 : k === 'b' ? 5 : 6];
    if (typeof fxAddClue === 'function' && fxAddClue(ct)) {} else setTimeout(() => toast(`🔍 手がかりを見つけた\n「${ct}」`), 300);
    render();
  };
});

// 研究室の「問いと手がかり」
function clueBoxHTML(f) {
  const r = G.p.research[f];
  if (fieldDone(f)) return `<div class="lbclue"><div class="lbq"><small>この分野</small><b>すべての問いに答えを出した。ほかの分野へ進もう。</b></div></div>`;
  const i = r.found, c = clueData(f, i); if (!c) return '';
  const L = clueList(f, i), nh = L.filter(x => x.have).length;
  const hint = { a: '講読・写本の校訂をしていると見つかるかも', b: '討論・問題提起・観察・瞑想をしていると見つかるかも', key: '決め手：手がかり2つがそろい、研究が半分を超えると見つかるかも' };
  return `<div class="lbclue"><div class="lbq"><small>この問い　手がかりが多いほど正しい答えにたどり着ける　<span>手がかり ${nh} / 3</span></small><b>${c[0]}</b></div>
    <ul>${L.map(x => `<li class="${x.have ? 'on' : ''} ${x.k === 'key' ? 'key' : ''} ${UI.newClue === dkey(f, i) + x.k ? 'new' : ''}">${x.k === 'key' ? '★' : '🔍'}<span>${x.have ? x.t : `<em>？ ${hint[x.k]}</em>`}</span></li>`).join('')}</ul></div>`;
}

// 註解の前に、答えを1つ選ぶ
const _doCommC = doCommentatio;
doCommentatio = function () {
  const p = G.p, f = p.field, r = p.research[f], i = r.found, n = need(f, i), c = clueData(f, i);
  if (!c || blockMsg(f) || r.g1 < n.a || r.g2 < n.b || !questKeyOk(f, i)) return _doCommC();
  UI.newClue = null;
  // 答えは選ばない：集めた手がかりの数で、正しい答えにたどり着けるかが決まる（3つで必ず当たる）
  p.ans = { k: dkey(f, i), ok: chance(.4 + clueCount(f, i) * .2) }; return _doCommC();
  const R = rngOf('ans' + dkey(f, i) + slant()), opts = [[c[1], true], [c[2], false], [c[3], false]].map(o => [o, R()]).sort((a, b) => a[1] - b[1]).map(o => o[0]);
  const L = clueList(f, i);
  const html = `<div class="ansq"><small>${FIELDS[f].icon} ${FIELDS[f].name}　『${discTitle(f, i)}』</small><b>${c[0]}</b></div>
    <ul class="ansc">${L.map(x => `<li class="${x.have ? '' : 'no'}">${x.k === 'key' ? '★' : '🔍'} ${x.have ? x.t : '（まだ見つけていない手がかり）'}</li>`).join('')}</ul>
    <div class="small" style="margin-top:6px">手がかりに合う答えを選ぼう。当たれば論文が強くなる。外れても発見はできるが、論文が弱くなり、発表したあと反論される。</div>`;
  showModal({ title: '註解を書く前に ― 答えを決める', html, choices: opts.map(([t, ok]) => ({ label: t, fn: () => {
    p.ans = { k: dkey(f, i), ok };
    setTimeout(() => toast(ok ? '手がかりとぴたり合う。確信をもって書ける！' : '……どこか手がかりと食い違う気がする。だが、もう筆は走り出した。'), 300);
    _doCommC();
  } })).concat([{ label: 'まだ決めない', cls: 'gray' }]) });
};

// 答えの当たり外れを草稿に反映
const _commWriteC = commWrite;
commWrite = function (grade, notes) {
  const p = G.p, f = p.field, i = p.research[f].found, k = dkey(f, i);
  _commWriteC(grade, notes);
  const d = p.drafts && p.drafts[k], a = p.ans;
  if (!d || !a || a.k !== k || d.ans) return;
  d.ans = a.ok ? 'right' : 'wrong'; p.ans = null;
  if (a.ok) { d.lg = clamp(d.lg + 12, 0, 100); d.src = clamp(d.src + 6, 0, 100); }
  else { d.lg = clamp(d.lg - 12, 0, 100); }
  if (p.clues) delete p.clues[k];
};
function ansNote(d) {
  if (!d || !d.ans) return '';
  return d.ans === 'right' ? '<br><span class="green">✓ 問いに正しく答えている（論理 +12・典拠 +6）</span>' : '<br><span class="red">✗ 答えが手がかりと食い違っている（論理 -12）。発表すると、あとで反論されるかもしれない</span>';
}

// 外れた答えの論文は、発表後に反論される
const _finishReviewC = finishReview;
finishReview = function (f, i, ok) {
  const d = G.p.drafts && G.p.drafts[dkey(f, i)], wrong = d && d.ans === 'wrong';
  _finishReviewC(f, i, ok);
  if (ok && wrong) { G.p.rebut = G.p.rebut || []; G.p.rebut.push({ f, i, at: (G.slot || 0) + 2 + Math.floor(Math.random() * 4) }); }
};
function rebutCheck() {
  const p = G.p; if (!p || !p.rebut || !p.rebut.length) return;
  const now = G.slot || 0, due = p.rebut.filter(x => x.at <= now); if (!due.length) return;
  p.rebut = p.rebut.filter(x => x.at > now);
  due.forEach(({ f, i }) => {
    const c = clueData(f, i), rv = NPCS.filter(d => active(d.id) && !N(d.id).disgraced && d.fields.includes(f));
    const who = rv.length ? rv[Math.floor(Math.random() * rv.length)] : null, name = who ? who.name : 'ある大学の教授';
    const loss = 4 + i * 2; p.fame = Math.max(0, p.fame - loss);
    log(`${name}が論文『${discTitle(f, i)}』に反論した（名声 -${loss}）。`);
    Q.push({ title: '論文への反論', npc: who ? who.id : null, text: `${name}が、あなたの論文『${discTitle(f, i)}』に反論を発表した。\n\n「${c ? c[0] : 'この問い'}……その答えは手がかりと食い違っている。${c ? `正しくは『${c[1]}』だろう。` : ''}」\n\n名声 -${loss}` });
  });
}
const _monthTickC = monthTick;
monthTick = function () { _monthTickC.apply(this, arguments); if (G && !G.over) rebutCheck(); };
