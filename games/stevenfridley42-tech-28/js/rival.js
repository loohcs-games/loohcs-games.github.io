'use strict';
// =====================================================================
//  ライバル：ヒロインの奪い合い・勝負・ランキング
// =====================================================================
const RIVALS = {
  hayato: {
    id: 'hayato', name: '一条 隼人', short: '隼人', call: '{sei}', title: 'サッカー部のエース',
    look: { id: 'hayato', male: true, hair: '#c8862c', eye: '#3a5a8a', style: 'short', sideLen: 122, bangs: 'swept', acc: 'none', ribbon: '#a02a2a', casual: '#2a5aa0' },
    desc: '学年一のモテ男。運動神経抜群で、女子の人気をさらっていく。正々堂々が信条。',
    stats: ['sport', 'looks'], base: 70, rate: 4.4, appear: 5, duel: 'race', duelName: '100m走',
    targets: ['chinatsu', 'airi', 'yuzuki', 'reika'],
    intro: [
      ['n', 'グラウンドに、黄色い歓声が上がった。'],
      ['t', 'smile', 'よう。お前が{sei}か。最近、女子の間でちょっと噂になってるぜ'],
      ['t', 'normal', '俺は一条隼人。サッカー部だ。…先に言っとく。気になる子がかぶったら、遠慮はしない'],
      ['t', 'happy', '正々堂々、勝負しようぜ。そのほうが面白いだろ？'],
    ],
    challenge: '{sei}！ {hero}のことで話がある。…100m走で勝負だ。負けたほうは、しばらく{hero}に近づかない。どうだ？',
    win: 'くっ…！ やるじゃねえか。…約束だ。しばらく{hero}には手を出さねえ',
    lose: 'へへっ、悪いな。{hero}は、俺がもらうぜ',
    confess: '{hero}、好きだ。俺と付き合ってくれ！',
    yes: '…隼人くん。うん、よろしくね',
    no: 'ごめんね、隼人くん。…私、気になってる人がいるの',
    steal: '{hero}、あいつはお前をほったらかしてるじゃないか。…俺なら、そんな顔はさせない',
    warn: 'おい{mei}、やべえぞ！ 隼人のやつ、{hero}を狙ってるらしい。あいつ、本気になったら早いぞ',
    respect: '…三年間、お前とはずいぶんやりあったな。認めてやるよ。お前は、俺の最高のライバルだ',
    gloat: '悪いな、{sei}。この三年、俺の勝ちだ。…次の舞台でも、負けねえぞ',
  },
  shizuka: {
    id: 'shizuka', name: '御堂 静', short: '御堂', call: '{sei}くん', title: '学年首席の秀才',
    look: { id: 'shizuka', male: true, hair: '#1e2430', eye: '#4a4a6a', style: 'short', sideLen: 122, bangs: 'normal', acc: 'none', glasses: '#3a3a4a', ribbon: '#2a3a6a', casual: '#e8e8f0' },
    desc: '入学以来ずっと学年1位。物腰はやわらかいが、負けず嫌いで計算高い。',
    stats: ['bun', 'ri'], base: 85, rate: 4.6, appear: 15, duel: 'quiz', duelName: '知識クイズ対決',
    targets: ['mio', 'rin', 'yuzuki', 'hiyori'],
    intro: [
      ['n', 'テストの順位表の前。一位の欄には、見慣れない名前があった。'],
      ['t', 'smile', '…ああ、君が{sei}くんか。はじめまして、御堂静です'],
      ['t', 'normal', '君、図書室でよく見かけるね。…ちょうどいい。張り合う相手がいないと、退屈していたんだ'],
      ['t', 'smile', '勉強でも、恋でも。…僕は、勝てる勝負しかしない主義だよ'],
    ],
    challenge: '{sei}くん。{hero}さんのことだけど…知識で勝負しないかい？ 負けたほうが身を引く。合理的だろう？',
    win: '…まさか、僕が負けるとはね。いいだろう、約束は守るよ。…次は、こうはいかない',
    lose: '計算どおりだ。…{hero}さんには、僕のほうがふさわしい',
    confess: '{hero}さん。君の隣にいる理由を、僕にくれないか',
    yes: '…御堂くん。…はい',
    no: 'ごめんなさい、御堂くん。…正しい答えより、大切な人がいるの',
    steal: '{hero}さん。彼は、君のことを本当に見ているのかな？ …僕なら、君を一番に考える',
    warn: 'おい{mei}！ 御堂のやつ、{hero}に近づいてるぞ。あいつ、頭がいいぶん手口がうまいんだよ',
    respect: '…君には何度も計算を狂わされたよ。悔しいけど、楽しい三年間だった。ありがとう',
    gloat: '三年間、僕の勝ちだね。…でも、君がいなかったら、退屈だったと思うよ',
  },
  ren: {
    id: 'ren', name: '竜崎 蓮', short: '蓮', call: '{mei}', title: '軽音部のボーカル',
    look: { id: 'ren', male: true, hair: '#5a2a6a', eye: '#8a2a4a', style: 'short', sideLen: 122, bangs: 'spiky', acc: 'none', ribbon: '#202020', casual: '#2a2a2a' },
    desc: '軽音部のボーカルでファンクラブまである。気まぐれで自由人だが、ステージでは誰より本気。',
    stats: ['art', 'looks'], base: 65, rate: 4.3, appear: 23, duel: 'stage', duelName: 'ステージ対決',
    targets: ['reika', 'koharu', 'hiyori', 'airi'],
    intro: [
      ['n', '放課後の中庭。ギターの音と、それを囲む女子の人だかり。'],
      ['t', 'smile', 'ん？ 見ない顔だな。…ああ、{mei}か。名前は聞いてる'],
      ['t', 'normal', '竜崎蓮。歌ってる。…あんた、なんか面白そうな目してるな'],
      ['t', 'happy', '今度、ステージで勝負しようぜ。客席の心をつかんだほうが勝ち。…恋も同じだろ？'],
    ],
    challenge: '{mei}。{hero}のこと、本気なんだろ？ …俺もだ。ステージで決着つけようぜ。客の拍手が多いほうが勝ち',
    win: '…はは、完敗だ。いいステージだったぜ。{hero}のこと、泣かせるなよ',
    lose: '悪いな。…今日の客席の一番前にいたのは、{hero}だったぜ',
    confess: '{hero}。…この曲、お前のために書いた。聴いてくれ',
    yes: '…蓮くん。…ずるいよ、そんなの',
    no: 'ごめんなさい、蓮くん。素敵な歌だった。…でも、私が聴きたいのは、別の人の声なの',
    steal: '{hero}、最近さみしそうな顔してるぜ。…俺の歌、聴きに来いよ',
    warn: '{mei}、まずいぞ。竜崎の野郎、{hero}に曲を書いてるらしい。あれは落ちる。俺でも落ちる',
    respect: '…三年間、楽しかったぜ。あんたとの勝負が、一番いい曲になった',
    gloat: '三年間、俺の勝ち越しだな。…でも、あんたがいたから、本気になれたよ',
  },
};
const RIVAL_IDS = Object.keys(RIVALS);
RIVAL_IDS.forEach(id => { CHARS[id] = RIVALS[id]; });
const rtalk = (id, expr, text, outfit) => talk(id, expr, text, outfit || 'uniform');

