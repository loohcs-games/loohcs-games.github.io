import { G, THREE, renderer, camera, input, endFrameInput, save, load, canvas, relock, present } from './core.js';
import { SKINS, HAIRC, COATS, TIES, HAIRS, HAIRC_ALL, OUTFITS, GLASSES, BEARDS, SHIRTS, PANTS, BUILDS, charLook } from './actors.js';
import { $, raw, sheet, fade, say, choose, cine, award, info } from './ui.js';
import { W } from './world.js';
import { Studio } from './stage.js';
import { rangeTest } from './range.js';
import { Inv } from './weapons.js';
import { Q } from './quest.js';
import { Rooms } from './rooms.js';
import { runStory, MISSIONS, PEOPLE } from './story.js';
import { startRaid, raidDebug } from './raid.js';
import { sfx } from './audio.js';
import { City } from './city.js';

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, .1); last = now;
  let ts = 1;
  if (G.hitstop > 0) { G.hitstop -= dt; ts = .06; } else if (G.slowmo > 0) { G.slowmo -= dt; ts = .32; }
  if (G.tick && !G.paused) G.tick(dt * ts);
  if (G.view) present(G.view.scene, G.view.camera);
  $('clickHint').hidden = !(G.lockable && !G.ui && !G.paused && !G.noLock && document.pointerLockElement !== canvas);
  endFrameInput();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function pauseMenu() {
  if (G.paused) return;
  G.paused = true; pausedAt = performance.now(); input.keys = {};
  const S = G.settings;
  const s = sheet(`<div class="pausebox"><h2>一時停止</h2>
    <label>マウス感度 <span id="sv">${S.sens.toFixed(1)}</span></label><input id="sens" type="range" min=".3" max="2.5" step=".1" value="${S.sens}">
    <label><input id="inv" type="checkbox" ${S.invert ? 'checked' : ''} style="width:auto"> 上下の視点を反転</label>
    <label>操作</label><div class="pausegrid">
    <div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 移動 / 運転</div><div><kbd>Shift</kbd> 走る</div>
    <div><kbd>Ctrl</kbd> ゆっくり歩く</div><div><kbd>Space</kbd> ジャンプ / ハンドブレーキ</div>
    <div><kbd>F</kbd> 車の乗り降り</div><div><kbd>V</kbd> 公用車を呼ぶ</div>
    <div><kbd>C</kbd> 車内視点</div><div><kbd>E</kbd> 調べる / 入る</div>
    <div><kbd>T</kbd> 無線に応答</div><div><kbd>M</kbd> 地図</div><div><kbd>I</kbd> 持ち物</div><div><kbd>H</kbd> ヒント</div><div><kbd>R</kbd> 銃を構える/戻す</div><div><kbd>Space</kbd> 撃つ (構え中)</div><div><kbd>←</kbd><kbd>→</kbd> 視点を回す</div><div><kbd>Q</kbd> 投降勧告</div><div><kbd>Tab</kbd> 事件ファイル</div></div>
    <button class="btn pri" style="width:100%;margin-top:14px">ゲームに戻る</button></div>`);
  s.querySelector('#sens').oninput = e => { S.sens = +e.target.value; s.querySelector('#sv').textContent = S.sens.toFixed(1); };
  s.querySelector('#inv').onchange = e => { S.invert = e.target.checked; };
  s.querySelector('button').onclick = () => { G.paused = false; s.close(); save(); relock(true); };
}
let pausedAt = 0;
addEventListener('keydown', e => {
  if (e.code !== 'Escape' || e.repeat) return;
  if (G.paused) { if (performance.now() - pausedAt > 300) document.querySelector('.pausebox .btn')?.click(); }
  else if (G.lockable && !G.ui) pauseMenu();
});
// Pressing Esc while the mouse is captured releases it: treat that as "pause"
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && G.lockable && !G.ui && !G.paused) pauseMenu();
});

const BACKGROUNDS = [
  ['soldier', '元海兵隊', '射撃の腕に優れ、突入作戦で有利。', 'shoot'],
  ['account', '公認会計士', '資料分析に優れ、不正な金の流れに強い。', 'analysis'],
  ['cop', '元市警刑事', '尋問と説得に優れ、投降を促しやすい。', 'talk'],
  ['engineer', '電話会社の技師', '通信と機械に詳しく、端末解析に強い。', 'tech'],
];

