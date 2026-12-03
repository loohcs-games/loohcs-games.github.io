import { THREE, G, camera, input, Batch, clamp, damp, angDamp, wait, detailed } from './core.js';
import { makeHuman, charLook, gait, handsUp } from './actors.js';
import { $, fade, toast, cine, info } from './ui.js';
import { sfx } from './audio.js';
import { Tutor } from './tutorial.js';

// Night flight under the radar into East Germany.
// 1) Walk across a secret airfield, pull the chocks and climb aboard.
// 2) Fly through the checkpoints, low inside the radar domes.
// 3) A border-guard helicopter gives chase; shake it off, and if the door is blown open, hang on.
// Any failure restarts from the last checkpoint.
let S = null, F = null;
const ground = (x, z) => 8 * Math.sin(x * .004) * Math.cos(z * .0035) + 14 * Math.sin(x * .0011 + z * .0017) + 6 * Math.sin(z * .006);
const STRIP = { x: 2600, z: -300, len: 240 };
const RINGS = [[320, 0], [760, -120], [1180, 40], [1600, -60], [2000, -240], [2380, -300]].map(([x, z], i) => ({ x, z, y: ground(x, z) + (i < 2 ? 70 : 38), r: 28 }));
const RADARS = [{ x: 1250, z: 380, r: 520 }, { x: 1900, z: -650, r: 480 }];
const BORDER_X = 900;
const PLANE0 = { x: 0, z: -128 };
const NOGO = [{ x: -30, z: -112, r: 9, name: '燃料タンク' }];
const CHOCKS = [{ x: -1.1, z: PLANE0.z + .4 }, { x: 1.1, z: PLANE0.z + .4 }];

