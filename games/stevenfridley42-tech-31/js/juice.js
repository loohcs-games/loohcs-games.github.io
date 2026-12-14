// ===== 第13段階：手応えの演出（ゲージが伸びる・能力が上がる・発見・受理） =====
const STAT_NM = { logic: '論理', auth: '博識', obs: '観察', rhet: '弁論', faith: '信心' };

// ---------- 研究の行動：結果カードにゲージの伸びを出す ----------
const _actJ = act;
act = function (days, fn) {
  if (G && G.p && G.p.research && !FX.inAct) { const f = G.p.field, r = G.p.research[f]; FX.pre = { f, g1: r.g1, g2: r.g2, q: r.q, found: r.found }; }
  return _actJ(days, fn);
};
const _showActJ = showActFx;
showActFx = function (info, lines, before) {
  _showActJ(info, lines, before);
  const pre = FX.pre; FX.pre = null;
  const box = document.querySelector('#actfx .afbox'); if (!box || !pre) return;
  const r = G.p.research[pre.f]; if (!r || r.found !== pre.found) return;
  const n = need(pre.f, r.found), rows = [];
  [['g1', '講読', n.a], ['g2', '論証', n.b]].forEach(([k, nm, mx]) => {
    const a = pre[k], b = r[k], d = Math.round(b - a); if (Math.abs(d) < 1) return;
    const full = b >= mx && a < mx;
    rows.push(`<div class="afg ${full ? 'full' : ''}"><label>${nm}</label><div class="afbar ${k}"><i style="--a:${Math.min(100, a / mx * 100)}%;--b:${Math.min(100, b / mx * 100)}%"></i><em>${Math.floor(b)} / ${mx}</em></div><b class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : ''}${d}</b>${full ? '<span class="afok">満ちた！</span>' : ''}</div>`);
  });
  if (r.q > pre.q) rows.push(`<div class="afg"><label>問い</label><div class="afq">${'◆'.repeat(r.q).replace(/◆$/, '<i>◆</i>')}${'◇'.repeat(3 - r.q)}</div><b class="up">+1</b></div>`);
  if (!rows.length) return;
  const g = document.createElement('div'); g.className = 'afgs'; g.innerHTML = rows.join(''); box.insertBefore(g, box.querySelector('.afskip'));
  if (resReady(pre.f)) { const x = document.createElement('div'); x.className = 'afready'; x.textContent = '✦ 材料が揃った！ 註解を書ける ✦'; g.appendChild(x); }
  clearTimeout(FX.timer); FX.timer = setTimeout(endActFx, 3400);
};
// 手がかりはカードの中に出す
function fxAddClue(t) {
  const box = document.querySelector('#actfx:not(.hidden) .afbox'); if (!box) return false;
  const c = document.createElement('div'); c.className = 'afclue'; c.innerHTML = `<small>🔍 手がかりを見つけた</small>「${t}」`;
  box.insertBefore(c, box.querySelector('.afskip'));
  clearTimeout(FX.timer); FX.timer = setTimeout(endActFx, 4200);
  return true;
}

// ---------- 能力・名声が上がったら、右上に浮かぶ札 ----------
const JW = { g: null, s: {}, fame: 0 };
function juiceWatch() {
  if (!G || !G.p || !G.p.stats) return;
  const p = G.p;
  if (JW.g !== G) { JW.g = G; JW.s = {}; for (const k in STAT_NM) JW.s[k] = Math.floor(p.stats[k] || 0); JW.fame = Math.round(p.fame); return; }
  const ups = [];
  for (const k in STAT_NM) { const v = Math.floor(p.stats[k] || 0); if (v > JW.s[k]) ups.push([`${STAT_NM[k]} ${v}`, `+${v - JW.s[k]}`, 'st']); JW.s[k] = v; }
  const fm = Math.round(p.fame); if (fm > JW.fame) ups.push([`名声 ${fm}`, `+${fm - JW.fame}`, 'fm']); else if (fm < JW.fame) ups.push([`名声 ${fm}`, `${fm - JW.fame}`, 'fm dn']);
  JW.fame = fm;
  ups.forEach((u, k) => setTimeout(() => popChip(...u), k * 260));
}
function popChip(t, d, cls) {
  const host = $('#stage'); if (!host) return;
  const n = document.querySelectorAll('.jchip').length;
  const e = document.createElement('div'); e.className = 'jchip ' + cls; e.style.top = (150 + n * 46) + 'px';
  e.innerHTML = `<span>${cls.includes('dn') ? '▼' : '▲'}</span>${t}<b>${d}</b>`;
  host.appendChild(e); setTimeout(() => e.remove(), 2600);
}
setInterval(() => { try { juiceWatch(); } catch (e) { } }, 250);

