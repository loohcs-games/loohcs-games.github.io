import { THREE, Batch } from './core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bakeCar, bakedBlobs } from './actors.js';

// 1984 street dressing: shop signs, billboards, fire escapes, parked cars and signals.
const SIGNS = [
  ['RECORDS', '#2c1c3e', '#ff74a7', 1], ['VIDEO RENTAL', '#12343f', '#58e6e0', 1], ['TV & RADIO', '#d7c79a', '#7a2c22'], ['PAWN SHOP', '#1f2a22', '#e9c455'],
  ['BARBER', '#f0e6d0', '#2c4f86'], ['LAUNDROMAT', '#2f7470', '#f7ecd2'], ['BOWLING', '#b83a2c', '#ffe9a8', 1], ['CINEMA', '#1b1b24', '#ffd24a', 1],
  ['DONUTS', '#f2a7b4', '#6a2336'], ['PIZZA', '#2f6b3f', '#fff2d5'], ['SHOES', '#7d4a2c', '#f7e7c4'], ['HI-FI', '#17171d', '#7cf0ff', 1],
  ['HARDWARE', '#c8862f', '#2a1f14'], ['DRUGS', '#f4efe2', '#b4281e'], ['MOTEL', '#16324a', '#ff8a3c', 1], ['BAR', '#1a1114', '#ff4f6d', 1],
  ['PHOTO', '#e8b53a', '#1d1a17'], ['BOOKS', '#3e5a48', '#f5ecd2'], ['TAILOR', '#4b3a55', '#f0e4c8'], ['LOANS', '#25402f', '#e8d48a'],
  ['DELI', '#a53a2a', '#fff0d0'], ['TOYS', '#2a6fb0', '#ffe14f'], ['BANK', '#d8cfb8', '#26384a'], ['DINER', '#c43b2f', '#fff3cf', 1],
];
const atlas = document.createElement('canvas'); atlas.width = atlas.height = 1024;
function drawAtlas() {
  const c = atlas.getContext('2d');
  c.textAlign = 'center'; c.textBaseline = 'middle';
  SIGNS.forEach(([t, bg, fg, neon], i) => {
    const x = (i % 4) * 256, y = Math.floor(i / 4) * 96;
    c.fillStyle = bg; c.fillRect(x, y, 256, 96);
    c.strokeStyle = fg; c.globalAlpha = .75; c.lineWidth = 3; c.strokeRect(x + 6, y + 6, 244, 84); c.globalAlpha = 1;
    c.font = `${i % 3 ? '800' : 'italic 800'} 44px "Helvetica Neue",Arial,sans-serif`;
    c.shadowColor = fg; c.shadowBlur = neon ? 15 : 0; c.fillStyle = fg;
    c.fillText(t, x + 128, y + 50, 224);
    if (neon) c.fillText(t, x + 128, y + 50, 224);
    c.shadowBlur = 0;
  });
  // Billboards
  const bb = (i, paint) => { c.save(); c.translate((i % 2) * 512, 576 + (i > 1 ? 224 : 0)); c.beginPath(); c.rect(0, 0, 512, 224); c.clip(); paint(); c.restore(); };
  const text = (t, x, y, size, col, font = 'Arial') => { c.font = `900 ${size}px ${font}`; c.fillStyle = col; c.fillText(t, x, y, 480); };
  bb(0, () => {
    c.fillStyle = '#efe6d2'; c.fillRect(0, 0, 512, 224);
    for (let i = 0; i < 3; i++) { c.fillStyle = i % 2 ? '#2c4f86' : '#c8342c'; c.fillRect(0, 178 + i * 15, 512, 15); }
    text('RE-ELECT', 256, 48, 46, '#2c4f86'); text('GORDON CRANE', 256, 112, 62, '#c8342c'); text('A SAFER HARLOW', 256, 160, 24, '#2c2a26');
  });
  bb(1, () => {
    const g = c.createLinearGradient(0, 0, 0, 224); g.addColorStop(0, '#2b1650'); g.addColorStop(.55, '#d9416f'); g.addColorStop(1, '#ffb347');
    c.fillStyle = g; c.fillRect(0, 0, 512, 224);
    c.fillStyle = '#ffe36a'; c.beginPath(); c.arc(256, 150, 70, 0, 7); c.fill();
    c.fillStyle = '#2b1650'; for (let i = 0; i < 6; i++) c.fillRect(170, 134 + i * 14, 172, 2 + i);
    text('VISIT HARLOW', 256, 52, 54, '#fff');
  });
  bb(2, () => {
    c.fillStyle = '#1c2c3c'; c.fillRect(0, 0, 512, 224);
    c.fillStyle = '#d8cfb8'; c.fillRect(30, 44, 150, 112); c.fillStyle = '#123d2c'; c.fillRect(44, 56, 122, 76); c.fillStyle = '#6dff8e'; c.font = '700 15px Courier New'; c.textAlign = 'left'; c.fillText('READY.', 52, 74); c.fillText('RUN_', 52, 96); c.textAlign = 'center';
    c.fillStyle = '#b8ae96'; c.fillRect(22, 164, 166, 26);
    text('HOME COMPUTER', 348, 72, 34, '#fff'); text('64K!', 348, 130, 62, '#ffd24a'); text('$599', 348, 186, 34, '#ff8a6a');
  });
  bb(3, () => {
    c.fillStyle = '#e7c02e'; c.fillRect(0, 0, 512, 224);
    c.fillStyle = '#17140f'; c.beginPath(); c.arc(112, 112, 84, 0, 7); c.fill();
    c.fillStyle = '#e7c02e'; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094; c.beginPath(); c.moveTo(112, 112); c.arc(112, 112, 70, a - .5, a + .5); c.closePath(); c.fill(); }
    c.fillStyle = '#17140f'; c.beginPath(); c.arc(112, 112, 13, 0, 7); c.fill();
    text('FALLOUT', 350, 70, 54, '#17140f'); text('SHELTER', 350, 128, 54, '#17140f'); text('CIVIL DEFENSE', 350, 180, 25, '#17140f');
  });
}