function lampMat(c) { return new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); }
function build() {
  const s = new THREE.Scene(), b = new Batch();
  s.background = new THREE.Color('#0b1222'); s.fog = new THREE.FogExp2('#0d1526', .00055);
  s.add(new THREE.HemisphereLight('#6a7cab', '#1c1a14', 1.5));
  const moon = new THREE.DirectionalLight('#c4d2ff', 1.6); moon.position.set(-300, 500, 200); s.add(moon);
  // Stars and a moon
  const sg = new THREE.BufferGeometry(), sp = [];
  for (let i = 0; i < 1400; i++) { const a = Math.random() * 6.283, e = Math.random() * 1.3 + .12, r = 2600; sp.push(Math.cos(a) * Math.cos(e) * r + 1500, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  s.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#dfe6ff', size: 2.2, sizeAttenuation: false, fog: false })));
  const mn = new THREE.Mesh(new THREE.CircleGeometry(60, 32), new THREE.MeshBasicMaterial({ color: '#f4efd8', fog: false, toneMapped: false })); mn.position.set(-900, 1300, 1600); mn.lookAt(0, 0, 0); s.add(mn);
  // Rolling farmland: field strips, hedges, a river
  const geo = new THREE.PlaneGeometry(4200, 2400, 210, 120); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const tones = ['#27341f', '#33402a', '#2d3322', '#3a3a26', '#24301e', '#403b2a'];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + 1500, z = p.getZ(i); p.setX(i, x);
    const river = Math.abs(z - (-520 + Math.sin(x * .0025) * 180));
    p.setY(i, ground(x, z) - (river < 22 ? 4 : 0));
    const f = (Math.floor((x + z * .3) / 70) * 7 + Math.floor((z - x * .2) / 55) * 3) % tones.length;
    c.set(river < 18 ? '#1b2a3a' : tones[(f + 6) % tones.length]);
    c.multiplyScalar(.85 + Math.random() * .25);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true }));
  s.add(terrain);
  // Forest clumps
  for (let i = 0; i < 520; i++) {
    const cx = Math.random() * 3800 - 300, cz = (Math.random() - .5) * 2200;
    if (Math.abs(cx - STRIP.x) < 200 && Math.abs(cz - STRIP.z) < 80) continue;
    if (Math.abs(cx) < 90 && Math.abs(cz + 120) < 120) continue;
    const n = 1 + Math.floor(Math.random() * 4);
    for (let k = 0; k < n; k++) { const x = cx + (Math.random() - .5) * 30, z = cz + (Math.random() - .5) * 30, y = ground(x, z); b.geo(new THREE.ConeGeometry(4 + Math.random() * 4, 14 + Math.random() * 10, 6), Math.random() > .5 ? '#16220f' : '#1d2a14', x, y + 8, z); }
  }
  // Villages with lit windows
  const winMat = lampMat(new THREE.Color(3.2, 2.1, .9)), winGeo = new THREE.BoxGeometry(.9, .7, .1), wins = [];
  for (let v = 0; v < 14; v++) {
    const vx = 150 + Math.random() * 3200, vz = (Math.random() - .5) * 1800;
    if (Math.abs(vx - BORDER_X) < 90) continue;
    for (let h = 0; h < 9; h++) {
      const x = vx + (Math.random() - .5) * 90, z = vz + (Math.random() - .5) * 90, y = ground(x, z), w = 8 + Math.random() * 5, d = 7 + Math.random() * 4;
      b.base(x, y - 1, z, w, 6, d, '#4a4438'); b.geo(new THREE.ConeGeometry(Math.max(w, d) * .75, 4, 4), '#3b2a24', x, y + 7, z, 1, 1, 1, 0, Math.PI / 4);
      if (Math.random() > .3) wins.push([x + w / 2 + .05, y + 2.5, z, Math.PI / 2]);
      if (Math.random() > .4) wins.push([x, y + 2.5, z + d / 2 + .05, 0]);
    }
  }
  const wm = new THREE.InstancedMesh(winGeo, winMat, wins.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  wins.forEach(([x, y, z, r], i) => { Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r); wm.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), Q, new THREE.Vector3(1, 1, 1))); });
  s.add(wm);
  // The border: double fence, a ploughed death strip, watchtowers with sweeping searchlights
  for (let z = -1100; z <= 1100; z += 40) {
    const y = ground(BORDER_X, z);
    b.base(BORDER_X, y, z, .4, 4, .4, '#5a5a55'); b.base(BORDER_X + 30, ground(BORDER_X + 30, z), z, .4, 3.4, .4, '#5a5a55');
    if (z % 200 === 0) { b.base(BORDER_X + 14, y, z, 3, 14, 3, '#6b6a62'); b.base(BORDER_X + 14, y + 14, z, 4.5, 3, 4.5, '#4a4a44'); }
  }
  for (let z = -1100; z < 1100; z += 40) { b.base(BORDER_X, ground(BORDER_X, z) + 3.6, z + 20, .08, .08, 40, '#8a8a80'); b.base(BORDER_X + 15, ground(BORDER_X + 15, z) + .06, z + 20, 22, .08, 40, '#4a3f30'); }
  // Home airfield: runway, hangar, fuel tanks behind a red barrier, a jeep
  const gy0 = ground(0, -128);
  b.base(0, gy0 + .05, 0, 26, .1, 300, '#2f2f30');
  for (let k = -140; k <= 140; k += 12) b.base(0, gy0 + .11, k, .5, .02, 6, '#c9c4b2');
  b.base(-40, gy0, -150, 22, 9, 16, '#5b5f58'); b.base(-40, gy0 + 9, -150, 23, .6, 17, '#4a4d47'); b.base(-40, gy0, -141.9, 14, 7, .2, '#2b2d2a');
  for (const [x, z] of [[-34, -110], [-26, -114]]) b.geo(new THREE.CylinderGeometry(3, 3, 6, 12), '#8a8a7a', x, gy0 + 3, z);
  for (let a = 0; a < 24; a++) { const t = a / 24 * 6.283, x = NOGO[0].x + Math.cos(t) * NOGO[0].r, z = NOGO[0].z + Math.sin(t) * NOGO[0].r; b.base(x, gy0, z, .9, 1, .25, a % 2 ? '#d8d0ba' : '#b8302a', -t); }
  b.base(-52, gy0, -168, 1.9, 1.1, 3.6, '#4f5a3c'); b.base(-52, gy0 + 1.1, -168.6, 1.8, .7, 1.4, '#3f4a30');
  // The dark strip in the east, lit by torches
  b.base(STRIP.x, ground(STRIP.x, STRIP.z) + .05, STRIP.z, STRIP.len, .1, 22, '#3a3524');
  for (const r of RADARS) { const y = ground(r.x, r.z); b.base(r.x, y, r.z, 6, 18, 6, '#55524a'); b.geo(new THREE.SphereGeometry(7, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#9a9a90', r.x, y + 18, r.z); }
  const m = b.build({ cast: false }); m.material = detailed(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), -999); s.add(m);
  // Lights
  const lamp = (x, y, z, col, sz = 1.4) => { const l = new THREE.Mesh(new THREE.SphereGeometry(sz, 6, 4), lampMat(col)); l.position.set(x, y, z); s.add(l); return l; };
  for (let z = -1100; z <= 1100; z += 200) lamp(BORDER_X + 14, ground(BORDER_X, z) + 18, z, new THREE.Color(4, 4, 3.4));
  for (let k = -STRIP.len / 2; k <= STRIP.len / 2; k += 20) for (const sz of [-12, 12]) lamp(STRIP.x + k, ground(STRIP.x + k, STRIP.z) + 1, STRIP.z + sz, new THREE.Color(4, 2, .6), .45);
  for (let k = -140; k <= 140; k += 20) for (const sx of [-14, 14]) lamp(sx, gy0 + .4, k, new THREE.Color(.5, 1.3, 2.6), .2);
  const hangarLight = new THREE.PointLight('#ffd89a', 40, 40, 1.6); hangarLight.position.set(-40, gy0 + 7, -140); s.add(hangarLight);
  // Sweeping searchlight beams from the watchtowers
  const beams = [];
  for (let z = -1000; z <= 1000; z += 400) {
    const g = new THREE.ConeGeometry(18, 140, 16, 1, true); g.translate(0, -70, 0); g.rotateX(-Math.PI / 2 + .35);
    const bm = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#fff2c8', transparent: true, opacity: .07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
    bm.position.set(BORDER_X + 14, ground(BORDER_X, z) + 18, z); bm.userData.ph = Math.random() * 6; s.add(bm); beams.push(bm);
  }
  // Radar zones: a red wall you can see from far away, with a ground ring and a blinking beacon
  const domes = RADARS.map(r => {
    const g = new THREE.Group(), y = ground(r.x, r.z);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(r.r, r.r, 60, 64, 1, true), new THREE.MeshBasicMaterial({ color: '#ff3a2a', transparent: true, opacity: .1, side: THREE.DoubleSide, depthWrite: false, fog: false }));
    wall.position.y = 90; g.add(wall);
    const top = new THREE.Mesh(new THREE.RingGeometry(r.r - 6, r.r, 64), new THREE.MeshBasicMaterial({ color: '#ff5a3a', transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false }));
    top.rotation.x = -Math.PI / 2; top.position.y = 60; g.add(top);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 6), lampMat(new THREE.Color(6, .4, .3))); beacon.position.y = 27; g.add(beacon);
    g.position.set(r.x, y, r.z); s.add(g); return { g, wall, top, beacon };
  });
  const rings = RINGS.map(r => { const t = new THREE.Mesh(new THREE.TorusGeometry(r.r, 1.2, 8, 40), lampMat(new THREE.Color(3, 2.2, .5))); t.position.set(r.x, r.y, r.z); t.rotation.y = Math.PI / 2; s.add(t); return t; });
  // Low cloud and ground mist
  const cc = document.createElement('canvas'); cc.width = cc.height = 128; const cx2 = cc.getContext('2d'); const gr = cx2.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(200,210,235,.5)'); gr.addColorStop(1, 'rgba(200,210,235,0)'); cx2.fillStyle = gr; cx2.fillRect(0, 0, 128, 128);
  const cloudTex = new THREE.CanvasTexture(cc);
  for (let i = 0; i < 70; i++) { const sp2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, opacity: .35 + Math.random() * .3, color: '#8a96b8' })); const x = Math.random() * 3800 - 300, z = (Math.random() - .5) * 2200; sp2.position.set(x, ground(x, z) + (i % 3 ? 160 + Math.random() * 120 : 12), z); sp2.scale.setScalar(i % 3 ? 220 + Math.random() * 160 : 120); s.add(sp2); }
  // The plane: a high-wing four-seater
  const pb = new Batch();
  pb.base(0, -.55, -.4, 1.25, 1.25, 4.6, '#e6dfcc'); pb.base(0, -.45, -3.4, .8, .9, 1.8, '#e6dfcc'); pb.base(0, -.35, -4.6, .45, .55, 1, '#e6dfcc');
  pb.base(0, -.5, 1.9, 1.05, .95, .6, '#e6dfcc'); pb.base(0, -.12, 2.25, .6, .6, .3, '#3a3a3a');
  pb.base(0, .72, -.1, 11.2, .14, 1.55, '#e6dfcc'); for (const sx of [-1, 1]) { pb.base(sx * 5.2, .7, -.1, .8, .16, 1.58, '#b8302a'); pb.geo(new THREE.BoxGeometry(.08, 1.6, .08), '#9a9890', sx * 1.9, -.05, .1, 1, 1, 1, 0, 0, sx * -.85); }
  pb.base(0, -.1, -4.7, .14, 1.7, 1.1, '#e6dfcc'); pb.base(0, .5, -4.95, .15, .9, .7, '#b8302a'); pb.base(0, -.15, -4.8, 3.6, .1, .85, '#e6dfcc');
  pb.base(0, -.6 + .75, .35, 1.28, .55, 1.6, '#25343e'); pb.base(0, .05, 1.4, 1.1, .5, .12, '#25343e');
  pb.base(0, -.75, -.4, 1.27, .12, 4.6, '#b8302a');
  for (const sx of [-1, 1]) { pb.geo(new THREE.BoxGeometry(.07, .9, .07), '#3a3a3a', sx * .95, -1.35, .2, 1, 1, 1, 0, 0, sx * .5); pb.geo(new THREE.CylinderGeometry(.28, .28, .16, 10), '#1d1d1f', sx * 1.25, -1.75, .2, 1, 1, 1, 0, 0, Math.PI / 2); }
  pb.base(0, -1.55, 1.7, .07, .6, .07, '#3a3a3a'); pb.geo(new THREE.CylinderGeometry(.22, .22, .13, 10), '#1d1d1f', 0, -1.75, 1.7, 1, 1, 1, 0, 0, Math.PI / 2);
  const plane = new THREE.Group(), body = pb.build(); plane.add(body);
  const door = new THREE.Mesh(new THREE.BoxGeometry(.05, .8, .9), new THREE.MeshStandardMaterial({ color: '#d8d0ba', roughness: .5 })); door.position.set(-.66, -.25, .35); plane.add(door);
  const prop = new THREE.Mesh(new THREE.BoxGeometry(2.3, .14, .05), new THREE.MeshLambertMaterial({ color: '#222' })); prop.position.set(0, -.12, 2.42); plane.add(prop);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24), new THREE.MeshBasicMaterial({ color: '#888', transparent: true, opacity: 0, depthWrite: false })); disc.position.set(0, -.12, 2.44); plane.add(disc);
  const navR = new THREE.Mesh(new THREE.SphereGeometry(.12, 6, 4), lampMat(new THREE.Color(5, .3, .2))); navR.position.set(-5.6, .72, -.1); plane.add(navR);
  const navG = new THREE.Mesh(new THREE.SphereGeometry(.12, 6, 4), lampMat(new THREE.Color(.2, 5, .8))); navG.position.set(5.6, .72, -.1); plane.add(navG);
  const strobe = new THREE.Mesh(new THREE.SphereGeometry(.15, 6, 4), lampMat(new THREE.Color(8, 8, 8))); strobe.position.set(0, .95, -4.95); plane.add(strobe);
  const land = new THREE.SpotLight('#fff3d6', 0, 220, .32, .6, 1.2); land.position.set(0, -.3, 2); land.target.position.set(0, -14, 40); plane.add(land, land.target);
  s.add(plane);
  // The agent who climbs out onto the strut when the door is shot away
  const hang = makeHuman(charLook(G.char)); hang.visible = false; hang.position.set(-1.05, -1.65, .45); plane.add(hang);
  // Border guard helicopter
  const hb = new Batch();
  hb.base(0, 0, 0, 2.4, 2.2, 5.5, '#3f4a36'); hb.base(0, .2, 3, 2, 1.6, 1.4, '#3f4a36'); hb.base(0, .5, 3.4, 1.9, .9, .9, '#1e2a30');
  hb.base(0, .7, -5, .5, .6, 6, '#3f4a36'); hb.base(0, 1.4, -8, .2, 1.8, 1, '#3f4a36'); hb.base(0, 1.3, 0, .6, .6, .6, '#2a2a28');
  for (const sx of [-1, 1]) hb.base(sx * 1.3, -1.4, 0, .15, .15, 4, '#2a2a28');
  const heli = new THREE.Group(); heli.add(hb.build({ cast: false }));
  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, .05, 28), new THREE.MeshBasicMaterial({ color: '#3a3f38', transparent: true, opacity: .35, depthWrite: false })); rotor.position.y = 1.7; heli.add(rotor);
  const blades = new THREE.Mesh(new THREE.BoxGeometry(15, .06, .35), new THREE.MeshLambertMaterial({ color: '#1d1f1c' })); blades.position.y = 1.75; heli.add(blades);
  const hl = new THREE.Mesh(new THREE.SphereGeometry(.25, 6, 4), lampMat(new THREE.Color(6, .3, .2))); hl.position.set(0, -1.2, 0); heli.add(hl);
  const spot = new THREE.SpotLight('#fff6dc', 0, 320, .16, .5, 1); spot.position.set(0, -.5, 3.8); heli.add(spot, spot.target);
  const sg2 = new THREE.ConeGeometry(14, 160, 20, 1, true); sg2.translate(0, -80, 0); sg2.rotateX(-Math.PI / 2);
  const cone = new THREE.Mesh(sg2, new THREE.MeshBasicMaterial({ color: '#fff2c8', transparent: true, opacity: .06, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); cone.position.set(0, -.5, 3.8); heli.add(cone);
  heli.visible = false; s.add(heli);
  // The agent walking out to the plane, and the CIA contact
  const me = makeHuman(charLook(G.char)); s.add(me);
  const reed = makeHuman({ skin: '#e8c4a4', hair: '#c9a36a', hairStyle: 'bob', coat: '#5a5f52', shirt: '#e8e2d2', tie: '#27425f', female: true, outfit: 'trench' }); s.add(reed);
  const chocks = CHOCKS.map(c => { const m2 = new THREE.Mesh(new THREE.BoxGeometry(.25, .22, .45), new THREE.MeshStandardMaterial({ color: '#d9a62a', roughness: .7 })); m2.position.set(c.x, gy0 + .11, c.z); s.add(m2); return m2; });
  const tracers = [];
  return { s, plane, prop, disc, door, navR, navG, strobe, land, hang, heli, rotor, blades, spot, cone, rings, domes, beams, me, reed, chocks, tracers, gy0 };
}

// ---------- Entry point ----------
export async function flyIn() {
  if (S) { S.s.remove(S.me); S.me = makeHuman(charLook(G.char)); S.s.add(S.me); }
  if (!S) S = build();
  await fade(true);
  newRun();
  G.view = { scene: S.s, camera }; G.tick = tick; G.lockable = false;
  camera.fov = 60; camera.near = .3; camera.far = 4000; camera.updateProjectionMatrix();
  cine(false); $('flightHud').hidden = false; $('flightHud').classList.add('walk');
  tick(.016);
  await fade(false);
  Tutor.show('ここは西ドイツの秘密の飛行場だ。[W][A][S][D] で歩き、機体の<b>車輪止め</b>を2つ外してから、左側のドアで [E] を押して乗り込め。', '出発準備', 'CIA連絡員 リード');
  const result = await new Promise(r => { F.done = r; });
  Tutor.hide();
  return result;
}
function newRun() {
  const done = F?.done;
  F = { phase: 'walk', px: -50, pz: -164, pyaw: .9, camYaw: .9, ph: 0, chocks: 0, x: PLANE0.x, z: PLANE0.z, alt: S.gy0 + 1.85, yaw: 0, pitch: 0, roll: 0, speed: 0, throttle: 0, ring: 0, detect: 0, done, t: 0, onGround: true, hull: 100, chase: null, qte: null, qteDone: false, look: 0, nogoT: 0 };
  S.chocks.forEach(c => { c.visible = true; });
  S.rings.forEach(r => { r.visible = true; });
  S.me.visible = true; S.hang.visible = false; S.door.rotation.y = 0; S.heli.visible = false;
  S.reed.position.set(-5, S.gy0, PLANE0.z - 4); S.reed.rotation.y = -.6;
}

function tick(dt) {
  if (!F || F.over) return;
  dt = Math.min(dt, .05); F.t += dt;
  animateWorld(dt);
  if (F.phase === 'walk') return walk(dt);
  fly(dt);
}
function animateWorld(dt) {
  const t = performance.now() / 1000;
  S.beams.forEach(b => { b.rotation.y = Math.PI + Math.sin(t * .4 + b.userData.ph) * .9; });
  S.domes.forEach(d => { d.beacon.visible = Math.sin(t * 4) > 0; d.top.material.opacity = .35 + Math.sin(t * 2) * .15; });
  S.strobe.visible = (t % 1.2) < .08; S.navR.visible = S.navG.visible = true;
  for (let i = S.tracers.length - 1; i >= 0; i--) { const q = S.tracers[i]; q.t -= dt; q.l.material.opacity = Math.max(0, q.t * 8); if (q.t <= 0) { S.s.remove(q.l); q.l.geometry.dispose(); S.tracers.splice(i, 1); } }
}

// ---------- On foot at the airfield ----------
function walk(dt) {
  const k = input.keys;
  F.camYaw -= input.dx * .0024 * (G.settings?.sens || 1) + ((k.ArrowLeft ? 1 : 0) - (k.ArrowRight ? 1 : 0)) * -2 * dt;
  const mx = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), mz = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0);
  const run = k.ShiftLeft || k.ShiftRight, sp = run ? 5.2 : 2.6;
  let vx = 0, vz = 0;
  if (mx || mz) {
    const fx = Math.sin(F.camYaw), fz = Math.cos(F.camYaw), l = Math.hypot(mx, mz);
    vx = (fx * mz - fz * mx) / l * sp; vz = (fz * mz + fx * mx) / l * sp;
    F.pyaw = angDamp(F.pyaw, Math.atan2(vx, vz), 10, dt);
  }
  let nx = F.px + vx * dt, nz = F.pz + vz * dt;
  // Off-limits: the fuel depot behind the red-and-white barrier, and the hangar walls
  let blocked = false;
  for (const n of NOGO) { const d = Math.hypot(nx - n.x, nz - n.z); if (d < n.r + .4) { blocked = true; const a = Math.atan2(nx - n.x, nz - n.z); nx = n.x + Math.sin(a) * (n.r + .45); nz = n.z + Math.cos(a) * (n.r + .45); } }
  if (Math.abs(nx + 40) < 11.4 && Math.abs(nz + 150) < 8.4) { blocked = true; nx = F.px; nz = F.pz; }
  if (Math.abs(nx - PLANE0.x) < 1 && Math.abs(nz - PLANE0.z) < 4.6) { nx = F.px; nz = F.pz; }
  nx = clamp(nx, -70, 30); nz = clamp(nz, -190, -80);
  if (blocked) { F.nogoT -= dt; if (F.nogoT <= 0) { toast('そこは立入禁止区域だ (赤白の柵)。燃料タンクに近づくな。', '', 2600); F.nogoT = 3; sfx.tick(); } }
  F.px = nx; F.pz = nz;
  const moving = Math.hypot(vx, vz) > .1;
  F.ph += dt * Math.hypot(vx, vz) * 2.2;
  S.me.position.set(F.px, S.gy0, F.pz); S.me.rotation.y = F.pyaw;
  gait(S.me, F.ph, moving ? 1 : 0, run && moving ? 1 : 0, {});
  S.reed.rotation.y = Math.atan2(F.px - S.reed.position.x, F.pz - S.reed.position.z);
  gait(S.reed, 0, 0, 0, {});
  // Things to do: pull each chock, then board through the left door
  let prompt = '';
  for (let i = 0; i < CHOCKS.length; i++) {
    const c = CHOCKS[i]; if (!S.chocks[i].visible) continue;
    if (Math.hypot(F.px - c.x, F.pz - (c.z + 1.4)) < 1.6 || Math.hypot(F.px - c.x, F.pz - c.z) < 1.6) { prompt = '[E] 車輪止めを外す'; if (input.hit.KeyE) { S.chocks[i].visible = false; F.chocks++; sfx.tick(); toast(F.chocks < 2 ? '車輪止めを1つ外した。もう1つ。' : '車輪止めを外した。左のドアから乗り込め。', 'good', 2600); } }
  }
  const doorP = { x: PLANE0.x - 1.5, z: PLANE0.z + .35 };
  if (!prompt && Math.hypot(F.px - doorP.x, F.pz - doorP.z) < 1.8) {
    prompt = F.chocks < 2 ? '先に車輪止めを2つ外す' : '[E] ドアを開けて乗り込む';
    if (F.chocks >= 2 && input.hit.KeyE) { board(); return; }
  }
  $('flPrompt').hidden = !prompt; $('flPrompt').innerHTML = prompt.replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>');
  // Plane sits on its wheels at the end of the runway
  const P = S.plane; P.position.set(PLANE0.x, S.gy0 + 1.85, PLANE0.z); P.rotation.set(0, 0, 0);
  // Camera over the shoulder
  const cx = F.px - Math.sin(F.camYaw) * 4.6, cz = F.pz - Math.cos(F.camYaw) * 4.6;
  camera.position.set(cx, S.gy0 + 2.3, cz); camera.lookAt(F.px + Math.sin(F.camYaw) * 3, S.gy0 + 1.4, F.pz + Math.cos(F.camYaw) * 3);
  sfx.engine(false);
}
async function board() {
  F.phase = 'board'; $('flPrompt').hidden = true; sfx.carDoor?.();
  S.door.rotation.y = -1.2; await wait(450);
  await fade(true);
  S.me.visible = false; S.door.rotation.y = 0;
  F.phase = 'fly'; F.t = 0; $('flightHud').classList.remove('walk');
  camera.position.set(PLANE0.x, S.gy0 + 6, PLANE0.z - 16);
  await fade(false);
  sfx.engine(true, 4, .1);
  Tutor.show('[W] でエンジンを上げて滑走、速度が出たら [↑] で機首を上げて離陸。[A][D] で旋回、[S] で減速。[Q] を押している間は後ろを見られる。', '操縦', 'CIA連絡員 リード');
}

