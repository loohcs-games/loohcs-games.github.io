import { THREE, clamp } from './core.js';
import { $, keycaps } from './ui.js';

// GPS route, on-road arrows, screen-space waypoint and maps.
const P = 80, N = 8, HB = 32, EDGE = 320;
const nodeC = a => (a - 4) * P, blockC = i => (i - 3.5) * P;
export const onWalk = (x, z) => {
  const c = v => { const m = ((v + EDGE) % P + P) % P; return Math.abs(m - 40) <= HB; };
  return Math.abs(x) < EDGE && Math.abs(z) < EDGE && c(x) && c(z);
};

function snap(x, z) {
  const ax = clamp(Math.round(x / P) + 4, 0, N), az = clamp(Math.round(z / P) + 4, 0, N);
  const vx = nodeC(ax), hz = nodeC(az);
  if (Math.abs(x - vx) <= Math.abs(z - hz)) {
    const q = clamp(z, -EDGE, EDGE), lo = clamp(Math.floor((q + EDGE) / P), 0, N);
    return { x: vx, z: q, axis: 'v', nodes: [[ax, lo], [ax, Math.min(N, lo + 1)]] };
  }
  const q = clamp(x, -EDGE, EDGE), lo = clamp(Math.floor((q + EDGE) / P), 0, N);
  return { x: q, z: hz, axis: 'h', nodes: [[lo, az], [Math.min(N, lo + 1), az]] };
}
const man = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z);

export function findRoute(px, pz, heading, t, inCar) {
  if (Math.hypot(px - t.x, pz - t.z) < 22) return [{ x: px, z: pz }, { x: t.x, z: t.z }];
  const S = snap(px, pz), E = snap(t.x, t.z), fx = Math.sin(heading), fz = Math.cos(heading);
  let best = null, cost = Infinity;
  if (S.axis === E.axis && ((S.axis === 'v' && S.x === E.x) || (S.axis === 'h' && S.z === E.z))) {
    const behind = (E.x - S.x) * fx + (E.z - S.z) * fz < 0 && inCar ? 60 : 0;
    cost = man(S, E) + behind; best = [S, E];
  }
  for (const a of S.nodes) for (const b of E.nodes) {
    const n1 = { x: nodeC(a[0]), z: nodeC(a[1]) }, n2 = { x: nodeC(b[0]), z: nodeC(b[1]) };
    const behind = inCar && (n1.x - S.x) * fx + (n1.z - S.z) * fz < -3 ? 90 : 0;
    const c = man(S, n1) + man(n1, n2) + man(n2, E) + behind;
    if (c >= cost) continue;
    cost = c;
    const corner = S.axis === 'h' ? { x: n2.x, z: n1.z } : { x: n1.x, z: n2.z };
    best = [S, n1, corner, n2, E];
  }
  const out = [{ x: px, z: pz }];
  for (const q of [...best, { x: t.x, z: t.z }]) {
    const l = out[out.length - 1];
    if (Math.hypot(l.x - q.x, l.z - q.z) > .5) out.push({ x: q.x, z: q.z });
  }
  return out;
}

const pathLen = r => r.reduce((a, p, i) => i ? a + Math.hypot(p.x - r[i - 1].x, p.z - r[i - 1].z) : a, 0);
function segDist(px, pz, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = clamp(((px - a.x) * dx + (pz - a.z) * dz) / l2, 0, 1);
  return Math.hypot(px - a.x - dx * t, pz - a.z - dz * t);
}
const offRoute = (r, x, z) => r.length < 3 ? 0 : Math.min(...r.slice(1).map((p, i) => i ? segDist(x, z, r[i], p) : 1e9).slice(1));
// Drop corners you have already driven past, so the arrows always point ahead
function trimPassed(r) {
  while (r.length > 2) {
    const a = r[1], b = r[2], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
    const t = ((r[0].x - a.x) * dx + (r[0].z - a.z) * dz) / l2;
    if (Math.hypot(r[0].x - a.x, r[0].z - a.z) < 7 || (t > 0 && segDist(r[0].x, r[0].z, a, b) < 12)) r.splice(1, 1); else break;
  }
}
const COUNT = 22;
let chev, route = [], goal = null, timer = 0, flow = 0, locs = {}, parks = new Set(), mapOpen = false;
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), Pv = new THREE.Vector3(), Sv = new THREE.Vector3(), V = new THREE.Vector3();
const pins = { office: '#3d9f92', meridian: '#e0c88f', diner: '#e0523e', hall: '#f0e4c8', arcade: '#f05c94', docks: '#4f9ba0' };

