import { THREE, clamp, lerp, damp } from './core.js';

// Arcade handling: grippy and readable, with a handbrake slide.
export const TUNE = { max: 33, rev: 10, accel: 10.5, brake: 21, wheelbase: 2.9, grip: 10.5, driftGrip: 1.9, latLimit: 17.5, driftLat: 25 };

export function stepCar(car, ctl, col, dt) {
  const T = TUNE;
  let s = Math.sin(car.yaw), c = Math.cos(car.yaw);
  let vf = car.vx * s + car.vz * c;
  const before = vf;

  // Steering gets lighter with speed and recentres quickly
  const speedK = clamp(Math.abs(vf) / T.max, 0, 1);
  const maxAngle = lerp(.62, .135, Math.pow(speedK, .75));
  const reversing = ctl.steer !== 0 && Math.sign(ctl.steer) !== Math.sign(car.steer) && Math.abs(car.steer) > .02;
  car.steer = damp(car.steer, ctl.steer * maxAngle, ctl.steer === 0 ? 11 : reversing ? 15 : 7, dt);

  if (ctl.brake) vf = damp(vf, 0, 7, dt);
  else if (ctl.throttle > 0) {
    if (vf < -.4) vf = Math.min(0, vf + T.brake * dt);
    else vf += T.accel * (1 - Math.pow(clamp(vf / T.max, 0, 1), 2.2)) * dt;
  } else if (ctl.throttle < 0) {
    if (vf > .4) vf = Math.max(0, vf - T.brake * dt);
    else vf -= 8.5 * (1 - clamp(-vf / T.rev, 0, 1)) * dt;
  } else vf = damp(vf, 0, .17, dt);
  if (ctl.hand) vf = damp(vf, 0, .5, dt);

  let target = vf / T.wheelbase * Math.tan(car.steer);
  const lim = (ctl.hand ? T.driftLat : T.latLimit) / Math.max(Math.abs(vf), 4);
  target = clamp(target, -lim, lim);
  // The handbrake pivots on total speed, so the nose keeps swinging once the car is sideways
  const total = Math.hypot(car.vx, car.vz);
  if (ctl.hand && total > 4 && ctl.steer) target = Math.sign(ctl.steer) * Math.min(2.7, total * .17);
  car.yawRate = damp(car.yawRate, target, ctl.hand ? 7 : 13, dt);
  car.yaw += car.yawRate * dt;

  // Re-project the velocity on the new heading and bleed off sideways motion
  const vr0 = -car.vx * c + car.vz * s;
  const oldVx = s * vf - c * vr0, oldVz = c * vf + s * vr0;
  s = Math.sin(car.yaw); c = Math.cos(car.yaw);
  let f = oldVx * s + oldVz * c, r = -oldVx * c + oldVz * s;
  car.grip = damp(car.grip ?? T.grip, ctl.hand ? T.driftGrip : T.grip, ctl.hand ? 14 : 2.6, dt);
  const speed0 = Math.hypot(f, r), slipRatio = speed0 > .5 ? Math.abs(r) / speed0 : 0;
  r *= Math.exp(-car.grip * dt);
  if (!ctl.hand) {
    // Grip redirects the slide into forward drive without ever adding speed
    const keepSpeed = speed0 * Math.exp(-.9 * slipRatio * dt);
    const conserved = (f >= 0 ? 1 : -1) * Math.sqrt(Math.max(0, keepSpeed * keepSpeed - r * r));
    f = lerp(f, conserved, .8);
  }
  car.vx = s * f - c * r; car.vz = c * f + s * r;
  car.x += car.vx * dt; car.z += car.vz * dt;

  // Two circles approximate the long body and let it glance off walls
  let impact = 0;
  for (const off of [1.42, -1.42]) {
    s = Math.sin(car.yaw); c = Math.cos(car.yaw);
    const p = { x: car.x + s * off, z: car.z + c * off }, ox = p.x, oz = p.z;
    if (!col.push(p, 1.03)) continue;
    const px = p.x - ox, pz = p.z - oz, l = Math.hypot(px, pz);
    car.x += px; car.z += pz;
    if (l < 1e-5) continue;
    const nx = px / l, nz = pz / l, vn = car.vx * nx + car.vz * nz;
    if (vn < 0) {
      car.vx -= nx * vn * 1.22; car.vz -= nz * vn * 1.22;
      const scrub = 1 - clamp(-vn * .012, 0, .18);
      car.vx *= scrub; car.vz *= scrub;
      car.yawRate += clamp(off * (c * nx - s * nz) * -vn * .07, -1.3, 1.3);
      impact = Math.max(impact, -vn);
    }
  }
  s = Math.sin(car.yaw); c = Math.cos(car.yaw);
  car.v = car.vx * s + car.vz * c;
  car.vl = -car.vx * c + car.vz * s;

  const long = (car.v - before) / Math.max(dt, .001), lat = car.v * car.yawRate;
  car.pitch = damp(car.pitch, clamp(-long * .0052, -.06, .07), 7, dt);
  car.roll = damp(car.roll, clamp(lat * .0075, -.085, .085), 7, dt);
  const slip = Math.abs(car.vl) + (ctl.hand && Math.abs(car.v) > 4 ? 2.5 : 0) + (ctl.throttle < 0 && car.v > 9 ? 2.5 : 0);
  return { impact, slip };
}

