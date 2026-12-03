import { G, save, wait, clamp } from './core.js';
import { SKINS, HAIRC, makeHuman } from './actors.js';
import { W, LOC } from './world.js';
import { Stage } from './stage.js';
import { say, choose, fade, addEvidence, award, info, toast, sheet, $ } from './ui.js';
import { sfx } from './audio.js';
import { cctv, phone, terminal, board } from './minigames.js';
import { startRaid, raidDrill } from './raid.js';
import { Tutor, howto, HOW } from './tutorial.js';
import { Rooms } from './rooms.js';
import { Q, chapterCard, chapterEnd } from './quest.js';
import { Clue, Art } from './clues.js';
import { Inv } from './weapons.js';
import { flyIn } from './flight.js';
import { Berlin, SPOTS } from './berlin.js';
import { HAIRC_ALL as HAIRC_X } from './actors.js';

// ---------- Cast ----------
const L = {
  harper: { skin: SKINS[2], hair: '#8d8a84', hairStyle: 'short', coat: '#6a4a32', shirt: '#e4dcc8', tie: '#27425f', pants: '#3e3528', height: 1.03 },
  chief: { skin: SKINS[3], hair: '#55504a', hairStyle: 'bob', coat: '#2f3d52', tie: '#7d2820', female: true },
  manager: { skin: SKINS[0], hair: '#8d8a84', hairStyle: 'bald', coat: '#3f4656', tie: '#7d2820', pants: '#2f3440' },
  mabel: { skin: SKINS[0], hair: '#b5763a', hairStyle: 'pony', coat: '#b9402f', shirt: '#f0e8d8', tie: '#f0e8d8', female: true },
  amy: { skin: SKINS[1], hair: '#6d5a44', hairStyle: 'pony', coat: '#d9558a', shirt: '#f6e7a8', tie: '#f6e7a8', female: true, height: .8, pants: '#3f6f9e' },
  oakes: { skin: SKINS[0], hair: HAIRC[3], hairStyle: 'short', coat: '#d6cfbd', shirt: '#c4d2d7', tie: '#27425f', pants: '#6b6452' },
  crane: { skin: SKINS[0], hair: HAIRC[1], hairStyle: 'bald', coat: '#c9a860', shirt: '#6f9c94', tie: '#d8782b', pants: '#4e3a2d', rosette: true, height: 1.05 },
  joey: { skin: SKINS[2], hair: HAIRC[0], hairStyle: 'afro', coat: '#3e6a64', shirt: '#d9c34f', tie: '#d9c34f', height: .94 },
  sal: { skin: SKINS[1], hair: '#1d1612', hairStyle: 'bald', coat: '#4f4a3a', shirt: '#b8ae96', tie: '#3f5f43', pants: '#33302a', height: 1.05 },
  marsh: { skin: SKINS[1], hair: '#6d5a44', hairStyle: 'bob', coat: '#d8d0bd', tie: '#27425f', female: true },
};
const N = { harper: 'ハーパー先輩', chief: 'ホロウェイ支局長', manager: 'ベイカー支店長', mabel: 'メイベル', amy: 'エイミー', oakes: 'オークス部長', crane: 'クレイン市議', joey: 'ジョーイ', sal: 'サル店長', marsh: 'マーシュ博士' };
export const PEOPLE = {
  chief: { name: 'ルース・ホロウェイ', role: 'FBIハーロウ支局長 / あなたの上司', note: '厳しいが部下を信じる。事件の指揮を執る。' },
  harper: { name: 'ウォルト・ハーパー', role: 'ベテラン捜査官 / あなたの教育係', note: '勤続22年。娘のケイティが長く入院している。' },
  manager: { name: 'トム・ベイカー', role: 'ハーロウ第一銀行 支店長', note: '強盗に遭った銀行の責任者。' },
  mabel: { name: 'メイベル', role: 'ルビーズ・ダイナーの店員', note: '強盗の逃走車を目撃した。' },
  marsh: { name: 'エレン・マーシュ博士', role: '暗号技術者', note: '軍の通信暗号「ケストレル」の設計者。金庫417の持ち主。' },
  amy: { name: 'エイミー・マーシュ', role: '博士の娘 / 12歳', note: '母の帰りを一人で待っている。' },
  oakes: { name: 'リチャード・オークス', role: 'メリディアン社 研究部長', note: '博士の上司。' },
  crane: { name: 'ゴードン・クレイン', role: 'ハーロウ市議会議員', note: '再選を目指す政治家。逃走車の持ち主。' },
  joey: { name: 'ジョーイ / PHANTOM-9', role: '17歳のハッカー', note: '大人に頼まれ、知らずに犯罪を手伝った。' },
  caruso: { name: 'ヴィンス・カルーソ', role: '前科者 / 雇われ強盗', note: '金庫417の扉に指紋を残した男。' },
  reznik: { name: 'アントン・レズニク', role: '通商代表を装う外国工作員', note: '一連の事件の黒幕。' },
};
const meet = (...ids) => { G.people = G.people || []; ids.forEach(i => { if (!G.people.includes(i)) G.people.push(i); }); };
const fact = t => { G.notes = G.notes || []; if (!G.notes.includes(t)) { G.notes.push(t); toast(`メモ: ${t}`, 'good', 6500); } };
// A short reasoning beat: what you know, one question, a reason why it matters
const you = () => G.char.name;
const SOLO_WRONG = ['(いや、違う。それでは説明がつかない)', '(…待て。証拠と合わない。もう一度考えよう)', '(これじゃ筋が通らない)'];
const WRONG = ['本当にそう思うか？ 証拠をもう一度思い出せ。', 'それだと説明がつかないことがある。', 'うーん、筋が通らないな。別の見方をしてみろ。'];
async function deduce(title, known, q, opts, ok, explain, solo = false) {
  const order = opts.map((_, i) => i).sort(() => Math.random() - .5);
  const body = async c => {
    const who = c || '';
    if (who) {
      await say(who, `整理するぞ。${known.join('。')}。`, { g: 'chin', shot: 'wide' });
      await say(who, `${q} …お前はどう思う？`, { g: 'open', shot: 'close' });
    } else {
      await say(you(), `(わかっていることは…${known.join('。')}。)`);
      await say(you(), `(${q})`);
    }
    let tries = 0;
    const left = order.slice();
    for (;;) {
      const i = await choose(left.map(k => ({ text: opts[k], tag: '推理' })));
      const k = left[i];
      if (k !== ok) left.splice(i, 1);
      if (who) await say(you(), opts[k], { g: 'open', shot: 'ots' });
      if (k === ok) { await say(who || you(), explain, { nod: true, g: 'point' }); award(tries ? 10 : 50, tries ? '推理' : '推理が一発で当たった'); break; }
      tries++; if (G.xp > 5) G.xp -= 5;
      await say(who || you(), who ? WRONG[tries % WRONG.length] : SOLO_WRONG[tries % SOLO_WRONG.length], { shake: true, g: 'shrug' });
    }
  };
  const R = Rooms.cur;
  if (R?.buddy && !solo) await talk(R.key, 'harper', body);
  else { await say('', `(${title}…考えをまとめよう)`); await body(''); }
}

// ---------- Actions the whole story is built from ----------
const go = async (k, label) => {
  await W.arrive(k, label || `E: ${LOC[k].name}のドアを開ける`);
  await W.openDoor(k);
  await Rooms.enter(k);
};
async function talk(kind, id, fn, opts = {}) {
  const R = Rooms.cur, npc = R?.npcs[id] || (id === 'harper' ? R?.buddy : null), P = W.debug.P1;
  if (R && npc) {
    // The conversation begins right where you are standing: no teleport, no fade
    const you = { x: P.x, z: P.z, yaw: Math.atan2(npc.x - P.x, npc.z - P.z) };
    const n = { x: npc.x, z: npc.z, pose: npc.pose === 'walk' ? npc.endPose : npc.pose, base: npc.base, act: null,
      yaw: npc.pose === 'sit' || npc.endPose === 'sit' ? npc.yaw : Math.atan2(P.x - npc.x, P.z - npc.z) };
    const at = { you, npc: n };
    const buddy = R.buddy;
    if (opts.third && buddy && buddy !== npc) at.third = { x: buddy.x, z: buddy.z, yaw: Math.atan2(npc.x - buddy.x, npc.z - buddy.z), base: 'fold' };
    W.leave(); Rooms.hide(true);
    Stage.open(kind, { [N[id]]: L[id] }, { ...opts, at, inRoom: true, extraTick: Rooms.tick, occluders: R.extras, third: at.third ? opts.third : null });
    await Stage.intro();
    await fn(N[id]);
    await wait(250);
    await fade(true); Stage.close(); Rooms.hide(false); W.enter(); await fade(false);
    return;
  }
  await fade(true); W.leave(); Rooms.hide(true);
  Stage.open(kind, { [N[id]]: L[id] }, opts);
  await fade(false);
  await Stage.intro();
  await fn(N[id]);
  await wait(200);
  await fade(true); Stage.close(); Rooms.hide(false); W.enter(); await fade(false);
}
const withHarper = o => ({ third: [N.harper, L.harper], ...o });
const stepGo = (k, why, extra = {}) => ({
  do: `${LOC[k].name}へ行く`, why,
  hint: '[F] で公用車に乗り、道路の黄色い矢印に沿って走ろう。車が遠ければ [V] で呼べる。',
  hint2: `${LOC[k].name}の前で [F] で降り、ドアまで歩いて [E] を押す。`,
  run: () => go(k), ...extra,
});
const stepOut = (why = '次の場所へ移動するため') => ({
  do: '建物の外に出る', why, hint: '入ってきたドアまで歩いて [E] を押そう。黄色い印がドアの場所だ。', run: () => Rooms.leave(),
});
const stepPC = (name, why, x, z, stand, face, fn) => ({
  do: name, why, hint: '光る輪の前まで歩き、[E] でパソコンを使う。', hint2: '画面の説明どおりに操作すれば大丈夫だ。困ったら [H] を押そう。',
  run: async () => { await Rooms.spot({ x, z, name: 'パソコン', label: 'E: パソコンを使う', stand, face, emote: 'type', dur: 1.1 }); await fn(); },
});
const PC_OFFICE = [5.5, 3.3, [4.45, 3.3], Math.PI / 2];