// ---------- 大きな祝い（発見・受理） ----------
function confetti(n = 46) {
  let h = ''; for (let k = 0; k < n; k++) { const x = Math.random() * 100, dl = Math.random() * .9, du = 2 + Math.random() * 1.6, c = ['#ffd870', '#fff3c8', '#e8b040', '#f6eedc', '#c8402c'][k % 5], r = Math.random() * 360;
    h += `<i style="left:${x}%;animation-delay:${dl}s;animation-duration:${du}s;background:${c};transform:rotate(${r}deg)"></i>`; }
  return `<div class="jconf">${h}</div>`;
}
function celebrate(html, cls) {
  const el = fxEl('celeb');
  el.className = cls; el.innerHTML = `<div class="jrays"></div>${confetti()}<div class="jbox">${html}<div class="jgo">クリックで続ける</div></div>`;
  FX.busy = true; FX.inCeleb = true;
  const t0 = Date.now();
  el.onclick = () => { if (Date.now() - t0 < 700) return; el.classList.add('out'); setTimeout(() => { el.className = 'hidden'; el.innerHTML = ''; }, 250); FX.busy = false; FX.inCeleb = false; render(); if (typeof nextTalk === 'function' && FX.talk.length) nextTalk(); else flushQ(); };
  // 名声の数字を数え上げる
  const cnt = el.querySelector('[data-from]');
  if (cnt) { const a = +cnt.dataset.from, b = +cnt.dataset.to; let k = 0; const tm = setInterval(() => { k++; cnt.textContent = Math.round(a + (b - a) * Math.min(1, k / 30)); if (k >= 30) clearInterval(tm); }, 40); }
}
addEventListener('keydown', e => {
  if (!FX.inCeleb) return; const k = e.key.toLowerCase();
  if (['enter', ' ', 'e', 'escape'].includes(k)) { e.preventDefault(); e.stopImmediatePropagation(); $('#celeb').onclick(); }
}, true);

// 発見：註解が成功したら、結果カードのあとに祝う
const _commWriteJ = commWrite;
commWrite = function (grade, notes) {
  const f = G.p.field, i0 = G.p.research[f].found;
  _commWriteJ(grade, notes);
  if (G.p.research[f].found > i0) FX.celebrate = { f, i: i0 };
};
const _endActJ = endActFx;
endActFx = function () {
  const c = FX.celebrate, el = $('#actfx'), open = el && !el.classList.contains('hidden');
  if (!c || !open) return _endActJ();
  FX.celebrate = null; clearTimeout(FX.timer); FX.hold = false;
  el.classList.add('out'); setTimeout(() => { el.classList.add('hidden'); el.classList.remove('out'); }, 200);
  const { f, i } = c, F = FIELDS[f], d = G.p.drafts && G.p.drafts[dkey(f, i)], r = G.p.research[f];
  const cells = [...Array(TOPN).keys()].map(k => `<span class="${k === i ? 'new' : r.pub[k] === 2 ? 'pub' : r.pub[k] === 1 ? 'got' : ''}">${k === i ? F.icon : r.pub[k] ? F.icon : ''}</span>`).join('');
  celebrate(`<div class="jkind">発　見</div><div class="jsub">${F.icon} ${F.name}　テーマ ${i + 1} / ${TOPN}</div><div class="jtitle">『${discTitle(f, i)}』</div>
    <div class="jcells">${cells}</div>
    ${d && d.ans ? `<div class="jnote ${d.ans}">${d.ans === 'right' ? '✓ 問いに正しく答えた ― 論文が強くなる' : '✗ 手がかりが足りず、答えを誤った……'}</div>` : ''}
    <div class="jnext">草稿ができた。「論文の推敲」で磨いて、大学に提出しよう</div>`, 'found');
};

