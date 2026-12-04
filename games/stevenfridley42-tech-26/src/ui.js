// 画面表示・操作・チュートリアル・設定
import { V3, SURFACE, DAY_LEN, $, clamp, renderer, camera, P, S, toast } from './core.js';
import { groundH, dens, DEN_R, biomeName, timeOfDay, timeLabel, wrecks, worldTreasures, chests } from './world.js';
import { questHTML, questWantsWreck, renderSkills, renderDex, sk, currentQuest } from './progress.js';
import { prey, spawnPrey, PREY, sharks } from './creatures.js';
import { STAGES, reach, currentTarget, grabState, tryGrab, doInk, look, inks, armsLeft, ARMS } from './octopus.js';
import { Sfx } from './audio.js';

// ================= 入力 =================
let locked = false;
const keys = S.keys;
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (['Space', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (S.menu && (e.code === 'Escape' || e.code === S.menu.key)) { e.preventDefault(); closeMenu(); return; }
  if (!S.running || S.paused || !P.alive || S.menu) return;
  if (e.code === 'KeyK' && !e.repeat) { openMenu('skillScreen', 'KeyK'); return; }
  if (e.code === 'Tab' && !e.repeat) { openMenu('dexScreen', 'Tab'); return; }
  if (e.code === 'KeyE' && !e.repeat) { P.camo = !P.camo; toast(P.camo ? '擬態した（じっとしていると見つかりにくい）' : '擬態をといた'); }
  if (e.code === 'KeyQ' && !e.repeat) doInk();
  if (e.code === 'KeyH') $('help').classList.toggle('hidden');
  if (e.code === 'KeyT' && S.tutorial && !S.tutorial.done) finishTutorial(true);
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; S.mouseDown = false; });
renderer.domElement.addEventListener('mousedown', (e) => {
  if (!S.running || !P.alive || S.paused || S.menu) return;
  if (!locked) tryLock();
  if (e.button === 0) { S.mouseDown = true; tryGrab(); }
});
addEventListener('mouseup', () => { S.mouseDown = false; });
// マウスを固定できたときは動かした分だけ回る。固定できないブラウザでも、
// カーソルを動かせば回り、画面の端に置いておけばその方向へ回り続ける（360度見回せる）
const cursor = { x: 0.5, y: 0.5, inside: false };
addEventListener('mousemove', (e) => {
  cursor.x = e.clientX / innerWidth; cursor.y = e.clientY / innerHeight; cursor.inside = true;
  if (!S.running || S.paused || !P.alive || S.menu) return;
  look(e.movementX, e.movementY);
});
document.addEventListener('mouseleave', () => { cursor.inside = false; });
export function edgeTurn(dt) {
  if (!S.running || S.paused || !P.alive || S.menu) return;
  // 矢印キーでも見回せる
  const kx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), ky = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
  if (kx || ky) look(kx * 900 * dt, ky * 600 * dt);
  if (locked || !cursor.inside) return;
  const edge = 0.12;
  const ex = cursor.x < edge ? -(edge - cursor.x) / edge : cursor.x > 1 - edge ? (cursor.x - (1 - edge)) / edge : 0;
  const ey = cursor.y < edge ? -(edge - cursor.y) / edge : cursor.y > 1 - edge ? (cursor.y - (1 - edge)) / edge : 0;
  if (ex || ey) look(ex * 1100 * dt, ey * 500 * dt);
}
document.addEventListener('pointerlockchange', () => {
  const was = locked;
  locked = document.pointerLockElement === renderer.domElement;
  $('lockHint').classList.toggle('hidden', locked || !S.running || S.paused);
  // メニューを開くために外した時は一時停止画面を出さない
  if (was && !locked && S.running && P.alive && !S.menu) setPaused(true);
});
document.addEventListener('pointerlockerror', () => lockFailed());
export function setPaused(v) {
  S.paused = v;
  $('pauseScreen').classList.toggle('hidden', !v);
  $('lockHint').classList.toggle('hidden', locked || !S.running || v);
  if (v) { for (const k in keys) keys[k] = false; S.mouseDown = false; loadSettingsUI(); }
}
// マウスを画面に固定する（Chrome は加速なしの生の動きを優先）
export function tryLock() {
  const el = renderer.domElement;
  if (!el.requestPointerLock || locked) return;
  const plain = () => { try { const r2 = el.requestPointerLock(); r2?.catch?.(() => lockFailed()); } catch { lockFailed(); } };
  try {
    const r = el.requestPointerLock({ unadjustedMovement: true });
    if (r && r.catch) r.catch((err) => { if (err && err.name === 'NotSupportedError') plain(); else lockFailed(); });
  } catch { plain(); }
}
let lockHintShown = false;
function lockFailed() {
  $('lockHint').classList.toggle('hidden', locked || !S.running || S.paused);
  if (lockHintShown) return;
  lockHintShown = true;
  const embedded = window.top !== window;
  toast(embedded ? 'この画面ではマウスを固定できません。Chrome や Safari で開くと固定できます' : 'もう一度画面をクリックするとマウスが固定されます');
}
function lockAndGo() { Sfx.init(); Sfx.setVolume(S.settings.vol); tryLock(); $('lockHint').classList.toggle('hidden', locked); }