// ---------- Free investigation: leads in any order, search areas, catching lies ----------
// Spots in the current room that can be done in any order (some may need another first)
async function anyOrder(items) {
  items.forEach(it => it.setup?.());
  const done = [];
  for (;;) {
    const avail = items.filter(it => !done.includes(it) && (it.needs || []).every(k => done.some(d => d.key === k)));
    if (!avail.length) break;
    Q.sub(items.map(it => ({ do: it.do, done: done.includes(it), locked: !done.includes(it) && !avail.includes(it) })));
    const k = await W.anyOf(avail.map(it => ({ x: it.at.x, z: it.at.z, label: it.at.label, name: it.do })));
    const it = avail[k], a = it.at;
    if (a.stand) await W.walkTo(a.stand[0], a.stand[1], a.face);
    if (a.emote !== null) await W.emote(a.emote || 'reach', a.dur || .8);
    await it.run();
    done.push(it);
  }
  Q.sub(null);
}
const doorAt = (k, label) => ({ x: LOC[k].x, z: LOC[k].z, label: label || `${LOC[k].name}に入る`, name: LOC[k].name });
// Places around the city, visited in any order; the route only appears for the one you choose
async function cityLeads(leads, intro) {
  const done = [];
  const board = () => new Promise(r => {
    const s = sheet(`<div class="leads"><small>捜査ボード</small><h2>手掛かり</h2><p class="sub">${intro}<br>行き先を選ぶと道案内の矢印が出る。順番は自由。あとで <kbd>J</kbd> で開き直せる。</p>
      ${leads.map((l, i) => `<div class="lead ${done.includes(l) ? 'done' : ''}"><div><b>${l.title}</b><small>${l.why}</small></div>${done.includes(l) ? '<span>調査済み</span>' : `<button class="btn pri" data-i="${i}">ここへ向かう</button>`}</div>`).join('')}
      <button class="btn" id="lfree" style="width:100%">矢印なしで自分で向かう</button></div>`);
    s.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { s.close(); W.poiNav(leads[+b.dataset.i].at); sfx.tick(); r(); });
    s.querySelector('#lfree').onclick = () => { s.close(); W.poiNav(null); r(); };
  });
  for (;;) {
    const avail = leads.filter(l => !done.includes(l));
    if (!avail.length) break;
    Q.sub(leads.map(l => ({ do: l.title, done: done.includes(l), nav: true })));
    W.onLeads = () => board();
    await board();
    const k = await W.anyOf(avail.map(l => ({ ...l.at })));
    const l = avail[k];
    W.poiNav(null); W.onLeads = null;
    await l.run();
    done.push(l);
  }
  W.onLeads = null; Q.sub(null);
}
// A search area with no markers: glints you only notice up close, and people to ask
async function searchFor(o) {
  W.searchArea({ x: o.x, z: o.z, r: o.r, name: o.name, enter: o.enter });
  W.poiNav({ x: o.x, z: o.z, name: o.name });
  const props = [];
  const pts = o.items.map(it => {
    const p = W.walkSpot(o.x, o.z, o.r * .85);
    const q = { ...p, it, label: it.label, hidden: it.kind !== 'npc', plain: it.kind === 'npc', r: it.kind === 'npc' ? 2.6 : 2 };
    if (it.kind === 'npc') { const h = makeHuman(it.look); h.position.set(p.x, W.groundAt(p.x, p.z), p.z); h.rotation.y = Math.random() * 6.28; W.scene.add(h); props.push(h); q.h = h; }
    return q;
  });
  const left = pts.slice();
  while (left.length) {
    Q.sub(o.items.map(it => ({ do: it.do, done: !left.some(p => p.it === it) })));
    const k = await W.anyOf(left);
    const p = left.splice(k, 1)[0];
    if (p.h) p.h.rotation.y = Math.atan2(W.px() - p.x, W.pz() - p.z);
    await W.emote(p.it.kind === 'npc' ? 'badge' : 'crouch', .8);
    await p.it.run(p);
  }
  setTimeout(() => props.forEach(h => h.parent?.remove(h)), 4000);
  W.searchArea(null); Q.sub(null);
}
// Questioning: pick the statement that is a lie and confront it with the evidence that breaks it
async function interrogate(c, o) {
  let strikes = 0; W.lastIntg = o;
  for (;;) {
    const pick = await new Promise(done => {
      const s = sheet(`<div class="intg"><small>尋問 — 嘘を見抜く</small><h2>${o.who}の証言</h2>
        <p class="sub">どれかが嘘だ。<b>嘘だと思う証言</b>を選び、それを崩す<b>証拠</b>を突きつけよう。</p>
        <div class="cred">追及のチャンス ${[0, 1, 2].map(i => `<i class="${i < 3 - strikes ? '' : 'off'}"></i>`).join('')}</div>
        ${o.statements.map((st, i) => `<button class="stm" data-i="${i}">「${st.t}」</button>`).join('')}
        <h3>突きつける証拠</h3><p class="sub" id="ihint">まず上の証言を1つ選ぶ。</p><div class="evs">${G.evidence.map((e, i) => `<button data-e="${i}" disabled>${e}</button>`).join('')}</div>
        <button class="btn" id="ilisten" style="width:100%">もう一度、話を聞く</button></div>`, 'card intgC');
      let sel = -1;
      s.querySelectorAll('.stm').forEach(b => b.onclick = () => { sel = +b.dataset.i; s.querySelectorAll('.stm').forEach(x => x.classList.toggle('sel', x === b)); s.querySelectorAll('.evs button').forEach(x => x.disabled = false); s.querySelector('#ihint').textContent = 'この証言と矛盾する証拠はどれ？'; sfx.tick(); });
      s.querySelectorAll('.evs button').forEach(b => b.onclick = () => { s.close(); done({ st: sel, ev: G.evidence[+b.dataset.e] }); });
      s.querySelector('#ilisten').onclick = () => { s.close(); done(null); };
    });
    if (!pick) { for (const st of o.statements) await say(c, st.t, { g: 'open' }); continue; }
    const st = o.statements[pick.st];
    await say(you(), `「${st.t}」…本当ですか？ これを見てください。`, { g: 'point', shot: 'ots' });
    await say(you(), `(${pick.ev}を突きつける)`, { g: 'open' });
    if (st.ev.includes(pick.ev)) { award(strikes ? 30 : 70, strikes ? '嘘を見抜いた' : '一発で嘘を見抜いた'); G.stats.talk++; return st; }
    strikes++; if (G.xp > 5) G.xp -= 5;
    await say(c, o.wrong[(strikes - 1) % o.wrong.length], { g: 'shrug', shake: true });
    if (strikes >= 3) { await say(o.helper || you(), o.help, { g: 'chin' }); strikes = 0; }
  }
}
const KID = { skin: SKINS[1], hair: '#8a5a2b', hairStyle: 'short', coat: '#6b4a2f', shirt: '#d8d0ba', tie: '#6b4a2f', pants: '#3a3428', height: .86 };
const GUARDMAN = { skin: SKINS[3], hair: '#2a2420', hairStyle: 'short', coat: '#2f3a52', shirt: '#c9c4b2', tie: '#1d1a17', pants: '#2b2e3a', beard: 'mustache' };
const ATTENDANT = { skin: SKINS[2], hair: '#1d1612', hairStyle: 'slick', coat: '#8a3b2c', shirt: '#e8e2d2', tie: '#2a2620', pants: '#2a2926', outfit: 'vest' };

