import { THREE, Colliders, wait } from './core.js';
import { fade } from './ui.js';
import { sfx } from './audio.js';
import { W, LOC } from './world.js';
import { getSet, mkActor, poseActor, BLOCK, EXTRA_LOOKS } from './stage.js';
import { toast, award } from './ui.js';
import { Inv } from './weapons.js';

// Things to do when you drop into a building on your own
export const FREE = {
  office: [{ x: 4.45, z: 3.3, label: 'パソコンで事件ファイルを見る', emote: 'type', run: () => W.onFile?.() }],
  gun: [{ x: 0, z: -2.5, label: '弾薬を補充する', emote: 'reach', run: () => { Inv.refill(); toast('全ての武器に弾を補充した。', 'good'); } }],
  diner: [{ x: 4.5, z: 1, label: 'コーヒーを飲む (25セント)', emote: 'reach', run: () => toast('熱いコーヒーで目が覚めた。', 'good') }],
  bank: [{ x: 1.2, z: -2.6, label: '窓口をのぞく', emote: 'reach', run: () => toast('「本日も営業中です、捜査官」') }],
  home: [{ x: 3.6, z: -4.7, label: '家族写真を見る', emote: 'reach', run: () => toast('笑っているマーシュ親子の写真だ。') }],
  meridian: [{ x: 3.5, z: -2.9, label: '端末をのぞく', emote: 'type', run: () => toast('画面には機密の文字が並んでいる。') }],
  motel: [{ x: 3.5, z: -4.6, label: 'テレビをつける', emote: 'reach', run: () => toast('「大統領選は最終盤を迎え…」') }],
  hall: [{ x: -.4, z: -2.5, label: '選挙ポスターを見る', emote: 'reach', run: () => toast('「より安全なハーロウを」') }],
  arcade: [{ x: 1.8, z: -3.9, label: 'ゲームを1回遊ぶ (25セント)', emote: 'type', run: () => award(5, 'ハイスコア挑戦') }],
};

// Walkable interiors: every story location and shop is a real room behind a real door.
const BOX = {
  office: [[-1.7, -4.45, 1.7, -3.2], [3.45, -6, 6.3, -5.05], [-6, 1.25, -4.65, 5.5], [4.85, 1.55, 6.2, 3.65], [.85, -1.76, 1.47, -1.24]],
  diner: [[-2.05, -1.85, 2.05, .25], [-2.05, -4.95, 2.05, -2.85], [5.15, -2.65, 7.5, 4.65], [-7.5, 2.4, -6.4, 3.6]],
  hall: [[-1.9, -4.2, 1.9, -2.8], [-.4, -4.85, .4, -4.15], [-6, 1.4, -4.65, 3.25], [2.75, 5.25, 5.4, 6], [5.35, -3.05, 5.85, -.45]],
  arcade: [[-6.1, -6, 6.1, -4.38], [5.9, 1.25, 7.5, 4.75], [-7.5, 1.25, -6.75, 2.35]],
  bank: [[-6.9, -4.3, 2.3, -3.2], [-6.7, 2.2, -4.35, 3.85], [6.75, -3.3, 7.5, 3.3]],
  meridian: [[-7.2, -6, -.9, -4.95], [1.95, -4.85, 5.05, -3.35], [-5.25, -1.65, -2.15, -.35], [2, 1.2, 5.05, 2.7]],
  home: [[.4, -1.15, 2.25, 1.55], [-.75, -.65, .15, 1.05], [-7.5, -1.05, -6, 1.05], [2, -6, 6.6, -5.35], [5.15, 2, 7.3, 4.05]],
  motel: [[-6.85, -2.05, -3.55, .45], [1.95, -6, 5.05, -5.15], [4.55, 1.15, 6.25, 2.85]],
  gun: [[-5.05, -3.95, 5.05, -3], [-7.5, -2.5, -6.35, 2.5], [6.35, -2.5, 7.5, 2.5]],
};
function chair(x, z, yaw) {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: '#4a3527' }), dark = new THREE.MeshLambertMaterial({ color: '#2b2520' });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(.5, .08, .48), m); seat.position.y = .44;
  const back = new THREE.Mesh(new THREE.BoxGeometry(.48, .55, .07), m); back.position.set(0, .76, -.24);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .4, 6), dark); post.position.y = .22;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(.26, .26, .04, 8), dark); foot.position.y = .03;
  g.add(seat, back, post, foot); g.position.set(x, 0, z); g.rotation.y = yaw;
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
const WALLS = [[-9, -7, 9, -5.94], [-9, 5.94, 9, 7], [-9, -7, -7.44, 7], [7.44, -7, 9, 7]];