// ---------- In the air ----------
function fly(dt) {
  const k = input.keys, q = F.qte;
  $('flPrompt').hidden = true;
  if (k.KeyW) F.throttle = Math.min(1, F.throttle + dt * .6);
  if (k.KeyS) F.throttle = Math.max(0, F.throttle - dt * .6);
  let pitchIn = (k.ArrowUp ? 1 : 0) - (k.ArrowDown ? 1 : 0) - input.dy * .02;
  let turnIn = (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0) - input.dx * .015;
  if (q) { pitchIn = 0; turnIn = 0; }
  F.speed = damp(F.speed, 14 + F.throttle * 50 - F.pitch * 30, .6, dt);
  const stall = F.speed < 24 && !F.onGround;
  F.pitch = damp(F.pitch, clamp(pitchIn * .35, -.4, .45) - (stall ? .25 : 0), 2.2, dt);
  F.roll = damp(F.roll, clamp(turnIn, -1, 1) * .75, 3, dt);
  if (F.onGround) { F.roll = 0; if (F.speed < 30) F.pitch = Math.max(0, F.pitch) * (F.speed / 30); }
  F.yaw += F.roll * .6 * dt * (F.onGround ? .3 : 1);
  const vy = Math.sin(F.pitch) * F.speed * (F.onGround && F.speed < 30 ? 0 : 1);
  F.x += Math.sin(F.yaw) * Math.cos(F.pitch) * F.speed * dt; F.z += Math.cos(F.yaw) * Math.cos(F.pitch) * F.speed * dt; F.alt += vy * dt;
  const gy = ground(F.x, F.z);
  if (F.onGround && !(F.speed > 30 && F.pitch > .06)) F.alt = gy + 1.85;
  const agl = F.alt - gy;
  const onEast = Math.abs(F.x - STRIP.x) < STRIP.len / 2 + 20 && Math.abs(F.z - STRIP.z) < 16;
  if (agl <= 1.85) {
    const onStrip = onEast || (Math.abs(F.x) < 14 && Math.abs(F.z) < 150);
    const gentle = vy > -7.5 && Math.abs(F.roll) < .4;
    if (!F.onGround && (!onStrip || !gentle) && F.t > 2) return crash(onStrip ? '着地が強すぎた。速度を落とし、機首を少し上げてゆっくり降りよう。' : '地面に激突した。高度に気をつけよう。');
    F.alt = gy + 1.85; F.onGround = true;
  } else if (agl > 3) F.onGround = false;
  if (F.onGround && F.t > 2 && !onEast && Math.hypot(F.x, F.z) > 160) return crash('滑走路以外の場所に降りてしまった。');
  if (F.onGround && onEast && F.ring >= RINGS.length) { F.throttle = 0; F.speed = damp(F.speed, 0, 1.4, dt); if (F.speed < 12) return landed(); }
  // Checkpoints
  const r = RINGS[F.ring];
  if (r && Math.hypot(F.x - r.x, F.z - r.z, F.alt - r.y) < r.r + 4) {
    S.rings[F.ring].visible = false; F.ring++; sfx.good();
    toast(`チェックポイント ${F.ring} 通過 — 失敗してもここから再開できる`, 'good', 2600);
    if (F.ring === 2) Tutor.show('国境を越える。この先は<b>地面すれすれ (高度60m未満)</b>を飛べ。<b>赤い壁で囲まれた円</b>がレーダー圏だ。中で高く飛ぶと見つかる。', '低空飛行', 'CIA連絡員 リード');
    if (F.ring === 3 && !F.chase) startChase();
    if (F.ring === 5 && F.chase) { F.chase.leave = true; toast('ヘリが引き返していく。国境警備隊の担当空域を抜けた！', 'good', 4500); }
    if (F.ring === RINGS.length) Tutor.show('滑走路の松明が見えるか？ [S] で減速し、機首を少し上げたまま、ゆっくり降りろ。止まれば着陸だ。', '着陸', 'CIA連絡員 リード');
  }
  // Radar: anything above 60 m inside a red zone, or near the border fence
  let seen = false, inZone = false;
  for (const R of RADARS) if (Math.hypot(F.x - R.x, F.z - R.z) < R.r) { inZone = true; if (agl > 60) seen = true; }
  if (F.x > BORDER_X - 60 && F.x < BORDER_X + 60) { inZone = true; if (agl > 60) seen = true; }
  F.detect = clamp(F.detect + (seen ? dt * 28 : -dt * 10), 0, 100);
  if (F.detect >= 100) return crash('レーダーに捕捉された。赤い壁の内側と国境の上では、高度60m未満で飛ぼう。');
  if (F.x > STRIP.x + 900 || Math.abs(F.z) > 1150 || F.x < -400) return crash('予定の空域を外れた。黄色い輪を順にくぐろう。');
  if (chase(dt, agl)) return;
  if (q && qte(dt)) return;
  // Plane, propeller, landing light
  const P = S.plane; P.position.set(F.x, F.alt, F.z); P.rotation.set(0, 0, 0); P.rotation.order = 'YXZ'; P.rotation.y = F.yaw; P.rotation.x = -F.pitch; P.rotation.z = -F.roll;
  S.prop.rotation.z += dt * (10 + F.throttle * 60); S.disc.material.opacity = clamp(F.throttle * .35, 0, .3);
  S.land.intensity = agl < 140 ? 120 : 0;
  // Chase camera; Q looks back
  F.look = damp(F.look, k.KeyQ ? 1 : 0, 6, dt);
  const back = 16 - F.look * 32, ya = F.yaw, cx = F.x - Math.sin(ya) * back, cz = F.z - Math.cos(ya) * back;
  if (q) {
    P.updateMatrixWorld(true);
    camera.position.copy(P.localToWorld(new THREE.Vector3(-7, .6, -2.2)));
    camera.lookAt(P.localToWorld(new THREE.Vector3(-1, -1.6, .4)));
  } else {
    camera.position.set(damp(camera.position.x || cx, cx, 6, dt), Math.max(ground(cx, cz) + 2, F.alt + 4.5), damp(camera.position.z || cz, cz, 6, dt));
    const la = F.look > .5 ? -1 : 1;
    camera.lookAt(F.x + Math.sin(ya) * 20 * la, F.alt + 1.5, F.z + Math.cos(ya) * 20 * la);
  }
  hud(agl, seen, inZone);
  sfx.engine(true, 8 + F.throttle * 25, F.throttle);
}