// ---------- The eight episodes ----------
export const PART2 = [];
// ---------- Part 2: East Berlin ----------
const L2 = {
  reed: { skin: SKINS[0], hair: HAIRC_X[4], hairStyle: 'bob', coat: '#5a5f52', shirt: '#e8e2d2', tie: '#27425f', female: true, outfit: 'trench' },
  klaus: { skin: SKINS[0], hair: '#8d8a84', hairStyle: 'short', coat: '#4a3a2c', shirt: '#c4bba4', tie: '#3a2a20', pants: '#3a3428', beard: 'beard', glasses: 'round' },
  wendt: { skin: SKINS[0], hair: '#d8d4cc', hairStyle: 'slick', coat: '#3a3f36', shirt: '#d8d0ba', tie: '#1d1a17', pants: '#2b2e28', glasses: 'round', height: 1.04 },
  guard: { skin: SKINS[1], hair: '#46301f', hairStyle: 'short', coat: '#4f5a44', shirt: '#7a7a6a', tie: '#2a2a26', pants: '#3a4030' },
};
const N2 = { reed: 'リード (CIA)', klaus: 'クラウス', wendt: 'ヴェント大佐', guard: '国境警備兵' };
PEOPLE.reed = { name: 'ダナ・リード', role: 'CIAベルリン支局 連絡員', note: '冷静な現場工作員。今回の作戦の相棒。' };
PEOPLE.klaus = { name: 'クラウス', role: '東ベルリンの協力者', note: '元郵便局員。西側に情報を流している。' };
PEOPLE.wendt = { name: 'オットー・ヴェント大佐', role: '東ドイツ国家保安省 (シュタージ)', note: 'レズニクの上官。暗号の鍵の半分を持つ。' };
const bsay = (who, t) => say(who, t);
PART2.push(
  {
    no: '第9話', t: '第9話', title: '国境の空',
    recap: 'ハーロウ事件は解決した。だが博士は言っていた。<br>「彼らは私の暗号を<b>二つ目</b>だと言っていた」。<br>暗号の鍵の<b>もう半分</b>は、すでに鉄のカーテンの向こうにある。',
    goal: '<b>西ドイツから小型機で国境を越え、東ドイツの秘密の滑走路に着陸する。</b>',
    steps: [
      { do: '支局長と CIA の連絡員から作戦を聞く', why: '次の任務の内容を知るため', hint: '奥の支局長の前で [E]。', run: async () => {
        Rooms.addNpc('chief', L.chief, { x: 2.1, z: -2.45, yaw: -.9, base: 'hips' });
        await Rooms.spot({ x: 1.5, z: -1.75, name: N.chief, label: 'E: 報告する', emote: 'badge', dur: .6 });
        await talk('office', 'chief', async c => {
          await say(c, `${you()}主任捜査官。昇進おめでとう…と言いたいところだけど、悪い知らせよ。`, { g: 'hips', shot: 'wide' });
          await say(c, 'レズニクの手帳を解読した。暗号「ケストレル」の鍵の<b>前半</b>は、もう東ベルリンに渡っている。'.replace(/<\/?b>/g, ''), { g: 'down', shot: 'close' });
          await say(c, '持っているのはシュタージのヴェント大佐。三日後にモスクワへ送られる。', { g: 'point' });
          await say(you(), '取り返すんですね。東側で。', { g: 'fold', shot: 'ots' });
          await say(c, 'FBIは国外で動けない。表向きはね。だからCIAの手を借りる。ベルリンのリード捜査官よ。', { g: 'open', shot: 'side' });
          await say(c, '道路も空港も監視されてる。夜、小型機で低く飛んで国境を越えるしかない。操縦はあなたよ。', { g: 'point', shot: 'close' });
        });
        meet('reed', 'wendt'); fact('暗号の鍵の前半は、シュタージのヴェント大佐が東ベルリンで持っている。'); Rooms.removeNpc('chief');
      } },
      { do: '小型機で国境を越え、秘密の滑走路に着陸する', why: '東ドイツに潜入するため', hint: 'W で加速、↑ で離陸。黄色い輪を順にくぐる。', hint2: '赤いドームの中と国境付近では高度60m未満を保つ。最後は S で減速してゆっくり着陸。', run: async () => {
        W.leave(); Rooms.drop();
        for (;;) {
          const r = await flyIn();
          if (r.ok) break;
          await info('作戦やり直し', r.msg, 'もう一度飛ぶ');
        }
        award(200, '国境越え飛行');
        fact('夜間の低空飛行で国境を越え、東ドイツの農道に着陸した。');
      } },
      { do: '迎えの協力者と合流する', why: '東ベルリンへ潜り込むため', hint: '会話を進めよう。', run: async () => {
        await say(N2.klaus, '(暗闇から懐中電灯が二度点滅する)…合言葉は？', {});
        const i = await choose(['「ベルリンの冬は長い」', '「FBIだ。協力者か？」', '「…」']);
        if (i !== 0) { await say(N2.klaus, 'バカ！ 大声で名乗るな！ …合言葉は「ベルリンの冬は長い」だ。覚えておけ。', {}); }
        await say(N2.klaus, 'クラウスだ。トラックの荷台に隠れろ。夜明け前に東ベルリンへ入る。', {});
        meet('klaus');
      } },
    ],
  },
  {
    no: '第10話', t: '第10話', title: '壁の向こう側', berlin: true,
    recap: '国境を越え、協力者クラウスと合流した。<br>暗号の鍵の前半を持つのは、シュタージのヴェント大佐。',
    goal: '<b>東ベルリンで情報を集め、シュタージの分室から大佐の予定を盗み出す。</b>',
    steps: [
      { do: 'カフェ・ウンターで連絡員リードに会う', why: '作戦の手順を受け取るため', hint: '北のカフェの前に立っている女性へ。', run: async () => {
        await Berlin.enter('start');
        Berlin.npc('reed', L2.reed, -36, -24, Math.PI);
        await W.arrive(SPOTS.cafe, 'E: さりげなく隣に立つ');
        await say(N2.reed, '(新聞を読みながら)振り向かないで。リードよ。尾行はついてない？', {});
        await say(you(), '大丈夫だ。', {});
        await say(N2.reed, '公園のベンチの下に、クラウスがマイクロフィルムを隠した。分室の警備の配置図よ。', {});
        await say(N2.reed, '見回りの懐中電灯に照らされないこと。照らされたら [C] でしゃがんで暗がりに逃げて。', {});
        meet('reed'); fact('公園のベンチの下に、分室の警備配置図のマイクロフィルムがある。');
      } },
      { do: '公園のベンチの下からマイクロフィルムを回収する', why: '分室への侵入経路を知るため', hint: '東の公園のベンチ。見回りの光を避けて近づく。', hint2: '[C] でしゃがむと見つかりにくい。光の届かない側から回り込もう。', run: async () => {
        Berlin.patrol([[20, -40], [44, -40], [44, -58], [20, -58]], 1.5);
        Berlin.onCaught = caughtRetry(-10, -40, Math.PI / 2, '見回りに見つかった！ 物陰からやり直す。');
        await W.arrive(SPOTS.bench, 'E: しゃがんでベンチの下を探る');
        await W.emote('crouch', .8);
        await Clue.search('ベンチの下', 'マイクロフィルム', Art.ticket);
        addEvidence('分室の警備配置図 (マイクロフィルム)'); fact('分室の裏口は、深夜0時の交代の時だけ見張りがいない。');
        Berlin.clearGuards(); Berlin.onCaught = null;
      } },
      { do: '国家保安省の分室に裏口から忍び込む', why: '大佐の予定表を探すため', hint: '東の灰色の建物の裏口。見張り2人の光を避ける。', hint2: '見張りが止まって左右を照らしている間は動かない。', run: async () => {
        Berlin.patrol([[52, 4], [52, 26], [80, 26]], 1.4); Berlin.patrol([[86, 10], [60, 10]], 1.7);
        Berlin.onCaught = caughtRetry(30, -6, Math.PI / 2, '見つかった！ 路地まで戻ってやり直す。');
        await W.arrive(SPOTS.stasiDoor, 'E: 裏口の鍵を開ける');
        await W.emote('crouch', .7);
        await Clue.pick('分室の裏口');
        Berlin.clearGuards(); Berlin.onCaught = null;
        await fade(true); await fade(false);
        await Clue.photo('大佐の予定表', Art.ledger);
        await Clue.read('国家保安省 機密予定表', ['10月21日 22:00 ヴェント大佐 壁際の第4倉庫にて受け渡し', '同 23:30 検問所を経由し、モスクワ行きの車列へ合流', '護衛: 3名 (武装)', '担当: O.ヴェント'], '壁際の第4倉庫にて受け渡し', '大佐が鍵を誰かに渡す場所を探す。');
        addEvidence('ヴェント大佐の予定表'); fact('今夜22時、ヴェント大佐が壁際の第4倉庫で鍵を受け渡す。護衛は3人。');
        await deduce('予定表', ['大佐は22時に第4倉庫で受け渡し', '23時半には検問所を通ってモスクワ行きの車列に合流', '護衛は武装した3人'], '鍵を取り返す一番いい機会は？', ['倉庫での受け渡しの瞬間を押さえる', '検問所で車列を止める', 'モスクワに着いてから奪う'], 0, '(リードの声が無線で)倉庫ね。車列に入られたら手が出せない。22時、倉庫で押さえる。');
      } },
    ],
  },
  {
    no: '第11話', t: '第11話', title: 'チェックポイント', berlin: true, finale2: true,
    recap: '今夜22時、ヴェント大佐は壁際の倉庫で暗号の鍵を受け渡す。<br>23時半には検問所を通ってモスクワへ。',
    goal: '<b>大佐を尾行して倉庫を押さえ、鍵を奪って、検問所を越えて西へ脱出する。</b>',
    steps: [
      { do: '大佐を気づかれないように尾行する', why: '受け渡しの現場を押さえるため', hint: '大佐から6〜25m離れてついて行く。', hint2: '大佐が振り返ったら [C] でしゃがむ。近すぎると気づかれる。', run: async () => {
        await Berlin.enter('start');
        const w = Berlin.npc('wendt', L2.wendt, -20, -60, 0); w.speed = 1.6; w.path = [[-20, -10], [-20, 30], [-35, 40], [-50, 48]];
        meet('wendt');
        await footTail(w);
        award(120, '大佐を尾行');
      } },
      { do: '倉庫の護衛を制圧し、大佐を逮捕する', why: '暗号の鍵を取り返すため', hint: '[Space] で撃ち、[Q] で投降を呼びかけ、[E] で手錠。', run: async () => {
        Berlin.removeNpc('wendt');
        await W.firefight(3, -52, 46, 'シュタージ護衛');
        await W.firefight(1, -46, 50, 'ヴェント大佐', { hp: 160 });
        await W.arrive({ x: -47, z: 50, name: '大佐の書類鞄', direct: true, h: 1.5 }, 'E: 鞄を開ける');
        await W.emote('crouch', .8);
        await Clue.safe([19, 8, 4], '鞄のタグ: 「1984年8月19日 着任記念」', '日付の 19 → 8 → 84の4…ではなく、右19・左8・右4。');
        addEvidence('暗号の鍵 前半'); fact('ヴェント大佐を拘束し、暗号の鍵の前半を取り返した。');
        await say(N2.wendt, '…君たちは壁を越えられんよ。検問所には私の部下がいる。', {});
      } },
      { do: 'トラバントで検問所へ向かう', why: '東から西へ脱出するため', hint: '北の小さな車に乗り、検問所まで。', run: async () => {
        await W.arrive(SPOTS.trabant, 'E: トラバントに乗り込む');
        await W.emote('push', .5);
        await W.arrive(SPOTS.checkpoint, 'E: 窓を開ける');
      } },
      { do: '国境警備兵をやり過ごす', why: '疑われずに西へ渡るため', hint: '警備兵の質問に、偽造パスポートの設定どおりに答える。', run: async () => {
        await say(N2.guard, '書類を。…西ドイツの電気技師？ こんな夜中に何の用だ。', {});
        let ok = 0;
        const a = await choose(['「発電所の修理で呼ばれた。もう終わって帰るところだ」', '「観光だ」', '「アメリカの外交官だ」'].sort(() => Math.random() - .5));
        const pickA = ['「発電所の修理で呼ばれた。もう終わって帰るところだ」', '「観光だ」', '「アメリカの外交官だ」'];
        await say(N2.guard, '…後ろのトランクを開けろ。', {});
        const b = await choose(['「いいとも。工具しか入ってない」', '「断る」', '(アクセルを踏む)']);
        if (b === 0) ok++;
        await say(N2.guard, 'ん…？ この鞄は何だ。', {});
        const c2 = await choose(['「修理の図面だ。見るか？ 退屈だぞ」', '「お前には関係ない」', '「賄賂だ。取っておけ」']);
        if (c2 === 0) ok++;
        if (ok >= 2) { await say(N2.guard, '…行け。早くしろ。', {}); award(150, '検問所を突破'); }
        else {
          await say(N2.guard, '降りろ！ 動くな！', {});
          toast('怪しまれた！ 警備兵を制圧して突破しろ。', 'radio', 5000);
          await W.firefight(2, 4, 82, '国境警備兵');
        }
        await fade(true);
        Berlin.leave(); W.atLoc('office', .4); W.enter();
        await fade(false);
        await info('西ベルリンへ', '<b>暗号「ケストレル」の鍵は、両方とも西側に戻った。</b><br><br>ヴェント大佐は西側で亡命を申請し、東側の情報網の名前を語り始めた。<br>あなたの名前は表には出ない。だがラングレーとFBI本部には、確かに刻まれた。<br><br>ハーロウに戻ったあなたを、支局長がいつもの顔で待っている。', '続ける');
      } },
    ],
  },
);
// Caught while sneaking: a clear card, then back to the last safe spot
const caughtRetry = (x, z, yaw, msg) => async () => {
  if (Berlin.retrying) return; Berlin.retrying = true;
  await fade(true); W.place(x, z, yaw); Berlin.seen = 0; await fade(false);
  await info('見つかった', `${msg}<br><br>見回りの<b>黄色い光の扇</b>に入らないように。[C] でしゃがむと見つかりにくい。`, 'やり直す');
  Berlin.seen = 0; Berlin.retrying = false;
};
// On-foot tail: keep 6-25 m, crouch when the target looks back
function footTail(n) {
  return new Promise(done => {
    const P = W.debug.P1; let sus = 0, look = 0, lookT = 4;
    const goal = { x: n.x, z: n.z, name: 'ヴェント大佐', direct: true, h: 2.2 };
    W.arrive(goal, 'E: …').then(() => {});
    const iv = setInterval(() => {
      if (G.ui) return;
      goal.x = n.x; goal.z = n.z;
      const d = Math.hypot(P.x - n.x, P.z - n.z);
      lookT -= .1; if (lookT < 0) { look = 1.6; lookT = 5 + Math.random() * 4; sfx.tick(); }
      if (look > 0) { look -= .1; n.h.rotation.y = n.yaw + Math.PI; n.pause = true; } else n.pause = false;
      const seenNow = look > 0 && !P.crouch && d < 22;
      sus = clamp(sus + (d < 6 ? 6 : 0) + (seenNow ? 5 : 0) - 1.2, 0, 100) * (d > 30 ? 1 : 1);
      if (d > 32) sus = Math.min(100, sus + 4);
      $('meter').hidden = false; $('meterL').textContent = look > 0 ? '振り返った！ [C] でしゃがめ' : sus > 0 ? `怪しまれている ${Math.round(sus)}%  距離 ${Math.round(d)}m` : `尾行中  距離 ${Math.round(d)}m (6〜25m)`; $('meterV').style.width = sus + '%'; $('meterV').style.background = sus > 60 ? '#c8432f' : '#f2b441';
      if (sus >= 100) { sus = 0; toast('気づかれた！ 見失う前に距離を取り直せ。', 'radio', 3500); W.place(n.x - Math.sin(n.yaw) * 20, n.z - Math.cos(n.yaw) * 20, n.yaw); }
      if (!n.path?.length) { clearInterval(iv); $('meter').hidden = true; W.cancelArrive?.(); done(); }
    }, 100);
  });
}