const quads = [], neonQuads = [], aoQuads = [];
function plane(x, y, z, ry, w, h, px, py, pw, ph, list = quads) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, S = 1024;
  uv.setXY(0, px / S, 1 - py / S); uv.setXY(1, (px + pw) / S, 1 - py / S); uv.setXY(2, px / S, 1 - (py + ph) / S); uv.setXY(3, (px + pw) / S, 1 - (py + ph) / S);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z); list.push(g);
}
const shopSign = (x, y, z, ry, w, h, i) => plane(x, y, z, ry, w, h, (i % 4) * 256 + 1, Math.floor(i / 4) * 96 + 1, 254, 94, SIGNS[i][3] ? neonQuads : quads);
// Soft contact shadow where walls meet the pavement
function ao(x, z, len, ry) { const g = new THREE.PlaneGeometry(len, 2.2); g.rotateX(-Math.PI / 2); g.rotateY(ry); g.translate(x, .19, z); aoQuads.push(g); }
const billboard = (x, y, z, ry, w, h, i) => plane(x, y, z, ry, w, h, (i % 2) * 512 + 1, 576 + (i > 1 ? 224 : 0) + 1, 510, 222);

const glow = new Batch();
const CAR_COLORS = ['#a9543a', '#c9a860', '#6e8e8d', '#d7cfb8', '#50656f', '#8b6c3e', '#7a3c31', '#4f6e4a', '#b9a24f', '#3f4d63', '#9c3b35', '#d9d2c2'];
const CAR_TYPES = ['sedan', 'sedan', 'wagon', 'pickup', 'van', 'sedan', 'wagon'];
let signIdx = 0;