export const Guide = {
  init(scene, LOC, PARKS) {
    locs = LOC; parks = PARKS;
    const sh = new THREE.Shape();
    sh.moveTo(-1.05, -.55); sh.lineTo(0, .35); sh.lineTo(1.05, -.55); sh.lineTo(1.05, -.05); sh.lineTo(0, .9); sh.lineTo(-1.05, -.05); sh.closePath();
    const g = new THREE.ShapeGeometry(sh); g.rotateX(Math.PI / 2);
    chev = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#ffc531', transparent: true, opacity: .72, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }), COUNT);
    chev.frustumCulled = false; chev.renderOrder = 2; scene.add(chev);
    M.makeScale(0, 0, 0); for (let i = 0; i < COUNT; i++) chev.setMatrixAt(i, M);
  },
  setGoal(t) { goal = t; timer = 0; if (!t) { route = []; clearChev(); $('wp').hidden = true; } },
  goal: () => goal,
  route: () => route,
  update(dt, s) {
    flow += dt * (s.inCar ? 9 : 3.2);
    timer -= dt;
    if (s.zone) { clearChev(); if (goal) Guide.marker(goal, s.camera, s.x, s.z); drawRoom($('map').getContext('2d'), s); return; }
    if (goal) {
      if (route.length) { route[0] = { x: s.x, z: s.z }; trimPassed(route); }
      if (timer <= 0) {
        // Keep the current route unless you left it or a clearly shorter one appears, so arrows never flicker
        const cand = goal.direct ? [{ x: s.x, z: s.z }, { x: goal.x, z: goal.z }] : findRoute(s.x, s.z, s.heading, goal, s.inCar);
        if (!route.length || route.goal !== goal || goal.direct || offRoute(route, s.x, s.z) > 16 || pathLen(cand) < pathLen(route) - 40) { route = cand; route.goal = goal; }
        timer = .4;
      }
      placeChevrons(s.inCar);
      Guide.marker(goal, s.camera, s.x, s.z);
    }
    drawMap($('map').getContext('2d'), 360, s.x, s.z, s.inCar ? clamp(.72 - Math.abs(s.speed) * .012, .36, .72) : .78, s.camYaw + Math.PI, s.heading, s.camYaw);
    if (mapOpen) drawMap($('bigmap').getContext('2d'), 900, 0, 0, 1.3, 0, s.heading, 0, s);
  },
  // Screen-edge waypoint with distance
  marker(t, camera, px, pz) {
    const el = $('wp');
    el.hidden = false;
    V.set(t.x, t.h ?? 2.3, t.z).applyMatrix4(camera.matrixWorldInverse);
    const behind = V.z > 0;
    V.applyMatrix4(camera.projectionMatrix);
    let x = V.x, y = V.y;
    if (behind) { x = -x; y = -y; }
    const off = behind || Math.abs(x) > .9 || Math.abs(y) > .8;
    let ang = 0;
    if (off) {
      if (behind && Math.abs(x) < .001) x = .001;
      const k = Math.max(Math.abs(x) / .88, Math.abs(y) / .76);
      x /= k; y /= k;
      ang = Math.atan2(x, y);
    }
    el.style.transform = `translate(${(x + 1) * innerWidth / 2}px,${(1 - y) * innerHeight / 2}px) translate(-50%,-50%)`;
    el.classList.toggle('off', off);
    $('wpArrow').style.transform = `rotate(${ang}rad)`;
    $('wpName').textContent = t.name || '目的地';
    $('wpDist').textContent = Math.round(Math.hypot(t.x - px, t.z - pz)) + 'm';
  },
  hideMarker() { $('wp').hidden = true; },
  toggleMap(force) {
    mapOpen = force ?? !mapOpen;
    $('mapSheet').hidden = !mapOpen;
  },
  isMapOpen: () => mapOpen,
  next(text) {
    const el = $('objN');
    if (el.dataset.t !== text) { el.dataset.t = text; el.innerHTML = keycaps(text); }
  },
  coach(text) {
    const el = $('coach');
    if (!text) { el.hidden = true; el.dataset.t = ''; return; }
    el.hidden = false;
    if (el.dataset.t !== text) { el.dataset.t = text; el.innerHTML = keycaps(text); }
  },
};

