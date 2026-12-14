'use strict';
// =====================================================================
//  ヤンキー：隣町の黒鉄工業との喧嘩（タイマン）
//   ・健太がカツアゲされる → 助けに入る（はじまり）
//   ・帰り道、ヒロインがからまれる → 戦う／逃げる／説得する／見て見ぬふり
//   ・子分を2回倒すと、番長から果たし状 → 河原でタイマン
// =====================================================================

const YANKEES = {
  tetsu: {
    id: 'tetsu', name: '金田 テツ', short: 'テツ', call: '{sei}', title: '黒鉄工業の一年',
    look: { id: 'tetsu', male: true, gakuran: true, hair: '#e8c040', eye: '#6a4a2a', style: 'short', sideLen: 122, bangs: 'spiky', acc: 'none', ribbon: '#2a2a2a', casual: '#3a3a3a' },
    hp: 60, atk: 9, windup: 820, block: 0.25, feint: 0, stagger: 950, combo: 0, rest: [700, 1500], body: '#2a2a32', hairC: '#e8c040',
  },
  masa: {
    id: 'masa', name: '赤井 マサ', short: 'マサ', call: '{sei}', title: '黒鉄工業の二年',
    look: { id: 'masa', male: true, gakuran: true, hair: '#c04a30', eye: '#4a2a2a', style: 'short', sideLen: 122, bangs: 'swept', acc: 'none', ribbon: '#2a2a2a', casual: '#5a2a2a' },
    hp: 85, atk: 11, windup: 680, block: 0.35, feint: 0.12, stagger: 780, combo: 0.15, rest: [600, 1300], body: '#2a2a32', hairC: '#c04a30',
  },
  onizuka: {
    id: 'onizuka', name: '鬼塚 剛', short: '鬼塚', call: '{sei}', title: '黒鉄工業の番長',
    look: { id: 'onizuka', male: true, gakuran: true, hair: '#1a1418', eye: '#8a2a20', style: 'short', sideLen: 122, bangs: 'spiky', acc: 'bandage', ribbon: '#1a1a1a', casual: '#1a1a1a' },
    hp: 150, atk: 17, windup: 470, block: 0.45, feint: 0.3, stagger: 620, combo: 0.35, rest: [450, 1100], body: '#14141a', hairC: '#1a1418',
  },
};
Object.keys(YANKEES).forEach(id => { CHARS[id] = YANKEES[id]; });

function fixYankee(st) { st.yk = Object.assign({ stage: 0, wins: 0, losses: 0, cool: -99, boss: 0, rematch: -99, title: false }, st.yk || {}); return st; }
const yk = (id, expr, text) => talk(id, expr, text, 'uniform');
const fightPower = () => 7 + Math.min(16, S.st.sport / 50) + Math.min(4, S.st.guts / 200);