// ---------- 状態 ----------
function fixRival(st) {
  st.rv = st.rv || {};
  const rv = st.rv;
  rv.met = rv.met || {}; rv.aff = rv.aff || {}; rv.taken = rv.taken || {}; rv.warned = rv.warned || {};
  rv.rec = rv.rec || {}; rv.cool = rv.cool ?? -99; rv.best = rv.best || {};
  RIVAL_IDS.forEach(r => { rv.aff[r] = rv.aff[r] || {}; rv.rec[r] = rv.rec[r] || [0, 0]; });
  return st;
}
// ライバルの実力（自分の能力値と同じものさし）
const rpow = (r, w = S.week) => Math.round(RIVALS[r].base + RIVALS[r].rate * w);
const myPow = r => Math.round(RIVALS[r].stats.reduce((a, k) => a + S.st[k], 0) / RIVALS[r].stats.length);
const takenBy = id => S.rv && S.rv.taken[id];
const metRivals = () => RIVAL_IDS.filter(r => S.rv.met[r]);
function rivalTarget(r) {
  if (Object.values(S.rv.taken).includes(r)) return null; // 彼女がいるあいだは他の子を狙わない
  const a = S.rv.aff[r];
  const c = RIVALS[r].targets.filter(id => !takenBy(id) && S.h[id].met);
  if (!c.length) return null;
  return c.sort((x, y) => ((a[y] || 0) + S.h[y].aff * 0.6) - ((a[x] || 0) + S.h[x].aff * 0.6))[0];
}
const threat = (r, id) => S.rv.aff[r][id] || 0;
const threatHearts = v => '♥'.repeat(Math.min(5, Math.floor(v / 17))) + '♡'.repeat(5 - Math.min(5, Math.floor(v / 17)));
function topThreat(id) {
  let best = null, v = 0;
  metRivals().forEach(r => { if (threat(r, id) > v) { v = threat(r, id); best = r; } });
  return best ? [best, v] : null;
}
function addRivalAff(r, id, v) { S.rv.aff[r][id] = clamp((S.rv.aff[r][id] || 0) + v, 0, 100); }

