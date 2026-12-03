import { THREE, G, camera, input, Batch, Colliders, clamp, damp, angDamp, sign } from './core.js';
import { makeHuman, animHuman, legsGait, aimPose, handsUp, kneelCuffed, SKINS, HAIRC } from './actors.js';
import { $, fpsHud, toast, cine } from './ui.js';
import { sfx } from './audio.js';
import { relock } from './core.js';
import { Guide } from './guide.js';
import { Inv, WEAPONS, viewModel } from './weapons.js';
import { Tutor } from './tutorial.js';
import { save } from './core.js';

// First-person Hostage Rescue Team breach inside the Pier 9 warehouse.
function buildMap() {
  const s = new THREE.Scene(), col = new Colliders(10), b = new Batch();
  s.background = new THREE.Color('#1f1c18');
  s.fog = new THREE.Fog('#2a241c', 16, 62);
  s.add(new THREE.HemisphereLight('#fff0d6', '#8a7350', 2.5));
  const dl = new THREE.DirectionalLight('#ffd199', 1.4); dl.position.set(-10, 20, 10); dl.castShadow = true; dl.shadow.bias = -.0006; dl.shadow.normalBias = .05;
  dl.shadow.mapSize.set(2048, 2048); Object.assign(dl.shadow.camera, { left: -36, right: 36, top: 30, bottom: -30, far: 60 }); s.add(dl);
  b.base(0, -.1, 0, 62, .1, 42, '#5f5a50'); b.base(0, 5.2, 0, 62, .15, 42, '#3b3932');
  for (let x = -28; x <= 28; x += 7) b.base(x, 4.75, 0, .35, .45, 42, '#6c4e35');
  const wall = (x0, z0, x1, z1, c = '#7c7564') => {
    const w = Math.abs(x1 - x0) || .4, d = Math.abs(z1 - z0) || .4;
    b.base((x0 + x1) / 2, 0, (z0 + z1) / 2, w, 5.2, d, c);
    b.base((x0 + x1) / 2, 0, (z0 + z1) / 2, w + .04, .9, d + .04, '#5b5548');
    col.add((x0 + x1) / 2 - w / 2, (z0 + z1) / 2 - d / 2, (x0 + x1) / 2 + w / 2, (z0 + z1) / 2 + d / 2, 0, 5.2);
  };
  wall(-30, -20, 30, -20); wall(-30, 20, -2, 20); wall(2, 20, 30, 20); wall(-30, -20, -30, 20); wall(30, -20, 30, 20);
  wall(-30, 6, -4, 6); wall(4, 6, 30, 6);
  wall(-30, -8, -16, -8, '#83705a'); wall(-10, -8, 10, -8, '#83705a'); wall(16, -8, 30, -8, '#83705a');
  wall(-10, -20, -10, -14, '#83705a'); wall(-10, -10, -10, -8, '#83705a');
  wall(12, 6, 12, 13); wall(12, 17, 12, 20);
  const crate = (x, z, w, d, h = 1.35, c = '#a57a48') => {
    b.base(x, 0, z, w, h, d, c); b.base(x, h, z, w * .92, .06, d * .92, '#8a6238');
    b.box(x, h / 2, z + d / 2 + .02, w, .12, .03, '#6f4d2b'); b.box(x, h / 2, z - d / 2 - .02, w, .12, .03, '#6f4d2b');
    col.add(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, h);
  };
  [[-13, 14, 3, 2], [-20, 11, 2.2, 3], [7, 12, 2.5, 2.5], [20, 14, 4, 2, 2.2, '#3f6d6d'], [-22, 1, 4, 2.2, 1.45, '#b85236'], [-8, -1, 3, 2], [8, 2, 2.5, 2.2], [17, -2, 2.2, 4, 2.4, '#3f6d6d'], [24, 2, 3, 2],
    [-3, -14, 3, 2], [8, -16, 3.2, 2.2, 2.2, '#b85236'], [20, -13, 2.5, 3], [-20, -12, 3, 1.4], [-27, -11, 2, 2]].forEach(c => crate(...c));
  s.add(b.build());
  for (const [x, z] of [[-16, 13], [10, 13], [-14, -1], [14, -1], [-20, -14], [10, -14]]) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(.42, .26, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd28a', side: THREE.DoubleSide, toneMapped: false }));
    m.position.set(x, 4.45, z); s.add(m);
    const l = new THREE.PointLight('#ffbf70', 16, 15, 1.7); l.position.set(x, 4.1, z); s.add(l);
  }
  const ex = sign('EXIT', 0, 4, 19.75, Math.PI, 1.8, .6, { bg: '#2c6e49' }); s.add(ex);
  return { s, col };
}