// ---------- ケンカ（ミニゲーム） ----------
// 戻り値：{ win, hp }
function fightGame(foeId, opt = {}) {
  const F = YANKEES[foeId];
  if (window.SKIP_MINIGAMES) {
    const p = clamp(0.3 + (S ? (S.st.sport + S.st.guts) / 2200 : 0.2) - F.hp / 700 + (opt.ally ? 0.15 : 0), 0.1, 0.9);
    const win = Math.random() < p; return Promise.resolve({ win, hp: win ? 40 : 0 });
  }
  return new Promise(resolve => {
    const c = UI.ctx, GROUND = 196;
    const atk = opt.power || (S ? fightPower() : 12);
    const def = S ? Math.min(0.45, S.st.guts / 1500) : 0.15;
    const me = { hp: 100, max: 100, x: 140, pose: 'idle', poseT: 0, dodgeT: -9999, punchT: -9999, flash: 0, stun: 0 };
    const foe = { hp: F.hp, max: F.hp, x: 262, state: 'ready', t: 0, dur: 0, pose: 'idle', flash: 0, feint: false };
    const ally = opt.ally ? { name: opt.ally, next: 3500 } : null;
    if (window.__fightDebug) window.__fightDebug = { me, foe, F };
    let phase = 'ready', t0 = performance.now(), pops = [], shake = 0;
    const pop = (text, x, col = '#fff7a0') => pops.push({ text, x, y: 96 - pops.filter(p => performance.now() - p.t < 400 && p.x === x).length * 14, t: performance.now(), col });
    const now0 = () => performance.now();
    function setFoe(state, dur) { foe.state = state; foe.t = now0(); foe.dur = dur; }
    function hitFoe(d, label, col) {
      foe.hp = Math.max(0, foe.hp - d); foe.flash = 8; shake = 4; pop(`${label} ${Math.round(d)}`, foe.x, col); Sound.blip();
    }
    function punch() {
      const now = now0();
      if (phase !== 'run' || now - me.punchT < 300 || now < me.stun) return;
      const spam = now - me.punchT < 650; // 連打は読まれる
      me.punchT = now; me.pose = 'punch'; me.poseT = now;
      const blocked = () => { foe.pose = 'guard'; foe.hp = Math.max(0, foe.hp - 1); me.stun = now + 500; pop('はじかれた！', foe.x, '#a0c0ff'); Sound.down(); };
      const d = atk * (0.85 + Math.random() * 0.3);
      if (foe.state === 'stagger') { if (!foe.chance) { foe.chance = true; hitFoe(d * 2, 'チャンス！', '#ffe060'); } else hitFoe(d * 1.2, '追い打ち', '#fff'); }
      else if (foe.state === 'windup' && !spam && now - foe.t > foe.dur * 0.6) { hitFoe(d * 1.5, 'カウンター！', '#ff9a60'); setFoe('flinch', 450); }
      else if (foe.state === 'windup') blocked();
      else if (foe.state === 'flinch') hitFoe(d * 0.8, 'ヒット', '#fff');
      else if (Math.random() < F.block + (spam ? 0.45 : 0)) blocked();
      else hitFoe(d * 0.45, 'ヒット', '#fff');
    }
    function dodge() {
      const now = now0();
      if (phase !== 'run' || now - me.dodgeT < 650 || now < me.stun) return;
      me.dodgeT = now; me.pose = 'dodge'; me.poseT = now; Sound.blip();
    }
    const off = MG.pointer(() => { }, (x) => { if (x < 200) dodge(); else punch(); });
    const key = e => {
      if (['x', 'X', 'ArrowLeft', 'ArrowDown', 'Shift'].includes(e.key)) { e.preventDefault(); dodge(); }
      else if (['z', 'Z', 'ArrowRight', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); if (!e.repeat) punch(); }
    };
    addEventListener('keydown', key);

    // ---- 描画 ----
    function person(x, face, col, pose, flash, t) {
      const u = 3, bob = pose === 'idle' ? Math.round(Math.sin(t / 180) * 1) : 0;
      let ox = 0, oy = bob;
      if (pose === 'dodge') { ox = -face * 18; oy = 6; }
      if (pose === 'hurt') ox = -face * 6;
      if (pose === 'down') { c.save(); c.translate(x, GROUND - 6); c.fillStyle = col.body; c.fillRect(-30, -10, 54, 14); c.fillStyle = '#f4d2b4'; c.fillRect(face > 0 ? -44 : 24, -14, 18, 16); c.fillStyle = col.hair; c.fillRect(face > 0 ? -46 : 26, -16, 20, 7); c.restore(); return; }
      const X = x + ox, Y = GROUND + oy;
      const R = (col2, a, b, w, h) => { c.fillStyle = flash > 0 ? '#ffffff' : col2; c.fillRect(X + (face > 0 ? a : -a - w) * u, Y - b * u, w * u, h * u); };
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X - 14, GROUND + 2, 28, 4);
      // 脚
      R(col.legs, -3, 8, 2, 8); R(col.legs, 1, 8, 2, 8); R('#1a1a1a', -4, 0.7, 3, 1); R('#1a1a1a', 1, 0.7, 3, 1);
      // 胴
      R(col.body, -4, 17, 8, 9); R(col.tie || col.body, -0.5, 17, 1, 5);
      // 頭
      R('#f4d2b4', -3, 24, 6, 6); R(col.hair, -3.5, 25.5, 7, 2.5); R(col.hair, -3.5, 24, 1.5, 3);
      if (col.spiky) { R(col.hair, -3, 27, 1.5, 1.5); R(col.hair, -0.5, 27.5, 1.5, 2); R(col.hair, 2, 27, 1.5, 1.5); }
      R('#222', 1.5, 22, 1, 1);
      if (col.bandage) R('#f2d2ac', 1.6, 20.6, 1.4, 0.8);
      // 腕
      if (pose === 'punch') { R(col.body, 3, 16, 8, 2.5); R('#f4d2b4', 11, 16.3, 2.5, 2.5); }
      else if (pose === 'windup') { R(col.body, -7, 16, 4, 2.5); R('#f4d2b4', -9, 16.5, 2.5, 2.5); c.fillStyle = '#ff4040'; c.font = '16px DotGothic16, sans-serif'; c.textAlign = 'center'; c.fillText('！', X, Y - 98); }
      else if (pose === 'guard') { R(col.body, 3, 20, 2.5, 5); R('#f4d2b4', 3, 23, 2.5, 2.5); }
      else { R(col.body, 3, 15, 3, 2.5); R('#f4d2b4', 5, 18, 2.5, 2.5); }
    }
    function bar(x, w, v, max, name, right) {
      c.fillStyle = '#20102a'; c.fillRect(x, 10, w, 12);
      const r = Math.max(0, v / max), col = r > 0.5 ? '#7ee07e' : r > 0.25 ? '#f0d040' : '#f05050';
      c.fillStyle = col; c.fillRect(right ? x + 1 + (w - 2) * (1 - r) : x + 1, 11, (w - 2) * r, 10);
      MG.txt(c, name, right ? x + w - 2 : x + 2, 34, '#fff', 12, right ? 'right' : 'left');
    }
    function draw(now) {
      const sx = shake > 0 ? (Math.random() - 0.5) * shake : 0; if (shake > 0) shake -= 0.5;
      c.save(); c.translate(sx, 0);
      Art.drawBg(c, 'riverbank');
      const meCol = { body: '#2a3a6a', legs: '#2a2a3a', hair: '#3a2a20', tie: '#c83a4a' };
      const foeCol = { body: F.body, legs: '#1a1a22', hair: F.hairC, spiky: F.look.bangs === 'spiky', bandage: F.look.acc === 'bandage', tie: F.body };
      if (ally && now - (ally.shown || 0) < 400) MG.txt(c, `${ally.name}の一撃！`, 200, 70, '#a0ffd0', 14);
      person(foe.x, -1, foeCol, phase === 'end' && foe.hp <= 0 ? 'down' : foe.pose, foe.flash, now); if (foe.flash > 0) foe.flash--;
      person(me.x, 1, meCol, phase === 'end' && me.hp <= 0 ? 'down' : me.pose, me.flash, now); if (me.flash > 0) me.flash--;
      c.restore();
      bar(10, 160, me.hp, me.max, S ? S.mei : 'あなた', false);
      bar(230, 160, foe.hp, foe.max, F.name, true);
      MG.txt(c, 'VS', 200, 22, '#ffe060', 14);
      pops = pops.filter(p => now - p.t < 700);
      pops.forEach(p => MG.txt(c, p.text, p.x, p.y - (now - p.t) / 25, p.col, 13));
      // ボタン
      if (phase === 'run') {
        c.fillStyle = 'rgba(20,20,40,.55)'; c.fillRect(6, 208, 120, 22); c.fillRect(274, 208, 120, 22);
        MG.txt(c, '← よける（X）', 66, 224, now - me.dodgeT < 650 ? '#888' : '#a0e0ff', 12);
        MG.txt(c, 'パンチ（Z）→', 334, 224, now < me.stun ? '#888' : '#ffd0a0', 12);
        if (now < me.stun) MG.txt(c, '体勢がくずれた！', me.x, 120, '#c0c0ff', 12);
      }
      if (phase === 'ready') {
        c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(40, 60, 320, 104);
        MG.txt(c, 'タイマン勝負！', 200, 84, '#ffe060', 18);
        MG.txt(c, '相手が「！」で構えたら よける（左クリック / X）', 200, 106, '#fff', 12);
        MG.txt(c, 'かわした直後のパンチは大ダメージ！', 200, 124, '#fff', 12);
        MG.txt(c, '打ちこむ直前に殴ればカウンター。連打ははじかれる', 200, 142, '#ffd0a0', 12);
        const n = 3 - Math.floor((now - t0) / 900); MG.txt(c, n > 0 ? String(n) : 'ファイト！', 200, 158, '#fff7a0', 12);
      }
      if (phase === 'end') MG.txt(c, foe.hp <= 0 ? '勝った！' : me.hp <= 0 ? '…やられた' : (me.hp / me.max >= foe.hp / foe.max ? '判定勝ち！' : '判定負け…'), 200, 110, '#ffe060', 24);
    }
    function loop() {
      const now = performance.now();
      if (phase === 'ready' && now - t0 > 2800) { phase = 'run'; t0 = now; setFoe('idle', rnd(F.rest[0], F.rest[1])); }
      if (phase === 'run') {
        // 自分のポーズを戻す
        if (me.pose !== 'idle' && now - me.poseT > (me.pose === 'dodge' ? 380 : 180)) me.pose = 'idle';
        if (foe.pose === 'guard' && foe.state === 'idle' && now - foe.t > 250) foe.pose = 'idle';
        const el = now - foe.t;
        if (foe.state === 'idle' && el > foe.dur) { setFoe('windup', F.windup * (0.85 + Math.random() * 0.3)); foe.pose = 'windup'; foe.feint = Math.random() < F.feint; }
        else if (foe.state === 'windup' && foe.feint && el > foe.dur * 0.6) { foe.pose = 'idle'; setFoe('idle', 250); pop('フェイント！', foe.x, '#c0a0ff'); }
        else if (foe.state === 'windup' && el > foe.dur) {
          foe.pose = 'punch';
          if (now - me.dodgeT < 380) { pop('かわした！', me.x, '#a0e0ff'); setFoe('stagger', F.stagger); foe.chance = false; Sound.select(); }
          else { const d = F.atk * (1 - def) * (0.85 + Math.random() * 0.3); me.hp = Math.max(0, me.hp - d); me.pose = 'hurt'; me.poseT = now; me.flash = 6; shake = 6; pop(`-${Math.round(d)}`, me.x, '#ff8080'); Sound.down(); setFoe('recover', 350); }
        }
        else if (foe.state === 'stagger' && el > foe.dur) { foe.pose = 'idle'; setFoe('idle', rnd(F.rest[0], F.rest[1])); }
        else if ((foe.state === 'recover' || foe.state === 'flinch') && el > foe.dur) { foe.pose = 'idle'; setFoe('idle', Math.random() < F.combo ? 160 : rnd(F.rest[0], F.rest[1])); }
        if (foe.state === 'stagger') foe.pose = 'hurt';
        if (ally && now - t0 > ally.next) { ally.next += 4000; ally.shown = now; hitFoe(8, ally.name, '#a0ffd0'); }
        if (foe.hp <= 0 || me.hp <= 0 || now - t0 > 45000) { phase = 'end'; t0 = now; }
      }
      draw(now);
      if (phase === 'end' && now - t0 > 2000) {
        off(); removeEventListener('keydown', key); MG.end();
        const win = foe.hp <= 0 || (me.hp > 0 && me.hp / me.max >= foe.hp / foe.max);
        resolve({ win, hp: Math.round(me.hp) }); return;
      }
      requestAnimationFrame(loop);
    }
    MG.start(); requestAnimationFrame(loop);
  });
}

