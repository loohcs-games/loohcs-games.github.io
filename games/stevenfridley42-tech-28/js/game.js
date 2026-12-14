'use strict';
// =====================================================================
//  ゲーム本体：3年間（週単位・全144週）
// =====================================================================
const MONTHS = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3];
const LAST_WEEK = 143; // 3年 3月 第4週 = 卒業式
const TO_TITLE = { toTitle: true };
let S = null;

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function dateOf(w) { const y = Math.floor(w / 48) + 1, mi = Math.floor((w % 48) / 4); return { y, mi, m: MONTHS[mi], wk: w % 4 + 1 }; }
function season(m) { return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter'; }
const D = () => dateOf(S.week);
const SEASON = () => ({ season: season(D().m) });

// ---------- 状態 ----------
function newState(sei, mei) {
  const h = {};
  HERO_IDS.forEach(id => h[id] = newHero());
  h.yuzuki.met = true; h.yuzuki.aff = 20;
  return { sei, mei, week: 0, phase: 'start', st: { bun: 10, ri: 10, art: 10, sport: 10, guts: 10, trivia: 10, looks: 10 }, stress: 0, money: 10000, club: null, h };
}
function newHero() { return { met: false, aff: 0, last: 0, lastDate: -9, dates: 0, capped: false, ev: 0, evWeek: -99, jealous: false }; }
// 古いセーブにも新キャラ・新項目を足す
function fixState(st) { HERO_IDS.forEach(id => { st.h[id] = Object.assign(newHero(), st.h[id] || {}); }); st.choco = st.choco || 0; return fixYankee(fixRival(fixLover(st))); }
function syncVars() { UI.setVars({ sei: S.sei, mei: S.mei }); }

// ---------- 好感度 ----------
function appeal(id) { const r = HEROES[id].req, ks = Object.keys(r); return ks.reduce((a, k) => a + Math.min(1, S.st[k] / r[k]), 0) / ks.length; }
function affCap(id) { return Math.round(25 + 75 * appeal(id)); }
function addAff(id, v) {
  const h = S.h[id], name = HEROES[id].short;
  h.last = S.week;
  if (v > 0) {
    const cp = affCap(id);
    if (h.aff >= cp) { h.capped = true; return 0; }
    const nv = Math.min(cp, h.aff + v), d = nv - h.aff; h.aff = nv;
    h.capped = h.aff >= cp;
    if (d >= 3) { Sound.heart(); UI.hearts(Math.min(12, d + 3)); UI.toast(`♥ ${name}の好感度が上がった`); }
    return d;
  }
  if (v < 0) { h.aff = Math.max(0, h.aff + v); Sound.down(); UI.toast(`${name}の機嫌が悪くなった…`); }
  return v;
}
const lonely = id => S.h[id].met && S.week - S.h[id].last > 8 && S.h[id].aff > 10;
const relLabel = a => a >= 80 ? '特別な存在' : a >= 60 ? '仲良し' : a >= 40 ? '友達' : a >= 20 ? '知り合い' : '顔見知り';
const hearts = a => '♥'.repeat(Math.floor(a / 20)) + '♡'.repeat(5 - Math.floor(a / 20));
const metIds = () => HERO_IDS.filter(id => S.h[id].met);

async function talk(id, expr, text, outfit) { UI.show(id, expr, outfit); await UI.say(CHARS[id].short, text, { call: HEROES[id] ? loverCall(id) : CHARS[id].call }); }
const kenta = (expr, text) => talk('kenta', expr, text, 'uniform');
const nar = text => UI.say('', text);
const me = text => UI.say('{mei}', text);

// ---------- BGM ----------
const BGM_BG = { park: 'date', amusement: 'date', cinema: 'date', aquarium: 'date', museum: 'date', beach: 'date', shrine: 'date', kyoto: 'date', festival: 'romance', night: 'romance', clocktower: 'title' };
let musicLock = null;
const _goto = UI.goto;
UI.goto = (name, opt = {}) => {
  if (!musicLock) Sound.bgm(BGM_BG[name] || ((opt.time === 'evening' || opt.time === 'night') && name !== 'room' ? 'romance' : 'daily'));
  return _goto(name, opt);
};
function setupMusicButton() {
  const b = document.getElementById('music-btn');
  const upd = () => b.textContent = Sound.muted ? '♪ OFF' : '♪ ON';
  upd(); b.onclick = e => { e.stopPropagation(); Sound.toggle(); upd(); };
}

// =====================================================================
//  起動・タイトル
// =====================================================================
async function boot() {
  UI.init();
  setupMusicButton();
  let next = await titleScreen();
  for (;;) {
    try {
      if (next === 'new') { const nm = await nameEntry(); if (!nm) { next = await titleScreen(); continue; } S = fixState(newState(nm.sei, nm.mei)); }
      else S = fixState(next);
      syncVars();
      await run();
      next = await titleScreen();
    } catch (e) {
      if (e === TO_TITLE) next = await titleScreen();
      else if (e && e.load) next = e.load;
      else { console.error(e); next = await titleScreen(); }
    }
  }
}

function titleScreen() {
  return new Promise(res => {
    UI.hideHud(); UI.hideMsg(); UI.hide(); UI.setBg('clocktower', { time: 'evening', season: 'spring' }); musicLock = null; Sound.bgm('title');
    const hasSave = [0, 1, 2, 3].some(i => LS.getItem(saveKey(i)));
    const ov = UI.overlay(`
      <div id="title-box"><div class="logo">鐘が鳴るまで</div><div class="sub">～ 星見ヶ丘高校物語 ～</div></div>
      <div id="title-menu" class="panel">
        <button data-v="new">はじめから</button>
        <button data-v="load" ${hasSave ? '' : 'disabled'}>つづきから</button>
        <button data-v="mini">ミニゲーム</button>
        <div class="credit">クリック / Enter で進む　矢印キーで選択</div>
      </div>`, { dim: false });
    ov.querySelectorAll('button').forEach(b => b.onclick = async e => {
      e.stopPropagation(); Sound.select();
      if (b.dataset.v === 'new') { UI.closeOverlay(); res('new'); }
      else if (b.dataset.v === 'mini') { UI.closeOverlay(); await miniGameMenu(); res(await titleScreen()); }
      else { UI.closeOverlay(); const st = await loadMenu(); res(st || await titleScreen()); }
    });
    ov.querySelector('button').focus();
  });
}

function nameEntry() {
  return new Promise(res => {
    const ov = UI.overlay(`
      <div class="panel sheet" style="width:520px">
        <h2>あなたの名前を入力してください</h2>
        <div class="name-form">
          <label>姓<input id="in-sei" maxlength="5" value="星野"></label>
          <label>名<input id="in-mei" maxlength="5" value="湊"></label>
        </div>
        <div class="closebar"><button id="nm-ok">決定</button><button id="nm-back">もどる</button></div>
      </div>`);
    ov.onclick = e => e.stopPropagation();
    const ok = () => { const sei = ov.querySelector('#in-sei').value.trim() || '星野', mei = ov.querySelector('#in-mei').value.trim() || '湊'; Sound.select(); UI.closeOverlay(); res({ sei, mei }); };
    ov.querySelector('#nm-ok').onclick = ok;
    ov.querySelectorAll('input').forEach(i => i.onkeydown = e => { if (e.key === 'Enter') ok(); });
    ov.querySelector('#nm-back').onclick = () => { UI.closeOverlay(); res(null); };
    ov.querySelector('#in-sei').focus();
  });
}

// =====================================================================
//  メインループ
// =====================================================================
async function run() {
  while (S.week < LAST_WEEK) {
    const d = D();
    if (S.phase !== 'cmd') { await weekStart(d); S.phase = 'cmd'; }
    const cmd = await weekCommand(d);
    if (cmd) await encounter(cmd);
    if (cmd) await freeTime(d);
    await afterCommand(d);
    await sunday(d);
    endOfWeek();
    S.week++; S.phase = 'start';
    saveTo(0);
  }
  await graduation();
}

// ---------- 週のはじめ ----------
async function weekStart(d) {
  if (S.week === 0) return entrance();
  if (d.wk === 1) { S.money += 3000; UI.toast('お小遣い +3,000円'); }
  if (S.week === 1) {
    const map = { track: 'chinatsu', lit: 'mio', art: 'reika', kendo: 'rin', cook: 'koharu' };
    if (map[S.club] && !S.h[map[S.club]].met) await meetScene(map[S.club]);
  }
  if (d.mi === 0 && d.wk === 1 && d.y > 1) {
    await UI.goto('school', { season: 'spring' });
    await nar(`春。${d.y}年生になった。`);
    if (d.y === 2) await nar('新入生が入ってきて、校内がにぎやかだ。');
    if (d.y === 3) await nar('最後の一年。卒業式の日、時計台の鐘が鳴るまでに…。');
  }
  if (d.y === 2 && d.mi === 0 && d.wk === 2 && S.club === 'sci' && !S.h.hiyori.met) await meetScene('hiyori');
  if (d.m === 1 && d.wk === 1) {
    await UI.goto('shrine', { season: 'winter' });
    await nar('あけましておめでとう。新しい年がはじまった。');
    S.money += 10000; await nar('お年玉をもらった！（+10,000円）');
  }
  if (d.m === 7 && d.wk === 4) { await UI.goto('room', {}); await nar('一学期が終わり、夏休みがはじまった。'); }
  if (d.y === 2 && d.m === 9 && d.wk === 1 && !S.h.airi.met) await transferAiri();
  if (d.m === 2 && d.wk === 2) await valentine();
  await loverWeekStart(d);
  await rivalWeek(d);
  await yankeeWeek(d);
  await personalEvent();
}

async function transferAiri() {
  await UI.goto('classroom', {});
  await nar('二学期の始業式の日。教室が妙にざわついている。');
  await kenta('surprise', 'おい{mei}、聞いたか！？ 転校生、あの星宮あいりらしいぞ！ 本物のアイドルだって！');
  await UI.say('先生', '静かに！ …転校生を紹介する。入ってきなさい');
  await talk('airi', 'happy', 'はじめまして、星宮あいりです！ テレビのことは忘れて、普通に仲良くしてね♪');
  await nar('…一瞬、目が合った気がした。');
  await talk('airi', 'smile', 'ねえ、隣の席のキミ。名前は？ …{mei}くん、ね。覚えた！');
  const h = S.h.airi; h.met = true; h.aff = 8; h.last = S.week;
  UI.hide();
  await nar('星宮あいりと知り合った。');
  UI.toast('手帳に「あいり」が追加された');
}

async function valentine() {
  await UI.goto('classroom', {});
  await nar('2月14日。バレンタインデーだ。…朝から学校中がそわそわしている。');
  let n = 0;
  for (const id of metIds()) {
    if (S.h[id].aff < 45) continue;
    UI.hide();
    await nar(`${HEROES[id].short}が、何か包みを持って近づいてきた。`);
    await talk(id, 'blush', isLover(id) ? LOVER[id].valentine : HEROES[id].valentine);
    if (isLover(id)) { addBond(6); addMemory(`恋人からのバレンタイン（${D().y}年）`); }
    addAff(id, 2); n++;
  }
  S.choco = (S.choco || 0) + n;
  await chocoRivals(n);
  UI.hide();
  if (n === 0) {
    await nar('…今年は、ひとつももらえなかった。');
    await kenta('sad', '{mei}…お前もゼロか。…よし、帰りにラーメンおごってやる。泣くな');
  } else {
    await nar(`チョコレートを${n}個もらった！`);
    await kenta(n >= 3 ? 'angry' : 'surprise', n >= 3 ? `なっ…${n}個だと！？ 裏切り者ーっ！！` : 'お前、もらったのかよ！ …いいなぁ、ちくしょう');
  }
  UI.hide();
}

// ---------- 個別イベント ----------
async function personalEvent() {
  const elig = metIds().filter(id => { const h = S.h[id]; return h.ev < 3 && h.aff >= PERSONAL_TH[h.ev] && S.week - h.evWeek >= 5; });
  if (!elig.length || Math.random() > 0.6) return;
  const id = pick(elig), h = S.h[id];
  UI.toast(`★ ${HEROES[id].short}のイベント「${PERSONAL_TITLE[id][h.ev]}」`);
  await runScript(id, PERSONAL[id][h.ev]);
  h.ev++; h.evWeek = S.week;
}
async function runScript(id, steps) {
  let outfit = 'uniform';
  musicLock = 'romance'; Sound.bgm('romance');
  for (const [op, ...a] of steps) {
    switch (op) {
      case 'bg': await UI.goto(a[0], { ...SEASON(), ...(a[1] || {}) }); break;
      case 'n': await nar(a[0]); break;
      case 'hide': UI.hide(); break;
      case 'o': outfit = a[0]; break;
      case 't': await talk(id, a[0], a[1], outfit); break;
      case 'me': await me(a[0]); break;
      case 'k': await kenta(a[0], a[1]); break;
      case 'st': S.st[a[0]] = clamp(S.st[a[0]] + a[1], 0, 999); UI.toast(`${STAT_NAME[a[0]]} +${a[1]}`); break;
      case 'c': {
        const opts = shuffle(a[0]);
        const k = await UI.choose(opts.map(o => o[0]));
        const [, sc, ex, rep] = opts[k];
        await talk(id, ex, rep, outfit);
        addAff(id, sc);
        break;
      }
    }
  }
  S.h[id].last = S.week;
  musicLock = null;
  UI.hide();
}

async function entrance() {
  await UI.goto('school', { season: 'spring' });
  await nar('私立星見ヶ丘高校。今日から、ここが俺の通う学校だ。');
  await UI.say('？？？', '{mei}くーん！');
  await talk('yuzuki', 'smile', 'おはよう、{call}。ふふ、制服、似合ってるね');
  await nar('朝比奈柚季。家が隣同士の、幼なじみだ。');
  await talk('yuzuki', 'normal', '今日から同じ高校だね。…あ、知ってる？ この学校の時計台の話');
  await talk('yuzuki', 'blush', '卒業式の日、時計台の鐘が鳴り終わるまでに想いを伝えたふたりは、ずっと一緒にいられるんだって');
  await talk('yuzuki', 'happy', 'なーんてね。ただの噂だよ。…ほら、遅刻しちゃう！');
  UI.hide();
  await nar('鐘が鳴るまで、あと三年――。');
  await UI.goto('classroom', {});
  await nar('入学式のあと、部活動の勧誘が始まった。どの部に入ろう？');
  const i = await UI.choose(CLUBS.map(c => ({ label: c.name, sub: c.desc })), { title: '入部する部活を選んでください' });
  S.club = CLUBS[i].id;
  await nar(`${CLUBS[i].name}に入部した。`);
  await kenta('happy', 'よう、{mei}！ 同じクラスだな。今年もよろしく頼むぜ');
  await nar('坂上健太。中学からの腐れ縁だ。');
  await kenta('smile', 'この学校、かわいい子が多いって評判なんだよ。気になる子ができたら俺に聞け。情報なら任せとけって！');
  UI.hide();
  await nar('（日曜日に健太へ電話すると、女の子たちの情報を教えてもらえる）');
  S.h.yuzuki.last = 0;
}

// ---------- コマンド ----------
async function weekCommand(d) {
  await UI.goto('room', {});
  for (;;) {
    UI.hud(S, d);
    if (S.stress >= 80 && Math.random() < (S.stress - 65) / 60) {
      await nar('体調を崩してしまった……。今週は寝込んで過ごした。');
      S.stress = Math.max(0, S.stress - 40);
      UI.hud(S, d);
      return null;
    }
    const cmds = COMMANDS.map(c => ({ ...c, desc: cmdDesc(c) }));
    const sel = await UI.cmdMenu(cmds, S, [['note', '手帳'], ['album', 'アルバム'], ['rival', 'ライバル'], ['cal', 'カレンダー'], ['save', 'セーブ'], ['load', 'ロード'], ['title', 'タイトルへ']]);
    if (sel.startsWith('sys:')) {
      const s = sel.slice(4);
      if (s === 'note') await notebook();
      if (s === 'cal') await calendar();
      if (s === 'album') await albumView();
      if (s === 'rival') await rivalView();
      if (s === 'save') await saveMenu();
      if (s === 'load') { const st = await loadMenu(); if (st) throw { load: st }; }
      if (s === 'title') { const k = await UI.choose(['タイトルに戻る', 'やめる'], { title: 'セーブしていない進行は失われます' }); if (k === 0) throw TO_TITLE; }
      continue;
    }
    const cmd = COMMANDS.find(c => c.id === sel);
    await doCommand(cmd, d);
    return cmd;
  }
}
function cmdDesc(c) {
  const p = Object.entries(c.gain).map(([k, v]) => `${STAT_NAME[k]}${v > 0 ? '+' : ''}${v}`);
  p.push(`ストレス${c.stress > 0 ? '+' : ''}${c.stress}`);
  if (c.cost) p.push(`${c.cost}円`);
  if (c.money) p.push(`+${c.money}円`);
  return p.join('　');
}
async function doCommand(cmd, d) {
  const eff = S.stress < 50 ? 1 : S.stress < 80 ? 0.75 : 0.5;
  const parts = [];
  for (const [k, v] of Object.entries(cmd.gain)) {
    const g = v > 0 ? Math.max(1, Math.round((v + rnd(-1, 2)) * eff)) : v;
    S.st[k] = clamp(S.st[k] + g, 0, 999);
    parts.push(`${STAT_NAME[k]}${g > 0 ? '+' : ''}${g}`);
  }
  if (cmd.cost) S.money -= cmd.cost;
  if (cmd.money) S.money += cmd.money;
  S.stress = clamp(S.stress + cmd.stress, 0, 100);
  parts.push(`ストレス${cmd.stress > 0 ? '+' : ''}${cmd.stress}`);
  await UI.goto(cmd.bg, { season: season(d.m) });
  UI.hud(S, d);
  Sound.up(); UI.pop(parts);
  await nar(cmd.msg + '\n' + parts.join('　'));
  if (eff < 1) await nar('…ストレスのせいか、あまり身が入らなかった。');
  const evs = CMD_EVENTS[cmd.id];
  if (evs && Math.random() < 0.15) {
    const [text, st = {}, stress = 0, money = 0] = pick(evs);
    for (const [k, v] of Object.entries(st)) S.st[k] = clamp(S.st[k] + v, 0, 999);
    S.stress = clamp(S.stress + stress, 0, 100); S.money += money;
    UI.hud(S, d); Sound.up();
    await nar('★ ' + text);
  }
}

// ---------- 出会い・立ち話 ----------
function canMeet(id, cmd) {
  const d = D(), st = S.st;
  if (d.y < HEROES[id].joinYear) return false;
  switch (id) {
    case 'chinatsu': return S.club === 'track' || st.sport >= 70;
    case 'mio': return S.club === 'lit' || st.bun >= 70;
    case 'reika': return S.club === 'art' || st.looks >= 80 || st.art >= 90;
    case 'hiyori': return st.trivia >= 60 || S.club === 'sci';
    case 'rin': return S.club === 'kendo' || st.guts >= 100 || (st.bun >= 100 && st.ri >= 100);
    case 'koharu': return S.club === 'cook' || (cmd && cmd.id === 'work');
  }
  return false;
}
async function encounter(cmd) {
  for (const id of cmd.meet) if (!S.h[id].met && canMeet(id, cmd)) { await meetScene(id); return; }
  const cands = cmd.meet.filter(id => S.h[id].met);
  if (cands.length && Math.random() < 0.35) await smallTalk(pick(cands));
  UI.hide();
}

const MEET = {
  chinatsu: async () => {
    await UI.goto('track', SEASON());
    await UI.say('？？？', 'そこのキミ！ 危ないよーっ！');
    await nar('振り向いた瞬間、誰かが勢いよくぶつかってきた。');
    await talk('chinatsu', 'surprise', 'いったた…ごめん！ ケガない？');
    await talk('chinatsu', 'smile', 'あたし、鳴海はるか。陸上部の一年。キミは？');
    await me('{sei}だけど…');
    await talk('chinatsu', 'happy', '{sei}ね！ ふーん…けっこういい足してるじゃん。今度、一緒に走ろうよ！');
  },
  mio: async () => {
    await UI.goto('library', {});
    await nar('図書室の一番奥。高い棚の本に、背伸びして手を伸ばしている女の子がいた。');
    await talk('mio', 'surprise', '…あ');
    await nar('代わりに本を取って、手渡した。');
    await talk('mio', 'normal', '…ありがとう。白瀬、澪。図書委員をしています');
    await talk('mio', 'smile', 'また、来て。…静かにしてくれるなら、歓迎する');
  },
  reika: async () => {
    await UI.goto('hallway', {});
    await nar('廊下の角を曲がった瞬間、誰かとぶつかりそうになった。');
    await talk('reika', 'angry', 'ちょっと！ どこを見て歩いていらっしゃるの？');
    await talk('reika', 'normal', '…まあ、いいわ。わたくし、桐生麗華。名前くらいは聞いたことがおありでしょう？');
    await talk('reika', 'smile', 'あら、意外と悪くないお顔ね。もう少し身なりに気を遣えば…いえ、なんでもありませんわ');
  },
  rin: async () => {
    await UI.goto('dojo', {});
    await nar('剣道場の前を通りかかると、凛とした掛け声が響いてきた。');
    await talk('rin', 'normal', '…そこの者。見学か？ それとも入部希望か？');
    await me('いや、ちょっと通りかかって…');
    await talk('rin', 'angry', '中途半端は好かん。…私は神崎凛。生徒会の役員もしている。校則違反は見逃さないぞ');
    await talk('rin', 'smile', '…だが、その目は悪くない。鍛える気があるなら、いつでも来い');
  },
  koharu: async () => {
    await UI.goto('cafe', {});
    await nar('アルバイト先の喫茶店。今日から新しい子が入るらしい。');
    await UI.say('？？？', 'きゃああっ！');
    await nar('ガシャーン、とお盆が宙を舞った。…とっさに、カップを受け止めた。');
    await talk('koharu', 'surprise', 'ご、ごめんなさいっ！ …あ、ありがとう。助かりました…');
    await talk('koharu', 'smile', '春野こころです。同じ高校の一年生…ですよね？ よろしくお願いします');
    await talk('koharu', 'happy', 'お礼に、まかないのオムライス、大盛りにしておきますね！');
  },
  hiyori: async () => {
    await UI.goto('school', SEASON());
    await nar('中庭で、空を見上げたままじっと動かない女の子がいた。');
    await talk('hiyori', 'normal', '…しっ。いま、UFOが来そうなんです');
    await talk('hiyori', 'surprise', 'あっ、先輩ですね？ 一年の小鳥遊ひよりです。たかなし、って読むんですよ');
    await talk('hiyori', 'smile', '小鳥が遊べるのは、鷹がいないから。…なんだか、平和な名前でしょう？');
    await talk('hiyori', 'happy', '先輩、宇宙人って信じますか？ …ふふ、また今度、聞かせてくださいね');
  },
};
async function meetScene(id) {
  await MEET[id]();
  const h = S.h[id]; h.met = true; h.aff = Math.max(h.aff, 5); h.last = S.week;
  UI.hide();
  await nar(`${HEROES[id].name}と知り合った。`);
  UI.toast(`手帳に「${HEROES[id].short}」が追加された`);
}

async function qa(id, item, onRight) {
  await talk(id, 'normal', item.q);
  const ans = shuffle(item.a);
  const k = await UI.choose(ans.map(a => a[0]));
  const [, score, expr] = ans[k];
  return { score, expr };
}
async function jealousCheck(id) {
  const h = S.h[id];
  if (!h.jealous) return;
  h.jealous = false;
  await talk(id, 'angry', HEROES[id].jealous);
  addAff(id, -3);
}
async function smallTalk(id, noWalk) {
  const H = HEROES[id];
  if (lonely(id)) { await talk(id, 'sad', H.phone.lonely); }
  await jealousCheck(id);
  const score = await anyTalk(id, H.talks);
  addAff(id, score);
  if (!noWalk && score > 0 && S.h[id].aff >= 35) {
    UI.hideMsg();
    const opts = [{ label: `「${H.short}、一緒に帰ろう」`, value: 0 }, { label: '「じゃあ、また明日」', value: 1 }];
    if (canConfess(id) && S.h[id].aff >= 40) opts.splice(1, 0, { label: '「…ちょっと、話があるんだ」（想いを伝える）', value: 2 });
    const k = await UI.choose(opts, { title: '放課後…' });
    if (k === 2) { await confess(id); UI.hide(); return; }
    if (k === 0) {
      await UI.goto('street', { time: 'evening' });
      UI.show(id, 'smile', 'uniform');
      await nar(`${H.short}と並んで、夕暮れの道を帰った。`);
      await talk(id, 'happy', H.end.good[0]);
      addAff(id, 2);
    }
  }
  UI.hide();
}

// ---------- テスト・行事 ----------
async function afterCommand(d) {
  const isTest = (d.m === 7 && d.wk === 2) || (d.m === 12 && d.wk === 2) || (d.m === 3 && d.wk === 1 && d.y < 3) || (d.m === 2 && d.wk === 2 && d.y === 3);
  if (isTest) await exam(d);
}
async function exam(d) {
  await UI.goto('classroom', {});
  await nar('期末テストの日だ。…問題用紙が配られた。');
  await nar('（その科目の能力が高いと、間違いの選択肢に×がついて見抜けるぞ）');
  const avg = 15 + S.week * 1.0;
  const qs = shuffle(['bun', 'ri', 'trivia', 'bun', 'ri'].map(sub => [sub, pick(QUIZ[sub])]));
  let correct = 0;
  for (let i = 0; i < qs.length; i++) {
    const [sub, [q, ok, ...ng]] = qs[i];
    const lv = S.st[sub] / Math.max(20, avg);
    const cut = lv >= 2 ? 2 : lv >= 1.2 ? 1 : 0;
    const ngShown = shuffle(ng).map((t, k) => ({ label: k < cut ? `× ${t}` : t, disabled: k < cut, value: 0 }));
    const opts = shuffle([{ label: ok, value: 1 }, ...ngShown]);
    UI.hideMsg();
    const v = await UI.choose(opts, { title: `第${i + 1}問（${SUBJECT[sub]}）　${q}` });
    if (v === 1) { correct++; Sound.up(); UI.pop(['正解！']); } else { Sound.down(); UI.pop([`× 正解は「${ok}」`]); }
  }
  const score = (S.st.bun + S.st.ri) / 2 + S.st.trivia * 0.15;
  const rank = clamp(Math.round(150 - (score - avg) * 2.2 + rnd(-6, 6) - (correct - 2.5) * 14), 1, 300);
  await nar(`正解 ${correct}問 / 5問。\nテストの結果……学年順位 ${rank}位 / 300人`);
  await examRivals(rank);
  if (correct === 5) { S.stress = clamp(S.stress - 10, 0, 100); await nar('全問正解！ 気分がいい。（ストレス-10）'); }
  if (rank <= 15) {
    const who = ['mio', 'yuzuki', 'hiyori'].filter(id => S.h[id].met);
    if (who.length) { const id = who[0]; await talk(id, 'happy', HEROES[id].ev.test); addAff(id, 3); UI.hide(); }
  } else if (rank > 220) {
    S.stress = clamp(S.stress + 8, 0, 100);
    await nar('…家に帰ったら、親にこってり叱られた。（ストレス+8）');
  }
}

async function sportsDay(d) {
  await UI.goto('track', { season: 'autumn' });
  await nar('体育祭の日がやってきた！ クラス対抗リレーのアンカーを任された。');
  await nar('バトンを受け取ったら、とにかく連打だ！（運動と根性が高いほど速く走れる）');
  musicLock = 'race'; Sound.bgm('race');
  const power = Math.min(0.75, 0.18 + (S.st.sport + S.st.guts * 0.3) / 1000);
  const place = await raceGame(power, 0.95 + (S.week / 143) * 0.9, relayNames());
  musicLock = null; Sound.bgm('daily');
  UI.setBg('track', { season: 'autumn' });
  if (place === 1) { Sound.heart(); UI.pop(['1位！']); }
  await nar(`……結果は ${place}位！`);
  await sportsRivals(place);
  if (place <= 2) {
    const ids = metIds();
    const id = S.h.chinatsu.met ? 'chinatsu' : ids.sort((a, b) => S.h[b].aff - S.h[a].aff)[0];
    if (id) { await talk(id, 'happy', HEROES[id].ev.sports); addAff(id, place === 1 ? 4 : 2); }
    ids.filter(x => x !== id).forEach(x => { S.h[x].aff = Math.min(affCap(x), S.h[x].aff + 1); });
  } else {
    await nar('もっと体を鍛えておけばよかった…。');
  }
  UI.hide();
}

async function chooseCompanion(title) {
  const ids = metIds();
  const items = ids.map(id => ({ label: (isLover(id) ? '♥ ' : '') + HEROES[id].name, sub: isLover(id) ? (S.quarrel >= 0 ? '恋人（ケンカ中）' : '恋人') : relLabel(S.h[id].aff), value: id }));
  items.push({ label: '一人で過ごす', value: null });
  const id = await UI.choose(items, { title });
  if (id && S.lover && id !== S.lover) await cheatCheck(id, 0.6);
  if (id && takenBy(id)) { await talk(id, 'normal', `ごめんね、${RIVALS[takenBy(id)].short}くんと約束してるの`); UI.hide(); return null; }
  if (id && isLover(id) && S.quarrel >= 0) { await talk(id, 'angry', '…今は、一緒にいたくない'); UI.hide(); return null; }
  return id;
}

async function festival(d) {
  await UI.goto('hallway', {});
  await nar('文化祭当日。校舎の中は、どこもお祭りムードだ。');
  await mrContest(d);
  await UI.goto('hallway', {});
  if (S.st.art >= 40 + S.week * 0.9) { await nar('クラスの展示で描いた絵が、なかなかの評判になった！'); S.stress = clamp(S.stress - 5, 0, 100); }
  const id = await chooseCompanion('誰と一緒に回る？');
  if (id && isLover(id)) return loverSeason('fest', d);
  if (!id) { await nar('一人で模擬店を見て回った。…まあ、これはこれで。'); return; }
  const H = HEROES[id], h = S.h[id];
  if (h.aff >= 25 || Math.random() < 0.3) {
    await talk(id, 'happy', H.ev.fest);
    await nar(`${H.short}と一緒に、文化祭を楽しんだ。`);
    addAff(id, 3);
    addAff(id, await festGame(id));
  } else {
    await talk(id, 'normal', pick(H.phone.ng));
    await nar('…断られてしまった。');
  }
  UI.hide();
}

async function christmas(d) {
  await UI.goto('night', {});
  await nar('クリスマスイブ。学校主催のパーティーにやってきた。');
  const id = await chooseCompanion('誰に話しかける？');
  if (id && isLover(id)) return loverSeason('xmas', d);
  if (!id) { await nar('ジュースを片手に、窓の外の雪をぼんやり眺めた。'); return; }
  const H = HEROES[id], h = S.h[id];
  if (h.aff >= 35) {
    await talk(id, 'blush', H.ev.xmas);
    addAff(id, 6);
  } else {
    await talk(id, 'smile', 'あ、{call}。メリークリスマス。…ごめん、友達が呼んでるから、またね');
    addAff(id, 1);
  }
  UI.hide();
}

// ---------- 日曜日 ----------
async function sunday(d) {
  if (d.m === 10 && d.wk === 1) return sportsDay(d);
  if (d.m === 11 && d.wk === 1) return festival(d);
  if (d.m === 12 && d.wk === 4) return christmas(d);
  if (d.m === 8 && d.wk === 2) return summerFestival(d);
  if (d.y === 2 && d.m === 10 && d.wk === 3) return schoolTrip(d);
  const bd = metIds().find(id => HEROES[id].birthday[0] === d.m && HEROES[id].birthday[1] === d.wk && S.h[id].aff >= 15);
  if (bd && isLover(bd)) return loverBirthday(d);
  if (bd) return birthday(bd, d);
  await UI.goto('room', {});
  UI.hud(S, d);
  const menu = [];
  if (S.lover) menu.push({ label: S.quarrel >= 0 ? `♥ ${loverName()}と仲直りする` : `♥ ${loverName()}とデートする`, value: 'lover' });
  menu.push({ label: '女の子に電話をかける', disabled: !metIds().length, value: 0 }, { label: '健太に電話する（情報を聞く）', value: 1 });
  if (metRivals().length && S.week - S.rv.cool >= 3) menu.push({ label: 'ライバルに勝負を挑む', value: 'duel' });
  if (metIds().some(canConfess)) menu.push({ label: '誰かを呼び出して、想いを伝える', value: 'confess' });
  menu.push({ label: 'ゲームセンターに行く（¥500）', disabled: S.money < 500, value: 'gc' });
  menu.push({ label: '家でのんびりする', value: 2 });
  const i = await UI.choose(menu, { title: '日曜日。どうする？' });
  if (i === 'duel') { if (await challengeRival()) return; return sunday(d); }
  if (i === 'lover') { if (await loverSunday(d)) return; return sunday(d); }
  if (i === 'confess') {
    const who = await UI.choose(metIds().filter(canConfess).map(id => ({ label: HEROES[id].name, sub: relLabel(S.h[id].aff), value: id })), { title: '誰に想いを伝える？', cancel: 'やめる' });
    if (who === -1 || !(await confess(who))) return sunday(d);
    return;
  }
  if (i === 1) { await friendInfo(); return sunday(d); }
  if (i === 'gc') return gameCenter(d);
  if (i === 0 && await phoneCall(d)) return;
  if (i === 0) return sunday(d);
  if (i === 2) { S.stress = clamp(S.stress - 7, 0, 100); UI.hud(S, d); await nar('ゴロゴロして過ごした。（ストレス-7）'); }
}

// ---------- 健太の情報 ----------
function weakestStat(id) { const r = HEROES[id].req; return Object.keys(r).sort((a, b) => S.st[a] / r[a] - S.st[b] / r[b])[0]; }
async function friendInfo() {
  Sound.phone();
  await kenta('smile', 'おう{mei}、また女の子の話か？ しょうがねえな、教えてやるよ');
  UI.hide();
  await new Promise(res => {
    const rows = HERO_IDS.map(id => {
      const H = HEROES[id], h = S.h[id];
      if (!h.met) return `<div class="note-card unknown"><canvas width="96" height="96"></canvas><div><div class="nm">？？？</div><div class="ds">「まだ知り合ってない子がいるぜ。${H.meetHint}」</div></div></div>`;
      const ap = appeal(id), w = weakestStat(id);
      const need = ap >= 1 ? '「お前のこと、文句なしって感じだな」' : ap >= .7 ? `「あとちょっと${STAT_NAME[w]}があればなぁ、だってよ」` : `「${STAT_NAME[w]}が全然足りねえって。もっと磨け」`;
      const cp = canConfess(id) ? Math.max(...CONFESS_WORDS.map(w => confessChance(id, w.id, ''))) : -1;
      const lv = isLover(id) ? `<span style="color:#ffc0d0">お前の彼女だろ！ 絆は${S.bond}ってとこか。${S.bond >= 60 ? 'ラブラブじゃねえか' : '大事にしろよ'}</span><br>` : cp < 0 ? '' : cp >= 0.7 ? '<span style="color:#ffe0a0">今告白したら、いけると思うぜ！</span><br>' : cp >= 0.4 ? '告白か？ …五分五分ってとこだな。言葉と場所しだいだ<br>' : cp >= 0.15 ? '告白はまだ早いんじゃねえか？<br>' : '';
      const tt = topThreat(id);
      const rvl = takenBy(id) ? `<span class="warn">${RIVALS[takenBy(id)].short}と付き合ってる。…今は手が出せねえ</span><br>` : tt && tt[1] >= 30 ? `<span class="warn">${RIVALS[tt[0]].short}が狙ってるぞ！（${threatHearts(tt[1])}）</span><br>` : '';
      const mood = rvl + lv + (h.jealous ? '<span class="warn">お前が他の子とデートしてたの、気にしてるみたいだぞ…</span><br>' : lonely(id) ? '<span class="warn">最近ほったらかしじゃねえか？ さみしそうだったぞ</span><br>' : '');
      return `<div class="note-card"><canvas data-id="${id}" width="96" height="96"></canvas><div><div class="nm">${H.name}</div>` +
        `<div class="st">${hearts(h.aff)}　${relLabel(h.aff)}</div><div class="ds">${mood}${need}<br>誕生日：${H.birthday[0]}月 第${H.birthday[1]}週　好きな場所：${H.likes.map(s => SPOTS.find(x => x.id === s).name).join('・')}</div></div></div>`;
    }).join('');
    const ov = UI.overlay(`<div class="panel sheet"><h2>健太の情報メモ</h2>${rows}<div class="closebar"><button>電話を切る</button></div></div>`);
    ov.onclick = e => e.stopPropagation();
    ov.querySelectorAll('canvas[data-id]').forEach(cv => cv.getContext('2d').drawImage(Art.face(HEROES[cv.dataset.id].look, 'smile'), 0, 0));
    const b = ov.querySelector('.closebar button'); b.focus();
    b.onclick = () => { Sound.select(); UI.closeOverlay(); res(); };
  });
}

// ---------- 誕生日 ----------
async function birthday(id, d) {
  const H = HEROES[id];
  await UI.goto('room', {});
  await nar(`今日は${H.name}の誕生日だ。`);
  const items = H.gifts.map(g => ({ label: g[0], sub: `${g[1]}円`, disabled: S.money < g[1], value: g }));
  items.push({ label: '何も渡さない', value: 0 });
  const g = await UI.choose(items, { title: 'プレゼントを渡す？' });
  if (!g) {
    await nar('…結局、何もしないまま一日が過ぎた。');
    if (S.h[id].aff >= 50) addAff(id, -3);
    return;
  }
  S.money -= g[1];
  await UI.goto('street', { time: 'evening' });
  await nar(`${H.short}を呼び出して、「${g[0]}」を渡した。`);
  if (g[2] >= 4) await talk(id, 'blush', H.bday, 'casual');
  else if (g[2] >= 0) await talk(id, 'smile', 'わあ、プレゼント？ …ありがとう', 'casual');
  else await talk(id, 'normal', H.react.bad, 'casual');
  addAff(id, g[2] + (g[2] > 0 ? 1 : 0));
  UI.hide();
}

// ---------- 夏祭り ----------
async function summerFestival(d) {
  await UI.goto('festival', {});
  await nar('夏祭りの夜。屋台の明かりと、太鼓の音。');
  const id = await chooseCompanion('誰を誘った？');
  if (id && isLover(id)) { await UI.goto('festival', {}); return loverSeason('matsuri', d); }
  if (!id) { await kenta('happy', '男二人で夏祭り！ …まあ、これはこれで楽しいよな！'); UI.hide(); await matsuriStall(null); S.stress = clamp(S.stress - 8, 0, 100); return; }
  const H = HEROES[id], h = S.h[id];
  if (h.aff < 30 && Math.random() > 0.3) { await talk(id, 'normal', pick(H.phone.ng)); UI.hide(); await nar('…断られてしまった。一人で花火を眺めた。'); return; }
  await talk(id, 'happy', H.matsuri, 'yukata');
  addAff(id, await matsuriStall(id, 'yukata'));
  UI.show(id, 'smile', 'yukata');
  await nar('ドン、と夜空に大きな花火が上がった。');
  const opts = shuffle([['「花火、きれいだね」', 2, 'smile'], ['（花火じゃなく、横顔を見つめる）', 5, 'blush'], ['「人が多くて疲れたな」', -2, 'sad']]);
  const k = await UI.choose(opts.map(o => o[0]));
  const [, sc, ex] = opts[k];
  await talk(id, ex, sc >= 5 ? '…な、なに？ 花火、見てないでしょ…' : sc > 0 ? H.react.good : H.react.bad, 'yukata');
  addAff(id, sc + 3);
  h.lastDate = S.week; h.dates++;
  S.stress = clamp(S.stress - 8, 0, 100);
  UI.hide();
}

// ---------- 修学旅行 ----------
async function schoolTrip(d) {
  await UI.goto('kyoto', {});
  await nar('修学旅行で、京都にやってきた！ 今日は一日、自由行動だ。');
  const id = await chooseCompanion('誰と回る？');
  if (id && isLover(id)) await loverSeason('trip', d);
  else if (id) {
    const H = HEROES[id];
    await talk(id, 'happy', H.trip);
    await nar(`${H.short}と一緒に、古い町並みを歩いた。`);
    await talk(id, 'blush', H.end.good[0]);
    addAff(id, 5);
  } else {
    await kenta('happy', 'よし、{mei}！ 木刀買いに行こうぜ、木刀！');
  }
  UI.hide();
  await UI.goto('room', { time: 'night' });
  await nar('その夜、旅館の部屋。');
  await kenta('happy', 'まずはトランプだ！ 神経衰弱で勝負しようぜ、{mei}！');
  UI.hide();
  const tr = await memoryGame('健太', 0.4);
  await UI.goto('room', { time: 'night' });
  await kenta(tr.me > tr.her ? 'sad' : 'happy', tr.me > tr.her ? 'くっそー、お前、記憶力どうなってんだよ…' : tr.me < tr.her ? 'へへっ、俺の勝ち！ トランプだけは負けねーんだ' : '引き分けかよ！ …もう一回…いや、やめとこう');
  if (tr.me > tr.her) S.stress = clamp(S.stress - 5, 0, 100);
  await kenta('smile', 'なあ{mei}。修学旅行の夜といえば、恋バナだろ。…で、お前、誰が好きなんだよ？');
  const items = metIds().map(x => ({ label: HEROES[x].name, value: x }));
  items.push({ label: '（ごまかす）', value: 0 });
  const who = await UI.choose(items, { title: '健太に打ち明ける？' });
  if (who) {
    await kenta('surprise', `マジか！ ${HEROES[who].short}か…！ よし、俺は全力で応援するぜ！`);
    UI.hide();
    await nar(`…翌日、なぜかその話がクラス中に広まっていた。${HEROES[who].short}と目が合うと、真っ赤な顔でそらされた。`);
    addAff(who, 3);
  } else {
    await kenta('angry', 'ちぇっ、つまんねーの。…じゃあ枕投げだ！ くらえっ！');
  }
  UI.hide();
}


async function phoneCall(d) {
  const ids = metIds();
  const id = await UI.choose(ids.map(id => ({ label: HEROES[id].name, sub: takenBy(id) ? `${RIVALS[takenBy(id)].short}の彼女` : relLabel(S.h[id].aff), value: id })), { title: '誰に電話する？', cancel: 'やめる' });
  if (id === -1) return false;
  if (takenBy(id)) { Sound.phone(); await talk(id, 'sad', `ごめんね。…今は、${RIVALS[takenBy(id)].short}くんと付き合ってるから`); UI.hide(); return false; }
  const spots = SPOTS.map(sp => {
    const off = sp.months && !sp.months.includes(d.m);
    return { label: sp.name, sub: off ? '季節外' : sp.cost ? `${sp.cost}円` : '無料', disabled: off || S.money < sp.cost, value: sp.id };
  });
  const sid = await UI.choose(spots, { title: 'どこに誘う？', cancel: 'やめる' });
  if (sid === -1) return false;
  const H = HEROES[id], h = S.h[id], spot = SPOTS.find(s => s.id === sid);
  Sound.phone();
  await nar('プルルルル……');
  if (lonely(id)) await talk(id, 'sad', H.phone.lonely);
  await jealousCheck(id);
  let p = 0.2 + h.aff / 90 + appeal(id) * 0.2;
  if (lonely(id)) p -= 0.25;
  if (S.week - h.lastDate <= 1) p -= 0.3;
  p = clamp(p, 0.05, 0.97);
  if (Math.random() < p) {
    await talk(id, 'smile', pick(H.phone.ok), 'uniform');
    await dateScene(id, spot, d);
  } else {
    await talk(id, 'normal', pick(H.phone.ng));
    h.last = S.week;
    UI.hide();
    await nar('…断られてしまった。');
  }
  return true;
}

async function dateScene(id, spot, d) {
  const H = HEROES[id], h = S.h[id];
  S.money -= spot.cost;
  await UI.goto(spot.bg, { season: season(d.m) });
  await nar(`${H.short}と${spot.name}にやってきた。`);
  const like = H.likes.includes(spot.id) ? 'like' : H.dislikes.includes(spot.id) ? 'dislike' : 'normal';
  const [line, ex] = H.spot[like];
  UI.show(id, ex, 'casual');
  await UI.say(H.short, line, { call: H.call, spot: spot.name });
  let total = like === 'like' ? 4 : like === 'dislike' ? -3 : 1;
  // 今日の様子を見て、何をするか決める
  const cue = moodCue(id);
  if (cue) { UI.show(id, moodExpr(id), 'casual'); await nar(`${H.short}は、${cue}`); }
  const acts = pickActs(spot.id);
  if (acts.length) {
    UI.hideMsg();
    const k = await UI.choose(acts.map(a => a[0]), { title: `${spot.name}で何をする？` });
    UI.show(id, 'normal', 'casual');
    total += await doActivity(id, acts[k], 'casual');
  }
  total += Math.round((await anyTalk(id, H.qs, { outfit: 'casual', noCue: true })) * 0.8);
  total += rnd(0, 1);
  const [eline, eex] = total >= 7 ? H.end.good : total >= 2 ? H.end.normal : H.end.bad;
  await UI.goto(spot.bg, { season: season(d.m) });
  UI.show(id, eex, 'casual');
  await UI.say(H.short, eline, { call: H.call });
  addAff(id, total);
  h.lastDate = S.week; h.dates++;
  S.stress = clamp(S.stress - 7, 0, 100);
  // うわさ：他の子に知られると、やきもちを焼かれることがある
  metIds().filter(x => x !== id && x !== S.lover && S.h[x].aff >= 45 && Math.random() < 0.2).forEach(x => { S.h[x].jealous = true; });
  await cheatCheck(id, 0.45);
  if (total >= 4 && canConfess(id) && h.aff >= 40) {
    UI.hideMsg();
    const k = await UI.choose([{ label: '…想いを伝える', sub: S.lover ? `（${loverName()}と付き合っている…）` : '', value: 1 }, { label: '「今日はありがとう。また誘うよ」', value: 0 }], { title: '別れぎわ…' });
    if (k === 1) await confess(id);
  }
  UI.hide();
}

// ---------- 週末処理 ----------
function endOfWeek() {
  const club = CLUBS.find(c => c.id === S.club);
  if (club) { for (const [k, v] of Object.entries(club.bonus)) S.st[k] = clamp(S.st[k] + v, 0, 999); S.stress = clamp(S.stress + club.stress, 0, 100); }
  S.stress = clamp(S.stress - 1, 0, 100);
  HERO_IDS.forEach(id => { if (lonely(id) && !isLover(id)) S.h[id].aff = Math.max(10, S.h[id].aff - 1); });
  loverEndOfWeek();
}

// =====================================================================
//  卒業式・告白
// =====================================================================
async function graduation() {
  UI.hideHud();
  await UI.goto('school', { season: 'spring' });
  await nar('三月。卒業式の日がやってきた。');
  await nar('式が終わって、校庭は別れを惜しむ声であふれている。');
  await yankeeGraduation();
  await rivalGraduation();
  await UI.goto('clocktower', { time: 'evening', season: 'spring' });
  musicLock = 'romance'; Sound.bgm('romance');
  await nar('夕暮れの丘。時計台の鐘が、静かに鳴り始めた――。');
  Sound.bell();
  if (S.lover) return results(await loverGraduation());
  const ids = metIds();
  const items = ids.map(id => ({ label: `${HEROES[id].name}に想いを伝える`, value: id }));
  items.push({ label: '誰にも告白しない', value: null });
  const id = await UI.choose(items, { title: '鐘が鳴り終わるまでに…' });
  let endTitle = 'ノーマルエンド ～それぞれの春～';
  if (id) {
    const H = HEROES[id], h = S.h[id];
    const ok = h.aff >= 75 && appeal(id) >= 0.95 && !takenBy(id);
    await talk(id, 'normal', H.win[0], 'uniform');
    await me('ずっと、好きだった。');
    if (ok) {
      await talk(id, 'blush', H.win[1]);
      await talk(id, 'happy', H.win[2]);
      Sound.heart();
      UI.hide();
      await nar('鐘の音が鳴り終わったとき、ふたりの手は、しっかりとつながっていた。');
      endTitle = H.endTitle;
    } else {
      Sound.bgm('sad');
      await talk(id, 'sad', H.lose);
      UI.hide();
      await nar('鐘の音が、春の空に溶けていった。');
      endTitle = 'バッドエンド ～届かなかった想い～';
    }
  } else {
    await nar('鐘の音を聞きながら、三年間を振り返った。…いろいろなことがあった。');
  }
  await results(endTitle);
}

function results(endTitle) {
  musicLock = null; Sound.bgm(endTitle.includes('バッド') ? 'sad' : 'title');
  return new Promise(res => {
    const st = STATS.map(s => `<div>${s.name}　${S.st[s.key]}</div>`).join('');
    const hs = HERO_IDS.map(id => S.h[id].met ? `<div>${HEROES[id].name}　<span style="color:#ffc0d0">${hearts(S.h[id].aff)}</span></div>` : `<div>？？？</div>`).join('');
    const ov = UI.overlay(`<div class="panel sheet"><h2>${UI.escapeHtml(endTitle)}</h2>
      <div style="text-align:center">${UI.escapeHtml(S.sei + ' ' + S.mei)}の三年間</div>
      <div class="result-grid">${st}</div><div class="result-grid">${hs}</div>${metRivals().length ? `<div style="text-align:center;color:#ffe0a0">ライバル</div><div class="result-grid">${rivalSummary()}</div>` : ''}${S.yk && S.yk.boss === 2 ? '<div style="text-align:center;color:#ffe0a0">称号「星見ヶ丘の守護者」（黒鉄工業の番長に勝利）</div>' : ''}
      <div class="closebar"><button>タイトルへ</button></div></div>`);
    ov.onclick = e => e.stopPropagation();
    const b = ov.querySelector('button'); b.focus();
    b.onclick = () => { UI.closeOverlay(); LS.removeItem(saveKey(0)); res(); };
  });
}

// =====================================================================
//  手帳
// =====================================================================
function notebook() {
  return new Promise(res => {
    const ov = UI.overlay(`<div class="panel sheet"><h2>手帳</h2><div id="nb-list"></div><div class="closebar"><button>とじる</button></div></div>`);
    ov.onclick = e => e.stopPropagation();
    const list = ov.querySelector('#nb-list');
    HERO_IDS.forEach(id => {
      const H = HEROES[id], h = S.h[id];
      const card = document.createElement('div'); card.className = 'note-card' + (h.met ? '' : ' unknown');
      if (h.met) {
        card.appendChild(Art.face(H.look, h.aff >= 60 ? 'happy' : h.aff >= 20 ? 'smile' : 'normal'));
        const capHint = h.capped ? `<div class="warn">…今のあなたでは、これ以上は近づけない気がする。（${H.hint}）</div>` : '';
        const lon = lonely(id) ? `<div class="warn">最近さみしそうにしている…</div>` : '';
        card.insertAdjacentHTML('beforeend', `<div><div class="nm">${H.name}</div><div class="st">${isLover(id) ? `♥ 恋人　絆 ${S.bond}${S.quarrel >= 0 ? '（ケンカ中）' : ''}` : `${hearts(h.aff)}　${relLabel(h.aff)}`}${S.exes.includes(id) ? '　（元恋人）' : ''}${takenBy(id) ? `　（${RIVALS[takenBy(id)].short}の彼女）` : ''}　デート${h.dates}回</div><div class="ds">${H.profile}<br>誕生日：${H.birthday[0]}月 第${H.birthday[1]}週　好きな場所：${H.likes.map(s => SPOTS.find(x => x.id === s).name).join('・')}<br>イベント：${h.ev}/3${h.ev ? '（' + PERSONAL_TITLE[id].slice(0, h.ev).join('・') + '）' : ''}</div>${capHint}${lon}</div>`);
      } else {
        const cv = document.createElement('canvas'); cv.width = 96; cv.height = 96; card.appendChild(cv);
        card.insertAdjacentHTML('beforeend', `<div><div class="nm">？？？</div><div class="ds">まだ出会っていない。<br>ヒント：${H.meetHint}</div></div>`);
      }
      list.appendChild(card);
    });
    const b = ov.querySelector('.closebar button'); b.focus();
    b.onclick = () => { Sound.select(); UI.closeOverlay(); res(); };
  });
}

// =====================================================================
//  カレンダー（これからの予定）
// =====================================================================
function eventsAt(w) {
  const d = dateOf(w), ev = [];
  if (w === LAST_WEEK) ev.push('卒業式');
  if ((d.m === 7 && d.wk === 2) || (d.m === 12 && d.wk === 2) || (d.m === 3 && d.wk === 1 && d.y < 3) || (d.m === 2 && d.wk === 2 && d.y === 3)) ev.push('期末テスト');
  if (d.m === 7 && d.wk === 4) ev.push('夏休み開始');
  if (d.m === 8 && d.wk === 2) ev.push('夏祭り');
  if (d.m === 10 && d.wk === 1) ev.push('体育祭');
  if (d.y === 2 && d.m === 10 && d.wk === 3) ev.push('修学旅行');
  if (d.m === 11 && d.wk === 1) ev.push('文化祭');
  if (d.m === 12 && d.wk === 4) ev.push('クリスマスパーティー');
  if (d.m === 1 && d.wk === 1) ev.push('お正月');
  if (d.m === 2 && d.wk === 2) ev.push('バレンタイン');
  if (d.y === 2 && d.m === 9 && d.wk === 1 && !S.h.airi.met) ev.push('転校生が来るらしい');
  if (S.lover && [4, 24, 48, 96].includes(w - S.loveWeek)) ev.push(`♥ 付き合って${weeksText(w - S.loveWeek)}`);
  metIds().forEach(id => { const [m, wk] = HEROES[id].birthday; if (m === d.m && wk === d.wk) ev.push(`${HEROES[id].short}の誕生日`); });
  return ev;
}
function calendar() {
  return new Promise(res => {
    let rows = '';
    for (let w = S.week; w <= Math.min(LAST_WEEK, S.week + 15); w++) {
      const d = dateOf(w), ev = eventsAt(w);
      rows += `<div class="cal-row${w === S.week ? ' now' : ''}"><div>${d.y}年 ${d.m}月 第${d.wk}週${w === S.week ? '（今週）' : ''}</div><div class="ev">${ev.join('・') || '<span style="opacity:.4">―</span>'}</div></div>`;
    }
    const ov = UI.overlay(`<div class="panel sheet"><h2>カレンダー</h2>${rows}<div class="closebar"><button>とじる</button></div></div>`);
    ov.onclick = e => e.stopPropagation();
    const b = ov.querySelector('.closebar button'); b.focus();
    b.onclick = () => { Sound.select(); UI.closeOverlay(); res(); };
  });
}

// =====================================================================
//  セーブ・ロード
// =====================================================================
const saveKey = i => `kanenaru_save_${i}`;
function saveTo(i) { try { LS.setItem(saveKey(i), JSON.stringify({ S, t: Date.now() })); } catch (e) { } }
function slotLabel(i) {
  const raw = LS.getItem(saveKey(i));
  const head = i === 0 ? 'オート' : `スロット${i}`;
  if (!raw) return { label: `${head}　―― 空き ――`, empty: true };
  try { const { S: s } = JSON.parse(raw); const d = dateOf(s.week); return { label: `${head}　${d.y}年 ${d.m}月 第${d.wk}週　${s.sei} ${s.mei}`, empty: false }; }
  catch (e) { return { label: `${head}　（破損）`, empty: true }; }
}
async function saveMenu() {
  const items = [1, 2, 3].map(i => ({ label: slotLabel(i).label, value: i }));
  const i = await UI.choose(items, { title: 'どこにセーブする？', cancel: 'やめる' });
  if (i === -1) return;
  saveTo(i); UI.toast('セーブしました');
}
async function loadMenu() {
  const items = [0, 1, 2, 3].map(i => { const s = slotLabel(i); return { label: s.label, disabled: s.empty, value: i }; });
  const i = await UI.choose(items, { title: 'どれをロードする？', cancel: 'やめる' });
  if (i === -1) return null;
  try { const st = JSON.parse(LS.getItem(saveKey(i))).S; UI.toast('ロードしました'); return st; } catch (e) { return null; }
}

boot();
