import { THREE, G, camera, input, Batch, Colliders, clamp, damp, relock, sign, wait } from './core.js';
import { $, cine, fade, toast } from './ui.js';
import { sfx } from './audio.js';
import { Tutor } from './tutorial.js';
import { viewModel, WEAPONS } from './weapons.js';
import { W } from './world.js';

// Quantico indoor firing range, played in first person with a real gun.
let map = null, R = null;

function buildRange() {
  const s = new THREE.Scene(), b = new Batch(), col = new Colliders(6);
  s.background = new THREE.Color('#1c1915'); s.fog = new THREE.Fog('#2a241c', 16, 44);
  s.add(new THREE.HemisphereLight('#fff0d6', '#8a7350', 2.3));
  b.base(0, -.1, -10, 16, .1, 34, '#5b574d'); b.base(0, 3.6, -10, 16, .12, 34, '#34322c');
  b.base(-8, 0, -10, .2, 3.6, 34, '#7c7564'); b.base(8, 0, -10, .2, 3.6, 34, '#7c7564');
  b.base(0, 0, -27, 16, 3.6, .3, '#3e3a32'); b.base(0, 0, 7, 16, 3.6, .3, '#7c7564');
  for (let x = -7; x <= 7; x += 3.5) if (Math.abs(x) > .1) b.base(x - .0, 0, 3, .1, 1.9, 1.7, '#8d6a42');
  b.base(0, .95, 2.05, 16, .08, .55, '#a57a48'); b.base(0, 0, 2.05, 15.8, .95, .46, '#6d4a2c');
  for (let z = -24; z < 2; z += 4) for (const x of [-5.25, -1.75, 1.75, 5.25]) b.base(x, .004, z, .04, .004, 2, '#d8cfb8');
  for (let z = -22; z <= 0; z += 6) { b.base(0, 3.42, z, 12, .05, .4, '#3a3730'); const lamp = new THREE.Mesh(new THREE.BoxGeometry(11, .04, .28), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.2, 1.6) })); lamp.position.set(0, 3.39, z); s.add(lamp); }
  b.base(0, 0, -26.7, 15.6, 3.2, .1, '#2a2722');
  s.add(b.build());
  s.add(sign('FBI ACADEMY  FIRING RANGE', 0, 3, -26.5, 0, 8, .55, { bg: '#2d2b27', w: 1024, font: '700 54px Georgia,serif' }));
  col.add(-9, -28, -7.9, 8); col.add(7.9, -28, 9, 8); col.add(-9, 1.75, 9, 3); col.add(-9, 6.8, 9, 8);
  return { s, col };
}
function silhouette() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#efe6d2'; x.fillRect(0, 0, 128, 256);
  x.fillStyle = '#1d2a3c';
  x.beginPath(); x.arc(64, 54, 30, 0, 7); x.fill();
  x.beginPath(); x.moveTo(22, 256); x.lineTo(22, 122); x.quadraticCurveTo(26, 92, 64, 90); x.quadraticCurveTo(102, 92, 106, 122); x.lineTo(106, 256); x.fill();
  x.strokeStyle = '#efe6d2'; x.lineWidth = 3;
  for (const r of [18, 34, 48]) { x.beginPath(); x.arc(64, 166, r, 0, 7); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let tex = null;
function makeTarget(x, z) {
  tex = tex || silhouette();
  const pivot = new THREE.Group(); pivot.position.set(x, 0, z);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(.95, 1.9), new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })); p.position.y = 1.05; p.castShadow = false;
  const st = new THREE.Mesh(new THREE.BoxGeometry(.06, 1.1, .06), new THREE.MeshLambertMaterial({ color: '#3a3730' })); st.position.set(0, .05, -.03);
  pivot.add(p, st); pivot.rotation.x = -Math.PI / 2; map.s.add(pivot);
  return { pivot, x, z, up: false, life: 0, hit: false, holes: [] };
}