// ---------- ヒロインの反応 ----------
const YK_HERO = {
  yuzuki: { scared: '…や、やめてください。離して…！', win: '{call}…けが、してない？ …ばか。でも、ありがとう。すごく、かっこよかった', lose: '{call}！ しっかりして…！ …もう、無茶しないで。わたし、心臓止まるかと思った' },
  chinatsu: { scared: 'はぁ？ 誰があんたらなんかと遊ぶかっての！', win: 'やるじゃん、{call}！ …へへ、ちょっと惚れなおしたかも', lose: 'ばか！ 一人で突っこんでくやつがあるか！ …ほら、肩貸すから' },
  mio: { scared: '…どいて。…通して', win: '…驚いた。あなた、物語の主人公みたいね。…ありがとう', lose: '…ハンカチ、使って。…守ろうとしてくれたこと、忘れない' },
  reika: { scared: '無礼者！ わたくしを誰だと思っていますの！', win: '…ま、まあ。わたくしの護衛としては、合格ですわね。…ありがとう', lose: 'しっかりなさい！ …わたくしのために、こんな…。…ばか' },
  hiyori: { scared: 'せ、先輩…。宇宙人より、怖いです…', win: '先輩…ヒーローみたいでした。ひより、一生忘れません', lose: '先輩、先輩っ！ …うう、ひよりのせいで…。絆創膏、持ってます…' },
  rin: { scared: '…下がっていろ、{sei}。私がやる', win: '…ふっ。背中を預けられる相手がいるというのは、悪くないな', lose: '…立てるか。…次は、私と稽古をしよう。お前を、二度とこんな目にあわせない' },
  koharu: { scared: 'あ、あの…困ります…。は、離してください…', win: '{call}…こわかったよぉ…。…守ってくれて、ありがとう', lose: '{call}、動かないで。…すぐ手当てするからね。…ありがとう、守ってくれて' },
  airi: { scared: 'ちょっと、アイドルに気安く触んないでくれる？', win: '…なにそれ、ずるい。…今の{call}、ステージのどのアイドルよりかっこよかった', lose: '…ばか。顔に傷つけたら、承知しないんだから。…ほら、じっとして' },
};
const YK_LINES = {
  harass: ['よう、ねえちゃん。そんなやつほっといて、オレらと遊ぼうぜ', 'へへっ、かわいいじゃん。ちょっとツラ貸してくんない？', 'おい、そこの星見ヶ丘。いい子連れてんじゃねーか'],
  win: ['お、覚えてやがれ！', 'くそっ…今日のところは勘弁してやらぁ！', 'ちっ…鬼塚さんに言いつけてやる！'],
  lose: ['へっ、口ほどにもねえ。行こうぜ', 'ダッセ。…まあ、度胸だけはほめてやるよ'],
};

