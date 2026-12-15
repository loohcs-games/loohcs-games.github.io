'use strict';
// ===== 手取り足取りのチュートリアル（宰相ヘミウヌ） =====
const SPOTS = {}, tutBase = {};
function has(t) { return G.bld.some(b => b.t === t); }
function built(t) { return G.bld.some(b => b.t === t && b.built >= 1); }
function count(t) { return G.bld.filter(b => b.t === t).length; }
function calcSpots() {
  const want = { quarry: [15, 36], barracks: [25, 40], bakery: [32, 27], brewery: [35, 27], coppersmith: [25, 30], carpentry: [25, 33], house: [26, 12] };
  for (const k in want) {
    const s = has(k) && k !== 'bakery' && k !== 'brewery' && k !== 'house' ? null : findSpot(k, ...want[k]);
    if (s) SPOTS[k] = s;
  }
}
const spot = (t) => () => { const s = SPOTS[t]; if (!s) return null; const d = B[t]; return [s[0] + d.w / 2, s[1] + d.h / 2, elevAt(s[0], s[1])]; };
const markSpot = (t) => () => { let s = SPOTS[t]; if (!s) return null; const d = B[t];
  if (!canPlace(t, s[0], s[1], true).ok) { s = SPOTS[t] = findSpot(t, s[0], s[1]); if (!s) return null; }
  return { u: s[0], v: s[1], w: d.w, h: d.h, z: elevAt(s[0], s[1]) }; };
const tabOr = (m, item) => () => UI.menu === m ? `[data-b="${item}"]` : `#tabs [data-m="${m}"]`;
function firstField() { return G.bld.find(b => b.t === 'field' && b.d.water) || G.bld.find(b => b.t === 'field'); }