async function runRScript(r, steps, bg) {
  if (bg) await UI.goto(bg[0], { ...SEASON(), ...(bg[1] || {}) });
  for (const [op, ...a] of steps) {
    if (op === 'n') { UI.hide(); await nar(a[0]); }
    if (op === 't') await rtalk(r, a[0], a[1]);
  }
  UI.hide();
}

// =====================================================================
//  毎週の動き
// =====================================================================
async function rivalWeek(d) {
  const rv = S.rv;
  // 登場
  for (const r of RIVAL_IDS) {
    if (!rv.met[r] && S.week >= RIVALS[r].appear) {
      UI.toast(`⚔ ライバル登場：${RIVALS[r].name}`);
      musicLock = null;
      await runRScript(r, RIVALS[r].intro, [r === 'hayato' ? 'track' : r === 'shizuka' ? 'hallway' : 'school', {}]);
      rv.met[r] = true; rv.cool = S.week;
      await nar(`${RIVALS[r].name}（${RIVALS[r].title}）が、ライバルになった。`);
      UI.toast('手帳の「ライバル」で、狙われている子を確認できる');
      return;
    }
  }
  // 攻勢：それぞれ、いちばん気になる子に近づく
  for (const r of metRivals()) {
    const id = rivalTarget(r);
    if (!id) continue;
    let g = 1.0 + rpow(r) / 450 + Math.random() * 1.6;
    if (isLover(id)) g = S.bond < 55 ? g * 0.6 : 0;
    if (S.h[id].aff >= 70 && !isLover(id)) g *= 0.8;
    addRivalAff(r, id, g);
  }
  // 健太の警告
  for (const r of metRivals()) for (const [id, v] of Object.entries(rv.aff[r])) {
    const key = r + ':' + id;
    if (v >= 60 && !rv.warned[key] && !takenBy(id)) {
      rv.warned[key] = true;
      UI.hide();
      await kenta('surprise', UI.fmt(RIVALS[r].warn, { hero: HEROES[id].short }));
      await kenta('normal', 'このままだと、あいつ告白するぞ。先に動くか…勝負して黙らせるか。お前が決めろ');
      UI.hide();
      return;
    }
  }
  // ライバルの告白
  for (const r of metRivals()) for (const [id, v] of Object.entries(rv.aff[r])) {
    if (v >= 85 && !takenBy(id) && !Object.values(rv.taken).includes(r)) return rivalConfess(r, id);
  }
  // 勝負を挑まれる
  if (S.week - rv.cool >= 7 && Math.random() < 0.18) {
    const cand = metRivals().map(r => [r, rivalTarget(r)]).filter(([r, id]) => id && S.h[id].met && threat(r, id) >= 20);
    if (cand.length) { const [r, id] = pick(cand); return challengedBy(r, id); }
  }
  // 別れのうわさ（取られた子が戻ってくる）
  for (const [id, r] of Object.entries(rv.taken)) {
    if (Math.random() < (S.h[id].aff >= 55 ? 0.035 : 0.012)) {
      delete rv.taken[id]; rv.aff[r][id] = 20;
      await kenta('happy', `{mei}、ビッグニュースだ！ ${HEROES[id].short}と${RIVALS[r].short}、別れたらしいぞ！ …チャンスじゃねえのか？`);
      UI.hide();
      return;
    }
  }
}