// 受理：学会で論文が通ったら、変わったものを前→後で動かして見せる
function pubSnap(city) { const p = G.p, g = curGoal(); return { fame: Math.round(p.fame), church: Math.round(p.church), susp: Math.round(p.susp), merit: Math.round(p.merit || 0), reason: Math.round(G.reason[city]), inf: Math.round(p.influence[city] || 0), goal: g.L.findIndex(x => !x.ok()), goals: g.L.length, title: fameTitle(p.fame) }; }
function jMeter(label, a, b, lo, hi, cls, fmt = v => v) {
  if (a === b) return '';
  const pa = (a - lo) / (hi - lo) * 100, pb = (b - lo) / (hi - lo) * 100, d = b - a;
  return `<div class="jm"><label>${label}</label><div class="jmbar ${cls}"><i style="--a:${pa}%;--b:${pb}%"></i>${cls === 'rs' ? '<span>信仰</span><span>理性</span>' : ''}</div><b>${fmt(a)} → ${fmt(b)}</b><em class="${(cls === 'bad' ? -d : d) > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : ''}${d}</em></div>`;
}
const _finishReviewJ = finishReview;
finishReview = function (f, i, ok) {
  const city = G.p.city, a = pubSnap(city);
  _finishReviewJ(f, i, ok);
  if (!ok || G.over) return;
  const b = pubSnap(city), pubT = G.p.research.reduce((x, r) => x + r.pub.filter(v => v === 2).length, 0), cn = CITIES[city].name;
  JW.fame = b.fame; // 右上の札と二重にしない
  if (typeof echoPlan === 'function') echoPlan(f, i, city);
  const rows = [
    jMeter('教会との関係', a.church, b.church, -100, 100, 'ch', signed),
    jMeter('異端の嫌疑', a.susp, b.susp, 0, 100, 'bad'),
    isCleric() ? jMeter('功績', a.merit, b.merit, 0, Math.max(100, b.merit * 1.3), 'gd') : '',
    jMeter(`${cn}の空気`, a.reason, b.reason, 0, 100, 'rs'),
    jMeter(`${cn}での影響力`, a.inf, b.inf, 0, Math.max(50, b.inf * 1.3), 'gd'),
  ].join('');
  const goalUp = b.goal > a.goal || (a.goal >= 0 && b.goal < 0);
  celebrate(`<div class="jkind">受　理</div><div class="jsub">${cn}の学会</div><div class="jtitle">『${discTitle(f, i)}』</div>
    <div class="jfame"><small>名声</small><b data-from="${a.fame}" data-to="${b.fame}">${a.fame}</b><em>+${b.fame - a.fame}</em></div>
    ${!isCleric() && b.title !== a.title ? `<div class="jrank">称号が上がった：<b>${b.title}</b></div>` : ''}
    ${rows ? `<div class="jms">${rows}</div>` : ''}
    <div class="jgoal ${goalUp ? 'up' : ''}">${goalUp ? `✦ 勝利への道が進んだ：目標 ${a.goal + 1} → ${b.goal < 0 ? b.goals : b.goal + 1} / ${b.goals}` : `発表した論文 ${pubT} 本　・　勝利への道 目標 ${(b.goal < 0 ? b.goals : b.goal + 1)} / ${b.goals}`}</div>
    <div class="jnext">論文の評判は、これから数週かけて広まっていく……</div>`, 'pub');
};