function roomDoor(scene) {
  if (scene.userData.door) return scene.userData.door;
  const pivot = new THREE.Group(); pivot.position.set(-.72, 0, 5.87);
  const mat = new THREE.MeshLambertMaterial({ color: '#7a5330' });
  const p = new THREE.Mesh(new THREE.BoxGeometry(1.44, 2.42, .07), mat); p.position.set(.72, 1.21, 0);
  const g = new THREE.Mesh(new THREE.BoxGeometry(.8, .75, .08), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.45, 1) })); g.position.set(.72, 1.72, 0);
  const k = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), new THREE.MeshLambertMaterial({ color: '#e0bb54' })); k.position.set(1.28, 1.05, -.07);
  pivot.add(p, g, k); pivot.userData.want = 0; scene.add(pivot);
  scene.userData.door = pivot;
  return pivot;
}

export const Rooms = {
  cur: null,
  async enter(key, free = false) {
    await fade(true);
    W.leave();
    const scene = getSet(key), col = new Colliders(4);
    for (const b of WALLS) col.add(...b, 0, 4);
    for (const b of BOX[key] || []) col.add(...b, 0, 1.4);
    const door = roomDoor(scene);
    door.rotation.y = 1.5; door.userData.want = 0;
    const extras = (BLOCK[key]?.extras || []).map(c => mkActor(EXTRA_LOOKS[c.look] || EXTRA_LOOKS[0], c, ''));
    // Office chairs under anyone seated away from a booth or sofa
    if (!scene.userData.chairs && key !== 'diner' && key !== 'home') {
      scene.userData.chairs = true;
      for (const c of BLOCK[key]?.extras || []) if (c.pose === 'sit') scene.add(chair(c.x, c.z, c.yaw));
    }
    extras.forEach(a => { a.look = extras.find(o => o !== a && Math.abs(o.z - a.z) < .1) || null; scene.add(a.h); });
    const R = { key, scene, door, actors: [...extras], extras, npcs: {}, t: 0, col, boxes: BOX[key] || [] };
    if (Rooms.partner) { const p = mkActor(Rooms.partner, { x: -.9, z: 5.1, yaw: Math.PI }, 'ハーパー先輩'); p.face = false; scene.add(p.h); R.actors.push(p); R.buddy = p; }
    Rooms.cur = R;
    // Small floating marks over the things you can use on a free visit
    if (free) for (const sp of FREE[key] || []) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(.11, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, .5), toneMapped: false })); m.position.set(sp.x, 1.95, sp.z); scene.add(m); R.marks = R.marks || []; R.marks.push(m); }
    W.enterZone({
      key, scene, col, name: LOC[key].name, boxes: R.boxes, free, spots: free ? FREE[key] || [] : [],
      update(dt) {
        R.t += dt;
        Rooms.follow(R, dt);
        for (const a of R.actors) poseActor(a, dt, R.t);
        door.rotation.y += (door.userData.want - door.rotation.y) * (1 - Math.exp(-8 * dt));
      },
    });
    W.place(0, 4.55, Math.PI);
    W.enter();
    await fade(false);
    sfx.doorClose();
    return R;
  },
  // Exit through the door you came in by, ending up on the street
  async leave(label = 'E: ドアを開けて外に出る') {
    await W.arrive({ x: 0, z: 4.75, name: '出口のドア', direct: true, indoor: true, h: 2.2 }, label);
    await Rooms.exitNow();
  },
  async exitNow() {
    const R = Rooms.cur;
    await W.walkTo(0, 5.1, 0);
    await W.emote('push', .4);
    R.door.userData.want = 1.5; sfx.door();
    await wait(330);
    await fade(true);
    W.leave();
    R.actors.forEach(a => R.scene.remove(a.h)); (R.marks || []).forEach(m => R.scene.remove(m));
    Rooms.cur = null;
    W.leaveZone();
    W.stepOutside(R.key);
    W.enter();
    await fade(false);
    sfx.doorClose();
  },
  // Leave the room without walking out (used before cut-aways like the night flight)
  drop() {
    const R = Rooms.cur; if (!R) return;
    R.actors.forEach(a => R.scene.remove(a.h)); Rooms.cur = null; W.leaveZone();
  },
  addNpc(id, look, c, name = id) {
    const R = Rooms.cur;
    if (R.npcs[id]) return R.npcs[id];
    const a = mkActor(look, c, name); a.face = false;
    R.scene.add(a.h); R.actors.push(a); R.npcs[id] = a;
    return a;
  },
  removeNpc(id) {
    const R = Rooms.cur, a = R?.npcs[id]; if (!a) return;
    R.scene.remove(a.h); R.actors.splice(R.actors.indexOf(a), 1); delete R.npcs[id];
  },
  // Walk up to something, then physically interact with it
  async spot({ x, z, name, label, stand, face, emote = 'reach', dur = .8 }) {
    await W.arrive({ x, z, name, direct: true, indoor: true, h: 1.75 }, label);
    if (stand) await W.walkTo(stand[0], stand[1], face);
    if (emote) await W.emote(emote, dur);
  },
  async freeVisit(key) {
    if (Rooms.busy || Rooms.cur) return;
    Rooms.busy = true;
    await W.openDoor(key);
    await Rooms.enter(key, true);
    Rooms.busy = false;
    W.onFreeRoom?.(key);
  },
  async freeExit() {
    if (Rooms.busy) return;
    Rooms.busy = true; await Rooms.exitNow(); Rooms.busy = false;
  },
  async freeSpot(sp) {
    if (Rooms.busy) return;
    Rooms.busy = true; await W.emote(sp.emote, .8); sp.run(); Rooms.busy = false;
  },
  // During a scene only the speakers are swapped for staged actors; the room keeps living
  hide(on) {
    const R = Rooms.cur; if (!R) return;
    R.actors.forEach(a => { if (!R.extras.includes(a)) a.h.visible = !on; });
    W.hideMarks(on);
  },
  tick(dt) { const R = Rooms.cur; if (!R) return; R.t += dt; for (const a of R.extras) poseActor(a, dt, R.t); },
  // The partner walks a step behind you, to your left
  follow(R, dt) {
    const p = R.buddy; if (!p) return;
    const P = W.debug.P1, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
    let tx = P.x - fx * 1.25 + fz * .8, tz = P.z - fz * 1.25 - fx * .8;
    tx = Math.max(-6.9, Math.min(6.9, tx)); tz = Math.max(-5.4, Math.min(5.4, tz));
    const q = { x: tx, z: tz }; R.col.push(q, .4);
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d > .7) { p.path = [[q.x, q.z]]; p.endPose = 'stand'; p.endYaw = Math.atan2(P.x - q.x, P.z - q.z); }
    else if (!p.path.length) { p.tYaw = Math.atan2(P.x - p.x, P.z - p.z); }
    p.look = null;
  },
};

W.onDoor = k => Rooms.freeVisit(k);
W.onDoorExit = () => Rooms.freeExit();
W.onSpot = sp => Rooms.freeSpot(sp);