const SPAWNS = [[-8, 12], [18, 10], [-18, -3], [2, 1], [22, -1], [5, -13], [20, -17], [-15, -17], [-26, -15]];
let map = null, R = null;

function viewGun() {
  const b = new Batch();
  b.base(.2, -.26, -.48, .075, .1, .55, '#34363b'); b.base(.2, -.235, -.82, .035, .035, .32, '#232529');
  b.base(.2, -.38, -.36, .06, .15, .09, '#2a2c30'); b.base(.2, -.35, -.2, .085, .1, .18, '#3f2d1f');
  b.base(.2, -.17, -.55, .018, .04, .025, '#232529');
  b.geo(new THREE.IcosahedronGeometry(.075, 0), '#b98b67', .2, -.36, -.31, 1, 1, 1.4);
  b.geo(new THREE.CylinderGeometry(.06, .08, .34, 6), '#25292e', .28, -.47, -.14, 1, 1, 1, 1.1);
  const m = b.build({ cast: false, receive: false });
  m.traverse(o => { o.renderOrder = 10; });
  const flash = new THREE.Mesh(new THREE.IcosahedronGeometry(.075, 0), new THREE.MeshBasicMaterial({ color: '#ffe19a', toneMapped: false }));
  flash.position.set(.2, -.22, -1.04); flash.visible = false;
  const g = new THREE.Group(); g.add(m, flash); g.userData.flash = flash;
  m.position.set(.22, -.12, .1); flash.position.x += .22; flash.position.y -= .12; flash.position.z += .1;
  g.scale.setScalar(.38);
  return g;
}

function mkEnemy(x, z, i) {
  const h = makeHuman({ skin: SKINS[(i * 2) % 5], hair: HAIRC[i % 4], hairStyle: ['short', 'bald', 'afro'][i % 3], coat: ['#3f4438', '#52473a', '#35404a'][i % 3], tie: '#1d1a17', shirt: '#a9a18c', pants: '#2a2926' });
  const gun = new THREE.Mesh(new THREE.BoxGeometry(.07, .55, .1), new THREE.MeshLambertMaterial({ color: '#111' }));
  gun.position.set(0, -.86, .05); h.userData.parts.armR.add(gun);
  h.position.set(x, 0, z); h.rotation.y = Math.random() * 6.28; aimPose(h); map.s.add(h);
  return { h, x, z, hp: 100, st: 'idle', t: .5 + Math.random(), cd: 0, ph: Math.random() * 6, stun: 0, strafe: Math.random() > .5 ? 1 : -1 };
}

const eye = () => ({ x: R.x, y: R.eyeH, z: R.z });
const vis = (a, b) => map.col.ray(a, b) >= .985;

export function startRaid() {
  return new Promise(done => {
    if (!map) map = buildMap();
    if (R) cleanup();
    const list = SPAWNS.map((p, i) => mkEnemy(p[0], p[1], i));
    const hostage = makeHuman({ skin: SKINS[1], hair: '#6d5a44', hairStyle: 'bob', coat: '#d8d0bd', tie: '#27425f', female: true, pants: '#544b40' });
    hostage.position.set(-25, 0, -17.2); hostage.rotation.y = .5; handsUp(hostage); map.s.add(hostage);
    const team = [[-1.2, 18], [1.2, 18]].map(([x, z]) => {
      const h = makeHuman({ tactical: true, coat: '#2b3036', hair: '#20252b', hairStyle: 'short', skin: x < 0 ? SKINS[3] : SKINS[0] });
      h.position.set(x, 0, z); aimPose(h); map.s.add(h);
      return { h, x, z, cd: 1.2, ph: 0, side: Math.sign(x) };
    });
    const wid = G.inv?.equip || 'smg', wpn = WEAPONS[wid], wa = G.inv?.ammo?.[wid] || { mag: wpn.mag, res: wpn.reserve };
    const gun = viewModel(wid); camera.add(gun); map.s.add(camera);
    const spark = new THREE.Mesh(new THREE.IcosahedronGeometry(.07, 0), new THREE.MeshBasicMaterial({ color: '#ffd98a', toneMapped: false }));
    spark.visible = false; map.s.add(spark);
    R = { spark, sparkT: 0, vx: 0, vz: 0, ads: 0, eyeH: 1.62, swayX: 0, swayY: 0, dmgT: 0, x: 0, z: 18.6, yaw: Math.PI, pitch: 0, wpn, wid, hp: 100, ammo: wa.mag, reserve: wa.res, rel: 0, cd: 0, nades: 3, enemies: list, hostage, team, gun, rescued: false, time: 0, kick: 0, flash: 0, hurt: 0, hitT: 0, arrests: 0, downs: 0, done, shoutCd: 0, ended: false, crouch: false, shots: 0, hits: 0, walk: 0 };
    G.view = { scene: map.s, camera }; G.tick = updateRaid; G.lockable = true;
    camera.fov = 72; camera.near = .04; camera.far = 120; camera.updateProjectionMatrix();
    cine(false); fpsHud(true); refresh();
    $('fpsO').textContent = '目標: エレン・マーシュ博士を救出せよ';
    relock();
  });
}