function clearChev() {
  if (!chev) return;
  M.makeScale(0, 0, 0); for (let i = 0; i < COUNT; i++) chev.setMatrixAt(i, M);
  chev.instanceMatrix.needsUpdate = true;
}
function placeChevrons(inCar) {
  const gap = inCar ? 9 : 4, size = inCar ? 1.3 : .5, near = inCar ? 6 : 2.5, far = inCar ? 130 : 45;
  const segs = []; let L = 0;
  for (let i = 0; i < route.length - 1; i++) { const a = route[i], b = route[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z); segs.push([a, b, L, l]); L += l; }
  let n = 0;
  // Spaced from the destination backwards, so each arrow keeps its spot on the road as you drive
  for (let D = gap; n < COUNT; D += gap) {
    const s = L - D; if (s < near) break;
    if (s > far) continue;
    const g = segs.find(q => s >= q[2] && s <= q[2] + q[3]); if (!g) continue;
    const [a, b, s0, l] = g, t = (s - s0) / (l || 1), x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
    Pv.set(x, onWalk(x, z) ? .25 : .075, z); Q.setFromAxisAngle(UP, Math.atan2(b.x - a.x, b.z - a.z)); Sv.set(size, 1, size);
    chev.setMatrixAt(n++, M.compose(Pv, Q, Sv));
  }
  M.makeScale(0, 0, 0);
  for (; n < COUNT; n++) chev.setMatrixAt(n, M);
  chev.instanceMatrix.needsUpdate = true;
}