// ---------- 数週後に届く反響 ----------
function echoPlan(f, i, city) {
  const p = G.p, now = G.slot || 0; p.echo = p.echo || [];
  const first = !p.pupil && p.fame >= 30 && Math.random() < .45 ? 'student' : 'invite';
  const pool = ['patron', 'rival', 'ally', 'church'].sort(() => Math.random() - .5);
  p.echo.push({ f, i, city, kind: first, at: now + 2 }, { f, i, city, kind: pool[0], at: now + 3 + Math.floor(Math.random() * 3) });
}
function echoPick(arr) { return arr.length ? arr[Math.floor(Math.random() * arr.length)] : null; }
function echoRun(e) {
  const p = G.p, T = `『${discTitle(e.f, e.i)}』`, sl = slant(), cn = CITIES[e.city].name;
  const sch = NPCS.filter(d => active(d.id) && !N(d.id).disgraced && scholar(d.id));
  const push = (npc, text, eff, choices) => Q.push({ title: `反響 ― ${T}`, npc, text: text + (eff ? `\n\n<b>${eff}</b>` : ''), choices });
  if (e.kind === 'student') {
    if (p.pupil) e.kind = 'invite';
    else { const name = PUPIL_NAMES[Math.floor(Math.random() * PUPIL_NAMES.length)];
      log(`論文${T}を読んだ学生${name}が弟子入りを願い出た。`);
      return push(null, `一人の学生が戸口に立っていた。\n「${cn}であなたの${T}を読みました。どうか弟子にしてください。支度金は要りません」`, '', [
        { label: `${name}を弟子にする（給金 月3）`, cls: 'green', fn: () => { p.pupil = { name, lv: 1, wk: 0 }; log(`${name}を弟子にとった。`); toast(`${name}が弟子になった。研究を毎週手伝ってくれる。`); } },
        { label: '断る', cls: 'gray', fn: () => { p.fame += 1; } }]); }
  }
  if (e.kind === 'invite') {
    const cs = Object.keys(CITIES).filter(c => c !== e.city && CITIES[c].academy); const c = echoPick(cs) || e.city;
    const g = 10 + e.i * 4; p.money += g; p.fame += 3; p.influence[c] = (p.influence[c] || 0) + 6;
    log(`${CITIES[c].name}の大学から${T}についての講義に招かれた（+${g}F）。`);
    return push(null, `${CITIES[c].name}の大学から手紙が届いた。\n「貴殿の${T}は当地でも評判です。写しが学生の間で回し読みされています。謝礼を同封しますので、ぜひ一度講義を」`, `${g}フローリン・名声 +3・${CITIES[c].name}での影響力 +6`);
  }
  if (e.kind === 'patron') {
    const pt = echoPick(NPCS.filter(d => active(d.id) && D(d.id).patron));
    if (pt) { const g = 15 + e.i * 5; p.money += g; N(pt.id).aff += 8; log(`${pt.name}が${T}を読み、贈り物をくれた（+${g}F）。`);
      return push(pt.id, `${pt.name}の使いが、封蝋つきの手紙と小袋を届けに来た。\n「${T}、宮廷でも話題になっておる。これからも励むがよい」`, `${g}フローリン・${pt.name}の友好度 +8`); }
    e.kind = 'ally';
  }
  if (e.kind === 'rival') {
    const rv = echoPick(sch.filter(d => d.fields.includes(e.f) && N(d.id).aff < 60));
    if (rv) { N(rv.id).aff -= 6; p.fame += 2; log(`${rv.name}が${T}を見て悔しがっているらしい。`);
      return push(rv.id, `${rv.name}が、あなたの${T}を読んで机を叩いたという噂だ。\n「……先を越されたか。だが次はこうはいかんぞ」\nライバルが本気になった。それだけ、あなたの論文が効いたということだ。`, `名声 +2・${rv.name}の友好度 -6`); }
    e.kind = 'ally';
  }
  if (e.kind === 'church') {
    if (isCleric()) { p.merit += 5; p.church += 2; return push(null, `司教から書状が届いた。\n「${T}、教区の司祭たちに読ませている。よき働きである」`, '功績 +5・教会との関係 +2'); }
    if (sl === 's') { p.church -= 3; p.susp += 3; log(`${T}について、教会から警告の書状が届いた。`);
      return push(null, `教会の封印のある書状が届いた。\n「${T}の中のいくつかの命題は、信仰を危うくするおそれがある。言葉を慎まれよ」\n……あなたの論文は、教会が無視できないほど読まれている。`, '教会との関係 -3・異端の嫌疑 +3'); }
    p.church += 4; return push(null, `${cn}の司教から書状が届いた。\n「${T}は信仰と理性の調和をよく示している。神学部でも読ませたい」`, '教会との関係 +4');
  }
  // ally
  const al = echoPick(sch.filter(d => d.fields.includes(e.f) || d.stance === (sl === 's' ? 'separate' : 'harmony'))) || echoPick(sch);
  if (!al) return;
  N(al.id).aff += 8; p.fame += 2; log(`${al.name}が${T}を称賛した。`);
  push(al.id, `${al.name}から手紙が届いた。\n「${T}を拝読しました。とくに${(CLUES[e.f + sl + e.i] || [])[0] ? `「${CLUES[e.f + sl + e.i][0]}」への答えは` : '論の運びは'}見事です。いつか語り合いましょう」`, `名声 +2・${al.name}の友好度 +8`);
}
function echoCheck() {
  const p = G.p; if (!p || !p.echo || !p.echo.length || G.over) return;
  const now = G.slot || 0, due = p.echo.filter(e => e.at <= now); if (!due.length) return;
  p.echo = p.echo.filter(e => e.at > now);
  due.forEach(e => { try { echoRun(e); } catch (err) { console.warn(err); } });
}
const _pupilWeekJ = pupilWeek;
pupilWeek = function () { _pupilWeekJ.apply(this, arguments); echoCheck(); };
