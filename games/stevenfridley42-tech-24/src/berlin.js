import { THREE, G, Batch, Colliders, sign, clamp, damp, angDamp } from './core.js';
import { makeHuman, makeCar, gait, aimPose } from './actors.js';
const sign2 = 0;
import { $, fade, toast } from './ui.js';
import { sfx } from './audio.js';
import { W } from './world.js';

// East Berlin, 1984: one walkable district at night beside the Wall.
let B = null;
const SPOTS = {
  start: { x: -60, z: -70, name: '路地' },
  cafe: { x: -38, z: -22, name: 'カフェ・ウンター' },
  bench: { x: 34, z: -46, name: '公園のベンチ' },
  stasiDoor: { x: 62, z: 18, name: '国家保安省 分室の裏口' },
  warehouse: { x: -50, z: 54, name: '倉庫' },
  trabant: { x: -20, z: 70, name: 'トラバント' },
  checkpoint: { x: 0, z: 88, name: '検問所' },
};
export { SPOTS };

function build() {
  const s = new THREE.Scene(), b = new Batch(), col = new Colliders(40), glow = new Batch();
  s.background = new THREE.Color('#141a26'); s.fog = new THREE.Fog('#1a2030', 40, 210);
  s.add(new THREE.HemisphereLight('#7180a6', '#2a241c', 1.6));
  const moon = new THREE.DirectionalLight('#aebcff', 1.3); moon.position.set(-60, 120, -40); moon.castShadow = true; moon.shadow.bias = -.0008; moon.shadow.normalBias = .14;
  moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, far: 400 }); s.add(moon);
  b.base(0, -.1, 0, 260, .1, 260, '#3a3a38');
  const boxes = [];
  const add = (x0, z0, x1, z1, h = 12) => { col.add(x0, z0, x1, z1, 0, h); boxes.push([x0, z0, x1, z1]); };
  // Grey prefab housing blocks (Plattenbau)
  const block = (x, z, w, d, h) => {
    b.base(x, 0, z, w, h, d, '#8a8780');
    for (let y = 3; y < h - 1; y += 2.9) for (let i = -w / 2 + 2; i < w / 2 - 1; i += 3.2) {
      const lit = Math.random() < .22;
      for (const sd of [1, -1]) (lit ? glow : b).box(x + i, y, z + sd * (d / 2 + .05), 1.5, 1.3, .06, lit ? '#ffcf8a' : '#2c3138');
    }
    for (let y = 2.9; y < h; y += 2.9) b.base(x, y, z, w + .1, .12, d + .1, '#76736c');
    add(x - w / 2, z - d / 2, x + w / 2, z + d / 2, h);
  };
  block(-75, -30, 30, 14, 20); block(-75, 15, 30, 14, 26); block(75, -60, 26, 16, 23); block(-20, -95, 60, 14, 17); block(40, -95, 40, 14, 20);
  block(-40, 25, 18, 14, 14);
  // Cafe with a striped awning
  b.base(-38, 0, -32, 16, 5, 12, '#a89a7e'); b.base(-38, 3.2, -25.6, 16, .2, 1.4, '#6f2c28'); glow.box(-38, 1.5, -25.9, 10, 1.6, .06, '#ffcf8a'); add(-46, -38, -30, -26, 5);
  // Stasi branch office: severe concrete block behind a fence
  b.base(70, 0, 30, 24, 14, 20, '#6e6c66'); for (let i = -10; i <= 10; i += 2.5) b.base(70 + i, 2, 40.1, .5, 11, .1, '#5a5852'); add(58, 20, 82, 40, 14);
  for (let x = 54; x <= 86; x += 2) b.base(x, 0, 45, .1, 2.4, .1, '#4a4a46');
  // Warehouse by the Wall
  b.base(-55, 0, 62, 26, 9, 14, '#6b6050'); add(-68, 55, -42, 69, 9);
  // Park with bench, bare trees
  b.base(30, .02, -45, 34, .05, 26, '#3a4a30');
  b.base(34, 0, -47.5, 2.2, .45, .6, '#5a3f2a'); b.base(34, .45, -47.8, 2.2, .5, .08, '#5a3f2a'); add(32.9, -47.8, 35.1, -47.2, .9);
  for (let i = 0; i < 9; i++) { const x = 18 + (i % 3) * 14, z = -56 + Math.floor(i / 3) * 9; b.geo(new THREE.CylinderGeometry(.18, .3, 6, 5), '#2e261e', x, 3, z); for (let k = 0; k < 4; k++) b.geo(new THREE.CylinderGeometry(.05, .1, 3, 4), '#2e261e', x + Math.sin(k) * .8, 6, z + Math.cos(k) * .8, 1, 1, 1, .5 * Math.sin(k * 2), 0, .5 * Math.cos(k * 2)); add(x - .3, z - .3, x + .3, z + .3, 6); }
  // The Wall, death strip, watchtower and the checkpoint gate
  for (const [x0, x1] of [[-130, -8], [8, 130]]) { b.base((x0 + x1) / 2, 0, 100, x1 - x0, 3.6, .5, '#b9b5aa'); b.geo(new THREE.CylinderGeometry(.35, .35, x1 - x0, 8), '#c9c5ba', (x0 + x1) / 2, 3.7, 100, 1, 1, 1, 0, 0, Math.PI / 2); add(x0, 99.6, x1, 100.4, 4); }
  b.base(0, .02, 93, 260, .03, 10, '#6b6658');
  b.base(-40, 0, 92, 3, 12, 3, '#9a978e'); b.base(-40, 12, 92, 4.6, 2.6, 4.6, '#7a776e'); add(-41.5, 90.5, -38.5, 93.5, 12);
  b.base(-4, 0, 86, 3, 2.6, 3, '#d8d2c2'); b.base(-4, 2.6, 86, 3.4, .3, 3.4, '#5a5a55'); add(-5.5, 84.5, -2.5, 87.5, 3);
  b.base(3, 1, 86, 8, .2, .2, '#c8432f'); for (let x = -1; x < 7; x += 2) b.base(x, 1, 86.12, 1, .21, .22, '#efe6d2');
  // Trabants, street lamps, kiosk
  const cars = [[-30, -8, 0], [-26, 40, Math.PI / 2], [20, 6, Math.PI], [48, -20, 0], [-20, 70, Math.PI / 2]];
  const tra = ['#8fa3a0', '#c9b98a', '#a3664a', '#7b8aa0', '#d8d0ba'];
  cars.forEach(([x, z, y], i) => { const m = makeCar(tra[i], 'sedan'); m.scale.set(.86, .9, .82); m.position.set(x, 0, z); m.rotation.y = y; s.add(m); const w = Math.abs(Math.sin(y)) > .5; add(x - (w ? 2 : 1), z - (w ? 1 : 2), x + (w ? 2 : 1), z + (w ? 1 : 2), 1.5); });
  for (const [x, z] of [[-50, -10], [-10, -10], [30, -10], [-50, 40], [-10, 40], [30, 40], [-10, 80], [30, 80], [70, 0], [50, -70]]) { b.base(x, 0, z, .18, 6, .18, '#3a3a38'); glow.box(x + .7, 5.8, z, .6, .14, .3, '#ffb25a'); const l = new THREE.PointLight('#ffa04a', 18, 22, 1.8); l.position.set(x + .7, 5.4, z); s.add(l); }
  s.add(b.build());
  const lit = glow.build({ cast: false, receive: false }); lit.material = new THREE.MeshBasicMaterial({ vertexColors: true }); s.add(lit);
  // The death strip in front of the Wall is off-limits except at the checkpoint
  const nb = new Batch();
  for (let x = -128; x <= 128; x += 2.2) { if (Math.abs(x) < 9) continue; const k = Math.round(x / 2.2) % 2; nb.base(x, 0, 88.2, .12, .9, .12, '#3a3a38'); nb.base(x, .8, 88.2, 2.1, .22, .08, k ? '#d8d0ba' : '#b8302a'); }
  nb.base(0, .03, 94, 256, .02, 11, '#5a2a24');
  s.add(nb.build({ cast: false }));
  for (const x of [-90, -50, 30, 70, 110]) s.add(sign('SPERRGEBIET 立入禁止', x, 1.9, 88, Math.PI, 4.2, .8, { bg: '#b8302a', fg: '#fff6e0' }));
  s.add(sign('CAFÉ UNTER', -38, 4.4, -25.7, 0, 6, 1, { bg: '#2b1f1a', fg: '#ffcf8a' }));
  s.add(sign('SIE VERLASSEN DEN AMERIKANISCHEN SEKTOR', 0, 5.2, 99.6, Math.PI, 12, 1.1, { bg: '#efe6d2', fg: '#17140f', w: 1024, font: '700 46px Arial' }));
  const wt = new THREE.SpotLight('#fff6d8', 60, 90, .22, .4); wt.position.set(-40, 14, 92); wt.target.position.set(-20, 0, 70); s.add(wt, wt.target);
  return { s, col, boxes, wt };
}