async function rivalConfess(r, id) {
  const R = RIVALS[r], H = HEROES[id], fm = t => UI.fmt(t, { hero: H.short });
  musicLock = 'sad'; Sound.bgm('sad');
  await UI.goto('rooftop', { time: 'evening' });
  await nar(`放課後。屋上に、${R.short}と${H.short}の姿があった。…思わず、物陰に隠れた。`);
  await rtalk(r, 'normal', fm(R.confess));
  if (isLover(id)) {
    if (S.bond < 40) {
      await talk(id, 'sad', '…ごめん。少し、考えさせて', 'uniform');
      UI.hide(); musicLock = null;
      S.rv.taken[id] = r;
      return dumped(`${H.short}の心は、もう${R.short}のほうに向いていた。`);
    }
    await talk(id, 'normal', `ごめんなさい。私には、{mei}がいるから`, 'uniform');
    UI.hide();
    await nar(`${H.short}は、きっぱりと断った。…胸が熱くなった。`);
    S.rv.aff[r][id] = 30; addBond(6); addMemory(`${H.short}が${R.short}の告白を断った日`);
  } else if (threat(r, id) > S.h[id].aff + 5) {
    await talk(id, 'blush', R.yes, 'uniform');
    UI.hide();
    await nar(`${H.short}は、${R.short}と付き合うことになった。`);
    S.rv.taken[id] = r;
    S.stress = clamp(S.stress + 12, 0, 100);
    await kenta('sad', `…${H.short}、${R.short}と付き合い始めたってよ。…まあ、三年は長い。何が起きるかわかんねえさ`);
  } else {
    await talk(id, 'normal', R.no, 'uniform');
    UI.hide();
    await nar(`${H.short}は、${R.short}の告白を断った。…気になってる人、って。`);
    S.rv.aff[r][id] = 40; S.h[id].aff = Math.min(affCap(id), S.h[id].aff + 2);
  }
  UI.hide();
  musicLock = null;
}

// =====================================================================
//  勝負
// =====================================================================
async function challengedBy(r, id) {
  const R = RIVALS[r], H = HEROES[id];
  await UI.goto(r === 'hayato' ? 'track' : r === 'shizuka' ? 'library' : 'school', SEASON());
  await rtalk(r, 'normal', UI.fmt(R.challenge, { hero: H.short }));
  const k = await UI.choose([`「受けて立つ」（${R.duelName}）`, '「…やめておく」'], { title: `${R.short}から勝負を挑まれた！` });
  S.rv.cool = S.week;
  if (k === 0) return duel(r, id);
  await rtalk(r, 'smile', '…そうか。じゃあ、遠慮なくいかせてもらうぜ');
  addRivalAff(r, id, 8);
  S.stress = clamp(S.stress + 4, 0, 100);
  UI.hide();
  await nar(`${H.short}の気持ちが、少し${R.short}に傾いた気がする…。`);
}