// 帰り道にからまれる相手を選ぶ
function harassTarget() {
  if (S.lover && !takenBy(S.lover)) return S.lover;
  const c = metIds().filter(id => !takenBy(id) && S.h[id].aff >= 25);
  return c.length ? c.sort((a, b) => S.h[b].aff - S.h[a].aff)[0] : null;
}
function heroGain(id, v, memo) {
  if (isLover(id)) { addBond(v); if (memo && v > 0) addMemory(memo); }
  else addAff(id, v);
}

// ---------- 毎週のチェック ----------
async function yankeeWeek(d) {
  const Y = S.yk;
  if (Y.boss === 2) return;
  if (Y.stage === 0 && S.week >= 10) return yankeeIntro();
  if (Y.stage === 0) return;
  if (Y.wins >= 2 && (Y.boss === 0 || (Y.boss === 3 && S.week - Y.rematch >= 8))) return bossLetter();
  if (S.week - Y.cool >= 9 && Math.random() < 0.13) {
    const id = harassTarget();
    if (id) return harassEvent(id);
  }
}

// はじまり：健太がカツアゲされている
async function yankeeIntro() {
  S.yk.stage = 1; S.yk.cool = S.week;
  await UI.goto('street', { time: 'evening' });
  await nar('放課後。路地裏から、聞きおぼえのある情けない声がした。');
  UI.show('tetsu', 'angry');
  await yk('tetsu', 'angry', 'おう、星見ヶ丘のボンボン。ちょっと財布、貸してくんねーかなぁ？');
  await kenta('surprise', 'ひぃっ…！ お、{mei}！ 助けてくれぇ！');
  await nar('黒い長ランに、金髪。…となり町の、黒鉄工業の生徒だ。');
  UI.hideMsg();
  const k = await UI.choose([
    { label: '「やめろ！」と割って入る', sub: 'ケンカになる', value: 'fight' },
    { label: '「先生、こっちです！」と大声を出す', value: 'bluff' },
    { label: '自分の財布を差し出す（-3,000円）', value: 'pay', disabled: S.money < 3000 },
  ], { title: 'どうする？' });
  if (k === 'fight') {
    await yk('tetsu', 'angry', 'あぁ？ なんだテメェ。…上等だ、かかってこいよ！');
    UI.hide();
    const r = await fightGame('tetsu');
    await UI.goto('street', { time: 'evening' });
    if (r.win) {
      S.yk.wins++;
      await yk('tetsu', 'surprise', pick(YK_LINES.win));
      UI.hide(); await nar('金髪は、捨てゼリフを残して逃げていった。');
      await kenta('happy', 'す、すげえ…！ {mei}、お前ってそんなに強かったのかよ！ 一生ついていきます！');
      S.stress = clamp(S.stress - 6, 0, 100);
    } else {
      S.yk.losses++; S.money = Math.max(0, S.money - 2000);
      await yk('tetsu', 'smile', pick(YK_LINES.lose));
      UI.hide(); await nar('…財布から2,000円抜かれた。体じゅうが痛い。');
      await kenta('sad', 'わ、悪い、{mei}…。俺のせいで…。…でもお前、かっこよかったぜ');
      S.stress = clamp(S.stress + 8, 0, 100);
    }
  } else if (k === 'bluff') {
    if (Math.random() < 0.45 + S.st.guts / 1500) {
      await yk('tetsu', 'surprise', 'げっ、センコーかよ！ …ちっ、覚えてろ！');
      UI.hide(); await nar('金髪は、あわてて逃げていった。…はったりが通じた。');
      await kenta('happy', '{mei}、ナイス機転！ 助かったぜ…');
    } else {
      await yk('tetsu', 'smile', '…先生ぇ？ どこにいんだよ。なめてんのか？');
      UI.hide(); await nar('通じなかった。…結局、二人まとめて小突かれて、健太の財布が空になった。');
      S.stress = clamp(S.stress + 5, 0, 100);
    }
  } else {
    S.money -= 3000;
    await yk('tetsu', 'happy', 'へへっ、話がわかるじゃねーか。じゃあな');
    UI.hide(); await kenta('sad', '…わりぃ、{mei}。この借りは、いつか返す…');
  }
  await kenta('normal', '…あいつら、黒鉄工業のやつらだ。番長の鬼塚ってのが、とんでもなく強いらしい。…気をつけろよ');
  UI.hide();
}

