// OPEN WORLD HUNTERS クライアント本体
import * as THREE from 'three';
import { CONFIG as C, COSTUMES, EMOTES, PHRASES } from './shared/config.js';
import { buildWorld, WORLD, DISTRICTS, districtCenter } from './shared/world.js';
import { buildScene } from './world3d.js';
import { buildSchool } from './shared/school.js';
import { buildSchoolScene } from './school3d.js';
import { makeCharacter, animateCharacter, makeVehicle, makeMoneyLayer, makeShop, makeWarp, makeSmoke, speechBubble, makeSplinters, updateSplinters } from './actors.js';
import { createInput } from './input.js';
import { renderWorldImage, renderSchoolImages, drawMinimap, drawBigMap } from './minimap.js';
import { sfx } from './sfx.js';

const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const settings = Object.assign({ sens: 1, quality: matchMedia('(pointer: coarse)').matches ? 'low' : 'high', touch: 'auto', server: '', sound: true }, store.get('owh_settings', {}));
sfx.enabled = settings.sound !== false;
const isTouchDevice = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const touchMode = () => settings.touch === 'on' || (settings.touch === 'auto' && isTouchDevice);
document.body.classList.toggle('touchmode', touchMode());
let myCostume = store.get('owh_costume', 'cat');

// ---------------- 3D の準備 ----------------
$('loading').classList.remove('hidden');
let world = buildWorld();
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: settings.quality !== 'low', powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, settings.quality === 'low' ? 1.25 : settings.quality === 'mid' ? 1.5 : 1.75));
renderer.shadowMap.enabled = settings.quality !== 'low';
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// 色を自然にまとめる（明るい所が白飛びしにくい）
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.05;
let view = buildScene(world, settings.quality);
let scene = view.scene;
// 光のにじみ（画質「高」のみ）：夜の街灯・ネオン・窓あかりがふわっと光る
let composer = null, bloom = null, renderPass = null;
if (settings.quality === 'high') {
  try {
    const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/UnrealBloomPass.js'), import('three/addons/postprocessing/OutputPass.js')]);
    composer = { EffectComposer, RenderPass, UnrealBloomPass, OutputPass };
  } catch (e) { console.warn('bloom off', e); composer = null; }
}

// ---------------- 砂ぼこり（走る・着地・ジャンプ） ----------------
const DUST_N = 80;
const dustMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }), DUST_N);
dustMesh.frustumCulled = false; dustMesh.count = DUST_N;
const dust = Array.from({ length: DUST_N }, () => ({ life: 0 }));
let dustI = 0;
const dm4 = new THREE.Matrix4(), dCol = new THREE.Color(), dZero = new THREE.Matrix4().makeScale(0, 0, 0);
for (let i = 0; i < DUST_N; i++) { dustMesh.setMatrixAt(i, dZero); dustMesh.setColorAt(i, dCol.setHex(0xffffff)); }
scene.add(dustMesh);
function spawnDust(x, y, z, n, power) {
  const g = world.districtAt(x, z).ground;
  dCol.setHex(world.isRoad(x, z) ? 0xd8d4cc : g).lerp(new THREE.Color(0xffffff), 0.35);
  for (let k = 0; k < n; k++) {
    const d = dust[dustI]; dustMesh.setColorAt(dustI, dCol); dustI = (dustI + 1) % DUST_N;
    const a = Math.random() * Math.PI * 2, sp = (0.6 + Math.random()) * power;
    Object.assign(d, { x, y: y + 0.1, z, vx: Math.cos(a) * sp, vy: 0.6 + Math.random() * power, vz: Math.sin(a) * sp, life: 0.5 + Math.random() * 0.3, max: 0.8, s: 0.6 + Math.random() * 0.6 });
  }
  dustMesh.instanceColor.needsUpdate = true;
}
function updateDust(dt) {
  for (let i = 0; i < DUST_N; i++) {
    const d = dust[i];
    if (d.life <= 0) { if (d.dead !== true) { dustMesh.setMatrixAt(i, dZero); d.dead = true; } continue; }
    d.dead = false; d.life -= dt;
    d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vx *= 0.92; d.vz *= 0.92; d.vy *= 0.9;
    const t = 1 - d.life / d.max, sc = d.s * (0.6 + t * 1.6) * Math.min(1, d.life * 4);
    dm4.makeScale(sc, sc * 0.8, sc); dm4.setPosition(d.x, d.y, d.z); dustMesh.setMatrixAt(i, dm4);
  }
  dustMesh.instanceMatrix.needsUpdate = true;
}
const camera = new THREE.PerspectiveCamera(65, 1, 0.2, 5200);
if (composer) {
  const { EffectComposer, RenderPass, UnrealBloomPass, OutputPass } = composer;
  composer = new EffectComposer(renderer);
  composer.addPass(renderPass = new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.4, 0.5, 0.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
}
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight); } }
addEventListener('resize', resize); resize();
for (const w of world.warps) scene.add(makeWarp(w));
let worldImg = renderWorldImage(world);
let moneyLayer = makeMoneyLayer(scene);
// マップの切りかえ（街・学校）。学校は初めて使う時に作る
const MAPS = { city: { world, view, img: worldImg, money: moneyLayer } };
let curMap = 'city';
function useMap(name) {
  if (name !== 'school') name = 'city';
  if (name === curMap) return;
  if (!MAPS[name]) {
    const w = buildSchool(), v = buildSchoolScene(w, settings.quality);
    for (const wp of w.warps) { const m = makeWarp(wp); m.position.y = wp.y || 0; m.scale.setScalar(0.7); v.scene.add(m); }
    MAPS[name] = { world: w, view: v, img: renderSchoolImages(w), money: makeMoneyLayer(v.scene) };
  }
  const M = MAPS[name];
  world = M.world; view = M.view; scene = view.scene; worldImg = M.img; moneyLayer = M.money;
  scene.add(dustMesh);
  if (renderPass) renderPass.scene = scene;
  curMap = name;
}
// ミニマップの絵（学校は今いる階の見取り図）
function mapImg(y) { return worldImg.floors ? worldImg.floors[Math.max(0, Math.min(worldImg.floors.length - 1, Math.floor(((y || 0) + 0.05) / world.floorH)))] : worldImg; }
$('loading').classList.add('hidden');

const input = createInput($('gl'), { canLock: () => G.active && !anyOverlay() && !touchMode() });

// ---------------- 通信 ----------------
let ws = null, myId = null, connected = false, clockOffset = 0, room = null;
const srvNow = () => Date.now() / 1000 + clockOffset;
function serverUrl() {
  if (settings.server) return settings.server.replace(/^http/, 'ws');
  return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host;
}
// 公開サイト版（サーバーなし）：ひとり用だけ、ブラウザの中で試合を動かす
const OFFLINE = !!window.OWH_OFFLINE;
let localSrv = null;
if (OFFLINE) { for (const id of ['bt-play', 'bt-create', 'bt-join', 'in-code']) { const el = $(id); if (el) el.style.display = 'none'; } $('set-server').parentElement.style.display = 'none'; }
function connect() {
  if (OFFLINE) {
    setConn('準備中…');
    import('./local.js').then(({ createLocalServer }) => {
      localSrv = createLocalServer((m) => onMessage(m));
      connected = true; setConn('');
      send({ type: 'hello', name: myName(), costume: myCostume, token: null });
    });
    return;
  }
  setConn('サーバーに接続中…');
  try { ws = new WebSocket(serverUrl()); } catch { setConn('サーバーURLが正しくありません（設定）'); return; }
  ws.onopen = () => { connected = true; setConn('接続しました'); send({ type: 'hello', name: myName(), costume: myCostume, token: store.get('owh_token', null) }); };
  ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } onMessage(m); };
  ws.onclose = () => { connected = false; setConn('接続が切れました。再接続中…'); setTimeout(connect, 1500); };
}
function send(o) { if (localSrv) localSrv.send(JSON.parse(JSON.stringify(o))); else if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
function setConn(t) { $('conn-state').textContent = t; }
function myName() { return ($('in-name').value || '').trim() || 'プレイヤー'; }

// ---------------- 画面 ----------------
function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.classList.add('hidden');
  if (id) $(id).classList.remove('hidden');
  previewOn = id === 'scr-title' || id === 'scr-lobby';
  $('preview').classList.toggle('hidden', !previewOn);
}
const OVERLAYS = ['shop', 'warp', 'pause', 'bigmap', 'emote'];
function anyOverlay() { return OVERLAYS.some(id => !$(id).classList.contains('hidden')); }
function closeOverlays() { for (const id of OVERLAYS) $(id).classList.add('hidden'); }