function refresh() {
  $('hp').textContent = Math.max(0, Math.ceil(R.hp));
  $('ammo').textContent = R.rel > 0 ? '装填中' : `${R.ammo} / ${R.reserve}`;
  $('nades').textContent = `閃光弾 ${R.nades}`;
}
function cleanup() {
  if (G.inv?.ammo) G.inv.ammo[R.wid] = { mag: R.ammo, res: R.reserve };
  for (const e of R.enemies) map.s.remove(e.h);
  map.s.remove(R.hostage, R.spark); R.team.forEach(t => map.s.remove(t.h));
  camera.remove(R.gun); map.s.remove(camera);
  camera.rotation.order = 'XYZ'; $('lockMark').hidden = true;
  Guide.hideMarker();
  fpsHud(false); $('flash').style.opacity = 0; $('hurt').style.opacity = 0; $('dmg').style.opacity = 0;
}
function finish(result) {
  if (R.ended) return; R.ended = true;
  const stats = { result, time: Math.round(R.time), arrests: R.arrests, downs: R.downs, hp: Math.max(0, Math.round(R.hp)), acc: R.shots ? Math.round(R.hits / R.shots * 100) : 0 };
  const d = R.done; cleanup(); R = null; G.tick = null; G.lockable = false;
  d(stats);
}