// ================= 能力・図鑑メニュー（ゲームは止まる） =================
function openMenu(id, key) {
  S.menu = { id, key };
  S.paused = true;
  for (const k in keys) keys[k] = false; S.mouseDown = false;
  if (id === 'skillScreen') renderSkills(); else renderDex();
  $(id).classList.remove('hidden');
  document.exitPointerLock?.();
}
function closeMenu() {
  if (!S.menu) return;
  $(S.menu.id).classList.add('hidden');
  S.paused = false;
  setTimeout(() => { S.menu = null; }, 0);
  tryLock();
}
document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = closeMenu; });
export { openMenu, closeMenu };

// ================= 設定 =================
function loadSettingsUI() {
  $('setSens').value = S.settings.sens; $('setInvert').checked = S.settings.invert;
  $('setFov').value = S.settings.fov; $('setVol').value = S.settings.vol;
}
function saveSettings() {
  S.settings.sens = +$('setSens').value; S.settings.invert = $('setInvert').checked;
  S.settings.fov = +$('setFov').value; S.settings.vol = +$('setVol').value;
  Sfx.setVolume(S.settings.vol);
  localStorage.setItem('tako-settings', JSON.stringify(S.settings));
}
['setSens', 'setInvert', 'setFov', 'setVol'].forEach((id) => $(id).addEventListener('input', saveSettings));

// ================= 開始・終了の画面 =================
export const hooks = { reset: null };
function begin(withTutorial) {
  $('startScreen').classList.add('hidden');
  $('hud').style.display = 'block';
  S.running = true;
  hooks.reset();
  if (withTutorial) startTutorial();
  else toast('ここはきみの巣。おなかがすいたら外で狩りをしよう', 'good');
  lockAndGo();
}
$('tutBtn').onclick = () => begin(true);
$('startBtn').onclick = () => begin(false);
$('resumeBtn').onclick = () => { setPaused(false); lockAndGo(); };
$('tutAgainBtn').onclick = () => { setPaused(false); hooks.reset(); startTutorial(); lockAndGo(); };
$('retryBtn').onclick = () => { hooks.reset(); $('overScreen').classList.add('hidden'); lockAndGo(); };
if (localStorage.getItem('tako-tutorial-done')) $('startBtn').parentNode.insertBefore($('startBtn'), $('tutBtn'));