$('in-name').value = store.get('owh_name', '');
$('in-name').addEventListener('change', () => store.set('owh_name', $('in-name').value));
const hello = () => send({ type: 'hello', name: myName(), costume: myCostume });
$('bt-play').onclick = () => { if (!connected) return toast('サーバーにつながっていません'); store.set('owh_name', $('in-name').value); hello(); send({ type: 'quick' }); };
$('bt-create').onclick = () => { if (!connected) return toast('サーバーにつながっていません'); store.set('owh_name', $('in-name').value); hello(); send({ type: 'create', public: false }); };
// ひとりで遊ぶ
for (const [id, key, def] of [['solo-map', 'owh_solo_map', 'school'], ['solo-role', 'owh_solo_role', 'runner'], ['solo-fill', 'owh_solo_fill', '6'], ['solo-min', 'owh_solo_min', '10']]) { $(id).value = store.get(key, def); $(id).onchange = () => store.set(key, $(id).value); }
$('bt-solo').onclick = () => { show('scr-solo'); };
$('solo-back').onclick = () => show('scr-title');
$('solo-go').onclick = () => {
  if (!connected) return toast('サーバーにつながっていません');
  store.set('owh_name', $('in-name').value); hello();
  send({ type: 'solo', map: $('solo-map').value, role: $('solo-role').value, fill: +$('solo-fill').value, minutes: +$('solo-min').value });
};
$('bt-join').onclick = () => {
  const code = $('in-code').value.trim().toUpperCase();
  if (code.length !== 4) return toast('4文字のルームコードを入れてください');
  store.set('owh_name', $('in-name').value); hello(); send({ type: 'join', code });
};
$('bt-settings').onclick = () => {
  $('set-sens').value = settings.sens; $('set-quality').value = settings.quality; $('set-touch').value = settings.touch; $('set-server').value = settings.server; $('set-sound').value = settings.sound === false ? 'off' : 'on';
  show('scr-settings');
};
$('set-save').onclick = () => {
  const reload = settings.quality !== $('set-quality').value || settings.server !== $('set-server').value.trim();
  settings.sens = +$('set-sens').value; settings.quality = $('set-quality').value; settings.touch = $('set-touch').value; settings.server = $('set-server').value.trim(); settings.sound = $('set-sound').value === 'on';
  sfx.enabled = settings.sound;
  store.set('owh_settings', settings);
  document.body.classList.toggle('touchmode', touchMode());
  if (reload) location.reload(); else show('scr-title');
};
$('bt-howto').onclick = () => show('scr-howto');
$('howto-back').onclick = () => { if (G.active) { show(null); $('pause').classList.remove('hidden'); } else show('scr-title'); };

function toast(text, kind = '') {
  const el = document.createElement('div'); el.textContent = text; if (kind) el.className = kind;
  $('feed').prepend(el);
  while ($('feed').children.length > 6) $('feed').lastChild.remove();
  setTimeout(() => el.remove(), 7000);
  if (!G.active) setConn(text);
}

// ---------------- 着ぐるみ選び（タイトル・ロビー共通） ----------------
function renderCostumes() {
  for (const el of document.querySelectorAll('.costumes')) {
    el.innerHTML = '';
    for (const c of COSTUMES) {
      const b = document.createElement('button'); b.className = 'cos' + (c.id === myCostume ? ' on' : '');
      b.innerHTML = `<span>${c.icon}</span><small>${c.name}</small>`;
      b.onclick = () => { myCostume = c.id; store.set('owh_costume', c.id); send({ type: 'costume', c: c.id }); renderCostumes(); buildPreview(); sfx.pop(); };
      el.appendChild(b);
    }
  }
}
// 小さな3Dプレビュー
const pvCanvas = $('preview');
const pvRenderer = new THREE.WebGLRenderer({ canvas: pvCanvas, antialias: true, alpha: true });
pvRenderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const pvScene = new THREE.Scene();
pvScene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.6));
const pvSun = new THREE.DirectionalLight(0xffffff, 1.6); pvSun.position.set(2, 4, 3); pvScene.add(pvSun);
const pvCam = new THREE.PerspectiveCamera(35, 1, 0.1, 50); pvCam.position.set(0, 1.3, 5.2); pvCam.lookAt(0, 1.0, 0);
let pvChar = null, previewOn = true, pvEmote = 0;
function buildPreview() {
  if (pvChar) pvScene.remove(pvChar);
  pvChar = makeCharacter(0x3a86ff, 'runner', '', true, myCostume);
  pvScene.add(pvChar); pvEmote = 0;
}
function drawPreview(dt) {
  if (!previewOn || !pvChar) return;
  const r = pvCanvas.getBoundingClientRect();
  if (r.width < 2) return;
  if (pvCanvas.width !== Math.round(r.width * pvRenderer.getPixelRatio())) { pvRenderer.setSize(r.width, r.height, false); pvCam.aspect = r.width / r.height; pvCam.updateProjectionMatrix(); }
  pvEmote += dt;
  pvChar.rotation.y = Math.sin(pvEmote * 0.6) * 0.6;
  animateCharacter(pvChar, 0, dt, { emote: { id: pvEmote % 6 < 2 ? 'wave' : pvEmote % 6 < 4 ? 'dance' : 'cheer', t: pvEmote } });
  pvRenderer.render(pvScene, pvCam);
}
renderCostumes(); buildPreview();

// ---------------- ロビー ----------------
const fillSel = $('lb-fill');
fillSel.innerHTML = '<option value="0">ボットなし</option>' + [5, 6, 7, 8, 9, 10].map(n => `<option value="${n}">${n}人まで</option>`).join('');
let myReady = false;
$('lb-ready').onclick = () => { myReady = !myReady; send({ type: 'ready', v: myReady }); };
$('lb-start').onclick = () => send({ type: 'start' });
$('lb-leave').onclick = () => { send({ type: 'leave' }); room = null; show('scr-title'); };
for (const id of ['lb-map', 'lb-fill', 'lb-min', 'lb-hunters', 'lb-role']) $(id).onchange = () => send({ type: 'settings', settings: { map: $('lb-map').value, fillTo: +fillSel.value, minutes: +$('lb-min').value, hunters: +$('lb-hunters').value, role: $('lb-role').value } });
const cosIcon = (id) => (COSTUMES.find(c => c.id === id) || COSTUMES[0]).icon;

function renderLobby() {
  if (!room) return;
  $('lb-code').textContent = room.code;
  const humans = room.players.filter(p => !p.bot).length;
  $('lb-count').textContent = room.players.length;
  $('lb-players').innerHTML = room.players.map(p => `<li class="${p.id === myId ? 'me' : ''}"><span>${cosIcon(p.costume)} ${p.id === room.host ? '👑 ' : ''}${esc(p.name)}${p.bot ? ' 🤖' : ''}</span>` +
    `<span class="st ${p.ready ? 'ok' : ''}">${p.bot ? 'ボット' : !p.online ? '切断中' : p.ready ? '準備OK' : '準備中'}</span></li>`).join('');
  const me = room.players.find(p => p.id === myId);
  myReady = !!me?.ready;
  $('lb-ready').textContent = myReady ? '準備OKを取り消す' : '準備完了';
  $('lb-ready').classList.toggle('big', !myReady);
  const host = room.host === myId;
  for (const id of ['lb-map', 'lb-fill', 'lb-min', 'lb-hunters', 'lb-role']) $(id).disabled = !host;
  $('lb-map').value = room.settings.map || 'school';
  $('lb-role').value = room.prefRole || 'any';
  for (const el of document.querySelectorAll('#scr-lobby .solo-only')) el.style.display = room.solo ? '' : 'none';
  // 5分・10分は、ひとり用か学校マップの時だけ
  for (const el of document.querySelectorAll('#lb-min .short')) el.style.display = room.solo || room.settings.map === 'school' ? '' : 'none';
  fillSel.value = room.settings.fillTo; $('lb-min').value = room.settings.minutes; $('lb-hunters').value = room.settings.hunters;
  $('lb-start').classList.toggle('hidden', !host);
  $('lb-start').disabled = !room.canStart;
  let info = `${room.settings.map === 'city' ? '街' : '学校'}／人間 ${humans}人・ボット ${room.players.length - humans}人／鬼 ${room.hunters}人・逃走者 ${room.players.length - room.hunters}人／${room.settings.minutes}分`;
  if (room.players.length < C.minPlayers) info += `　※あと${C.minPlayers - room.players.length}人必要（ボットを増やすか友達を待とう）`;
  else if (!room.canStart) info += '　※全員の準備完了を待っています';
  else info += host ? '　→ 試合を開始できます' : '　→ ホストの開始を待っています';
  if (room.phase !== 'lobby') info = '試合中です。終わるとここに戻ります';
  $('lb-info').textContent = info;
}
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------------- 試合の状態 ----------------
const G = { active: false };
let matchGroup = null;

function setupMatch(m) {
  endMatchScene();
  clockOffset = m.serverNow - Date.now() / 1000;
  matchGroup = new THREE.Group(); scene.add(matchGroup);
  Object.assign(G, {
    active: true, role: m.role, alive: true,
    me: { x: m.x, y: m.y || 0, z: m.z, vy: 0, vx: 0, vz: 0, ry: m.ry, onGround: true, stamina: C.staminaMax, climb: null },
    yaw: m.ry + Math.PI, pitch: 0.28, lastLook: 0,
    players: new Map(), vehicles: new Map(), money: new Map(),
    shops: [], shopMeshes: [], warps: m.warps, smokes: [], marks: m.marks || [],
    hc: 0, inv: [], fx: {}, catchReady: 0, veh: null, vs: 0, invuln: 0,
    blips: [], blipAt: 0, blipLive: false, nextPing: 0, reveal: [], revealAt: 0, radarD: null, radarAt: 0,
    playStart: m.playStart, endsAt: m.endsAt, left: Math.round(m.endsAt - m.serverNow),
    sendT: 0, pickSent: new Map(), smashSent: new Map(), specIdx: 0, specId: null, shopId: null, result: null, startShown: false,
    hide: m.hidden ?? null, emote: null, splinters: [], hiddenSpots: new Map(), lastStep: 0,
  });
  for (const p of m.players) {
    const isMe = p.id === m.you;
    const mesh = makeCharacter(p.color, p.role, p.name, isMe, p.costume);
    matchGroup.add(mesh);
    G.players.set(p.id, { ...p, mesh, x: isMe ? m.x : 0, y: 0, z: isMe ? m.z : 0, ry: 0, tx: 0, ty: 0, tz: 0, tr: 0, seen: 0, veh: 0, flags: 0, spd: 0, emote: null, bubble: null });
    mesh.visible = isMe;
  }
  for (const [id, type, x, z, ry, driver, vy0] of m.vehicles) {
    const y = vy0 || 0;
    const mesh = makeVehicle(type); mesh.position.set(x, y, z); mesh.rotation.y = ry; matchGroup.add(mesh);
    G.vehicles.set(id, { id, type, mesh, x, z, ry, y, vy: 0, ty: y, tx: x, tz: z, tr: ry, driver });
  }
  for (const [id, t, x, z, y] of m.money) G.money.set(id, { id, t, x, z, y: y || 0 });
  view.resetCrates();
  for (const id of m.crates || []) view.setCrate(id, false);
  setShops(m.shops);
  for (const s of m.smokes || []) addSmoke(s);
  // UI
  show(null); closeOverlays();
  $('hud').classList.remove('hidden');
  $('touch').classList.toggle('hidden', !touchMode());
  $('hud-role').textContent = G.role === 'hunter' ? '鬼' : '逃走者';
  $('hud-role').className = 'role ' + G.role;
  $('hud-catch').classList.toggle('hidden', G.role !== 'hunter');
  $('t-catch').classList.toggle('hidden', G.role !== 'hunter');
  $('spec').classList.add('hidden');
  $('hud-inv').classList.remove('hidden');
  $('hide-ov').classList.add('hidden');
  document.querySelector('.bars').classList.remove('hidden');
  $('feed').innerHTML = '';
  if (world.indoor) toast(G.role === 'hunter' ? 'あなたは【鬼】！ 学校のどこかにいる逃走者を全員捕まえよう（Fで捕獲）。階段は東と西のはし' : 'あなたは【逃走者】！ 鬼から逃げきろう。ロッカーやトイレの個室に隠れられる。階段は東と西のはし', 'event');
  else toast(G.role === 'hunter' ? 'あなたは【鬼】！ 逃走者を全員捕まえよう（Fで捕獲）。パトカーは鬼だけが乗れる' : 'あなたは【逃走者】！ 鬼から逃げきろう。家に入ってクローゼットに隠れたり、はしごで屋根に登ったりできる', 'event');
  renderInv();
}