function fire() {
  if (R.rel > 0 || R.cd > 0) return;
  if (R.ammo <= 0) { sfx.empty(); R.cd = .22; return; }
  R.ammo--; R.shots++; R.cd = R.wpn.rate; R.kick = Math.min(R.kick + .7, 1.6); sfx.shot();
  R.gun.userData.flash.visible = true; R.flashT = .04;
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  const moving = clamp(Math.hypot(R.vx, R.vz) / 5, 0, 1);
  const sp = Math.max(.002, (.012 + R.kick * .012 + moving * .016 - G.stats.shoot * .0007) * (1 - R.ads * .78));
  dir.x += (Math.random() - .5) * sp; dir.y += (Math.random() - .5) * sp; dir.z += (Math.random() - .5) * sp; dir.normalize();
  const o = eye(), far = { x: o.x + dir.x * 70, y: o.y + dir.y * 70, z: o.z + dir.z * 70 };
  const wallT = map.col.ray(o, far) * 70;
  R.spark.position.set(o.x + dir.x * (wallT - .03), o.y + dir.y * (wallT - .03), o.z + dir.z * (wallT - .03));
  R.spark.visible = wallT < 69; R.sparkT = .06;
  const test = (x, z, y, r) => {
    const cx = x - o.x, cy = y - o.y, cz = z - o.z, t = cx * dir.x + cy * dir.y + cz * dir.z;
    if (t < 0 || t > wallT) return null;
    const dx = cx - dir.x * t, dy = cy - dir.y * t, dz = cz - dir.z * t;
    return dx * dx + dy * dy + dz * dz < r * r ? t : null;
  };
  const hp = R.hostage.position;
  let hostageT = test(hp.x, hp.z, 1.3, .36); const hh = test(hp.x, hp.z, 1.72, .19); if (hh !== null) hostageT = hh;
  let best = null, bt = 1e9, head = false;
  for (const e of R.enemies) {
    if (e.st === 'down' || e.st === 'cuffed') continue;
    const th = test(e.x, e.z, 1.72, .19), tb = test(e.x, e.z, 1.2, .42);
    const t = th ?? tb;
    if (t !== null && t < bt) { bt = t; best = e; head = th !== null; }
  }
  if (hostageT !== null && hostageT < bt) { sfx.bad(); return finish('hostage'); }
  if (best) {
    R.hits++; R.hitT = .12; sfx.tick();
    if (best.st === 'surrender') toast('投降者を撃った。評価が下がる。', 'radio');
    best.hp -= head ? Math.max(110, R.wpn.dmg * 1.6) : R.wpn.dmg;
    if (best.st === 'idle') { best.st = 'alert'; best.t = 0; }
    if (best.hp <= 0) drop(best);
  }
  // Noise wakes nearby suspects
  if (!R.hold) for (const e of R.enemies) if (e.st === 'idle' && Math.hypot(e.x - R.x, e.z - R.z) < 18) { e.st = 'alert'; e.t = .55; }
}
// Gentle aim magnetism toward a visible suspect, stronger while aiming
// Visible suspects, nearest to the sight line first
function raidTargets() {
  const o = eye();
  return R.enemies.filter(e => ['idle', 'alert', 'stun'].includes(e.st) && Math.hypot(e.x - R.x, e.z - R.z) < 32 && vis(o, { x: e.x, y: 1.4, z: e.z }))
    .map(e => { let dy = Math.atan2(e.x - R.x, e.z - R.z) - R.yaw; return [e, Math.abs(Math.atan2(Math.sin(dy), Math.cos(dy)))]; })
    .sort((a, b) => a[1] - b[1]).map(q => q[0]);
}
function aimAssist(dt) {
  const o = eye(); let best = null, bd = 1e9;
  // Locked: the sight follows the chosen suspect firmly
  if (R.adsOn && R.lock) {
    const e = R.lock;
    if (!['idle', 'alert', 'stun'].includes(e.st)) R.lock = raidTargets()[0] || null;
    else {
      const d = Math.hypot(e.x - R.x, e.z - R.z);
      R.yaw = angDamp(R.yaw, Math.atan2(e.x - R.x, e.z - R.z), 12, dt); R.pitch = damp(R.pitch, Math.atan2(1.3 - o.y, d), 12, dt);
      lockMarkFps(e); return;
    }
  }
  lockMarkFps(null);
  for (const e of R.enemies) {
    if (!['idle', 'alert', 'stun'].includes(e.st)) continue;
    const d = Math.hypot(e.x - R.x, e.z - R.z); if (d > 30) continue;
    const yaw = Math.atan2(e.x - R.x, e.z - R.z), pitch = Math.atan2(1.3 - o.y, d);
    let dy = yaw - R.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const off = Math.hypot(dy, pitch - R.pitch);
    if (off < (R.ads > .5 ? .2 : .12) && off < bd && vis(o, { x: e.x, y: 1.4, z: e.z })) { bd = off; best = { yaw: R.yaw + dy, pitch }; }
  }
  if (!best) return;
  const k = R.ads > .5 ? 3.5 : 2;
  R.yaw = angDamp(R.yaw, best.yaw, k, dt); R.pitch = damp(R.pitch, best.pitch, k, dt);
}
function lockMarkFps(e) {
  const el = $('lockMark');
  if (!e) { el.hidden = true; return; }
  const v = new THREE.Vector3(e.x, 1.2, e.z).project(camera);
  if (v.z > 1) { el.hidden = true; return; }
  el.hidden = false; el.className = '';
  el.style.transform = `translate(${(v.x + 1) * innerWidth / 2 - 32}px,${(1 - v.y) * innerHeight / 2 - 46}px)`;
  el.querySelector('u b').style.width = Math.max(0, e.hp) + '%';
  el.querySelector('small').textContent = e.st === 'stun' ? '気絶中: E で手錠' : '犯人';
}
function swapWeapon(id) {
  G.inv.ammo[R.wid] = { mag: R.ammo, res: R.reserve };
  camera.remove(R.gun); R.gun = viewModel(id); camera.add(R.gun);
  R.wid = id; R.wpn = WEAPONS[id]; R.ammo = G.inv.ammo[id].mag; R.reserve = G.inv.ammo[id].res; R.rel = 0; G.inv.equip = id; sfx.reload();
  toast(R.wpn.name, '', 1200);
}
function drop(e) { e.st = 'down'; e.h.rotation.x = -Math.PI / 2; e.h.position.y = .25; R.downs++; }
function shout() {
  if (R.shoutCd > 0) return; R.shoutCd = 2.2; R.shouted = true;
  sfx.radio(); toast('「FBIだ！ 武器を捨てて手を上げろ！」');
  if (R.hold) return;
  const o = eye();
  for (const e of R.enemies) {
    if (!['idle', 'alert', 'stun'].includes(e.st)) continue;
    const d = Math.hypot(e.x - R.x, e.z - R.z);
    if (d > 15 || !vis(o, { x: e.x, y: 1.5, z: e.z })) continue;
    const chance = (e.st === 'stun' ? .92 : e.st === 'idle' ? .52 : .28) + G.stats.talk * .045;
    if (Math.random() < chance) { e.st = 'surrender'; handsUp(e.h); e.h.userData.parts.armR.children[0].visible = false; }
    else if (e.st === 'idle') { e.st = 'alert'; e.t = .3; }
  }
}
function throwFlash() {
  if (R.nades <= 0) return; R.nades--; refresh();
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  const o = eye(), to = { x: o.x + dir.x * 11, y: 1.2, z: o.z + dir.z * 11 }, t = map.col.ray(o, to);
  const p = { x: o.x + (to.x - o.x) * Math.max(0, t - .05), y: 1.2, z: o.z + (to.z - o.z) * Math.max(0, t - .05) };
  setTimeout(() => {
    if (!R) return;
    sfx.bang();
    for (const e of R.enemies) {
      if (!['idle', 'alert'].includes(e.st)) continue;
      if (Math.hypot(e.x - p.x, e.z - p.z) < 10 && vis(p, { x: e.x, y: 1.5, z: e.z })) { e.st = 'stun'; e.stun = 4.6; }
    }
    if (Math.hypot(R.x - p.x, R.z - p.z) < 7 && vis(p, eye())) R.flash = 1;
  }, 620);
}