function bestRecord() { try { return JSON.parse(localStorage.getItem('tako-best')) || null; } catch { return null; } }
export function showBest() {
  const b = bestRecord();
  const s = b ? `これまでの最高記録：${b.days}日 生きのびた（${b.stage}）` : '';
  $('bestText').textContent = s; $('bestText2').textContent = s;
}
S.onDie = (cause) => {
  const days = Math.floor(P.time / DAY_LEN) + 1;
  const b = bestRecord();
  const isBest = !b || days > b.days || (days === b.days && P.stage > STAGES.findIndex((s) => s.name === b.stage) + 1);
  if (isBest) localStorage.setItem('tako-best', JSON.stringify({ days, stage: STAGES[P.stage - 1].name }));
  showBest();
  setTimeout(() => {
    document.exitPointerLock?.();
    $('overTitle').textContent = cause === '飢え' ? 'おなかがすいて力つきた…' : `${cause}…力つきた`;
    $('overText').innerHTML = `生きのびた日数：<b>${days}日</b><br>大きさ：<b>${STAGES[P.stage - 1].name}</b><br>食べた数：<b>${P.eaten}匹</b>${isBest ? '<br>🎉 最高記録！' : ''}`;
    $('overScreen').classList.remove('hidden');
  }, 1300);
};

// ================= チュートリアル =================
const TUT = [
  { text: 'マウスを動かして、まわりを見回そう', sub: 'ここはきみの巣（岩のドーム）の中', ok: () => P.stats.look > 2.2 },
  { text: '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> で泳いで、巣の入口から外へ出よう', sub: '入口は光る目印のある方向', ok: () => !P.inDen && P.stats.dist > 5 },
  { text: '<kbd>Space</kbd> で上へ。海底から少し浮かんでみよう', sub: '<kbd>C</kbd> で下へ。タコは何もしないとゆっくり沈む', ok: () => P.pos.y - groundH(P.pos.x, P.pos.z) > 2.5 },
  { text: '<kbd>Shift</kbd> でジェット噴射！ 3回やってみよう', sub: '体から水を吹き出して一気に進む。スタミナを使う', ok: () => P.stats.jets >= 3 },
  { text: '<kbd>C</kbd> で海底に降りて、<kbd>W</kbd> で歩いてみよう', sub: '海底や岩の上では、足で地面をつかんで歩く。岩もよじ登れる', ok: () => P.stats.crawl > 5 },
  { text: '近くにいるカニを捕まえよう', sub: '画面上の黄色い「カニ」の方へ。黄色い輪が出たら <kbd>左クリック</kbd>', ok: () => P.eaten >= 1, start: () => {
    const a = P.yaw + Math.PI + 0.3, d = 7;
    const x = P.pos.x - Math.sin(P.yaw) * d, z = P.pos.z - Math.cos(P.yaw) * d;
    S.tutorial.prey = spawnPrey('crab', x, z); void a;
  }, goal: () => S.tutorial.prey && prey.includes(S.tutorial.prey) ? S.tutorial.prey.pos : null },
  { text: '<kbd>E</kbd> で擬態して、海底でじっとしよう', sub: '左上の「見つかりやすさ」が「隠れている」になればOK。天敵にも獲物にも気づかれにくい', ok: () => P.stats.hidden > 2 },
  { text: '<kbd>Q</kbd> で墨を吐いてみよう', sub: 'サメに追われたら墨を吐いて、目をくらませているうちに逃げる', ok: () => P.stats.inks >= 1 },
  { text: '画面上の「巣」の印をたどって、巣にもどろう', sub: '巣の中は安全で、体力が早く回復する。夜は巣で <kbd>Z</kbd> を長押しして眠れる', ok: () => P.inDen },
];
function startTutorial() {
  S.tutorial = { i: 0, done: false, t: 0, wait: 0 };
  P.stats = { look: 0, dist: 0, jets: 0, crawl: 0, inks: 0, hidden: 0 };
  $('tut').style.display = 'block';
  showTutStep();
}
function showTutStep() {
  const st = TUT[S.tutorial.i];
  $('tutStep').textContent = `チュートリアル ${S.tutorial.i + 1} / ${TUT.length}　（Tキーでとばす）`;
  $('tutText').innerHTML = st.text; $('tutText').classList.remove('done');
  $('tutSub').innerHTML = st.sub;
  st.start?.();
}
function finishTutorial(skipped) {
  S.tutorial.done = true;
  $('tut').style.display = 'none';
  localStorage.setItem('tako-tutorial-done', '1');
  toast(skipped ? 'チュートリアルをとばした' : 'チュートリアル完了！ あとは自由に生きよう', 'good');
  if (!skipped) setTimeout(() => toast('おなかがすいたら狩りへ。夜はサメが増えるので気をつけて', ''), 2600);
}
function updateTutorial(dt) {
  const T = S.tutorial;
  if (!T || T.done) return;
  const st = TUT[T.i];
  if (T.wait > 0) {
    T.wait -= dt;
    if (T.wait <= 0) {
      T.i++;
      if (T.i >= TUT.length) finishTutorial(false); else showTutStep();
    }
    return;
  }
  if (st.ok()) {
    T.wait = 1.1;
    $('tutText').innerHTML = '✓ ' + st.text; $('tutText').classList.add('done');
    Sfx.ding();
  }
}
export function tutorialGoal() {
  const T = S.tutorial;
  if (!T || T.done || T.wait > 0) return null;
  return TUT[T.i].goal?.() || null;
}