export const MISSIONS = [
  {
    partner: true, no: '第1話', t: '第1話', title: '金庫417',
    recap: '1984年10月、アメリカの港町ハーロウ。<br>あなたはFBIアカデミーを卒業し、今日からハーロウ支局の新人捜査官になった。',
    goal: '今朝、街の銀行に強盗が入った。<b>現場を調べて、犯人の手がかりを見つける。</b>',
    learned: ['強盗は現金を取らず、<b>金庫417番だけ</b>を開けた', '金庫の持ち主は<b>エレン・マーシュ博士</b>', '犯人は<b>テールランプの割れた白いバン</b>で逃げた'],
    mystery: 'なぜ強盗は大金を無視したのか。そして犯人の言う「博士を押さえた」とは、どういう意味なのか。',
    steps: [
      { do: 'FBI支局に入る', why: '着任の報告をするため', hint: '黄色い光の柱まで歩き、ドアの前で [E] を押そう。', run: async () => {
        const a = go('office');
        Tutor.drill([
          { text: 'よう新人、教育係のハーパーだ。まず歩いてみろ。[W][A][S][D] で移動。', check: () => W.probe.walked > 1 },
          { text: '<b>マウスを動かして</b>周りを見ろ。', check: () => W.probe.looked > 90 },
          { text: '[Shift] を押しながら移動すると走る。', check: () => W.probe.ran > .6 },
          { text: 'よし。左上に<b>今やること</b>と<b>理由</b>が出ている。迷ったら [H] で俺がヒントを出す。<br>光の柱のドアまで行って [E] だ。', check: () => false },
        ], W.untilInside());
        await a; Tutor.cancel();
      } },
      { do: '奥にいる支局長に話しかける', why: '事件の内容を聞くため', hint: '部屋の奥、机の横に立っている女性の前で [E] を押そう。', run: async () => {
        Rooms.addNpc('chief', L.chief, { x: 2.1, z: -2.45, yaw: -.9, base: 'hips' });
        await Rooms.spot({ x: 1.5, z: -1.75, name: N.chief, label: 'E: 支局長に話しかける', emote: 'badge', dur: .7 });
        await talk('office', 'chief', async c => {
          await say(c, `${you()}捜査官ね。私が支局長のホロウェイ。歓迎会はないわ、いきなり事件よ。`, { g: 'hips', shot: 'wide' });
          await say(c, '今朝9時、ハーロウ第一銀行に覆面の3人組が押し入った。けが人はなし。', { g: 'open' });
          await say(N.harper, 'ただ、妙なんだ。金庫室に何百万ドルもあったのに、犯人は札束に手をつけなかった。', { g: 'chin', shot: 'side' });
          await say(you(), '銀行強盗なのに、お金を盗らなかったんですか？', { g: 'shrug', shot: 'ots' });
          await say(c, 'そう。盗まれたのは客の貸金庫、たった1箱。それが何かを調べるのが、あなたの初仕事よ。', { g: 'point', shot: 'close' });
          await say(N.harper, '俺が組んでやる。車は正面だ。行くぞ、新人。', { g: 'both', shot: 'wide' });
        }, withHarper());
        meet('chief', 'harper'); fact('今朝9時、ハーロウ第一銀行に3人組の強盗が入った。');
        fact('強盗は現金を取らず、貸金庫を1箱だけ狙った。');
      } },
      { do: '持ち物を確認する', why: '支給された銃と鑑識道具を見ておくため', hint: '[I] キーを押すと持ち物が開く。', run: () => Tutor.drill([
        { text: '[I] で<b>持ち物</b>を開け。銃、手錠、鑑識キットが入っている。閉じるのも [I] だ。', check: () => W.probe.inv > 0 },
      ]) },
      stepOut('公用車で銀行へ向かうため'),
      { do: 'ハーロウ第一銀行へ車で行く', why: '強盗の現場を調べるため', hint: '[F] で黄土色の公用車に乗り、道路の黄色い矢印に沿って走ろう。', hint2: '銀行に着いたら [F] で車を降り、ドアまで歩いて [E]。', run: async () => {
        const a = go('bank');
        Tutor.drill([
          { text: '目の前の<b>黄土色の車</b>に近づいて [F] で乗れ。遠ければ [V] で呼べる。', check: () => W.inCar() },
          { text: '[W] アクセル、[S] ブレーキ、[A][D] ハンドル。', check: () => W.probe.drove > 2 },
          { text: '道路の<b>黄色い矢印</b>が銀行までの道だ。ついて行け。', check: () => W.probe.driven > 120 },
          { text: '急カーブは [Space] で滑らせて曲がれる。[C] で車内視点にもなる。', check: () => W.probe.driven > 260 },
          { text: '銀行が見えたら、前で車を止めて [F] で降りろ。', check: () => !W.inCar() },
          { text: 'ドアまで歩いて [E] で開けろ。', check: () => false },
        ], W.untilInside());
        await a; Tutor.cancel();
      } },
      { do: '銀行の中を調べる', why: '何が盗まれ、誰がやったのか確かめるため', hint: '黄色いひし形の印が調べられる場所だ。好きな順に近づいて [E]。', hint2: '支店長、荒らされた貸金庫、床の痕跡の3か所。', run: () => anyOrder([
        { key: 'mgr', do: '支店長に話を聞く', setup: () => Rooms.addNpc('manager', L.manager, { x: 1.2, z: .25, yaw: -2.5, base: 'hips' }), at: { x: .75, z: 1.05, label: 'バッジを見せて支店長に話しかける', emote: 'badge', dur: .9 }, run: async () => {
          await talk('bank', 'manager', async c => {
            await say(you(), `FBIの${you()}です。`, { g: 'open', shot: 'wide' });
            await say(c, 'ああ、助かります…。私は支店長のベイカー。もう足の震えが止まらなくて。', { g: 'plead' });
            await say(you(), '盗まれた貸金庫の番号は？', { g: 'chin', shot: 'ots' });
            await say(c, '417番です。犯人は最初から番号を知っていて、他の箱には見向きもしなかった。', { g: 'point', shot: 'close' });
            await say(you(), '持ち主は？', {});
            await say(c, 'メリディアン社のエレン・マーシュ博士です。軍の仕事をされている研究者ですよ。', { g: 'open' });
            await say(N.harper, '軍の研究者の金庫だけを狙った強盗か。こいつはただの泥棒じゃないぞ。', { g: 'fold', shot: 'side' });
          }, withHarper({ block: 'bank' }));
          meet('manager', 'marsh'); fact('盗まれた貸金庫は417番。持ち主はエレン・マーシュ博士(軍の暗号研究者)。'); award(30, '聞き込み');
        } },
        { key: 'vault', do: '荒らされた貸金庫から指紋を採る', at: { x: 6.55, z: .4, label: '荒らされた貸金庫を調べる', stand: [6.1, .4], face: Math.PI / 2, emote: 'reach', dur: 1 }, run: async () => {
          await Clue.dust('貸金庫417の扉', '指紋を採取した');
          await Clue.match();
          addEvidence('金庫417の指紋 (ヴィンス・カルーソ)'); award(30, '指紋の照合'); meet('caruso');
          fact('金庫の指紋は前科者ヴィンス・カルーソ。金で雇われる強盗屋だ。');
          await say(N.harper, 'カルーソか。金次第で何でもやるチンピラだ。だが、あいつが自分で金庫番号を調べたとは思えん。誰かに雇われたな。');
        } },
        { key: 'floor', do: 'ロビーの床で落とし物を探す', at: { x: -3.2, z: 1.1, label: 'しゃがんで床を調べる', emote: 'crouch', dur: 1 }, run: async () => {
          await Clue.search('ロビーの床', 'マッチ箱', Art.matchbook);
          await Clue.bag('マッチ箱', '▤');
          addEvidence('ルビーズ・ダイナーのマッチ箱'); fact('犯人は「ルビーズ・ダイナー」のマッチ箱を落とした。'); award(40, '証拠を発見');
        } },
      ]) },
      { do: '分かったことを整理する', why: '次にどこを調べるか決めるため', hint: '選択肢から、証拠に合うものを選ぼう。', run: () => deduce('落ちていたマッチ箱', ['犯人は現金を取らず、金庫417だけを開けた', 'ロビーに「ルビーズ・ダイナー」のマッチ箱が落ちていた'], 'マッチ箱から、次に何をすべき？', ['ルビーズ・ダイナーで犯人を見た人を探す', '銀行の従業員を全員調べる', '金庫の鍵屋を探す'], 0, 'そうだ。犯人はあの店に寄った可能性が高い。ただ、その前に表の通りも見ておこう。逃げた跡が残ってるかもしれん。') },
      stepOut('銀行の前の通りを調べるため'),
      { do: '銀行前の通りで逃走の痕跡を探す', why: '犯人がどう逃げたのか確かめるため', hint: '黄色い輪の中を歩き回ろう。手掛かりは近づかないと光って見えない。', hint2: '輪の端から端まで歩き、光る物と、話を聞けそうな人を探す。', run: () => searchFor({ x: LOC.bank.x, z: LOC.bank.z + 7, r: 17, name: '銀行前の通り', items: [
        { do: '光る破片を見つける', label: 'しゃがんで破片を拾う', kind: 'glint', run: async () => {
          await info('赤いプラスチックの破片', '車のテールランプのかけらだ。まだ新しい。<br>急発進した車が、縁石か街灯にぶつけたのかもしれない。');
          addEvidence('割れた赤いテールランプの破片'); fact('銀行前の通りに、割れた赤いテールランプの破片が落ちていた。'); award(30, '現場の痕跡');
        } },
        { do: '新聞売りの少年に話を聞く', label: '新聞売りの少年に話しかける', kind: 'npc', look: KID, run: async () => {
          await say('新聞売りのトミー', '銀行の強盗？ 見たよ！ 白いバンがすごい勢いで出てって、街灯にガツンってぶつかったんだ。', { g: 'open' });
          await say('新聞売りのトミー', 'そのあと西の方へ。…ねえ、新聞一部どう？ 25セント。', { g: 'shrug' });
          fact('逃走車は白いバン。銀行前の街灯にぶつかってから西へ逃げた。'); award(20, '目撃者を発見');
        } },
      ] }) },
      stepGo('diner', 'マッチ箱の店で、犯人を見た人を探すため'),
      { do: '店員のメイベルに話を聞く', why: '犯人の車や顔を見ていないか確かめるため', hint: 'カウンター前の店員の前で [E]。', run: async () => {
        Rooms.addNpc('mabel', L.mabel, { x: 4.55, z: 1.1, yaw: -1.6 });
        await Rooms.spot({ x: 3.7, z: 1.1, name: N.mabel, label: 'E: 店員に話しかける', emote: 'badge', dur: .7 });
        await talk('diner', 'mabel', async c => {
          await say(c, 'FBI？ 今朝の銀行のこと？ ちょっと座らせて。', { g: 'open', shot: 'wide' });
          await howto('dialogue', HOW.dialogue);
          const i = await choose([{ text: '「ゆっくりで構いません。コーヒーをいただけますか」', tag: '信頼' }, { text: '「人命がかかるかもしれない。全部話してください」', tag: '圧力' }]);
          if (i === 0) { await say(c, 'あら、優しいのね。…実はね、怖くて誰にも言えなかったの。', { g: 'down' }); G.stats.talk++; award(30, '信頼を獲得'); }
          else await say(c, 'わ、わかったわよ。そんな怖い顔しないで。', { g: 'shrug' });
          await say(c, '朝早く、男が3人で来たの。9時前に慌てて出ていって、裏の白いバンに乗ったわ。', { g: 'point', shot: 'close' });
          await say(c, 'バンの左のテールランプが割れてて、印象に残ってる。', { g: 'away' });
          await say(c, 'それとね、一人が電話でこう言ってた。「博士はもう押さえた。あとは金庫だけだ」って。', { g: 'plead', shot: 'close' });
          await say(you(), '博士を、押さえた…？', { g: 'chin', shot: 'side' });
          await say(N.harper, 'おい、マーシュ博士の身に何か起きてるぞ。', { shot: 'wide', g: 'both' });
        }, withHarper());
        meet('mabel'); addEvidence('目撃証言: ランプの割れた白いバン');
        fact('犯人は左テールランプの割れた白いバンで逃げた。'); fact('犯人は電話で「博士はもう押さえた」と話していた。');
      } },
    ],
  },
  {
    partner: true, no: '第2話', t: '第2話', title: '消えた博士', startRoom: 'diner',
    recap: '銀行強盗は現金を無視し、<b>マーシュ博士の金庫417番</b>だけを奪った。<br>犯人は「博士はもう押さえた」と話していた。博士は誘拐された可能性がある。',
    goal: '<b>博士の自宅と勤務先を調べ</b>、博士に何が起きたのか、犯人の車は誰のものかを突き止める。',
    learned: ['博士は誘拐され、12歳の娘エイミーが一人で残された', '博士は軍の暗号<b>「ケストレル」</b>の設計者で、鍵の半分を金庫に隠していた', '逃走車HLW-4471は<b>クレイン市議の選挙事務所</b>のもの'],
    mystery: 'なぜ市議の車が誘拐に使われたのか。市議は何を隠しているのか。',
    steps: [
      stepOut('博士の家と職場を調べるため'),
      { do: '博士の自宅と勤務先を調べる', why: '博士に何が起きたのか確かめるため', hint: '[J] の捜査ボードで行き先を選ぶと矢印が出る。どちらからでもいい。', hint2: '博士の自宅は街の南西、メリディアン社は北東。地図 [M] でも確かめられる。', run: () => cityLeads([
        { title: '博士の自宅', why: '娘のエイミーが一人で待っている。博士の私物も残っているはず', at: doorAt('home'), run: async () => {
          await W.openDoor('home'); await Rooms.enter('home');
          await anyOrder([
            { key: 'amy', do: '娘のエイミーに話を聞く', setup: () => Rooms.addNpc('amy', L.amy, { x: 1.2, z: .25, yaw: -Math.PI / 2, pose: 'sit', base: 'down' }), at: { x: -.05, z: 1.75, label: 'しゃがんでエイミーに話しかける', emote: 'crouch', dur: .7 }, run: async () => {
              await talk('home', 'amy', async c => {
                await say(c, '…おじさんたち、お巡りさん？ ママを探してくれるの？', { g: 'down', shot: 'wide' });
                await say(you(), 'FBIの捜査官だよ。ママはいつからいないの？', { g: 'open', shot: 'ots' });
                await say(c, '昨日の夜。お仕事の電話があって、「すぐ帰る」って出ていったの。', { g: 'away', shot: 'close' });
                await say(c, 'ママ、最近ずっと怖がってた。「大事なものは私の誕生日にしまってある」って言ってたよ。', { g: 'plead' });
                await say(N.harper, '…大丈夫だ。俺にも娘がいる。必ずお母さんを連れて帰る。', { shot: 'side', g: 'open' });
              }, withHarper({ block: 'home' }));
              meet('amy'); fact('博士は昨夜、電話で呼び出されたまま帰っていない。「大事なものは誕生日にしまってある」と話していた。');
            } },
            { key: 'photo', do: '棚の写真立てを見る', at: { x: 3.6, z: -4.65, label: '写真立てを手に取る', stand: [3.6, -4.75], face: Math.PI, emote: 'reach', dur: .9 }, run: async () => {
              await info('家族写真', '裏にペンで書いてある。<br><br><b>「エレンへ 41歳の誕生日に 1984年3月7日」</b><br><br>3月7日、41歳。…何かの番号に使えそうだ。', '覚えた');
              fact('博士の誕生日は1984年3月7日、41歳。');
            } },
            { key: 'safe', do: '壁の絵の裏を調べる', at: { x: -3, z: -4.9, label: '絵を外して裏を調べる', stand: [-3, -5], face: Math.PI, emote: 'reach', dur: 1 }, run: async () => {
              if (!(G.notes || []).some(n => n.includes('3月7日'))) await say(you(), '(金庫だ。ダイヤルは3つ…番号の手掛かりがこの家のどこかにあるはずだ)');
              await Clue.safe([3, 7, 41], '写真の裏: 3月7日、41歳の誕生日', '右回しで3、左回しで7、右回しで41に合わせます。');
              await Clue.read('博士の手書きメモ', ['もし私が戻らなかったら、これをFBIに渡してほしい。', '私が設計した軍の暗号「ケストレル」の鍵は、半分を銀行の金庫417に、残り半分を私の頭の中に置いた。', '半分だけでは解読できない。だから彼らは、金庫と私の両方を必ず狙う。'], '金庫と私の両方を必ず狙う', '犯人が何を狙っているか書かれた部分を探す。');
              addEvidence('博士の手書きメモ'); fact('博士は軍の暗号「ケストレル」の設計者。鍵の半分が金庫417、半分は博士の頭の中。');
              await deduce('博士のメモ', ['暗号「ケストレル」の鍵の半分は金庫417にあった', '残り半分は博士の頭の中', '犯人は金庫を奪い、博士を「押さえた」と話していた'], '犯人が博士をさらった本当の理由は？', ['残り半分の鍵を、博士から聞き出すため', '身代金を取るため', '銀行強盗の目撃者だから'], 0, 'その通り。犯人は軍の暗号を丸ごと手に入れたいんだ。つまり博士はまだ生きている。これは銀行強盗じゃない、スパイ事件だ。');
            } },
          ]);
          await Rooms.leave();
        } },
        { title: 'メリディアン社 (博士の職場)', why: '昨夜、博士が最後にいた場所。駐車場も見ておきたい', at: doorAt('meridian'), run: async () => {
          await W.openDoor('meridian'); await Rooms.enter('meridian');
          await anyOrder([
            { key: 'oakes', do: '研究部長に話を聞く', setup: () => Rooms.addNpc('oakes', L.oakes, { x: 1, z: .15, yaw: -2.6, base: 'fold' }), at: { x: .3, z: .95, label: 'バッジを見せて研究部長に話しかける', emote: 'badge', dur: .8 }, run: async () => {
              await talk('meridian', 'oakes', async c => {
                await say(c, '研究部長のオークスです。マーシュ博士が無断欠勤など、一度もなかった。', { g: 'fold', shot: 'wide' });
                await say(you(), '最近、社内で変わったことは？', { g: 'chin', shot: 'ots' });
                await say(c, '数日前、夜中に誰かがコンピューターに侵入したようです。警備員の勤務表が抜き取られた。', { g: 'open', shot: 'close' });
                await say(N.harper, '犯人は博士がいつ一人になるか、会社のコンピューターから調べたわけか。', { g: 'point', shot: 'side' });
              }, withHarper({ block: 'meridian' }));
              meet('oakes'); fact('数日前、メリディアン社のコンピューターに侵入があり、警備の勤務表が盗まれた。');
            } },
            { key: 'desk', do: '博士の机のくず入れを調べる', at: { x: -3.7, z: -.1, label: 'くず入れの紙片を調べる', stand: [-3.7, .25], face: Math.PI, emote: 'crouch', dur: .9 }, run: async () => {
              await Clue.shred('破られた伝言メモ', ['10月12日 21:30', 'マーシュ博士へ。', '選挙事務所の者が', '研究費の件で', '駐車場でお待ちしています。']);
              addEvidence('破られた伝言メモ'); fact('博士は「選挙事務所の者」を名乗る人物に、会社の駐車場へ呼び出された。');
            } },
          ]);
          await Rooms.leave();
          await say(N.harper, '博士が呼び出されたのは、この会社の駐車場だ。何か残ってないか見て回るぞ。');
          await searchFor({ x: LOC.meridian.x, z: LOC.meridian.z + 7, r: 17, name: 'メリディアン社の駐車場', items: [
            { do: '光る落とし物を見つける', label: 'しゃがんで拾う', kind: 'glint', run: async () => {
              await info('博士の社員証', '<b>メリディアン社 研究部 エレン・マーシュ</b><br>留め具がちぎれている。無理やり引っぱられたようだ。');
              addEvidence('博士の社員証 (駐車場で発見)'); fact('会社の駐車場に、ちぎれた博士の社員証が落ちていた。ここで連れ去られた。'); award(30, '現場の痕跡');
            } },
            { do: '夜間警備員に話を聞く', label: '警備員に話しかける', kind: 'npc', look: GUARDMAN, run: async () => {
              await say('夜間警備員のガルシア', '昨日の夜9時半ごろだ。白いバンが急に走り出した。左のテールランプが割れてたよ。', { g: 'open' });
              await say('夜間警備員のガルシア', '勤務表どおりなら俺は裏口にいるはずだった。…なんで表にいたかって？ たまたまさ。', { g: 'shrug' });
              fact('10月12日21時半ごろ、テールランプの割れた白いバンが会社の駐車場から急発進した。'); award(20, '目撃者を発見');
            } },
          ] });
        } },
      ], 'マーシュ博士は昨夜から行方不明だ。自宅には娘が一人。職場で最後に何があったのかも分からない。') },
      stepGo('office', '会社前の監視カメラ映像を分析するため'),
      stepPC('パソコンで監視カメラの映像を照合する', '逃走した白いバンのナンバーを特定するため', ...PC_OFFICE, async () => {
        await cctv();
        await info('車両照会の結果', 'ナンバー <b>HLW-4471</b> の登録者は<br><b>「ゴードン・クレイン再選委員会」</b>。<br>現職の市議会議員、クレインの選挙事務所の車です。');
        fact('逃走車HLW-4471は、クレイン市議の選挙事務所の車。'); meet('crane');
      }),
    ],
  },
  {
    partner: true, no: '第3話', t: '第3話', title: '市議の裏金', startRoom: 'office',
    recap: '博士は軍の暗号<b>「ケストレル」</b>の鍵を狙われ誘拐された。<br>誘拐に使われた白いバンは、<b>クレイン市議の選挙事務所</b>のものだった。',
    goal: '<b>市庁舎でクレイン市議を問い詰め</b>、裏帳簿を見つけて、誰から金をもらっているのかを暴く。',
    learned: ['クレイン市議は<b>バルティック貿易</b>から2万5千ドルを受け取っていた', '誘拐の夜、市議の自宅からゲームセンターの公衆電話に通話があった'],
    mystery: 'ゲームセンターの公衆電話で、市議は誰と話していたのか。',
    steps: [
      stepOut('市庁舎へ向かうため'),
      { do: '市庁舎の駐車場で、バンの手掛かりを探す', why: '市議に会う前に、突きつける材料を集めるため', hint: '黄色い輪の中を歩き回ろう。手掛かりは近づかないと光って見えない。', hint2: 'ゴミ箱のあたりと、駐車場の係員に注目。', run: () => searchFor({ x: LOC.hall.x, z: LOC.hall.z + 7, r: 17, name: '市庁舎の駐車場', items: [
        { do: '光る紙切れを見つける', label: '紙切れを拾う', kind: 'glint', run: async () => {
          await info('ガソリンスタンドのレシート', '<b>サム・ガス ハーロウ店</b><br>10月13日 08:12　レギュラー 18ガロン<br>車両番号: <b>HLW-4471</b><br>支払い: <b>クレイン再選委員会</b> (つけ払い)');
          addEvidence('ガソリンスタンドのレシート (10月13日・HLW-4471)'); fact('誘拐の翌朝、HLW-4471にクレイン事務所の払いで給油していた。'); award(40, '決定的な紙切れ');
        } },
        { do: '駐車場の係員に話を聞く', label: '係員に話しかける', kind: 'npc', look: ATTENDANT, run: async () => {
          await say('駐車場係のルイス', 'あの白いバン？ 市議の秘書がしょっちゅう乗ってきてたよ。先週も、昨日もな。', { g: 'open' });
          await say('駐車場係のルイス', '盗まれた？ はっ、冗談だろ。', { g: 'shrug' });
          fact('駐車場係によると、白いバンは「盗まれた」後も市議の秘書が乗っていた。'); award(20, '聞き込み');
        } },
      ] }) },
      stepGo('hall', '車の持ち主であるクレイン市議を問い詰めるため'),
      { do: 'クレイン市議を問い詰める', why: 'バンがなぜ誘拐に使われたのか聞き出すため', hint: '奥の机に座っている男の前で [E]。', run: async () => {
        Rooms.addNpc('crane', L.crane, { x: 0, z: -4.42, yaw: 0, pose: 'sit', base: 'table' });
        await Rooms.spot({ x: -.4, z: -2.35, name: N.crane, label: 'E: 市議に話しかける', emote: 'badge', dur: .8 });
        await talk('hall', 'crane', async c => {
          await say(c, 'これはこれは、連邦のお役人が。選挙前で忙しいんだがね。', { g: 'open', shot: 'wide' });
          await say(you(), 'あなたの選挙事務所の白いバンが、誘拐と銀行強盗に使われました。', { g: 'point', shot: 'ots' });
          await say(c, 'バン？ あれは先週盗まれたんだ。届けを出し忘れただけだよ。', { g: 'shrug', shot: 'low' });
          await say(c, '盗まれてから、うちの者は誰もあの車に触っていない。', { g: 'fold', shot: 'close' });
          await say(c, 'マーシュ博士？ 名前も知らんね。', { g: 'chin', shot: 'low' });
          await say(N.harper, '(小声で)どこかに嘘がある。集めた証拠をぶつけてみろ。', { shot: 'close', g: 'none' });
          const st = await interrogate(c, { who: 'クレイン市議', helper: N.harper, help: '(小声で)駐車場で拾った紙を思い出せ。日付と、誰が金を払ったかだ。', wrong: ['それが何だというのかね。私とは関係ない。', 'くだらん。そんなもので私を揺さぶれると思ったのか。', '君、証拠の意味を分かって言っているのか？'], statements: [
            { t: 'バンは先週盗まれた。届けを出し忘れただけだ', ev: ['ガソリンスタンドのレシート (10月13日・HLW-4471)'] },
            { t: '盗まれてから、うちの者は誰もあの車に触っていない', ev: ['ガソリンスタンドのレシート (10月13日・HLW-4471)'] },
            { t: 'マーシュ博士？ 名前も知らんね', ev: ['破られた伝言メモ', '博士の社員証 (駐車場で発見)'] },
            { t: '選挙前で忙しいんだ。妙な噂を立てられては困る', ev: [] },
          ] });
          if (st.t.includes('博士')) await say(c, '…選挙事務所の名前を使ったのは、私じゃない。', { g: 'away', shot: 'close' });
          else await say(c, '…誰がそんな記録を。盗まれた車に、私の事務所が給油するはずが…。', { g: 'away', shot: 'close' });
          await say(c, 'この話は終わりだ。私は会議に出る。', { pose: 'stand', g: 'point', shot: 'low' });
          await say(N.harper, '(小声で)あいつ、右の書類棚を何度も見てたぞ。令状は取ってある。調べるぞ。', { shot: 'close', g: 'none' });
        }, withHarper({ block: 'hall' }));
        Rooms.removeNpc('crane'); fact('クレイン市議は「バンは盗まれた」と嘘をついた。');
      } },
      { do: '右の書類棚の鍵を開ける', why: '市議が隠している帳簿を見つけるため', hint: '右側の棚の前で [E]。', hint2: '針が緑に入った瞬間に Space を押す。', run: async () => {
        await Rooms.spot({ x: 5.05, z: -1.7, name: '書類棚', label: 'E: 令状に基づき鍵を開ける', stand: [4.85, -1.7], face: Math.PI / 2, emote: 'crouch', dur: .9 });
        await Clue.pick('書類棚の鍵');
      } },
      { do: '裏帳簿を撮影して読む', why: '市議に金を渡している相手を特定するため', hint: '棚の前で [E]。枠を帳簿に合わせてクリック。', run: async () => {
        await Rooms.spot({ x: 5.05, z: -1.1, name: '裏帳簿', label: 'E: 帳簿を取り出す', stand: [4.85, -1.1], face: Math.PI / 2, emote: 'reach', dur: .8 });
        await Clue.photo('裏帳簿', Art.ledger);
        await Clue.read('クレイン選挙事務所 裏帳簿', ['8月分 印刷費 3,200ドル', '9月分 集会会場費 1,150ドル', '10月分 特別献金 25,000ドル 送金元: バルティック貿易', '10月 車両貸出 白いバン 1台'], '送金元: バルティック貿易', '市議に大金を渡した相手が書かれた部分を探す。');
        addEvidence('クレインの裏帳簿'); fact('クレイン市議は「バルティック貿易」から大金を受け取り、白いバンを貸した。'); award(70, '裏帳簿を発見');
        await deduce('裏帳簿', ['誘拐に使われたのはクレイン事務所の白いバン', '市議は「盗まれた」と嘘をついた', '帳簿に「バルティック貿易から25,000ドル」「白いバン1台 貸出」'], '市議がバンを貸した理由として、一番筋が通るのは？', ['バルティック貿易から金を受け取り、頼まれて貸した', 'バンが本当に盗まれた', '選挙運動に使うため'], 0, 'だな。金をもらって車を貸した。問題はバルティック貿易の正体だ。市議が誰と連絡を取ってたか、通話記録を洗おう。');
      } },
      stepOut('支局で通話記録を調べるため'),
      stepGo('office', '市議が誰と連絡を取っていたか調べるため'),
      stepPC('パソコンで通話記録を照合する', '誘拐の夜の市議の電話相手を割り出すため', ...PC_OFFICE, async () => {
        await info('裁判所の令状を取得', 'クレイン市議の電話に対する通信傍受が許可されました。');
        await phone();
        fact('誘拐の夜、市議の自宅からゲームセンター「ネオン」の公衆電話へ通話があった。');
      }),
    ],
  },
  {
    partner: true, no: '第4話', t: '第4話', title: '少年ハッカー', startRoom: 'office',
    recap: 'クレイン市議は<b>バルティック貿易</b>から裏金を受け取り、誘拐にバンを貸していた。<br>誘拐の夜、市議は<b>ゲームセンター「ネオン」</b>の公衆電話に連絡している。',
    goal: '<b>ゲームセンターで公衆電話の相手を探し</b>、会社のコンピューターに侵入した犯人を見つける。',
    learned: ['侵入犯は17歳の少年ジョーイ(PHANTOM-9)。騙されて利用されていた', '依頼主は<b>アントン・レズニク</b>。表の顔は通商代表', 'レズニクは<b>スターライト・モーテル6号室</b>に潜伏している'],
    mystery: 'レズニクは博士をどこに監禁しているのか。',
    steps: [
      stepOut('ゲームセンターへ向かうため'),
      stepGo('arcade', '公衆電話を使っていた人物を探すため'),
      { do: 'ゲームセンターの中を調べる', why: '公衆電話を使っていた人物を探すため', hint: '黄色いひし形の印が調べられる場所だ。好きな順に [E]。', hint2: 'ハイスコア表と公衆電話を見てから、少年に話しかけると有利だ。', run: () => anyOrder([
        { key: 'score', do: 'ハイスコア表を見る', at: { x: -1.6, z: -3.5, label: 'ハイスコア表を見上げる', emote: null }, run: async () => {
          await Clue.read('今月のハイスコア', ['1位 PHANTOM-9 　 982,400', '2位 ACE 　 611,050', '3位 MEL 　 402,200', '店員のメモ: 「1位は緑の上着の常連の坊主。毎晩閉店まで居座る」'], '1位 PHANTOM-9', '気になる名前を探す。', 'ハッカーの名前を発見');
          addEvidence('ハイスコア表: 1位 PHANTOM-9 (緑の上着の常連)'); fact('ゲームセンターのハイスコア1位は「PHANTOM-9」。緑の上着の常連の少年だ。');
        } },
        { key: 'phone', do: '公衆電話を調べる', at: { x: -6.25, z: 1.8, label: '公衆電話を調べる', stand: [-6.3, 1.8], face: -Math.PI / 2, emote: 'reach', dur: .9 }, run: async () => {
          await info('受話器の横の落書き', 'ペンで小さく書いてある。<br><br><b>「PHANTOM-9 BBS 555-0199 毎晩10時」</b><br><br>掲示板の電話番号だ。ここで誰かと待ち合わせていたのか。');
          addEvidence('公衆電話の落書き: PHANTOM-9 BBS'); fact('公衆電話の横に「PHANTOM-9 BBS 555-0199 毎晩10時」と落書きがあった。');
        } },
        { key: 'joey', do: 'ゲーム機で遊ぶ少年に話しかける', setup: () => Rooms.addNpc('joey', L.joey, { x: 0, z: -3.95, yaw: Math.PI, act: 'play' }), at: { x: -.1, z: -2.85, label: '少年の肩をたたく', emote: 'reach', dur: .7 }, run: async () => {
          await talk('arcade', 'joey', async c => {
            await say(c, 'うわ、バッジ本物？ 俺、ゲームしてただけだって！', { g: 'plead', shot: 'wide' });
            await say(c, 'PHANTOM？ 知らないね、そんな名前。', { g: 'shrug', shot: 'close' });
            await say(c, 'あの公衆電話？ 使ったこともないよ。', { g: 'away' });
            await interrogate(c, { who: '少年', helper: N.harper, help: '(小声で)ハイスコア表と、公衆電話の落書き。この店で見たものを思い出せ。', wrong: ['な、なんだよそれ。俺と関係ないじゃん。', 'それで何がわかるのさ。', 'ちょっと、意味わかんないんだけど。'], statements: [
              { t: '俺、ゲームしてただけだって', ev: [] },
              { t: 'PHANTOM？ 知らないね、そんな名前', ev: ['ハイスコア表: 1位 PHANTOM-9 (緑の上着の常連)'] },
              { t: 'あの公衆電話？ 使ったこともないよ', ev: ['公衆電話の落書き: PHANTOM-9 BBS'] },
            ] });
            await say(c, '…ちぇっ。わかったよ。', { g: 'down', shot: 'close' });
            await say(you(), 'メリディアン社のコンピューターに侵入したのは君だな、PHANTOM-9。', { g: 'point', shot: 'ots' });
            await say(c, '…ただのパズルだと思ったんだ。', { g: 'down', shot: 'close' });
            await say(c, 'スーツの外国人が500ドルくれて、警備の表を取ってこいって。', { g: 'shrug' });
            await say(you(), 'その表のせいで、一人の母親が誘拐された。', { g: 'none', shot: 'close' });
            const i = await choose([{ text: '「君を罰しに来たんじゃない。力を貸してくれ」', tag: '説得' }, { text: '「協力しないなら連邦刑務所だ」', tag: '圧力' }]);
            if (i === 0) { await say(c, '…わかった。あの男とのやりとりは、俺の掲示板に全部残ってる。', { g: 'chin', nod: true }); G.stats.talk++; award(30, '少年を説得'); }
            else await say(c, 'ひっ…！ 全部渡すよ。俺の掲示板に記録があるから！', { g: 'both', shot: 'close' });
            await say(c, 'カウンターの端末から入れる。パスワードは自分のメモに残してあるよ。', { g: 'open' });
          }, withHarper({ block: 'arcade' }));
          meet('joey'); fact('会社に侵入したのは17歳のジョーイ。スーツの外国人に500ドルで雇われた。');
        } },
      ]) },
      stepPC('カウンターの端末に侵入する', '少年を雇った男の正体を突き止めるため', 6.1, 3, [5.4, 3], Math.PI / 2, async () => {
        await terminal();
        meet('reznik'); fact('ジョーイの依頼主はアントン・レズニク。通商代表を名乗る外国工作員。');
        fact('レズニクはスターライト・モーテル6号室を拠点にしている。');
        await deduce('掲示板の記録', ['ジョーイを雇ったのはアントン・レズニク', '逆探知した回線の先はスターライト・モーテル6号室'], '次に向かうべき場所は？', ['スターライト・モーテル6号室', '市庁舎', 'メリディアン社'], 0, 'ああ。奴の隠れ家だ。ただし奴は武装してる。先に銃砲店で装備を整えるぞ。');
        await say(N.harper, 'レズニク…通商代表部の男だ。防諜課が前から目をつけてた。奴は武装してる。まず装備を整えるぞ。');
      }),
    ],
  },
  {
    partner: true, no: '第5話', t: '第5話', title: 'モーテル6号室', startRoom: 'arcade',
    recap: '少年を雇った黒幕は外国工作員<b>アントン・レズニク</b>。<br>拠点は<b>スターライト・モーテル6号室</b>だと分かった。',
    goal: '<b>武器を補充し、レズニクの部屋に踏み込んで</b>、博士の監禁場所を突き止める。',
    learned: ['レズニクは貨物船<b>オーロラ号</b>で博士を国外へ運ぶつもり', '出港は<b>今夜0時、第9埠頭</b>'],
    mystery: '船が出るまで時間がない。そして、金庫417の場所をなぜ犯人は最初から知っていたのか。',
    steps: [
      stepOut('銃砲店へ向かうため'),
      stepGo('gun', 'レズニクは武装している。強い武器を受け取るため'),
      { do: '店長から散弾銃を受け取る', why: '危険な相手に備えるため', hint: 'カウンターの奥の店長の前で [E]。', run: async () => {
        Rooms.addNpc('sal', L.sal, { x: 0, z: -4.5, yaw: 0, base: 'hips' });
        await Rooms.spot({ x: 0, z: -2.4, name: N.sal, label: 'E: 店長にバッジを見せる', emote: 'badge', dur: .8 });
        await talk('gun', 'sal', async c => {
          await say(c, 'よう、FBIのお得意さんだ。支局から注文は聞いてるぜ。', { g: 'both', shot: 'wide' });
          await say(c, '12番の散弾銃だ。狭い部屋なら、これ一丁で片がつく。', { g: 'open', shot: 'close' });
          await say(N.harper, '数字キーの1と2で武器を切り替えられる。鍵開け道具とブラックライトも持っていけ。', { g: 'fold' });
        }, withHarper({ block: 'gun' }));
        await Inv.receive('銃砲店の支給品', ['shotgun', 'pick', 'uv']); Inv.refill();
      } },
      stepOut('モーテルへ向かうため'),
      { do: 'モーテルへ行き、6号室の鍵を開ける', why: 'レズニクの部屋を捜索するため', hint: '矢印に沿って走り、モーテルのドア前で [E]。', hint2: '針が緑に入った瞬間に Space。', run: async () => {
        await W.arrive('motel', 'E: 6号室の鍵を開ける');
        await W.emote('crouch', .8);
        await Clue.pick('6号室の鍵');
        await W.openDoor('motel');
        await Rooms.enter('motel');
      } },
      { do: 'スーツケースの中を調べる', why: '行き先の手がかりを見つけるため', hint: 'ベッドの横のスーツケースの前で [E]。', hint2: 'ルーペの縁が緑になった場所をクリック。', run: async () => {
        await Rooms.spot({ x: -2.9, z: 1.15, name: 'スーツケース', label: 'E: しゃがんで開ける', emote: 'crouch', dur: 1 });
        await Clue.search('スーツケースの中', '乗船券', Art.ticket);
        await Clue.bag('乗船券', '▥');
        addEvidence('第9埠頭の乗船券'); fact('スーツケースに第9埠頭の乗船券があった。');
      } },
      { do: 'ブラックライトで机のメモを照らす', why: '白紙のメモに隠し文字があるか調べるため', hint: '右の机の前で [E]。', hint2: '左ボタンを押したまま紙をなぞる。', run: async () => {
        await Rooms.spot({ x: 4.3, z: 2, name: '白紙のメモ', label: 'E: メモを照らす', stand: [4.08, 2], face: Math.PI / 2, emote: 'reach', dur: .8 });
        await Clue.uv(['AURORA', 'PIER 9', '10/14  00:00'], 'オーロラ号、第9埠頭、今夜0時！');
        addEvidence('隠し文字のメモ'); fact('貨物船オーロラ号が今夜0時に第9埠頭から出港する。'); award(70, '暗号メモを解読');
        await deduce('隠し文字', ['スーツケースに第9埠頭の乗船券', '白紙のメモに「AURORA / PIER 9 / 10/14 00:00」'], '博士はいつ、どうやって国外へ運ばれる？', ['今夜0時、第9埠頭から貨物船オーロラ号で', '明日の朝、空港から飛行機で', '今夜、このモーテルから車で'], 0, '時間がない。博士は船に乗せられる前に、どこかに隠されてるはずだ。');
        await say(N.harper, '今夜0時だと…！ 待て、外だ！ 黒い車が走り出した。レズニクだ！');
      } },
      { do: '外に出て、レズニクの車を尾行する', why: '監禁場所まで案内させるため', hint: 'ドアから外に出ると尾行が始まる。', hint2: '黒い車から15〜62mの距離を保って走る。', run: async () => {
        await Rooms.leave('E: 急いで外に出る');
        await howto('tail', HOW.tail);
        for (;;) {
          const ok = await W.tail();
          if (ok) break;
          await fade(true); await wait(200); toast('もう一度、尾行の配置につく。', 'radio'); await fade(false);
        }
        W.place(LOC.docks.x - 18, LOC.docks.z + 11, Math.PI);
        W.placeCarNear(LOC.docks.x - 14, LOC.docks.z + 8);
        award(120, '工作員を尾行'); addEvidence('レズニクの第9埠頭への移動');
        fact('レズニクの車は第9埠頭の倉庫に入った。博士はそこにいる可能性が高い。');
      } },
    ],
  },
  {
    partner: true, no: '第6話', t: '第6話', title: '第9埠頭',
    recap: 'レズニクは貨物船オーロラ号で<b>今夜0時</b>に博士を国外へ連れ出すつもりだ。<br>尾行の結果、<b>第9埠頭の倉庫</b>に入ったことを確認した。',
    goal: '<b>証拠をまとめて突入の許可を取り</b>、HRTと倉庫に突入して博士を救出する。',
    learned: ['マーシュ博士を無事に救出した', '博士は「金庫417のことは、FBIの機密書類にしか書かれていない」と証言した'],
    mystery: '<b>FBIの中に、敵の協力者がいる。</b>',
    steps: [
      stepGo('office', '突入の許可を支局長にもらうため', { do: '支局に戻る' }),
      { do: '事件ボードで証拠をつなげる', why: '誰が何をしたのかを整理して報告するため', hint: '左奥の壁のコルクボードの前で [E]。', hint2: '質問の下の「関連する証拠」に答えが書いてある。', run: async () => {
        await Rooms.spot({ x: -5.2, z: -5, name: '事件ボード', label: 'E: 事件ボードを整理する', stand: [-5.2, -4.95], face: Math.PI, emote: 'reach', dur: .9 });
        await board();
        Rooms.addNpc('chief', L.chief, { x: -3.6, z: -3.7, yaw: -2.2, base: 'hips' });
        await talk('office', 'chief', async c => {
          await say(c, '市議が車と金を受け取り、少年が警備を破り、レズニクが博士を奪った。全部つながったわね。', { g: 'point', shot: 'wide' });
          await say(N.harper, '新人にしちゃ上出来だ。', { g: 'fold', shot: 'side', nod: true });
          await say(c, '貨物船は今夜0時に出る。逃がせば、この国の軍事通信がすべて敵に読まれる。', { g: 'both', shot: 'close' });
          await say(c, `HRT(人質救出部隊)の出動を要請した。${you()}捜査官、あなたが先頭に立ちなさい。`, { g: 'point', shot: 'ots' });
        }, withHarper({ block: 'board' }));
        Rooms.removeNpc('chief');
        await Inv.receive('HRT装備', ['smg', 'flash']); Inv.refill(); G.inv.equip = 'smg';
      } },
      stepOut('第9埠頭へ向かうため'),
      { do: '第9埠頭の倉庫へ行き、突入する', why: '博士を救出するため', hint: '矢印に沿って東の港へ。倉庫の扉の前で [E]。', run: async () => {
        await W.arrive('docks', 'E: HRTに合図して突入する');
        await W.emote('badge', .7);
        await howto('raid', HOW.raid);
        let r;
        for (;;) {
          await fade(true); W.leave(); const q = startRaid(); await fade(false);
          raidDrill();
          r = await q;
          await fade(true); W.enter(); await fade(false);
          if (r.result === 'win') break;
          await info('作戦失敗', r.result === 'hostage' ? '人質に当たってしまいました。撃つ前に、博士が射線にいないか確認しましょう。' : 'あなたが撃たれました。木箱に隠れ、閃光弾 G を使いましょう。', 'もう一度突入する');
          Inv.refill();
        }
        const grade = r.arrests >= 5 ? 'S' : r.arrests >= 3 ? 'A' : r.hp > 45 ? 'B' : 'C';
        award(200 + r.arrests * 40, '人質救出作戦'); Inv.refill();
        await info(`作戦評価 ${grade}`, `所要時間 ${r.time}秒<br>逮捕 ${r.arrests}名 / 無力化 ${r.downs}名<br>命中率 ${r.acc}%<br>残り体力 ${r.hp}`);
        fact('第9埠頭の倉庫からマーシュ博士を救出した。ただしレズニクは逃走した。');
      } },
      stepGo('office', '救出した博士から話を聞くため', { do: '支局に戻る' }),
      { do: '博士の証言を聞く', why: '犯人がなぜ金庫の番号を知っていたか確かめるため', hint: '椅子に座っている博士の前で [E]。', run: async () => {
        Rooms.addNpc('marsh', L.marsh, { x: 1.1, z: -1.5, yaw: -1.5, pose: 'sit', base: 'fold' });
        await Rooms.spot({ x: .25, z: -.85, name: N.marsh, label: 'E: 博士に話しかける', emote: 'crouch', dur: .6 });
        await talk('office', 'marsh', async c => {
          await say(c, `${you()}捜査官…もう誰も来ないと思っていました。娘は？`, { g: 'plead', shot: 'wide' });
          await say(you(), 'エイミーは無事です。あなたの帰りを待っています。', { g: 'open', shot: 'ots' });
          await say(c, 'よかった…。でも聞いてください。金庫417のことは、会社にも家族にも話していません。', { g: 'down', shot: 'close' });
          await say(c, '知っているのは、政府に提出した機密書類だけ。それを読めるのは、FBIのごく一部です。', { g: 'point', shot: 'side' });
          await say(N.harper, '…おい、まさか。', { g: 'away', shot: 'close' });
          await say(c, 'ええ。あなたたちの中に、敵の協力者がいます。', { g: 'none', shot: 'close' });
        }, withHarper({ block: 'marsh' }));
        Rooms.removeNpc('marsh');
        fact('金庫417の情報は、FBIの一部しか読めない機密書類にしかなかった。支局に内通者がいる。');
      } },
    ],
  },
  {
    no: '第7話', t: '第7話', title: '内通者', startRoom: 'office',
    recap: '博士は救出できたが、レズニクは逃げた。<br>犯人が金庫417を知っていたのは、<b>FBI内部の誰かが機密書類を漏らしたから</b>だ。',
    goal: '<b>支局の中を調べ、内通者が誰かを証拠で突き止める。</b>',
    learned: ['機密書類の記録が改ざんされていたのは<b>ハーパー</b>の名義', 'バルティック貿易が、ハーパーの娘ケイティの<b>入院費</b>を払っていた'],
    mystery: 'あなたを育ててくれた相棒が、裏切り者だった。彼はなぜ、そして今どこにいるのか。',
    steps: [
      { do: 'パソコンで機密書類の閲覧記録を調べる', why: '金庫の情報を読んだ人物を絞り込むため', hint: '右の机のパソコンの前で [E]。', hint2: '「深夜」と書かれた行をクリック。', run: async () => {
        await Rooms.spot({ x: 5.5, z: 3.3, name: 'パソコン', label: 'E: 閲覧記録を開く', stand: [4.45, 3.3], face: Math.PI / 2, emote: 'type', dur: 1 });
        await Clue.read('機密書類 M-417 閲覧記録', ['10月2日 09:12 R.ホロウェイ 支局長室で閲覧', '10月5日 14:40 記録保管課 定期点検', '10月9日 23:58 W.ハーパー 深夜に持ち出し(記録を修正済み)', '10月11日 10:05 R.ホロウェイ 返却を確認'], '深夜に持ち出し(記録を修正済み)', '不審な記録を探す。', '深夜に持ち出した記録を発見');
        addEvidence('改ざんされた閲覧記録'); fact('10月9日深夜、W.ハーパー名義で機密書類が持ち出され、記録が修正されていた。');
        await say(you(), '(ハーパー先輩…？ 何かの間違いだ。本人の机を確かめないと)');
      } },
      { do: 'ハーパーの机の引き出しを開ける', why: '本当に先輩なのか確かめるため', hint: '左の手前の机の前で [E]。', run: async () => {
        await Rooms.spot({ x: -5.3, z: 2.2, name: 'ハーパーの机', label: 'E: 引き出しの鍵を開ける', stand: [-4.25, 2.2], face: -Math.PI / 2, emote: 'crouch', dur: .9 });
        await Clue.pick('引き出しの鍵');
        await Clue.read('引き出しの中の請求書', ['聖マリア病院 ケイティ・ハーパー様 入院治療費', '過去12か月の合計 84,000ドル', 'お支払い: バルティック貿易 様より全額入金済み'], 'バルティック貿易', '治療費を払っている相手を探す。', '敵の会社が入院費を払っていた');
        addEvidence('ケイティの入院費請求書'); fact('ハーパーの娘ケイティの入院費84,000ドルを、敵のバルティック貿易が払っていた。');
        await deduce('先輩の秘密', ['機密書類はハーパー名義で深夜に持ち出された', '娘ケイティの入院費84,000ドルをバルティック貿易が支払っていた', 'バルティック貿易は、市議にも裏金を渡していた敵の会社'], 'ハーパーが情報を流した理由として、一番考えられるのは？', ['娘の治療費を払ってもらい、その弱みで脅された', '昇進のため', 'もともと外国のスパイだった'], 0, '(…先輩。本人に確かめるしかない。どこにいるのか、電話を聞こう)', true);
      } },
      { do: '盗聴器でハーパーの電話を聞く', why: '彼が今どこで何をしようとしているか知るため', hint: 'ハーパーの机の電話の前で [E]。', hint2: 'つまみを右へ動かし、75あたりで止める。', run: async () => {
        await Rooms.spot({ x: -5.3, z: 3.1, name: '電話回線', label: 'E: 盗聴器をつなぐ', stand: [-4.25, 3.1], face: -Math.PI / 2, emote: 'type', dur: .8 });
        await Clue.tune(['レズニク「鍵の半分は手に入れた。残りは博士の頭だ」', 'ハーパー「もう十分だろう。娘の治療を続けてくれ」', 'レズニク「最後に博士の居場所を教えろ。夜明けに船が出る」', 'ハーパー「…ルビーズで考えさせてくれ」']);
        addEvidence('ハーパーとレズニクの通話'); fact('ハーパーはレズニクに脅されていた。ルビーズ・ダイナーへ向かっている。');
        await say(you(), '(先輩…。本人に確かめるしかない)');
      } },
      stepOut('ルビーズ・ダイナーへ急ぐため'),
    ],
  },
  {
    no: '最終話', t: '最終話', title: '夜明けの港',
    recap: '内通者は、あなたの教育係<b>ハーパー</b>だった。<br>娘の治療費を握られ、レズニクに機密を流していた。今、彼はルビーズ・ダイナーにいる。',
    goal: '<b>ハーパーと向き合い、夜明けに出る船を止めて、レズニクを逮捕する。</b>',
    learned: [], mystery: '', finale: true,
    steps: [
      stepGo('diner', 'ハーパー本人に真実を確かめるため'),
      { do: 'ボックス席のハーパーと話をつける', why: '何があったのか、レズニクがどこにいるのか聞くため', hint: '手前のボックス席に座るハーパーの前で [E]。', run: async () => {
        Rooms.addNpc('harper', L.harper, { x: 1.02, z: -.8, yaw: -Math.PI / 2, pose: 'sit', base: 'table' }, N.harper);
        Rooms.cur.npcs.harper.face = false;
        await Rooms.spot({ x: .4, z: .85, name: N.harper, label: 'E: 向かいの席に座る', emote: 'reach', dur: .6 });
        await talk('diner', 'harper', async c => {
          await say(c, '…来ると思ったよ。お前は俺が育てた捜査官だからな。', { g: 'down', shot: 'wide' });
          await say(you(), 'なぜです、先輩。', { g: 'plead', shot: 'close' });
          await say(c, 'ケイティの病気の治療費だ。保険は打ち切られ、俺の給料じゃ1か月も持たなかった。', { g: 'away', shot: 'close' });
          await say(c, 'ある日、親切な貿易会社が全額払ってくれた。気づいた時には、もう首輪をつけられていた。', { g: 'chin', shot: 'side' });
          await say(c, 'エイミーを見た時、自分が何をしたか分かった。俺にも娘がいるのにな。', { g: 'down', shot: 'close' });
          await say(you(), 'レズニクはどこです？', { g: 'point', shot: 'ots' });
          await say(c, '第9埠頭だ。別の船で夜明けに逃げる。手下もいる。', { g: 'point', shot: 'close' });
          const i = await choose([{ text: '「あなたを逮捕します。…でも、証言してください」', tag: '法に従う' }, { text: '「一緒に来てください。最後は自分でけじめをつけて」', tag: '信じる' }]);
          G.harperChoice = i;
          if (i === 0) await say(c, 'それでいい。手錠は、レズニクを捕まえてからにしてくれ。無線で援護する。', { g: 'open', nod: true });
          else await say(c, 'ありがとよ、相棒。これが俺の最後の仕事だ。', { g: 'open', nod: true, shot: 'close' });
        }, { block: 'dinerSeat' });
        fact('ハーパーは娘の治療費で脅されていたと告白した。レズニクは第9埠頭で船を待っている。');
      } },
      stepOut('港へ急ぐため'),
      { do: '第9埠頭へ行き、レズニクの手下を制圧する', why: '船が出る前にレズニクを押さえるため', hint: '矢印に沿って港へ。着いたら [R] で構え、[Space] で撃つ。照準は自動で敵に合う。', hint2: '[Q] で投降を呼びかけ、手を上げたら近づいて [E] で手錠。', run: async () => {
        await W.arrive('docks', 'E: 突入の合図を出す');
        await W.emote('badge', .5);
        Inv.refill();
        const D = LOC.docks;
        W.crates([[D.x - 4, D.z + 7, 2.2, 1.4, 1.3], [D.x + 4.5, D.z + 8, 1.6, 1.6, 1.2], [D.x - 9, D.z + 12, 2.4, 2.4, 2.4], [D.x + 9.5, D.z + 11.5, 1.6, 3.2, 1.3],
          [D.x - 3, D.z + 16.5, 2.4, 1.4, 1.3], [D.x + 3, D.z + 17, 1.8, 1.8, 1.4], [D.x + 8, D.z + 16.5, 2.2, 1.6, 1.3], [D.x, D.z + 12, 1.4, 1.4, 1.1]]);
        toast('ハーパー(無線)「木箱の陰に入れ。[C] で物陰、[R] で顔を出して撃て。弾は自動で敵に合う。」', 'radio', 7500);
        await W.firefight(3, D.x, D.z + 19, 'レズニクの手下', { at: [[D.x - 3, D.z + 18.5], [D.x + 3, D.z + 19], [D.x + 8, D.z + 18.5]] });
        award(180, '港の制圧');
      } },
      { do: 'レズニクを逮捕する', why: 'この事件を終わらせるため', hint: '黄色い印の男に近づいて、[Q] で投降させ、[E] で手錠。', run: async () => {
        await W.firefight(1, LOC.docks.x + 8, LOC.docks.z + 14, 'レズニク', { hp: 240 });
        await info('確保', '<b>アントン・レズニクを逮捕した。</b><br>これで暗号「ケストレル」の鍵を取り戻せる。足元のケースを確保しよう。');
        fact('アントン・レズニクを逮捕した。');
        await W.arrive({ x: LOC.docks.x + 8, z: LOC.docks.z + 12, name: '鍵の入ったケース', direct: true, h: 1.5 }, 'E: ケースを確保する');
        await W.emote('crouch', .8);
        await Clue.bag('暗号鍵のケース', '▣');
        addEvidence('暗号鍵のケース');
      } },
      stepGo('office', '事件を報告するため', { do: '支局に戻って報告する' }),
      { do: '支局長に最後の報告をする', why: '事件を締めくくるため', hint: '奥の支局長の前で [E]。', run: async () => {
        Rooms.addNpc('chief', L.chief, { x: 2.1, z: -2.45, yaw: -.9, base: 'hips' });
        await Rooms.spot({ x: 1.5, z: -1.75, name: N.chief, label: 'E: 報告する', emote: 'badge', dur: .7 });
        await talk('office', 'chief', async c => {
          await say(c, 'よくやったわ。市議は起訴、レズニクは拘束。暗号も守られた。', { g: 'open', shot: 'wide' });
          if (G.harperChoice === 0) await say(c, 'ハーパーは全てを証言した。刑務所に入るけれど、娘の治療は職員基金で続けられる。', { g: 'down', shot: 'close' });
          else await say(c, 'ハーパーは港であなたを援護し、そのまま自首した。娘の治療は職員基金で続けられる。', { g: 'down', shot: 'close' });
          await say(you(), '先輩は、最後は捜査官でした。', { g: 'away', shot: 'close' });
          await say(c, 'ジョーイは保護観察のまま、うちの技術顧問になるそうよ。博士もエイミーの元へ帰った。', { g: 'open', shot: 'side' });
          await say(c, `${you()}特別捜査官。この街にはまだ事件が山ほどある。頼りにしてるわ。`, { g: 'point', shot: 'ots' });
        });
      } },
    ],
  },
];