function updateRaid(dt) {
  if (!R) return;
  dt = Math.min(dt, .05); R.time += dt;
  const k = input.keys;
  if (input.hit.KeyR) { R.adsOn = !R.adsOn; R.lock = null; sfx.tick(); }
  if (R.adsOn && (input.hit.ArrowLeft || input.hit.ArrowRight)) { const l = raidTargets(); if (l.length) { const i = l.indexOf(R.lock); R.lock = l[((i + (input.hit.ArrowLeft ? -1 : 1)) % l.length + l.length) % l.length]; sfx.tick(); } }
  R.ads = damp(R.ads, (R.adsOn || input.aim) && R.rel <= 0 ? 1 : 0, 15, dt);
  const look = G.settings.sens * (1 - R.ads * .42);
  R.yaw -= input.dx * .0023 * look; R.pitch = clamp(R.pitch - input.dy * .0021 * look * (G.settings.invert ? -1 : 1), -1.35, 1.35);
  R.swayX = damp(R.swayX, clamp(input.dx * .00045, -.035, .035), 11, dt); R.swayY = damp(R.swayY, clamp(input.dy * .00045, -.035, .035), 11, dt);
  if (!(R.adsOn && R.lock)) { if (k.ArrowLeft) R.yaw += 1.9 * dt; if (k.ArrowRight) R.yaw -= 1.9 * dt; }
  R.crouch = !!(k.ControlLeft || k.KeyC);
  R.eyeH = damp(R.eyeH, R.crouch ? 1.05 : 1.62, 13, dt);
  let mx = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), mz = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
  const sp = R.crouch ? 2.2 : k.ShiftLeft && R.ads < .3 && mz > 0 ? 6.6 : R.ads > .5 ? 2.7 : 4.4;
  let wx = 0, wz = 0;
  if (mx || mz) {
    const l = Math.hypot(mx, mz), f = [Math.sin(R.yaw), Math.cos(R.yaw)], r = [-f[1], f[0]];
    wx = (f[0] * mz + r[0] * mx) / l * sp; wz = (f[1] * mz + r[1] * mx) / l * sp;
  }
  const dvx = wx - R.vx, dvz = wz - R.vz, dl = Math.hypot(dvx, dvz), acc = Math.min(dl, ((wx || wz) ? 30 : 26) * dt);
  if (dl > 1e-4) { R.vx += dvx / dl * acc; R.vz += dvz / dl * acc; }
  const ox = R.x, oz = R.z;
  R.x += R.vx * dt; R.z += R.vz * dt;
  if (map.col.push(R, .38)) { R.vx = (R.x - ox) / dt; R.vz = (R.z - oz) / dt; }
  const groundSpeed = Math.hypot(R.vx, R.vz);
  R.walk += dt * groundSpeed * 2.3;
  // Weapon state
  R.cd -= dt; R.shoutCd -= dt; R.kick = Math.max(0, R.kick - dt * 3.6);
  if (R.sparkT > 0) { R.sparkT -= dt; if (R.sparkT <= 0) R.spark.visible = false; }
  if (R.rel > 0) { R.rel -= dt; if (R.rel <= 0) { const n = Math.min(R.wpn.mag - R.ammo, R.reserve); R.ammo += n; R.reserve -= n; } }
  if (R.ammo === 0 && R.reserve > 0 && R.rel <= 0) { R.rel = R.wpn.reload; sfx.reload(); }
  if (!G.ui && (input.click || (input.keys.Space && (R.wpn.auto || input.hit.Space)) || (R.wpn.auto && input.down && document.pointerLockElement))) fire();
  aimAssist(dt);
  for (let i = 0; i < 3; i++) if (input.hit['Digit' + (i + 1)] && G.inv?.weapons[i] && G.inv.weapons[i] !== R.wid) swapWeapon(G.inv.weapons[i]);
  if (!R) return;
  if (input.hit.KeyG) throwFlash();
  if (input.hit.KeyQ) shout();
  if (R.flashT > 0) { R.flashT -= dt; if (R.flashT <= 0) R.gun.userData.flash.visible = false; }

  // Contextual arrest / rescue
  let interact = null;
  for (const e of R.enemies) if ((e.st === 'surrender' || e.st === 'stun') && Math.hypot(e.x - R.x, e.z - R.z) < 2.6) interact = e;
  const hd = Math.hypot(R.hostage.position.x - R.x, R.hostage.position.z - R.z);
  let hint = '';
  if (interact) { hint = 'E: 手錠をかける'; if (input.hit.KeyE) { interact.st = 'cuffed'; interact.h.userData.parts.armR.children.forEach(c => { if (c.geometry?.type === 'BoxGeometry') c.visible = false; }); kneelCuffed(interact.h); R.arrests++; sfx.good(); toast('容疑者を逮捕した', 'good', 1800); } }
  else if (!R.rescued && hd < 2.7) { hint = 'E: 博士を救出する'; if (input.hit.KeyE) { R.rescued = true; sfx.good(); animHuman(R.hostage, 0, 0); toast('博士を確保。南の出口まで護衛せよ！', 'radio'); } }

  const left = R.enemies.filter(e => ['idle', 'alert', 'stun'].includes(e.st)).length;
  $('fpsO').textContent = hint || (R.rescued ? `博士を連れて南の出口へ  (敵 残り${left})` : `黄色い印の博士のもとへ進む  (敵 残り${left})`);

  if (!R.hold) updateEnemies(dt);
  if (!R) return;
  updateTeam(dt);
  if (R.rescued) {
    const h = R.hostage, dx = R.x - h.position.x, dz = R.z - h.position.z, d = Math.hypot(dx, dz);
    if (d > 8 || (d > 3.5 && !vis({ x: h.position.x, y: 1.4, z: h.position.z }, { x: R.x, y: 1.4, z: R.z }))) {
      // Keep the escort from snagging on doorways
      const p = { x: R.x - Math.sin(R.yaw) * 1.5, z: R.z - Math.cos(R.yaw) * 1.5 };
      map.col.push(p, .34); h.position.x = p.x; h.position.z = p.z;
    } else if (d > 1.7) {
      const p = { x: h.position.x + dx / d * 5.2 * dt, z: h.position.z + dz / d * 5.2 * dt };
      map.col.push(p, .34); h.position.x = p.x; h.position.z = p.z; h.rotation.y = Math.atan2(dx, dz);
      R.hwalk = (R.hwalk || 0) + dt * 10; animHuman(h, R.hwalk, .75);
    } else animHuman(h, 0, 0);
    if (R.z > 16.8 && Math.abs(R.x) < 7 && h.position.z > 13) return finish('win');
  }

  const e = eye(), bobK = clamp(groundSpeed / 4.4, 0, 1) * (1 - R.ads * .75), bob = Math.sin(R.walk) * .022 * bobK, bobX = Math.cos(R.walk * .5) * .012 * bobK;
  camera.position.set(e.x, e.y + bob, e.z);
  camera.rotation.order = 'YXZ'; camera.rotation.set(R.pitch + R.kick * .018, R.yaw + Math.PI, 0);
  const fov = 74 - R.ads * 24 + (groundSpeed > 5 ? 4 : 0), nf = damp(camera.fov, fov, 14, dt);
  if (Math.abs(nf - camera.fov) > .01) { camera.fov = nf; camera.updateProjectionMatrix(); }
  // Hip position blends to the centre sight line while aiming
  const a = R.ads;
  R.gun.position.set(-a * .16 + bobX - R.swayX, (R.rel > 0 ? -.13 : Math.abs(bob) * .5 + R.swayY) + a * .096, R.kick * .035 + a * .03);
  R.gun.rotation.set(R.rel > 0 ? -.55 : R.kick * .05, -R.swayX * 1.5, -R.swayX * 1.2);
  $('cross').style.opacity = (1 - a) * .85;
  const objective = R.rescued ? { x: 0, z: 19, h: 1.7, name: '出口' } : { x: R.hostage.position.x, z: R.hostage.position.z, h: 2.1, name: 'マーシュ博士' };
  camera.updateMatrixWorld();
  Guide.marker(objective, camera, R.x, R.z);
  R.dmgT = Math.max(0, R.dmgT - dt * 1.4); $('dmg').style.opacity = R.dmgT;
  R.flash = Math.max(0, R.flash - dt * .55); $('flash').style.opacity = R.flash;
  R.hurt = Math.max(0, R.hurt - dt * 1.7); $('hurt').style.opacity = R.hurt;
  R.hitT -= dt; $('hit').style.opacity = R.hitT > 0 ? 1 : 0;
  refresh();
}