const pyrOpen = () => { if (!UI.panel || UI.panel.kind !== 'pyramid') openPanel('pyramid'); };
const COACH = [
  // ── 第1章　村と台地 ──
  { ch: '村と台地', t: 'ようこそ、村の長よ', b: 'わたしは宰相ヘミウヌ。まずは工事の始め方だけを、短く教えよう。<br>説明を読んでいる間は<b>時が止まっている</b>。あわてなくてよい。<br>この先は、困ったときにそのつど助言する。', focus: () => [32, 20, 0], next: true },
  { t: '上の帯の見方', b: '上には<b>季節と日付</b>、<b>材料の数</b>、そして右に<b>村人・士気・健康・👑王の信頼</b>が並ぶ。<br>赤くなった数字は「足りない」というしるしだ。', el: '#top', next: true },
  { t: '地図の見方', b: '<b>ドラッグ</b>で地図を動かし、<b>ホイール</b>で近づく。右下の小さな地図をクリックすれば、その場所へ飛べる。<br>左が<b>ギザの台地</b>、右が<b>ナイル川</b>と畑だ。', el: '#mini', next: true },
  // ── 第2章　ピラミッドを始める ──
  { ch: 'ピラミッドを始める', t: 'ピラミッドの予定地', b: 'ここが陛下の永遠の家を建てる場所だ。最初は岩盤を<b>測って平らにする</b>（測量・整地）。それが終われば石積みだ。', focus: () => [PYR.cu, PYR.cv, 1], mark: () => ({ u: PYR.u0, v: PYR.v0, w: PYR.size, h: PYR.size, z: 1 }), next: true },
  { t: '石切り場をひらく（1/3）', b: '石がなければ始まらない。下の<b>「ピラミッド」</b>の札を押そう。', el: '#tabs [data-m="pyr"]', done: () => UI.menu === 'pyr' || has('quarry') },
  { t: '石切り場をひらく（2/3）', b: '<b>「石切り場」</b>を選ぼう。', el: '[data-b="quarry"]', done: () => (UI.place && UI.place.type === 'quarry') || has('quarry'), onEnd: () => { if (!UI.place && !has('quarry')) startPlace('quarry'); } },
  { t: '石切り場をひらく（3/3）', b: '台地の<b>白っぽい岩盤</b>の、光っている四角をクリックして置こう。<br>（置ける所は緑、置けない所は赤になる）', focus: spot('quarry'), mark: markSpot('quarry'), done: () => has('quarry'), onStart: () => { if (!UI.place && !has('quarry')) startPlace('quarry'); } },
  { t: '労働者の宿舎', b: '増水期には、国中から<b>賦役の労働者</b>が集まる。寝る場所がないと帰ってしまう。<br><b>「住まい」→「労働者の宿舎」</b>を選び、光っている場所に置こう。', el: tabOr('live', 'barracks'), focus: spot('barracks'), mark: markSpot('barracks'), done: () => has('barracks') },
  { t: '時を動かす', b: '建物は村人が手で建てる。上の<b>速さのボタン</b>で時を進められる（いまは×4）。<br>石切り場と宿舎が建つまで待とう。', el: '#speed', run: 4, focus: () => [24, 38, 0.5], done: () => built('quarry') && built('barracks'), onEnd: lateLevy },
  // ── 第3章　石を積む ──
  { ch: '石を積む', t: 'ピラミッド現場', b: '下の<b>「△ ピラミッド現場」</b>を押そう。<br>（地図のピラミッド予定地をクリックしても開く）', el: '[data-p="pyramid"]', done: () => UI.panel && UI.panel.kind === 'pyramid' },
  { t: '3つの組', b: '現場には<b>運搬組</b>（ソリで石を運ぶ）・<b>積み上げ組</b>（石を据える）・<b>傾斜路組</b>（レンガで坂をのばす）がいる。数字は「何人まで入れるか」の上限だ。<br><b>運搬組の「＋50」</b>を押してみよう。', el: '#panel [data-act="crew"][data-k="haul"][data-v="50"]', onStart: () => { pyrOpen(); tutBase.haul = G.pyr.crew.haul; }, done: () => G.pyr.crew.haul >= tutBase.haul + 50 },
  { t: '測量と整地', b: 'いまは3つの組がそろって、岩盤を測り平らにしている。上の<b>△</b>に進みぐあいが出る。<br>時を進めて（×8）、整地を終わらせよう。', el: '#pyrmini', run: 8, focus: () => [PYR.cu, PYR.cv, 1], done: () => G.pyr.phase !== 'survey' },
  { t: '石の流れ', b: '石積みが始まった！ 石は<b>石切り場で切る → 運搬組がソリで運ぶ → 積み上げ組が据える</b>、と流れる。<br>現場の画面の<b>「1日あたり」</b>の表で、どこが詰まっているか（いちばん短い棒）が分かる。', el: '#panel table.flow', onStart: pyrOpen, next: true },
  { t: '傾斜路', b: '石は<b>傾斜路が届いている段</b>までしか積めない。傾斜路組がレンガで坂をのばす。<br>段が高くなるほど坂は長くなり、運ぶのに時間がかかる。レンガ（🧱）を切らさないこと。', onStart: pyrOpen, el: '#r_bricks', next: true },
  { t: '最初の石', b: '時を進めて（×4）、最初の石が据えられるのを見よう。台地をソリが行き来するはずだ。', run: 4, focus: () => [PYR.u0 + 6, PYR.v0 + PYR.size + 2, 1], done: () => G.stats.blocks >= 40 },
  // ── 第4章　村を回す ──
  { ch: '村を回す', t: '給料はパンとビール', b: 'お見事。働く者の給料は<b>パンとビール</b>だ。1人1日1個ずつ。穀物からパン焼き場と醸造所で作る。<br><b>「📜 村のようす」</b>を開いて、作る量と食べる量を見比べよう。', el: '[data-p="overview"]', done: () => UI.panel && UI.panel.kind === 'overview' },
  { t: '士気・健康・王の信頼', b: 'この画面の下に、<b>士気</b>が何で上がり下がりしているか、<b>王の信頼</b>で何が変わるかが書いてある。<br>信頼が高いと王の倉の配給と労働者が増え、低すぎると長を解かれる。', el: '#panel', next: true },
  { t: '仕事の割り振り', b: '働けるのは村人の6割。<b>「⚒ 仕事の割り振り」</b>で、どの仕事を先に埋めるかを決める。開いてみよう。', el: '[data-p="jobs"]', done: () => UI.panel && UI.panel.kind === 'jobs' },
  { t: '優先順位', b: '上の仕事から順に人が入る。<b>▲▼</b>で入れかえられる。<br>増水期は畑が水の下なので、農民は自然と現場へまわる。種まきと刈り入れの季節は「食べ物」を上にしておこう。', el: '#panel table.jobs', next: true },
  { t: '村人たち', b: '村には物語をもった村人がいる。<b>「👥 村人たち」</b>で話しかけ、頼みごとを叶えると、村が少し強くなる。開いてみよう。', el: '[data-p="vill"]', done: () => UI.panel && UI.panel.kind === 'vill' },
  { t: 'できごと', b: 'これから先、病・事故・祭り・王の命令など、さまざまな<b>できごと</b>が起きる。大きなものは絵とともに知らせるので、長として答えを選べ。<br>選んだ答えが、あとで思わぬ形で返ってくることもある。', next: true },
  { t: 'あとは任せた', b: '始め方はここまでだ。<br>パンやレンガが足りなくなったり、季節が変わったりしたときは、<b>わたしがその場で助言する</b>。<br>村を育て、人を集め、陛下の永遠の家を天に届かせよ。', next: true, onEnd: () => { closePanel(); UI.paused = false; G.speed = 1; } },
];