function title() {
  const saved = load();
  const t = raw(`<div class="stripes"><i></i><i></i><i></i></div><small>FEDERAL CASE FILE / 1984</small><h1>連邦捜査官<br>1984</h1>
    <p>冷戦下のハーロウ・シティ。誘拐、汚職、ハッカー、外国スパイ。ひとりの新人捜査官が、街に隠された陰謀を追う。</p>
    <button class="btn pri" id="new">新しく捜査官になる</button>
    ${saved ? '<button class="btn" id="cont">続きから</button>' : ''}
    <a class="backList" href="../../">← ゲーム一覧にもどる</a>`, 'title');
  t.querySelector('#new').onclick = async () => { sfx.good(); await fade(true); t.close(); await creator(); };
  if (saved) t.querySelector('#cont').onclick = async () => {
    sfx.good(); await fade(true); t.close();
    Object.assign(G, { char: saved.char, stats: saved.stats, xp: saved.xp, mission: saved.mission, evidence: saved.evidence, solved: saved.solved || 0, tut: saved.tut || {}, seen: saved.seen || {}, settings: saved.settings || G.settings, inv: saved.inv, notes: saved.notes || [], people: saved.people || [], harperChoice: saved.harperChoice, booked: saved.booked || 0, cash: saved.cash || 0, owned: saved.owned || {}, records: saved.records || {}, collected: saved.collected || [], wantedDone: saved.wantedDone || [], saidHints: saved.saidHints || [] });
    begin();
  };
}