function refresh() {
  $('hp').textContent = R.score; $('hpL').textContent = '命中';
  $('ammo').textContent = R.rel > 0 ? '装填中' : `${R.ammo} / ∞`;
  $('nades').textContent = WEAPONS.revolver.short;
}
function fire() {
  if (R.rel > 0 || R.cd > 0) return;
  if (R.ammo <= 0) { sfx.empty(); R.cd = .25; R.dry = true; return; }
  R.ammo--; R.shots++; R.cd = WEAPONS.revolver.rate * .75; R.kick = 1.2; sfx.shot();
  R.gun.userData.flash.visible = true; R.flashT = .05;
  const d = new THREE.Vector3(); camera.getWorldDirection(d);
  const sp = .007 * (1 - R.ads * .85);
  d.x += (Math.random() - .5) * sp; d.y += (Math.random() - .5) * sp; d.normalize();
  const o = camera.position;
  for (const t of R.targets) {
    if (!t.up || t.hit) continue;
    const k = (t.z - o.z) / d.z, hx = o.x + d.x * k, hy = o.y + d.y * k;
    if (k > 0 && Math.abs(hx - t.x) < .47 && hy > .1 && hy < 2) {
      t.hit = true; t.life = .4; R.score++; R.hitT = .15; sfx.tick();
      const hole = new THREE.Mesh(new THREE.CircleGeometry(.035, 8), new THREE.MeshBasicMaterial({ color: '#0d0b09' }));
      hole.position.set(hx - t.x, hy - .0, .012); t.pivot.add(hole); t.holes.push(hole);
      break;
    }
  }
}
function update(dt) {
  if (!R) return;
  dt = Math.min(dt, .05);
  const k = input.keys;
  if (input.hit.KeyR) R.adsOn = !R.adsOn;
  R.ads = damp(R.ads, (R.adsOn || input.aim) && R.rel <= 0 ? 1 : 0, 15, dt);
  const look = G.settings.sens * (1 - R.ads * .42);
  if (input.dx || input.dy) R.looked += Math.abs(input.dx) + Math.abs(input.dy);
  R.yaw -= input.dx * .0023 * look; R.pitch = clamp(R.pitch - input.dy * .0021 * look * (G.settings.invert ? -1 : 1), -.7, .7);
  if (k.ArrowLeft) { R.yaw += 1.4 * dt; R.looked += 3; } if (k.ArrowRight) { R.yaw -= 1.4 * dt; R.looked += 3; }
  if (k.ArrowUp) R.pitch += dt; if (k.ArrowDown) R.pitch -= dt;
  R.yaw = clamp(R.yaw, Math.PI - .9, Math.PI + .9);
  R.cd -= dt; R.kick = Math.max(0, R.kick - dt * 4.5);
  if (R.rel > 0) { R.rel -= dt; if (R.rel <= 0) { R.ammo = 6; R.reloaded++; } }
  if (R.ammo === 0 && R.rel <= 0) { R.rel = 1.15; sfx.reload(); }
  if (!G.ui && (input.click || input.hit.Space)) fire();
  // Aim help: the sight is drawn toward a raised target
  let near = null, nd = R.ads > .5 ? .16 : .09;
  for (const t of R.targets) if (t.up && !t.hit) { const y = Math.atan2(t.x - 0, t.z - 3.55), p = Math.atan2(1.2 - 1.58, 3.55 - t.z); let dy = y - R.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const off = Math.hypot(dy, p - R.pitch); if (off < nd) { nd = off; near = [R.yaw + dy, p]; } }
  if (near) { const k = R.ads > .5 ? 3 : 1.5; R.yaw += (near[0] - R.yaw) * (1 - Math.exp(-k * dt)); R.pitch += (near[1] - R.pitch) * (1 - Math.exp(-k * dt)); }
  if (R.flashT > 0) { R.flashT -= dt; if (R.flashT <= 0) R.gun.userData.flash.visible = false; }
  for (const t of R.targets) {
    t.pivot.rotation.x = damp(t.pivot.rotation.x, t.up && !(t.hit && t.life < .12) ? 0 : -Math.PI / 2, 15, dt);
    if (t.up) {
      t.life -= dt;
      if (t.life <= 0) { t.up = false; if (R.test && !t.hit) { R.missed++; } t.holes.forEach(h => t.pivot.remove(h)); t.holes = []; t.hit = false; }
    }
  }
  camera.rotation.order = 'YXZ';
  camera.position.set(0, 1.58, 3.55);
  camera.rotation.set(R.pitch + R.kick * .035, R.yaw + Math.PI, 0);
  const nf = damp(camera.fov, 66 - R.ads * 24, 14, dt);
  if (Math.abs(nf - camera.fov) > .01) { camera.fov = nf; camera.updateProjectionMatrix(); }
  const a = R.ads;
  R.gun.position.set(-a * .16, (R.rel > 0 ? -.13 : 0) + a * .096, R.kick * .05 + a * .03);
  R.gun.rotation.set((R.rel > 0 ? -.6 : 0) + R.kick * .16, 0, R.rel > 0 ? .5 : 0);
  $('cross').style.opacity = (1 - a) * .85;
  R.hitT -= dt; $('hit').style.opacity = R.hitT > 0 ? 1 : 0;
  refresh();
}
const popup = (t, life) => { t.up = true; t.hit = false; t.life = life; };

