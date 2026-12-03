import { THREE, Batch, actorMat, clamp, damp, angDamp } from './core.js';
import { makeHuman, gait, SKINS, HAIRC } from './actors.js';

// Dense sidewalks: full skeletons up close, flipbook instances further away.
const P = 80, N = 8, TOTAL = 300, RIGS_PER = 7;
const blockC = i => (i - 3.5) * P;

// 1984 street fashion
const LOOKS = [
  { coat: '#3f6f9e', shirt: '#f0e8d8', tie: '#f0e8d8', pants: '#2d3f5e' },                 // denim jacket
  { coat: '#d9558a', shirt: '#f6e7a8', tie: '#f6e7a8', pants: '#e8e0ce', female: true },    // pink windbreaker
  { coat: '#b98d55', shirt: '#e8dcc0', tie: '#7a3c28', pants: '#5a4330' },                 // tan leisure suit
  { coat: '#2f9c94', shirt: '#fff', tie: '#fff', pants: '#2b2e38', female: true },         // teal tracksuit
  { coat: '#59606b', shirt: '#e8e2d2', tie: '#7d2820', pants: '#3b3f47' },                 // office grey
  { coat: '#e6c23c', shirt: '#2f2a26', tie: '#2f2a26', pants: '#34506e', female: true },   // bright satin jacket
  { coat: '#7c3f52', shirt: '#ead8c0', tie: '#3d2030', pants: '#40332c' },                 // burgundy blazer
  { coat: '#d6cfbd', shirt: '#6f9c94', tie: '#c8682a', pants: '#6b5a44' },                 // cream suit
  { coat: '#27272c', shirt: '#d94f4f', tie: '#d94f4f', pants: '#22242b' },                 // black leather
  { coat: '#8e6bb8', shirt: '#f3ecd8', tie: '#f3ecd8', pants: '#e9dfc9', female: true },   // lilac blouse
].map((l, i) => ({ ...l, skin: SKINS[(i * 3) % 5], hair: HAIRC[(i * 2 + 1) % 5], hairStyle: ['short', 'afro', 'bald', 'bob', 'short', 'pony', 'short', 'bald', 'afro', 'bob'][i] }));

const peds = [], inst = [], rigs = [];
let blobs;
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), Pv = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3();

function bakeFrame(rig, phase, move) {
  gait(rig, phase, move, .22, { keepTwist: false });
  rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); rig.scale.setScalar(1); rig.updateMatrixWorld(true);
  const b = new Batch();
  rig.traverse(c => { if (c.isMesh && c.name !== 'blob') b.addMesh(c); });
  const m = b.build({ cast: false, receive: false });
  return m.geometry;
}
const SIDES = [[[-1, 1], [1, 0]], [[1, 1], [0, -1]], [[1, -1], [-1, 0]], [[-1, -1], [0, 1]]];
// Walk around the block on a rounded rectangle so people curve at corners instead of snapping
function perim(p) {
  const e = p.e, s = ((p.s % 4) + 4) % 4, q = Math.floor(s), f = s - q, L = 2 * e, r = Math.min(3.2, e * .2), d = f * L;
  const cx = blockC(p.b[0]), cz = blockC(p.b[1]);
  const corner = i => [cx + SIDES[i][0][0] * e, cz + SIDES[i][0][1] * e];
  const dir = i => SIDES[(i + 4) % 4][1];
  const bez = (i, u) => {
    const [kx, kz] = corner(i), din = dir(i - 1), dout = dir(i);
    const A = [kx - din[0] * r, kz - din[1] * r], B = [kx + dout[0] * r, kz + dout[1] * r], k = 1 - u;
    return [k * k * A[0] + 2 * k * u * kx + u * u * B[0], k * k * A[1] + 2 * k * u * kz + u * u * B[1]];
  };
  if (d < r) return bez(q, .5 + .5 * d / r);
  if (d > L - r) return bez((q + 1) % 4, .5 * (d - (L - r)) / r);
  const [kx, kz] = corner(q), dv = dir(q);
  return [kx + dv[0] * d, kz + dv[1] * d];
}
function scatter(p, px, pz, far) {
  const pi = clamp(Math.floor(px / P) + 4, 0, N - 1), pj = clamp(Math.floor(pz / P) + 4, 0, N - 1);
  for (let tries = 0; tries < 8; tries++) {
    p.b = [clamp(pi + Math.floor(Math.random() * 5) - 2, 0, N - 1), clamp(pj + Math.floor(Math.random() * 5) - 2, 0, N - 1)];
    p.s = Math.random() * 4;
    const [x, z] = perim(p);
    if (!far || Math.hypot(x - px, z - pz) > 48) break;
  }
  [p.x, p.z] = perim(p);
  p.ox = p.oz = 0;
}