// ---------- The helicopter ----------
function startChase() {
  const H = { x: F.x - Math.sin(F.yaw) * 460, z: F.z - Math.cos(F.yaw) * 460, y: F.alt + 40, yaw: F.yaw, cd: 3, burst: 0, far: 0, leave: false, hitsSeen: 0 };
  F.chase = H; S.heli.visible = true; S.spot.intensity = 600;
  sfx.radio();
  Tutor.show('<b>後方から国境警備隊のヘリ！</b> 撃ってくるぞ。<b>[A][D] で左右に大きく旋回</b>して射線を外し、<b>低く飛んで</b>森や丘の陰に入れ。[W] 全開で距離を取れ。[Q] で後ろを確認できる。', '追跡', 'CIA連絡員 リード');
}
function chase(dt, agl) {
  const H = F.chase; if (!H) return false;
  const dx = F.x - H.x, dz = F.z - H.z, dy = F.alt - H.y, d = Math.hypot(dx, dz);
  if (H.leave) {
    H.yaw = angDamp(H.yaw, H.yaw + 1, 1, dt); H.x += Math.sin(H.yaw) * 40 * dt; H.z += Math.cos(H.yaw) * 40 * dt; H.y += 6 * dt;
    if (d > 900) { F.chase = null; S.heli.visible = false; S.spot.intensity = 0; }
  } else {
    // Fly toward a point just behind the plane; it turns slower than you do
    const tx = F.x - Math.sin(F.yaw) * 70, tz = F.z - Math.cos(F.yaw) * 70, want = Math.atan2(tx - H.x, tz - H.z);
    H.yaw = angDamp(H.yaw, want, .85, dt);
    const sp = clamp(d * .35, 30, 62);
    H.x += Math.sin(H.yaw) * sp * dt; H.z += Math.cos(H.yaw) * sp * dt;
    H.y = damp(H.y, Math.max(F.alt + 18, ground(H.x, H.z) + 25), 1.5, dt);
    // Lost it?
    H.far = d > 650 ? H.far + dt : Math.max(0, H.far - dt);
    if (H.far > 3) { H.leave = true; toast('ヘリを振り切った！', 'good', 3500); sfx.good(); }
    // Shooting: bursts when the nose points at you and the hills don't block it
    const facing = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - H.yaw), Math.cos(Math.atan2(dx, dz) - H.yaw)));
    let los = true; for (let s = .2; s < 1; s += .2) { const x = H.x + dx * s, z = H.z + dz * s, y = H.y + dy * s; if (ground(x, z) + 8 > y) { los = false; break; } }
    H.cd -= dt;
    if (!F.qte && d < 320 && facing < .35 && los && H.cd <= 0) {
      if (H.burst <= 0) H.burst = 6;
      H.burst--; H.cd = H.burst > 0 ? .09 : 1.5 + Math.random();
      const evade = clamp(Math.abs(F.roll) / .7, 0, 1), low = agl < 30 ? .5 : 1;
      const p = .2 * (1 - evade * .65) * low * (d > 200 ? .6 : 1);
      const hit = Math.random() < p;
      const aim = new THREE.Vector3(F.x + (hit ? 0 : (Math.random() - .5) * 14), F.alt + (hit ? 0 : (Math.random() - .5) * 8), F.z + (hit ? 0 : (Math.random() - .5) * 14));
      tracer(new THREE.Vector3(H.x + Math.sin(H.yaw) * 3, H.y - .8, H.z + Math.cos(H.yaw) * 3), aim);
      sfx.far();
      if (hit) {
        F.hull -= 7; sfx.hurt(); flash();
        if (F.hull <= 0) return crash('機体が撃ち落とされた。ヘリの正面に入らないよう、大きく旋回して低く飛ぼう。'), true;
        if (F.hull < 66 && !F.qteDone) startQte();
      } else if (Math.random() < .5) sfx.whiz?.();
    }
  }
  const HG = S.heli; HG.position.set(H.x, H.y, H.z); HG.rotation.set(H.leave ? 0 : .12, H.yaw, 0, 'YXZ');
  S.blades.rotation.y += dt * 28; S.rotor.rotation.y += dt * 28;
  S.spot.target.position.set(F.x - H.x, F.alt - H.y, F.z - H.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), -H.yaw);
  S.cone.lookAt(F.x, F.alt, F.z);
  if (Math.random() < dt * 6) sfx.step?.('road', .4);
  return false;
}
function tracer(a, b) {
  const g = new THREE.BufferGeometry().setFromPoints([a, b]);
  const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: new THREE.Color(5, 2.4, .6), transparent: true, toneMapped: false }));
  S.s.add(l); S.tracers.push({ l, t: .12 });
}
function flash() { const el = $('wHurt'); if (el) { el.style.opacity = 1; setTimeout(() => { el.style.opacity = 0; }, 160); } }