// Floor plan indoors, or a local street map in an outdoor zone
function drawRoom(c, s) {
  const S = 360, out = s.zone.outdoor, k = out ? s.zone.mapScale || 1.3 : 19, ox = out ? s.x : 0, oz = out ? s.z : 0;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = out ? '#3a3a38' : '#2b2620'; c.fillRect(0, 0, S, S);
  c.translate(S / 2, S / 2); c.scale(k, k); c.translate(-ox, -oz);
  if (!out) { c.fillStyle = '#b8a888'; c.fillRect(-7.45, -5.95, 14.9, 11.9); }
  c.fillStyle = out ? '#6b6860' : '#6c5a44'; for (const b of s.zone.boxes || []) c.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
  if (out) { c.fillStyle = '#c9c5ba'; c.fillRect(-130, 99.5, 260, 1.2); } else { c.fillStyle = '#ffc531'; c.fillRect(-.8, 5.7, 1.6, .4); }
  c.setTransform(1, 0, 0, 1, 0, 0);
  const P = (x, z) => [S / 2 + (x - ox) * k, S / 2 + (z - oz) * k];
  if (goal) { let [x, y] = P(goal.x, goal.z); x = clamp(x, 14, S - 14); y = clamp(y, 14, S - 14); const r = 15; c.fillStyle = '#ffc531'; c.strokeStyle = '#17140f'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.fill(); c.stroke(); }
  const [ax, ay] = P(s.x, s.z);
  c.save(); c.translate(ax, ay); c.rotate(Math.PI - s.heading);
  c.fillStyle = '#fff'; c.strokeStyle = '#17140f'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -17); c.lineTo(12, 13); c.lineTo(0, 7); c.lineTo(-12, 13); c.closePath(); c.fill(); c.stroke(); c.restore();
}
function drawMap(c, S, cx, cz, zoom, rot, heading, camYaw, big) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#74864f'; c.fillRect(0, 0, S, S);
  const k = zoom * (S / 360);
  c.translate(S / 2, S / 2); c.rotate(rot); c.scale(k, k); c.translate(-cx, -cz);
  c.fillStyle = '#4e8a91'; c.fillRect(336, -700, 700, 1400);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    c.fillStyle = parks.has(`${i},${j}`) ? '#86a452' : '#c5baa0';
    c.fillRect(blockC(i) - HB, blockC(j) - HB, HB * 2, HB * 2);
  }
  c.strokeStyle = '#4d4a45'; c.lineWidth = 15; c.beginPath();
  for (let a = 0; a <= N; a++) { const v = nodeC(a); c.moveTo(v, -328); c.lineTo(v, 328); c.moveTo(-328, v); c.lineTo(328, v); }
  c.stroke();
  for (const [q, l] of Object.entries(locs)) {
    c.fillStyle = pins[q] || '#e6c23c'; c.fillRect(l.x - 13, l.z - 22, 26, 26);
    c.strokeStyle = '#17140f'; c.lineWidth = 2 / k; c.strokeRect(l.x - 13, l.z - 22, 26, 26);
  }
  if (route.length > 1) {
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.strokeStyle = '#17140f'; c.lineWidth = 9 / k + 3; c.beginPath(); route.forEach((p, i) => i ? c.lineTo(p.x, p.z) : c.moveTo(p.x, p.z)); c.stroke();
    c.strokeStyle = '#ffc531'; c.lineWidth = 6 / k + 2; c.beginPath(); route.forEach((p, i) => i ? c.lineTo(p.x, p.z) : c.moveTo(p.x, p.z)); c.stroke();
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  const toScreen = (x, z) => {
    const dx = (x - cx) * k, dz = (z - cz) * k, a = rot;
    return [S / 2 + dx * Math.cos(a) - dz * Math.sin(a), S / 2 + dx * Math.sin(a) + dz * Math.cos(a)];
  };
  if (big) {
    c.font = '700 19px "Hiragino Sans",sans-serif'; c.textAlign = 'center';
    for (const l of Object.values(locs)) {
      const [x, y] = toScreen(l.x, l.z - 18);
      c.lineWidth = 5; c.strokeStyle = '#17140f'; c.strokeText(l.name, x, y - 25);
      c.fillStyle = '#fff'; c.fillText(l.name, x, y - 25);
    }
  }
  if (goal) {
    let [x, y] = toScreen(goal.x, goal.z);
    if (!big) {
      const dx = x - S / 2, dy = y - S / 2, d = Math.hypot(dx, dy), R = S / 2 - 26;
      if (d > R) { x = S / 2 + dx / d * R; y = S / 2 + dy / d * R; }
    }
    const r = big ? 15 : 17;
    c.fillStyle = '#ffc531'; c.strokeStyle = '#17140f'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.fill(); c.stroke();
  }
  const [ax, ay] = big ? toScreen(big.x, big.z) : [S / 2, S / 2];
  c.save(); c.translate(ax, ay); c.rotate(big ? Math.PI - heading : camYaw - heading);
  const a = big ? 1.15 : 1.25;
  c.fillStyle = '#fff'; c.strokeStyle = '#17140f'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(0, -17 * a); c.lineTo(12 * a, 13 * a); c.lineTo(0, 7 * a); c.lineTo(-12 * a, 13 * a); c.closePath(); c.fill(); c.stroke();
  c.restore();
}