// Mugshot-style booking record each time a suspect is handed over
W.onBook = (name, charge, n) => new Promise(done => {
  const s = sheet(`<div class="book"><div class="mug"><div class="board">HARLOW FBI<br><b>${String(n).padStart(4, '0')}</b><br>${new Date(1984, 9, 20 + n).toLocaleDateString('ja-JP')}</div></div>
    <div class="bookInfo"><small>収監記録</small><h2>${name}</h2><p>容疑: ${charge}</p><p>逮捕者: ${G.char.name} 捜査官</p><p>これまでの連行: <b>${n}人</b></p></div></div><button class="btn pri" style="width:100%">引き渡す</button>`);
  sfx.good();
  s.querySelector('button').onclick = () => { s.close(); done(); };
});
const PART2_NEED = 5;
const part2Ready = () => (G.booked || 0) >= PART2_NEED && G.xp >= 600;
function freeObjective() {
  if (G.mission !== MISSIONS.length) return;
  const n = Math.min(G.booked || 0, PART2_NEED), xp = Math.min(G.xp, 600);
  $('objT').textContent = '自由捜査';
  $('objD').textContent = `次の任務の条件: 犯人を${PART2_NEED}人連行 (${n}/${PART2_NEED})・主任捜査官 (${xp}/600 XP)`;
}
function waitPart2() {
  return new Promise(res => {
    const iv = setInterval(() => {
      freeObjective();
      if (part2Ready() && !G.ui && !W.zone()) { clearInterval(iv); res(); }
    }, 1000);
  });
}
export async function runStory() {
  const ALL = MISSIONS.concat(PART2);
  while (G.mission < ALL.length) {
    if (G.mission === MISSIONS.length) { await afterPart1(); await waitPart2(); await callToPart2(); }
    const c = ALL[G.mission];
    Rooms.partner = c.partner ? L.harper : null;
    await chapterCard(c);
    // Resuming from a save: put the player where this chapter begins
    if (c.startRoom && !Rooms.cur) await Rooms.enter(c.startRoom);
    if (c.no === '第9話' && !Rooms.cur) await Rooms.enter('office');
    W.enter();
    await fade(false);
    Q.begin(c);
    for (let i = 0; i < c.steps.length; i++) {
      Q.step(i);
      await c.steps[i].run();
      Q.done();
      await wait(650);
    }
    G.mission++;
    if (G.mission <= ALL.length) W.pay?.(c.finale || c.finale2 ? 1000 : 300, `${c.no}の捜査手当`);
    save();
    if (c.finale2) { toast('第2部「東ベルリン」完了', 'good', 7000); }
    else if (c.finale) await info('事件解決', `ハーロウ連続事件は幕を閉じた。<br><br><b>${you()} / ${G.xp} XP</b><br>街ではこれからも事件が起きます。自由に見回りを続けましょう。`, '街へ戻る');
    else toast(`${c.no}「${c.title}」完了  分かったことは Tab の事件ファイルへ`, 'good', 7000);
  }
  Q.end();
}
async function afterPart1() {
  Q.end();
  if (Rooms.cur) await Rooms.leave('E: 外に出て、街の見回りへ');
  if (!G.seen?.radio) {
    G.seen = G.seen || {}; G.seen.radio = 1; save();
    await info('ここからは自由捜査', '物語はひと区切りです。ここからはハーロウの街を自由に走り回れます。<br><br><b>無線事件</b>が時々入ります。画面右上に「無線」と出たら <kbd>T</kbd> で応答してください。<br>・逃走車: 赤い車の近くを走り続けると停車させられる<br>・ひったくり: 走って近づき <kbd>E</kbd> で確保<br>・武装強盗: <kbd>Space</kbd> で撃ち、<kbd>Q</kbd> で投降させ、<kbd>E</kbd> で手錠<br><br><b>逮捕した犯人は、手錠 → 連行 → 公用車の後部座席 → 支局の留置場で引き渡し</b>まで行うと「連行」の記録になります。<br><br><b>次の任務の条件:</b> 犯人を${PART2_NEED}人連行し、主任捜査官 (600 XP) になること。左上に進み具合が出ます。', '街へ出る');
  }
  freeObjective();
}
// The office calls you back in when you're ready for the next case
async function callToPart2() {
  toast('無線: 支局よりハーロウ全車へ。…いや、あなた個人宛てよ。至急、支局に戻って。', 'radio', 9000);
  await W.arrive('office', 'E: 支局に入る');
  await W.openDoor('office');
  await Rooms.enter('office');
}