// ---------- Hanging on: mash Space to climb back in ----------
function startQte() {
  F.qteDone = true; F.qte = { t: 0, p: 40 }; Tutor.hide();
  S.door.rotation.y = -1.6; S.hang.visible = true; handsUp(S.hang);
  sfx.bang?.();
  $('flQte').hidden = false;
}
function qte(dt) {
  const q = F.qte; q.t += dt;
  if (input.hit.Space) { q.p += 9; sfx.tick(); }
  q.p -= dt * 19;
  S.hang.position.y = -1.65 - (1 - q.p / 100) * .5; S.hang.rotation.z = Math.sin(F.t * 6) * .25;
  const u = S.hang.userData.parts; if (u) { u.legL.rotation.x = Math.sin(F.t * 9) * .7; u.legR.rotation.x = -Math.sin(F.t * 9) * .7; }
  $('flQteBar').style.width = clamp(q.p, 0, 100) + '%';
  $('flQteT').textContent = `のこり ${Math.max(0, 7 - q.t).toFixed(1)} 秒`;
  if (q.p >= 100) { F.qte = null; S.hang.visible = false; S.door.rotation.y = 0; $('flQte').hidden = true; sfx.good(); toast('なんとか機内に戻った！ ドアを閉めて操縦を続けろ。', 'good', 4000); return false; }
  if (q.p <= 0 || q.t > 7) { $('flQte').hidden = true; S.hang.visible = false; crash('機体から落ちてしまった。ドアが吹き飛んだら Space を素早く連打して戻ろう。'); return true; }
  return false;
}