function updateEnemies(dt) {
  const pe = { x: R.x, y: R.crouch ? 1.05 : 1.55, z: R.z };
  for (const e of R.enemies) {
    if (e.st === 'down' || e.st === 'cuffed') continue;
    const dx = R.x - e.x, dz = R.z - e.z, d = Math.hypot(dx, dz), head = { x: e.x, y: 1.55, z: e.z };
    if (e.st === 'surrender') { e.h.rotation.y = angDamp(e.h.rotation.y, Math.atan2(dx, dz), 5, dt); continue; }
    if (e.st === 'stun') {
      e.stun -= dt; e.h.rotation.y += Math.sin(R.time * 9) * dt * 2;
      if (e.stun <= 0) { e.st = 'alert'; e.t = .4; aimPose(e.h); } continue;
    }
    const see = d < 27 && vis(head, pe);
    if (e.st === 'idle') {
      e.t -= dt; if (e.t < 0) { e.t = 2 + Math.random() * 3; e.turn = Math.random() * 6.28; }
      if (e.turn !== undefined) e.h.rotation.y = angDamp(e.h.rotation.y, e.turn, 2, dt);
      const fx = Math.sin(e.h.rotation.y), fz = Math.cos(e.h.rotation.y);
      if (see && (d < 6 || (dx * fx + dz * fz) / (d || 1) > .3)) { e.st = 'alert'; e.t = Math.max(.42, .85 - R.time * .004); }
      continue;
    }
    // Alert
    e.h.rotation.y = angDamp(e.h.rotation.y, Math.atan2(dx, dz), 8, dt);
    e.t -= dt; e.cd -= dt;
    let vx = 0, vz = 0;
    if (!see || d > 13) { vx = dx / (d || 1) * 2.8; vz = dz / (d || 1) * 2.8; }
    else if (d > 5) { vx = -dz / d * e.strafe * 1.6; vz = dx / d * e.strafe * 1.6; if (Math.random() < dt * .6) e.strafe *= -1; }
    if (vx || vz) {
      const p = { x: e.x + vx * dt, z: e.z + vz * dt };
      map.col.push(p, .4); e.x = p.x; e.z = p.z; e.h.position.x = p.x; e.h.position.z = p.z;
      e.ph += dt * Math.hypot(vx, vz) * 3.4; legsGait(e.h, e.ph, 1);
    } else legsGait(e.h, e.ph, 0);
    if (see && e.t <= 0 && e.cd <= 0) {
      e.cd = .72 + Math.random() * .75; sfx.far();
      const moving = (input.keys.KeyW || input.keys.KeyA || input.keys.KeyS || input.keys.KeyD) ? .68 : 1;
      const p = clamp((.62 - d * .018) * moving * (R.crouch ? .72 : 1), .1, .72);
      if (Math.random() < p) {
        R.hp -= 9 + Math.random() * 6; R.hurt = 1; sfx.hurt();
        R.dmgT = 1; $('dmg').style.transform = `rotate(${-(Math.atan2(e.x - R.x, e.z - R.z) - R.yaw)}rad)`;
        if (R.hp <= 0) return finish('dead');
      }
    }
  }
}