export const Berlin = {
  guards: [], npcs: {},
  async enter(at = 'start') {
    if (!B) B = build();
    if (W.zone()?.key === 'berlin') { const p = SPOTS[at]; W.place(p.x, p.z, Math.PI * .1); return; }
    W.leave();
    W.enterZone({ key: 'berlin', scene: B.s, col: B.col, name: '東ベルリン', boxes: B.boxes, outdoor: true, mapScale: 1.25,
      update: dt => { Berlin.tick(dt); } });
    const p = SPOTS[at]; W.place(p.x, p.z, Math.PI * .1);
    W.enter();
    await fade(false);
  },
  leave() { for (const g of Berlin.guards) B.s.remove(g.h); Berlin.guards = []; for (const k in Berlin.npcs) Berlin.removeNpc(k); W.leaveZone(); },
  npc(id, look, x, z, yaw = 0) {
    const h = makeHuman(look); h.position.set(x, 0, z); h.rotation.y = yaw; B.s.add(h);
    Berlin.npcs[id] = { h, x, z, yaw, ph: 0, path: null };
    return Berlin.npcs[id];
  },
  removeNpc(id) { const n = Berlin.npcs[id]; if (n) { B.s.remove(n.h); delete Berlin.npcs[id]; } },
  // Patrols sweep flashlights; stay out of the light or get stopped
  patrol(route, speed = 1.6) {
    const h = makeHuman({ coat: '#4f5a44', pants: '#3a4030', hairStyle: 'short', hair: '#46301f', tie: '#2a2a26', shirt: '#7a7a6a' });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(4.2, 13, 18, 1, true), new THREE.MeshBasicMaterial({ color: '#fff3c8', transparent: true, opacity: .12, side: THREE.DoubleSide, depthWrite: false }));
    cone.rotation.x = Math.PI / 2; cone.position.set(0, 1.1, 6.6); h.add(cone);
    const g = { h, route, i: 0, x: route[0][0], z: route[0][1], yaw: 0, ph: 0, speed, wait: 0, sweep: Math.random() * 6 };
    h.position.set(g.x, 0, g.z); B.s.add(h); Berlin.guards.push(g);
    return g;
  },
  clearGuards() { for (const g of Berlin.guards) B.s.remove(g.h); Berlin.guards = []; },
  seen: 0, onCaught: null,
  tick(dt) {
    // Keep out of the death strip and inside the district, with a clear warning
    { const P = W.debug.P1; let warn = '';
      if (P.z > 88 && Math.abs(P.x) > 8.5) { P.z = 87.9; warn = '死の帯 (立入禁止区域) だ。近づけば撃たれる。検問所は真ん中だ。'; }
      if (Math.abs(P.x) > 124 || P.z < -124) { P.x = Math.max(-124, Math.min(124, P.x)); P.z = Math.max(-124, P.z); warn = 'この先は作戦区域の外だ。'; }
      if (warn && !(Berlin.warnT > 0)) { toast(warn, 'radio', 3500); Berlin.warnT = 3.5; }
      Berlin.warnT = (Berlin.warnT || 0) - dt; }
    const P = W.debug.P1;
    let lit = false;
    for (const g of Berlin.guards) {
      const [tx, tz] = g.route[g.i], dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz);
      if (g.wait > 0) g.wait -= dt;
      else if (d < .3) { g.i = (g.i + 1) % g.route.length; g.wait = 1.5 + Math.random() * 2; }
      else { g.x += dx / d * g.speed * dt; g.z += dz / d * g.speed * dt; g.yaw = angDamp(g.yaw, Math.atan2(dx, dz), 5, dt); g.ph += dt * g.speed * 3.6; }
      g.sweep += dt;
      const look = g.yaw + (g.wait > 0 ? Math.sin(g.sweep * 1.2) * .7 : 0);
      g.h.position.set(g.x, 0, g.z); g.h.rotation.y = look; gait(g.h, g.ph, g.wait > 0 ? 0 : 1, 0);
      const p = g.h.userData.parts; p.armR.rotation.x = -1.1; p.foreR.rotation.x = -.3;
      // Inside the beam and not behind something solid
      const px = P.x - g.x, pz = P.z - g.z, pd = Math.hypot(px, pz);
      if (pd < 13) {
        let a = Math.atan2(px, pz) - look; a = Math.atan2(Math.sin(a), Math.cos(a));
        const crouched = P.crouch ? .55 : 1;
        if (Math.abs(a) < .34 && B.col.ray({ x: g.x, y: 1.4, z: g.z }, { x: P.x, y: P.crouch ? .9 : 1.4, z: P.z }) > .97 && pd < 13 * crouched) lit = true;
      }
    }
    for (const n of Object.values(Berlin.npcs)) {
      if (n.path?.length && !n.pause) {
        const [tx, tz] = n.path[0], dx = tx - n.x, dz = tz - n.z, d = Math.hypot(dx, dz);
        if (d < .3) n.path.shift(); else { const sp = n.speed || 1.5; n.x += dx / d * sp * dt; n.z += dz / d * sp * dt; n.yaw = angDamp(n.yaw, Math.atan2(dx, dz), 6, dt); n.ph += dt * sp * 3.6; }
      }
      n.h.position.set(n.x, 0, n.z); n.h.rotation.y = n.yaw; gait(n.h, n.ph, n.path?.length ? 1 : 0, 0);
    }
    Berlin.seen = clamp(Berlin.seen + (lit ? dt * 1.4 : -dt * .8), 0, 1);
    const m = $('stealth');
    m.hidden = !Berlin.guards.length;
    if (!m.hidden) { m.querySelector('i').style.setProperty('--w', Berlin.seen * 100 + '%'); m.className = lit ? 'lit' : ''; }
    if (Berlin.seen >= 1 && Berlin.onCaught) { Berlin.seen = 0; const f = Berlin.onCaught; f(); }
    // Watchtower searchlight swings across the strip
    B.wt.target.position.set(-40 + Math.sin(performance.now() * .0004) * 45, 0, 70 + Math.cos(performance.now() * .0003) * 12);
  },
};