// ---------- HUD and radar map ----------
function hud(agl, seen, inZone) {
  $('flAlt').textContent = Math.round(agl); $('flSpd').textContent = Math.round(F.speed * 3.6);
  $('flAltBox').classList.toggle('bad', inZone && agl > 60);
  $('flRad').style.width = F.detect + '%'; $('flRad').style.background = F.detect > 60 ? '#ff4b34' : '#f2b441';
  $('flLow').hidden = !seen; $('flZone').hidden = !inZone || seen;
  $('flRing').textContent = F.ring < RINGS.length ? `チェックポイント ${F.ring + 1}/${RINGS.length}` : '滑走路へ着陸';
  $('flHullBar').style.width = F.hull + '%'; $('flHullBar').style.background = F.hull < 35 ? '#ff4b34' : '#9fe0ff';
  const H = F.chase, warn = $('flWarn');
  warn.hidden = !H || H.leave;
  if (H && !H.leave) { const d = Math.hypot(F.x - H.x, F.z - H.z); warn.textContent = `後方に敵ヘリ ${Math.round(d)}m  ${d < 320 ? '— 射程内！ 旋回しろ' : ''}`; warn.classList.toggle('hot', d < 320); }
  map();
}
function map() {
  const c = $('flMap'); if (!c) return;
  const x = c.getContext('2d'), W2 = c.width, sc = 1 / 14, ox = W2 / 2, oy = W2 / 2;
  const P = (wx, wz) => [ox + (wz - F.z) * sc, oy - (wx - F.x) * sc];
  x.clearRect(0, 0, W2, W2); x.fillStyle = 'rgba(8,12,22,.82)'; x.beginPath(); x.arc(ox, oy, W2 / 2, 0, 7); x.fill();
  x.save(); x.beginPath(); x.arc(ox, oy, W2 / 2 - 1, 0, 7); x.clip();
  x.strokeStyle = 'rgba(255,70,50,.9)'; x.fillStyle = 'rgba(255,60,40,.18)'; x.lineWidth = 2;
  for (const R of RADARS) { const [a, b] = P(R.x, R.z); x.beginPath(); x.arc(a, b, R.r * sc, 0, 7); x.fill(); x.stroke(); }
  x.fillStyle = 'rgba(255,60,40,.25)'; const [bx1] = P(BORDER_X - 60, 0), [bx2] = P(BORDER_X + 60, 0);
  { const [, y1] = P(BORDER_X + 60, 0), [, y2] = P(BORDER_X - 60, 0); x.fillRect(0, y1, W2, y2 - y1); }
  RINGS.forEach((r, i) => { if (i < F.ring) return; const [a, b] = P(r.x, r.z); x.fillStyle = i === F.ring ? '#ffd24a' : 'rgba(255,210,74,.45)'; x.beginPath(); x.arc(a, b, i === F.ring ? 5 : 3, 0, 7); x.fill(); });
  { const [a, b] = P(STRIP.x, STRIP.z); x.fillStyle = '#ffb35a'; x.fillRect(a - 3, b - STRIP.len * sc / 2, 6, STRIP.len * sc); }
  if (F.chase) { const [a, b] = P(F.chase.x, F.chase.z); x.fillStyle = '#ff4b34'; x.beginPath(); x.arc(a, b, 4, 0, 7); x.fill(); }
  x.restore();
  x.save(); x.translate(ox, oy); x.rotate(Math.PI / 2 - F.yaw); x.fillStyle = '#9fe0ff'; x.beginPath(); x.moveTo(0, -7); x.lineTo(5, 6); x.lineTo(-5, 6); x.fill(); x.restore();
  x.fillStyle = '#9fb0d0'; x.font = '10px sans-serif'; x.fillText('赤 = レーダー圏 (60m未満で)', 8, W2 - 6);
}