// ================= HUD =================
const _sp = new V3();
function nearestDen() {
  let nd = Infinity, best = null;
  for (const dn of dens) { const d = Math.hypot(dn.c.x - P.pos.x, dn.c.z - P.pos.z); if (d < nd) { nd = d; best = dn; } }
  return best;
}
function relAngle(x, z) {
  const ang = Math.atan2(x - P.pos.x, z - P.pos.z);
  const f = Math.atan2(-Math.sin(P.yaw), -Math.cos(P.yaw));
  let r = ang - f; r = Math.atan2(Math.sin(r), Math.cos(r));
  return r;    // 正なら右（時計回り）…ではなく左右はこのあと決める
}
let compassHTML = '';
function updateCompass() {
  const W = 420, span = Math.PI * 0.75;
  const items = [];
  const f = Math.atan2(-Math.sin(P.yaw), -Math.cos(P.yaw)); // 前の向き（x,z）
  const add = (worldAng, label, cls) => {
    let r = f - worldAng; r = Math.atan2(Math.sin(r), Math.cos(r));
    const x = W / 2 + (r / span) * (W / 2);   // r>0 は右側
    if (x > -20 && x < W + 20) items.push(`<span class="mk ${cls}" style="left:${x.toFixed(0)}px">${label}</span>`);
  };
  add(Math.PI, '北', 'dir'); add(Math.PI / 2, '東', 'dir'); add(0, '南', 'dir'); add(-Math.PI / 2, '西', 'dir');
  for (const a of [Math.PI * 0.75, Math.PI * 0.25, -Math.PI * 0.25, -Math.PI * 0.75]) add(a, '·', '');
  const near = dens.map((d) => ({ d, dist: Math.hypot(d.c.x - P.pos.x, d.c.z - P.pos.z) })).sort((a, b) => a.dist - b.dist).slice(0, 3);
  for (const { d, dist } of near) {
    const ex = d.c.x + d.openDir.x * DEN_R, ez = d.c.z + d.openDir.z * DEN_R;
    add(Math.atan2(ex - P.pos.x, ez - P.pos.z), `🏠${Math.round(dist)}m`, 'den');
  }
  if (questWantsWreck() || P.c.wrecks.length) for (const w of wrecks) {
    if (w.chest.opened && !questWantsWreck()) continue;
    add(Math.atan2(w.c.x - P.pos.x, w.c.z - P.pos.z), `⚓${Math.round(Math.hypot(w.c.x - P.pos.x, w.c.z - P.pos.z))}m`, 'wreck');
  }
  const sl = sk('senses');
  if (sl >= 1) {
    let n = 0;
    for (const p of prey) { if (n >= 6) break; const d = p.pos.distanceTo(P.pos); if (d < 25 && P.stage >= p.T.min && !p.caught) { add(Math.atan2(p.pos.x - P.pos.x, p.pos.z - P.pos.z), '•', 'sense'); n++; } }
  }
  if (sl >= 2) for (const s of sharks) { const d = s.pos.distanceTo(P.pos); if (d < 70) add(Math.atan2(s.pos.x - P.pos.x, s.pos.z - P.pos.z), s.boss ? '☠キバ' : '▲', 'threat'); }
  if (sl >= 3) {
    let n = 0;
    for (const w of worldTreasures) { if (n >= 4) break; if (!w.caught && Math.abs(w.pos.x - P.pos.x) < 50 && Math.abs(w.pos.z - P.pos.z) < 50) { add(Math.atan2(w.pos.x - P.pos.x, w.pos.z - P.pos.z), '◆', 'gem'); n++; } }
  }
  const g = tutorialGoal();
  if (g) add(Math.atan2(g.x - P.pos.x, g.z - P.pos.z), `▼カニ ${Math.round(Math.hypot(g.x - P.pos.x, g.z - P.pos.z))}m`, 'goal');
  const html = items.join('');
  if (html !== compassHTML) { $('compass').innerHTML = html; compassHTML = html; }
}
let lastStatus = '', lastQuest = '', questTimer = 0;
export function updateHUD(dt) {
  updateTutorial(dt);
  $('hpFill').style.width = (clamp(P.hp, 0, P.maxHp) / P.maxHp * 100) + '%';
  $('hpNum').textContent = Math.ceil(Math.max(0, P.hp)) + ' / ' + P.maxHp;
  $('foodFill').style.width = P.hunger + '%';
  $('foodNum').textContent = Math.ceil(P.hunger);
  $('stFill').style.width = P.stamina + '%';
  $('stNum').textContent = Math.ceil(P.stamina);
  $('visFill').style.width = (P.vis * 100) + '%';
  $('visNum').textContent = P.vis < 0.2 ? '隠れている' : P.vis < 0.5 ? '目立たない' : P.vis < 0.85 ? 'ふつう' : '目立つ';
  const day = Math.floor(P.time / DAY_LEN) + 1;
  $('dayText').textContent = `${day}日目`;
  $('timeText').textContent = timeLabel(timeOfDay()) + (P.sleeping ? '（眠っている…）' : '');
  $('placeText').textContent = `${biomeName(P.pos.x, P.pos.z)}　深さ ${Math.max(0, Math.round(SURFACE - P.pos.y))}m`;
  $('sizeText').textContent = `大きさ：${STAGES[P.stage - 1].name}`;
  const cur = STAGES[P.stage - 1].xp, next = STAGES[P.stage]?.xp;
  $('xpFill').style.width = (next ? (P.xp - cur) / (next - cur) * 100 : 100) + '%';
  if (P.inDen) $('denText').innerHTML = '🏠 巣の中（安全・回復中）<br><small>Zを長押しで眠る</small>';
  else if (P.inPot) $('denText').innerHTML = '🏺 タコツボの中（隠れている）';
  else {
    const dn = nearestDen();
    const ex = dn.c.x + dn.openDir.x * DEN_R, ez = dn.c.z + dn.openDir.z * DEN_R;
    $('denText').textContent = `いちばん近い巣まで ${Math.round(Math.hypot(ex - P.pos.x, ez - P.pos.z))}m`;
  }
  updateCompass();
  const lost = ARMS.length - armsLeft();
  $('armText').textContent = lost ? `腕 ${armsLeft()}/${ARMS.length}本（再生中…）` : '';
  $('spBadge').textContent = P.sp > 0 ? `★ 能力ポイント ${P.sp} — Kキーで強化` : '';
  questTimer -= dt;
  if (questTimer < 0) {
    questTimer = 0.25;
    const tut = S.tutorial && !S.tutorial.done;
    $('quest').style.display = tut ? 'none' : 'block';
    const qh = questHTML();
    if (qh !== lastQuest) { if (lastQuest) { $('quest').classList.add('flash'); setTimeout(() => $('quest').classList.remove('flash'), 1200); } $('quest').innerHTML = qh; lastQuest = qh; }
    // 沈没船の発見
    for (const w of wrecks) if (!P.c.wrecks.includes(w.id) && Math.hypot(w.c.x - P.pos.x, w.c.z - P.pos.z) < 22) {
      P.c.wrecks.push(w.id); P.xp += 3;
      toast('⚓ 沈没船を見つけた！ そばに宝箱がある', 'grow'); Sfx.ding();
    }
  }
  const st = [];
  if (P.camo) st.push(`<span class="on">擬態中${P.camoAmt < 1 ? '…' : ''}</span>`);
  if (P.inKelp) st.push('<span>海藻の中</span>');
  if (P.onRock) st.push('<span>岩にはりついている</span>');
  else if (P.onGround) st.push('<span>海底を歩いている</span>');
  if (P.jetT > 0) st.push('<span>ジェット！</span>');
  st.push(P.inkCd > 0 ? `<span>墨 あと${Math.ceil(P.inkCd)}秒</span>` : '<span class="ink">墨 OK</span>');
  if (P.hunger < 25) st.push('<span class="warn">おなかがすいた</span>');
  if (S.hunted) st.push('<span class="warn">ねらわれている！</span>');
  const sh = st.join('');
  if (sh !== lastStatus) { $('status').innerHTML = sh; lastStatus = sh; }
  // ねらい
  const target = currentTarget(), grab = grabState();
  const mk = $('marker');
  if (target && !grab) {
    _sp.copy(target.p.pos).project(camera);
    mk.style.display = 'block';
    mk.style.left = ((_sp.x + 1) / 2 * innerWidth) + 'px';
    mk.style.top = ((1 - _sp.y) / 2 * innerHeight) + 'px';
    const ok = P.stage >= target.p.T.min && target.d <= reach() + target.p.T.r;
    mk.classList.toggle('ng', !ok);
    $('target').textContent = P.stage < target.p.T.min ? `${target.p.T.name}（まだ大きすぎる）` : ok ? `${target.p.T.name} — クリックで捕まえる` : `${target.p.T.name}（もっと近づく）`;
  } else { mk.style.display = 'none'; $('target').textContent = grab?.phase === 'pry' ? '長押しでこじ開ける！' : ''; }
  if (target && !grab && target.p.kind === 'big' && P.stage >= target.p.T.min) $('target').textContent = `${target.p.T.name} — クリックで格闘をいどむ`;
  if (target && !grab && !target.p.kind && P.camoAmt > 0.6 && !(target.p.fleeT > 0) && P.stage >= target.p.T.min) $('target').textContent += '（奇襲できる！）';
  $('pry').style.display = grab?.phase === 'pry' ? 'block' : 'none';
  const fighting = grab?.phase === 'struggle';
  $('fight').style.display = fighting ? 'block' : 'none';
  if (fighting) {
    $('fightFill').style.width = (clamp(grab.prog, 0, 1) * 100) + '%';
    $('fightText').textContent = `${grab.prey.T.name}と格闘中！ クリック連打で押さえこめ！`;
  }
  if (grab?.phase === 'pry') $('pryFill').style.width = (grab.prog * 100) + '%';
  $('danger').style.opacity = S.hunted ? (0.5 + 0.5 * Math.sin(performance.now() / 120)) * 0.8 : 0;
  $('hurt').style.opacity = P.hurtT;
  let inkO = 0;
  for (const k of inks) { const d = k.pos.distanceTo(P.pos); if (d < k.r) inkO = Math.max(inkO, k.op * (1 - d / k.r) * 1.3); }
  $('inkLayer').style.opacity = clamp(inkO, 0, 0.9);
  $('camoLayer').style.opacity = P.camoAmt;
  $('sleepLayer').style.opacity = P.sleeping ? 0.75 : 0;
}
export { PREY };