function endMatchScene() {
  if (matchGroup) { matchGroup.parent?.remove(matchGroup); matchGroup.traverse(o => { o.geometry?.dispose?.(); }); }
  matchGroup = null;
  G.active = false;
  if (G.money) G.money.clear();
  moneyLayer.update(new Map(), 0, 0, 0);
  view.setInside(null);
  sfx.siren(0);
}

function setShops(list) {
  for (const m of G.shopMeshes || []) matchGroup.remove(m);
  G.shops = list; G.shopMeshes = list.map(s => {
    const m = makeShop(s); m.position.y = s.y || 0; m.userData.y = s.y || 0;
    // 建物の中は光の柱を短く（天井をつきぬけないように）
    if (world.indoor) m.traverse(o => { if (o.geometry?.parameters?.height === 60) o.scale.y = 0.065; });
    matchGroup.add(m); return m;
  });
}
function addSmoke(s) {
  const mesh = makeSmoke(s); matchGroup.add(mesh);
  G.smokes.push({ ...s, mesh });
}
function showBubble(p, text) {
  if (p.bubble) p.mesh.remove(p.bubble);
  p.bubble = speechBubble(text); p.bubble.position.y = p.id === myId ? 2.5 : 2.95; p.mesh.add(p.bubble);
  p.bubbleUntil = performance.now() + 4000;
}

// ---------------- 受信 ----------------
function onMessage(m) {
  switch (m.type) {
    case 'welcome':
      myId = m.id; store.set('owh_token', m.token);
      break;
    case 'room':
      room = m;
      if (!G.active && $('scr-result').classList.contains('hidden')) show('scr-lobby');
      renderLobby();
      break;
    case 'lobby':
      endMatchScene(); useMap('city'); $('hud').classList.add('hidden'); closeOverlays();
      if ($('scr-result').classList.contains('hidden')) show('scr-lobby');
      renderLobby();
      break;
    case 'left': room = null; endMatchScene(); useMap('city'); show('scr-title'); break;
    case 'error': toast(m.msg); break;
    case 'start': endMatchScene(); useMap(m.map || 'city'); setupMatch(m); break;
    case 'snap': onSnap(m); break;
    case 'me': {
      clockOffset = clockOffset * 0.8 + (m.serverNow - Date.now() / 1000) * 0.2;
      const gained = m.hc - G.hc;
      G.hc = m.hc; G.inv = m.inv; G.fx = m.fx; G.catchReady = m.catchReady; G.invuln = m.invuln;
      if (G.alive && !m.alive) becomeSpectator();
      G.alive = m.alive;
      const wasHidden = G.hide !== null;
      G.hide = m.hide ?? null;
      if (G.hide !== null && !wasHidden) { const h = world.hides[G.hide]; G.me.x = h.x; G.me.z = h.z; G.me.y = h.y || 0; G.yaw = h.ry + Math.PI; G.pitch = 0.05; $('hide-ov').classList.remove('hidden'); sfx.hide(); }
      if (G.hide === null && wasHidden) { $('hide-ov').classList.add('hidden'); }
      if (gained > 0) { floatText(`+${gained} HC`); if (gained >= 1000) sfx.bigCoin(); else sfx.coin(); }
      renderInv(); if (!$('shop').classList.contains('hidden')) renderShop();
      break;
    }
    case 'fix':
      if (!G.active) break;
      G.me.x = m.x; G.me.z = m.z; G.me.vx = G.me.vz = 0;
      if (m.y !== undefined) { G.me.y = m.y; G.me.vy = 0; }
      G.me.climb = null;
      if (G.veh && !m.exit) { const v = G.vehicles.get(G.veh); v.x = m.x; v.z = m.z; G.vs = 0; }
      if (m.warp) { toast('ワープした！', 'event'); closeOverlays(); }
      break;
    case 'veh': {
      const v = G.vehicles?.get(m.vid); if (!v) break;
      v.driver = m.driver;
      if (m.driver === myId) { G.veh = m.vid; G.vs = 0; v.x = m.x; v.z = m.z; v.ry = m.ry; v.y = G.me.y; v.vy = 0; G.yaw = v.ry + Math.PI; G.me.climb = null; }
      else {
        if (G.veh === m.vid) { G.veh = null; }
        v.x = v.tx = m.x; v.z = v.tz = m.z; v.ry = v.tr = m.ry; v.y = v.ty = m.y || 0;
      }
      break;
    }
    case 'm-': G.money?.delete(m.id); break;
    case 'm+': for (const [id, t, x, z, y] of m.items) G.money?.set(id, { id, t, x, z, y: y || 0 }); break;
    case 'bought': $('shop-msg').textContent = `${C.items[m.item].name} を買った！`; sfx.buy(); break;
    case 'buyfail': $('shop-msg').textContent = m.msg; break;
    case 'stamina': G.me.stamina = m.v; break;
    case 'smoke': addSmoke(m); break;
    case 'shops': setShops(m.shops); break;
    case 'map': G.blips = m.blips; G.blipAt = srvNow(); G.blipLive = m.live; G.nextPing = m.next; break;
    case 'radar': G.radarD = m.d; G.radarAt = performance.now(); break;
    case 'reveal': G.reveal = m.h; G.revealAt = performance.now(); break;
    case 'ev':
      if (m.marks) G.marks = m.marks;
      toast(m.text, m.kind);
      if (m.kind === 'start') { bigMsg('スタート！', 1200); sfx.start(); }
      if (m.kind === 'shield' && m.id === myId) bigMsg('シールド発動！', 1500);
      if (m.kind === 'shield') sfx.shield();
      if (m.kind === 'event') sfx.beep();
      break;
    case 'caught': {
      const p = G.players?.get(m.id); if (p) { p.alive = false; p.mesh.visible = false; }
      if (m.id === myId) { bigMsg('捕まった…', 2000); becomeSpectator(); sfx.catch(); }
      else if (m.by === myId) { bigMsg('捕獲成功！', 1500); sfx.catch(); }
      else sfx.caughtOther();
      break;
    }
    case 'cheer': G.me.stamina = Math.min(C.staminaMax, G.me.stamina + m.add); toast(`📣 ${m.from} が応援してくれた！ スタミナ+${m.add}`, 'shield'); break;
    case 'hidden': {
      if (m.on) G.hiddenSpots.set(m.spot, m.id); else G.hiddenSpots.delete(m.spot);
      const h = world.hides[m.spot];
      if (h && Math.hypot(h.x - G.me.x, h.z - G.me.z) < 25) sfx.door();
      break;
    }
    case 'crate': {
      if (!G.active) break;
      view.setCrate(m.id, m.on);
      if (!m.on) {
        const c = world.crates[m.id];
        if (Math.hypot(c.x - G.me.x, c.z - G.me.z) < 80) { const sp = makeSplinters(c.x, c.y || 0, c.z); matchGroup.add(sp); G.splinters.push(sp); }
        if (Math.hypot(c.x - G.me.x, c.z - G.me.z) < 30) sfx.smash();
        if (m.by === myId) toast(m.hc ? `📦 木箱から ${m.hc} HC！` : '📦 木箱はからっぽだった…');
      }
      break;
    }
    case 'emote': {
      const p = G.players?.get(m.id); if (!p) break;
      const e = EMOTES.find(x => x.id === m.e);
      p.emote = { id: m.e, t: 0, until: performance.now() + e.dur * 1000 };
      if (m.id === myId) G.emote = p.emote;
      break;
    }
    case 'say': {
      const p = G.players?.get(m.id); if (!p) break;
      const text = PHRASES[m.i];
      if (m.near || m.id === myId) showBubble(p, text);
      if (m.team || m.id === myId) toast(`💬 ${p.name}：${text}`, 'chat');
      sfx.pop();
      break;
    }
    case 'end': showResult(m); break;
  }
}