async function duel(r, id) {
  const R = RIVALS[r], H = HEROES[id];
  UI.toast(`⚔ ${R.short}と${R.duelName}！`);
  let res;
  if (R.duel === 'race') res = await duelRace(r);
  else if (R.duel === 'quiz') res = await duelQuiz(r);
  else res = await duelStage(r);
  await duelResult(r, id, res);
  return res;
}
async function duelResult(r, id, res) {
  const R = RIVALS[r], rec = S.rv.rec[r];
  if (res > 0) {
    rec[0]++; Sound.heart(); UI.pop(['勝利！']);
    await rtalk(r, 'sad', UI.fmt(R.win, { hero: id ? HEROES[id].short : '' }));
    if (id) {
      S.rv.aff[r][id] = Math.max(0, threat(r, id) - 28);
      UI.hide();
      await nar(`勝負を見ていた${HEROES[id].short}が、こっそり拍手してくれていた。`);
      if (isLover(id)) addBond(5); else addAff(id, 4);
    }
    S.stress = clamp(S.stress - 6, 0, 100);
  } else if (res < 0) {
    rec[1]++; Sound.down(); UI.pop(['敗北…']);
    await rtalk(r, 'happy', UI.fmt(R.lose, { hero: id ? HEROES[id].short : '' }));
    if (id) { addRivalAff(r, id, 10); if (!isLover(id)) S.h[id].aff = Math.max(0, S.h[id].aff - 2); }
    S.stress = clamp(S.stress + 8, 0, 100);
  } else {
    await rtalk(r, 'smile', '…引き分けか。次は決着つけるぞ');
  }
  UI.hide();
  UI.toast(`${R.short}との対戦成績：${rec[0]}勝${rec[1]}敗`);
}

// 100m走：連打（隼人のレーンが相手）
async function duelRace(r) {
  await UI.goto('track', SEASON());
  await nar('スタートラインに並んだ。…連打で走れ！（運動と根性が高いほど速い）');
  musicLock = 'race'; Sound.bgm('race');
  const power = Math.min(0.75, 0.18 + (S.st.sport + S.st.guts * 0.3) / 1000);
  const rb = 0.9 + rpow(r) / 700 * 0.95;
  const place = window.SKIP_MINIGAMES ? (Math.random() < clamp(0.5 + (myPow(r) - rpow(r)) / 300, 0.1, 0.9) ? 1 : 2) : await raceGame(power, rb, ['あなた', RIVALS[r].short, '審判', '健太']);
  musicLock = null; Sound.bgm('daily');
  UI.setBg('track', SEASON());
  await nar(place === 1 ? 'ゴール！ …先にテープを切ったのは、自分だった！' : `ゴール！ …${RIVALS[r].short}の背中が、わずかに前にあった。`);
  return place === 1 ? 1 : -1;
}

// 知識クイズ：5問、御堂は実力に応じて正解する
async function duelQuiz(r) {
  await UI.goto('library', {});
  await nar('図書室で、早押しならぬ「書き取り」クイズ対決。全5問、正解数の多いほうが勝ち。');
  const subs = shuffle(['bun', 'ri', 'trivia', 'bun', 'ri']);
  const rp = clamp(0.35 + rpow(r) / 1100, 0.35, 0.92);
  let me = 0, him = 0;
  for (let i = 0; i < 5; i++) {
    const sub = subs[i], [q, ok, ...ng] = pick(QUIZ[sub]);
    const lv = S.st[sub] / Math.max(30, rpow(r));
    const cut = lv >= 1.5 ? 2 : lv >= 0.9 ? 1 : 0;
    const opts = shuffle([{ label: ok, value: 1 }, ...shuffle(ng).map((t, k) => ({ label: k < cut ? `× ${t}` : t, disabled: k < cut, value: 0 }))]);
    UI.hideMsg();
    const v = window.SKIP_MINIGAMES ? (Math.random() < 0.3 + cut * 0.25 ? 1 : 0) : await UI.choose(opts, { title: `第${i + 1}問（${SUBJECT[sub]}）　${q}　［あなた ${me} - ${him} 御堂］` });
    const h = Math.random() < rp;
    if (v === 1) me++; if (h) him++;
    UI.pop([`${v ? '○' : '×'} あなた　${h ? '○' : '×'} 御堂`]);
    if (!window.SKIP_MINIGAMES) await UI.wait(500);
  }
  await nar(`結果：あなた ${me}問 ― 御堂 ${him}問`);
  return Math.sign(me - him);
}