// 帰り道、ヒロインがからまれる
async function harassEvent(id) {
  const H = HEROES[id], foe = S.yk.wins >= 1 && Math.random() < 0.55 ? 'masa' : 'tetsu', F = YANKEES[foe];
  S.yk.cool = S.week;
  await UI.goto('street', { time: 'evening' });
  UI.show(id, 'smile', 'uniform');
  await nar(`${H.short}と、並んで帰っていたときだった。`);
  UI.show(foe, 'smile');
  await yk(foe, 'smile', pick(YK_LINES.harass));
  UI.show(id, id === 'rin' ? 'angry' : 'surprise');
  await talk(id, id === 'rin' || id === 'reika' || id === 'chinatsu' || id === 'airi' ? 'angry' : 'sad', YK_HERO[id].scared);
  UI.hideMsg();
  const k = await UI.choose([
    { label: `「${H.short}に手を出すな」`, sub: id === 'rin' ? '凛と一緒に戦う' : 'ケンカになる', value: 'fight' },
    { label: `${H.short}の手を引いて逃げる`, value: 'run' },
    { label: '「…話をしよう」と説得する', value: 'talk' },
    { label: '見て見ぬふりをする', value: 'ignore' },
  ], { title: `${F.short}が、${H.short}の腕をつかもうとしている…` });
  let fight = k === 'fight';
  if (k === 'run') {
    if (Math.random() < clamp(0.3 + S.st.sport / 900, 0.3, 0.9)) {
      UI.hide(); await nar(`${H.short}の手をつかんで、全力で走った。…角を三つ曲がって、ようやく足を止める。`);
      UI.show(id, 'blush'); await talk(id, 'blush', 'はぁ、はぁ…。…あの、{call}。…手、まだつないでる…');
      heroGain(id, 4, '手をつないで逃げた帰り道');
    } else {
      UI.hide(); await nar('…回りこまれた！ 逃げきれない。');
      await yk(foe, 'angry', '逃げんなよ。…ナメてんのか、コラ'); fight = true;
    }
  } else if (k === 'talk') {
    if (Math.random() < clamp(0.2 + (S.st.guts + S.st.trivia) / 1600, 0.2, 0.85)) {
      await nar('相手の目をまっすぐ見て、落ち着いて話した。');
      await yk(foe, 'normal', '……けっ。しらけたわ。行こうぜ');
      UI.hide(); UI.show(id, 'smile');
      await talk(id, 'smile', pick(['…すごいね。全然、動じてなかった', '…ありがとう。落ち着いてて、頼もしかった']));
      heroGain(id, 4, '守ってくれた帰り道');
    } else {
      await yk(foe, 'angry', '説教かよ。…ムカつくな、お前'); fight = true;
    }
  } else if (k === 'ignore') {
    UI.hide(); await nar(`…目をそらした。${H.short}は、自分で腕をふりほどいて走っていった。`);
    UI.show(id, 'sad'); await talk(id, 'sad', '……最低。…助けて、くれなかったね');
    heroGain(id, -10); UI.hide(); return;
  }
  if (fight) {
    UI.hide();
    const r = await fightGame(foe, id === 'rin' ? { ally: '凛' } : {});
    await UI.goto('street', { time: 'evening' });
    if (r.win) {
      S.yk.wins++;
      UI.show(foe, 'surprise'); await yk(foe, 'surprise', pick(YK_LINES.win));
      UI.show(id, 'blush'); await talk(id, 'blush', YK_HERO[id].win);
      UI.hearts(10); heroGain(id, 8, '守ってくれた帰り道');
      metIds().filter(x => x !== id && S.h[x].aff >= 20 && Math.random() < 0.4).forEach(x => addAff(x, 2));
    } else {
      S.yk.losses++;
      UI.show(foe, 'smile'); await yk(foe, 'smile', pick(YK_LINES.lose));
      UI.hide(); await nar('…地面に転がされた。二人は、笑いながら去っていった。');
      UI.show(id, 'sad'); await talk(id, 'sad', YK_HERO[id].lose);
      heroGain(id, 3, 'あなたが手当てしてくれた日');
      S.stress = clamp(S.stress + 10, 0, 100);
    }
  }
  UI.hide();
}