function lateLevy() {
  if (doyOf() < 90 && G.conscripts === 0 && campCap() > 0) {
    const n = Math.min(campCap(), 400); G.conscripts = n; G.res.grain += n * 8;
    log(`宿舎ができたと聞き、賦役の労働者${n}人が少し遅れて到着した。`, 'big');
  }
}
let coachStep = -1;
function startTutorial() { G.tut = 0; G.tutOn = true; calcSpots(); coachStep = -1; renderTut(); }
function stopTutorial() { G.tutOn = false; clearCoach(); $('#advisor').style.display = 'none'; UI.paused = false; }
function clearCoach() {
  document.querySelectorAll('.coach-hl').forEach(e => e.classList.remove('coach-hl'));
  const rg = $('#coachRing'); if (rg) rg.style.display = 'none';
  const a = $('#coachArrow'); if (a) a.style.display = 'none';
  UI.coachMark = null;
}
function renderTut() {
  const el = $('#advisor');
  if (!G.tutOn || G.tut >= COACH.length) { el.style.display = 'none'; clearCoach(); if (G.tutOn && G.tut >= COACH.length) G.tutOn = false; return; }
  const s = COACH[G.tut];
  if (coachStep !== G.tut) {
    coachStep = G.tut;
    if (s.onStart) s.onStart();
    if (s.run) { UI.paused = false; G.speed = s.run; } else UI.paused = true;
    const f = s.focus && s.focus(); if (f) UI.camTo = f;
    updateTop();
  }
  el.style.display = 'block';
  let chName = ''; for (let i = 0; i <= G.tut; i++) if (COACH[i].ch) chName = COACH[i].ch;
  const chNo = COACH.slice(0, G.tut + 1).filter(c => c.ch).length, chAll = COACH.filter(c => c.ch).length;
  el.innerHTML = `<div class="who">宰相ヘミウヌ <small>第${chNo}章「${chName}」 ${G.tut + 1} / ${COACH.length}</small></div><h4>${s.t}</h4><p>${s.b}</p>
    <div class="cbtn">${s.next ? '<button data-tut="next">わかった ▶</button>' : `<span class="todo">${s.run ? '（時が進んでいる…）' : '（やってみよう）'}</span>`}<button class="skip" data-tut="skip">説明をやめる</button></div>`;
  coachHighlight();
}
function coachHighlight() {
  if (!G.tutOn || G.tut >= COACH.length) return;
  const s = COACH[G.tut];
  document.querySelectorAll('.coach-hl').forEach(e => e.classList.remove('coach-hl'));
  const arrow = $('#coachArrow');
  const sel = typeof s.el === 'function' ? s.el() : s.el;
  const target = sel ? document.querySelector(sel) : null;
  const ring = $('#coachRing');
  if (target && target.getClientRects().length) {
    target.classList.add('coach-hl');
    const r = target.getBoundingClientRect(), up = r.top < window.innerHeight / 2;
    // まわりを暗くして、押す所だけ明るく（大きな枠のときは暗くしない）
    const big = r.width * r.height > window.innerWidth * window.innerHeight * 0.2;
    if (!big && !s.next && !s.mark && !s.run) { ring.style.display = 'block'; ring.style.left = (r.left - 6) + 'px'; ring.style.top = (r.top - 6) + 'px'; ring.style.width = (r.width + 12) + 'px'; ring.style.height = (r.height + 12) + 'px'; }
    else ring.style.display = 'none';
    arrow.style.display = 'block'; arrow.textContent = up ? '▲' : '▼';
    arrow.style.left = (r.left + r.width / 2 - 14) + 'px';
    arrow.style.top = (up ? r.bottom + 4 : r.top - 40) + 'px';
    arrow.className = up ? 'up' : 'down';
  } else { arrow.style.display = 'none'; ring.style.display = 'none'; }
  UI.coachMark = s.mark ? s.mark() : null;
}
function tutCheck() {
  if (!G || !G.tutOn || G.tut >= COACH.length) return;
  const s = COACH[G.tut];
  if (s.done && s.done()) { if (s.onEnd) s.onEnd(); if (UI.place && s.mark) cancelPlace(); G.tut++; renderTut(); }
  else coachHighlight();
}
function tutNext() {
  const s = COACH[G.tut]; if (!s) return;
  if (s.onEnd) s.onEnd(); G.tut++; renderTut();
}
function applyVow(c) {
  if (!c) return;
  G.vow = c.vow;
  if (c.vow === 'loyal') { G.res.grain += 3000; G.res.copper += 40; G.trust = 70; }
  if (c.vow === 'kind') { G.morale = 76; G.health = 92; }
  if (c.vow === 'bold') { G.res.tools += 80; G.res.sledges += 6; G.morale = 55; G.trust = 50; }
  log(`王への誓い：${c.label}`, 'info');
}