// ステージ対決：3ラウンド。客席の空気を読んで、見せ方を選ぶ
const STAGE_MOODS = [
  { hint: '客席は、しっとりしたバラードを待っている…', best: 'art' },
  { hint: '客席が、手拍子でノリを求めている！', best: 'guts' },
  { hint: '最前列の女子たちが、うっとりこっちを見ている…', best: 'looks' },
  { hint: 'ちょっと難しい曲に、客席が身構えている…', best: 'trivia' },
];
async function duelStage(r) {
  await UI.goto('gym', {});
  await nar('体育館の特設ステージ。3曲勝負で、拍手の大きいほうが勝ち。…客席の空気を読め！');
  musicLock = 'romance'; Sound.bgm('romance');
  let me = 0, him = 0;
  for (let i = 0; i < 3; i++) {
    const mood = pick(STAGE_MOODS);
    await nar(`${i + 1}曲目。${mood.hint}`);
    UI.hideMsg();
    const k = await UI.choose([
      { label: '歌声でじっくり聴かせる', sub: `芸術${S.st.art}`, value: 'art' },
      { label: '全力で盛り上げる', sub: `根性${S.st.guts}`, value: 'guts' },
      { label: 'ルックスとポーズで魅せる', sub: `容姿${S.st.looks}`, value: 'looks' },
      { label: 'MCで笑いをとる', sub: `雑学${S.st.trivia}`, value: 'trivia' },
    ], { title: `${i + 1}曲目、どう魅せる？` });
    const mine = S.st[k] * (k === mood.best ? 1.35 : 0.85) * (0.85 + Math.random() * 0.3);
    const his = rpow(r) * (0.9 + Math.random() * 0.3);
    const won = mine >= his;
    won ? me++ : him++;
    UI.pop([won ? '大歓声！' : `${RIVALS[r].short}に拍手が…`]);
    await nar(won ? (k === mood.best ? '空気をつかんだ！ 客席が総立ちになった！' : 'なんとか拍手で押し切った！') : (k === mood.best ? '狙いは合っていた。…でも、蓮の実力が上だった。' : '…客席の反応が、いまひとつだ。'));
  }
  musicLock = null;
  await nar(`結果：あなた ${me}曲 ― 蓮 ${him}曲`);
  return Math.sign(me - him);
}

// 自分から挑む（日曜日）
async function challengeRival() {
  const items = metRivals().map(r => {
    const id = rivalTarget(r);
    return { label: `${RIVALS[r].name}（${RIVALS[r].duelName}）`, sub: id ? `${HEROES[id].short}を狙っている` : '', value: r, disabled: S.week - S.rv.cool < 3 };
  });
  const r = await UI.choose(items, { title: S.week - S.rv.cool < 3 ? '最近勝負したばかりだ…' : '誰に勝負を挑む？', cancel: 'やめる' });
  if (r === -1) return false;
  const id = rivalTarget(r);
  S.rv.cool = S.week;
  await UI.goto('school', SEASON());
  await me(id ? `${RIVALS[r].short}。${HEROES[id].short}のことで、勝負だ` : `${RIVALS[r].short}、勝負だ`);
  await rtalk(r, 'smile', 'へえ、そっちから来るとはな。…いいぜ');
  await duel(r, id && S.h[id].met ? id : null);
  return true;
}

// =====================================================================
//  行事での競争
// =====================================================================
function rivalExamRanks(myRank) {
  const avg = 15 + S.week;
  return metRivals().map(r => {
    const R = RIVALS[r];
    const sc = R.stats.includes('bun') ? rpow(r) : rpow(r) * 0.55;
    const rank = clamp(Math.round(150 - (sc - avg) * 2.2 + rnd(-6, 6) - (r === 'shizuka' ? 60 : 0)), 1, 300);
    return [r, rank === myRank ? rank + 1 : rank];
  });
}
async function examRivals(myRank) {
  if (!metRivals().length) return;
  const rs = rivalExamRanks(myRank);
  const list = [['あなた', myRank], ...rs.map(([r, k]) => [RIVALS[r].short, k])].sort((a, b) => a[1] - b[1]);
  await nar('ライバルたちの順位：\n' + list.map(([n, k]) => `${n} ${k}位`).join('　'));
  for (const [r, k] of rs) {
    if (r === 'shizuka') {
      if (myRank < k) { S.rv.rec[r][0]++; await rtalk(r, 'sad', '…僕より上、だと？ …次は、絶対に負けない'); UI.toast(`テスト勝負：御堂に勝った！（${S.rv.rec[r][0]}勝${S.rv.rec[r][1]}敗）`); }
      else { S.rv.rec[r][1]++; UI.toast(`テスト勝負：御堂の勝ち（${S.rv.rec[r][0]}勝${S.rv.rec[r][1]}敗）`); }
    }
  }
  S.rv.best.test = Math.min(S.rv.best.test || 999, myRank);
  UI.hide();
}