function onSnap(m) {
  if (!G.active) return;
  G.left = m.left;
  const now = performance.now();
  for (const [id, x, y, z, ry, veh, flags] of m.p) {
    const p = G.players.get(id); if (!p || id === myId) continue;
    if (now - p.seen > 1000) { p.x = x; p.y = y; p.z = z; p.ry = ry; }
    p.tx = x; p.ty = y; p.tz = z; p.tr = ry; p.veh = veh; p.flags = flags; p.seen = now;
    p.alive = !(flags & 2);
  }
  for (const [vid, x, z, ry, y] of m.v) {
    const v = G.vehicles.get(vid); if (!v || vid === G.veh) continue;
    v.tx = x; v.tz = z; v.tr = ry; v.ty = y || 0; v.seen = now;
  }
}

function becomeSpectator() {
  G.alive = false; G.veh = null; G.hide = null;
  closeOverlays();
  $('spec').classList.remove('hidden');
  $('touch').classList.add('hidden');
  $('hud-catch').classList.add('hidden');
  $('hud-inv').classList.add('hidden');
  $('hide-ov').classList.add('hidden');
  document.querySelector('.bars').classList.add('hidden');
  if (document.pointerLockElement) document.exitPointerLock();
  G.players.get(myId).mesh.visible = false;
  view.setInside(null);
}
function specTargets() { return [...G.players.values()].filter(p => p.role === 'runner' && p.alive && p.id !== myId); }
$('spec-prev').onclick = () => { G.specIdx--; };
$('spec-next').onclick = () => { G.specIdx++; };
$('spec-cheer').onclick = () => { if (G.specId) send({ type: 'cheer', target: G.specId }); };

// ---------------- HUD ----------------
function bigMsg(text, ms) { const el = $('center-msg'); el.textContent = text; clearTimeout(bigMsg.t); bigMsg.t = setTimeout(() => { el.textContent = ''; }, ms); }
function floatText(t) { toast(`💰 ${t}`); }

function renderInv() {
  const el = $('hud-inv'); el.innerHTML = '';
  for (let i = 0; i < C.inventoryMax; i++) {
    const it = G.inv?.[i];
    const d = document.createElement('div'); d.className = 'slot';
    d.innerHTML = `<small>${i + 1}</small>${it ? C.items[it].icon + `<em>${C.items[it].name}</em>` : ''}`;
    d.onpointerdown = (e) => { e.stopPropagation(); useItem(i); };
    el.appendChild(d);
  }
}
function useItem(i) {
  if (!G.active || !G.alive || srvNow() < G.playStart) return;
  const it = G.inv[i]; if (!it) return;
  if (it === 'warp') return openWarp(i);
  send({ type: 'use', slot: i });
}
function openWarp(slot) {
  if (document.pointerLockElement) document.exitPointerLock();
  $('warp-list').innerHTML = '';
  for (const w of G.warps) {
    const b = document.createElement('button'); b.textContent = w.name.replace(' 転送施設', '');
    b.onclick = () => { send({ type: 'use', slot, warp: w.id }); $('warp').classList.add('hidden'); };
    $('warp-list').appendChild(b);
  }
  $('warp').classList.remove('hidden');
}
$('warp-close').onclick = () => $('warp').classList.add('hidden');

// エモート・定型文パネル
function buildEmotePanel() {
  $('emote-list').innerHTML = '';
  EMOTES.forEach((e, i) => {
    const b = document.createElement('button'); b.className = 'em';
    b.innerHTML = `<span>${e.icon}</span><small>${i + 1} ${e.name}</small>`;
    b.onclick = () => doEmote(e.id); $('emote-list').appendChild(b);
  });
  $('phrase-list').innerHTML = '';
  PHRASES.forEach((t, i) => {
    const b = document.createElement('button'); b.textContent = t;
    b.onclick = () => { send({ type: 'say', i }); $('emote').classList.add('hidden'); };
    $('phrase-list').appendChild(b);
  });
}
buildEmotePanel();
function doEmote(id) { send({ type: 'emote', e: id }); $('emote').classList.add('hidden'); }
function openEmote() { if (document.pointerLockElement) document.exitPointerLock(); $('emote').classList.toggle('hidden'); }
$('emote-close').onclick = () => $('emote').classList.add('hidden');
$('t-emote').onclick = (e) => { e.stopPropagation(); openEmote(); };
$('spec-emote').onclick = () => openEmote();

// ショップ
function openShop(s) {
  G.shopId = s.id;
  if (document.pointerLockElement) document.exitPointerLock();
  $('shop-name').textContent = s.name;
  $('shop-msg').textContent = '';
  renderShop();
  $('shop').classList.remove('hidden');
}
function renderShop() {
  $('shop-hc').textContent = G.hc;
  $('shop-invn').textContent = G.inv.length;
  $('shop-inv').innerHTML = G.inv.map(i => `<span title="${C.items[i].name}">${C.items[i].icon}</span>`).join('') || '<small class="small">なし</small>';
  const list = $('shop-list'); list.innerHTML = '';
  for (const [id, it] of Object.entries(C.items)) {
    if (!it.roles.includes(G.role)) continue;
    const row = document.createElement('div'); row.className = 'shop-item';
    row.innerHTML = `<div class="ic">${it.icon}</div><div class="nm"><b>${it.name}</b><small>${it.desc}</small></div><div class="pr">${it.price} HC</div>`;
    const b = document.createElement('button'); b.textContent = '購入';
    b.disabled = G.hc < it.price || G.inv.length >= C.inventoryMax;
    b.onclick = () => send({ type: 'buy', shop: G.shopId, item: id });
    row.appendChild(b); list.appendChild(row);
  }
}
$('shop-close').onclick = () => $('shop').classList.add('hidden');
$('bigmap-close').onclick = () => $('bigmap').classList.add('hidden');
$('minimap').onclick = () => $('bigmap').classList.toggle('hidden');
$('t-menu').onclick = () => { if (document.pointerLockElement) document.exitPointerLock(); $('pause').classList.remove('hidden'); };
$('pause-back').onclick = () => $('pause').classList.add('hidden');
$('pause-howto').onclick = () => { $('pause').classList.add('hidden'); show('scr-howto'); };
$('pause-quit').onclick = () => { send({ type: 'leave' }); room = null; endMatchScene(); useMap('city'); closeOverlays(); $('hud').classList.add('hidden'); show('scr-title'); };
$('hud-catch').onpointerdown = (e) => { e.stopPropagation(); input.pressed.add('KeyF'); };

// リザルト
function showResult(m) {
  G.result = m;
  if (document.pointerLockElement) document.exitPointerLock();
  closeOverlays();
  $('hud').classList.add('hidden');
  sfx.siren(0);
  const mine = m.players.find(p => p.id === myId);
  const won = mine && mine.role === m.winner;
  if (won) sfx.win(); else sfx.lose();
  $('rs-title').textContent = (m.winner === 'hunter' ? '鬼チームの勝利！' : '逃走者チームの勝利！') + (mine ? (won ? '　🎉 あなたの勝ち' : '　あなたの負け') : '');
  $('rs-caught').textContent = m.caught; $('rs-surv').textContent = m.survivors;
  const nm = (arr) => arr.length ? arr.map(i => C.items[i].icon).join('') : '—';
  $('rs-table').innerHTML = '<tr><th>名前</th><th>役割</th><th>結果</th><th>拾ったHC</th><th>買った</th><th>使った</th><th>移動距離</th><th>捕獲</th></tr>' +
    m.players.map(p => `<tr class="${p.id === myId ? 'me' : ''}"><td>${esc(p.name)}${p.bot ? ' 🤖' : ''}</td><td class="${p.role === 'hunter' ? 'r-h' : 'r-r'}">${p.role === 'hunter' ? '鬼' : '逃走者'}</td>` +
      `<td>${p.role === 'hunter' ? '—' : p.alive ? '逃げきり' : '捕獲'}</td><td>${p.picked}</td><td>${nm(p.bought)}</td><td>${nm(p.used)}</td><td>${(p.dist / 1000).toFixed(2)}km</td><td>${p.role === 'hunter' ? p.catches : '—'}</td></tr>`).join('');
  show('scr-result');
  const tick = () => { const s = Math.max(0, Math.round(m.backAt - srvNow())); $('rs-back').textContent = s > 0 ? `　${s}秒後にロビーに戻ります` : ''; if (s > 0 && !$('scr-result').classList.contains('hidden')) setTimeout(tick, 500); };
  tick();
}
$('rs-lobby').onclick = () => {
  G.result = null;
  show(room ? 'scr-lobby' : 'scr-title');
  renderLobby();
};