function updateTeam(dt) {
  R.team.forEach((t, i) => {
    const a = R.yaw + (t.side > 0 ? 2.4 : -2.4), tx = R.x + Math.sin(a) * 2.2, tz = R.z + Math.cos(a) * 2.2, dx = tx - t.x, dz = tz - t.z, d = Math.hypot(dx, dz);
    if (d > 9) {
      const p = { x: tx, z: tz }; map.col.push(p, .38); t.x = p.x; t.z = p.z; t.h.position.set(p.x, 0, p.z);
    } else if (d > .5) {
      const p = { x: t.x + dx / d * Math.min(5.6, d * 2.5) * dt, z: t.z + dz / d * Math.min(5.6, d * 2.5) * dt };
      map.col.push(p, .38); t.x = p.x; t.z = p.z; t.h.position.set(p.x, 0, p.z); t.ph += dt * Math.min(5.6, d * 2.5) * 3.2;
      legsGait(t.h, t.ph, clamp(d, 0, 1));
    } else legsGait(t.h, t.ph, 0);
    t.cd -= dt;
    let foe = null, bd = 16;
    for (const e of R.enemies) {
      if (e.st !== 'alert') continue;
      const q = Math.hypot(e.x - t.x, e.z - t.z);
      if (q < bd && vis({ x: t.x, y: 1.5, z: t.z }, { x: e.x, y: 1.5, z: e.z })) { bd = q; foe = e; }
    }
    if (foe) {
      t.h.rotation.y = angDamp(t.h.rotation.y, Math.atan2(foe.x - t.x, foe.z - t.z), 9, dt);
      if (t.cd <= 0) { t.cd = 1.05 + Math.random() * .7; sfx.far(); if (Math.random() < .46) { foe.hp -= 40; if (foe.hp <= 0) drop(foe); } }
    } else t.h.rotation.y = angDamp(t.h.rotation.y, R.yaw, 5, dt);
  });
}
export const raidDebug = () => R;