// 体育祭リレーの名前
const relayNames = () => S.rv && S.rv.met.hayato ? ['あなた', '隼人(2組)', '3組', '4組'] : ['あなた', '2組', '3組', '4組'];
async function sportsRivals(place) {
  if (!S.rv.met.hayato) return;
  const rec = S.rv.rec.hayato;
  if (place === 1) { rec[0]++; await rtalk('hayato', 'sad', 'くそっ、アンカー対決で負けるとは…！ 覚えてろよ、{sei}！'); }
  else { rec[1]++; await rtalk('hayato', 'happy', '悪いな、{sei}。リレーは俺のクラスがもらった！'); }
  UI.hide();
  UI.toast(`隼人との対戦成績：${rec[0]}勝${rec[1]}敗`);
}

// 文化祭：ミスター星見ヶ丘コンテスト（投票）
async function mrContest(d) {
  if (!metRivals().length) return;
  await UI.goto('gym', {});
  await nar('文化祭の目玉、「ミスター星見ヶ丘コンテスト」。…なぜか、エントリーされていた。');
  const k = await UI.choose([
    { label: '特技を披露する（芸術）', value: 'art' }, { label: '全力の自己PR（根性）', value: 'guts' },
    { label: 'キメ顔で勝負（容姿）', value: 'looks' }, { label: '辞退する', value: null },
  ], { title: 'アピールタイム！' });
  if (!k) { await nar('ステージ袖から、ライバルたちの勝負を見守った。'); return; }
  const fans = HERO_IDS.reduce((a, id) => a + (S.h[id].met ? S.h[id].aff : 0), 0) / 8;
  const mine = S.st.looks * 0.45 + S.st[k] * 0.45 + fans * 2.5 + rnd(0, 60);
  const rows = [['あなた', Math.round(mine)], ...metRivals().map(r => [RIVALS[r].short, Math.round(rpow(r) * 0.9 + 60 + (r === 'hayato' ? 40 : r === 'ren' ? 30 : 0) + rnd(0, 60))])].sort((a, b) => b[1] - a[1]);
  const place = rows.findIndex(x => x[0] === 'あなた') + 1;
  await nar('集計結果……\n' + rows.map((x, i) => `${i + 1}位 ${x[0]}（${x[1]}票）`).join('　'));
  if (place === 1) {
    Sound.heart(); UI.pop(['グランプリ！']);
    await nar('ミスター星見ヶ丘に選ばれた！ 女子たちの見る目が、少し変わった気がする。');
    metIds().forEach(id => { if (!isLover(id)) S.h[id].aff = Math.min(affCap(id), S.h[id].aff + 2); });
    if (S.lover) { await talk(S.lover, 'happy', '…おめでとう。ちょっとだけ、やきもち焼いちゃうな'); addBond(4); }
    S.rv.best.mr = (S.rv.best.mr || 0) + 1;
    UI.toast('ミスター星見ヶ丘グランプリ！ 知り合いの女の子全員の好感度が上がった');
  } else await nar(`${place}位だった。…来年こそは。`);
  UI.hide();
}