// ---------- Failure and success ----------
async function crash(msg) {
  F.over = true; sfx.engine(false); sfx.bang();
  $('flQte').hidden = true;
  await info('失敗', `${msg}<br><br><b>チェックポイント ${F.ring}</b> からやり直す。`, 'やり直す');
  restart();
}
function restart() {
  const ring = F.ring, chased = !!F.chase && !F.chase.leave;
  if (ring === 0) {
    // Back on the runway, ready to roll
    Object.assign(F, { phase: 'fly', x: PLANE0.x, z: PLANE0.z, alt: S.gy0 + 1.85, yaw: 0, pitch: 0, roll: 0, speed: 0, throttle: 0, onGround: true, t: 0, detect: 0, hull: 100, chase: null, qte: null, over: false });
  } else {
    const a = RINGS[ring - 1], nxt = RINGS[ring] || { x: STRIP.x, z: STRIP.z };
    Object.assign(F, { phase: 'fly', x: a.x, z: a.z, alt: a.y, yaw: Math.atan2(nxt.x - a.x, nxt.z - a.z), pitch: 0, roll: 0, speed: 46, throttle: .8, onGround: false, t: 3, detect: 0, hull: 100, qte: null, qteDone: false, over: false });
    F.chase = null; S.heli.visible = false; S.spot.intensity = 0;
    if ((chased || ring === 3) && ring < 5) startChase();
  }
  S.hang.visible = false; S.door.rotation.y = 0;
  camera.position.set(F.x - Math.sin(F.yaw) * 16, F.alt + 4.5, F.z - Math.cos(F.yaw) * 16);
}
async function landed() {
  F.over = true; sfx.engine(false); sfx.good();
  toast('着陸成功。エンジンを止めて、迎えの男のもとへ。', 'good', 4000);
  await wait(1400);
  await fade(true); $('flightHud').hidden = true; $('flightHud').classList.remove('walk');
  const r = F.done; F = null; r({ ok: true });
}
export const flightDebug = () => F;