export const rangeDebug = () => R;
export async function rangeTest() {
  if (!map) map = buildRange();
  await fade(true);
  const targets = [[-3.5, -8], [0, -8], [3.5, -8], [-3.5, -14], [0, -14], [3.5, -14]].map(([x, z]) => makeTarget(x, z));
  const gun = viewModel('revolver'); camera.add(gun); map.s.add(camera);
  R = { yaw: Math.PI, pitch: 0, ads: 0, cd: 0, rel: 0, ammo: 6, shots: 0, score: 0, kick: 0, hitT: 0, flashT: 0, targets, gun, looked: 0, reloaded: 0, test: false, missed: 0, dry: false };
  G.view = { scene: map.s, camera }; G.tick = update; G.lockable = true;
  camera.fov = 66; camera.near = .04; camera.far = 80; camera.updateProjectionMatrix();
  cine(false); $('fps').hidden = false; $('fpsH').innerHTML = '<kbd>カーソル</kbd> 狙う <kbd>R</kbd> 構える <kbd>Space</kbd> 撃つ (弾は自動で装填)';
  $('fpsO').textContent = '教官の指示に従って、射撃の基本を学ぶ'; refresh(); update(.016);
  await fade(false); relock();
  const practice = targets[1];
  await Tutor.drill([
    { text: 'これが支給される<b>.38リボルバー</b>だ。<b>トラックパッドでカーソルを動かす</b>と、照準が一緒に動く。矢印キーでも動かせる。', check: () => R.looked > 60 },
    { text: '[R] で銃を構える。照準が小さくなり、カーソルで細かく狙える。', check: () => R.ads > .85 },
    { text: '正面に標的を出す。カーソルで真ん中に合わせて [Space] で撃て。', begin: () => popup(practice, 999), check: () => practice.hit },
    { text: 'リボルバーは6発。[Space] で残りを撃ち切れ。弾が切れると<b>自動で込め直す</b>。', begin: () => { practice.up = false; }, check: () => R.reloaded > 0 },
  ].map(s => ({ ...s, who: 'クアンティコ教官' })));
  targets.forEach(t => { t.up = false; t.hit = false; });
  Tutor.show('本番だ！ 標的が<b>10枚</b>、順番に立ち上がる。[R] で構えたまま、[Space] で撃て。', '', 'クアンティコ教官');
  await wait(2600);
  Tutor.hide();
  R.score = 0; R.ammo = 6; R.test = true; R.missed = 0;
  for (let i = 3; i > 0; i--) { $('fpsO').textContent = `開始まで ${i}`; sfx.tick(); await wait(650); }
  const order = [1, 3, 5, 0, 4, 2, 1, 5, 3, 4];
  for (let i = 0; i < order.length; i++) {
    $('fpsO').textContent = `標的 ${i + 1} / 10   命中 ${R.score}`;
    const t = targets[order[i]]; popup(t, 2.3);
    const t0 = performance.now();
    while (t.up && performance.now() - t0 < 2500) await wait(40);
    await wait(240);
  }
  const hits = R.score;
  $('fpsO').textContent = `結果: 10枚中 ${hits}枚 命中`;
  await wait(1300);
  await fade(true);
  targets.forEach(t => map.s.remove(t.pivot));
  camera.remove(gun); map.s.remove(camera); camera.rotation.order = 'XYZ';
  $('fps').hidden = true; $('hpL').textContent = '体力';
  $('fpsH').innerHTML = FPS_HELP;
  R = null; G.tick = null; G.lockable = false; G.view = null;
  document.exitPointerLock?.();
  await fade(false);
  return hits;
}
const FPS_HELP = '<kbd>R</kbd>構える <kbd>Space</kbd>撃つ <kbd>←→</kbd>向き <kbd>Shift</kbd>走る <kbd>C</kbd>しゃがむ <kbd>1</kbd>-<kbd>3</kbd>武器 <kbd>G</kbd>閃光弾 <kbd>Q</kbd>投降勧告 <kbd>E</kbd>確保';