// バレンタインのチョコの数くらべ
async function chocoRivals(n) {
  if (!metRivals().length) return;
  const rows = [['あなた', n], ...metRivals().map(r => [RIVALS[r].short, clamp(Math.round(rpow(r) / 60) + rnd(0, 4) - Object.values(S.rv.taken).filter(x => x === r).length * 2, 0, 30)])].sort((a, b) => b[1] - a[1]);
  await kenta('normal', 'チョコの数、集計しといたぜ。…' + rows.map(x => `${x[0]} ${x[1]}個`).join('、'));
  if (rows[0][0] === 'あなた') { await kenta('angry', 'お前が一番だと…！？ モテ王の称号をくれてやる、ちくしょう！'); S.rv.best.choco = (S.rv.best.choco || 0) + 1; }
  UI.hide();
}

// =====================================================================
//  ライバル手帳
// =====================================================================
function rivalView() {
  return new Promise(res => {
    const met = metRivals();
    const rows = met.length ? met.map(r => {
      const R = RIVALS[r], [w, l] = S.rv.rec[r];
      const tg = Object.entries(S.rv.aff[r]).filter(([id, v]) => v >= 15 && !takenBy(id)).sort((a, b) => b[1] - a[1]).slice(0, 3)
        .map(([id, v]) => `${HEROES[id].short} <span style="color:#ff9aa8">${threatHearts(v)}</span>`).join('　') || '（まだ様子見）';
      const gf = Object.entries(S.rv.taken).filter(([, x]) => x === r).map(([id]) => HEROES[id].short);
      const diff = myPow(r) - rpow(r);
      return `<div class="note-card"><canvas data-id="${r}" width="96" height="96"></canvas><div><div class="nm">${R.name}　<span style="font-size:15px">${R.title}</span></div>` +
        `<div class="st">対戦成績 ${w}勝${l}敗　得意：${R.duelName}</div><div class="ds">${R.desc}<br>実力：${R.stats.map(k => STAT_NAME[k]).join('・')}で ${diff >= 30 ? '<span style="color:#a8ffb0">あなたが上</span>' : diff <= -30 ? '<span style="color:#ffb0a0">あいつが上</span>' : '互角'}<br>狙っている子：${tg}${gf.length ? `<br><span class="warn">付き合っている：${gf.join('・')}</span>` : ''}</div></div></div>`;
    }).join('') : '<div style="text-align:center;opacity:.6">まだライバルはいない。</div>';
    const b = S.rv.best;
    const ach = `<div style="text-align:center;margin:6px 0 4px;color:#ffe0a0">最高テスト順位 ${b.test ? b.test + '位' : '―'}　ミスター星見ヶ丘 ${b.mr || 0}回　モテ王 ${b.choco || 0}回</div>`;
    const ov = UI.overlay(`<div class="panel sheet"><h2>ライバル</h2>${ach}${rows}<div class="closebar"><button>とじる</button></div></div>`);
    ov.onclick = e => e.stopPropagation();
    ov.querySelectorAll('canvas[data-id]').forEach(cv => cv.getContext('2d').drawImage(Art.face(RIVALS[cv.dataset.id].look, 'normal'), 0, 0));
    const bt = ov.querySelector('.closebar button'); bt.focus();
    bt.onclick = () => { Sound.select(); UI.closeOverlay(); res(); };
  });
}

// 卒業式：ライバルとの決着
async function rivalGraduation() {
  const met = metRivals();
  if (!met.length) return;
  const r = met.sort((a, b) => (S.rv.rec[b][0] + S.rv.rec[b][1]) - (S.rv.rec[a][0] + S.rv.rec[a][1]))[0];
  const [w, l] = S.rv.rec[r];
  await UI.goto('school', { season: 'spring' });
  await rtalk(r, w >= l ? 'smile' : 'happy', w >= l ? RIVALS[r].respect : RIVALS[r].gloat);
  UI.hide();
}
function rivalSummary() {
  return metRivals().map(r => {
    const [w, l] = S.rv.rec[r], gf = Object.entries(S.rv.taken).filter(([, x]) => x === r).map(([id]) => HEROES[id].short);
    return `<div>${RIVALS[r].short}　${w}勝${l}敗${gf.length ? `　<span style="color:#ffc0d0">♥${gf.join('・')}</span>` : ''}</div>`;
  }).join('');
}