const PERSONAS = [
  ['calm', '冷静沈着', 'どんな現場でも慌てない。分析 +1', 'analysis'],
  ['warm', '人情家', '誰とでも打ち解ける。尋問 +1', 'talk'],
  ['bold', '向こう見ず', '迷わず前に出る。射撃 +1', 'shoot'],
  ['geek', '機械マニア', '無線も電話も分解できる。技術 +1', 'tech'],
];
const ORIGINS = [['ny', 'ニューヨーク出身'], ['tx', 'テキサス出身'], ['ca', 'カリフォルニア出身'], ['il', 'シカゴ出身'], ['la', 'ルイジアナ出身']];
const PRESETS = [
  { label: '刑事ドラマ風', body: 'm', skin: SKINS[1], hairStyle: 'slick', hairC: HAIRC_ALL[1], beard: 'mustache', glasses: 'aviator', outfit: 'trench', coat: '#b59a63', shirt: '#e8e2d2', tie: '#7d2820', pants: '#5a4330', build: 'mid' },
  { label: 'マイアミ風', body: 'm', skin: SKINS[2], hairStyle: 'mullet', hairC: HAIRC_ALL[2], beard: 'stubble', glasses: 'shades', outfit: 'suit', coat: '#e8e2d2', shirt: '#f0d9d9', tie: '#f0d9d9', pants: '#e8e2d2', build: 'slim' },
  { label: '堅物の捜査官', body: 'f', skin: SKINS[3], hairStyle: 'bob', hairC: HAIRC_ALL[0], beard: 'none', glasses: 'round', outfit: 'suit', coat: '#2f3d52', shirt: '#e8e2d2', tie: '#7d2820', pants: '#22242b', build: 'mid' },
  { label: '現場叩き上げ', body: 'm', skin: SKINS[4], hairStyle: 'short', hairC: HAIRC_ALL[0], beard: 'beard', glasses: 'none', outfit: 'leather', coat: '#4a3020', shirt: '#2f2a26', tie: '#2f2a26', pants: '#2d3f5e', build: 'broad' },
];
async function creator() {
  const c = { name: 'ジョーダン・ケイ', body: 'f', skin: SKINS[3], hairStyle: 'afro', hairC: HAIRC_ALL[0], coat: COATS[0], tie: TIES[0], shirt: SHIRTS[0], pants: PANTS[0], outfit: 'suit', glasses: 'none', beard: 'none', build: 'mid', height: 1, bg: 'soldier', persona: 'calm', origin: 'ny' };
  Studio.open();
  const swatches = (key, list) => list.map(v => `<button class="sw" data-k="${key}" data-v="${v}" style="background:${v}" aria-label="${v}"></button>`).join('');
  const texts = (key, list) => list.map(([v, l]) => `<button data-k="${key}" data-v="${v}">${l}</button>`).join('');
  const TABS = [['base', '基本'], ['face', '顔と髪'], ['wear', '服装'], ['story', '経歴']];
  const p = raw(`<h2>捜査官を作成</h2>
    <div class="ctabs">${TABS.map(([k, l]) => `<button data-tab="${k}">${l}</button>`).join('')}</div>
    <div class="cpane" data-pane="base">
      <label>氏名</label><input id="nm" maxlength="14" value="${c.name}">
      <label>おすすめの見た目</label><div class="opts">${PRESETS.map((q, i) => `<button data-preset="${i}">${q.label}</button>`).join('')}<button data-random="1">おまかせ</button></div>
      <label>体つき</label><div class="opts">${texts('body', [['f', 'タイプA'], ['m', 'タイプB']])}</div>
      <label>体格</label><div class="opts">${texts('build', BUILDS)}</div>
      <label>身長</label><div class="opts">${texts('height', [['.94', '低め'], ['1', '標準'], ['1.06', '高め']])}</div>
      <label>肌の色</label><div class="opts">${swatches('skin', SKINS)}</div>
    </div>
    <div class="cpane" data-pane="face">
      <label>髪型</label><div class="opts">${texts('hairStyle', HAIRS)}</div>
      <label>髪の色</label><div class="opts">${swatches('hairC', HAIRC_ALL)}</div>
      <label>ひげ</label><div class="opts">${texts('beard', BEARDS)}</div>
      <label>メガネ</label><div class="opts">${texts('glasses', GLASSES)}</div>
    </div>
    <div class="cpane" data-pane="wear">
      <label>服装</label><div class="opts">${texts('outfit', OUTFITS)}</div>
      <label>上着の色</label><div class="opts">${swatches('coat', [...COATS, '#e8e2d2', '#4a3020', '#2b2e36', '#7c3f52'])}</div>
      <label>シャツの色</label><div class="opts">${swatches('shirt', SHIRTS)}</div>
      <label>ネクタイ</label><div class="opts">${swatches('tie', [...TIES, '#f0d9d9', '#e0b24a'])}</div>
      <label>ズボン</label><div class="opts">${swatches('pants', PANTS)}</div>
    </div>
    <div class="cpane" data-pane="story">
      <label>FBIに入る前の経歴</label><div class="opts">${texts('bg', BACKGROUNDS.map(b => [b[0], b[1]]))}</div><div class="bgdesc" id="bd"></div>
      <label>性格</label><div class="opts">${texts('persona', PERSONAS.map(q => [q[0], q[1]]))}</div><div class="bgdesc" id="pd"></div>
      <label>出身地</label><div class="opts">${texts('origin', ORIGINS)}</div>
      <div class="statbox" id="sb"></div>
    </div>
    <div class="turn"><button id="tl">◀ 回す</button><button id="tr">回す ▶</button></div>
    <button class="btn pri" id="go">FBIへ志願する</button>`, 'creator');
  const statsFor = () => {
    const s = { shoot: 1, analysis: 1, talk: 1, tech: 1 };
    s[BACKGROUNDS.find(b => b[0] === c.bg)[3]] += 2; s[PERSONAS.find(q => q[0] === c.persona)[3]] += 1;
    return s;
  };
  const sync = () => {
    p.querySelectorAll('.opts button[data-k]').forEach(b => b.classList.toggle('on', String(c[b.dataset.k]) === b.dataset.v));
    p.querySelector('#bd').textContent = BACKGROUNDS.find(b => b[0] === c.bg)[2];
    p.querySelector('#pd').textContent = PERSONAS.find(q => q[0] === c.persona)[2];
    const s = statsFor(), bar = n => '■'.repeat(n) + '□'.repeat(5 - n);
    p.querySelector('#sb').innerHTML = `<b>能力</b><span>射撃 ${bar(s.shoot)}</span><span>分析 ${bar(s.analysis)}</span><span>尋問 ${bar(s.talk)}</span><span>技術 ${bar(s.tech)}</span>`;
    Studio.set(charLook(c));
  };
  const tab = k => {
    p.querySelectorAll('.ctabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === k));
    p.querySelectorAll('.cpane').forEach(x => { x.hidden = x.dataset.pane !== k; });
    Studio.view(k === 'face' ? 'face' : 'full');
  };
  p.querySelectorAll('.ctabs button').forEach(b => b.onclick = () => { sfx.tick(); tab(b.dataset.tab); });
  p.querySelectorAll('.opts button[data-k]').forEach(b => b.onclick = () => {
    c[b.dataset.k] = b.dataset.k === 'height' ? +b.dataset.v : b.dataset.v; sfx.tick(); sync();
  });
  p.querySelectorAll('[data-preset]').forEach(b => b.onclick = () => { Object.assign(c, PRESETS[+b.dataset.preset]); sfx.good(); sync(); });
  const pick = a => a[Math.floor(Math.random() * a.length)];
  p.querySelector('[data-random]').onclick = () => {
    Object.assign(c, { body: pick(['f', 'm']), build: pick(BUILDS)[0], skin: pick(SKINS), hairStyle: pick(HAIRS)[0], hairC: pick(HAIRC_ALL), beard: pick(BEARDS)[0], glasses: pick(GLASSES)[0], outfit: pick(OUTFITS)[0], coat: pick(COATS), shirt: pick(SHIRTS), tie: pick(TIES), pants: pick(PANTS) });
    sfx.good(); sync();
  };
  p.querySelector('#tl').onclick = () => Studio.turn(-.7);
  p.querySelector('#tr').onclick = () => Studio.turn(.7);
  c.height = 1; tab('base'); sync();
  await fade(false);
  await new Promise(r => { p.querySelector('#go').onclick = r; });
  c.name = p.querySelector('#nm').value.trim() || '名無しの捜査官';
  sfx.good(); await fade(true); p.close(); Studio.close();
  G.char = c;
  G.stats = statsFor();
  G.xp = 0; G.mission = 0; G.evidence = []; G.solved = 0; G.seen = {}; G.notes = []; G.people = []; G.inv = null; Inv.init();
  await academy();
  begin();
}

async function academy() {
  G.view = null; renderer.clear(); cine(true);
  await fade(false);
  await say('クアンティコ 教官', `${G.char.name}。ここはFBIアカデミーだ。バッジを渡す前に、お前を試す。`);
  const a = await choose([{ text: '容疑者の自白より、裏づけの証拠を優先する', tag: '分析' }, { text: 'まず相手の話を聞き、信頼を築く', tag: '尋問' }, { text: '通信記録を押さえ、相手の動きを読む', tag: '技術' }], 'クアンティコ 教官', '問一。捜査で最も大切にすることは？');
  G.stats[['analysis', 'talk', 'tech'][a]]++;
  await say('クアンティコ 教官', 'よし。次は射撃場だ。これがお前の銃になる。銃を抜く判断は一瞬だぞ。');
  await fade(true); cine(false); $('dlg').hidden = true;
  const hit = await rangeTest();
  cine(true); await fade(false);
  if (hit >= 8) G.stats.shoot += 2; else if (hit >= 4) G.stats.shoot++;
  await say('クアンティコ 教官', `10枚中${hit}枚命中。${hit >= 8 ? '見事だ。HRTが欲しがるだろう。' : hit >= 4 ? '合格だ。' : '実戦までにもっと撃ち込め。'}`);
  await say('クアンティコ 教官', '合衆国憲法を守ると誓うか。');
  await choose(['誓います。']);
  await new Promise(r => {
    const s = sheet(`<div class="badge"><h3>SPECIAL AGENT</h3><p><b style="font-size:24px">${escapeHtml(G.char.name)}</b><br>配属: ハーロウ支局<br>1984年10月13日</p><button class="btn pri" style="width:100%">任務に就く</button></div>`);
    s.querySelector('button').onclick = () => { sfx.good(); s.close(); r(); };
  });
  await Inv.receive('FBI捜査官の標準装備', ['revolver', 'badge', 'cuffs', 'kit']);
  cine(false);
  await fade(true);
}
const escapeHtml = t => t.replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

const caseFile = () => Q.file(PEOPLE);
W.onFile = caseFile;

async function begin() {
  Inv.init();
  save();
  W.enter();
  City.start();
  await fade(false);
  await runStory();
}

addEventListener('keydown', e => { if (e.code === 'KeyH' && !e.repeat && e.target.tagName !== 'INPUT' && G.lockable && !G.ui && !G.paused) Q.hint(); });
window.__fbi = { Rooms, Q, Inv, G, W, MISSIONS, startRaid, raidDebug, input, render: () => { if (G.tick) G.tick(.016); if (G.view) present(G.view.scene, G.view.camera); }, begin };
W.init();
import('./world.js').then(({ scene }) => {
  G.view = { scene, camera };
  camera.position.set(5, 3.2, 74); camera.lookAt(-24, 13, -22);
  title();
});