// ---------------- 近くの物 ----------------
function nearestShop() {
  let best = null, bd = C.shopRange * C.shopRange;
  for (const s of G.shops) { const d = (s.x - G.me.x) ** 2 + (s.z - G.me.z) ** 2; if (d < bd && Math.abs(G.me.y - (s.y || 0)) < 2) { bd = d; best = s; } }
  return best;
}
function nearestVehicle() {
  let best = null, bd = 1e9;
  for (const v of G.vehicles.values()) {
    if (v.driver) continue;
    const r = C.vehicles[v.type].len / 2 + 2.5;
    const d = Math.hypot(v.x - G.me.x, v.z - G.me.z);
    if (d < r && d < bd && Math.abs(G.me.y - (v.y || 0)) < 1.5) { bd = d; best = v; }
  }
  return best;
}
function nearestHide() {
  if (G.role !== 'runner') return null;
  let best = null, bd = 2.2 * 2.2;
  for (const h of world.points(G.me.x, G.me.z, 'hide')) {
    if (Math.abs(G.me.y - (h.y || 0)) > 1) continue;
    const d = (h.x - G.me.x) ** 2 + (h.z - G.me.z) ** 2;
    if (d < bd) { bd = d; best = h; }
  }
  return best;
}
function nearestRunnerDist() {
  let bd = 1e9;
  for (const p of G.players.values()) {
    if (p.role !== 'runner' || !p.alive || performance.now() - p.seen > 500) continue;
    if (Math.abs(p.y - G.me.y) > 2.2) continue;
    const vt = p.veh ? G.vehicles.get(p.veh) : null;
    const bonus = (vt ? C.vehicles[vt.type].catchBonus : 0) + (G.veh ? C.vehicles[G.vehicles.get(G.veh).type].catchBonus : 0);
    bd = Math.min(bd, Math.hypot(p.x - G.me.x, p.z - G.me.z) - bonus);
  }
  return bd;
}
// はしごの近く（登り口）
function ladderAhead(dx, dz) {
  const me = G.me;
  for (const l of world.points(me.x, me.z, 'ladder')) {
    const rx = me.x - l.x, rz = me.z - l.z;
    const dn = rx * l.nx + rz * l.nz, dl = Math.abs(rx * -l.nz + rz * l.nx);
    // 下から：はしごの前に立って、壁に向かって進む
    if (dn > -0.3 && dn < 1.0 && dl < 0.6 && me.y < l.top - 0.4 && (dx * -l.nx + dz * -l.nz) > 0.5) return { l, down: false };
    // 上から：屋根のふちで、外に向かって進む
    const tx = l.x - l.nx * 0.8, tz = l.z - l.nz * 0.8;
    if (Math.hypot(me.x - tx, me.z - tz) < 0.9 && Math.abs(me.y - l.top) < 0.7 && (dx * l.nx + dz * l.nz) > 0.6) return { l, down: true };
  }
  return null;
}

// ---------------- 操作（毎フレーム） ----------------
function updateLocal(dt) {
  const me = G.me, st = input.st;
  const t = srvNow();
  const frozen = t < G.playStart || !G.alive;
  const sens = 0.0042 * settings.sens;
  if (st.lookDX || st.lookDY) G.lastLook = performance.now();
  G.yaw -= st.lookDX * sens;
  G.pitch = Math.max(-0.35, Math.min(1.25, G.pitch + st.lookDY * sens));
  if (input.take('KeyT') || input.take('KeyB')) openEmote();
  if (!$('emote').classList.contains('hidden')) {
    for (let i = 0; i < EMOTES.length; i++) if (input.take('Digit' + (i + 1))) doEmote(EMOTES[i].id);
    if (input.take('Escape')) $('emote').classList.add('hidden');
  }
  if (frozen) return;

  // 隠れている時
  if (G.hide !== null) {
    G.pitch = Math.max(-0.3, Math.min(0.4, G.pitch));
    if (input.take('KeyE') || input.take('Space')) send({ type: 'unhide' });
    sendState(dt, true);
    return;
  }

  // 単発の操作
  if (input.take('KeyE')) {
    if (!$('shop').classList.contains('hidden')) $('shop').classList.add('hidden');
    else if (G.veh) send({ type: 'exit' });
    else {
      const s = nearestShop(), h = nearestHide(), v = nearestVehicle();
      if (s) openShop(s);
      else if (h && (!v || Math.hypot(h.x - me.x, h.z - me.z) < Math.hypot(v.x - me.x, v.z - me.z))) {
        if (G.hiddenSpots.has(h.id)) toast('そこはもう誰かが隠れている'); else send({ type: 'hide', id: h.id });
      }
      else if (v) send({ type: 'enter', vid: v.id });
    }
  }
  if (input.take('KeyF') && G.role === 'hunter') send({ type: 'catch' });
  if ($('emote').classList.contains('hidden')) for (let i = 0; i < 5; i++) if (input.take('Digit' + (i + 1))) useItem(i);
  if (input.take('KeyM')) $('bigmap').classList.toggle('hidden');
  if (input.take('Escape')) { if (anyOverlay()) closeOverlays(); else $('pause').classList.remove('hidden'); }

  const blockMove = !$('warp').classList.contains('hidden') || !$('emote').classList.contains('hidden');
  const mx = blockMove ? 0 : st.mx, mz = blockMove ? 0 : st.mz;
  if (Math.hypot(mx, mz) > 0.1 && G.emote) { G.emote = null; const mp = G.players.get(myId); if (mp) mp.emote = null; }

  if (G.veh) {
    // ---- 運転 ----
    const v = G.vehicles.get(G.veh), vt = C.vehicles[v.type];
    const air = v.y > 0.05 + world.groundAt(v.x, v.z, v.y, 0.7);
    const brake = st.jump;
    if (!air) {
      if (mz > 0) G.vs += vt.accel * mz * dt * (G.vs < 0 ? 2 : 1);
      else if (mz < 0) G.vs += vt.accel * mz * dt * (G.vs > 0 ? 2.2 : 0.6);
      else G.vs *= Math.pow(0.55, dt);
      if (brake) G.vs *= Math.pow(0.05, dt);
    }
    G.vs = Math.max(-vt.max * 0.3, Math.min(vt.max, G.vs));
    const steer = -mx * vt.turn * Math.max(-1, Math.min(1, G.vs / 6)) * (air ? 0.3 : 1);
    v.ry += steer * dt;
    const fx = Math.sin(v.ry), fz = Math.cos(v.ry);
    let nx = v.x + fx * G.vs * dt, nz = v.z + fz * G.vs * dt;
    if (vt.water) {
      if (!world.isWaterBody(nx, nz)) { nx = v.x; nz = v.z; G.vs *= -0.2; }
      v.y = 0;
    } else {
      const c = world.collide(nx, nz, vt.wid / 2 + 0.15, v.y);
      if (c.hit) { const imp = Math.abs(G.vs); G.vs *= 0.55; if (imp > 12) shake = 0.4; }
      nx = c.x; nz = c.z;
      if (world.isWater(nx, nz) && v.y < 0.5) { nx = v.x; nz = v.z; G.vs = 0; }
      // 高さ：ジャンプ台で飛ぶ
      const ground = world.groundAt(nx, nz, v.y, 0.7);
      if (v.y > ground + 0.05) { v.vy -= C.gravity * dt; v.y += v.vy * dt; if (v.y <= ground) { if (v.vy < -6) { shake = 0.35; sfx.smash(); } v.y = ground; v.vy = 0; } }
      else { v.vy = Math.min(14, (ground - v.y) / Math.max(dt, 0.001)); v.y = ground; }
      if (world.lastGroundKind === 'ramp' && v.vy > 3 && !G.rampSnd) { G.rampSnd = true; sfx.jump(); } else if (v.y < 0.05) G.rampSnd = false;
    }
    v.x = nx; v.z = nz;
    me.x = nx; me.z = nz; me.y = v.y; me.ry = v.ry;
    // 木箱を壊す
    smashNearby(vt.len / 2 + 0.6);
    if (Math.abs(G.vs) > 3 && performance.now() - G.lastLook > 1500) {
      const target = v.ry + Math.PI;
      let d = target - G.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      G.yaw += d * Math.min(1, dt * 2.5);
    }
  } else if (me.climb) {
    // ---- はしご ----
    const l = me.climb;
    me.x = l.x + l.nx * 0.05; me.z = l.z + l.nz * 0.05; me.ry = Math.atan2(-l.nx, -l.nz);
    const dir = Math.abs(mz) > 0.1 ? Math.sign(mz) : (Math.abs(mx) > 0.1 ? 0 : 0);
    me.y += dir * C.climbSpeed * dt;
    if (dir && performance.now() - G.lastStep > 260) { G.lastStep = performance.now(); sfx.climb(); }
    me.climbing = dir !== 0;
    if (me.y >= l.top) { me.y = l.top + 0.05; me.x = l.x - l.nx * 1.1; me.z = l.z - l.nz * 1.1; me.climb = null; me.vx = me.vz = 0; }
    else if (me.y <= (l.base || 0) + 0.02) { me.y = l.base || 0; me.climb = null; }
    if (input.take('Space') || (st.jump && me.climb)) { me.climb = null; me.vy = 4; me.vx = l.nx * 3; me.vz = l.nz * 3; me.onGround = false; }
  } else {
    // ---- 徒歩 ----
    const fwx = -Math.sin(G.yaw), fwz = -Math.cos(G.yaw), rx = Math.cos(G.yaw), rz = -Math.sin(G.yaw);
    let dx = fwx * mz + rx * mx, dz = fwz * mz + rz * mx;
    const l = Math.hypot(dx, dz); if (l > 1) { dx /= l; dz /= l; }
    // はしごにつかまる
    if (l > 0.3 && me.onGround) {
      const la = ladderAhead(dx, dz);
      if (la) { me.climb = la.l; me.vx = me.vz = 0; if (la.down) me.y = la.l.top - 0.2; return sendState(dt); }
    }
    const swim = world.isWater(me.x, me.z) && me.y < 0.2;
    const moving = l > 0.1;
    let sp = C.walkSpeed;
    const wantRun = st.run && moving;
    if (wantRun && me.stamina > 0) sp = C.runSpeed;
    if (swim) sp = C.swimSpeed;
    if (G.role === 'hunter') sp *= C.hunterSpeedMul;
    if ((G.fx.speed || 0) > t) sp *= C.speedBoostMul;
    if (wantRun && me.stamina > 0 && !swim) me.stamina = Math.max(0, me.stamina - C.staminaDrain * dt);
    else me.stamina = Math.min(C.staminaMax, me.stamina + C.staminaRegen * dt * (moving ? 0.7 : 1));
    me.running = wantRun && me.stamina > 0;
    const onSlide = me.onGround && world.lastGroundKind === 'slide' && world.lastGround;
    // 地面では素早く加速・すぐ止まる。空中では少しだけ向きを変えられる
    const k = Math.min(1, dt * (onSlide ? 1.2 : me.onGround ? (moving ? 13 : 20) : 3.5));
    me.vx += (dx * sp - me.vx) * k; me.vz += (dz * sp - me.vz) * k;
    if (onSlide) {
      const o = world.lastGround; const d = { '+x': [-1, 0], '-x': [1, 0], '+z': [0, -1], '-z': [0, 1] }[o.dir];
      me.vx += d[0] * C.slideAccel * dt; me.vz += d[1] * C.slideAccel * dt;
      if (!G.slideSnd) { G.slideSnd = true; sfx.slide(); }
    } else if (me.onGround) G.slideSnd = false;
    const c = world.collide(me.x + me.vx * dt, me.z + me.vz * dt, C.playerRadius, me.y);
    me.x = c.x; me.z = c.z;
    // 高さ
    const ground = swim ? -0.9 : world.groundAt(me.x, me.z, me.y);
    // ジャンプ：押した瞬間を少し覚えておく（着地直前でも跳べる）＋足場から落ちた直後も跳べる
    const nowJ = performance.now();
    if (st.jump && !G.jumpHeld) G.jumpBuf = nowJ;
    if (me.onGround) G.groundMs = nowJ;
    if (!swim && nowJ - (G.jumpBuf || 0) < 140 && (me.onGround || nowJ - (G.groundMs || 0) < 120) && me.vy <= 0.5) {
      me.vy = C.jumpVel; me.onGround = false; G.jumpBuf = 0; G.groundMs = 0; sfx.jump(); spawnDust(me.x, me.y, me.z, 5, 1.2);
    }
    G.jumpHeld = st.jump;
    if (me.onGround && ground < me.y - 0.05 && ground > me.y - 0.7 && me.vy <= 0) me.y = ground;  // 下り坂・段差はくっつく
    me.vy -= C.gravity * dt; me.y += me.vy * dt;
    if (me.y <= ground) {
      if (!me.onGround && me.vy < -14) shake = 0.25;
      if (!me.onGround && me.vy < -6) spawnDust(me.x, ground, me.z, Math.min(10, 3 + (-me.vy - 6) * 0.6), 1.6);
      me.y = ground; me.vy = 0; me.onGround = true;
    } else if (me.y > ground + 0.05) me.onGround = false;
    // トランポリン
    if (me.vy <= 0) for (const tr of world.points(me.x, me.z, 'tramp')) {
      if (me.y - (tr.y || 0) > 0.7 || me.y < (tr.y || 0) - 0.2) continue;
      if ((me.x - tr.x) ** 2 + (me.z - tr.z) ** 2 < tr.r * tr.r) { me.vy = C.trampVel; me.onGround = false; sfx.boing(); G.trampT = performance.now(); break; }
    }
    if (l > 0.1) { const tr = Math.atan2(dx, dz); let d = tr - me.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); me.ry += d * Math.min(1, dt * 16); }
    me.swim = swim; me.climbing = false;
    // 走っている時の砂ぼこりと足音
    const spd = Math.hypot(me.vx, me.vz);
    if (me.onGround && !swim && spd > C.walkSpeed + 1) {
      G.dustT = (G.dustT || 0) - dt;
      if (G.dustT <= 0) { G.dustT = 0.08; spawnDust(me.x - me.vx * 0.04, me.y, me.z - me.vz * 0.04, 1, 0.6); }
    }
    if (me.onGround && !swim && spd > 2) {
      G.stepT = (G.stepT || 0) - dt * spd;
      if (G.stepT <= 0) { G.stepT = 3.2; sfx.step(spd > C.walkSpeed + 1); }
    }
    // カメラが走る向きに自動でついてくる（矢印キーだけでも曲がれる）。後ろ向きに走る時と家の中は回さない
    if (moving && mz > -0.3 && performance.now() - G.lastLook > 900 && !world.houseAt(me.x, me.z, me.y) && !(world.indoor && !me.running)) {
      let d = (me.ry + Math.PI) - G.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      const turn = Math.max(-1.7 * dt, Math.min(1.7 * dt, d * dt * (1.2 + Math.abs(mx) * 2.2)));
      G.yaw += turn * Math.min(1, spd / C.walkSpeed);
    }
    smashNearby(1.2);
  }

  // お金を拾う（判定はサーバー）
  const reach = C.pickupRange + (G.veh ? 2.5 : 0);
  const nowMs = performance.now();
  for (const it of G.money.values()) {
    if (Math.abs((it.y || 0) - me.y) > 2.5) continue;
    if (Math.abs(it.x - me.x) > reach || Math.abs(it.z - me.z) > reach) continue;
    if (Math.hypot(it.x - me.x, it.z - me.z) > reach) continue;
    if (nowMs - (G.pickSent.get(it.id) || 0) < 600) continue;
    G.pickSent.set(it.id, nowMs);
    send({ type: 'pickup', id: it.id });
  }
  sendState(dt);
}
function smashNearby(r) {
  const nowMs = performance.now();
  for (const c of world.points(G.me.x, G.me.z, 'crate')) {
    if (!view.crateOn[c.id] || Math.abs(G.me.y - (c.y || 0)) > 1.5) continue;
    if ((c.x - G.me.x) ** 2 + (c.z - G.me.z) ** 2 > r * r) continue;
    if (nowMs - (G.smashSent.get(c.id) || 0) < 800) continue;
    G.smashSent.set(c.id, nowMs);
    send({ type: 'smash', id: c.id });
  }
}
function sendState(dt, force) {
  const me = G.me;
  G.sendT += dt;
  if (G.sendT > 1 / 15) {
    G.sendT = 0;
    if (G.hide !== null) return;
    send({ type: 'st', x: +me.x.toFixed(2), y: +me.y.toFixed(2), z: +me.z.toFixed(2), ry: +me.ry.toFixed(2), run: !!me.running, vs: +(G.vs || 0).toFixed(1), climb: !!me.climb });
  }
}