// 果たし状 → 河原でタイマン
async function bossLetter() {
  const Y = S.yk;
  await UI.goto('hallway', {});
  await nar('朝。下駄箱を開けると、筆で書かれた封筒が入っていた。');
  await nar('「果たし状。今日の放課後、河原で待つ。来なけりゃ、星見ヶ丘の連中がどうなっても知らねえぞ。――黒鉄工業　鬼塚剛」');
  await kenta('surprise', 'お、鬼塚って…黒鉄の番長じゃねえか！ {mei}、お前、何やらかしたんだよ！');
  UI.hideMsg();
  const k = await UI.choose([
    { label: '一人で行く', value: 'solo' }, { label: '健太を連れて行く', sub: '…役に立つかは不明', value: 'kenta' }, { label: '行かない', value: 'no' },
  ], { title: '放課後、河原へ…' });
  if (k === 'no') {
    Y.boss = 3; Y.rematch = S.week; Y.wins = 1;
    await kenta('normal', '…まあ、それが賢いかもな。でも、あいつらまた来るぞ…');
    UI.hide(); return;
  }
  await UI.goto('riverbank', {});
  await nar('夕暮れの河原。鉄橋の下に、黒い長ランの男が一人、立っていた。');
  UI.show('onizuka', 'normal');
  await yk('onizuka', 'normal', '…来たか。テツとマサをのしたのは、お前だな');
  await yk('onizuka', 'smile', 'オレは鬼塚。黒鉄の頭をはってる。…うちのモンがやられて黙ってたら、示しがつかねえ');
  await yk('onizuka', 'angry', '武器はなし、一対一だ。…男なら、拳で語れ');
  if (k === 'kenta') { await kenta('surprise', 'お、俺も助太刀するぜ…！ ひ、ひざが笑ってるけどな！'); }
  UI.hide();
  const r = await fightGame('onizuka', k === 'kenta' ? { ally: '健太' } : {});
  await UI.goto('riverbank', {});
  if (r.win) {
    Y.boss = 2; Y.title = true;
    UI.show('onizuka', 'smile');
    await yk('onizuka', 'smile', '……へっ。オレの負けだ。…いい拳してるじゃねえか');
    await yk('onizuka', 'normal', '約束する。黒鉄のモンは、もう星見ヶ丘には手を出させねえ。…番長の名にかけてな');
    await yk('onizuka', 'happy', 'また、いつか拳で語ろうぜ。…今度は、ダチとしてな');
    UI.hide();
    await nar('「黒鉄工業の番長に勝ったらしい」…その噂は、次の日には学校中に広まっていた。');
    metIds().filter(id => !takenBy(id)).forEach(id => addAff(id, 3));
    UI.toast('称号「星見ヶ丘の守護者」を手に入れた');
    if (k === 'kenta') await kenta('happy', '{mei}…！ お前は、俺のヒーローだ！ 一生ついていきます、アニキ！');
  } else {
    Y.boss = 3; Y.rematch = S.week; Y.losses++;
    UI.show('onizuka', 'normal');
    await yk('onizuka', 'normal', '…まだまだだな。だが、逃げずに来たことだけは認めてやる');
    await yk('onizuka', 'smile', '鍛えなおして、出直してこい。…待っててやるよ');
    UI.hide(); await nar('…夕焼けの河原に、大の字になって寝転んだ。空が、やけに高かった。');
    S.stress = clamp(S.stress + 10, 0, 100);
  }
  UI.hide();
}

// 卒業式の日
async function yankeeGraduation() {
  if (!S.yk || S.yk.boss !== 2) return;
  await UI.goto('school', { season: 'spring' });
  UI.show('onizuka', 'smile');
  await yk('onizuka', 'smile', 'よう。…卒業おめでとさん。花でも持ってくりゃよかったか？');
  await yk('onizuka', 'happy', 'お前とのタイマン、一生忘れねえよ。…元気でな、{sei}');
  UI.hide();
}