export const Decor = {
  bulb(x, y, z) { glow.box(x, y, z, .42, .07, .2, '#fff1c8'); },
  dress(b, x, z, w, d, h, wall, r, f) {
    ao(x, z + d / 2 + 1.1, w, 0); ao(x, z - d / 2 - 1.1, w, Math.PI); ao(x + w / 2 + 1.1, z, d, Math.PI / 2); ao(x - w / 2 - 1.1, z, d, -Math.PI / 2);
    const ry = f > 0 ? 0 : Math.PI, fz = z + f * (d / 2 + .18);
    const sw = Math.min(w - 3, 8.5);
    shopSign(x + (r() - .5) * Math.max(0, w - sw - 2), 4.2, fz, ry, sw, 1.42, signIdx++ % SIGNS.length);
    // Door and window display
    b.base(x - w * .28, .05, z + f * (d / 2 + .1), 1.25, 2.55, .06, '#5a3a24');
    b.base(x - w * .28, 1.05, z + f * (d / 2 + .14), .85, 1.15, .03, '#9fc0c4');
    for (let i = 0; i < 4; i++) b.base(x + w * (.02 + i * .1), .62, z + f * (d / 2 + .16), .55, .25 + r() * .7, .1, ['#c8432f', '#e0b24a', '#3d7f78', '#efe6d2'][i]);
    // A few warmly lit windows in the evening light
    const floors = Math.max(1, Math.floor((h - 3.8) / 3.5));
    for (let q = 0; q < floors; q++) for (let n = 0; n < 2; n++) if (r() < .42) {
      const span = Math.max(1, Math.floor((w - 3) / 3.3)), wx = x - w / 2 + 3.65 + Math.floor(r() * span) * 3.3;
      glow.box(wx, 5.2 + q * 3.5, z + f * (d / 2 + .075), 2.45, 1.45, .03, r() > .3 ? '#ffc877' : '#ffe6ad');
    }
    // Iron fire escape
    if (h > 13 && r() < .58) {
      const sx = r() > .5 ? 1 : -1, ex = x + sx * (w / 2 + .72), iron = '#2b2826', count = Math.min(6, floors);
      for (let q = 0; q < count; q++) {
        const y = 3.9 + q * 3.5;
        b.base(ex, y, z, 1.25, .07, 5, iron);
        b.base(ex + sx * .6, y + .95, z, .05, .05, 5, iron);
        for (let k = -2; k <= 2; k++) b.base(ex + sx * .6, y, z + k * 1.2, .04, 1, .04, iron);
        for (const e of [-1, 1]) b.base(ex, y + .95, z + e * 2.5, 1.2, .05, .05, iron);
        if (q < count - 1) for (let st = 0; st < 7; st++) b.base(ex, y + .25 + st * .46, z - 1.7 + st * .5, .9, .05, .22, iron);
      }
    }
    // Rooftop water tank
    if (h > 17 && r() < .34) {
      const tx = x + (r() - .5) * (w - 8), tz = z + (r() - .5) * (d - 8), ty = h + .42;
      for (const a of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.base(tx + a[0] * 1.2, ty, tz + a[1] * 1.2, .14, 2.6, .14, '#3e362e');
      b.geo(new THREE.CylinderGeometry(1.9, 1.9, 3.2, 10), '#7b5a3e', tx, ty + 4.2, tz);
      for (let k = 0; k < 3; k++) b.geo(new THREE.CylinderGeometry(1.94, 1.94, .06, 10), '#2e2925', tx, ty + 3 + k * 1.2, tz);
      b.geo(new THREE.ConeGeometry(2.05, 1.3, 10), '#4f4338', tx, ty + 6.45, tz);
    } else if (r() < .2 && w > 20) {
      // Rooftop billboard
      const by = h + 4.6, bz = z + f * (d / 2 - 2.4);
      for (const k of [-4.5, 4.5]) { b.base(x + k, h + .4, bz - f * .15, .22, 6, .22, '#3a342c'); b.base(x + k, h + .4, bz - f * 1.5, .12, 4.6, .12, '#3a342c'); }
      b.base(x, by - 2.65, bz - f * .05, 12.3, 5.5, .12, '#2f2a24');
      billboard(x, by, bz + f * .04, ry, 12, 5.25, Math.floor(r() * 4));
    }
  },

  furniture(b, cx, cz, r, col, isLandmark, isPark) {
    const edge = 30.9;
    const solid = (x, z, s = .25) => col.add(x - s, z - s, x + s, z + s, 0, 1.3);
    const slots = [];
    for (let i = -3; i <= 3; i++) { slots.push([cx + i * 7.4 + 1.5, cz + edge, 0]); slots.push([cx + i * 7.4 - 1.5, cz - edge, Math.PI]); slots.push([cx + edge, cz + i * 7.4 + 1.5, Math.PI / 2]); slots.push([cx - edge, cz + i * 7.4 - 1.5, -Math.PI / 2]); }
    for (const [x, z, ry] of slots) {
      const k = r();
      if (Math.abs(x - cx) < 8 && z > cz && isLandmark) continue;
      if (k < .09) { // Hydrant
        b.geo(new THREE.CylinderGeometry(.13, .16, .68, 7), '#c8392c', x, .52, z);
        b.geo(new THREE.SphereGeometry(.15, 6, 4), '#c8392c', x, .87, z); b.box(x, .62, z, .42, .1, .1, '#a92e24', ry); solid(x, z, .18);
      } else if (k < .16) { // US-style mailbox
        b.base(x, .18, z, .5, .85, .5, '#2c4f86', ry); b.geo(new THREE.CylinderGeometry(.25, .25, .5, 8, 1, false, 0, Math.PI), '#2c4f86', x, 1.03, z, 1, 1, 1, 0, ry + Math.PI / 2, Math.PI / 2); solid(x, z, .3);
      } else if (k < .25) { // Newspaper boxes
        const c = ['#c8392c', '#2f7470', '#e0b24a'];
        for (let q = 0; q < 2; q++) { const o = (q - .5) * .62; const dx = Math.cos(ry) * o, dz = -Math.sin(ry) * o; b.base(x + dx, .18, z + dz, .52, 1.02, .4, c[Math.floor(r() * 3)], ry); b.base(x + dx, .75, z + dz + (ry === 0 ? -.205 : ry === Math.PI ? .205 : 0), .4, .3, .02, '#cfd8d4', ry); }
        solid(x, z, .55);
      } else if (k < .32) { // Phone booth
        b.base(x, .18, z, 1, 2.35, 1, '#b7c8c9', ry); b.base(x, 2.53, z, 1.1, .17, 1.1, '#2f4f76', ry); b.base(x, .18, z, 1.03, .34, 1.03, '#34404d', ry); b.base(x, 1.2, z, .5, .55, 1.04, '#26303a', ry); solid(x, z, .55);
      } else if (k < .48) { // Parking meter
        b.base(x, .18, z, .07, 1.05, .07, '#4a4a48'); b.geo(new THREE.CapsuleGeometry(.11, .16, 2, 6), '#7b8a88', x, 1.36, z);
      } else if (k < .58) { // Bench
        b.base(x, .18, z, 1.9, .34, .45, '#6d4a2c', ry); const bx = Math.sin(ry) * .22, bz = Math.cos(ry) * .22; b.base(x + bx, .52, z + bz, 1.9, .5, .07, '#7c5734', ry); solid(x, z, .6);
      } else if (k < .66) { // Trash can
        b.geo(new THREE.CylinderGeometry(.3, .26, .86, 8), '#4d5a4a', x, .61, z); b.geo(new THREE.CylinderGeometry(.33, .33, .06, 8), '#39433a', x, 1.06, z); solid(x, z, .3);
      }
    }
    // Patched asphalt and manholes on the street
    for (const [x, z] of [[cx + (r() - .5) * 40, cz + 40 + (r() - .5) * 10], [cx + 40 + (r() - .5) * 10, cz + (r() - .5) * 40]]) {
      b.base(x, .006, z, 2 + r() * 4, .005, 1.2 + r() * 3, r() > .5 ? '#413f3b' : '#59554e');
      b.geo(new THREE.CylinderGeometry(.48, .48, .012, 10), '#2e2c2a', x + 2, .012, z - 1);
    }
    // Curb cuts for a crisper edge
    b.base(cx, .13, cz + 31.92, 64, .06, .16, '#d8cfb8'); b.base(cx, .13, cz - 31.92, 64, .06, .16, '#d8cfb8');
    b.base(cx + 31.92, .13, cz, .16, .06, 64, '#d8cfb8'); b.base(cx - 31.92, .13, cz, .16, .06, 64, '#d8cfb8');
    for (let q = -28; q <= 28; q += 4) { b.base(cx + q, .182, cz + 29.5, .03, .004, 4.5, '#a89d84'); b.base(cx + q, .182, cz - 29.5, .03, .004, 4.5, '#a89d84'); }

    // Parked cars along the curb
    if (isLandmark) return;
    const lanes = [[0, 33.2, 0], [33.2, 0, Math.PI / 2]];
    for (const [ox, oz] of lanes) for (const a of [-18, -7, 6, 17]) {
      if (r() > .5) continue;
      const along = a + (r() - .5) * 2, x = cx + (ox ? ox : along), z = cz + (oz ? oz : along), yaw = ox ? (r() > .5 ? 0 : Math.PI) : (r() > .5 ? Math.PI / 2 : -Math.PI / 2);
      bakeCar(b, CAR_COLORS[Math.floor(r() * CAR_COLORS.length)], CAR_TYPES[Math.floor(r() * CAR_TYPES.length)], x, 0, z, yaw);
      if (ox) col.add(x - 1, z - 2.45, x + 1, z + 2.45, 0, 1.5); else col.add(x - 2.45, z - 1, x + 2.45, z + 1, 0, 1.5);
    }
  },

  // Traffic signals, clouds and the merged sign mesh
  finish(scene, nodeC, N) {
    drawAtlas();
    const tex = new THREE.CanvasTexture(atlas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const signs = new THREE.Mesh(mergeGeometries(quads), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color().setScalar(.68), side: THREE.FrontSide }));
    signs.frustumCulled = false; scene.add(signs);
    const neon = new THREE.Mesh(mergeGeometries(neonQuads), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color().setScalar(1.35) }));
    neon.frustumCulled = false; scene.add(neon);
    const ac = document.createElement('canvas'); ac.width = 4; ac.height = 64; const ax = ac.getContext('2d');
    const ag = ax.createLinearGradient(0, 0, 0, 64); ag.addColorStop(0, 'rgba(30,18,8,.62)'); ag.addColorStop(1, 'rgba(30,18,8,0)'); ax.fillStyle = ag; ax.fillRect(0, 0, 4, 64);
    const aom = new THREE.Mesh(mergeGeometries(aoQuads), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(ac), transparent: true, depthWrite: false }));
    aom.frustumCulled = false; aom.renderOrder = 1; scene.add(aom);
    for (const s of bakedBlobs.splice(0)) scene.add(s);
    [...quads, ...neonQuads, ...aoQuads].forEach(q => q.dispose()); quads.length = neonQuads.length = aoQuads.length = 0;
    const lit = glow.build({ cast: false, receive: false });
    lit.material = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.55, 1.38, 1.15) }); scene.add(lit);

    const poles = new Batch(), iron = '#2d2c29', spots = [];
    for (let a = 0; a <= N; a++) for (let c = 0; c <= N; c++) {
      const x = nodeC(a), z = nodeC(c);
      if (Math.abs(x) > 300 || Math.abs(z) > 300) continue;
      const px = x + 8.7, pz = z - 8.7;
      poles.base(px, 0, pz, .2, 6.4, .2, iron);
      poles.base(px - 3.6, 6.1, pz, 7.2, .1, .1, iron); poles.base(px, 6.1, pz + 3.6, .1, .1, 7.2, iron);
      poles.base(px - 5.4, 5.05, pz, .36, 1.05, .32, '#d7ab2e'); poles.base(px, 5.05, pz + 5.4, .32, 1.05, .36, '#d7ab2e');
      spots.push([px - 5.4, 5.86, pz, 'ns', 'r'], [px - 5.4, 5.3, pz, 'ns', 'g'], [px, 5.86, pz + 5.4, 'ew', 'r'], [px, 5.3, pz + 5.4, 'ew', 'g']);
    }
    scene.add(poles.build({ receive: false }));
    // Wooden utility poles and sagging wires along the east-west streets
    const wire = [], pb = new Batch();
    for (let c = 0; c <= N; c++) {
      const z = nodeC(c) - 8.9; let prev = null;
      for (let x = -300; x <= 300; x += 37.5) {
        if (Math.abs(((x + 320) % 80) - 0) < 10 || Math.abs(((x + 320) % 80) - 80) < 10) { prev = null; continue; }
        pb.base(x, 0, z, .24, 9.4, .24, '#5b4431'); pb.base(x, 8.6, z, .14, .14, 2.6, '#5b4431');
        for (const o of [-1.1, 0, 1.1]) pb.base(x, 8.73, z + o, .1, .16, .1, '#d8d0ba');
        if (prev !== null) for (const o of [-1.1, 0, 1.1]) for (let k = 0; k < 8; k++) {
          const t0 = k / 8, t1 = (k + 1) / 8, sag = t => 8.9 - Math.sin(Math.PI * t) * .9;
          wire.push(prev + (x - prev) * t0, sag(t0), z + o, prev + (x - prev) * t1, sag(t1), z + o);
        }
        prev = x;
      }
    }
    scene.add(pb.build({ receive: false }));
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
    scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#2a2018' })));
    const lamp = new THREE.SphereGeometry(.13, 8, 6), M = new THREE.Matrix4();
    const make = (axis, kind, col) => {
      const list = spots.filter(s => s[3] === axis && s[4] === kind);
      const m = new THREE.InstancedMesh(lamp, new THREE.MeshBasicMaterial({ color: col }), list.length);
      list.forEach((s, i) => { M.makeScale(1, 1, 2.3).setPosition(s[0], s[1], s[2]); m.setMatrixAt(i, M); });
      m.frustumCulled = false; scene.add(m); return m;
    };
    Decor.lamps = { nsR: make('ns', 'r', new THREE.Color(5, .22, .1)), nsG: make('ns', 'g', new THREE.Color(.2, 4, 1.3)), ewR: make('ew', 'r', new THREE.Color(5, .22, .1)), ewG: make('ew', 'g', new THREE.Color(.2, 4, 1.3)) };

    const clouds = new Batch();
    let seed = 11; const rr = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26; i++) {
      const a = rr() * 6.28, d = 480 + rr() * 330, x = Math.cos(a) * d, z = Math.sin(a) * d, y = 150 + rr() * 150;
      for (let k = 0; k < 6; k++) clouds.geo(new THREE.IcosahedronGeometry(28 + rr() * 34, 1), ['#ffd6b0', '#f7b6a8', '#ffe8c8'][Math.floor(rr() * 3)], x + (k - 3) * 34 + rr() * 16, y + rr() * 15, z + rr() * 34, 1.2, .46, 1);
    }
    const cm = clouds.build({ cast: false, receive: false });
    cm.material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, color: new THREE.Color().setScalar(.62) });
    scene.add(cm);
  },

  // 8s green per axis with a short all-red gap
  green(axis) {
    const t = (performance.now() * .001) % 18;
    return axis === 'ns' ? t < 8 : t >= 9 && t < 17;
  },
  tick() {
    const L = Decor.lamps; if (!L) return;
    const ns = Decor.green('ns'), ew = Decor.green('ew');
    L.nsG.visible = ns; L.nsR.visible = !ns; L.ewG.visible = ew; L.ewR.visible = !ew;
  },
};