export const Crowd = {
  init(scene) {
    LOOKS.forEach((look, v) => {
      const proto = makeHuman(look);
      // Four walking poses through the stride (instead of two) so distant people don't flicker, plus standing
      const frames = [0, 1, 2, 3].map(k => bakeFrame(proto, k * Math.PI / 2 + Math.PI / 4, 1)).concat([bakeFrame(proto, 0, 0)]);
      inst[v] = frames.map(g => {
        const m = new THREE.InstancedMesh(g, actorMat, 48);
        m.frustumCulled = false; m.count = 0; scene.add(m);
        return m;
      });
      rigs[v] = [];
      for (let i = 0; i < RIGS_PER; i++) { const h = makeHuman(look); h.visible = false; scene.add(h); rigs[v].push({ h, used: false }); }
    });
    blobs = new THREE.InstancedMesh(new THREE.CircleGeometry(.42, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1c1408', transparent: true, opacity: .3, depthWrite: false }), TOTAL);
    blobs.frustumCulled = false; blobs.renderOrder = 1; scene.add(blobs);
    for (let i = 0; i < TOTAL; i++) {
      const k = Math.random();
      const p = {
        v: i % LOOKS.length, e: 0, dir: Math.random() > .5 ? 1 : -1, speed: 1.05 + Math.random() * .6,
        ph: Math.random() * 6.28, act: k < .68 ? 'walk' : k < .86 ? 'talk' : 'stand', yaw: Math.random() * 6.28, h: .93 + Math.random() * .13, rig: null,
        b: [0, 0], s: 0, x: 0, z: 0, ox: 0, oz: 0, gest: Math.random() * 9,
      };
      // Keep to one side: people going opposite ways use different strips of the pavement, so they pass instead of colliding
      p.e = p.dir > 0 ? 26.7 + Math.random() * 1 : 28.2 + Math.random() * 1;
      scatter(p, 0, 0, false);
      peds.push(p);
    }
  },
  // Keep the player from walking through nearby people
  pushOut(P1) {
    for (const p of peds) {
      if (!p.rig) continue;
      const dx = P1.x - (p.x + p.ox), dz = P1.z - (p.z + p.oz), d = Math.hypot(dx, dz);
      if (d < .68 && d > .01) { P1.x += dx / d * (.68 - d) * .6; P1.z += dz / d * (.68 - d) * .6; }
    }
  },
  // Is a civilian in the line of fire?
  // Gunfire nearby: everyone within r runs the other way along the pavement
  panic(x, z, r) {
    for (const p of peds) {
      if (Math.hypot(p.x - x, p.z - z) > r) continue;
      if (!(p.flee > 0)) {
        const s0 = p.s; p.s = s0 + .02; const [ax, az] = perim(p); p.s = s0 - .02; const [bx, bz] = perim(p); p.s = s0;
        p.dir = Math.hypot(ax - x, az - z) > Math.hypot(bx - x, bz - z) ? 1 : -1;
        p.act = 'walk'; p.pause = 0;
      }
      p.flee = 7;
    }
  },
  aimAt(o, d, max) {
    for (const p of peds) {
      const cx = p.x - o.x, cy = 1.2 - o.y, cz = p.z - o.z, t = cx * d.x + cy * d.y + cz * d.z;
      if (t < 1 || t > max || t > 70) continue;
      const dx = cx - d.x * t, dy = cy - d.y * t, dz = cz - d.z * t;
      if (dx * dx + dy * dy * .35 + dz * dz < .24) return true;
    }
    return false;
  },
  count: () => peds.length,
  within: r => peds.filter(p => Math.hypot(p.x - Crowd.lx, p.z - Crowd.lz) < r).length,
  rigsActive: () => peds.filter(p => p.rig).length,
  update(dt, px, pz, car, inCar, camera) {
    for (const v of inst) for (const m of v) m.count = 0;
    camera.getWorldDirection(V);
    // After a scene change or fast travel, repopulate the streets around the player
    if (Crowd.lx === undefined || Math.hypot(px - Crowd.lx, pz - Crowd.lz) > 45) {
      for (const p of peds) { if (p.rig) { p.rig.used = false; p.rig.h.visible = false; p.rig = null; } scatter(p, px, pz, false); }
    }
    Crowd.lx = px; Crowd.lz = pz;
    let blobCount = 0;
    for (const p of peds) {
      // Window-shoppers stop for a moment, then carry on at their own pace
      if (p.act === 'walk') {
        if (p.pause > 0) p.pause -= dt;
        else if (Math.random() < dt * .025) p.pause = 1.5 + Math.random() * 3;
      }
      if (p.flee > 0) { p.flee -= dt; p.pause = 0; }
      const moving = p.act === 'walk' && !(p.pause > 0);
      const pace = p.flee > 0 ? 4.6 : p.speed * (1 + Math.sin(performance.now() * .0003 + p.gest) * .12);
      // Step rate matched to walking speed so feet don't skate
      if (moving) { p.s += p.dir * pace * dt / (2 * p.e); p.ph += dt * pace * (p.flee > 0 ? 2.4 : 4.3); }
      let [tx, tz] = perim(p);
      const dist = Math.hypot(tx - px, tz - pz);
      if (dist > 175) { if (p.rig) { p.rig.used = false; p.rig.h.visible = false; p.rig = null; } scatter(p, px, pz, true); continue; }
      // Step out of the way of a moving car
      let ax = 0, az = 0;
      if (inCar) { const dx = tx - car.x, dz = tz - car.z, d = Math.hypot(dx, dz); if (d < 6 && d > .01) { ax = dx / d * (6 - d); az = dz / d * (6 - d); } }
      else { const dx = tx - px, dz = tz - pz, d = Math.hypot(dx, dz); if (d < 1.4 && d > .01) { ax = dx / d * (1.4 - d) * .9; az = dz / d * (1.4 - d) * .9; } }
      p.ox = damp(p.ox, ax, 8, dt); p.oz = damp(p.oz, az, 8, dt);
      const x = tx + p.ox, z = tz + p.oz;
      if (moving) { const mx = x - p.x, mz = z - p.z; if (mx * mx + mz * mz > 1e-7) p.yaw = angDamp(p.yaw, Math.atan2(mx, mz), 5, dt); }
      else if (p.pause > 0) p.yaw = angDamp(p.yaw, Math.atan2(blockC(p.b[0]) - x, blockC(p.b[1]) - z), 2.5, dt);
      p.x = x; p.z = z;

      // Close people get a real skeleton
      if (!p.rig && dist < 34) { const r = rigs[p.v].find(q => !q.used); if (r) { r.used = true; r.h.visible = true; r.h.scale.setScalar(p.h); p.rig = r; } }
      else if (p.rig && dist > 39) { p.rig.used = false; p.rig.h.visible = false; p.rig = null; }

      if (p.rig) {
        const h = p.rig.h;
        h.position.set(x, .18, z); h.rotation.y = p.yaw;
        let look = 0;
        if (dist < 5) { let a = Math.atan2(px - x, pz - z) - p.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) < 1.7) look = clamp(a, -1, 1); }
        // Ease in and out of walking, and finish the stride when stopping
        p.mv = damp(p.mv ?? (moving ? 1 : 0), moving ? 1 : 0, 4, dt);
        if (!moving && p.mv > .02) p.ph = damp(p.ph, Math.round(p.ph / Math.PI) * Math.PI, 6, dt);
        p.rn = damp(p.rn ?? 0, p.flee > 0 ? 1 : moving ? .1 : 0, 3, dt);
        gait(h, p.ph, p.mv, p.rn, { look: p.flee > 0 ? 0 : look, lean: p.flee > 0 ? .06 : 0 });
        if (p.act === 'talk') {
          const t = performance.now() * .001 + p.gest, w = Math.sin(t * 1.3);
          if (w > .1) { const u = h.userData.parts; u.armR.rotation.x = -.55 - Math.sin(t * 4) * .14; u.foreR.rotation.x = -1.1 + Math.sin(t * 5.3) * .25; u.head.rotation.x = Math.sin(t * 3.1) * .06; }
        }
        continue;
      }
      if (dist > 165) continue;
      const rx = x - camera.position.x, rz = z - camera.position.z, rl = Math.hypot(rx, rz) || 1;
      if ((rx * V.x + rz * V.z) / rl < .25 && rl > 8) continue;
      const frame = moving ? Math.floor((((p.ph % 6.2832) + 6.2832) % 6.2832) / (Math.PI / 2)) & 3 : 4, m = inst[p.v][frame];
      if (m.count >= 48) continue;
      Pv.set(x, .18 + (moving ? Math.abs(Math.sin(p.ph)) * .025 : 0), z); Q.setFromAxisAngle(UP, p.yaw); S.setScalar(p.h);
      m.setMatrixAt(m.count++, M.compose(Pv, Q, S));
      Pv.y = .195; S.set(1, 1, 1); Q.identity();
      blobs.setMatrixAt(blobCount++, M.compose(Pv, Q, S));
    }
    blobs.count = blobCount; blobs.instanceMatrix.needsUpdate = true;
    for (const v of inst) for (const m of v) if (m.count) m.instanceMatrix.needsUpdate = true;
  },
};