// ---------------- 描画の更新 ----------------
let shake = 0;
function updateScene(dt, t) {
  const nowMs = performance.now();
  const people = [];
  updateDust(dt);
  // 他プレイヤー
  for (const p of G.players.values()) {
    if (p.emote) { p.emote.t += dt; if (nowMs > p.emote.until) p.emote = null; }
    if (p.bubble && nowMs > p.bubbleUntil) { p.mesh.remove(p.bubble); p.bubble = null; }
    if (p.id === myId) continue;
    const visible = p.alive && nowMs - p.seen < 700 && (!view.showsY || view.showsY(p.y));
    p.mesh.visible = visible;
    if (!visible) continue;
    const k = Math.min(1, dt * 12);
    const ox = p.x, oz = p.z;
    p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.z += (p.tz - p.z) * k;
    let d = p.tr - p.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); p.ry += d * k;
    p.spd = p.spd * 0.8 + (Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 0.001)) * 0.2;
    people.push(p);
    const veh = p.veh ? G.vehicles.get(p.veh) : null;
    if (veh) {
      const seat = veh.mesh.userData.seat;
      p.mesh.visible = veh.mesh.userData.openRide;
      p.mesh.position.set(veh.x + Math.sin(veh.ry) * seat.z, veh.y + seat.y, veh.z + Math.cos(veh.ry) * seat.z);
      p.mesh.rotation.y = veh.ry;
      animateCharacter(p.mesh, 0, dt, veh.mesh.userData.ride === 'stand' ? { stand: true } : { sit: true });
    } else {
      p.mesh.position.set(p.x, p.y, p.z); p.mesh.rotation.y = p.ry;
      const climb = !!(p.flags & 16);
      if (p.spd > C.walkSpeed + 1.5 && Math.abs(p.ty - p.y) < 0.05 && (p.x - G.me.x) ** 2 + (p.z - G.me.z) ** 2 < 3600) { p.dustT = (p.dustT || 0) - dt; if (p.dustT <= 0) { p.dustT = 0.09; spawnDust(p.x, p.y, p.z, 1, 0.5); } }
      animateCharacter(p.mesh, climb ? (Math.abs(p.ty - p.y) > 0.01 ? 3 : 0) : p.spd, dt, { swim: !!(p.flags & 8), air: !climb && p.y > 0.3 && Math.abs(p.ty - p.y) > 0.02, vy: p.ty - p.y, climb, emote: p.emote });
    }
    p.mesh.userData.shield.visible = !!(p.flags & 4);
  }
  // 乗り物
  for (const v of G.vehicles.values()) {
    if (v.id !== G.veh && v.driver) {
      const k = Math.min(1, dt * 12);
      v.x += (v.tx - v.x) * k; v.z += (v.tz - v.z) * k; v.y += ((v.ty || 0) - v.y) * k;
      let d = v.tr - v.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); v.ry += d * k;
    }
    const water = C.vehicles[v.type].water;
    v.mesh.position.set(v.x, water ? Math.sin(t * 2 + v.id) * 0.08 : v.y, v.z);
    if (view.showsY) v.mesh.visible = view.showsY(v.y);
    v.mesh.rotation.y = v.ry;
    const pitchT = v.id === G.veh ? Math.max(-0.5, Math.min(0.5, -(v.vy || 0) / Math.max(6, Math.abs(G.vs)) * 0.8)) : 0;
    v.mesh.rotation.x += (pitchT - v.mesh.rotation.x) * Math.min(1, dt * 8);
    const L = v.mesh.userData.lights;
    if (L) { const on = !!v.driver; const ph = Math.floor(t * 6) % 2; L[0].visible = !on || ph === 0; L[1].visible = !on || ph === 1; }
  }
  // パトカーのサイレン（運転中の一番近いパトカー）
  let sirenD = 1e9;
  for (const v of G.vehicles.values()) if (v.type === 'police' && v.driver) sirenD = Math.min(sirenD, Math.hypot(v.x - G.me.x, v.z - G.me.z));
  sfx.siren(sirenD < 120 ? 1 - sirenD / 120 : 0);
  // 自分
  const meP = G.players.get(myId);
  if (meP && G.alive) {
    const me = G.me;
    if (G.hide !== null) meP.mesh.visible = false;
    else if (G.veh) {
      const v = G.vehicles.get(G.veh), seat = v.mesh.userData.seat;
      meP.mesh.visible = v.mesh.userData.openRide;
      meP.mesh.position.set(v.x + Math.sin(v.ry) * seat.z, v.y + seat.y, v.z + Math.cos(v.ry) * seat.z);
      meP.mesh.rotation.y = v.ry;
      animateCharacter(meP.mesh, 0, dt, v.mesh.userData.ride === 'stand' ? { stand: true } : { sit: true });
    } else {
      meP.mesh.visible = true;
      meP.mesh.position.set(me.x, me.y, me.z); meP.mesh.rotation.y = me.ry;
      animateCharacter(meP.mesh, me.climb ? (me.climbing ? 3 : 0) : Math.hypot(me.vx, me.vz), dt, { swim: me.swim, air: !me.onGround && !me.climb, vy: me.vy, climb: !!me.climb, emote: meP.emote });
      people.push(me);
    }
    meP.mesh.userData.shield.visible = G.inv.includes('shield') || G.invuln > srvNow();
    meP.mesh.userData.shield.material.opacity = G.invuln > srvNow() ? 0.45 : 0.12;
  }
  // スモーク
  const st = srvNow();
  G.smokes = G.smokes.filter(s => {
    if (s.until > st) { s.mesh.rotation.y += dt * 0.2; return true; }
    matchGroup.remove(s.mesh); return false;
  });
  G.splinters = G.splinters.filter(g => { if (updateSplinters(g, dt)) return true; matchGroup.remove(g); return false; });
  moneyLayer.update(G.money, t, G.me.x, G.me.z, view.showsY);
  if (view.showsY) for (const m of G.shopMeshes) m.visible = view.showsY(m.userData.y || 0);
  const nv = !G.veh && G.alive ? nearestVehicle() : null;
  for (const v of G.vehicles.values()) v.mesh.userData.label.visible = v === nv;
  // ドア・家の中
  view.doors(people, dt, G.me.x, G.me.z);
  view.setInside(G.alive && !G.veh ? world.houseAt(G.me.x, G.me.z, G.me.y) : null);
}