// First breach: practise each control at the door while the suspects hold still
export async function raidDrill() {
  if (!R || G.seen?.raidDrill) return;
  const r = R; r.hold = true;
  await Tutor.drill([
    { text: '[R] で銃を構える。<b>カーソルで照準を動かし</b>、犯人の近くでは照準が少し吸い付く。もう一度 [R] で戻す。', check: () => r.ads > .8 },
    { text: '[Space] で撃て。壁に向けて試してみろ。弾が切れたら自動で込め直す。', check: () => r.shots > 0 },
    { text: '矢印キーかトラックパッドで向きを変えられる。[W][A][S][D] で移動。', check: () => true },
    { text: '[C] でしゃがむ。木箱に隠れると撃たれにくい。', check: () => r.crouch },
    { text: '[G] で閃光弾。範囲内の敵を数秒間、動けなくする。', check: () => r.nades < 3 },
    { text: '[Q] で「FBIだ！」と投降を呼びかける。手を上げた相手には [E] で手錠だ。', check: () => r.shouted },
  ].map(x => ({ ...x, check: () => R !== r || x.check() })));
  if (R !== r) return;
  r.hold = false; r.nades = 3; r.ammo = r.wpn.mag; r.reserve = r.wpn.reserve; r.shots = 0; r.hits = 0;
  G.seen.raidDrill = 1; save();
  toast('訓練終了。突入開始！ 黄色い印の博士のもとへ。', 'radio', 5000);
}