// Skid marks and tyre smoke
const SK = 320, SM = 36;
let skid, smoke, skI = 0, last = [null, null];
const puffs = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3();

export const CarFx = {
  init(scene) {
    const g = new THREE.PlaneGeometry(.25, 1); g.rotateX(-Math.PI / 2);
    skid = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#16130f', transparent: true, opacity: .34, depthWrite: false }), SK);
    skid.frustumCulled = false; skid.renderOrder = 1;
    M.makeScale(0, 0, 0); for (let i = 0; i < SK; i++) skid.setMatrixAt(i, M);
    scene.add(skid);
    smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.42, 1), new THREE.MeshBasicMaterial({ color: '#efe8da', transparent: true, opacity: .085, depthWrite: false }), SM);
    smoke.frustumCulled = false;
    for (let i = 0; i < SM; i++) { puffs.push({ life: 0 }); smoke.setMatrixAt(i, M); }
    scene.add(smoke);
  },
  update(car, slip, dt, driving) {
    const s = Math.sin(car.yaw), c = Math.cos(car.yaw), on = driving && slip > 3.4 && Math.hypot(car.vx, car.vz) > 3;
    [.9, -.9].forEach((side, k) => {
      const x = car.x + c * side - s * 1.55, z = car.z - s * side - c * 1.55;
      if (on) {
        const l = last[k];
        if (l) {
          const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz);
          if (d > .28 && d < 3) {
            P.set((x + l.x) / 2, .035, (z + l.z) / 2); Q.setFromAxisAngle(UP, Math.atan2(dx, dz)); S.set(1, 1, d + .04);
            skid.setMatrixAt(skI, M.compose(P, Q, S)); skI = (skI + 1) % SK; skid.instanceMatrix.needsUpdate = true;
            last[k] = { x, z };
          } else if (d >= 3) last[k] = { x, z };
        } else last[k] = { x, z };
        if (Math.random() < dt * 22) {
          const q = puffs.find(p => p.life <= 0);
          if (q) Object.assign(q, { life: .75, max: .75, x, y: .3, z, vx: car.vx * .12 + (Math.random() - .5), vz: car.vz * .12 + (Math.random() - .5) });
        }
      } else last[k] = null;
    });
    let any = false;
    puffs.forEach((p, i) => {
      if (p.life <= 0) return;
      any = true; p.life -= dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += dt * .9;
      const k = Math.max(0, p.life / p.max), sc = p.life > 0 ? (1.6 - k) * (.35 + k * .65) : 0;
      P.set(p.x, p.y, p.z); Q.identity(); S.setScalar(sc);
      smoke.setMatrixAt(i, M.compose(P, Q, S));
    });
    if (any) smoke.instanceMatrix.needsUpdate = true;
  },
};