// Score attack from the gun shop: 15 targets, faster each time, points for speed
export async function rangeChallenge() {
  if (!map) map = buildRange();
  W.leave();
  await fade(true);
  const targets = [[-3.5, -8], [0, -8], [3.5, -8], [-3.5, -14], [0, -14], [3.5, -14]].map(([x, z]) => makeTarget(x, z));
  const id = G.inv?.equip && G.inv.equip !== 'shotgun' ? G.inv.equip : 'revolver';
  const gun = viewModel(id); camera.add(gun); map.s.add(camera);
  R = { yaw: Math.PI, pitch: 0, ads: 0, cd: 0, rel: 0, ammo: 6, shots: 0, score: 0, kick: 0, hitT: 0, flashT: 0, targets, gun, looked: 0, reloaded: 0, test: true, missed: 0, dry: false };
  G.view = { scene: map.s, camera }; G.tick = update; G.lockable = true;
  camera.fov = 66; camera.near = .04; camera.far = 80; camera.updateProjectionMatrix();
  cine(false); $('fps').hidden = false; $('fpsH').innerHTML = '<kbd>カーソル</kbd> 狙う <kbd>R</kbd> 構える <kbd>Space</kbd> 撃つ';
  refresh(); update(.016);
  await fade(false); relock();
  for (let i = 3; i > 0; i--) { $('fpsO').textContent = `記録挑戦  標的15枚  開始まで ${i}`; sfx.tick(); await wait(650); }
  let points = 0, hits = 0;
  for (let i = 0; i < 15; i++) {
    const life = Math.max(1.05, 2.1 - i * .07), t = targets[Math.floor(Math.random() * 6)];
    popup(t, life);
    const t0 = performance.now();
    while (t.up && performance.now() - t0 < life * 1000 + 150) await wait(30);
    if (t.hit) { hits++; points += 100 + Math.max(0, Math.round((1 - (performance.now() - t0) / (life * 1000)) * 100)); }
    $('fpsO').textContent = `標的 ${i + 1} / 15   命中 ${hits}   ${points}点`;
    await wait(200 + Math.random() * 250);
  }
  $('fpsO').textContent = `結果: ${hits} / 15 命中   ${points}点`;
  await wait(1500);
  await fade(true);
  targets.forEach(t => map.s.remove(t.pivot));
  camera.remove(gun); map.s.remove(camera); camera.rotation.order = 'XYZ';
  $('fps').hidden = true; $('fpsH').innerHTML = FPS_HELP;
  R = null; G.view = null;
  W.enter();
  await fade(false);
  return { hits, score: points };
}