const camTarget = new THREE.Vector3();
function updateCamera(dt, t) {
  let fx, fy, fz, dist = 5.2, h = 1.6;
  let inside = null;
  if (G.alive) {
    fx = G.me.x; fz = G.me.z; fy = G.me.y;
    if (G.veh) { const ty = G.vehicles.get(G.veh).type; dist = ty === 'bus' ? 15 : ty === 'bike' || ty === 'skate' || ty === 'scooter' ? 5.5 : 9; h = ty === 'bus' ? 3.5 : 2; }
    else inside = world.houseAt(fx, fz, fy);
  } else {
    const list = specTargets();
    if (!list.length) { fx = G.me.x; fz = G.me.z; fy = 0; $('spec-name').textContent = '（逃走者がいません）'; G.specId = null; }
    else {
      G.specIdx = ((G.specIdx % list.length) + list.length) % list.length;
      const p = list[G.specIdx]; G.specId = p.id;
      $('spec-name').textContent = p.name;
      fx = p.x; fy = p.y; fz = p.z; dist = 7; G.specY = p.y;
      G.me.x = fx; G.me.z = fz;
      inside = world.houseAt(fx, fz, fy);
    }
  }
  // 隠れている時：中から外をのぞく一人称
  if (G.alive && G.hide !== null) {
    const hs = world.hides[G.hide];
    const ex = hs.x + Math.sin(hs.ry) * 0.25, ez = hs.z + Math.cos(hs.ry) * 0.25;
    camera.position.set(ex, (hs.y || 0) + (hs.kind === 'dumpster' ? 1.0 : 1.5), ez);
    if (world.indoor) view.viewAt(ex, hs.y || 0, ez);
    const yaw = G.yaw;
    camera.lookAt(ex - Math.sin(yaw) * Math.cos(G.pitch) * 5, camera.position.y - Math.sin(G.pitch) * 5, ez - Math.cos(yaw) * Math.cos(G.pitch) * 5);
    view.follow(ex, ez);
    return;
  }
  // 家の中：屋根を消して上から見下ろす
  let pitch = G.pitch;
  if (inside) { pitch = Math.max(pitch, 0.9); dist = 6; }
  // 学校：見ている階より上を消して、ななめ上から見下ろす
  if (world.indoor) { view.viewAt(fx, fy, fz); if (!G.veh) { pitch = Math.max(pitch, 0.5); dist = Math.max(dist, 6.5); } }
  // カメラと人の間に壁があるか調べて、ぶつかる手前の距離を返す
  const rayDist = (P) => {
    const cp = Math.cos(P), sp = Math.sin(P);
    for (let s = 0.6; s <= dist; s += 0.4) {
      const x = fx + Math.sin(G.yaw) * cp * s, z = fz + Math.cos(G.yaw) * cp * s, y = fy + h + sp * s;
      for (const o of world.nearby(x, z)) {
        if (world.indoor && ((o.surf ? o.base : (o.y0 || 0)) > fy + 1.2)) continue;   // 消している上の階
        if (o.surf) {
          if (inside && o.house === inside.id) continue;
          if (o.kind === 'gable' || o.kind === 'flat') { const top = o.kind === 'flat' ? o.base : o.base + o.rise; if (Math.abs(x - o.x) < o.w / 2 && Math.abs(z - o.z) < o.d / 2 && y < top + 0.2 && y > o.base - 0.3 && fy < o.base - 0.5) return Math.max(0.8, s - 0.4); }
          continue;
        }
        if (o.w !== undefined) {
          if (o.kind === 'fur' || o.kind === 'fence') continue;
          if (inside && o.house === inside.id) continue;
          const margin = o.kind === 'wall' || world.indoor ? 0.3 : 3;
          if (Math.abs(x - o.x) < o.w / 2 + 0.2 && Math.abs(z - o.z) < o.d / 2 + 0.2 && y < o.h + margin && y > (o.y0 || 0) - 0.2) return Math.max(0.8, s - 0.4);
        }
        else if ((x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + 0.2) ** 2 && y < o.h) return Math.max(0.8, s - 0.4);
      }
    }
    return dist;
  };
  // 学校：壁がじゃまな時はカメラを上に起こして、壁ごしに上から見る
  if (world.indoor && !G.veh) { let p2 = pitch; while (p2 < 1.35 && rayDist(p2) < dist * 0.75) p2 += 0.1; pitch = Math.min(1.35, p2); }
  G.camPitch = (G.camPitch ?? pitch) + (pitch - (G.camPitch ?? pitch)) * Math.min(1, dt * 6);
  const P = G.camPitch;
  camTarget.set(fx, fy + h, fz);
  const cp = Math.cos(P), sp = Math.sin(P);
  const d = rayDist(P);
  camera.position.set(fx + Math.sin(G.yaw) * cp * d, Math.max(fy + 0.4, fy + h + sp * d), fz + Math.cos(G.yaw) * cp * d);
  if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; shake = Math.max(0, shake - dt); }
  camera.lookAt(camTarget);
  view.follow(fx, fz);
  // スピード感：ダッシュ中・速い車では視野を少し広げる
  let fovT = 65;
  if (G.alive && !G.veh && G.me.running) fovT = 65 + 8 * Math.min(1, Math.hypot(G.me.vx, G.me.vz) / C.runSpeed);
  if (G.alive && G.veh) fovT = 65 + 12 * Math.max(0, Math.min(1, (Math.abs(G.vs || 0) - 12) / 25));
  if (Math.abs(camera.fov - fovT) > 0.05) { camera.fov += (fovT - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
}

function updateHUD(t) {
  const st = srvNow();
  const left = st < G.playStart ? G.minutes * 60 : Math.max(0, Math.round(G.endsAt - st));
  $('hud-time').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  $('hud-time').classList.toggle('low', left <= 60);
  if (st < G.playStart) { const n = Math.ceil(G.playStart - st); if ($('center-msg').textContent !== String(n) && n > 0) sfx.beep(); $('center-msg').textContent = n > 0 ? n : ''; G.countShown = true; }
  else if (G.countShown) { G.countShown = false; $('center-msg').textContent = ''; }
  $('hud-hc').textContent = G.hc;
  const runners = [...G.players.values()].filter(p => p.role === 'runner');
  $('hud-alive').textContent = `逃走者 残り ${runners.filter(p => p.alive).length}／${runners.length}人`;
  $('hud-stam').style.width = (G.me.stamina / C.staminaMax * 100) + '%';
  const fx = [];
  for (const [k, until] of Object.entries(G.fx || {})) if (until > st) fx.push(`${C.items[k].icon} ${Math.ceil(until - st)}秒`);
  if (G.inv.includes('shield')) fx.push('🛡️ シールド');
  if (G.hide !== null) fx.push('🙈 隠れ中');
  $('hud-fx').innerHTML = fx.map(x => `<div>${x}</div>`).join('');
  const radarOn = (G.fx.radar || 0) > st && G.radarD !== null;
  $('hud-radar').classList.toggle('hidden', !radarOn || !G.alive);
  if (radarOn) { $('hud-radar').textContent = `📡 一番近い鬼まで ${G.radarD}m`; $('hud-radar').classList.toggle('near', G.radarD < 80); }
  if (G.role === 'hunter' && G.alive) {
    const rem = Math.max(0, G.catchReady - st);
    const inRange = nearestRunnerDist() <= C.catchRange;
    $('hud-catch').classList.toggle('inrange', inRange && rem === 0);
    $('hud-catch').querySelector('i').style.height = (rem / C.catchCooldown * 100) + '%';
    $('t-catch').textContent = rem > 0 ? `捕獲 ${rem.toFixed(1)}` : inRange ? '捕獲！' : '捕獲';
    $('t-catch').style.opacity = rem > 0 ? 0.5 : 1;
  }
  if (G.role === 'hunter') {
    const live = (G.fx.scanner || 0) > st;
    $('hud-mapnote').textContent = live ? '🛰️ スキャナー：リアルタイム表示中' : `逃走者の位置：あと${Math.max(0, Math.ceil(G.nextPing - st))}秒で更新`;
  } else {
    $('hud-mapnote').textContent = nowMsSince(G.revealAt) < 1500 ? '⚠ 鬼の位置が公開中！' : '';
  }
  // ヒント
  let hint = '', act = 'アクション';
  if (G.alive && st >= G.playStart && !anyOverlay()) {
    const key = touchMode() ? 'アクション' : 'E';
    if (G.hide !== null) { hint = `${key}：外に出る（鬼が近くに来ると見つかるかも）`; act = '出る'; }
    else if (G.veh) { hint = `${key}：降りる`; act = '降りる'; if (!touchMode()) hint += '　W/S：アクセル/バック　A/D：ハンドル　Space：ブレーキ'; }
    else if (G.me.climb) hint = touchMode() ? 'スティック上下：登る・降りる　ジャンプ：手を離す' : 'W/S：登る・降りる　Space：手を離す';
    else {
      const s = nearestShop(), hd = nearestHide(), v = nearestVehicle();
      if (s) { hint = `${key}：${s.name}で買い物`; act = '買う'; }
      else if (hd && (!v || Math.hypot(hd.x - G.me.x, hd.z - G.me.z) < Math.hypot(v.x - G.me.x, v.z - G.me.z))) { hint = G.hiddenSpots.has(hd.id) ? 'ここは誰かが隠れている' : `${key}：${HIDE_NAME[hd.kind] || '物かげ'}に隠れる`; act = '隠れる'; }
      else if (v) { const vt = C.vehicles[v.type]; hint = vt.role && vt.role !== G.role ? `${vt.name}は鬼専用` : `${key}：${vt.name}に乗る`; act = '乗る'; }
      else {
        for (const l of world.points(G.me.x, G.me.z, 'ladder')) if (Math.hypot(G.me.x - l.x, G.me.z - l.z) < 1.6 && G.me.y < l.top - 0.4 && G.me.y > (l.base || 0) - 0.5) { hint = touchMode() ? 'はしごに向かって進むと登れる' : 'はしごに向かって W で登る'; break; }
      }
    }
  }
  $('hud-hint').textContent = hint;
  $('t-act').textContent = act;

  const marks = [];
  for (const s of G.shops) marks.push({ x: s.x, z: s.z, y: s.y, color: s.fixed ? '#22c55e' : '#c026d3', shape: 'square', r: s.fixed ? 5 : 6, edge: !s.fixed, name: s.fixed ? '' : s.name });
  for (const w of G.warps) marks.push({ x: w.x, z: w.z, y: w.y, color: '#38bdf8', shape: 'diamond', r: 5 });
  for (const m of G.marks) if (m.until > st) marks.push({ x: m.x, z: m.z, y: m.y, color: '#ffd23f', r: m.kind === 'rush' ? 10 : 7, pulse: true, edge: true, name: m.kind === 'chest' ? '宝箱' : m.kind === 'rush' ? 'ゴールドラッシュ' : '' });
  if (G.role === 'hunter') {
    const age = st - G.blipAt;
    for (const [id, x, z, y] of G.blips) { const p = G.players.get(id); if (p && p.alive) marks.push({ x, z, y, color: `rgba(255,59,78,${G.blipLive ? 1 : Math.max(0.35, 1 - age / 12)})`, r: 6, pulse: G.blipLive, edge: true }); }
    for (const p of G.players.values()) if (p.role === 'hunter' && p.id !== myId) marks.push({ x: p.x, z: p.z, y: p.y, color: '#ff9f1c', r: 4 });
  } else {
    if (nowMsSince(G.revealAt) < 1500) for (const [, x, z, y] of G.reveal) marks.push({ x, z, y, color: '#ff3b4e', r: 7, pulse: true, edge: true });
    for (const p of G.players.values()) if (p.role === 'runner' && p.alive && p.id !== myId && nowMsSince(p.seen) < 700) marks.push({ x: p.x, z: p.z, y: p.y, color: '#3ad1ff', r: 4 });
  }
  const meMap = G.alive ? G.me : { x: G.me.x, z: G.me.z };
  const myY = G.alive ? G.me.y : (G.specY || 0);
  // 学校：ちがう階の印は ↑↓ をつけて小さく
  if (world.indoor) for (const m of marks) { if (m.y === undefined) continue; const fd = Math.floor((m.y + 0.05) / world.floorH) - Math.floor((myY + 0.05) / world.floorH); if (fd) { m.label = fd > 0 ? '↑' : '↓'; m.r = Math.max(5.5, (m.r || 5)); m.shape = 'dot'; } }
  const img = mapImg(myY);
  drawMinimap($('minimap'), img, meMap, G.yaw, marks, t);
  if (!$('bigmap').classList.contains('hidden')) drawBigMap($('bigmap-cv'), img, meMap, G.yaw, marks.map(m => ({ ...m, edge: false })), t);
}
const nowMsSince = (ms) => performance.now() - (ms || 0);
const HIDE_NAME = { closet: 'クローゼット', dumpster: 'ゴミ箱', locker: 'ロッカー', stall: 'トイレの個室', curtain: 'カーテンのかげ' };

// ---------------- タイトル画面の背景カメラ（いろいろな街を順番にゆっくり回る） ----------------
const TITLE_SPOTS = (() => {
  const out = [];
  const pick = (kind, did) => { const d = DISTRICTS.find(x => x.id === did), c = districtCenter(d); let best = null, bd = 1e9; for (const o of world.decor.concat(world.circles)) { if (o.kind !== kind) continue; const dd = Math.hypot(o.x - c.x, o.z - c.z); if (dd < bd) { bd = dd; best = o; } } return best ? { x: best.x, z: best.z } : { x: c.x + 50, z: c.z + 50 }; };
  out.push({ ...pick('mailbox', 'hanami'), h: 38, r: 90 });
  out.push({ ...pick('ferris', 'fun'), h: 30, r: 70 });
  out.push({ ...pick('torii', 'shrine'), h: 26, r: 60 });
  out.push({ ...pick('pyrTop', 'ruins'), h: 34, r: 75 });
  out.push({ ...pick('windmill', 'farm'), h: 30, r: 70 });
  out.push({ ...pick('onsen', 'onsen'), h: 28, r: 60 });
  return out;
})();
function titleCamera(t, dt) {
  if (world.indoor) {
    const a = t * 0.06;
    camera.position.set(17 + Math.cos(a) * 95, 48, Math.sin(a) * 95); camera.lookAt(17, 4, 0);
    view.viewAt(0, 99, 0); view.follow(17, 0); view.mood(0, 0, dt, camera.position, settings.quality);
    moneyLayer.update(new Map(), t, 0, 0);
    return;
  }
  const k = Math.floor(t / 14) % TITLE_SPOTS.length, sp = TITLE_SPOTS[k];
  const a = t * 0.05 + k * 1.7, cx = sp.x, cz = sp.z;
  camera.position.set(cx + Math.cos(a) * sp.r, sp.h, cz + Math.sin(a) * sp.r);
  camera.lookAt(cx, 4, cz);
  view.follow(cx, cz);
  view.mood(cx, cz, k !== titleCamera.k ? 10 : dt, camera.position, settings.quality);
  titleCamera.k = k;
  moneyLayer.update(new Map(), t, 0, 0);
}

// ---------------- ループ ----------------
let last = performance.now();
function frame() {
  requestAnimationFrame(frame);
  const nowMs = performance.now();
  const dt = Math.min(0.05, (nowMs - last) / 1000); last = nowMs;
  step(dt, nowMs / 1000);
}
function step(dt, t) {
  input.poll();
  if (G.active) {
    G.minutes = Math.round((G.endsAt - G.playStart) / 60);
    updateLocal(dt);
    updateScene(dt, t);
    updateCamera(dt, t);
    // 煙の中は視界が悪い
    let inSmoke = false;
    for (const s of G.smokes) if ((camera.position.x - s.x) ** 2 + (camera.position.z - s.z) ** 2 < s.r * s.r) inSmoke = true;
    view.smokeFog = inSmoke;
    view.mood(G.me.x, G.me.z, dt, camera.position, settings.quality);
    if (inSmoke) { scene.fog.near = 1; scene.fog.far = 14; scene.fog.color.setHex(0xdde3e8); }
    updateHUD(t);
  } else titleCamera(t, dt);
  input.endFrame();
  if (composer) {
    const night = view.night();
    bloom.strength = 0.12 + night * 0.5; bloom.threshold = 0.97 - night * 0.13; bloom.radius = 0.3 + night * 0.25;
    composer.render();
  } else renderer.render(scene, camera);
  drawPreview(dt);
}
frame();
connect();
// 動作確認用（rAFが止まる環境でもフレームを進められる）
window.__owh = { G, send, local: () => localSrv, input, camera, settings, renderer, THREE, useMap, get world() { return world; }, get view() { return view; }, get scene() { return scene; }, step: (dt = 1 / 60) => step(dt, performance.now() / 1000) };
